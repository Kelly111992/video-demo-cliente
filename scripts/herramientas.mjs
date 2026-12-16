// Lo común a todos los programas: carpeta del proyecto, configuración, llave y ffmpeg.
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ = path.resolve(AQUI, "..");            // <proyecto>/motor → <proyecto>
export const en = (...p) => path.join(RAIZ, ...p);
export const leer = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
export const escribir = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1)); };
export const salir = (m) => { console.error("✗ " + m); process.exit(1); };

if (fs.existsSync(en(".env"))) process.loadEnvFile(en(".env"));

export function config() {
  if (!fs.existsSync(en("video.json"))) salir(`No encuentro video.json en ${RAIZ}. Crea el proyecto con iniciar.mjs.`);
  const c = leer(en("video.json"));
  return { voz: "Charon", modeloVoz: "gemini-3.8-flash-tts", idioma: "español de México", fuente: "Arial", mascota: "ninguna", partes: [], ...c,
    colores: { fondo: "#14213d", texto: "#ffffff", acento: "#8ecae6", marca: "#ff7a00", ...c.colores } };
}
export function guion() {
  const g = leer(en("guion.json")), vistos = new Set();
  for (const [parte, fs_] of Object.entries(g)) for (const l of fs_) {
    if (!/^[\w-]+$/.test(l.id ?? "") || !l.texto?.trim()) salir(`Frase sin id válido o sin texto en la parte "${parte}"`);
    if (vistos.has(l.id)) salir(`El id "${l.id}" está repetido en guion.json`);
    vistos.add(l.id);
  }
  return g;
}

// ffmpeg del sistema solo si sabe quemar subtítulos (hay instalaciones que vienen sin libass); si no, el de npm.
let _ff;
export function ffmpegRuta() {
  if (_ff) return _ff;
  const sirve = (b) => { const r = spawnSync(b, ["-hide_banner", "-filters"], { encoding: "utf8" }); return r.status === 0 && / subtitles /.test(r.stdout); };
  const opciones = [process.env.FFMPEG, "ffmpeg"];
  try { opciones.push(createRequire(en("package.json"))("ffmpeg-static")); } catch { /* no instalado */ }
  _ff = opciones.filter(Boolean).find(sirve);
  return _ff ?? null;
}
export function ffmpeg(args, opciones = {}) {
  const b = ffmpegRuta() ?? salir("No hay un ffmpeg que sepa poner subtítulos. En la carpeta del proyecto: npm i -D ffmpeg-static");
  return execFileSync(b, ["-hide_banner", "-v", "error", "-y", ...args], { stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28, ...opciones });
}
export const ffmpegTexto = (args) => spawnSync(ffmpegRuta() ?? salir("Falta ffmpeg"), ["-hide_banner", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
export function duracion(f) {
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(ffmpegTexto(["-i", f]));
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : salir("No pude leer la duración de " + f);
}
export function mosaico(video, marcas, salida, cols = 3) {
  const tmp = fs.mkdtempSync(path.join(path.dirname(salida), ".mos-"));
  const fotos = marcas.map((s, i) => { const f = path.join(tmp, i + ".png"); ffmpeg(["-ss", s.toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=640:360", f]); return f; }).filter((f) => fs.existsSync(f));
  while (fotos.length < 2) fotos.push(fotos[0]);
  const lugar = fotos.map((_, i) => `${(i % cols) * 640}_${Math.floor(i / cols) * 360}`).join("|");
  ffmpeg([...fotos.flatMap((f) => ["-i", f]), "-filter_complex", fotos.map((_, i) => `[${i}]`).join("") + `xstack=inputs=${fotos.length}:layout=${lugar}:fill=black`, salida]);
  fs.rmSync(tmp, { recursive: true, force: true });
}

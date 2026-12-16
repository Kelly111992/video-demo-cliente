// Crea la carpeta de un video nuevo. Uso: node <skill>/scripts/iniciar.mjs <carpeta> [--ejemplo]
import { spawnSync, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const destino = process.argv[2] && path.resolve(process.argv[2]), ejemplo = process.argv.includes("--ejemplo");
if (!destino || process.argv[2].startsWith("--")) { console.error("Uso: node iniciar.mjs <carpeta> [--ejemplo]"); process.exit(1); }
if (fs.existsSync(path.join(destino, "video.json"))) { console.error(`✗ ${destino} ya tiene un video. Usa otra carpeta; no sobrescribo.`); process.exit(1); }
for (const d of ["motor", "partes", "capturas", "salida"]) fs.mkdirSync(path.join(destino, d), { recursive: true });
for (const f of fs.readdirSync(AQUI)) if (f !== "iniciar.mjs") fs.copyFileSync(path.join(AQUI, f), path.join(destino, "motor", f));
const pon = (f, t) => { const r = path.join(destino, f); if (!fs.existsSync(r)) fs.writeFileSync(r, t); };
const ig = path.join(destino, ".gitignore"), cubre = [".env", "sesion*.json", "node_modules/", "tomas/", "salida/", ".mos-*/"];
const ya = fs.existsSync(ig) ? fs.readFileSync(ig, "utf8") : "";
fs.writeFileSync(ig, ya + (ya && !ya.endsWith("\n") ? "\n" : "") + cubre.filter((x) => !ya.split(/\r?\n/).includes(x)).join("\n") + "\n");
pon(".env.example", "GEMINI_API_KEY=\n");
pon("package.json", JSON.stringify({ name: "video-demo", private: true, type: "module" }, null, 1));
if (ejemplo) fs.cpSync(path.join(AQUI, "../assets/ejemplo"), destino, { recursive: true });
pon("video.json", JSON.stringify({ cliente: "", titulo: "", subtitulo: "", url: "http://localhost:3000", mascota: "ninguna", voz: "Charon", partes: [], pendientes: [] }, null, 1));
pon("guion.json", "{}");
const correr = (c) => { console.log("· " + c); execSync(c, { cwd: destino, stdio: "inherit" }); };
correr("npm i -D playwright@latest --no-fund --no-audit");
const f = spawnSync("ffmpeg", ["-hide_banner", "-filters"], { encoding: "utf8" });
if (f.status !== 0 || !/ subtitles /.test(f.stdout)) correr("npm i -D ffmpeg-static@latest --no-fund --no-audit");
correr("npx playwright install chromium");
console.log(`\nListo: ${destino}\nSiguiente: cd ahí y corre  node motor/revisar.mjs`);

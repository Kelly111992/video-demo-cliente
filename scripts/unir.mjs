// Portada + partes → salida/<titulo>.mp4. Uso: node motor/unir.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { config, guion, en, leer, salir, ffmpeg, ffmpegTexto, duracion, mosaico } from "./herramientas.mjs";
const c = config(), g = guion(), ids = c.partes.length ? c.partes : Object.keys(g).map((id) => ({ id, titulo: "" })), x = (t = "") => String(t).replace(/[&<>"]/g, (k) => `&#${k.charCodeAt(0)};`);
if (!c.titulo) salir("Falta el titulo en video.json"); const borrador = [];
for (const { id } of ids) { if (!fs.existsSync(en("tomas", id, id + ".mp4"))) salir(`Falta componer "${id}"`); if (Object.values(leer(en("voz", id, "origen.json"))).some((o) => o.tipo === "borrador")) borrador.push(id); }
let logo = ""; if (c.logo) { const f = en(c.logo), e = path.extname(f).slice(1).toLowerCase(); logo = `<img style="max-height:150px;max-width:420px;margin-bottom:44px" src="data:image/${e === "svg" ? "svg+xml" : e === "jpg" ? "jpeg" : e};base64,${fs.readFileSync(f).toString("base64")}">`; }
fs.mkdirSync(en("salida", "tarjetas"), { recursive: true }); fs.mkdirSync(en("salida"), { recursive: true });
const tarjetas = [{ id: "portada", eti: c.cliente, titulo: c.titulo, sub: c.subtitulo, seg: 3.2, logo }, ...(ids.length > 1 ? ids.map((p, i) => ({ id: p.id, eti: `Parte ${i + 1}`, titulo: p.titulo || p.id, seg: 2.4 })) : [])];
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
for (const t of tarjetas) {
  await pg.setContent(`<body style="margin:0;width:1920px;height:1080px;box-sizing:border-box;padding:0 200px;background:${c.colores.fondo};color:${c.colores.texto};font-family:'${c.fuente}',Arial,sans-serif;display:flex;flex-direction:column;justify-content:center;align-items:flex-start">${t.logo ?? ""}<div style="font-size:34px;font-weight:700;color:${c.colores.acento}">${x(t.eti)}</div><div style="font-size:${t.titulo.length > 22 ? 100 : 128}px;font-weight:800;line-height:1.08;margin-top:16px;text-wrap:balance">${x(t.titulo)}</div>${t.sub ? `<div style="font-size:38px;opacity:.75;margin-top:28px">${x(t.sub)}</div>` : ""}</body>`);
  const f = en("salida", "tarjetas", t.id); await pg.screenshot({ path: f + ".png" });
  ffmpeg(["-loop", "1", "-t", String(t.seg), "-i", f + ".png", "-f", "lavfi", "-t", String(t.seg), "-i", "anullsrc=r=48000:cl=stereo", "-vf", `fade=in:0:12,fade=out:st=${(t.seg - 0.4).toFixed(2)}:d=0.4,format=yuv420p,fps=30`, "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-shortest", f + ".mp4"]);
}
await b.close();
const clips = [en("salida", "tarjetas", "portada.mp4"), ...ids.flatMap((p) => [...(ids.length > 1 ? [en("salida", "tarjetas", p.id + ".mp4")] : []), en("tomas", p.id, p.id + ".mp4")])];
const nombre = [c.cliente, c.titulo].filter(Boolean).join(" ").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "") + (borrador.length ? "-BORRADOR" : "") + ".mp4", sal = en("salida", nombre);
ffmpeg([...clips.flatMap((f) => ["-i", f]), "-filter_complex", clips.map((_, i) => `[${i}:v]scale=1920:1080,fps=30,format=yuv420p,setsar=1[v${i}];[${i}:a]aresample=48000,aformat=channel_layouts=stereo[a${i}];`).join("") + clips.map((_, i) => `[v${i}][a${i}]`).join("") + `concat=n=${clips.length}:v=1:a=1[v][a0x];[a0x]${borrador.length ? "anull" : "loudnorm=I=-16:TP=-1.5:LRA=11"},aresample=48000[a]`, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", sal]);
const d = duracion(sal), vol = ffmpegTexto(["-i", sal, "-af", "volumedetect", "-vn", "-f", "null", "-"]);
mosaico(sal, Array.from({ length: 16 }, (_, i) => (d * (i + 0.5)) / 16), en("salida", "mosaico-final.png"), 4);
console.log(`${sal}\n${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")} · ${(fs.statSync(sal).size / 1e6).toFixed(1)} MB · volumen medio ${/mean_volume: (\S+)/.exec(vol)?.[1]} dB, máximo ${/max_volume: (\S+)/.exec(vol)?.[1]} dB\nRevisa salida/mosaico-final.png` + (borrador.length ? `\nBORRADOR sin voz en: ${borrador.join(", ")}. No es para el cliente.` : ""));

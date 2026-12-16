// Junta la toma con la voz y los subtítulos, y saca un mosaico para revisarla. Uso: node motor/componer.mjs [partes…]
import fs from "node:fs";
import path from "node:path";
import { config, guion, en, leer, salir, ffmpeg, mosaico } from "./herramientas.mjs";
const c = config(), g = guion(), partes = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(g);
const ts = (s) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${(s % 60).toFixed(2).padStart(5, "0")}`;
for (const parte of partes) {
  const dir = en("tomas", parte), lineas = g[parte] ?? salir("No existe la parte " + parte); if (!fs.existsSync(path.join(dir, "tiempos.json"))) salir(`Falta grabar "${parte}"`);
  const t = leer(path.join(dir, "tiempos.json")), dur = leer(en("voz", parte, "duraciones.json"));
  for (const l of lineas) if (!(l.id in t.inicio) || Math.abs(dur[l.id] - t.dur[l.id]) > 0.05) salir(`La toma de "${parte}" se grabó con otra voz (${l.id}). Vuelve a grabarla o saldrá desfasada.`);
  const ev = [];
  for (const l of lineas) {   // subtítulos en pedazos cortos, con tiempo proporcional a sus letras
    const trozos = []; for (const x of l.texto.replace(/[{}\\\n]/g, " ").split(/(?<=[,:.?!;])\s+/).filter(Boolean)) if (trozos.length && (trozos.at(-1) + x).length < 48) trozos[trozos.length - 1] += " " + x; else trozos.push(x);
    const total = trozos.reduce((s, x) => s + x.length, 0); let a = t.inicio[l.id];
    for (const x of trozos) { const d = (dur[l.id] * x.length) / total; ev.push(`Dialogue: 0,${ts(a)},${ts(a + d)},S,,0,0,0,,${x}`); a += d; }
  }
  fs.writeFileSync(path.join(dir, "subtitulos.ass"), `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: S,${c.fuente},48,&H00FFFFFF,&H00FFFFFF,&H1A141414,&H1A141414,1,0,0,0,100,100,0,0,3,14,0,2,200,200,56,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${ev.join("\n")}\n`);
  const filtros = lineas.map((l, i) => { const ms = Math.round(t.inicio[l.id] * 1000); return `[${i + 1}:a]aresample=48000,adelay=${ms}|${ms}[a${i}]`; });
  filtros.push(lineas.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${lineas.length}:normalize=0,apad[aud]`, "[0:v]subtitles=subtitulos.ass,format=yuv420p[vid]");
  ffmpeg(["-ss", t.offset.toFixed(3), "-t", t.fin.toFixed(3), "-i", "crudo.webm", ...lineas.flatMap((l) => ["-i", en("voz", parte, l.id + ".wav")]), "-filter_complex", filtros.join(";"), "-map", "[vid]", "-map", "[aud]", "-t", t.fin.toFixed(3), "-r", "30", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", parte + ".mp4"], { cwd: dir });
  mosaico(path.join(dir, parte + ".mp4"), lineas.flatMap((l) => [0.4, 0.95].map((f) => t.inicio[l.id] + dur[l.id] * f)), path.join(dir, "mosaico.png"));
  console.log(`tomas/${parte}/${parte}.mp4 · ${t.fin.toFixed(0)} s · revisa tomas/${parte}/mosaico.png`);
}

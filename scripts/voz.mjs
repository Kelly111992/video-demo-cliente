// Voz con Gemini. Se corre desde la carpeta del proyecto:
//   node motor/voz.mjs borrador  [partes…]          silencio con la duración estimada: para ensayar sin gastar cupo
//   node motor/voz.mjs generar   [partes…]          UNA petición por parte, luego corta por silencios
//   node motor/voz.mjs verificar [partes…]          transcribe cada frase y la compara con el guion
//   node motor/voz.mjs repaso    [partes…]          voz/repaso.mp3 para que una persona lo escuche
//   node motor/voz.mjs frase <id>                   rehace una sola frase (gasta 1 petición)
//   node motor/voz.mjs cortar <parte> 11.8 17.7 …   corta el mismo audio en tiempos dados a mano (no gasta)
//   node motor/voz.mjs muestras Charon Kore …       la misma frase con varias voces (gasta 1 por voz)
// Deja voz/<parte>/<id>.wav, duraciones.json, boca.json (volumen a 30 cps) y origen.json (con qué texto se hizo).
import fs from "node:fs";
import path from "node:path";
import { config, guion, en, leer, escribir, salir, ffmpeg, ffmpegTexto, duracion } from "./herramientas.mjs";

const [accion, ...resto] = process.argv.slice(2), c = config(), RATE = 24000;
const dormir = (s) => new Promise((r) => setTimeout(r, s * 1000));
const dir = (parte, ...f) => en("voz", parte, ...f);

// `modelos`: uno o varios; con varios se alterna cuando Google está saturado (solo para transcribir: en la voz cambiaría el tono).
async function pedir(modelos, cuerpo, espera = 240) {
  modelos = [].concat(modelos);
  const llaves = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2].filter(Boolean);
  if (!llaves.length) salir("Falta GEMINI_API_KEY. La persona la guarda con: node motor/llave.mjs");
  let ultimo = "";
  for (let i = 0; i < 4 + modelos.length * 2; i++) {
    const modelo = modelos[i % modelos.length];
    for (const [n, k] of llaves.entries()) {
      let r, t;
      try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": k }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(espera * 1000) }); t = await r.text(); }
      catch (e) { ultimo = e.message; break; }
      if (r.ok) { const p = JSON.parse(t).candidates?.[0]?.content?.parts; if (p?.length) return p; ultimo = "respuesta vacía"; break; }
      ultimo = `${r.status} ${t.slice(0, 200)}`;
      if (r.status === 429) { if (n < llaves.length - 1) continue; salir(`Sin cupo en ${modelo}. Puede ser el límite por minuto (espera 1 min) o el del día (se reinicia a medianoche del Pacífico). Tu límite: aistudio.google.com/rate-limit. Otra salida: "modeloVoz":"gemini-3.8-flash-lite-tts" en video.json para TODAS las partes.\n${t.slice(0, 300)}`); }
      if (r.status < 500) salir(ultimo);
      break;
    }
    console.log(`  Google ocupado, reintento ${i + 1}…`); await dormir(Math.min(20, 4 * (i + 1)));
  }
  salir("Google no respondió: " + ultimo);
}
function wav(pcm, rate = RATE) {
  const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]);
}
async function tts(texto, salida, voz = c.voz) {
  const p = (await pedir(c.modeloVoz, { contents: [{ role: "user", parts: [{ text: `## Transcript: ${texto}` }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } } })).find((x) => x.inlineData)?.inlineData;
  if (!p) salir("Google no devolvió audio"); const d = Buffer.from(p.data, "base64");
  fs.writeFileSync(salida, d.subarray(0, 4).toString() === "RIFF" ? d : wav(d, +(/rate=(\d+)/.exec(p.mimeType)?.[1] ?? RATE)));
}
function medir(f) {   // duración y volumen por cuadro (para la boca de la mascota)
  const b = ffmpeg(["-i", f, "-f", "s16le", "-ac", "1", "-ar", String(RATE), "-"]), n = b.length >> 1, paso = RATE / 30, v = [];
  for (let i = 0; i < n; i += paso) { let s = 0, m = 0; for (let j = i; j < Math.min(n, i + paso); j++, m++) s += b.readInt16LE(j * 2) ** 2; v.push(Math.sqrt(s / m)); }
  const tope = [...v].sort((x, y) => x - y)[Math.floor(v.length * 0.95)] || 1;
  return { dur: n / RATE, boca: v.map((x) => +Math.min(1, x / tope).toFixed(2)) };
}
function guardar(parte, lineas, tipo) {
  const abre = (f) => (fs.existsSync(dir(parte, f)) ? leer(dir(parte, f)) : {}), D = abre("duraciones.json"), B = abre("boca.json"), O = abre("origen.json");
  for (const l of lineas) { const m = medir(dir(parte, l.id + ".wav")); D[l.id] = m.dur; B[l.id] = m.boca; O[l.id] = { tipo, texto: l.texto, voz: c.voz }; }
  escribir(dir(parte, "duraciones.json"), D); escribir(dir(parte, "boca.json"), B); escribir(dir(parte, "origen.json"), O); return D;
}
const RECORTE = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse";
function partir(parte, lineas, bordes) {
  lineas.forEach((l, i) => ffmpeg(["-i", dir(parte, "_completo.wav"), "-ss", bordes[i].toFixed(3), "-to", bordes[i + 1].toFixed(3), "-af", RECORTE, dir(parte, l.id + ".wav")]));
  const D = guardar(parte, lineas, "gemini");
  // Ritmo raro en una frase = corte recorrido. Se avisa con los silencios a la vista para cortar a mano sin pedir otra voz.
  const ritmo = lineas.map((l) => l.texto.length / D[l.id]), medio = [...ritmo].sort((a, b) => a - b)[ritmo.length >> 1];
  const raras = lineas.filter((_, i) => ritmo[i] > medio * 1.45 || ritmo[i] < medio / 1.45);
  console.log(`${parte}: ${lineas.length} frases · ${lineas.reduce((s, l) => s + D[l.id], 0).toFixed(1)} s`);
  if (raras.length) console.log(`  OJO, posible corte recorrido en ${raras.map((l) => l.id).join(", ")}. Silencios (s): ${silencios(dir(parte, "_completo.wav")).map(([a, b]) => ((a + b) / 2).toFixed(2)).join(" ")}\n  Corrige con: node motor/voz.mjs cortar ${parte} <${lineas.length - 1} tiempos>`);
}
function silencios(f) {
  const t = ffmpegTexto(["-i", f, "-af", "silencedetect=noise=-38dB:d=0.28", "-f", "null", "-"]);
  const ini = [...t.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]), fin = [...t.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  return ini.slice(0, fin.length).map((a, i) => [a, fin[i]]);
}
// Cada corte va en el silencio que mejor cuadra con dónde DEBERÍA acabar la frase (por sus letras), en orden y
// prefiriendo los largos. Tomar "los N más largos" falla: hay pausas dentro de una frase que duran más.
function cortes(parte, lineas) {
  const f = dir(parte, "_completo.wav"), total = duracion(f), s = silencios(f).filter(([a, b]) => a > 0.3 && b < total - 0.3), K = lineas.length - 1, M = s.length;
  if (!K) return [0, total];
  if (M < K) salir(`${parte}: solo hay ${M} silencios para ${K} cortes. Junta frases cortas o genera de nuevo.`);
  const letras = lineas.reduce((n, l) => n + l.texto.length, 0); let ac = 0;
  const esp = lineas.slice(0, -1).map((l) => (total * (ac += l.texto.length)) / letras), mid = s.map(([a, b]) => (a + b) / 2);
  const cst = (k, j) => (mid[j] - esp[k]) ** 2 - 6 * (s[j][1] - s[j][0]), C = [], P = [];
  for (let k = 0; k < K; k++) { C.push(Array(M).fill(Infinity)); P.push(Array(M).fill(-1)); let mejor = Infinity, mj = -1;
    for (let j = 0; j < M; j++) { if (!k) { C[0][j] = cst(0, j); continue; } if (j && C[k - 1][j - 1] < mejor) { mejor = C[k - 1][j - 1]; mj = j - 1; } if (mj >= 0) { C[k][j] = mejor + cst(k, j); P[k][j] = mj; } } }
  let j = C[K - 1].indexOf(Math.min(...C[K - 1])); const r = [];
  for (let k = K - 1; k >= 0; k--) { r.unshift(mid[j]); j = P[k][j]; }
  return [0, ...r, total];
}
const palabras = (t) => t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
function parecido(a, b) {   // proporción de palabras en común y en orden
  const x = palabras(a), y = palabras(b), T = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) T[i][j] = x[i - 1] === y[j - 1] ? T[i - 1][j - 1] + 1 : Math.max(T[i - 1][j], T[i][j - 1]);
  return (2 * T[x.length][y.length]) / (x.length + y.length || 1);
}

const g = accion === "muestras" ? {} : guion();
const partes = ["borrador", "generar", "verificar", "repaso"].includes(accion) && resto.length ? resto : Object.keys(g);
for (const p of partes) if (!g[p]) salir(`No existe la parte "${p}" en guion.json`);

if (accion === "borrador") {
  for (const p of partes) {
    const o = fs.existsSync(dir(p, "origen.json")) ? leer(dir(p, "origen.json")) : {};
    if (Object.values(o).some((x) => x.tipo === "gemini")) salir(`${p} ya tiene voz real; no la piso. Borra voz/${p} si de verdad quieres un borrador.`);
    fs.mkdirSync(dir(p), { recursive: true });
    for (const l of g[p]) fs.writeFileSync(dir(p, l.id + ".wav"), wav(Buffer.alloc(2 * Math.round(RATE * Math.max(1.2, l.texto.length / 15)))));
    const D = guardar(p, g[p], "borrador"); console.log(`${p}: borrador sin voz · ≈${g[p].reduce((s, l) => s + D[l.id], 0).toFixed(0)} s`);
  }
} else if (accion === "generar") {
  for (const p of partes) {
    fs.mkdirSync(dir(p), { recursive: true }); const completo = dir(p, "_completo.wav"), nota = dir(p, "_completo.json"), texto = g[p].map((l) => l.texto).join("\n\n");
    const pedido = { texto, voz: c.voz, modelo: c.modeloVoz };
    if (fs.existsSync(completo) && fs.existsSync(nota) && JSON.stringify(leer(nota)) === JSON.stringify(pedido)) console.log(`${p}: el audio ya está hecho con este texto; no gasto cupo`);
    else { await tts(texto, completo); escribir(nota, pedido); }
    partir(p, g[p], cortes(p, g[p]));
  }
  console.log("Ahora: node motor/voz.mjs verificar");
} else if (accion === "cortar") {
  const [p, ...t] = resto; if (!g[p] || t.length !== g[p].length - 1 || t.some((x) => !(+x > 0))) salir(`Uso: cortar <parte> y ${g[p] ? g[p].length - 1 : "N-1"} tiempos en segundos`);
  partir(p, g[p], [0, ...t.map(Number), duracion(dir(p, "_completo.wav"))]);
} else if (accion === "frase") {
  const p = Object.keys(g).find((k) => g[k].some((l) => l.id === resto[0])) ?? salir("No existe la frase " + resto[0]), l = g[p].find((x) => x.id === resto[0]);
  fs.mkdirSync(dir(p), { recursive: true }); await tts(l.texto, dir(p, l.id + ".wav")); console.log(`${l.id}: ${guardar(p, [l], "gemini")[l.id].toFixed(1)} s`);
} else if (accion === "verificar") {
  // Una petición por frase: en lote el modelo junta respuestas y parece que todo está recorrido.
  let malas = 0;
  for (const p of partes) { const o = leer(dir(p, "origen.json"));
    for (const l of g[p]) {
      if (o[l.id]?.tipo !== "gemini") { malas++; console.log(`  FALTA   ${l.id} (sin voz real)`); continue; }
      const t = (await pedir(c.modelosOido ?? ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"], { contents: [{ parts: [{ text: `Transcribe literalmente este audio en ${c.idioma}. Solo el texto, con los números en palabras.` }, { inline_data: { mime_type: "audio/wav", data: fs.readFileSync(dir(p, l.id + ".wav")).toString("base64") } }] }], generationConfig: { temperature: 0 } }, 30)).map((x) => x.text ?? "").join(" ").trim();
      const s = parecido(l.texto, t), ok = s > 0.85; malas += !ok; console.log(`  ${ok ? "ok     " : "REVISAR"} ${l.id} ${s.toFixed(2)}` + (ok ? "" : `\n     guion: ${l.texto}\n     audio: ${t}`)); await dormir(1);
    } }
  console.log(malas ? `${malas} por revisar` : "Todo cuadra con el guion. El tono lo juzga una persona: voz.mjs repaso"); process.exitCode = malas ? 1 : 0;
} else if (accion === "repaso") {
  const fs_ = partes.flatMap((p) => g[p].map((l) => dir(p, l.id + ".wav")));
  ffmpeg([...fs_.flatMap((f) => ["-i", f]), "-filter_complex", fs_.map((_, i) => `[${i}:a]apad=pad_dur=0.6[a${i}];`).join("") + fs_.map((_, i) => `[a${i}]`).join("") + `concat=n=${fs_.length}:v=0:a=1[a]`, "-map", "[a]", "-q:a", "3", en("voz", "repaso.mp3")]);
  console.log(`${en("voz", "repaso.mp3")} · ${duracion(en("voz", "repaso.mp3")).toFixed(0)} s`);
} else if (accion === "muestras") {
  fs.mkdirSync(en("voz", "muestras"), { recursive: true });
  for (const v of resto) { await tts("Hola. En este video te enseño cómo usar tu nueva aplicación, paso a paso.", en("voz", "muestras", path.basename(v) + ".wav"), v); console.log(`voz/muestras/${v}.wav`); }
} else salir("Acciones: borrador, generar, verificar, repaso, frase, cortar, muestras");

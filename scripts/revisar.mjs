// Dice qué falta antes de grabar. No muestra el valor de ninguna llave.
import fs from "node:fs";
import { config, en, ffmpegRuta } from "./herramientas.mjs";
let mal = 0; const di = (ok, t, arreglo = "") => { if (!ok) mal++; console.log(`${ok ? "✓" : "✗"} ${t}${ok || !arreglo ? "" : " → " + arreglo}`); };
const [a, b] = process.versions.node.split(".").map(Number);
di(a > 20 || (a === 20 && b >= 12), `Node ${process.versions.node}`, "instala Node 20.12 o más nuevo");
di(!!ffmpegRuta(), "ffmpeg con subtítulos", "npm i -D ffmpeg-static");
try { const { chromium } = await import("playwright"); di(fs.existsSync(chromium.executablePath()), "navegador para grabar", "npx playwright install chromium"); } catch { di(false, "Playwright", "npm i -D playwright@latest"); }
const k = process.env.GEMINI_API_KEY;
if (!k) di(false, "llave de Google (GEMINI_API_KEY)", "córrelo tú en tu terminal: node motor/llave.mjs. Sin ella puedes ensayar con `voz.mjs borrador`");
else { const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": k } }).catch(() => null);
  di(r?.status === 200, `llave de Google responde (${r?.status ?? "sin conexión"})`, "genera otra en aistudio.google.com/apikey");
  if (r?.ok) { const m = (await r.json()).models.map((x) => x.name.replace("models/", "")); di(m.includes(config().modeloVoz), `modelo de voz ${config().modeloVoz}`, "elige otro en video.json (modeloVoz): " + m.filter((x) => x.includes("tts")).join(", ")); } }
di(/^\.env$/m.test(fs.existsSync(en(".gitignore")) ? fs.readFileSync(en(".gitignore"), "utf8") : ""), ".gitignore cubre .env", "agrégalo");
const c = config();
if (c.url) { const r = await fetch(c.url, { redirect: "manual" }).catch(() => null); di(!!r && r.status < 500, `la app contesta en ${c.url}`, "levántala, o corrige url en video.json"); }
console.log(mal ? `\n${mal} cosa(s) por resolver` : "\nTodo listo"); process.exitCode = mal ? 1 : 0;

// Graba UNA parte: abre la app, pone puntero, clics, marcas y (si hay) mascota, y corre tu escena al ritmo de la voz.
// Uso, en partes/<parte>.mjs:
//   import { grabar } from "../motor/motor.mjs";
//   await grabar({ parte: "pedidos", inicio: "/pedidos", extra: { ped02: 1.5, "ped03:antes": 1 }, escena: async (h) => { … } });
// Deja tomas/<parte>/crudo.webm y tiempos.json, listos para componer.mjs.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { AQUI, RAIZ, config, guion as leerGuion, en as ruta, leer, escribir, salir } from "./herramientas.mjs";

// Las escenas escriben de verdad (altas, ventas, borrados). Solo se graba en local, o en un entorno que la persona
// confirmó como de demo poniendo su dominio exacto en video.json → "entornoDemo".
export function revisarDestino(c) {
  const h = new URL(c.url).hostname;
  if (["localhost", "127.0.0.1", "[::1]"].includes(h) || h.endsWith(".localhost") || c.entornoDemo === h) return;
  salir(`${h} no es local. No grabo ahí porque la escena escribe datos. Si es un entorno de DEMO (no producción), confírmalo con la persona y pon "entornoDemo": "${h}" en video.json.`);
}
function mascotaDe(m) {
  if (!m || m === "ninguna") return null;
  if (m === "robot") return { svg: fs.readFileSync(path.join(AQUI, "robot.svg"), "utf8") };
  const f = ruta(m); if (!fs.existsSync(f)) salir("No encuentro la mascota " + f);
  const ext = path.extname(f).slice(1).toLowerCase();
  return ext === "svg" ? { svg: fs.readFileSync(f, "utf8") } : { img: `data:image/${ext === "jpg" ? "jpeg" : ext};base64,${fs.readFileSync(f).toString("base64")}` };
}

export async function grabar({ parte, inicio: rutaInicio = "/", extra = {}, pausa = 0.6, cola = 2, sesion = "sesion.json", cookies = [], preparar, escena }) {
  const { chromium } = await import("playwright"), c = config(); revisarDestino(c);
  const guion = leerGuion()[parte] ?? salir(`No existe la parte "${parte}" en guion.json`), dirVoz = ruta("voz", parte), dir = ruta("tomas", parte);
  if (!fs.existsSync(path.join(dirVoz, "duraciones.json"))) salir(`Falta la voz de "${parte}": node motor/voz.mjs borrador ${parte} (ensayo) o generar ${parte}`);
  const dur = leer(path.join(dirVoz, "duraciones.json")), boca = leer(path.join(dirVoz, "boca.json")), origen = leer(path.join(dirVoz, "origen.json"));
  for (const l of guion) if (origen[l.id]?.texto !== l.texto) salir(`La voz de "${l.id}" no corresponde al texto actual del guion. Vuelve a generarla.`);
  for (const k of Object.keys(extra)) if (!guion.some((l) => l.id === k.replace(/:antes$/, ""))) salir(`extra menciona "${k}", que no está en el guion`);
  if (c.reinicio) { console.log("· reinicio: " + c.reinicio); execSync(c.reinicio, { cwd: RAIZ, stdio: "inherit" }); }
  fs.mkdirSync(dir, { recursive: true });

  const inicio = {}; let t = 0.8;
  for (const l of guion) { t += extra[l.id + ":antes"] ?? 0; inicio[l.id] = t; t += dur[l.id] + pausa + (extra[l.id] ?? 0); }
  const FIN = t + cola, texto = Object.fromEntries(guion.map((l) => [l.id, l.texto]));
  // Segundo aproximado en que la voz dice `trozo` dentro de la frase (proporcional a las letras).
  const en = (id, trozo) => { const i = texto[id]?.indexOf(trozo) ?? -1; if (i < 0) throw new Error(`"${trozo}" no está en ${id}`); return inicio[id] + (i / texto[id].length) * dur[id]; };

  const W = 1920, H = 1080, b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, bypassCSP: true, storageState: fs.existsSync(ruta(sesion)) ? ruta(sesion) : undefined, recordVideo: { dir: path.join(dir, "tmp-video"), size: { width: W, height: H } } });
  if (cookies.length) await ctx.addCookies(cookies);
  await ctx.addInitScript((v) => { window.__video = v; }, { colores: c.colores, mascota: mascotaDe(c.mascota) });
  await ctx.addInitScript(fs.readFileSync(path.join(AQUI, "capa.js"), "utf8"));
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const tVideo = Date.now(), problemas = [], retrasos = [], dichas = new Set();
  p.on("pageerror", (e) => problemas.push("error en la app: " + e.message.split("\n")[0]));
  if (preparar) await preparar(p);
  await p.goto(new URL(rutaInicio, c.url).href, { waitUntil: "networkidle", timeout: 30000 }).catch((e) => problemas.push("al abrir: " + e.message.split("\n")[0]));
  await p.waitForTimeout(1200);
  const T0 = Date.now(); let mx = W / 2, my = H / 2; await p.mouse.move(mx, my);
  const seg = () => h.ahora().toFixed(1) + "s ";

  const h = {
    p, inicio, dur, en,
    ahora: () => (Date.now() - T0) / 1000,
    async hasta(s, nota = "") { const f = s - h.ahora(); if (f > 0) await p.waitForTimeout(f * 1000); else if (f < -0.4) retrasos.push(`${nota || s.toFixed(1)}: ${(-f).toFixed(1)} s tarde`); },
    async frase(id) { if (!(id in inicio)) throw new Error(`la frase ${id} no está en "${parte}"`); dichas.add(id); await h.hasta(inicio[id], id); await p.evaluate((env) => window.__hablar?.(env, 30), boca[id]); },
    async ir(x, y, ms = 700) { const n = Math.max(8, Math.round(ms / 16)), x0 = mx, y0 = my; for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; await p.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); await p.waitForTimeout(16); } mx = x; my = y; },
    async caja(loc, que) { const t0 = Date.now(); await loc.scrollIntoViewIfNeeded({ timeout: 2500 }).catch(() => {}); const r = await loc.boundingBox({ timeout: 2500 }).catch(() => null);
      if (!r) problemas.push(`${seg()}no pude ${que} ${loc}`); else if (Date.now() - t0 > 1200) problemas.push(`${seg()}tardó en aparecer ${loc}`); return r; },
    async a(loc, ms = 700) { const r = await h.caja(loc, "señalar"); if (r) await h.ir(r.x + r.width / 2, r.y + r.height / 2, ms); return !!r; },
    async clic(loc, { ms = 700 } = {}) { if (await h.a(loc, ms)) await p.mouse.click(mx, my); },
    async escribir(loc, txt, delay = 80) { await loc.pressSequentially(txt, { delay }); },
    // Selecciona y escribe encima. Con Backspace fallan los campos que al quedar vacíos se rellenan solos.
    async reemplazar(loc, txt, delay = 100) { await h.clic(loc, { ms: 600 }); await loc.selectText(); await h.escribir(loc, txt, delay); },
    async marcar(loc, ms = 2500) { const r = await h.caja(loc, "marcar"); if (r) await p.evaluate(([x, y, w, a, ms]) => { window.__marcar?.(x, y, w, a, ms); window.__apuntar?.(x + w / 2, y + a / 2); }, [r.x, r.y, r.width, r.height, ms]); },
    globo: (t, ms = 2600) => p.evaluate(([t, m]) => window.__globo?.(t, m), [t, ms]),
    sello: (t) => p.evaluate((t) => window.__sello?.(t), t),
    reposo: () => p.evaluate(() => window.__apuntar?.(null)),
    async ocultar(loc) { await loc.waitFor({ timeout: 4000 }).catch(() => {}); if (await loc.count()) await loc.first().evaluate((e) => { e.style.display = "none"; }); else problemas.push(`${seg()}no había qué ocultar ${loc}`); },
  };
  let fallo = false;
  try { await escena(h); } catch (e) { fallo = true; problemas.push("FALLÓ la escena: " + e.message.split("\n")[0]); await p.screenshot({ path: path.join(dir, "error.png") }).catch(() => {}); }
  const sin = guion.filter((l) => !dichas.has(l.id)); if (sin.length) problemas.push("frases sin h.frase(): " + sin.map((l) => l.id).join(", "));
  await h.hasta(FIN, "fin"); const offset = (T0 - tVideo) / 1000, video = p.video();
  await ctx.close(); await b.close();
  fs.copyFileSync(await video.path(), path.join(dir, "crudo.webm")); fs.rmSync(path.join(dir, "tmp-video"), { recursive: true, force: true });
  escribir(path.join(dir, "tiempos.json"), { offset, fin: FIN, inicio, dur: Object.fromEntries(guion.map((l) => [l.id, dur[l.id]])) });
  if (problemas.length) console.log("PASOS CON PROBLEMA:\n  " + problemas.join("\n  "));
  console.log(`${parte}: ${FIN.toFixed(1)} s` + (retrasos.length ? ` · acciones tarde → ${retrasos.join("; ")}` : " · todo a tiempo"));
  if (fallo || problemas.length) process.exitCode = 1;
  return { problemas, retrasos, fin: FIN };
}

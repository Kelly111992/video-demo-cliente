// Capturas de la app para el guion visual. Uso: node motor/capturar.mjs inicio=/ pedidos=/pedidos [--ver "Agregar pedido"]… [--sesion sesion.json]
// --ver imprime dónde está ese texto, en %, listo para copiarlo a "marca" en guion.json.
import { chromium } from "playwright";
import fs from "node:fs";
import { config, en, salir } from "./herramientas.mjs";
import { revisarDestino } from "./motor.mjs";
const a = process.argv.slice(2), i = a.indexOf("--sesion"), s = i >= 0 ? a.splice(i, 2)[1] : "sesion.json";
const ver = []; for (let k; (k = a.indexOf("--ver")) >= 0;) ver.push(a.splice(k, 2)[1]);
const c = config(); revisarDestino(c); if (!a.length) salir("Uso: capturar.mjs nombre=/ruta …");
fs.mkdirSync(en("capturas"), { recursive: true });
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, storageState: fs.existsSync(en(s)) ? en(s) : undefined })).newPage();
for (const x of a) { const k = x.indexOf("="), n = x.slice(0, k); if (!/^[\w-]+$/.test(n)) salir(`Nombre no válido en "${x}"`);
  await p.goto(new URL(x.slice(k + 1), c.url).href, { waitUntil: "networkidle" }).catch((e) => console.log("  ojo: " + e.message.split("\n")[0])); await p.waitForTimeout(700);
  await p.screenshot({ path: en("capturas", n + ".jpg"), type: "jpeg", quality: 80 }); console.log(`capturas/${n}.jpg  ←  ${p.url()}`);
  for (const t of ver) { const r = await p.getByText(t).or(p.getByPlaceholder(t)).first().boundingBox({ timeout: 2000 }).catch(() => null); console.log(`  "${t}": ${r ? `[${[r.x / 19.2 - 0.5, r.y / 10.8 - 0.8, r.width / 19.2 + 1, r.height / 10.8 + 1.6].map((v) => v.toFixed(1)).join(", ")}]` : "no está en esta pantalla"}`); } }
await b.close();

// Abre la app para entrar con el USUARIO DE DEMO y guarda la sesión. La corre la persona en su terminal.
// Uso: node motor/sesion.mjs [sesion-vendedor.json]
import { chromium } from "playwright";
import { config, en, salir } from "./herramientas.mjs";
import { revisarDestino } from "./motor.mjs";
if (!process.stdin.isTTY) salir("Córrelo tú en una terminal normal: node motor/sesion.mjs");
const f = process.argv[2] ?? "sesion.json"; if (!/^sesion[\w-]*\.json$/.test(f)) salir("El archivo debe llamarse sesion….json (así git lo ignora)");
const c = config(); revisarDestino(c);
const b = await chromium.launch({ headless: false }), ctx = await b.newContext({ viewport: null });
await (await ctx.newPage()).goto(c.url);
console.log("Entra con el usuario de demo en la ventana que se abrió. Cuando ya estés dentro, regresa aquí y da Enter.");
await new Promise((ok) => process.stdin.once("data", ok)); process.stdin.pause();
await ctx.storageState({ path: en(f) }); await b.close();
console.log(`✓ Sesión guardada en ${f}. Trátala como contraseña; si vence, repite este paso.`);

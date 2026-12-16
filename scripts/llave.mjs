// Guarda la llave de Google en .env sin mostrarla. La corre la persona en SU terminal, no el agente.
import fs from "node:fs";
import { en, salir } from "./herramientas.mjs";
if (!process.stdin.isTTY) salir("Córrelo tú en una terminal normal (aquí no se puede teclear): node motor/llave.mjs");
console.log("1. Abre https://aistudio.google.com/apikey con tu cuenta de Google\n2. Crea una llave (es gratis, no pide tarjeta) y cópiala\n3. Pégala aquí y da Enter. No se va a ver.\n");
process.stdout.write("Llave: ");
const k = await new Promise((ok) => {
  let t = ""; process.stdin.setRawMode(true); process.stdin.setEncoding("utf8");
  process.stdin.on("data", (d) => { for (const c of d) { if (c === "\r" || c === "\n") { process.stdin.setRawMode(false); process.stdin.pause(); return ok(t.trim()); } if (c === "\u0003") process.exit(1); t = c === "\u007f" ? t.slice(0, -1) : t + c; } });
});
console.log("");
if (!/^[\w.-]{20,}$/.test(k)) salir("Eso no parece una llave. No guardé nada.");
const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models", { headers: { "x-goog-api-key": k } }).catch(() => null);
if (r?.status !== 200) salir(`Google no la aceptó (${r?.status ?? "sin conexión"}). No guardé nada.`);
const ig = fs.existsSync(en(".gitignore")) ? fs.readFileSync(en(".gitignore"), "utf8") : "";
if (!/^\.env$/m.test(ig)) fs.writeFileSync(en(".gitignore"), ig + "\n.env\n");
const env = fs.existsSync(en(".env")) ? fs.readFileSync(en(".env"), "utf8").replace(/^GEMINI_API_KEY=.*\r?\n?/gm, "") : "";
fs.writeFileSync(en(".env"), env + (env && !env.endsWith("\n") ? "\n" : "") + `GEMINI_API_KEY=${k}\n`, { mode: 0o600 });
console.log("✓ Funciona y quedó guardada en .env (git la ignora).");

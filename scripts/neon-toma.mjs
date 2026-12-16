// Base de demo reiniciable en Neon: antes de cada toma borra la rama desechable y la vuelve a sacar de la
// rama "base" (la que dejaste preparada con datos de demo). Así cada toma empieza igual aunque la anterior
// haya dado de alta productos, cobrado ventas, etc.
//
// Por qué borrar y recrear en vez de "restore": restaurar crea una rama de respaldo automática y el plan
// gratis tiene un límite de ~10 ramas por proyecto; con el límite lleno, restore falla (BRANCHES_LIMIT_EXCEEDED).
//
// Variables (en el .env del proyecto del video):
//   NEON_API_KEY      llave de Neon (puede ser de organización limitada a un proyecto: usa /projects/{id}/...)
//   NEON_PROJECT_ID   proyecto
//   BASE_BRANCH       id de la rama base preparada (nunca se borra)
//   TOMA_NOMBRE       nombre de la rama desechable (default "video-toma")
//   TOMA_BRANCH       id actual de la toma (lo escribe este script)
//   TOMA_URL          cadena de conexión con pooler (la escribe este script; NO se imprime)
// Uso: node --env-file=.env motor/neon-toma.mjs .env   (ver references/base-de-demo.md)
import fs from "node:fs";

const ENV = process.argv[2] ?? ".env";
const { NEON_API_KEY, NEON_PROJECT_ID, BASE_BRANCH, TOMA_BRANCH } = process.env;
const TOMA = process.env.TOMA_NOMBRE || "video-toma";
if (!NEON_API_KEY || !NEON_PROJECT_ID || !BASE_BRANCH) throw new Error("Faltan NEON_API_KEY, NEON_PROJECT_ID o BASE_BRANCH");

const api = async (metodo, ruta, cuerpo) => {
  const r = await fetch(`https://console.neon.tech/api/v2/projects/${NEON_PROJECT_ID}${ruta}`, {
    method: metodo, body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    headers: { Authorization: `Bearer ${NEON_API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${metodo} ${ruta} → ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return j;
};
const esperar = async (ops) => {
  for (const op of ops ?? []) for (let i = 0; i < 60; i++) {
    const { operation } = await api("GET", `/operations/${op.id}`);
    if (["finished", "skipped"].includes(operation.status)) break;
    if (["failed", "error", "cancelled"].includes(operation.status)) throw new Error(`operación ${operation.action}: ${operation.status}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
};

// 1. Borrar la toma anterior SOLO si de verdad es la toma desechable hija de la base.
if (TOMA_BRANCH) {
  const { branch } = await api("GET", `/branches/${TOMA_BRANCH}`).catch(() => ({}));
  if (branch) {
    if (branch.name !== TOMA || branch.parent_id !== BASE_BRANCH) throw new Error(`No borro "${branch.name}": no es ${TOMA} hija de la base`);
    await esperar((await api("DELETE", `/branches/${branch.id}`)).operations);
  }
}
// 2. Sacarla otra vez de la base.
const j = await api("POST", "/branches", { branch: { name: TOMA, parent_id: BASE_BRANCH }, endpoints: [{ type: "read_write" }] });
await esperar(j.operations);
const u = new URL(j.connection_uris[0].connection_uri);
u.hostname = u.hostname.replace(/^([^.]+)/, "$1-pooler");
u.searchParams.set("sslmode", "require");
let env = fs.existsSync(ENV) ? fs.readFileSync(ENV, "utf8") : "";
env = env.replace(/^TOMA_(URL|BRANCH)=.*\n?/gm, "") + `TOMA_URL='${u}'\nTOMA_BRANCH='${j.branch.id}'\n`;
fs.writeFileSync(ENV, env, { mode: 0o600 });
console.log(`${TOMA} nueva: ${j.branch.id} (copia limpia de ${BASE_BRANCH})`);

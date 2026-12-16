# Dónde grabar: copia con datos de ejemplo

**El motor solo graba en local.** Si la app de demo vive en internet, confirma con la persona que no es producción y pon su dominio exacto en `video.json`: `"entornoDemo": "demo.ejemplo.com"`. Es una declaración de la persona; no la pongas por tu cuenta para saltarte el aviso.

Ojo: una app en local puede estar conectada a la base de **producción**. Antes de grabar revisa a qué base apunta (el nombre del servidor, sin imprimir la contraseña) y confírmalo con la persona.

## Datos que se reinician
Cada toma debe empezar igual, aunque la anterior haya creado o borrado cosas. Lo más simple que sirva:
1. Un comando de datos de ejemplo del proyecto (`db:seed`, `db:reset`). Ponlo en `video.json` como `"reinicio"` y el motor lo corre antes de cada parte. Como borra datos, primero comprueba contra qué base corre y pide permiso.
2. Una base local (Docker, SQLite, Supabase local) con una copia de respaldo que se restaura.
3. **Neon**: una rama base con datos bonitos y otra desechable que se recrea. En `.env`: `NEON_API_KEY`, `NEON_PROJECT_ID`, `BASE_BRANCH`. `node --env-file=.env motor/neon-toma.mjs .env` borra y recrea solo la rama `video-toma` hija de esa base; pide permiso la primera vez. Después aplica migraciones si la base es vieja y arranca la app con `TOMA_URL`.

Si la copia salió de datos reales, cambia nombres, teléfonos, correos y montos antes de grabar. Prepara los datos para que se vea bien cada escena: nombres creíbles, ninguna "prueba 123".

## Entrar sin contraseñas reales
La persona corre en su terminal `node motor/sesion.mjs`, entra con el usuario de demo en la ventana que se abre y da Enter. Queda `sesion.json`, que git ignora y se trata como contraseña. Para otro rol: `node motor/sesion.mjs sesion-vendedor.json` y `sesion: "sesion-vendedor.json"` en la parte. Si la app vuelve a pedir entrada, la sesión venció.

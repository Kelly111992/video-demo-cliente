# video-demo-cliente

*[Read in English](README.en.md)*

Skill para Claude Code que hace videos de tus apps para enseñárselos al cliente: la app real en uso, con voz en español, subtítulos, recuadros sobre lo importante y portada. Tú dices qué quieres explicar; Claude escribe el guion, graba y arma el video.

## Instalar (una vez)
Pégale esto a Claude Code:

> Instala de forma global la skill de https://github.com/Kelly111992/video-demo-cliente : clónala en la carpeta `.claude/skills/video-demo-cliente` de mi usuario y dime si quedó.

O a mano:
```
git clone https://github.com/Kelly111992/video-demo-cliente.git ~/.claude/skills/video-demo-cliente
```
Abre una sesión nueva de Claude Code para que la vea. Para actualizarla: `git -C ~/.claude/skills/video-demo-cliente pull`.

Necesitas Node 20.12 o más nuevo y git. Lo demás (navegador para grabar y, si te falta, ffmpeg) se instala solo en la carpeta de cada video.

## Usar
En Claude Code, en tus palabras:

> Hazme un video para enseñarle al cliente cómo se registra un pedido. La app está en ~/proyectos/pedidos.

1. **Te pregunta** qué quieres explicar, quién lo va a ver, dónde corre la app, duración, voz, mascota y marca.
2. **Te enseña el guion** en una página (`guion.html`). Cambia lo que quieras: aquí no cuesta nada.
3. **Ensaya** la grabación sin voz.
4. **Genera la voz.** Escúchala, sobre todo los nombres.
5. **Te entrega el MP4** en la carpeta `salida/` del video.

## Tu llave de Google (gratis)
La primera vez, en la carpeta del video y en **tu** terminal:
```
node motor/llave.mjs
```
Te dice dónde crearla, la prueba y la guarda en `.env`. No la pegues en el chat. Cada quien usa la suya: el cupo gratis es diario y alcanza para pocos videos al día.

**No metas información confidencial ni datos personales en el guion.** Con la llave gratis, Google puede usar lo que recibe y lo pueden leer personas.

## Probar que todo funciona
```
node ~/.claude/skills/video-demo-cliente/scripts/iniciar.mjs ~/video-prueba --ejemplo
cd ~/video-prueba
node app.mjs                     # app de ejemplo; déjala corriendo y abre otra terminal aquí
node motor/voz.mjs borrador      # sin gastar cupo
node partes/pedidos.mjs && node motor/componer.mjs && node motor/unir.mjs
```
Sale un video de 25 segundos, sin voz, en `salida/`.

## Reglas
- Se graba en una copia con datos de ejemplo, nunca en producción: las escenas sí guardan y borran.
- Mira el video completo antes de mandarlo. Claude revisa las imágenes y el texto de la voz, pero no puede oír el tono.
- Por WhatsApp, mándalo como documento para que no pierda calidad.

## Qué hay aquí
`SKILL.md` son las instrucciones para Claude, `references/` el detalle, `scripts/` los programas que se copian a cada video y `assets/ejemplo/` una app de prueba con datos inventados.

## Licencia
[MIT](LICENSE): cualquiera puede usarla, cambiarla y compartirla, siempre que conserve el aviso de autoría.

---
name: video-demo-cliente
description: Hace un video de una app web para enseñársela a un cliente o capacitar a su gente. Graba la app real en uso, con puntero visible, recuadros sobre lo importante, voz en español (Gemini, con llave gratis), subtítulos, portada y, si se quiere, una mascota. Empieza preguntando qué se quiere explicar y a quién, y arma un guion visual para aprobar antes de grabar. Úsala siempre que alguien pida "un video de la app", "un demo en video", "enseñarle al cliente lo que hicimos", "video de cómo se usa", "video tutorial", "video de capacitación", "video para la junta" o "explicar esta función en video", aunque no diga "skill". No es para reels o anuncios verticales, ni para animaciones sin una app real, ni para editar un video ya grabado.
---

# Video de una app para el cliente

Entregas un MP4 horizontal 1080p donde se ve la app de verdad funcionando, con una voz que explica cada paso. El orden de abajo importa: cambiar una frase en el guion no cuesta nada; cambiarla después cuesta cupo de voz y volver a grabar.

Responde en el idioma y tono de la persona. Quien pide el video suele ser desarrollador, pero quien lo ve no: la voz habla como le hablarías a alguien que nunca ha abierto la app.

## 1. Preguntar qué quiere explicar

Es lo primero, antes de leer código o instalar nada. Si el pedido ya contesta algo, no lo repitas; confírmalo en una línea. Pregunta en una sola tanda (con AskUserQuestion si existe), con una recomendación en cada punto:

1. **Qué quiere explicar.** Qué función o recorrido, y qué debe saber hacer o entender la persona al terminar el video. Esa frase es el objetivo y decide qué escenas sobran.
2. **Quién lo va a ver** (dueño, empleados, alguien que todavía no compra) y dónde: junta, WhatsApp, capacitación. De ahí salen el usuario con el que se graba, si se ven precios o costos, y el tono.
3. **Dónde corre la app para grabar.** Carpeta del proyecto, cómo se levanta, y si hay usuario y datos de demo.
4. **Duración.** Recomienda 1 a 3 min para una función y hasta 5 para un recorrido; si pide más, propón varios videos.
5. **Voz y mascota.** Voz Charon (hombre) o Kore (mujer), u otra. Mascota: ninguna (lo normal), el robot incluido, o la de su marca (SVG o PNG).
6. **Marca.** Nombre del cliente como debe aparecer, colores y logo.

No inventes nombres, cifras, precios, datos fiscales ni promesas del producto. Lo que no te den va en `pendientes` y se ve en el guion.

## 2. Crear el proyecto

Una carpeta por video, fuera del repo de la app. `<skill>` es la carpeta de este archivo:
```
node <skill>/scripts/iniciar.mjs <carpeta>      # copia los programas a motor/, instala Playwright y, si falta, ffmpeg
cd <carpeta> && node motor/revisar.mjs           # dice qué falta
```
Llena `video.json`: `cliente`, `titulo`, `subtitulo`, `objetivo`, `url`, `mascota` (`ninguna`, `robot` o ruta), `voz`, `logo`, `colores` (`fondo`, `texto`, `acento`, `marca`), `partes` (`[{id, titulo}]`, en orden) y `pendientes`.

**La llave de Google la guarda la persona, no tú.** Pídele que corra `node motor/llave.mjs` en su propia terminal; ahí dice dónde sacarla gratis. Nunca le pidas que la pegue en el chat ni abras `.env`: lo que entra a la conversación queda guardado. `revisar.mjs` te dice si funciona sin mostrarla. Mientras no haya llave puedes avanzar hasta el paso 5 con voz de borrador.

**Con la llave gratis, Google puede usar lo que se le manda y lo pueden leer personas.** Por eso el guion no lleva datos personales ni confidenciales del cliente; si hacen falta, se usa una llave con facturación. Díselo a la persona una vez.

## 3. Conocer la app y preparar los datos

Lee el código de las pantallas que salen: el guion usa los textos exactos de los botones y describe lo que la app hace hoy, no lo que se planea. Si vas a explicar "lo nuevo", sácalo del historial de git.

Graba siempre sobre una copia con datos de ejemplo, porque las escenas escriben de verdad (altas, ventas, borrados) y porque los datos reales de otras personas no deben salir en un video. Lee `references/base-de-demo.md`: cómo tener datos que se reinician, cómo entrar sin contraseñas reales y por qué el motor se niega a grabar fuera de local.

## 4. Guion visual para aprobar

Toma capturas y escribe `guion.json` (frases por parte; modelo en `assets/ejemplo/guion.json`):
```
node motor/capturar.mjs pedidos=/pedidos --ver "Agregar pedido"    # --ver da la posición exacta para "marca"
node motor/guion-visual.mjs                                         # guion.html, una página con todo
```
- Una idea por escena, 3 a 12 escenas por parte. Frases de 8 a 25 palabras: una frase suelta muy corta confunde el corte del audio.
- Cuenta un trabajo completo ("llega un pedido y lo entregas"), no un paseo por los menús.
- Si algo es de ejemplo o simulado, se dice o se marca con un sello.
- Si el video cubre solo una parte, el cierre no da a entender que la app es solo eso.

Enséñale `guion.html` a la persona y ajusta hasta que lo apruebe. No generes voz antes.

## 5. Ensayar sin gastar voz

```
node motor/voz.mjs borrador              # silencios con la duración estimada
node partes/<parte>.mjs                  # graba; debe decir "todo a tiempo"
node motor/componer.mjs <parte>
```
Escribe cada `partes/<parte>.mjs` con `references/grabar.md` (acciones disponibles y tropiezos comunes) y `assets/ejemplo/partes/pedidos.mjs` de modelo. Abre `tomas/<parte>/mosaico.png` y míralo: marcas en su lugar, textos completos, ventanas que no se cierran antes de tiempo, nada tapado. Corrige aquí, que es gratis.

## 6. Voz real

```
node motor/voz.mjs generar               # una petición por parte
node motor/voz.mjs verificar             # compara lo que dice el audio con el guion
node motor/voz.mjs repaso                # voz/repaso.mp3
```
Tú no puedes oír el audio. Pídele a la persona que escuche el repaso, sobre todo nombres y marcas, antes de la toma final. Si algo falla (cupo, cortes recorridos, pronunciación), ve a `references/voz.md`.

## 7. Toma final y entrega

Vuelve a grabar cada parte (los tiempos cambiaron con la voz real) y compón; luego `node motor/unir.mjs`, que deja el video en `salida/`. Mira cada `mosaico.png` y `salida/mosaico-final.png`.

Al entregar di:
- la ruta del archivo, la duración y qué enseña;
- qué comprobaste: cuadros revisados, frases verificadas, dónde se grabó;
- qué no comprobaste (el tono de la voz) y qué es simulado o sigue pendiente;
- que lo vean completo antes de mandarlo y que por WhatsApp va como **documento**, para que no pierda nitidez.

No lo envíes ni lo publiques tú sin que te lo pidan.

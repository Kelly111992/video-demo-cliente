# Escribir y grabar una escena

Cada parte es un archivo `partes/<parte>.mjs` que llama a `grabar({ parte, inicio, extra, cola, sesion, cookies, preparar, escena })`.

- `inicio`: ruta donde abre. `sesion`: archivo de sesión (por defecto `sesion.json`, si existe).
- `extra`: segundos de aire. `{ ped02: 1.5 }` después de esa frase; `{ "ped03:antes": 1 }` antes, para cambiar de pantalla sin que la voz hable encima.
- `preparar(p)`: algo con la página antes de abrir la app (por ejemplo, simular la respuesta de un servicio externo con `p.route`; si lo haces, se dice al entregar).

## Acciones
| Acción | Qué hace |
|---|---|
| `await h.frase("ped01")` | Espera su momento y arranca la frase. Cada frase del guion se llama una vez. |
| `await h.hasta(h.en("ped01", "Arriba"))` | Espera a que la voz diga ese trozo. Así la acción cae con la palabra. |
| `await h.hasta(h.inicio.ped01 + h.dur.ped01)` | Espera a que termine la frase. |
| `h.clic(loc)`, `h.a(loc)` | Mueve el puntero y hace clic, o solo señala. |
| `h.escribir(loc, "texto", 60)` | Teclea letra por letra (ms por letra). |
| `h.reemplazar(loc, "20")` | Selecciona lo que hay y escribe encima. |
| `h.marcar(loc, 2500)` | Recuadro alrededor; la mascota le apunta. |
| `h.globo("¡Listo!")` | Globo corto de texto. |
| `h.sello("Datos de ejemplo")`, `h.sello("")` | Etiqueta arriba a la derecha; con vacío se quita. |
| `h.ocultar(loc)` | Esconde algo que no viene al caso (p. ej. "Cámara no disponible"). |
| `h.p` | La página de Playwright, para todo lo demás. |

`loc` es un locator de Playwright: `h.p.getByRole("button", { name: "Guardar" })`.

## Leer el resultado
- **PASOS CON PROBLEMA**: un elemento no apareció o la app lanzó un error. Se arregla siempre; suele ser un texto de botón incompleto.
- **acciones tarde**: lo anterior duró más que la voz. Escribe más rápido, empieza la acción antes o agrega `extra`.
- Si la escena falla, queda `tomas/<parte>/error.png`.

## Tropiezos que ya costaron una vuelta
- Busca los botones por su texto real completo o con una expresión regular. "Guardar y seguir" puede ser "Guardar 2 piezas y seguir con…".
- Una marca "flotando" es que la pantalla cambió mientras seguía visible: márcala menos tiempo o después del cambio.
- Cierra ventanas y avisos después del trozo de voz que los menciona, no antes.
- El sello puede tapar avisos que salen arriba a la derecha: quítalo en esa escena.
- Si la app usa `<dialog>` nativo a pantalla, el puntero y las marcas pueden quedar debajo: revísalo en el mosaico.
- Levanta la app compilada (`build` y `start`), no en modo desarrollo: va más rápida y no salen indicadores. Vuelve a compilar si cambió, o grabarás la versión vieja.
- La primera toma puede ir lenta mientras la base "despierta". Repítela antes de cambiar tiempos.

## Mascota propia
En `video.json`, `"mascota": "mascota.svg"` (o `.png`). Con PNG se mueve un poco al hablar. Con SVG de `viewBox="0 0 200 230"` cobra vida si sus piezas llevan estas clases: `boca` (una `ellipse`), `sonrisa`, `ojo`, `brillo` y `brazo` (dibujado hacia la derecha desde el hombro, con `data-hombro="50,140"` para decir dónde está; conviene el brazo izquierdo, porque la mascota va en la esquina derecha). `motor/robot.svg` sirve de modelo. Que voz y personaje combinen, y que la persona tenga derecho a usar ese dibujo.

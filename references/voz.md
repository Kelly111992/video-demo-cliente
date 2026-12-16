# Voz con Gemini

**Cupo gratis.** Va por proyecto de Google, no por llave: otra llave del mismo proyecto no suma. Se reinicia a medianoche del Pacífico. Los límites cambian; el de cada quien está en aistudio.google.com/rate-limit (en la práctica hemos visto alrededor de 10 audios de voz al día por modelo). Por eso `generar` pide un solo audio por parte, lo corta por silencios y no lo vuelve a pedir si el texto, la voz y el modelo no cambiaron.

**Privacidad.** Con la llave gratis Google usa lo enviado para mejorar sus productos y puede haber revisión humana (ai.google.dev/gemini-api/terms). No mandes información confidencial ni personal. `verificar` también manda el audio.

| Pasa esto | Haz esto |
|---|---|
| `429`, sin cupo | Espera un minuto; si sigue, es el límite del día. Espera a mañana, o usa `"modeloVoz": "gemini-3.8-flash-lite-tts"` en **todas** las partes, para que no cambie el tono a medio video. |
| Google ocupado (503) | El programa reintenta solo. Si se rinde, córrelo más tarde: lo ya hecho no se pierde. |
| "Posible corte recorrido" o `REVISAR` con el texto de la frase vecina | `node motor/voz.mjs cortar <parte> <tiempos>` con los silencios que imprime. No gasta cupo. |
| Una frase muy corta se pega a otra | Júntala con la vecina en el guion. |
| Un nombre suena mal | Escríbelo como suena en `texto` y rehazlo con `voz.mjs frase <id>`. El subtítulo sale igual que el texto, así que decide con la persona si se acepta. |
| `REVISAR` solo por números | Léelo: si dice lo mismo ("$270" y "doscientos setenta"), está bien. |
| El modelo ya no existe | `revisar.mjs` lista los vigentes. |

**Elegir voz.** Para no gastar cupo, se pueden oír en aistudio.google.com. También: `node motor/voz.mjs muestras Charon Kore` (gasta 1 por voz). Escribe en el guion los números como se dicen ("ciento cincuenta y tres").

# Hito 2 — Resultados de la prueba de flyers (ronda 1)

Fecha: 16/11/2026. Hecha por el dueño con la **versión vieja** del lector (antes de separar precio base de cuotas y otras opciones, y antes de leer el símbolo `$` atrás como en `655$`).

- Filas recibidas: 9. El dueño avisó que **repitió algunas sin querer**. Con certeza hay una repetida (mismo archivo, 1.52.29); las capturas de 1.47.48 y 1.51.47 parecen ser la misma publicación. **Imágenes distintas: probablemente 6 o 7, a confirmar.** El criterio pedía 10.
- Marcadas "bien" por el dueño: 5 filas (4 distintas, contando la repetida una vez). Marcadas "mal": 3.

| Imagen | Lo que leyó (versión vieja) | Veredicto del dueño | Revisión de Claude |
|---|---|---|---|
| Mercado Libre PS5 Slim (cuotas y otra opción) | $2.099.999 + cuota $116.666 + otra opción $1.795.99 | bien (con nota) | Precio base correcto, mezclado con subnúmeros. Corregido en versión nueva (sin reprobar) |
| Instagram/Marketplace PS5 digital ($950.000 y tachado $1.000.000) | $950 000 510 → 950.000.510 | bien | **En realidad estaba mal**: número inventado. Corregido en versión nueva (sin reprobar) |
| Flyer SOYTECHNO ($559) | sin precio | mal | Precio en dólares. La versión nueva lee `559$` y `$559`; sin reprobar con la imagen real |
| Flyer NOVA ($655$) | sin precio | mal | Ídem |
| images (3) | $1.220.000 | bien | — |
| Captura 2.01.17 | $650 | bien | Sin revisar qué producto era |
| Captura 2.01.43 | $1 000 000 | bien | — |
| Captura 1.51.47 | varios precios mezclados | mal | Subnúmeros; corregido en versión nueva (sin reprobar) |

**Conclusión provisoria:** no hay resultado válido todavía. Los números de esta ronda no sirven para decidir porque se midieron con la versión vieja y dos "bien" eran en realidad errores.
**Pendiente:** volver a arrastrar las mismas imágenes con la versión nueva y decidir.
**Observación:** los dos flyers con precio en dólares sin la palabra "dólares" (559$, 655$) tienen aspecto de no ser de Argentina; no está claro que representen el caso de uso.

## Ronda 2 (versión nueva, 8 imágenes distintas, sin marcar por el dueño)

Revisión de Claude (no del dueño):
- ✔ base correcta: Mercado Libre $2.099.999 (dos capturas del mismo producto), $950.000, flyer 559$ (detectado, marcado "¿dólares?").
- ✘ $1.000.000 leído como 1000: **error introducido por Claude al arreglar "950 000 510"**. Corregido con prueba automática; falta reprobar con la imagen.
- ✘ flyer 655$: el OCR no lo lee.
- ? captura de $650 y la "images (3)" (1220 / $1.220.000, "por privado"): no se sabe cuál es el precio real; el dueño debe indicarlo.
- Mejor caso posible tras la corrección: ~5 a 6 de 7 publicaciones distintas bien. **No llega a 7 de 10 y no hay 10 imágenes.**

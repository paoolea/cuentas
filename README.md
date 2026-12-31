# Cuentas

Herramientas de contabilidad: calculadoras web para boletas de honorarios y facturas con IVA en Chile, tutoriales para emitir boletas y facturas en el SII, un simulador de renta y un diccionario. Son HTML, CSS y JavaScript sin dependencias: basta con abrir `index.html`, y se pueden publicar tal cual en GitHub Pages.

## Archivos

- `index.html`: herramientas por sección: Boletas, Facturas, Renta y Palabras.
- `boleta-de-honorarios.html` y `factura-con-iva.html`: una página por herramienta.
- `cuanto-cobrar.html`: precio de un proyecto según sus gastos y tu tiempo, con boleta o factura. El cálculo está en `cobrar.js`, los controles en `cobrar-pagina.js` y su diseño en `cobrar.css`.
- `simulador-de-renta.html`: estima si te devuelven o pagas en la Operación Renta 2027, con boletas, sueldo, plataformas digitales, arriendos e inversiones. `renta.js` tiene los valores del año y el cálculo; `renta-pagina.js`, el formulario y el dibujo; `renta.css`, su diseño.
- `emitir-boleta-sii.html`, `hacer-factura-sii.html`, `hacer-factura-de-compra-sii.html` y `hacer-factura-exterior-sii.html`: los tutoriales, un paso por pantalla. Las pantallas del SII son ilustraciones con datos de ejemplo.
- `tutorial.css` y `tutorial.js`: diseño y animación comunes de los tutoriales.
- `diccionario.html`, `diccionario.css` y `diccionario.js`: las palabras de las calculadoras y los tutoriales, cada una con un dibujo. Definiciones según el diccionario del SII.
- `imagen/compartir.png`: la imagen que aparece al mandar el enlace. Se hace fotografiando `imagen/compartir.html` a 1200 x 630. Si cambia el nombre del sitio, cambiarlo ahí y en las etiquetas `og:` de cada página.
- `terminos.html`: términos y condiciones, enlazados desde todas las páginas.
- `menu.js`: cierra el menú de secciones.
- `calculos.js`: tasas y cálculos.
- `pagina.js`: el campo de monto, los resultados y los botones.
- `movimiento.js`: la animación y el tamaño de los resultados.
- `estilo.css`: diseño común, con los colores y la letra al comienzo del archivo.

Los cálculos se hacen en el navegador. No se guarda ni se envía nada. Las letras Gilda Display y DM Mono se cargan desde Google Fonts.

## Tasas

Retención de 16% en 2027 y 17% desde 2028, según el [SII](https://www.sii.cl/destacados/boletas_honorarios/aumento_gradual.html). IVA de 19%.

## Renta

Los valores del simulador están al comienzo de `renta.js`, cada uno con su fuente. Para otro año, agregar otro bloque en `ANIOS` y actualizar la página.

- Los tramos salen del artículo 52 de la Ley de la Renta por la UTA de diciembre de 2026. Compararlos con la tabla del SII cuando la publique.
- Las cotizaciones de las boletas no se rebajan de la renta al usar gastos presuntos: lo dice el artículo 50 y así lo calcula la guía del SII. Un documento de la Subsecretaría de Previsión Social de diciembre de 2025 sí las rebaja; aquí manda la ley.
- Lo que pagan los usuarios por plataformas como Patreon se trata como honorarios: [Resolución 128 de 2025](https://www.sii.cl/normativa_legislacion/resoluciones/2025/reso128.pdf) y Oficio 422 de 2026 del SII. Si no se pagó el 15,25% mensual, se resta del resultado, sin multas ni intereses.
- Los arriendos entran completos (art. 20 N° 1 b) y las contribuciones son crédito sin devolución (art. 56 N° 5).
- Los intereses están exentos hasta 20 UTM solo si lo demás es sueldo (art. 57).
- Fondos y acciones del artículo 107 pagan 10% único por las ventas de 2026. Desde 2027 dejan de ser renta (Ley 21.850): quitarlos al agregar ese año.
- APV: el régimen B rebaja sueldo y honorarios, no arriendos ni inversiones, hasta 600 UF y también con gastos presuntos (art. 42 bis y 50). El régimen A suma un 15% a la cuenta, hasta 6 UTM, y no toca el impuesto; además no puede pasar de 10 veces lo cotizado en la AFP ese año (art. 20 O del DL 3.500), y eso la página no lo calcula.
- Sobre el tope anual, con cobertura total, la AFP se limita a su tasa legal. La norma no es clara en ese caso.

Con los valores de 2025, 21 casos dieron lo mismo que el [simulador de Monedario](https://monedario.cl/calculadoras/operacion-renta/) el 30-12-2026, con $1 de redondeo como máximo. Ese cubre la renta de 2025 y este la de 2026.

Las pruebas repiten los ejemplos de la [Guía Práctica de Renta 2026](https://www.sii.cl/servicios_online/renta/guia_practica_renta_2026.pdf) del SII.

## Pruebas

```bash
node --test
```

# Cuentas

Herramientas de contabilidad: calculadoras web para boletas de honorarios y facturas con IVA en Chile, y tutoriales para emitir boletas y facturas en el SII. Son HTML, CSS y JavaScript sin dependencias: basta con abrir `index.html`, y se pueden publicar tal cual en GitHub Pages.

## Archivos

- `index.html`: herramientas por sección, Boletas y Facturas.
- `boleta-de-honorarios.html` y `factura-con-iva.html`: una página por herramienta.
- `emitir-boleta-sii.html`, `hacer-factura-sii.html`, `hacer-factura-de-compra-sii.html` y `hacer-factura-exterior-sii.html`: los tutoriales, un paso por pantalla. Las pantallas del SII son ilustraciones con datos de ejemplo.
- `tutorial.css` y `tutorial.js`: diseño y animación comunes de los tutoriales.
- `terminos.html`: términos y condiciones, enlazados desde todas las páginas.
- `menu.js`: cierra el menú de secciones.
- `calculos.js`: tasas y cálculos.
- `pagina.js`: el campo de monto, los resultados y los botones.
- `movimiento.js`: la animación y el tamaño de los resultados.
- `estilo.css`: diseño común, con los colores y la letra al comienzo del archivo.

Los cálculos se hacen en el navegador. No se guarda ni se envía nada. Las letras Gilda Display y DM Mono se cargan desde Google Fonts.

## Tasas

Retención de 16% en 2027 y 17% desde 2028, según el [SII](https://www.sii.cl/destacados/boletas_honorarios/aumento_gradual.html). IVA de 19%.

## Pruebas

```bash
node --test
```

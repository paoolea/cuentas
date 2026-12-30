# Cuentas

Herramientas de contabilidad: calculadoras web para boletas de honorarios y facturas con IVA en Chile. Son HTML, CSS y JavaScript sin dependencias: basta con abrir `index.html`, y se pueden publicar tal cual en GitHub Pages.

## Archivos

- `index.html`: lista de herramientas.
- `boleta-de-honorarios.html` y `factura-con-iva.html`: una página por herramienta.
- `calculos.js`: tasas y cálculos.
- `pagina.js`: el campo de monto, los resultados y los botones.
- `estilo.css`: colores y letra, al comienzo del archivo.

Los cálculos se hacen en el navegador. No se guarda ni se envía nada.

## Tasas

Retención de 16% en 2027 y 17% desde 2028, según el [SII](https://www.sii.cl/destacados/boletas_honorarios/aumento_gradual.html). IVA de 19%.

## Pruebas

```bash
node --test
```

// Tasas y cálculos en pesos enteros. Las tasas van en centésimas de punto (1600 = 16%).
// Mismas reglas que la aplicación de escritorio boletas-facturas: si cambia una tasa, cambiarla en los dos.
(function (raiz) {
  "use strict";

  const TODO = 10000;
  const IVA = 1900;
  // Fuente: https://www.sii.cl/destacados/boletas_honorarios/aumento_gradual.html
  const RETENCION = { 2027: 1600, 2028: 1700 };
  const MAX_CIFRAS = 11; // Con más, los números de JavaScript pierden precisión.

  const escalar = (a, b, c) => Math.floor((a * b + c / 2) / c);

  function boletaDesdeBruto(bruto, tasa) {
    const retencion = escalar(bruto, tasa, TODO);
    return { bruto, retencion, liquido: bruto - retencion };
  }
  const boletaDesdeLiquido = (liquido, tasa) =>
    boletaDesdeBruto(escalar(liquido, TODO, TODO - tasa), tasa);

  function facturaDesdeNeto(neto) {
    const iva = escalar(neto, IVA, TODO);
    return { neto, iva, total: neto + iva };
  }
  // Con netos enteros no todos los totales existen: puede diferir en $1.
  const facturaDesdeTotal = (total) => facturaDesdeNeto(escalar(total, TODO, TODO + IVA));

  const formatear = (monto) => String(monto).replace(/\B(?=(\d{3})+$)/g, ".");

  // null si no hay ningún número. Una coma final sin tres cifras son decimales y se descartan.
  function leer(texto) {
    const partes = texto.split(",");
    const conDecimales = partes.length === 2 && partes[1].replace(/\D/g, "").length !== 3;
    const cifras = (conDecimales ? partes[0] : texto).replace(/\D/g, "");
    if (!cifras) return null;
    return Number(cifras.replace(/^0+(?=\d)/, "").slice(0, MAX_CIFRAS));
  }

  const api = {
    RETENCION, boletaDesdeBruto, boletaDesdeLiquido, facturaDesdeNeto, facturaDesdeTotal,
    formatear, leer,
  };
  if (typeof module !== "undefined") module.exports = api;
  else raiz.Calculos = api;
})(this);

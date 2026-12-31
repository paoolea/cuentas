// Cuánto cobrar por un proyecto: gastos + tu tiempo + un margen, y encima la retención o el IVA. Usa calculos.js.
(function (raiz) {
  "use strict";
  const C = typeof module !== "undefined" ? require("./calculos.js") : raiz.Calculos;
  const SEMANAS = 52;
  const HORAS_MES = 160; // 40 horas por 4 semanas: para repartir las cuentas que se pagan al mes.

  // De una cuenta mensual, el proyecto paga solo las horas que ocupa.
  const costo = ({ monto, alMes }, horas) => (alMes ? Math.round((monto * horas) / HORAS_MES) : monto);

  // gastos: [{ monto, alMes }]. valorHora: líquido. margen: % sobre gastos y tiempo.
  // cobro: "factura" o la tasa de retención de la boleta.
  function proyecto({ gastos, horas, valorHora, margen, cobro }) {
    const costos = gastos.map((g) => costo(g, horas));
    const gasto = costos.reduce((a, b) => a + b, 0);
    const tiempo = horas * valorHora;
    const extra = Math.round(((gasto + tiempo) * margen) / 100);
    const base = { costos, gasto, tiempo, extra };
    if (cobro === "factura") {
      const f = C.facturaDesdeNeto(gasto + tiempo + extra);
      return { ...base, precio: f.neto, impuesto: f.iva, final: f.total, paga: f.total };
    }
    const b = C.boletaDesdeLiquido(gasto + tiempo + extra, cobro);
    return { ...base, precio: b.bruto, impuesto: b.retencion, final: b.liquido, paga: b.bruto };
  }

  // ganar: líquido al mes. horas: por semana. cobrables: % de esas horas. libres: semanas al año.
  // Hacia arriba: vendiendo esas horas nunca falta para la meta.
  const valorHora = ({ ganar, horas, cobrables, libres }) =>
    Math.ceil((ganar * 12 * 100) / (horas * (SEMANAS - libres) * cobrables));

  const api = { HORAS_MES, costo, proyecto, valorHora };
  if (typeof module !== "undefined") module.exports = api;
  else raiz.Cobrar = api;
})(this);

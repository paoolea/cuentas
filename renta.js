// Estimación de la renta anual de una persona con boletas de honorarios y, si tiene, sueldo.
// Cada año tributario tiene sus valores aquí: para el próximo, agregar otro bloque.
(function (raiz) {
  "use strict";

  // Tramos del Impuesto Global Complementario en UTA: hasta, factor y rebaja (art. 52 de la Ley de la Renta).
  const TRAMOS = [
    [13.5, 0, 0], [30, .04, .54], [50, .08, 1.74], [70, .135, 4.49],
    [90, .23, 11.14], [120, .304, 17.8], [310, .35, 23.32], [Infinity, .4, 38.82],
  ];

  const ANIOS = {
    // Boletas de 2026, se declara en abril de 2027.
    2027: {
      retencion: .1525,       // previsionsocial.gob.cl/ley-honorarios/que-dice-la-ley
      uta: 873624,            // UTA de diciembre de 2026: sii.cl/valores_y_fechas/utm/utm2026.htm
      uf: 41678.5,            // UF del 31-12-2026: sii.cl/valores_y_fechas/uf/uf2026.htm
      topeUf: 90,             // Tope imponible mensual: previred.com/indicadores-previsionales
      topeCesantiaUf: 135.2,  // Igual
      minimo: 553553,         // Ingreso mínimo de diciembre de 2026: igual
      parcial: .9,            // Parte de la base que cotiza salud y AFP con cobertura parcial
      sis: .0179,             // Rige la tasa de diciembre: previred.com y spensiones.cl
      accidentes: .009, sanna: .0003, salud: .07, cesantia: .006,
    },
  };

  // Cotización de cargo del trabajador, comisión incluida. Previred, diciembre de 2026.
  const AFP = { Uno: .1046, Modelo: .1058, PlanVital: .1116, Habitat: .1127, Capital: .1144, Cuprum: .1144, ProVida: .1145 };

  const GASTOS = .3, TOPE_GASTOS_UTA = 15, BASE_COTIZACION = .8, MINIMOS_PARA_COTIZAR = 4;

  function impuesto(renta, uta) {
    const [, factor, rebaja] = TRAMOS.find(([hasta]) => renta <= hasta * uta);
    return Math.max(0, renta * factor - rebaja * uta);
  }

  // datos: { boletas, sueldo (bruto al mes), meses, cobertura: "total" | "parcial" | "no", afp (tasa) }
  function calcular(datos, v = ANIOS[2027]) {
    const { boletas, cobertura, afp } = datos;
    const sueldo = datos.sueldo || 0;
    const meses = sueldo ? datos.meses : 0;
    const topeMes = v.topeUf * v.uf;

    // Sueldo: lo que ya cotizó y el impuesto que ya le descontaron cada mes.
    const imponibleMes = Math.min(sueldo, topeMes);
    const tributableMes = sueldo - imponibleMes * (v.salud + afp) - Math.min(sueldo, v.topeCesantiaUf * v.uf) * v.cesantia;
    const impuestoSueldo = Math.round(impuesto(tributableMes * 12, v.uta) / 12 * meses);

    // Cotizaciones de las boletas, en el orden de la ley (art. 92 G del DL 3.500).
    const retencion = Math.round(boletas * v.retencion);
    const imponible = boletas * BASE_COTIZACION;
    const bajoMinimo = imponible < MINIMOS_PARA_COTIZAR * v.minimo;
    const cotiza = cobertura !== "no" && !bajoMinimo;
    const cupo = Math.max(0, topeMes * 12 - imponibleMes * meses);
    const base = cotiza ? Math.min(imponible, cupo) : 0;
    const reducida = cobertura === "parcial" ? base * v.parcial : base;
    let queda = retencion;
    const pagar = (monto) => { const pago = Math.min(queda, Math.round(monto)); queda -= pago; return pago; };
    const cotizaciones = {
      sis: pagar(base * v.sis), accidentes: pagar(base * v.accidentes), sanna: pagar(base * v.sanna),
      salud: pagar(reducida * v.salud),
      // La AFP va al final: recibe lo que quede, hasta su tasa.
      afp: pagar(reducida * afp),
    };
    const totalCotizaciones = retencion - queda;

    // Impuesto anual. Con gastos presuntos, las cotizaciones de las boletas no se rebajan (art. 50).
    const gastos = Math.round(Math.min(boletas * GASTOS, TOPE_GASTOS_UTA * v.uta));
    const rentaSueldo = Math.round(tributableMes * meses);
    const renta = boletas - gastos + rentaSueldo;
    const impuestoAnual = Math.round(impuesto(renta, v.uta));

    return {
      retencion, impuestoSueldo, cotizaciones, totalCotizaciones, gastos, rentaSueldo, renta, impuestoAnual,
      resultado: queda + impuestoSueldo - impuestoAnual, // Positivo: devolución. Negativo: pago.
      cotiza, bajoMinimo: cobertura !== "no" && bajoMinimo,
      sobreTope: cotiza && imponible > cupo,
      afpIncompleta: cotiza && Math.round(reducida * afp) - cotizaciones.afp > 1,
    };
  }

  const api = { ANIOS, AFP, impuesto, calcular, minimoBoletas: (v) => Math.ceil(MINIMOS_PARA_COTIZAR * v.minimo / BASE_COTIZACION) };
  if (typeof module !== "undefined") module.exports = api;
  else raiz.Renta = api;
})(this);

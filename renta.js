// Estimación de la renta anual de una persona con boletas de honorarios y, si tiene, sueldo, plataformas, arriendos e inversiones.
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
      utm: 72802,             // UTM de diciembre de 2026: igual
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
  const UNICO_FONDOS = .1, EXENTO_INTERESES_UTM = 20;
  const TOPE_APV_UF = 600, BONO_APV = .15, TOPE_BONO_UTM = 6;

  function impuesto(renta, uta) {
    const [, factor, rebaja] = TRAMOS.find(([hasta]) => renta <= hasta * uta);
    return Math.max(0, renta * factor - rebaja * uta);
  }

  // datos: { boletas, sueldo (bruto al mes), meses, cobertura: "total" | "parcial" | "no", afp (tasa) }
  // Opcionales, montos del año: plataformas (y otras boletas sin retención) y ppm (si pagó su 15,25% cada mes), arriendos y contribuciones,
  // intereses (reales), fondos (ganancia del art. 107) y ganancias (cripto, afuera y lo demás que va al impuesto anual).
  // apvA y apvB: ahorro del año en cada régimen, depositado por la persona y no por su empleador.
  function calcular(datos, v = ANIOS[2027]) {
    const { cobertura, afp, plataformas = 0, ppm = true, arriendos = 0, contribuciones = 0, intereses = 0, fondos = 0, ganancias = 0, apvA = 0, apvB = 0 } = datos;
    // Lo que pagan los usuarios por una plataforma es honorario: Resolución 128 de 2025 y Oficio 422 de 2026 del SII.
    const boletas = datos.boletas + plataformas;
    const sueldo = datos.sueldo || 0;
    const meses = sueldo ? datos.meses : 0;
    const topeMes = v.topeUf * v.uf;

    // Sueldo: lo que ya cotizó y el impuesto que ya le descontaron cada mes.
    const imponibleMes = Math.min(sueldo, topeMes);
    const tributableMes = sueldo - imponibleMes * (v.salud + afp) - Math.min(sueldo, v.topeCesantiaUf * v.uf) * v.cesantia;
    const impuestoSueldo = Math.round(impuesto(tributableMes * 12, v.uta) / 12 * meses);

    // Cotizaciones de las boletas, en el orden de la ley (art. 92 G del DL 3.500).
    const retencion = Math.round(boletas * v.retencion);
    const pagoMensual = retencion - Math.round(datos.boletas * v.retencion);
    const impago = ppm ? 0 : pagoMensual; // Las cotizaciones se calculan igual, aunque ese pago no se haya hecho.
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
    // Intereses exentos: hasta 20 UTM y solo si lo demás es sueldo (art. 57).
    const interesesExentos = intereses > 0 && intereses <= EXENTO_INTERESES_UTM * v.utm && !(boletas || arriendos || fondos || ganancias);
    // Los arriendos entran completos, sin rebajar gastos (art. 20 N° 1 b y 39 N° 3).
    // APV régimen B: rebaja solo sueldo y honorarios, también con gastos presuntos (art. 42 bis y 50).
    const rebajaApv = Math.round(Math.min(apvB, TOPE_APV_UF * v.uf, boletas - gastos + rentaSueldo));
    // Régimen A: el bono va a la cuenta de APV y no toca el impuesto (art. 20 O del DL 3.500).
    const bonoApv = Math.round(Math.min(apvA * BONO_APV, TOPE_BONO_UTM * v.utm));
    const renta = boletas - gastos + rentaSueldo - rebajaApv + arriendos + (interesesExentos ? 0 : intereses) + ganancias;
    const impuestoTabla = Math.round(impuesto(renta, v.uta));
    // Las contribuciones bajan el impuesto, pero lo que sobra no se devuelve (art. 56 N° 5).
    const creditoContribuciones = arriendos ? Math.min(contribuciones, impuestoTabla) : 0;
    const ahorroApv = Math.max(0, Math.round(impuesto(renta + rebajaApv, v.uta)) - (arriendos ? contribuciones : 0)) - (impuestoTabla - creditoContribuciones);
    const impuestoFondos = Math.round(fondos * UNICO_FONDOS); // Impuesto único, aparte de la tabla (art. 107).
    const impuestoAnual = impuestoTabla - creditoContribuciones + impuestoFondos;

    return {
      rebajaApv, bonoApv, ahorroApv, retencion, pagoMensual, impago, impuestoTabla, creditoContribuciones, impuestoFondos, interesesExentos, impuestoSueldo, cotizaciones, totalCotizaciones, gastos, rentaSueldo, renta, impuestoAnual,
      resultado: queda - impago + impuestoSueldo - impuestoAnual, // Positivo: devolución. Negativo: pago.
      cotiza, bajoMinimo: cobertura !== "no" && bajoMinimo,
      sobreTope: cotiza && imponible > cupo,
      afpIncompleta: cotiza && Math.round(reducida * afp) - cotizaciones.afp > 1,
    };
  }

  const topesApv = (v) => ({ rebaja: Math.round(TOPE_APV_UF * v.uf), bono: TOPE_BONO_UTM * v.utm });
  const api = { topesApv, ANIOS, AFP, impuesto, calcular, minimoBoletas: (v) => Math.ceil(MINIMOS_PARA_COTIZAR * v.minimo / BASE_COTIZACION) };
  if (typeof module !== "undefined") module.exports = api;
  else raiz.Renta = api;
})(this);

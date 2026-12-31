// Cuánto cobrar: de lo que quieres ganar al mes al valor de tu hora. Usa calculos.js para la retención.
(function (raiz) {
  "use strict";
  const C = typeof module !== "undefined" ? require("./calculos.js") : raiz.Calculos;
  const SEMANAS = 52;

  // ganar y gastos: pesos al mes. horas: por semana. cobrables: % de esas horas. libres: semanas al año.
  function calcular({ ganar, gastos, horas, cobrables, libres, proyecto, tasa }) {
    const alAnio = (ganar + gastos) * 12;
    const trabajadas = horas * (SEMANAS - libres);
    // Hacia arriba: vendiendo esas horas nunca falta para la meta.
    const hora = C.boletaDesdeLiquido(Math.ceil((alAnio * 100) / (trabajadas * cobrables)), tasa);
    // Si todas las horas del año se cobraran: el error más común.
    const ingenua = C.boletaDesdeLiquido(Math.ceil(alAnio / (horas * SEMANAS)), tasa);
    return {
      hora, ingenua,
      proyecto: C.boletaDesdeBruto(hora.bruto * proyecto, tasa),
      horasCobrables: Math.round((trabajadas * cobrables) / 100),
      horasSinCobrar: trabajadas - Math.round((trabajadas * cobrables) / 100),
    };
  }

  const api = { SEMANAS, calcular };
  if (typeof module !== "undefined") module.exports = api;
  else raiz.Cobrar = api;
})(this);

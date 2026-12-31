const { test } = require("node:test");
const assert = require("node:assert/strict");
const { calcular } = require("../cobrar.js");

const base = { ganar: 1000000, gastos: 100000, horas: 40, cobrables: 60, libres: 5, proyecto: 20, tasa: 1600 };

test("ejemplo a mano", () => {
  // 13.200.000 al año / (40 × 47 × 60% = 1.128 horas) = 11.702,1 → 11.703 líquido; / 0,84 = 13.932 bruto.
  const r = calcular(base);
  assert.equal(r.horasCobrables, 1128);
  assert.equal(r.horasSinCobrar, 752);
  assert.deepEqual(r.hora, { bruto: 13932, retencion: 2229, liquido: 11703 });
  assert.deepEqual(r.proyecto, { bruto: 278640, retencion: 44582, liquido: 234058 });
  // Sin descontar nada: 13.200.000 / 2.080 = 6.346,2 → 6.347; / 0,84 = 7.556.
  assert.equal(r.ingenua.bruto, 7556);
});

test("vendiendo las horas cobrables siempre se llega a la meta", () => {
  for (const tasa of [1600, 1700])
    for (const ganar of [1, 350001, 1000000, 999999999])
      for (let horas = 5; horas <= 60; horas += 5)
        for (let cobrables = 20; cobrables <= 100; cobrables += 5)
          for (let libres = 0; libres <= 12; libres++) {
            const r = calcular({ ...base, tasa, ganar, horas, cobrables, libres });
            const reales = (horas * (52 - libres) * cobrables) / 100;
            assert.ok(r.hora.liquido * reales >= (ganar + base.gastos) * 12);
            assert.ok((r.hora.liquido - 1) * reales < (ganar + base.gastos) * 12);
          }
});

test("sin monto todo queda en cero", () => {
  const r = calcular({ ...base, ganar: 0, gastos: 0 });
  assert.equal(r.hora.bruto, 0);
  assert.equal(r.proyecto.bruto, 0);
});

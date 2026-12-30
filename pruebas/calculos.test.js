const { test } = require("node:test");
const assert = require("node:assert/strict");
const C = require("../calculos.js");

test("boletas", () => {
  assert.deepEqual(C.boletaDesdeLiquido(1000000, 1600), { bruto: 1190476, retencion: 190476, liquido: 1000000 });
  assert.equal(C.boletaDesdeBruto(1000000, 1700).liquido, 830000);
  for (const tasa of Object.values(C.RETENCION)) {
    for (const inicio of [0, 99999800000]) {
      for (let n = inicio; n < inicio + 200000; n++) {
        if (C.boletaDesdeLiquido(n, tasa).liquido !== n) assert.fail(`${n} con ${tasa}`);
      }
    }
  }
});

test("facturas", () => {
  assert.equal(C.facturaDesdeNeto(75000).iva, 14250);
  assert.deepEqual(C.facturaDesdeTotal(119000), { neto: 100000, iva: 19000, total: 119000 });
  for (let t = 0; t < 200000; t++) {
    if (Math.abs(C.facturaDesdeTotal(t).total - t) > 1) assert.fail(String(t));
  }
});

test("montos", () => {
  assert.equal(C.formatear(1190476), "1.190.476");
  assert.equal(C.formatear(0), "0");
  const casos = [["", null], ["abc", null], ["0", 0], ["$ 1.000.000", 1000000], ["1.000,50", 1000],
    ["1,000,000", 1000000], ["0012", 12], ["9".repeat(20), 99999999999]];
  for (const [texto, monto] of casos) assert.equal(C.leer(texto), monto, texto);
});

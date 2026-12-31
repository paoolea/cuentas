const { test } = require("node:test");
const assert = require("node:assert/strict");
const { proyecto, valorHora } = require("../cobrar.js");

const base = {
  gastos: [{ monto: 80000 }, { monto: 20000 }, { monto: 40000, alMes: true }],
  horas: 20, valorHora: 10000, margen: 10, cobro: 1600,
};

test("boleta, ejemplo a mano", () => {
  // Luz: 40.000 × 20/160 = 5.000. Gastos 105.000 + tiempo 200.000 = 305.000; + 10% = 335.500; / 0,84 = 399.405.
  assert.deepEqual(proyecto(base), {
    costos: [80000, 20000, 5000], gasto: 105000, tiempo: 200000, extra: 30500,
    precio: 399405, impuesto: 63905, final: 335500, paga: 399405,
  });
});

test("factura: el neto cubre todo y el IVA va aparte", () => {
  const r = proyecto({ ...base, cobro: "factura" });
  assert.deepEqual([r.precio, r.impuesto, r.final, r.paga], [335500, 63745, 399245, 399245]);
});

test("las partes suman lo que paga el cliente", () => {
  for (const cobro of [1600, 1700, "factura"])
    for (const monto of [0, 1, 33333, 99999999])
      for (const horas of [0, 1, 37, 999])
        for (const margen of [0, 5, 50]) {
          const r = proyecto({ gastos: Array(12).fill({ monto, alMes: true }), horas, valorHora: monto, margen, cobro });
          assert.equal(r.gasto + r.tiempo + r.extra + r.impuesto, r.paga);
        }
});

test("valor de la hora", () => {
  // 12.000.000 al año / (40 × 47 × 60% = 1.128 horas) = 10.638,3
  assert.equal(valorHora({ ganar: 1000000, horas: 40, cobrables: 60, libres: 5 }), 10639);
});

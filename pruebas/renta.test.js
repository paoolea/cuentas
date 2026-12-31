const { test } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../renta.js");

const v27 = R.ANIOS[2027];
// Valores del año tributario 2026, para comparar con la Guía Práctica de Renta 2026 del SII.
const v26 = { ...v27, retencion: .145, uta: 834504, uf: 39727.96, topeUf: 87.8, minimo: 529000, parcial: .8, sis: .015 };

test("impuesto: guía del SII, páginas 16 y 24", () => {
  assert.equal(Math.round(R.impuesto(15400000, 834504)), 165368);
  assert.equal(Math.round(R.impuesto(12000000, 834504)), 29368);
  assert.equal(R.impuesto(11265804, 834504), 0);
});

test("impuesto: rebajas de la tabla 2026 del SII", () => {
  const tabla = [[2e7, .04, 450632.16], [3e7, .08, 1452036.96], [5e7, .135, 3746922.96], [6e7, .23, 9296374.56],
    [8e7, .304, 14854171.2], [2e8, .35, 19460633.28], [3e8, .4, 32395445.28]];
  for (const [renta, factor, rebaja] of tabla) assert.ok(Math.abs(R.impuesto(renta, 834504) - (renta * factor - rebaja)) < .01);
});

test("cotizaciones: guía del SII, páginas 63 y 64", () => {
  const caso = { boletas: 5000000, afp: .12 };
  const parcial = R.calcular({ ...caso, cobertura: "parcial" }, v26);
  assert.deepEqual(parcial.cotizaciones, { sis: 60000, accidentes: 36000, sanna: 1200, salud: 224000, afp: 384000 });
  assert.equal(parcial.resultado, 19800);
  const total = R.calcular({ ...caso, cobertura: "total" }, v26);
  assert.deepEqual(total.cotizaciones, { sis: 60000, accidentes: 36000, sanna: 1200, salud: 280000, afp: 347800 });
  assert.equal(total.resultado, 0);
});

test("cotizaciones: ejemplo de la Subsecretaría de Previsión Social para 2025", () => {
  const v25 = { ...v26, retencion: .1375, uta: 807528, minimo: 500000, parcial: .7 };
  const r = R.calcular({ boletas: 10000000, afp: .1049, cobertura: "parcial" }, v25);
  assert.equal(r.totalCotizaciones, 1173840);
  assert.equal(r.resultado, 201160);
});

test("tope anual 2026 del SII", () => {
  assert.equal(Math.round(v26.topeUf * 12 * v26.uf), 41857379);
});

test("casos de 2027", () => {
  const n = (d) => R.calcular({ afp: R.AFP.Uno, cobertura: "total", ...d });
  assert.equal(R.minimoBoletas(v27), 2767765);
  // Bajo el mínimo no cotiza y vuelve todo.
  assert.equal(n({ boletas: 2000000 }).resultado, 305000);
  assert.ok(n({ boletas: 2767765 }).cotiza);
  // Cobertura total bajo el tramo exento: queda en cero.
  assert.equal(n({ boletas: 12000000 }).resultado, 0);
  // Sobre el tramo exento: el impuesto sale del bolsillo.
  const alto = n({ boletas: 24000000 });
  assert.equal(alto.impuestoAnual, Math.round(16800000 * .04 - .54 * 873624));
  assert.equal(alto.resultado, -alto.impuestoAnual);
  // Gastos presuntos con tope de 15 UTA.
  assert.equal(n({ boletas: 60000000 }).gastos, 13104360);
  // Solo sueldo todo el año: el impuesto anual es el mismo que ya se descontó.
  assert.ok(Math.abs(n({ boletas: 0, sueldo: 2500000, meses: 12 }).resultado) <= 12);
  // Sueldo sobre el tope todo el año: las boletas ya no cotizan.
  assert.equal(n({ boletas: 5000000, sueldo: 4000000, meses: 12 }).totalCotizaciones, 0);
  // Nunca se cotiza más que lo retenido, y todo cuadra.
  for (let b = 0; b < 2e8; b += 777777) for (const cobertura of ["total", "parcial", "no"]) for (const sueldo of [0, 900000, 5000000]) {
    const r = n({ boletas: b, cobertura, sueldo, meses: 7 });
    assert.ok(r.totalCotizaciones <= r.retencion);
    assert.equal(r.retencion + r.impuestoSueldo, r.totalCotizaciones + r.impuestoAnual + r.resultado);
  }
});

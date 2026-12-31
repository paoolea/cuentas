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

test("ganancias: ejemplo de criptoactivos de la guía del SII", () => {
  assert.equal(Math.round(R.impuesto(30000000 + 4942434, 834504)), 1343358);
});

test("otros ingresos", () => {
  const n = (d) => R.calcular({ boletas: 0, afp: R.AFP.Uno, cobertura: "total", ...d });
  // Plataformas: igual que boletas si se pagó cada mes; si no, se resta justo lo impago.
  const boletas = n({ boletas: 12000000 });
  const pagado = n({ boletas: 4000000, plataformas: 8000000 });
  const impago = n({ boletas: 4000000, plataformas: 8000000, ppm: false });
  assert.equal(pagado.resultado, boletas.resultado);
  assert.deepEqual(impago.cotizaciones, boletas.cotizaciones);
  assert.equal(impago.impago, 1220000);
  assert.equal(impago.resultado, boletas.resultado - 1220000);
  // Arriendos: completos, sin gastos, y las contribuciones no se devuelven.
  const tabla = Math.round(20000000 * .04 - .54 * 873624);
  assert.equal(n({ arriendos: 20000000 }).resultado, -tabla);
  assert.equal(n({ arriendos: 20000000, contribuciones: 100000 }).resultado, 100000 - tabla);
  assert.equal(n({ arriendos: 20000000, contribuciones: 9000000 }).resultado, 0);
  // Intereses: exentos hasta 20 UTM solo si lo demás es sueldo.
  const sueldo = { sueldo: 2500000, meses: 12 };
  assert.equal(n({ ...sueldo, intereses: 1456040 }).impuestoAnual, n(sueldo).impuestoAnual);
  assert.ok(n({ ...sueldo, intereses: 1456041 }).impuestoAnual > n(sueldo).impuestoAnual);
  assert.equal(n({ boletas: 20000000, intereses: 1000000 }).renta, 15000000);
  // Fondos del artículo 107: 10% aparte, sin mover la tabla ni las cotizaciones.
  const fondos = n({ boletas: 20000000, fondos: 3000000 });
  assert.equal(fondos.resultado, n({ boletas: 20000000 }).resultado - 300000);
  assert.equal(fondos.renta, 14000000);
  // Todo cuadra con cualquier mezcla.
  for (let i = 0; i < 3000; i++) {
    const m = (k) => (i * k * 7919) % 30000000 * (i % k ? 1 : 0);
    const r = n({ boletas: m(2), plataformas: m(3), ppm: i % 2 === 0, arriendos: m(5), contribuciones: m(7) / 10, intereses: m(11), fondos: m(13), ganancias: m(17), sueldo: m(4) / 10, meses: 5 });
    assert.ok(Math.abs(r.retencion - r.impago + r.impuestoSueldo - r.totalCotizaciones - r.impuestoAnual - r.resultado) < 1);
    assert.ok(r.impuestoAnual >= 0 && r.totalCotizaciones <= r.retencion);
  }
});

test("APV: ejemplo de la guía del SII, página 32", () => {
  // Renta de 15.600.000 y APV directo de 400.000: impuesto de 157.368.
  const r = R.calcular({ boletas: 15600000 / .7, cobertura: "no", afp: .1046, apvB: 400000 }, v26);
  assert.equal(r.impuestoTabla, 157368);
  assert.equal(r.ahorroApv, 16000);
  assert.equal(R.topesApv(v26).rebaja, 23836776);
});

test("APV: topes y límites", () => {
  const n = (d) => R.calcular({ boletas: 0, afp: R.AFP.Uno, cobertura: "total", ...d });
  const base = n({ boletas: 60000000 }), b = n({ boletas: 60000000, apvB: 1e9 });
  assert.equal(base.renta - b.renta, 25007100);
  assert.equal(b.resultado - base.resultado, b.ahorroApv);
  // No rebaja arriendos.
  assert.equal(n({ arriendos: 20000000, apvB: 2000000 }).ahorroApv, 0);
  assert.equal(n({ boletas: 1000000, arriendos: 20000000, apvB: 2000000 }).rebajaApv, 700000);
  // Régimen A: 15% con tope de 6 UTM, sin tocar el resultado.
  const a = n({ boletas: 60000000, apvA: 1000000 });
  assert.equal(a.bonoApv, 150000);
  assert.equal(a.resultado, base.resultado);
  assert.equal(n({ boletas: 1, apvA: 9000000 }).bonoApv, 436812);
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

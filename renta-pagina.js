// Une el formulario con el cálculo y dibuja el recorrido de la retención.
(function () {
  "use strict";
  const C = window.Calculos, R = window.Renta, V = R.ANIOS[2027];
  const $ = (id) => document.getElementById(id);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const pesos = (n) => "$ " + C.formatear(Math.round(n));
  const marcado = (nombre) => document.querySelector(`input[name="${nombre}"]:checked`).value;

  for (let m = 12; m > 0; m--) $("meses").add(new Option(m, m));
  for (const [nombre, tasa] of Object.entries(R.AFP)) $("afp").add(new Option(nombre, tasa));

  const OTROS = ["plataformas", "arriendos", "intereses", "fondos", "ganancias"];
  const T = R.topesApv(V);
  function explicaApv(regimen, monto, r) {
    if (regimen === "a") return monto
      ? `El Estado suma ${pesos(r.bonoApv)} a tu APV, si cotizaste en una AFP en 2026. No cambia tu renta.`
      : `El Estado suma un 15% a tu APV, hasta ${pesos(T.bono)} al año. No cambia tu renta.`;
    if (!monto) return `Baja la renta que paga impuesto, hasta ${pesos(T.rebaja)} al año. No pongas lo que ya te descontó tu empleador.`;
    return r.ahorroApv > 0 ? `Baja tu impuesto en ${pesos(r.ahorroApv)}. Si lo retiras antes de pensionarte, pagas un impuesto especial.`
      : "En este caso no baja tu impuesto.";
  }

  const EXPLICA = {
    total: "Es la que corre si no eliges nada.",
    parcial: "La marcas al declarar. Salud y AFP van por el 90%, y tus licencias médicas pagan menos.",
    no: "Si recibes pensión, no estás en una AFP, o al 1-1-2018 tenías 50 años (mujeres) o 55 (hombres).",
  };

  // Campo de monto con puntos de miles, sin mover el cursor de su lugar.
  function campoMonto(campo) {
    let anterior = "";
    campo.addEventListener("input", (evento) => {
      let texto = campo.value, cursor = campo.selectionStart;
      if (texto.length < anterior.length && C.leer(texto) === C.leer(anterior)) {
        if (evento.inputType === "deleteContentBackward") cursor = Math.max(0, cursor - 1);
        texto = texto.slice(0, cursor) + texto.slice(cursor + 1);
      }
      const despues = texto.slice(cursor).replace(/\D/g, "").length;
      const monto = C.leer(texto);
      campo.value = anterior = monto === null ? "" : C.formatear(monto);
      let posicion = campo.value.length;
      for (let vistas = 0; vistas < despues && posicion > 0; posicion--) if (/\d/.test(campo.value[posicion - 1])) vistas++;
      campo.setSelectionRange(posicion, posicion);
      mostrar();
    });
  }

  // Dibujo: a la izquierda de dónde sale la plata, a la derecha a dónde va.
  const FUENTES = [["boletas", "Retención"], ["sueldo", "Tu sueldo"], ["bolsillo", "Tu bolsillo"]];
  const DESTINOS = [["cotizaciones", "1 Cotizaciones"], ["impuesto", "2 Impuesto"], ["vuelve", "3 Vuelve a ti"]];
  const CERO = { bc: 0, bi: 0, bv: 0, sc: 0, si: 0, sv: 0, pc: 0, pi: 0 };
  let flujo = { ...CERO }, cuadro = 0, vacio = true, sinRetencion = false;

  function repartir(r) {
    // Lo ya pagado cubre primero cotizaciones y después impuesto; lo que falte sale del bolsillo.
    const f = { ...CERO }, pagado = r.retencion - r.impago;
    f.bc = Math.min(pagado, r.totalCotizaciones);
    f.si = Math.min(r.impuestoSueldo, r.impuestoAnual);
    f.bi = Math.min(pagado - f.bc, r.impuestoAnual - f.si);
    f.bv = pagado - f.bc - f.bi;
    f.sc = Math.min(r.impuestoSueldo - f.si, r.totalCotizaciones - f.bc);
    f.sv = r.impuestoSueldo - f.si - f.sc;
    f.pc = r.totalCotizaciones - f.bc - f.sc;
    f.pi = r.impuestoAnual - f.si - f.bi;
    return f;
  }

  function dibujar() {
    const caja = $("flujo"), ancho = caja.clientWidth, alto = 320;
    if (!ancho) return;
    const f = flujo;
    const total = Object.values(f).reduce((a, b) => a + b, 0) || 1;
    const escala = 170 / total, chico = ancho < 420, izq = chico ? 92 : 112, der = ancho - (chico ? 104 : 124), ranura = 46, aire = 10;
    const suma = { boletas: f.bc + f.bi + f.bv, sueldo: f.sc + f.si + f.sv, bolsillo: f.pc + f.pi,
      cotizaciones: f.bc + f.sc + f.pc, impuesto: f.bi + f.si + f.pi, vuelve: f.bv + f.sv };
    const lugar = {};
    const ubicar = (nodos) => {
      const altos = nodos.map(([id]) => Math.max(ranura, suma[id] * escala));
      let y = (alto - altos.reduce((a, b) => a + b, 0) - aire * (nodos.length - 1)) / 2;
      nodos.forEach(([id], i) => {
        const h = suma[id] * escala;
        lugar[id] = { y: y + (altos[i] - h) / 2, h, centro: y + altos[i] / 2, sale: 0 };
        y += altos[i] + aire;
      });
    };
    const fuentes = FUENTES.filter(([id]) => (id === "boletas" && !sinRetencion) || suma[id] > .5);
    ubicar(fuentes);
    ubicar(DESTINOS);
    let svg = "";
    for (const [de, a, clave] of [["boletas", "cotizaciones", "bc"], ["sueldo", "cotizaciones", "sc"], ["bolsillo", "cotizaciones", "pc"], ["boletas", "impuesto", "bi"], ["sueldo", "impuesto", "si"],
      ["bolsillo", "impuesto", "pi"], ["boletas", "vuelve", "bv"], ["sueldo", "vuelve", "sv"]]) {
      const g = f[clave] * escala;
      if (g < .05 || !lugar[de]) continue;
      const y1 = lugar[de].y + lugar[de].sale, y2 = lugar[a].y + lugar[a].sale, m = (izq + der) / 2;
      lugar[de].sale += g; lugar[a].sale += g;
      svg += `<path class="cinta ${a}${de === "bolsillo" ? " bolsillo" : ""}" d="M${izq} ${y1}C${m} ${y1} ${m} ${y2} ${der} ${y2}v${g}C${m} ${y2 + g} ${m} ${y1 + g} ${izq} ${y1 + g}Z"/>`;
    }
    const nodo = ([id, nombre], x, texto, ancla) => {
      const n = lugar[id];
      return `<rect class="nodo ${id}" x="${x - 2.5}" y="${n.h < 3 ? n.centro - 1.5 : n.y}" width="5" height="${Math.max(3, n.h)}" rx="2.5"/>` +
        `<text class="nombre ${id}" x="${texto}" y="${n.centro - 5}" text-anchor="${ancla}">${nombre}</text>` +
        `<text class="cifra" x="${texto}" y="${n.centro + 14}" text-anchor="${ancla}">${vacio ? (id === "boletas" ? "15,25%" : "") : pesos(suma[id])}</text>`;
    };
    svg += fuentes.map((n) => nodo(n, izq, izq - 10, "end")).join("") + DESTINOS.map((n) => nodo(n, der, der + 10, "start")).join("");
    caja.innerHTML = `<svg class="${chico ? "chico" : ""}" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}">${svg}</svg>`;
  }

  let numero = 0;
  function animar(meta, cifra) {
    cancelAnimationFrame(cuadro);
    const desde = { ...flujo }, antes = numero, inicio = performance.now(), dura = quieto.matches ? 1 : 650;
    const paso = (ahora) => {
      const t = Math.min(1, Math.max(0, (ahora - inicio) / dura)), k = 1 - (1 - t) ** 3;
      for (const c in meta) flujo[c] = t === 1 ? meta[c] : desde[c] + (meta[c] - desde[c]) * k;
      numero = t === 1 ? cifra : antes + (cifra - antes) * k;
      $("resultado").textContent = pesos(numero);
      dibujar();
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    paso(quieto.matches ? inicio + 1 : inicio);
  }

  function mostrar() {
    const conSueldo = marcado("sueldo") === "si", cobertura = marcado("cobertura");
    const datos = { boletas: C.leer($("boletas").value) ?? 0, sueldo: conSueldo ? C.leer($("sueldo").value) ?? 0 : 0,
      meses: Number($("meses").value), cobertura, afp: Number($("afp").value) };
    // Otros ingresos: solo cuentan los que están marcados.
    const otros = [...document.querySelectorAll('input[name="otros"]:checked')].map((e) => e.value);
    for (const id of OTROS) datos[id] = otros.includes(id) ? C.leer($(id).value) ?? 0 : 0;
    datos.contribuciones = datos.arriendos ? C.leer($("contribuciones").value) ?? 0 : 0;
    datos.ppm = marcado("ppm") === "si";
    const apv = marcado("apv"), montoApv = C.leer($("apv").value) ?? 0;
    datos.apvA = apv === "a" ? montoApv : 0;
    datos.apvB = apv === "b" ? montoApv : 0;
    document.querySelector(".con-apv").hidden = apv === "no";
    document.querySelectorAll("[data-otro]").forEach((e) => { e.hidden = !otros.includes(e.dataset.otro); });
    document.querySelector(".otros").hidden = !otros.length;
    const hayOtros = OTROS.some((id) => datos[id]);
    document.querySelector(".con-sueldo").hidden = !conSueldo;
    $("que-es").textContent = EXPLICA[cobertura];
    vacio = !datos.boletas && !hayOtros;
    const r = R.calcular(vacio ? { ...datos, boletas: 12000000, sueldo: 0, cobertura: "total" } : datos);
    const res = vacio ? 0 : r.resultado;
    $("apv-efecto").textContent = explicaApv(apv, vacio ? 0 : montoApv, r);
    sinRetencion = !vacio && r.retencion === r.impago;
    $("titulo-flujo").textContent = hayOtros ? "De dónde sale y a dónde va" : "A dónde va tu retención";

    $("titulo").textContent = vacio ? "¿Te devuelven o pagas?" : res > 0 ? "Te devolverían" : res < 0 ? "Tendrías que pagar" : "Quedarías en cero";
    $("resultado").className = res < 0 ? "paga" : res > 0 ? "vuelve" : "";

    // Total y parcial lado a lado, para decidir.
    $("comparar").hidden = vacio || !r.cotiza;
    if (!$("comparar").hidden) {
      $("comparar").innerHTML = [["total", "Con total"], ["parcial", "Con parcial"]].map(([c, nombre]) => {
        const n = R.calcular({ ...datos, cobertura: c }).resultado;
        return `<p class="${c === cobertura ? "esta" : ""}">${nombre}<b>${n > 0 ? "Vuelven " : n < 0 ? "Pagas " : ""}${pesos(Math.abs(n))}</b></p>`;
      }).join("");
    }

    const avisos = [];
    if (vacio) avisos.push("De cada boleta te retienen el 15,25%. Primero paga tus cotizaciones, después el impuesto, y solo lo que sobra vuelve.");
    else {
      if (datos.sueldo > 10000000) avisos.push("Revisa el sueldo: va lo de un mes, no lo del año.");
      if (r.bajoMinimo && r.retencion) avisos.push(`Con menos de ${pesos(R.minimoBoletas(V))} al año en boletas no es obligatorio cotizar.`);
      if (r.sobreTope) avisos.push("Pasas el tope anual para cotizar, así que solo cotizas hasta ahí. Confirma este caso en el SII.");
      else if (r.cotiza && cobertura === "total" && !r.impago) avisos.push("Con cobertura total, toda la retención se va a tus cotizaciones. Lo de la AFP queda en tu cuenta.");
      else if (cobertura === "parcial" && r.afpIncompleta) avisos.push("Con esta AFP la retención no alcanza a sobrar, ni con parcial.");
      if (r.interesesExentos) avisos.push("Con solo sueldo, tus intereses no pagan impuesto hasta 20 UTM al año.");
      if (r.impago) avisos.push(`Incluye ${pesos(r.impago)} que no pagaste mes a mes, sin multas ni intereses.`);
      if (datos.contribuciones > r.creditoContribuciones) avisos.push("Las contribuciones bajan el impuesto, pero lo que sobra no se devuelve.");
      if (res < 0 && OTROS.slice(1).some((id) => datos[id])) avisos.push("Arriendos e inversiones suben tu impuesto y no traen nada retenido.");
      else if (res < 0 && r.cotiza && !r.sobreTope && !r.impago) avisos.push("El impuesto sale de tu bolsillo porque la retención ya se usó.");
    }
    $("aviso-caso").textContent = avisos.join(" ");

    const c = r.cotizaciones, n = (x) => (vacio ? 0 : x), si = (nombre, x) => (x ? [[nombre, x]] : []);
    const filas = [["Te retuvieron en boletas", n(r.retencion - r.pagoMensual)],
      ...(datos.plataformas ? [[datos.ppm ? "Pagaste tú cada mes" : "Debiste pagar cada mes", r.pagoMensual]] : []), ["Seguro de invalidez", n(c.sis)], ["Seguro de accidentes", n(c.accidentes)],
      ["Ley SANNA", n(c.sanna)], ["Salud", n(c.salud)], ["AFP", n(c.afp)], null,
      ["Boletas", n(datos.boletas)], ...si("Sin retención", datos.plataformas), ["Gastos presuntos", -n(r.gastos)],
      ...(datos.sueldo ? [["Sueldo del año, ya descontado", n(r.rentaSueldo)]] : []),
      ...si("Arriendos", datos.arriendos), ...si(r.interesesExentos ? "Intereses, exentos" : "Intereses", datos.intereses), ...si("Criptoactivos y extranjero", datos.ganancias),
      ...si("APV régimen B", -r.rebajaApv),
      ["Renta que paga impuesto", n(r.renta)], ["Impuesto según la tabla", n(r.impuestoTabla)],
      ...si("Rebaja por contribuciones", -r.creditoContribuciones), ...si("10% de fondos mutuos y acciones", r.impuestoFondos),
      ["Impuesto del año", n(r.impuestoAnual)],
      ...(datos.sueldo ? [["Ya pagado en tu sueldo", n(r.impuestoSueldo)]] : [])];
    $("detalle").innerHTML = filas.map((x) => x ? `<div class="dato"><dt>${x[0]}</dt><dd>${x[1] < 0 ? "− " : ""}${pesos(Math.abs(x[1]))}</dd></div>` : '<div class="corte"></div>').join("");
    animar(repartir(r), Math.abs(res));
  }

  campoMonto($("boletas"));
  campoMonto($("sueldo"));
  for (const id of [...OTROS, "contribuciones", "apv"]) campoMonto($(id));
  document.querySelectorAll("input[type=radio], input[type=checkbox], select").forEach((e) => e.addEventListener("change", mostrar));
  new ResizeObserver(dibujar).observe($("flujo"));
  window.addEventListener("pageshow", mostrar);
  mostrar();
})();

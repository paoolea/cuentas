// Une los gastos, el tiempo y el margen con el precio, y dibuja de qué está hecho.
(function () {
  "use strict";
  const C = window.Calculos, Q = window.Cobrar;
  const $ = (id) => document.getElementById(id);
  const TOPE = 99999999, MAX_GASTOS = 12;
  const pesos = (n) => "$ " + C.formatear(n);
  const poner = (el, texto) => { if (el.textContent !== texto) el.textContent = texto; };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const cobros = [...document.querySelectorAll('input[name="tasa"]')];
  // Desde 2028 parte marcado el 17%.
  if (new Date().getFullYear() >= 2028) cobros.find((t) => t.value === "2028").checked = true;

  // Campo de monto con puntos de miles, sin mover el cursor de su lugar.
  function campoMonto(campo, alCambiar) {
    let anterior = "";
    campo.addEventListener("input", (evento) => {
      let texto = campo.value, cursor = campo.selectionStart;
      if (texto.length < anterior.length && C.leer(texto) === C.leer(anterior)) {
        if (evento.inputType === "deleteContentBackward") cursor = Math.max(0, cursor - 1);
        texto = texto.slice(0, cursor) + texto.slice(cursor + 1);
      }
      const despues = texto.slice(cursor).replace(/\D/g, "").length;
      const monto = C.leer(texto);
      campo.value = anterior = monto === null ? "" : C.formatear(Math.min(monto, TOPE));
      let posicion = campo.value.length;
      for (let vistas = 0; vistas < despues && posicion > 0; posicion--) if (/\d/.test(campo.value[posicion - 1])) vistas++;
      campo.setSelectionRange(posicion, posicion);
      alCambiar();
    });
  }
  const monto = (campo) => C.leer(campo.value) ?? 0;

  // Gastos: cada uno es una copia de la plantilla.
  function agregar(nombre, alMes, enfocar) {
    if ($("gastos").children.length >= MAX_GASTOS) return;
    const g = $("gasto").content.firstElementChild.cloneNode(true);
    const [campoNombre, campo] = g.querySelectorAll("input"), mes = g.querySelector(".mes");
    campoNombre.value = nombre;
    mes.setAttribute("aria-pressed", alMes);
    const nombrar = () => {
      const n = campoNombre.value.trim() || "este gasto";
      campo.setAttribute("aria-label", "Monto de " + n);
      g.querySelector(".quitar").setAttribute("aria-label", "Quitar " + n);
      mes.setAttribute("aria-label", n + ": se paga al mes");
    };
    nombrar();
    campoNombre.addEventListener("input", nombrar);
    campoMonto(campo, mostrar);
    mes.addEventListener("click", () => { mes.setAttribute("aria-pressed", mes.getAttribute("aria-pressed") !== "true"); mostrar(); });
    g.querySelector(".quitar").addEventListener("click", () => {
      const vecino = g.nextElementSibling || g.previousElementSibling;
      g.remove();
      (vecino ? vecino.querySelector(".quitar") : document.querySelector("[data-otro]")).focus();
      mostrar();
    });
    $("gastos").append(g);
    if (enfocar) (nombre ? campo : campoNombre).focus();
    mostrar();
  }
  document.querySelectorAll("[data-agrega]").forEach((b) => b.addEventListener("click", () => {
    agregar(b.dataset.agrega, b.hasAttribute("data-mes"), true);
    if (b.dataset.agrega) b.hidden = true;
  }));

  const horas = () => Math.min(999, C.leer($("horas").value) ?? 0);

  // Anillo: cada parte ocupa lo que pesa en el precio.
  const RADIO = 84, VUELTA = 2 * Math.PI * RADIO;
  let partes = [], cuadro = 0;
  function dibujar(valores) {
    const total = valores.reduce((a, p) => a + p.valor, 0);
    let svg = `<circle r="${RADIO}" class="vacio"/>`, giro = 0;
    if (total) {
      for (const p of valores) {
        const largo = (p.valor / total) * VUELTA;
        const corte = largo < VUELTA - .01 ? Math.min(3, largo / 2) : 0;
        if (largo > .2) svg += `<circle r="${RADIO}" class="${p.clase}" stroke-dasharray="${largo - corte} ${VUELTA}" stroke-dashoffset="${-giro}"/>`;
        giro += largo;
      }
    }
    $("anillo").innerHTML = svg;
  }
  function animar(meta) {
    cancelAnimationFrame(cuadro);
    const desde = meta.map((p) => partes.find((q) => q.id === p.id)?.valor ?? 0);
    const inicio = performance.now(), dura = quieto.matches ? 1 : 550;
    const paso = (ahora) => {
      const t = quieto.matches ? 1 : Math.min(1, Math.max(0, (ahora - inicio) / dura)), k = 1 - (1 - t) ** 3;
      partes = meta.map((p, i) => ({ ...p, valor: desde[i] + (p.valor - desde[i]) * k }));
      dibujar(partes);
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    paso(inicio);
  }

  function mostrar() {
    const filas = [...$("gastos").children];
    const gastos = filas.map((g) => ({
      monto: monto(g.querySelector(".caja input")), alMes: g.querySelector(".mes").getAttribute("aria-pressed") === "true",
    }));
    const elegido = cobros.find((t) => t.checked).value, factura = elegido === "factura";
    const margen = Number($("margen").value);
    const r = Q.proyecto({ gastos, horas: horas(), valorHora: monto($("valor")), margen, cobro: factura ? "factura" : C.RETENCION[elegido] });

    filas.forEach((g, i) => poner(g.querySelector("small"), gastos[i].alMes ? `cobras ${pesos(r.costos[i])}` : ""));
    for (const salida of document.querySelectorAll("[data-valor]")) poner(salida, pesos(r[salida.dataset.valor]));
    poner($("queda"), pesos(r.tiempo + r.extra));
    poner($("t-precio"), factura ? "Haz la factura por, neto" : "Haz la boleta por");
    document.querySelectorAll(".t-impuesto").forEach((e) => poner(e, factura ? "IVA 19%" : `Retención ${elegido === "2027" ? 16 : 17}%`));
    poner($("t-final"), factura ? "Total que te pagan" : "Recibes");
    $("sin-iva").hidden = !factura;
    poner($("v-margen"), margen + "%");
    $("margen").setAttribute("aria-valuetext", margen + "%");
    document.querySelectorAll("input[type=range]").forEach((b) => b.style.setProperty("--lleno", (b.value - b.min) / (b.max - b.min)));
    document.querySelector("[data-otro]").disabled = filas.length >= MAX_GASTOS;

    animar([
      ...r.costos.map((valor, i) => ({ id: filas[i], valor, clase: "gasto" })),
      { id: "tiempo", valor: r.tiempo, clase: "tiempo" }, { id: "extra", valor: r.extra, clase: "extra" },
      { id: "impuesto", valor: r.impuesto, clase: "impuesto" },
    ]);
  }

  campoMonto($("valor"), mostrar);
  $("margen").addEventListener("input", mostrar);
  cobros.forEach((t) => t.addEventListener("change", mostrar));
  $("horas").addEventListener("input", () => {
    $("horas").value = $("horas").value.replace(/\D/g, "").slice(0, 3);
    mostrar();
  });
  $("horas").addEventListener("change", () => { $("horas").value = horas(); mostrar(); });
  document.querySelectorAll("[data-suma]").forEach((b) => b.addEventListener("click", () => {
    // Salta de 5 en 5, a múltiplos de 5.
    const antes = horas();
    $("horas").value = Math.min(999, Math.max(0, b.dataset.suma > 0 ? Math.floor(antes / 5) * 5 + 5 : Math.ceil(antes / 5) * 5 - 5));
    mostrar();
  }));

  // Ayuda opcional: del sueldo que quieres al valor de la hora.
  const ayudas = ["semana", "cobrables", "libres"];
  function ayudar() {
    const [semana, cobrables, libres] = ayudas.map((id) => Number($(id).value));
    poner($("v-semana"), String(semana)); poner($("v-cobrables"), cobrables + "%"); poner($("v-libres"), String(libres));
    $("cobrables").setAttribute("aria-valuetext", cobrables + "%");
    const ganar = monto($("ganar"));
    if (ganar) $("valor").value = C.formatear(Math.min(TOPE, Q.valorHora({ ganar, horas: semana, cobrables, libres })));
    mostrar();
  }
  campoMonto($("ganar"), ayudar);
  ayudas.forEach((id) => $(id).addEventListener("input", ayudar));

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Sin https el navegador no deja usar el portapapeles moderno.
      const aux = document.createElement("textarea");
      aux.value = texto;
      document.body.append(aux);
      aux.select();
      const listo = document.execCommand("copy");
      aux.remove();
      return listo;
    }
  }
  $("copiar").addEventListener("click", async () => {
    const listo = await copiar(document.querySelector('[data-valor="precio"]').textContent.replace(/\D/g, ""));
    $("copiar").textContent = listo ? "Copiado" : "No se pudo";
    setTimeout(() => ($("copiar").textContent = "Copiar"), 1500);
  });

  for (const [nombre, alMes] of [["Producción", false], ["Movilidad", false], ["Comida", false], ["Luz e internet", true]]) agregar(nombre, alMes);
  window.addEventListener("pageshow", mostrar);
})();

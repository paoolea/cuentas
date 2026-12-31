// Une los controles con las tarjetas y dibuja el año, una columna por semana.
(function () {
  "use strict";
  const C = window.Calculos, Q = window.Cobrar;
  const $ = (id) => document.getElementById(id);
  const TOPE = 999999999; // Más arriba los números pierden precisión.
  const barras = ["horas", "cobrables", "libres"];
  const tasas = [...document.querySelectorAll('input[name="tasa"]')];
  // Desde 2028 parte marcado el 17%.
  if (new Date().getFullYear() >= 2028) tasas.find((t) => t.value === "2028").checked = true;

  // Orden en que se van liberando semanas: verano, septiembre, fin de año, invierno.
  const LIBRES = [5, 6, 7, 37, 51, 28, 4, 29, 0, 38, 8, 30];
  for (let i = 0; i < Q.SEMANAS; i++) {
    const semana = document.createElement("i");
    semana.style.setProperty("--s", i);
    $("anio").append(semana);
  }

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
      campo.value = anterior = monto === null ? "" : C.formatear(Math.min(monto, TOPE));
      let posicion = campo.value.length;
      for (let vistas = 0; vistas < despues && posicion > 0; posicion--) if (/\d/.test(campo.value[posicion - 1])) vistas++;
      campo.setSelectionRange(posicion, posicion);
      mostrar();
    });
    window.addEventListener("pageshow", () => (anterior = campo.value));
  }

  const horasProyecto = () => Math.min(999, Math.max(1, C.leer($("proyecto").value) ?? 1));

  function mostrar() {
    const [horas, cobrables, libres] = barras.map((id) => Number($(id).value));
    const datos = {
      ganar: C.leer($("ganar").value) ?? 0, gastos: C.leer($("gastos").value) ?? 0,
      horas, cobrables, libres, proyecto: horasProyecto(),
      tasa: C.RETENCION[tasas.find((t) => t.checked).value],
    };
    const r = Q.calcular(datos);
    for (const salida of document.querySelectorAll("[data-valor]")) {
      const [tarjeta, nombre] = salida.dataset.valor.split(".");
      const texto = "$ " + C.formatear(r[tarjeta][nombre]);
      if (salida.textContent !== texto) salida.textContent = texto;
    }

    $("v-horas").textContent = horas;
    $("v-cobrables").textContent = cobrables + "%";
    $("v-libres").textContent = libres;
    for (const id of barras) {
      const b = $(id);
      b.style.setProperty("--lleno", (b.value - b.min) / (b.max - b.min));
    }
    $("cobrables").setAttribute("aria-valuetext", cobrables + "%");

    $("anio").style.setProperty("--cobra", cobrables / 100);
    const fuera = new Set(LIBRES.slice(0, libres));
    [...$("anio").children].forEach((s, i) => s.classList.toggle("libre", fuera.has(i)));
    $("h-cobrables").textContent = C.formatear(r.horasCobrables) + " h";
    $("h-sin").textContent = C.formatear(r.horasSinCobrar) + " h";
    $("h-libres").textContent = libres + (libres === 1 ? " semana" : " semanas");
    $("ojo").textContent = r.hora.bruto > r.ingenua.bruto
      ? `Sin contar esto cobrarías $ ${C.formatear(r.ingenua.bruto)} la hora, y no te alcanzaría.` : "";
  }

  campoMonto($("ganar"));
  campoMonto($("gastos"));
  barras.forEach((id) => $(id).addEventListener("input", mostrar));
  tasas.forEach((t) => t.addEventListener("change", mostrar));

  $("proyecto").addEventListener("input", () => {
    $("proyecto").value = $("proyecto").value.replace(/\D/g, "").slice(0, 3);
    mostrar();
  });
  $("proyecto").addEventListener("change", () => { $("proyecto").value = horasProyecto(); mostrar(); });
  document.querySelectorAll("[data-suma]").forEach((b) => b.addEventListener("click", () => {
    // Salta de 5 en 5, a múltiplos de 5.
    const antes = horasProyecto(), paso = Number(b.dataset.suma);
    $("proyecto").value = Math.min(999, Math.max(1, paso > 0 ? Math.floor(antes / 5) * 5 + 5 : Math.ceil(antes / 5) * 5 - 5));
    mostrar();
  }));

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
  for (const boton of document.querySelectorAll("[data-copiar]")) {
    boton.addEventListener("click", async () => {
      const valor = document.querySelector(`[data-valor="${boton.dataset.copiar}"]`);
      boton.textContent = (await copiar(valor.textContent.replace(/\D/g, ""))) ? "Copiado" : "No se pudo";
      setTimeout(() => (boton.textContent = "Copiar"), 1500);
    });
  }

  // El navegador puede recordar los valores al volver a la página.
  window.addEventListener("pageshow", mostrar);
  mostrar();
})();

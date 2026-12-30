// Une el campo de monto con las tarjetas. Cada resultado es un elemento data-valor="tarjeta.campo".
(function () {
  "use strict";
  const C = window.Calculos;
  const campo = document.getElementById("monto");
  const borrar = document.getElementById("borrar");
  const nota = document.getElementById("nota");
  const tasas = [...document.querySelectorAll('input[name="tasa"]')];

  // Desde 2028 parte marcado el 17%.
  if (tasas.length && new Date().getFullYear() >= 2028) {
    tasas.find((t) => t.value === "2028").checked = true;
  }

  function resultados(monto) {
    if (tasas.length) {
      const tasa = C.RETENCION[tasas.find((t) => t.checked).value];
      return { a: C.boletaDesdeLiquido(monto, tasa), b: C.boletaDesdeBruto(monto, tasa) };
    }
    return { a: C.facturaDesdeNeto(monto), b: C.facturaDesdeTotal(monto) };
  }

  function mostrar() {
    const monto = C.leer(campo.value) ?? 0;
    const datos = resultados(monto);
    for (const salida of document.querySelectorAll("[data-valor]")) {
      const [tarjeta, nombre] = salida.dataset.valor.split(".");
      salida.textContent = "$ " + C.formatear(datos[tarjeta][nombre]);
    }
    if (nota) {
      nota.textContent = datos.b.total === monto ? "" :
        `Con un neto sin decimales no se llega justo a $ ${C.formatear(monto)}.`;
    }
    borrar.disabled = campo.value === "";
  }

  let anterior = "";
  campo.addEventListener("input", (evento) => {
    let texto = campo.value;
    let cursor = campo.selectionStart;
    // Si solo se borró un punto, se borra la cifra vecina: el punto volvería a aparecer.
    if (texto.length < anterior.length && C.leer(texto) === C.leer(anterior)) {
      if (evento.inputType === "deleteContentBackward") cursor = Math.max(0, cursor - 1);
      texto = texto.slice(0, cursor) + texto.slice(cursor + 1);
    }
    const despues = texto.slice(cursor).replace(/\D/g, "").length;
    const monto = C.leer(texto);
    campo.value = anterior = monto === null ? "" : C.formatear(monto);
    let posicion = campo.value.length;
    for (let vistas = 0; vistas < despues && posicion > 0; posicion--) {
      if (/\d/.test(campo.value[posicion - 1])) vistas++;
    }
    campo.setSelectionRange(posicion, posicion);
    mostrar();
  });

  borrar.addEventListener("click", () => {
    campo.value = anterior = "";
    mostrar();
    campo.focus();
  });
  tasas.forEach((t) => t.addEventListener("change", mostrar));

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
      const listo = await copiar(valor.textContent.replace(/\D/g, ""));
      boton.textContent = listo ? "Copiado" : "No se pudo";
      setTimeout(() => (boton.textContent = "Copiar"), 1500);
    });
  }

  // El navegador puede recordar el monto al volver a la página.
  window.addEventListener("pageshow", () => { anterior = campo.value; mostrar(); });
  mostrar();
})();

// Presentación de los resultados. Solo mira los textos: no toca los cálculos.
(function () {
  "use strict";
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const principales = [...document.querySelectorAll(".principal [data-valor]")];

  // La cifra más larga manda el tamaño, para que las dos tarjetas usen el mismo.
  function ajustar() {
    const cifras = Math.max(9, ...principales.map((p) => p.textContent.length));
    document.querySelector("main").style.setProperty("--cifras", cifras);
  }

  for (const el of document.querySelectorAll("[data-valor]")) {
    let antes = el.textContent;
    new MutationObserver(() => {
      if (el.textContent === antes) return;
      antes = el.textContent;
      ajustar();
      if (quieto.matches) return;
      // Cada resultado que cambia sube suavemente a su lugar.
      el.animate([{ opacity: .35, translate: "0 .22em" }, { opacity: 1, translate: "0 0" }],
        { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    }).observe(el, { childList: true });
  }
  ajustar();
})();

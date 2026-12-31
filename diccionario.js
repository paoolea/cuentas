// Muestra cada carta cuando aparece en pantalla.
(function () {
  "use strict";
  const cartas = document.querySelectorAll(".palabra");
  if (!("IntersectionObserver" in window)) {
    cartas.forEach((c) => c.classList.add("visto"));
    return;
  }
  const mirar = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("visto");
      mirar.unobserve(e.target);
    }
  }, { threshold: .15 });
  cartas.forEach((c) => mirar.observe(c));
})();

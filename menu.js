// Cierra el menú al tocar afuera o con Escape.
(function () {
  "use strict";
  const menus = [...document.querySelectorAll(".menu-sitio details")];
  document.addEventListener("click", (e) => {
    menus.forEach((m) => { if (!m.contains(e.target)) m.open = false; });
  });
  document.addEventListener("keydown", (e) => {
    const abierto = menus.find((m) => m.open);
    if (e.key !== "Escape" || !abierto) return;
    abierto.open = false;
    abierto.querySelector("summary").focus();
  });
})();

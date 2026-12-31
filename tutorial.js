// Pasa los pasos y anima cada pantalla de los tutoriales.
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const laminas = [...document.querySelectorAll(".lamina")];
  const avance = $(".avance"), anterior = $("#anterior"), siguiente = $("#siguiente");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const SUAVE = "cubic-bezier(.2,.8,.2,1)";
  let actual = -1, animaciones = [];
  avance.innerHTML = "<span></span>".repeat(laminas.length);

  // Cada animación termina en el estado normal de la página (data-a = tipo, data-t = inicio en ms).
  const TIPOS = {
    up: [[{ opacity: 0, translate: "0 28px" }, { opacity: 1, translate: "0 0" }], 650],
    fila: [[{ opacity: 0, translate: "-28px 0" }, { opacity: 1, translate: "0 0" }], 550],
    pop: [[{ opacity: 0, scale: .85 }, { opacity: 1, scale: 1 }], 550],
    tipeo: [[{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], 600, "steps(14)"],
    abrir: [[{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 -40px 0)" }], 700],
    trazo: [[{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 700],
    papel: [[{ opacity: 0, translate: "0 70%", rotate: "8deg" }, { opacity: 1, translate: "0 0", rotate: "0deg" }], 1000],
    timbre: [[{ opacity: 0, scale: 2.4 }, { opacity: 1, scale: 1 }], 320, "cubic-bezier(.5,0,.8,.4)"],
  };
  function animar(el, cuadros, delay, duration, easing, fill) {
    const a = el.animate(cuadros, { delay, duration, easing: easing || SUAVE, fill: fill || "backwards" });
    animaciones.push(a);
    return a;
  }

  // Sale: se congela lo que esté a medias y todo se va desde donde está. La caja oscura queda quieta.
  const SALIDA = 300, CRUCE = 220;
  let reloj = 0, saliente = null;
  function terminarSalida() {
    clearTimeout(reloj);
    if (!saliente) return;
    saliente.lamina.hidden = true;
    saliente.lamina.inert = false;
    saliente.animaciones.forEach((a) => a.cancel());
    saliente = null;
  }
  function salir(lamina, sentido) {
    saliente = { lamina, animaciones };
    animaciones.forEach((a) => { if (a.playState === "running") a.pause(); });
    lamina.inert = true;
    const carta = lamina.querySelector(".carta");
    const piezas = [...lamina.querySelector(".titular").children, ...carta.querySelectorAll(":scope > .ventana, .cuerpo > *, .reqs > *, .tiempo > *")];
    piezas.forEach((el, k) => {
      animar(el, [{ opacity: 0, translate: `${-70 * sentido}px 0` }], Math.min(k * 22, 110), SALIDA - 110, "cubic-bezier(.5,0,.9,.5)", "forwards");
    });
    lamina.style.zIndex = 0;
    animar(carta, [{ opacity: 0 }], CRUCE + 160, 120, "linear", "forwards");
    reloj = setTimeout(terminarSalida, CRUCE + 290);
    return carta.getBoundingClientRect().top;
  }

  // Entra: "base" es la espera mientras sale la anterior; "alto" es dónde estaba la caja anterior.
  function entrar(lamina, sentido, base, alto) {
    const carta = lamina.querySelector(".carta");
    if (alto === null) animar(carta, [{ opacity: 0, translate: "140px 0", scale: .94 }, { opacity: 1, translate: "0 0", scale: 1 }], 0, 800);
    else {
      animar(carta, [{ opacity: 0 }, { opacity: 1 }], base, 240, "linear");
      animar(carta, [{ translate: `0 ${alto - carta.getBoundingClientRect().top}px` }, { translate: "0 0" }], base, 450);
    }
    lamina.querySelectorAll("[data-a]").forEach((el) => {
      if (el === carta) return;
      const [cuadros, dura, curva] = TIPOS[el.dataset.a];
      const texto = el.parentElement.classList.contains("titular");
      animar(el, texto || el.dataset.a === "fila"
        ? [{ opacity: 0, translate: `${(texto ? 60 : 40) * sentido}px 0` }, { opacity: 1, translate: "0 0" }]
        : cuadros, base + Number(el.dataset.t), dura, curva);
    });
    // El puntero llega, aprieta y la opción se enciende.
    lamina.querySelectorAll("[data-clic]").forEach((el) => {
      const t = base + Number(el.dataset.clic), cursor = el.querySelector(".cursor");
      if (cursor) {
        animar(cursor, [{ opacity: 0, translate: "-11rem 9rem" }, { opacity: 1, offset: .3 }, { opacity: 1, translate: "0 0" }], t - 850, 850);
        animar(cursor, [{ scale: 1 }, { scale: .7 }, { scale: 1 }], t, 280, SUAVE, "none");
      }
      animar(el, [{ backgroundColor: "#1b2723", color: "#eef2ec" }, { backgroundColor: "#eef2ec", color: "#101916" }], t + 90, 260);
      animar(el, [{ scale: 1 }, { scale: .975 }, { scale: 1 }], t, 320, SUAVE, "none");
    });
  }

  function ir(n) {
    n = Math.max(0, Math.min(laminas.length - 1, n));
    if (n === actual) return;
    terminarSalida();
    const sentido = n > actual ? 1 : -1, lamina = laminas[n], anteriorLamina = laminas[actual];
    actual = n;
    lamina.hidden = false;
    lamina.style.zIndex = 1;
    lamina.scrollTop = 0;
    [...avance.children].forEach((s, k) => s.classList.toggle("on", k <= n));
    $("#donde").textContent = lamina.getAttribute("aria-label");
    anterior.disabled = n === 0;
    siguiente.firstElementChild.textContent = n === 0 ? "Empezar" : n === laminas.length - 1 ? "Repetir" : "Siguiente";
    history.replaceState(null, "", "#" + lamina.id);
    if (quieto.matches || !anteriorLamina) {
      laminas.forEach((l) => { l.hidden = l !== lamina; });
      animaciones = [];
      if (!quieto.matches) entrar(lamina, sentido, 0, null);
      return;
    }
    const alto = salir(anteriorLamina, sentido);
    animaciones = [];
    entrar(lamina, sentido, CRUCE, alto);
  }
  siguiente.addEventListener("click", () => ir(actual === laminas.length - 1 ? 0 : actual + 1));
  anterior.addEventListener("click", () => ir(actual - 1));
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") ir(actual + 1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") ir(actual - 1);
    else return;
    e.preventDefault();
  });
  let toque = null;
  addEventListener("touchstart", (e) => { toque = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  addEventListener("touchend", (e) => {
    if (!toque) return;
    const dx = e.changedTouches[0].clientX - toque.clientX, dy = e.changedTouches[0].clientY - toque.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) ir(actual + (dx < 0 ? 1 : -1));
  }, { passive: true });
  const desdeUrl = () => laminas.findIndex((l) => "#" + l.id === location.hash);
  addEventListener("hashchange", () => { if (desdeUrl() >= 0) ir(desdeUrl()); });
  ir(Math.max(0, desdeUrl()));
})();

// © 2026 Victor Benitez. Todos los derechos reservados. Prohibida su copia o reutilización sin permiso.
// Página completa de cada propiedad: galería, video, pantalla completa, compartir y volver.
(function () {
  const $ = s => document.querySelector(s);
  const gal = $("#galeria");

  // ---- Volver: si venimos de la web, vuelve atrás (queda donde estaba); si no, va al inicio
  document.querySelectorAll("[data-volver]").forEach(a => a.addEventListener("click", e => {
    try {
      if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
        e.preventDefault(); history.back();
      }
    } catch (_) {}
  }));

  // ---- Compartir (botón de la caja en PC y botón redondo de la barra de abajo en celular)
  document.querySelectorAll("[data-compartir]").forEach(comp => comp.addEventListener("click", async () => {
    const url = comp.dataset.url, title = comp.dataset.titulo;
    if (navigator.share) { try { await navigator.share({ title, url }); } catch (_) {} return; }
    const txt = comp.innerHTML;
    try { await navigator.clipboard.writeText(url); comp.textContent = comp.classList.contains("ba-comp") ? "✓" : "¡Link copiado!"; }
    catch (_) { prompt("Copiá el link:", url); }
    setTimeout(() => comp.innerHTML = txt, 2500);
  }));

  // ---- Dirección: link a Google Maps, preguntando antes de salir de la página
  document.querySelectorAll("[data-preguntar-mapa]").forEach(a => a.addEventListener("click", e => {
    if (!confirm("¿Abrir la dirección en Google Maps?")) e.preventDefault();
  }));

  if (!gal) return;
  const fotos = JSON.parse(gal.dataset.fotos || "[]");
  let i = 0;
  const img = $("#g-img");

  function ver(n, sinAnim) {
    if (!fotos.length) return;
    i = (n + fotos.length) % fotos.length;
    if (sinAnim) img.src = fotos[i];
    else { img.classList.add("cambiando"); setTimeout(() => { img.src = fotos[i]; img.classList.remove("cambiando"); }, 120); }
    if ($("#g-cont")) $("#g-cont").textContent = `${i + 1} / ${fotos.length}`;
    document.querySelectorAll("#miniaturas img").forEach((m, k) => {
      m.classList.toggle("activa", k === i);
      if (k === i) m.scrollIntoView({ block: "nearest", inline: "center", behavior: sinAnim ? "auto" : "smooth" });
    });
    const u = new URL(location.href);
    if (i) u.searchParams.set("foto", i); else u.searchParams.delete("foto");
    history.replaceState(history.state, "", u);
  }

  // Abrir en la misma foto que se estaba mirando en la vista previa (?foto=3)
  const inicial = parseInt(new URLSearchParams(location.search).get("foto")) || 0;
  ver(inicial < fotos.length ? inicial : 0, true);

  gal.addEventListener("click", e => {
    const b = e.target.closest("[data-g]"); if (b) ver(i + +b.dataset.g);
    const m = e.target.closest("#miniaturas img"); if (m) ver(+m.dataset.i);
    const md = e.target.closest("[data-medio]"); if (md) medio(md.dataset.medio);
    if (e.target.id === "g-completa" || (e.target === img && !gal.classList.contains("completa"))) completa(!gal.classList.contains("completa"));
  });

  // Pantalla completa (anda también en iPhone: es CSS, no la API de pantalla completa)
  function completa(si) {
    gal.classList.toggle("completa", si);
    document.body.classList.toggle("sin-scroll", si);
    $("#g-completa").textContent = si ? "✕" : "⛶";
    $("#g-completa").setAttribute("aria-label", si ? "Cerrar pantalla completa" : "Pantalla completa");
  }

  document.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") ver(i + 1);
    if (e.key === "ArrowLeft") ver(i - 1);
    if (e.key === "Escape") completa(false);
  });

  // Deslizar con el dedo
  let x0 = null;
  $("#g-principal").addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  $("#g-principal").addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) ver(i + (dx < 0 ? 1 : -1));
  });

  // Fotos / Video
  function medio(cual) {
    const v = $("#g-video"); if (!v) return;
    const video = cual === "video";
    $("#g-principal").hidden = video;
    if ($("#miniaturas")) $("#miniaturas").hidden = video;
    v.hidden = !video;
    if (video && !v.innerHTML) v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?rel=0&playsinline=1" title="Video de la propiedad" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    if (!video) v.innerHTML = "";
    document.querySelectorAll("[data-medio]").forEach(b => b.classList.toggle("activa", b.dataset.medio === cual));
  }
})();

// © 2026 Victor Benitez. Todos los derechos reservados. Prohibida su copia o reutilización sin permiso.
// Partes que comparten los 4 diseños: datos, ficha (fotos, video, mapa) y favoritos.
// Cada página define abrirFicha(id) y, si quiere, alCambiarFavoritos().
const $ = s => document.querySelector(s);
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const valor = p => parseInt(String(p.precio).replace(/\D/g, "")) || 0;
const linkWA = texto => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
let props = [];
// Precios apagados en toda la web: no se ofrece filtrar ni ordenar por precio
function sinPrecios() {
  const f = $("#f-precio"); if (f) f.hidden = true;
  const o = $("#orden"); if (o) o.hidden = true;
}

// ---------- "Ver más" (solo celular, lo decide el CSS): se ven las primeras y el resto al tocar el botón ----------
// Lo que ya abrió se recuerda en la pestaña: al volver de una propiedad la lista sigue abierta en el mismo lugar.
let abiertas = new Set();
try { abiertas = new Set(JSON.parse(sessionStorage.getItem("vermas")) || []); } catch (_) {}
function listaCorta(clase, l, tarjeta, n, grupo = "") {
  const { vista, ...f } = filtro, clave = JSON.stringify([f, grupo]);
  const corta = l.length > n && !abiertas.has(clave);
  return `<div class="${clase}${corta ? " corta corta-" + n : ""}">${l.map(p => tarjeta(p)).join("")}</div>` +
    (corta ? `<button type="button" class="ver-mas" data-vermas="${esc(clave)}" data-n="${n}">Ver ${l.length - n} más${grupo}</button>` : "");
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-vermas]"); if (!b) return;
  const g = b.previousElementSibling;
  abiertas.add(b.dataset.vermas);
  try { sessionStorage.setItem("vermas", JSON.stringify([...abiertas])); } catch (_) {}
  g.classList.remove("corta");
  g.children[+b.dataset.n]?.focus({ preventScroll: true });
  b.remove();
});

// Al volver de una propiedad, quedar donde estaba: la lista se arma después de cargar y el navegador solo no siempre acierta.
// (Si la página vuelve "congelada" de la memoria, como suele hacer el iPhone, esto no corre: ya está en su lugar.)
const clavePos = "pos" + location.pathname + location.search;
const volviendo = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
if (volviendo) history.scrollRestoration = "manual";
addEventListener("pagehide", () => { try { sessionStorage.setItem(clavePos, Math.round(scrollY)); } catch (_) {} });
function volverAlLugar() {
  if (!volviendo) return;
  try { scrollTo({ top: +sessionStorage.getItem(clavePos) || 0, behavior: "instant" }); } catch (_) {}
  const soltar = () => setTimeout(() => history.scrollRestoration = "auto", 300);
  if (document.readyState === "complete") soltar(); else addEventListener("load", soltar);
}

// ---------- Ubicación, video y página propia ----------
const lugarTexto = p => [p.calle, p.barrio].filter(Boolean).join(", ");
function consultaMapa(p) {
  if (p.lat && p.lng) return `${p.lat},${p.lng}`;
  if (p.calle) return `${p.calle}, ${p.barrio || "Córdoba"}, Córdoba, Argentina`;
  return "";
}
const linkGoogleMaps = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
function idYouTube(url) {
  const m = String(url || "").match(/(?:youtu\.be\/|shorts\/|embed\/|[?&]v=)([\w-]{11})/);
  return m ? m[1] : "";
}
// Link para compartir: la página propia del aviso (se ve con foto en WhatsApp y la encuentra Google)
function linkCompartir(p) {
  const base = location.href.split(/[?#]/)[0].replace(/[^/]*$/, "");
  return p.pagina ? base + p.pagina : base + "#prop-" + p.id;
}
function textoConsulta(p) {
  return `Hola! Me interesa: ${p.titulo} (${lugarTexto(p)}, ${p.precio}). ${linkCompartir(p)}`;
}

// ---------- Datos: planilla de Google (CSV) o propiedades.json ----------
function leerCSV(txt) {
  const filas = []; let fila = [], campo = "", comillas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (comillas) {
      if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else if (c !== "\r") campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const cab = filas.shift().map(h => h.trim().toLowerCase());
  return filas.filter(f => f.some(x => x.trim())).map((f, i) => {
    const o = { id: "p" + i };
    cab.forEach((h, j) => o[h] = (f[j] || "").trim());
    o.fotos = (o.fotos || "").split(/\s+/).filter(Boolean);
    o.destacada = /^(si|sí|x|true)$/i.test(o.destacada || "");
    return o;
  });
}
async function cargarPropiedades() {
  if (CONFIG.planillaGoogleCSV) return leerCSV(await (await fetch(CONFIG.planillaGoogleCSV)).text());
  const l = await (await fetch("propiedades.json", { cache: "no-store" })).json();
  return l.filter(p => !p.oculta); // ocultas desde el panel
}
// Cartel sobre la foto si está Reservada / Vendida / Alquilada (se marca en el panel)
function cintaEstado(p) {
  return p.estado ? `<span class="cinta-estado">${esc(p.estado)}</span>` : "";
}
// Destacados: 1) los marcados ⭐ en el panel o puestos en config.js; 2) después, los que él paga más caro en La Voz
// (Súper destacado, Vidriera, Súper premium); 3) si no hay ninguno, los que tienen video y los más nuevos.
const RANGO_PLAN = { super_destacado: 0, vidriera: 1, super_premium: 2 };
function destacadas(cuantas) {
  let l = props.filter(p => p.destacada || (CONFIG.destacadas || []).includes(String(p.id)));
  l = l.concat(props.filter(p => p.plan in RANGO_PLAN && !l.includes(p))
    .sort((a, b) => RANGO_PLAN[a.plan] - RANGO_PLAN[b.plan] || !!b.video - !!a.video)); // mismo plan: con video primero
  if (!l.length) l = [...props.filter(p => p.video), ...props.filter(p => !p.video)];
  return l.slice(0, cuantas);
}

// ---------- Ficha: fotos / video ----------
let galeria = { fotos: [], i: 0, timer: null };

function fichaMedioHTML(p) {
  const yt = idYouTube(p.video);
  const varias = (p.fotos || []).length > 1;
  return `
    ${yt ? `<div class="pestanas-medio" id="pestanas-medio">
      <button data-medio="fotos" class="activa">📷 Fotos</button>
      <button data-medio="video">▶ Video</button>
    </div>` : ""}
    <div id="medio-fotos">
      <div class="galeria">
        <img id="g-img" alt="">
        ${varias ? `
        <button class="g-btn g-ant" data-g="-1" aria-label="Foto anterior">‹</button>
        <button class="g-btn g-sig" data-g="1" aria-label="Foto siguiente">›</button>
        <button class="g-play" id="g-play" aria-label="Pasar fotos solas">▶</button>
        <span class="g-cont" id="g-cont"></span>` : ""}
      </div>
      ${varias ? `<div class="miniaturas" id="miniaturas">${p.fotos.map((f, i) => `<img loading="lazy" data-i="${i}" src="${esc(f)}" alt="">`).join("")}</div>` : ""}
    </div>
    ${yt ? `<div id="medio-video" class="video-wrap" hidden data-yt="${esc(yt)}"></div>` : ""}`;
}

function fichaMapaHTML(p) {
  const q = consultaMapa(p);
  if (!q) return "";
  return `
    <h4 class="ficha-sub">Ubicación</h4>
    <div class="mapa">
      <iframe loading="lazy" title="Mapa de la propiedad" referrerpolicy="no-referrer-when-downgrade"
        src="https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=16&output=embed"></iframe>
    </div>
    <a class="btn-mapa" target="_blank" rel="noopener" href="${linkGoogleMaps(q)}">Abrir en Google Maps</a>`;
}

function iniciarGaleria(p) {
  presentacion(false);
  galeria = { fotos: p.fotos || [], i: 0, timer: null };
  verFoto(0);
}
function verFoto(i) {
  const n = galeria.fotos.length; if (!n || !$("#g-img")) return;
  galeria.i = (i + n) % n;
  $("#g-img").src = galeria.fotos[galeria.i];
  if ($("#g-cont")) $("#g-cont").textContent = `${galeria.i + 1} / ${n}`;
  // "Ver en grande" abre la página completa en la misma foto
  document.querySelectorAll("a[data-grande]").forEach(a => a.href = `${a.dataset.grande}?foto=${galeria.i}`);
  document.querySelectorAll("#miniaturas img").forEach((m, k) => {
    m.classList.toggle("activa", k === galeria.i);
    if (k === galeria.i) m.scrollIntoView({ block: "nearest", inline: "center" });
  });
}
function presentacion(prender) {
  clearInterval(galeria.timer); galeria.timer = null;
  if (prender) galeria.timer = setInterval(() => verFoto(galeria.i + 1), 3000);
  if ($("#g-play")) $("#g-play").textContent = galeria.timer ? "❚❚" : "▶";
}
function verMedio(cual) {
  const v = $("#medio-video"); if (!v) return;
  const video = cual === "video";
  $("#medio-fotos").hidden = video;
  v.hidden = !video;
  if (video) {
    presentacion(false);
    if (!v.innerHTML) v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?rel=0&playsinline=1" title="Video de la propiedad" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  } else {
    v.innerHTML = ""; // corta el video al volver a las fotos
  }
  document.querySelectorAll("#pestanas-medio button").forEach(b => b.classList.toggle("activa", b.dataset.medio === cual));
}
function abrirDesdeURL() {
  const m = location.hash.match(/^#prop-(.+)$/);
  if (m) abrirFicha(decodeURIComponent(m[1]));
}

function conectarFicha() {
  const ficha = $("#ficha");
  ficha.addEventListener("click", e => {
    const g = e.target.closest("[data-g]"); if (g) { presentacion(false); verFoto(galeria.i + +g.dataset.g); }
    const m = e.target.closest("#miniaturas img"); if (m) { presentacion(false); verFoto(+m.dataset.i); }
    const medio = e.target.closest("[data-medio]"); if (medio) verMedio(medio.dataset.medio);
    if (e.target.id === "g-play") presentacion(!galeria.timer);
    if (e.target === ficha) ficha.close();
  });
  let toqueX = null;
  ficha.addEventListener("touchstart", e => { if (e.target.id === "g-img") toqueX = e.touches[0].clientX; }, { passive: true });
  ficha.addEventListener("touchend", e => {
    if (toqueX === null) return;
    const dx = e.changedTouches[0].clientX - toqueX; toqueX = null;
    if (Math.abs(dx) > 40) { presentacion(false); verFoto(galeria.i + (dx < 0 ? 1 : -1)); }
  });
  document.addEventListener("keydown", e => {
    const vid = $("#medio-video");
    if (!ficha.open || (vid && !vid.hidden)) return;
    if (e.key === "ArrowRight") verFoto(galeria.i + 1);
    if (e.key === "ArrowLeft") verFoto(galeria.i - 1);
  });
  $("#cerrar").addEventListener("click", () => ficha.close());
  ficha.addEventListener("close", () => {
    presentacion(false);
    if ($("#medio-video")) $("#medio-video").innerHTML = "";
    history.replaceState(null, "", location.pathname + location.search);
  });
  // Fotos que no cargan: se ocultan en vez de mostrar el ícono roto
  document.addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
  document.addEventListener("load", e => { if (e.target.tagName === "IMG") e.target.style.visibility = ""; }, true);
}

// ---------- Favoritos (quedan guardados en el celular de cada visitante) ----------
let favoritos = [];
try { favoritos = JSON.parse(localStorage.getItem("sg-favoritos") || "[]"); } catch (_) {}

function actualizarFavsUI() {
  if (props.length) favoritos = favoritos.filter(f => props.some(p => p.id === f.id));
  $("#contador-favs").textContent = favoritos.length;
  $("#btn-fav-flotante").classList.toggle("tiene-favs", favoritos.length > 0);
  document.querySelectorAll("[data-fav-id]").forEach(b =>
    b.classList.toggle("activo", favoritos.some(f => f.id === b.dataset.favId)));
  try { localStorage.setItem("sg-favoritos", JSON.stringify(favoritos)); } catch (_) {}
}
function toggleFavorito(id) {
  const p = props.find(x => x.id === id); if (!p) return;
  const i = favoritos.findIndex(f => f.id === id);
  if (i >= 0) favoritos.splice(i, 1);
  else favoritos.push({ id: p.id, titulo: p.titulo, precio: p.precio });
  actualizarFavsUI();
  if ($("#modal-favoritos").classList.contains("abierto")) listarFavoritos();
}
function listarFavoritos() {
  $("#lista-favoritos").innerHTML = favoritos.length
    ? favoritos.map(f => `
      <div class="fav-item">
        <button type="button" class="fav-abrir" data-abrir="${esc(f.id)}"><b>${esc(f.titulo)}</b><br><span>${esc(f.precio)}</span></button>
        <button type="button" class="btn-quitar" data-fav-id="${esc(f.id)}">Quitar</button>
      </div>`).join("")
    : `<p style="color:#666;font-size:14px">Todavía no guardaste propiedades. Tocá la ★ en las que te gusten.</p>`;
}
function conectarFavoritos() {
  // Estrella = favorito; abrir desde la lista de favoritos
  document.addEventListener("click", e => {
    const fav = e.target.closest("[data-fav-id]");
    if (fav) { e.stopPropagation(); e.preventDefault(); toggleFavorito(fav.dataset.favId); return; }
    const abrir = e.target.closest("[data-abrir]");
    if (abrir) { $("#modal-favoritos").classList.remove("abierto"); abrirFicha(abrir.dataset.abrir); }
  }, true);
  $("#btn-fav-flotante").addEventListener("click", () => { listarFavoritos(); $("#modal-favoritos").classList.add("abierto"); });
  $("#btn-cerrar-fav").addEventListener("click", () => $("#modal-favoritos").classList.remove("abierto"));
  $("#modal-favoritos").addEventListener("click", e => { if (e.target.id === "modal-favoritos") e.target.classList.remove("abierto"); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") $("#modal-favoritos").classList.remove("abierto"); });
}

// ---------- Selector de diseño (solo mientras el cliente elige) ----------
// Diseños 1-2 viven en index.html (?d=1..2); 3 y 4 en diseno4.html (?d=3 = el del cliente que abre directo en grande)
function conectarSelectorDiseno(actual) {
  const sel = $("#selector-diseno"); if (!sel) return;
  sel.innerHTML = [1, 2, 3, 4].map(n => `<button data-d="${n}" class="${String(n) === String(actual()) ? "activa" : ""}">Diseño ${n}</button>`).join("");
  sel.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset.d;
    try { localStorage.setItem("diseno", d); } catch (_) {}
    const enIndex = !/diseno4\.html$/.test(location.pathname);
    if (d === "3" || d === "4") { location.href = "diseno4.html" + (d === "3" ? "?d=3" : ""); return; }
    if (!enIndex) { location.href = "index.html?d=" + d; return; }
    document.body.dataset.diseno = d;
    history.replaceState(null, "", "?d=" + d);
    sel.querySelectorAll("button").forEach(x => x.classList.toggle("activa", x === b));
  });
}

// Descripción de La Voz: una línea por párrafo y "• " o "- " en las viñetas → párrafos, subtítulos y listas
function descripcionHTML(txt) {
  const out = [], lista = [];
  const cerrar = () => { if (lista.length) out.push(`<ul>${lista.map(x => { const i = x.indexOf(":");
    return `<li>${i > 0 && i <= 30 && x.slice(i + 1).trim() ? `<b>${esc(x.slice(0, i))}:</b>${esc(x.slice(i + 1))}` : esc(x)}</li>`; }).join("")}</ul>`); lista.length = 0; };
  const subtitulo = l => l.length <= 60 && (/[:;]$/.test(l) ||
    (l.length <= 40 && l.split(/\s+/).length <= 5 && !/[\d$.,]/.test(l) && /^[A-ZÁÉÍÓÚÑ]/.test(l)));
  for (let l of String(txt || "").split("\n")) {
    l = l.trim().replace(/^_+|_+$/g, "").trim();
    if (!l) continue;
    const m = l.match(/^[•\-–*·]\s*(.+)/);
    if (m) { lista.push(m[1]); continue; }
    cerrar();
    out.push(subtitulo(l) ? `<h4>${esc(l.replace(/[:;]$/, ""))}</h4>` : `<p>${esc(l)}</p>`);
  }
  cerrar();
  return out.length ? `<h4 class="ficha-sub">Descripción</h4><div class="desc-ordenada">${out.join("")}</div>` : "";
}
// Características como en la página grande: datos en grilla con íconos + comodidades con ✓ (Balcón, Ascensor...)
const NOMBRES_DATO = { "Superficie Total m2": "Superficie total", "Superficie Cubierta m2": "Superficie cubierta",
  "Cantidad por Pisos": "Pisos del edificio", "Condición de Inmueble": "Estado", "Piso Número": "Piso" };
const ICONOS_DATO = [["Superficie", "📐"], ["Dormitorio", "🛏️"], ["Baño", "🛁"], ["Antigüedad", "🕰️"], ["Piso", "🏢"],
  ["Plantas", "🏠"], ["Forma de Pago", "💵"], ["Estado", "⭐"], ["Orientación", "🧭"], ["Zona", "📍"],
  ["Departamentos por", "🚪"], ["Ocupada", "🔑"], ["Tipo", "🏷️"], ["Cochera", "🚗"]];
function detallesHTML(p) {
  const datos = [], extras = [];
  for (const x of p.detalles || []) {
    const i = x.indexOf(":"); let k = (i < 0 ? x : x.slice(0, i)).trim(), v = i < 0 ? "" : x.slice(i + 1).trim();
    if (!v || norm(k) === norm(v) || (/^Apto/.test(k) && /^S[ií]$/.test(v))) { extras.push(k); continue; }
    if (/^Apto/.test(k)) continue;
    k = NOMBRES_DATO[k] || k.replace(/^Cantidad de /, "");
    if (/^Superficie/.test(k) && /^[\d.,]+$/.test(v)) v += " m²";
    const ic = (ICONOS_DATO.find(([c]) => k.includes(c)) || [, "▪️"])[1];
    datos.push(`<div><span class="ic">${ic}</span><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`);
  }
  if (!datos.length && !extras.length) return "";
  return `<h4 class="ficha-sub">Características</h4>` +
    (datos.length ? `<dl class="datos">${datos.join("")}</dl>` : "") +
    (extras.length ? `<ul class="comodidades">${extras.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
}

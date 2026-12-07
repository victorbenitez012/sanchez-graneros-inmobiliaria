// © 2026 Victor Benitez. Todos los derechos reservados. Prohibida su copia o reutilización sin permiso.
// Diseños 1, 2 y 3 (index.html). Usa comun.js. No hace falta tocar este archivo para cargar propiedades.
const filtro = { operacion: "", tipo: "", texto: "", precio: "", vista: "separadas", orden: "nuevas" };

const ICONOS = {
  instagram: "📸 Instagram", facebook: "👍 Facebook", youtube: "▶️ YouTube",
  tiktok: "🎵 TikTok", lavoz: "📰 Avisos en La Voz"
};

async function cargar() {
  try { props = await cargarPropiedades(); }
  catch (e) {
    $("#grilla").innerHTML = `<p class="vacio">No se pudieron cargar las propiedades.</p>`;
    console.error(e); return;
  }
  const tipos = [...new Set(props.map(p => p.tipo).filter(Boolean))].sort();
  $("#f-tipo").insertAdjacentHTML("beforeend", tipos.map(t => `<option>${esc(t)}</option>`).join(""));
  const d = destacadas(6);
  $("#destacados").hidden = !d.length;
  $("#grilla-destacadas").innerHTML = d.map(p => tarjeta(p, true)).join("");
  if (!props.some(valor)) sinPrecios();
  mostrar();
  volverAlLugar();
  abrirDesdeURL();
}

function filtrar() {
  const t = norm(filtro.texto);
  const [pOp, pMin, pMax] = filtro.precio ? filtro.precio.split("|") : [];
  let lista = props.filter(p =>
    (!filtro.operacion || p.operacion === filtro.operacion) &&
    (!filtro.tipo || p.tipo === filtro.tipo) &&
    (!pOp || (p.operacion === pOp && valor(p) >= +pMin && (!pMax || valor(p) <= +pMax))) &&
    (!t || norm(`${p.titulo} ${p.barrio} ${p.calle} ${p.descripcion} ${p.tipo}`).includes(t)));
  if (filtro.orden === "menor") lista.sort((a, b) => (valor(a) || Infinity) - (valor(b) || Infinity) || 0); // sin precio: al final
  if (filtro.orden === "mayor") lista.sort((a, b) => valor(b) - valor(a));
  return lista;
}

function caracteristicas(p) {
  return [
    +p.m2 > 0 && `📐 ${esc(p.m2)} m²`,
    +p.dormitorios > 0 && `🛏️ ${esc(p.dormitorios)} dorm.`,
    +p.banos > 0 && `🚿 ${esc(p.banos)} baño${+p.banos > 1 ? "s" : ""}`
  ].filter(Boolean).map(x => `<span>${x}</span>`).join("");
}

function tarjeta(p, destacada) {
  const n = (p.fotos || []).length;
  return `
    <article class="tarjeta${destacada ? " es-destacada" : ""}" data-id="${esc(p.id)}" tabindex="0">
      <div class="foto">
        <img loading="lazy" src="${esc(p.fotos?.[0] || "")}" alt="${esc(p.titulo)}">
        <span class="etiqueta ${p.operacion === "Alquiler" ? "alq" : ""}">${esc(p.operacion)}</span>${cintaEstado(p)}
        <button type="button" class="fav-btn" data-fav-id="${esc(p.id)}" aria-label="Guardar en favoritos">&#9733;</button>
        <span class="marcas">${p.video ? `<span>▶ Video</span>` : ""}${n > 1 ? `<span>📷 ${n}</span>` : ""}</span>
      </div>
      <div class="info">
        <div class="precio">${esc(p.precio)}</div>
        <h3>${p.pagina ? `<a href="${esc(p.pagina)}">${esc(p.titulo)}</a>` : esc(p.titulo)}</h3>
        <div class="barrio">📍 ${esc(lugarTexto(p))}</div>
        <div class="carac">${caracteristicas(p)}</div>
      </div>
    </article>`;
}

function mostrar() {
  const lista = filtrar();
  $("#vacio").hidden = lista.length > 0;
  const grilla = (l, n, grupo) => listaCorta("grilla", l, tarjeta, n, grupo);
  if (filtro.vista === "separadas" && !filtro.operacion) {
    $("#grilla").innerHTML = [["Venta", "En venta"], ["Alquiler", "En alquiler"]].map(([op, tit]) => {
      const l = lista.filter(p => p.operacion === op);
      return l.length ? `<h3 class="subtitulo">${tit} <span>(${l.length})</span></h3>${grilla(l, 5, op === "Venta" ? " en venta" : " en alquiler")}` : "";
    }).join("");
  } else {
    $("#grilla").innerHTML = grilla(lista, 10);
  }
  actualizarFavsUI();
}

function abrirFicha(id) {
  const p = props.find(x => String(x.id) === String(id));
  if (!p) return;
  if (document.body.dataset.diseno === "1" && p.pagina) { location.href = p.pagina; return; }
  $("#ficha-cont").innerHTML = `
    ${fichaMedioHTML(p)}
    <div class="ficha-txt">
      <span class="etiqueta ${p.operacion === "Alquiler" ? "alq" : ""}" style="position:static">${esc(p.operacion)} · ${esc(p.tipo)}</span>
      <h3 style="margin-top:10px">${esc(p.titulo)}</h3>
      <div class="barrio">📍 ${esc(lugarTexto(p))}</div>
      <div class="precio" style="margin-top:8px">${esc(p.precio)}</div>
      <div class="carac">${caracteristicas(p)}</div>
      <a class="btn-wa" target="_blank" rel="noopener" href="${linkWA(textoConsulta(p))}">Consultar por WhatsApp</a>
      ${p.pagina ? `<a class="btn-grande btn-grande-txt" data-grande="${esc(p.pagina)}" href="${esc(p.pagina)}">⤢ Ver todo en grande</a>` : ""}
      ${detallesHTML(p)}
      ${descripcionHTML(p.descripcion)}
      ${fichaMapaHTML(p)}
      ${/^https:\/\/clasificados\.lavoz\.com\.ar\//.test(p.aviso || "") ? `<a class="btn-aviso" target="_blank" rel="noopener" href="${esc(p.aviso)}">Ver aviso en La Voz</a>` : ""}
    </div>`;
  if (p.pagina && $(".galeria")) $(".galeria").insertAdjacentHTML("beforeend",
    `<a class="btn-grande g-grande" data-grande="${esc(p.pagina)}" href="${esc(p.pagina)}" aria-label="Ver en grande">⤢ Ver en grande</a>`);
  iniciarGaleria(p);
  $("#ficha").showModal();
  $("#ficha").scrollTop = 0;
  history.replaceState(null, "", location.search + "#prop-" + p.id);
}

function armarDatos() {
  $("#nombre").textContent = CONFIG.nombre;
  $("#subtitulo").textContent = CONFIG.subtitulo;
  const wa = linkWA("Hola! Quería hacer una consulta.");
  $("#datos").innerHTML = [
    CONFIG.whatsapp && `<li>💬 <a href="${wa}" target="_blank" rel="noopener">WhatsApp${CONFIG.telefono ? " " + esc(CONFIG.telefono) : ""}</a></li>`,
    CONFIG.email && `<li>✉️ <a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></li>`,
    CONFIG.direccion && `<li>📍 ${esc(CONFIG.direccion)}</li>`,
    `<li>🏙️ ${esc(CONFIG.ciudad)}</li>`,
    CONFIG.horario && `<li>🕘 ${esc(CONFIG.horario)}</li>`,
    CONFIG.matricula && `<li>🪪 ${esc(CONFIG.matricula)}</li>`
  ].filter(Boolean).join("");
  $("#redes").innerHTML = Object.entries(CONFIG.redes)
    .filter(([, u]) => u)
    .map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${ICONOS[k] || esc(k)}</a>`).join("");
  $("#wa-flotante").href = wa;
  $("#pie").innerHTML = [
    `<b>${esc(CONFIG.nombre)} ${esc(CONFIG.subtitulo)}</b>`,
    CONFIG.matricula && esc(CONFIG.matricula),
    `<a href="listado.html">Listado de propiedades por barrio</a>`,
    `© ${new Date().getFullYear()} · ${esc(CONFIG.ciudad)}`,
    CONFIG.creditos && `<small class="creditos">${CONFIG.creditosUrl ? `<a href="${esc(CONFIG.creditosUrl)}" target="_blank" rel="noopener">${esc(CONFIG.creditos)}</a>` : esc(CONFIG.creditos)}</small>`
  ].filter(Boolean).join("<br>");
}

function pedirPorContacto(msg) {
  $("#mensaje").value = msg;
  $("#contacto").scrollIntoView({ behavior: "smooth" });
}
function textoContacto() {
  const d = new FormData($("#form-contacto"));
  return [`Hola! Soy ${d.get("nombre")}. ${d.get("motivo")}.`, d.get("mensaje"),
    d.get("celular") && `Mi celular: ${d.get("celular")}`].filter(Boolean).join("\n");
}

// --- Eventos ---
$("#buscador").addEventListener("submit", e => {
  e.preventDefault();
  filtro.operacion = $("#f-operacion").value;
  filtro.tipo = $("#f-tipo").value;
  filtro.texto = $("#f-texto").value.trim();
  filtro.precio = $("#f-precio").value;
  if (filtro.precio && !filtro.operacion) filtro.operacion = filtro.precio.split("|")[0];
  filtro.vista = filtro.operacion || (["Venta", "Alquiler"].includes(filtro.vista) ? "separadas" : filtro.vista);
  marcarPestana();
  mostrar();
  $("#propiedades").scrollIntoView();
});
function marcarPestana() {
  document.querySelectorAll("#pestanas button").forEach(b => b.classList.toggle("activa", b.dataset.vista === filtro.vista));
}
$("#pestanas").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  filtro.vista = b.dataset.vista;
  filtro.operacion = ["Venta", "Alquiler"].includes(filtro.vista) ? filtro.vista : "";
  $("#f-operacion").value = filtro.operacion;
  if (filtro.precio && filtro.operacion && !filtro.precio.startsWith(filtro.operacion)) { filtro.precio = ""; $("#f-precio").value = ""; }
  marcarPestana(); mostrar();
});
$("#orden").addEventListener("change", e => { filtro.orden = e.target.value; mostrar(); });
$("#f-precio").addEventListener("change", e => {
  const op = e.target.value.split("|")[0];
  if (op) $("#f-operacion").value = op;
});
// Si cambia comprar/alquilar y el rango de precio es de la otra operación, se borra el rango
$("#f-operacion").addEventListener("change", e => {
  const op = $("#f-precio").value.split("|")[0];
  if (op && e.target.value && op !== e.target.value) $("#f-precio").value = "";
});
// Tarjeta: abre la ficha (el título es link a la página propia del aviso, para Google)
function abrirConTransicion(tarjeta) {
  const img = tarjeta.querySelector(".foto img");
  // Diseño 1: va directo a la página grande; la foto "vuela" de la tarjeta a la galería (Chrome/Safari nuevos)
  const p = props.find(x => String(x.id) === String(tarjeta.dataset.id));
  if (document.body.dataset.diseno === "1" && p?.pagina) {
    if (img) img.style.viewTransitionName = "foto-prop";
    location.href = p.pagina;
    return;
  }
  if (document.body.dataset.diseno !== "2" || !document.startViewTransition || !img ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return abrirFicha(tarjeta.dataset.id);
  img.style.viewTransitionName = "foto-prop";
  const vt = document.startViewTransition(async () => {
    img.style.viewTransitionName = "";
    abrirFicha(tarjeta.dataset.id);
    try { await $("#g-img").decode(); } catch (_) {}
  });
  vt.ready.catch(() => {}); vt.finished.catch(() => {}); // si se corta la animación, que no ensucie la consola
}
// Al volver de la página grande, sacar el nombre de transición (si quedan dos iguales, no anima)
addEventListener("pageshow", () => setTimeout(() =>
  document.querySelectorAll(".tarjeta .foto img").forEach(i => i.style.viewTransitionName = ""), 600));
document.addEventListener("click", e => {
  const t = e.target.closest(".tarjeta");
  if (t) { e.preventDefault(); abrirConTransicion(t); }
  const s = e.target.closest("[data-pedir]");
  if (s) pedirPorContacto(s.dataset.pedir);
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.classList?.contains("tarjeta")) abrirConTransicion(e.target);
});
$("#consultar-busqueda").addEventListener("click", () => {
  const partes = [filtro.operacion, filtro.tipo, filtro.texto].filter(Boolean);
  pedirPorContacto(partes.length ? `Busco: ${partes.join(", ")}. ¿Tienen algo disponible?` : "");
});
$("#form-contacto").addEventListener("submit", e => {
  e.preventDefault();
  window.open(linkWA(textoContacto()), "_blank");
});
$("#enviar-mail").addEventListener("click", e => {
  e.preventDefault();
  if (!$("#form-contacto").reportValidity()) return;
  location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent("Consulta desde la web")}&body=${encodeURIComponent(textoContacto())}`;
});

conectarFicha();
conectarFavoritos();
conectarSelectorDiseno(() => document.body.dataset.diseno);
armarDatos();
cargar();

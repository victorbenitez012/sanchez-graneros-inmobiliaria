// © 2026 Victor Benitez. Todos los derechos reservados. Prohibida su copia o reutilización sin permiso.
// Diseños 3 y 4 (el que armó la inmobiliaria). El 3 abre directo la página grande. Usa comun.js.
const filtro = { operacion: "", tipo: "", texto: "", orden: "nuevas" };

async function cargar() {
  try { props = await cargarPropiedades(); }
  catch (e) {
    $("#texto-estado").textContent = "No se pudieron cargar las propiedades. Probá recargar la página.";
    console.error(e); return;
  }
  const tipos = [...new Set(props.map(p => p.tipo).filter(Boolean))].sort();
  $("#select-tipo").insertAdjacentHTML("beforeend", tipos.map(t => `<option>${esc(t)}</option>`).join(""));
  const d = destacadas(6);
  $("#destacados").hidden = !d.length;
  $("#vip-grid").innerHTML = d.map(p => tarjeta(p, true)).join("");
  if (!props.some(valor)) sinPrecios();
  mostrar();
  actualizarFavsUI();
  volverAlLugar();
  abrirDesdeURL();
}

function caracteristicas(p) {
  return [
    +p.m2 > 0 && `${esc(p.m2)} m²`,
    +p.dormitorios > 0 && `${esc(p.dormitorios)} dorm.`,
    +p.banos > 0 && `${esc(p.banos)} baño${+p.banos > 1 ? "s" : ""}`
  ].filter(Boolean).map(x => `<span>${x}</span>`).join("");
}

function tarjeta(p, vip) {
  const n = (p.fotos || []).length;
  return `
    <article class="prop-card${vip ? " es-vip" : ""}" data-id="${esc(p.id)}" tabindex="0">
      <div class="prop-img-wrap">
        <img loading="lazy" src="${esc(p.fotos?.[0] || "")}" alt="${esc(p.titulo)}">
        ${vip ? `<span class="vip-tag-img">Destacado</span>` : ""}${cintaEstado(p)}
        <button type="button" class="fav-btn" data-fav-id="${esc(p.id)}" aria-label="Guardar en favoritos">&#9733;</button>
        <div class="prop-marcas">
          ${p.video ? `<span>▶ Video</span>` : ""}
          ${n > 1 ? `<span>📷 ${n}</span>` : ""}
        </div>
      </div>
      <div class="prop-body">
        <span class="prop-operacion">${esc(p.operacion)} &bull; ${esc(p.tipo)}</span>
        <h3 class="prop-titulo">${p.pagina ? `<a href="${esc(p.pagina)}">${esc(p.titulo)}</a>` : esc(p.titulo)}</h3>
        <p class="prop-ubic">📍 ${esc(lugarTexto(p))}</p>
        <div class="prop-carac">${caracteristicas(p)}</div>
        <div class="prop-precio">${esc(p.precio)}</div>
      </div>
    </article>`;
}

function filtrar() {
  const t = norm(filtro.texto);
  const lista = props.filter(p =>
    (!filtro.operacion || p.operacion === filtro.operacion) &&
    (!filtro.tipo || p.tipo === filtro.tipo) &&
    (!t || norm(`${p.titulo} ${p.barrio} ${p.calle} ${p.descripcion} ${p.tipo}`).includes(t)));
  if (filtro.orden === "menor") lista.sort((a, b) => (valor(a) || Infinity) - (valor(b) || Infinity) || 0); // sin precio: al final
  if (filtro.orden === "mayor") lista.sort((a, b) => valor(b) - valor(a));
  return lista;
}

function mostrar() {
  const lista = filtrar();
  const hayFiltro = filtro.operacion || filtro.tipo || filtro.texto;
  $("#aviso-sin-propiedades").hidden = lista.length > 0;
  $("#texto-estado").textContent = lista.length
    ? `${lista.length} propiedad${lista.length > 1 ? "es" : ""}${hayFiltro ? " encontradas" : " publicadas"}`
    : "Sin resultados";
  const grilla = (l, n, grupo) => listaCorta("propiedades-grid", l, tarjeta, n, grupo);
  if (!filtro.operacion && filtro.orden === "nuevas") {
    $("#propiedades-grid").innerHTML = [["Venta", "En venta"], ["Alquiler", "En alquiler"]].map(([op, tit]) => {
      const l = lista.filter(p => p.operacion === op);
      return l.length ? `<h3 class="subtitulo">${tit} <span>(${l.length})</span></h3>${grilla(l, 5, op === "Venta" ? " en venta" : " en alquiler")}` : "";
    }).join("");
  } else {
    $("#propiedades-grid").innerHTML = grilla(lista, 10);
  }
  actualizarFavsUI();
}

function abrirFicha(id) {
  const p = props.find(x => String(x.id) === String(id));
  if (!p) return;
  if (document.body.dataset.diseno === "3" && p.pagina) { location.href = p.pagina; return; }
  $("#ficha-cont").innerHTML = `
    ${fichaMedioHTML(p)}
    <div class="ficha-txt">
      <span class="prop-operacion">${esc(p.operacion)} &bull; ${esc(p.tipo)}</span>
      <h3 class="ficha-titulo">${esc(p.titulo)}</h3>
      <p class="prop-ubic">📍 ${esc(lugarTexto(p))}</p>
      <div class="ficha-precio">${esc(p.precio)}</div>
      <div class="prop-carac">${caracteristicas(p)}</div>
      <div class="ficha-botones">
        <a class="btn-wa" target="_blank" rel="noopener" href="${linkWA(textoConsulta(p))}">Consultar por WhatsApp</a>
        ${p.pagina ? `<a class="btn-grande-txt" data-grande="${esc(p.pagina)}" href="${esc(p.pagina)}">⤢ Ver todo en grande</a>` : ""}
      </div>
      ${detallesHTML(p)}
      ${descripcionHTML(p.descripcion)}
      ${fichaMapaHTML(p)}
      ${/^https:\/\/clasificados\.lavoz\.com\.ar\//.test(p.aviso || "") ? `<a class="btn-aviso" target="_blank" rel="noopener" href="${esc(p.aviso)}">Ver aviso en La Voz</a>` : ""}
    </div>`;
  // Diseño 4: botón "Ver en grande" sobre la foto (abre la página completa en la misma foto), como el diseño 2
  if (p.pagina && $("#ficha .galeria")) $("#ficha .galeria").insertAdjacentHTML("beforeend",
    `<a class="g-grande" data-grande="${esc(p.pagina)}" href="${esc(p.pagina)}" aria-label="Ver en grande">⤢ Ver en grande</a>`);
  iniciarGaleria(p);
  $("#ficha").showModal();
  $("#ficha").scrollTop = 0;
  history.replaceState(null, "", "#prop-" + p.id);
}

// ---------- Menú lateral ----------
function abrirMenu() {
  $("#menu-lateral").classList.add("abierto"); $("#menu-backdrop").classList.add("abierto");
  $("#btn-hamburguesa").setAttribute("aria-expanded", "true");
}
function cerrarMenu() {
  $("#menu-lateral").classList.remove("abierto"); $("#menu-backdrop").classList.remove("abierto");
  $("#btn-hamburguesa").setAttribute("aria-expanded", "false");
}

// ---------- Datos de contacto ----------
function armarDatos() {
  const wa = linkWA("Hola! Quería hacer una consulta.");
  const tel = CONFIG.telefono ? `<a href="tel:+54${CONFIG.telefono.replace(/\D/g, "")}">${esc(CONFIG.telefono)}</a>` : "";
  const nombres = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok", lavoz: "Avisos en La Voz" };
  const botonesRedes = Object.entries(CONFIG.redes).filter(([, u]) => u)
    .map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" class="social-btn">${nombres[k] || esc(k)}</a>`).join("");
  $("#menu-info").innerHTML = [
    CONFIG.matricula && `<div><strong>Matrícula:</strong> CPI N.º ${esc((CONFIG.matricula.match(/\d+\s*$/) || [""])[0])}</div>`,
    tel && `<div><strong>Teléfono:</strong> ${tel}</div>`,
    CONFIG.whatsapp && `<div><strong>WhatsApp:</strong> <a href="${wa}" target="_blank" rel="noopener">escribinos</a></div>`,
    CONFIG.email && `<div><strong>Correo:</strong> <a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></div>`,
    `<div><strong>Ubicación:</strong> ${esc(CONFIG.direccion || CONFIG.ciudad)}</div>`,
    CONFIG.horario && `<div><strong>Horario:</strong> ${esc(CONFIG.horario)}</div>`,
    `<div class="menu-social-links">${botonesRedes}</div>`
  ].filter(Boolean).join("");
  $("#footer-tel").textContent = CONFIG.telefono;
  $("#footer-tel").href = wa;
  $("#footer-tel").target = "_blank";
  $("#redes").innerHTML = botonesRedes;
  $("#footer-datos").innerHTML = [
    CONFIG.matricula && `<span>${esc(CONFIG.matricula)}</span>`,
    CONFIG.email && `<span><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></span>`,
    `<span>${esc(CONFIG.direccion || CONFIG.ciudad)}</span>`,
    CONFIG.horario && `<span>${esc(CONFIG.horario)}</span>`,
    `<span><a href="listado.html">Listado de propiedades por barrio</a></span>`,
    `<span class="footer-copy">© ${new Date().getFullYear()} ${esc(CONFIG.nombre)} ${esc(CONFIG.subtitulo)}</span>`,
    CONFIG.creditos && `<span class="creditos">${CONFIG.creditosUrl ? `<a href="${esc(CONFIG.creditosUrl)}" target="_blank" rel="noopener">${esc(CONFIG.creditos)}</a>` : esc(CONFIG.creditos)}</span>`
  ].filter(Boolean).join("");
  $("#wa-flotante").href = wa;
}

// ---------- Contacto ----------
function textoContacto() {
  const d = new FormData($("#form-contacto"));
  return [`Hola! Soy ${d.get("nombre")}.`, d.get("mensaje"),
    d.get("celular") && `Mi celular: ${d.get("celular")}`,
    d.get("email") && `Mi correo: ${d.get("email")}`].filter(Boolean).join("\n");
}
function actualizarBotonEnviar() {
  const listo = $("#contacto-nombre").value.trim() && $("#contacto-mensaje").value.trim();
  $("#btn-enviar-contacto").classList.toggle("listo", !!listo);
}
function pedirPorContacto(msg) {
  $("#contacto-mensaje").value = msg;
  actualizarBotonEnviar();
  $("#contacto").scrollIntoView({ behavior: "smooth" });
}

// ---------- Eventos ----------
$("#btn-hamburguesa").addEventListener("click", abrirMenu);
$("#btn-cerrar-menu").addEventListener("click", cerrarMenu);
$("#menu-backdrop").addEventListener("click", cerrarMenu);
document.addEventListener("keydown", e => {
  if (e.key === "Escape") cerrarMenu();
  if (e.key === "Enter" && e.target.classList?.contains("prop-card")) abrirFicha(e.target.dataset.id);
});
document.querySelectorAll(".menu-nav a").forEach(a => a.addEventListener("click", () => {
  cerrarMenu();
  if (a.dataset.filtroOp) {
    filtro.operacion = a.dataset.filtroOp;
    $("#select-operacion").value = filtro.operacion;
    mostrar();
  }
}));
$("#form-busqueda").addEventListener("submit", e => {
  e.preventDefault();
  filtro.operacion = $("#select-operacion").value;
  filtro.tipo = $("#select-tipo").value;
  filtro.texto = $("#input-ubicacion").value.trim();
  mostrar();
  $("#resultados").scrollIntoView({ behavior: "smooth" });
});
$("#orden").addEventListener("change", e => { filtro.orden = e.target.value; mostrar(); });
$("#btn-limpiar").addEventListener("click", () => {
  Object.assign(filtro, { operacion: "", tipo: "", texto: "" });
  $("#form-busqueda").reset();
  mostrar();
});
$("#btn-consultar-busqueda").addEventListener("click", () => {
  const partes = [filtro.operacion, filtro.tipo, filtro.texto].filter(Boolean);
  pedirPorContacto(partes.length ? `Busco: ${partes.join(", ")}. ¿Tienen algo disponible?` : "Quisiera consultar por propiedades disponibles.");
});
$("#btn-solicitar-admin").addEventListener("click", () =>
  pedirPorContacto("Quisiera información y presupuesto para la administración de mi propiedad."));
$("#btn-solicitar-tasacion").addEventListener("click", () =>
  pedirPorContacto("Quisiera pedir una tasación. Dirección: ... Tipo de propiedad: ... ¿Para venta o alquiler?: ..."));
// Tarjeta: abre la ficha (el título es link a la página propia, pero en la web abre la ficha)
document.addEventListener("click", e => {
  const card = e.target.closest(".prop-card");
  if (!card || e.target.closest(".fav-btn")) return;
  e.preventDefault();
  // Diseño 3: la foto "vuela" de la tarjeta a la página grande (Chrome/Safari nuevos)
  const img = card.querySelector(".prop-img-wrap img");
  if (document.body.dataset.diseno === "3" && img) img.style.viewTransitionName = "foto-prop";
  abrirFicha(card.dataset.id);
});
// Al volver de la página grande, sacar el nombre de transición (si quedan dos iguales, no anima)
addEventListener("pageshow", () => setTimeout(() =>
  document.querySelectorAll(".prop-img-wrap img").forEach(i => i.style.viewTransitionName = ""), 600));
["contacto-nombre", "contacto-mensaje"].forEach(id => $("#" + id).addEventListener("input", actualizarBotonEnviar));
$("#form-contacto").addEventListener("submit", e => {
  e.preventDefault();
  window.open(linkWA(textoContacto()), "_blank");
});
$("#btn-enviar-mail").addEventListener("click", e => {
  e.preventDefault();
  if (!$("#form-contacto").reportValidity()) return;
  location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent("Consulta desde la web")}&body=${encodeURIComponent(textoContacto())}`;
});

conectarFicha();
conectarFavoritos();
conectarSelectorDiseno(() => document.body.dataset.diseno);
armarDatos();
cargar();

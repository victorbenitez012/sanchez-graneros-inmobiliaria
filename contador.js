// © 2026 Victor Benitez. Todos los derechos reservados. Prohibida su copia o reutilización sin permiso.
// Contador de visitas (hits.sh). Uso: <script src="contador.js" data-pagina="inicio"></script>
// No suma: los navegadores marcados con ?yo=1 (se desmarcan con ?yo=0), los robots de prueba ni las copias en la PC.
(() => {
  const pagina = document.currentScript.dataset.pagina, CLAVE = "no-contar-visitas";
  const u = new URL(location.href), yo = u.searchParams.get("yo");
  let mio = false;
  try {
    if (yo === "1") localStorage.setItem(CLAVE, "1");
    if (yo === "0") localStorage.removeItem(CLAVE);
    mio = localStorage.getItem(CLAVE) === "1";
  } catch (_) { /* navegación privada: no se puede recordar */ }
  if (yo === "1" || yo === "0") {
    u.searchParams.delete("yo"); // así, si comparte el link desde acá, no marca a otra persona
    history.replaceState(history.state, "", u);
    const a = document.createElement("div");
    a.setAttribute("role", "status");
    a.textContent = mio ? "✅ Listo: tus visitas desde este navegador no se cuentan."
      : yo === "1" ? "⚠️ Este navegador no deja guardar la marca (¿modo privado?)." : "Este navegador vuelve a contarse.";
    a.style.cssText = "position:fixed;left:16px;right:16px;top:90px;z-index:9999;max-width:420px;margin:auto;padding:14px 16px;border-radius:10px;background:#2b2b2b;color:#fff;font:600 16px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.35)";
    document.body.append(a);
    setTimeout(() => a.remove(), 6000);
  }
  const local = !/^https?:$/.test(location.protocol) || /^(localhost|\[.*\]|[\d.]+)$/.test(location.hostname);
  if (mio || yo === "1" || local || navigator.webdriver) return;
  new Image().src = "https://hits.sh/victorbenitez012.github.io/sanchez-graneros-inmobiliaria/" + pagina + ".svg";
})();

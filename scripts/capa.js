// Se inyecta en la app al grabar: puntero, clics, marcas y, si se eligió, la mascota. No cambia la app.
(() => {
  if (window.top !== window) return;
  const V = window.__video ?? {}, K = { marca: "#ff7a00", fondo: "#14213d", acento: "#8ecae6", ...V.colores }, M = V.mascota;
  const css = `
  #v-cursor{position:fixed;width:34px;height:34px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
  .v-clic{position:fixed;z-index:2147483646;pointer-events:none;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:4px solid ${K.marca};animation:vclic .6s ease-out forwards}
  @keyframes vclic{from{transform:scale(.4);opacity:1}to{transform:scale(3.2);opacity:0}}
  .v-marca{position:fixed;z-index:2147483645;pointer-events:none;overflow:visible}
  .v-marca rect{fill:${K.marca};fill-opacity:.08;stroke:${K.marca};stroke-width:5;stroke-linecap:round;animation:vpinta .7s ease-out forwards}
  @keyframes vpinta{to{stroke-dashoffset:0}} .v-marca.sale{transition:opacity .35s;opacity:0}
  #v-masc{position:fixed;right:40px;bottom:150px;width:210px;height:230px;z-index:2147483644;pointer-events:none;animation:vflota 3.2s ease-in-out infinite}
  #v-masc>*{width:100%;height:100%;object-fit:contain;transform-origin:50% 100%}
  @keyframes vflota{0%,100%{translate:0 0}50%{translate:0 -8px}}
  #v-masc .ojo{transform-box:fill-box;transform-origin:center;animation:vparpadea 4.2s infinite} @keyframes vparpadea{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
  #v-masc .brazo{transform-box:view-box;transform-origin:150px 138px;transition:transform .45s cubic-bezier(.3,.7,.2,1)}
  #v-globo{position:fixed;right:${M ? 235 : 48}px;bottom:${M ? 300 : 170}px;z-index:2147483644;pointer-events:none;max-width:360px;background:#fff;color:#16181d;font:700 26px/1.2 Arial,sans-serif;padding:14px 20px;border-radius:22px ${M ? "22px 4px" : "22px 22px"} 22px;box-shadow:0 10px 30px rgba(0,0,0,.25);border:3px solid #16181d;transform-origin:100% 100%;transform:scale(0);transition:transform .35s cubic-bezier(.3,1.4,.5,1)}
  #v-globo.ve{transform:scale(1)}
  #v-sello{position:fixed;right:28px;top:22px;z-index:2147483644;pointer-events:none;background:${K.fondo};color:${K.acento};border:2px solid ${K.acento};border-radius:999px;padding:8px 18px;font:700 20px/1 Arial,sans-serif;opacity:0;transition:opacity .4s} #v-sello.ve{opacity:1}`;
  const $ = (id) => document.getElementById(id), masc = (s) => $("v-masc")?.querySelector(s);
  const nuevo = (id, html = "") => { const d = document.createElement("div"); d.id = id; d.innerHTML = html; document.body.appendChild(d); return d; };
  const instalar = () => {
    if ($("v-cursor") || !document.body) return;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const c = nuevo("v-cursor", `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 2l15 11.2-6.6 1.1 3.9 7.3-3 1.6-3.9-7.4L4 20.5z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>`);
    c.style.left = (window.__vx ?? 960) + "px"; c.style.top = (window.__vy ?? 540) + "px"; nuevo("v-globo");
    if (M) { nuevo("v-masc", M.svg ?? `<img alt="" src="${M.img}">`); window.__apuntar(null); }
  };
  window.addEventListener("mousemove", (e) => { window.__vx = e.clientX; window.__vy = e.clientY; const c = $("v-cursor"); if (c) { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; } }, true);
  window.addEventListener("mousedown", (e) => { const r = document.createElement("div"); r.className = "v-clic"; r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px"; document.body.appendChild(r); setTimeout(() => r.remove(), 700); }, true);
  window.__marcar = (x, y, w, h, ms) => {
    const pad = 10, ns = "http://www.w3.org/2000/svg", sv = document.createElementNS(ns, "svg"), r = document.createElementNS(ns, "rect"), per = 2 * (w + h + pad * 4);
    sv.setAttribute("class", "v-marca"); Object.assign(sv.style, { left: x - pad + "px", top: y - pad + "px", width: w + pad * 2 + "px", height: h + pad * 2 + "px" });
    for (const [k, v] of Object.entries({ x: 3, y: 3, rx: 14, width: w + pad * 2 - 6, height: h + pad * 2 - 6 })) r.setAttribute(k, v);
    r.style.strokeDasharray = per; r.style.strokeDashoffset = per; sv.appendChild(r); document.body.appendChild(sv);
    setTimeout(() => { sv.classList.add("sale"); setTimeout(() => sv.remove(), 400); }, ms);
  };
  // Al hablar: si el dibujo tiene .boca la mueve; si es una imagen sin partes, se estira un poco con la voz.
  window.__hablar = (env, fps = 30) => {
    if (!$("v-masc")) return; const b = masc(".boca"), s = masc(".sonrisa"), l = masc(".brillo"), t0 = performance.now();
    const pon = (v) => { if (b) b.setAttribute("ry", v > 0.08 ? (3 + v * 10).toFixed(1) : 0); else $("v-masc").firstElementChild.style.transform = `scaleY(${1 + v * 0.05})`; if (b && s) s.style.opacity = v > 0.08 ? 0 : 1; if (l) l.setAttribute("opacity", (0.28 + v * 0.45).toFixed(2)); };
    const paso = () => { const i = Math.floor(((performance.now() - t0) / 1000) * fps); if (i >= env.length) return pon(0); pon(env[i]); requestAnimationFrame(paso); }; paso();
  };
  window.__globo = (t, ms = 2500) => { const g = $("v-globo"); if (!g) return; g.textContent = t; g.classList.add("ve"); clearTimeout(window.__globoT); window.__globoT = setTimeout(() => g.classList.remove("ve"), ms); };
  window.__sello = (t) => { const s = $("v-sello") ?? nuevo("v-sello"); if (t) s.textContent = t; s.classList.toggle("ve", !!t); };
  // El brazo se dibuja hacia la derecha y gira desde el hombro (data-hombro="x,y"; si no lo trae, 150,138).
  window.__apuntar = (x, y) => {
    const b = masc(".brazo"); if (!b) return; const [hx, hy] = (b.dataset.hombro ?? "150,138").split(",").map(Number); b.style.transformOrigin = `${hx}px ${hy}px`;
    if (x == null) { b.style.transform = `rotate(${hx < 100 ? 115 : 60}deg)`; return; }
    const r = $("v-masc").getBoundingClientRect(); let g = Math.atan2(y - (r.top + (hy / 230) * r.height), x - (r.left + (hx / 200) * r.width));
    if (hx < 100 && g < 0) g += 2 * Math.PI;   // gira por fuera, no por encima de la cara
    b.style.transform = `rotate(${g}rad)`;
  };
  document.addEventListener("DOMContentLoaded", instalar); if (document.readyState !== "loading") instalar();
})();

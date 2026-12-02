// Utilidades de dibujo compartidas por las estaciones.
const COL = {
  grafito: "#14181D", pizarra: "#172833", claro: "#EFF2F3", tintaO: "#ECEAE4", tintaC: "#253743",
  violeta: "#8E7CFF", violetaC: "#5E4FD1", naranja: "#FF8A5B", cian: "#39C6E6", ambar: "#FFC44D", ambarC: "#B07A00",
  verde: "#8BDB5A", rosa: "#F06FB5", rojo: "#FF4D4D", azul: "#5AA9FF",
};
const FUENTE = { t: '"Space Grotesk", sans-serif', x: "Inter, sans-serif", m: '"JetBrains Mono", monospace' };

// Números como en el video: coma decimal y espacio fino de miles.
function num(n, dec = 0) {
  if (!isFinite(n)) return "∞";
  const [ent, frac] = Math.abs(n).toFixed(dec).split(".");
  const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, " "); // espacio que no se parte
  const s = miles + (frac ? "," + frac : "");
  return (n < 0 && Number(Math.abs(n).toFixed(dec)) !== 0 ? "−" : "") + s;
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
function alfa(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`;
}

// Un lienzo nítido que se adapta al ancho de su caja. draw(ctx, w, h) usa píxeles CSS.
function lienzo(canvas, proporcion, draw) {
  const ctx = canvas.getContext("2d");
  const L = { canvas, ctx, w: 0, h: 0, draw };
  function medir() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = typeof proporcion === "function" ? proporcion(w) : Math.round(w * proporcion);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    L.w = w; L.h = h;
    L.pintar();
  }
  L.pintar = () => { if (L.w) { ctx.clearRect(0, 0, L.w, L.h); draw(ctx, L.w, L.h); } };
  // el primer medir() llega con el ResizeObserver, cuando la estación ya terminó de armarse
  new ResizeObserver(medir).observe(canvas.parentElement);
  return L;
}
// Posición del puntero en píxeles CSS del lienzo.
function puntero(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return [ev.clientX - r.left, ev.clientY - r.top];
}

function txt(ctx, s, x, y, { f = FUENTE.x, size = 14, w = 400, c = "#fff", al = "left", base = "alphabetic", a = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.font = `${w} ${size}px ${f}`; ctx.fillStyle = c; ctx.textAlign = al; ctx.textBaseline = base;
  ctx.fillText(s, x, y); ctx.restore();
}
function circ(ctx, x, y, r, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function flecha(ctx, x1, y1, x2, y2, color, lw = 3, punta = 10) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * punta * 0.6, y2 - Math.sin(a) * punta * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * punta, y2 - Math.sin(a - 0.45) * punta);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * punta, y2 - Math.sin(a + 0.45) * punta); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// Curva pequeña de error (una serie de valores).
function curvaError(canvas, valores, color, { log = false, oscuro = true } = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = oscuro ? "rgba(0,0,0,0.18)" : "#EEF2F4"; ctx.fillRect(0, 0, w, h);
  if (valores.length < 2) return;
  const f = v => log ? Math.log10(Math.max(v, 1e-6)) : v;
  const vs = valores.map(f);
  let mx = Math.max(...vs), mn = log ? Math.min(...vs) : 0;
  if (mx - mn < 1e-9) mx = mn + 1;
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
  vs.forEach((v, i) => {
    const x = 4 + (w - 8) * i / (vs.length - 1), y = h - 6 - (h - 12) * (v - mn) / (mx - mn);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();
  txt(ctx, "error", 8, 14, { f: FUENTE.m, size: 10, c: oscuro ? "#ECEAE4" : "#253743", a: 0.55 });
}
// Conecta un deslizador con su salida de texto.
function deslizador(id, fmt, alCambiar) {
  const el = document.getElementById(id), out = document.getElementById(id + "o");
  const act = () => { if (out) out.textContent = fmt(+el.value); alCambiar && alCambiar(+el.value); };
  el.addEventListener("input", act);
  act();
  return el;
}
// Pestañas: botones con data-x dentro de un contenedor.
function pestanas(id, attr, alCambiar) {
  const cont = document.getElementById(id);
  cont.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    cont.querySelectorAll("button").forEach(o => o.classList.toggle("activo", o === b));
    alCambiar(b.dataset[attr]);
  }));
}
function logro(idReto, idLogro, mensaje) {
  document.getElementById(idReto).classList.add("hecho");
  document.getElementById(idLogro).textContent = mensaje;
}
// Corre una animación solo cuando la estación está en pantalla.
function enPantalla(el, cb) {
  let visible = false;
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; })).observe(el);
  const bucle = t => { if (visible) cb(t); requestAnimationFrame(bucle); };
  requestAnimationFrame(bucle);
}

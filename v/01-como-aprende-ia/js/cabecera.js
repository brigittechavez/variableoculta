// Cabecera: números al azar que tiemblan y, poco a poco, se acomodan en una rejilla quieta (el gancho del video).
(() => {
  const cv = document.getElementById("numeros");
  const R = Nucleo.azar(175);
  let celdas = [];
  const L = lienzo(cv, w => cv.parentElement.clientHeight, () => {});
  function preparar() {
    celdas = [];
    const paso = L.w < 600 ? 34 : 44;
    for (let y = 18; y < L.h; y += paso * 0.62) for (let x = 10; x < L.w; x += paso) {
      celdas.push({ x, y, v: R() * 2 - 1, fase: R() * 6.28, orden: R() });
    }
  }
  preparar();
  new ResizeObserver(preparar).observe(cv.parentElement);
  const t0 = performance.now();
  enPantalla(cv.parentElement, now => {
    const t = (now - t0) / 1000, ctx = L.ctx;
    ctx.clearRect(0, 0, L.w, L.h);
    ctx.font = `400 12px ${FUENTE.m}`;
    for (const c of celdas) {
      const calma = clamp((t - 0.5 - c.orden * 3) / 1.2);        // cada número se calma a su tiempo
      const temblor = (1 - calma) * 3;
      const v = calma < 1 ? (Math.sin(t * 9 + c.fase) * 0.99) : c.v;
      const borde = Math.hypot(c.x / L.w - 0.3, c.y / L.h - 0.45);
      const a = clamp(0.05 + borde * 0.22, 0, 0.2) * (1 - 0.4 * calma) + (calma < 1 ? 0.06 : 0);
      ctx.fillStyle = calma < 1 ? `rgba(57,198,230,${a + 0.05})` : `rgba(236,234,228,${a})`;
      ctx.fillText((v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ","),
        c.x + Math.sin(t * 13 + c.fase) * temblor, c.y + Math.cos(t * 11 + c.fase) * temblor);
    }
  });
})();

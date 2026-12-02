// Estación 06 · La culpa que se apaga: sigmoide (pendiente máxima 0,25) frente a ReLU (pendiente 1).
(() => {
  const st = { f: "sig", n: 5, onda: 1, t0: 0 };
  const factor = () => (st.f === "sig" ? 0.25 : 1);
  const llega = i => Math.pow(factor(), st.n - i); // capa i (0 = la primera), la salida es la capa n

  const L = lienzo(document.getElementById("a-lienzo"), w => Math.round(Math.min(Math.max(w * 0.5, 300), 440)), (ctx, w, h) => {
    const n = st.n, cols = n + 1, pad = 34;
    const dx = (w - 2 * pad) / Math.max(cols - 1, 1), top = 40, base = h * 0.58;
    const color = st.f === "sig" ? COL.rosa : COL.rosa;
    // frente de onda: va de la salida (derecha) a la primera capa (izquierda)
    const frente = cols - 1 - st.onda * (cols - 1 + 0.8);
    for (let c = 0; c < cols; c++) {
      const x = pad + c * dx;
      // conexiones con la siguiente capa
      if (c < cols - 1) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        ctx.strokeStyle = "rgba(236,234,228,0.08)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, top + 30 + a * 46); ctx.lineTo(x + dx, top + 30 + b * 46); ctx.stroke();
      }
    }
    for (let c = 0; c < cols; c++) {
      const x = pad + c * dx, val = c === cols - 1 ? 1 : llega(c);
      const alcanzada = c >= frente;
      const brillo = alcanzada ? Math.max(val, 0.0) : 0;
      for (let a = 0; a < 3; a++) {
        const y = top + 30 + a * 46;
        if (brillo > 0.002) { ctx.save(); ctx.shadowColor = COL.rojo; ctx.shadowBlur = 24 * brillo; circ(ctx, x, y, 12, alfa(COL.rojo, 0.25 + 0.75 * brillo)); ctx.restore(); }
        circ(ctx, x, y, 12, null, alcanzada ? alfa(COL.rojo, 0.3 + 0.7 * brillo) : "rgba(236,234,228,0.35)", 2);
      }
      // barra de la culpa que llega
      const bh = (h - base - 46) * val;
      ctx.fillStyle = alfa(c === cols - 1 ? COL.rojo : color, alcanzada ? 0.9 : 0.15);
      const bw = Math.min(28, dx * 0.5);
      ctx.fillRect(x - bw / 2, h - 40 - bh, bw, Math.max(bh, 1.5));
      ctx.strokeStyle = "rgba(236,234,228,0.2)"; ctx.strokeRect(x - bw / 2, base, bw, h - 40 - base);
      const etiqueta = c === cols - 1 ? "salida" : (cols > 9 ? String(c + 1) : `capa ${c + 1}`);
      txt(ctx, etiqueta, x, h - 22, { f: FUENTE.m, size: 11, c: COL.tintaO, al: "center", a: 0.6 });
      if (alcanzada && (cols <= 8 || c === 0 || c === cols - 1)) txt(ctx, corto(val), x, h - 46 - bh - 6, { f: FUENTE.m, size: 11, w: 600, c: COL.tintaO, al: "center" });
    }
    txt(ctx, "← la culpa viaja hacia atrás", w - pad, 22, { f: FUENTE.m, size: 12, c: COL.rojo, al: "right", a: 0.85 });
  });
  function corto(v) {
    if (v >= 0.01) return num(v, 2);
    if (v >= 0.0001) return num(v, 4);
    return v.toExponential(0).replace("e-", "·10⁻").replace(/\d+$/, d => [...d].map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join(""));
  }
  function leer() {
    const v = Math.pow(factor(), st.n);
    document.getElementById("a-llega").textContent = v >= 0.001 ? num(v, 3) : num(v, 7).replace(/0+$/, "");
    document.getElementById("a-frac").textContent = v === 1 ? "toda" : "1 de cada " + num(Math.round(1 / v));
  }
  function onda() {
    const t0 = performance.now(), dur = 600 + st.n * 220;
    const f = now => { st.onda = clamp((now - t0) / dur); L.pintar(); if (st.onda < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  deslizador("a-capas", v => String(v), v => { st.n = v; leer(); L.pintar(); });
  pestanas("a-func", "f", f => { st.f = f; leer(); onda(); });
  document.getElementById("a-onda").onclick = onda;
  let vista = false;
  new IntersectionObserver(es => { if (es[0].isIntersecting && !vista) { vista = true; onda(); } }, { threshold: 0.4 }).observe(L.canvas);
  leer();
})();

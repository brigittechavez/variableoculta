// Estación 05 · La bola pesada (momentum de Polyak) en el valle E = a² + 10·b².
(() => {
  const N = Nucleo;
  const st = { a0: 10, b0: 1, beta: 0.5, eta: 0.09, k: 0, corridas: null, reloj: null };
  let v = { cx: 0, cy: 0, sx: 1, sy: 1 };
  const X = a => v.cx + a * v.sx, Y = b => v.cy - b * v.sy;

  function corridas() {
    return { liviana: N.valle(0, st.eta, st.a0, st.b0), pesada: N.valle(st.beta, st.eta, st.a0, st.b0) };
  }
  st.corridas = corridas();

  const L = lienzo(document.getElementById("b-lienzo"), w => Math.round(Math.min(w * 0.6, 520)), (ctx, w, h) => {
    v.sx = (w - 40) / 26; v.sy = Math.min(v.sx * 2.2, (h / 2 - 16) / 2.6); v.cx = w / 2; v.cy = h / 2;
    ctx.fillStyle = "#172833"; ctx.fillRect(0, 0, w, h);
    // curvas de nivel
    [0.3, 2, 6, 14, 26, 44, 68, 100, 140, 190].forEach((c, i) => {
      ctx.strokeStyle = alfa("#9FB7C4", 0.1 + 0.12 * (1 - i / 10)); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(X(0), Y(0), Math.sqrt(c) * v.sx, Math.sqrt(c / 10) * v.sy, 0, 0, Math.PI * 2); ctx.stroke();
    });
    circ(ctx, X(0), Y(0), 5, alfa(COL.tintaO, 0.7));
    txt(ctx, "a →", w - 14, Y(0) - 8, { f: FUENTE.m, size: 12, c: COL.tintaO, al: "right", a: 0.45 });
    txt(ctx, "b ↑", X(0) + 8, 18, { f: FUENTE.m, size: 12, c: COL.tintaO, a: 0.45 });
    // corridas hasta el paso k
    const dib = (h, color, r, lw) => {
      const k = Math.min(st.k, h.length - 1);
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i <= k; i++) { const p = [X(h[i][0]), Y(h[i][1])]; i ? ctx.lineTo(...p) : ctx.moveTo(...p); }
      ctx.stroke();
      for (let i = 0; i <= k; i++) circ(ctx, X(h[i][0]), Y(h[i][1]), 3, color);
      ctx.restore();
      const p = h[k];
      if (Math.abs(p[0]) + Math.abs(p[1]) < 1e4) { circ(ctx, X(p[0]), Y(p[1]), r, color); circ(ctx, X(p[0]) - r * 0.3, Y(p[1]) - r * 0.3, r * 0.3, "rgba(255,255,255,0.55)"); }
    };
    dib(st.corridas.liviana.h, "#DDE6EA", 7, 2);
    dib(st.corridas.pesada.h, COL.verde, 11, 3);
    circ(ctx, X(st.a0), Y(st.b0), 4, null, "#fff", 1.5);
    txt(ctx, `(${num(st.a0, 1)}; ${num(st.b0, 1)})`, X(st.a0), Y(st.b0) - 16, { f: FUENTE.m, size: 12, c: COL.tintaO, al: "center", a: 0.7 });
  });

  function leer() {
    const { liviana, pesada } = st.corridas;
    const t = (c) => st.k >= c.pasos ? (c.llego ? `${c.pasos} pasos` : "no llega") : `paso ${st.k}`;
    document.getElementById("b-p0").textContent = t(liviana);
    document.getElementById("b-p1").textContent = t(pesada);
    if (st.k >= pesada.pasos && pesada.llego) {
      const mejor = mejorBeta();
      if (pesada.pasos <= mejor.pasos && !document.getElementById("b-reto").classList.contains("hecho"))
        logro("b-reto", "b-logro", `¡Encontraste el mejor! β = ${num(st.beta, 2)} llega en ${pesada.pasos} pasos, frente a ${liviana.llego ? liviana.pasos : "∞"} sin inercia. Ni poca ni demasiada: elegir β es parte del oficio.`);
    }
  }
  function mejorBeta() {
    let m = { beta: 0, pasos: 1e9 };
    for (let k = 0; k <= 99; k++) { const c = N.valle(k / 100, st.eta, st.a0, st.b0); if (c.llego && c.pasos < m.pasos) m = { beta: k / 100, pasos: c.pasos }; }
    return m;
  }
  function soltar() {
    clearInterval(st.reloj);
    st.corridas = corridas(); st.k = 0; L.pintar(); leer();
    const total = Math.max(st.corridas.liviana.pasos, st.corridas.pesada.pasos);
    const ms = total > 60 ? 70 : 200;
    st.reloj = setInterval(() => {
      st.k++; L.pintar(); leer();
      if (st.k >= total) clearInterval(st.reloj);
    }, ms);
    if (document.getElementById("b-curva").style.display === "block") curvaBetas();
  }
  function curvaBetas() {
    const cv = document.getElementById("b-curva"); cv.style.display = "block";
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(0, 0, w, h);
    const datos = []; for (let k = 0; k <= 99; k++) { const c = N.valle(k / 100, st.eta, st.a0, st.b0); datos.push(c.llego ? c.pasos : null); }
    const mx = Math.max(...datos.filter(Boolean)), m = mejorBeta();
    const Xb = b => 30 + b / 0.99 * (w - 40), Yp = p => h - 22 - p / mx * (h - 40);
    ctx.strokeStyle = COL.verde; ctx.lineWidth = 2; ctx.beginPath();
    datos.forEach((p, k) => { if (p == null) return; const q = [Xb(k / 100), Yp(p)]; k ? ctx.lineTo(...q) : ctx.moveTo(...q); }); ctx.stroke();
    circ(ctx, Xb(m.beta), Yp(m.pasos), 5, COL.verde, "#fff", 1.5);
    txt(ctx, `mejor: β = ${num(m.beta, 2)} · ${m.pasos} pasos`, Xb(m.beta) + 8, Yp(m.pasos) - 8, { f: FUENTE.m, size: 11, w: 600, c: COL.tintaO });
    ctx.strokeStyle = alfa(COL.tintaO, 0.6); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(Xb(st.beta), 6); ctx.lineTo(Xb(st.beta), h - 22); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, "β →", w - 6, h - 6, { f: FUENTE.m, size: 10, c: COL.tintaO, al: "right", a: 0.6 });
    txt(ctx, "pasos", 4, 12, { f: FUENTE.m, size: 10, c: COL.tintaO, a: 0.6 });
    txt(ctx, "0", Xb(0), h - 6, { f: FUENTE.m, size: 10, c: COL.tintaO, al: "center", a: 0.6 });
    txt(ctx, "0,99", Xb(0.99), h - 6, { f: FUENTE.m, size: 10, c: COL.tintaO, al: "center", a: 0.6 });
  }

  L.canvas.addEventListener("pointerdown", ev => {
    const [px, py] = puntero(L.canvas, ev);
    st.a0 = Math.round(clamp((px - v.cx) / v.sx, -12, 12) * 10) / 10;
    st.b0 = Math.round(clamp((v.cy - py) / v.sy, -2.5, 2.5) * 10) / 10;
    soltar();
  });
  deslizador("b-beta", x => num(x, 2), x => { st.beta = x; st.corridas = corridas(); st.k = 0; L.pintar(); leer(); if (document.getElementById("b-curva").style.display === "block") curvaBetas(); });
  deslizador("b-eta", x => num(x, 3), x => { st.eta = x; st.corridas = corridas(); st.k = 0; L.pintar(); leer(); if (document.getElementById("b-curva").style.display === "block") curvaBetas(); });
  document.getElementById("b-suelta").onclick = soltar;
  document.getElementById("b-revela").onclick = curvaBetas;
  document.getElementById("b-video").onclick = () => {
    st.a0 = 10; st.b0 = 1;
    [["b-beta", 0.5, 2], ["b-eta", 0.09, 3]].forEach(([id, val, d]) => { const el = document.getElementById(id); el.value = val; document.getElementById(id + "o").textContent = num(val, d); });
    st.beta = 0.5; st.eta = 0.09; soltar();
  };
  leer();
})();

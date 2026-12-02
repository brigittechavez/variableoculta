// Estación 04 · Escalón o curva, y la red más pequeña posible (la culpa viaja hacia atrás).
(() => {
  const N = Nucleo;
  const TC = COL.tintaC, AM = COL.ambarC;

  // ── Escalón o curva: una neurona con entrada 1 y umbral 1 ──
  const esc = w => (w > 1 ? 1 : 0);
  const ese = w => N.sig(4 * (w - 1));
  let wE = 1.2;
  const LE = lienzo(document.getElementById("c-escalon"), w => Math.round(Math.min(w * 0.45, 320)), (ctx, w, h) => {
    const pad = 46, X = v => pad + (v + 4) / 8 * (w - 2 * pad), Y = v => h - 36 - v * (h - 80);
    ctx.strokeStyle = "#C7D1D6"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, Y(0)); ctx.lineTo(w - pad, Y(0)); ctx.moveTo(pad, Y(1)); ctx.lineTo(w - pad, Y(1)); ctx.stroke();
    txt(ctx, "salida 1", pad, Y(1) - 8, { f: FUENTE.m, size: 11, c: TC, a: 0.6 });
    txt(ctx, "salida 0", pad, Y(0) + 16, { f: FUENTE.m, size: 11, c: TC, a: 0.6 });
    txt(ctx, "peso w →", w - pad, h - 10, { f: FUENTE.m, size: 11, c: TC, al: "right", a: 0.6 });
    const curva = (f, color, lw, dash) => {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath();
      for (let i = 0; i <= 400; i++) { const v = -4 + 8 * i / 400; const p = [X(v), Y(f(v))]; i ? ctx.lineTo(...p) : ctx.moveTo(...p); }
      ctx.stroke(); ctx.restore();
    };
    curva(esc, TC, 3);
    curva(ese, AM, 4);
    circ(ctx, X(wE), Y(esc(wE)), 7, TC, "#fff", 2);
    circ(ctx, X(wE), Y(ese(wE)), 8, AM, "#fff", 2);
    // tangente de la S
    const d = 4 * ese(wE) * (1 - ese(wE)), x0 = X(wE), y0 = Y(ese(wE)), k = (w - 2 * pad) / 8;
    ctx.save(); ctx.strokeStyle = alfa(COL.ambarC, 0.6); ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(x0 - k, y0 + d * (h - 80)); ctx.lineTo(x0 + k, y0 - d * (h - 80)); ctx.stroke(); ctx.restore();
    txt(ctx, "escalón (Pitts)", X(-3.8), Y(0) - 10, { f: FUENTE.m, size: 12, w: 600, c: TC });
    txt(ctx, "curva en S", X(-3.8), Y(ese(-3.6)) - 26, { f: FUENTE.m, size: 12, w: 600, c: AM });
  });
  deslizador("c-w", v => num(v, 2), v => {
    wE = v; LE.pintar();
    document.getElementById("c-de").textContent = num(esc(v + 0.01) - esc(v), 4);
    document.getElementById("c-ds").textContent = num(ese(v + 0.01) - ese(v), 4);
  });

  // ── La red más pequeña posible ──
  const st = { x: 1, w1: 0.5, w2: 2, d: 2, eta: 0.1, hist: [], onda: -1, prueba: null, logro: false };
  const ids = ["c-x", "c-w1", "c-w2", "c-d", "c-eta"];
  const LR = lienzo(document.getElementById("c-red"), w => Math.round(Math.min(Math.max(w * 0.52, 360), 430)), (ctx, w, h) => {
    const r = N.redMinima(st.x, st.w1, st.w2, st.d);
    const s = Math.min(w / 700, 1.1), cy = h * 0.26;
    const xs = [w * 0.1, w * 0.5, w * 0.88];
    const R = 34 * s + 6;
    // conexiones
    const tramos = [[xs[0], xs[1], "w₁", st.w1], [xs[1], xs[2], "w₂", st.w2]];
    tramos.forEach(([a, b, nom, v]) => {
      ctx.strokeStyle = TC; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a + R, cy); ctx.lineTo(b - R, cy); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.strokeStyle = AM; ctx.lineWidth = 2.5;
      const mx = (a + b) / 2; ctx.beginPath(); ctx.roundRect(mx - 52 * s - 8, cy - 20 * s - 6, 104 * s + 16, 40 * s + 12, 10); ctx.fill(); ctx.stroke();
      txt(ctx, `${nom} = ${num(v, 2)}`, mx, cy + 1, { f: FUENTE.m, size: 15 * s + 4, w: 700, c: TC, al: "center", base: "middle" });
    });
    // nodos
    [[xs[0], st.x, "x"], [xs[1], r.m, "medio"], [xs[2], r.y, "y"]].forEach(([x, v, nom]) => {
      circ(ctx, x, cy, R, "#fff", TC, 3);
      txt(ctx, num(v, 3), x, cy + 1, { f: FUENTE.m, size: 15 * s + 3, w: 700, c: TC, al: "center", base: "middle" });
      txt(ctx, nom, x, cy - R - 10, { f: FUENTE.m, size: 12, c: TC, al: "center", a: 0.6 });
    });
    const angosto = w < 560;
    txt(ctx, `queríamos ${num(st.d, 2)}`, xs[2], cy - R - 28, { f: FUENTE.m, size: angosto ? 10 : 13, w: 600, c: TC, al: "center" });
    // culpa: una tarjeta bajo cada peso; la flecha baja en escalón de y → w₂ → w₁
    const vis = st.onda < 0 ? 1 : clamp(st.onda);
    const c2 = clamp(vis * 2), c1 = clamp(vis * 2 - 1);
    const m1 = (xs[0] + xs[1]) / 2, m2 = (xs[1] + xs[2]) / 2;
    const tw = angosto ? w * 0.29 : Math.min(220, w * 0.34), th = angosto ? 52 : 74;
    const t2y = cy + 20 * s + 34, t1y = t2y + (angosto ? 22 : 30);   // w₁ un escalón más abajo
    const ROJO_T = "#C2453E", FONDO_T = "#FBECEA", BORDE_T = "#EDBDB8", FLECHA = alfa("#D9605A", 0.85);
    function tarjeta(mx, ty, a, titulo, valor, formula) {
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = FONDO_T; ctx.strokeStyle = BORDE_T; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(mx - tw / 2, ty, tw, th, 10); ctx.fill(); ctx.stroke();
      txt(ctx, titulo, mx, ty + (angosto ? 17 : 20), { f: FUENTE.m, size: angosto ? 11 : 12, w: 600, c: ROJO_T, al: "center", a: 0.85 });
      txt(ctx, valor, mx, ty + (angosto ? 40 : 46), { f: FUENTE.m, size: angosto ? 17 : 21, w: 700, c: ROJO_T, al: "center" });
      if (!angosto) txt(ctx, formula, mx, ty + 64, { f: FUENTE.m, size: 11.5, c: TC, al: "center", a: 0.6 });
      ctx.restore();
    }
    // escalón 1: de la salida y a la tarjeta de w₂
    if (c2 > 0) {
      const yA = cy + R, yB = t2y + th / 2, xA = xs[2], xB = m2 + tw / 2 + 4;
      ctx.save(); ctx.strokeStyle = FLECHA; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xA, yA + 4);
      ctx.lineTo(xA, lerp(yA + 4, yB, Math.min(1, c2 * 2))); ctx.stroke(); ctx.restore();
      if (c2 > 0.5) flecha(ctx, xA, yB, lerp(xA, xB, (c2 - 0.5) * 2), yB, FLECHA, 2.5, 10);
      tarjeta(m2, t2y, c2, "culpa de w₂", num(r.culpa2, 3), `(y − d) · medio`);
    }
    // escalón 2: de la tarjeta de w₂ a la de w₁, un nivel más abajo
    if (c1 > 0) {
      const xA = m2 - tw / 2 - 4, yA = t2y + th / 2, yB = t1y + th / 2, xB = m1 + tw / 2 + 4, xm = (xA + xB) / 2;
      ctx.save(); ctx.strokeStyle = FLECHA; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xA, yA);
      const p = c1 * 3;
      ctx.lineTo(lerp(xA, xm, clamp(p)), yA);
      if (p > 1) ctx.lineTo(xm, lerp(yA, yB, clamp(p - 1)));
      ctx.stroke(); ctx.restore();
      if (p > 2) flecha(ctx, xm, yB, lerp(xm, xB, clamp(p - 2)), yB, FLECHA, 2.5, 10);
      tarjeta(m1, t1y, c1, "culpa de w₁", num(r.culpa1, 3), `(y − d) · w₂ · x`);
    }
    // error y su historia
    const by = h - 30;
    if (angosto) { // en celular: sin barras y la nota partida en líneas
      txt(ctx, `error = ${num(r.E, 4)}`, 10, h - 78, { f: FUENTE.m, size: 14, w: 700, c: TC });
      if (st.prueba) st.prueba.split(/: | · /).forEach((l, i) => txt(ctx, l, 10, h - 56 + i * 16, { f: FUENTE.m, size: 11.5, c: TC, a: 0.85 }));
      return;
    }
    txt(ctx, `error = ½·(y − d)² = ${num(r.E, 4)}`, 16, by - 14, { f: FUENTE.m, size: 14, w: 700, c: TC });
    const hs = st.hist.concat([r.E]).slice(-14);
    const mx = Math.max(...hs, 1e-9), bw = Math.min(26, (w * 0.45) / hs.length);
    hs.forEach((v, i) => {
      const bh = 34 * v / mx;
      ctx.fillStyle = i === hs.length - 1 ? COL.ambarC : alfa(COL.ambarC, 0.35);
      ctx.fillRect(w - 16 - (hs.length - i) * (bw + 3), by + 6 - bh, bw, Math.max(bh, 1));
    });
    if (st.prueba) txt(ctx, st.prueba, 16, by + 10, { f: FUENTE.m, size: 12.5, c: TC, a: 0.85 });
  });

  function leerDeslizadores() { ids.forEach(id => document.getElementById(id).dispatchEvent(new Event("input"))); }
  const setv = (k, v) => { st[k] = v; st.prueba = null; LR.pintar(); };
  deslizador("c-x", v => num(v, 1), v => setv("x", v));
  deslizador("c-w1", v => num(v, 2), v => setv("w1", v));
  deslizador("c-w2", v => num(v, 2), v => setv("w2", v));
  deslizador("c-d", v => num(v, 1), v => setv("d", v));
  deslizador("c-eta", v => num(v, 2), v => { st.eta = v; });
  function poner(id, v) { const el = document.getElementById(id); el.value = v; document.getElementById(id + "o").textContent = num(v, id === "c-x" || id === "c-d" ? 1 : 2); }

  function animarOnda() {
    st.onda = 0; const t0 = performance.now();
    const f = now => { st.onda = (now - t0) / 900; LR.pintar(); if (st.onda < 1) requestAnimationFrame(f); else { st.onda = -1; LR.pintar(); } };
    requestAnimationFrame(f);
  }
  document.getElementById("c-paso").onclick = () => {
    const r = N.redMinima(st.x, st.w1, st.w2, st.d);
    st.hist.push(r.E);
    st.w1 = Math.round((st.w1 - st.eta * r.culpa1) * 1e4) / 1e4;
    st.w2 = Math.round((st.w2 - st.eta * r.culpa2) * 1e4) / 1e4;
    poner("c-w1", clamp(st.w1, -3, 3)); poner("c-w2", clamp(st.w2, -3, 3));
    document.getElementById("c-w1o").textContent = num(st.w1, 3);
    document.getElementById("c-w2o").textContent = num(st.w2, 3);
    const E2 = N.redMinima(st.x, st.w1, st.w2, st.d).E;
    st.prueba = `paso con η = ${num(st.eta, 2)}: el error pasa de ${num(r.E, 4)} a ${num(E2, 4)}`;
    if (E2 > r.E + 1e-9 && !st.logro) {
      st.logro = true;
      logro("c-reto", "c-logro", `Con η = ${num(st.eta, 2)} el error subió de ${num(r.E, 3)} a ${num(E2, 3)}: el paso fue tan grande que la red se pasó del fondo al otro lado, más arriba. La culpa dice hacia dónde, no cuánto.`);
    }
    animarOnda();
  };
  document.getElementById("c-prueba").onclick = () => {
    const r = N.redMinima(st.x, st.w1, st.w2, st.d);
    const d1 = N.redMinima(st.x, st.w1 + 0.01, st.w2, st.d).E - r.E;
    const d2 = N.redMinima(st.x, st.w1, st.w2 + 0.01, st.d).E - r.E;
    st.prueba = `w₁ + 0,01 → error ${d1 < 0 ? "baja" : "sube"} ${num(Math.abs(d1), 4)} · w₂ + 0,01 → ${d2 < 0 ? "baja" : "sube"} ${num(Math.abs(d2), 4)}` +
      (Math.abs(d2) > 1e-9 ? ` · razón ≈ ${num(d1 / d2, 1)}` : "");
    animarOnda();
  };
  document.getElementById("c-video").onclick = () => {
    Object.assign(st, { x: 1, w1: 0.5, w2: 2, d: 2, eta: 0.1, hist: [], prueba: null });
    poner("c-x", 1); poner("c-w1", 0.5); poner("c-w2", 2); poner("c-d", 2); poner("c-eta", 0.1);
    LR.pintar();
  };
})();

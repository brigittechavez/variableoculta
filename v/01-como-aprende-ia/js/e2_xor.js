// Estación 02 · El XOR: una línea no alcanza; una red con neuronas en el medio, sí.
(() => {
  const N = Nucleo;
  const LO = -0.3, HI = 1.3;
  const COLORES = [COL.cian, COL.ambar, COL.violeta, COL.verde, COL.rosa, "#FFFFFF", COL.naranja, "#9FB7C4"];
  const st = {
    modo: "linea",
    P: [-0.1, 0.25], Q: [1.1, 0.55], arrastra: null, intentos: 0, mejor: 0,
    red: null, eta: 2, semilla: 1, nOcultas: 2, entrenando: false, hist: [],
    datos: N.XOR.map(p => ({ x: p.x.slice(), d: p.d })), dibujo: [], colorPinta: 1, preset: null, probo2: false,
  };
  const ROJO = "#E8766E"; // rojo suavizado: el rojo intenso queda para el error
  const datosActuales = () => st.modo === "dibuja" ? st.dibujo : st.datos;

  let geo = { ox: 0, oy: 0, S: 1 };
  const aPx = (x, y) => [geo.ox + (x - LO) / (HI - LO) * geo.S, geo.oy + geo.S - (y - LO) / (HI - LO) * geo.S];
  const aDato = (px, py) => [LO + (px - geo.ox) / geo.S * (HI - LO), LO + (geo.oy + geo.S - py) / geo.S * (HI - LO)];

  // mapa de calor de la salida de la red
  const RES = 72, mapa = document.createElement("canvas"); mapa.width = mapa.height = RES;
  const mctx = mapa.getContext("2d"), img = mctx.createImageData(RES, RES);
  function pintarMapa() {
    const azul = [74, 150, 230], rojo = [206, 98, 92], fondo = [23, 40, 51];
    for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) {
      const x = LO + (i + 0.5) / RES * (HI - LO), y = HI - (j + 0.5) / RES * (HI - LO);
      const y1 = N.adelante(st.red, [x, y]).y;
      const c = y1 > 0.5 ? azul : rojo, k = Math.abs(y1 - 0.5) * 2 * 0.32 + 0.05;
      const o = (j * RES + i) * 4;
      for (let q = 0; q < 3; q++) img.data[o + q] = fondo[q] * (1 - k) + c[q] * k;
      img.data[o + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);
  }

  function lineaInfinita(ctx, a, b, c, color, lw = 2.5, guiones) {
    // a·x + b·y + c = 0, recortada al cuadro
    let p1, p2;
    if (Math.abs(b) > Math.abs(a)) { p1 = [LO, -(a * LO + c) / b]; p2 = [HI, -(a * HI + c) / b]; }
    else { if (Math.abs(a) < 1e-9) return; p1 = [-(b * LO + c) / a, LO]; p2 = [-(b * HI + c) / a, HI]; }
    const A = aPx(...p1), B = aPx(...p2);
    ctx.save(); ctx.beginPath(); ctx.rect(geo.ox, geo.oy, geo.S, geo.S); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = lw; if (guiones) ctx.setLineDash(guiones);
    ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); ctx.restore();
  }

  const L = lienzo(document.getElementById("x-lienzo"), w => Math.round(Math.min(w * 0.8, 620)), (ctx, w, h) => {
    const S = Math.min(w, h) - 36;
    geo = { ox: (w - S) / 2, oy: (h - S) / 2, S };
    ctx.fillStyle = "#172833"; ctx.fillRect(0, 0, w, h);
    if (st.modo !== "linea" && st.red) ctx.drawImage(mapa, geo.ox, geo.oy, S, S);
    // rejilla
    ctx.save(); ctx.strokeStyle = "rgba(236,234,228,0.08)"; ctx.lineWidth = 1;
    for (let v = 0; v <= 1.001; v += 0.25) {
      let [x] = aPx(v, 0); ctx.beginPath(); ctx.moveTo(x, geo.oy); ctx.lineTo(x, geo.oy + S); ctx.stroke();
      let [, y] = aPx(0, v); ctx.beginPath(); ctx.moveTo(geo.ox, y); ctx.lineTo(geo.ox + S, y); ctx.stroke();
    }
    ctx.restore();
    if (st.modo !== "dibuja") {
      txt(ctx, "A →", geo.ox + S - 8, geo.oy + S - 10, { f: FUENTE.m, size: 12, c: COL.tintaO, al: "right", a: 0.5 });
      txt(ctx, "B ↑", geo.ox + 8, geo.oy + 18, { f: FUENTE.m, size: 12, c: COL.tintaO, a: 0.5 });
    }

    if (st.modo === "linea") {
      // semiplanos
      const [a, b, c] = coefLinea();
      ctx.save(); ctx.beginPath(); ctx.rect(geo.ox, geo.oy, S, S); ctx.clip();
      for (let px = 0; px < S; px += 6) for (let py = 0; py < S; py += 6) {
        const [x, y] = aDato(geo.ox + px, geo.oy + py);
        if (a * x + b * y + c > 0) { ctx.fillStyle = "rgba(90,169,255,0.07)"; ctx.fillRect(geo.ox + px, geo.oy + py, 6, 6); }
      }
      ctx.restore();
      lineaInfinita(ctx, a, b, c, COL.naranja, 4);
      [st.P, st.Q].forEach(p => { const [x, y] = aPx(...p); circ(ctx, x, y, 11, COL.naranja, "#fff", 2.5); });
      const mano = document.getElementById("x-mano");
      mano.hidden = st.intentos > 0;
      if (!mano.hidden) { const [qx, qy] = aPx(...st.Q); mano.style.left = qx + "px"; mano.style.top = qy + "px"; }
    }
    if (st.modo !== "linea") document.getElementById("x-mano").hidden = true;
    if (st.modo !== "linea" && st.red) {
      st.red.W.forEach((wj, j) => lineaInfinita(ctx, wj[0], wj[1], st.red.b[j], alfa(COLORES[j % COLORES.length], 0.9), 2.5, [9, 7]));
    }
    // puntos
    const ds = datosActuales(), ok = st.modo === "linea" ? ladoBien() : null;
    ds.forEach((p, i) => {
      const [x, y] = aPx(...p.x), r = st.modo === "dibuja" ? 7 : 16;
      circ(ctx, x, y, r, p.d ? COL.azul : ROJO, "#fff", st.modo === "dibuja" ? 1.5 : 3);
      if (ok && !ok[i]) circ(ctx, x, y, r + 8, null, "#fff", 2);
      if (st.modo === "red" && st.red) {
        const y1 = N.adelante(st.red, p.x).y;
        txt(ctx, num(y1, 2), x, y + (p.x[1] > 0.5 ? -26 : 36), { f: FUENTE.m, size: 14, w: 600, c: "#fff", al: "center" });
      }
    });
  });

  // ── Modo línea ──
  function coefLinea() { // recta que pasa por P y Q: a·x + b·y + c = 0
    const [x1, y1] = st.P, [x2, y2] = st.Q;
    const a = y2 - y1, b = x1 - x2; return [a, b, -(a * x1 + b * y1)];
  }
  function ladoBien() {
    const [a, b, c] = coefLinea();
    const lado = st.datos.map(p => (a * p.x[0] + b * p.x[1] + c > 0 ? 1 : 0));
    const bien = lado.map((l, i) => l === st.datos[i].d);
    const n = bien.filter(Boolean).length;
    return n >= 2 ? bien : bien.map(v => !v);   // la neurona puede elegir de qué lado enciende
  }
  function leerLinea() {
    const n = ladoBien().filter(Boolean).length;
    st.mejor = Math.max(st.mejor, n);
    document.getElementById("x-bien").textContent = n + " de 4";
    document.getElementById("x-mejor").textContent = st.mejor + " de 4";
    if (st.intentos >= 12 && st.modo === "linea" && !document.getElementById("x-reto").classList.contains("hecho"))
      logro("x-reto", "x-logro", `Llevas ${st.intentos} intentos y tu récord es ${st.mejor} de 4. Minsky y Papert lo demostraron en 1969: con una línea no se puede. Pasa a la pestaña 2.`);
  }

  // ── Puntero ──
  L.canvas.addEventListener("pointerdown", ev => {
    const [px, py] = puntero(L.canvas, ev);
    if (st.modo === "linea") {
      for (const k of ["P", "Q"]) { const [x, y] = aPx(...st[k]); if (Math.hypot(px - x, py - y) < 26) st.arrastra = k; }
      if (!st.arrastra) { // toca cerca: mueve el extremo más próximo
        const dP = Math.hypot(...aPx(...st.P).map((v, i) => v - [px, py][i])), dQ = Math.hypot(...aPx(...st.Q).map((v, i) => v - [px, py][i]));
        st.arrastra = dP < dQ ? "P" : "Q"; st[st.arrastra] = aDato(px, py); L.pintar(); leerLinea();
      }
      L.canvas.setPointerCapture(ev.pointerId);
    } else if (st.modo === "dibuja") {
      const [x, y] = aDato(px, py);
      if (x < LO || x > HI || y < LO || y > HI) return;
      const cerca = st.dibujo.findIndex(p => Math.hypot(...aPx(...p.x).map((v, i) => v - [px, py][i])) < 10);
      if (cerca >= 0) st.dibujo.splice(cerca, 1); else st.dibujo.push({ x: [x, y], d: st.colorPinta });
      st.preset = null; leerRed(); L.pintar();
    }
  });
  L.canvas.addEventListener("pointermove", ev => {
    if (!st.arrastra) return;
    const [x, y] = aDato(...puntero(L.canvas, ev));
    st[st.arrastra] = [clamp(x, LO, HI), clamp(y, LO, HI)];
    L.pintar(); leerLinea();
  });
  const soltar = () => { if (st.arrastra) { st.arrastra = null; st.intentos++; leerLinea(); } };
  L.canvas.addEventListener("pointerup", soltar);
  L.canvas.addEventListener("pointercancel", soltar);

  // ── Modo red ──
  function nuevaRed() {
    const n = st.modo === "dibuja" ? st.nOcultas : 2;
    st.red = N.crearRed(n, st.semilla); st.hist = [];
    const f = document.getElementById("x-fin"); if (f) f.textContent = "";
    pintarMapa(); leerRed(); L.pintar();
  }
  function leerRed() {
    if (!st.red) return;
    const ds = datosActuales();
    const e = ds.length ? N.errorRed(st.red, ds) : 0;
    document.getElementById("x-epoca").textContent = num(st.red.epoca);
    document.getElementById("x-error").textContent = ds.length ? num(e, 4) : "–";
    curvaError(document.getElementById("x-curva"), st.hist, COL.naranja);
    const aciertos = ds.filter(p => Math.round(N.adelante(st.red, p.x).y) === p.d).length;
    const sal = document.getElementById("x-salidas");
    if (st.modo === "red") {
      sal.innerHTML = N.XOR.map(p => {
        const y = N.adelante(st.red, p.x).y, bien = Math.round(y) === p.d;
        return `<span style="color:${bien ? COL.verde : COL.rojo}">${p.x.join(" ")} → ${num(y, 2)}</span>`;
      }).join(" · ") + `<br>quería 0 · 1 · 1 · 0`;
      if (st.red.epoca >= 20000 && aciertos < 4 && !document.getElementById("x-reto").classList.contains("hecho"))
        logro("x-reto", "x-logro", `Semilla ${st.semilla}: ${num(st.red.epoca)} vueltas y no aprende. La red cayó en un valle que no es el más hondo. Pasa en la vida real; por eso se prueba con varias semillas.`);
    } else if (st.modo === "dibuja") {
      sal.textContent = ds.length ? `aciertos: ${aciertos} de ${ds.length}` : "toca el plano para poner puntos";
      if (st.preset === "circulo" && st.nOcultas === 2 && st.red.epoca > 6000) st.probo2 = true;
      if (st.preset === "circulo" && st.nOcultas >= 3 && aciertos === ds.length && st.probo2 && !document.getElementById("x-reto").classList.contains("hecho"))
        logro("x-reto", "x-logro", `Con 2 neuronas, dos líneas no encierran nada. Con 3 forman un triángulo alrededor del círculo. Cada neurona más es una línea más.`);
    }
  }
  const MAX_EPOCAS = 30000; // tope visible: nadie tiene que acordarse de pausar
  function aprendio(ds) {
    return ds.every(p => Math.round(N.adelante(st.red, p.x).y) === p.d) && N.errorRed(st.red, ds) < 0.01;
  }
  function bucle() {
    if (st.entrenando && st.red && datosActuales().length) {
      // lento al principio para que se vea cómo se acomodan las líneas; después acelera
      const ds = datosActuales(), e = st.red.epoca, base = st.modo === "red" ? 40 : Math.max(4, Math.round(1600 / ds.length));
      const k = Math.max(1, Math.round(base * (e < 1500 ? 0.07 : e < 6000 ? 0.4 : 1.5)));
      for (let i = 0; i < k; i++) {
        N.epoca(st.red, ds, st.eta);
        if (st.red.epoca % 25 === 0) st.hist.push(N.errorRed(st.red, ds));
      }
      if (st.hist.length > 600) st.hist = st.hist.filter((_, i) => i % 2 === 0);
      pintarMapa(); leerRed(); L.pintar();
      const fin = st.red.epoca >= MAX_EPOCAS ? `Se detuvo en el límite de ${num(MAX_EPOCAS)} vueltas.`
        : aprendio(ds) ? `Aprendió en ${num(st.red.epoca)} vueltas y se detuvo sola.` : null;
      if (fin) { alternar(false); document.getElementById("x-fin").textContent = fin; }
    }
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);
  function alternar(on) {
    if (on && st.red && st.red.epoca >= MAX_EPOCAS) return;
    st.entrenando = on;
    if (on) document.getElementById("x-fin").textContent = "";
    document.getElementById("x-entrena").textContent = on ? "Pausa" : "Entrenar";
  }
  document.getElementById("x-entrena").onclick = () => alternar(!st.entrenando);
  document.getElementById("x-azar").onclick = () => {
    st.semilla = 1 + Math.floor(Math.random() * 9999);
    document.getElementById("x-semilla").value = st.semilla; nuevaRed();
  };
  document.getElementById("x-semilla").addEventListener("change", e => { st.semilla = Math.max(1, +e.target.value | 0); nuevaRed(); });
  deslizador("x-eta", v => num(v, 1), v => { st.eta = v; });
  deslizador("x-n", v => String(v), v => { st.nOcultas = v; if (st.modo === "dibuja") { nuevaRed(); } });

  // ── Dibujo ──
  function preset(nombre) {
    st.variante = (st.variante || 0) + 1;
    const R = N.azar(nombre.length * 31 + 7 + (nombre === "circulo" && st.variante === 1 ? 0 : st.variante * 101)); st.dibujo = []; st.preset = nombre;
    if (nombre === "borrar") { st.preset = null; }
    if (nombre === "circulo") for (let i = 0; i < 70; i++) { const x = [R(), R()]; st.dibujo.push({ x, d: Math.hypot(x[0] - 0.5, x[1] - 0.5) < 0.3 ? 1 : 0 }); }
    if (nombre === "xor") for (let i = 0; i < 60; i++) { const x = [R(), R()]; st.dibujo.push({ x, d: (x[0] > 0.5) !== (x[1] > 0.5) ? 1 : 0 }); }
    if (nombre === "franja") for (let i = 0; i < 60; i++) { const x = [R(), R()]; st.dibujo.push({ x, d: Math.abs(x[0] - x[1]) < 0.25 ? 1 : 0 }); }
    alternar(false); nuevaRed();
    document.querySelectorAll("[data-pre]").forEach(b => b.classList.toggle("activo", b.dataset.pre === nombre && nombre !== "borrar"));
    const NOM = { circulo: "Círculo", xor: "XOR con ruido", franja: "Franja" };
    document.getElementById("x-fin").textContent = nombre === "borrar" ? "Plano vacío. Toca para poner puntos."
      : `${NOM[nombre]} nuevo: ${st.dibujo.length} puntos y la red empieza de cero. Dale a Entrenar.`;
  }
  document.querySelectorAll("[data-pre]").forEach(b => b.onclick = () => preset(b.dataset.pre));
  [["x-color", 1], ["x-color0", 0]].forEach(([id, c]) => document.getElementById(id).onclick = () => {
    st.colorPinta = c;
    document.getElementById("x-color").classList.toggle("activo", c === 1);
    document.getElementById("x-color0").classList.toggle("activo", c === 0);
  });

  const TIPS = { linea: "arrastra los dos extremos de la línea", red: "los colores muestran qué responde la red en cada punto", dibuja: "toca para poner un punto; tócalo otra vez para quitarlo" };
  const RETOS = {
    linea: "Consigue 4 de 4 con una sola línea. (Spoiler del capítulo 3: no se puede).",
    red: "Algunas semillas se atascan y la red nunca aprende el XOR. Encuentra una. Pista: prueba la 16.",
    dibuja: "Toca «Círculo» y entrena con 2 neuronas en el medio. Después sube a 3. ¿Por qué cambia todo con una sola neurona más?",
  };
  pestanas("x-modo", "m", m => {
    alternar(false); st.modo = m;
    document.getElementById("x-p-linea").hidden = m !== "linea";
    document.getElementById("x-p-red").hidden = m === "linea";
    document.getElementById("x-p-dibuja").hidden = m !== "dibuja";
    document.getElementById("x-c-neur").hidden = m !== "dibuja";
    document.getElementById("x-tip").textContent = TIPS[m];
    document.getElementById("x-reto-txt").textContent = RETOS[m];
    document.getElementById("x-reto").classList.remove("hecho");
    if (m === "dibuja") { document.getElementById("x-eta").value = 4; st.eta = 4; document.getElementById("x-etao").textContent = "4,0"; if (!st.dibujo.length) preset("circulo"); else nuevaRed(); }
    if (m === "red") { document.getElementById("x-eta").value = 2; st.eta = 2; document.getElementById("x-etao").textContent = "2,0"; nuevaRed(); }
    if (m === "linea") { st.red = null; L.pintar(); leerLinea(); }
  });
  leerLinea();
})();

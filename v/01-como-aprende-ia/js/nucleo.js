// Núcleo de cálculo del laboratorio V01. Sin dibujo: lo usan la página y las pruebas (node pruebas.js).
(function (raiz) {
  // Generador con semilla (mulberry32), el mismo que usan las escenas del video.
  function azar(semilla) {
    return function () {
      semilla |= 0; semilla = semilla + 0x6D2B79F5 | 0;
      let r = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
      r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
      return ((r ^ r >>> 14) >>> 0) / 4294967296;
    };
  }
  const sig = z => 1 / (1 + Math.exp(-z));

  // ── Bola pesada · valle E = a² + 10·b² (cap. 7) ──
  // v ← β·v − η·pendiente ; peso ← peso + v. Cuenta pasos hasta E < 0,01.
  const E_valle = (a, b) => a * a + 10 * b * b;
  function valle(beta, eta = 0.09, a0 = 10, b0 = 1, max = 400) {
    let a = a0, b = b0, va = 0, vb = 0;
    const h = [[a, b]];
    while (E_valle(a, b) >= 0.01 && h.length <= max) {
      if (!isFinite(a) || Math.abs(a) + Math.abs(b) > 1e6) break;
      va = beta * va - eta * 2 * a; vb = beta * vb - eta * 20 * b;
      a += va; b += vb; h.push([a, b]);
    }
    const llego = E_valle(a, b) < 0.01;
    return { h, pasos: h.length - 1, llego };
  }

  // ── Neurona de Pitts (cap. 1) y regla de Rosenblatt (cap. 2) ──
  const CASOS = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const PUERTAS = {
    AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], NOR: [1, 0, 0, 0],
    XOR: [0, 1, 1, 0], "solo A": [0, 0, 1, 1], "solo B": [0, 1, 0, 1],
    "no A": [1, 1, 0, 0], "no B": [1, 0, 1, 0], "A y no B": [0, 0, 1, 0], "B y no A": [0, 1, 0, 0],
    "siempre 0": [0, 0, 0, 0], "siempre 1": [1, 1, 1, 1], XNOR: [1, 0, 0, 1],
    "A o no B": [1, 0, 1, 1], "B o no A": [1, 1, 0, 1],
  };
  const pitts = (w1, w2, u, x) => (w1 * x[0] + w2 * x[1] > u ? 1 : 0);
  function nombrePuerta(tabla) {
    for (const k in PUERTAS) if (PUERTAS[k].every((v, i) => v === tabla[i])) return k;
    return "?";
  }
  // Un caso de Rosenblatt: w ← w + η·(d − y)·x ; el umbral se corrige como un peso más (entrada fija −1).
  function rosenblattPaso(st, d, eta) {
    const x = CASOS[st.i % 4];
    const y = pitts(st.w1, st.w2, st.u, x);
    const e = d[st.i % 4] - y;
    if (e) { st.w1 += eta * e * x[0]; st.w2 += eta * e * x[1]; st.u -= eta * e; st.errores++; }
    st.i++;
    return { x, y, e };
  }

  // ── Red de una capa oculta con sigmoide (cap. 3 y 6) ──
  // E = ½·media(y − d)². Descenso del gradiente por lotes, con la retropropagación escrita a mano.
  function crearRed(nOcultas, semilla, escala = 1) {
    const r = azar(semilla);
    const u = () => (r() * 2 - 1) * escala;
    const red = { n: nOcultas, W: [], b: [], v: [], c: 0, epoca: 0 };
    for (let j = 0; j < nOcultas; j++) { red.W.push([u(), u()]); red.b.push(u()); red.v.push(u()); }
    red.c = u();
    return red;
  }
  function adelante(red, x) {
    const h = new Array(red.n);
    let z = red.c;
    for (let j = 0; j < red.n; j++) {
      h[j] = sig(red.W[j][0] * x[0] + red.W[j][1] * x[1] + red.b[j]);
      z += red.v[j] * h[j];
    }
    return { h, y: sig(z) };
  }
  function errorRed(red, datos) {
    let s = 0;
    for (const p of datos) { const y = adelante(red, p.x).y; s += 0.5 * (y - p.d) ** 2; }
    return s / datos.length;
  }
  function epoca(red, datos, eta) {
    const n = red.n, gW = [], gb = new Array(n).fill(0), gv = new Array(n).fill(0);
    for (let j = 0; j < n; j++) gW.push([0, 0]);
    let gc = 0;
    for (const p of datos) {
      const { h, y } = adelante(red, p.x);
      const dy = (y - p.d) * y * (1 - y);          // la culpa en la salida
      gc += dy;
      for (let j = 0; j < n; j++) {
        gv[j] += dy * h[j];
        const dh = dy * red.v[j] * h[j] * (1 - h[j]); // la culpa viaja hacia atrás
        gW[j][0] += dh * p.x[0]; gW[j][1] += dh * p.x[1]; gb[j] += dh;
      }
    }
    const k = eta / datos.length;
    for (let j = 0; j < n; j++) {
      red.W[j][0] -= k * gW[j][0]; red.W[j][1] -= k * gW[j][1]; red.b[j] -= k * gb[j]; red.v[j] -= k * gv[j];
    }
    red.c -= k * gc;
    red.epoca++;
  }
  const XOR = CASOS.map((x, i) => ({ x, d: PUERTAS.XOR[i] }));

  // ── Red mínima del cap. 6: x → w₁ → w₂ → y (neuronas que solo pasan el número) ──
  function redMinima(x, w1, w2, d) {
    const m = w1 * x, y = w2 * m, E = 0.5 * (y - d) ** 2;
    return { m, y, E, culpa2: (y - d) * m, culpa1: (y - d) * w2 * x };
  }

  // ── Superficie de la montaña (cap. 5): varios valles para que el punto de partida importe ──
  function montana(x, z) {
    return 2.2
      - 1.9 * Math.exp(-((x - 2.2) ** 2 + (z - 1.6) ** 2) / 3.2)   // valle hondo
      - 1.15 * Math.exp(-((x + 2.4) ** 2 + (z + 1.2) ** 2) / 2.4)  // valle medio
      - 0.75 * Math.exp(-((x + 1.6) ** 2 + (z - 2.8) ** 2) / 1.3)  // hoyo chico
      + 1.4 * Math.exp(-((x - 0.2) ** 2 + (z + 0.2) ** 2) / 1.6)   // cima central
      + 0.05 * (x * x + z * z) / 4
      + 0.06 * Math.sin(1.7 * x) * Math.cos(1.3 * z);
  }
  function gradMontana(x, z) {
    const e = 1e-4;
    return [(montana(x + e, z) - montana(x - e, z)) / (2 * e), (montana(x, z + e) - montana(x, z - e)) / (2 * e)];
  }
  function bajar(x, z, eta, max = 300) {
    const h = [[x, z]];
    for (let i = 0; i < max; i++) {
      const g = gradMontana(x, z);
      const nx = x - eta * g[0], nz = z - eta * g[1];
      if (!isFinite(nx) || Math.abs(nx) > 50) break;
      x = nx; z = nz; h.push([x, z]);
      if (Math.hypot(g[0], g[1]) < 1e-3) break;
    }
    return h;
  }

  const api = { azar, sig, E_valle, valle, CASOS, PUERTAS, pitts, nombrePuerta, rosenblattPaso,
    crearRed, adelante, errorRed, epoca, XOR, redMinima, montana, gradMontana, bajar };
  if (typeof module !== "undefined") module.exports = api; else raiz.Nucleo = api;
})(this);

// Estación 01 · La neurona de Pitts y la regla de Rosenblatt.
(() => {
  const N = Nucleo;
  const st = { w1: 1, w2: 1, u: 1.5, A: 1, B: 1, modo: "mano", meta: "AND", i: 0, errores: 0, vivo: -1, corriendo: null, racha: 0 };
  const encontradas = new Set();
  const ORDEN = ["siempre 0", "AND", "A y no B", "solo A", "B y no A", "solo B", "XOR", "OR",
    "NOR", "XNOR", "no B", "A o no B", "no A", "B o no A", "NAND", "siempre 1"];
  const NUNCA = new Set(["XOR", "XNOR"]);
  let revelado = false;
  const MAX_CASOS = 200; // para que «Corre» no siga para siempre si nadie lo pausa

  const colEl = document.getElementById("n-coleccion");
  const QUE = {
    "siempre 0": "nunca se enciende, pase lo que pase", AND: "se enciende solo si A y B están encendidas",
    "A y no B": "se enciende solo si A está encendida y B apagada", "solo A": "copia a A y no le hace caso a B",
    "B y no A": "se enciende solo si B está encendida y A apagada", "solo B": "copia a B y no le hace caso a A",
    XOR: "se enciende si una sola de las dos está encendida, no las dos", OR: "se enciende si al menos una está encendida",
    NOR: "se enciende solo si las dos están apagadas", XNOR: "se enciende si las dos están iguales",
    "no B": "hace lo contrario de B", "A o no B": "se enciende si A está encendida o si B está apagada",
    "no A": "hace lo contrario de A", "B o no A": "se enciende si B está encendida o si A está apagada",
    NAND: "se enciende siempre, salvo cuando las dos están encendidas", "siempre 1": "siempre está encendida",
  };
  const patron = k => `<span class="patron">${N.PUERTAS[k].map(v => `<i class="${v ? "u" : ""}"></i>`).join("")}</span>`;
  colEl.innerHTML = ORDEN.map(k => `<button data-k="${k}" class="${NUNCA.has(k) ? "nunca" : ""}"><span class="nom">${NUNCA.has(k) ? "?" : k}</span>${patron(k)}</button>`).join("");
  const descEl = document.getElementById("n-desc");
  function describir(k, antes = "") {
    descEl.innerHTML = `${antes}<b>${k}</b>: ${QUE[k]}.`;
  }
  const btnTodas = document.getElementById("n-todas");
  btnTodas.onclick = () => {
    const on = colEl.classList.toggle("todas");
    btnTodas.textContent = on ? "Ver solo las mías" : "Ver las 16 posibles";
  };
  colEl.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b) return;
    const k = b.dataset.k;
    colEl.querySelectorAll(".elegida").forEach(x => x.classList.remove("elegida")); b.classList.add("elegida");
    if (NUNCA.has(k) && !revelado) { descEl.innerHTML = "Esta ficha está escondida. Sigue juntando las demás y descubre cuál es."; return; }
    describir(k);
    descEl.innerHTML += NUNCA.has(k) ? " Una sola neurona no puede armarla." : encontradas.has(k) ? "" : " Todavía no la tienes.";
  });

  const tabla = () => N.CASOS.map(x => N.pitts(st.w1, st.w2, st.u, x));

  const L = lienzo(document.getElementById("n-lienzo"), w => Math.max(260, Math.round(w * 0.52)), (ctx, w, h) => {
    const s = Math.min(w / 640, h / 330);
    const ax = 90 * s, ay1 = h * 0.3, ay2 = h * 0.7, nx = w * 0.52, ny = h / 2, ox = w - 90 * s;
    const R = 54 * s;
    const suma = st.w1 * st.A + st.w2 * st.B, sale = suma > st.u ? 1 : 0;
    // conexiones
    [[ay1, st.w1, st.A, "w₁"], [ay2, st.w2, st.B, "w₂"]].forEach(([y, wv, on, nom]) => {
      ctx.save();
      ctx.strokeStyle = wv === 0 ? "#AEB9BF" : (wv > 0 ? COL.violetaC : COL.tintaC);
      ctx.globalAlpha = on ? 1 : 0.35;
      ctx.lineWidth = 2 + Math.abs(wv) * 3 * s;
      if (wv < 0) ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(ax + 30 * s, y); ctx.lineTo(nx - R, ny + (y - ny) * 0.25); ctx.stroke();
      ctx.restore();
      const mx = (ax + nx) / 2 + 6, my = (y + ny) / 2 + (y < ny ? -16 - 8 * s : 26 + 8 * s);
      txt(ctx, `${nom} = ${num(wv, Number.isInteger(wv * 2) && st.modo === "mano" ? 1 : 2)}`, mx, my, { f: FUENTE.m, size: 15 * s + 3, w: 600, c: COL.tintaC, al: "center" });
    });
    // entradas
    [[ay1, st.A, "A"], [ay2, st.B, "B"]].forEach(([y, on, nom]) => {
      circ(ctx, ax, y, 30 * s, on ? COL.violetaC : "#FFFFFF", COL.violetaC, 3);
      txt(ctx, nom, ax, y + 1, { f: FUENTE.t, size: 24 * s + 4, w: 700, c: on ? "#fff" : COL.violetaC, al: "center", base: "middle" });
      txt(ctx, on ? "1" : "0", ax - 48 * s, y + 1, { f: FUENTE.m, size: 16 * s + 3, w: 600, c: COL.tintaC, al: "center", base: "middle" });
    });
    // neurona
    circ(ctx, nx, ny, R, "#FFFFFF", COL.violetaC, 3);
    txt(ctx, num(suma, st.modo === "mano" ? 1 : 2), nx, ny - 4 * s, { f: FUENTE.m, size: 24 * s + 4, w: 700, c: COL.tintaC, al: "center", base: "middle" });
    txt(ctx, (sale ? "> " : "≤ ") + num(st.u, st.modo === "mano" ? 1 : 2), nx, ny + 26 * s, { f: FUENTE.m, size: 11 * s + 3, c: COL.tintaC, al: "center", base: "middle", a: 0.75 });
    txt(ctx, "suma · umbral", nx, ny + R + 20 * s, { f: FUENTE.m, size: 11 * s + 2, c: COL.tintaC, al: "center", a: 0.55 });
    // salida
    ctx.save(); ctx.strokeStyle = sale ? COL.violetaC : "#AEB9BF"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(nx + R, ny); ctx.lineTo(ox - 34 * s, ny); ctx.stroke(); ctx.restore();
    if (sale) { ctx.save(); ctx.shadowColor = COL.violeta; ctx.shadowBlur = 30; circ(ctx, ox, ny, 34 * s, COL.violeta); ctx.restore(); }
    circ(ctx, ox, ny, 34 * s, sale ? COL.violeta : "#FFFFFF", COL.violetaC, 3);
    txt(ctx, String(sale), ox, ny + 1, { f: FUENTE.t, size: 30 * s + 4, w: 700, c: sale ? "#fff" : COL.tintaC, al: "center", base: "middle" });
    L._zonas = [[ax, ay1, 34 * s, "A"], [ax, ay2, 34 * s, "B"]];
  });
  L.canvas.style.cursor = "pointer";
  L.canvas.addEventListener("pointerdown", ev => {
    const [x, y] = puntero(L.canvas, ev);
    for (const [zx, zy, r, k] of L._zonas || []) if (Math.hypot(x - zx, y - zy) < r + 14) { st[k] ^= 1; actualizar(); }
  });

  function actualizar() {
    const t = tabla(), nombre = N.nombrePuerta(t);
    const meta = N.PUERTAS[st.meta];
    document.getElementById("n-tabla").innerHTML =
      `<tr><th>A</th><th>B</th><th>suma</th>${st.modo === "sola" ? "<th>quería</th>" : ""}<th>sale</th></tr>` +
      N.CASOS.map((x, i) => `<tr class="${t[i] ? "uno" : ""} ${st.vivo === i ? "vivo" : ""}"><td>${x[0]}</td><td>${x[1]}</td>` +
        `<td>${num(st.w1 * x[0] + st.w2 * x[1], st.modo === "mano" ? 1 : 2)}</td>` +
        (st.modo === "sola" ? `<td style="color:${meta[i] === t[i] ? "#2E8B57" : COL.rojo}">${meta[i]}</td>` : "") +
        `<td>${t[i]}</td></tr>`).join("");
    document.getElementById("n-nombre").textContent = nombre;
    if (!encontradas.has(nombre) && nombre !== "?") {
      encontradas.add(nombre);
      const chip = colEl.querySelector(`[data-k="${nombre}"]`); if (chip) chip.classList.add("ya");
      if (!NUNCA.has(nombre)) describir(nombre, encontradas.size > 1 ? "¡Nueva! " : "La primera: ");
    }
    colEl.querySelectorAll(".ahora").forEach(x => x.classList.remove("ahora"));
    const actual = colEl.querySelector(`[data-k="${nombre}"]`); if (actual) actual.classList.add("ahora");
    const n = [...encontradas].filter(k => !NUNCA.has(k)).length;
    document.getElementById("n-cuenta").textContent = n;
    document.getElementById("n-barra").style.width = (n / 14 * 100) + "%";
    if (n >= 14 && !revelado) revelar(`¡Las 14! Las dos que faltan son XOR y XNOR. Una sola línea no puede separarlas. Eso es el capítulo 3.`);
    document.getElementById("n-vistos").textContent = st.i;
    document.getElementById("n-errores").textContent = st.errores;
    L.pintar();
  }
  function revelar(msj) {
    revelado = true;
    colEl.querySelectorAll(".nunca").forEach(c => { c.classList.add("revelado"); c.querySelector(".nom").textContent = c.dataset.k; });
    logro("n-reto", "n-logro", msj);
  }

  const fmt = v => num(v, 1);
  deslizador("n-w1", fmt, v => { if (st.modo === "mano") { st.w1 = v; actualizar(); } });
  deslizador("n-w2", fmt, v => { if (st.modo === "mano") { st.w2 = v; actualizar(); } });
  deslizador("n-u", fmt, v => { if (st.modo === "mano") { st.u = v; actualizar(); } });

  function aCero() { parar(); st.w1 = 0; st.w2 = 0; st.u = 0; st.i = 0; st.errores = 0; st.racha = 0; st.vivo = -1; actualizar(); }
  function parar() { clearInterval(st.corriendo); st.corriendo = null; document.getElementById("n-corre").textContent = "Corre"; }
  function unCaso() {
    const k = st.i % 4;
    const r = N.rosenblattPaso(st, N.PUERTAS[st.meta], 0.1);
    st.vivo = k; st.A = r.x[0]; st.B = r.x[1];
    st.racha = r.e ? 0 : st.racha + 1;
    // redondeo para que 0,1 + 0,2 no muestre 0,30000004
    st.w1 = Math.round(st.w1 * 1000) / 1000; st.w2 = Math.round(st.w2 * 1000) / 1000; st.u = Math.round(st.u * 1000) / 1000;
    actualizar();
    if (st.racha >= 4) {
      parar();
      document.getElementById("n-nombre").textContent = st.meta + " ✓";
    }
    if (st.i >= MAX_CASOS && st.corriendo) {
      parar();
      document.getElementById("n-nombre").textContent = "límite: " + MAX_CASOS + " casos";
    }
    if (st.meta === "XOR" && st.i >= 40 && !revelado)
      revelar(`Lleva ${st.i} casos y ${st.errores} correcciones, y nunca acierta los cuatro. No es mala suerte: con una sola neurona el XOR no existe.`);
  }
  pestanas("n-modo", "m", m => {
    st.modo = m; parar();
    document.getElementById("n-mano").hidden = m !== "mano";
    document.getElementById("n-sola").hidden = m !== "sola";
    if (m === "mano") {
      st.w1 = +document.getElementById("n-w1").value; st.w2 = +document.getElementById("n-w2").value;
      st.u = +document.getElementById("n-u").value; st.vivo = -1; actualizar();
    } else aCero();
  });
  pestanas("n-meta", "p", p => { st.meta = p; aCero(); });
  document.getElementById("n-caso").onclick = () => { parar(); unCaso(); };
  document.getElementById("n-cero").onclick = aCero;
  document.getElementById("n-corre").onclick = () => {
    if (st.corriendo) return parar();
    st.racha = 0;
    st.corriendo = setInterval(unCaso, 380);
    document.getElementById("n-corre").textContent = "Pausa";
  };
  actualizar();
})();

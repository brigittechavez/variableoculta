// Comprobaciones del laboratorio: node pruebas.js
const N = require("./js/nucleo.js");
let ok = true;
const igual = (nombre, a, b) => { const bien = a === b; ok = ok && bien; console.log((bien ? "OK  " : "MAL ") + nombre + ": " + a + (bien ? "" : " (esperado " + b + ")")); };

// Bola pesada (cap. 7): 24 / 13 / 69
igual("valle β=0", N.valle(0).pasos, 24);
igual("valle β=0,5", N.valle(0.5).pasos, 13);
igual("valle β=0,9", N.valle(0.9).pasos, 69);
let mejor = [0, 1e9];
for (let k = 0; k <= 99; k++) { const p = N.valle(k / 100); if (p.llego && p.pasos < mejor[1]) mejor = [k / 100, p.pasos]; }
console.log("     mejor β (paso 0,01):", mejor);

// Red mínima (cap. 6)
const m = N.redMinima(1, 0.5, 2, 2);
igual("E inicial", m.E.toFixed(4), "0.5000");
igual("culpa w2", m.culpa2, -0.5);
igual("culpa w1", m.culpa1, -2);
const m2 = N.redMinima(1, 0.5 - 0.1 * m.culpa1, 2 - 0.1 * m.culpa2, 2);
igual("E tras un paso", m2.E.toFixed(2), "0.16");

// Pitts: AND con w = 1, 1 y umbral 1,5; OR con umbral 0,5
igual("AND", N.nombrePuerta(N.CASOS.map(x => N.pitts(1, 1, 1.5, x))), "AND");
igual("OR", N.nombrePuerta(N.CASOS.map(x => N.pitts(1, 1, 0.5, x))), "OR");
// XOR nunca: barrido de pesos y umbral
let xor = 0;
for (let a = -3; a <= 3; a += 0.25) for (let b = -3; b <= 3; b += 0.25) for (let u = -3; u <= 3; u += 0.25)
  if (N.nombrePuerta(N.CASOS.map(x => N.pitts(a, b, u, x))) === "XOR") xor++;
igual("XOR con una neurona (combinaciones)", xor, 0);

// XOR 2-2-1: por semilla, ¿aprende en 20 000 épocas con η = 2?
const ETA = 2, EP = 20000;
const aprende = [], atascada = [], epocasAprende = [];
for (let s = 1; s <= 60; s++) {
  const r = N.crearRed(2, s);
  let e = 0;
  for (; e < EP; e++) { N.epoca(r, N.XOR, ETA); if (e % 50 === 0 && N.errorRed(r, N.XOR) < 0.005) break; }
  const outs = N.XOR.map(p => N.adelante(r, p.x).y);
  const bien = outs.every((y, i) => Math.round(y) === N.XOR[i].d);
  (bien ? aprende : atascada).push(s);
  if (bien) epocasAprende.push(e);
}
console.log("     XOR 2-2-1 aprende:", aprende.length, "de 60; atascadas:", atascada.join(", "));
epocasAprende.sort((a, b) => a - b);
console.log("     épocas mediana:", epocasAprende[Math.floor(epocasAprende.length / 2)]);

// Círculo: ¿con 2 ocultas no, con 3+ sí?
const R = N.azar(7), circ = [];
for (let i = 0; i < 80; i++) { const x = [R(), R()]; circ.push({ x, d: Math.hypot(x[0] - 0.5, x[1] - 0.5) < 0.3 ? 1 : 0 }); }
for (const k of [2, 3, 4, 6]) {
  let aciertos = [];
  for (const s of [1, 2, 3, 4, 5]) {
    const r = N.crearRed(k, s);
    for (let e = 0; e < 15000; e++) N.epoca(r, circ, 4);
    aciertos.push(circ.filter(p => Math.round(N.adelante(r, p.x).y) === p.d).length);
  }
  console.log("     círculo con", k, "ocultas, aciertos de 80:", aciertos.join(" "));
}

// Montaña: a qué valle llega cada punto de partida
const fondos = {};
for (let x = -4; x <= 4; x += 1) for (let z = -4; z <= 4; z += 1) {
  const h = N.bajar(x, z, 0.3, 2000), f = h[h.length - 1];
  const k = f.map(v => v.toFixed(1)).join(",") + " E=" + N.montana(...f).toFixed(2);
  fondos[k] = (fondos[k] || 0) + 1;
}
console.log("     valles de la montaña:", fondos);
console.log(ok ? "\nTODO BIEN" : "\nHAY ERRORES");

// Estación 03 · La montaña (descenso del gradiente en 3D, con venda).
(() => {
  const N = Nucleo;
  const cv = document.getElementById("m-lienzo");
  if (!window.THREE) { cv.parentElement.innerHTML = "<p style='padding:20px'>Tu navegador no pudo cargar el 3D.</p>"; return; }
  const LIM = 5, SEG = 120;

  // valles: se encuentran bajando desde una rejilla y agrupando los fondos
  const valles = [];
  for (let x = -4.5; x <= 4.5; x += 0.75) for (let z = -4.5; z <= 4.5; z += 0.75) {
    const h = N.bajar(x, z, 0.3, 3000), f = h[h.length - 1];
    if (Math.abs(f[0]) > LIM || Math.abs(f[1]) > LIM) continue;
    if (!valles.some(v => Math.hypot(v.x - f[0], v.z - f[1]) < 0.3)) valles.push({ x: f[0], z: f[1], E: N.montana(...f) });
  }
  valles.sort((a, b) => a.E - b.E);
  const hondo = valles[0];

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setClearColor(0x14181d);
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(40, 1.6, 0.1, 100);
  const objetivo = new THREE.Vector3(0, 1.0, 0);
  let cam = { th: -0.65, ph: 0.95, r: 13.5 };

  // terreno: una textura calculada píxel a píxel (color por altura y curvas de nivel finas en cian)
  const geo = new THREE.PlaneGeometry(2 * LIM, 2 * LIM, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, nv = pos.count;
  for (let i = 0; i < nv; i++) pos.setY(i, N.montana(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const TEX = 512, tc = document.createElement("canvas"); tc.width = tc.height = TEX;
  const tctx = tc.getContext("2d"), timg = tctx.createImageData(TEX, TEX);
  const BAJO = [20, 40, 50], ALTO = [92, 118, 130], CIAN = [57, 198, 230], PASO = 0.25, PX = 2 * LIM / TEX;
  for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) {
    const x = -LIM + (i + 0.5) * PX, z = -LIM + (j + 0.5) * PX;
    const y = N.montana(x, z), g = Math.hypot(...N.gradMontana(x, z));
    const k = clamp((y - 0.3) / 3.2);
    const dist = Math.abs(y - Math.round(y / PASO) * PASO) / Math.max(g * PX * 1.3, 1e-6);
    const lin = dist < 1 ? (1 - dist) * 0.6 : 0;
    const o = (j * TEX + i) * 4;
    for (let q = 0; q < 3; q++) timg.data[o + q] = lerp(lerp(BAJO[q], ALTO[q], k), CIAN[q], lin);
    timg.data[o + 3] = 255;
  }
  tctx.putImageData(timg, 0, 0);
  const textura = new THREE.CanvasTexture(tc);
  textura.anisotropy = 4;
  // venda: el color de cada vértice lleva una transparencia que depende de su distancia a la bola
  const colores = new Float32Array(nv * 4).fill(1);
  geo.setAttribute("color", new THREE.BufferAttribute(colores, 4));
  const terreno = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: textura, vertexColors: true, transparent: true }));
  escena.add(terreno);
  escena.add(new THREE.HemisphereLight(0xcfe0e8, 0x1a2630, 0.95));
  const sol = new THREE.DirectionalLight(0xffffff, 0.7); sol.position.set(-6, 9, 5); escena.add(sol);

  let radioVenda = 1.4, vendaObjetivo = 1.4;
  function aplicarVenda(bx, bz) {
    for (let i = 0; i < nv; i++) {
      const d = Math.hypot(pos.getX(i) - bx, pos.getZ(i) - bz);
      colores[i * 4 + 3] = radioVenda > 30 ? 1 : Math.exp(-(d * d) / (radioVenda * radioVenda));
    }
    geo.attributes.color.needsUpdate = true;
  }

  const matBola = new THREE.MeshLambertMaterial({ color: 0x39c6e6, emissive: 0x0f5566 });
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 16), matBola);
  escena.add(bola);
  const huellas = new THREE.Group(); escena.add(huellas);
  const matHuella = new THREE.MeshBasicMaterial({ color: 0x39c6e6 });
  const geoHuella = new THREE.SphereGeometry(0.05, 10, 6);
  let rastro = null;

  // bandera del valle más hondo (se ve al quitar la venda)
  const bandera = new THREE.Group();
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0xecEAE4 }));
  asta.position.y = 0.55; bandera.add(asta);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ color: 0x8bdb5a, side: THREE.DoubleSide }));
  tela.position.set(0.25, 0.95, 0); bandera.add(tela);
  bandera.position.set(hondo.x, N.montana(hondo.x, hondo.z), hondo.z);
  bandera.visible = false; escena.add(bandera);

  // varias bolas
  const grupoMuchas = new THREE.Group(); escena.add(grupoMuchas);
  let muchas = [];

  const st = { x: -3.6, z: 3.4, camino: [], eta: 0.3, corriendo: false, t: 0, subidas: 0, salio: false, logroEta: false, logroValle: false, vendaQuitada: false };
  const H = (x, z) => N.montana(x, z);

  function colocar() {
    bola.position.set(st.x, H(st.x, st.z) + 0.17, st.z);
    aplicarVenda(st.x, st.z);
  }
  function reiniciar(x, z) {
    st.x = x; st.z = z; st.camino = [[x, z]]; st.subidas = 0; st.salio = false; parar();
    huellas.clear(); if (rastro) { escena.remove(rastro); rastro = null; }
    colocar(); leer();
  }
  function dibujarRastro() {
    if (rastro) escena.remove(rastro);
    const pts = st.camino.map(([x, z]) => new THREE.Vector3(clamp(x, -LIM, LIM), H(clamp(x, -LIM, LIM), clamp(z, -LIM, LIM)) + 0.05, clamp(z, -LIM, LIM)));
    rastro = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x39c6e6 }));
    escena.add(rastro);
  }
  function unPaso() {
    if (st.salio) return false;
    const g = N.gradMontana(st.x, st.z);
    const E0 = H(st.x, st.z);
    st.x -= st.eta * g[0]; st.z -= st.eta * g[1];
    st.camino.push([st.x, st.z]);
    if (Math.abs(st.x) > LIM || Math.abs(st.z) > LIM) { st.salio = true; }
    else {
      if (H(st.x, st.z) > E0 + 1e-4) st.subidas++;
      const m = new THREE.Mesh(geoHuella, matHuella); m.position.set(st.x, H(st.x, st.z) + 0.04, st.z); huellas.add(m);
    }
    dibujarRastro(); colocar(); leer();
    const fin = Math.hypot(...g) < 2e-3 || st.camino.length > 400;
    return !fin && !st.salio;
  }
  function leer() {
    document.getElementById("m-pasos").textContent = st.camino.length - 1;
    document.getElementById("m-error").textContent = st.salio ? "se salió" : num(H(st.x, st.z), 3);
    curvaError(document.getElementById("m-curva"), st.camino.filter(p => Math.abs(p[0]) <= LIM && Math.abs(p[1]) <= LIM).map(p => H(...p)), COL.cian);
    const obs = document.getElementById("m-observa");
    if (st.salio) obs.textContent = "El paso fue tan largo que la bola salió volando del mapa. Eso pasa con η demasiado grande: el error crece en vez de bajar.";
    else if (st.subidas >= 3) obs.textContent = `En ${st.subidas} pasos la bola terminó más arriba que antes. Con η grande se pasa del fondo y rebota de un lado a otro.`;
    if ((st.subidas >= 3 || st.salio) && !st.logroEta) { st.logroEta = true; revisarLogro(); }
  }
  function revisarLogro() {
    const partes = [];
    if (st.logroEta) partes.push("✓ Con η grande la bola rebota o sale volando.");
    if (st.logroValle) partes.push("✓ Llegaste a un fondo que no es el más hondo: un mínimo local. Desde ahí, todo es cuesta arriba, y la bola no sabe que hay algo mejor.");
    if (partes.length) logro("m-reto", "m-logro", partes.join(" "));
  }
  function alTerminar() {
    if (st.salio) return;
    const enHondo = Math.hypot(st.x - hondo.x, st.z - hondo.z) < 0.4;
    const obs = document.getElementById("m-observa");
    if (!st.vendaQuitada) obs.textContent = `La bola se detuvo: aquí la pendiente es cero en todas direcciones. ¿Es el fondo más hondo? Desde aquí no lo puede saber. Quítale la venda.`;
    else obs.textContent = enHondo ? "Llegó al valle más hondo (la bandera verde). Esta vez tuvo suerte con el punto de partida."
      : `Se quedó en un valle a altura ${num(H(st.x, st.z), 2)}. El más hondo, el de la bandera, está a ${num(hondo.E, 2)}. Esto es un mínimo local.`;
    if (!enHondo && st.vendaQuitada && !st.logroValle) { st.logroValle = true; revisarLogro(); }
  }
  let reloj = null;
  function parar() { clearInterval(reloj); reloj = null; st.corriendo = false; document.getElementById("m-corre").textContent = "Correr"; }
  function correr() {
    if (st.corriendo) return parar();
    st.corriendo = true; document.getElementById("m-corre").textContent = "Pausa";
    reloj = setInterval(() => { if (!unPaso()) { parar(); alTerminar(); } }, 140);
  }

  function venda(quitar) {
    st.vendaQuitada = quitar;
    vendaObjetivo = quitar ? 60 : 1.4;
    bandera.visible = quitar;
    document.getElementById("m-venda").textContent = quitar ? "Ponerle la venda" : "Quitar la venda";
    if (quitar && st.camino.length > 1 && !st.corriendo) alTerminar();
    if (quitar && muchas.length) resumenMuchas();
  }

  function soltarMuchas() {
    grupoMuchas.clear(); muchas = [];
    const R = N.azar(Math.floor(Math.random() * 1e6));
    const geoB = new THREE.SphereGeometry(0.1, 14, 8);
    for (let i = 0; i < 40; i++) {
      const x = (R() * 2 - 1) * 4.6, z = (R() * 2 - 1) * 4.6;
      const m = new THREE.Mesh(geoB, new THREE.MeshLambertMaterial({ color: 0xecEAE4, emissive: 0x333333 }));
      grupoMuchas.add(m);
      muchas.push({ x, z, m, vivo: true });
    }
    if (!st.vendaQuitada) venda(true);
    let n = 0;
    const id = setInterval(() => {
      n++;
      for (const b of muchas) {
        if (!b.vivo) continue;
        const g = N.gradMontana(b.x, b.z);
        b.x -= st.eta * g[0]; b.z -= st.eta * g[1];
        if (Math.abs(b.x) > LIM || Math.abs(b.z) > LIM) { b.vivo = false; b.m.visible = false; continue; }
        b.m.position.set(b.x, H(b.x, b.z) + 0.1, b.z);
      }
      if (n > 120) { clearInterval(id); resumenMuchas(); }
    }, 60);
    muchas.forEach(b => b.m.position.set(b.x, H(b.x, b.z) + 0.1, b.z));
  }
  function resumenMuchas() {
    const conteo = valles.map(() => 0); let fuera = 0;
    for (const b of muchas) {
      if (!b.vivo) { fuera++; continue; }
      let k = 0, dmin = 1e9;
      valles.forEach((v, i) => { const d = Math.hypot(v.x - b.x, v.z - b.z); if (d < dmin) { dmin = d; k = i; } });
      conteo[k]++;
      b.m.material.color.set(k === 0 ? 0x8bdb5a : 0xff8a5b);
    }
    document.getElementById("m-observa").textContent =
      `De 40 bolas soltadas al azar, ${conteo[0]} llegaron al valle más hondo (verdes) y ${40 - conteo[0] - fuera} se quedaron en otros fondos (naranjas)` +
      (fuera ? `; ${fuera} salieron del mapa` : "") + `. Por eso se entrena varias veces desde puntos de partida distintos.`;
  }

  // cámara y puntero
  function ubicarCamara() {
    camara.position.set(objetivo.x + cam.r * Math.sin(cam.ph) * Math.sin(cam.th), objetivo.y + cam.r * Math.cos(cam.ph), objetivo.z + cam.r * Math.sin(cam.ph) * Math.cos(cam.th));
    camara.lookAt(objetivo);
  }
  let arrastre = null;
  cv.addEventListener("pointerdown", ev => { arrastre = { x: ev.clientX, y: ev.clientY, th: cam.th, ph: cam.ph, mov: 0 }; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener("pointermove", ev => {
    if (!arrastre) return;
    const dx = ev.clientX - arrastre.x, dy = ev.clientY - arrastre.y;
    arrastre.mov = Math.max(arrastre.mov, Math.hypot(dx, dy));
    cam.th = arrastre.th - dx * 0.008; cam.ph = clamp(arrastre.ph - dy * 0.006, 0.25, 1.35);
  });
  cv.addEventListener("pointerup", ev => {
    if (arrastre && arrastre.mov < 6) {
      const r = cv.getBoundingClientRect();
      const ndc = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, camara);
      const hit = ray.intersectObject(terreno)[0];
      if (hit) reiniciar(hit.point.x, hit.point.z);
    }
    arrastre = null;
  });
  cv.addEventListener("wheel", ev => { ev.preventDefault(); cam.r = clamp(cam.r + ev.deltaY * 0.01, 7, 20); }, { passive: false });

  function medir() {
    const w = cv.parentElement.clientWidth, h = Math.round(Math.min(w * 0.68, 600));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    cv.style.width = w + "px"; cv.style.height = h + "px";
    camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(cv.parentElement);
  medir();

  enPantalla(cv.parentElement, () => {
    if (Math.abs(radioVenda - vendaObjetivo) > 0.01) {
      radioVenda += (vendaObjetivo - radioVenda) * (vendaObjetivo > radioVenda ? 0.06 : 0.25);
      if (vendaObjetivo > 30 && radioVenda > 30) radioVenda = vendaObjetivo;
      aplicarVenda(st.x, st.z);
    }
    tela.rotation.y = Math.sin(performance.now() / 400) * 0.25;
    ubicarCamara();
    renderer.render(escena, camara);
  });

  deslizador("m-eta", v => num(v, 2), v => { st.eta = v; });
  document.getElementById("m-paso").onclick = () => { parar(); if (!unPaso()) alTerminar(); };
  document.getElementById("m-corre").onclick = correr;
  document.getElementById("m-venda").onclick = () => venda(!st.vendaQuitada);
  document.getElementById("m-muchas").onclick = soltarMuchas;
  document.getElementById("m-limpia").onclick = () => { grupoMuchas.clear(); muchas = []; reiniciar(st.camino[0][0], st.camino[0][1]); };
  reiniciar(st.x, st.z);
})();

// Maquete 3D da seção "Do projeto à chave" (protótipo: só com ?maquete=1).
//
// Esta cena mostra uma casa montada em lajes sobrepostas, como as três linhas do símbolo da Tavolaro,
// movendo-se como uma obra: o traço do projeto se desenha, o material chega, as paredes sobem e as
// lajes descem e assentam devagar, sem quicar; na entrega a maquete ganha os materiais e, ao
// anoitecer, a linha de LED dourada acende sob a laje. Porque a seção conta o caminho do projeto à chave.
//
// É uma maquete ilustrativa, não o modelo de uma obra real.
import * as THREE from 'three';

type Piece = {
  obj: THREE.Object3D;
  at: number;                 // ponto do scroll (0–1) em que a peça entra
  out?: number;               // ponto em que sai (paletes de material)
  kind: 'drop' | 'rise';      // desce e assenta / sobe a partir do chão
  y: number;                  // altura final
  a: number;                  // estado animado 0–1
};

const STEPS = ['Projeto', 'Compras', 'Equipe', 'Fabricação e montagem', 'Entrega da chave'];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

// ---------------------------------------------------------------- texturas desenhadas em código
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const ripado = canvasTex(256, 64, (g) => {
  g.fillStyle = '#7a4f2e'; g.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 16) {
    const l = 0.85 + rnd() * 0.3;
    g.fillStyle = `rgb(${Math.round(168 * l)},${Math.round(116 * l)},${Math.round(72 * l)})`;
    g.fillRect(x + 3, 0, 10, 64);
  }
}, [3, 1]);
const pedra = canvasTex(256, 256, (g) => {
  g.fillStyle = '#4c5256'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const s = 10 + rnd() * 26, l = 60 + rnd() * 40;
    g.fillStyle = `rgb(${l},${l + 4},${l + 8})`;
    g.fillRect(rnd() * 256, rnd() * 256, s, s * (0.5 + rnd() * 0.5));
  }
}, [2, 1]);

// ---------------------------------------------------------------- init
export function initMaquete(section: HTMLElement) {
  const stage = section.querySelector<HTMLElement>('[data-maquete-stage]')!;
  const steps = [...section.querySelectorAll<HTMLElement>('.steps li')];
  const label = stage.querySelector<HTMLElement>('[data-maquete-step]')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return false; // sem WebGL: a seção continua como lista
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  const target = new THREE.Vector3(0.6, 2.4, 0);

  // luz: céu + sol baixo de fim de tarde, que esfria e cai no anoitecer
  const hemi = new THREE.HemisphereLight(0xf4f1ea, 0xb9b2a6, 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
  sun.position.set(-14, 18, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);

  // ---------------------------------------------------------------- materiais (branco de maquete → materiais reais)
  const WHITE = new THREE.Color('#f2efe9');
  const mats: { m: THREE.MeshStandardMaterial; to: THREE.Color; map?: THREE.Texture }[] = [];
  const mat = (to: string, opts: THREE.MeshStandardMaterialParameters = {}, map?: THREE.Texture) => {
    const m = new THREE.MeshStandardMaterial({ color: WHITE.clone(), roughness: 0.92, ...opts });
    mats.push({ m, to: new THREE.Color(to), map });
    return m;
  };
  const mBase = new THREE.MeshStandardMaterial({ color: '#e6e1d8', roughness: 1 });
  const mLaje = mat('#cfcac1');
  const mConcreto = mat('#d9d4cb');
  const mPedra = mat('#ffffff', {}, pedra);
  const mRipado = mat('#ffffff', {}, ripado);
  const mVidro = mat('#26313a', { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.92 });
  const mGrama = mat('#6f8a55');
  const mAgua = new THREE.MeshStandardMaterial({ color: '#7fb6c9', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0 });
  const mPalete = new THREE.MeshStandardMaterial({ color: '#d8c9b0', roughness: 0.9 });
  const mLed = new THREE.MeshStandardMaterial({ color: '#cfcac1', emissive: new THREE.Color('#f8af40'), emissiveIntensity: 0 });

  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rise = false) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rise) g.translate(0, h / 2, 0); // origem na base, para subir a partir do chão
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // ---------------------------------------------------------------- a maquete (metros)
  const house = new THREE.Group();
  scene.add(house);

  // base da maquete e lote
  const base = box(26, 0.5, 19, mBase, 0, -0.25, 0);
  base.castShadow = false;
  scene.add(base);
  const grama = box(24, 0.06, 17, mGrama, 0, 0.03, 0);
  grama.castShadow = false;
  house.add(grama);

  const pieces: Piece[] = [];
  const add = (obj: THREE.Object3D, at: number, kind: Piece['kind'], out?: number) => {
    pieces.push({ obj, at, kind, out, y: obj.position.y, a: 0 });
    house.add(obj);
    obj.visible = false;
  };

  // compras: paletes de material no canto do lote (somem quando a casa sobe)
  const paletes: THREE.Object3D[] = [];
  [[9.6, 3.2], [11.0, 3.2], [10.3, 4.6], [9.6, 4.6]].forEach(([x, z], i) => {
    const b = box(1.2, 0.8, 1.2, mPalete, x, 0.47, z);
    paletes.push(b);
    add(b, 0.22 + i * 0.035, 'drop', 0.64);
  });

  // equipe: fundação, paredes, pilares
  add(box(16, 0.4, 10.4, mLaje, 0, 0.26, 0), 0.4, 'drop');                       // laje térrea
  add(box(0.5, 3.1, 8.8, mPedra, -7.4, 0.46, -0.4, true), 0.45, 'rise');          // muro de pedra
  add(box(4.4, 3.1, 8.8, mRipado, 5.4, 0.46, -0.4, true), 0.48, 'rise');          // bloco em ripado (garagem)
  add(box(9.6, 3.0, 7.6, mVidro, -1.8, 0.46, -0.8, true), 0.52, 'rise');          // caixa de vidro
  add(box(0.7, 7.4, 0.7, mConcreto, -9.6, 0.06, 3.4, true), 0.55, 'rise');        // pilar do pórtico

  // fabricação e montagem: as três lajes do símbolo, sobrepostas e deslocadas
  add(box(17, 0.42, 11, mLaje, -0.4, 3.77, 0.6), 0.62, 'drop');                   // laje 1, em balanço
  add(box(11.6, 2.8, 8.2, mVidro, 1.8, 3.98, -0.6, true), 0.67, 'rise');          // pavimento superior
  add(box(3.8, 2.8, 8.4, mRipado, 6.2, 3.98, -0.6, true), 0.69, 'rise');          // painel ripado em cima
  add(box(13.4, 0.42, 9.6, mLaje, 2.0, 6.99, -0.4), 0.72, 'drop');                // cobertura
  add(box(5.2, 0.6, 0.7, mConcreto, -7.3, 7.16, 3.4), 0.74, 'drop');              // viga do pórtico

  // entrega: piscina e as linhas de LED sob as lajes
  const piscina = box(7, 0.2, 2.6, mAgua, 3.4, 0.5, 6.6);
  piscina.castShadow = false;
  house.add(piscina);
  const borda = box(7.6, 0.4, 3.2, mConcreto, 3.4, 0.2, 6.6);
  borda.castShadow = false;
  add(borda, 0.42, 'drop');
  const led1 = box(16.4, 0.1, 0.22, mLed, -0.4, 3.51, 5.95);
  const led2 = box(12.8, 0.1, 0.22, mLed, 2.0, 6.73, 4.25);
  [led1, led2].forEach((l) => { l.castShadow = false; house.add(l); });
  // luz que a linha de LED joga na fachada (sem sombra: só aparece no anoitecer)
  const quentes = [[-5, 3.2, 5.2], [1.5, 3.2, 5.2], [6, 3.2, 5.2], [-1, 6.4, 3.6], [5, 6.4, 3.6]].map(([x, y, z]) => {
    const l = new THREE.PointLight('#ffb65c', 0, 6, 2);
    l.position.set(x, y, z);
    l.visible = false;
    scene.add(l);
    return l;
  });

  // projeto: o traço de todas as peças, desenhado aos poucos
  const edges: number[] = [];
  const tmp = new THREE.Vector3();
  house.updateMatrixWorld(true);
  // o traço sobe de baixo para cima, como o desenho de uma elevação
  const ordem = pieces.filter((pc) => !paletes.includes(pc.obj)).sort((a, b) => a.y - b.y);
  for (const p of ordem) {
    const mesh = p.obj as THREE.Mesh;
    const e = new THREE.EdgesGeometry(mesh.geometry);
    const pos = e.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      tmp.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      edges.push(tmp.x, tmp.y, tmp.z);
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: '#465761', transparent: true, opacity: 0.75 });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  const totalVerts = edges.length / 3;
  scene.add(lines);

  // grade da prancha sobre a base
  const grid = new THREE.GridHelper(24, 24, '#b9b2a6', '#d3cdc3');
  grid.position.y = 0.07;
  (grid.material as THREE.Material).transparent = true;
  scene.add(grid);

  // ---------------------------------------------------------------- tamanho e câmera
  let w = 0, h = 0;
  const resize = () => {
    w = stage.clientWidth; h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  };
  new ResizeObserver(resize).observe(stage);

  const placeCamera = (p: number) => {
    const az = THREE.MathUtils.degToRad(-40 + 14 * p);
    const el = THREE.MathUtils.degToRad(27 - 5 * p);
    const dist = 46 * Math.max(1, 1.2 / camera.aspect);
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(target);
  };

  // ---------------------------------------------------------------- progresso pelo scroll
  let p = reduce ? 1 : 0;
  let dirty = true;
  let shown = -1;
  // progresso contínuo 0–1, etapa por etapa: a etapa i ocupa [i/5, (i+1)/5] enquanto o seu bloco
  // atravessa a linha de leitura (assim a maquete e o texto ativo sempre coincidem)
  const progress = () => {
    if (reduce) return 1;
    // no celular o palco ocupa a metade de cima: a linha de leitura fica na metade de baixo
    const mid = innerHeight * (innerWidth <= 860 ? 0.8 : 0.55);
    let v = 0;
    steps.forEach((li, i) => {
      const r = li.getBoundingClientRect();
      if (mid >= r.top) v = (i + clamp((mid - r.top) / r.height)) / steps.length;
    });
    return clamp(v);
  };

  const night = { day: new THREE.Color('#f1ede6'), dusk: new THREE.Color('#1d262c') };
  const bg = new THREE.Color();
  const sunDay = new THREE.Color('#fff4e6'), sunDusk = new THREE.Color('#ffb47a');
  const hemiDay = new THREE.Color('#f4f1ea'), hemiDusk = new THREE.Color('#8fa3b8');

  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = false;

    // peças: cada uma busca o seu estado com amortecimento (assenta, sem quique)
    for (const pc of pieces) {
      const on = p >= pc.at && !(pc.out && p >= pc.out);
      const goal = on ? 1 : 0;
      pc.a = reduce ? goal : pc.a + (goal - pc.a) * (1 - Math.exp(-dt * 4.2));
      if (Math.abs(goal - pc.a) < 0.002) pc.a = goal; else moving = true;
      pc.obj.visible = pc.a > 0.002;
      const e = ease(pc.a);
      if (pc.kind === 'drop') pc.obj.position.y = pc.y + (1 - e) * 5;
      else pc.obj.scale.y = Math.max(0.001, e);
    }

    // traço do projeto: desenha em 0–0,18; some na entrega
    const draw = span(p, 0.01, 0.18);
    lines.geometry.setDrawRange(0, Math.floor((totalVerts * draw) / 2) * 2);
    lineMat.opacity = 0.75 * (1 - span(p, 0.8, 0.92)) * (0.35 + 0.65 * (1 - span(p, 0.5, 0.8)));
    (grid.material as THREE.Material).opacity = 1 - span(p, 0.78, 0.9);

    // materiais e anoitecer
    const m = span(p, 0.8, 0.88);
    const n = span(p, 0.86, 0.96);
    for (const { m: mm, to, map } of mats) {
      mm.color.copy(WHITE).lerp(to, m);
      const want = !!map && m > 0.02;
      if (want !== !!mm.userData.mapped) { mm.map = want ? map! : null; mm.needsUpdate = true; mm.userData.mapped = want; }
    }
    mVidro.emissive.set('#ffd9a0');
    mVidro.emissiveIntensity = 0.22 * n;
    for (const l of quentes) { l.intensity = 14 * n; l.visible = n > 0.01; }
    led1.visible = led2.visible = m > 0.5; // a fita de LED só existe na casa pronta
    hemi.color.copy(hemiDay).lerp(hemiDusk, n);
    mAgua.opacity = span(p, 0.82, 0.88) * 0.9;
    mLed.emissiveIntensity = 4 * n;
    hemi.intensity = 1.5 - 1.0 * n;
    sun.intensity = 2.6 - 2.2 * n;
    sun.color.copy(sunDay).lerp(sunDusk, n);
    bg.copy(night.day).lerp(night.dusk, n);
    stage.style.backgroundColor = `#${bg.getHexString()}`;
    stage.classList.toggle('is-night', n > 0.5);

    placeCamera(p);
    renderer.render(scene, camera);

    const step = Math.min(4, Math.floor(p * 5 + 0.0001));
    if (step !== shown) {
      shown = step;
      steps.forEach((li, i) => li.classList.toggle('is-active', i === step));
      label.textContent = `${String(step + 1).padStart(2, '0')} · ${STEPS[step]}`;
    }
    if (moving) loop();
  };
  const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const onScroll = () => {
    const np = progress();
    if (Math.abs(np - p) > 0.0005 || dirty) { p = np; dirty = false; loop(); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  resize();
  onScroll();
  loop();
  section.classList.add('is-3d');
  return true;
}

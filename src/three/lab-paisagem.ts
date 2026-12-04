// Laboratório da vegetação e das pessoas de escala (não entra no build: lab*.html é ignorado).
// Parâmetros: ?grow=0–1  ?mat=0–1 (0 = branco de maquete)  ?close=1 (câmera perto)  ?t=segundos (vento
// parado nesse instante)  ?ciclo=1 (grow e mat em laço, para ver a transição)  ?pessoas=0–1 (show)
import * as THREE from 'three';
import { Materiais } from './materiais';
import { createVegetacao, type Plantio } from './vegetacao';
import { createPessoas } from './pessoas';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
const growQ = num('grow', 1), matQ = num('mat', 1), close = q.get('close') === '1';
const tFixo = q.has('t') ? num('t', 0) : null, ciclo = q.get('ciclo') === '1';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f1ede6');
const camera = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 0.5, 200);

// luz igual à da maquete: céu + sol baixo de fim de tarde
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

// chão de maquete e casa provisória (caixas cinza)
const mats = new Materiais();
const caixa = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y + h / 2, z);
  b.castShadow = b.receiveShadow = true;
  return b;
};
const base = caixa(26, 0.5, 19, 0, -0.5, 0, new THREE.MeshStandardMaterial({ color: '#e6e1d8', roughness: 1 }));
base.castShadow = false;
scene.add(base);
const casa = new THREE.Group();
const mCasa = mats.make('#cfcac1');
casa.add(caixa(18.4, 3.18, 9.4, -0.6, 0, -0.3, mCasa));        // térreo (recuado sob o balanço)
casa.add(caixa(18.4, 0.42, 11.1, -0.6, 3.18, 0.55, mCasa));    // laje 1: borda em z = 6,1, topo em y = 3,6
casa.add(caixa(14.6, 3.0, 8.0, 1.3, 3.6, -0.5, mCasa));        // pavimento superior
casa.add(caixa(15.4, 0.4, 9.4, 1.0, 6.6, -0.4, mCasa));        // cobertura (até 7 m)
scene.add(casa);

const plantio: Plantio = {
  palmeiras: [[-11, 6, 8], [-11.5, 2.5, 6.5], [11.5, 7.5, 7.5], [7.8, -7.8, 6]],
  arbustos: [[-9, 7.5, 0.9], [-7.4, 7.7, 0.5], [-6, 7.4, 1.1], [-4.3, 7.6, 0.7], [-2.8, 7.4, 0.45], [-1.3, 7.6, 0.95], [0, 7.5, 0.6]],
  canteiros: [{ x: -5, z: 7.6, w: 8, d: 1.2 }],
  pendentes: [{ x: -2, y: 3.6, z: 6.1, w: 6, queda: 1.6, face: '+z' }],
  gramado: { x: 0, z: 0, w: 24, d: 17 },
};
const veg = createVegetacao(mats, plantio, 7);
scene.add(veg.group);

const pes = createPessoas();
pes.add({ tipo: 'operario', x: 6.0, z: 5.2, rot: Math.PI * 0.85, pose: 'apontando' });
pes.add({ tipo: 'operario', x: 6.9, z: 5.7, rot: -Math.PI * 0.7, pose: 'parado' });
pes.add({ tipo: 'operario', x: 5.3, z: 6.0, rot: Math.PI * 0.6, pose: 'parado' });
pes.add({ tipo: 'operario', x: -4, z: 8.5, rota: [[-4, 8.5], [4, 8.5]] });
pes.add({ tipo: 'morador', x: 2.3, z: 7.3, rot: Math.PI * 0.92 });
pes.add({ tipo: 'morador', x: 2.95, z: 7.5, rot: Math.PI * 1.05 });
scene.add(pes.group);
pes.show('operario', num('pessoas', 1));
pes.show('morador', num('pessoas', 1));

// câmera: a mesma da maquete (FOV 26, azimute -30°, elevação 25°, alvo (0.6, 2.4, 0), ~46 m).
// close=1: câmera baixa a ~12 m dos operários, olhando para as palmeiras da esquerda ao fundo (com FOV
// 26°, a 12 m o quadro tem ~5,5 m de altura: uma palmeira inteira só cabe se estiver mais longe).
const alvo = close ? new THREE.Vector3(2.3, 2.9, 6.5) : new THREE.Vector3(0.6, 2.4, 0);
const posCam = () => {
  if (close) camera.position.set(15.5, 3.2, 13.5);
  else {
    const az = THREE.MathUtils.degToRad(-30), el = THREE.MathUtils.degToRad(25);
    const dist = 46 * Math.max(1, 1.2 / camera.aspect);
    camera.position.set(alvo.x + Math.sin(az) * Math.cos(el) * dist, alvo.y + Math.sin(el) * dist, alvo.z + Math.cos(az) * Math.cos(el) * dist);
  }
  camera.lookAt(alvo);
};
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// medição: draw calls e triângulos (com e sem a passada de sombra), por conjunto
type Conta = { calls: number; triangles: number };
const medir = (so: THREE.Object3D[] | null, sombra: boolean): Conta => {
  const todos = [base, casa, veg.group, pes.group];
  const antes = todos.map((o) => o.visible);
  if (so) todos.forEach((o) => (o.visible = so.includes(o)));
  renderer.info.autoReset = false;
  if (!sombra) renderer.shadowMap.autoUpdate = false;
  renderer.info.reset();
  renderer.render(scene, camera);
  const r = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  renderer.shadowMap.autoUpdate = true;
  renderer.info.autoReset = true;
  todos.forEach((o, i) => (o.visible = antes[i]));
  return r;
};

let medido = false;
let ultimo = performance.now();
const quadro = (agora: number) => {
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  const t = tFixo ?? agora / 1000;
  let g = growQ, m = matQ;
  if (ciclo) {
    const c = (agora / 1000 / 12) % 1;           // 12 s: cresce, ganha material, volta
    g = Math.min(1, c * 2.2);
    m = Math.min(1, Math.max(0, (c - 0.5) * 4));
  }
  veg.grow(g);
  mats.set(m);
  veg.wind(t);
  pes.update(t, tFixo === null ? dt : 0);
  posCam();
  renderer.render(scene, camera);
  if (!medido) {
    medido = true;
    const stats = {
      cena: medir(null, true), cenaPrincipal: medir(null, false),
      vegetacao: medir([veg.group], true), vegetacaoPrincipal: medir([veg.group], false),
      pessoas: medir([pes.group], true), pessoasPrincipal: medir([pes.group], false),
      programas: renderer.info.programs?.length ?? 0,
    };
    renderer.render(scene, camera);
    Object.assign(window, { __stats: stats, __ready: true, __veg: veg.group, __pes: pes.group });
    document.getElementById('info')!.textContent =
      `vegetação: ${stats.vegetacaoPrincipal.calls} calls (${stats.vegetacao.calls} c/ sombra), ${stats.vegetacaoPrincipal.triangles.toLocaleString('pt-BR')} tri\n` +
      `pessoas: ${stats.pessoasPrincipal.calls} calls (${stats.pessoas.calls} c/ sombra), ${stats.pessoasPrincipal.triangles.toLocaleString('pt-BR')} tri`;
    console.log(JSON.stringify(stats));
  }
  requestAnimationFrame(quadro);
};
requestAnimationFrame(quadro);

// Laboratório da grua (lab-grua.html; fora do build de produção).
// Parâmetros de URL: ?t= (montagem 0–1), ?slew= (rad), ?trolley= (m), ?hookY= (m),
// ?aim=x,z (ponto do mundo), ?close=1 (câmera perto da cabeça), ?cam=az,el,dist,tx,ty,tz,
// ?casa=0 (esconde o volume de referência da casa), ?anim=1 (gira e sobe/desce o moitão).
import * as THREE from 'three';
import { createGrua } from './grua';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);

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

const hemi = new THREE.HemisphereLight(0xf4f1ea, 0xb9b2a6, 1.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
sun.position.set(-14, 18, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
sun.shadow.normalBias = 0.03;
sun.shadow.bias = -0.0004;
sun.shadow.radius = 4;
scene.add(sun);

// chão de maquete
const chao = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 19), new THREE.MeshStandardMaterial({ color: '#e6e1d8', roughness: 1 }));
chao.position.y = -0.25;
chao.receiveShadow = true;
scene.add(chao);

// volume de referência da casa no início da montagem (laje térrea, muro, garagem e caixa de vidro do
// protótipo), só para julgar escala e alcance; a laje 1 é a que a grua vai assentar
const casa = new THREE.Group();
const mCasa = new THREE.MeshStandardMaterial({ color: '#f2efe9', roughness: 0.92 });
for (const [w, h, d, x, y, z] of [
  [16, 0.4, 10.4, 0, 0.26, 0], [0.5, 3.1, 8.8, -7.4, 2.01, -0.4], [4.4, 3.1, 8.8, 5.4, 2.01, -0.4],
  [9.6, 3.0, 7.6, -1.8, 1.96, -0.8],
]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mCasa);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  casa.add(m);
}
casa.visible = q.get('casa') !== '0';
scene.add(casa);

// a grua
const grua = createGrua();
grua.group.position.set(10.5, 0, -6.5);
scene.add(grua.group);
grua.build(num('t', 1));
const hookY = num('hookY', 6);
if (q.has('aim')) {
  const [x, z] = q.get('aim')!.split(',').map(Number);
  grua.aim(new THREE.Vector3(x, 0, z), hookY);
  // marcador do alvo no chão
  const alvo = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 24), new THREE.MeshBasicMaterial({ color: '#f8af40' }));
  alvo.position.set(x, 0.04, z);
  scene.add(alvo);
} else {
  grua.set({ slew: num('slew', 2.4), trolley: num('trolley', 12), hookY });
}

// câmera
const camera = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 0.5, 300);
const placeCamera = () => {
  let [az, el, dist, tx, ty, tz] = [-40, 22, 56, 2.5, 8, -2.5];
  if (q.get('close') === '1') [az, el, dist, tx, ty, tz] = [-28, 8, 16, 10.5, 12.5, -6.5];
  if (q.has('cam')) [az, el, dist, tx, ty, tz] = q.get('cam')!.split(',').map(Number);
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  camera.position.set(tx + Math.sin(a) * Math.cos(e) * dist, ty + Math.sin(e) * dist, tz + Math.cos(a) * Math.cos(e) * dist);
  camera.lookAt(tx, ty, tz);
};
placeCamera();

const info = document.getElementById('info')!;
const w = window as unknown as Record<string, unknown>;

// mede só a grua: sem sombras e sem os outros objetos
const medir = () => {
  const vis = [chao.visible, casa.visible];
  chao.visible = casa.visible = false;
  renderer.shadowMap.enabled = false;
  renderer.info.reset();
  renderer.render(scene, camera);
  const so = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  [chao.visible, casa.visible] = vis;
  renderer.shadowMap.enabled = true;
  renderer.render(scene, camera);
  return so;
};

const hp = new THREE.Vector3();
renderer.info.autoReset = false; // conta também a passada de sombra
const render = () => {
  renderer.info.reset();
  renderer.render(scene, camera);
  const cena = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  grua.hook.getWorldPosition(hp);
  const so = medir();
  w.__stats = { cena, grua: so, hook: hp.toArray().map((n) => +n.toFixed(3)) };
  info.textContent = `cena (com sombras): ${cena.calls} chamadas, ${cena.triangles} tri · grua: ${so.calls} chamadas, ${so.triangles} tri · gancho ${hp.toArray().map((n) => n.toFixed(2)).join(', ')}`;
};
render();
w.__ready = true;
w.__grua = grua;

if (q.get('anim') === '1') {
  const loop = (now: number) => {
    const s = now / 1000;
    grua.set({ slew: s * 0.3, trolley: 9 + 6 * Math.sin(s * 0.7), hookY: 6 + 3 * Math.sin(s) });
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  placeCamera();
  renderer.render(scene, camera);
});

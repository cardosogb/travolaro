// Pessoas de escala da maquete: figuras brancas, afinadas e sem rosto, como as de maquete de
// arquitetura. Não passam pela transição de materiais (são sempre brancas); o operário tem capacete
// dourado, o único toque de cor.
//
// Desenho por instâncias: três InstancedMesh para todas as pessoas (corpo = tronco + pescoço + cabeça;
// membro = braços e pernas, a mesma peça em escalas diferentes; capacete). São 3 draw calls na
// passada principal e 3 na sombra (6 no total) para até MAX pessoas, contra 5–6 por pessoa se cada
// figura fosse um grupo de malhas.
//
// Cada pessoa tem um `obj` (Object3D vazio, dentro de `group`) que funciona como alça: quem coreografa
// pode mover `obj.position`, girar `obj.rotation.y` ou esconder com `obj.visible = false`; `update()`
// lê a alça e recompõe as matrizes. Para quem tem `rota`, `update()` é quem move a alça.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type TipoPessoa = 'operario' | 'morador';
export interface Pessoa { obj: THREE.Object3D; tipo: TipoPessoa; }
export interface Pessoas {
  group: THREE.Group;
  add(spec: { tipo: TipoPessoa; x: number; z: number; rot?: number; y?: number; pose?: 'parado' | 'andando' | 'apontando'; rota?: Array<[number, number]> }): Pessoa;
  /** mostra/esconde um grupo inteiro com transição (0–1): pessoas surgem subindo da base, como peças colocadas na maquete. */
  show(tipo: TipoPessoa, t: number): void;
  /** anima quem anda (ao longo da rota, ida e volta) e balanço leve de quem está parado. */
  update(time: number, dt: number): void;
}

// ---------------------------------------------------------------- medidas da figura (1,75 m)
const ALTURA = 1.75;
const MAX = 32;                  // capacidade das instâncias
const QUADRIL: [number, number] = [0.08, 0.9];      // x do eixo da perna, altura do quadril
const OMBRO: [number, number] = [0.198, 1.425];     // x do eixo do braço, altura do ombro
const PERNA = new THREE.Vector3(0.068, 0.905, 0.074);  // raio x, comprimento, raio z
const BRACO = new THREE.Vector3(0.042, 0.67, 0.046);
const VELOCIDADE = 1.15;         // m/s, passo calmo
const PASSADA = 1.45;            // metros por ciclo completo de passos

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const suave = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- geometrias
function geoCorpo() {
  // tronco torneado (quadril, cintura, peito, ombros), achatado na profundidade
  const perfil = [
    [0.0, 0.84], [0.11, 0.85], [0.138, 0.9], [0.134, 0.98], [0.118, 1.07], [0.128, 1.18],
    [0.15, 1.3], [0.162, 1.39], [0.15, 1.45], [0.1, 1.49], [0.05, 1.505], [0.0, 1.51],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tronco = new THREE.LatheGeometry(perfil, 24);
  tronco.scale(1, 1, 0.64);
  const pescoco = new THREE.CylinderGeometry(0.04, 0.046, 0.12, 12, 1, true);
  pescoco.translate(0, 1.53, 0.005);
  // cabeça oval, sem rosto, levemente inclinada para a frente
  const cabeca = new THREE.SphereGeometry(1, 20, 14);
  cabeca.scale(0.08, 0.108, 0.094);
  cabeca.rotateX(0.12);
  cabeca.translate(0, 1.643, 0.012);
  const g = mergeGeometries([tronco, pescoco, cabeca].map((x) => (x.deleteAttribute('uv'), x)))!;
  return g;
}

/** braço/perna: fuso torneado de comprimento 1 pendurado da articulação (origem) para -Y */
function geoMembro() {
  const perfil = [
    [0.0, -1.0], [0.34, -0.99], [0.48, -0.95], [0.6, -0.82], [0.66, -0.66], [0.64, -0.56],
    [0.72, -0.44], [0.88, -0.26], [0.98, -0.1], [0.9, -0.01], [0.6, 0.03], [0.0, 0.045],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(perfil, 12);
  g.deleteAttribute('uv');
  return g;
}

function geoCapacete() {
  const casco = new THREE.SphereGeometry(0.098, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  casco.scale(1, 0.92, 1.1);
  const aba = new THREE.CylinderGeometry(0.112, 0.116, 0.012, 24);
  aba.scale(1, 1, 1.14);
  aba.translate(0, 0.004, 0.012);
  const g = mergeGeometries([casco, aba].map((x) => (x.deleteAttribute('uv'), x)))!;
  g.rotateX(-0.08);
  g.translate(0, 1.682, 0.006);
  return g;
}

// ---------------------------------------------------------------- material: surgir da base
// A pessoa sobe de dentro da base; o shader descarta o que está abaixo do piso da pessoa, para ela não
// aparecer por baixo da maquete ou de uma laje (piso por instância, em `aPiso`).
const VERT_DECL = 'attribute float aPiso;\nvarying float vAltMundo;\nvarying float vPiso;\n';
const VERT_CORPO = `#include <begin_vertex>
  vPiso = aPiso;
  vAltMundo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;`;
const FRAG_DECL = 'varying float vAltMundo;\nvarying float vPiso;\n';
const FRAG_CORPO = 'void main() {\n  if (vAltMundo < vPiso - 0.002) discard;';
const recorte = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <begin_vertex>', VERT_CORPO);
  sh.fragmentShader = FRAG_DECL + sh.fragmentShader.replace('void main() {', FRAG_CORPO);
};
function comRecorte<M extends THREE.Material>(m: M, chave: string) {
  m.onBeforeCompile = recorte;
  m.customProgramCacheKey = () => 'tav-pessoa-' + chave;
  return m;
}

// ---------------------------------------------------------------- estado por pessoa
type Pose = 'parado' | 'andando' | 'apontando';
type Estado = {
  tipo: TipoPessoa;
  obj: THREE.Object3D;
  pose: Pose;
  escala: number;              // altura / 1,75
  ombros: number;              // largura relativa
  fase: number;                // fase própria do balanço
  rota?: { pts: Array<[number, number]>; acum: number[]; total: number };
  rumo: number;                // guinada atual de quem anda (suavizada)
  ordem: number;               // posição dentro do tipo (escalonamento do show)
  capacete: number;            // índice no InstancedMesh de capacete (-1 = não tem)
  mostra: number;              // 0–1
};

export function createPessoas(): Pessoas {
  const group = new THREE.Group();
  group.name = 'pessoas';

  const mBranco = comRecorte(new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.88, metalness: 0 }), 'branco');
  const mOuro = comRecorte(new THREE.MeshStandardMaterial({ color: '#f8af40', roughness: 0.42, metalness: 0.12 }), 'ouro');
  const mSombra = comRecorte(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'sombra');

  const malha = (geo: THREE.BufferGeometry, mat: THREE.Material, cap: number) => {
    const piso = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    geo.setAttribute('aPiso', piso);
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.customDepthMaterial = mSombra;
    group.add(m);
    return { m, piso };
  };
  const corpo = malha(geoCorpo(), mBranco, MAX);
  const membro = malha(geoMembro(), mBranco, MAX * 4);
  const capacete = malha(geoCapacete(), mOuro, MAX);
  corpo.m.name = 'pessoas-corpo'; membro.m.name = 'pessoas-membros'; capacete.m.name = 'pessoas-capacetes';

  const lista: Estado[] = [];
  const porTipo: Record<TipoPessoa, Estado[]> = { operario: [], morador: [] };
  const mostra: Record<TipoPessoa, number> = { operario: 1, morador: 1 };
  let tempo = 0;

  // rascunhos reutilizados (nada é alocado por quadro)
  const raiz = new THREE.Matrix4(), loc = new THREE.Matrix4(), out = new THREE.Matrix4();
  const q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  const membroLocal = (x: number, y: number, rx: number, rz: number, esc: THREE.Vector3, k = 1) => {
    e.set(rx, 0, rz, 'XYZ');
    q.setFromEuler(e);
    p.set(x, y, 0);
    s.set(esc.x * k, esc.y, esc.z * k);
    return loc.compose(p, q, s);
  };

  const compor = (i: number) => {
    const st = lista[i];
    const base = i * 4;
    if (!st.obj.visible || st.mostra <= 0.001) {
      corpo.m.setMatrixAt(i, ZERO);
      for (let k = 0; k < 4; k++) membro.m.setMatrixAt(base + k, ZERO);
      if (st.capacete >= 0) capacete.m.setMatrixAt(st.capacete, ZERO);
      return;
    }
    const t = tempo + st.fase * 10;
    let passo = 0, balanco = 0, sobe = 0;
    if (st.pose === 'andando') {
      const fase = ((tempo * VELOCIDADE) / PASSADA) * Math.PI * 2 + st.fase;
      passo = Math.sin(fase);
      sobe = Math.abs(Math.cos(fase)) * 0.022 - 0.011;
    } else {
      balanco = Math.sin(t * 0.55) * 0.008;                   // peso que passa de uma perna para outra
    }
    // surge subindo da base: a figura vem de baixo do piso (o shader corta o que está abaixo)
    const subida = -(1 - suave(st.mostra)) * ALTURA * st.escala * 1.04;
    const o = st.obj;
    e.set(0, o.rotation.y, balanco, 'YXZ');
    q.setFromEuler(e);
    p.set(o.position.x, o.position.y + subida + sobe, o.position.z);
    s.set(st.escala * st.ombros, st.escala, st.escala);
    raiz.compose(p, q, s);

    corpo.m.setMatrixAt(i, raiz);
    if (st.capacete >= 0) capacete.m.setMatrixAt(st.capacete, raiz);

    // pernas (afastamento leve) e braços (soltos ao lado do corpo, um pouco abertos)
    const respira = Math.sin(t * 1.1) * 0.015;
    const pe = st.pose === 'andando' ? 0.42 : 0;
    const br = st.pose === 'andando' ? 0.32 : 0;
    const inv = 1 / st.ombros;
    out.multiplyMatrices(raiz, membroLocal(-QUADRIL[0], QUADRIL[1], passo * pe, 0.025, PERNA, inv)); membro.m.setMatrixAt(base, out);
    out.multiplyMatrices(raiz, membroLocal(QUADRIL[0], QUADRIL[1], -passo * pe, -0.025, PERNA, inv)); membro.m.setMatrixAt(base + 1, out);
    if (st.pose === 'apontando') {
      // braço direito (lado -X, quem olha para +Z) estendido para a frente, um pouco acima da horizontal
      out.multiplyMatrices(raiz, membroLocal(-OMBRO[0], OMBRO[1], -1.72 + Math.sin(t * 0.8) * 0.03, -0.16, BRACO, inv));
    } else {
      out.multiplyMatrices(raiz, membroLocal(-OMBRO[0], OMBRO[1], -passo * br + respira, -0.09, BRACO, inv));
    }
    membro.m.setMatrixAt(base + 2, out);
    out.multiplyMatrices(raiz, membroLocal(OMBRO[0], OMBRO[1], passo * br - respira, 0.09, BRACO, inv));
    membro.m.setMatrixAt(base + 3, out);
  };

  const comporTodos = () => {
    for (let i = 0; i < lista.length; i++) compor(i);
    corpo.m.instanceMatrix.needsUpdate = true;
    membro.m.instanceMatrix.needsUpdate = true;
    capacete.m.instanceMatrix.needsUpdate = true;
  };

  const add: Pessoas['add'] = (spec) => {
    if (lista.length >= MAX) throw new Error(`pessoas: no máximo ${MAX}`);
    const i = lista.length;
    const obj = new THREE.Object3D();
    obj.name = `pessoa-${spec.tipo}-${i}`;
    obj.position.set(spec.x, spec.y ?? 0, spec.z);
    obj.rotation.y = spec.rot ?? 0;
    group.add(obj);
    // variação discreta e determinística: alturas de 1,70 a 1,80 m e ombros um pouco diferentes
    const h = ((i * 0.6180339887 + (spec.tipo === 'operario' ? 0.13 : 0.57)) % 1);
    let rota: Estado['rota'];
    if (spec.rota && spec.rota.length >= 2) {
      const acum = [0];
      for (let k = 1; k < spec.rota.length; k++) {
        const [ax, az] = spec.rota[k - 1], [bx, bz] = spec.rota[k];
        acum.push(acum[k - 1] + Math.hypot(bx - ax, bz - az));
      }
      rota = { pts: spec.rota.map(([a, b]) => [a, b] as [number, number]), acum, total: acum[acum.length - 1] };
      obj.position.set(spec.rota[0][0], spec.y ?? 0, spec.rota[0][1]);
    }
    const st: Estado = {
      tipo: spec.tipo, obj,
      pose: spec.pose ?? (rota ? 'andando' : 'parado'),
      escala: (1.7 + 0.1 * h) / ALTURA,
      ombros: spec.tipo === 'operario' ? 1.04 + 0.04 * h : 0.96 + 0.06 * h,
      fase: h * Math.PI * 2,
      rota, rumo: obj.rotation.y,
      ordem: porTipo[spec.tipo].length,
      capacete: spec.tipo === 'operario' ? capacete.m.count : -1,
      mostra: mostra[spec.tipo],
    };
    lista.push(st);
    porTipo[spec.tipo].push(st);
    const piso = spec.y ?? 0;
    corpo.piso.setX(i, piso);
    for (let k = 0; k < 4; k++) membro.piso.setX(i * 4 + k, piso);
    corpo.m.count = lista.length;
    membro.m.count = lista.length * 4;
    if (st.capacete >= 0) { capacete.piso.setX(st.capacete, piso); capacete.m.count++; }
    corpo.piso.needsUpdate = membro.piso.needsUpdate = capacete.piso.needsUpdate = true;
    // o escalonamento do show depende de quantos há no tipo: reaplica
    show(spec.tipo, mostra[spec.tipo]);
    return { obj, tipo: spec.tipo };
  };

  /** cada pessoa do tipo entra com um pequeno atraso: uma depois da outra, como peças postas à mão */
  const show = (tipo: TipoPessoa, t: number) => {
    t = clamp01(t);
    mostra[tipo] = t;
    const grupo = porTipo[tipo], n = grupo.length;
    for (let k = 0; k < n; k++) {
      const ini = n > 1 ? (k / (n - 1)) * 0.4 : 0;
      grupo[k].mostra = clamp01((t - ini) / 0.6);
    }
    comporTodos();
  };

  const update = (time: number, dt: number) => {
    tempo = time;
    for (const st of lista) {
      if (!st.rota) continue;
      const { pts, acum, total } = st.rota;
      // ida e volta pela rota, com o rumo girando suavemente nas pontas
      const d = (time * VELOCIDADE + st.fase) % (2 * total);
      const volta = d > total;
      const sd = volta ? 2 * total - d : d;
      let k = 1;
      while (k < pts.length - 1 && acum[k] < sd) k++;
      const seg = acum[k] - acum[k - 1] || 1;
      const f = (sd - acum[k - 1]) / seg;
      const [ax, az] = pts[k - 1], [bx, bz] = pts[k];
      st.obj.position.x = ax + (bx - ax) * f;
      st.obj.position.z = az + (bz - az) * f;
      const alvo = Math.atan2((bx - ax) * (volta ? -1 : 1), (bz - az) * (volta ? -1 : 1));
      let delta = alvo - st.rumo;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      st.rumo += dt > 0 ? delta * (1 - Math.exp(-dt * 7)) : delta;
      st.obj.rotation.y = st.rumo;
    }
    comporTodos();
  };

  return { group, add, show, update };
}

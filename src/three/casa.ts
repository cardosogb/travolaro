// A casa da maquete: térrea larga com pavimento superior, em lajes sobrepostas e deslocadas como as
// três linhas do símbolo da Tavolaro. Materiais tirados das obras reais: pedra escura em filete,
// ripado de madeira, concreto aparente, vidro com caixilho escuro, deck e piscina na frente.
//
// Tudo em metros, Y para cima, frente da casa para +Z. A base da maquete tem 26 × 19 m e o topo em y = 0.
// É uma casa ilustrativa, não o projeto de uma obra real.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Materiais, canvasTex, rng } from './materiais';
import type { Plantio } from './vegetacao';

export type Tipo = 'drop' | 'rise';
export interface Peca {
  obj: THREE.Object3D; // grupo com origem na base da peça
  at: number;          // progresso (0–1) em que a peça entra
  out?: number;        // progresso em que sai (material que é consumido)
  kind: Tipo;          // desce e assenta / cresce a partir da base
  y: number;           // altura final da base
}
/** Painel de laje pré-moldada que a grua tira da pilha e assenta no lugar. */
export interface Prancha {
  mesh: THREE.Mesh;
  dims: [number, number, number];
  pilha: THREE.Vector3;  // centro quando está na pilha
  alvo: THREE.Vector3;   // centro quando assentada
  chega: number;         // progresso em que chega na pilha (etapa de compras)
  t0: number; t1: number; // janela do içamento
}
export interface Casa {
  group: THREE.Group;
  pecas: Peca[];
  pranchas: Prancha[];
  espacadores: { obj: THREE.Object3D; acima: number; abaixo: number }[]; // calços entre as pranchas da pilha
  dormentes: THREE.Object3D;
  traco: Float32Array;   // segmentos do desenho de projeto, de baixo para cima
  leds: THREE.Mesh[];
  mLed: THREE.MeshStandardMaterial;
  mTeto: THREE.MeshStandardMaterial;   // forro: acende à noite (luz interna)
  mVidro: THREE.MeshStandardMaterial;
  mAgua: THREE.MeshStandardMaterial;
  agua: THREE.Mesh;
  plantio: Plantio;
  luzes: { pos: THREE.Vector3; cor: string; forca: number; alcance: number }[];
  noAO: THREE.Object3D[];
}

// ---------------------------------------------------------------- texturas desenhadas em código
function texturas() {
  const r = rng(11);
  // pedra em filete (1,6 m por repetição): fiadas horizontais de pedra escura com junta seca
  const pedra = canvasTex(512, 512, (g) => {
    g.fillStyle = '#1e2124'; g.fillRect(0, 0, 512, 512);
    let y = 0;
    while (y < 512) {
      const h = 12 + Math.floor(r() * 22);
      let x = -Math.floor(r() * 80);
      while (x < 512) {
        const w = 40 + Math.floor(r() * 130);
        const l = 46 + r() * 46, t = r() * 10;
        g.fillStyle = `rgb(${l + t},${l + t * 0.6},${l})`;
        g.fillRect(x + 1, y + 1, w - 2, h - 2);
        for (let k = 0; k < 6; k++) {                    // veios e manchas
          g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.05})`;
          g.fillRect(x + r() * w, y + r() * h, 4 + r() * 18, 1 + r() * 2);
        }
        x += w;
      }
      y += h;
    }
  });
  // concreto aparente (2,4 m): fôrma de compensado com junta e furos de ancoragem
  const concreto = canvasTex(512, 512, (g) => {
    g.fillStyle = '#cbc6bd'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      const l = 180 + r() * 50;
      g.fillStyle = `rgba(${l},${l - 3},${l - 8},0.35)`;
      g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5);
    }
    g.fillStyle = 'rgba(70,70,65,0.18)';
    for (let i = 0; i <= 2; i++) { g.fillRect(i * 256, 0, 2, 512); g.fillRect(0, i * 256, 512, 2); }
    g.fillStyle = 'rgba(60,60,55,0.35)';
    for (let x = 64; x < 512; x += 128) for (let y = 64; y < 512; y += 128) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  });
  // madeira do ripado (0,25 × 1 m): veios verticais
  const madeira = canvasTex(128, 512, (g) => {
    g.fillStyle = '#9a663e'; g.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 70; i++) {
      const x = r() * 128, l = r();
      g.fillStyle = l > 0.5 ? `rgba(70,40,20,${0.12 + r() * 0.2})` : `rgba(210,160,110,${0.1 + r() * 0.15})`;
      g.fillRect(x, 0, 1 + r() * 3, 512);
    }
  });
  // deck (2 m): réguas de 14 cm ao longo de X, com junta
  const deck = canvasTex(512, 512, (g) => {
    const rh = 512 / 14;
    for (let i = 0; i < 14; i++) {
      const l = 0.82 + r() * 0.3;
      g.fillStyle = `rgb(${Math.round(150 * l)},${Math.round(104 * l)},${Math.round(66 * l)})`;
      g.fillRect(0, i * rh, 512, rh);
      g.fillStyle = 'rgba(40,25,15,0.55)';
      g.fillRect(0, i * rh, 512, 2);
      const cut = r() * 512;
      g.fillRect(cut, i * rh, 2, rh);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,35,18,${0.06 + r() * 0.1})`; g.fillRect(r() * 512, i * rh + r() * rh, 30 + r() * 120, 1); }
    }
  });
  return { pedra, concreto, madeira, deck };
}

// ---------------------------------------------------------------- caixas com UV na escala do mundo
/** Caixa por limites (x0..x1, y0..y1, z0..z1). `tex` = metros cobertos por uma repetição da textura. */
function bx(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tex = 1) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  // ordem das faces: +x, -x, +y, -y, +z, -z (4 vértices cada)
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, (uv.getX(i) * dims[f][0]) / tex, (uv.getY(i) * dims[f][1]) / tex);
  }
  g.translate(x0 + w / 2, y0 + h / 2, z0 + d / 2);
  return g;
}

type Box = [number, number, number, number, number, number];

/** Junta geometrias por material e devolve um grupo com origem na base (para crescer a partir dela). */
class Montagem {
  private partes = new Map<THREE.Material, THREE.BufferGeometry[]>();
  traco: Box[] = [];
  add(m: THREE.Material, g: THREE.BufferGeometry) {
    const l = this.partes.get(m) ?? [];
    l.push(g.index ? g.toNonIndexed() : g);
    this.partes.set(m, l);
    return this;
  }
  box(m: THREE.Material, b: Box, tex = 1, traco = false) {
    if (traco) this.traco.push(b);
    return this.add(m, bx(...b, tex));
  }
  build(baseY: number, semSombra: Set<THREE.Material>) {
    const g = new THREE.Group();
    for (const [m, geos] of this.partes) {
      const geo = mergeGeometries(geos)!;
      geo.translate(0, -baseY, 0);
      const mesh = new THREE.Mesh(geo, m);
      mesh.castShadow = !semSombra.has(m);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    g.position.y = baseY;
    return g;
  }
}

function arestas(boxes: Box[]) {
  const out: number[] = [];
  for (const [x0, x1, y0, y1, z0, z1] of boxes.sort((a, b) => a[2] - b[2] || a[3] - b[3])) {
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    // base primeiro, depois montantes e topo: o traço sobe como uma elevação
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 5], [2, 6], [3, 7], [4, 5], [5, 6], [6, 7], [7, 4]]) out.push(...c[a], ...c[b]);
  }
  return new Float32Array(out);
}

// ---------------------------------------------------------------- a casa
export function createCasa(mats: Materiais): Casa {
  const tx = texturas();
  const group = new THREE.Group();

  const mConcreto = mats.make('#ffffff', { roughness: 0.92 }, tx.concreto);
  const mLaje = mats.make('#d6d1c8', { roughness: 0.95 });
  const mPedra = mats.make('#ffffff', { roughness: 0.95 }, tx.pedra);
  const mMadeira = mats.make('#ffffff', { roughness: 0.7 }, tx.madeira);
  const mDeck = mats.make('#ffffff', { roughness: 0.8 }, tx.deck);
  const mVidro = mats.make('#24303a', { roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.5, depthWrite: false, envMapIntensity: 1.6 });
  const mCaixilho = mats.make('#2a2e31', { roughness: 0.45, metalness: 0.5 });
  const mInterno = mats.make('#e7dfd2', { roughness: 0.9 });
  const mTeto = mats.make('#f1ebe1', { roughness: 0.9, emissive: new THREE.Color('#ffc98a'), emissiveIntensity: 0 });
  const mMarmore = mats.make('#1b1d1f', { roughness: 0.22, metalness: 0.05 });
  const mEstofado = mats.make('#b9ad9a', { roughness: 1 });
  const mAzulejo = mats.make('#6fa7b4', { roughness: 0.35, emissive: new THREE.Color('#2fb6d4'), emissiveIntensity: 0 });
  const mTerra = mats.make('#4a3a2c', { roughness: 1 });
  const mSolar = mats.make('#18222e', { roughness: 0.2, metalness: 0.6 });
  const mPiso = mats.make('#cfc9bf', { roughness: 0.85 });
  const mPalete = new THREE.MeshStandardMaterial({ color: '#c9b08a', roughness: 0.9 });
  const mBloco = new THREE.MeshStandardMaterial({ color: '#a9aaa6', roughness: 0.95 });
  const mSaco = new THREE.MeshStandardMaterial({ color: '#d8cdb4', roughness: 1 });
  const mDormente = new THREE.MeshStandardMaterial({ color: '#8f6f4b', roughness: 0.9 });
  const mLed = new THREE.MeshStandardMaterial({ color: '#e9dfcf', emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0, roughness: 0.6 });
  const mAgua = new THREE.MeshStandardMaterial({ color: '#2b7d93', roughness: 0.38, metalness: 0, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 1.4, emissive: new THREE.Color('#1aa6c4'), emissiveIntensity: 0 });
  const semSombra = new Set<THREE.Material>([mVidro, mTeto, mLed, mAgua, mTerra]);

  const pecas: Peca[] = [];
  const traco: Box[] = [];
  const noAO: THREE.Object3D[] = [];
  const peca = (mo: Montagem, baseY: number, at: number, kind: Tipo, out?: number) => {
    const obj = mo.build(baseY, semSombra);
    obj.visible = false;
    group.add(obj);
    pecas.push({ obj, at, kind, y: baseY, out });
    traco.push(...mo.traco);
    obj.traverse((o) => { if ((o as THREE.Mesh).material === mVidro) noAO.push(o); });
    return obj;
  };

  const T0 = 0.46;   // piso térreo (topo da plataforma)
  const L1 = 3.56;   // fundo da laje 1
  const P2 = 3.98;   // piso superior
  const L2 = 6.78;   // fundo da cobertura
  const TOPO = 7.2;

  // ------------------------------------------------ equipe: fundação e térreo
  // plataforma de concreto, com dois degraus na entrada
  peca(new Montagem()
    .box(mLaje, [-8, 8, 0, T0, -5.2, 5.2], 1, true)
    .box(mLaje, [1.1, 2.7, 0, 0.31, 5.2, 5.55])
    .box(mLaje, [1.1, 2.7, 0, 0.155, 5.55, 5.9]), 0, 0.42, 'drop');

  // deck de madeira com a piscina recortada
  {
    const mo = new Montagem()
      .box(mDeck, [-8, 0.6, 0, T0, 5.2, 6.0], 2)
      .box(mDeck, [-8, 0.6, 0, 0.42, 8.4, 9.0], 2)      // borda infinita: um pouco abaixo do deck
      .box(mDeck, [-8, -6.8, 0, T0, 6.0, 8.4], 2)
      .box(mDeck, [-0.4, 0.6, 0, T0, 6.0, 8.4], 2)
      .box(mAzulejo, [-6.8, -0.4, 0, 0.04, 6.0, 8.4])     // fundo
      .box(mAzulejo, [-6.8, -0.4, 0.04, T0 - 0.02, 6.0, 6.04])
      .box(mAzulejo, [-6.8, -0.4, 0.04, 0.4, 8.36, 8.4])
      .box(mAzulejo, [-6.8, -6.76, 0.04, T0 - 0.02, 6.04, 8.36])
      .box(mAzulejo, [-0.44, -0.4, 0.04, T0 - 0.02, 6.04, 8.36])
      .box(mPiso, [-6.8, -0.4, 0.3, 0.38, 8.4, 8.62]);  // calha da borda infinita
    mo.traco.push([-8, 0.6, 0, T0, 5.2, 9.0], [-6.8, -0.4, 0, T0, 6.0, 8.4]);
    peca(mo, 0, 0.445, 'drop');
  }
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), mAgua);
  agua.rotation.x = -Math.PI / 2;
  agua.position.set(-3.6, 0.41, 7.2);
  agua.renderOrder = 2;
  group.add(agua);
  noAO.push(agua);

  // muro de pedra que abraça a casa pela esquerda
  peca(new Montagem().box(mPedra, [-7.65, -7.15, T0, L1, -4.9, 4.8], 1.6, true), T0, 0.46, 'rise');

  // bloco da garagem: núcleo de concreto com ripado vertical na frente
  {
    const mo = new Montagem().box(mConcreto, [3.2, 7.6, T0, L1, -4.9, 3.95], 2.4, true);
    for (let x = 3.25; x + 0.05 <= 7.56; x += 0.11) mo.box(mMadeira, [x, x + 0.05, T0, L1, 3.95, 4.07], 1);
    peca(mo, T0, 0.49, 'rise');
  }

  // parede do fundo e o interior (escada solta, ilha de mármore, sofá)
  {
    const mo = new Montagem().box(mConcreto, [-7.15, 3.2, T0, L1, -4.9, -4.6], 2.4, true);
    const n = 16, sobe = (L1 - T0) / (n + 1);
    for (let i = 0; i < n; i++) {
      const y = T0 + (i + 1) * sobe;
      mo.box(mMadeira, [-7.15, -6.0, y - 0.06, y, -4.5 + i * 0.27, -4.5 + i * 0.27 + 0.3], 1);
    }
    mo.box(mMarmore, [-2.9, -0.3, T0, T0 + 0.92, -3.1, -2.2])
      .box(mEstofado, [-5.2, -2.4, T0, T0 + 0.42, 0.4, 1.3])
      .box(mEstofado, [-5.2, -2.4, T0, T0 + 0.8, 0.4, 0.62])
      .box(mMarmore, [-4.4, -3.2, T0, T0 + 0.36, 1.7, 2.3]);
    peca(mo, T0, 0.51, 'rise');
  }

  // fachada de vidro do térreo: caixilho escuro e porta pivotante de madeira
  {
    const mo = new Montagem();
    mo.box(mVidro, [-7.15, 1.6, T0, L1, 2.98, 3.0], 1, true);
    for (const x of [-7.15, -5.4, -3.65, -1.9, -0.15, 1.6, 3.12]) mo.box(mCaixilho, [x - 0.03, x + 0.05, T0, L1, 2.94, 3.06]);
    mo.box(mCaixilho, [-7.15, 3.2, L1 - 0.08, L1, 2.94, 3.06]).box(mCaixilho, [-7.15, 3.2, T0, T0 + 0.05, 2.94, 3.06]);
    mo.box(mMadeira, [1.7, 3.08, T0, L1 - 0.12, 2.96, 3.04], 1);
    peca(mo, T0, 0.53, 'rise');
  }

  // pilar do pórtico de concreto
  peca(new Montagem().box(mConcreto, [-9.95, -9.25, 0, 7.46, 3.05, 3.75], 2.4, true), 0, 0.55, 'rise');

  // ------------------------------------------------ montagem: lajes pré-moldadas içadas pela grua
  const pranchas: Prancha[] = [];
  const espacadores: Casa['espacadores'] = [];
  const pilha = { x: -0.5, z: -7.45, y0: 0.12, passo: 0.54 };
  const dormentes = new Montagem();
  for (const x of [-6.5, -0.5, 5.5]) dormentes.box(mDormente, [x - 0.08, x + 0.08, 0, pilha.y0, pilha.z - 1.7, pilha.z + 1.7]);
  const dorm = dormentes.build(0, semSombra);
  dorm.visible = false;
  group.add(dorm);

  const laje = (dims: [number, number, number], alvo: THREE.Vector3, ordem: number, t0: number, t1: number) => {
    const [w, h, d] = dims;
    const mesh = new THREE.Mesh(bx(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, 2.4), mConcreto);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.visible = false;
    group.add(mesh);
    // a primeira a subir fica no topo da pilha
    const camada = 5 - ordem;
    const cy = pilha.y0 + camada * pilha.passo + h / 2;
    pranchas.push({ mesh, dims, pilha: new THREE.Vector3(pilha.x, cy, pilha.z), alvo, chega: 0.27 + camada * 0.02, t0, t1 });
    traco.push([alvo.x - w / 2, alvo.x + w / 2, alvo.y - h / 2, alvo.y + h / 2, alvo.z - d / 2, alvo.z + d / 2]);
    if (camada > 0) {
      // calços sobre a prancha de baixo: existem enquanto as duas estão na pilha
      const e = new Montagem();
      for (const x of [-6.5, -0.5, 5.5]) e.box(mDormente, [x - 0.06, x + 0.06, cy - h / 2 - 0.12, cy - h / 2, pilha.z - 1.5, pilha.z + 1.5]);
      const obj = e.build(0, semSombra);
      obj.visible = false;
      group.add(obj);
      espacadores.push({ obj, acima: pranchas.length - 1, abaixo: -1 });
    }
  };
  // laje 1: 16,8 × 11 m em três painéis, de trás para a frente; cobertura: 13,4 × 9,6 m em três
  const l1 = { x0: -8.9, x1: 7.9, z0: -4.9, z1: 6.1 };
  const cb = { x0: -4.7, x1: 8.7, z0: -5.2, z1: 4.4 };
  const D = 0.024;
  for (let i = 0; i < 3; i++) {
    const d = (l1.z1 - l1.z0) / 3;
    laje([l1.x1 - l1.x0, P2 - L1, d], new THREE.Vector3((l1.x0 + l1.x1) / 2, (L1 + P2) / 2, l1.z0 + d * (i + 0.5)), i, 0.6 + i * D, 0.6 + (i + 1) * D);
  }
  for (let i = 0; i < 3; i++) {
    const d = (cb.z1 - cb.z0) / 3;
    laje([cb.x1 - cb.x0, TOPO - L2, d], new THREE.Vector3((cb.x0 + cb.x1) / 2, (L2 + TOPO) / 2, cb.z0 + d * (i + 0.5)), 3 + i, 0.7 + i * D, 0.7 + (i + 1) * D);
  }
  // cada calço fica entre a prancha `acima` e a de baixo, que é a seguinte na ordem de içamento
  for (const e of espacadores) e.abaixo = e.acima + 1;
  // na lista, a prancha 0 é a de cima; quem tem camada > 0 tem alguém abaixo (índice + 1)
  espacadores.splice(0, espacadores.length, ...espacadores.filter((e) => e.abaixo < pranchas.length));

  // forro do térreo (acende à noite), assim que a laje 1 fecha
  peca(new Montagem().box(mTeto, [-7.1, 3.15, L1 - 0.035, L1 - 0.005, -4.55, 2.95]), L1 - 0.035, 0.672, 'rise');

  // pavimento superior
  {
    const mo = new Montagem().box(mConcreto, [-4.0, 4.2, P2, L2, -4.7, -4.4], 2.4, true);
    mo.box(mEstofado, [-0.6, 1.8, P2, P2 + 0.5, -4.0, -1.8]).box(mMadeira, [-0.8, 2.0, P2, P2 + 1.1, -4.4, -4.25], 1);
    peca(mo, P2, 0.676, 'rise');
  }
  {
    const mo = new Montagem().box(mConcreto, [4.2, 7.8, P2, L2, -4.7, 3.5], 2.4, true);
    for (let x = 4.25; x + 0.05 <= 7.76; x += 0.11) mo.box(mMadeira, [x, x + 0.05, P2, L2, 3.5, 3.62], 1);
    peca(mo, P2, 0.682, 'rise');
  }
  {
    const mo = new Montagem();
    mo.box(mVidro, [-4.0, 4.2, P2, L2, 3.46, 3.48], 1, true).box(mVidro, [-4.02, -4.0, P2, L2, -4.4, 3.47], 1, true);
    for (const x of [-4.0, -1.95, 0.1, 2.15]) mo.box(mCaixilho, [x - 0.04, x + 0.04, P2, L2, 3.41, 3.53]);
    for (const z of [-2.35, -0.3, 1.75]) mo.box(mCaixilho, [-4.07, -3.95, P2, L2, z - 0.04, z + 0.04]);
    mo.box(mCaixilho, [-4.07, 4.2, L2 - 0.08, L2, 3.41, 3.53]).box(mCaixilho, [-4.07, 4.2, P2, P2 + 0.05, 3.41, 3.53]);
    mo.box(mCaixilho, [-4.07, -3.95, L2 - 0.08, L2, -4.4, 3.53]).box(mCaixilho, [-4.07, -3.95, P2, P2 + 0.05, -4.4, 3.53]);
    peca(mo, P2, 0.688, 'rise');
  }
  // jardineira na borda da laje 1 e guarda-corpo de vidro no terraço
  peca(new Montagem()
    .box(mConcreto, [-8.6, 1.2, P2, P2 + 0.55, 5.35, 6.05], 2.4, true)
    .box(mTerra, [-8.5, 1.1, P2 + 0.55, P2 + 0.56, 5.45, 5.95])
    .box(mVidro, [1.2, 7.8, P2, P2 + 1.1, 5.92, 5.95])
    .box(mCaixilho, [1.2, 7.8, P2, P2 + 0.08, 5.88, 5.99]), P2, 0.694, 'rise');

  // forro do superior
  peca(new Montagem().box(mTeto, [-3.95, 4.15, L2 - 0.035, L2 - 0.005, -4.35, 3.4]), L2 - 0.035, 0.772, 'rise');

  // viga do pórtico, casa de máquinas e placas solares sobre a cobertura
  peca(new Montagem().box(mConcreto, [-9.95, -4.7, 6.86, 7.46, 3.05, 3.75], 2.4, true), 6.86, 0.776, 'drop');
  peca(new Montagem().box(mConcreto, [-3.6, -1.2, TOPO, 8.5, -4.7, -3.2], 2.4, true), TOPO, 0.782, 'drop');
  {
    const mo = new Montagem();
    for (const z of [-2.2, 0.3]) for (let k = 0; k < 6; k++) {
      const x = 1.4 + k * 1.12;
      const g = new THREE.BoxGeometry(1.02, 0.04, 1.66);
      g.rotateX(-0.2);
      g.translate(x, TOPO + 0.42, z);
      mo.add(mSolar, g);
      mo.box(mCaixilho, [x - 0.4, x - 0.34, TOPO, TOPO + 0.3, z + 0.5, z + 0.56]).box(mCaixilho, [x + 0.34, x + 0.4, TOPO, TOPO + 0.3, z + 0.5, z + 0.56]);
    }
    peca(mo, TOPO, 0.788, 'drop');
  }

  // ------------------------------------------------ entrega: caminho de pisantes e calçada da garagem
  {
    const mo = new Montagem();
    for (let z = 6.3; z < 9.4; z += 0.7) mo.box(mPiso, [1.3, 2.5, 0, 0.05, z, z + 0.45]);
    for (let z = 4.2; z < 9.4; z += 0.66) mo.box(mPiso, [3.4, 7.4, 0, 0.05, z, z + 0.56]);
    peca(mo, 0, 0.83, 'rise');
  }

  // ------------------------------------------------ compras: paletes de material no canto do lote
  [[9.6, 3.0, 0], [11.1, 3.0, 1], [9.6, 4.6, 2], [11.1, 4.7, 0]].forEach(([x, z, tipo], i) => {
    const mo = new Montagem().box(mPalete, [x - 0.6, x + 0.6, 0, 0.14, z - 0.5, z + 0.5]);
    if (tipo === 0) mo.box(mBloco, [x - 0.55, x + 0.55, 0.14, 0.94, z - 0.45, z + 0.45]);
    else if (tipo === 1) for (let k = 0; k < 4; k++) mo.box(mSaco, [x - 0.52, x + 0.52, 0.14 + k * 0.16, 0.28 + k * 0.16, z - 0.42, z + 0.42]);
    else for (let k = 0; k < 8; k++) mo.box(mDormente, [x - 0.56, x + 0.56, 0.14 + k * 0.09, 0.22 + k * 0.09, z - 0.4 + (k % 2) * 0.1, z + 0.3 + (k % 2) * 0.1]);
    peca(mo, 0, 0.21 + i * 0.025, 'drop', 0.6);
  });

  // ------------------------------------------------ luz da casa pronta
  const leds = [
    new THREE.Mesh(bx(-8.7, 7.7, L1 - 0.05, L1 - 0.01, 5.86, 5.98), mLed),   // sob a laje 1
    new THREE.Mesh(bx(-4.5, 8.5, L2 - 0.05, L2 - 0.01, 4.22, 4.34), mLed),   // sob a cobertura
    new THREE.Mesh(bx(-9.9, -4.75, 6.81, 6.845, 3.32, 3.48), mLed),           // sob a viga do pórtico
  ];
  for (const l of leds) { l.visible = false; group.add(l); noAO.push(l); }

  const luzes = [
    { pos: new THREE.Vector3(-4.5, 2.6, -1.2), cor: '#ffc27a', forca: 26, alcance: 9 },   // salas do térreo
    { pos: new THREE.Vector3(0.5, 2.6, -1.2), cor: '#ffc27a', forca: 26, alcance: 9 },
    { pos: new THREE.Vector3(0.2, 5.9, -0.6), cor: '#ffc27a', forca: 22, alcance: 8 },    // superior
    { pos: new THREE.Vector3(-4.5, 3.2, 5.6), cor: '#ffb04a', forca: 12, alcance: 6 },    // LED lavando a fachada
    { pos: new THREE.Vector3(3.5, 3.2, 5.6), cor: '#ffb04a', forca: 12, alcance: 6 },
    { pos: new THREE.Vector3(-3.6, 0.2, 7.2), cor: '#5fd3ee', forca: 8, alcance: 4.5 },  // piscina
  ];

  // ------------------------------------------------ paisagismo (feito pelo módulo de vegetação)
  const plantio: Plantio = {
    palmeiras: [[-11.0, 6.2, 8.2], [-11.6, 2.6, 6.6], [-11.3, -3.6, 7.4], [11.3, 7.4, 7.8], [11.9, 3.0, 6.2], [9.2, -7.8, 6.6], [-6.2, -7.9, 5.8]],
    arbustos: [
      [-8.6, -3.6, 0.9], [-8.7, -1.3, 0.8], [-8.5, 1.0, 1.0], [-10.4, 4.9, 0.9], [-12.0, 0.6, 0.8],
      [8.4, 5.8, 0.8], [8.6, 8.6, 1.0], [9.9, 5.4, 1.1], [10.2, 0.8, 0.9], [3.0, 7.2, 0.45], [0.9, 7.8, 0.5],
      [-2.0, -7.4, 1.0], [3.2, -7.6, 0.9], [-9.6, -7.6, 1.0],
    ],
    canteiros: [
      { x: -3.7, z: 5.7, w: 9.4, d: 0.45, y: P2 + 0.56 },
      { x: -3.7, z: 9.22, w: 8.6, d: 0.4 },
      { x: -8.4, z: -0.2, w: 0.9, d: 9.2 },
    ],
    pendentes: [{ x: -3.7, y: P2 + 0.55, z: 6.06, w: 9.6, queda: 1.7, face: '+z' }],
    gramado: { x: 0, z: 0, w: 24.6, d: 17.6 },
  };

  return {
    group, pecas, pranchas, espacadores, dormentes: dorm, traco: arestas(traco), leds, mLed, mTeto, mVidro, mAgua, agua, plantio, luzes, noAO,
  };
}

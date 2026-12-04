// Grua de torre (tower crane) da maquete "Do projeto à chave".
//
// Na etapa "Fabricação e montagem" ela levanta e assenta as lajes da casa. É uma grua de lança
// horizontal com torre de topo (cabeça em "A") e tirantes, como as que se veem em obra: mastro
// treliçado de seção quadrada em módulos, pino de giro, cabine do operador, lança treliçada
// triangular, contralança com plataforma e blocos de contrapeso, carrinho e moitão com gancho.
//
// Desempenho: toda a geometria estática de cada grupo é mesclada num só mesh. As cores ficam nos
// vértices (grafite, concreto, branco, dourado), então um material serve para quase tudo e a grua
// inteira desenha em ~9 chamadas. O mastro é um InstancedMesh (um módulo repetido) cujo `count`
// controla a montagem. Nada é recriado em build()/set()/aim().
//
// Os materiais são próprios do módulo: a grua não passa pela transição branco → material da casa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Grua {
  group: THREE.Group;              // adicionar à cena; origem = centro da base da torre no chão (y = 0)
  hook: THREE.Object3D;            // ponto de engate da carga (parte de baixo do moitão). Use hook.getWorldPosition()
  /** monta a grua: 0 = invisível, 0–0,7 = seções do mastro aparecem de baixo para cima, 0,7–1 = lança, contralança e cabine. Também serve para desmontar (valores decrescentes). */
  build(t: number): void;
  /** posiciona: slew = giro da lança em radianos em torno do eixo Y (0 = lança apontando para +X), trolley = distância do carrinho ao mastro em metros, hookY = altura do moitão em metros no mundo. Atualiza os cabos. */
  set(state: { slew: number; trolley: number; hookY: number }): void;
  /** atalho: calcula slew e trolley para o moitão ficar sobre o ponto (x, z) do MUNDO, e aplica com a altura hookY. Considere a posição/rotação do group. */
  aim(world: THREE.Vector3, hookY: number): void;
  readonly height: number;          // altura do eixo da lança
  readonly jib: number;             // comprimento útil da lança
}

// ---------------------------------------------------------------- medidas (metros)
// Proporções de uma grua de torre média (lança de 17 m), arredondadas para leitura de maquete.
const MASTRO = 1.6;          // seção quadrada do mastro (eixo a eixo dos montantes ≈ 1,5 m)
const MONT = 0.1;            // montante (canto) do mastro
const DIAG = 0.06;           // diagonais e travessas das treliças
const MODULO = 3;            // altura alvo de cada seção do mastro
const SAPATA_Y = 0.35;       // topo da sapata de concreto (o mastro nasce aqui)
const JB = 0.7;              // banzos inferiores da lança, medidos a partir do topo do mastro
const LANCA_ALT = 1.1;       // altura da seção triangular da lança (banzo inferior → superior)
const LANCA_LARG = 0.9;      // largura entre os banzos inferiores
const RAIZ = 0.75;           // pé da lança (pinos) a partir do eixo do mastro
const CABECA = 5.0;          // topo da torre de topo (ápice dos tirantes), a partir do topo do mastro
const T_MIN = 1.7;           // carrinho mais próximo do mastro (não encosta na cabine)
const MOITAO = 0.8;          // do ponto de engate ao topo do moitão
const CARRO_Y = -0.52;       // saída dos cabos sob o carrinho, relativa aos banzos inferiores

// ---------------------------------------------------------------- cores
const C = {
  grafite: new THREE.Color('#465761'),
  grafiteEscuro: new THREE.Color('#323f46'),
  grade: new THREE.Color('#56666f'),
  concreto: new THREE.Color('#bdb7ad'),
  concreto2: new THREE.Color('#b3ada3'),
  branco: new THREE.Color('#f2efe9'),
  dourado: new THREE.Color('#f8af40'),
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const MIN_S = 1e-3;

// ---------------------------------------------------------------- lote de peças a mesclar
// Junta peças simples (caixas, barras, cilindros) já posicionadas e pintadas nos vértices.
const _up = new THREE.Vector3(0, 1, 0);
class Lote {
  private partes: THREE.BufferGeometry[] = [];

  private add(g: THREE.BufferGeometry, cor: THREE.Color) {
    g.deleteAttribute('uv');
    const n = g.getAttribute('position').count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = cor.r; c[i * 3 + 1] = cor.g; c[i * 3 + 2] = cor.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.partes.push(g); // todas as primitivas usadas são indexadas (exigência do merge)
    return this;
  }

  /** caixa w × h × d centrada em (x, y, z) */
  box(w: number, h: number, d: number, x: number, y: number, z: number, cor = C.grafite) {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), cor);
  }

  /** barra de seção quadrada s entre dois pontos (treliças, tirantes, guarda-corpos) */
  bar(a: THREE.Vector3, b: THREE.Vector3, s = DIAG, cor = C.grafite) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const g = new THREE.BoxGeometry(s, len, s);
    const q = new THREE.Quaternion().setFromUnitVectors(_up, dir.normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    return this.add(g, cor);
  }

  /** cilindro de raio r e comprimento l, com eixo em 'x' | 'y' | 'z' */
  cyl(r: number, l: number, eixo: 'x' | 'y' | 'z', x: number, y: number, z: number, cor = C.grafite, seg = 16) {
    const g = new THREE.CylinderGeometry(r, r, l, seg);
    if (eixo === 'x') g.rotateZ(Math.PI / 2);
    if (eixo === 'z') g.rotateX(Math.PI / 2);
    return this.add(g.translate(x, y, z), cor);
  }

  geo(g: THREE.BufferGeometry, cor = C.grafite) {
    return this.add(g, cor);
  }

  build() {
    const g = mergeGeometries(this.partes, false)!;
    for (const p of this.partes) p.dispose();
    this.partes = [];
    g.computeBoundingSphere();
    return g;
  }
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- peças
/** um módulo do mastro: origem no centro da base, cresce em +Y */
function moduloMastro(h: number) {
  const L = new Lote();
  const a = MASTRO / 2 - MONT / 2;           // eixo dos montantes
  const cantos: [number, number][] = [[a, a], [a, -a], [-a, -a], [-a, a]];
  for (const [x, z] of cantos) {
    L.box(MONT, h, MONT, x, h / 2, z);                        // montante
    L.box(0.17, 0.12, 0.17, x, 0.06, z, C.grafiteEscuro);     // luva de emenda (no 1º módulo, chumbador)
  }
  const yb = 0.08, ym = h / 2, yt = h - 0.08;
  for (let k = 0; k < 4; k++) {
    const [x0, z0] = cantos[k];
    const [x1, z1] = cantos[(k + 1) % 4];
    // travessas no pé e no topo do módulo (as emendas ficam com quadro duplo, como na obra)
    L.bar(v(x0, yb, z0), v(x1, yb, z1));
    L.bar(v(x0, yt, z0), v(x1, yt, z1));
    // diagonais em zigue-zague
    L.bar(v(x0, yb, z0), v(x1, ym, z1));
    L.bar(v(x1, ym, z1), v(x0, yt, z0));
  }
  // escada interna (dá escala humana à torre)
  const ex = -0.15, ez = -a + 0.28;
  L.box(0.035, h, 0.035, ex - 0.2, h / 2, ez, C.grafiteEscuro);
  L.box(0.035, h, 0.035, ex + 0.2, h / 2, ez, C.grafiteEscuro);
  for (let y = 0.25; y < h; y += 0.3) L.box(0.4, 0.025, 0.025, ex, y, ez, C.grafiteEscuro);
  return L.build();
}

/** sapata de concreto em dois degraus */
function sapata() {
  const L = new Lote();
  L.box(3.6, 0.3, 3.6, 0, 0.1, 0, C.concreto);          // enterrada 5 cm (contato com o chão)
  L.box(2.4, 0.12, 2.4, 0, SAPATA_Y - 0.06, 0, C.concreto2);
  return L.build();
}

/** cabeça giratória: coroa, mesa, torre de topo e a carroceria da cabine (sem vidros) */
function cabeca() {
  const L = new Lote();
  L.cyl(0.78, 0.24, 'y', 0, 0.12, 0, C.grafiteEscuro, 32);            // coroa de giro
  L.box(1.8, 0.4, 1.8, 0, 0.44, 0);                                    // mesa giratória
  for (const z of [-LANCA_LARG / 2, LANCA_LARG / 2]) {                 // pinos da lança e da contralança
    L.box(0.24, 0.14, 0.16, RAIZ, JB - 0.06, z, C.grafiteEscuro);
    L.box(0.24, 0.14, 0.16, -RAIZ, JB - 0.06, z * 1.22, C.grafiteEscuro);
  }

  // torre de topo: quatro pernas que convergem para o ápice
  const y0 = 0.64, y1 = CABECA;
  const pe = [v(0.7, y0, 0.55), v(0.7, y0, -0.55), v(-0.7, y0, -0.55), v(-0.7, y0, 0.55)];
  const topo = [v(0.2, y1, 0.2), v(0.2, y1, -0.2), v(-0.2, y1, -0.2), v(-0.2, y1, 0.2)];
  for (let i = 0; i < 4; i++) L.bar(pe[i], topo[i], 0.1);
  const nivel = (t: number) => pe.map((p, i) => p.clone().lerp(topo[i], t));
  const niveis = [0, 0.27, 0.62, 1].map(nivel);
  for (let n = 1; n < niveis.length; n++) {
    const A = niveis[n - 1], B = niveis[n];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      L.bar(B[i], B[j]);                                    // quadro horizontal
      L.bar(n % 2 ? A[i] : A[j], n % 2 ? B[j] : B[i]);     // diagonal alternada
    }
  }
  L.box(0.62, 0.26, 0.62, 0, y1 + 0.1, 0);                               // capitel com polias dos tirantes
  L.cyl(0.13, 0.5, 'z', 0, y1 + 0.3, 0, C.grafiteEscuro);

  // cabine do operador: lado +Z, olhando para a lança (+X)
  const cx0 = 0.1, cx1 = 1.5, cy0 = -0.15, cy1 = 1.5, cz0 = 1.0, cz1 = 2.0;
  const cx = (cx0 + cx1) / 2, cz = (cz0 + cz1) / 2;
  L.box(1.7, 0.1, 1.3, cx, cy0 - 0.06, cz, C.grafiteEscuro);            // piso / console
  L.bar(v(0.4, cy0 - 0.08, cz0 + 0.1), v(0.4, 0.44, 0.88), 0.08);         // mãos-francesas até a mesa
  L.bar(v(1.3, cy0 - 0.08, cz0 + 0.1), v(0.85, 0.44, 0.88), 0.08);
  L.box(cx1 - cx0, cy1 - cy0, cz1 - cz0, cx, (cy0 + cy1) / 2, cz, C.branco);
  L.box(cx1 - cx0 + 0.1, 0.07, cz1 - cz0 + 0.1, cx + 0.03, cy1 + 0.035, cz, C.branco); // beiral do teto
  L.box(0.22, 0.12, 0.5, cx0 + 0.25, cy1 + 0.13, cz, C.grafiteEscuro);   // ar-condicionado no teto
  return L.build();
}

/** vidros da cabine (material próprio, mais liso) */
function vidros() {
  const L = new Lote();
  const cx1 = 1.5, cz0 = 1.0, cz1 = 2.0;
  L.box(0.03, 1.05, 0.82, cx1 + 0.012, 0.85, (cz0 + cz1) / 2, C.branco);     // frente
  L.box(0.85, 0.95, 0.03, 0.95, 0.9, cz1 + 0.012, C.branco);                   // lateral externa
  L.box(0.5, 0.3, 0.03, 0.75, 0.1, cz1 + 0.012, C.branco);                     // visor baixo
  return L.build();
}

/** lança treliçada triangular: origem no eixo do mastro, cresce em +X */
function lanca(jib: number) {
  const L = new Lote();
  const x0 = RAIZ, xT = jib + 0.95;
  const n = Math.max(4, Math.round((xT - x0) / 1.25));
  const P = (xT - x0) / n;
  const zb = LANCA_LARG / 2, yt = JB + LANCA_ALT;
  // banzos inferiores (trilhos do carrinho) e banzo superior
  for (const z of [-zb, zb]) L.box(xT - x0, 0.1, 0.12, (x0 + xT) / 2, JB, z);
  const xs0 = 0.57, xs1 = x0 + (n - 0.5) * P;
  L.box(xs1 - xs0, 0.09, 0.09, (xs0 + xs1) / 2, yt, 0);
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * P, xm = xa + P / 2, xb = xa + P;
    for (const z of [-zb, zb]) {                            // faces laterais em zigue-zague (Warren)
      L.bar(v(xa, JB, z), v(xm, yt, 0));
      L.bar(v(xm, yt, 0), v(xb, JB, z));
    }
    L.bar(v(xa, JB, -zb), v(xa, JB, zb));                    // travessa do fundo
    L.bar(i % 2 ? v(xa, JB, -zb) : v(xa, JB, zb), i % 2 ? v(xb, JB, zb) : v(xb, JB, -zb), 0.045);
  }
  L.bar(v(xT, JB, -zb), v(xT, JB, zb), 0.08);              // cabeceira da ponta
  L.box(0.12, 0.2, LANCA_LARG + 0.12, xT + 0.04, JB + 0.02, 0, C.grafiteEscuro);
  for (const z of [-zb, zb]) L.bar(v(x0, JB, z), v(xs0, yt, 0), 0.08); // quadro do pé da lança

  // tirantes: do ápice da torre de topo a um ponto no meio e à ponta do banzo superior
  const ap = v(0.12, CABECA + 0.05, 0);
  const meio = x0 + (Math.round(n * 0.45) - 0.5) * P;
  L.bar(ap, v(meio, yt + 0.04, 0), 0.05, C.grafiteEscuro);
  L.bar(ap, v(xs1, yt + 0.04, 0), 0.05, C.grafiteEscuro);
  return L.build();
}

/** contralança: vigas, plataforma, guarda-corpo, guincho e blocos de contrapeso; cresce em −X */
function contralanca(cj: number) {
  const L = new Lote();
  const x0 = -RAIZ, x1 = -cj;
  const zv = 0.55, yv = JB + 0.06, topo = JB + 0.22;
  for (const z of [-zv, zv]) L.box(x0 - x1, 0.32, 0.14, (x0 + x1) / 2, yv, z);   // vigas
  const nT = Math.max(3, Math.round((x0 - x1) / 0.9));
  for (let i = 0; i <= nT; i++) L.box(0.08, 0.08, zv * 2, x0 - (i * (x0 - x1)) / nT, JB - 0.04, 0);
  // plataforma (piso em grade) até antes dos contrapesos
  const xp1 = x1 + 1.45;
  L.box(x0 - xp1, 0.03, 1.4, (x0 + xp1) / 2, topo + 0.005, 0, C.grade);
  // guarda-corpo dos dois lados
  const nP = Math.max(2, Math.round((x0 - xp1) / 1.1));
  for (const z of [-0.7, 0.7]) {
    for (let i = 0; i <= nP; i++) {
      const x = x0 - (i * (x0 - xp1)) / nP;
      L.box(0.035, 1.0, 0.035, x, topo + 0.5, z);
    }
    L.box(x0 - xp1, 0.035, 0.035, (x0 + xp1) / 2, topo + 1.0, z);
    L.box(x0 - xp1, 0.03, 0.03, (x0 + xp1) / 2, topo + 0.52, z);
  }
  // guincho de elevação (tambor + motor) e quadro elétrico
  const xg = -2.0;
  L.box(0.9, 0.12, 1.0, xg, topo + 0.07, 0, C.grafiteEscuro);
  L.cyl(0.27, 0.72, 'z', xg, topo + 0.42, 0, C.grafiteEscuro, 20);
  L.cyl(0.18, 0.36, 'z', xg, topo + 0.42, 0.5, C.grafite, 16);
  L.box(0.5, 0.45, 0.4, xg + 0.62, topo + 0.3, -0.25, C.grafite);
  L.box(0.42, 0.95, 0.5, -1.15, topo + 0.49, -0.3, C.branco);            // quadro elétrico
  // contrapesos: blocos de concreto pendurados no fim da contralança
  const nB = 4, esp = 0.3, folga = 0.035;
  for (let i = 0; i < nB; i++) {
    const x = x1 + 0.17 + i * (esp + folga);
    L.box(esp, 2.2, 1.7, x, JB - 0.45, 0, i % 2 ? C.concreto2 : C.concreto);
  }
  L.box(0.12, 0.3, 1.36, x1 - 0.02, yv, 0);                              // travessa de fundo
  // tirantes da contralança
  for (const z of [-0.5, 0.5]) L.bar(v(-0.12, CABECA + 0.05, z * 0.3), v(xp1 - 0.1, topo + 0.03, z), 0.05, C.grafiteEscuro);
  return L.build();
}

/** carrinho: origem sob o eixo da lança, na altura dos banzos inferiores */
function carrinho() {
  const L = new Lote();
  for (const z of [-0.6, 0.6]) L.box(0.95, 0.6, 0.05, 0, -0.1, z);            // chapas laterais
  for (const x of [-0.3, 0.3]) for (const z of [-0.45, 0.45]) L.cyl(0.075, 0.06, 'z', x, 0.13, z, C.grafiteEscuro, 12);
  L.box(0.95, 0.08, 1.25, 0, -0.38, 0);                                      // travessa de baixo
  for (const x of [-0.17, 0.17]) L.cyl(0.14, 0.07, 'z', x, -0.44, 0, C.grafiteEscuro, 16); // polias
  return L.build();
}

/** moitão com gancho: origem no ponto de engate (fundo interno do gancho) */
function moitao() {
  const L = new Lote();
  const R = 0.1, tubo = 0.03, cy = R - tubo;
  const gancho = new THREE.TorusGeometry(R, tubo, 8, 18, (5 / 3) * Math.PI);
  gancho.rotateZ((150 / 180) * Math.PI);                                     // abertura em cima, à esquerda
  L.geo(gancho.translate(0, cy, 0), C.grafiteEscuro);
  L.cyl(0.032, 0.2, 'y', 0, cy + R + 0.08, 0, C.grafiteEscuro, 10);           // haste
  L.cyl(0.21, 0.3, 'z', 0, 0.52, 0, C.grafite, 20);                          // corpo arredondado
  L.box(0.42, 0.28, 0.3, 0, 0.66, 0);                                        // corpo
  L.box(0.445, 0.075, 0.325, 0, 0.68, 0, C.dourado);                         // faixa dourada
  L.cyl(0.05, 0.34, 'z', 0, 0.52, 0, C.grafiteEscuro, 10);                   // eixo das polias
  return L.build();
}

// ---------------------------------------------------------------- a grua
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const TAU = Math.PI * 2;

export function createGrua(opts: { height?: number; jib?: number; counterJib?: number } = {}): Grua {
  const height = opts.height ?? 13.5;
  const jib = opts.jib ?? 17;
  const counterJib = opts.counterJib ?? 5.5;

  // altura do topo do mastro: o eixo da lança fica no meio da seção triangular
  const yTopo = height - JB - LANCA_ALT / 2;
  const nMod = Math.max(2, Math.round((yTopo - SAPATA_Y) / MODULO));
  const hMod = (yTopo - SAPATA_Y) / nMod;

  // materiais (cor nos vértices: um material para o aço, o concreto, o branco e o dourado)
  const mPintura = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.12 });
  const mVidro = new THREE.MeshStandardMaterial({ color: '#33434d', roughness: 0.14, metalness: 0.08 });
  const mCabo = new THREE.LineBasicMaterial({ color: '#2a3439' });

  const malha = (g: THREE.BufferGeometry, m: THREE.Material, sombra = true) => {
    const me = new THREE.Mesh(g, m);
    me.castShadow = sombra;
    me.receiveShadow = true;
    return me;
  };

  const group = new THREE.Group();
  group.name = 'grua';

  // base e mastro (fixos)
  const base = malha(sapata(), mPintura);
  group.add(base);
  const mastro = new THREE.InstancedMesh(moduloMastro(hMod), mPintura, nMod);
  mastro.castShadow = mastro.receiveShadow = true;
  for (let i = 0; i < nMod; i++) mastro.setMatrixAt(i, _m.makeTranslation(0, SAPATA_Y + i * hMod, 0));
  mastro.computeBoundingSphere(); // com todos os módulos: a esfera vale para qualquer `count` menor
  group.add(mastro);

  // parte giratória: tudo acima da coroa
  const giro = new THREE.Group();
  giro.position.y = yTopo;
  group.add(giro);

  const topo = new THREE.Group();                 // mesa, torre de topo e cabine (sobem juntas)
  topo.add(malha(cabeca(), mPintura), malha(vidros(), mVidro, false));
  giro.add(topo);

  const gLanca = new THREE.Group();               // escala em X a partir do pino
  gLanca.add(malha(lanca(jib), mPintura));
  giro.add(gLanca);

  const gContra = new THREE.Group();
  gContra.add(malha(contralanca(counterJib), mPintura));
  giro.add(gContra);

  const gCarro = new THREE.Group();
  gCarro.position.y = JB;
  gCarro.add(malha(carrinho(), mPintura));
  giro.add(gCarro);

  const gMoitao = new THREE.Group();
  gMoitao.add(malha(moitao(), mPintura));
  const hook = new THREE.Object3D();              // ponto de engate = origem do moitão
  hook.name = 'gancho';
  gMoitao.add(hook);
  giro.add(gMoitao);

  // cabos de aço: 4 pernadas do carrinho ao moitão (posições atualizadas no lugar)
  const OFS: [number, number][] = [[-0.09, -0.04], [-0.09, 0.04], [0.09, -0.04], [0.09, 0.04]];
  const cabosPos = new Float32Array(OFS.length * 2 * 3);
  const cabosAttr = new THREE.BufferAttribute(cabosPos, 3);
  cabosAttr.setUsage(THREE.DynamicDrawUsage);
  const cabosGeo = new THREE.BufferGeometry();
  cabosGeo.setAttribute('position', cabosAttr);
  const cabos = new THREE.LineSegments(cabosGeo, mCabo);
  cabos.frustumCulled = false;                    // a caixa muda a cada quadro
  giro.add(cabos);

  // ---------------------------------------------------------------- estado
  const st = { slew: 0, trolley: jib * 0.6, hookY: height * 0.45 };
  let sLanca = 1;          // montagem da lança (0–1)
  let ultimoMastro = -1;   // cache da montagem do mastro

  const aplicar = () => {
    giro.rotation.y = st.slew;

    // carrinho: dentro do curso e, durante a montagem, dentro da lança já visível
    let x = clamp(st.trolley, T_MIN, jib);
    if (sLanca < 1) x = Math.min(x, Math.max(T_MIN, (jib + 0.95) * sLanca - 0.6));
    gCarro.position.x = x;

    // altura do mundo → altura no referencial do giro (considera posição e escala do group)
    group.updateWorldMatrix(true, false);
    const e = group.matrixWorld.elements;
    const sy = Math.hypot(e[4], e[5], e[6]) || 1;
    const yLocal = (st.hookY - e[13]) / sy;
    const yMax = JB + CARRO_Y - MOITAO - 0.3;     // não encosta no carrinho
    const yG = clamp(yLocal - yTopo, -yTopo, yMax);
    gMoitao.position.set(x, yG, 0);

    // cabos
    const yA = JB + CARRO_Y, yB = yG + MOITAO - 0.02;
    for (let i = 0; i < OFS.length; i++) {
      const o = i * 6, dx = OFS[i][0], dz = OFS[i][1];
      cabosPos[o] = x + dx; cabosPos[o + 1] = yA; cabosPos[o + 2] = dz;
      cabosPos[o + 3] = x + dx * 0.9; cabosPos[o + 4] = yB; cabosPos[o + 5] = dz;
    }
    cabosAttr.needsUpdate = true;
  };

  const build = (t: number) => {
    t = clamp(t);

    // sapata
    const b = ease(span(t, 0, 0.05));
    base.visible = b > 0;
    base.scale.y = Math.max(MIN_S, b);

    // mastro: módulos de baixo para cima; o módulo da vez cresce em Y
    const m = span(t, 0.04, 0.7) * nMod;
    if (m !== ultimoMastro) {
      ultimoMastro = m;
      const cheios = Math.floor(m);
      const frac = m - cheios;
      const n = Math.min(nMod, cheios + (frac > 1e-3 ? 1 : 0));
      for (let i = 0; i < n; i++) {
        const s = i < cheios ? 1 : Math.max(MIN_S, ease(frac));
        _m.makeScale(1, s, 1).setPosition(0, SAPATA_Y + i * hMod, 0);
        mastro.setMatrixAt(i, _m);
      }
      mastro.count = n;
      mastro.visible = n > 0;
      mastro.instanceMatrix.needsUpdate = true;
    }

    // topo (mesa, torre de topo, cabine), contralança e lança
    const h = ease(span(t, 0.7, 0.79));
    const c = ease(span(t, 0.77, 0.9));
    sLanca = ease(span(t, 0.8, 1));
    giro.visible = h > 0;
    topo.scale.y = Math.max(MIN_S, h);
    gContra.visible = c > 0;
    gContra.scale.x = Math.max(MIN_S, c);
    gLanca.visible = sLanca > 0;
    gLanca.scale.x = Math.max(MIN_S, sLanca);
    gCarro.visible = gMoitao.visible = cabos.visible = sLanca > 0.25;
    aplicar();
  };

  const set = (s: { slew: number; trolley: number; hookY: number }) => {
    st.slew = s.slew;
    st.trolley = s.trolley;
    st.hookY = s.hookY;
    aplicar();
  };

  const aim = (world: THREE.Vector3, hookY: number) => {
    group.updateWorldMatrix(true, false);
    group.worldToLocal(_v.copy(world));
    let a = Math.atan2(-_v.z, _v.x);              // rotação em Y que leva +X até o ponto
    a += Math.round((st.slew - a) / TAU) * TAU;   // menor caminho a partir do giro atual (sem saltos de 2π)
    st.slew = a;
    st.trolley = Math.hypot(_v.x, _v.z);
    st.hookY = hookY;
    aplicar();
  };

  build(1);

  return { group, hook, build, set, aim, height, jib };
}

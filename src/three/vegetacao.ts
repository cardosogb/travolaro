// Vegetação da maquete: palmeiras, touceiras tropicais, canteiros, plantas pendentes e gramado.
//
// Tudo nasce no branco de maquete (pelo sistema de `Materiais`) e fica verde na entrega. Cada tipo
// de peça é um único InstancedMesh (tronco, fronde, folha larga, lâmina, cortina pendente, bola de
// arbusto) e o gramado é um plano: 7 draw calls na passada principal, 13 contando a sombra.
//
// - O crescimento (`grow`) só recompõe matrizes de instância a partir de dados pré-calculados, sem
//   alocar nada por quadro. Cada planta tem o seu atraso; as folhas brotam do chão e se abrem.
// - O vento (`wind`) é um uniform de tempo usado por um patch `onBeforeCompile` no material; o mesmo
//   patch vai no `customDepthMaterial`, para a sombra acompanhar o movimento das folhas.
// - Variação de tom: cor por vértice e por instância guardam a *razão* entre o verde desejado e a cor
//   final do material. Enquanto a maquete é branca, o shader usa só a luminância dessa razão (o
//   branco ganha volume, sem tingir de verde); na entrega a razão inteira aparece.
import * as THREE from 'three';
import type { Materiais } from './materiais';
import { BRANCO, rng, canvasTex } from './materiais';

export interface Vegetacao {
  group: THREE.Group;
  /** 0 = nada; cresce com escalonamento (cada planta com seu atraso, a partir do chão, sem quique); 1 = tudo pronto. Deve ser chamável a cada frame com t crescente ou decrescente. */
  grow(t: number): void;
  /** tempo em segundos, para vento suave nas folhas (pode ser desligado passando sempre o mesmo valor). */
  wind(time: number): void;
}
export interface Plantio {
  palmeiras?: Array<[x: number, z: number, altura: number]>;          // palmeiras imperiais/areca, 4–9 m
  arbustos?: Array<[x: number, z: number, raio: number]>;            // touceiras tropicais, raio 0,4–1,2 m
  canteiros?: Array<{ x: number; z: number; w: number; d: number; y?: number }>; // retângulo preenchido de folhagem baixa
  pendentes?: Array<{ x: number; y: number; z: number; w: number; queda: number; face?: '+z' | '-z' | '+x' | '-x' }>; // plantas que caem da borda de uma jardineira/laje (y = altura da borda, queda = comprimento em m)
  gramado?: { x: number; z: number; w: number; d: number };           // retângulo de grama (opcional; pode ser um plano com textura de canvas)
}

// ---------------------------------------------------------------- paleta (cores finais da entrega)
const VERDES = ['#4f6b3a', '#5f7d45', '#6e8b4e', '#3f5a30'];
const COR_FOLHA = '#5f7d45';    // cor final dos materiais de folhagem; as instâncias variam em torno dela
const COR_LAMINA = '#6e8b4e';
const COR_PENDENTE = '#4f6b3a';
const COR_BOLA = '#4f6b3a';
const COR_TRONCO = '#8c7b66';
const COR_PALMITO = '#6f7f4a';  // a "coroa" verde do tronco das palmeiras (palmito)
const COR_GRAMA = '#6a8a4a';

// ---------------------------------------------------------------- medidas (metros)
const COROA_H = 0.965;          // altura relativa (0–1) do tronco em que as frondes nascem
const TRONCO_R = 0.15;          // raio do tronco na base, antes da escala radial de cada palmeira

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** curva de crescimento: começa e termina devagar, nunca passa do alvo (sem quique) */
const suave = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- construtor de malhas
// Grades (linhas × colunas de pontos) com cor por vértice, juntadas numa só BufferGeometry.
type P3 = [number, number, number];
class Malha {
  pos: number[] = [];
  cor: number[] = [];
  idx: number[] = [];
  /** linhas[i][j] = ponto; cor(i, j) = razão de cor; fechar = a última coluna liga na primeira (tubos) */
  grade(linhas: P3[][], cor: (i: number, j: number) => P3, fechar = false) {
    const n = linhas.length, m = linhas[0].length, base = this.pos.length / 3;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        this.pos.push(...linhas[i][j]);
        this.cor.push(...cor(i, j));
      }
    const mc = fechar ? m : m - 1;
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < mc; j++) {
        const a = base + i * m + j, b = base + i * m + ((j + 1) % m);
        const c = base + (i + 1) * m + j, d = base + (i + 1) * m + ((j + 1) % m);
        this.idx.push(a, c, b, b, c, d);
      }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.cor, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

/** razão (em espaço linear) entre uma cor e a cor final do material: vira cor de vértice/instância */
const razao = (alvo: THREE.ColorRepresentation, base: THREE.ColorRepresentation, k = 1): P3 => {
  const a = new THREE.Color(alvo), b = new THREE.Color(base);
  return [(a.r / b.r) * k, (a.g / b.g) * k, (a.b / b.b) * k];
};
const cinza = (k: number): P3 => [k, k, k];
const mistura = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const vezes = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];

/** caminho de uma nervura no plano XY: começa em +X e vai arqueando para baixo (ângulo -curva·u^exp) */
function nervura(n: number, curva: number, exp: number) {
  const pts: P3[] = [], tan: P3[] = [], nor: P3[] = [];
  let x = 0, y = 0;
  const ds = 1 / n;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = -curva * Math.pow(u, exp);
    pts.push([x, y, 0]);
    tan.push([Math.cos(a), Math.sin(a), 0]);
    nor.push([-Math.sin(a), Math.cos(a), 0]); // "para cima" da folha
    x += Math.cos(a) * ds;
    y += Math.sin(a) * ds;
  }
  return { pts, tan, nor };
}
const soma = (...vs: Array<[P3, number]>): P3 => {
  const r: P3 = [0, 0, 0];
  for (const [v, k] of vs) { r[0] += v[0] * k; r[1] += v[1] * k; r[2] += v[2] * k; }
  return r;
};
const norm = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cruz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------------------------------------------------------------- geometrias
/** Tronco de palmeira em altura unitária (escala Y = altura): anéis sutis, base alargada, palmito
 *  verde no alto e a folha-lança fechada no topo. Levemente curvo (curva em metros, não escala). */
function geoTronco() {
  const S = 12, ANEIS = 26, TOPO_ANEIS = 0.86;
  const linhas: Array<[h: number, r: number, cor: P3]> = [];
  const raio = (h: number) => TRONCO_R * (1 - 0.32 * h) * (1 + 0.6 * Math.exp(-Math.max(h, 0) * 40));
  const palmito = razao(COR_PALMITO, COR_TRONCO), lanca = razao('#86a05a', COR_TRONCO);
  linhas.push([-0.03, raio(0) * 1.02, cinza(0.8)]);
  const passo = TOPO_ANEIS / ANEIS;
  for (let k = 0; k < ANEIS; k++) {
    const h0 = k * passo;
    // cicatriz do anel: um sulco fino e mais escuro, depois o tronco liso
    linhas.push([h0, raio(h0) * 0.972, cinza(0.88)]);
    linhas.push([h0 + passo * 0.14, raio(h0 + passo * 0.14) * 0.997, cinza(0.96)]);
    linhas.push([h0 + passo * 0.45, raio(h0 + passo * 0.45), cinza(1.02 - 0.08 * Math.exp(-h0 * 8))]);
    linhas.push([h0 + passo * 0.8, raio(h0 + passo * 0.8), cinza(1.0)]);
  }
  // palmito (crownshaft) liso e um pouco mais grosso, que vira a lança fechada no alto
  const rt = raio(TOPO_ANEIS);
  const topo: Array<[number, number, P3]> = [
    [0.862, rt * 1.0, cinza(0.9)], [0.876, rt * 1.12, palmito], [0.9, rt * 1.18, palmito],
    [0.935, rt * 1.16, vezes(palmito, 1.04)], [0.958, rt * 1.08, palmito], [0.972, rt * 0.86, vezes(palmito, 0.9)],
    [0.984, rt * 0.45, vezes(lanca, 0.9)], [0.995, rt * 0.24, lanca], [1.03, rt * 0.17, lanca],
    [1.07, rt * 0.08, vezes(lanca, 1.05)], [1.1, 0.0, lanca],
  ];
  linhas.push(...topo);
  const curva = (h: number): [number, number] => [0.16 * h * h + 0.025 * Math.sin(h * 5), 0.02 * Math.sin(h * 3.3 + 1)];
  const m = new Malha();
  const grade: P3[][] = linhas.map(([h, r]) => {
    const [cx, cz] = curva(Math.min(h, 1));
    const ring: P3[] = [];
    for (let j = 0; j < S; j++) {
      const a = (j / S) * Math.PI * 2;
      ring.push([cx + Math.cos(a) * r, h, cz + Math.sin(a) * r]);
    }
    return ring;
  });
  m.grade(grade, (i) => linhas[i][2], true);
  const [tx, tz] = curva(COROA_H);
  return { geo: m.build(), topo: new THREE.Vector3(tx, COROA_H, tz) };
}

/** Fronde (folha de palmeira) de comprimento unitário ao longo de +X: ráquis arqueada e folíolos em V. */
function geoFronde() {
  const N = 26, PARES = 30;
  const { pts, tan, nor } = nervura(N, 1.0, 1.45);
  const m = new Malha();
  const at = (u: number) => {
    const f = u * N, i = Math.min(N - 1, Math.floor(f)), k = f - i;
    return { p: mistura(pts[i], pts[i + 1], k), t: norm(mistura(tan[i], tan[i + 1], k)), n: norm(mistura(nor[i], nor[i + 1], k)) };
  };
  // ráquis: prisma de 4 faces que afina até a ponta (a base, o pecíolo, é mais clara)
  const raq: P3[][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, r = 0.014 * (1 - 0.8 * u), ring: P3[] = [];
    const lado: P3 = [0, 0, 1];
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * Math.PI * 2 + Math.PI / 4;
      ring.push(soma([pts[i], 1], [nor[i], Math.cos(a) * r], [lado, Math.sin(a) * r]));
    }
    raq.push(ring);
  }
  const corRaq = razao('#8f9358', COR_FOLHA);
  m.grade(raq, (i) => vezes(corRaq, 0.85 + 0.15 * (i / N)), true);
  // folíolos: pares de fitas estreitas, apontando para a ponta, levantados em V e caindo na ponta
  for (let k = 0; k < PARES; k++) {
    const u = 0.17 + (k / (PARES - 1)) * 0.8;
    const { p, t, n } = at(u);
    const v01 = (u - 0.15) / 0.85;
    const comp = 0.3 * Math.pow(Math.sin(Math.PI * clamp01(v01 * 0.92 + 0.06)), 0.55) * (1 - 0.25 * v01) + 0.03;
    for (const s of [-1, 1]) {
      const lado: P3 = [0, 0, s];
      const fw = 0.62, up = 0.42 - 0.2 * v01; // ângulo para a frente e elevação do V
      let d = norm(soma([lado, Math.cos(fw)], [t, Math.sin(fw)]));
      d = norm(soma([d, Math.cos(up)], [n, Math.sin(up)]));
      const e = norm(cruz(d, n)); // largura do folíolo
      const linhas: P3[][] = [];
      const R = 4;
      for (let j = 0; j < R; j++) {
        const v = j / (R - 1);
        const larg = 0.021 * (v < 0.2 ? 0.45 + 2.75 * v : (1 - v) / 0.8 + 0.02) * (0.85 + 0.3 * (1 - v01));
        const c = soma([p, 1], [d, comp * v], [n, -0.4 * comp * v * v]);
        // canaleta: bordas um pouco acima da nervura do folíolo
        linhas.push([soma([c, 1], [e, -larg], [n, larg * 0.35]), c, soma([c, 1], [e, larg], [n, larg * 0.35])]);
      }
      const tom = 0.82 + 0.25 * Math.sin(k * 1.7 + s) * 0.3;
      m.grade(linhas, (i) => cinza((0.8 + 0.28 * (i / (R - 1))) * tom * (0.92 + 0.1 * v01)));
    }
  }
  return m.build();
}

/** Folha larga tropical (filodendro/helicônia) de comprimento unitário: pecíolo + lâmina com nervura. */
function geoFolhaLarga() {
  const N = 12;
  const { pts, nor } = nervura(N, 1.0, 1.6);
  const m = new Malha();
  const INI = 5; // a lâmina começa em u = 5/12 (o resto é pecíolo)
  // pecíolo: prisma triangular fino (só 3 anéis: é quase reto)
  const pec: P3[][] = [];
  for (const i of [0, 2, INI]) {
    const r = 0.016 * (1 - 0.3 * (i / INI)), ring: P3[] = [];
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2;
      ring.push(soma([pts[i], 1], [nor[i], Math.cos(a) * r], [[0, 0, 1], Math.sin(a) * r]));
    }
    pec.push(ring);
  }
  const corPec = razao('#7d8a4c', COR_FOLHA);
  m.grade(pec, (i) => vezes(corPec, 0.7 + 0.12 * i), true);
  // lâmina: 5 colunas (borda, meio, nervura, meio, borda); metades caindo levemente para fora
  const lam: P3[][] = [];
  const cols = [-1, -0.5, 0, 0.5, 1];
  for (let i = INI; i <= N; i++) {
    const v = (i - INI) / (N - INI);
    const larg = 0.19 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)), 0.75) * (1 - 0.25 * v) + 0.004;
    lam.push(cols.map((s): P3 => soma([pts[i], 1], [[0, 0, 1], s * larg], [nor[i], -0.28 * larg * s * s + 0.01 * (1 - Math.abs(s))])));
  }
  m.grade(lam, (i, j) => {
    const v = i / (N - INI);
    const k = (0.66 + 0.38 * v) * (j === 2 ? 1.12 : 1);
    return cinza(k);
  });
  return m.build();
}

/** Lâmina estreita (moreia, liríope, bromélia) de comprimento unitário, arqueando. */
function geoLamina() {
  const N = 6;
  const { pts, nor } = nervura(N, 1.35, 1.5);
  const m = new Malha();
  const lin: P3[][] = [];
  for (let i = 0; i <= N; i++) {
    const v = i / N, larg = 0.042 * (v < 0.15 ? 0.6 + 2.6 * v : (1 - v) / 0.85 + 0.02);
    lin.push([
      soma([pts[i], 1], [[0, 0, 1], -larg], [nor[i], larg * 0.5]),
      pts[i],
      soma([pts[i], 1], [[0, 0, 1], larg], [nor[i], larg * 0.5]),
    ]);
  }
  m.grade(lin, (i) => cinza(0.6 + 0.48 * (i / N)));
  return m.build();
}

/** Ramo pendente de comprimento unitário ao longo de -Y, de frente para +Z: passa pela borda e cai. */
function geoPendente(rand: () => number) {
  const m = new Malha();
  const caminho = (v: number): P3 => [0.018 * Math.sin(v * 9 + 0.5), -v, 0.045 * (1 - Math.exp(-v * 14)) + 0.025 * v];
  // haste: fita fina de frente para fora
  const haste: P3[][] = [];
  for (let i = 0; i <= 8; i++) {
    const c = caminho(i / 8);
    haste.push([soma([c, 1], [[1, 0, 0], -0.004]), soma([c, 1], [[1, 0, 0], 0.004])]);
  }
  m.grade(haste, () => cinza(0.7));
  // folhinhas alternadas: losango dobrado na nervura (5 vértices, 4 triângulos), voltadas para fora
  const F = 30;
  for (let k = 0; k < F; k++) {
    const v = 0.015 + (k / (F - 1)) * 0.97;
    const c = caminho(v), s = k % 2 ? 1 : -1;
    const tam = 0.078 * (1 - 0.4 * v) * (0.8 + 0.4 * rand());
    const ang = s * (0.75 + 0.5 * rand());                         // abre para o lado
    const d = norm([Math.sin(ang) * 0.9, -0.5, 0.45 + 0.35 * rand()]); // direção da folha
    const e = norm(cruz(d, [0, 0, 1]));
    const pt = (a: number, b: number, up = 0): P3 => soma([c, 1], [d, a * tam], [e, b * tam], [[0, 0, 1], up * tam]);
    const b0 = m.pos.length / 3;
    const vs = [pt(0, 0), pt(0.42, -0.36, 0.1), pt(0.45, 0, -0.04), pt(0.42, 0.36, 0.1), pt(1, 0)];
    const ks = [0.72, 0.95, 1.0, 0.95, 1.08].map((k2) => k2 * (1.05 - 0.22 * v));
    vs.forEach((p, i) => { m.pos.push(...p); m.cor.push(ks[i], ks[i], ks[i]); });
    m.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3, b0 + 1, b0 + 4, b0 + 2, b0 + 2, b0 + 4, b0 + 3);
  }
  return m.build();
}

/** Bola de arbusto (buxinho), como as esponjas das maquetes: icosaedro deformado por ruído, base achatada. */
function geoBola(rand: () => number) {
  const g = new THREE.IcosahedronGeometry(1, 6);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  // ruído de valor 3D simples, com semente
  const tab = new Float32Array(512);
  for (let i = 0; i < 512; i++) tab[i] = rand();
  const h = (x: number, y: number, z: number) => tab[((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 511];
  const ruido = (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const fx = x - xi, fy = y - yi, fz = z - zi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
    const l = (a: number, b: number, t: number) => a + (b - a) * t;
    return l(
      l(l(h(xi, yi, zi), h(xi + 1, yi, zi), sx), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), sx), sy),
      l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), sx), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), sx), sy), sz);
  };
  const v = new THREE.Vector3();
  const cores: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = ruido(v.x * 2.6 + 10, v.y * 2.6 + 10, v.z * 2.6 + 10);
    const n2 = ruido(v.x * 7 + 30, v.y * 7 + 30, v.z * 7 + 30);
    v.multiplyScalar(0.86 + 0.16 * n1 + 0.07 * n2);
    v.y = Math.max(v.y, -0.5);
    v.y += 0.47;  // base apoiada no chão (afundada uns centímetros)
    pos.setXYZ(i, v.x, v.y, v.z);
    const k = 0.72 + 0.32 * clamp01(v.y / 1.3) + 0.1 * (n2 - 0.5);
    cores.push(k, k, k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- shader: vento + tom de maquete
type Uni = { value: number };
const VENTO: Record<string, string> = {
  // fronde: a ponta balança mais que a base (que fica presa ao palmito); folíolos tremulam
  fronde: `
    float w = smoothstep(0.08, 1.0, position.x); w *= w;
    transformed.y += (sin(uTime * 1.25 + ph) * 0.045 + sin(uTime * 2.9 + ph * 1.7 + position.x * 4.0) * 0.014) * w;
    transformed.z += sin(uTime * 0.9 + ph * 0.8) * 0.03 * w;
    transformed.y += sin(uTime * 5.3 + ph * 3.1 + position.x * 17.0 + position.z * 23.0) * 0.009 * smoothstep(0.03, 0.14, abs(position.z)) * w;`,
  // folhas baixas: base parada no chão, ponta balançando
  folha: `
    float w = position.x * position.x;
    transformed.y += (sin(uTime * 1.7 + ph) * 0.045 + sin(uTime * 4.3 + ph * 2.0 + position.x * 6.0) * 0.012) * w;
    transformed.z += cos(uTime * 1.3 + ph) * 0.035 * w;`,
  // ramos pendentes: quanto mais baixo, mais balança; a onda corre ao longo da borda
  pendente: `
    float v = clamp(-position.y, 0.0, 1.0); float w = v * sqrt(v);
    transformed.x += sin(uTime * 0.9 + ph + v * 2.5) * 0.04 * w;
    transformed.z += (sin(uTime * 1.3 + ph * 1.3) * 0.5 + 0.5) * 0.035 * w;`,
};
const FASE = `
    float ph = 0.0;
    #ifdef USE_INSTANCING
      ph = dot(instanceMatrix[3].xz, vec2(0.37, 0.23)) + instanceMatrix[0].z * 2.3 + instanceMatrix[2].x * 1.7;
    #endif`;

/** Aplica no material: vento (opcional) e a leitura da cor de vértice/instância como tom de maquete
 *  enquanto o material está branco. Devolve o material de profundidade com o mesmo vento (sombra). */
function remendo(m: THREE.MeshStandardMaterial, chave: string, final: THREE.ColorRepresentation, uTime: Uni, vento?: string) {
  const uBranco = { value: BRANCO.clone() }, uFinal = { value: new THREE.Color(final) };
  const vert = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    if (!vento) return;
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{' + FASE + VENTO[vento] + '\n}');
  };
  // O patch é reaplicado em toda recompilação; se o Materiais já tiver posto um patch (materiais com
  // textura), ele roda antes. A chave própria impede que o three reaproveite o programa de outro
  // material com patch diferente.
  const anterior = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    anterior.call(m, sh, r);
    vert(sh);
    sh.uniforms.uBranco = uBranco;
    sh.uniforms.uFinal = uFinal;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBranco;\nuniform vec3 uFinal;')
      .replace('#include <color_fragment>', `
        #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
          vec3 dF = uFinal - uBranco;
          float tMat = clamp(dot(diffuse - uBranco, dF) / max(dot(dF, dF), 1e-6), 0.0, 1.0);
          vec3 vc = vColor.rgb;
          float lum = dot(vc, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb *= mix(vec3(mix(1.0, lum, 0.5)), vc, tMat);
        #endif`);
  };
  m.customProgramCacheKey = () => 'tav-veg-' + chave;
  if (!vento) return undefined;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = vert;
  depth.customProgramCacheKey = () => 'tav-veg-depth-' + chave;
  return depth;
}

// ---------------------------------------------------------------- instâncias
const _e = new THREE.Euler(0, 0, 0, 'YZX');
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _r = new THREE.Matrix4();
const _sh = new THREE.Matrix4();
const _v = new THREE.Vector3();
const MIN = 1e-4;

/** matriz = T(x,y,z) · Ry(guinada) · Rz(elevação) · Rx(giro) · S */
function poe(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, sx: number, sy: number, sz: number) {
  _e.set(roll, yaw, pitch, 'YZX');
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  _s.set(Math.max(sx, MIN), Math.max(sy, MIN), Math.max(sz, MIN));
  _m.compose(_p, _q, _s);
  mesh.setMatrixAt(i, _m);
}

/** Folha que brota da base: abre de quase vertical (p0) até a elevação final (p1). */
type Folha = { x: number; y: number; z: number; yaw: number; p0: number; p1: number; roll: number; s: number; sz: number; ini: number; dur: number };

function instancias(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, depth?: THREE.Material, sombra = true) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  mesh.count = n;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = sombra;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // as matrizes mudam no crescimento: a esfera de recorte ficaria velha
  if (depth) mesh.customDepthMaterial = depth;
  return mesh;
}

// ---------------------------------------------------------------- vegetação
export function createVegetacao(mats: Materiais, plantio: Plantio, seed = 7): Vegetacao {
  const rand = rng(seed);
  const entre = (a: number, b: number) => a + (b - a) * rand();
  const group = new THREE.Group();
  group.name = 'vegetacao';
  const uTime: Uni = { value: 0 };

  // cor por instância: um dos verdes da paleta, com pequena variação de luz, como razão da cor base
  const tomVerde = (base: string, prefer?: number) => {
    const alvo = VERDES[prefer ?? Math.floor(rand() * VERDES.length)];
    const r = razao(alvo, base, 0.92 + rand() * 0.16);
    return new THREE.Color(r[0], r[1], r[2]);
  };

  const folhasLargas: Folha[] = [], laminas: Folha[] = [];
  const corLarga: THREE.Color[] = [], corLamina: THREE.Color[] = [];

  /** touceira: n folhas nascendo de um pequeno círculo, em espiral áurea, internas mais em pé */
  const touceira = (x: number, y: number, z: number, raio: number, n: number, ini: number, dur: number, tipo: 'larga' | 'lamina' | 'heliconia', prefer?: number) => {
    const lista = tipo === 'lamina' ? laminas : folhasLargas;
    const cores = tipo === 'lamina' ? corLamina : corLarga;
    const base = tipo === 'lamina' ? COR_LAMINA : COR_FOLHA;
    const giro0 = rand() * Math.PI * 2;
    const tom = prefer ?? Math.floor(rand() * VERDES.length);
    for (let k = 0; k < n; k++) {
      const f = k / Math.max(1, n - 1);                          // 0 = centro (novas), 1 = fora (velhas)
      const yaw = giro0 + k * 2.39996 + entre(-0.25, 0.25);
      const r0 = raio * 0.12 * Math.sqrt(f);
      const ox = Math.cos(yaw) * r0, oz = -Math.sin(yaw) * r0;
      let p1: number, s: number, sz = 1;
      if (tipo === 'lamina') { p1 = 1.35 - 0.8 * f + entre(-0.12, 0.12); s = raio * entre(0.95, 1.35); }
      else if (tipo === 'heliconia') { p1 = 1.3 - 0.45 * f + entre(-0.1, 0.1); s = raio * entre(1.0, 1.35); sz = 0.62; }
      else { p1 = 1.32 - 0.78 * f + entre(-0.12, 0.12); s = raio * entre(0.95, 1.3) * (0.8 + 0.25 * f); }
      lista.push({ x: x + ox, y, z: z + oz, yaw, p0: 1.45, p1, roll: entre(-0.3, 0.3), s, sz, ini: ini + dur * 0.3 * (1 - f) * rand(), dur: dur * 0.7 });
      cores.push(rand() < 0.75 ? tomVerde(base, tom) : tomVerde(base));
    }
  };

  // ---------------------------------------------------------------- palmeiras
  const { geo: gTronco, topo: TOPO } = geoTronco();
  const palmeiras = (plantio.palmeiras ?? []).map(([x, z, H], i) => ({
    x, z, H,
    yaw: rand() * Math.PI * 2,
    lx: entre(-0.035, 0.04), lz: entre(-0.03, 0.03),           // inclinação (cisalhamento): x += lx·y
    sr: 0.75 + 0.06 * (H - 4) + entre(-0.04, 0.04),             // escala radial: mais alta, mais grossa
    ini: 0.04 + (i / Math.max(1, (plantio.palmeiras?.length ?? 1) - 1)) * 0.34 + entre(0, 0.05),
    dur: 0.55,
    topo: new THREE.Vector3(),
  }));
  type Fronde = { pi: number; az: number; p1: number; roll: number; L: number; dy: number; atraso: number };
  const frondes: Fronde[] = [];
  const corFronde: THREE.Color[] = [];
  for (let pi = 0; pi < palmeiras.length; pi++) {
    const pa = palmeiras[pi];
    const n = 10 + Math.floor(rand() * 5);                       // 10–14 frondes
    const az0 = rand() * Math.PI * 2;
    const Lb = 1.55 + 0.15 * pa.H;
    const tomP = tomVerde(COR_FOLHA, rand() < 0.5 ? 1 : 2);
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1);                                    // 0 = a mais nova (alto), 1 = a mais velha
      frondes.push({
        pi, az: az0 + k * 2.39996 + entre(-0.18, 0.18),
        p1: 0.98 - 1.08 * Math.pow(f, 0.85) + entre(-0.08, 0.08),
        roll: entre(-0.18, 0.18),
        L: Lb * (0.72 + 0.3 * Math.sqrt(f)) * entre(0.93, 1.07),
        dy: -0.32 * f,                                           // as velhas nascem um pouco abaixo
        atraso: 0.35 * (1 - f),                                  // as velhas abrem primeiro
      });
      const c = tomP.clone().multiplyScalar(0.94 + 0.1 * rand());
      if (f > 0.8) c.multiply(new THREE.Color(1.08, 1.0, 0.86)); // as mais velhas puxam para o amarelado
      corFronde.push(c);
    }
  }

  // ---------------------------------------------------------------- arbustos (touceiras e bolas)
  const bolas: Array<{ x: number; y: number; z: number; r: number; yaw: number; ini: number; dur: number }> = [];
  const corBola: THREE.Color[] = [];
  const iniPorX = (x: number) => 0.14 + 0.32 * clamp01((x + 13) / 26) + entre(0, 0.08);
  for (const [x, z, raio] of plantio.arbustos ?? []) {
    const ini = iniPorX(x), dur = 0.36;
    if (raio <= 0.55) {
      // arbusto pequeno: bola de buxinho com duas menores ao lado
      bolas.push({ x, y: 0, z, r: raio, yaw: rand() * 6.28, ini, dur });
      corBola.push(tomVerde(COR_BOLA));
      for (let k = 0; k < 2; k++) {
        const a = rand() * 6.28, d = raio * entre(0.9, 1.2);
        bolas.push({ x: x + Math.cos(a) * d, y: 0, z: z + Math.sin(a) * d, r: raio * entre(0.5, 0.7), yaw: rand() * 6.28, ini: ini + 0.04, dur });
        corBola.push(tomVerde(COR_BOLA));
      }
      continue;
    }
    const sorte = rand();
    if (sorte < 0.55) {
      touceira(x, 0, z, raio, Math.round(24 + 44 * raio * raio), ini, dur, 'larga');
    } else if (sorte < 0.8) {
      touceira(x, 0, z, raio, Math.round(14 + 20 * raio), ini, dur, 'heliconia');
      touceira(x, 0, z, raio * 0.6, Math.round(10 + 14 * raio), ini + 0.03, dur, 'larga');
    } else {
      touceira(x, 0, z, raio * 0.9, Math.round(26 + 30 * raio), ini, dur, 'lamina');
      touceira(x, 0, z, raio * 0.55, Math.round(8 + 10 * raio), ini + 0.05, dur, 'larga');
    }
  }

  // ---------------------------------------------------------------- canteiros: folhagem baixa em mosaico
  for (const c of plantio.canteiros ?? []) {
    const y = c.y ?? 0, passo = 0.36;
    const nx = Math.max(1, Math.round(c.w / passo)), nz = Math.max(1, Math.round(c.d / passo));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = c.x - c.w / 2 + (i + 0.5) * (c.w / nx) + entre(-0.1, 0.1);
        const z = c.z - c.d / 2 + (j + 0.5) * (c.d / nz) + entre(-0.1, 0.1);
        const ini = iniPorX(x) + 0.06, dur = 0.3;
        // faixas de espécie ao longo do canteiro, como num paisagismo de verdade
        const faixa = Math.sin(x * 0.9 + c.z) + entre(-0.6, 0.6);
        if (faixa > 0.2) touceira(x, y, z, entre(0.42, 0.62), 10 + Math.floor(rand() * 5), ini, dur, 'lamina', 2);
        else touceira(x, y, z, entre(0.34, 0.46), 6 + Math.floor(rand() * 3), ini, dur, 'larga', 0);
      }
  }

  // ---------------------------------------------------------------- pendentes: cortina de ramos na borda
  const ramos: Array<{ x: number; y: number; z: number; yaw: number; s: number; tilt: number; ini: number; dur: number }> = [];
  const corRamo: THREE.Color[] = [];
  for (const pd of plantio.pendentes ?? []) {
    const face = pd.face ?? '+z';
    const yaw = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[face];
    const fx = Math.sin(yaw), fz = Math.cos(yaw);                // para fora da face
    const ex = Math.cos(yaw), ez = -Math.sin(yaw);               // ao longo da borda
    const n = Math.max(2, Math.round(pd.w / 0.05));
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) / n - 0.5 + entre(-0.004, 0.004);
      const off = 0.03 + entre(0, 0.09);
      // comprimento varia em ondas (cachos mais longos e mais curtos), sem ficar em serra
      const onda = 0.72 + 0.2 * Math.sin(a * pd.w * 2.1 + 1.3) + 0.12 * Math.sin(a * pd.w * 5.3);
      const s = pd.queda * clamp01(onda + entre(-0.14, 0.14)) * 1.0 + 0.15;
      ramos.push({ x: pd.x + ex * a * pd.w + fx * off, y: pd.y + 0.04, z: pd.z + ez * a * pd.w + fz * off, yaw: yaw + entre(-0.25, 0.25), s, tilt: entre(-0.08, 0.05), ini: 0.42 + 0.12 * (a + 0.5) + entre(0, 0.04), dur: 0.42 });
      corRamo.push(tomVerde(COR_PENDENTE, rand() < 0.6 ? 0 : undefined));
    }
    // a "almofada" da jardineira: folhas curtas debruçando por cima da borda
    const nc = Math.round(pd.w / 0.16);
    for (let k = 0; k < nc; k++) {
      const a = (k + rand()) / nc - 0.5;
      const lista = rand() < 0.6 ? folhasLargas : laminas, cores = lista === folhasLargas ? corLarga : corLamina;
      const off = entre(-0.02, 0.1);
      lista.push({
        x: pd.x + ex * a * pd.w + fx * off, y: pd.y - 0.02, z: pd.z + ez * a * pd.w + fz * off,
        yaw: yaw - Math.PI / 2 + entre(-1.0, 1.0), p0: 1.2, p1: entre(-0.1, 0.7), roll: entre(-0.4, 0.4),
        s: entre(0.26, 0.4), sz: 1, ini: 0.4 + 0.12 * (a + 0.5), dur: 0.3,
      });
      cores.push(tomVerde(lista === folhasLargas ? COR_FOLHA : COR_LAMINA, 0));
    }
  }

  // ---------------------------------------------------------------- materiais e malhas
  const opFolha: THREE.MeshStandardMaterialParameters = { side: THREE.DoubleSide, roughness: 0.72, vertexColors: true };
  const mTronco = mats.make(COR_TRONCO, { roughness: 0.92, vertexColors: true });
  const mFronde = mats.make(COR_FOLHA, opFolha);
  const mLarga = mats.make(COR_FOLHA, opFolha);
  const mLamina = mats.make(COR_LAMINA, opFolha);
  const mPendente = mats.make(COR_PENDENTE, opFolha);
  const mBola = mats.make(COR_BOLA, { roughness: 0.95, vertexColors: true, flatShading: true });
  remendo(mTronco, 'tronco', COR_TRONCO, uTime);
  remendo(mBola, 'bola', COR_BOLA, uTime);
  const dFronde = remendo(mFronde, 'fronde', COR_FOLHA, uTime, 'fronde');
  const dLarga = remendo(mLarga, 'larga', COR_FOLHA, uTime, 'folha');
  const dLamina = remendo(mLamina, 'lamina', COR_LAMINA, uTime, 'folha');
  const dPendente = remendo(mPendente, 'pendente', COR_PENDENTE, uTime, 'pendente');

  const iTronco = instancias(gTronco, mTronco, palmeiras.length);
  const iFronde = instancias(geoFronde(), mFronde, frondes.length, dFronde);
  const iLarga = instancias(geoFolhaLarga(), mLarga, folhasLargas.length, dLarga);
  const iLamina = instancias(geoLamina(), mLamina, laminas.length, dLamina);
  const iPendente = instancias(geoPendente(rand), mPendente, ramos.length, dPendente);
  const iBola = instancias(geoBola(rand), mBola, bolas.length);
  const pares: Array<[THREE.InstancedMesh, THREE.Color[]]> = [[iFronde, corFronde], [iLarga, corLarga], [iLamina, corLamina], [iPendente, corRamo], [iBola, corBola]];
  for (const [mesh, cores] of pares) cores.forEach((c, i) => mesh.setColorAt(i, c));
  iTronco.name = 'palmeiras-troncos'; iFronde.name = 'palmeiras-frondes'; iLarga.name = 'folhas-largas';
  iLamina.name = 'folhas-laminas'; iPendente.name = 'pendentes'; iBola.name = 'arbustos-bolas';
  for (const mesh of [iTronco, iFronde, iLarga, iLamina, iPendente, iBola]) if (mesh.count > 0) group.add(mesh);

  // ---------------------------------------------------------------- gramado
  let grama: THREE.Mesh | null = null;
  const uRevela: Uni = { value: 0 };
  if (plantio.gramado) {
    const gm = plantio.gramado;
    const rg = rng(seed * 31 + 5);
    // textura neutra (só luz e sombra): quem dá o verde é a cor do material, que nasce branca
    const tex = canvasTex(512, 512, (g) => {
      g.fillStyle = 'rgb(214,214,214)';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        const l = 170 + rg() * 85;
        g.fillStyle = `rgba(${l},${l},${l},0.35)`;
        g.beginPath();
        g.arc(rg() * 512, rg() * 512, 4 + rg() * 14, 0, Math.PI * 2);
        g.fill();
      }
      g.lineCap = 'round';
      for (let i = 0; i < 14000; i++) {
        const l = 150 + rg() * 105, x = rg() * 512, y = rg() * 512, a = -Math.PI / 2 + (rg() - 0.5) * 1.2, c = 3 + rg() * 6;
        g.strokeStyle = `rgba(${l},${l},${l},0.6)`;
        g.lineWidth = 0.8 + rg() * 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * c, y + Math.sin(a) * c);
        g.stroke();
      }
    }, [gm.w / 2.2, gm.d / 2.2]);
    const mGrama = mats.make(COR_GRAMA, { roughness: 1 }, tex);
    // revelação: o gramado se espalha do centro para fora, com borda orgânica (ruído). Encadeado com
    // o patch do Materiais (que dissolve branco → textura), com chave de programa própria.
    const anterior = mGrama.onBeforeCompile;
    mGrama.onBeforeCompile = (sh, r) => {
      anterior.call(mGrama, sh, r);
      sh.uniforms.uRevela = uRevela;
      sh.uniforms.uCentro = { value: new THREE.Vector2(gm.x, gm.z) };
      sh.uniforms.uMeia = { value: new THREE.Vector2(gm.w / 2, gm.d / 2) };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vChao;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvChao = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vChao; uniform float uRevela; uniform vec2 uCentro, uMeia;
          float hashG(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float ruidoG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hashG(i), hashG(i + vec2(1, 0)), f.x), mix(hashG(i + vec2(0, 1)), hashG(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('void main() {', `void main() {
          { float rr = length((vChao - uCentro) / uMeia);
            float nz = ruidoG(vChao * 0.9) * 0.6 + ruidoG(vChao * 2.7) * 0.4;
            if (uRevela < 1.0 && rr > uRevela * 1.75 - 0.25 * nz) discard; }`);
    };
    mGrama.customProgramCacheKey = () => 'tav-veg-grama';
    const geo = new THREE.PlaneGeometry(gm.w, gm.d);
    geo.rotateX(-Math.PI / 2);
    grama = new THREE.Mesh(geo, mGrama);
    grama.name = 'gramado';
    grama.position.set(gm.x, 0.012, gm.z);
    grama.receiveShadow = true;
    grama.renderOrder = -1;
    group.add(grama);
  }

  // ---------------------------------------------------------------- crescimento
  const folhas = (mesh: THREE.InstancedMesh, lista: Folha[], t: number) => {
    for (let i = 0; i < lista.length; i++) {
      const f = lista[i], e = suave((t - f.ini) / f.dur);
      poe(mesh, i, f.x, f.y, f.z, f.yaw, f.p0 + (f.p1 - f.p0) * e, f.roll * e, f.s * e, f.s * e, f.s * f.sz * e);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  let ultimo = -1;
  const grow = (t: number) => {
    t = clamp01(t);
    if (t === ultimo) return;
    ultimo = t;

    if (grama) {
      uRevela.value = suave(t / 0.32);
      grama.visible = uRevela.value > 0.001;
    }

    // troncos sobem do chão; as frondes abrem como um guarda-chuva quando o tronco passa de 1/3
    for (let i = 0; i < palmeiras.length; i++) {
      const pa = palmeiras[i], g = suave((t - pa.ini) / pa.dur);
      const sr = pa.sr * (0.55 + 0.45 * g);
      _m.makeScale(Math.max(sr * Math.min(1, g * 6), MIN), Math.max(pa.H * g, MIN), Math.max(sr * Math.min(1, g * 6), MIN));
      _sh.set(1, pa.lx, 0, 0, 0, 1, 0, 0, 0, pa.lz, 1, 0, 0, 0, 0, 1);
      _m.premultiply(_sh);
      _r.makeRotationY(pa.yaw);
      _m.premultiply(_r);
      _m.setPosition(pa.x, 0, pa.z);
      iTronco.setMatrixAt(i, _m);
      pa.topo.copy(TOPO).applyMatrix4(_m);
    }
    iTronco.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < frondes.length; i++) {
      const fr = frondes[i], pa = palmeiras[fr.pi];
      const g = suave((t - pa.ini) / pa.dur);
      const e = suave((g - 0.3 - fr.atraso * 0.35) / (0.7 - fr.atraso * 0.35));
      const r0 = 0.075 * pa.sr;
      const pitch = 1.4 + (fr.p1 - 1.4) * e;
      _v.set(Math.cos(fr.az) * r0, fr.dy * e * pa.sr, -Math.sin(fr.az) * r0);
      poe(iFronde, i, pa.topo.x + _v.x, pa.topo.y + _v.y, pa.topo.z + _v.z, fr.az, pitch, fr.roll * e, fr.L * e, fr.L * e, fr.L * e);
    }
    iFronde.instanceMatrix.needsUpdate = true;

    folhas(iLarga, folhasLargas, t);
    folhas(iLamina, laminas, t);

    for (let i = 0; i < bolas.length; i++) {
      const b = bolas[i], e = suave((t - b.ini) / b.dur);
      poe(iBola, i, b.x, b.y, b.z, b.yaw, 0, 0, b.r * e, b.r * e, b.r * e);
    }
    iBola.instanceMatrix.needsUpdate = true;

    // ramos pendentes descem da borda
    for (let i = 0; i < ramos.length; i++) {
      const r = ramos[i], e = suave((t - r.ini) / r.dur);
      const sxz = r.s * (0.35 + 0.65 * e);
      _e.set(r.tilt, r.yaw, 0, 'YXZ');
      _q.setFromEuler(_e);
      _p.set(r.x, r.y, r.z);
      _s.set(Math.max(sxz * Math.min(1, e * 8), MIN), Math.max(r.s * e, MIN), Math.max(sxz * Math.min(1, e * 8), MIN));
      _m.compose(_p, _q, _s);
      iPendente.setMatrixAt(i, _m);
    }
    iPendente.instanceMatrix.needsUpdate = true;
  };

  grow(0);
  return {
    group,
    grow,
    wind(time: number) { uTime.value = time; },
  };
}

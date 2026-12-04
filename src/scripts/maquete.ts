// Maquete 3D da seção "Do projeto à chave" (protótipo: só com ?maquete=1).
//
// A casa se constrói como uma obra, acompanhando o texto: o traço do projeto se desenha em planta e sobe
// em elevação; o material chega ao canteiro (paletes e a pilha de lajes pré-moldadas); a equipe entra,
// a grua é montada e as paredes sobem; a grua iça cada painel de laje da pilha e o assenta no lugar,
// devagar e sem quique; na entrega a grua vai embora, a maquete branca ganha os materiais reais, o
// jardim cresce, os moradores chegam e anoitece: a linha de LED dourada acende sob as lajes.
//
// É uma maquete ilustrativa, não o modelo de uma obra real.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Materiais } from '../three/materiais';
import { createCasa } from '../three/casa';
import { createGrua } from '../three/grua';
import { createVegetacao } from '../three/vegetacao';
import { createPessoas } from '../three/pessoas';

const STEPS = ['Projeto', 'Compras', 'Equipe', 'Fabricação e montagem', 'Entrega da chave'];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp;

// ---------------------------------------------------------------- linha do tempo (progresso 0–1)
const T = {
  traco: [0.01, 0.18], materiais: [0.8, 0.88], noite: [0.88, 0.98], agua: [0.83, 0.88],
  grua: [0.4, 0.52], gruaSai: [0.8, 0.87], operarios: [0.4, 0.45], operariosSaem: [0.8, 0.84],
  jardim: [0.83, 0.95], moradores: [0.9, 0.95],
} as const;
const DUR = 0.028;      // quanto do progresso cada peça leva para assentar
const ESLINGA = 2.0;    // do gancho ao topo da laje içada (m)
const VOO = 11.2;       // altura do gancho no transporte: a laje passa acima da cobertura

// câmera: [progresso, azimute°, elevação°, distância, alvo x, y, z]
const CAM: number[][] = [
  [0.0, -24, 58, 50, 0, 1.0, 0.5],
  [0.18, -30, 44, 50, 0, 1.6, 0],
  [0.34, -36, 31, 54, 1.0, 3.4, -1.2],
  [0.56, -42, 25, 58, 1.4, 5.6, -1.8],
  [0.78, -38, 23, 56, 1.0, 5.2, -1.2],
  [0.89, -30, 18, 47, 0, 3.4, 0.6],
  [1.0, -18, 11, 41, -0.6, 3.1, 1.6],
];

// tom neutro (Khronos PBR Neutral, igual ao do three.js) para achar a cor de fundo que, depois do
// tone mapping, sai exatamente na cor do papel da seção
function neutral(c: number[], exp: number) {
  let [r, g, b] = c.map((v) => v * exp);
  const x = Math.min(r, g, b);
  const off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  r -= off; g -= off; b -= off;
  const peak = Math.max(r, g, b);
  if (peak < 0.76) return [r, g, b];
  const d = 0.24, np = 1 - (d * d) / (peak + d - 0.76);
  const s = np / peak, k = 1 - 1 / (0.15 * (peak - np) + 1);
  return [r, g, b].map((v) => lerp(v * s, np, k));
}
function fundo(alvo: THREE.Color, exp: number, out: THREE.Color) {
  const t = [alvo.r, alvo.g, alvo.b];
  const x = [...t];
  for (let i = 0; i < 40; i++) {
    const f = neutral(x, exp);
    for (let k = 0; k < 3; k++) x[k] = Math.max(0, x[k] + (t[k] - f[k]));
  }
  return out.setRGB(x[0], x[1], x[2]);
}

type Nivel = 'alta' | 'media' | 'leve';

// ---------------------------------------------------------------- init
export function initMaquete(section: HTMLElement) {
  const stage = section.querySelector<HTMLElement>('[data-maquete-stage]')!;
  const steps = [...section.querySelectorAll<HTMLElement>('.steps li')];
  const label = stage.querySelector<HTMLElement>('[data-maquete-step]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const forcado = params.get('q') as Nivel | null;
  const fixo = params.has('p') ? clamp(Number(params.get('p'))) : null;   // ?p=0.65 congela o progresso (testes)

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch {
    return false; // sem WebGL: a seção continua como lista
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 260);
  const target = new THREE.Vector3();

  // luz de reflexo (vidro, água): um estúdio neutro, gerado uma vez
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // céu + sol de fim de tarde, que esfria e vira lua no anoitecer
  const hemi = new THREE.HemisphereLight(0xf1f2f2, 0xb3ada3, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff7ee, 3.0);
  sun.position.set(-16, 22, 14);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // ---------------------------------------------------------------- a maquete
  const mats = new Materiais();
  const base = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 19), new THREE.MeshStandardMaterial({ color: '#dcd7ce', roughness: 1 }));
  base.position.y = -0.25;
  base.receiveShadow = true;
  scene.add(base);

  const casa = createCasa(mats);
  scene.add(casa.group);

  const grua = createGrua();
  grua.group.position.set(11, 0, -6.8);
  scene.add(grua.group);
  const gruaPos = grua.group.position;

  const veg = createVegetacao(mats, casa.plantio, 7);
  scene.add(veg.group);

  const gente = createPessoas();
  scene.add(gente.group);
  gente.add({ tipo: 'operario', x: 8.3, z: 6.8, pose: 'apontando', rot: -2.2 });
  gente.add({ tipo: 'operario', x: 9.9, z: 1.9, pose: 'parado', rot: -1.4 });
  gente.add({ tipo: 'operario', x: 8.8, z: 8.6, pose: 'andando', rota: [[8.8, 8.6], [8.8, -3.4]] });
  gente.add({ tipo: 'operario', x: -9.0, z: 6.4, pose: 'parado', rot: 2.4 });
  gente.add({ tipo: 'operario', x: 2.0, z: 7.7, pose: 'apontando', rot: 3.0 });
  gente.add({ tipo: 'morador', x: 1.6, z: 8.7, pose: 'parado', rot: 3.0 });
  gente.add({ tipo: 'morador', x: 2.3, z: 8.4, pose: 'parado', rot: 2.8 });
  gente.add({ tipo: 'morador', x: 4.6, y: 3.98, z: 5.0, pose: 'parado', rot: 0.3 });

  // luzes da noite: sem sombra, sempre presentes (intensidade 0 de dia, para o shader não recompilar)
  const quentes = casa.luzes.map((l) => {
    const pl = new THREE.PointLight(l.cor, 0, l.alcance, 2);
    pl.position.copy(l.pos);
    scene.add(pl);
    return { pl, forca: l.forca };
  });

  // eslingas: quatro cabos do gancho aos cantos da laje içada
  const eslingaGeo = new THREE.BufferGeometry();
  eslingaGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  const eslingas = new THREE.LineSegments(eslingaGeo, new THREE.LineBasicMaterial({ color: '#2a3439' }));
  eslingas.frustumCulled = false;
  eslingas.visible = false;
  scene.add(eslingas);

  // projeto: o traço da casa, desenhado de baixo para cima
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(casa.traco, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: '#465761', transparent: true, opacity: 0.75, depthWrite: false });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  const totalVerts = casa.traco.length / 3;
  scene.add(lines);

  // grade da prancha sobre a base
  const gv: number[] = [];
  for (let x = -12; x <= 12; x++) gv.push(x, 0, -8.5, x, 0, 8.5);
  for (let z = -8.5; z <= 8.5; z++) gv.push(-12, 0, z, 12, 0, z);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gv, 3));
  const gridMat = new THREE.LineBasicMaterial({ color: '#c9c2b6', transparent: true, depthWrite: false });
  const grid = new THREE.LineSegments(gridGeo, gridMat);
  grid.position.y = 0.02;
  scene.add(grid);

  // ---------------------------------------------------------------- pós: MSAA → oclusão ambiente → bloom → tom e sRGB
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 1, 1) as GTAOPass & { _overrideVisibility(): void; _visibilityCache: THREE.Object3D[] };
  {
    // o vidro, a água e os LEDs não recebem sombra de contato
    const orig = gtao._overrideVisibility.bind(gtao);
    gtao._overrideVisibility = () => {
      orig();
      for (const o of casa.noAO) if (o.visible) { o.visible = false; gtao._visibilityCache.push(o); }
    };
  }
  gtao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 16 });
  gtao.updatePdMaterial({ radius: 5, rings: 2, samples: 16 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0.5, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------------------------------------------------------------- qualidade
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  let nivel: Nivel = forcado ?? (coarse ? 'media' : 'alta');
  let pr = 1;
  const setNivel = (q: Nivel) => {
    nivel = q;
    pr = q === 'alta' ? Math.min(devicePixelRatio, 2) : q === 'media' ? Math.min(devicePixelRatio, 1.5) : 1;
    gtao.enabled = q === 'alta';
    const ms = q === 'alta' ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== ms) {
      sun.shadow.mapSize.set(ms, ms);
      sun.shadow.map?.dispose();
      (sun.shadow as { map: THREE.WebGLRenderTarget | null }).map = null;
    }
    resize();
  };

  // ---------------------------------------------------------------- tamanho e câmera
  let w = 0, h = 0;
  function resize() {
    w = Math.max(1, stage.clientWidth); h = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    // a maquete sai do centro para dar lugar ao texto: à direita no computador, embaixo no celular
    const largo = w > 860;
    const sx = largo ? w * 0.17 : 0, sy = largo ? 0 : h * 0.17;
    camera.aspect = (w + 2 * sx) / (h + 2 * sy);
    camera.setViewOffset(w + 2 * sx, h + 2 * sy, 0, 0, w, h);
    camera.updateProjectionMatrix();
    dirty = true;
  }
  new ResizeObserver(() => { resize(); if (visivel) loop(); }).observe(stage);

  const camVals = new Array(6).fill(0);
  const placeCamera = (p: number, time: number) => {
    let i = 0;
    while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++;
    const a = CAM[i], b = CAM[i + 1];
    const s = smooth(span(p, a[0], b[0]));
    for (let k = 0; k < 6; k++) camVals[k] = lerp(a[k + 1], b[k + 1], s);
    const [azD, elD, dist0, tx, ty, tz] = camVals;
    const az = THREE.MathUtils.degToRad(azD + (reduce ? 0 : Math.sin(time * 0.11) * 1.6));
    const el = THREE.MathUtils.degToRad(elD);
    // no celular o quadro é alongado para baixo (setViewOffset), o que aproxima: compensa na distância
    const dist = dist0 * (w > 860 ? 1.22 : (1 + 0.34) * Math.max(1, 1.05 / (w / h)));
    target.set(tx, ty, tz);
    camera.position.set(tx + Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, tz + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(target);
  };

  // ---------------------------------------------------------------- a grua: trajetória do gancho
  // quadros-chave do gancho [progresso, x, z, altura]; entre eles o movimento é em arco em torno do mastro
  const REPOUSO = [2, -1, 10];
  const kf: number[][] = [[0, ...REPOUSO], [0.6, ...REPOUSO]];
  let ultimo = REPOUSO;
  for (const pl of casa.pranchas) {
    const D = pl.t1 - pl.t0, hh = pl.dims[1] / 2;
    const pega = [pl.pilha.x, pl.pilha.z, pl.pilha.y + hh + ESLINGA];
    const solta = [pl.alvo.x, pl.alvo.z, pl.alvo.y + hh + ESLINGA];
    kf.push(
      [pl.t0 + 0.08 * D, ultimo[0], ultimo[1], VOO],
      [pl.t0 + 0.25 * D, pega[0], pega[1], VOO],
      [pl.t0 + 0.38 * D, ...pega],
      [pl.t0 + 0.52 * D, pega[0], pega[1], VOO],
      [pl.t0 + 0.82 * D, solta[0], solta[1], VOO],
      [pl.t1, ...solta],
    );
    ultimo = solta;
  }
  const fim = casa.pranchas[casa.pranchas.length - 1].t1;
  kf.push([fim + 0.006, ultimo[0], ultimo[1], VOO], [0.795, ...REPOUSO]);
  const gancho = new THREE.Vector3();
  let ganchoY = 0;
  const ganchoEm = (p: number) => {
    let i = 0;
    while (i < kf.length - 2 && p > kf[i + 1][0]) i++;
    const a = kf[i], b = kf[i + 1];
    const s = smooth(span(p, a[0], b[0]));
    const ta = Math.atan2(a[2] - gruaPos.z, a[1] - gruaPos.x), tb = Math.atan2(b[2] - gruaPos.z, b[1] - gruaPos.x);
    let dt = tb - ta;
    dt -= Math.round(dt / (Math.PI * 2)) * Math.PI * 2;
    const th = ta + dt * s;
    const r = lerp(Math.hypot(a[1] - gruaPos.x, a[2] - gruaPos.z), Math.hypot(b[1] - gruaPos.x, b[2] - gruaPos.z), s);
    gancho.set(gruaPos.x + Math.cos(th) * r, 0, gruaPos.z + Math.sin(th) * r);
    ganchoY = lerp(a[3], b[3], s);
  };

  // ---------------------------------------------------------------- progresso pelo scroll
  let p = reduce ? 1 : 0;  // progresso do texto
  let ps = p;              // progresso mostrado (segue p com inércia, sem pular etapas)
  let dirty = true;
  let visivel = false;
  let shown = -1;
  let primeira = true;
  let pronto = false;
  let inicio = 0;
  // a etapa i ocupa [i/5, (i+1)/5] enquanto o seu bloco atravessa a linha de leitura
  const progress = () => {
    if (fixo !== null) return fixo;
    if (reduce) return 1;
    const mid = innerHeight * 0.6;
    let v = 0;
    steps.forEach((li, i) => {
      const r = li.getBoundingClientRect();
      // a última etapa termina 0,6 tela antes do fim: a casa acesa fica presa na tela um pouco
      const alt = i === steps.length - 1 ? Math.max(1, r.height - innerHeight * 0.6) : r.height;
      if (mid >= r.top) v = (i + clamp((mid - r.top) / alt)) / steps.length;
    });
    return clamp(v);
  };

  const cor = {
    papel: new THREE.Color('#f1ede6'), crepusculo: new THREE.Color('#7f8b97'), noite: new THREE.Color('#1b242a'),
    sol: new THREE.Color('#fff7ee'), lua: new THREE.Color('#9fb4d9'),
    ceu: new THREE.Color('#f1f2f2'), ceuNoite: new THREE.Color('#2c3d57'),
    chao: new THREE.Color('#b3ada3'), chaoNoite: new THREE.Color('#151a1e'),
  };
  const bgAlvo = new THREE.Color(), bg = new THREE.Color();
  scene.background = bg;
  const tmp = new THREE.Vector3();

  // ---------------------------------------------------------------- um quadro
  const aplicar = (q: number, time: number) => {
    // peças que descem e assentam ou crescem a partir da base
    for (const pc of casa.pecas) {
      const a = ease(span(q, pc.at, pc.at + DUR));
      const o = pc.out ? ease(span(q, pc.out, pc.out + DUR)) : 0;
      pc.obj.visible = a > 0.001 && o < 0.999;
      if (pc.kind === 'drop') pc.obj.position.y = pc.y + (1 - a) * 4 + o * 5;
      else pc.obj.scale.y = Math.max(0.001, a * (1 - o));
    }

    // grua: montagem, movimento e a laje pendurada
    const montada = Math.min(span(q, T.grua[0], T.grua[1]), 1 - span(q, T.gruaSai[0], T.gruaSai[1]));
    grua.group.visible = montada > 0.001;
    if (grua.group.visible) {
      grua.build(montada);
      ganchoEm(q);
      grua.aim(gancho, ganchoY);
    }
    eslingas.visible = false;
    for (const pr of casa.pranchas) {
      const chegou = ease(span(q, pr.chega, pr.chega + DUR));
      const D = pr.t1 - pr.t0;
      const m = pr.mesh;
      m.visible = chegou > 0.001;
      if (q < pr.t0 + 0.38 * D) {
        m.position.copy(pr.pilha).y += (1 - chegou) * 4;
      } else if (q < pr.t1) {
        grua.hook.getWorldPosition(tmp);
        m.position.set(tmp.x, tmp.y - ESLINGA - pr.dims[1] / 2, tmp.z);
        // eslingas presas a 1,2 m das pontas
        const pos = eslingaGeo.getAttribute('position') as THREE.BufferAttribute;
        const hx = pr.dims[0] / 2 - 1.2, hz = pr.dims[2] / 2 - 0.25, top = m.position.y + pr.dims[1] / 2;
        [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].forEach(([x, z], i) => {
          pos.setXYZ(i * 2, tmp.x, tmp.y, tmp.z);
          pos.setXYZ(i * 2 + 1, m.position.x + x, top, m.position.z + z);
        });
        pos.needsUpdate = true;
        eslingas.visible = true;
      } else {
        m.position.copy(pr.alvo);
      }
    }
    // calços da pilha: aparecem com a prancha de cima e somem quando a de baixo é içada
    for (const e of casa.espacadores) {
      const cima = casa.pranchas[e.acima], baixo = casa.pranchas[e.abaixo];
      e.obj.visible = q >= cima.chega + DUR * 0.6 && q < baixo.t0 + 0.38 * (baixo.t1 - baixo.t0);
    }
    const p0 = casa.pranchas[casa.pranchas.length - 1];
    casa.dormentes.visible = q >= p0.chega && q < p0.t0 + 0.38 * (p0.t1 - p0.t0);

    // pessoas e jardim
    gente.show('operario', Math.min(span(q, T.operarios[0], T.operarios[1]), 1 - span(q, T.operariosSaem[0], T.operariosSaem[1])));
    gente.show('morador', span(q, T.moradores[0], T.moradores[1]));
    veg.grow(span(q, T.jardim[0], T.jardim[1]));
    veg.wind(reduce ? 0 : time);

    // traço do projeto: desenha em planta e elevação, fica de fundo na obra e some na entrega
    const draw = span(q, T.traco[0], T.traco[1]);
    lineGeo.setDrawRange(0, Math.floor((totalVerts * draw) / 2) * 2);
    lineMat.opacity = 0.75 * (1 - span(q, 0.8, 0.9)) * (0.3 + 0.7 * (1 - span(q, 0.42, 0.62)));
    lines.visible = lineMat.opacity > 0.01 && draw > 0;
    gridMat.opacity = 1 - span(q, 0.78, 0.88);
    grid.visible = gridMat.opacity > 0.01;

    // materiais reais e anoitecer
    const m = span(q, T.materiais[0], T.materiais[1]);
    const n = span(q, T.noite[0], T.noite[1]);
    mats.set(m);
    casa.mVidro.opacity = lerp(lerp(0.5, 0.66, m), 0.34, n);
    casa.mAgua.opacity = 0.88 * span(q, T.agua[0], T.agua[1]);
    casa.agua.visible = casa.mAgua.opacity > 0.01;
    casa.mAgua.emissiveIntensity = 0.55 * n;
    casa.mTeto.emissiveIntensity = 1.6 * n;
    casa.mLed.emissiveIntensity = 7 * n;
    for (const l of casa.leds) l.visible = m > 0.6;
    for (const { pl, forca } of quentes) pl.intensity = forca * n;

    sun.intensity = lerp(3.0, 0.18, n);
    sun.color.copy(cor.sol).lerp(cor.lua, n);
    hemi.intensity = lerp(0.85, 0.35, n);
    hemi.color.copy(cor.ceu).lerp(cor.ceuNoite, n);
    hemi.groundColor.copy(cor.chao).lerp(cor.chaoNoite, n);
    scene.environmentIntensity = lerp(0.5, 0.07, n);
    renderer.toneMappingExposure = lerp(1.0, 1.3, n);
    // o fundo passa pelo azul do crepúsculo, como na foto da obra entregue
    if (n < 0.5) bgAlvo.copy(cor.papel).lerp(cor.crepusculo, n * 2);
    else bgAlvo.copy(cor.crepusculo).lerp(cor.noite, n * 2 - 1);
    fundo(bgAlvo, renderer.toneMappingExposure, bg);
    stage.style.backgroundColor = `#${bgAlvo.getHexString()}`;
    section.classList.toggle('is-night', n > 0.5);
    bloom.strength = 0.8 * n;
    bloom.enabled = n > 0.01;

    // etapa no rótulo e no texto
    const step = Math.min(4, Math.floor(p * 5 + 0.0001));
    if (step !== shown) {
      shown = step;
      steps.forEach((li, i) => li.classList.toggle('is-active', i === step));
      if (label) label.textContent = `${String(step + 1).padStart(2, '0')} · ${STEPS[step]}`;
    }
  };

  // ---------------------------------------------------------------- laço
  let last = performance.now();
  let raf = 0;
  const perf = { soma: 0, n: 0 };
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const time = now / 1000;

    if (primeira) { ps = p; primeira = false; inicio = now; }
    // na abertura o traço do projeto se desenha sozinho, antes de qualquer rolagem
    const alvo = reduce ? p : Math.max(p, Math.min(0.185, ((now - inicio) / 3400) * 0.185));
    // segue o texto com inércia e velocidade limitada: rolar rápido ainda mostra cada içamento
    let d = (alvo - ps) * (1 - Math.exp(-dt * 3.2));
    const vmax = 0.16 * dt;
    d = clamp(d, -vmax, vmax);
    ps = Math.abs(alvo - ps) < 0.0004 ? alvo : ps + d;

    aplicar(ps, time);
    gente.update(time, dt);
    placeCamera(ps, time);
    composer.render(dt);
    dirty = false;
    if (!pronto) { pronto = true; stage.classList.add('is-ready'); }

    // cai um nível de qualidade se os quadros passarem de ~28 ms por dois segundos
    if (!forcado && dt < 0.1) {
      perf.soma += dt; perf.n++;
      if (perf.soma > 2) {
        if (perf.soma / perf.n > 0.028 && nivel !== 'leve') setNivel(nivel === 'alta' ? 'media' : 'leve');
        perf.soma = 0; perf.n = 0;
      }
    }
    // com movimento reduzido nada anda sozinho: só redesenha quando algo muda
    if (visivel && (!reduce || dirty)) loop();
  };
  const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };

  new IntersectionObserver((e) => {
    visivel = e.some((x) => x.isIntersecting);
    if (visivel) { last = performance.now(); loop(); }
  }).observe(stage);

  const onScroll = () => { p = progress(); if (reduce) { dirty = true; loop(); } };
  addEventListener('scroll', onScroll, { passive: true });
  section.classList.add('is-3d');
  setNivel(nivel);
  onScroll();
  ps = p;
  aplicar(ps, 0);
  placeCamera(ps, 0);
  composer.render();
  (window as unknown as { __maquete?: object }).__maquete = { renderer, get ps() { return ps; }, get nivel() { return nivel; } };
  return true;
}

// Sistema de materiais da maquete: toda peça nasce no branco de maquete e, na etapa de entrega,
// passa para o material real (concreto, madeira, pedra, vegetação...). Os módulos da cena criam os
// seus materiais por aqui para que a transição seja uma só.
import * as THREE from 'three';

export const BRANCO = new THREE.Color('#f2efe9');

type Entrada = { m: THREE.MeshStandardMaterial; to: THREE.Color };

export class Materiais {
  private lista: Entrada[] = [];
  /** 0–1: quanto da textura aparece (0 = branco liso de maquete). Compartilhado por todos os materiais com textura. */
  readonly mix = { value: 0 };

  /**
   * Material que começa branco de maquete e vai para `final` (cor) e `map` (textura) conforme set(t).
   * A textura entra por dissolução (sem troca de programa nem salto de cor): o shader mistura branco e textura.
   */
  make(final: THREE.ColorRepresentation, opts: THREE.MeshStandardMaterialParameters = {}, map?: THREE.Texture | null) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, ...opts, color: BRANCO.clone(), map: map ?? null });
    if (map) {
      const mix = this.mix;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uMix = mix;
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uMix;')
          .replace(
            '#include <map_fragment>',
            `#ifdef USE_MAP
              vec4 sampledDiffuseColor = texture2D( map, vMapUv );
              sampledDiffuseColor.rgb = mix( vec3( 1.0 ), sampledDiffuseColor.rgb, uMix );
              diffuseColor *= sampledDiffuseColor;
            #endif`,
          );
      };
      m.customProgramCacheKey = () => 'maquete-mix';
    }
    this.lista.push({ m, to: new THREE.Color(final) });
    return m;
  }

  /** 0 = maquete branca, 1 = materiais reais. */
  set(t: number) {
    this.mix.value = t;
    for (const e of this.lista) e.m.color.copy(BRANCO).lerp(e.to, t);
  }
}

/** Gerador pseudoaleatório com semente: a cena sai idêntica em todo carregamento. */
export function rng(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Textura desenhada em código (sem downloads). */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
}

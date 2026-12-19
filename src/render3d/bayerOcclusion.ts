/**
 * HD-2D Overhaul — Phase 5 Bayer 4×4 Screen-Door Occlusion Fade (`src/render3d/bayerOcclusion.ts`)
 *
 * Injects an ordered 4×4 Bayer screen-door `discard` check into any Three.js
 * `MeshStandardMaterial` / `MeshLambertMaterial` via `onBeforeCompile`.
 * Preserves `alphaTest` opaque depth sorting — zero transparent sorting flicker
 * when roofs, tree canopies, or pillars occlude the player.
 */

import type * as THREE from 'three';

export interface BayerFadeHandle {
  /** `0` = fully opaque, `1` = fully dithered out. */
  uniform: { value: number };
}

const BAYER_FRAGMENT_HELPER = /* glsl */ `
uniform float uBayerFade;
float bayer4x4Threshold(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = x + y * 4;
  if (idx == 0) return 0.0 / 16.0;
  if (idx == 1) return 8.0 / 16.0;
  if (idx == 2) return 2.0 / 16.0;
  if (idx == 3) return 10.0 / 16.0;
  if (idx == 4) return 12.0 / 16.0;
  if (idx == 5) return 4.0 / 16.0;
  if (idx == 6) return 14.0 / 16.0;
  if (idx == 7) return 6.0 / 16.0;
  if (idx == 8) return 3.0 / 16.0;
  if (idx == 9) return 11.0 / 16.0;
  if (idx == 10) return 1.0 / 16.0;
  if (idx == 11) return 9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return 7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}
`;

export function patchMaterialWithBayerOcclusion(
  material: THREE.Material,
  initialFade = 0,
): BayerFadeHandle {
  const uniform = { value: Math.max(0, Math.min(1, initialFade)) };
  const prevCompile = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'hd2d_bayer4x4_occlusion_v1';
  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') {
      prevCompile.call(material, shader, renderer);
    }
    shader.uniforms.uBayerFade = uniform;
    shader.fragmentShader = `${BAYER_FRAGMENT_HELPER}\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      /* glsl */ `#include <clipping_planes_fragment>
      if (uBayerFade > 0.001) {
        if (bayer4x4Threshold(gl_FragCoord.xy) < uBayerFade) discard;
      }`,
    );
  };
  material.needsUpdate = true;
  return { uniform };
}

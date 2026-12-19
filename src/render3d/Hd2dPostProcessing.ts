/**
 * Tiered HD-2D Three.js Post-Processing Stack (`src/render3d/Hd2dPostProcessing.ts`).
 *
 * Uses built-in `three/addons/postprocessing/*` (`EffectComposer`, `RenderPass`,
 * `UnrealBloomPass`, `ShaderPass`, `OutputPass`) matching `three@0.187.0` with
 * zero extra npm dependencies.
 *
 * Pass ordering (Guide 03 §9):
 * 1. `RenderPass` — Linear HDR 3D world + shadows + fog + HDR emissives
 * 2. `UnrealBloomPass` — Selective HDR glow strictly above `luminanceThreshold: 1.0`
 * 3. `Hd2dGradeTiltShiftPass` — Merged single-pass halo-safe tilt-shift blur +
 *    contrast/saturation + shadow/highlight split-tone + LUT (`classic_4shade` etc.) +
 *    storm-reactive vignette (all in linear light before tone mapping!)
 * 4. `OutputPass` — Reads `renderer.toneMapping` (`ACESFilmicToneMapping`) &
 *    `renderer.outputColorSpace` (`SRGBColorSpace`) ONCE at the end (no double tone map).
 * 5. *(Outside composer in `DualPassRenderer`)* PixiJS v8 HUD pass stays razor-sharp!
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  computeDynamicBloomAttenuation,
  getHd2dPostFxTierBudget,
  type Hd2dPostFxTierBudget,
  type Hd2dPostFxTierId,
  type LutGradingSpec,
} from '../sim/lightingMath';

const HD2D_GRADE_TILT_SHIFT_SHADER = {
  name: 'Hd2dGradeTiltShiftShader',
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(960, 540) },
    uDofBlurScale: { value: 0.55 },
    uDofFocusY: { value: 0.48 },
    uDofBandWidth: { value: 0.32 },
    uContrast: { value: 1.04 },
    uSaturation: { value: 1.04 },
    uWarmth: { value: 0.02 },
    uShadowTint: { value: new THREE.Color('#1d2740') },
    uHighlightTint: { value: new THREE.Color('#fff0d6') },
    uLutStrength: { value: 0.45 },
    uFourShadeMode: { value: 0.0 },
    uVignetteStrength: { value: 0.24 },
    uVignetteColor: { value: new THREE.Color('#090d1a') },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uDofBlurScale;
    uniform float uDofFocusY;
    uniform float uDofBandWidth;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uWarmth;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uLutStrength;
    uniform float uFourShadeMode;
    uniform float uVignetteStrength;
    uniform vec3 uVignetteColor;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    vec3 applyFourShade(vec3 col) {
      // Classic handheld 4-shade olive-jade palette in linear approximation
      float y = clamp(pow(max(luma(col), 0.0), 0.4545), 0.0, 1.0);
      vec3 c0 = vec3(0.008, 0.039, 0.008); // deepest shade
      vec3 c1 = vec3(0.035, 0.125, 0.035); // mid-dark
      vec3 c2 = vec3(0.258, 0.428, 0.025); // mid-light
      vec3 c3 = vec3(0.382, 0.502, 0.008); // highlight
      if (y < 0.24) return c0;
      if (y < 0.50) return c1;
      if (y < 0.76) return c2;
      return c3;
    }

    void main() {
      // 1. Halo-safe vertical tilt-shift miniature diorama band
      float distFromFocus = abs(vUv.y - uDofFocusY);
      float blurMask = smoothstep(uDofBandWidth * 0.5, uDofBandWidth * 0.5 + 0.34, distFromFocus);
      float radiusPx = blurMask * uDofBlurScale * 3.0;

      vec4 baseSample = texture2D(tDiffuse, vUv);
      vec3 color = baseSample.rgb;

      if (radiusPx > 0.15) {
        vec2 texel = radiusPx / max(uResolution, vec2(1.0));
        // Conservative 9-tap Poisson-like ring to keep foreground sprites clean
        vec3 acc = color * 0.24;
        acc += texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv + vec2(texel.x, texel.y) * 0.72).rgb * 0.08;
        acc += texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y) * 0.72).rgb * 0.08;
        acc += texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y) * 0.72).rgb * 0.08;
        acc += texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y) * 0.72).rgb * 0.08;
        color = acc;
      }

      // 2. Color grading in linear light (exposure/contrast/saturation/warmth)
      color = max(color, vec3(0.0));
      float y = luma(color);
      color = mix(vec3(y), color, uSaturation);
      color = mix(vec3(0.18), color, uContrast);
      color = max(color, vec3(0.0));

      // Subtle temperature shift
      color.r *= (1.0 + uWarmth * 0.35);
      color.b *= (1.0 - uWarmth * 0.35);

      // Split-tone shadows vs highlights gently
      float shadowMask = 1.0 - smoothstep(0.0, 0.45, y);
      float highMask = smoothstep(0.45, 1.25, y);
      color = mix(color, color * mix(vec3(1.0), uShadowTint * 2.2, 0.45), shadowMask * uLutStrength * 0.38);
      color = mix(color, color * mix(vec3(1.0), uHighlightTint * 1.12, 0.45), highMask * uLutStrength * 0.28);

      // 3. Optional Classic 4-Shade Handheld retro LUT remap
      if (uFourShadeMode > 0.5) {
        color = mix(color, applyFourShade(color), clamp(uLutStrength, 0.0, 1.0));
      }

      // 4. Diorama / Storm-reactive vignette
      vec2 centered = (vUv - 0.5) * vec2(1.18, 1.0);
      float vig = smoothstep(0.36, 0.96, length(centered));
      color = mix(color, uVignetteColor, clamp(vig * uVignetteStrength, 0.0, 0.78));

      gl_FragColor = vec4(max(color, vec3(0.0)), baseSample.a);
    }
  `,
};

function supportsHalfFloatRenderTargets(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  if (isWebGL2) {
    return Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  }
  return Boolean(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('OES_texture_half_float'));
}

export interface Hd2dPostFxUpdateParams {
  bloomBaseIntensity: number;
  bloomThreshold?: number;
  activeHdrEmitters: number;
  contrast: number;
  saturation: number;
  shadowTintHex: string;
  highlightTintHex: string;
  lutSpec: LutGradingSpec;
  cameraDofBlurScale: number;
  vignetteStrength: number;
  vignetteColorHex: string;
  dofFocusY?: number;
}

export class Hd2dPostProcessing {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly halfFloatSupported: boolean;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private renderTarget: THREE.WebGLRenderTarget | null = null;
  private budget: Hd2dPostFxTierBudget;
  private width = 1;
  private height = 1;
  private disposed = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    tier: Hd2dPostFxTierId,
    isSoftwareGl: boolean,
    reducedFlashing: boolean,
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.isSoftwareGl = isSoftwareGl;
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.halfFloatSupported = supportsHalfFloatRenderTargets(renderer.getContext());
    this.budget = getHd2dPostFxTierBudget(tier, isSoftwareGl, reducedFlashing);
    this.rebuildComposer();
  }

  public get activeBudget(): Hd2dPostFxTierBudget {
    return this.budget;
  }

  public setTier(tier: Hd2dPostFxTierId, reducedFlashing: boolean): void {
    const next = getHd2dPostFxTierBudget(tier, this.isSoftwareGl, reducedFlashing);
    const needRebuild = next.useComposer !== this.budget.useComposer;
    this.budget = next;
    if (needRebuild) {
      this.rebuildComposer();
    } else if (this.bloomPass) {
      this.bloomPass.enabled = next.enableBloom && this.halfFloatSupported;
      this.bloomPass.threshold = Math.max(1.0, next.bloomThreshold);
      this.bloomPass.radius = next.bloomRadius;
    }
  }

  private rebuildComposer(): void {
    this.disposeComposer();
    if (this.disposed || !this.budget.useComposer || !this.halfFloatSupported) {
      return;
    }

    const pr = Math.min(window.devicePixelRatio || 1, this.budget.pixelRatioCap);
    const rtW = Math.max(1, Math.floor(this.width * pr));
    const rtH = Math.max(1, Math.floor(this.height * pr));

    this.renderTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      type: THREE.HalfFloatType,
      colorSpace: THREE.LinearSRGBColorSpace,
      depthBuffer: true,
      stencilBuffer: false,
    });

    const composer = new EffectComposer(this.renderer, this.renderTarget);
    composer.setPixelRatio(pr);
    composer.setSize(this.width, this.height);

    const renderPass = new RenderPass(this.scene, this.camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(rtW * 0.5)), Math.max(1, Math.floor(rtH * 0.5))),
      0.24,
      this.budget.bloomRadius,
      Math.max(1.0, this.budget.bloomThreshold),
    );
    bloomPass.enabled = this.budget.enableBloom;
    composer.addPass(bloomPass);

    const gradePass = new ShaderPass(HD2D_GRADE_TILT_SHIFT_SHADER);
    gradePass.uniforms.uResolution.value.set(rtW, rtH);
    composer.addPass(gradePass);

    // OutputPass applies `renderer.toneMapping` (ACESFilmic) + linear→sRGB ONCE.
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
    this.gradePass = gradePass;
  }

  public applyFrameParams(params: Hd2dPostFxUpdateParams): void {
    const b = this.budget;
    if (this.bloomPass) {
      this.bloomPass.enabled = b.enableBloom && this.halfFloatSupported;
      const atten = computeDynamicBloomAttenuation(params.activeHdrEmitters);
      this.bloomPass.strength = params.bloomBaseIntensity * b.bloomStrengthMultiplier * atten;
      this.bloomPass.threshold = Math.max(1.0, params.bloomThreshold ?? b.bloomThreshold);
      this.bloomPass.radius = b.bloomRadius;
    }

    if (this.gradePass) {
      const u = this.gradePass.uniforms;
      u.uDofBlurScale.value = b.enableDof ? b.dofBlurScale * params.cameraDofBlurScale : 0.0;
      u.uDofFocusY.value = params.dofFocusY ?? 0.48;
      u.uDofBandWidth.value = b.dofBandWidth;
      u.uContrast.value = params.contrast * params.lutSpec.contrast;
      u.uSaturation.value = params.saturation * params.lutSpec.saturation;
      u.uWarmth.value = params.lutSpec.warmth;
      (u.uShadowTint.value as THREE.Color).set(params.shadowTintHex).lerp(
        _tmpColor.set(params.lutSpec.shadowTint),
        params.lutSpec.strength * 0.65,
      );
      (u.uHighlightTint.value as THREE.Color).set(params.highlightTintHex).lerp(
        _tmpColor.set(params.lutSpec.highlightTint),
        params.lutSpec.strength * 0.65,
      );
      u.uLutStrength.value = b.enableLutAndGrade ? params.lutSpec.strength : 0.0;
      u.uFourShadeMode.value = params.lutSpec.fourShadeMode ? 1.0 : 0.0;
      u.uVignetteStrength.value = params.vignetteStrength;
      (u.uVignetteColor.value as THREE.Color).set(params.vignetteColorHex);
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    if (!this.composer) return;
    const pr = Math.min(window.devicePixelRatio || 1, this.budget.pixelRatioCap);
    const rtW = Math.max(1, Math.floor(this.width * pr));
    const rtH = Math.max(1, Math.floor(this.height * pr));
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(rtW * 0.5)), Math.max(1, Math.floor(rtH * 0.5)));
    }
    if (this.gradePass) {
      this.gradePass.uniforms.uResolution.value.set(rtW, rtH);
    }
  }

  public render(): void {
    if (this.disposed) return;
    if (this.composer && this.budget.useComposer && this.halfFloatSupported) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private disposeComposer(): void {
    if (this.bloomPass) {
      this.bloomPass.dispose();
      this.bloomPass = null;
    }
    if (this.gradePass) {
      this.gradePass.material.dispose();
      this.gradePass = null;
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this.renderTarget) {
      this.renderTarget.dispose();
      this.renderTarget = null;
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.disposeComposer();
  }
}

const _tmpColor = new THREE.Color();

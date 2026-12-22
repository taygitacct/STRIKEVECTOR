/**
 * Progressive Fractal Cathedral backdrop for LATENT DRIFT v2.0 (Phase B).
 *
 * Implements docs/MODE_SPEC_RESONANCE_ARCHIVE.md §8.5 with two seamless tiers:
 *  - Tier A: Low-res upscaled WebGL2 KIFS/Mandelbox tunnel fragment shader
 *            (0.5×–0.75× internal resolution, bounded raymarch, locked 60 FPS)
 *  - Tier B: Deterministic Canvas 2D procedural coffered vault tunnel fallback
 *            when WebGL2 is unavailable, context-lost, or shader compilation fails.
 *
 * Every Movement (I → IV) unfolds progressively more of the reference video
 * (`docs/references/Recording_2026-12-21_202237_e19b724b.mp4`) via
 * `getCathedralAscentProfile(...)`, while enforcing a strict anti-soup backdrop
 * luminance ceiling (`<= 0.38`) and full `reducedFlashing` / Mode Collapse clamps.
 */

import {
  MAX_BACKDROP_LUMINANCE_CAP,
  blendHexColors,
  clampUnit,
  getCathedralAscentProfile,
  type CathedralAscentProfile,
} from '../game/latentDriftV2Core.ts';
import { hexToRgb, rgbToRgba, type RgbColor } from './latentDriftVisuals.ts';

export interface CathedralBackdropInput {
  movement: 1 | 2 | 3 | 4;
  progressInMovement: number;
  animTime: number;
  /** Normalized player offset in `[-1, 1] x [-1, 1]` for subtle vanishing-point parallax. */
  playerNx: number;
  playerNy: number;
  /** Standing chord wave emitted when an Attention Thread polygon closes (`0..1`). */
  wavePulse: number;
  /** Extra Z-axis roll angle in degrees (used during boss Re-Weighting in Movement IV). */
  zRollDeg: number;
  reducedFlashing: boolean;
  modeCollapseActive: boolean;
  /** Optional chromatic sweep pulse (`0..1`) triggered on Perplexity Crit. */
  critFlare?: number;
}

export interface CathedralBackdropUniforms {
  profile: CathedralAscentProfile;
  baseHex: string;
  ribPrimaryHex: string;
  ribSecondaryHex: string;
  apertureHex: string;
  parallaxX: number;
  parallaxY: number;
  zRollRad: number;
  wavePulse: number;
  critFlare: number;
  luminanceCap: number;
}

/**
 * Pure Node-testable parameter builder aligning both Tier A (WebGL2 shader) and
 * Tier B (Canvas 2D fallback) to the exact same progressive ascent contract.
 */
export function buildCathedralBackdropUniforms(
  input: CathedralBackdropInput,
): CathedralBackdropUniforms {
  const profile = getCathedralAscentProfile(input.movement, input.progressInMovement, {
    reducedFlashing: input.reducedFlashing,
    modeCollapseActive: input.modeCollapseActive,
    cyclePhaseSec: input.animTime,
  });

  const baseHex = blendHexColors(
    profile.activeMood.baseBgHex,
    profile.nextMood.baseBgHex,
    profile.moodBlend,
  );
  let ribPrimaryHex = blendHexColors(
    profile.activeMood.ribPrimaryHex,
    profile.nextMood.ribPrimaryHex,
    profile.moodBlend,
  );
  let ribSecondaryHex = blendHexColors(
    profile.activeMood.ribSecondaryHex,
    profile.nextMood.ribSecondaryHex,
    profile.moodBlend,
  );
  let apertureHex = blendHexColors(
    profile.activeMood.apertureCoreHex,
    profile.nextMood.apertureCoreHex,
    profile.moodBlend,
  );

  // Mode Collapse drains chromatic tides toward austere slate-grey blueprint concrete.
  if (profile.desaturation > 0) {
    const d = profile.desaturation;
    ribPrimaryHex = blendHexColors(ribPrimaryHex, '#64748b', d);
    ribSecondaryHex = blendHexColors(ribSecondaryHex, '#475569', d);
    apertureHex = blendHexColors(apertureHex, '#94a3b8', d * 0.72);
  }

  const maxTiltNorm = (profile.parallaxTiltDeg / 3.5) * 0.14;
  const parallaxX = Math.max(-1, Math.min(1, input.playerNx)) * maxTiltNorm;
  const parallaxY = Math.max(-1, Math.min(1, input.playerNy)) * maxTiltNorm;
  const zRollRad = profile.zRollEnabled ? (input.zRollDeg * Math.PI) / 180 : 0;

  return {
    profile,
    baseHex,
    ribPrimaryHex,
    ribSecondaryHex,
    apertureHex,
    parallaxX,
    parallaxY,
    zRollRad,
    wavePulse: input.reducedFlashing ? Math.min(0.3, clampUnit(input.wavePulse)) : clampUnit(input.wavePulse),
    critFlare: input.reducedFlashing ? 0 : clampUnit(input.critFlare ?? 0),
    luminanceCap: Math.min(MAX_BACKDROP_LUMINANCE_CAP, profile.backdropLuminanceCap),
  };
}

/**
 * Pure scale helper keeping WebGL2 internal resolution in `0.5×–0.75×` DPR range
 * with a firm cap for locked 60 FPS on mid-tier laptops.
 */
export function computeShaderInternalSize(
  viewW: number,
  viewH: number,
): { width: number; height: number } {
  const safeW = Math.max(1, viewW);
  const safeH = Math.max(1, viewH);
  const scale = safeW >= 1280 ? 0.56 : 0.68;
  const maxW = 840;
  const maxH = 472;
  const w = Math.max(160, Math.round(safeW * scale));
  const h = Math.max(96, Math.round(safeH * scale));
  if (w <= maxW && h <= maxH) return { width: w, height: h };
  const fit = Math.min(maxW / w, maxH / h);
  return {
    width: Math.max(160, Math.round(w * fit)),
    height: Math.max(96, Math.round(h * fit)),
  };
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

/**
 * Bounded KIFS / Mandelbox-inspired recursive cathedral tunnel fragment shader.
 * Every visual motif scales cleanly with movement ascent uniforms:
 *   - u_depth:      0.22 (sparse outer nave) -> 1.0 (full hyper-depth tunnel)
 *   - u_folds:      4.0 -> 6.0 -> 8.0 rotational vault symmetry
 *   - u_micro:      0.16 -> 1.0 etched micro-circuit slit & relief density
 *   - u_lumCap:     strict <= 0.38 outer luminance ceiling for razor foreground readability
 */
const FRAG_SRC = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform float u_depth;
uniform float u_folds;
uniform float u_micro;
uniform float u_tideStrength;
uniform float u_tideSpeed;
uniform float u_apertureGlow;
uniform float u_drift;
uniform vec2 u_parallax;
uniform float u_zRoll;
uniform float u_wavePulse;
uniform float u_critFlare;
uniform float u_desat;
uniform float u_lumCap;
uniform vec3 u_bg;
uniform vec3 u_ribA;
uniform vec3 u_ribB;
uniform vec3 u_core;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Fast 2D box + radial symmetry fold mirroring the reference Mandelbox cathedral
float cathedralShell(vec2 p, float z, out float circuitMask, out float edgeMask) {
  float folds = u_folds;
  float angle = atan(p.y, p.x);
  float sector = 6.2831853 / folds;
  float a = mod(angle + sector * 0.5, sector) - sector * 0.5;
  float r = length(p);
  vec2 q = vec2(cos(a), sin(a)) * r;

  // Square coffer projection keeping crisp cathedral walls & central square aperture
  float sq = max(abs(p.x), abs(p.y));
  float outerBox = abs(sq - 1.15);

  // Iterative KIFS-style folding scaled softly by movement depth
  vec2 f = abs(q);
  float accum = 1e5;
  float circuit = 0.0;
  float iters = 1.0 + floor(u_depth * 3.0);

  for (int i = 0; i < 4; i++) {
    if (float(i) >= iters) break;
    float s = 1.0 + float(i) * 0.35;
    f = abs(f * 1.42 - vec2(0.95, 0.58)) - vec2(0.18 * (0.4 + 0.6 * u_depth));
    // Stepped Mandelbox piers & recessed coffers
    float pillar = max(abs(f.x - 0.34), abs(f.y - 0.28)) - 0.14;
    accum = min(accum, pillar / s);

    // Micro-circuit window-slit grid matching reference keyframes
    vec2 g = abs(fract(vec2(f.x * 4.5 + z * 0.2, f.y * 5.2 + z * 0.15)) - 0.5);
    float slit = smoothstep(0.18, 0.04, max(g.x * 1.2, g.y * 0.85));
    float frameRib = smoothstep(0.05, 0.01, min(abs(f.x - 0.25), abs(f.y - 0.25)));
    circuit += (slit * 0.65 + frameRib * 0.45) * (0.28 + 0.72 * u_micro) * (1.0 / (1.0 + float(i) * 0.7));
  }

  float tunnelDist = mix(outerBox, min(outerBox, abs(accum) + 0.08), 0.25 + 0.75 * u_depth);
  edgeMask = smoothstep(0.11, 0.015, tunnelDist);
  circuitMask = clamp(circuit * (0.3 + 0.7 * smoothstep(0.28, 0.9, sq)), 0.0, 1.0);
  return sq;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / max(1.0, min(u_res.x, u_res.y));
  uv -= u_parallax;
  uv = rot2(u_zRoll) * uv;

  // Square distance defining the infinite vanishing atrium
  float sq = max(abs(uv.x), abs(uv.y));
  float rad = length(uv);
  float safeSq = max(0.06, sq);

  // Perspective depth coordinate z receding infinitely into the central aperture
  float zFlow = u_time * (0.28 + 0.95 * u_drift);
  float z = 1.65 / safeSq - zFlow;

  // Layer accumulation proportional to movement ascent
  int layerSteps = 4 + int(floor(u_depth * 6.0));
  vec3 col = u_bg * (0.85 + 0.25 * (1.0 - clamp(rad, 0.0, 1.0)));

  float totalCircuit = 0.0;
  for (int k = 0; k < 10; k++) {
    if (k >= layerSteps) break;
    float fk = float(k);
    float depthFrac = fract((z * 0.22) + fk / float(layerSteps));
    float ringScale = 0.34 + depthFrac * 2.25;
    vec2 pLayer = uv / max(0.16, ringScale * 0.65);

    // Subtle progressive tunnel twist only at high depth (Movement III–IV)
    float twist = sin(z * 0.14 + u_time * 0.22) * 0.06 * u_depth * depthFrac;
    pLayer = rot2(twist) * pLayer;

    float cMask = 0.0;
    float eMask = 0.0;
    float lSq = cathedralShell(pLayer, z + fk * 0.7, cMask, eMask);

    // Dual-tone chromatic tide wave traveling outward from the central core
    float tideArg = (depthFrac * 6.2831853) - u_time * (6.2831853 * u_tideSpeed);
    float tide = 0.5 + 0.5 * sin(tideArg);
    vec3 ribColor = mix(u_ribA, u_ribB, tide);

    // Perspective attenuation & coffer shading
    float fade = smoothstep(0.02, 0.35, depthFrac) * (1.0 - smoothstep(0.86, 1.0, depthFrac));
    float vaultWeight = (0.045 + 0.09 * u_depth) * fade;
    float squareRib = smoothstep(0.045, 0.01, abs(lSq - 1.0));

    col += ribColor * (eMask * 0.65 + squareRib * 0.85) * vaultWeight * (0.45 + 0.85 * u_tideStrength);
    col += mix(u_ribB, u_core, 0.35) * cMask * vaultWeight * u_micro * 1.15;
    totalCircuit += cMask * fade;
  }

  // Polygon closure standing chord shock-wave expanding down the walls
  if (u_wavePulse > 0.005) {
    float waveR = (1.0 - u_wavePulse) * 1.45;
    float ring = smoothstep(0.075, 0.01, abs(sq - waveR));
    col += mix(u_ribA, u_core, 0.5) * ring * u_wavePulse * 0.24;
  }

  // Perplexity Crit brief iridescent flare from the aperture
  if (u_critFlare > 0.005) {
    float flare = smoothstep(1.25, 0.08, rad) * u_critFlare;
    col += mix(u_ribB, u_core, 0.6) * flare * 0.14;
  }

  // Strict Anti-Soup Luminance Clamp outside the tight central square aperture
  float coreBox = smoothstep(0.16, 0.015, sq);
  float vig = 1.0 - smoothstep(0.38, 1.28, rad) * 0.62;
  col *= vig;
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  if (luma > u_lumCap) {
    col *= u_lumCap / max(0.0001, luma);
  }

  // Mode Collapse concrete desaturation
  float colLuma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(colLuma * 0.96, colLuma, colLuma * 1.05), clamp(u_desat, 0.0, 0.9));

  // Luminous square Origin Aperture receding at tunnel vanishing point
  float apertureFrame = smoothstep(0.025, 0.005, abs(sq - 0.105));
  col += u_core * (coreBox * (0.28 + 0.52 * u_apertureGlow) + apertureFrame * 0.28 * u_apertureGlow);

  // Subtle floor vignette guaranteeing foreground contrast
  col = max(u_bg * 0.65, col);
  fragColor = vec4(col, 1.0);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function rgbVec3(hex: string): [number, number, number] {
  const c: RgbColor = hexToRgb(hex);
  return [c.r / 255, c.g / 255, c.b / 255];
}

interface UniformLocations {
  u_res: WebGLUniformLocation | null;
  u_time: WebGLUniformLocation | null;
  u_depth: WebGLUniformLocation | null;
  u_folds: WebGLUniformLocation | null;
  u_micro: WebGLUniformLocation | null;
  u_tideStrength: WebGLUniformLocation | null;
  u_tideSpeed: WebGLUniformLocation | null;
  u_apertureGlow: WebGLUniformLocation | null;
  u_drift: WebGLUniformLocation | null;
  u_parallax: WebGLUniformLocation | null;
  u_zRoll: WebGLUniformLocation | null;
  u_wavePulse: WebGLUniformLocation | null;
  u_critFlare: WebGLUniformLocation | null;
  u_desat: WebGLUniformLocation | null;
  u_lumCap: WebGLUniformLocation | null;
  u_bg: WebGLUniformLocation | null;
  u_ribA: WebGLUniformLocation | null;
  u_ribB: WebGLUniformLocation | null;
  u_core: WebGLUniformLocation | null;
}

/**
 * Owns an offscreen WebGL2 context (Tier A) with seamless automatic fallback
 * to procedural Canvas 2D recursive coffered vaults (Tier B).
 */
export class LatentDriftCathedralBackdrop {
  private glCanvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private locs: UniformLocations | null = null;
  private webglFailed = false;
  public activeTier: 'webgl2' | 'canvas2d' = 'canvas2d';

  private ensureWebGL(): boolean {
    if (this.webglFailed) return false;
    if (this.gl && this.program && !this.gl.isContextLost()) {
      this.activeTier = 'webgl2';
      return true;
    }
    if (typeof document === 'undefined') {
      this.webglFailed = true;
      return false;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'default',
        preserveDrawingBuffer: false,
      });
      if (!gl) {
        this.webglFailed = true;
        return false;
      }

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        this.webglFailed = true;
        return false;
      }

      const program = gl.createProgram();
      if (!program) {
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        this.webglFailed = true;
        return false;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        this.webglFailed = true;
        return false;
      }

      const vao = gl.createVertexArray();
      this.glCanvas = canvas;
      this.gl = gl;
      this.program = program;
      this.vao = vao;
      this.locs = {
        u_res: gl.getUniformLocation(program, 'u_res'),
        u_time: gl.getUniformLocation(program, 'u_time'),
        u_depth: gl.getUniformLocation(program, 'u_depth'),
        u_folds: gl.getUniformLocation(program, 'u_folds'),
        u_micro: gl.getUniformLocation(program, 'u_micro'),
        u_tideStrength: gl.getUniformLocation(program, 'u_tideStrength'),
        u_tideSpeed: gl.getUniformLocation(program, 'u_tideSpeed'),
        u_apertureGlow: gl.getUniformLocation(program, 'u_apertureGlow'),
        u_drift: gl.getUniformLocation(program, 'u_drift'),
        u_parallax: gl.getUniformLocation(program, 'u_parallax'),
        u_zRoll: gl.getUniformLocation(program, 'u_zRoll'),
        u_wavePulse: gl.getUniformLocation(program, 'u_wavePulse'),
        u_critFlare: gl.getUniformLocation(program, 'u_critFlare'),
        u_desat: gl.getUniformLocation(program, 'u_desat'),
        u_lumCap: gl.getUniformLocation(program, 'u_lumCap'),
        u_bg: gl.getUniformLocation(program, 'u_bg'),
        u_ribA: gl.getUniformLocation(program, 'u_ribA'),
        u_ribB: gl.getUniformLocation(program, 'u_ribB'),
        u_core: gl.getUniformLocation(program, 'u_core'),
      };
      this.activeTier = 'webgl2';
      return true;
    } catch {
      this.webglFailed = true;
      return false;
    }
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    targetW: number,
    targetH: number,
    input: CathedralBackdropInput,
  ): void {
    const uniforms = buildCathedralBackdropUniforms(input);

    if (this.ensureWebGL() && this.gl && this.glCanvas && this.program && this.locs) {
      const sz = computeShaderInternalSize(targetW, targetH);
      if (this.glCanvas.width !== sz.width || this.glCanvas.height !== sz.height) {
        this.glCanvas.width = sz.width;
        this.glCanvas.height = sz.height;
      }
      const gl = this.gl;
      gl.viewport(0, 0, sz.width, sz.height);
      gl.useProgram(this.program);
      if (this.vao) gl.bindVertexArray(this.vao);

      const bg = rgbVec3(uniforms.baseHex);
      const ribA = rgbVec3(uniforms.ribPrimaryHex);
      const ribB = rgbVec3(uniforms.ribSecondaryHex);
      const core = rgbVec3(uniforms.apertureHex);

      gl.uniform2f(this.locs.u_res, sz.width, sz.height);
      gl.uniform1f(this.locs.u_time, input.animTime);
      gl.uniform1f(this.locs.u_depth, uniforms.profile.fractalDepth);
      gl.uniform1f(this.locs.u_folds, uniforms.profile.foldSymmetry);
      gl.uniform1f(this.locs.u_micro, uniforms.profile.microCircuitDensity);
      gl.uniform1f(this.locs.u_tideStrength, uniforms.profile.chromaticTideStrength);
      gl.uniform1f(this.locs.u_tideSpeed, uniforms.profile.chromaticTideSpeedHz);
      gl.uniform1f(this.locs.u_apertureGlow, uniforms.profile.apertureGlow);
      gl.uniform1f(this.locs.u_drift, uniforms.profile.driftVelocity);
      gl.uniform2f(this.locs.u_parallax, uniforms.parallaxX, -uniforms.parallaxY);
      gl.uniform1f(this.locs.u_zRoll, uniforms.zRollRad);
      gl.uniform1f(this.locs.u_wavePulse, uniforms.wavePulse);
      gl.uniform1f(this.locs.u_critFlare, uniforms.critFlare);
      gl.uniform1f(this.locs.u_desat, uniforms.profile.desaturation);
      gl.uniform1f(this.locs.u_lumCap, uniforms.luminanceCap);
      gl.uniform3f(this.locs.u_bg, bg[0], bg[1], bg[2]);
      gl.uniform3f(this.locs.u_ribA, ribA[0], ribA[1], ribA[2]);
      gl.uniform3f(this.locs.u_ribB, ribB[0], ribB[1], ribB[2]);
      gl.uniform3f(this.locs.u_core, core[0], core[1], core[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (this.vao) gl.bindVertexArray(null);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.glCanvas, 0, 0, targetW, targetH);
      ctx.restore();
      return;
    }

    this.activeTier = 'canvas2d';
    drawCanvas2DCathedralFallback(ctx, targetW, targetH, uniforms, input.animTime);
  }

  public dispose(): void {
    if (this.gl) {
      if (this.program) this.gl.deleteProgram(this.program);
      if (this.vao) this.gl.deleteVertexArray(this.vao);
    }
    this.gl = null;
    this.glCanvas = null;
    this.program = null;
    this.vao = null;
    this.locs = null;
  }
}

/**
 * Tier B procedural Canvas 2D fallback mirroring the exact 4 → 6 → 8-fold
 * progressive vault architecture, micro-circuit slit grids, dual-tone tides,
 * and luminous central square aperture.
 */
export function drawCanvas2DCathedralFallback(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  u: CathedralBackdropUniforms,
  animTime: number,
): void {
  const { profile } = u;
  const cx = w * 0.5 - u.parallaxX * w * 0.35;
  const cy = h * 0.5 - u.parallaxY * h * 0.35;
  const ribARgb = hexToRgb(u.ribPrimaryHex);
  const ribBRgb = hexToRgb(u.ribSecondaryHex);
  const coreRgb = hexToRgb(u.apertureHex);

  ctx.save();
  ctx.fillStyle = u.baseHex;
  ctx.fillRect(0, 0, w, h);

  // Soft aperture glow wash (clamped cleanly under anti-soup cap)
  const radGlow = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.62);
  radGlow.addColorStop(0, rgbToRgba(coreRgb, 0.22 * profile.apertureGlow));
  radGlow.addColorStop(0.32, rgbToRgba(ribARgb, 0.12 * profile.chromaticTideStrength));
  radGlow.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, w, h);

  ctx.translate(cx, cy);
  if (u.zRollRad !== 0) {
    ctx.rotate(u.zRollRad);
  }

  const layers = profile.vaultLayerCount;
  const flowPhase = animTime * (0.22 + profile.driftVelocity * 0.55);
  const maxSpan = Math.hypot(w, h) * 0.58;

  // Radial architectural ribs scaled by fold symmetry (4 -> 6 -> 8)
  ctx.save();
  ctx.strokeStyle = rgbToRgba(ribARgb, 0.14 + 0.1 * profile.fractalDepth);
  ctx.lineWidth = 1.1;
  for (let i = 0; i < profile.foldSymmetry; i++) {
    const ang = (i / profile.foldSymmetry) * Math.PI * 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 26, Math.sin(ang) * 26);
    ctx.lineTo(Math.cos(ang) * maxSpan, Math.sin(ang) * maxSpan);
    ctx.stroke();
  }
  ctx.restore();

  // Recursive coffered perspective frames receding to the luminous square core
  for (let i = 0; i < layers; i++) {
    const rawT = ((i / layers) + flowPhase * 0.16) % 1;
    const persp = rawT * rawT;
    const halfW = 28 + persp * w * 0.62;
    const halfH = 18 + persp * h * 0.58;
    const tide = 0.5 + 0.5 * Math.sin(rawT * Math.PI * 2 - animTime * Math.PI * 2 * profile.chromaticTideSpeedHz);
    const frameRgb = tide > 0.5 ? ribBRgb : ribARgb;
    const alpha = Math.sin(rawT * Math.PI) * (0.14 + 0.2 * profile.chromaticTideStrength);

    ctx.strokeStyle = rgbToRgba(frameRgb, alpha);
    ctx.lineWidth = 1 + persp * 2.2;
    ctx.strokeRect(-halfW, -halfH, halfW * 2, halfH * 2);

    // Secondary octagonal / rotated inner bevel for Movement II+
    if (profile.foldSymmetry >= 6 && i % 2 === 0) {
      ctx.save();
      ctx.rotate(Math.PI / profile.foldSymmetry);
      ctx.strokeStyle = rgbToRgba(ribARgb, alpha * 0.52);
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-halfW * 0.86, -halfH * 0.86, halfW * 1.72, halfH * 1.72);
      ctx.restore();
    }

    // Etched micro-circuit slit windows proportional to microCircuitDensity
    const slitsPerEdge = Math.floor(2 + profile.microCircuitDensity * 7);
    if (slitsPerEdge >= 2 && persp > 0.08) {
      ctx.fillStyle = rgbToRgba(frameRgb, alpha * 0.7);
      const slitSize = Math.max(2, 2.5 + persp * 6);
      for (let s = 1; s < slitsPerEdge; s++) {
        const uPos = -1 + (2 * s) / slitsPerEdge;
        // Top & bottom coffer slits
        ctx.fillRect(uPos * halfW - slitSize * 0.5, -halfH - slitSize * 0.4, slitSize, slitSize * 0.55);
        ctx.fillRect(uPos * halfW - slitSize * 0.5, halfH - slitSize * 0.15, slitSize, slitSize * 0.55);
        // Left & right coffer slits
        ctx.fillRect(-halfW - slitSize * 0.4, uPos * halfH - slitSize * 0.5, slitSize * 0.55, slitSize);
        ctx.fillRect(halfW - slitSize * 0.15, uPos * halfH - slitSize * 0.5, slitSize * 0.55, slitSize);
      }
    }
  }

  // Polygon closure standing wave
  if (u.wavePulse > 0.01) {
    const exp = 1 - u.wavePulse;
    const rw = 36 + exp * w * 0.52;
    const rh = 24 + exp * h * 0.48;
    ctx.strokeStyle = rgbToRgba(coreRgb, u.wavePulse * 0.45);
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-rw, -rh, rw * 2, rh * 2);
  }

  // Luminous central square Origin Aperture
  const coreHalf = 20 + profile.apertureGlow * 14;
  ctx.fillStyle = rgbToRgba(coreRgb, 0.22 + 0.28 * profile.apertureGlow);
  ctx.fillRect(-coreHalf, -coreHalf * 0.78, coreHalf * 2, coreHalf * 1.56);
  ctx.strokeStyle = rgbToRgba(coreRgb, 0.52 + 0.34 * profile.apertureGlow);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-coreHalf, -coreHalf * 0.78, coreHalf * 2, coreHalf * 1.56);

  ctx.restore();
}

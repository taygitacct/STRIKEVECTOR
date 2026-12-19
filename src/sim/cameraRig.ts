/**
 * HD-2D Overhaul — Phase 5 Camera Choreography, Hitstop & Trauma² Shake Rig
 * (`src/sim/cameraRig.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/05-hd2d-camera-choreography-and-battle-transitions.md`:
 * - Named `CameraPreset` spring-damped transitions (frame-rate independent)
 * - Hitstop durations: light `0ms`, heavy `45ms`, break `100ms`, boss_ko `200ms`
 * - Trauma² shake (Squirrel Eiserloh model) driven by smooth deterministic multi-sine noise
 * - Unshaken DoF focus pivot strictly separated from shaken camera position
 * - Arena bounds clamping to keep ultrawide `21:9` frames inside map geometry
 */

import type { CameraPreset } from './contracts.ts';

export type HitstopWeight = 'light' | 'heavy' | 'break' | 'boss_ko';

export const HITSTOP_DURATIONS_SEC: Readonly<Record<HitstopWeight, number>> = {
  light: 0,
  heavy: 0.045,
  break: 0.1,
  boss_ko: 0.2,
};

export interface CameraRigOutput {
  /** Unshaken target pivot — ALWAYS lock DoF focus distance to this! */
  pivotX: number;
  pivotY: number;
  pivotZ: number;
  /** Camera world position INCLUDING trauma² shake offset. */
  camX: number;
  camY: number;
  camZ: number;
  /** Current interpolated preset scalars. */
  pitchDeg: number;
  yawDeg: number;
  fovDeg: number;
  distance: number;
  dofBlurScale: number;
  letterboxRatio: number;
  /** Shake amplitude `[0..1]` (`trauma² * shakeScale`). */
  shakeAmplitude: number;
  /** True while gameplay sim should remain frozen for hitstop impact crunch. */
  hitstopFrozen: boolean;
  /** Effective time scale (`0` during hitstop, `0.25` during boss KO tail, else `1`). */
  timeScale: number;
}

export interface CameraArenaBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Horizontal half-span kept away from outer edge (e.g., `6.5` for `21:9`). */
  marginX?: number;
  marginZ?: number;
}

function dampValue(current: number, target: number, stiffness: number, dt: number): number {
  const k = Math.max(0.5, stiffness);
  return current + (target - current) * (1 - Math.exp(-k * dt));
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Deterministic smooth pseudo-noise in `[-1, 1]` for camera shake (zero `Math.random()`). */
function smoothShakeNoise(timeSec: number, seedOffset: number): number {
  const t = timeSec * 29.0 + seedOffset;
  return (
    Math.sin(t) * 0.55 +
    Math.sin(t * 2.13 + 1.7) * 0.3 +
    Math.sin(t * 3.71 + 4.1) * 0.15
  );
}

/**
 * Clamp look-at pivot within arena bounds so ultrawide (`21:9`) viewports avoid
 * exposing empty void outside tile map geometry.
 */
export function clampCameraPivot(
  x: number,
  z: number,
  bounds?: CameraArenaBounds,
): { x: number; z: number } {
  if (!bounds) return { x, z };
  const mx = bounds.marginX ?? 0;
  const mz = bounds.marginZ ?? 0;
  const loX = bounds.minX + mx;
  const hiX = bounds.maxX - mx;
  const loZ = bounds.minZ + mz;
  const hiZ = bounds.maxZ - mz;
  return {
    x: loX <= hiX ? clamp(x, loX, hiX) : (bounds.minX + bounds.maxX) * 0.5,
    z: loZ <= hiZ ? clamp(z, loZ, hiZ) : (bounds.minZ + bounds.maxZ) * 0.5,
  };
}

export class CameraChoreographyRig {
  private targetPreset: CameraPreset;
  private pitchDeg: number;
  private yawDeg: number;
  private fovDeg: number;
  private distance: number;
  private lookX: number;
  private lookY: number;
  private lookZ: number;
  private dofBlurScale: number;
  private letterboxRatio: number;

  private pivotX = 0;
  private pivotY = 0;
  private pivotZ = 0;

  private trauma = 0;
  private traumaDecayPerSec = 2.1;
  private shakeScale = 1.0; // accessibility multiplier [0..1]
  private shakeTimeSec = 0;

  private hitstopRemaining = 0;
  private slowMoRemaining = 0;
  private slowMoScale = 0.25;

  public readonly output: CameraRigOutput;

  constructor(initialPreset: CameraPreset) {
    this.targetPreset = initialPreset;
    this.pitchDeg = initialPreset.pitchDeg;
    this.yawDeg = initialPreset.yawDeg;
    this.fovDeg = initialPreset.fovDeg;
    this.distance = initialPreset.distance;
    this.lookX = initialPreset.lookOffset[0];
    this.lookY = initialPreset.lookOffset[1];
    this.lookZ = initialPreset.lookOffset[2];
    this.dofBlurScale = initialPreset.dofEnabled ? initialPreset.dofBlurScale : 0;
    this.letterboxRatio = initialPreset.letterboxRatio;

    this.output = {
      pivotX: 0,
      pivotY: 0,
      pivotZ: 0,
      camX: 0,
      camY: 10,
      camZ: 10,
      pitchDeg: this.pitchDeg,
      yawDeg: this.yawDeg,
      fovDeg: this.fovDeg,
      distance: this.distance,
      dofBlurScale: this.dofBlurScale,
      letterboxRatio: this.letterboxRatio,
      shakeAmplitude: 0,
      hitstopFrozen: false,
      timeScale: 1,
    };
  }

  public setTargetPreset(preset: CameraPreset): void {
    this.targetPreset = preset;
  }

  public setShakeScale(scale: number): void {
    this.shakeScale = clamp(Number.isFinite(scale) ? scale : 1, 0, 1);
  }

  public getShakeScale(): number {
    return this.shakeScale;
  }

  public addTrauma(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.trauma = clamp(this.trauma + amount, 0, 1);
  }

  public getTrauma(): number {
    return this.trauma;
  }

  public triggerHitstop(weight: HitstopWeight): void {
    const dur = HITSTOP_DURATIONS_SEC[weight];
    if (dur <= 0) return;
    this.hitstopRemaining = Math.max(this.hitstopRemaining, dur);
    if (weight === 'boss_ko') {
      this.slowMoRemaining = Math.max(this.slowMoRemaining, 0.3);
      this.addTrauma(0.75);
    } else if (weight === 'break') {
      this.addTrauma(0.55);
    } else if (weight === 'heavy') {
      this.addTrauma(0.28);
    }
  }

  public snapTo(targetX: number, targetY: number, targetZ: number, preset?: CameraPreset): void {
    if (preset) {
      this.targetPreset = preset;
      this.pitchDeg = preset.pitchDeg;
      this.yawDeg = preset.yawDeg;
      this.fovDeg = preset.fovDeg;
      this.distance = preset.distance;
      this.lookX = preset.lookOffset[0];
      this.lookY = preset.lookOffset[1];
      this.lookZ = preset.lookOffset[2];
      this.dofBlurScale = preset.dofEnabled ? preset.dofBlurScale : 0;
      this.letterboxRatio = preset.letterboxRatio;
    }
    this.pivotX = targetX;
    this.pivotY = targetY;
    this.pivotZ = targetZ;
    this.writeOutput();
  }

  public step(
    targetX: number,
    targetY: number,
    targetZ: number,
    dt: number,
    bounds?: CameraArenaBounds,
  ): CameraRigOutput {
    const safeDt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    this.shakeTimeSec += safeDt;

    // Hitstop & slow-mo tail timer decay
    let hitstopFrozen = false;
    let timeScale = 1.0;
    if (this.hitstopRemaining > 0) {
      this.hitstopRemaining = Math.max(0, this.hitstopRemaining - safeDt);
      hitstopFrozen = true;
      timeScale = 0;
    } else if (this.slowMoRemaining > 0) {
      this.slowMoRemaining = Math.max(0, this.slowMoRemaining - safeDt);
      timeScale = this.slowMoScale;
    }

    // Trauma decays linearly; shake amplitude scales quadratically (trauma²)
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - this.traumaDecayPerSec * safeDt);
    }

    const p = this.targetPreset;
    const clamped = clampCameraPivot(targetX, targetZ, bounds);
    const k = p.springStiffness;
    this.pivotX = dampValue(this.pivotX, clamped.x, k, safeDt);
    this.pivotY = dampValue(this.pivotY, targetY, k, safeDt);
    this.pivotZ = dampValue(this.pivotZ, clamped.z, k, safeDt);

    const presetDof = p.dofEnabled ? p.dofBlurScale : 0;
    this.pitchDeg = dampValue(this.pitchDeg, p.pitchDeg, k, safeDt);
    this.yawDeg = dampValue(this.yawDeg, p.yawDeg, k, safeDt);
    this.fovDeg = dampValue(this.fovDeg, p.fovDeg, k, safeDt);
    this.distance = dampValue(this.distance, p.distance, k, safeDt);
    this.lookX = dampValue(this.lookX, p.lookOffset[0], k, safeDt);
    this.lookY = dampValue(this.lookY, p.lookOffset[1], k, safeDt);
    this.lookZ = dampValue(this.lookZ, p.lookOffset[2], k, safeDt);
    this.dofBlurScale = dampValue(this.dofBlurScale, presetDof, k, safeDt);
    this.letterboxRatio = dampValue(this.letterboxRatio, p.letterboxRatio, k, safeDt);

    this.output.hitstopFrozen = hitstopFrozen;
    this.output.timeScale = timeScale;
    this.writeOutput();
    return this.output;
  }

  private writeOutput(): void {
    const pitchRad = (this.pitchDeg * Math.PI) / 180;
    const yawRad = (this.yawDeg * Math.PI) / 180;
    const horiz = Math.cos(pitchRad) * this.distance;

    // Unshaken pivot strictly locked for DoF focus distance.
    const lx = this.pivotX + this.lookX;
    const ly = this.pivotY + this.lookY;
    const lz = this.pivotZ + this.lookZ;

    // Quadratic trauma shake with accessibility slider.
    const shakeAmp = this.trauma * this.trauma * this.shakeScale;
    const shakeX = shakeAmp > 0 ? smoothShakeNoise(this.shakeTimeSec, 1.3) * shakeAmp * 0.65 : 0;
    const shakeY = shakeAmp > 0 ? smoothShakeNoise(this.shakeTimeSec, 19.7) * shakeAmp * 0.45 : 0;
    const shakeZ = shakeAmp > 0 ? smoothShakeNoise(this.shakeTimeSec, 43.1) * shakeAmp * 0.35 : 0;

    this.output.pivotX = lx;
    this.output.pivotY = ly;
    this.output.pivotZ = lz;
    this.output.camX = lx + Math.sin(yawRad) * horiz + shakeX;
    this.output.camY = ly + Math.sin(pitchRad) * this.distance + shakeY;
    this.output.camZ = lz + Math.cos(yawRad) * horiz + shakeZ;
    this.output.pitchDeg = this.pitchDeg;
    this.output.yawDeg = this.yawDeg;
    this.output.fovDeg = this.fovDeg;
    this.output.distance = this.distance;
    this.output.dofBlurScale = this.dofBlurScale;
    this.output.letterboxRatio = this.letterboxRatio;
    this.output.shakeAmplitude = shakeAmp;
  }
}

/**
 * Compute smooth cubic ease-out progress for in-place/curtain battle transitions.
 */
export function computeTransitionEaseOut(elapsedSec: number, durationSec: number): number {
  if (durationSec <= 0) return 1;
  const t = clamp(elapsedSec / durationSec, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

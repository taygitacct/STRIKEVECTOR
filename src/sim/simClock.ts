/**
 * HD-2D Overhaul — Phase 3 Fixed-Timestep Accumulator & Deterministic RNG
 * (`src/sim/simClock.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/06-spatial-partitioning-and-fixed-timestep-sim.md`
 * and reuses the FNV-1a + Mulberry32 PRNG conventions of `src/game/seededChallenges.ts`.
 */

import {
  DEFAULT_SIM_CLOCK_CONFIG,
  type EntitySoA,
  type SimClockConfig,
} from './contracts.ts';

export interface SimClockStepResult {
  steps: number;
  alpha: number;
  clampedDt: number;
  droppedTime: number;
}

/**
 * Reusable fixed-timestep accumulator (`1/60 s` default, `dt <= 0.1 s`,
 * `maxStepsPerFrame = 5`). Mutates a single reusable result object in
 * `advance()` to guarantee zero per-frame heap allocations.
 */
export class FixedTimestepAccumulator {
  public readonly fixedDt: number;
  public readonly maxFrameDt: number;
  public readonly maxStepsPerFrame: number;

  private accumulator = 0;
  private totalSteps = 0;
  private totalDroppedTime = 0;
  private lastAlpha = 0;
  private readonly reusableResult: SimClockStepResult = {
    steps: 0,
    alpha: 0,
    clampedDt: 0,
    droppedTime: 0,
  };

  constructor(config: Partial<SimClockConfig> = {}) {
    const fixedDt = config.fixedDt ?? DEFAULT_SIM_CLOCK_CONFIG.fixedDt;
    const maxFrameDt = config.maxFrameDt ?? DEFAULT_SIM_CLOCK_CONFIG.maxFrameDt;
    const maxStepsPerFrame = config.maxStepsPerFrame ?? DEFAULT_SIM_CLOCK_CONFIG.maxStepsPerFrame;
    this.fixedDt = Number.isFinite(fixedDt) && fixedDt > 0 ? fixedDt : DEFAULT_SIM_CLOCK_CONFIG.fixedDt;
    this.maxFrameDt = Number.isFinite(maxFrameDt) && maxFrameDt > 0 ? maxFrameDt : DEFAULT_SIM_CLOCK_CONFIG.maxFrameDt;
    this.maxStepsPerFrame =
      Number.isFinite(maxStepsPerFrame) && maxStepsPerFrame >= 1
        ? Math.floor(maxStepsPerFrame)
        : DEFAULT_SIM_CLOCK_CONFIG.maxStepsPerFrame;
  }

  /** Advance clock by `rawDt` seconds and return the number of fixed ticks to run. */
  public step(rawDt: number): number {
    const safeRaw = Number.isFinite(rawDt) && rawDt > 0 ? rawDt : 0;
    const clampedDt = safeRaw > this.maxFrameDt ? this.maxFrameDt : safeRaw;
    this.accumulator += clampedDt;

    let steps = 0;
    while (this.accumulator + 1e-9 >= this.fixedDt && steps < this.maxStepsPerFrame) {
      this.accumulator -= this.fixedDt;
      if (this.accumulator < 0) this.accumulator = 0;
      steps += 1;
    }

    let droppedTime = 0;
    if (steps === this.maxStepsPerFrame && this.accumulator >= this.fixedDt) {
      // Spiral-of-death guard: discard excess backlog beyond one partial tick.
      const remainder = this.accumulator % this.fixedDt;
      droppedTime = this.accumulator - remainder;
      this.accumulator = remainder;
      this.totalDroppedTime += droppedTime;
    }

    this.totalSteps += steps;
    const alpha = this.accumulator / this.fixedDt;
    this.lastAlpha = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;

    this.reusableResult.steps = steps;
    this.reusableResult.alpha = this.lastAlpha;
    this.reusableResult.clampedDt = clampedDt;
    this.reusableResult.droppedTime = droppedTime;
    return steps;
  }

  /**
   * Advance clock and return step metadata. When `out` is omitted, returns an
   * internal reusable object (zero heap allocation; read before next `advance`).
   */
  public advance(rawDt: number, out?: SimClockStepResult): SimClockStepResult {
    this.step(rawDt);
    if (!out) return this.reusableResult;
    out.steps = this.reusableResult.steps;
    out.alpha = this.reusableResult.alpha;
    out.clampedDt = this.reusableResult.clampedDt;
    out.droppedTime = this.reusableResult.droppedTime;
    return out;
  }

  /** Clear pending accumulator time (call on pause/resume, modal close, or reset). */
  public reset(clearCounters = false): void {
    this.accumulator = 0;
    this.lastAlpha = 0;
    this.reusableResult.steps = 0;
    this.reusableResult.alpha = 0;
    this.reusableResult.clampedDt = 0;
    this.reusableResult.droppedTime = 0;
    if (clearCounters) {
      this.totalSteps = 0;
      this.totalDroppedTime = 0;
    }
  }

  public get alpha(): number {
    return this.lastAlpha;
  }

  public get pendingTime(): number {
    return this.accumulator;
  }

  public get stepsExecuted(): number {
    return this.totalSteps;
  }

  public get droppedTimeTotal(): number {
    return this.totalDroppedTime;
  }
}

/** Linear interpolation from previous fixed tick position to current position. */
export function lerpPrevCurr(prev: number, curr: number, alpha: number): number {
  return prev + (curr - prev) * alpha;
}

/** Copy `posX/Y/Z` into `prevX/Y/Z` for all alive slots before running a fixed tick. */
export function snapshotPrevPositions(soa: EntitySoA, limit = soa.capacity): void {
  const n = limit < soa.capacity ? limit : soa.capacity;
  const { alive, posX, posY, posZ, prevX, prevY, prevZ } = soa;
  for (let i = 0; i < n; i += 1) {
    if (alive[i] === 0) continue;
    prevX[i] = posX[i]!;
    prevY[i] = posY[i]!;
    prevZ[i] = posZ[i]!;
  }
}

/**
 * Deterministic FNV-1a 32-bit string hash -> unsigned 32-bit seed integer.
 * Matches `hashSeedCode` in `src/game/seededChallenges.ts`.
 */
export function hashSimSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG returning floats in `[0, 1)`.
 * Matches `createSeededRng` in `src/game/seededChallenges.ts`.
 */
export function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic SFC32 (Small Fast Chaotic) PRNG seeded from a single 32-bit integer
 * via SplitMix-style expansion. Fast and statistically strong for high-volume FX/swarms.
 */
export function createSfc32(seed: number): () => number {
  let s = seed >>> 0;
  const nextInit = (): number => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };

  let a = nextInit();
  let b = nextInit();
  let c = nextInit();
  let d = nextInit();

  const next = (): number => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };

  // Warm up 12 rounds to avoid correlated initial states for adjacent seeds.
  for (let i = 0; i < 12; i += 1) {
    next();
  }
  return next;
}

export interface SimRngStreams {
  readonly masterSeed: number;
  readonly simSeed: number;
  readonly fxSeed: number;
  /** Deterministic gameplay stream (Mulberry32) — spawns, drops, AI choices. */
  readonly simRng: () => number;
  /** Independent cosmetic stream (SFC32) — particles, dust, flicker, squash. */
  readonly fxRng: () => number;
}

/**
 * Build isolated `simRng` (gameplay) and `fxRng` (cosmetic) streams from a single
 * numeric or string master seed so visual FX never perturb deterministic replays.
 */
export function createSimRngStreams(masterSeed: number | string): SimRngStreams {
  const numeric = typeof masterSeed === 'string' ? hashSimSeed(masterSeed) : masterSeed >>> 0;
  const simSeed = (numeric ^ 0x51f15e01) >>> 0;
  const fxSeed = hashSimSeed(`${numeric}:fx`);
  return {
    masterSeed: numeric,
    simSeed,
    fxSeed,
    simRng: createMulberry32(simSeed),
    fxRng: createSfc32(fxSeed),
  };
}

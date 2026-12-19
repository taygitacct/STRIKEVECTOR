/**
 * HD-2D Overhaul — Phase 5 Audio Throttling, Pickup Pitch Chains & Equal-Power Crossfade
 * (`src/sim/audioThrottle.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from Web Audio,
 * `three`, `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/04-adaptive-audio-and-polyphony-throttling.md`.
 */

export type SfxVoiceClass =
  | 'pickup'
  | 'hit_normal'
  | 'death_pop'
  | 'critical_break'
  | 'dialog_blip'
  | 'boss_telegraph';

export interface VoiceClassBudget {
  readonly maxVoices: number;
  readonly cooldownMs: number;
  readonly reserved: boolean;
}

export const DEFAULT_VOICE_BUDGETS: Readonly<Record<SfxVoiceClass, VoiceClassBudget>> = {
  pickup: { maxVoices: 4, cooldownMs: 45, reserved: false },
  hit_normal: { maxVoices: 6, cooldownMs: 35, reserved: false },
  death_pop: { maxVoices: 4, cooldownMs: 50, reserved: false },
  critical_break: { maxVoices: 2, cooldownMs: 0, reserved: true },
  dialog_blip: { maxVoices: 1, cooldownMs: 45, reserved: false },
  boss_telegraph: { maxVoices: 2, cooldownMs: 200, reserved: true },
};

/** Pentatonic scale steps in semitones so rapid XP vacuums stay joyful and cohesive. */
export const PENTATONIC_PICKUP_SEMITONES: readonly number[] = [0, 2, 4, 7, 9, 12];

export interface PickupAudioConfig {
  cooldownMs: number;
  chainResetMs: number;
  maxVoices: number;
  semitoneSteps: readonly number[];
  gainDuckAtCap: number;
}

export const DEFAULT_PICKUP_AUDIO_CONFIG: Readonly<PickupAudioConfig> = {
  cooldownMs: 45,
  chainResetMs: 350,
  maxVoices: 4,
  semitoneSteps: PENTATONIC_PICKUP_SEMITONES,
  gainDuckAtCap: 0.65,
};

export interface PickupTriggerDecision {
  allowed: boolean;
  semitoneOffset: number;
  pitchRatio: number;
  gainMultiplier: number;
  chainStep: number;
}

/**
 * Rate-limited pentatonic pickup pitch-chain controller (Guide 04 §5).
 * Enforces `maxVoices = 4`, `cooldownMs = 45`, chain reset after `350 ms` idle,
 * and linear gain ducking as voice pool nears saturation.
 */
export class PickupPitchChainController {
  public readonly config: PickupAudioConfig;
  private lastTriggerMs = -1e9;
  private chainStep = 0;
  private readonly activeVoiceEndsMs: number[] = [];

  constructor(config: Partial<PickupAudioConfig> = {}) {
    this.config = {
      ...DEFAULT_PICKUP_AUDIO_CONFIG,
      ...config,
    };
  }

  public tryTrigger(nowMs: number, voiceDurationMs = 160): PickupTriggerDecision {
    // Prune expired voices first.
    let w = 0;
    for (let i = 0; i < this.activeVoiceEndsMs.length; i += 1) {
      if (this.activeVoiceEndsMs[i]! > nowMs) {
        this.activeVoiceEndsMs[w++] = this.activeVoiceEndsMs[i]!;
      }
    }
    this.activeVoiceEndsMs.length = w;

    // Reset pitch climb if chain has been idle long enough.
    if (nowMs - this.lastTriggerMs > this.config.chainResetMs) {
      this.chainStep = 0;
    }

    if (
      nowMs - this.lastTriggerMs < this.config.cooldownMs ||
      this.activeVoiceEndsMs.length >= this.config.maxVoices
    ) {
      return {
        allowed: false,
        semitoneOffset: 0,
        pitchRatio: 1,
        gainMultiplier: 0,
        chainStep: this.chainStep,
      };
    }

    const steps = this.config.semitoneSteps;
    const stepIdx = Math.min(this.chainStep, steps.length - 1);
    const semitoneOffset = steps[stepIdx] ?? 0;
    const pitchRatio = Math.pow(2, semitoneOffset / 12);
    const loadRatio = (this.activeVoiceEndsMs.length + 1) / Math.max(1, this.config.maxVoices);
    const gainMultiplier = 1 - (1 - this.config.gainDuckAtCap) * loadRatio;

    const currentStep = this.chainStep;
    this.chainStep = Math.min(steps.length - 1, this.chainStep + 1);
    this.lastTriggerMs = nowMs;
    this.activeVoiceEndsMs.push(nowMs + Math.max(20, voiceDurationMs));

    return {
      allowed: true,
      semitoneOffset,
      pitchRatio,
      gainMultiplier,
      chainStep: currentStep,
    };
  }

  public reset(): void {
    this.chainStep = 0;
    this.lastTriggerMs = -1e9;
    this.activeVoiceEndsMs.length = 0;
  }

  public get activeVoices(): number {
    return this.activeVoiceEndsMs.length;
  }
}

/**
 * Equal-power crossfade gains (`cos(t * π/2)`, `sin(t * π/2)`) preventing the
 * `-3 dB` center dip of linear fades (Guide 04 §4A).
 */
export function computeEqualPowerCrossfade(t: number): { a: number; b: number } {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const angle = clamped * (Math.PI * 0.5);
  return {
    a: Math.cos(angle),
    b: Math.sin(angle),
  };
}

/** Track exploration track playback offset across battle stinger cuts (Guide 04 §4B). */
export class MusicResumeTracker {
  private readonly offsets = new Map<string, number>();

  public saveOffset(trackId: string, offsetSec: number, loopDurationSec?: number): void {
    let val = Math.max(0, Number.isFinite(offsetSec) ? offsetSec : 0);
    if (loopDurationSec && loopDurationSec > 0) {
      val %= loopDurationSec;
    }
    this.offsets.set(trackId, val);
  }

  public getResumeOffset(trackId: string): number {
    return this.offsets.get(trackId) ?? 0;
  }

  public clear(trackId?: string): void {
    if (trackId) this.offsets.delete(trackId);
    else this.offsets.clear();
  }
}

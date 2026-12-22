/**
 * Pure input-buffering, coyote-time, and combo-queue helpers shared by
 * Core Arena (`engine.ts`) and standalone action shells (`BossPlayShell.tsx`).
 */

export const CORE_INPUT_BUFFER_SEC = {
  jump: 0.16,
  dash: 0.16,
  light: 0.18,
  heavy: 0.18,
  special: 0.18,
  shoot: 0.16,
  flask: 0.2,
} as const;

/** Coyote grace window after walking/falling off a platform ledge. */
export const COYOTE_TIME_SEC = 0.1;

/**
 * Decay multiplier applied to buffered presses while the player is locked in
 * hitstun, flask, dash/backstep/roll, riposte, active attack, or block.
 * Keeps presses alive across short locks so frame-1 follow-ups fire cleanly
 * without allowing stale presses from long locks to trigger unexpectedly.
 */
export const LOCKED_BUFFER_DECAY_SCALE = 0.35;

/**
 * Max buffer kept when a Dark Souls action is temporarily blocked by stamina,
 * letting imminent stamina regeneration catch presses made a few frames early.
 */
export const STAMINA_RETRY_BUFFER_SEC = 0.1;

export type ComboFollowUpAction = 'light1' | 'light2' | 'light3';

/** Timed input buffer durations (seconds) for Be the Boss (`BossPlayShell`). */
export const BOSS_PLAY_BUFFER_SEC = {
  jump: 0.16,
  primary: 0.16,
  special: 0.18,
  dash: 0.16,
  phase2: 0.18,
} as const;

export interface BossPlayBufferedQueue {
  jump: number;
  primary: number;
  special: number;
  dash: number;
  phase2: number;
}

export function createBossPlayBufferedQueue(): BossPlayBufferedQueue {
  return {
    jump: 0,
    primary: 0,
    special: 0,
    dash: 0,
    phase2: 0,
  };
}

export function resetBossPlayBufferedQueue(q: BossPlayBufferedQueue): void {
  q.jump = 0;
  q.primary = 0;
  q.special = 0;
  q.dash = 0;
  q.phase2 = 0;
}

export function decayBossPlayBufferedQueue(
  q: BossPlayBufferedQueue,
  dt: number,
  pausedOrFrozen: boolean,
): void {
  if (pausedOrFrozen || dt <= 0) return;
  q.jump = Math.max(0, q.jump - dt);
  q.primary = Math.max(0, q.primary - dt);
  q.special = Math.max(0, q.special - dt);
  q.dash = Math.max(0, q.dash - dt);
  q.phase2 = Math.max(0, q.phase2 - dt);
}

/** Decay a single action buffer timer, slowing decay while the actor is locked. */
export function decayInputTimer(timer: number, dt: number, locked: boolean): number {
  if (timer <= 0) return 0;
  const scale = locked ? LOCKED_BUFFER_DECAY_SCALE : 1;
  return Math.max(0, timer - dt * scale);
}

/** Keep a brief stamina retry window instead of wiping the buffer on low stamina. */
export function capBufferForStaminaWait(timer: number): number {
  if (timer <= 0) return 0;
  return Math.min(timer, STAMINA_RETRY_BUFFER_SEC);
}

/** Advance coyote timer: refills on ground, clears on jump, decays in air. */
export function stepCoyoteTimer(
  current: number,
  grounded: boolean,
  jumpedFromGround: boolean,
  dt: number,
): number {
  if (jumpedFromGround) return 0;
  if (grounded) return COYOTE_TIME_SEC;
  if (current <= 0) return 0;
  return Math.max(0, current - dt);
}

/** Determine whether a jump press counts as a grounded (or coyote) jump. */
export function canPerformJump(
  grounded: boolean,
  coyoteTimer: number,
  jumpsLeft: number,
): { allowed: boolean; isAirJump: boolean } {
  if (jumpsLeft <= 0) return { allowed: false, isAirJump: false };
  const hasGroundGrace = grounded || coyoteTimer > 0;
  return { allowed: true, isAirJump: !hasGroundGrace };
}

/**
 * Determine which light-combo follow-up to queue when Light is pressed during
 * an active attack. Supports queuing immediately during `light1`/`light2`
 * startup and looping back into `light1` from `light3` or `heavy`.
 */
export function resolveNextComboQueue(currentAction: string): ComboFollowUpAction | null {
  if (currentAction === 'light1') return 'light2';
  if (currentAction === 'light2') return 'light3';
  if (currentAction === 'light3' || currentAction === 'heavy') return 'light1';
  return null;
}

/** Returns true when a keyboard event targets a text-entry control. */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: string; isContentEditable?: boolean };
  if (el.isContentEditable) return true;
  const tag = el.tagName?.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** Returns true when an open dialog/modal/popover should keep keyboard priority. */
export function hasActiveDomDialog(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('[role="dialog"], [aria-modal="true"]'));
}

/** Timed input buffer durations (seconds) for Vector Brawl (`VectorBrawlShell`). */
export const BRAWL_INPUT_BUFFER_SEC = {
  jump: 0.16,
  light: 0.16,
  heavy: 0.18,
  special: 0.18,
  dodge: 0.16,
} as const;

export interface BrawlBufferedQueue {
  jump: number;
  light: number;
  heavy: number;
  special: number;
  dodge: number;
}

export function createBrawlBufferedQueue(): BrawlBufferedQueue {
  return {
    jump: 0,
    light: 0,
    heavy: 0,
    special: 0,
    dodge: 0,
  };
}

export function resetBrawlBufferedQueue(q: BrawlBufferedQueue): void {
  q.jump = 0;
  q.light = 0;
  q.heavy = 0;
  q.special = 0;
  q.dodge = 0;
}

export function decayBrawlBufferedQueue(
  q: BrawlBufferedQueue,
  dt: number,
  locked: boolean,
  frozen: boolean,
): void {
  if (frozen || dt <= 0) return;
  q.jump = decayInputTimer(q.jump, dt, locked);
  q.light = decayInputTimer(q.light, dt, locked);
  q.heavy = decayInputTimer(q.heavy, dt, locked);
  q.special = decayInputTimer(q.special, dt, locked);
  q.dodge = decayInputTimer(q.dodge, dt, locked);
}

/** Timed input buffer durations (seconds) for Training Lab (`BossTrainingLab`). */
export const TRAINING_LAB_BUFFER_SEC = {
  move: 0.15,
  defense: 0.15,
} as const;

/** Timed input buffer durations (seconds) for Side-Scroll (`sideScrollEngine.ts`). */
export const SIDESCROLL_INPUT_BUFFER_SEC = {
  jump: 0.15,
  dash: 0.15,
  attack: 0.15,
} as const;

/** Timed input buffer durations (seconds) for LATENT DRIFT (`LatentDriftShell`). */
export const LATENT_DRIFT_BUFFER_SEC = {
  jump: 0.16,
  strike: 0.18,
  pulse: 0.18,
  dash: 0.16,
} as const;

export interface LatentDriftBufferedQueue {
  jump: number;
  strike: number;
  pulse: number;
  dash: number;
}

export function createLatentDriftBufferedQueue(): LatentDriftBufferedQueue {
  return {
    jump: 0,
    strike: 0,
    pulse: 0,
    dash: 0,
  };
}

export function resetLatentDriftBufferedQueue(q: LatentDriftBufferedQueue): void {
  q.jump = 0;
  q.strike = 0;
  q.pulse = 0;
  q.dash = 0;
}

export function decayLatentDriftBufferedQueue(
  q: LatentDriftBufferedQueue,
  dt: number,
  locked: boolean,
  frozen: boolean,
): void {
  if (frozen || dt <= 0) return;
  q.jump = decayInputTimer(q.jump, dt, locked);
  q.strike = decayInputTimer(q.strike, dt, locked);
  q.pulse = decayInputTimer(q.pulse, dt, locked);
  q.dash = decayInputTimer(q.dash, dt, locked);
}



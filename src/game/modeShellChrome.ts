/**
 * Pure state, Escape-peeling, per-mode speed persistence, auto-pause
 * eligibility, safe sub-stepping, exit confirmation, and
 * `document.body.dataset.state` helpers shared by standalone mode shells
 * and Boss Training Lab (TODO #10 — Phases 1 & 2).
 *
 * Intentionally free of React/DOM imports except in `applyBodyGameState`
 * so all core logic is cleanly unit-testable in Node.
 */

export type ModeGameSpeed = 0.5 | 0.75 | 1 | 1.5 | 2;

export const MODE_GAME_SPEEDS: readonly ModeGameSpeed[] = [0.5, 0.75, 1, 1.5, 2] as const;

/** Legacy Phase 1 global key (intentionally NOT migrated into twitch action modes). */
export const MODE_SPEED_STORAGE_KEY = 'strikevector_mode_speed_v1';

/** Phase 2 per-mode speed map key. */
export const MODE_SPEEDS_STORAGE_KEY = 'strikevector_mode_speeds_v1';

export type ModeSpeedId =
  | 'vampire_survivors'
  | 'mega_sonic'
  | 'vectormon'
  | 'vectormon_pvp'
  | 'vector_chess'
  | 'boss_play'
  | 'vector_brawl'
  | 'core_siege'
  | 'draft_arena'
  | 'training_lab'
  | 'rhythm_boss'
  | 'latent_drift'
  | 'gundam_command'
  | 'ova_showcase';

export type ModeSpeedSupport = 'live' | 'locked' | 'saved_phase2';

export type ModePauseReason = 'manual' | 'unfocused' | null;

export type ModeBodyGameState = 'title' | 'playing' | 'paused' | 'gameover';

export interface EscapeResolutionInput {
  /** True when a nested popover or modal (Volume Mixer, Shop, Controls, Wheel, etc.) is open above the shell. */
  hasNestedOverlay: boolean;
  /** True when the Exit abandonment confirmation row is visible inside ModePauseOverlay. */
  exitConfirmOpen: boolean;
  /** True when ModePauseOverlay is currently open. */
  paused: boolean;
  /** True when an active match/run/sandbox session is underway (Escape should pause instead of exiting). */
  isRunActive: boolean;
  /** True when Demo Mode is controlling the shell (Escape exits demo immediately). */
  demoMode?: boolean;
}

export type EscapeResolutionAction =
  | 'close_nested'
  | 'cancel_exit_confirm'
  | 'resume'
  | 'pause'
  | 'exit';

/**
 * Universal Escape key peeling hierarchy:
 * 1. Close nested overlay/popover
 * 2. Cancel inline exit confirmation
 * 3. Resume if paused
 * 4. Pause if inside an active run/sandbox (not demo)
 * 5. Otherwise exit cleanly to the parent screen
 */
export function resolveModeEscapeAction(input: EscapeResolutionInput): EscapeResolutionAction {
  if (input.hasNestedOverlay) return 'close_nested';
  if (input.exitConfirmOpen) return 'cancel_exit_confirm';
  if (input.paused) return 'resume';
  if (input.demoMode) return 'exit';
  if (input.isRunActive) return 'pause';
  return 'exit';
}

/** Decide whether clicking Exit should show an inline abandon confirmation. */
export function shouldConfirmModeExit(isRunActive: boolean, demoMode?: boolean): boolean {
  return Boolean(isRunActive && !demoMode);
}

/** Decide whether a hidden-tab or window-blur event should auto-pause gameplay. */
export function shouldAutoPauseOnUnfocus(input: {
  isRunActive: boolean;
  paused: boolean;
  demoMode?: boolean;
}): boolean {
  return Boolean(input.isRunActive && !input.paused && !input.demoMode);
}

/** Sanitize unknown/corrupted persisted speed values back to a valid discrete preset. */
export function sanitizeModeSpeed(raw: unknown): ModeGameSpeed {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (Number.isFinite(num)) {
    for (const allowed of MODE_GAME_SPEEDS) {
      if (Math.abs(num - allowed) < 0.001) return allowed;
    }
  }
  return 1;
}

/** Enforce allowed speeds (e.g., `[1]` for music-locked modes like Rhythm Boss Duel). */
export function clampSpeedToAllowed(
  speed: ModeGameSpeed,
  allowed: readonly ModeGameSpeed[] = MODE_GAME_SPEEDS,
): ModeGameSpeed {
  const list = allowed.length > 0 ? allowed : MODE_GAME_SPEEDS;
  if (list.includes(speed)) return speed;
  if (list.includes(1)) return 1;
  return list[0];
}

/** Cycle to the next discrete speed value (wrapping around). */
export function stepModeSpeed(
  current: ModeGameSpeed,
  allowed: readonly ModeGameSpeed[] = MODE_GAME_SPEEDS,
): ModeGameSpeed {
  const list = allowed.length > 0 ? allowed : MODE_GAME_SPEEDS;
  const idx = list.indexOf(current);
  if (idx < 0) return list[0];
  return list[(idx + 1) % list.length];
}

/** Format a discrete speed multiplier cleanly for tabular display (e.g. `1×`, `0.75×`, `1.5×`). */
export function formatModeSpeed(speed: ModeGameSpeed): string {
  return `${speed}×`;
}

/** Parse and sanitize a raw JSON string representing a per-mode speed dictionary. */
export function parseModeSpeedMap(rawJson: string | null | undefined): Partial<Record<string, ModeGameSpeed>> {
  if (!rawJson) return {};
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Partial<Record<string, ModeGameSpeed>> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof k === 'string' && k.length > 0) {
        out[k] = sanitizeModeSpeed(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Load persisted per-mode speed map safely from localStorage. */
function readModeSpeedMap(): Partial<Record<string, ModeGameSpeed>> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    return parseModeSpeedMap(window.localStorage.getItem(MODE_SPEEDS_STORAGE_KEY));
  } catch {
    return {};
  }
}

/** Load persisted preferred game speed for a specific mode (defaults cleanly to `1`). */
export function loadModeSpeed(
  modeId: ModeSpeedId | string,
  allowed: readonly ModeGameSpeed[] = MODE_GAME_SPEEDS,
): ModeGameSpeed {
  const map = readModeSpeedMap();
  const raw = map[modeId];
  return clampSpeedToAllowed(raw === undefined ? 1 : sanitizeModeSpeed(raw), allowed);
}

/** Persist preferred game speed for a specific mode without affecting other modes. */
export function saveModeSpeed(
  modeId: ModeSpeedId | string,
  speed: ModeGameSpeed,
  allowed: readonly ModeGameSpeed[] = MODE_GAME_SPEEDS,
): ModeGameSpeed {
  const clean = clampSpeedToAllowed(sanitizeModeSpeed(speed), allowed);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const map = readModeSpeedMap();
      map[modeId] = clean;
      window.localStorage.setItem(MODE_SPEEDS_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota/privacy failures.
  }
  return clean;
}

/** Load legacy global preferred game speed safely from localStorage (returns `1` outside browser / on error). */
export function loadPreferredModeSpeed(): ModeGameSpeed {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 1;
    const raw = window.localStorage.getItem(MODE_SPEED_STORAGE_KEY);
    if (!raw) return 1;
    return sanitizeModeSpeed(raw);
  } catch {
    return 1;
  }
}

/** Persist legacy global preferred game speed safely to localStorage. */
export function savePreferredModeSpeed(speed: ModeGameSpeed): ModeGameSpeed {
  const clean = sanitizeModeSpeed(speed);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MODE_SPEED_STORAGE_KEY, String(clean));
    }
  } catch {
    // Ignore storage quota/privacy failures.
  }
  return clean;
}

/**
 * Clamp raw frame delta, scale by `speedScale`, and split into safe fixed-or-capped
 * sub-steps so `1.5×` / `2×` fast-forward never causes tunneling or jump-height drift,
 * and post-pause frame spikes cannot explode the simulation.
 *
 * Returns the total simulated time actually stepped.
 */
export function runScaledSubsteps(
  rawDtSeconds: number,
  speedScale: number,
  maxStepSeconds: number,
  stepFn: (dt: number) => void,
  options?: {
    /** Maximum raw (unscaled) frame delta accepted before clamping (default 0.05s). */
    maxRawDt?: number;
    /** Hard cap on sub-steps executed inside a single frame (default 8). */
    maxSteps?: number;
  },
): number {
  if (!Number.isFinite(rawDtSeconds) || rawDtSeconds <= 0) return 0;
  const maxRawDt = options?.maxRawDt ?? 0.05;
  const maxSteps = options?.maxSteps ?? 8;
  const safeSpeed = Number.isFinite(speedScale) && speedScale > 0 ? speedScale : 1;
  const safeMaxStep = Number.isFinite(maxStepSeconds) && maxStepSeconds > 0 ? maxStepSeconds : 1 / 60;

  let remaining = Math.min(rawDtSeconds, maxRawDt) * safeSpeed;
  let stepped = 0;
  let steps = 0;

  while (remaining > 1e-6 && steps < maxSteps) {
    const dt = remaining > safeMaxStep ? safeMaxStep : remaining;
    stepFn(dt);
    remaining -= dt;
    stepped += dt;
    steps += 1;
  }

  return stepped;
}

/** Resolve the accurate `document.body.dataset.state` value for any mode shell. */
export function resolveBodyGameState(input: {
  paused: boolean;
  isGameOver?: boolean;
  isRunActive: boolean;
}): ModeBodyGameState {
  if (input.isGameOver) return 'gameover';
  if (input.paused) return 'paused';
  if (input.isRunActive) return 'playing';
  return 'title';
}

/** Write `document.body.dataset.state` safely in browser contexts. */
export function applyBodyGameState(state: ModeBodyGameState): void {
  if (typeof document !== 'undefined' && document.body) {
    document.body.dataset.state = state;
  }
}

/** Resolve the standardized header/pause exit button label. */
export function resolveModeExitLabel(options: {
  demoMode?: boolean;
  exitLabel?: string;
}): string {
  if (options.demoMode) return 'Exit Demo';
  return options.exitLabel?.trim() || 'Menu';
}


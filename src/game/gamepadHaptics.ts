export type RumblePresetId =
  | 'ui_tick'
  | 'dodge'
  | 'heavy'
  | 'crit'
  | 'overcrit'
  | 'parry'
  | 'enrage';

export interface RumbleEffectParams {
  durationMs: number;
  strongMagnitude: number;
  weakMagnitude: number;
  minIntervalMs: number;
}

export const RUMBLE_PRESETS: Readonly<Record<RumblePresetId, RumbleEffectParams>> = {
  ui_tick: {
    durationMs: 28,
    strongMagnitude: 0.06,
    weakMagnitude: 0.14,
    minIntervalMs: 75,
  },
  dodge: {
    durationMs: 55,
    strongMagnitude: 0.14,
    weakMagnitude: 0.24,
    minIntervalMs: 90,
  },
  heavy: {
    durationMs: 85,
    strongMagnitude: 0.28,
    weakMagnitude: 0.22,
    minIntervalMs: 90,
  },
  crit: {
    durationMs: 110,
    strongMagnitude: 0.36,
    weakMagnitude: 0.52,
    minIntervalMs: 110,
  },
  overcrit: {
    durationMs: 155,
    strongMagnitude: 0.56,
    weakMagnitude: 0.72,
    minIntervalMs: 130,
  },
  parry: {
    durationMs: 130,
    strongMagnitude: 0.44,
    weakMagnitude: 0.68,
    minIntervalMs: 120,
  },
  enrage: {
    durationMs: 220,
    strongMagnitude: 0.62,
    weakMagnitude: 0.48,
    minIntervalMs: 260,
  },
};

export interface RumbleTriggerOptions {
  /** Target a specific gamepad index (0..3). Omit to pulse the first connected haptic pad. */
  padIndex?: number | null;
  /** Scales both motor magnitudes (0..1). Defaults to 1. */
  intensityScale?: number;
  /** Suppresses haptics when the user enabled Reduced Flashing / Motion. */
  reducedMotion?: boolean;
  /** Override timestamp (primarily for deterministic unit testing). */
  nowMs?: number;
  /** Optional custom pad list provider (for unit tests). */
  getPads?: () => ArrayLike<GamepadLike | null | undefined>;
}

export interface GamepadActuatorLike {
  playEffect?: (
    type: 'dual-rumble',
    params: {
      startDelay?: number;
      duration: number;
      weakMagnitude: number;
      strongMagnitude: number;
    },
  ) => Promise<unknown> | void;
}

export interface GamepadLike {
  connected: boolean;
  index: number;
  vibrationActuator?: GamepadActuatorLike | null;
}

let lastRumbleAtByPad = new Map<number, number>();

export function resetRumbleThrottle(): void {
  lastRumbleAtByPad.clear();
}

export function resolveRumbleParams(
  preset: RumblePresetId,
  intensityScale = 1,
): { duration: number; strongMagnitude: number; weakMagnitude: number } {
  const base = RUMBLE_PRESETS[preset];
  const scale = Math.max(0, Math.min(1, Number.isFinite(intensityScale) ? intensityScale : 1));
  return {
    duration: base.durationMs,
    strongMagnitude: Math.min(1, Math.max(0, +(base.strongMagnitude * scale).toFixed(3))),
    weakMagnitude: Math.min(1, Math.max(0, +(base.weakMagnitude * scale).toFixed(3))),
  };
}

/**
 * Fires a subtle dual-rumble haptic pulse on a connected standard gamepad.
 * Safely no-ops on unsupported browsers, disconnected pads, reduced-motion mode,
 * or within the preset's cooldown window so multi-hits never buzz continuously.
 */
export function triggerGamepadRumble(
  preset: RumblePresetId,
  options: RumbleTriggerOptions = {},
): boolean {
  if (options.reducedMotion) return false;
  const scale = options.intensityScale ?? 1;
  if (scale <= 0) return false;

  const getPads =
    options.getPads ??
    (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'
      ? () => navigator.getGamepads() as ArrayLike<GamepadLike | null | undefined>
      : null);
  if (!getPads) return false;

  let pads: ArrayLike<GamepadLike | null | undefined>;
  try {
    pads = getPads();
  } catch {
    return false;
  }

  let target: GamepadLike | null = null;
  if (typeof options.padIndex === 'number' && options.padIndex >= 0) {
    const candidate = pads[options.padIndex];
    if (candidate && candidate.connected && candidate.vibrationActuator?.playEffect) {
      target = candidate;
    }
  } else {
    for (let i = 0; i < Math.min(4, pads.length); i++) {
      const candidate = pads[i];
      if (candidate && candidate.connected && candidate.vibrationActuator?.playEffect) {
        target = candidate;
        break;
      }
    }
  }

  if (!target?.vibrationActuator?.playEffect) return false;

  const now = options.nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const minInterval = RUMBLE_PRESETS[preset].minIntervalMs;
  const lastAt = lastRumbleAtByPad.get(target.index) ?? -Infinity;
  if (now - lastAt < minInterval) return false;

  lastRumbleAtByPad.set(target.index, now);
  const resolved = resolveRumbleParams(preset, scale);

  try {
    const res = target.vibrationActuator.playEffect('dual-rumble', {
      startDelay: 0,
      duration: resolved.duration,
      strongMagnitude: resolved.strongMagnitude,
      weakMagnitude: resolved.weakMagnitude,
    });
    if (res && typeof (res as Promise<unknown>).catch === 'function') {
      (res as Promise<unknown>).catch(() => {
        // Ignore rejected haptic promises (e.g. unfocused tab or hardware busy).
      });
    }
    return true;
  } catch {
    return false;
  }
}

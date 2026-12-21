import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MODE_GAME_SPEEDS,
  clampSpeedToAllowed,
  loadModeSpeed,
  saveModeSpeed,
  shouldAutoPauseOnUnfocus,
  stepModeSpeed,
  type ModeGameSpeed,
  type ModePauseReason,
  type ModeSpeedId,
  type ModeSpeedSupport,
} from '../game/modeShellChrome';

const LOCKED_SPEEDS: readonly ModeGameSpeed[] = [1] as const;

export interface UseGameClockControlOptions {
  /** Stable mode identifier for independent per-mode speed persistence. */
  modeId: ModeSpeedId;
  /** Optional subset of allowed discrete speeds (defaults to all 5: 0.5×–2×). */
  allowedSpeeds?: readonly ModeGameSpeed[];
  /** Lock speed strictly to `1×` (used by music-synced Rhythm Boss Duel). */
  locked?: boolean;
  /** Current paused state controlled by the shell/engine. */
  paused: boolean;
  /** Whether an active match/run/sandbox session is underway. */
  isRunActive: boolean;
  /** Exempts Demo Mode kiosk loops from unfocus auto-pause. */
  demoMode?: boolean;
  /** Invoked when hidden-tab (`visibilitychange`) or `window.blur` triggers an auto-pause. */
  onAutoPause: () => void;
  /** Optional imperative callback whenever the active speed changes (useful for engine refs). */
  onSpeedChange?: (next: ModeGameSpeed) => void;
}

export interface GameClockControl {
  speed: ModeGameSpeed;
  speedRef: React.MutableRefObject<ModeGameSpeed>;
  speedSupport: ModeSpeedSupport;
  allowedSpeeds: readonly ModeGameSpeed[];
  setSpeed: (next: ModeGameSpeed) => void;
  cycleSpeed: () => void;
  pauseReason: ModePauseReason;
  setPauseReason: (reason: ModePauseReason) => void;
  clearPauseReason: () => void;
  markManualPause: () => void;
  markUnfocusedPause: () => void;
}

/**
 * Shared Phase 2 clock controller for standalone mode shells and Boss Training Lab:
 * - Loads/saves discrete game speed (`0.5×–2×`) independently per mode ID
 * - Supports strictly locked `1×` modes (Rhythm Boss Duel)
 * - Listens to `visibilitychange` (hidden tab) and guarded `window.blur` (`!document.hasFocus()`)
 *   to auto-pause active non-demo runs and surface the calm `Paused — tab unfocused` note
 * - Never auto-resumes on focus return so players regain control at their own pace
 */
export function useGameClockControl({
  modeId,
  allowedSpeeds: rawAllowed = MODE_GAME_SPEEDS,
  locked = false,
  paused,
  isRunActive,
  demoMode = false,
  onAutoPause,
  onSpeedChange,
}: UseGameClockControlOptions): GameClockControl {
  const allowedSpeeds = locked ? LOCKED_SPEEDS : rawAllowed;
  const speedSupport: ModeSpeedSupport = locked ? 'locked' : 'live';

  const [speed, setSpeedState] = useState<ModeGameSpeed>(() =>
    locked ? 1 : loadModeSpeed(modeId, allowedSpeeds),
  );
  const speedRef = useRef<ModeGameSpeed>(speed);
  speedRef.current = speed;

  const [pauseReason, setPauseReason] = useState<ModePauseReason>(null);

  // Sync speed if modeId or locked flag changes while mounted.
  useEffect(() => {
    const next = locked ? 1 : loadModeSpeed(modeId, allowedSpeeds);
    speedRef.current = next;
    setSpeedState(next);
    onSpeedChange?.(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeId, locked]);

  // Clear pause reason automatically whenever gameplay resumes or exits active run.
  useEffect(() => {
    if (!paused || !isRunActive) {
      setPauseReason(null);
    }
  }, [paused, isRunActive]);

  const setSpeed = useCallback(
    (next: ModeGameSpeed) => {
      if (locked) return;
      const clean = clampSpeedToAllowed(next, allowedSpeeds);
      saveModeSpeed(modeId, clean, allowedSpeeds);
      speedRef.current = clean;
      setSpeedState(clean);
      onSpeedChange?.(clean);
    },
    [allowedSpeeds, locked, modeId, onSpeedChange],
  );

  const cycleSpeed = useCallback(() => {
    if (locked) return;
    setSpeed(stepModeSpeed(speedRef.current, allowedSpeeds));
  }, [allowedSpeeds, locked, setSpeed]);

  const clearPauseReason = useCallback(() => setPauseReason(null), []);
  const markManualPause = useCallback(() => setPauseReason('manual'), []);
  const markUnfocusedPause = useCallback(() => setPauseReason('unfocused'), []);

  // Keep latest eligibility props in refs so event listeners never thrash.
  const stateRef = useRef({ paused, isRunActive, demoMode, onAutoPause });
  stateRef.current = { paused, isRunActive, demoMode, onAutoPause };

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let blurTimer: number | null = null;

    const clearBlurTimer = () => {
      if (blurTimer !== null) {
        window.clearTimeout(blurTimer);
        blurTimer = null;
      }
    };

    const fireAutoPause = () => {
      const cur = stateRef.current;
      if (!shouldAutoPauseOnUnfocus({ isRunActive: cur.isRunActive, paused: cur.paused, demoMode: cur.demoMode })) {
        return;
      }
      setPauseReason('unfocused');
      cur.onAutoPause();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearBlurTimer();
        fireAutoPause();
      }
    };

    const handleWindowBlur = () => {
      clearBlurTimer();
      // Micro-delay + hasFocus guard prevents spurious pauses inside embedded iframes
      // or during native <select> / scrollbar interactions.
      blurTimer = window.setTimeout(() => {
        blurTimer = null;
        if (!document.hasFocus() || document.hidden) {
          fireAutoPause();
        }
      }, 0);
    };

    const handleWindowFocus = () => {
      clearBlurTimer();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      clearBlurTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  return {
    speed,
    speedRef,
    speedSupport,
    allowedSpeeds,
    setSpeed,
    cycleSpeed,
    pauseReason,
    setPauseReason,
    clearPauseReason,
    markManualPause,
    markUnfocusedPause,
  };
}

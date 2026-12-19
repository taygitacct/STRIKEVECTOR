/**
 * Pure gamepad polling helpers for Vectormon (Classic 2D engine & HD-2D preview).
 *
 * Uses the standard W3C Gamepad API mapping:
 * - D-Pad (12/13/14/15) or Left Stick (axes[0]/axes[1]) -> movement / navigation
 * - A / Cross (0)        -> confirm / interact
 * - B / Circle (1)       -> back / cancel
 * - Select (8) / Y (3)   -> world map & waypoints
 * - Start (9)            -> start menu (or close HD-2D preview)
 */

import type { FacingDir } from './vectormonTypes';

export interface GamepadButtonLike {
  pressed: boolean;
  value: number;
}

export interface GamepadLike {
  index: number;
  connected: boolean;
  buttons: ReadonlyArray<GamepadButtonLike | undefined>;
  axes: ReadonlyArray<number | undefined>;
}

export interface VectormonGamepadSnapshot {
  padIndex: number;
  dir: FacingDir | null;
  moveX: number;
  moveY: number;
  a: boolean;
  b: boolean;
  map: boolean;
  start: boolean;
}

export interface VectormonGamepadEvents {
  padIndex: number;
  dir: FacingDir | null;
  dirTriggered: FacingDir | null;
  aPressed: boolean;
  bPressed: boolean;
  mapPressed: boolean;
  startPressed: boolean;
}

const DIGITAL_STICK_DEADZONE = 0.42;
const ANALOG_STICK_DEADZONE = 0.22;
const BUTTON_VALUE_THRESHOLD = 0.45;
export const VECTORMON_DIR_REPEAT_INITIAL_MS = 320;
export const VECTORMON_DIR_REPEAT_INTERVAL_MS = 125;

function btnDown(gp: GamepadLike, idx: number): boolean {
  const b = gp.buttons[idx];
  if (!b) return false;
  return b.pressed || b.value >= BUTTON_VALUE_THRESHOLD;
}

function anyInputActive(gp: GamepadLike): boolean {
  for (let i = 0; i < gp.buttons.length; i += 1) {
    if (btnDown(gp, i)) return true;
  }
  return (
    Math.abs(gp.axes[0] ?? 0) > DIGITAL_STICK_DEADZONE ||
    Math.abs(gp.axes[1] ?? 0) > DIGITAL_STICK_DEADZONE
  );
}

/**
 * Picks the best connected gamepad:
 * 1) First connected pad with active input (so P2/wireless pads just work)
 * 2) Previously active connected pad (if still plugged in)
 * 3) First connected pad
 */
export function selectActiveVectormonPad(
  pads: ArrayLike<GamepadLike | null | undefined>,
  preferredIndex: number | null,
): GamepadLike | null {
  const max = Math.min(8, pads.length);
  let preferred: GamepadLike | null = null;
  let firstConnected: GamepadLike | null = null;

  for (let i = 0; i < max; i += 1) {
    const gp = pads[i];
    if (!gp || !gp.connected) continue;
    if (!firstConnected) firstConnected = gp;
    if (preferredIndex !== null && gp.index === preferredIndex) {
      preferred = gp;
    }
    if (anyInputActive(gp)) {
      return gp;
    }
  }

  return preferred ?? firstConnected;
}

export function readVectormonGamepadSnapshot(gp: GamepadLike): VectormonGamepadSnapshot {
  const dUp = btnDown(gp, 12);
  const dDown = btnDown(gp, 13);
  const dLeft = btnDown(gp, 14);
  const dRight = btnDown(gp, 15);

  const rawX = gp.axes[0] ?? 0;
  const rawY = gp.axes[1] ?? 0;

  let moveX = (dRight ? 1 : 0) - (dLeft ? 1 : 0);
  let moveY = (dDown ? 1 : 0) - (dUp ? 1 : 0);

  if (moveX === 0 && moveY === 0) {
    const absX = Math.abs(rawX);
    const absY = Math.abs(rawY);
    if (absX > ANALOG_STICK_DEADZONE || absY > ANALOG_STICK_DEADZONE) {
      moveX = absX > ANALOG_STICK_DEADZONE ? rawX : 0;
      moveY = absY > ANALOG_STICK_DEADZONE ? rawY : 0;
      const mag = Math.hypot(moveX, moveY);
      if (mag > 1) {
        moveX /= mag;
        moveY /= mag;
      }
    }
  }

  let dir: FacingDir | null = null;
  if (dUp) dir = 'up';
  else if (dDown) dir = 'down';
  else if (dLeft) dir = 'left';
  else if (dRight) dir = 'right';
  else {
    const absX = Math.abs(rawX);
    const absY = Math.abs(rawY);
    if (absX >= DIGITAL_STICK_DEADZONE || absY >= DIGITAL_STICK_DEADZONE) {
      if (absX >= absY) {
        dir = rawX < 0 ? 'left' : 'right';
      } else {
        dir = rawY < 0 ? 'up' : 'down';
      }
    }
  }

  return {
    padIndex: gp.index,
    dir,
    moveX,
    moveY,
    a: btnDown(gp, 0),
    b: btnDown(gp, 1),
    map: btnDown(gp, 8) || btnDown(gp, 3),
    start: btnDown(gp, 9),
  };
}

/**
 * Stateful edge-detector & menu repeat helper for Vectormon gamepad input.
 * Snapshots already-held buttons on first read / pad switch / reset so
 * launching or closing a screen never triggers a stray press.
 */
export class VectormonGamepadTracker {
  private lastPadIndex: number | null = null;
  private prevA = false;
  private prevB = false;
  private prevMap = false;
  private prevStart = false;
  private heldDir: FacingDir | null = null;
  private nextRepeatAtMs = 0;

  public reset(): void {
    this.lastPadIndex = null;
    this.prevA = false;
    this.prevB = false;
    this.prevMap = false;
    this.prevStart = false;
    this.heldDir = null;
    this.nextRepeatAtMs = 0;
  }

  public poll(nowMs: number, repeatDir: boolean): VectormonGamepadEvents | null {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const gp = selectActiveVectormonPad(navigator.getGamepads(), this.lastPadIndex);
    if (!gp) {
      this.reset();
      return null;
    }
    return this.stepSnapshot(readVectormonGamepadSnapshot(gp), nowMs, repeatDir);
  }

  public stepSnapshot(
    snap: VectormonGamepadSnapshot,
    nowMs: number,
    repeatDir: boolean,
  ): VectormonGamepadEvents {
    if (this.lastPadIndex !== snap.padIndex) {
      this.lastPadIndex = snap.padIndex;
      this.prevA = snap.a;
      this.prevB = snap.b;
      this.prevMap = snap.map;
      this.prevStart = snap.start;
      this.heldDir = snap.dir;
      this.nextRepeatAtMs = nowMs + VECTORMON_DIR_REPEAT_INITIAL_MS;
      return {
        padIndex: snap.padIndex,
        dir: snap.dir,
        dirTriggered: null,
        aPressed: false,
        bPressed: false,
        mapPressed: false,
        startPressed: false,
      };
    }

    const aPressed = snap.a && !this.prevA;
    const bPressed = snap.b && !this.prevB;
    const mapPressed = snap.map && !this.prevMap;
    const startPressed = snap.start && !this.prevStart;

    this.prevA = snap.a;
    this.prevB = snap.b;
    this.prevMap = snap.map;
    this.prevStart = snap.start;

    let dirTriggered: FacingDir | null = null;
    if (snap.dir !== this.heldDir) {
      this.heldDir = snap.dir;
      if (snap.dir !== null) {
        dirTriggered = snap.dir;
        this.nextRepeatAtMs = nowMs + VECTORMON_DIR_REPEAT_INITIAL_MS;
      }
    } else if (repeatDir && snap.dir !== null && nowMs >= this.nextRepeatAtMs) {
      dirTriggered = snap.dir;
      this.nextRepeatAtMs = nowMs + VECTORMON_DIR_REPEAT_INTERVAL_MS;
    }

    return {
      padIndex: snap.padIndex,
      dir: snap.dir,
      dirTriggered,
      aPressed,
      bPressed,
      mapPressed,
      startPressed,
    };
  }
}

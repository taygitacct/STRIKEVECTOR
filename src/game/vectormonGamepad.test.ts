import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  VectormonGamepadTracker,
  readVectormonGamepadSnapshot,
  selectActiveVectormonPad,
  type GamepadLike,
} from './vectormonGamepad';

function makePad(
  index: number,
  opts: {
    connected?: boolean;
    buttons?: number[];
    ax?: number;
    ay?: number;
  } = {},
): GamepadLike {
  const buttons = Array.from({ length: 16 }, (_, i) => ({
    pressed: opts.buttons?.includes(i) ?? false,
    value: opts.buttons?.includes(i) ? 1 : 0,
  }));
  return {
    index,
    connected: opts.connected ?? true,
    buttons,
    axes: [opts.ax ?? 0, opts.ay ?? 0],
  };
}

describe('vectormonGamepad', () => {
  it('prefers the actively pressed pad over an idle lower-index pad', () => {
    const pad0 = makePad(0);
    const pad1 = makePad(1, { buttons: [0] });
    const picked = selectActiveVectormonPad([pad0, pad1], 0);
    assert.equal(picked?.index, 1);
  });

  it('maps D-Pad, Left Stick, A, B, Select/Y, and Start accurately', () => {
    const dpadSnap = readVectormonGamepadSnapshot(
      makePad(0, { buttons: [12, 0, 1, 8, 9] }),
    );
    assert.equal(dpadSnap.dir, 'up');
    assert.equal(dpadSnap.moveY, -1);
    assert.equal(dpadSnap.a, true);
    assert.equal(dpadSnap.b, true);
    assert.equal(dpadSnap.map, true);
    assert.equal(dpadSnap.start, true);

    const stickSnap = readVectormonGamepadSnapshot(makePad(0, { ax: 0.8, ay: -0.2, buttons: [3] }));
    assert.equal(stickSnap.dir, 'right');
    assert.ok(stickSnap.moveX > 0.7);
    assert.equal(stickSnap.moveY, 0); // inside analog deadzone
    assert.equal(stickSnap.map, true); // Y button maps to World Map
  });

  it('ignores already-held buttons on first read and fires menu dir repeats', () => {
    const tracker = new VectormonGamepadTracker();
    const initial = tracker.stepSnapshot(
      { padIndex: 0, dir: 'down', moveX: 0, moveY: 1, a: true, b: false, map: false, start: false },
      100,
      true,
    );
    assert.equal(initial.aPressed, false);
    assert.equal(initial.dirTriggered, null);

    // Still held after 400ms -> repeats direction, does NOT re-trigger A
    const repeat = tracker.stepSnapshot(
      { padIndex: 0, dir: 'down', moveX: 0, moveY: 1, a: true, b: false, map: false, start: false },
      500,
      true,
    );
    assert.equal(repeat.aPressed, false);
    assert.equal(repeat.dirTriggered, 'down');

    // Release & fresh press -> triggers A edge
    tracker.stepSnapshot(
      { padIndex: 0, dir: null, moveX: 0, moveY: 0, a: false, b: false, map: false, start: false },
      550,
      true,
    );
    const pressA = tracker.stepSnapshot(
      { padIndex: 0, dir: null, moveX: 0, moveY: 0, a: true, b: false, map: false, start: false },
      600,
      true,
    );
    assert.equal(pressA.aPressed, true);
  });
});

import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  RUMBLE_PRESETS,
  resetRumbleThrottle,
  resolveRumbleParams,
  triggerGamepadRumble,
  type GamepadLike,
} from './gamepadHaptics';

describe('gamepadHaptics', () => {
  beforeEach(() => {
    resetRumbleThrottle();
  });

  it('keeps every preset within valid normalized magnitude bounds', () => {
    for (const [id, p] of Object.entries(RUMBLE_PRESETS)) {
      assert.ok(p.durationMs > 0 && p.durationMs <= 400, `${id} duration out of range`);
      assert.ok(p.strongMagnitude >= 0 && p.strongMagnitude <= 1, `${id} strong out of range`);
      assert.ok(p.weakMagnitude >= 0 && p.weakMagnitude <= 1, `${id} weak out of range`);
      assert.ok(p.minIntervalMs >= 40, `${id} throttle too short`);
    }
    const scaled = resolveRumbleParams('parry', 0.5);
    assert.ok(scaled.strongMagnitude < RUMBLE_PRESETS.parry.strongMagnitude);
    assert.ok(scaled.weakMagnitude < RUMBLE_PRESETS.parry.weakMagnitude);
  });

  it('pulses the targeted pad and throttles rapid duplicate hits', () => {
    const calls: Array<{ type: string; duration: number; strong: number; weak: number }> = [];
    const pad: GamepadLike = {
      connected: true,
      index: 0,
      vibrationActuator: {
        playEffect(type, params) {
          calls.push({
            type,
            duration: params.duration,
            strong: params.strongMagnitude,
            weak: params.weakMagnitude,
          });
        },
      },
    };

    const fired1 = triggerGamepadRumble('crit', { padIndex: 0, nowMs: 1000, getPads: () => [pad] });
    const fired2 = triggerGamepadRumble('crit', { padIndex: 0, nowMs: 1040, getPads: () => [pad] });
    const fired3 = triggerGamepadRumble('crit', { padIndex: 0, nowMs: 1200, getPads: () => [pad] });

    assert.equal(fired1, true);
    assert.equal(fired2, false, 'should throttle within minIntervalMs');
    assert.equal(fired3, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].type, 'dual-rumble');
  });

  it('suppresses rumble in reduced-motion mode and when unsupported', () => {
    const pad: GamepadLike = {
      connected: true,
      index: 1,
      vibrationActuator: {
        playEffect() {
          throw new Error('Should not be called');
        },
      },
    };

    assert.equal(
      triggerGamepadRumble('parry', { reducedMotion: true, nowMs: 500, getPads: () => [pad] }),
      false,
    );
    assert.equal(
      triggerGamepadRumble('parry', { padIndex: 3, nowMs: 500, getPads: () => [pad] }),
      false,
    );
    assert.equal(
      triggerGamepadRumble('ui_tick', {
        nowMs: 500,
        getPads: () => [{ connected: true, index: 0 }],
      }),
      false,
    );
  });
});

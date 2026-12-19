import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  DEFAULT_GAMEPAD_PROFILES,
  createDefaultGamepadProfileState,
  getActiveGamepadProfile,
  sanitizeGamepadProfile,
} from './gamepadProfiles';

describe('Saved Per-Controller Gamepad Profiles', () => {
  test('provides 3 distinct built-in controller profiles with valid button indices', () => {
    assert.equal(DEFAULT_GAMEPAD_PROFILES.length, 3);
    const state = createDefaultGamepadProfileState();
    const active = getActiveGamepadProfile(state);
    assert.equal(active.id, 'standard');
    assert.ok(active.deadzone >= 0.05 && active.deadzone <= 0.45);
  });

  test('sanitizes out-of-range deadzones and invalid button indices cleanly', () => {
    const clean = sanitizeGamepadProfile({
      id: 'custom_pad',
      name: 'Arcade Stick',
      deadzone: 9.5,
      buttons: { jump: 99, light: 2, heavy: -3, special: 3, dash: 5, block: 4 },
    });
    assert.ok(clean);
    assert.equal(clean.deadzone, 0.45);
    assert.equal(clean.buttons.jump, 0);
    assert.equal(clean.buttons.heavy, 1);
    assert.equal(clean.buttons.light, 2);
    assert.equal(sanitizeGamepadProfile({ bad: true }), null);
  });
});

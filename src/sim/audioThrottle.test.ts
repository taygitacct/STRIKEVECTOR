import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  DEFAULT_VOICE_BUDGETS,
  MusicResumeTracker,
  PENTATONIC_PICKUP_SEMITONES,
  PickupPitchChainController,
  computeEqualPowerCrossfade,
} from './audioThrottle.ts';

test('audioThrottle stays pure headless TS without Web Audio/DOM imports', () => {
  const src = fs.readFileSync(new URL('./audioThrottle.ts', import.meta.url), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\b(AudioContext|window|document|GainNode)\b/);
});

test('PickupPitchChainController enforces 45ms cooldown, max 4 voices, pentatonic climb, and 350ms reset', () => {
  assert.equal(DEFAULT_VOICE_BUDGETS.pickup.maxVoices, 4);
  assert.equal(DEFAULT_VOICE_BUDGETS.pickup.cooldownMs, 45);
  assert.equal(DEFAULT_VOICE_BUDGETS.critical_break.reserved, true);

  const ctrl = new PickupPitchChainController();
  const d0 = ctrl.tryTrigger(1000, 220);
  assert.equal(d0.allowed, true);
  assert.equal(d0.semitoneOffset, PENTATONIC_PICKUP_SEMITONES[0]);

  // Inside 45ms cooldown -> rejected
  const blocked = ctrl.tryTrigger(1030, 220);
  assert.equal(blocked.allowed, false);

  // Trigger 3 more at 50ms spacing -> fills maxVoices (4) and climbs pentatonic scale
  const d1 = ctrl.tryTrigger(1050, 220);
  const d2 = ctrl.tryTrigger(1100, 220);
  const d3 = ctrl.tryTrigger(1150, 220);
  assert.equal(d1.allowed, true);
  assert.equal(d2.allowed, true);
  assert.equal(d3.allowed, true);
  assert.ok(d3.pitchRatio > d0.pitchRatio);
  assert.ok(d3.gainMultiplier < d0.gainMultiplier, 'Gain ducks under voice saturation');

  // 5th concurrent voice blocked even after cooldown
  const d4 = ctrl.tryTrigger(1200, 220);
  assert.equal(d4.allowed, false);

  // After 350ms idle -> voices expired & pitch chain resets to root
  const resetHit = ctrl.tryTrigger(1600, 160);
  assert.equal(resetHit.allowed, true);
  assert.equal(resetHit.chainStep, 0);
  assert.equal(resetHit.semitoneOffset, 0);
});

test('equal-power crossfade maintains constant unit energy (a² + b² === 1)', () => {
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const { a, b } = computeEqualPowerCrossfade(t);
    assert.ok(Math.abs(a * a + b * b - 1) < 1e-9, `Energy drift at t=${t}`);
  }
  const mid = computeEqualPowerCrossfade(0.5);
  assert.ok(mid.a > 0.7 && mid.b > 0.7, 'No -3dB center dip');
});

test('MusicResumeTracker wraps playback offsets inside loop duration', () => {
  const tracker = new MusicResumeTracker();
  tracker.saveOffset('route_1', 42.5, 30);
  assert.equal(tracker.getResumeOffset('route_1'), 12.5);
  assert.equal(tracker.getResumeOffset('unknown_track'), 0);
  tracker.clear('route_1');
  assert.equal(tracker.getResumeOffset('route_1'), 0);
});

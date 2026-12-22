import assert from 'node:assert/strict';
import test from 'node:test';
import { SOUTH_PARK_BOYS } from './southPark';
import {
  SOUTH_PARK_BOY_CANON_PALETTES,
  computeBoyFacingOffsets,
  isMainSouthParkBoyId,
  resolveBoyExpression,
} from './southParkBoysRig';
import type { SouthParkBoyId } from './types';

const BOYS: SouthParkBoyId[] = ['stan', 'kyle', 'cartman', 'kenny'];

function hexIntToCss(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
}

test('isMainSouthParkBoyId narrows strictly to the four main boys', () => {
  for (const id of BOYS) {
    assert.equal(isMainSouthParkBoyId(id), true);
  }
  assert.equal(isMainSouthParkBoyId('butters'), false);
  assert.equal(isMainSouthParkBoyId('randy'), false);
  assert.equal(isMainSouthParkBoyId('chef'), false);
  assert.equal(isMainSouthParkBoyId(undefined), false);
});

test('SOUTH_PARK_BOY_CANON_PALETTES stays synchronized with SOUTH_PARK_BOYS matte colors', () => {
  for (const id of BOYS) {
    const pal = SOUTH_PARK_BOY_CANON_PALETTES[id];
    const spec = SOUTH_PARK_BOYS[id];
    assert.equal(pal.coat, spec.coatColor, `${id} coatColor mismatch`);
    assert.equal(pal.hat, spec.hatColor, `${id} hatColor mismatch`);
    assert.equal(pal.pants, spec.pantsColor, `${id} pantsColor mismatch`);
    assert.equal(pal.skin, spec.skinColor, `${id} skinColor mismatch`);
    assert.equal(hexIntToCss(pal.coat), spec.coatHex.toLowerCase(), `${id} coatHex mismatch`);
    assert.equal(hexIntToCss(pal.hat), spec.hatHex.toLowerCase(), `${id} hatHex mismatch`);
  }
});

test('resolveBoyExpression maps combat actions deterministically for Stan, Kyle, and Cartman', () => {
  const stanIdle = resolveBoyExpression({
    boyId: 'stan',
    action: 'idle',
    actionProgress: 0,
    timeSec: 1.5,
  });
  assert.equal(stanIdle.mouthState, 'neutral');
  assert.equal(stanIdle.handState, 'rest');

  const cartmanIdle = resolveBoyExpression({
    boyId: 'cartman',
    action: 'idle',
    actionProgress: 0,
    timeSec: 1.5,
  });
  assert.equal(cartmanIdle.mouthState, 'smirk');

  const kyleWindup = resolveBoyExpression({
    boyId: 'kyle',
    action: 'windup',
    actionProgress: 0.4,
    timeSec: 2.0,
    isWindup: true,
    hasWeapon: true,
  });
  assert.equal(kyleWindup.eyeState, 'determined');
  assert.equal(kyleWindup.mouthState, 'grimace');
  assert.equal(kyleWindup.handState, 'grip');
  assert.equal(kyleWindup.showTempleHair, true);

  const stanHeavy = resolveBoyExpression({
    boyId: 'stan',
    action: 'heavy',
    actionProgress: 0.5,
    timeSec: 2.0,
  });
  assert.equal(stanHeavy.eyeState, 'angry');
  assert.equal(stanHeavy.mouthState, 'shout_o');
  assert.equal(stanHeavy.handState, 'fist');

  const stanBlock = resolveBoyExpression({
    boyId: 'stan',
    action: 'block',
    actionProgress: 0.2,
    timeSec: 2.0,
    isBlocking: true,
  });
  assert.equal(stanBlock.eyeState, 'determined');
  assert.equal(stanBlock.mouthState, 'grimace');

  const stanHit = resolveBoyExpression({
    boyId: 'stan',
    action: 'hitstun',
    actionProgress: 0.1,
    timeSec: 2.0,
  });
  assert.equal(stanHit.eyeState, 'shocked');
  assert.equal(stanHit.mouthState, 'wobble');

  const stanFlash = resolveBoyExpression({
    boyId: 'stan',
    action: 'idle',
    actionProgress: 0,
    timeSec: 2.0,
    flashWhite: true,
  });
  assert.equal(stanFlash.eyeState, 'wince');

  const stanDown = resolveBoyExpression({
    boyId: 'stan',
    action: 'downed',
    actionProgress: 0.9,
    timeSec: 2.0,
  });
  assert.equal(stanDown.eyeState, 'dead');
  assert.equal(stanDown.mouthState, 'wobble');
});

test('Kenny mouth stays strictly hidden behind his hood under every action and override', () => {
  const actions = ['idle', 'run', 'windup', 'light1', 'heavy', 'powerup', 'hitstun', 'downed', 'block'] as const;
  for (const action of actions) {
    const state = resolveBoyExpression({
      boyId: 'kenny',
      action,
      actionProgress: 0.5,
      timeSec: 1.0,
      mouthOverride: 'shout_o',
    });
    assert.equal(state.mouthState, 'hidden', `Kenny mouth leaked during ${action}`);
    assert.equal(state.jawOpen, 0, `Kenny jaw opened during ${action}`);
  }
});

test('staggered idle blink periods prevent all boys from blinking simultaneously and honor reducedFlashing', () => {
  const periods = new Set(BOYS.map((id) => SOUTH_PARK_BOY_CANON_PALETTES[id].blinkPeriodSec));
  assert.equal(periods.size, 4, 'All four boys must have distinct blink periods');

  // Probe right at Stan's blink peak
  const stanPal = SOUTH_PARK_BOY_CANON_PALETTES.stan;
  const stanBlinkTime = stanPal.blinkPeriodSec - stanPal.blinkOffsetSec + 0.07;
  const stanAtPeak = resolveBoyExpression({
    boyId: 'stan',
    action: 'idle',
    actionProgress: 0,
    timeSec: stanBlinkTime,
  });
  assert.equal(stanAtPeak.eyeState, 'blink');
  assert.ok(stanAtPeak.blinkAmount > 0.9);

  // Under reducedFlashing, blink is disabled and jawOpen stays steady
  const stanReduced = resolveBoyExpression({
    boyId: 'stan',
    action: 'idle',
    actionProgress: 0,
    timeSec: stanBlinkTime,
    reducedFlashing: true,
  });
  assert.equal(stanReduced.eyeState, 'neutral');
  assert.equal(stanReduced.blinkAmount, 0);

  // Not all 4 boys should blink at the exact same instant
  const blinkingCount = BOYS.filter((id) => {
    const st = resolveBoyExpression({
      boyId: id,
      action: 'idle',
      actionProgress: 0,
      timeSec: stanBlinkTime,
    });
    return st.blinkAmount > 0.5;
  }).length;
  assert.ok(blinkingCount < BOYS.length);
});

test('computeBoyFacingOffsets mirrors cleanly between left and right facing', () => {
  const r = computeBoyFacingOffsets(1, 1.38, 0.9);
  const l = computeBoyFacingOffsets(-1, 1.38, 0.9);

  assert.equal(r.hatShiftX, -l.hatShiftX);
  assert.equal(r.placketShiftX, -l.placketShiftX);
  assert.equal(r.faceShiftX, -l.faceShiftX);
  assert.equal(r.backFootShiftX, -l.backFootShiftX);
  assert.equal(r.frontFootShiftX, -l.frontFootShiftX);
  // Paper drop shadow stays consistently directional
  assert.equal(r.shadowX, l.shadowX);
  assert.equal(r.shadowY, l.shadowY);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveHeroAnimState,
  resolveHeroPalette,
  mixHex,
  shadeHex,
  type HeroSpriteInput,
} from './sideScrollHeroSprites.ts';
import { MEGA_SONIC_HEROES } from './sideScrollLogic.ts';

function makeInput(overrides: Partial<HeroSpriteInput> = {}): HeroSpriteInput {
  return {
    hero: MEGA_SONIC_HEROES.sonic,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    isFlying: false,
    onGrindRail: false,
    isSkidding: false,
    walkCycle: 0,
    squashX: 1,
    squashY: 1,
    leanAngle: 0,
    time: 0,
    invulnTimer: 0,
    hurtFlashTimer: 0,
    chargeTimer: 0,
    spinDashTimer: 0,
    speedBoostTimer: 0,
    recoilTimer: 0,
    weaponLevel: 1,
    transformTier: 1,
    transformBeamTimer: 0,
    ringBank: 0,
    activeStolenColor: null,
    bossDefeated: false,
    mattePaper: false,
    reducedFlashing: false,
    ...overrides,
  };
}

test('resolveHeroAnimState transitions cleanly across all 11 gameplay poses', () => {
  assert.equal(resolveHeroAnimState(makeInput()), 'idle');
  assert.equal(resolveHeroAnimState(makeInput({ vx: 180 })), 'run');
  assert.equal(resolveHeroAnimState(makeInput({ vx: 420 })), 'peel_out');
  assert.equal(resolveHeroAnimState(makeInput({ vx: 200, speedBoostTimer: 0.5 })), 'peel_out');
  assert.equal(resolveHeroAnimState(makeInput({ vx: 150, isSkidding: true })), 'skid');
  assert.equal(resolveHeroAnimState(makeInput({ grounded: false, vy: -220 })), 'jump_rise');
  assert.equal(resolveHeroAnimState(makeInput({ grounded: false, vy: 260 })), 'fall');
  assert.equal(resolveHeroAnimState(makeInput({ grounded: false, isFlying: true })), 'hover');
  assert.equal(resolveHeroAnimState(makeInput({ onGrindRail: true, vx: 300 })), 'grind');
  assert.equal(resolveHeroAnimState(makeInput({ hero: MEGA_SONIC_HEROES.sonic, spinDashTimer: 0.3 })), 'spin_dash');
  assert.equal(resolveHeroAnimState(makeInput({ hero: MEGA_SONIC_HEROES.mega, spinDashTimer: 0.3, vx: 120 })), 'run');
  assert.equal(resolveHeroAnimState(makeInput({ hurtFlashTimer: 0.15 })), 'hurt');
  assert.equal(resolveHeroAnimState(makeInput({ bossDefeated: true, vx: 0 })), 'victory');
});

test('resolveHeroPalette applies stolen boss weapon swaps, Super/Hyper tiers, and South Park matte override', () => {
  const megaBase = resolveHeroPalette('mega');
  const megaStolen = resolveHeroPalette('mega', { activeStolenColor: '#ef4444' });
  assert.notEqual(megaStolen.armor, megaBase.armor);
  assert.equal(megaStolen.energy, '#ef4444');
  assert.equal(megaBase.outline, '#090e1a');

  const sonicSuper = resolveHeroPalette('sonic', { transformTier: 3 });
  assert.equal(sonicSuper.isSuper, true);
  assert.equal(sonicSuper.isHyper, false);
  assert.equal(sonicSuper.eye, '#dc2626');

  const sonicHyper = resolveHeroPalette('sonic', { transformTier: 9 });
  assert.equal(sonicHyper.isHyper, true);
  assert.equal(sonicHyper.armor, '#f1f5f9');

  const megaMatte = resolveHeroPalette('mega', { mattePaper: true });
  const sonicMatte = resolveHeroPalette('sonic', { mattePaper: true });
  assert.equal(megaMatte.mattePaper, true);
  assert.equal(megaMatte.outline, '#1a1a1a');
  assert.equal(sonicMatte.mattePaper, true);
  assert.equal(sonicMatte.outline, '#1a1a1a');
});

test('hero sprite color helpers stay clamped to valid 6-digit hex strings', () => {
  const hexRe = /^#[0-9a-f]{6}$/i;
  assert.match(shadeHex('#0284c7', 1.4, 30), hexRe);
  assert.match(shadeHex('#0284c7', 0.2, -50), hexRe);
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
});

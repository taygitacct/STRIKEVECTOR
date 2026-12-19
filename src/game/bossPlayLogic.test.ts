import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BOSS_CATALOG } from './bossCatalog';
import {
  PROTOTYPE_PLAYABLE_BOSS,
  computeWaveSpawnSpecs,
  createBossPlayState,
  derivePlayableBossSpec,
  stepBossPlay,
  type BossPlayInput,
} from './bossPlayLogic';

const IDLE_INPUT: BossPlayInput = {
  left: false,
  right: false,
  jumpPressed: false,
  primaryPressed: false,
  specialPressed: false,
  dashPressed: false,
  phase2Pressed: false,
};

describe('Boss Play Mode ("Be the Boss") Logic', () => {
  it('derives valid playable specs for all 324 catalog bosses', () => {
    for (const entry of BOSS_CATALOG) {
      const spec = derivePlayableBossSpec(entry);
      assert.equal(spec.id, entry.id);
      assert.ok(spec.maxHp >= 700, `${entry.id} HP too low`);
      assert.ok(spec.primaryDamage > 0 && spec.specialDamage > spec.primaryDamage);
      assert.ok(spec.specialCallout.length > 0);
    }
  });

  it('spawns escalating hero waves with champions every 3rd wave', () => {
    const w1 = computeWaveSpawnSpecs(1);
    const w3 = computeWaveSpawnSpecs(3);
    const w6 = computeWaveSpawnSpecs(6);
    assert.ok(w1.length >= 3);
    assert.ok(w3.includes('champion'), 'wave 3 should include a Champion');
    assert.ok(w6.includes('champion'), 'wave 6 should include a Champion');
    assert.ok(w6.length >= w1.length);
  });

  it('fires signature special, builds rage, and triggers Phase II Enrage', () => {
    const state = createBossPlayState(PROTOTYPE_PLAYABLE_BOSS, 1120, 600);
    // Position a hero directly in front of the boss
    state.heroes[0].x = state.x + 120;
    state.heroes[0].y = state.groundY;
    const hpBefore = state.heroes[0].hp;

    const ev1 = stepBossPlay(state, { ...IDLE_INPUT, specialPressed: true }, 0.016);
    assert.equal(ev1.specialUsed, true);
    assert.ok(state.projectiles.length > 0 || state.shockwaves.length > 0 || state.heroes[0].hp < hpBefore);

    // Fill rage and trigger Phase II
    state.rage = 100;
    state.hp = 500;
    const ev2 = stepBossPlay(state, { ...IDLE_INPUT, phase2Pressed: true }, 0.016);
    assert.equal(ev2.phase2Triggered, true);
    assert.ok(state.phase2Timer > 0);
    assert.ok(state.hp > 500, 'Phase II activation should heal a burst');
  });

  it('advances to Wave 2 after defeating all heroes in Wave 1', () => {
    const state = createBossPlayState(PROTOTYPE_PLAYABLE_BOSS, 1120, 600);
    state.heroes = [];
    for (let i = 0; i < 40; i++) {
      stepBossPlay(state, IDLE_INPUT, 0.05);
    }
    assert.equal(state.wave, 2);
    assert.ok(state.heroes.length >= 3);
    assert.ok(state.score >= 250);
  });
});

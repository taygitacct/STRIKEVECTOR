import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NON_STANDARD_MODE_OPTIONS } from './themedUniverses';
import {
  SIGNATURE_MECHANICS,
  computeCyberpunkEmpDamage,
  computeDoomGloryHeal,
  computeHollowSoulHeal,
  computeKillHealAmount,
  computeSignatureShieldGain,
  computeSignatureWaveDamage,
  computeStandBarrageDamage,
  getSignatureMechanic,
} from './universeMechanics';

const ALL_THEMED_UNIVERSES = [
  'homestar',
  'dragon_ball',
  'matrix',
  'playstation',
  'nintendo',
  'xbox',
  'cyberpunk',
  'one_piece',
  'sega_genesis',
  'jujutsu_kaisen',
  'demon_slayer',
  'chainsaw_man',
  'hazbin_hotel',
  'hades',
  'hollow_knight',
  'jojo',
  'bleach',
  'arcane',
  'doom',
] as const;

describe('Signature Universe Mechanics (All 19/19 Universes)', () => {
  it('defines a unique active rule & HUD badge for every themed universe and null for core/special modes', () => {
    assert.equal(Object.keys(SIGNATURE_MECHANICS).length, 19);
    const badgeLabels = new Set<string>();
    for (const id of ALL_THEMED_UNIVERSES) {
      const def = getSignatureMechanic(id);
      assert.ok(def, `Missing mechanic for ${id}`);
      assert.equal(def.id, id);
      assert.ok(def.badgeLabel.length > 0);
      assert.ok(def.shortHint.length > 0);
      assert.ok(def.accentHex.startsWith('#'));
      assert.ok(def.dash || def.combo || def.kill, `${id} must define at least one gameplay hook`);
      assert.ok(!badgeLabels.has(def.badgeLabel), `Duplicate badgeLabel for ${id}: ${def.badgeLabel}`);
      badgeLabels.add(def.badgeLabel);
    }

    // Confirm every themed mode in NON_STANDARD_MODE_OPTIONS is covered
    const nonThemedSpecials = new Set([
      'dark_souls',
      'south_park',
      'vampire_survivors',
      'mega_sonic',
      'vectormon',
    ]);
    for (const opt of NON_STANDARD_MODE_OPTIONS) {
      if (nonThemedSpecials.has(opt.id)) continue;
      assert.ok(getSignatureMechanic(opt.id), `Dropdown themed mode ${opt.id} missing signature mechanic`);
    }

    assert.equal(getSignatureMechanic('story'), null);
    assert.equal(getSignatureMechanic('survival'), null);
    assert.equal(getSignatureMechanic('south_park'), null);
    assert.equal(getSignatureMechanic('dark_souls'), null);
  });

  it('computes Doom Glory Kill heal with close-range and boss bonuses', () => {
    const ranged = computeDoomGloryHeal(100, false, false);
    const close = computeDoomGloryHeal(100, false, true);
    const boss = computeDoomGloryHeal(100, true, false);
    assert.ok(close.hp > ranged.hp);
    assert.ok(boss.hp > close.hp);
    assert.ok(boss.shield > close.shield);
  });

  it('gates Hollow Knight Soul Focus heal by energy and missing HP', () => {
    assert.equal(computeHollowSoulHeal(100, 100, 80).canHeal, false);
    assert.equal(computeHollowSoulHeal(50, 100, 30).canHeal, false);
    const ready = computeHollowSoulHeal(50, 100, 60);
    assert.equal(ready.canHeal, true);
    assert.equal(ready.energyCost, 45);
    assert.ok(ready.healAmount >= 15);
  });

  it('scales Cyberpunk EMP, JoJo Stand Barrage, and generic wave/heal/shield helpers safely', () => {
    assert.ok(computeCyberpunkEmpDamage(30, false) > computeCyberpunkEmpDamage(30, true));
    assert.ok(computeStandBarrageDamage(30, 30) > computeStandBarrageDamage(30, 5));
    assert.ok(computeSignatureWaveDamage(30, 1.0, false, 0.6) > computeSignatureWaveDamage(30, 1.0, true, 0.6));
    assert.ok(computeKillHealAmount(100, 0.07, 0.18, true) > computeKillHealAmount(100, 0.07, 0.18, false));
    assert.equal(computeSignatureShieldGain(10, 20, 18), 28);
    assert.equal(computeSignatureShieldGain(100, 20, 18), 48);
  });

  it('respects cooldowns and valid combo intervals across all 19 rules', () => {
    for (const def of Object.values(SIGNATURE_MECHANICS)) {
      if (def.combo) {
        assert.ok(def.combo.interval >= 3 && def.combo.interval <= 12, `Bad combo interval for ${def.id}`);
        assert.ok(def.combo.radius >= 120, `Bad combo radius for ${def.id}`);
      }
      if (def.dash && !def.dash.usesSoulFocus) {
        assert.ok(def.dash.cooldown >= 1.2, `Cooldown too short for ${def.id}`);
      }
      if (def.kill?.lowHpThreshold !== undefined) {
        assert.ok(def.kill.lowHpThreshold > 0 && def.kill.lowHpThreshold < 1);
      }
    }
  });
});

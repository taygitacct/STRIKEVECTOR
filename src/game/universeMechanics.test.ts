import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SIGNATURE_MECHANICS,
  computeCyberpunkEmpDamage,
  computeDoomGloryHeal,
  computeHollowSoulHeal,
  computeStandBarrageDamage,
  getSignatureMechanic,
} from './universeMechanics';

describe('Signature Universe Mechanics (Pilot Batch)', () => {
  it('exposes metadata for all 5 pilot universes and returns null for others', () => {
    for (const id of ['matrix', 'jojo', 'hollow_knight', 'doom', 'cyberpunk'] as const) {
      const def = getSignatureMechanic(id);
      assert.ok(def, `Missing mechanic for ${id}`);
      assert.equal(def.id, id);
      assert.ok(def.badgeLabel.length > 0);
      assert.ok(SIGNATURE_MECHANICS[id].shortHint.length > 0);
    }
    assert.equal(getSignatureMechanic('story'), null);
    assert.equal(getSignatureMechanic('south_park'), null);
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

  it('scales Cyberpunk EMP and JoJo Stand Barrage damage safely', () => {
    assert.ok(computeCyberpunkEmpDamage(30, false) > computeCyberpunkEmpDamage(30, true));
    assert.ok(computeStandBarrageDamage(30, 30) > computeStandBarrageDamage(30, 5));
  });
});

import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  SIEGE_OVERCHARGE_COST,
  applyTurretBuildOrUpgrade,
  computeSiegeWavePlan,
  computeTurretStats,
  createDefaultSiegePads,
  triggerCoreOverchargeCheck,
} from './coreSiegeLogic';

describe('Core Siege Hybrid Mode Logic (Section 2.7)', () => {
  test('creates 6 evenly spaced turret pads around the Vector Core', () => {
    const pads = createDefaultSiegePads();
    assert.equal(pads.length, 6);
    for (const p of pads) {
      assert.equal(p.turret, null);
      const r = Math.hypot(p.x, p.y);
      assert.ok(r > 140 && r < 165);
    }
  });

  test('builds, upgrades to Lv.3, rejects maxed pads and insufficient scrap', () => {
    const [pad] = createDefaultSiegePads();
    const fail = applyTurretBuildOrUpgrade(pad, 'arc', 20);
    assert.equal(fail.ok, false);
    assert.equal(fail.action, 'insufficient_scrap');

    const b = applyTurretBuildOrUpgrade(pad, 'arc', 300);
    assert.equal(b.ok, true);
    assert.equal(b.action, 'built');
    assert.equal(pad.turret?.level, 1);

    const u2 = applyTurretBuildOrUpgrade(pad, 'pulse', b.remainingScrap);
    assert.equal(u2.ok, true);
    assert.equal(u2.action, 'upgraded');
    assert.equal(pad.turret?.kind, 'arc');
    assert.equal(pad.turret?.level, 2);

    const u3 = applyTurretBuildOrUpgrade(pad, 'arc', u2.remainingScrap);
    assert.equal(u3.ok, true);
    assert.equal(pad.turret?.level, 3);

    const maxed = applyTurretBuildOrUpgrade(pad, 'arc', 999);
    assert.equal(maxed.ok, false);
    assert.equal(maxed.action, 'maxed');

    assert.ok(computeTurretStats('arc', 3).damage > computeTurretStats('arc', 1).damage);
  });

  test('plans escalating universe raid waves with bosses every 3rd wave and overcharge heals core', () => {
    const w1 = computeSiegeWavePlan(1);
    const w3 = computeSiegeWavePlan(3);
    assert.equal(w1.hasBoss, false);
    assert.equal(w3.hasBoss, true);
    assert.ok(w3.enemyCount > w1.enemyCount);
    assert.ok(w3.bossHp > w3.enemyHp);

    const ocFail = triggerCoreOverchargeCheck(SIEGE_OVERCHARGE_COST - 1, 50, 200);
    assert.equal(ocFail.ok, false);
    const ocOk = triggerCoreOverchargeCheck(SIEGE_OVERCHARGE_COST + 10, 100, 200);
    assert.equal(ocOk.ok, true);
    assert.equal(ocOk.remainingScrap, 10);
    assert.equal(ocOk.nextCoreHp, 132);

    const w18 = computeSiegeWavePlan(18);
    assert.ok(
      w18.bossHp <= Math.round(w18.enemyHp * 8.5) + 1,
      `wave 18 bossHp multiplier exceeded 8.5x (${w18.bossHp}/${w18.enemyHp})`,
    );
  });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLabBossMoveset,
  evaluateLabDefenseTiming,
  getLabMeleeTuning,
  getLabRangedTuning,
  getLabTransformDamageMult,
  mapLabBossActionTo3DClip,
} from './trainingLabLogic.ts';

test('buildLabBossMoveset scales windups for Dark Souls and keeps South Park matte colors', () => {
  const core = buildLabBossMoveset({ kind: 'creator' });
  const souls = buildLabBossMoveset({ kind: 'dark_souls' });
  const sp = buildLabBossMoveset({ kind: 'south_park' });

  assert.equal(core.length, 3);
  assert.ok(souls[0].windupF > core[0].windupF);
  assert.ok(souls[0].perfectWindowF > core[0].perfectWindowF);
  assert.equal(sp[0].color, '#cbd5e1');
  assert.equal(sp[2].label, 'Cutout Wallop');
});

test('evaluateLabDefenseTiming grades perfect, early guard, and whiff cleanly', () => {
  const [attack] = buildLabBossMoveset({ kind: 'creator' });
  const impactFrame = attack.windupF + 1;

  const perfectParry = evaluateLabDefenseTiming({
    mode: 'parry',
    inputKind: 'parry',
    attack,
    moveFrame: impactFrame - 4,
  });
  assert.equal(perfectParry.grade, 'perfect');
  assert.ok(perfectParry.bossStaggerF > 0);

  const perfectDodge = evaluateLabDefenseTiming({
    mode: 'dodge',
    inputKind: 'dodge',
    attack,
    moveFrame: impactFrame - 2,
  });
  assert.equal(perfectDodge.grade, 'perfect');
  assert.ok(perfectDodge.playerInvulnF >= 20);

  const early = evaluateLabDefenseTiming({
    mode: 'parry',
    inputKind: 'parry',
    attack,
    moveFrame: impactFrame - attack.perfectWindowF - 5,
  });
  assert.equal(early.grade, 'good');

  const whiff = evaluateLabDefenseTiming({
    mode: 'dodge',
    inputKind: 'dodge',
    attack,
    moveFrame: 2,
  });
  assert.equal(whiff.grade, 'miss');
});

test('weapon tuning, transform multiplier, and 3D clip mapping stay monotonic and bounded', () => {
  assert.ok(getLabMeleeTuning('hammer').damageMult > getLabMeleeTuning('dual_daggers').damageMult);
  assert.ok(getLabRangedTuning('plasma_cannon').damageMult > getLabRangedTuning('machine_gun').damageMult);
  assert.equal(getLabTransformDamageMult(1), 1);
  assert.ok(getLabTransformDamageMult(10) > getLabTransformDamageMult(5));
  assert.equal(mapLabBossActionTo3DClip('windup'), 'windup');
  assert.equal(mapLabBossActionTo3DClip('staggered'), 'stagger');
  assert.equal(mapLabBossActionTo3DClip('special'), 'slam');
});

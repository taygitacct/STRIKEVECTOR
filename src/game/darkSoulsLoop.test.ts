import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyBossPoiseHit,
  buildChapterMapNodes,
  buildGoldenPhantomProfile,
  canRecoverBloodstain,
  computeBossPoiseMax,
  computePoiseDamage,
  computeVectorSoulsReward,
  getBonfireCheckpointFloor,
  getChapterIndexForFloor,
  isBonfireFloor,
  isFogGateFloor,
} from './darkSoulsLoop';

test('Dark Souls floor classification links bonfires and fog gates cleanly', () => {
  assert.equal(getChapterIndexForFloor(1), 0);
  assert.equal(getChapterIndexForFloor(3), 0);
  assert.equal(getChapterIndexForFloor(4), 1);
  assert.equal(getChapterIndexForFloor(30), 9);

  assert.equal(isBonfireFloor(1), true);
  assert.equal(isBonfireFloor(4), true);
  assert.equal(isBonfireFloor(2), false);
  assert.equal(isFogGateFloor(3), true);
  assert.equal(isFogGateFloor(30), true);
  assert.equal(isFogGateFloor(5), false);

  assert.equal(getBonfireCheckpointFloor(5), 4);
  assert.equal(getBonfireCheckpointFloor(30), 28);
});

test('buildChapterMapNodes marks current, lit bonfire, fog gate, and bloodstain', () => {
  const nodes = buildChapterMapNodes(5, [1, 4], 5);
  assert.equal(nodes.length, 3);
  assert.equal(nodes[0]!.kind, 'bonfire');
  assert.equal(nodes[0]!.lit, true);
  assert.equal(nodes[1]!.current, true);
  assert.equal(nodes[1]!.hasBloodstain, true);
  assert.equal(nodes[2]!.kind, 'fog_gate');
});

test('Boss poise accumulation triggers stagger & riposte on break', () => {
  const max = computeBossPoiseMax(true, 0);
  assert.ok(max >= 100);
  const heavyDmg = computePoiseDamage({ rawDamage: 60, isHeavy: true });
  const lightDmg = computePoiseDamage({ rawDamage: 60, isHeavy: false });
  assert.ok(heavyDmg > lightDmg);

  const partial = applyBossPoiseHit(max, max, 25);
  assert.equal(partial.staggered, false);
  assert.equal(partial.riposteReady, false);

  const broken = applyBossPoiseHit(18, max, 25);
  assert.equal(broken.poiseCurrent, 0);
  assert.equal(broken.staggered, true);
  assert.equal(broken.riposteReady, true);
});

test('Bloodstain recovery radius & golden phantom profile checks', () => {
  const stain = {
    floor: 6,
    x: 500,
    y: 420,
    souls: 1850,
    chapterTitle: 'Cathedral',
    createdAt: Date.now(),
  };
  assert.equal(canRecoverBloodstain(stain, 6, 510, 425), true);
  assert.equal(canRecoverBloodstain(stain, 5, 500, 420), false);
  assert.equal(canRecoverBloodstain(stain, 6, 700, 420), false);

  const ph = buildGoldenPhantomProfile(3, 0);
  assert.ok(ph.name.length > 0);
  assert.ok(ph.hpRatio > 0.5 && ph.hpRatio <= 1);
  assert.ok(computeVectorSoulsReward('boss', 3) > computeVectorSoulsReward('miniboss', 3));
});

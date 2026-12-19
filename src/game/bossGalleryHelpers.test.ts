import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GALLERY_POSES,
  computePoseFrameState,
  getGalleryComparePairs,
  getGalleryRepLabel,
  mapGalleryPoseTo3DClip,
  sanitizeExportFilename,
  wrapCardLines,
} from './bossGalleryHelpers.ts';

test('GALLERY_POSES exposes the 5 canonical pose controls', () => {
  assert.deepEqual(
    GALLERY_POSES.map((p) => p.id),
    ['idle', 'attack', 'windup', 'powerup', 'staggered'],
  );
  for (const pose of GALLERY_POSES) {
    assert.ok(pose.label.length > 0);
    assert.ok(pose.cycleDuration > 0);
  }
});

test('computePoseFrameState drives smooth bounded frames and attack cycling', () => {
  const idleFrame = computePoseFrameState('idle', 0.5);
  assert.equal(idleFrame.action, 'idle');
  assert.equal(idleFrame.isWindup, false);

  const windupFrame = computePoseFrameState('windup', 0.3);
  assert.equal(windupFrame.action, 'windup');
  assert.equal(windupFrame.isWindup, true);

  const attackCycle = GALLERY_POSES.find((p) => p.id === 'attack')!.cycleDuration;
  const a0 = computePoseFrameState('attack', 0.1);
  const a1 = computePoseFrameState('attack', attackCycle + 0.1);
  const a2 = computePoseFrameState('attack', attackCycle * 2 + 0.1);
  assert.deepEqual(
    [a0.action, a1.action, a2.action],
    ['light1', 'light2', 'heavy'],
  );
  assert.ok(a0.actionProgress >= 0 && a0.actionProgress <= 1);

  const powerup = computePoseFrameState('powerup', 0.4);
  assert.equal(powerup.action, 'powerup');
  assert.ok(powerup.glowBoost > 0);

  const staggered = computePoseFrameState('staggered', Number.NaN);
  assert.equal(staggered.action, 'staggered');
  assert.ok(Number.isFinite(staggered.actionProgress));
});

test('mapGalleryPoseTo3DClip maps every gallery pose to a valid 3D clip', () => {
  assert.equal(mapGalleryPoseTo3DClip('idle'), 'idle');
  assert.equal(mapGalleryPoseTo3DClip('attack'), 'attack');
  assert.equal(mapGalleryPoseTo3DClip('windup'), 'windup');
  assert.equal(mapGalleryPoseTo3DClip('powerup'), 'slam');
  assert.equal(mapGalleryPoseTo3DClip('staggered'), 'stagger');
});

test('getGalleryComparePairs covers 2-way and 3-way boss exhibits accurately', () => {
  assert.equal(getGalleryComparePairs(false, false).length, 0);

  const oilOnly = getGalleryComparePairs(true, false);
  assert.deepEqual(
    oilOnly.map((p) => [p.left, p.right]),
    [['asset', 'painting']],
  );

  const threeDOnly = getGalleryComparePairs(false, true);
  assert.deepEqual(
    threeDOnly.map((p) => [p.left, p.right]),
    [['asset', '3d']],
  );

  const allThree = getGalleryComparePairs(true, true);
  assert.deepEqual(
    allThree.map((p) => [p.left, p.right]),
    [
      ['asset', 'painting'],
      ['asset', '3d'],
      ['painting', '3d'],
    ],
  );

  assert.equal(getGalleryRepLabel('asset'), 'In-Game Rig');
  assert.equal(getGalleryRepLabel('painting'), 'Oil Painting');
  assert.equal(getGalleryRepLabel('3d'), '3D / .GLB');
});

test('sanitizeExportFilename and wrapCardLines format trading cards safely', () => {
  assert.equal(
    sanitizeExportFilename('Malakor, Soul of Cinder!'),
    'strikevector-card-malakor-soul-of-cinder.png',
  );
  assert.equal(sanitizeExportFilename('   '), 'strikevector-card-boss.png');

  const lines = wrapCardLines('You dare approach the throne of embers without fear or honor?', 24, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines[0].length <= 24);
  assert.ok(lines[1].endsWith('…'));
  assert.deepEqual(wrapCardLines('', 30, 3), []);
});

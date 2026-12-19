import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  FINALE_3D_BOSS_LIST,
  FINALE_3D_BOSS_SPECS,
  FINALE_3D_GLB_LIMITS,
  FINALE_3D_STANDARD_CLIPS,
  mapActionToFinaleClip,
  matchFinale3DBossId,
  resolveActiveFinale3DBoss,
} from './finale3DBossManifest';

describe('Finale 3D Boss Manifest & Gating (Section 3.8)', () => {
  test('registers the 3 colossal finale encounters with relative .glb paths and bounded budgets', () => {
    assert.equal(FINALE_3D_BOSS_LIST.length, 3);
    for (const spec of FINALE_3D_BOSS_LIST) {
      assert.ok(
        spec.modelPath.startsWith('./assets/models/') && spec.modelPath.endsWith('.glb'),
        `Expected relative .glb path on ${spec.id}, got ${spec.modelPath}`,
      );
      assert.ok(spec.maxTriangles > 0 && spec.maxTriangles <= FINALE_3D_GLB_LIMITS.maxTriangles);
      assert.ok(
        spec.maxFileSizeBytes > 0 &&
          spec.maxFileSizeBytes <= FINALE_3D_GLB_LIMITS.maxFileSizeBytes,
      );
      assert.deepEqual(spec.requiredClips, FINALE_3D_STANDARD_CLIPS);
      assert.ok(spec.anchorNodes.length >= 3);
    }
    assert.equal(FINALE_3D_BOSS_SPECS.master_hand.maxTriangles, 18_000);
    assert.equal(FINALE_3D_BOSS_SPECS.chaos_zero.maxTriangles, 22_000);
    assert.equal(FINALE_3D_BOSS_SPECS.malakor_soul_of_cinder.maxTriangles, 28_000);
  });

  test('matches exact catalog IDs and boss names cleanly without false positives', () => {
    assert.equal(matchFinale3DBossId('nin_boss_master_hand', 'MASTER HAND'), 'master_hand');
    assert.equal(matchFinale3DBossId('sg_boss_chaos_zero', 'CHAOS ZERO'), 'chaos_zero');
    assert.equal(
      matchFinale3DBossId('ds_malakor', 'MALAKOR, SOUL OF CINDER'),
      'malakor_soul_of_cinder',
    );
    assert.equal(matchFinale3DBossId('custom_stage', 'Soul of Cinder Echo'), 'malakor_soul_of_cinder');
    assert.equal(matchFinale3DBossId('ds_artorias', 'Knight Artorias'), null);
    assert.equal(matchFinale3DBossId('nin_boss_bowser', 'Bowser'), null);
  });

  test('disables 3D overlay in South Park matte mode, Reduced Flashing, or when disabled', () => {
    assert.equal(
      resolveActiveFinale3DBoss({
        bossId: 'nin_boss_master_hand',
        bossName: 'MASTER HAND',
        isSouthPark: false,
        reducedFlashing: false,
      }),
      'master_hand',
    );
    assert.equal(
      resolveActiveFinale3DBoss({
        bossId: 'sg_boss_chaos_zero',
        bossName: 'CHAOS ZERO',
        isSouthPark: true,
        reducedFlashing: false,
      }),
      null,
    );
    assert.equal(
      resolveActiveFinale3DBoss({
        bossId: 'ds_malakor',
        bossName: 'MALAKOR, SOUL OF CINDER',
        isSouthPark: false,
        reducedFlashing: true,
      }),
      null,
    );
    assert.equal(
      resolveActiveFinale3DBoss({
        bossId: 'ds_malakor',
        bossName: 'MALAKOR, SOUL OF CINDER',
        isSouthPark: false,
        reducedFlashing: false,
        enabled: false,
      }),
      null,
    );
  });

  test('maps 2D combat actions onto standardized .glb animation clips', () => {
    assert.equal(mapActionToFinaleClip('idle'), 'idle');
    assert.equal(mapActionToFinaleClip('idle', { isWindingUp: true }), 'windup');
    assert.equal(mapActionToFinaleClip('attack1'), 'attack');
    assert.equal(mapActionToFinaleClip('bossCombo'), 'attack');
    assert.equal(mapActionToFinaleClip('slam'), 'slam');
    assert.equal(mapActionToFinaleClip('idle', { isHitstun: true }), 'hitstun');
    assert.equal(mapActionToFinaleClip('attack1', { isStaggered: true }), 'stagger');
  });
});

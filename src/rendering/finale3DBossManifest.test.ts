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

describe('Finale 3D Boss Manifest & Gating (Section 3.8 + Overhaul)', () => {
  test('registers the 19 flagship 3D encounters with relative .glb paths and bounded budgets', () => {
    assert.equal(FINALE_3D_BOSS_LIST.length, 19);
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
    assert.equal(FINALE_3D_BOSS_SPECS.ds_artorias.maxTriangles, 24_000);
    assert.equal(FINALE_3D_BOSS_SPECS.bowser.maxTriangles, 24_000);
    assert.equal(FINALE_3D_BOSS_SPECS.cyberdemon.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.adam_smasher.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.jjk_boss_sukuna.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.hk_boss_hollow_knight.maxTriangles, 22_000);
    assert.equal(FINALE_3D_BOSS_SPECS.sg_boss_metal_sonic.maxTriangles, 22_000);
    assert.equal(FINALE_3D_BOSS_SPECS.db_boss_frieza.maxTriangles, 24_000);
    assert.equal(FINALE_3D_BOSS_SPECS.sg_boss_eggman.maxTriangles, 24_000);
    assert.equal(FINALE_3D_BOSS_SPECS.hd_boss_hades.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.kny_boss_muzan.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.jjk_boss_mahoraga.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.bl_boss_ulquiorra.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.jojo_boss_dio.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.asmongold.maxTriangles, 26_000);
    assert.equal(FINALE_3D_BOSS_SPECS.filian.maxTriangles, 24_000);
  });

  test('matches exact catalog IDs and boss names cleanly without false positives', () => {
    assert.equal(matchFinale3DBossId('nin_boss_master_hand', 'MASTER HAND'), 'master_hand');
    assert.equal(matchFinale3DBossId('sg_boss_chaos_zero', 'CHAOS ZERO'), 'chaos_zero');
    assert.equal(
      matchFinale3DBossId('ds_malakor', 'MALAKOR, SOUL OF CINDER'),
      'malakor_soul_of_cinder',
    );
    assert.equal(matchFinale3DBossId('custom_stage', 'Soul of Cinder Echo'), 'malakor_soul_of_cinder');
    assert.equal(matchFinale3DBossId('ds_artorias', 'Knight Artorias'), 'ds_artorias');
    assert.equal(matchFinale3DBossId('nin_boss_bowser', 'Bowser'), 'bowser');
    assert.equal(matchFinale3DBossId('dm_boss_cyberdemon', 'Cyberdemon'), 'cyberdemon');
    assert.equal(matchFinale3DBossId('cp_boss_smasher', 'Adam Smasher'), 'adam_smasher');
    assert.equal(matchFinale3DBossId('jjk_boss_sukuna', 'Ryomen Sukuna'), 'jjk_boss_sukuna');
    assert.equal(matchFinale3DBossId('hk_boss_hollow_knight', 'The Hollow Knight'), 'hk_boss_hollow_knight');
    assert.equal(matchFinale3DBossId('sg_boss_metal_sonic', 'Metal Sonic'), 'sg_boss_metal_sonic');
    assert.equal(matchFinale3DBossId('db_boss_frieza', 'FRIEZA (100% FINAL FORM)'), 'db_boss_frieza');
    assert.equal(matchFinale3DBossId('sg_boss_eggman', 'DR. IVO EGGMAN'), 'sg_boss_eggman');
    assert.equal(matchFinale3DBossId('hd_boss_hades', 'LORD HADES'), 'hd_boss_hades');
    assert.equal(matchFinale3DBossId('kny_boss_muzan', 'MUZAN KIBUTSUJI'), 'kny_boss_muzan');
    assert.equal(matchFinale3DBossId('jjk_boss_mahoraga', 'MAHORAGA (EIGHT-HANDLED)'), 'jjk_boss_mahoraga');
    assert.equal(matchFinale3DBossId('bl_boss_ulquiorra', 'ULQUIORRA CIFER'), 'bl_boss_ulquiorra');
    assert.equal(matchFinale3DBossId('jojo_boss_dio', 'DIO (THE WORLD)'), 'jojo_boss_dio');
    assert.equal(matchFinale3DBossId('asmongold', 'ASMONGOLD'), 'asmongold');
    assert.equal(matchFinale3DBossId('filian', 'FILIAN'), 'filian');
    assert.equal(matchFinale3DBossId('jojo_boss_kakyoin_dio', 'Kakyoin'), null);
    assert.equal(matchFinale3DBossId('thrall', 'DIO Vampire Thrall'), null);
    assert.equal(matchFinale3DBossId('hz_boss_alastor', 'Alastor (Radio Demon)'), null);
    assert.equal(matchFinale3DBossId('videogamedunkey', 'VideoGameDunkey'), null);
    assert.equal(matchFinale3DBossId('nin_boss_kirby', 'Kirby'), null);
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

  test('maps real FighterAction values and legacy aliases onto standardized .glb clips', () => {
    assert.equal(mapActionToFinaleClip('idle'), 'idle');
    assert.equal(mapActionToFinaleClip('run'), 'idle');
    assert.equal(mapActionToFinaleClip('windup'), 'windup');
    assert.equal(mapActionToFinaleClip('idle', { isWindingUp: true }), 'windup');
    assert.equal(mapActionToFinaleClip('light1'), 'attack');
    assert.equal(mapActionToFinaleClip('light2'), 'attack');
    assert.equal(mapActionToFinaleClip('light3'), 'attack');
    assert.equal(mapActionToFinaleClip('heavy'), 'attack');
    assert.equal(mapActionToFinaleClip('special'), 'attack');
    assert.equal(mapActionToFinaleClip('riposte'), 'attack');
    assert.equal(mapActionToFinaleClip('attack1'), 'attack');
    assert.equal(mapActionToFinaleClip('bossCombo'), 'attack');
    assert.equal(mapActionToFinaleClip('airSlam'), 'slam');
    assert.equal(mapActionToFinaleClip('slam'), 'slam');
    assert.equal(mapActionToFinaleClip('hitstun'), 'hitstun');
    assert.equal(mapActionToFinaleClip('idle', { isHitstun: true }), 'hitstun');
    assert.equal(mapActionToFinaleClip('staggered'), 'stagger');
    assert.equal(mapActionToFinaleClip('attack1', { isStaggered: true }), 'stagger');
  });
});

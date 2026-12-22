import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import {
  buildGundamPartGlbUrl,
  computeRoughnessDelta,
  computeThirdPersonCameraAnchor,
  computeUnitRigMetrics,
  GUNDAM_SOCKET_SLOTS,
  GUNPLA_FINISH_SPEC,
  HEAVY_MS_PROPORTIONS,
  sanitizeGlbPartId,
  STANDARD_MS_PROPORTIONS,
  sumNormalizedProportions,
} from './gundamRigTypes.ts';

describe('gundamRigTypes — proportions, PBR separation & socket contracts', () => {
  it('normalized vertical proportions sum strictly to 1.0 for both standard and heavy MS', () => {
    const stdSum = sumNormalizedProportions(STANDARD_MS_PROPORTIONS);
    const hvySum = sumNormalizedProportions(HEAVY_MS_PROPORTIONS);
    assert.ok(Math.abs(stdSum - 1.0) < 1e-6, `STANDARD sum was ${stdSum}`);
    assert.ok(Math.abs(hvySum - 1.0) < 1e-6, `HEAVY sum was ${hvySum}`);
  });

  it('computes monotonically ascending ground-seated joint metrics matching unit heightM', () => {
    const rx78 = GUNDAM_UNITS.eff_rx78_2;
    const zaku = GUNDAM_UNITS.zeon_zaku_ii;
    const mRx = computeUnitRigMetrics(rx78.heightM, rx78.cockpitEyeRatio, 'standard');
    const mZk = computeUnitRigMetrics(zaku.heightM, zaku.cockpitEyeRatio, 'heavy');

    for (const m of [mRx, mZk]) {
      assert.ok(m.ankleY > 0);
      assert.ok(m.kneeY > m.ankleY);
      assert.ok(m.hipY > m.kneeY);
      assert.ok(m.waistY > m.hipY);
      assert.ok(m.chestBaseY > m.waistY);
      assert.ok(m.shoulderY > m.chestBaseY);
      assert.ok(m.neckY > m.shoulderY);
      assert.ok(m.headCenterY > m.neckY);
      assert.ok(m.headCrownY > m.headCenterY);
      assert.ok(Math.abs(m.headCrownY - m.heightM) < 1e-5, `crown ${m.headCrownY} vs height ${m.heightM}`);
      assert.ok(m.cockpitEyeY > 0 && m.cockpitEyeY < m.heightM);
    }

    assert.ok(mZk.torsoWidth / mZk.heightM > mRx.torsoWidth / mRx.heightM, 'Zaku II frame should read broader than RX-78-2');
    assert.ok(mZk.shoulderHalfSpan / mZk.heightM > mRx.shoulderHalfSpan / mRx.heightM);
  });

  it('enforces >= 0.25 PBR roughness contrast between painted armor and adjacent materials', () => {
    const s = GUNPLA_FINISH_SPEC;
    assert.ok(computeRoughnessDelta(s.armorPrimaryRoughness, s.innerFrameRoughness) >= 0.25);
    assert.ok(computeRoughnessDelta(s.armorPrimaryRoughness, s.brushedMetalRoughness) >= 0.25);
    assert.ok(computeRoughnessDelta(s.armorPrimaryRoughness, s.conduitRubberRoughness) >= 0.25);
    assert.ok(computeRoughnessDelta(s.armorPrimaryRoughness, s.visorGlassRoughness) >= 0.25);
    assert.ok(s.visorClearcoat >= 0.8);
  });

  it('computes GTA/GB4 over-the-shoulder chase camera anchors with ADS tightening', () => {
    const rx78 = GUNDAM_UNITS.eff_rx78_2;
    const normal = computeThirdPersonCameraAnchor(rx78.heightM, rx78.radiusM, false);
    const ads = computeThirdPersonCameraAnchor(rx78.heightM, rx78.radiusM, true);

    assert.ok(normal.offsetX > 0, 'right-shoulder offset');
    assert.ok(normal.offsetZ > 0, 'camera trails behind +Z when unit faces -Z');
    assert.ok(normal.lookAheadZ < 0, 'camera looks forward down -Z');
    assert.ok(ads.offsetZ < normal.offsetZ, 'ADS tightens trailing distance');
    assert.ok(ads.lookAheadZ < normal.lookAheadZ, 'ADS focuses farther downrange');
  });

  it('builds safe relative .glb socket URLs and exposes all 9 Breaker slots', () => {
    assert.equal(sanitizeGlbPartId('RX-78-2/Head!'), 'rx-78-2_head_');
    assert.equal(buildGundamPartGlbUrl('rx78_head'), './assets/models/gundam/rx78_head.glb');
    assert.ok(buildGundamPartGlbUrl('zaku2_torso').startsWith('./'));
    assert.equal(GUNDAM_SOCKET_SLOTS.length, 9);
    assert.ok(GUNDAM_SOCKET_SLOTS.includes('backpack'));
    assert.ok(GUNDAM_SOCKET_SLOTS.includes('shield'));
  });
});

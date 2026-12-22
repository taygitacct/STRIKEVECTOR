import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSeededStarPositions,
  computeBossTelegraphAngles,
  computeRenderShakeOffset,
  getTemperatureShapeMotif,
  sampleObservatoryPalette,
} from './latentDriftVisuals.ts';

test('sampleObservatoryPalette shifts motifs and motion across Crystal, Flow, and Fracture', () => {
  const cold = sampleObservatoryPalette(0.15, false);
  const warm = sampleObservatoryPalette(0.6, false);
  const hot = sampleObservatoryPalette(1.25, false);

  assert.equal(cold.band, 'crystal');
  assert.equal(cold.motif, 'crystal_diamond');
  assert.equal(warm.band, 'flow');
  assert.equal(warm.motif, 'flow_arc');
  assert.equal(hot.band, 'fracture');
  assert.equal(hot.motif, 'fracture_chevron');

  assert.ok(cold.stringVibrationAmp < warm.stringVibrationAmp);
  assert.ok(warm.stringVibrationAmp < hot.stringVibrationAmp);
  assert.notEqual(cold.skyBottom, hot.skyBottom);
});

test('reducedFlashing clamps shake, vibration, flashes, and keeps motifs distinct', () => {
  const hotReduced = sampleObservatoryPalette(1.3, true);
  assert.equal(hotReduced.shakeScale, 0);
  assert.equal(hotReduced.stringVibrationAmp, 0);
  assert.ok(hotReduced.flashScale < 0.5);
  assert.equal(hotReduced.motif, getTemperatureShapeMotif('fracture'));

  const shake = computeRenderShakeOffset({ shake: 9, elapsedSec: 1.2 }, true);
  assert.deepEqual(shake, { ox: 0, oy: 0 });
  const liveShake = computeRenderShakeOffset({ shake: 9, elapsedSec: 1.2 }, false);
  assert.ok(Math.hypot(liveShake.ox, liveShake.oy) > 0);
});

test('buildSeededStarPositions is deterministic per Axiom seed and bounded', () => {
  const a = buildSeededStarPositions('LD-ALPHA1', 40);
  const b = buildSeededStarPositions('LD-ALPHA1', 40);
  const c = buildSeededStarPositions('LD-BETA99', 40);

  assert.equal(a.length, 40);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.ok(a.every((s) => s.nx >= 0 && s.nx <= 1 && s.ny >= 0 && s.ny <= 1));
});

test('computeBossTelegraphAngles matches Unfinished Sentence volley fan counts and spreads', () => {
  const crystalP1 = computeBossTelegraphAngles(
    { x: 800, y: 500, avoidedBand: 'crystal', phase: 1 },
    400,
    500,
  );
  const fractureP1 = computeBossTelegraphAngles(
    { x: 800, y: 500, avoidedBand: 'fracture', phase: 1 },
    400,
    500,
  );
  const fractureP2 = computeBossTelegraphAngles(
    { x: 800, y: 500, avoidedBand: 'fracture', phase: 2 },
    400,
    500,
  );

  assert.equal(crystalP1.length, 4);
  assert.equal(fractureP1.length, 5);
  assert.equal(fractureP2.length, 7);
  assert.ok(Math.abs((crystalP1[1]! - crystalP1[0]!) - 0.16) < 1e-6);
  assert.ok(Math.abs((fractureP1[1]! - fractureP1[0]!) - 0.24) < 1e-6);
});

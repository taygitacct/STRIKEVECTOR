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

import {
  buildCathedralBackdropUniforms,
  computeShaderInternalSize,
} from './latentDriftBackdrop.ts';
import { archetypeToBaseWeights } from './latentDriftConstructs.ts';
import { MAX_BACKDROP_LUMINANCE_CAP } from '../game/latentDriftV2Core.ts';

test('buildCathedralBackdropUniforms escalates Movements I-IV and enforces anti-soup & reducedFlashing clamps', () => {
  const m1 = buildCathedralBackdropUniforms({
    movement: 1,
    progressInMovement: 0,
    animTime: 2.0,
    playerNx: 0.5,
    playerNy: -0.3,
    wavePulse: 0.8,
    zRollDeg: 45,
    reducedFlashing: false,
    modeCollapseActive: false,
    critFlare: 0.9,
  });
  const m4 = buildCathedralBackdropUniforms({
    movement: 4,
    progressInMovement: 0.85,
    animTime: 2.0,
    playerNx: 0.5,
    playerNy: -0.3,
    wavePulse: 0.8,
    zRollDeg: 45,
    reducedFlashing: false,
    modeCollapseActive: false,
    critFlare: 0.9,
  });

  assert.ok(m1.profile.fractalDepth < m4.profile.fractalDepth);
  assert.equal(m1.zRollRad, 0);
  assert.ok(m4.zRollRad > 0.7);
  assert.ok(m4.luminanceCap <= MAX_BACKDROP_LUMINANCE_CAP);
  assert.equal(m4.critFlare, 0.9);

  const safe = buildCathedralBackdropUniforms({
    movement: 4,
    progressInMovement: 0.85,
    animTime: 2.0,
    playerNx: 1,
    playerNy: 1,
    wavePulse: 1,
    zRollDeg: 45,
    reducedFlashing: true,
    modeCollapseActive: false,
    critFlare: 1,
  });
  assert.equal(safe.zRollRad, 0);
  assert.equal(safe.critFlare, 0);
  assert.ok(safe.wavePulse <= 0.3);
  assert.ok(safe.profile.chromaticTideSpeedHz <= 0.12);

  const collapsed = buildCathedralBackdropUniforms({
    movement: 3,
    progressInMovement: 0.5,
    animTime: 2.0,
    playerNx: 0,
    playerNy: 0,
    wavePulse: 0,
    zRollDeg: 0,
    reducedFlashing: false,
    modeCollapseActive: true,
  });
  assert.equal(collapsed.profile.desaturation, 0.85);
});

test('computeShaderInternalSize scales down cleanly and caps maximum shader resolution', () => {
  const hd = computeShaderInternalSize(1920, 1080);
  assert.ok(hd.width <= 840 && hd.height <= 472);
  const laptop = computeShaderInternalSize(1120, 620);
  assert.ok(laptop.width < 1120 && laptop.width >= 560);
  assert.ok(laptop.height < 620 && laptop.height >= 310);
});

test('archetypeToBaseWeights normalizes all 4 archetypes to their native construct family', () => {
  const sniper = archetypeToBaseWeights('sniper');
  const bulwark = archetypeToBaseWeights('bulwark');
  const prism = archetypeToBaseWeights('prism');
  const lancer = archetypeToBaseWeights('lancer');

  for (const w of [sniper, bulwark, prism, lancer]) {
    assert.ok(Math.abs(w.wCrystal + w.wGravity + w.wMirror + w.wVoid - 1) < 1e-6);
  }
  assert.ok(sniper.wCrystal > 0.7);
  assert.ok(bulwark.wGravity > 0.7);
  assert.ok(prism.wMirror > 0.7);
  assert.ok(lancer.wVoid > lancer.wCrystal);
});


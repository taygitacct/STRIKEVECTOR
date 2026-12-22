import assert from 'node:assert/strict';
import test from 'node:test';
import { createSeededRng } from './seededChallenges.ts';
import { LATENT_ARENA_H, LATENT_ARENA_W } from './latentDriftLogic.ts';
import {
  BOSS_BASTION_COUNT,
  BOSS_FRACTURE_FINISH_HP_RATIO,
  CATHEDRAL_REFERENCE_MOODS,
  EMBEDDING_BOUNDARY_RADIUS,
  MAX_BACKDROP_LUMINANCE_CAP,
  MODE_COLLAPSE_THRESHOLD,
  PERPLEXITY_BUFFER_SIZE,
  PERPLEXITY_CRIT_THRESHOLD,
  applyMandalaBossDamage,
  buildRunHabitAxiom,
  checkBranchOverrideCollision,
  createHabitPredictor,
  createMandalaBossState,
  createPerplexityTracker,
  evaluatePredictionFeint,
  generateBranchTree,
  getBranchProbabilities,
  getCathedralAscentProfile,
  getDominantPostParryReaction,
  getMostAvoidedQuadrant,
  lerpConstructWeights,
  predictNextPosition,
  recordEscapeQuadrant,
  recordOrbitSample,
  recordPerplexityObservation,
  recordPostParryReaction,
  recordSemanticToken,
  recordTempObservation,
  resolveMandalaSentence,
  sampleBranchFromTree,
  sampleEmbeddingWeights,
  selectVisibleBranchTrees,
  stepEmbeddingGlide,
  toArenaCoords,
  type EmbeddingGlideEntity,
  type SemanticActionToken,
} from './latentDriftV2Core.ts';

test('sampleEmbeddingWeights blends smoothly across 4 quadrants and peaks at Origin Aperture', () => {
  const origin = sampleEmbeddingWeights(0, 0);
  const sumOrigin = origin.wCrystal + origin.wGravity + origin.wMirror + origin.wVoid;
  assert.ok(Math.abs(sumOrigin - 1) < 1e-6);
  assert.ok(Math.abs(origin.wCrystal - 0.25) < 1e-4);
  assert.ok(origin.originAperture > 0.99);
  assert.ok(Math.abs(origin.synthesisRateMult - 1.6) < 1e-4);

  const north = sampleEmbeddingWeights(0, -0.9);
  assert.equal(north.dominantAxis, 'crystal');
  assert.equal(north.constructFamily, 'oktas');
  assert.ok(north.parryBonusSec > 0.035);

  const south = sampleEmbeddingWeights(0, 0.9);
  assert.equal(south.dominantAxis, 'gravity');
  assert.equal(south.constructFamily, 'torsion_core');
  assert.ok(south.knockbackMult > 1.2);

  const east = sampleEmbeddingWeights(0.9, 0);
  assert.equal(east.dominantAxis, 'mirror');
  assert.equal(east.constructFamily, 'shatter_prism');
  assert.ok(east.ricochetStrength > 0.6);

  const west = sampleEmbeddingWeights(-0.9, 0);
  assert.equal(west.dominantAxis, 'void');
  assert.equal(west.constructFamily, 'hollow_loom');
  assert.ok(west.enemyTimeScale < 0.92);

  // Diagonal blends continuously with normalized weights
  const diag = sampleEmbeddingWeights(0.6, -0.6);
  assert.ok(Math.abs(diag.wCrystal + diag.wGravity + diag.wMirror + diag.wVoid - 1) < 1e-6);
  assert.ok(diag.wCrystal > diag.wGravity);
  assert.ok(diag.wMirror > diag.wVoid);
});

test('lerpConstructWeights morphs smoothly over 0.35s without popping', () => {
  const start = { wCrystal: 0, wGravity: 1, wMirror: 0, wVoid: 0 };
  const target = { wCrystal: 1, wGravity: 0, wMirror: 0, wVoid: 0 };
  const mid = lerpConstructWeights(start, target, 0.175);
  assert.ok(mid.wCrystal > 0.45 && mid.wCrystal < 0.55);
  assert.ok(mid.wGravity > 0.45 && mid.wGravity < 0.55);

  const done = lerpConstructWeights(start, target, 0.35);
  assert.equal(done.wCrystal, 1);
  assert.equal(done.wGravity, 0);
});

test('stepEmbeddingGlide supports 360° glide, Resonance Brake, and soft balustrade rebound', () => {
  const center = toArenaCoords(0, 0);
  const entity: EmbeddingGlideEntity = {
    x: center.x,
    y: center.y,
    vx: 0,
    vy: 0,
    dashTimer: 0,
    dashCd: 0,
    braking: false,
    observationRingScale: 1,
  };

  for (let i = 0; i < 12; i++) {
    stepEmbeddingGlide(entity, { moveX: 1, moveY: -0.5, brakeHeld: false, dashPressed: false }, 0.03);
  }
  assert.ok(entity.x > center.x + 20);
  assert.ok(entity.y < center.y - 10);

  // Resonance Brake pins momentum and widens observation ring
  const speedBefore = Math.hypot(entity.vx, entity.vy);
  for (let i = 0; i < 6; i++) {
    stepEmbeddingGlide(entity, { moveX: 1, moveY: 0, brakeHeld: true, dashPressed: false }, 0.03);
  }
  assert.ok(Math.hypot(entity.vx, entity.vy) < speedBefore * 0.4);
  assert.ok(entity.observationRingScale > 1.2);

  // Outer balustrade rebounds softly without leaving the manifold
  const rim = toArenaCoords(EMBEDDING_BOUNDARY_RADIUS + 0.08, 0);
  entity.x = rim.x;
  entity.y = rim.y;
  entity.vx = 300;
  entity.vy = 0;
  const res = stepEmbeddingGlide(entity, { moveX: 1, moveY: 0, brakeHeld: false, dashPressed: false }, 0.02);
  assert.equal(res.rebounded, true);
  assert.ok(entity.vx < 0);
  assert.ok(entity.x < LATENT_ARENA_W);
  assert.ok(entity.y > 0 && entity.y < LATENT_ARENA_H);
});

test('getCathedralAscentProfile escalates monotonically across Movements I-IV and respects reducedFlashing', () => {
  const m1 = getCathedralAscentProfile(1, 0.1);
  const m2 = getCathedralAscentProfile(2, 0.6);
  const m3 = getCathedralAscentProfile(3, 0.6);
  const m4 = getCathedralAscentProfile(4, 0.9);

  assert.ok(m1.ascentProgress < m2.ascentProgress);
  assert.ok(m2.ascentProgress < m3.ascentProgress);
  assert.ok(m3.ascentProgress < m4.ascentProgress);

  assert.ok(m1.fractalDepth < m2.fractalDepth);
  assert.ok(m2.fractalDepth < m3.fractalDepth);
  assert.ok(m3.fractalDepth < m4.fractalDepth);

  assert.ok(m1.microCircuitDensity < m2.microCircuitDensity);
  assert.ok(m2.microCircuitDensity < m3.microCircuitDensity);
  assert.ok(m3.microCircuitDensity < m4.microCircuitDensity);

  assert.ok(m1.vaultLayerCount < m4.vaultLayerCount);
  assert.equal(m1.foldSymmetry, 4);
  assert.equal(m4.foldSymmetry, 8);
  assert.equal(m4.unlockedMoodCount, CATHEDRAL_REFERENCE_MOODS.length);
  assert.equal(m4.zRollEnabled, true);
  assert.ok(m4.backdropLuminanceCap <= MAX_BACKDROP_LUMINANCE_CAP);

  const safeFinale = getCathedralAscentProfile(4, 0.95, { reducedFlashing: true });
  assert.equal(safeFinale.zRollEnabled, false);
  assert.ok(safeFinale.chromaticTideSpeedHz <= 0.12);
  assert.ok(safeFinale.driftVelocity <= 0.35);
  assert.ok(safeFinale.parallaxTiltDeg <= 1.2);
  // Preserves architectural richness even when motion/flash is calmed
  assert.equal(safeFinale.foldSymmetry, 8);
  assert.ok(safeFinale.fractalDepth > 0.9);

  const collapsed = getCathedralAscentProfile(3, 0.5, { modeCollapseActive: true });
  assert.equal(collapsed.desaturation, 0.85);
  assert.equal(collapsed.chromaticTideSpeedHz, 0);
});

test('perplexityTracker detects Mode Collapse with Habit Shield and Perplexity Crit on novel play', () => {
  const collapseTracker = createPerplexityTracker();
  let lastCollapse = null;
  for (let i = 0; i < PERPLEXITY_BUFFER_SIZE; i++) {
    lastCollapse = recordSemanticToken(collapseTracker, i % 2 === 0 ? 'DASH' : 'STRIKE');
  }
  assert.equal(collapseTracker.tokens.length, PERPLEXITY_BUFFER_SIZE);
  assert.ok(lastCollapse!.entropy < MODE_COLLAPSE_THRESHOLD);
  assert.equal(lastCollapse!.modeCollapse, true);
  assert.equal(lastCollapse!.habitShieldActive, true);
  assert.equal(lastCollapse!.habitShieldDeflect, 0.4);
  assert.equal(lastCollapse!.damageMult, 0.68);
  assert.equal(lastCollapse!.glyph, 'COLLAPSE');

  const creativeTracker = createPerplexityTracker();
  const sequence: SemanticActionToken[] = [
    'Q_N',
    'STRIKE',
    'TEMP_UP',
    'PARRY',
    'BRANCH_RIDE',
    'Q_E',
    'BRAKE',
    'DASH',
    'POLY_CLOSE',
    'Q_S',
    'TEMP_DOWN',
    'Q_W',
  ];
  let lastCreative = null;
  for (const tok of sequence) {
    lastCreative = recordSemanticToken(creativeTracker, tok);
  }
  assert.ok(lastCreative!.entropy > PERPLEXITY_CRIT_THRESHOLD);
  assert.equal(lastCreative!.novelBigram, true);
  assert.equal(lastCreative!.isPerplexityCrit, true);
  assert.equal(lastCreative!.damageMult, 1.65);
  assert.equal(lastCreative!.glyph, 'CRIT');
});

test('branchSampler shifts probability sharpness with Temperature and supports BRANCH_RIDE overrides', () => {
  const [c0, c1, c2] = getBranchProbabilities(0.18);
  assert.ok(Math.abs(c0 - 0.88) < 1e-3 && Math.abs(c1 - 0.1) < 1e-3 && Math.abs(c2 - 0.02) < 1e-3);

  const [f0, f1, f2] = getBranchProbabilities(0.62);
  assert.ok(Math.abs(f0 - 0.58) < 1e-3 && Math.abs(f1 - 0.28) < 1e-3 && Math.abs(f2 - 0.14) < 1e-3);

  const [h0, h1, h2] = getBranchProbabilities(1.2);
  assert.ok(Math.abs(h0 - 0.4) < 1e-3 && Math.abs(h1 - 0.33) < 1e-3 && Math.abs(h2 - 0.27) < 1e-3);

  const rng = createSeededRng(4242);
  const tree = generateBranchTree(1, 300, 300, 620, 300, 1.2, rng);
  const rare = tree.branches[2];
  // Force-override by crossing directly through rare branch endpoint
  const hit = checkBranchOverrideCollision(tree, rare.endX, rare.endY, 24);
  assert.equal(hit.overridden, true);
  assert.equal(hit.token, 'BRANCH_RIDE');
  assert.equal(tree.lockedTier, 'rare');
  assert.equal(sampleBranchFromTree(tree, rng).tier, 'rare');

  // Visual hierarchy caps full branch trees to 3 closest
  const trees = [
    generateBranchTree(10, 100, 100, 500, 300, 0.7, createSeededRng(1)),
    generateBranchTree(11, 520, 300, 500, 300, 0.7, createSeededRng(2)),
    generateBranchTree(12, 540, 320, 500, 300, 0.7, createSeededRng(3)),
    generateBranchTree(13, 560, 290, 500, 300, 0.7, createSeededRng(4)),
    generateBranchTree(14, 980, 560, 500, 300, 0.7, createSeededRng(5)),
  ];
  const visible = selectVisibleBranchTrees(trees, 500, 300, 3);
  assert.equal(visible.full.length, 3);
  assert.equal(visible.primaryOnly.length, 2);
});

test('habitPredictor tracks habits, predicts 0.45s ghost target, and detects WEIGHT MISMATCH feints', () => {
  const predictor = createHabitPredictor();
  for (let i = 0; i < 6; i++) {
    recordPostParryReaction(predictor, 'dash_right');
    recordEscapeQuadrant(predictor, 'Q_E');
    recordOrbitSample(predictor, 700, 310, 0, 260);
    recordTempObservation(predictor, 0.2, 1.0);
    recordPerplexityObservation(predictor, 0.78, i < 3);
  }
  assert.equal(getDominantPostParryReaction(predictor).reaction, 'dash_right');
  // Avoided quadrant should not be Q_E ('mirror')
  assert.notEqual(getMostAvoidedQuadrant(predictor), 'mirror');

  const predicted = predictNextPosition(predictor, 700, 310, 0, 240);
  assert.equal(predicted.horizonSec, 0.45);
  assert.ok(predicted.y > 310);

  const feint = evaluatePredictionFeint(predicted, { x: 520, y: 200 });
  assert.equal(feint.mismatched, true);
  assert.equal(feint.label, 'WEIGHT MISMATCH');

  const axiom = buildRunHabitAxiom(predictor);
  assert.equal(axiom.length, 3);
  assert.equal(axiom[2], 'CRYSTAL');
  assert.equal(axiom[1], 'RARE-RIDE');
});

test('Mandala boss re-weights every 25% HP, shatters bastions on feint, and resolves via final Star', () => {
  const predictor = createHabitPredictor();
  const boss = createMandalaBossState(1000, predictor);
  assert.equal(boss.bastionsRemaining, BOSS_BASTION_COUNT);

  const first = applyMandalaBossDamage(boss, 260, predictor, true);
  assert.equal(first.reweighted, true);
  assert.equal(first.bastionShattered, true);
  assert.equal(boss.bastionsRemaining, 3);
  assert.equal(boss.zRollTargetDeg, 45);
  assert.ok(boss.apertureExposedSec > 0);

  // Drop straight to fracture threshold (<= 8% HP)
  const down = applyMandalaBossDamage(boss, 2000, predictor, false);
  assert.equal(down.enteredFractureThreshold, true);
  assert.equal(boss.fractureReady, true);
  assert.equal(boss.hp, 1000 * BOSS_FRACTURE_FINISH_HP_RATIO);

  // Only a 5-node Star finishes the sentence
  assert.equal(resolveMandalaSentence(boss, 'triangle'), false);
  assert.equal(resolveMandalaSentence(boss, 'quad'), false);
  assert.equal(resolveMandalaSentence(boss, 'star'), true);
  assert.equal(boss.resolved, true);
  assert.equal(boss.hp, 0);
});

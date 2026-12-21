import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONTEXT_WINDOW_SEC,
  GHOST_SAMPLE_INTERVAL,
  LATENT_FLOOR_Y,
  addAnchorNodeAndMaybeClose,
  classifyPolygon,
  collapseEcho,
  createLatentDriftState,
  deriveAxiomWords,
  getTemperatureBand,
  normalizeSeedInput,
  pickAvoidedBand,
  pointInPolygon,
  recordLatentDriftRun,
  spawnUnfinishedBoss,
  stepAutoDriftTemperature,
  stepLatentDrift,
  EMPTY_ARCHIVE,
  type LatentDriftInput,
  type LatentDriftStepEvents,
} from './latentDriftLogic.ts';

const IDLE_INPUT: LatentDriftInput = {
  left: false,
  right: false,
  jumpPressed: false,
  strikePressed: false,
  pulsePressed: false,
  dashPressed: false,
  tempDelta: 0,
};

function makeEmptyEvents(): LatentDriftStepEvents {
  return {
    jumped: false,
    struck: false,
    dashed: false,
    parried: false,
    collapsed: null,
    nodeAddedPitch: null,
    polygonClosed: null,
    harmonicTriggered: false,
    bossDefeated: false,
    movementCleared: false,
    playerHit: false,
    wardAbsorbed: false,
    ghostSpawned: false,
    tempShifted: false,
    rejectTick: false,
  };
}

test('Axiom derivation is deterministic for identical normalized seeds', () => {
  const seed = normalizeSeedInput('  quiet-01  ');
  assert.equal(seed, 'QUIET-01');
  const w1 = deriveAxiomWords(seed);
  const w2 = deriveAxiomWords(seed);
  assert.deepEqual(w1, w2);
  assert.equal(w1.length, 3);
});

test('Temperature bands and Auto-Drift respond smoothly to combo momentum', () => {
  assert.equal(getTemperatureBand(0.2), 'crystal');
  assert.equal(getTemperatureBand(0.6), 'flow');
  assert.equal(getTemperatureBand(1.2), 'fracture');

  const hotter = stepAutoDriftTemperature(0.3, 10, 0.5);
  const cooler = stepAutoDriftTemperature(1.2, 0, 0.5);
  assert.ok(hotter > 0.3);
  assert.ok(cooler < 1.2);
});

test('Superposition collapse honors angle/timing and records discarded halves', () => {
  const state = createLatentDriftState({ seedCode: 'LD-TEST1', startPlaying: true });
  const echoA = state.echoes[0]!;
  const echoB = state.echoes[1]!;
  const ev = makeEmptyEvents();

  collapseEcho(state, echoA, true, ev);
  assert.equal(echoA.collapsed, true);
  assert.equal(echoA.chosenForm, 'fragile');
  assert.equal(ev.collapsed, 'fragile');

  collapseEcho(state, echoB, false, ev);
  assert.equal(echoB.chosenForm, 'dissonant');
  assert.equal(state.discardedHalves.length, 2);
});

test('Polygon classification, containment, and closure synthesize echoes cleanly', () => {
  assert.equal(classifyPolygon(2), null);
  assert.equal(classifyPolygon(3), 'triangle');
  assert.equal(classifyPolygon(4), 'quad');
  assert.equal(classifyPolygon(5), 'star');
  assert.equal(
    pointInPolygon(50, 50, [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 50, y: 100 },
    ]),
    true,
  );

  const state = createLatentDriftState({ seedCode: 'LD-POLY1', startPlaying: true });
  const ev = makeEmptyEvents();
  addAnchorNodeAndMaybeClose(state, 200, 420, 1, ev);
  addAnchorNodeAndMaybeClose(state, 500, 420, 2, ev);
  addAnchorNodeAndMaybeClose(state, 350, 220, 3, ev);
  assert.equal(state.nodes.length, 3);
  // Closing near root node triggers triangle synthesis
  addAnchorNodeAndMaybeClose(state, 210, 415, 4, ev);
  assert.equal(ev.polygonClosed, 'triangle');
  assert.equal(state.polygonsClosed, 1);
  assert.equal(state.nodes.length, 0);
});

test('Mirror Ghost spawns after the 20s context window with recorded player samples', () => {
  const state = createLatentDriftState({ seedCode: 'LD-GHOST', startPlaying: true });
  let spawned = false;
  for (let i = 0; i < Math.ceil((CONTEXT_WINDOW_SEC + 0.5) / 0.05); i++) {
    const ev = stepLatentDrift(state, { ...IDLE_INPUT, right: i % 2 === 0 }, 0.05);
    if (ev.ghostSpawned) spawned = true;
    // Keep player safely alive if an echo swings
    state.player.hp = state.player.maxHp;
    state.player.y = Math.min(state.player.y, LATENT_FLOOR_Y);
  }
  assert.equal(spawned, true);
  assert.ok(state.ghostPlayback.length >= Math.floor(1 / GHOST_SAMPLE_INTERVAL));
});

test('Unfinished Sentence boss adapts to the avoided Temperature band', () => {
  const state = createLatentDriftState({ seedCode: 'LD-BOSS1', startPlaying: true });
  state.timeSpentByBand = { crystal: 40, flow: 18, fracture: 2 };
  assert.equal(pickAvoidedBand(state.timeSpentByBand), 'fracture');
  state.movement = 4;
  spawnUnfinishedBoss(state);
  assert.ok(state.boss);
  assert.equal(state.boss.avoidedBand, 'fracture');
});

test('recordLatentDriftRun deduplicates seeds keeping the best score and caps archive size', () => {
  const state = createLatentDriftState({ seedCode: 'LD-ARCHV', startPlaying: true });
  state.score = 1200;
  let archive = recordLatentDriftRun(EMPTY_ARCHIVE, state, '2026-12-21T00:00:00Z');
  assert.equal(archive.axioms.length, 1);
  assert.equal(archive.bestScore, 1200);

  state.score = 900;
  archive = recordLatentDriftRun(archive, state, '2026-12-21T00:05:00Z');
  assert.equal(archive.axioms.length, 1);
  assert.equal(archive.axioms[0]!.score, 1200);

  state.score = 2400;
  state.victory = true;
  archive = recordLatentDriftRun(archive, state, '2026-12-21T00:10:00Z');
  assert.equal(archive.bestScore, 2400);
  assert.equal(archive.totalClears, 1);
});

test('Overflow Bloom spawns homing sparks in Fracture that steer toward echoes', () => {
  const state = createLatentDriftState({ seedCode: 'LD-BLOOM', startPlaying: true });
  state.relics.push('overflow_bloom');
  state.temperature = 1.25; // Fracture band
  const echo = state.echoes[0]!;
  const target = state.echoes[1]!;
  target.x = echo.x + 260;
  target.y = echo.y;
  const ev = makeEmptyEvents();
  collapseEcho(state, echo, false, ev);

  const sparks = state.projectiles.filter((p) => p.fromPlayer && p.homing);
  assert.equal(sparks.length, 3);
  const beforeVx = sparks[0]!.vx;
  stepLatentDrift(state, IDLE_INPUT, 0.05);
  assert.notEqual(sparks[0]!.vx, beforeVx);
});

test('Unfinished Sentence boss enters readable windup telegraph before releasing volley', () => {
  const state = createLatentDriftState({ seedCode: 'LD-TELE', startPlaying: true });
  state.movement = 4;
  state.timeSpentByBand = { crystal: 20, flow: 15, fracture: 1 };
  spawnUnfinishedBoss(state);
  const boss = state.boss!;
  boss.attackCd = 0.02;

  stepLatentDrift(state, IDLE_INPUT, 0.05);
  assert.ok(boss.windupTimer > 0);
  assert.equal(state.projectiles.length, 0);

  for (let i = 0; i < 20; i++) {
    stepLatentDrift(state, IDLE_INPUT, 0.05);
    state.player.hp = state.player.maxHp;
    if (state.projectiles.length > 0) break;
  }
  assert.ok(state.projectiles.length >= 5);
});


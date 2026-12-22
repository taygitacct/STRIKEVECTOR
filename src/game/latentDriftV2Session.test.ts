import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createLatentDriftState,
  spawnUnfinishedBoss,
  type LatentDriftStepEvents,
} from './latentDriftLogic.ts';
import {
  buildV2HudTelemetry,
  createLatentDriftV2Session,
  stepLatentDriftV2Overlay,
} from './latentDriftV2Session.ts';

function emptyEvents(): LatentDriftStepEvents {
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

test('v2 session enables zero-floor 360° gliding, Resonance Brake, and live quadrant telemetry', () => {
  const state = createLatentDriftState({ seedCode: 'LD-V2GLD', startPlaying: true });
  const session = createLatentDriftV2Session();

  for (let i = 0; i < 16; i++) {
    stepLatentDriftV2Overlay(
      session,
      state,
      emptyEvents(),
      { moveX: 0, moveY: -1, brakeHeld: false, dashPressed: false, tempDelta: 0 },
      0.03,
    );
  }
  const hudNorth = buildV2HudTelemetry(session);
  assert.ok(hudNorth.playerNy < -0.2);
  assert.equal(hudNorth.axisLabel, 'CRYSTAL');

  const speedBefore = Math.hypot(session.glide.vx, session.glide.vy);
  stepLatentDriftV2Overlay(
    session,
    state,
    emptyEvents(),
    { moveX: 0, moveY: -1, brakeHeld: true, dashPressed: false, tempDelta: 0 },
    0.04,
  );
  assert.ok(Math.hypot(session.glide.vx, session.glide.vy) < speedBefore);
  assert.equal(buildV2HudTelemetry(session).brakeActive, true);
});

test('v2 session records Perplexity Mode Collapse and creative Perplexity Crits', () => {
  const state = createLatentDriftState({ seedCode: 'LD-V2PRP', startPlaying: true });
  const session = createLatentDriftV2Session();

  for (let i = 0; i < 14; i++) {
    const ev = emptyEvents();
    if (i % 2 === 0) ev.dashed = true;
    else ev.struck = true;
    stepLatentDriftV2Overlay(
      session,
      state,
      ev,
      { moveX: 0, moveY: 0, brakeHeld: false, dashPressed: false, tempDelta: 0 },
      0.03,
    );
  }
  assert.equal(session.modeCollapseActive, true);
  assert.ok(session.modeCollapses >= 1);

  const creativeState = createLatentDriftState({ seedCode: 'LD-V2CRT', startPlaying: true });
  const creativeSession = createLatentDriftV2Session();
  const actions: Array<Partial<LatentDriftStepEvents> & { tempDelta?: number }> = [
    { struck: true },
    { tempDelta: 0.2 },
    { parried: true },
    { polygonClosed: 'triangle' },
    { dashed: true },
    { tempDelta: -0.2 },
    { struck: true },
    { parried: true },
  ];
  for (const act of actions) {
    const ev = { ...emptyEvents(), ...act };
    stepLatentDriftV2Overlay(
      creativeSession,
      creativeState,
      ev,
      { moveX: 1, moveY: 0, brakeHeld: false, dashPressed: false, tempDelta: act.tempDelta ?? 0 },
      0.03,
    );
  }
  assert.ok(creativeSession.lastEntropy > 0.5);
  assert.equal(buildV2HudTelemetry(creativeSession).modeCollapse, false);
});

test('v2 session tracks boss 0.45s prediction ghost and rewards WEIGHT MISMATCH feints', () => {
  const state = createLatentDriftState({ seedCode: 'LD-V2BSS', startPlaying: true });
  state.movement = 4;
  spawnUnfinishedBoss(state);
  const session = createLatentDriftV2Session();

  // Boss starts winding up -> snapshot prediction ghost
  state.boss!.windupTimer = 0.5;
  stepLatentDriftV2Overlay(
    session,
    state,
    emptyEvents(),
    { moveX: 1, moveY: 0, brakeHeld: false, dashPressed: false, tempDelta: 0 },
    0.03,
  );
  assert.ok(session.predictionGhost);
  assert.ok(session.lastPredictionSnapshot);

  // Snap player far off-prediction right as windup completes
  session.glide.x = session.lastPredictionSnapshot!.x + 180;
  session.glide.y = session.lastPredictionSnapshot!.y - 120;
  state.boss!.windupTimer = 0;

  const out = stepLatentDriftV2Overlay(
    session,
    state,
    emptyEvents(),
    { moveX: -1, moveY: 0, brakeHeld: true, dashPressed: false, tempDelta: 0 },
    0.03,
  );
  assert.equal(out.feintMismatch, true);
  assert.equal(session.feintMismatches, 1);
  assert.ok(state.boss!.staggerTimer > 0);
});

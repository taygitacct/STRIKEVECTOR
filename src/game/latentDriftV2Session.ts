/**
 * Live runtime session bridge for LATENT DRIFT v2.0 (Phase C).
 *
 * Couples the pure Phase A AI-native simulation core (`latentDriftV2Core.ts`)
 * cleanly alongside `LatentDriftState` (`latentDriftLogic.ts`) so the playable
 * shell gets zero-floor 360° Embedding-Space gliding, Resonance Brake, live
 * Perplexity Combat, Branch Override (`BRANCH_RIDE`) rewards, and Habit-Predicting
 * Finale Boss feints (`WEIGHT MISMATCH`) without breaking v1 tests or saves.
 *
 * Intentionally free of React, DOM, and Canvas imports for direct Node testing.
 */

import { createSeededRng } from './seededChallenges.ts';
import {
  LATENT_ARENA_H,
  LATENT_ARENA_W,
  type LatentDriftState,
  type LatentDriftStepEvents,
} from './latentDriftLogic.ts';
import {
  EMBEDDING_AXES,
  buildRunHabitAxiom,
  checkBranchOverrideCollision,
  createHabitPredictor,
  createMandalaBossState,
  createPerplexityTracker,
  evaluatePerplexity,
  evaluatePredictionFeint,
  generateBranchTree,
  getQuadrantTokenForCoords,
  predictNextPosition,
  recordEscapeQuadrant,
  recordOrbitSample,
  recordPerplexityObservation,
  recordPostParryReaction,
  recordSemanticToken,
  recordTempObservation,
  stepEmbeddingGlide,
  stepMandalaBossTimers,
  toEmbeddingCoords,
  type EmbeddingAxisId,
  type EmbeddingGlideEntity,
  type HabitPredictorState,
  type MandalaBossState,
  type PerplexityTrackerState,
  type PredictionGhostTarget,
  type QuadrantToken,
} from './latentDriftV2Core.ts';

export interface V2ControlInput {
  moveX: number; // -1..1
  moveY: number; // -1..1
  brakeHeld: boolean; // Space / Resonance Brake
  dashPressed: boolean;
  tempDelta: number;
}

export interface LatentDriftV2Session {
  glide: EmbeddingGlideEntity;
  perplexity: PerplexityTrackerState;
  predictor: HabitPredictorState;
  mandalaBoss: MandalaBossState | null;
  activeAxis: EmbeddingAxisId;
  activeAxisLabel: string;
  activeAxisHex: string;
  currentQuadrant: QuadrantToken;
  inOriginAperture: boolean;
  lastEntropy: number;
  modeCollapseActive: boolean;
  habitShieldActive: boolean;
  critFlare: number;
  branchRides: number;
  perplexityCrits: number;
  modeCollapses: number;
  feintMismatches: number;
  lastBossWindup: number;
  pendingPostParryTimer: number;
  overriddenEchoWindups: Set<string>;
  predictionGhost: PredictionGhostTarget | null;
  lastPredictionSnapshot: PredictionGhostTarget | null;
  runHabitAxiom: [string, string, string];
  glideInitialized: boolean;
  reboundPulse: number;
}

export interface V2HudTelemetry {
  axisLabel: string;
  axisHex: string;
  playerNx: number;
  playerNy: number;
  inOriginAperture: boolean;
  entropy: number;
  modeCollapse: boolean;
  critActive: boolean;
  branchRides: number;
  feintMismatches: number;
  brakeActive: boolean;
  bastionsRemaining: number;
  runHabitAxiomLabel: string;
}

export interface V2SessionStepOutcome {
  branchRode: boolean;
  perplexityCrit: boolean;
  modeCollapseEntered: boolean;
  feintMismatch: boolean;
  rebounded: boolean;
}

export function createLatentDriftV2Session(): LatentDriftV2Session {
  return {
    glide: {
      x: LATENT_ARENA_W * 0.5,
      y: LATENT_ARENA_H * 0.5,
      vx: 0,
      vy: 0,
      dashTimer: 0,
      dashCd: 0,
      braking: false,
      observationRingScale: 1,
    },
    perplexity: createPerplexityTracker(),
    predictor: createHabitPredictor(),
    mandalaBoss: null,
    activeAxis: 'crystal',
    activeAxisLabel: 'ORIGIN',
    activeAxisHex: '#818cf8',
    currentQuadrant: 'Q_N',
    inOriginAperture: true,
    lastEntropy: 0.62,
    modeCollapseActive: false,
    habitShieldActive: false,
    critFlare: 0,
    branchRides: 0,
    perplexityCrits: 0,
    modeCollapses: 0,
    feintMismatches: 0,
    lastBossWindup: 0,
    pendingPostParryTimer: 0,
    overriddenEchoWindups: new Set(),
    predictionGhost: null,
    lastPredictionSnapshot: null,
    runHabitAxiom: ['VECTOR', 'DRIFT', 'FLOW'],
    glideInitialized: false,
    reboundPulse: 0,
  };
}

function pushV2Popup(
  state: LatentDriftState,
  x: number,
  y: number,
  text: string,
  color: string,
  size = 14,
): void {
  state.popupsFx.push({
    x,
    y,
    vy: -48,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
    size,
  });
}

function recordTokenAndReact(
  session: LatentDriftV2Session,
  state: LatentDriftState,
  token: Parameters<typeof recordSemanticToken>[1],
  outcome: V2SessionStepOutcome,
): void {
  const wasCollapsed = session.modeCollapseActive;
  const evalRes = recordSemanticToken(session.perplexity, token);
  session.lastEntropy = evalRes.entropy;
  session.modeCollapseActive = evalRes.modeCollapse;
  session.habitShieldActive = evalRes.habitShieldActive;

  recordPerplexityObservation(session.predictor, evalRes.entropy, token === 'BRANCH_RIDE');

  if (evalRes.modeCollapse && !wasCollapsed) {
    session.modeCollapses += 1;
    outcome.modeCollapseEntered = true;
    pushV2Popup(state, state.player.x, state.player.y - 98, 'COLLAPSE', '#94a3b8', 13);
  } else if (evalRes.isPerplexityCrit) {
    session.perplexityCrits += 1;
    session.critFlare = 1.0;
    outcome.perplexityCrit = true;
    state.score += Math.round(65 * (1 + state.combo * 0.08));
    pushV2Popup(state, state.player.x, state.player.y - 104, 'PERPLEXITY CRIT', '#fde047', 14);
  }
}

/**
 * Advances zero-floor 360° Embedding-Space gliding, Perplexity Combat, Branch
 * Override checks, and Habit-Predicting Boss feints right alongside `stepLatentDrift`.
 */
export function stepLatentDriftV2Overlay(
  session: LatentDriftV2Session,
  state: LatentDriftState,
  events: LatentDriftStepEvents,
  control: V2ControlInput,
  dt: number,
): V2SessionStepOutcome {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  const outcome: V2SessionStepOutcome = {
    branchRode: false,
    perplexityCrit: false,
    modeCollapseEntered: false,
    feintMismatch: false,
    rebounded: false,
  };

  session.critFlare = Math.max(0, session.critFlare - clampedDt * 2.2);
  session.reboundPulse = Math.max(0, session.reboundPulse - clampedDt * 2.8);

  if (state.phase !== 'playing') {
    session.runHabitAxiom = buildRunHabitAxiom(session.predictor);
    return outcome;
  }

  // Initialize glide coords smoothly at arena center on first playing tick
  if (!session.glideInitialized) {
    session.glide.x = LATENT_ARENA_W * 0.5;
    session.glide.y = LATENT_ARENA_H * 0.54;
    session.glide.vx = 0;
    session.glide.vy = 0;
    session.glideInitialized = true;
  }

  // Keep zero-floor 360° gliding authoritative over v1 gravity/floor drop
  const threadAnchor =
    state.nodes.length > 0 ? state.nodes[state.nodes.length - 1]! : null;
  const glideRes = stepEmbeddingGlide(
    session.glide,
    {
      moveX: control.moveX,
      moveY: control.moveY,
      brakeHeld: control.brakeHeld,
      dashPressed: control.dashPressed,
      threadAnchor,
    },
    clampedDt,
  );

  // Sync player world position cleanly (keeping grounded=true so v1 strike/aim stays snappy)
  state.player.x = session.glide.x;
  state.player.y = Math.max(82, Math.min(LATENT_ARENA_H - 36, session.glide.y + 34));
  state.player.vx = session.glide.vx;
  state.player.vy = session.glide.vy;
  state.player.grounded = true;
  state.player.coyoteTimer = 0.1;
  if (Math.abs(control.moveX) > 0.1) {
    state.player.facing = control.moveX >= 0 ? 1 : -1;
  }
  if (glideRes.rebounded) {
    outcome.rebounded = true;
    session.reboundPulse = Math.max(session.reboundPulse, glideRes.reboundStrength);
  }

  // Quadrant tracking & semantic transition token
  const w = glideRes.weights;
  session.activeAxis = w.dominantAxis;
  session.inOriginAperture = w.originAperture >= 0.42;
  session.activeAxisLabel = session.inOriginAperture
    ? 'ORIGIN'
    : EMBEDDING_AXES[w.dominantAxis].label.split(' ')[0]!.toUpperCase();
  session.activeAxisHex = session.inOriginAperture
    ? '#c7d2fe'
    : EMBEDDING_AXES[w.dominantAxis].primaryHex;

  const nextQuad = getQuadrantTokenForCoords(w.nx, w.ny);
  if (nextQuad !== session.currentQuadrant) {
    session.currentQuadrant = nextQuad;
    recordEscapeQuadrant(session.predictor, nextQuad);
    recordTokenAndReact(session, state, nextQuad, outcome);
  }

  // Record player habits continuously
  recordOrbitSample(
    session.predictor,
    session.glide.x,
    session.glide.y,
    session.glide.vx,
    session.glide.vy,
  );
  recordTempObservation(session.predictor, state.temperature, clampedDt);

  if (session.pendingPostParryTimer > 0) {
    session.pendingPostParryTimer = Math.max(0, session.pendingPostParryTimer - clampedDt);
    if (glideRes.dashed) {
      recordPostParryReaction(session.predictor, state.player.facing >= 0 ? 'dash_right' : 'dash_left');
      session.pendingPostParryTimer = 0;
    } else if (events.struck) {
      recordPostParryReaction(session.predictor, 'strike');
      session.pendingPostParryTimer = 0;
    } else if (glideRes.braking) {
      recordPostParryReaction(session.predictor, 'brake');
      session.pendingPostParryTimer = 0;
    } else if (events.tempShifted) {
      recordPostParryReaction(session.predictor, 'shift_temp');
      session.pendingPostParryTimer = 0;
    }
  }

  // Record semantic combat action tokens
  if (events.struck) recordTokenAndReact(session, state, 'STRIKE', outcome);
  if (glideRes.dashed || events.dashed) recordTokenAndReact(session, state, 'DASH', outcome);
  if (events.parried) {
    session.pendingPostParryTimer = 1.1;
    recordTokenAndReact(session, state, 'PARRY', outcome);
  }
  if (glideRes.braking && Math.floor(state.elapsedSec * 4) !== Math.floor((state.elapsedSec - clampedDt) * 4)) {
    recordTokenAndReact(session, state, 'BRAKE', outcome);
  }
  if (events.polygonClosed !== null) {
    recordTokenAndReact(session, state, 'POLY_CLOSE', outcome);
  }
  if (control.tempDelta > 0.05) {
    recordTokenAndReact(session, state, 'TEMP_UP', outcome);
  } else if (control.tempDelta < -0.05) {
    recordTokenAndReact(session, state, 'TEMP_DOWN', outcome);
  }

  // Live Branch Override detection across winding-up echoes (matching renderer RNG)
  const playerCenterX = session.glide.x;
  const playerCenterY = state.player.y - 36;
  const canOverride =
    glideRes.dashed ||
    state.player.dashTimer > 0 ||
    state.player.parryWindowTimer > 0 ||
    glideRes.braking;

  if (canOverride) {
    for (const e of state.echoes) {
      if (e.windupTimer <= 0 || e.windupDuration <= 0) continue;
      const windupKey = `${e.id}_${state.movement}`;
      if (session.overriddenEchoWindups.has(windupKey)) continue;

      const rng = createSeededRng((e.id * 7919 + state.movement * 101) >>> 0);
      const tree = generateBranchTree(
        e.id,
        e.x,
        e.y - 36,
        state.player.x,
        playerCenterY,
        state.temperature,
        rng,
      );
      const override = checkBranchOverrideCollision(tree, playerCenterX, playerCenterY, 34);
      if (override.overridden && override.token) {
        session.overriddenEchoWindups.add(windupKey);
        session.branchRides += 1;
        outcome.branchRode = true;
        e.stunTimer = Math.max(e.stunTimer, 0.75);
        e.windupTimer = 0;
        state.score += Math.round(140 * (state.temperature > 0.85 ? 1.8 : 1.0));
        state.combo += 1;
        state.comboTimer = 4.2;
        pushV2Popup(state, e.x, e.y - 84, 'BRANCH RIDE', '#f0abfc', 15);
        recordTokenAndReact(session, state, override.token, outcome);
      }
    }
  } else if (session.overriddenEchoWindups.size > 32) {
    session.overriddenEchoWindups.clear();
  }

  // Habit-Predicting Finale Boss (`THE UNFINISHED SENTENCE v2`)
  if (state.boss) {
    if (!session.mandalaBoss || session.mandalaBoss.maxHp !== state.boss.maxHp) {
      session.mandalaBoss = createMandalaBossState(state.boss.maxHp, session.predictor);
    }
    stepMandalaBossTimers(session.mandalaBoss, clampedDt);
    session.mandalaBoss.hp = state.boss.hp;

    session.predictionGhost = predictNextPosition(
      session.predictor,
      playerCenterX,
      playerCenterY,
      session.glide.vx,
      session.glide.vy,
    );

    // Snapshot prediction during boss windup; test for WEIGHT MISMATCH on release
    if (state.boss.windupTimer > 0) {
      if (session.lastBossWindup <= 0) {
        session.lastPredictionSnapshot = session.predictionGhost;
      }
    } else if (session.lastBossWindup > 0 && session.lastPredictionSnapshot) {
      const feint = evaluatePredictionFeint(
        session.lastPredictionSnapshot,
        { x: playerCenterX, y: playerCenterY },
        90,
      );
      if (feint.mismatched) {
        session.feintMismatches += 1;
        outcome.feintMismatch = true;
        state.boss.staggerTimer = Math.max(state.boss.staggerTimer, 1.4);
        state.score += 210;
        pushV2Popup(state, state.boss.x, state.boss.y - 118, 'WEIGHT MISMATCH', '#a5b4fc', 16);
      }
      session.lastPredictionSnapshot = null;
    }
    session.lastBossWindup = state.boss.windupTimer;
  } else {
    session.mandalaBoss = null;
    session.predictionGhost = null;
    session.lastPredictionSnapshot = null;
    session.lastBossWindup = 0;
  }

  // Keep latest Run Habit Axiom crisp & ready for the Summary overlay
  session.runHabitAxiom = buildRunHabitAxiom(session.predictor);
  // Ensure Perplexity snapshot always stays live even between actions
  session.lastEntropy = evaluatePerplexity(session.perplexity).entropy;
  return outcome;
}

export function buildV2HudTelemetry(session: LatentDriftV2Session): V2HudTelemetry {
  const emb = toEmbeddingCoords(session.glide.x, session.glide.y);
  return {
    axisLabel: session.activeAxisLabel,
    axisHex: session.activeAxisHex,
    playerNx: Math.max(-1, Math.min(1, emb.nx)),
    playerNy: Math.max(-1, Math.min(1, emb.ny)),
    inOriginAperture: session.inOriginAperture,
    entropy: session.lastEntropy,
    modeCollapse: session.modeCollapseActive,
    critActive: session.critFlare > 0.25,
    branchRides: session.branchRides,
    feintMismatches: session.feintMismatches,
    brakeActive: session.glide.braking,
    bastionsRemaining: session.mandalaBoss?.bastionsRemaining ?? 4,
    runHabitAxiomLabel: session.runHabitAxiom.join(' · '),
  };
}

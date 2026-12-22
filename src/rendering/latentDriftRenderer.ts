/**
 * Canvas 2D arena renderer for LATENT DRIFT: The Resonance Archive.
 *
 * Reads directly from a live `LatentDriftState` instance (zero React state in
 * the render loop) and supports:
 * - Temperature-reactive dark-indigo observatory backdrop & musical lattice
 * - Floating harmonic platforms with motif-coded trim
 * - Sculpted morphable Fractal Constructs (Oktas, Torsion Core, Shatter
 *   Prism, Hollow Loom) replacing legacy stick-fighter echo silhouettes
 * - Attention Thread chains, closure preview polygon, Anchor Nodes & FX
 * - Mirror Ghost duet ribbon trail + cross-cut harmony tether
 * - Finale boss monolith (*The Unfinished Sentence*) with discarded facets,
 *   4-bastion Cathedral Mandala enclosure, and exact volley windup telegraphs
 * - Full `reducedFlashing` support (calm tints, zero shake, shape readability)
 */

import {
  CONTEXT_WINDOW_SEC,
  GHOST_SAMPLE_INTERVAL,
  LATENT_ARENA_H,
  LATENT_ARENA_W,
  LATENT_FLOOR_Y,
  getTemperatureBand,
  type AttentionNode,
  type LatentDriftState,
  type LatentEcho,
  type LatentPlatform,
  type UnfinishedBossState,
} from '../game/latentDriftLogic.ts';
import { RigCache } from './canvas2dRigAdapter.ts';
import {
  DEFAULT_LATENT_VESSEL_ID,
  drawLatentVessel,
  drawLatentVesselAfterimage,
  getLatentVesselDef,
  type LatentVesselId,
} from './latentDriftPlayerModels.ts';
import { createSeededRng } from '../game/seededChallenges.ts';
import {
  BOSS_FRACTURE_FINISH_HP_RATIO,
  createHabitPredictor,
  generateBranchTree,
  lerpConstructWeights,
  predictNextPosition,
  sampleEmbeddingWeightsAt,
  toEmbeddingCoords,
  type BranchTree,
  type ConstructBlendWeights,
  type EmbeddingAxisId,
  type PredictionGhostTarget,
} from '../game/latentDriftV2Core.ts';
import { LatentDriftCathedralBackdrop } from './latentDriftBackdrop.ts';
import {
  archetypeToBaseWeights,
  drawBossPredictionGhost,
  drawCathedralMandalaHalo,
  drawEmbeddingQuadrantTicks,
  drawFractalConstruct,
  drawPerplexityHalo,
  drawProbabilityBranchTrees,
} from './latentDriftConstructs.ts';
import {
  buildSeededStarPositions,
  clamp01,
  computeBossTelegraphAngles,
  computeRenderShakeOffset,
  getTemperatureBandColor,
  hexToRgb,
  rgbToRgba,
  sampleObservatoryPalette,
  type ObservatoryPalette,
  type StarMote,
} from './latentDriftVisuals.ts';

export interface RenderLatentDriftOptions {
  /** Logical canvas CSS width in px (defaults to `LATENT_ARENA_W`). */
  width?: number;
  /** Logical canvas CSS height in px (defaults to `LATENT_ARENA_H`). */
  height?: number;
  /** Wall-clock animation seconds for idle/backdrop motion even when paused or pre_run. */
  animTime?: number;
  /** Delta time in seconds passed to settled IK rigs. */
  dt?: number;
  /** Accessibility flag: softens flashes/pulses, clamps drift, zeroes camera shake. */
  reducedFlashing?: boolean;
  /** Suppress diegetic center banner when an external overlay covers the canvas. */
  hideBanner?: boolean;
  /** Selected bespoke AI-native player vessel sprite. */
  vesselId?: LatentVesselId;
  /** Optional live Perplexity entropy (`0..1`) override for the player halo. */
  perplexityEntropy?: number;
  /** Optional Mode Collapse flag draining backdrop chromatic tides. */
  modeCollapseActive?: boolean;
  /** Optional Perplexity Crit chromatic flare (`0..1`). */
  critFlare?: number;
  /** Optional precomputed boss prediction ghost target. */
  predictionGhost?: PredictionGhostTarget | null;
}

/**
 * Stateful lightweight render cache (rigs + seeded starfield) owned by a
 * shell instance via `useRef` so nothing allocates inside `requestAnimationFrame`.
 */
export class LatentDriftRenderCache {
  public readonly rigs = new RigCache();
  public readonly backdrop = new LatentDriftCathedralBackdrop();
  private cachedSeed = '';
  private stars: StarMote[] = [];
  private readonly activeKeys = new Set<string>();
  private readonly dashTrail: Array<{ x: number; y: number; facing: 1 | -1; life: number }> = [];
  private readonly echoWeights = new Map<number, ConstructBlendWeights>();
  private lastPolygonsClosed = 0;
  private lastBossQuarter = 4;
  private wavePulse = 0;
  private zRollCurrentDeg = 0;
  private zRollTargetDeg = 0;
  private readonly fallbackPredictor = createHabitPredictor();

  public getStars(seedCode: string): StarMote[] {
    if (this.cachedSeed !== seedCode || this.stars.length === 0) {
      this.cachedSeed = seedCode;
      this.stars = buildSeededStarPositions(seedCode, 64);
    }
    return this.stars;
  }

  public beginFrame(): void {
    this.activeKeys.clear();
  }

  public markKey(key: string): void {
    this.activeKeys.add(key);
  }

  public endFrame(): void {
    this.rigs.prune(this.activeKeys);
  }

  public getEchoWeights(echo: LatentEcho, dt: number): ConstructBlendWeights {
    const base = archetypeToBaseWeights(echo.activeRef.archetype);
    const emb = sampleEmbeddingWeightsAt(echo.x, echo.y);
    const target: ConstructBlendWeights = {
      wCrystal: base.wCrystal * 0.45 + emb.wCrystal * 0.55,
      wGravity: base.wGravity * 0.45 + emb.wGravity * 0.55,
      wMirror: base.wMirror * 0.45 + emb.wMirror * 0.55,
      wVoid: base.wVoid * 0.45 + emb.wVoid * 0.55,
    };
    const prev = this.echoWeights.get(echo.id);
    const next = prev ? lerpConstructWeights(prev, target, dt) : target;
    this.echoWeights.set(echo.id, next);
    return next;
  }

  public pruneEchoWeights(activeIds: Set<number>): void {
    for (const id of this.echoWeights.keys()) {
      if (!activeIds.has(id)) this.echoWeights.delete(id);
    }
  }

  public stepCathedralReactiveState(state: LatentDriftState, dt: number, reducedFlashing: boolean): {
    wavePulse: number;
    zRollDeg: number;
  } {
    if (state.polygonsClosed > this.lastPolygonsClosed) {
      this.wavePulse = 1.0;
    } else if (state.polygonsClosed < this.lastPolygonsClosed) {
      this.wavePulse = 0;
    }
    this.lastPolygonsClosed = state.polygonsClosed;
    this.wavePulse = Math.max(0, this.wavePulse - dt * 1.15);

    if (state.boss) {
      const quarter = Math.ceil((state.boss.hp / Math.max(1, state.boss.maxHp)) * 4);
      if (quarter < this.lastBossQuarter && !reducedFlashing) {
        this.zRollTargetDeg = (this.zRollTargetDeg + 45) % 360;
      }
      this.lastBossQuarter = quarter;
    } else {
      this.lastBossQuarter = 4;
      this.zRollTargetDeg = 0;
    }

    if (reducedFlashing) {
      this.zRollCurrentDeg = 0;
    } else {
      const diff = this.zRollTargetDeg - this.zRollCurrentDeg;
      this.zRollCurrentDeg += diff * Math.min(1, dt * 2.8);
    }

    return {
      wavePulse: this.wavePulse,
      zRollDeg: this.zRollCurrentDeg,
    };
  }

  public getFallbackPredictionGhost(state: LatentDriftState): PredictionGhostTarget | null {
    if (!state.boss) return null;
    return predictNextPosition(
      this.fallbackPredictor,
      state.player.x,
      state.player.y - 34,
      state.player.vx,
      state.player.vy,
    );
  }

  public stepDashTrail(state: LatentDriftState, dt: number, reducedFlashing: boolean): void {
    for (let i = this.dashTrail.length - 1; i >= 0; i--) {
      this.dashTrail[i]!.life -= dt;
      if (this.dashTrail[i]!.life <= 0) this.dashTrail.splice(i, 1);
    }
    if (reducedFlashing || state.phase !== 'playing') return;
    if (state.player.dashTimer > 0 && this.dashTrail.length < 6) {
      const last = this.dashTrail[this.dashTrail.length - 1];
      if (!last || Math.hypot(last.x - state.player.x, last.y - state.player.y) > 18) {
        this.dashTrail.push({
          x: state.player.x,
          y: state.player.y,
          facing: state.player.facing,
          life: 0.24,
        });
      }
    }
  }

  public getDashTrail(): ReadonlyArray<{ x: number; y: number; facing: 1 | -1; life: number }> {
    return this.dashTrail;
  }

  public clear(): void {
    this.rigs.clear();
    this.backdrop.dispose();
    this.activeKeys.clear();
    this.dashTrail.length = 0;
    this.echoWeights.clear();
  }
}

/**
 * Pure progress helper mapping the live state cleanly into `[0, 1]` within its
 * current Movement (`1..4`) so the Fractal Cathedral visibly deepens wave by wave
 * and throughout the Finale boss fight.
 */
export function computeAscentProgressInMovement(state: Pick<LatentDriftState, 'movement' | 'waveInMovement' | 'wavesPerMovement' | 'boss'>): number {
  if (state.movement === 4 && state.boss) {
    return clamp01(1 - state.boss.hp / Math.max(1, state.boss.maxHp));
  }
  const total = Math.max(1, state.wavesPerMovement);
  return clamp01((state.waveInMovement - 1) / total);
}

export function computeArenaViewportTransform(
  viewW: number,
  viewH: number,
): { scale: number; offsetX: number; offsetY: number } {
  const safeW = Math.max(1, viewW);
  const safeH = Math.max(1, viewH);
  const scale = Math.min(safeW / LATENT_ARENA_W, safeH / LATENT_ARENA_H);
  const offsetX = (safeW - LATENT_ARENA_W * scale) * 0.5;
  const offsetY = (safeH - LATENT_ARENA_H * scale) * 0.5;
  return { scale, offsetX, offsetY };
}

/** Main entry point invoked each animation frame from the shell canvas loop. */
export function renderLatentDriftFrame(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  cache: LatentDriftRenderCache,
  opts: RenderLatentDriftOptions = {},
): void {
  const viewW = opts.width ?? LATENT_ARENA_W;
  const viewH = opts.height ?? LATENT_ARENA_H;
  const animTime = opts.animTime ?? state.elapsedSec;
  const dt = Math.min(0.05, Math.max(0.001, opts.dt ?? 0.016));
  const reducedFlashing = Boolean(opts.reducedFlashing);
  const vesselId: LatentVesselId = opts.vesselId ?? DEFAULT_LATENT_VESSEL_ID;
  const palette = sampleObservatoryPalette(state.temperature, reducedFlashing);
  const stars = cache.getStars(state.seedCode);

  cache.beginFrame();
  cache.stepDashTrail(state, dt, reducedFlashing);

  // Full-bleed observatory fill outside the letterboxed arena rectangle
  ctx.save();
  const outerGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  outerGrad.addColorStop(0, palette.skyTop);
  outerGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = outerGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  const { scale, offsetX, offsetY } = computeArenaViewportTransform(viewW, viewH);
  const { ox, oy } = computeRenderShakeOffset(state, reducedFlashing);
  ctx.translate(offsetX + ox * scale, offsetY + oy * scale);
  ctx.scale(scale, scale);

  // Clip strictly inside the logical arena viewport so FX never bleed oddly
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LATENT_ARENA_W, LATENT_ARENA_H);
  ctx.clip();

  drawObservatoryBackdrop(ctx, state, cache, palette, stars, animTime, dt, reducedFlashing, opts);
  drawContextWindowHorizon(ctx, state, palette, animTime, reducedFlashing);
  drawFloorDeck(ctx, palette, animTime, reducedFlashing);
  drawPlatforms(ctx, state.platforms, palette, animTime);
  drawClosedPolygonsFx(ctx, state, reducedFlashing);
  drawAttentionThreads(ctx, state, palette, animTime, reducedFlashing);
  drawMirrorGhost(ctx, state, vesselId, palette, animTime, reducedFlashing);
  drawEchoes(ctx, state, cache, palette, animTime, dt, reducedFlashing);
  if (state.boss) {
    const ghost = opts.predictionGhost ?? cache.getFallbackPredictionGhost(state);
    drawUnfinishedBoss(ctx, state.boss, state.player.x, state.player.y, palette, animTime, reducedFlashing, ghost);
  }
  drawPlayer(ctx, state, cache, vesselId, palette, animTime, reducedFlashing, opts);
  drawProjectiles(ctx, state, reducedFlashing);
  drawRingsFx(ctx, state, reducedFlashing);
  drawPopupsFx(ctx, state);
  if (!opts.hideBanner && state.bannerTimer > 0 && state.phase === 'playing') {
    drawMovementBanner(ctx, state, palette, reducedFlashing);
  }

  // Subtle architectural frame edge
  ctx.strokeStyle = rgbToRgba(hexToRgb(palette.accentHex), reducedFlashing ? 0.16 : 0.24);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, LATENT_ARENA_W - 1.5, LATENT_ARENA_H - 1.5);

  ctx.restore();
  ctx.restore();

  cache.endFrame();
}

function drawObservatoryBackdrop(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  cache: LatentDriftRenderCache,
  palette: ObservatoryPalette,
  stars: StarMote[],
  animTime: number,
  dt: number,
  reducedFlashing: boolean,
  opts: RenderLatentDriftOptions,
): void {
  const accentRgb = hexToRgb(palette.accentHex);
  const secondRgb = hexToRgb(palette.secondaryHex);

  const playerEmb = toEmbeddingCoords(state.player.x, state.player.y - 34);
  const reactive = cache.stepCathedralReactiveState(state, dt, reducedFlashing);
  const progressInMovement = computeAscentProgressInMovement(state);

  // Live progressive Fractal Cathedral backdrop (Tier A WebGL2 KIFS shader / Tier B Canvas 2D)
  cache.backdrop.draw(ctx, LATENT_ARENA_W, LATENT_ARENA_H, {
    movement: state.movement,
    progressInMovement,
    animTime,
    playerNx: playerEmb.nx,
    playerNy: playerEmb.ny,
    wavePulse: reactive.wavePulse,
    zRollDeg: reactive.zRollDeg,
    reducedFlashing,
    modeCollapseActive: Boolean(opts.modeCollapseActive),
    critFlare: opts.critFlare ?? 0,
  });

  // Subtle seeded starfield floating lightly over the outer cathedral bay
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i]!;
    const twinkle = reducedFlashing
      ? 0.55
      : 0.4 + 0.25 * Math.sin(animTime * s.twinkleSpeed + s.twinklePhase);
    const sx = s.nx * LATENT_ARENA_W;
    const sy = s.ny * LATENT_ARENA_H;
    const starColor = s.tintMix > 0.65 ? accentRgb : s.tintMix < 0.25 ? secondRgb : { r: 226, g: 232, b: 240 };
    ctx.beginPath();
    ctx.arc(sx, sy, s.radius * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = rgbToRgba(starColor, s.alpha * twinkle * 0.58);
    ctx.fill();
  }

  // Diegetic Embedding Quadrant Compass ticks around the perimeter
  drawEmbeddingQuadrantTicks(ctx, reducedFlashing);

  // Blueprint / astrolabe grid depending on temperature motif
  ctx.save();
  ctx.strokeStyle = palette.gridColor;
  ctx.lineWidth = 1;
  const gridSpacing = 80;
  ctx.beginPath();
  for (let x = gridSpacing; x < LATENT_ARENA_W; x += gridSpacing) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LATENT_FLOOR_Y);
  }
  if (palette.band === 'crystal') {
    for (let y = 76; y < LATENT_FLOOR_Y; y += 76) {
      ctx.moveTo(0, y);
      ctx.lineTo(LATENT_ARENA_W, y);
    }
  }
  ctx.stroke();

  // Concentric astrolabe arches behind the player
  const cx = LATENT_ARENA_W * 0.5;
  const cy = LATENT_FLOOR_Y - 120;
  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const radius = 165 + rIdx * 118;
    ctx.beginPath();
    if (palette.band === 'crystal') {
      // Crisp octagonal blueprint rings
      const sides = 8;
      for (let i = 0; i <= sides; i++) {
        const ang = (i / sides) * Math.PI * 2 + Math.PI / 8;
        const px = cx + Math.cos(ang) * radius;
        const py = cy + Math.sin(ang) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else if (palette.band === 'flow') {
      ctx.arc(cx, cy, radius, Math.PI * 0.08, Math.PI * 0.92, true);
    } else {
      const spin = reducedFlashing ? 0 : animTime * (rIdx % 2 === 0 ? 0.08 : -0.11);
      ctx.setLineDash([28, 18, 8, 18]);
      ctx.arc(cx, cy, radius, spin, spin + Math.PI * 1.85);
    }
    ctx.strokeStyle = rgbToRgba(rIdx === 1 ? secondRgb : accentRgb, reducedFlashing ? 0.08 : 0.11);
    ctx.lineWidth = rIdx === 0 ? 1.4 : 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Musical vector string lattice spanning horizontally across the archive
  const stringCount = 7;
  const pulseBoost = state.polygonsFx.length > 0 && !reducedFlashing ? 2.4 : 1.0;
  for (let i = 0; i < stringCount; i++) {
    const baseY = 92 + i * 58;
    const amp = palette.stringVibrationAmp * pulseBoost * (i % 2 === 0 ? 1 : 0.65);
    const freq = 0.0085 + i * 0.0014;
    const phase = animTime * palette.stringVibrationSpeed + i * 1.3;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    const segs = 24;
    for (let s = 1; s <= segs; s++) {
      const x = (s / segs) * LATENT_ARENA_W;
      const env = Math.sin((s / segs) * Math.PI);
      const y = baseY + Math.sin(x * freq + phase) * amp * env;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = palette.stringColor;
    ctx.lineWidth = i === 3 ? 1.3 : 0.85;
    ctx.stroke();
  }

  // Subtle side pilasters
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  ctx.fillRect(14, 24, 6, LATENT_FLOOR_Y - 24);
  ctx.fillRect(LATENT_ARENA_W - 20, 24, 6, LATENT_FLOOR_Y - 24);

  // Subtle water-mark style Axiom inscription centered high in the dome
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = rgbToRgba(secondRgb, 0.22);
  ctx.fillText(
    `${state.axiomWords[0]} · ${state.axiomWords[1]} · ${state.axiomWords[2]}`,
    LATENT_ARENA_W * 0.5,
    36,
  );
  ctx.restore();
}

function drawContextWindowHorizon(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  palette: ObservatoryPalette,
  animTime: number,
  reducedFlashing: boolean,
): void {
  const ratio = clamp01(state.contextTimer / CONTEXT_WINDOW_SEC);
  const ghostActive = state.ghostPlayback.length > 0;
  const barY = LATENT_FLOOR_Y + 58;
  const barW = 360;
  const barX = (LATENT_ARENA_W - barW) * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(barX, barY, barW, 4);

  const fillColor = ghostActive ? '#a78bfa' : palette.accentHex;
  const fillRatio = ghostActive
    ? 1 - clamp01((state.ghostPlaybackTime / Math.max(0.01, state.ghostPlayback.length * GHOST_SAMPLE_INTERVAL)))
    : ratio;
  ctx.fillStyle = fillColor;
  ctx.fillRect(barX, barY, barW * fillRatio, 4);

  // Subtle horizon ring pulse right before turnover
  if ((ratio > 0.88 || ghostActive) && !reducedFlashing) {
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 8);
    ctx.beginPath();
    ctx.arc(LATENT_ARENA_W * 0.5, LATENT_FLOOR_Y - 110, 260 + pulse * 18, Math.PI, Math.PI * 2);
    ctx.strokeStyle = rgbToRgba(hexToRgb('#a78bfa'), 0.08 + pulse * 0.08);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = ghostActive ? 'rgba(196, 181, 253, 0.86)' : 'rgba(148, 163, 184, 0.7)';
  ctx.fillText(
    ghostActive ? 'MIRROR GHOST DUET ACTIVE' : `CONTEXT WINDOW ${Math.round(ratio * 100)}%`,
    LATENT_ARENA_W * 0.5,
    barY + 17,
  );
  ctx.restore();
}

function drawFloorDeck(
  ctx: CanvasRenderingContext2D,
  palette: ObservatoryPalette,
  animTime: number,
  reducedFlashing: boolean,
): void {
  const accentRgb = hexToRgb(palette.accentHex);

  // Translucent glass-rail deck so the infinite fractal cathedral breathes beneath
  const floorGrad = ctx.createLinearGradient(0, LATENT_FLOOR_Y, 0, LATENT_ARENA_H);
  floorGrad.addColorStop(0, rgbToRgba(hexToRgb(palette.floorFill), 0.42));
  floorGrad.addColorStop(1, 'rgba(4, 6, 13, 0.68)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, LATENT_FLOOR_Y, LATENT_ARENA_W, LATENT_ARENA_H - LATENT_FLOOR_Y);

  // Perspective floor depth lines
  ctx.save();
  ctx.strokeStyle = rgbToRgba(accentRgb, 0.09);
  ctx.lineWidth = 1;
  const vanishX = LATENT_ARENA_W * 0.5;
  ctx.beginPath();
  for (let i = -8; i <= 8; i++) {
    ctx.moveTo(vanishX + i * 64, LATENT_FLOOR_Y);
    ctx.lineTo(vanishX + i * 112, LATENT_ARENA_H);
  }
  ctx.stroke();

  // Crisp playable surface line
  ctx.beginPath();
  ctx.moveTo(0, LATENT_FLOOR_Y);
  ctx.lineTo(LATENT_ARENA_W, LATENT_FLOOR_Y);
  ctx.strokeStyle = palette.floorTrim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Shape-coded motif ticks along floor lip so bands differ beyond color
  ctx.strokeStyle = rgbToRgba(accentRgb, 0.42);
  ctx.fillStyle = rgbToRgba(accentRgb, 0.35);
  for (let x = 56; x < LATENT_ARENA_W - 24; x += 92) {
    if (palette.motif === 'crystal_diamond') {
      ctx.beginPath();
      ctx.moveTo(x, LATENT_FLOOR_Y + 6);
      ctx.lineTo(x + 6, LATENT_FLOOR_Y + 12);
      ctx.lineTo(x, LATENT_FLOOR_Y + 18);
      ctx.lineTo(x - 6, LATENT_FLOOR_Y + 12);
      ctx.closePath();
      ctx.stroke();
    } else if (palette.motif === 'flow_arc') {
      const shift = reducedFlashing ? 0 : Math.sin(animTime * 2 + x * 0.02) * 2;
      ctx.beginPath();
      ctx.arc(x, LATENT_FLOOR_Y + 10 + shift, 5, 0, Math.PI, false);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 8, LATENT_FLOOR_Y + 15);
      ctx.lineTo(x, LATENT_FLOOR_Y + 6);
      ctx.lineTo(x + 8, LATENT_FLOOR_Y + 15);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPlatforms(
  ctx: CanvasRenderingContext2D,
  platforms: LatentPlatform[],
  palette: ObservatoryPalette,
  animTime: number,
): void {
  const accentRgb = hexToRgb(palette.accentHex);
  const secondRgb = hexToRgb(palette.secondaryHex);

  for (const plat of platforms) {
    ctx.save();
    // Subtle vertical anchor guide if platform drifts away from baseY
    if (Math.abs(plat.y - plat.baseY) > 1.5) {
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = rgbToRgba(accentRgb, 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plat.x + plat.w * 0.5, plat.baseY + 8);
      ctx.lineTo(plat.x + plat.w * 0.5, plat.y + 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Beveled platform slab
    const h = 14;
    ctx.fillStyle = palette.platformFill;
    ctx.beginPath();
    ctx.roundRect(plat.x, plat.y, plat.w, h, 4);
    ctx.fill();

    // Top luminous lip
    ctx.strokeStyle = palette.platformTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plat.x + 6, plat.y + 1);
    ctx.lineTo(plat.x + plat.w - 6, plat.y + 1);
    ctx.stroke();

    // Motif end caps
    ctx.strokeStyle = rgbToRgba(secondRgb, 0.55);
    ctx.lineWidth = 1.5;
    if (palette.motif === 'crystal_diamond') {
      ctx.strokeRect(plat.x + 2, plat.y + 3, 6, 8);
      ctx.strokeRect(plat.x + plat.w - 8, plat.y + 3, 6, 8);
    } else if (palette.motif === 'flow_arc') {
      ctx.beginPath();
      ctx.arc(plat.x + 9, plat.y + 7, 3, 0, Math.PI * 2);
      ctx.arc(plat.x + plat.w - 9, plat.y + 7, 3, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const pulse = 0.4 + 0.3 * Math.sin(animTime * 4 + plat.phase);
      ctx.strokeStyle = rgbToRgba(secondRgb, pulse);
      ctx.beginPath();
      ctx.moveTo(plat.x - 4, plat.y + 2);
      ctx.lineTo(plat.x + 8, plat.y + 7);
      ctx.lineTo(plat.x - 4, plat.y + 12);
      ctx.moveTo(plat.x + plat.w + 4, plat.y + 2);
      ctx.lineTo(plat.x + plat.w - 8, plat.y + 7);
      ctx.lineTo(plat.x + plat.w + 4, plat.y + 12);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawClosedPolygonsFx(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  reducedFlashing: boolean,
): void {
  for (const poly of state.polygonsFx) {
    if (poly.points.length < 3) continue;
    const t = clamp01(poly.life / poly.maxLife);
    const rgb = hexToRgb(poly.color);
    const fillAlpha = (reducedFlashing ? 0.1 : 0.24) * t;
    const strokeAlpha = (reducedFlashing ? 0.6 : 0.95) * t;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly.points[0]!.x, poly.points[0]!.y);
    for (let i = 1; i < poly.points.length; i++) {
      ctx.lineTo(poly.points[i]!.x, poly.points[i]!.y);
    }
    ctx.closePath();
    ctx.fillStyle = rgbToRgba(rgb, fillAlpha);
    ctx.fill();

    // Inner harmonic star diagonals for Quad & Star closures
    if (poly.kind === 'star' || poly.kind === 'quad') {
      ctx.beginPath();
      for (let i = 0; i < poly.points.length; i++) {
        const opp = (i + 2) % poly.points.length;
        ctx.moveTo(poly.points[i]!.x, poly.points[i]!.y);
        ctx.lineTo(poly.points[opp]!.x, poly.points[opp]!.y);
      }
      ctx.strokeStyle = rgbToRgba(rgb, strokeAlpha * 0.65);
      ctx.lineWidth = poly.kind === 'star' ? 2.6 : 1.8;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(poly.points[0]!.x, poly.points[0]!.y);
    for (let i = 1; i < poly.points.length; i++) {
      ctx.lineTo(poly.points[i]!.x, poly.points[i]!.y);
    }
    ctx.closePath();
    ctx.strokeStyle = rgbToRgba(rgb, strokeAlpha);
    ctx.lineWidth = poly.kind === 'star' ? 4.5 : 3;
    ctx.stroke();
    ctx.restore();
  }
}

function drawAttentionThreads(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  palette: ObservatoryPalette,
  animTime: number,
  reducedFlashing: boolean,
): void {
  const nodes = state.nodes;
  if (nodes.length === 0) return;

  const threadRgb = hexToRgb(
    nodes.length >= 4 ? '#f472b6' : nodes.length === 3 ? '#fbbf24' : palette.accentHex,
  );

  ctx.save();
  // Active chain edges
  if (nodes.length >= 2) {
    ctx.beginPath();
    ctx.moveTo(nodes[0]!.x, nodes[0]!.y);
    for (let i = 1; i < nodes.length; i++) {
      ctx.lineTo(nodes[i]!.x, nodes[i]!.y);
    }
    ctx.strokeStyle = rgbToRgba(threadRgb, reducedFlashing ? 0.25 : 0.4);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.strokeStyle = rgbToRgba(threadRgb, 0.92);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Live tether preview from latest node to the player
  const lastNode = nodes[nodes.length - 1]!;
  ctx.beginPath();
  ctx.setLineDash([6, 7]);
  ctx.moveTo(lastNode.x, lastNode.y);
  ctx.lineTo(state.player.x, state.player.y - 32);
  ctx.strokeStyle = rgbToRgba(threadRgb, 0.34);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.setLineDash([]);

  // Closure guide ring around node 0 once >= 3 nodes exist
  if (nodes.length >= 3) {
    const root = nodes[0]!;
    const pulse = reducedFlashing ? 0 : Math.sin(animTime * 6) * 4;
    ctx.beginPath();
    ctx.setLineDash([8, 8]);
    ctx.arc(root.x, root.y, 44 + pulse, 0, Math.PI * 2);
    ctx.strokeStyle = rgbToRgba(threadRgb, 0.52);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Closing preview edge back to root node
    ctx.beginPath();
    ctx.moveTo(lastNode.x, lastNode.y);
    ctx.lineTo(root.x, root.y);
    ctx.strokeStyle = rgbToRgba(threadRgb, 0.35);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Individual Anchor Nodes with decay arc
  for (let i = 0; i < nodes.length; i++) {
    drawAnchorNode(ctx, nodes[i]!, i === 0 && nodes.length >= 3, threadRgb, animTime, reducedFlashing);
  }
  ctx.restore();
}

function drawAnchorNode(
  ctx: CanvasRenderingContext2D,
  node: AttentionNode,
  isClosureRoot: boolean,
  rgb: { r: number; g: number; b: number },
  animTime: number,
  reducedFlashing: boolean,
): void {
  const lifeRatio = clamp01(node.life / Math.max(0.01, node.maxLife));
  const size = isClosureRoot ? 13 : 9;
  const spin = reducedFlashing ? 0 : animTime * 1.4 + node.id * 0.5;

  // Radial decay ring
  ctx.beginPath();
  ctx.arc(node.x, node.y, size + 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * lifeRatio);
  ctx.strokeStyle = rgbToRgba(rgb, 0.72);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Diamond harmonic core
  ctx.save();
  ctx.translate(node.x, node.y);
  ctx.rotate(Math.PI * 0.25 + spin * 0.2);
  ctx.fillStyle = isClosureRoot ? '#ffffff' : rgbToRgba(rgb, 0.92);
  ctx.fillRect(-size * 0.55, -size * 0.55, size * 1.1, size * 1.1);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-size * 0.55, -size * 0.55, size * 1.1, size * 1.1);
  ctx.restore();
}

function drawMirrorGhost(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  vesselId: LatentVesselId,
  palette: ObservatoryPalette,
  animTime: number,
  reducedFlashing: boolean,
): void {
  if (state.ghostPlayback.length === 0) return;
  const idx = Math.min(
    state.ghostPlayback.length - 1,
    Math.floor(state.ghostPlaybackTime / GHOST_SAMPLE_INTERVAL),
  );
  const ghost = state.ghostPlayback[idx];
  if (!ghost) return;

  // Ribbon duet trail from recent recorded samples
  const trailStart = Math.max(0, idx - 18);
  for (let i = trailStart + 1; i <= idx; i++) {
    const prev = state.ghostPlayback[i - 1]!;
    const curr = state.ghostPlayback[i]!;
    const alpha = ((i - trailStart) / 18) * (reducedFlashing ? 0.26 : 0.48);
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y - 36);
    ctx.lineTo(curr.x, curr.y - 36);
    ctx.strokeStyle = rgbToRgba(hexToRgb(getTemperatureBandColor(curr.tempBand)), alpha);
    ctx.lineWidth = curr.dashing ? 5.5 : 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Recursive Harmonic tether when close to the player
  const dist = Math.hypot(ghost.x - state.player.x, ghost.y - state.player.y);
  if (dist < 140) {
    const ready = dist < 76;
    const linkColor = ready ? '#fbbf24' : '#a78bfa';
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash(ready ? [] : [5, 5]);
    ctx.moveTo(state.player.x, state.player.y - 36);
    ctx.lineTo(ghost.x, ghost.y - 36);
    ctx.strokeStyle = rgbToRgba(hexToRgb(linkColor), ready ? 0.85 : 0.38);
    ctx.lineWidth = ready ? 3 : 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Translucent Mirror Ghost rendered as your chosen AI vessel
  ctx.save();
  drawLatentVessel(ctx, {
    vesselId,
    x: ghost.x,
    y: ghost.y - 38,
    vx: ghost.facing * (ghost.dashing ? 340 : 40),
    vy: 0,
    facing: ghost.facing,
    animTime,
    temperature: ghost.tempBand === 'crystal' ? 0.2 : ghost.tempBand === 'fracture' ? 1.2 : 0.6,
    tempBand: ghost.tempBand,
    attackProgress: ghost.attacking ? 0.55 : 0,
    attacking: ghost.attacking,
    comboStep: 0,
    dashing: ghost.dashing,
    parrying: false,
    hitFlash: false,
    reducedFlashing,
    isGhost: true,
    scale: 0.94,
  });

  // Crisp dashed echo ring distinguishing ghost from solid player
  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.ellipse(ghost.x, ghost.y - 38, 34, 38, 0, 0, Math.PI * 2);
  ctx.strokeStyle = rgbToRgba(hexToRgb(palette.secondaryHex === '#fbbf24' ? '#a78bfa' : palette.secondaryHex), 0.45);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawEchoes(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  cache: LatentDriftRenderCache,
  palette: ObservatoryPalette,
  animTime: number,
  dt: number,
  reducedFlashing: boolean,
): void {
  const echoes = state.echoes;
  const activeIds = new Set<number>();
  const branchTrees: BranchTree[] = [];

  for (const e of echoes) {
    activeIds.add(e.id);
    if (e.windupTimer > 0 && e.windupDuration > 0) {
      const rng = createSeededRng((e.id * 7919 + state.movement * 101) >>> 0);
      branchTrees.push(
        generateBranchTree(
          e.id,
          e.x,
          e.y - 36,
          state.player.x,
          state.player.y - 36,
          state.temperature,
          rng,
        ),
      );
    }
  }
  cache.pruneEchoWeights(activeIds);

  // Render live probability branch ghost paths underneath constructs (capped to 3 closest)
  if (branchTrees.length > 0) {
    drawProbabilityBranchTrees(
      ctx,
      branchTrees,
      state.player.x,
      state.player.y - 36,
      animTime,
      reducedFlashing,
    );
  }

  for (const e of echoes) {
    const bob = reducedFlashing ? 0 : Math.sin(animTime * 2.6 + e.flickerPhase) * 3.5;
    const weights = cache.getEchoWeights(e, dt);

    // Soft floating anchor shadow
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 1, 22, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.fill();

    // Sculpted morphable Fractal Construct (zero stick-fighter silhouette pop-in)
    drawFractalConstruct(ctx, {
      x: e.x,
      y: e.y - 38 + bob,
      radius: 26,
      weights,
      collapsed: e.collapsed,
      chosenForm: e.chosenForm,
      hitFlash: e.hitFlash > 0,
      accentHex: e.collapsed ? (e.chosenForm === 'fragile' ? '#67e8f9' : '#fbbf24') : e.activeRef.accentHex,
      secondaryHex: palette.secondaryHex,
      animTime,
      flickerPhase: e.flickerPhase,
      reducedFlashing,
    });

    // Windup progress ring (clearly readable even with reducedFlashing)
    if (e.windupTimer > 0 && e.windupDuration > 0) {
      const progress = clamp01(1 - e.windupTimer / e.windupDuration);
      const tColor = e.activeRef.archetype === 'sniper' || e.activeRef.archetype === 'prism' ? '#f472b6' : '#fbbf24';
      ctx.save();
      ctx.beginPath();
      ctx.arc(e.x, e.y - 38 + bob, 40 * (1 - progress * 0.28), -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
      ctx.strokeStyle = tColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    // Compact HP micro-bar & A|B superposition glyph
    drawEchoHealthBar(ctx, e);
  }
}

function drawEchoHealthBar(ctx: CanvasRenderingContext2D, e: LatentEcho): void {
  const ratio = clamp01(e.hp / Math.max(1, e.maxHp));
  const bw = 44;
  const bx = e.x - bw * 0.5;
  const by = e.y - 88;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(bx, by, bw, 5);
  ctx.fillStyle =
    e.chosenForm === 'fragile' ? '#67e8f9' : e.chosenForm === 'dissonant' ? '#fbbf24' : '#94a3b8';
  ctx.fillRect(bx, by, bw * ratio, 5);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, 5);

  if (!e.collapsed) {
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillText('A|B', e.x, by - 4);
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  cache: LatentDriftRenderCache,
  vesselId: LatentVesselId,
  _palette: ObservatoryPalette,
  animTime: number,
  reducedFlashing: boolean,
  opts: RenderLatentDriftOptions,
): void {
  const p = state.player;
  const band = getTemperatureBand(state.temperature);
  const vesselDef = getLatentVesselDef(vesselId);
  const slashHex = band === 'fracture' ? '#f472b6' : vesselDef.accentHex;

  // Diegetic Perplexity Halo around the active player vessel
  const liveEntropy = opts.perplexityEntropy ?? clamp01(0.42 + state.combo * 0.045);
  const isCollapse = Boolean(opts.modeCollapseActive);
  drawPerplexityHalo(
    ctx,
    p.x,
    p.y - 38,
    liveEntropy,
    isCollapse,
    !isCollapse && liveEntropy > 0.72,
    animTime,
    reducedFlashing,
  );

  // Dash afterimages matching the active vessel silhouette
  const trail = cache.getDashTrail();
  for (const ghost of trail) {
    const a = clamp01(ghost.life / 0.24) * 0.36;
    drawLatentVesselAfterimage(ctx, vesselId, ghost.x, ghost.y - 38, ghost.facing, a);
  }

  // Contact shadow
  ctx.beginPath();
  ctx.ellipse(p.x, Math.min(LATENT_FLOOR_Y + 2, p.y + 1), 22, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fill();

  // Pick nearest Attention Node or enemy as subtle gaze/needle anchor
  let focusTarget: { x: number; y: number } | null = null;
  if (state.nodes.length > 0) {
    const last = state.nodes[state.nodes.length - 1]!;
    focusTarget = { x: last.x, y: last.y };
  } else if (state.echoes.length > 0) {
    const first = state.echoes[0]!;
    focusTarget = { x: first.x, y: first.y - 34 };
  } else if (state.boss) {
    focusTarget = { x: state.boss.x, y: state.boss.y - 58 };
  }

  drawLatentVessel(ctx, {
    vesselId,
    x: p.x,
    y: p.y - 38,
    vx: p.vx,
    vy: p.vy,
    facing: p.facing,
    animTime,
    temperature: state.temperature,
    tempBand: band,
    attackProgress: p.attackTimer > 0 ? clamp01(1 - p.attackTimer / 0.18) : 0,
    attacking: p.attackTimer > 0,
    comboStep: p.comboStep,
    dashing: p.dashTimer > 0,
    parrying: p.parryWindowTimer > 0,
    hitFlash: p.hitFlash > 0,
    reducedFlashing,
    focusTarget,
    scale: 1.06,
  });

  // Vessel-tinted harmonic strike arc
  if (p.attackTimer > 0) {
    const progress = clamp01(1 - p.attackTimer / 0.18);
    ctx.save();
    ctx.translate(p.x + p.facing * 24, p.y - 38);
    ctx.scale(p.facing, 1);
    ctx.beginPath();
    const span = p.comboStep === 0 ? 1.8 : 1.35;
    ctx.arc(0, 0, p.comboStep === 0 ? 66 : 52, -span * 0.65, span * 0.55);
    ctx.strokeStyle = rgbToRgba(hexToRgb(slashHex), (1 - progress * 0.55) * 0.92);
    ctx.lineWidth = p.comboStep === 0 ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp inner secondary highlight filament
    ctx.beginPath();
    ctx.arc(0, 0, p.comboStep === 0 ? 60 : 46, -span * 0.52, span * 0.42);
    ctx.strokeStyle = rgbToRgba(hexToRgb(vesselDef.secondaryHex), (1 - progress * 0.6) * 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Parry / Observation Pulse dome
  if (p.parryWindowTimer > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y - 38, 48, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.92)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = rgbToRgba(hexToRgb(vesselDef.accentHex), 0.14);
    ctx.fill();
    ctx.restore();
  }

  // Quiet Flask protective ward ring
  if (p.wardReady) {
    ctx.save();
    ctx.beginPath();
    const rot = reducedFlashing ? 0 : animTime * 1.6;
    ctx.arc(p.x, p.y - 38, 41, rot, rot + Math.PI * 1.5);
    ctx.strokeStyle = vesselDef.coreHex;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawUnfinishedBoss(
  ctx: CanvasRenderingContext2D,
  boss: UnfinishedBossState,
  playerX: number,
  playerY: number,
  palette: ObservatoryPalette,
  animTime: number,
  reducedFlashing: boolean,
  predictionGhost: PredictionGhostTarget | null = null,
): void {
  const bx = boss.x;
  const by = boss.y - 62 + (reducedFlashing ? 0 : Math.sin(boss.pulsePhase) * 6);
  const avoidedColor = getTemperatureBandColor(boss.avoidedBand);
  const mainRgb = hexToRgb(boss.phase === 2 ? '#f472b6' : avoidedColor);
  const flash = boss.hitFlash > 0 && !reducedFlashing;
  const hpRatio = clamp01(boss.hp / Math.max(1, boss.maxHp));
  const avoidedAxis: EmbeddingAxisId =
    boss.avoidedBand === 'crystal' ? 'crystal' : boss.avoidedBand === 'fracture' ? 'gravity' : 'mirror';

  // Faint silver-indigo 0.45s prediction ghost target
  if (predictionGhost) {
    drawBossPredictionGhost(ctx, predictionGhost, bx, by, animTime, reducedFlashing);
  }

  // Towering 4-bastion Cathedral Mandala enclosure
  drawCathedralMandalaHalo(ctx, {
    x: bx,
    y: by,
    bastionsRemaining: Math.max(0, Math.min(4, Math.ceil(hpRatio * 4))),
    avoidedQuadrant: avoidedAxis,
    apertureExposed: boss.staggerTimer > 0,
    fractureReady: hpRatio <= BOSS_FRACTURE_FINISH_HP_RATIO,
    animTime,
    reducedFlashing,
  });

  ctx.save();
  // Ground anchor shadow
  ctx.beginPath();
  ctx.ellipse(boss.x, LATENT_FLOOR_Y + 2, 62, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgbToRgba(mainRgb, 0.22);
  ctx.fill();

  // Exact volley windup sightlines & converging ring
  if (boss.windupTimer > 0 && boss.windupDuration > 0) {
    const progress = clamp01(1 - boss.windupTimer / boss.windupDuration);
    const angles = computeBossTelegraphAngles(boss, playerX, playerY);
    ctx.save();
    ctx.setLineDash([7, 7]);
    for (const ang of angles) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(ang) * 280, by + Math.sin(ang) * 280);
      ctx.strokeStyle = rgbToRgba(mainRgb, 0.22 + progress * 0.52);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(bx, by, 98 * (1 - progress * 0.42), 0, Math.PI * 2);
    ctx.strokeStyle = rgbToRgba(mainRgb, 0.78);
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting discarded facet halves from earlier collapses
  const facetCount = boss.facetRefs.length;
  for (let i = 0; i < facetCount; i++) {
    const facet = boss.facetRefs[i]!;
    const ang = (i / Math.max(1, facetCount)) * Math.PI * 2 + (reducedFlashing ? 0 : animTime * (boss.phase === 2 ? 1.55 : 0.9));
    const rx = boss.phase === 2 ? 104 : 88;
    const ry = 52;
    const fx = bx + Math.cos(ang) * rx;
    const fy = by + Math.sin(ang) * ry;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(ang);
    ctx.fillStyle = rgbToRgba(hexToRgb(facet.accentHex), 0.75);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Outer counter-rotating geometric monolith rings tailored to avoidedBand
  ctx.save();
  ctx.translate(bx, by);
  const spin = reducedFlashing ? 0 : animTime * (boss.phase === 2 ? 1.1 : 0.52);
  ctx.rotate(spin);
  ctx.strokeStyle = flash ? '#ffffff' : rgbToRgba(mainRgb, 0.75);
  ctx.lineWidth = boss.phase === 2 ? 3 : 2;
  ctx.beginPath();
  if (boss.avoidedBand === 'crystal') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 68;
      const py = Math.sin(a) * 68;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (boss.avoidedBand === 'flow') {
    ctx.ellipse(0, 0, 74, 48, 0, 0, Math.PI * 2);
  } else {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 74 : 44;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.stroke();

  // Inner prism core
  ctx.rotate(-spin * 1.9);
  ctx.fillStyle = flash ? '#ffffff' : boss.staggerTimer > 0 ? '#67e8f9' : '#0f172a';
  ctx.strokeStyle = boss.staggerTimer > 0 ? '#e2e8f0' : rgbToRgba(mainRgb, 0.96);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(30, 0);
  ctx.lineTo(0, 44);
  ctx.lineTo(-30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Luminous pupil / unfinished sentence glyph
  ctx.fillStyle = flash ? '#f472b6' : palette.secondaryHex;
  ctx.beginPath();
  ctx.arc(0, 0, boss.staggerTimer > 0 ? 11 : 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Architectural bracket framing ("unfinished sentence")
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx - 52, by - 26);
  ctx.lineTo(bx - 60, by - 26);
  ctx.lineTo(bx - 60, by + 26);
  ctx.lineTo(bx - 52, by + 26);
  ctx.moveTo(bx + 52, by - 26);
  ctx.lineTo(bx + 60, by - 26);
  ctx.lineTo(bx + 60, by + 26);
  ctx.lineTo(bx + 52, by + 26);
  ctx.stroke();

  // Diegetic monolith health bar
  const ratio = clamp01(boss.hp / Math.max(1, boss.maxHp));
  const barW = 132;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(bx - barW * 0.5, by - 98, barW, 8);
  ctx.fillStyle = boss.phase === 2 ? '#f472b6' : avoidedColor;
  ctx.fillRect(bx - barW * 0.5, by - 98, barW * ratio, 8);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx - barW * 0.5, by - 98, barW, 8);

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(boss.name, bx, by - 104);
  ctx.restore();
}

function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  reducedFlashing: boolean,
): void {
  for (const pr of state.projectiles) {
    const rgb = hexToRgb(pr.color);
    const ang = Math.atan2(pr.vy, pr.vx);

    ctx.save();
    // Velocity tail for homing/converted harmonic shards
    if (pr.converted || pr.homing) {
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y);
      ctx.lineTo(pr.x - Math.cos(ang) * 20, pr.y - Math.sin(ang) * 20);
      ctx.strokeStyle = rgbToRgba(rgb, reducedFlashing ? 0.35 : 0.6);
      ctx.lineWidth = pr.radius * 0.85;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.translate(pr.x, pr.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(pr.radius * 1.4, 0);
    ctx.lineTo(0, -pr.radius * 0.85);
    ctx.lineTo(-pr.radius * 1.1, 0);
    ctx.lineTo(0, pr.radius * 0.85);
    ctx.closePath();
    ctx.fillStyle = pr.fromPlayer ? '#ffffff' : pr.color;
    ctx.fill();
    ctx.strokeStyle = pr.fromPlayer ? pr.color : '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}

function drawRingsFx(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  reducedFlashing: boolean,
): void {
  for (const r of state.ringsFx) {
    const t = clamp01(r.life / Math.max(0.01, r.maxLife));
    const alpha = (reducedFlashing ? 0.42 : 0.82) * t;
    ctx.save();
    ctx.beginPath();
    ctx.arc(r.x, r.y, Math.max(1, r.radius), 0, Math.PI * 2);
    ctx.strokeStyle = rgbToRgba(hexToRgb(r.color), alpha);
    ctx.lineWidth = Math.max(1, 3.5 * t);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPopupsFx(ctx: CanvasRenderingContext2D, state: LatentDriftState): void {
  for (const pop of state.popupsFx) {
    const t = clamp01(pop.life / Math.max(0.01, pop.maxLife));
    ctx.save();
    ctx.globalAlpha = t;
    ctx.font = `800 ${pop.size}px "Barlow Condensed", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(4, 6, 13, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }
}

function drawMovementBanner(
  ctx: CanvasRenderingContext2D,
  state: LatentDriftState,
  palette: ObservatoryPalette,
  reducedFlashing: boolean,
): void {
  const alpha = Math.min(1, state.bannerTimer * 1.4) * (reducedFlashing ? 0.85 : 0.96);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';

  ctx.font = '800 32px "Barlow Condensed", sans-serif';
  ctx.strokeStyle = 'rgba(4, 6, 13, 0.88)';
  ctx.lineWidth = 4;
  ctx.strokeText(state.bannerText, LATENT_ARENA_W * 0.5, 118);
  ctx.fillStyle = palette.secondaryHex;
  ctx.fillText(state.bannerText, LATENT_ARENA_W * 0.5, 118);

  if (state.bannerSub) {
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
    ctx.fillText(state.bannerSub, LATENT_ARENA_W * 0.5, 140);
  }
  ctx.restore();
}

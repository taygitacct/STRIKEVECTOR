/**
 * Sculpted geometric visualizers for LATENT DRIFT v2.0 (Phase B):
 *  - 4 morphable Fractal Construct families (Oktas, Torsion Core, Shatter Prism, Hollow Loom)
 *  - Diegetic Perplexity Halo around the active player vessel
 *  - Probability Branch Ghost Trees (3-tier paths w/ % pips, capped to 3 nearest windups)
 *  - Habit-Predicting Boss Prediction Ghost (0.45s dashed lead target)
 *  - Towering 4-bastion Cathedral Mandala boss enclosure
 *  - Subtle Embedding Quadrant Compass etched around the Origin Aperture
 */

import {
  LATENT_ARENA_H,
  LATENT_ARENA_W,
  type CollapseOutcome,
  type EchoArchetype,
} from '../game/latentDriftLogic.ts';
import {
  EMBEDDING_AXES,
  selectVisibleBranchTrees,
  type BranchGhostPath,
  type BranchTree,
  type ConstructBlendWeights,
  type EmbeddingAxisId,
  type PredictionGhostTarget,
} from '../game/latentDriftV2Core.ts';
import { hexToRgb, rgbToRgba } from './latentDriftVisuals.ts';

export function archetypeToBaseWeights(archetype: EchoArchetype): ConstructBlendWeights {
  switch (archetype) {
    case 'sniper':
      return { wCrystal: 0.78, wGravity: 0.08, wMirror: 0.08, wVoid: 0.06 };
    case 'bulwark':
      return { wCrystal: 0.06, wGravity: 0.8, wMirror: 0.08, wVoid: 0.06 };
    case 'prism':
      return { wCrystal: 0.1, wGravity: 0.06, wMirror: 0.76, wVoid: 0.08 };
    case 'lancer':
    default:
      return { wCrystal: 0.25, wGravity: 0.15, wMirror: 0.2, wVoid: 0.4 };
  }
}

export interface FractalConstructDrawParams {
  x: number;
  y: number;
  radius: number;
  weights: ConstructBlendWeights;
  collapsed: boolean;
  chosenForm: CollapseOutcome | null;
  habitShieldActive?: boolean;
  hitFlash: boolean;
  accentHex: string;
  secondaryHex: string;
  animTime: number;
  flickerPhase: number;
  reducedFlashing: boolean;
}

/**
 * Draws a sculpted recursive geometric construct smoothly morphing between:
 *  - Oktas (Crystal): tall diamond spire w/ floating corner shards
 *  - Torsion Core (Gravity): nested cubic Mandelbox w/ orbital stabilizer ring
 *  - Shatter Prism (Mirror): cross-frame prism flanked by 4 mini-cubes
 *  - Hollow Loom (Void): porous sanctuary cube w/ inner blinking aperture
 */
export function drawFractalConstruct(
  ctx: CanvasRenderingContext2D,
  p: FractalConstructDrawParams,
): void {
  const { wCrystal, wGravity, wMirror, wVoid } = p.weights;
  const r = p.radius;
  const accentRgb = hexToRgb(p.accentHex);
  const secondRgb = hexToRgb(p.secondaryHex);
  const spin = p.reducedFlashing ? 0 : p.animTime * (0.65 + wCrystal * 0.55 - wGravity * 0.2);

  // Morph shape elongation & corner chamfer smoothly from blend weights
  const aspectY = 1.0 + wCrystal * 0.28 - wGravity * 0.08;
  const cornerSpread = p.collapsed
    ? p.chosenForm === 'fragile'
      ? 1.24 // Unfolded wide exposing pulsing core
      : 0.88 // Clamped interlocking battlements
    : 1.04 + (p.reducedFlashing ? 0 : Math.sin(p.flickerPhase) * 0.06);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Superposition counter-rotating outer ghost wireframe
  if (!p.collapsed) {
    ctx.save();
    ctx.rotate(-spin * 0.85);
    ctx.strokeStyle = rgbToRgba(secondRgb, 0.42);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    drawFoldedPoly(ctx, r * 1.28, wCrystal, wGravity, wMirror, aspectY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Main dark-matte body (#0b1020) with crisp outer rim
  ctx.save();
  ctx.rotate(spin * (p.collapsed ? 0.35 : 0.65));
  ctx.fillStyle = p.hitFlash && !p.reducedFlashing ? '#f8fafc' : '#0b1020';
  ctx.strokeStyle = p.chosenForm === 'dissonant' ? '#fbbf24' : p.chosenForm === 'fragile' ? '#67e8f9' : p.accentHex;
  ctx.lineWidth = p.chosenForm === 'dissonant' ? 2.8 : 2.1;
  drawFoldedPoly(ctx, r * cornerSpread, wCrystal, wGravity, wMirror, aspectY);
  ctx.fill();
  ctx.stroke();

  // Micro-filigree folded corner plates
  const plateOffset = r * (0.72 + (p.chosenForm === 'fragile' ? 0.34 : p.chosenForm === 'dissonant' ? -0.1 : 0.08));
  const plateSize = Math.max(4, r * (0.22 + wMirror * 0.08));
  ctx.fillStyle = rgbToRgba(accentRgb, 0.25);
  ctx.strokeStyle = rgbToRgba(secondRgb, 0.72);
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.cos(ang) * plateOffset;
    const py = Math.sin(ang) * plateOffset * aspectY;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang + (wCrystal > 0.45 ? Math.PI / 4 : 0));
    ctx.fillRect(-plateSize * 0.5, -plateSize * 0.5, plateSize, plateSize);
    ctx.strokeRect(-plateSize * 0.5, -plateSize * 0.5, plateSize, plateSize);
    ctx.restore();
  }

  // Gravity Well orbital stabilizer ring
  if (wGravity > 0.22) {
    ctx.save();
    ctx.rotate(spin * 1.4);
    ctx.strokeStyle = rgbToRgba(hexToRgb('#f59e0b'), wGravity * 0.7);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.32, r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Mirror Lattice diagonal split ribs
  if (wMirror > 0.24) {
    ctx.strokeStyle = rgbToRgba(hexToRgb('#a78bfa'), wMirror * 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-r * 1.08, -r * 1.08);
    ctx.lineTo(r * 1.08, r * 1.08);
    ctx.moveTo(r * 1.08, -r * 1.08);
    ctx.lineTo(-r * 1.08, r * 1.08);
    ctx.stroke();
  }

  // Recessed glowing inner aperture square (echoing the cathedral vanishing core)
  const corePulse = p.reducedFlashing ? 1 : 0.88 + 0.16 * Math.sin(p.animTime * 4.2 + p.flickerPhase);
  const coreHalf = r * (p.chosenForm === 'fragile' ? 0.42 : 0.28) * corePulse;
  const coreAlpha = wVoid > 0.4 ? 0.4 + 0.35 * Math.abs(Math.sin(p.animTime * 2.4)) : 0.78;
  ctx.fillStyle = rgbToRgba(accentRgb, coreAlpha);
  ctx.fillRect(-coreHalf, -coreHalf, coreHalf * 2, coreHalf * 2);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(-coreHalf, -coreHalf, coreHalf * 2, coreHalf * 2);

  ctx.restore();

  // Habit Shield auto-deflect cue when player is in Mode Collapse
  if (p.habitShieldActive) {
    ctx.beginPath();
    ctx.setLineDash([6, 4]);
    ctx.arc(0, 0, r * 1.52, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawFoldedPoly(
  ctx: CanvasRenderingContext2D,
  r: number,
  wCrystal: number,
  wGravity: number,
  wMirror: number,
  aspectY: number,
): void {
  const sides = wCrystal > 0.5 ? 4 : wGravity > 0.48 ? 8 : wMirror > 0.45 ? 6 : 8;
  const pinch = 1 - wCrystal * 0.22 + wGravity * 0.14;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const alt = i % 2 === 1 ? pinch : 1;
    const px = Math.cos(ang) * r * alt;
    const py = Math.sin(ang) * r * alt * aspectY;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Diegetic Perplexity Halo rendered around the active player vessel:
 *  - High surprise (`> 0.72`): wide smooth luminous prismatic ring
 *  - Mode Collapse (`< 0.28`): tight dim stuttering dashed circle
 */
export function drawPerplexityHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  entropy: number,
  modeCollapse: boolean,
  isCrit: boolean,
  animTime: number,
  reducedFlashing: boolean,
): void {
  const baseRadius = modeCollapse ? 33 : 42 + entropy * 12;
  const jitter = modeCollapse && !reducedFlashing ? Math.sin(animTime * 22) * 1.6 : 0;

  ctx.save();
  ctx.translate(x, y);

  if (modeCollapse) {
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius + jitter, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const rot = reducedFlashing ? 0 : animTime * (isCrit ? 1.8 : 0.75);
    const segments = isCrit ? 4 : 3;
    const colors = isCrit ? ['#67e8f9', '#e879f9', '#fde047', '#34d399'] : ['#818cf8', '#67e8f9', '#c084fc'];
    for (let i = 0; i < segments; i++) {
      const a0 = rot + (i / segments) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2) / segments - 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, a0, a1);
      ctx.strokeStyle = rgbToRgba(hexToRgb(colors[i % colors.length]!), isCrit ? 0.85 : 0.28 + entropy * 0.28);
      ctx.lineWidth = isCrit ? 2.6 : 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Renders live branching probability ghost paths capped cleanly to the 3
 * closest winding-up constructs so the arena never turns into spaghetti.
 */
export function drawProbabilityBranchTrees(
  ctx: CanvasRenderingContext2D,
  trees: readonly BranchTree[],
  playerX: number,
  playerY: number,
  animTime: number,
  reducedFlashing: boolean,
): void {
  const { full, primaryOnly } = selectVisibleBranchTrees(trees, playerX, playerY, 3);

  for (const tree of primaryOnly) {
    drawSingleBranchPath(ctx, tree.branches[0], false, animTime, reducedFlashing);
  }
  for (const tree of full) {
    // Draw rare first (underneath), then secondary, then primary bold on top
    drawSingleBranchPath(ctx, tree.branches[2], tree.lockedTier === 'rare', animTime, reducedFlashing);
    drawSingleBranchPath(ctx, tree.branches[1], tree.lockedTier === 'secondary', animTime, reducedFlashing);
    drawSingleBranchPath(ctx, tree.branches[0], tree.lockedTier === 'primary', animTime, reducedFlashing);
  }
}

function drawSingleBranchPath(
  ctx: CanvasRenderingContext2D,
  b: BranchGhostPath,
  isLocked: boolean,
  animTime: number,
  reducedFlashing: boolean,
): void {
  ctx.save();
  const isRare = b.tier === 'rare';
  const isSec = b.tier === 'secondary';
  const pulse = reducedFlashing ? 1 : 0.82 + 0.18 * Math.sin(animTime * (isRare ? 6.5 : 3.2));

  let strokeColor: string;
  let lineWidth: number;
  if (b.tier === 'primary') {
    strokeColor = isLocked ? '#ffffff' : `rgba(248, 113, 113, ${(0.52 * pulse).toFixed(3)})`;
    lineWidth = isLocked ? 3.2 : 2.3;
  } else if (isSec) {
    strokeColor = isLocked ? '#67e8f9' : `rgba(56, 189, 248, ${(0.48 * pulse).toFixed(3)})`;
    lineWidth = isLocked ? 2.8 : 1.7;
    ctx.setLineDash([7, 5]);
  } else {
    strokeColor = isLocked ? '#fde047' : `rgba(232, 121, 249, ${(0.55 * pulse).toFixed(3)})`;
    lineWidth = isLocked ? 2.6 : 1.35;
    ctx.setLineDash([3, 5]);
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(b.startX, b.startY);
  ctx.quadraticCurveTo(b.controlX, b.controlY, b.endX, b.endY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Endpoint node marker
  ctx.beginPath();
  ctx.arc(b.endX, b.endY, isRare ? 5 : isSec ? 4.5 : 5.5, 0, Math.PI * 2);
  ctx.fillStyle = strokeColor;
  ctx.fill();

  // Compact percentage pip near midpoint
  const mx = 0.25 * b.startX + 0.5 * b.controlX + 0.25 * b.endX;
  const my = 0.25 * b.startY + 0.5 * b.controlY + 0.25 * b.endY;
  const pctLabel = `${Math.round(b.probability * 100)}%`;
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(7, 10, 20, 0.72)';
  ctx.fillRect(mx - 14, my - 7, 28, 13);
  ctx.fillStyle = isRare ? '#f0abfc' : isSec ? '#7dd3fc' : '#fecaca';
  ctx.fillText(pctLabel, mx, my + 2.5);
  ctx.restore();
}

/**
 * Renders the boss's faint silver-indigo `0.45s` prediction ghost target.
 */
export function drawBossPredictionGhost(
  ctx: CanvasRenderingContext2D,
  ghost: PredictionGhostTarget,
  bossX: number,
  bossY: number,
  animTime: number,
  reducedFlashing: boolean,
): void {
  const pulse = reducedFlashing ? 0.55 : 0.45 + 0.2 * Math.sin(animTime * 5.0);
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = `rgba(165, 180, 252, ${(pulse * 0.65).toFixed(3)})`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(bossX, bossY);
  ctx.lineTo(ghost.x, ghost.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ghost.x, ghost.y, 24, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(199, 210, 254, ${(pulse * 0.92).toFixed(3)})`;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp inner crosshair diamond
  ctx.beginPath();
  ctx.moveTo(ghost.x, ghost.y - 8);
  ctx.lineTo(ghost.x + 8, ghost.y);
  ctx.lineTo(ghost.x, ghost.y + 8);
  ctx.lineTo(ghost.x - 8, ghost.y);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(224, 231, 255, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(199, 210, 254, 0.85)';
  ctx.fillText('0.45s', ghost.x, ghost.y + 34);
  ctx.restore();
}

export interface CathedralMandalaParams {
  x: number;
  y: number;
  bastionsRemaining: number;
  avoidedQuadrant: EmbeddingAxisId;
  apertureExposed: boolean;
  fractureReady: boolean;
  animTime: number;
  reducedFlashing: boolean;
}

/**
 * Renders the 4-bastion Cathedral Mandala enclosure framing *The Unfinished
 * Sentence* directly before the tunnel's glowing central aperture.
 */
export function drawCathedralMandalaHalo(
  ctx: CanvasRenderingContext2D,
  p: CathedralMandalaParams,
): void {
  const accentHex = EMBEDDING_AXES[p.avoidedQuadrant].primaryHex;
  const accentRgb = hexToRgb(accentHex);
  const spin = p.reducedFlashing ? 0 : p.animTime * (p.fractureReady ? 0.95 : 0.36);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Outer harmonic pentagram bloom when ready for final 5-node Star closure
  if (p.fractureReady) {
    ctx.save();
    ctx.rotate(spin * 0.6);
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const idx = (i * 2) % 5;
      const ang = (idx / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(ang) * 116;
      const py = Math.sin(ang) * 116;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // 4 mini-Mandelbox bastions connected by humming harmonic struts
  const orbitR = p.apertureExposed ? 102 : 86;
  const positions: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 4; i++) {
    const ang = spin + (i * Math.PI) / 2 + Math.PI / 4;
    positions.push({ x: Math.cos(ang) * orbitR, y: Math.sin(ang) * orbitR * 0.86 });
  }

  // Struts between surviving bastions
  ctx.strokeStyle = rgbToRgba(accentRgb, 0.34);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < p.bastionsRemaining; i++) {
    const a = positions[i]!;
    const b = positions[(i + 1) % Math.max(1, p.bastionsRemaining)]!;
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const pos = positions[i]!;
    const intact = i < p.bastionsRemaining;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(spin * -1.1);
    if (intact) {
      ctx.fillStyle = '#0b1020';
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.9;
      ctx.fillRect(-13, -13, 26, 26);
      ctx.strokeRect(-13, -13, 26, 26);
      ctx.fillStyle = rgbToRgba(accentRgb, 0.72);
      ctx.fillRect(-5, -5, 10, 10);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Etches subtle cardinal axis ticks for the Embedding Space directly along the
 * arena perimeter (zero HUD clutter, pure diegetic environmental cue).
 */
export function drawEmbeddingQuadrantTicks(
  ctx: CanvasRenderingContext2D,
  reducedFlashing: boolean,
): void {
  const alpha = reducedFlashing ? 0.28 : 0.42;
  ctx.save();
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';

  const markers: Array<{ x: number; y: number; label: string; color: string }> = [
    { x: LATENT_ARENA_W * 0.5, y: 20, label: 'CRYSTAL · N', color: EMBEDDING_AXES.crystal.primaryHex },
    { x: LATENT_ARENA_W * 0.5, y: LATENT_ARENA_H - 12, label: 'GRAVITY · S', color: EMBEDDING_AXES.gravity.primaryHex },
    { x: LATENT_ARENA_W - 50, y: LATENT_ARENA_H * 0.5, label: 'MIRROR · E', color: EMBEDDING_AXES.mirror.primaryHex },
    { x: 46, y: LATENT_ARENA_H * 0.5, label: 'VOID · W', color: EMBEDDING_AXES.void.primaryHex },
  ];

  for (const m of markers) {
    ctx.fillStyle = rgbToRgba(hexToRgb(m.color), alpha);
    ctx.fillText(m.label, m.x, m.y);
  }
  ctx.restore();
}

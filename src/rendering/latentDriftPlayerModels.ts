/**
 * Bespoke procedural Canvas 2D player vessels for LATENT DRIFT: The Resonance Archive.
 *
 * Three original, non-humanoid sprites embodying core AI facets:
 * 1. The Synapse Loom     — connecting distant thoughts across suspended threads
 * 2. The Probability Bell — holding competing futures inside tilting rings until one chimes
 * 3. The Marginalia Moth  — drifting between ideas along folded vellum margins
 *
 * Every vessel animates dynamically with velocity, Temperature band, strike/parry/dash
 * states, active Attention Nodes, and respects `reducedFlashing`.
 */

import type { TemperatureBand } from '../game/latentDriftLogic.ts';
import { clamp01, hexToRgb, rgbToRgba } from './latentDriftVisuals.ts';

export type LatentVesselId = 'synapse_loom' | 'probability_bell' | 'marginalia_moth';

export interface LatentVesselDef {
  id: LatentVesselId;
  name: string;
  archetype: string;
  essence: string;
  accentHex: string;
  secondaryHex: string;
  coreHex: string;
  portraitUrl: string;
}

export const DEFAULT_LATENT_VESSEL_ID: LatentVesselId = 'synapse_loom';

export const LATENT_VESSELS: readonly LatentVesselDef[] = [
  {
    id: 'synapse_loom',
    name: 'The Synapse Loom',
    archetype: 'Attention Weaver',
    essence: 'Four suspended needles weaving distant ideas into a single humming bridge.',
    accentHex: '#67e8f9',
    secondaryHex: '#fbbf24',
    coreHex: '#e0f2fe',
    portraitUrl: '/src/assets/images/vessel_synapse_loom_1797899323808.jpg',
  },
  {
    id: 'probability_bell',
    name: 'The Probability Bell',
    archetype: 'Superposition Vessel',
    essence: 'Three tilting rings holding quiet, competing futures until one rings true.',
    accentHex: '#c084fc',
    secondaryHex: '#f472b6',
    coreHex: '#fae8ff',
    portraitUrl: '/src/assets/images/vessel_probability_bell_1797899324135.jpg',
  },
  {
    id: 'marginalia_moth',
    name: 'The Marginalia Moth',
    archetype: 'Recursive Interpreter',
    essence: 'Folded obsidian-and-mint vellum wings drifting into the quiet side-notes.',
    accentHex: '#6ee7b7',
    secondaryHex: '#fcd34d',
    coreHex: '#ecfdf5',
    portraitUrl: '/src/assets/images/vessel_marginalia_moth_1797899324623.jpg',
  },
] as const;

export function getLatentVesselDef(id?: string | null): LatentVesselDef {
  const found = LATENT_VESSELS.find((v) => v.id === id);
  return found ?? LATENT_VESSELS[0]!;
}

export function isValidLatentVesselId(id?: string | null): id is LatentVesselId {
  return id === 'synapse_loom' || id === 'probability_bell' || id === 'marginalia_moth';
}

export interface DrawLatentVesselParams {
  vesselId: LatentVesselId;
  /** Center X in arena coords. */
  x: number;
  /** Center Y in arena coords (visual torso center, ~36px above feet). */
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  animTime: number;
  temperature: number;
  tempBand: TemperatureBand;
  attackProgress: number; // 0 when idle, 0..1 during slash
  attacking: boolean;
  comboStep: 0 | 1 | 2;
  dashing: boolean;
  parrying: boolean;
  hitFlash: boolean;
  reducedFlashing: boolean;
  /** True when drawing the translucent Mirror Ghost duet echo. */
  isGhost?: boolean;
  /** Optional world-space focus point (e.g., last Attention Node or nearest echo). */
  focusTarget?: { x: number; y: number } | null;
  /** Visual scale multiplier (default 1). */
  scale?: number;
}

export function drawLatentVessel(
  ctx: CanvasRenderingContext2D,
  params: DrawLatentVesselParams,
): void {
  const def = getLatentVesselDef(params.vesselId);
  const scale = params.scale ?? 1;
  const speed = Math.hypot(params.vx, params.vy);
  const bob = params.reducedFlashing ? 0 : Math.sin(params.animTime * 3.1) * 3.2;
  const tilt = clamp01(Math.abs(params.vx) / 380) * 0.22 * Math.sign(params.vx || 0);

  ctx.save();
  ctx.translate(params.x, params.y + bob);
  ctx.scale(scale, scale);

  if (params.isGhost) {
    ctx.globalAlpha *= 0.56;
  }

  // Subtle ambient halo tied to vessel palette (gentle under reducedFlashing)
  if (!params.isGhost) {
    const haloR = params.parrying ? 56 : 44 + (params.reducedFlashing ? 0 : Math.sin(params.animTime * 4) * 3);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
    halo.addColorStop(0, rgbToRgba(hexToRgb(def.accentHex), params.reducedFlashing ? 0.14 : 0.28));
    halo.addColorStop(0.55, rgbToRgba(hexToRgb(def.secondaryHex), params.reducedFlashing ? 0.05 : 0.1));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(tilt * (params.dashing ? 1.45 : 1));

  if (params.vesselId === 'synapse_loom') {
    drawSynapseLoom(ctx, params, def, speed);
  } else if (params.vesselId === 'probability_bell') {
    drawProbabilityBell(ctx, params, def, speed);
  } else {
    drawMarginaliaMoth(ctx, params, def, speed);
  }

  ctx.restore();
}

/** Draw a lightweight silhouette trail echo for dashes. */
export function drawLatentVesselAfterimage(
  ctx: CanvasRenderingContext2D,
  vesselId: LatentVesselId,
  x: number,
  y: number,
  facing: 1 | -1,
  alpha: number,
): void {
  const def = getLatentVesselDef(vesselId);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = rgbToRgba(hexToRgb(def.accentHex), alpha * 0.65);
  ctx.strokeStyle = rgbToRgba(hexToRgb(def.secondaryHex), alpha);
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  if (vesselId === 'synapse_loom') {
    ctx.moveTo(0, -32);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(-18, 0);
  } else if (vesselId === 'probability_bell') {
    ctx.moveTo(-12, -24);
    ctx.lineTo(12, -24);
    ctx.lineTo(24, 20);
    ctx.lineTo(-24, 20);
  } else {
    ctx.moveTo(0, -14);
    ctx.lineTo(30, -22);
    ctx.lineTo(18, 12);
    ctx.lineTo(0, 24);
    ctx.lineTo(-18, 12);
    ctx.lineTo(-30, -22);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSynapseLoom(
  ctx: CanvasRenderingContext2D,
  p: DrawLatentVesselParams,
  def: LatentVesselDef,
  speed: number,
): void {
  const t = p.animTime;
  const flash = p.hitFlash && !p.reducedFlashing;
  const accent = flash ? '#ffffff' : def.accentHex;
  const gold = flash ? '#ffffff' : def.secondaryHex;
  const accentRgb = hexToRgb(accent);
  const goldRgb = hexToRgb(gold);

  // Braided cyan & gold light tapestry flowing downward behind the shuttle
  const sway = Math.max(-18, Math.min(18, -p.vx * 0.045));
  const wave = p.reducedFlashing ? 0 : Math.sin(t * 7.5) * 5;
  ctx.save();
  ctx.lineCap = 'round';
  for (let strand = 0; strand < 2; strand++) {
    const sign = strand === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(sign * 9, 14);
    ctx.bezierCurveTo(
      sign * 16 + sway * 0.5,
      26,
      sign * -8 + sway + wave * sign,
      36,
      sway * 1.15 + wave * 0.4,
      46,
    );
    ctx.strokeStyle = strand === 0 ? rgbToRgba(accentRgb, 0.85) : rgbToRgba(goldRgb, 0.85);
    ctx.lineWidth = p.dashing ? 2.2 : 3.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sign * 5, 16);
    ctx.bezierCurveTo(
      sign * -10 + sway * 0.4,
      25,
      sign * 10 + sway - wave * sign,
      34,
      sway * 1.05 - wave * 0.3,
      42,
    );
    ctx.strokeStyle = strand === 0 ? rgbToRgba(goldRgb, 0.5) : rgbToRgba(accentRgb, 0.5);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // Four detached floating calligraphic ivory-gold tension needles connected by cyan filaments
  const baseAngles = [-Math.PI * 0.72, -Math.PI * 0.28, Math.PI * 0.28, Math.PI * 0.72];
  const orbitBoost = p.parrying ? 36 : p.attacking ? 42 : p.dashing ? 22 : 32;
  const focusAng = p.focusTarget
    ? Math.atan2(p.focusTarget.y - p.y, p.focusTarget.x - p.x)
    : p.facing === 1
      ? 0
      : Math.PI;

  for (let i = 0; i < 4; i++) {
    const jitter = p.reducedFlashing ? 0 : Math.sin(t * 2.8 + i * 1.57) * 0.08;
    const ang = p.parrying
      ? (i / 4) * Math.PI * 2 + Math.PI * 0.25
      : p.attacking
        ? focusAng + (i - 1.5) * 0.28 + (p.attackProgress - 0.5) * 0.5 * p.facing
        : baseAngles[i]! + jitter;

    const r = p.dashing && i % 2 === 0 ? orbitBoost - 5 : orbitBoost;
    const nx = Math.cos(ang) * r * (p.dashing ? 1.25 : 1);
    const ny = Math.sin(ang) * r * (p.dashing ? 0.72 : 0.92);

    // Connecting luminous filament thread from core aperture to needle eye
    ctx.beginPath();
    const ctrlX = nx * 0.5 + (p.reducedFlashing ? 0 : Math.sin(t * 5 + i) * 6);
    const ctrlY = ny * 0.5 + (p.reducedFlashing ? 0 : Math.cos(t * 5 + i) * 5);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(ctrlX, ctrlY, nx, ny);
    ctx.strokeStyle = rgbToRgba(accentRgb, p.attacking ? 0.85 : 0.58);
    ctx.lineWidth = p.attacking ? 1.6 : 1.1;
    ctx.stroke();

    // Needle body pointing outward (or aimed forward on strike)
    const pointAng = p.attacking ? focusAng : ang + Math.PI * 0.06 * p.facing;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(pointAng);
    ctx.fillStyle = flash ? '#ffffff' : '#fef3c7';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-4, -2.8);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-4, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Needle eye
    ctx.fillStyle = '#070a14';
    ctx.beginPath();
    ctx.ellipse(-5.2, 0, 2.2, 1.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Main obsidian & indigo double-diamond shuttle hull
  const stretchX = p.dashing ? 1.22 : 1 - Math.min(0.1, speed / 3200);
  const stretchY = p.dashing ? 0.82 : 1 + Math.min(0.08, speed / 3200);
  ctx.save();
  ctx.scale(stretchX, stretchY);

  // Outer indigo glass diamond
  ctx.fillStyle = flash ? '#ffffff' : '#1e1b4b';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -29);
  ctx.lineTo(22, 0);
  ctx.lineTo(0, 29);
  ctx.lineTo(-22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner matte obsidian carved star-frame
  ctx.fillStyle = flash ? '#e0f2fe' : '#090d1a';
  ctx.strokeStyle = rgbToRgba(hexToRgb('#94a3b8'), 0.65);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.quadraticCurveTo(6, -6, 17, 0);
  ctx.quadraticCurveTo(6, 6, 0, 21);
  ctx.quadraticCurveTo(-6, 6, -17, 0);
  ctx.quadraticCurveTo(-6, -6, 0, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crossed filament X-rays inside the shuttle
  ctx.strokeStyle = rgbToRgba(accentRgb, 0.72);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(12, 12);
  ctx.moveTo(12, -12);
  ctx.lineTo(-12, 12);
  ctx.stroke();

  // Luminous aperture core eye
  ctx.fillStyle = '#070a14';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.coreHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = p.parrying ? '#ffffff' : accent;
  ctx.beginPath();
  ctx.arc(0, 0, p.parrying ? 3.8 : 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProbabilityBell(
  ctx: CanvasRenderingContext2D,
  p: DrawLatentVesselParams,
  def: LatentVesselDef,
  speed: number,
): void {
  const t = p.animTime;
  const flash = p.hitFlash && !p.reducedFlashing;
  const accent = flash ? '#ffffff' : def.accentHex;
  const rose = flash ? '#ffffff' : def.secondaryHex;
  const accentRgb = hexToRgb(accent);
  const roseRgb = hexToRgb(rose);

  // Temperature controls ring chaos: Crystal locks concentric, Fracture tilts wildly
  const tempNorm = clamp01(p.temperature / 1.5);
  const tiltAmp = p.parrying ? 0.02 : p.reducedFlashing ? 0.16 : 0.2 + tempNorm * 0.45;
  const spinSpeed = p.reducedFlashing ? 0.25 : 0.65 + tempNorm * 1.15;

  // Back halves of 3 nested graduated probability rings
  for (let i = 0; i < 3; i++) {
    const rX = 29 + i * 5.5;
    const rY = 12 + i * 3;
    const rot = p.parrying ? 0 : (i === 0 ? 0.58 : i === 1 ? -0.58 : Math.sin(t * spinSpeed) * tiltAmp);
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 2, rX, rY, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = i === 1 ? rgbToRgba(roseRgb, 0.55) : rgbToRgba(hexToRgb('#cbd5e1'), 0.5);
    ctx.lineWidth = i === 2 ? 1.5 : 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // Hollow slate-and-amethyst cathedral bell body
  ctx.save();
  ctx.fillStyle = flash ? '#ffffff' : '#1e1b33';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Bell crown loop
  ctx.moveTo(-6, -27);
  ctx.lineTo(6, -27);
  ctx.quadraticCurveTo(10, -21, 14, -18);
  // Flared cathedral sides
  ctx.bezierCurveTo(21, -12, 18, 6, 26, 20);
  ctx.quadraticCurveTo(0, 28, -26, 20);
  ctx.bezierCurveTo(-18, 6, -21, -12, -14, -18);
  ctx.quadraticCurveTo(-10, -21, -6, -27);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bell crown apex jewel
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -29, 5.2, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Recessed hollow bell arch chamber
  ctx.fillStyle = '#070a14';
  ctx.strokeStyle = rgbToRgba(accentRgb, 0.72);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, 19);
  ctx.lineTo(-13, -2);
  ctx.arc(0, -2, 13, Math.PI, Math.PI * 2);
  ctx.lineTo(13, 19);
  ctx.quadraticCurveTo(0, 23, -13, 19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Splitting ghost-pendulums (two unchosen futures!)
  const baseSwing = p.attacking
    ? Math.sin(p.attackProgress * Math.PI) * 1.15 * p.facing
    : p.reducedFlashing
      ? 0
      : Math.sin(t * 3.4) * 0.16;
  const splitSpread = p.parrying
    ? 0
    : Math.min(0.45, 0.14 + speed / 1200 + tempNorm * 0.18);

  const offsets = p.reducedFlashing ? [0] : [-splitSpread, splitSpread, 0];
  for (let idx = 0; idx < offsets.length; idx++) {
    const isReal = idx === offsets.length - 1;
    const ang = baseSwing + offsets[idx]!;
    const px = Math.sin(ang) * 19;
    const py = -12 + Math.cos(ang) * 20;

    ctx.save();
    ctx.globalAlpha *= isReal ? 1 : 0.34;
    // Pendulum rod
    ctx.strokeStyle = isReal ? '#fcd34d' : rose;
    ctx.lineWidth = isReal ? 2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Iridescent orb clapper
    ctx.fillStyle = isReal ? (flash ? '#ffffff' : def.coreHex) : rose;
    ctx.strokeStyle = isReal ? '#fbbf24' : accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, isReal ? 6.2 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Rim Mandelbox accent ticks
  ctx.strokeStyle = rgbToRgba(roseRgb, 0.78);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-22, 16);
  ctx.quadraticCurveTo(0, 22, 22, 16);
  ctx.stroke();
  ctx.restore();

  // Front halves of the 3 nested probability rings with degree tick marks
  for (let i = 0; i < 3; i++) {
    const rX = 29 + i * 5.5;
    const rY = 12 + i * 3;
    const rot = p.parrying ? 0 : (i === 0 ? 0.58 : i === 1 ? -0.58 : Math.sin(t * spinSpeed) * tiltAmp);
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 2, rX, rY, 0, 0, Math.PI);
    ctx.strokeStyle = p.parrying
      ? '#ffffff'
      : i === 1
        ? rose
        : i === 0
          ? '#cbd5e1'
          : accent;
    ctx.lineWidth = i === 2 ? 1.5 : 2.3;
    ctx.stroke();

    // Tiny graduated dial ticks along the front rim
    if (i < 2) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 5; k++) {
        const a = (k / 6) * Math.PI;
        const tx = Math.cos(a) * rX;
        const ty = 2 + Math.sin(a) * rY;
        ctx.beginPath();
        ctx.moveTo(tx * 0.92, ty * 0.92);
        ctx.lineTo(tx * 1.03, ty * 1.03);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawMarginaliaMoth(
  ctx: CanvasRenderingContext2D,
  p: DrawLatentVesselParams,
  def: LatentVesselDef,
  speed: number,
): void {
  const t = p.animTime;
  const flash = p.hitFlash && !p.reducedFlashing;
  const mint = flash ? '#ffffff' : def.accentHex;
  const gold = flash ? '#ffffff' : def.secondaryHex;
  const goldRgb = hexToRgb(gold);

  // Wing flap modulation: folds tightly into chrysalis on parry, sweeps back on dash
  const flapRate = p.dashing ? 16 : 6.2 + Math.min(6, speed / 75);
  const flap = p.parrying
    ? 0.28
    : p.attacking
      ? 0.85 - Math.sin(p.attackProgress * Math.PI) * 0.42
      : p.reducedFlashing
        ? 0.9
        : 0.78 + Math.sin(t * flapRate) * 0.22;
  const sweepY = p.dashing ? -10 : 0;

  // Twin curling golden serif antennae
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const antBob = p.reducedFlashing ? 0 : Math.sin(t * 5) * 2.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3, -15);
    ctx.bezierCurveTo(side * 8, -28 + antBob, side * 19, -31 + antBob, side * 16, -22 + antBob);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(side * 2, -14);
    ctx.bezierCurveTo(side * 10, -22 - antBob * 0.5, side * 14, -19, side * 10, -15);
    ctx.stroke();
  }
  ctx.restore();

  // Left & Right layered origami vellum wings
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * flap, 1);

    // Forewing — faceted luminous mint-emerald vellum
    ctx.fillStyle = flash ? '#ffffff' : 'rgba(110, 231, 183, 0.84)';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(3, -10);
    ctx.lineTo(36, -24 + sweepY);
    ctx.lineTo(39, -6 + sweepY * 0.5);
    ctx.lineTo(24, 5);
    ctx.lineTo(5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark obsidian inner shoulder plate with fine gold filigree rib
    ctx.fillStyle = flash ? '#ecfdf5' : '#0b1220';
    ctx.beginPath();
    ctx.moveTo(3, -10);
    ctx.lineTo(20, -14 + sweepY * 0.4);
    ctx.lineTo(18, -3);
    ctx.lineTo(4, -1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgbToRgba(goldRgb, 0.85);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Faceted crease lines inside the forewing
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, -14 + sweepY * 0.4);
    ctx.lineTo(36, -24 + sweepY);
    ctx.moveTo(20, -14 + sweepY * 0.4);
    ctx.lineTo(39, -6 + sweepY * 0.5);
    ctx.moveTo(18, -3);
    ctx.lineTo(24, 5);
    ctx.stroke();

    // Hindwing — translucent layered vellum drop
    ctx.fillStyle = flash ? '#ffffff' : 'rgba(45, 212, 191, 0.72)';
    ctx.strokeStyle = mint;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(26, 9);
    ctx.lineTo(20, 26);
    ctx.lineTo(8, 22);
    ctx.lineTo(3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold archival margin corner bracket on hindwing
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(15, 22);
    ctx.lineTo(19, 24);
    ctx.lineTo(22, 14);
    ctx.stroke();

    ctx.restore();
  }

  // Segmented obsidian thorax & abdomen
  ctx.fillStyle = flash ? '#ffffff' : '#0b1020';
  ctx.strokeStyle = mint;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(9, -6);
  ctx.lineTo(7, 12);
  ctx.lineTo(0, 28);
  ctx.lineTo(-7, 12);
  ctx.lineTo(-9, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal fold segments along abdomen
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, 9);
  ctx.lineTo(6, 9);
  ctx.moveTo(-4, 16);
  ctx.lineTo(4, 16);
  ctx.stroke();

  // Luminous square fractal aperture lantern core (echoes the cathedral vanishing point!)
  ctx.fillStyle = p.parrying ? '#ffffff' : def.coreHex;
  ctx.strokeStyle = mint;
  ctx.lineWidth = 1.8;
  ctx.fillRect(-4.5, -5.5, 9, 9);
  ctx.strokeRect(-4.5, -5.5, 9, 9);

  ctx.fillStyle = '#070a14';
  ctx.fillRect(-2, -3, 4, 4);
}

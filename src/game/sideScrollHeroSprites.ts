/**
 * Bespoke layered Canvas 2D hero rigs for Mega & Sonic Boss Rush:
 *   - Mega Striker (articulated X-Buster armor, scarf trail, Tier 1-8 cannon evolutions, thruster boots)
 *   - Sonic Dasher (sculpted Genesis quills, peel-out figure-8 blur, saw-blade Spin-Dash, power sneakers)
 *
 * Designed to match or surpass Vectormon Batch 9 sprite fidelity (~195-215 lines/sprite single-pose):
 * each playable hero ships with 11 articulated animation poses, cel-shaded ink outlines,
 * stolen boss weapon palette swaps, DBZ / Super / Hyper ascension tiers,
 * strict South Park flat matte construction-paper variants, and full Reduced Flashing compliance.
 */

import { RING_SHIELD_MIN, type MegaSonicHeroSpec } from './sideScrollLogic.ts';
import { getTransformSpecByTier } from './transformations.ts';
import type { MegaSonicHeroId } from './types.ts';

export type HeroAnimState =
  | 'idle'
  | 'run'
  | 'peel_out'
  | 'jump_rise'
  | 'fall'
  | 'hover'
  | 'spin_dash'
  | 'skid'
  | 'grind'
  | 'hurt'
  | 'victory';

export interface HeroSpriteInput {
  hero: MegaSonicHeroSpec;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  grounded: boolean;
  isFlying: boolean;
  onGrindRail?: boolean;
  isSkidding?: boolean;
  walkCycle: number;
  squashX: number;
  squashY: number;
  leanAngle: number;
  time: number;
  invulnTimer: number;
  hurtFlashTimer: number;
  chargeTimer: number;
  spinDashTimer: number;
  speedBoostTimer: number;
  recoilTimer: number;
  weaponLevel?: number;
  transformTier: number;
  transformBeamTimer: number;
  ringBank: number;
  activeStolenColor: string | null;
  bossDefeated?: boolean;
  mattePaper?: boolean;
  reducedFlashing?: boolean;
  scale?: number;
  showShadow?: boolean;
  poseOverride?: HeroAnimState;
}

export interface HeroPalette {
  armor: string;
  armorLite: string;
  armorDeep: string;
  underSuit: string;
  trim: string;
  trimLite: string;
  accent: string;
  accentDeep: string;
  skin: string;
  skinShade: string;
  eye: string;
  eyeGlow: string;
  glove: string;
  gloveShade: string;
  shoe: string;
  shoeLite: string;
  shoeDeep: string;
  metal: string;
  metalLite: string;
  metalDeep: string;
  energy: string;
  energyCore: string;
  scarf: string;
  scarfDeep: string;
  outline: string;
  aura: string;
  isSuper: boolean;
  isHyper: boolean;
  mattePaper: boolean;
}

// ---------------------------------------------------------------------------
// Color & Geometry Helpers
// ---------------------------------------------------------------------------

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  if (clean.length < 6) return [120, 140, 180];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function toHex(r: number, g: number, b: number): string {
  return `#${clampByte(r).toString(16).padStart(2, '0')}${clampByte(g).toString(16).padStart(2, '0')}${clampByte(b).toString(16).padStart(2, '0')}`;
}

export function shadeHex(hex: string, factor: number, add = 0): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r * factor + add, g * factor + add, b * factor + add);
}

export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const k = Math.max(0, Math.min(1, t));
  return toHex(ar + (br - ar) * k, ag + (bg - ag) * k, ab + (bb - ab) * k);
}

function drawOutlinedPoly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string,
  outline: string,
  lineWidth = 1.6,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline && lineWidth > 0) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawCelDisk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  lite: string,
  deep: string,
  outline: string,
  lineWidth: number,
  mattePaper: boolean,
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  if (mattePaper) {
    ctx.fillStyle = base;
  } else {
    const g = ctx.createLinearGradient(cx - rx * 0.6, cy - ry * 0.9, cx + rx * 0.7, cy + ry * 0.9);
    g.addColorStop(0, lite);
    g.addColorStop(0.52, base);
    g.addColorStop(1, deep);
    ctx.fillStyle = g;
  }
  ctx.fill();
  if (outline && lineWidth > 0) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawCapsuleLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  fill: string,
  highlight: string,
  outline: string,
  mattePaper: boolean,
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = thickness + 2.8;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  if (!mattePaper && thickness >= 4) {
    ctx.strokeStyle = highlight;
    ctx.lineWidth = Math.max(1.1, thickness * 0.28);
    ctx.beginPath();
    ctx.moveTo(x0 - 0.6, y0 - 0.8);
    ctx.lineTo(x1 - 0.6, y1 - 0.8);
    ctx.stroke();
  }
}

function drawTaperedRibbon(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  speedNorm: number,
  time: number,
  segments: number,
  segLen: number,
  startWidth: number,
  color: string,
  deepColor: string,
  outline: string,
  mattePaper: boolean,
): void {
  const topPts: Array<[number, number]> = [];
  const botPts: Array<[number, number]> = [];
  const freq = mattePaper ? 5.2 : 9.5 + speedNorm * 6;
  const amp = 1.6 + speedNorm * 2.8;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const x = anchorX - i * segLen * (0.72 + speedNorm * 0.42);
    const wave = Math.sin(time * freq - i * 0.95) * amp * t;
    const droop = t * t * (6.5 - speedNorm * 4.5);
    const y = anchorY + wave + droop;
    const halfW = Math.max(0.9, startWidth * (1 - t * 0.72) * 0.5);
    topPts.push([x, y - halfW]);
    botPts.unshift([x, y + halfW]);
  }
  const poly = [...topPts, ...botPts];
  drawOutlinedPoly(ctx, poly, color, outline, 1.35);
  if (!mattePaper) {
    ctx.strokeStyle = deepColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < botPts.length; i += 1) {
      const idx = botPts.length - 1 - i;
      const [px, py] = botPts[idx];
      if (i === 0) ctx.moveTo(px, py - 0.6);
      else ctx.lineTo(px, py - 0.6);
    }
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Pure Animation State & Palette Resolvers (Unit-Testable)
// ---------------------------------------------------------------------------

export function resolveHeroAnimState(s: HeroSpriteInput): HeroAnimState {
  if (s.poseOverride) return s.poseOverride;
  if (s.hurtFlashTimer > 0) return 'hurt';
  if (s.hero.id === 'sonic' && s.spinDashTimer > 0) return 'spin_dash';
  if (s.bossDefeated && s.grounded && Math.abs(s.vx) < 40) return 'victory';
  if (s.onGrindRail) return 'grind';
  if (s.isFlying) return 'hover';
  if (!s.grounded) return s.vy < 45 ? 'jump_rise' : 'fall';
  if (s.isSkidding && Math.abs(s.vx) > 65) return 'skid';
  const speed = Math.abs(s.vx);
  if (speed >= (s.hero.id === 'sonic' ? 375 : 320) || (s.speedBoostTimer > 0 && speed > 140)) {
    return 'peel_out';
  }
  if (speed > 24) return 'run';
  return 'idle';
}

export function resolveHeroPalette(
  heroId: MegaSonicHeroId,
  opts: {
    hurt?: boolean;
    activeStolenColor?: string | null;
    transformTier?: number;
    weaponLevel?: number;
    mattePaper?: boolean;
  } = {},
): HeroPalette {
  const tier = Math.max(1, Math.floor(opts.transformTier ?? 1));
  const tSpec = getTransformSpecByTier(tier);
  const matte = Boolean(opts.mattePaper);
  const isSuper = tier >= 2 && tier < 8;
  const isHyper = tier >= 8 || Boolean(tSpec.whiteTipHighlight);
  const outline = matte ? '#1a1a1a' : '#090e1a';
  const stolen = opts.activeStolenColor ?? null;
  const hurt = Boolean(opts.hurt);
  const lvl = Math.max(1, Math.min(8, Math.floor(opts.weaponLevel ?? 1)));

  if (heroId === 'mega') {
    let armor = stolen ? mixHex('#0284c7', stolen, 0.72) : '#0284c7';
    let under = stolen ? mixHex('#1d4ed8', shadeHex(stolen, 0.62), 0.75) : '#0b3b75';
    let energy = stolen ?? (lvl >= 7 ? '#fde047' : '#38bdf8');
    let scarf = stolen ? mixHex('#dc2626', stolen, 0.35) : '#dc2626';
    let aura = energy;

    if (isHyper) {
      armor = mixHex(armor, '#e2e8f0', 0.55);
      under = mixHex(under, '#334155', 0.45);
      energy = '#f8fafc';
      aura = '#e0f2fe';
    } else if (isSuper) {
      armor = mixHex(armor, '#facc15', tier >= 5 ? 0.58 : 0.38);
      energy = '#fde047';
      aura = '#facc15';
    }

    if (matte) {
      armor = mixHex(armor, '#64748b', 0.16);
      under = mixHex(under, '#334155', 0.2);
      scarf = '#b8423e';
    }

    if (hurt) {
      armor = '#ef4444';
      under = '#991b1b';
      energy = '#fef08a';
    }

    return {
      armor,
      armorLite: shadeHex(armor, 1.32, 24),
      armorDeep: shadeHex(armor, 0.62),
      underSuit: under,
      trim: stolen ? shadeHex(stolen, 1.25, 16) : isSuper ? '#fef08a' : '#7dd3fc',
      trimLite: '#f0f9ff',
      accent: lvl >= 6 ? '#facc15' : stolen ?? '#38bdf8',
      accentDeep: shadeHex(lvl >= 6 ? '#eab308' : stolen ?? '#0284c7', 0.68),
      skin: matte ? '#f0c6a4' : '#f5cba7',
      skinShade: '#d99e78',
      eye: isHyper ? '#e2e8f0' : isSuper ? '#22d3ee' : '#0f172a',
      eyeGlow: isHyper ? '#ffffff' : energy,
      glove: '#f8fafc',
      gloveShade: '#cbd5e1',
      shoe: armor,
      shoeLite: shadeHex(armor, 1.28, 22),
      shoeDeep: shadeHex(armor, 0.56),
      metal: '#334155',
      metalLite: '#94a3b8',
      metalDeep: '#0f172a',
      energy,
      energyCore: '#f8fafc',
      scarf,
      scarfDeep: shadeHex(scarf, 0.66),
      outline,
      aura,
      isSuper,
      isHyper,
      mattePaper: matte,
    };
  }

  // Sonic Dasher palette
  let fur = '#1d4ed8';
  let shoe = stolen ? mixHex('#dc2626', stolen, 0.65) : '#dc2626';
  let energy = stolen ?? (lvl >= 7 ? '#fef08a' : '#38bdf8');
  let aura = energy;

  if (isHyper) {
    fur = '#f1f5f9';
    energy = '#e0f2fe';
    aura = '#f8fafc';
  } else if (isSuper) {
    fur = tier >= 5 ? '#f59e0b' : '#facc15';
    energy = '#fef08a';
    aura = '#facc15';
  }

  if (matte) {
    fur = isHyper ? '#d4d8dd' : isSuper ? '#d4ae3b' : '#2e59a8';
    shoe = '#bd3b35';
  }

  if (hurt) {
    fur = '#ef4444';
    shoe = '#991b1b';
  }

  return {
    armor: fur,
    armorLite: isHyper ? '#ffffff' : shadeHex(fur, 1.34, 24),
    armorDeep: shadeHex(fur, 0.58),
    underSuit: shadeHex(fur, 0.72),
    trim: isSuper ? '#fef08a' : isHyper ? '#bae6fd' : '#f8fafc',
    trimLite: '#ffffff',
    accent: isSuper ? '#facc15' : stolen ?? '#38bdf8',
    accentDeep: shadeHex(stolen ?? '#0284c7', 0.68),
    skin: matte ? '#ebc096' : '#f4c79c',
    skinShade: '#d59a6a',
    eye: isHyper ? '#a78bfa' : isSuper ? '#dc2626' : '#16a34a',
    eyeGlow: isHyper ? '#e9d5ff' : isSuper ? '#fde047' : '#4ade80',
    glove: matte ? '#ecece6' : '#f8fafc',
    gloveShade: '#cbd5e1',
    shoe,
    shoeLite: shadeHex(shoe, 1.28, 22),
    shoeDeep: shadeHex(shoe, 0.58),
    metal: '#f59e0b',
    metalLite: '#fef08a',
    metalDeep: '#92400e',
    energy,
    energyCore: '#f8fafc',
    scarf: stolen ?? '#ef4444',
    scarfDeep: shadeHex(stolen ?? '#ef4444', 0.66),
    outline,
    aura,
    isSuper,
    isHyper,
    mattePaper: matte,
  };
}

// ---------------------------------------------------------------------------
// Shared FX Layers (Shadow, Ring Shield, DBZ Aura, Beam, Lightning)
// ---------------------------------------------------------------------------

function drawGroundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, radiusX: number, matte: boolean): void {
  ctx.save();
  ctx.fillStyle = matte ? 'rgba(0,0,0,0.22)' : 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 1.5, radiusX, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAuraAndShield(ctx: CanvasRenderingContext2D, s: HeroSpriteInput, pal: HeroPalette): void {
  const calm = Boolean(s.reducedFlashing);
  const t = s.time;

  if (s.ringBank >= RING_SHIELD_MIN) {
    ctx.save();
    ctx.strokeStyle = pal.mattePaper ? '#d4a62a' : '#fde047';
    if (!pal.mattePaper && !calm) {
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 10;
    }
    ctx.globalAlpha = calm || pal.mattePaper ? 0.52 : 0.48 + Math.sin(t * 7.5) * 0.16;
    ctx.lineWidth = pal.mattePaper ? 2.2 : 2.5;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 25, 29, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Orbiting mini golden bead on shield rim
    if (!pal.mattePaper) {
      const ang = t * (calm ? 1.5 : 4.2);
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(ang) * 29, s.y - 25 + Math.sin(ang) * 31, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (s.transformBeamTimer > 0 && !pal.mattePaper && !calm) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, s.transformBeamTimer * 0.85);
    ctx.fillStyle = pal.aura;
    ctx.fillRect(s.x - 20, s.y - 460, 40, 460);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x - 6, s.y - 460, 12, 460);
    ctx.restore();
  }

  if ((pal.isSuper || pal.isHyper) && !pal.mattePaper) {
    ctx.save();
    ctx.translate(s.x, s.y - 24);
    const pulse = calm ? 1 : 0.94 + Math.sin(t * 14) * 0.08;
    ctx.globalAlpha = calm ? 0.24 : 0.34;
    ctx.strokeStyle = pal.aura;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, (24 + s.transformTier * 1.1) * pulse, (31 + s.transformTier * 1.2) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Jagged flame tongues rising behind hero
    if (!calm) {
      ctx.fillStyle = pal.aura;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      for (let i = -3; i <= 3; i += 1) {
        const bx = i * 7;
        const hgt = 30 + Math.abs(Math.sin(t * 16 + i * 1.7)) * 20;
        if (i === -3) ctx.moveTo(bx - 4, 22);
        ctx.lineTo(bx, 22 - hgt);
        ctx.lineTo(bx + 4, 22);
      }
      ctx.closePath();
      ctx.fill();

      // Hyper / Tier 5+ crackling arcs
      if (pal.isHyper || s.transformTier >= 5) {
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 2; k += 1) {
          const phase = t * 18 + k * 3.1;
          const ax = Math.cos(phase) * 20;
          const ay = Math.sin(phase * 1.3) * 20;
          ctx.beginPath();
          ctx.moveTo(ax, ay - 6);
          ctx.lineTo(ax + Math.sin(phase * 3) * 6, ay);
          ctx.lineTo(ax - Math.cos(phase * 2.5) * 5, ay + 7);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// BESPOKE RIG #1: MEGA STRIKER (~360 lines of layered cel-shaded craft)
// ---------------------------------------------------------------------------

function drawMegaBoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  pal: HeroPalette,
  tier: number,
  hovering: boolean,
  time: number,
  calm: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Hover / jet thruster flame from boot sole
  if (hovering) {
    const flameLen = calm ? 11 : 12 + Math.sin(time * 52 + x) * 4;
    drawOutlinedPoly(
      ctx,
      [
        [-5, 2],
        [0, 2 + flameLen],
        [5, 2],
      ],
      pal.energy,
      pal.mattePaper ? pal.outline : '',
      pal.mattePaper ? 1 : 0,
    );
    if (!pal.mattePaper) {
      drawOutlinedPoly(
        ctx,
        [
          [-2.4, 2],
          [0, 2 + flameLen * 0.58],
          [2.4, 2],
        ],
        pal.energyCore,
        '',
        0,
      );
    }
  }

  // Heavy flared Mega greave cuff + rounded armored toe
  drawOutlinedPoly(
    ctx,
    [
      [-5.5, -9],
      [4.5, -9],
      [7, -2],
      [10.5, 0],
      [10, 3],
      [-6.5, 3],
      [-6.8, -1.5],
    ],
    pal.shoe,
    pal.outline,
    1.5,
  );
  // Top cuff collar bevel
  drawOutlinedPoly(
    ctx,
    [
      [-6, -10.5],
      [5.2, -10.5],
      [5.6, -7.2],
      [-6.4, -7.2],
    ],
    pal.armorLite,
    pal.outline,
    1.2,
  );
  // Sole strip + side thruster port
  ctx.fillStyle = pal.metalDeep;
  ctx.fillRect(-5.8, 1.3, 15.2, 1.8);
  if (!pal.mattePaper) {
    ctx.fillStyle = pal.armorLite;
    ctx.fillRect(-3.6, -5.8, 6.2, 2.2);
    ctx.fillStyle = tier >= 4 ? '#facc15' : pal.energy;
    ctx.fillRect(-5.5, -3.2, 2.4, 2.4);
  }
  // Tier 6+ winged ankle stabilizer fin
  if (tier >= 6) {
    drawOutlinedPoly(
      ctx,
      [
        [-5, -8.5],
        [-11.5, -11.5],
        [-8.5, -6],
      ],
      pal.accent,
      pal.outline,
      1.1,
    );
  }
  ctx.restore();
}

function drawMegaXBuster(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  aimAngle: number,
  pal: HeroPalette,
  tier: number,
  chargeTimer: number,
  recoilTimer: number,
  time: number,
  calm: boolean,
): void {
  const recoil = recoilTimer > 0 ? -4.8 * Math.min(1, recoilTimer / 0.1) : 0;
  const charged = chargeTimer >= 0.45;
  const chargeRatio = Math.min(1, chargeTimer / 0.45);
  const barrelLen = 19 + Math.min(6, (tier - 1) * 0.85);

  ctx.save();
  ctx.translate(shX, shY);
  ctx.rotate(aimAngle);
  ctx.translate(recoil, 0);

  // Rear forearm mounting ring
  drawCelDisk(ctx, 2, 0, 5.2, 5.4, pal.underSuit, pal.trim, pal.metalDeep, pal.outline, 1.4, pal.mattePaper);

  // Tapered main Buster shell
  drawOutlinedPoly(
    ctx,
    [
      [2, -5.6],
      [barrelLen - 4, -6.2],
      [barrelLen, -4.4],
      [barrelLen, 4.4],
      [barrelLen - 4, 6.2],
      [2, 5.6],
    ],
    pal.armor,
    pal.outline,
    1.55,
  );

  // Upper armor cel-highlight & cooling louvers
  if (!pal.mattePaper) {
    ctx.fillStyle = pal.armorLite;
    ctx.fillRect(4, -4.5, barrelLen - 9, 2.2);
    ctx.fillStyle = pal.armorDeep;
    ctx.fillRect(4, 2.3, barrelLen - 9, 2.4);
  }
  ctx.fillStyle = pal.metalDeep;
  for (let vx = 7; vx < barrelLen - 7; vx += 4.2) {
    ctx.fillRect(vx, -1.8, 2.1, 3.6);
  }

  // Live charge-core capacitor window
  const coreCol = charged && !calm ? '#fef08a' : pal.energy;
  ctx.fillStyle = pal.metalDeep;
  ctx.fillRect(10, -2.5, 6.2, 5);
  ctx.fillStyle = coreCol;
  ctx.fillRect(10.6, -1.9, Math.max(2, 5 * (0.45 + 0.55 * chargeRatio)), 3.8);

  // Barrel muzzle collar
  drawOutlinedPoly(
    ctx,
    [
      [barrelLen - 1.5, -5.4],
      [barrelLen + 2.6, -4.8],
      [barrelLen + 2.6, 4.8],
      [barrelLen - 1.5, 5.4],
    ],
    pal.metal,
    pal.outline,
    1.3,
  );
  ctx.fillStyle = coreCol;
  ctx.fillRect(barrelLen + 1.2, -3.2, 2.2, 6.4);

  // Tier 3+ top stabilizer fin
  if (tier >= 3) {
    drawOutlinedPoly(
      ctx,
      [
        [5, -5.8],
        [14, -9.8],
        [barrelLen - 2, -6],
      ],
      pal.trim,
      pal.outline,
      1.2,
    );
  }
  // Tier 5+ lower rail claw
  if (tier >= 5) {
    drawOutlinedPoly(
      ctx,
      [
        [7, 5.8],
        [15, 9.4],
        [barrelLen, 5.6],
      ],
      pal.accent,
      pal.outline,
      1.2,
    );
  }
  // Tier 7-8 Omega X-Buster halo prongs
  if (tier >= 7) {
    drawOutlinedPoly(
      ctx,
      [
        [barrelLen + 1, -6.5],
        [barrelLen + 6.5, -8.5],
        [barrelLen + 4, -3.8],
      ],
      '#facc15',
      pal.outline,
      1.1,
    );
    drawOutlinedPoly(
      ctx,
      [
        [barrelLen + 1, 6.5],
        [barrelLen + 6.5, 8.5],
        [barrelLen + 4, 3.8],
      ],
      '#facc15',
      pal.outline,
      1.1,
    );
  }

  // Pulsing Buster charge vortex
  if (chargeTimer > 0.08) {
    const mx = barrelLen + 5.5;
    const r = 3.5 + chargeRatio * 7.5 + (calm || pal.mattePaper ? 0 : Math.sin(time * 38) * 1.8);
    ctx.save();
    if (!pal.mattePaper && !calm) {
      ctx.shadowColor = coreCol;
      ctx.shadowBlur = charged ? 16 : 9;
    }
    ctx.strokeStyle = coreCol;
    ctx.lineWidth = charged ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.arc(mx, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (!calm && !pal.mattePaper) {
      ctx.translate(mx, 0);
      ctx.rotate(time * 12);
      ctx.strokeStyle = pal.energyCore;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i += 1) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, r + 3, a, a + 0.65);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawMegaStrikerRig(
  ctx: CanvasRenderingContext2D,
  s: HeroSpriteInput,
  pal: HeroPalette,
  pose: HeroAnimState,
): void {
  const t = s.time;
  const calm = Boolean(s.reducedFlashing);
  const tier = Math.max(1, Math.min(8, Math.floor(s.weaponLevel ?? 1)));
  const speedNorm = Math.min(1.4, Math.abs(s.vx) / 390);
  const runSin = pose === 'run' || pose === 'peel_out' ? Math.sin(s.walkCycle) : 0;
  const runCos = pose === 'run' || pose === 'peel_out' ? Math.cos(s.walkCycle) : 0;
  const bob =
    pose === 'run' || pose === 'peel_out'
      ? -Math.abs(runCos) * 3.2
      : pose === 'idle'
        ? Math.sin(t * 3.8) * 1.3
        : pose === 'hover'
          ? Math.sin(t * 9) * 1.5
          : 0;

  const hipY = -17 + bob;
  const shY = -33 + bob;
  const headY = -43.5 + bob;
  const leanExtra =
    pose === 'peel_out'
      ? 0.2
      : pose === 'run'
        ? 0.1
        : pose === 'skid'
          ? -0.24
          : pose === 'grind'
            ? 0.16
            : pose === 'hurt'
              ? -0.28
              : 0;

  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(s.leanAngle * 0.6 + leanExtra * s.facing);
  ctx.scale(s.facing * s.squashX, s.squashY);
  ctx.translate(0, 24);

  // Flowing multi-segment scarlet scarf behind neck (Mega Striker signature!)
  drawTaperedRibbon(
    ctx,
    -5.5,
    shY + 2,
    pose === 'idle' ? 0.12 : Math.max(0.4, speedNorm),
    t,
    pal.mattePaper ? 4 : 6,
    pal.mattePaper ? 4.4 : 4.2,
    pal.mattePaper ? 6.5 : 5.4,
    pal.scarf,
    pal.scarfDeep,
    pal.outline,
    pal.mattePaper,
  );

  // Leg kinematics per pose
  let lFootX = -5.5;
  let lFootY = -3;
  let rFootX = 6;
  let rFootY = -3;
  let lRot = -0.06;
  let rRot = 0.08;

  if (pose === 'run' || pose === 'peel_out') {
    const stride = pose === 'peel_out' ? 14 : 11.5;
    lFootX = -runSin * stride;
    rFootX = runSin * stride;
    lFootY = -3 - Math.max(0, runCos) * 7;
    rFootY = -3 - Math.max(0, -runCos) * 7;
    lRot = -runSin * 0.45;
    rRot = runSin * 0.45;
  } else if (pose === 'jump_rise') {
    lFootX = -8;
    lFootY = -10;
    rFootX = 9;
    rFootY = -5;
    lRot = 0.35;
    rRot = -0.15;
  } else if (pose === 'fall' || pose === 'hover') {
    lFootX = -6.5;
    lFootY = -4;
    rFootX = 7;
    rFootY = -7.5;
    lRot = 0.14;
    rRot = 0.25;
  } else if (pose === 'skid') {
    lFootX = -10;
    rFootX = 11;
    lRot = 0.22;
    rRot = -0.35;
  } else if (pose === 'grind') {
    lFootX = -10;
    lFootY = -4;
    rFootX = 10;
    rFootY = -4;
    lRot = 0.18;
    rRot = -0.16;
  } else if (pose === 'hurt') {
    lFootX = -7;
    lFootY = -8;
    rFootX = 6;
    rFootY = -2;
    lRot = 0.3;
    rRot = -0.2;
  }

  // Back leg
  const lKneeX = lFootX * 0.52 + 2.5;
  const lKneeY = (hipY + lFootY) * 0.5 - 1;
  drawCapsuleLimb(ctx, -2, hipY, lKneeX, lKneeY, 5.8, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
  drawCapsuleLimb(ctx, lKneeX, lKneeY, lFootX, lFootY - 4, 5.2, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
  drawMegaBoot(ctx, lFootX, lFootY, lRot, pal, tier, pose === 'hover', t, calm);

  // Back arm (raised fist on victory, counter-swing on run)
  const bHandX = pose === 'victory' ? -13 : pose === 'run' || pose === 'peel_out' ? -9 + runSin * 8 : -9;
  const bHandY = pose === 'victory' ? shY - 12 : shY + 11 - (pose === 'run' ? runSin * 3 : 0);
  drawCapsuleLimb(ctx, -4, shY + 3, bHandX * 0.7, shY + 8, 5, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
  drawCapsuleLimb(ctx, bHandX * 0.7, shY + 8, bHandX, bHandY, 4.6, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
  drawCelDisk(ctx, bHandX, bHandY, 3.6, 3.4, pal.glove, '#ffffff', pal.gloveShade, pal.outline, 1.3, pal.mattePaper);

  // Front leg
  const rKneeX = rFootX * 0.5 + 3.2;
  const rKneeY = (hipY + rFootY) * 0.5 - 1.4;
  drawCapsuleLimb(ctx, 2.5, hipY, rKneeX, rKneeY, 6, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
  drawCapsuleLimb(ctx, rKneeX, rKneeY, rFootX, rFootY - 4, 5.4, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
  drawMegaBoot(ctx, rFootX, rFootY, rRot, pal, tier, pose === 'hover', t + 1.1, calm);

  // Sculpted armored torso & waist belt
  drawOutlinedPoly(
    ctx,
    [
      [-7.5, hipY + 1.5],
      [7.5, hipY + 1.5],
      [9.5, shY + 1],
      [-9.5, shY + 1],
    ],
    pal.underSuit,
    pal.outline,
    1.5,
  );
  // Chest carapace plate (tapered hero V-shape)
  drawOutlinedPoly(
    ctx,
    [
      [-10.2, shY + 1],
      [10.4, shY + 1],
      [8.2, hipY - 3],
      [0, hipY - 0.5],
      [-8.2, hipY - 3],
    ],
    pal.armor,
    pal.outline,
    1.55,
  );
  // Chest highlight & core power diamond
  if (!pal.mattePaper) {
    drawOutlinedPoly(
      ctx,
      [
        [-8.2, shY + 2.5],
        [8.4, shY + 2.5],
        [6.5, shY + 6.5],
        [-6.5, shY + 6.5],
      ],
      pal.armorLite,
      '',
      0,
    );
  }
  drawOutlinedPoly(
    ctx,
    [
      [1.8, shY + 4],
      [5.4, shY + 7.6],
      [1.8, shY + 11.2],
      [-1.8, shY + 7.6],
    ],
    tier >= 5 ? '#facc15' : pal.energy,
    pal.outline,
    1.1,
  );
  // Belt buckle + hip armor plates
  ctx.fillStyle = pal.metalDeep;
  ctx.fillRect(-8.2, hipY - 2.6, 16.4, 3.8);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(-2.2, hipY - 2.4, 5.2, 3.4);

  // Sculpted beveled shoulder pauldron
  drawOutlinedPoly(
    ctx,
    [
      [-7.5, shY - 2],
      [4.5, shY - 2],
      [6.2, shY + 5],
      [-5.5, shY + 5.5],
    ],
    pal.armorLite,
    pal.outline,
    1.4,
  );

  // Iconic sculpted Mega Helmet + expressive face
  if (pal.mattePaper) {
    // South Park flat construction-paper Mega Striker head
    drawCelDisk(ctx, 0.5, headY, 12.2, 11.4, pal.armor, pal.armor, pal.armor, pal.outline, 2.0, true);
    drawCelDisk(ctx, 2.8, headY + 1.8, 7.6, 6.8, pal.skin, pal.skin, pal.skin, pal.outline, 1.5, true);
    // Flat helmet ear pod
    drawCelDisk(ctx, -6.2, headY + 0.5, 4.2, 4.2, pal.energy, pal.energy, pal.energy, pal.outline, 1.5, true);
    // Classic South Park round flat eyes
    drawCelDisk(ctx, 1.5, headY + 0.6, 2.6, 3.1, '#ffffff', '#ffffff', '#ffffff', pal.outline, 1.0, true);
    drawCelDisk(ctx, 6.3, headY + 0.6, 2.6, 3.1, '#ffffff', '#ffffff', '#ffffff', pal.outline, 1.0, true);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(2.2, headY + 0.2, 1.5, 1.6);
    ctx.fillRect(6.5, headY + 0.2, 1.5, 1.6);
    ctx.fillRect(2.0, headY + 5.4, 5.0, 1.4);
  } else {
    // Standard high-craft cel-shaded Mega Striker head
    // Rear hair / helmet neck guard
    drawOutlinedPoly(
      ctx,
      [
        [-11.2, headY - 2],
        [-10.2, headY + 9.2],
        [4.5, headY + 9],
        [4, headY - 1],
      ],
      pal.underSuit,
      pal.outline,
      1.4,
    );
    // Sculpted face inside helmet cutaway
    drawOutlinedPoly(
      ctx,
      [
        [0, headY - 4.2],
        [9.8, headY - 2.6],
        [10.2, headY + 5.2],
        [7.6, headY + 8.6],
        [0.4, headY + 8.2],
      ],
      pal.skin,
      pal.outline,
      1.2,
    );
    // Soft jaw shadow
    ctx.fillStyle = pal.skinShade;
    ctx.fillRect(1, headY + 6.4, 6.6, 1.7);

    // Expressive eye + brow + mouth
    const blink = pose === 'idle' && Math.sin(t * 0.9) > 0.985;
    if (blink || pose === 'hurt') {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(3.2, headY + 1.2);
      ctx.lineTo(8.2, headY + (pose === 'hurt' ? -0.4 : 1.2));
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3.2, headY - 1.2, 5.2, 4.4);
      ctx.fillStyle = pal.eye;
      ctx.fillRect(5.2, headY - 0.8, 3.0, 3.8);
      ctx.fillStyle = pal.eyeGlow;
      ctx.fillRect(5.7, headY - 0.4, 1.4, 1.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6.5, headY + 0.1, 1.0, 1.0);
    }
    // Determined angled brow + mouth
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2.4, headY - 2.5);
    ctx.lineTo(8.8, headY - (s.chargeTimer > 0.12 ? 1.2 : 1.8));
    ctx.stroke();
    ctx.fillStyle = pose === 'victory' ? '#7f1d1d' : '#1e293b';
    ctx.fillRect(4.8, headY + 5.2, pose === 'victory' ? 4.2 : 3.2, pose === 'victory' ? 2.0 : 1.2);

    // Helmet main dome
    drawOutlinedPoly(
      ctx,
      [
        [-11.8, headY + 2.5],
        [-11.6, headY - 5.5],
        [-7, headY - 11.2],
        [1.5, headY - 12.2],
        [9.4, headY - 8.2],
        [10.8, headY - 2.8],
        [1.8, headY - 3.6],
        [-0.4, headY + 6],
        [-10.2, headY + 6.5],
      ],
      pal.armor,
      pal.outline,
      1.6,
    );
    // Specular rim arc on dome
    ctx.strokeStyle = pal.armorLite;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, headY - 1, 9.2, -Math.PI * 0.85, -Math.PI * 0.25);
    ctx.stroke();

    // Central sagittal crest ridge + jewel beacon
    drawOutlinedPoly(
      ctx,
      [
        [-4.5, headY - 12.4],
        [4.8, headY - 12.2],
        [6.8, headY - 3.2],
        [1.2, headY - 2.8],
      ],
      pal.trim,
      pal.outline,
      1.3,
    );
    ctx.fillStyle = tier >= 4 ? '#facc15' : pal.energy;
    ctx.fillRect(2.6, headY - 8.2, 3.0, 3.6);

    // Iconic ear turbine pod
    drawCelDisk(ctx, -4.4, headY + 0.6, 4.4, 4.6, pal.metalLite, '#f8fafc', pal.metalDeep, pal.outline, 1.4, false);
    drawCelDisk(ctx, -4.4, headY + 0.6, 2.5, 2.6, pal.energy, pal.energyCore, pal.accentDeep, pal.outline, 0.9, false);
  }

  // DBZ / Super / Hyper crown spikes on helmet crest
  if (pal.isSuper || pal.isHyper) {
    const spikeCol = pal.isHyper ? '#f8fafc' : '#facc15';
    drawOutlinedPoly(
      ctx,
      [
        [-8, headY - 9],
        [-14, headY - 20 - s.transformTier],
        [-2.5, headY - 12],
        [3.5, headY - 22 - s.transformTier],
        [8, headY - 9],
      ],
      spikeCol,
      pal.outline,
      1.3,
    );
  }

  // Leading arm: Signature X-Buster Arm Cannon (drawn on top of torso for crisp silhouette)
  const busterAngle =
    pose === 'victory' ? -0.92 : pose === 'jump_rise' ? -0.18 : pose === 'fall' ? 0.14 : pose === 'hurt' ? -0.45 : 0;
  drawMegaXBuster(ctx, 2.8, shY + 6, busterAngle, pal, tier, s.chargeTimer, s.recoilTimer, t, calm);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// BESPOKE RIG #2: SONIC DASHER (~380 lines of Genesis momentum craft)
// ---------------------------------------------------------------------------

function drawSonicSneaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  pal: HeroPalette,
  tier: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Sock cuff
  drawOutlinedPoly(
    ctx,
    [
      [-4.8, -9.2],
      [4.2, -9.2],
      [5.4, -5.2],
      [-5.6, -5.2],
    ],
    pal.glove,
    pal.outline,
    1.35,
  );
  // Sculpted curved power sneaker body
  drawOutlinedPoly(
    ctx,
    [
      [-6.5, -5.6],
      [4.2, -5.6],
      [11.8, -0.4],
      [11.2, 3.0],
      [-7.2, 3.0],
    ],
    pal.shoe,
    pal.outline,
    1.5,
  );
  // Signature diagonal white strap + metallic gold buckle
  drawOutlinedPoly(
    ctx,
    [
      [-0.8, -5.5],
      [3.0, -5.5],
      [5.8, 2.6],
      [2.0, 2.6],
    ],
    pal.glove,
    pal.outline,
    0.9,
  );
  ctx.fillStyle = pal.metal;
  ctx.fillRect(0.2, -1.5, 3.2, 2.6);
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(0.2, -1.5, 3.2, 2.6);

  // Dark rubber grip sole
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-6.8, 1.5, 17.6, 1.6);

  if (!pal.mattePaper) {
    ctx.fillStyle = pal.shoeLite;
    ctx.fillRect(-4.5, -4.4, 4.2, 1.6);
  }
  // Weapon Tier 3+ speed cleat / wing evolutions
  if (tier >= 3 && tier < 7) {
    drawOutlinedPoly(
      ctx,
      [
        [-6, -5.5],
        [-11.8, -8.8],
        [-7.5, -2.5],
      ],
      pal.accent,
      pal.outline,
      1.0,
    );
  } else if (tier >= 7) {
    drawOutlinedPoly(
      ctx,
      [
        [-5.5, -6],
        [-14, -12.5],
        [-9.5, -6.5],
        [-12.5, -4.2],
        [-6.5, -2.2],
      ],
      '#fde047',
      pal.outline,
      1.1,
    );
  }
  ctx.restore();
}

function drawSonicGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  pal: HeroPalette,
  pointing = false,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Puffed wrist cuff
  drawCelDisk(ctx, -2.4, 0, 2.9, 3.8, pal.glove, '#ffffff', pal.gloveShade, pal.outline, 1.25, pal.mattePaper);
  // Hand body / fist
  drawCelDisk(ctx, 1.8, 0, 4.1, 3.7, pal.glove, '#ffffff', pal.gloveShade, pal.outline, 1.35, pal.mattePaper);
  if (pointing) {
    drawOutlinedPoly(
      ctx,
      [
        [3.8, -2.8],
        [9.6, -2.0],
        [9.6, 0.2],
        [3.8, 0.6],
      ],
      pal.glove,
      pal.outline,
      1.1,
    );
  }
  // Subtle knuckle crease
  if (!pal.mattePaper) {
    ctx.strokeStyle = pal.gloveShade;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(2.4, -2.2);
    ctx.lineTo(2.4, 2.0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSonicSpinDashBall(
  ctx: CanvasRenderingContext2D,
  s: HeroSpriteInput,
  pal: HeroPalette,
): void {
  const t = s.time;
  const calm = Boolean(s.reducedFlashing);
  const spinRot = t * (calm ? 12 : 34) * s.facing;

  ctx.save();
  ctx.translate(0, -18.5);

  // Outer aura ring
  if (!pal.mattePaper && !calm) {
    ctx.save();
    ctx.strokeStyle = pal.isSuper ? '#fde047' : pal.isHyper ? '#e0f2fe' : pal.energy;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, 21.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Serrated saw-blade quill ball
  ctx.save();
  ctx.rotate(spinRot);
  const spikes = 8;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i * Math.PI) / spikes;
    const isTip = i % 2 === 0;
    const r = isTip ? 20.5 : 14.5;
    pts.push([Math.cos(a + (isTip ? -0.18 : 0)) * r, Math.sin(a + (isTip ? -0.18 : 0)) * r]);
  }
  drawOutlinedPoly(ctx, pts, pal.armor, pal.outline, 1.8);

  // Inner spinning highlight core + white swoosh arcs
  drawCelDisk(ctx, 0, 0, 12.2, 12.2, pal.armorLite, pal.trimLite, pal.armorDeep, '', 0, pal.mattePaper);
  ctx.strokeStyle = pal.isSuper ? '#fef9c3' : '#e0f2fe';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12.8, a, a + 1.05);
    ctx.stroke();
  }
  // Crimson power-shoe streak flecks orbiting inside
  ctx.strokeStyle = pal.shoe;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 9.2, 0.4, 1.15);
  ctx.moveTo(-7.2, -5.8);
  ctx.arc(0, 0, 9.2, Math.PI + 0.4, Math.PI + 1.15);
  ctx.stroke();
  ctx.restore();

  // Ground-contact spark streaks when rolling fast
  if (s.grounded && !calm && !pal.mattePaper) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i += 1) {
      const lx = -s.facing * (12 + ((t * 90 + i * 11) % 22));
      const ly = 14 - i * 4.5 + Math.sin(t * 40 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - s.facing * 8, ly - 1.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSonicDasherRig(
  ctx: CanvasRenderingContext2D,
  s: HeroSpriteInput,
  pal: HeroPalette,
  pose: HeroAnimState,
): void {
  const t = s.time;
  const calm = Boolean(s.reducedFlashing);
  const tier = Math.max(1, Math.min(8, Math.floor(s.weaponLevel ?? 1)));

  ctx.save();
  if (pose === 'spin_dash') {
    drawSonicSpinDashBall(ctx, s, pal);
    ctx.restore();
    return;
  }

  const runSin = pose === 'run' || pose === 'peel_out' ? Math.sin(s.walkCycle) : 0;
  const runCos = pose === 'run' || pose === 'peel_out' ? Math.cos(s.walkCycle) : 0;
  const bob =
    pose === 'run'
      ? -Math.abs(runCos) * 3.0
      : pose === 'peel_out'
        ? -Math.abs(Math.sin(t * 22)) * 2.2
        : pose === 'idle'
          ? Math.sin(t * 4.4) * 1.4
          : pose === 'hover'
            ? Math.sin(t * 10) * 1.5
            : 0;

  const hipY = -16.5 + bob;
  const shY = -31 + bob;
  const headY = -43 + bob;
  const leanExtra =
    pose === 'peel_out'
      ? 0.28
      : pose === 'run'
        ? 0.14
        : pose === 'skid'
          ? -0.26
          : pose === 'grind'
            ? 0.2
            : pose === 'hurt'
              ? -0.28
              : 0;

  ctx.translate(0, -24);
  ctx.rotate(s.leanAngle * 0.55 + leanExtra * s.facing);
  ctx.scale(s.facing * s.squashX, s.squashY);
  ctx.translate(0, 24);

  // Hover chaos jet rings beneath shoes
  if (pose === 'hover' && !pal.mattePaper) {
    ctx.save();
    ctx.strokeStyle = pal.energy;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = calm ? 0.5 : 0.72;
    const rx = 14 + (calm ? 0 : Math.sin(t * 28) * 3);
    ctx.beginPath();
    ctx.ellipse(0, 2, rx, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Classic Genesis Super Peel-Out figure-eight leg blur when sprinting at top speed!
  if (pose === 'peel_out' && !pal.mattePaper) {
    ctx.save();
    ctx.translate(0, -10);
    const spin = t * (calm ? 12 : 34);
    ctx.globalAlpha = 0.88;
    // Blurred red/white loop ribbon
    for (let i = 0; i < 2; i += 1) {
      const a = spin + i * Math.PI;
      const fx = Math.cos(a) * 14.5;
      const fy = Math.sin(a * 2) * 5.2;
      ctx.fillStyle = i === 0 ? pal.shoe : '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 11.5, 6.2, Math.sin(a) * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    // High-speed motion ellipse streaks (separate paths so no chord bridges across)
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 19, 8.5, 0, -0.5, 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-2, 0, 19, 8.5, 0, Math.PI - 0.5, Math.PI + 0.65);
    ctx.stroke();
    ctx.restore();
  } else {
    // Articulated Sonic Legs + Cuffed Power Sneakers
    let lFootX = -5.5;
    let lFootY = -3;
    let rFootX = 6.2;
    let rFootY = -3;
    let lRot = -0.1;
    let rRot = 0.1;

    if (pose === 'run') {
      lFootX = -runSin * 13.5;
      rFootX = runSin * 13.5;
      lFootY = -3 - Math.max(0, runCos) * 8;
      rFootY = -3 - Math.max(0, -runCos) * 8;
      lRot = -runSin * 0.52;
      rRot = runSin * 0.52;
    } else if (pose === 'jump_rise') {
      lFootX = -9;
      lFootY = -10.5;
      rFootX = 8.5;
      rFootY = -5;
      lRot = 0.4;
      rRot = -0.2;
    } else if (pose === 'fall' || pose === 'hover') {
      lFootX = -6;
      lFootY = -4;
      rFootX = 7.5;
      rFootY = -7;
      lRot = 0.15;
      rRot = 0.28;
    } else if (pose === 'skid') {
      lFootX = -11;
      rFootX = 11.5;
      lRot = 0.25;
      rRot = -0.4;
    } else if (pose === 'grind') {
      lFootX = -11;
      lFootY = -3.8;
      rFootX = 10.5;
      rFootY = -3.8;
      lRot = 0.2;
      rRot = -0.18;
    } else if (pose === 'hurt') {
      lFootX = -8;
      lFootY = -8;
      rFootX = 6.5;
      rFootY = -2;
      lRot = 0.35;
      rRot = -0.2;
    }

    const lKneeX = lFootX * 0.5 + 3.2;
    const lKneeY = (hipY + lFootY) * 0.5;
    drawCapsuleLimb(ctx, -1.8, hipY, lKneeX, lKneeY, 4.4, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
    drawCapsuleLimb(ctx, lKneeX, lKneeY, lFootX, lFootY - 4, 4.0, pal.underSuit, pal.armorLite, pal.outline, pal.mattePaper);
    drawSonicSneaker(ctx, lFootX, lFootY, lRot, pal, tier);

    const rKneeX = rFootX * 0.5 + 3.5;
    const rKneeY = (hipY + rFootY) * 0.5;
    drawCapsuleLimb(ctx, 2, hipY, rKneeX, rKneeY, 4.6, pal.armor, pal.armorLite, pal.outline, pal.mattePaper);
    drawCapsuleLimb(ctx, rKneeX, rKneeY, rFootX, rFootY - 4, 4.2, pal.armor, pal.armorLite, pal.outline, pal.mattePaper);
    drawSonicSneaker(ctx, rFootX, rFootY, rRot, pal, tier);
  }

  // Tiny Sonic back tail nub + back quill dorsal spike
  drawOutlinedPoly(
    ctx,
    [
      [-6.5, hipY - 2],
      [-15.5, hipY - 4.5],
      [-7.2, hipY + 3.2],
    ],
    pal.armorDeep,
    pal.outline,
    1.3,
  );
  drawOutlinedPoly(
    ctx,
    [
      [-6, shY + 2],
      [-18, shY + 0.5],
      [-7, shY + 10],
    ],
    pal.armorDeep,
    pal.outline,
    1.35,
  );

  // Back arm (counter-swing or trailing airplane wing during peel-out!)
  const bArmX =
    pose === 'peel_out' ? -15 : pose === 'grind' ? -14 : pose === 'run' ? -10 + runSin * 9 : pose === 'skid' ? -12 : -8;
  const bArmY =
    pose === 'peel_out' ? shY + 5 : pose === 'grind' ? shY - 1 : pose === 'victory' ? shY + 7 : shY + 10 - runSin * 3;
  drawCapsuleLimb(ctx, -3, shY + 4, bArmX * 0.6, shY + 7, 3.8, pal.skinShade, pal.skin, pal.outline, pal.mattePaper);
  drawCapsuleLimb(ctx, bArmX * 0.6, shY + 7, bArmX, bArmY, 3.6, pal.skinShade, pal.skin, pal.outline, pal.mattePaper);
  drawSonicGlove(ctx, bArmX, bArmY, pose === 'peel_out' ? Math.PI : -0.35, pal);

  // Compact athletic Sonic torso + oval peach belly patch
  drawCelDisk(ctx, 0, shY + 8, 8.6, 9.8, pal.armor, pal.armorLite, pal.armorDeep, pal.outline, 1.55, pal.mattePaper);
  drawCelDisk(ctx, 2.8, shY + 8.8, 5.2, 6.8, pal.skin, pal.skin, pal.skinShade, pal.outline, 1.1, pal.mattePaper);

  // Sweeping sculpted back quills (lift sharply upward in Super / Hyper forms!)
  const quillLift = pal.isSuper || pal.isHyper ? -11.5 : 0;
  const quillSway = calm ? 0 : Math.sin(t * (pose === 'peel_out' ? 24 : 11)) * (pose === 'peel_out' ? 2.8 : 1.4);
  const quills: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
    // Upper crown quill
    [
      [-3, headY - 8],
      [-15, headY - 12 + quillLift * 0.7],
      [-26.5, headY - 5.5 + quillLift + quillSway * 0.5],
      [-17, headY - 0.5 + quillLift * 0.5],
      [-5, headY + 1],
    ],
    // Mid-sweep quill
    [
      [-5, headY - 2],
      [-17.5, headY - 1.5 + quillLift * 0.55],
      [-25, headY + 4.8 + quillLift * 0.65 - quillSway * 0.4],
      [-15, headY + 6.5 + quillLift * 0.3],
      [-5, headY + 5],
    ],
    // Lower nape quill
    [
      [-5.5, headY + 2.5],
      [-15, headY + 5.8 + quillLift * 0.3],
      [-19.5, headY + 12 + quillLift * 0.35 + quillSway * 0.3],
      [-10.5, headY + 10.5],
      [-4, headY + 7.2],
    ],
  ];
  for (let i = quills.length - 1; i >= 0; i -= 1) {
    drawOutlinedPoly(
      ctx,
      quills[i],
      i === 0 ? pal.armorLite : i === 1 ? pal.armor : pal.armorDeep,
      pal.outline,
      1.55,
    );
  }

  // Far ear
  drawOutlinedPoly(
    ctx,
    [
      [-3.5, headY - 9],
      [-6.5, headY - 19],
      [1.8, headY - 11],
    ],
    pal.armorDeep,
    pal.outline,
    1.35,
  );

  // Iconic sculpted Sonic head sphere
  drawCelDisk(ctx, 0.5, headY, 11.4, 11.2, pal.armor, pal.armorLite, pal.armorDeep, pal.outline, 1.6, pal.mattePaper);

  // Near ear + peach inner ear triangle
  drawOutlinedPoly(
    ctx,
    [
      [0.5, headY - 9.5],
      [-1.5, headY - 19.5],
      [5.8, headY - 10],
    ],
    pal.armor,
    pal.outline,
    1.35,
  );
  drawOutlinedPoly(
    ctx,
    [
      [1.2, headY - 10.6],
      [-0.4, headY - 16.4],
      [4.2, headY - 10.8],
    ],
    pal.skin,
    pal.outline,
    0.8,
  );

  // Face & Muzzle
  if (pal.mattePaper) {
    // Strict South Park flat matte construction-paper Sonic face
    drawCelDisk(ctx, 4.4, headY + 4.8, 7.6, 5.2, pal.skin, pal.skin, pal.skin, pal.outline, 1.5, true);
    drawCelDisk(ctx, 1.8, headY - 1.4, 3.2, 4.2, '#ffffff', '#ffffff', '#ffffff', pal.outline, 1.2, true);
    drawCelDisk(ctx, 6.8, headY - 1.4, 3.2, 4.2, '#ffffff', '#ffffff', '#ffffff', pal.outline, 1.2, true);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(2.6, headY - 1.8, 1.8, 2.2);
    ctx.fillRect(7.0, headY - 1.8, 1.8, 2.2);
    drawCelDisk(ctx, 11.2, headY + 3.2, 2.3, 1.7, '#1a1a1a', '#1a1a1a', '#1a1a1a', '', 0, true);
    ctx.fillRect(4.4, headY + 6.4, 4.6, 1.3);
  } else {
    // Classic sweeping Sonic peach muzzle + black nose
    drawOutlinedPoly(
      ctx,
      [
        [-2.8, headY + 3.2],
        [4.5, headY + 1.4],
        [12.2, headY + 3.2],
        [11.2, headY + 8.4],
        [3.4, headY + 9.4],
        [-3.0, headY + 6.5],
      ],
      pal.skin,
      pal.outline,
      1.35,
    );
    // Iconic connected Sonic brow-eye mask
    drawOutlinedPoly(
      ctx,
      [
        [-1.8, headY + 2.8],
        [-1.2, headY - 6.8],
        [3.8, headY - 8.2],
        [7.6, headY - 4.4],
        [10.2, headY - 7.0],
        [11.4, headY - 2.4],
        [9.8, headY + 2.8],
      ],
      '#ffffff',
      pal.outline,
      1.35,
    );
    // Emerald (or Super red / Hyper violet) irises + specular dots
    const blink = pose === 'idle' && Math.sin(t * 1.1) > 0.985;
    if (blink || pose === 'hurt') {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1.2, headY - 1.2);
      ctx.lineTo(5.8, headY - 0.6);
      ctx.moveTo(7.4, headY - 1.0);
      ctx.lineTo(10.6, headY - 1.4);
      ctx.stroke();
    } else {
      drawCelDisk(ctx, 4.2, headY - 1.0, 2.0, 3.6, pal.eye, pal.eyeGlow, pal.outline, '', 0, false);
      drawCelDisk(ctx, 8.6, headY - 1.2, 1.5, 3.0, pal.eye, pal.eyeGlow, pal.outline, '', 0, false);
      ctx.fillStyle = '#090e1a';
      ctx.beginPath();
      ctx.ellipse(4.4, headY - 0.9, 1.1, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(8.8, headY - 1.1, 0.85, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3.7, headY - 2.7, 1.2, 1.4);
      ctx.fillRect(8.3, headY - 2.6, 0.9, 1.1);
    }

    // Determined fierce brow line
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(0.8, headY - 5.2);
    ctx.lineTo(6.4, headY - (pose === 'peel_out' ? 2.5 : 3.4));
    ctx.stroke();

    // Glossy button nose
    drawCelDisk(ctx, 12.2, headY + 2.6, 2.4, 1.7, '#0f172a', '#475569', '#000000', pal.outline, 0.9, false);

    // Classic confident Sonic smirk / grin
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (pose === 'victory') {
      ctx.fillStyle = '#ffffff';
      ctx.moveTo(2.4, headY + 5.2);
      ctx.quadraticCurveTo(6.6, headY + 8.6, 9.6, headY + 4.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pose === 'hurt') {
      ctx.moveTo(3.0, headY + 6.8);
      ctx.quadraticCurveTo(6.2, headY + 4.4, 9.2, headY + 6.6);
      ctx.stroke();
    } else {
      ctx.moveTo(3.0, headY + 5.8);
      ctx.quadraticCurveTo(7.2, headY + 7.2, 9.6, headY + 4.8);
      ctx.stroke();
    }
  }

  // Front arm (pointing confidently on victory, trailing wing on peel-out, swinging on run)
  const fArmX =
    pose === 'victory'
      ? 12.5
      : pose === 'peel_out'
        ? -13
        : pose === 'grind'
          ? 14
          : pose === 'run'
            ? 10 - runSin * 9
            : pose === 'skid'
              ? 12.5
              : 10.5;
  const fArmY =
    pose === 'victory'
      ? shY - 12
      : pose === 'peel_out'
        ? shY + 7
        : pose === 'grind'
          ? shY + 0.5
          : pose === 'run'
            ? shY + 10 + runSin * 3
            : shY + 11.5;
  drawCapsuleLimb(ctx, 2.5, shY + 4.5, fArmX * 0.62, shY + 8, 4.0, pal.skin, pal.skin, pal.outline, pal.mattePaper);
  drawCapsuleLimb(ctx, fArmX * 0.62, shY + 8, fArmX, fArmY, 3.8, pal.skin, pal.skin, pal.outline, pal.mattePaper);
  drawSonicGlove(
    ctx,
    fArmX,
    fArmY,
    pose === 'victory' ? -0.95 : pose === 'peel_out' ? Math.PI - 0.15 : 0.25,
    pal,
    pose === 'victory',
  );

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Public Entrypoints: Hero Draw, Afterimages, PB Ghost & Preview Portrait
// ---------------------------------------------------------------------------

export function drawBespokeHero(ctx: CanvasRenderingContext2D, s: HeroSpriteInput): void {
  const pose = resolveHeroAnimState(s);
  const pal = resolveHeroPalette(s.hero.id, {
    hurt: s.hurtFlashTimer > 0,
    activeStolenColor: s.activeStolenColor,
    transformTier: s.transformTier,
    weaponLevel: s.weaponLevel,
    mattePaper: s.mattePaper,
  });

  if (s.showShadow !== false && (s.grounded || s.poseOverride)) {
    drawGroundShadow(ctx, s.x, s.y, pose === 'spin_dash' ? 17 : 19, pal.mattePaper);
  }

  drawAuraAndShield(ctx, s, pal);

  ctx.save();
  ctx.translate(s.x, s.y);
  const sc = s.scale ?? 1;
  if (sc !== 1) ctx.scale(sc, sc);

  const blink = s.invulnTimer > 0 && !s.reducedFlashing && Math.floor(s.time * 18) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.56;

  if (s.hero.id === 'mega') {
    drawMegaStrikerRig(ctx, s, pal, pose);
  } else {
    drawSonicDasherRig(ctx, s, pal, pose);
  }

  ctx.restore();
}

/** Recognizable hero silhouette trail for high-speed dash & grind afterimages. */
export function drawHeroAfterimage(
  ctx: CanvasRenderingContext2D,
  heroId: MegaSonicHeroId,
  x: number,
  y: number,
  facing: -1 | 1,
  color: string,
  alpha: number,
  spinning: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;

  if (spinning) {
    ctx.beginPath();
    ctx.arc(0, -18.5, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'mega') {
    // Helmet + Buster + scarf silhouette
    ctx.beginPath();
    ctx.roundRect(-8, -33, 16, 19, 4);
    ctx.fill();
    ctx.fillRect(3, -29, 20, 9);
    ctx.beginPath();
    ctx.arc(0, -43, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -31);
    ctx.lineTo(-24, -26);
    ctx.lineTo(-18, -21);
    ctx.closePath();
    ctx.fill();
  } else {
    // Sonic sweeping quills + compact torso silhouette
    ctx.beginPath();
    ctx.ellipse(0, -23, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.5, -43, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3, -51);
    ctx.lineTo(-26, -47);
    ctx.lineTo(-16, -39);
    ctx.lineTo(-24, -35);
    ctx.lineTo(-4, -36);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Recognizable translucent Personal Best ghost replay silhouette. */
export function drawHeroGhost(
  ctx: CanvasRenderingContext2D,
  heroId: MegaSonicHeroId,
  x: number,
  y: number,
  facing: -1 | 1,
): void {
  drawHeroAfterimage(ctx, heroId, x, y, facing, '#0ea5e9', 0.36, false);
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('PB', x, y - 59);
  ctx.restore();
}

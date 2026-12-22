import { BOSS_CATALOG, type BossCatalogEntry } from './bossCatalog';
import { BESPOKE_SPRITES_EXTRA } from './vectormonSpritesExtra';
import { BESPOKE_SPRITES_EXPANSION } from './vectormonSpritesExpansion';
import { BESPOKE_SPRITES_BATCH4 } from './vectormonSpritesBatch4';
import { BESPOKE_SPRITES_BATCH5 } from './vectormonSpritesBatch5';
import { BESPOKE_SPRITES_BATCH6 } from './vectormonSpritesBatch6';
import { BESPOKE_SPRITES_BATCH7 } from './vectormonSpritesBatch7';
import { BESPOKE_SPRITES_BATCH8 } from './vectormonSpritesBatch8';
import { BESPOKE_SPRITES_BATCH9 } from './vectormonSpritesBatch9';
import { BESPOKE_SPRITES_BATCH10, drawIronmouseUpgraded } from './vectormonSpritesBatch10';
import {
  spEllipse,
  spFourPointStar,
  spGlowAura,
  spGroundShadow,
  spLine,
  spPoly,
  spPx,
  spVbox,
} from './vectormonSpritePrimitives';
import type { FacingDir, VectormonSpecies } from './vectormonTypes';

const BOSS_BY_ID: Record<string, BossCatalogEntry> = Object.fromEntries(
  BOSS_CATALOG.map((entry) => [entry.id, entry]),
);

// ---------------------------------------------------------------------------
// Color & Crisp Voxel-Bevel Pixel Art Helpers
// ---------------------------------------------------------------------------

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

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
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }
  return [120, 120, 120];
}

export function adjustHex(hex: string, factor: number, add = 0): string {
  const [r, g, b] = parseHex(hex);
  const nr = clampByte(r * factor + add);
  const ng = clampByte(g * factor + add);
  const nb = clampByte(b * factor + add);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

export function shadeHex(hex: string, amount = 0.72): string {
  return adjustHex(hex, amount, 0);
}

export function lightenHex(hex: string, amount = 1.24): string {
  return adjustHex(hex, amount, 10);
}

export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = clampByte(ar + (br - ar) * t);
  const g = clampByte(ag + (bg - ag) * t);
  const bl = clampByte(ab + (bb - ab) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

/** Draw an integer-snapped pixel block */
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Minecraft-meets-16-bit beveled voxel block with crisp dark outline,
 * top-left lit rim, core fill, and bottom-right shaded edge.
 */
function voxelBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  outline = '#0d111b',
  rim = true,
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  if (outline) {
    ctx.fillStyle = outline;
    ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  }
  ctx.fillStyle = base;
  ctx.fillRect(ix, iy, iw, ih);
  if (rim && iw >= 3 && ih >= 3) {
    ctx.fillStyle = lightenHex(base, 1.25);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillRect(ix, iy, 1, ih - 1);
    ctx.fillStyle = shadeHex(base, 0.72);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

/** Outlined polygon helper for dramatic horns, capes, wings, spikes, blades */
function poly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  outline = '#0d111b',
  lineW = 1.6,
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
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  rx = 22,
  ry = 6.5,
  y = 26,
  tint?: string,
): void {
  ctx.fillStyle = 'rgba(7, 10, 19, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(7, 10, 19, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, y + 1, rx * 0.72, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  if (tint) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.ellipse(0, y - 1, rx * 0.82, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShinySparkles(ctx: CanvasRenderingContext2D, time: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(time * 9);
  const s = pulse > 0.5 ? 2 : 1;
  px(ctx, 18, -28, s * 2 + 1, 1, '#fef08a');
  px(ctx, 18 + s, -28 - s, 1, s * 2 + 1, '#fef08a');
  px(ctx, -22, -16, s * 2 + 1, 1, '#e0f2fe');
  px(ctx, -22 + s, -16 - s, 1, s * 2 + 1, '#e0f2fe');
  px(ctx, 22, 6, 3, 1, '#fde047');
  px(ctx, 23, 5, 1, 3, '#fde047');
}

function drawGlowAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 0.24,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(x, y, 1, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Palette Helper with Shiny Transform
// ---------------------------------------------------------------------------

interface SpritePalette {
  p: string;
  s: string;
  a: string;
  shiny: boolean;
}

function makePal(sp: VectormonSpecies, shiny: boolean): SpritePalette {
  if (!shiny) return { p: sp.primaryColor, s: sp.secondaryColor, a: sp.accentHex, shiny: false };
  return {
    p: mixHex(sp.primaryColor, '#fde047', 0.45),
    s: mixHex(sp.secondaryColor, '#38bdf8', 0.48),
    a: '#fef08a',
    shiny: true,
  };
}

// ---------------------------------------------------------------------------
// BESPOKE 1:1 NAMESAKE SPRITES — 3 Starters
// ---------------------------------------------------------------------------

function drawBowser(
  ctx: CanvasRenderingContext2D,
  pal: SpritePalette,
  isBack: boolean,
  t: number,
): void {
  const breathe = Math.sin(t * 3.4) * 1.1;
  const skin = pal.shiny ? '#fde047' : '#e8a92c';
  const belly = pal.shiny ? '#fef9c3' : '#f5e2aa';
  const shell = pal.shiny ? '#0ea5e9' : '#1b7a34';
  const shellRim = pal.shiny ? '#bae6fd' : '#f8fafc';
  const hair = pal.shiny ? '#f97316' : '#c92a1d';
  const snout = pal.shiny ? '#93c5fd' : '#4a8544';
  const cuff = '#1e293b';
  const spike = '#f1f5f9';

  drawGroundShadow(ctx, 27, 7, 26, '#f97316');
  drawGlowAura(ctx, 0, -4 + breathe, 34, '#fb923c', 0.16);

  // Thick spiked tail
  poly(
    ctx,
    [
      [10, 14],
      [25, 11],
      [31, 16],
      [22, 22],
      [9, 21],
    ],
    skin,
  );
  poly(ctx, [[22, 11], [24, 6], [27, 13]], spike);
  poly(ctx, [[15, 12], [18, 7], [20, 13]], spike);

  // Spiked turtle shell (seen behind on front view, dominating on back view!)
  if (isBack) {
    voxelBox(ctx, -20, -14 + breathe, 40, 32, shell);
    // Hex plate seams
    px(ctx, -18, -6 + breathe, 36, 2, shadeHex(shell, 0.62));
    px(ctx, -18, 6 + breathe, 36, 2, shadeHex(shell, 0.62));
    px(ctx, -8, -14 + breathe, 2, 30, shadeHex(shell, 0.62));
    px(ctx, 7, -14 + breathe, 2, 30, shadeHex(shell, 0.62));
    // White shell collar rim
    voxelBox(ctx, -22, 14 + breathe, 44, 5, shellRim);
    // Big conical ivory shell spikes
    const spPts: [number, number][] = [
      [-11, -10],
      [0, -12],
      [11, -10],
      [-11, 2],
      [0, 0],
      [11, 2],
    ];
    for (const [sx, sy] of spPts) {
      poly(
        ctx,
        [
          [sx - 4, sy + 3 + breathe],
          [sx, sy - 6 + breathe],
          [sx + 4, sy + 3 + breathe],
        ],
        spike,
      );
      px(ctx, sx - 2, sy + 1 + breathe, 4, 2, '#b45309');
    }
  } else {
    // Shell peeks around shoulders
    poly(
      ctx,
      [
        [-22, -11 + breathe],
        [-14, -18 + breathe],
        [14, -18 + breathe],
        [22, -11 + breathe],
        [20, 12 + breathe],
        [-20, 12 + breathe],
      ],
      shell,
    );
    poly(ctx, [[-19, -12 + breathe], [-26, -18 + breathe], [-15, -18 + breathe]], spike);
    poly(ctx, [[19, -12 + breathe], [26, -18 + breathe], [15, -18 + breathe]], spike);
    poly(ctx, [[-4, -18 + breathe], [0, -25 + breathe], [4, -18 + breathe]], spike);
    // White shell rim flanks
    px(ctx, -21, 9 + breathe, 5, 5, shellRim);
    px(ctx, 16, 9 + breathe, 5, 5, shellRim);
  }

  // Heavy stomping legs + clawed feet
  voxelBox(ctx, -16, 13, 11, 11, skin);
  voxelBox(ctx, 5, 13, 11, 11, skin);
  px(ctx, -18, 22, 3, 3, spike);
  px(ctx, -14, 23, 3, 2, spike);
  px(ctx, -10, 22, 3, 3, spike);
  px(ctx, 6, 22, 3, 3, spike);
  px(ctx, 10, 23, 3, 2, spike);
  px(ctx, 14, 22, 3, 3, spike);

  // Broad muscular torso & plated cream plastron
  if (!isBack) {
    voxelBox(ctx, -15, -8 + breathe, 30, 24, skin);
    voxelBox(ctx, -11, -3 + breathe, 22, 18, belly);
    // Horizontal belly ridges
    px(ctx, -10, 2 + breathe, 20, 1, shadeHex(belly, 0.78));
    px(ctx, -10, 7 + breathe, 20, 1, shadeHex(belly, 0.78));
    px(ctx, -10, 12 + breathe, 20, 1, shadeHex(belly, 0.78));
  }

  // Muscular arms + spiked black iron cuffs
  voxelBox(ctx, -25, -4 + breathe, 10, 14, skin);
  voxelBox(ctx, 15, -4 + breathe, 10, 14, skin);
  voxelBox(ctx, -26, 2 + breathe, 12, 4, cuff);
  voxelBox(ctx, 14, 2 + breathe, 12, 4, cuff);
  px(ctx, -24, 3 + breathe, 2, 2, spike);
  px(ctx, -19, 3 + breathe, 2, 2, spike);
  px(ctx, 17, 3 + breathe, 2, 2, spike);
  px(ctx, 22, 3 + breathe, 2, 2, spike);
  // Spiked collar
  if (!isBack) {
    voxelBox(ctx, -13, -10 + breathe, 26, 4, cuff);
    px(ctx, -10, -9 + breathe, 2, 2, spike);
    px(ctx, -1, -9 + breathe, 2, 2, spike);
    px(ctx, 8, -9 + breathe, 2, 2, spike);
  }

  // Head with green snout, fiery mohawk mane, curved horns, & fierce red eyes
  voxelBox(ctx, -12, -26 + breathe, 24, 16, isBack ? snout : skin);
  // Curved ivory horns
  poly(
    ctx,
    [
      [-12, -22 + breathe],
      [-21, -28 + breathe],
      [-17, -34 + breathe],
      [-9, -26 + breathe],
    ],
    spike,
  );
  poly(
    ctx,
    [
      [12, -22 + breathe],
      [21, -28 + breathe],
      [17, -34 + breathe],
      [9, -26 + breathe],
    ],
    spike,
  );
  // Fiery red crest hair
  poly(
    ctx,
    [
      [-7, -26 + breathe],
      [-4, -36 + breathe],
      [0, -31 + breathe],
      [3, -37 + breathe],
      [7, -26 + breathe],
    ],
    hair,
  );

  if (!isBack) {
    // Classic green scaley snout/muzzle
    voxelBox(ctx, -13, -17 + breathe, 26, 9, snout);
    voxelBox(ctx, -10, -13 + breathe, 20, 5, '#7c2d12', '#0d111b', false);
    // Sharp white fangs
    px(ctx, -8, -13 + breathe, 2, 3, '#fff');
    px(ctx, 6, -13 + breathe, 2, 3, '#fff');
    px(ctx, -2, -10 + breathe, 4, 2, '#f87171');
    // Nostrils
    px(ctx, -5, -16 + breathe, 2, 1, '#0d111b');
    px(ctx, 3, -16 + breathe, 2, 1, '#0d111b');
    // Fierce red-rimmed eyes + bushy crimson brows
    px(ctx, -9, -22 + breathe, 6, 4, '#fff');
    px(ctx, 3, -22 + breathe, 6, 4, '#fff');
    px(ctx, -6, -21 + breathe, 3, 3, '#dc2626');
    px(ctx, 4, -21 + breathe, 3, 3, '#dc2626');
    px(ctx, -10, -24 + breathe, 7, 2, hair);
    px(ctx, 3, -24 + breathe, 7, 2, hair);
    // Tiny ember breath puff
    if (Math.sin(t * 7) > 0.35) {
      px(ctx, 13, -14 + breathe, 3, 3, '#fb923c');
      px(ctx, 16, -16 + breathe, 2, 2, '#fef08a');
    }
  } else {
    px(ctx, -4, -25 + breathe, 8, 9, hair);
  }
}

function drawMetalSonic(
  ctx: CanvasRenderingContext2D,
  pal: SpritePalette,
  isBack: boolean,
  t: number,
): void {
  const hover = Math.sin(t * 5.2) * 2.1;
  const cobalt = pal.shiny ? '#38bdf8' : '#1246a8';
  const cobaltLight = pal.shiny ? '#bae6fd' : '#3b82f6';
  const silver = '#cbd5e1';
  const darkMetal = '#1e293b';
  const chestYellow = '#facc15';
  const red = '#dc2626';
  const visorRed = '#ff2a4d';

  drawGroundShadow(ctx, 20, 5.5, 27, '#38bdf8');
  drawGlowAura(ctx, 0, -2 + hover, 28, '#38bdf8', 0.22);

  // Back turbine jet plume (animated blue plasma cone!)
  const flameH = 7 + Math.sin(t * 28) * 3;
  if (isBack) {
    poly(
      ctx,
      [
        [-5, 2 + hover],
        [5, 2 + hover],
        [2, 2 + flameH + hover],
        [-2, 2 + flameH + hover],
      ],
      '#38bdf8',
      '',
    );
    poly(
      ctx,
      [
        [-2, 2 + hover],
        [2, 2 + hover],
        [0, flameH + hover],
      ],
      '#e0f2fe',
      '',
    );
  }

  // Swept steel head-quills (iconic 3-fin fan silhouette!)
  poly(ctx, [[-9, -24 + hover], [-27, -29 + hover], [-14, -14 + hover]], cobalt);
  poly(ctx, [[9, -24 + hover], [27, -29 + hover], [14, -14 + hover]], cobalt);
  poly(ctx, [[-11, -18 + hover], [-25, -16 + hover], [-10, -10 + hover]], shadeHex(cobalt, 0.78));
  poly(ctx, [[11, -18 + hover], [25, -16 + hover], [10, -10 + hover]], shadeHex(cobalt, 0.78));
  // Center fin crest
  poly(ctx, [[-3, -27 + hover], [0, -37 + hover], [4, -27 + hover]], cobaltLight);
  // Metal triangular ears with gold insides
  poly(ctx, [[-10, -26 + hover], [-8, -35 + hover], [-3, -26 + hover]], cobalt);
  poly(ctx, [[10, -26 + hover], [8, -35 + hover], [3, -26 + hover]], cobalt);
  px(ctx, -8, -30 + hover, 2, 3, chestYellow);
  px(ctx, 6, -30 + hover, 2, 3, chestYellow);

  // Sleek articulated legs + sharp red jet shoes
  voxelBox(ctx, -9, 10 + hover, 4, 10, darkMetal);
  voxelBox(ctx, 5, 10 + hover, 4, 10, darkMetal);
  // Pointy red/white Metal Sonic feet
  poly(ctx, [[-15, 22 + hover], [-10, 17 + hover], [-4, 17 + hover], [-4, 22 + hover]], red);
  poly(ctx, [[15, 22 + hover], [10, 17 + hover], [4, 17 + hover], [4, 22 + hover]], red);
  px(ctx, -12, 20 + hover, 6, 1, '#fff');
  px(ctx, 6, 20 + hover, 6, 1, '#fff');

  // Torso with iconic yellow circular jet core + white shoulder stripes
  voxelBox(ctx, -10, -7 + hover, 20, 17, cobalt);
  if (!isBack) {
    voxelBox(ctx, -5, -4 + hover, 10, 11, chestYellow);
    voxelBox(ctx, -3, -2 + hover, 6, 7, darkMetal, '#0d111b', false);
    px(ctx, -1, 0 + hover, 2, 3, '#38bdf8');
  } else {
    // Silver exhaust turbine housing on back
    voxelBox(ctx, -7, -6 + hover, 14, 13, silver);
    voxelBox(ctx, -4, -3 + hover, 8, 7, darkMetal, '#0d111b', false);
    px(ctx, -2, -1 + hover, 4, 3, '#38bdf8');
  }

  // Slender jointed robot arms with clawed gold knuckles
  voxelBox(ctx, -18, -5 + hover, 7, 4, silver);
  voxelBox(ctx, 11, -5 + hover, 7, 4, silver);
  voxelBox(ctx, -21, -2 + hover, 5, 9, darkMetal);
  voxelBox(ctx, 16, -2 + hover, 5, 9, darkMetal);
  voxelBox(ctx, -22, 5 + hover, 7, 5, silver);
  voxelBox(ctx, 15, 5 + hover, 7, 5, silver);
  px(ctx, -21, 9 + hover, 2, 3, chestYellow);
  px(ctx, 19, 9 + hover, 2, 3, chestYellow);

  // Sculpted dome head
  voxelBox(ctx, -12, -26 + hover, 24, 18, cobalt);
  px(ctx, -9, -25 + hover, 8, 2, cobaltLight); // specular metallic highlight
  if (!isBack) {
    // Dark recessed visor screen + glowing crimson optic slits
    voxelBox(ctx, -10, -21 + hover, 20, 8, '#090d16', '#0d111b', false);
    px(ctx, -8, -18 + hover, 6, 3, visorRed);
    px(ctx, 2, -18 + hover, 6, 3, visorRed);
    px(ctx, -6, -17 + hover, 2, 1, '#fecdd3');
    px(ctx, 4, -17 + hover, 2, 1, '#fecdd3');
    // Sharp brushed silver lower jaw / snout
    poly(ctx, [[-10, -13 + hover], [10, -13 + hover], [6, -7 + hover], [-6, -7 + hover]], silver);
    px(ctx, -1, -12 + hover, 2, 3, darkMetal);
  } else {
    px(ctx, -8, -22 + hover, 16, 2, silver);
    px(ctx, -6, -15 + hover, 12, 3, darkMetal);
  }
}

function drawHollowKnight(
  ctx: CanvasRenderingContext2D,
  pal: SpritePalette,
  isBack: boolean,
  t: number,
): void {
  const float = Math.sin(t * 2.8) * 1.3;
  const mask = pal.shiny ? '#fef9c3' : '#f4f4f0';
  const maskShade = pal.shiny ? '#cbd5e1' : '#cbd2d9';
  const cloak = pal.shiny ? '#1e3a5f' : '#2f3d56';
  const cloakLight = pal.shiny ? '#38bdf8' : '#4a5c7a';
  const voidCol = '#090b10';
  const nail = '#cbd5e1';

  drawGroundShadow(ctx, 18, 5, 26, '#93c5fd');
  drawGlowAura(ctx, 0, -10 + float, 28, '#e0f2fe', 0.14);

  // Diagonal iconic Old Nail sword slung across back
  if (!isBack) {
    poly(
      ctx,
      [
        [-22, -24 + float],
        [-16, -27 + float],
        [20, 12 + float],
        [15, 16 + float],
      ],
      nail,
    );
    px(ctx, -19, -24 + float, 2, 2, '#f8fafc');
    voxelBox(ctx, -25, -28 + float, 6, 4, '#64748b');
  } else {
    poly(
      ctx,
      [
        [22, -24 + float],
        [16, -27 + float],
        [-20, 12 + float],
        [-15, 16 + float],
      ],
      nail,
    );
  }

  // Slender Void legs
  px(ctx, -6, 15 + float, 4, 10, voidCol);
  px(ctx, 2, 15 + float, 4, 10, voidCol);

  // Layered Mothwing Cloak with torn pointed hem
  poly(
    ctx,
    [
      [-11, -8 + float],
      [11, -8 + float],
      [16, 11 + float],
      [11, 18 + float],
      [6, 12 + float],
      [1, 19 + float],
      [-5, 13 + float],
      [-11, 18 + float],
      [-16, 10 + float],
    ],
    cloak,
  );
  // Cloak upper scarf folds & highlight ridges
  poly(
    ctx,
    [
      [-12, -8 + float],
      [12, -8 + float],
      [9, 1 + float],
      [-9, 1 + float],
    ],
    cloakLight,
  );
  px(ctx, -9, 2 + float, 2, 9, shadeHex(cloak, 0.72));
  px(ctx, 6, 2 + float, 2, 9, shadeHex(cloak, 0.72));

  // Signature twin curved pronged vessel horns
  poly(
    ctx,
    [
      [-12, -25 + float],
      [-17, -36 + float],
      [-10, -40 + float],
      [-7, -33 + float],
      [-5, -25 + float],
    ],
    mask,
  );
  poly(
    ctx,
    [
      [12, -25 + float],
      [17, -36 + float],
      [10, -40 + float],
      [7, -33 + float],
      [5, -25 + float],
    ],
    mask,
  );
  // Tiny inner horn crescent shading
  px(ctx, -13, -34 + float, 2, 6, maskShade);
  px(ctx, 11, -34 + float, 2, 6, maskShade);

  // Rounded pale ceramic mask head
  voxelBox(ctx, -13, -27 + float, 26, 20, mask);
  px(ctx, -10, -26 + float, 20, 2, '#ffffff');
  px(ctx, -11, -9 + float, 22, 2, maskShade);

  if (!isBack) {
    // Deep iconic hollow black vertical-oval eye sockets
    ctx.fillStyle = voidCol;
    ctx.beginPath();
    ctx.ellipse(-6, -16 + float, 3.8, 5.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6, -16 + float, 3.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle pale Soul rim glow if shiny
    if (pal.shiny) {
      px(ctx, -6, -17 + float, 2, 2, '#bae6fd');
      px(ctx, 5, -17 + float, 2, 2, '#bae6fd');
    }
  } else {
    px(ctx, -11, -18 + float, 22, 1, maskShade);
  }
}

// ---------------------------------------------------------------------------
// BESPOKE 1:1 NAMESAKE SPRITES — 10 Gym Leaders
// ---------------------------------------------------------------------------

function drawEggman(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.1) * 1.1;
  const jacket = pal.shiny ? '#ca8a04' : '#dc2626';
  const skin = '#f5c29b';
  const stache = '#78350f';
  const gold = '#facc15';
  const pant = '#0f172a';
  const goggle = '#38bdf8';

  drawGroundShadow(ctx, 24, 6, 26, '#facc15');
  // Egg Mobile hover pod skirt accents around lower body
  voxelBox(ctx, -20, 14 + bob, 40, 9, '#64748b');
  px(ctx, -18, 16 + bob, 36, 3, '#facc15');
  for (let i = -15; i <= 15; i += 6) px(ctx, i, 16 + bob, 3, 3, '#0f172a');
  px(ctx, -20, 21 + bob, 40, 2, '#38bdf8');

  // Round iconic red Eggman coat
  voxelBox(ctx, -15, -8 + bob, 30, 23, jacket);
  if (!isBack) {
    // 4 gold cuff buttons + double-breasted yellow flaps
    px(ctx, -12, -3 + bob, 10, 4, gold);
    px(ctx, 2, -3 + bob, 10, 4, gold);
    px(ctx, -5, 4 + bob, 3, 3, gold);
    px(ctx, 2, 4 + bob, 3, 3, gold);
    px(ctx, -2, -8 + bob, 4, 22, pant);
    // Black cape tail flaps
    poly(ctx, [[-15, 4 + bob], [-22, 16 + bob], [-14, 15 + bob]], jacket);
    poly(ctx, [[15, 4 + bob], [22, 16 + bob], [14, 15 + bob]], jacket);
  }
  // White gloved arms
  voxelBox(ctx, -22, -4 + bob, 7, 11, jacket);
  voxelBox(ctx, 15, -4 + bob, 7, 11, jacket);
  voxelBox(ctx, -23, 5 + bob, 7, 6, '#f8fafc');
  voxelBox(ctx, 16, 5 + bob, 7, 6, '#f8fafc');

  // Iconic dome bald head
  voxelBox(ctx, -10, -25 + bob, 20, 17, skin);
  px(ctx, -6, -24 + bob, 7, 2, '#fde8d7'); // shiny dome highlight!
  // Blue forehead goggles
  voxelBox(ctx, -11, -24 + bob, 22, 5, '#475569');
  px(ctx, -8, -23 + bob, 5, 3, goggle);
  px(ctx, 3, -23 + bob, 5, 3, goggle);

  if (!isBack) {
    // Round blue pince-nez glasses
    voxelBox(ctx, -8, -18 + bob, 6, 4, goggle, '#0f172a', false);
    voxelBox(ctx, 2, -18 + bob, 6, 4, goggle, '#0f172a', false);
    px(ctx, -7, -17 + bob, 2, 1, '#fff');
    px(ctx, 3, -17 + bob, 2, 1, '#fff');
    // Big pink nose
    voxelBox(ctx, -2, -16 + bob, 4, 4, '#f472b6', '#0f172a', false);
    // Legendary spiky walrus mustache!
    poly(ctx, [[-2, -13 + bob], [-23, -16 + bob], [-19, -9 + bob], [-24, -6 + bob], [-15, -5 + bob], [-2, -9 + bob]], stache);
    poly(ctx, [[2, -13 + bob], [23, -16 + bob], [19, -9 + bob], [24, -6 + bob], [15, -5 + bob], [2, -9 + bob]], stache);
  }
}

function drawJinx(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const sway = Math.sin(t * 4.5) * 1.6;
  const hair = pal.shiny ? '#a855f7' : '#00b4d8';
  const skin = '#f8eae4';
  const pink = '#ff2a85';
  const denim = '#1e3a5f';
  const metal = '#475569';

  drawGroundShadow(ctx, 20, 5.5, 26, '#ec4899');
  drawGlowAura(ctx, 18, -6, 22, '#ff2a85', 0.22);

  // Twin ultra-long electric-cyan braids flowing wildly
  poly(
    ctx,
    [
      [-10, -20 + sway * 0.3],
      [-23, -4 + sway],
      [-20, 20 + sway],
      [-14, 18 + sway],
      [-14, -4],
    ],
    hair,
  );
  poly(
    ctx,
    [
      [10, -20 - sway * 0.3],
      [21, -2 - sway],
      [18, 22 - sway],
      [12, 18 - sway],
      [12, -4],
    ],
    hair,
  );
  // Gold braid hair ties
  px(ctx, -21, 5 + sway, 5, 2, '#facc15');
  px(ctx, 15, 7 - sway, 5, 2, '#facc15');

  // Boots & striped shorts
  voxelBox(ctx, -8, 12, 5, 13, '#0f172a');
  voxelBox(ctx, 3, 12, 5, 13, '#0f172a');
  px(ctx, -8, 20, 5, 2, pink);
  px(ctx, 3, 20, 5, 2, pink);
  voxelBox(ctx, -9, 6, 18, 7, denim);
  // Bullets belt
  px(ctx, -9, 7, 18, 2, '#facc15');

  // Cropped halter top + pale torso
  voxelBox(ctx, -7, -6, 14, 12, skin);
  voxelBox(ctx, -7, -6, 14, 6, '#18181b');
  px(ctx, -6, -5, 12, 2, pink);

  // Huge iconic Fishbones shark rocket launcher!
  if (!isBack) {
    voxelBox(ctx, 6, -15 + sway * 0.4, 22, 11, metal);
    px(ctx, 21, -13 + sway * 0.4, 5, 3, '#f8fafc'); // teeth!
    px(ctx, 21, -8 + sway * 0.4, 5, 2, '#f8fafc');
    px(ctx, 16, -14 + sway * 0.4, 3, 3, '#facc15'); // shark eye
    px(ctx, 26, -11 + sway * 0.4, 4, 4, '#ff2a85'); // glowing muzzle
  }

  // Head + manic magenta eyes
  voxelBox(ctx, -9, -25, 18, 16, skin);
  poly(ctx, [[-11, -22], [-9, -31], [9, -31], [11, -22], [5, -19], [-5, -19]], hair);
  if (!isBack) {
    px(ctx, -6, -18, 4, 4, pink);
    px(ctx, 2, -18, 4, 4, pink);
    px(ctx, -5, -17, 1, 1, '#fff');
    px(ctx, 3, -17, 1, 1, '#fff');
    px(ctx, -4, -12, 8, 2, '#0f172a');
    px(ctx, -3, -12, 6, 1, '#fff');
  }
}

function drawArtorias(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 2.5) * 1.1;
  const armor = pal.shiny ? '#cbd5e1' : '#64748b';
  const cobalt = pal.shiny ? '#6366f1' : '#1d4ed8';
  const voidCol = '#090b10';
  const plume = '#38bdf8';

  drawGroundShadow(ctx, 26, 6.5, 26, '#4c1d95');
  drawGlowAura(ctx, -4, 0, 32, '#7c3aed', 0.16);

  // Flowing tattered cobalt Abyss cape
  poly(
    ctx,
    [
      [-14, -10 + breathe],
      [14, -10 + breathe],
      [22, 18],
      [10, 23],
      [2, 18],
      [-7, 24],
      [-18, 17],
    ],
    cobalt,
  );
  // Massive notched Greatsword of Artorias!
  poly(
    ctx,
    [
      [-28, -22 + breathe],
      [-20, -25 + breathe],
      [-10, 22],
      [-17, 24],
    ],
    '#94a3b8',
  );
  px(ctx, -23, -22 + breathe, 2, 34, '#e2e8f0');
  voxelBox(ctx, -20, -26 + breathe, 8, 3, '#1e293b');

  // Armored greaves & torso
  voxelBox(ctx, -10, 10, 7, 15, armor);
  voxelBox(ctx, 3, 10, 7, 15, armor);
  voxelBox(ctx, -12, -8 + breathe, 24, 19, armor);
  // Ornate engraved cobalt surcoat
  px(ctx, -6, -6 + breathe, 12, 15, cobalt);
  px(ctx, -2, -5 + breathe, 4, 13, '#cbd5e1');

  // Tall gothic wolf-knight pauldrons
  poly(ctx, [[-12, -10 + breathe], [-21, -4 + breathe], [-14, 4 + breathe], [-11, 2 + breathe]], armor);
  poly(ctx, [[12, -10 + breathe], [21, -4 + breathe], [14, 4 + breathe], [11, 2 + breathe]], armor);

  // Pointed steel helm + long flowing cyan plume
  poly(ctx, [[-8, -24 + breathe], [0, -37 + breathe], [8, -24 + breathe]], armor);
  poly(ctx, [[2, -33 + breathe], [18, -29 + breathe], [26, -12 + breathe], [18, -14 + breathe], [8, -26 + breathe]], plume);
  voxelBox(ctx, -9, -24 + breathe, 18, 15, armor);
  if (!isBack) {
    // Black hollow Abyss eye slit inside helm
    voxelBox(ctx, -6, -19 + breathe, 12, 7, voidCol, '#0d111b', false);
    px(ctx, -4, -17 + breathe, 2, 2, '#c084fc');
    px(ctx, 2, -17 + breathe, 2, 2, '#c084fc');
  }
}

function drawCyberdemon(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 3.0) * 1.4;
  const flesh = pal.shiny ? '#fbbf24' : '#b4533c';
  const fleshDark = shadeHex(flesh, 0.68);
  const metal = '#64748b';
  const darkMetal = '#1e293b';
  const horn = '#e2e8f0';

  drawGroundShadow(ctx, 29, 7, 26, '#ef4444');
  drawGlowAura(ctx, 0, -4, 34, '#ef4444', 0.16);

  // Cybernetic right leg (metal) + muscular left hoof leg
  voxelBox(ctx, -16, 10, 10, 15, metal);
  px(ctx, -18, 22, 13, 3, darkMetal);
  voxelBox(ctx, 6, 10, 10, 15, flesh);
  px(ctx, 7, 22, 9, 3, '#0f172a');

  // Massive hunched muscular ribcage & exposed wiring
  voxelBox(ctx, -19, -11 + breathe, 38, 22, flesh);
  if (!isBack) {
    // Abdominal cyber cables & red glow core
    px(ctx, -8, -4 + breathe, 16, 10, fleshDark);
    px(ctx, -5, -1 + breathe, 10, 3, '#ef4444');
    px(ctx, -2, 3 + breathe, 4, 7, metal);
    px(ctx, 3, 2 + breathe, 3, 6, '#38bdf8');
  } else {
    px(ctx, -12, -8 + breathe, 24, 12, metal);
    px(ctx, -4, -4 + breathe, 8, 6, '#ef4444');
  }

  // Iconic massive steel ROCKET LAUNCHER right arm!
  voxelBox(ctx, -31, -6 + breathe, 14, 10, darkMetal);
  px(ctx, -33, -4 + breathe, 4, 6, '#ef4444');
  px(ctx, -29, -3 + breathe, 10, 2, '#94a3b8');
  // Muscular clawed left arm
  voxelBox(ctx, 18, -8 + breathe, 9, 17, flesh);

  // Towering curved bull horns + glowing red demon skull
  poly(ctx, [[-10, -25 + breathe], [-26, -34 + breathe], [-28, -22 + breathe], [-12, -19 + breathe]], horn);
  poly(ctx, [[10, -25 + breathe], [26, -34 + breathe], [28, -22 + breathe], [12, -19 + breathe]], horn);
  voxelBox(ctx, -11, -28 + breathe, 22, 17, flesh);
  if (!isBack) {
    px(ctx, -7, -22 + breathe, 5, 3, '#fde047');
    px(ctx, 2, -22 + breathe, 5, 3, '#fde047');
    px(ctx, -6, -21 + breathe, 2, 2, '#dc2626');
    px(ctx, 3, -21 + breathe, 2, 2, '#dc2626');
    // Snarling fangs
    px(ctx, -6, -15 + breathe, 12, 3, '#0f172a');
    px(ctx, -5, -15 + breathe, 2, 2, '#fff');
    px(ctx, 3, -15 + breathe, 2, 2, '#fff');
  }
}

function drawThor(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 3.1) * 1.1;
  const steel = pal.shiny ? '#38bdf8' : '#334155';
  const cape = pal.shiny ? '#2563eb' : '#dc2626';
  const beard = '#d97706';
  const bolt = '#7dd3fc';

  drawGroundShadow(ctx, 24, 6.5, 26, '#38bdf8');
  drawGlowAura(ctx, 18, -10, 26, '#38bdf8', 0.25);

  // Flowing crimson Nordic cape
  poly(ctx, [[-14, -9 + breathe], [14, -9 + breathe], [20, 21], [-20, 21]], cape);

  // Boots + heavy steel armor
  voxelBox(ctx, -10, 11, 7, 14, steel);
  voxelBox(ctx, 3, 11, 7, 14, steel);
  voxelBox(ctx, -13, -9 + breathe, 26, 21, steel);
  // Iconic 6-disc silver breastplate
  for (let row = 0; row < 2; row += 1) {
    px(ctx, -8, -4 + row * 7 + breathe, 5, 5, '#cbd5e1');
    px(ctx, 3, -4 + row * 7 + breathe, 5, 5, '#cbd5e1');
  }
  // Bronze belt
  px(ctx, -13, 8 + breathe, 26, 3, '#b45309');

  // Mjolnir hammer raised high with crackling lightning!
  voxelBox(ctx, 15, -4 + breathe, 8, 12, '#f5c29b');
  px(ctx, 19, -15 + breathe, 3, 14, '#78350f');
  voxelBox(ctx, 13, -27 + breathe, 15, 11, '#94a3b8');
  px(ctx, 15, -26 + breathe, 11, 2, '#e2e8f0');
  if (Math.sin(t * 22) > 0) {
    px(ctx, 26, -32 + breathe, 2, 10, bolt);
    px(ctx, 24, -24 + breathe, 4, 2, '#e0f2fe');
  }

  // Head + winged silver helm + blazing thunder eyes
  voxelBox(ctx, -10, -26 + breathe, 20, 16, '#f5c29b');
  poly(ctx, [[-11, -24 + breathe], [-21, -33 + breathe], [-13, -33 + breathe], [-9, -27 + breathe]], '#e2e8f0');
  poly(ctx, [[11, -24 + breathe], [21, -33 + breathe], [13, -33 + breathe], [9, -27 + breathe]], '#e2e8f0');
  voxelBox(ctx, -11, -29 + breathe, 22, 6, '#94a3b8');
  if (!isBack) {
    px(ctx, -7, -21 + breathe, 5, 3, '#e0f2fe');
    px(ctx, 2, -21 + breathe, 5, 3, '#e0f2fe');
    // Glorious beard!
    poly(ctx, [[-9, -16 + breathe], [9, -16 + breathe], [6, -7 + breathe], [0, -5 + breathe], [-6, -7 + breathe]], beard);
  }
}

function drawHades(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const float = Math.sin(t * 2.7) * 1.4;
  const robe = pal.shiny ? '#312e81' : '#18181b';
  const flame = pal.shiny ? '#c084fc' : '#dc2626';
  const skin = '#e2e8f0';
  const gold = '#eab308';

  drawGroundShadow(ctx, 24, 6, 26, flame);
  drawGlowAura(ctx, 0, -14 + float, 30, flame, 0.2);

  // Blood-ruby Bident spear held tall
  px(ctx, 18, -32 + float, 2, 54, '#334155');
  poly(ctx, [[13, -34 + float], [15, -42 + float], [18, -35 + float], [21, -42 + float], [23, -34 + float]], flame);
  px(ctx, 16, -34 + float, 6, 3, gold);

  // Regal underworld robe with crimson laurel trim
  poly(
    ctx,
    [
      [-15, -10 + float],
      [15, -10 + float],
      [21, 24 + float],
      [-21, 24 + float],
    ],
    robe,
  );
  px(ctx, -14, -8 + float, 28, 3, gold);
  px(ctx, -4, -5 + float, 8, 25, shadeHex(flame, 0.72));
  // Flaming shoulder mantle
  poly(ctx, [[-19, -8 + float], [-10, -15 + float], [-5, -6 + float]], flame);
  poly(ctx, [[19, -8 + float], [10, -15 + float], [5, -6 + float]], flame);

  // Pale aristocratic face + flaming hair crown
  voxelBox(ctx, -9, -27 + float, 18, 17, skin);
  poly(ctx, [[-11, -24 + float], [-10, -34 + float], [-4, -30 + float], [0, -38 + float], [5, -31 + float], [11, -34 + float], [10, -24 + float]], '#1e1b4b');
  px(ctx, -10, -28 + float, 20, 2, gold);
  if (!isBack) {
    px(ctx, -6, -21 + float, 4, 2, flame);
    px(ctx, 2, -21 + float, 4, 2, flame);
    poly(ctx, [[-6, -15 + float], [6, -15 + float], [0, -8 + float]], '#0f172a');
  }
}

function drawKaido(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 2.3) * 1.4;
  const skin = pal.shiny ? '#38bdf8' : '#d8b4a0';
  const scales = pal.shiny ? '#facc15' : '#0f766e';
  const fur = '#27272a';
  const horn = '#f1f5f9';
  const red = '#b91c1c';

  drawGroundShadow(ctx, 30, 7.5, 26, '#0ea5e9');
  // Massive feathered dark captain's coat cape
  poly(ctx, [[-24, -14 + breathe], [24, -14 + breathe], [28, 22], [-28, 22]], fur);
  // Spiked Kanabo iron club
  voxelBox(ctx, -31, -24 + breathe, 7, 36, '#1e293b');
  for (let sy = -21; sy <= 6; sy += 6) {
    px(ctx, -33, sy + breathe, 2, 2, '#cbd5e1');
    px(ctx, -22, sy + breathe, 2, 2, '#cbd5e1');
  }
  // Towering legs & broad bare chest with red dragon scale tattoo
  voxelBox(ctx, -14, 12, 10, 13, '#1e1b4b');
  voxelBox(ctx, 4, 12, 10, 13, '#1e1b4b');
  voxelBox(ctx, -18, -12 + breathe, 36, 25, isBack ? fur : skin);
  if (!isBack) {
    px(ctx, -18, 6 + breathe, 36, 6, '#78350f');
    px(ctx, -6, 6 + breathe, 12, 6, '#facc15');
    // Dragon scale shoulder sleeve tattoo
    px(ctx, -17, -10 + breathe, 9, 12, scales);
    px(ctx, -15, -7 + breathe, 5, 3, red);
    // Iconic X-scar on torso
    px(ctx, 6, -3 + breathe, 2, 8, red);
    px(ctx, 3, 0 + breathe, 8, 2, red);
  }
  // Wild mane + sweeping bull horns + flowing dragon mustache
  poly(ctx, [[-11, -26 + breathe], [-26, -36 + breathe], [-21, -22 + breathe]], horn);
  poly(ctx, [[11, -26 + breathe], [26, -36 + breathe], [21, -22 + breathe]], horn);
  voxelBox(ctx, -12, -29 + breathe, 24, 18, skin);
  poly(ctx, [[-14, -29 + breathe], [0, -37 + breathe], [14, -29 + breathe], [15, -16 + breathe], [-15, -16 + breathe]], '#0f172a');
  if (!isBack) {
    voxelBox(ctx, -9, -24 + breathe, 18, 12, skin, '#0f172a', false);
    px(ctx, -6, -21 + breathe, 4, 2, '#facc15');
    px(ctx, 2, -21 + breathe, 4, 2, '#facc15');
    // Long drooping black whiskers
    poly(ctx, [[-3, -15 + breathe], [-18, -9 + breathe], [-22, 4 + breathe], [-17, 2 + breathe], [-14, -7 + breathe]], '#0f172a');
    poly(ctx, [[3, -15 + breathe], [18, -9 + breathe], [22, 4 + breathe], [17, 2 + breathe], [14, -7 + breathe]], '#0f172a');
  }
}

function drawMuzan(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const sway = Math.sin(t * 2.8) * 1.4;
  const suit = '#18181b';
  const hat = pal.shiny ? '#fef08a' : '#f8fafc';
  const whip = pal.shiny ? '#a855f7' : '#b91c1c';

  drawGroundShadow(ctx, 21, 5.5, 26, '#dc2626');
  // Dramatic whipping crimson tendrils behind him!
  poly(ctx, [[-10, -4], [-28, -22 + sway], [-22, -24 + sway], [-8, -10]], whip);
  poly(ctx, [[10, -4], [28, -18 - sway], [24, -22 - sway], [8, -8]], whip);
  poly(ctx, [[-12, 8], [-27, 4 - sway], [-25, -2 - sway], [-10, 4]], whip);
  poly(ctx, [[12, 8], [29, 10 + sway], [27, 3 + sway], [10, 4]], whip);

  // Sharp double-breasted black suit & white tie
  voxelBox(ctx, -8, 12, 6, 13, suit);
  voxelBox(ctx, 2, 12, 6, 13, suit);
  voxelBox(ctx, -11, -9, 22, 22, suit);
  if (!isBack) {
    px(ctx, -2, -9, 4, 15, '#f8fafc');
    px(ctx, -1, -6, 2, 10, '#dc2626');
  }
  // Pale face & sleek jet black curls
  voxelBox(ctx, -8, -24, 16, 15, '#f8fafc');
  // Iconic wide-brimmed white fedora with black band
  voxelBox(ctx, -16, -26, 32, 3, hat);
  voxelBox(ctx, -10, -33, 20, 7, hat);
  px(ctx, -10, -28, 20, 2, suit);
  if (!isBack) {
    // Piercing vertical-slit crimson demon eyes
    px(ctx, -5, -18, 3, 3, '#dc2626');
    px(ctx, 2, -18, 3, 3, '#dc2626');
    px(ctx, -4, -18, 1, 3, '#0f172a');
    px(ctx, 3, -18, 1, 3, '#0f172a');
  }
}

function drawSukuna(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 3.8) * 1.1;
  const hair = pal.shiny ? '#38bdf8' : '#fda4af';
  const skin = '#f5d0b5';
  const robe = '#f8fafc';
  const tattoo = '#0f172a';
  const crimson = '#dc2626';

  drawGroundShadow(ctx, 24, 6, 26, '#dc2626');
  drawGlowAura(ctx, 0, -6, 30, '#ef4444', 0.2);

  // Flowing dark hakama & open white kimono slung off shoulders
  voxelBox(ctx, -11, 10, 9, 15, '#18181b');
  voxelBox(ctx, 2, 10, 9, 15, '#18181b');
  voxelBox(ctx, -13, -9 + breathe, 26, 20, skin);
  poly(ctx, [[-13, -6 + breathe], [-21, 14 + breathe], [-8, 14 + breathe], [-5, 4 + breathe]], robe);
  poly(ctx, [[13, -6 + breathe], [21, 14 + breathe], [8, 14 + breathe], [5, 4 + breathe]], robe);
  px(ctx, -13, 8 + breathe, 26, 3, '#0f172a');
  // Iconic black cursed markings across torso
  if (!isBack) {
    px(ctx, -9, -5 + breathe, 5, 2, tattoo);
    px(ctx, 4, -5 + breathe, 5, 2, tattoo);
    px(ctx, -7, 0 + breathe, 14, 2, tattoo);
    px(ctx, -2, -2 + breathe, 4, 8, tattoo);
  }
  // Spiky pale-pink hair + 4 eyes + facial cursed markings
  voxelBox(ctx, -10, -26 + breathe, 20, 17, skin);
  poly(ctx, [[-12, -23 + breathe], [-10, -34 + breathe], [-3, -30 + breathe], [1, -37 + breathe], [6, -30 + breathe], [12, -33 + breathe], [11, -23 + breathe]], hair);
  if (!isBack) {
    // Upper + lower cursed eyes!
    px(ctx, -7, -20 + breathe, 4, 2, crimson);
    px(ctx, 3, -20 + breathe, 4, 2, crimson);
    px(ctx, -7, -17 + breathe, 3, 2, crimson);
    px(ctx, 4, -17 + breathe, 3, 2, crimson);
    px(ctx, -3, -25 + breathe, 6, 2, tattoo);
    px(ctx, -8, -14 + breathe, 3, 1, tattoo);
    px(ctx, 5, -14 + breathe, 3, 1, tattoo);
  }
}

function drawAizen(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const float = Math.sin(t * 2.2) * 1.1;
  const white = pal.shiny ? '#fef9c3' : '#f8fafc';
  const sash = pal.shiny ? '#38bdf8' : '#7c3aed';
  const hair = '#451a03';
  const gold = '#eab308';

  drawGroundShadow(ctx, 22, 5.5, 26, '#fde047');
  drawGlowAura(ctx, 0, -4 + float, 32, '#fde047', 0.22);

  // Clean minimalist white Hueco Mundo Arrancar robes
  poly(ctx, [[-13, -9 + float], [13, -9 + float], [19, 24 + float], [-19, 24 + float]], white);
  px(ctx, -15, 7 + float, 30, 5, sash);
  px(ctx, -15, 9 + float, 30, 1, '#0f172a');
  // Glowing Hogyoku gem centered in chest!
  if (!isBack) {
    voxelBox(ctx, -3, -3 + float, 6, 6, '#38bdf8', '#0f172a', false);
    px(ctx, -1, -1 + float, 2, 2, '#fff');
  }
  // Sharp spiritual pressure diamond shards orbiting slowly
  const ang = t * 2.1;
  px(ctx, Math.cos(ang) * 24, -4 + Math.sin(ang) * 6, 3, 5, gold);
  px(ctx, Math.cos(ang + Math.PI) * 24, -4 + Math.sin(ang + Math.PI) * 6, 3, 5, gold);

  // Slicked-back brunette hair + calm calculating eyes
  voxelBox(ctx, -9, -26 + float, 18, 17, '#f5d0b5');
  poly(ctx, [[-10, -24 + float], [-10, -33 + float], [10, -33 + float], [10, -24 + float], [6, -26 + float], [-4, -22 + float]], hair);
  if (!isBack) {
    px(ctx, -6, -19 + float, 4, 2, '#334155');
    px(ctx, 2, -19 + float, 4, 2, '#334155');
    px(ctx, -4, -13 + float, 8, 1, '#7c2d12');
  }
}

// ---------------------------------------------------------------------------
// BESPOKE 1:1 NAMESAKE SPRITES — Creators & Iconic Crossovers
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// SHOE0NHEAD — Wry Internet Commentator (Emiru/Ironmouse Hourglass Polish)
//   Normal: Long espresso-brunette waves w/ blunt bangs, black satin hair
//           ribbon, literal red-and-white high-top sneaker perched on head,
//           cropped matte-black leather moto jacket over snug white tee,
//           charcoal skater skirt/shorts, thigh-high tights & combat boots,
//           studio condenser mic w/ red ON-AIR LED, winged eyeliner & smirk!
//   Shiny:  Electric sky-blue moto jacket, pastel-pink satin ribbon,
//           cobalt-blue high-top sneaker & cyan ON-AIR mic glow!
// ---------------------------------------------------------------------------
function drawShoe0nHead(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 2.8) * 0.9;
  const hairSway = Math.sin(t * 2.3) * 1.1;
  const micBlink = Math.sin(t * 4.2) > -0.2;
  const sh = pal.shiny;

  const skin = '#f7ded4';
  const skinShade = '#dcafa2';
  const hair = '#2e1b14';
  const hairMid = '#1f110c';
  const hairHi = '#59372a';
  const jacket = sh ? '#0284c7' : '#14151c';
  const jacketMid = sh ? '#38bdf8' : '#262936';
  const jacketHi = sh ? '#bae6fd' : '#4b5268';
  const skirt = sh ? '#1e293b' : '#18181f';
  const sneaker = sh ? '#2563eb' : '#dc2626';
  const sneakerDeep = sh ? '#1e3a8a' : '#991b1b';
  const ribbon = sh ? '#f472b6' : '#18181b';
  const ribbonHi = sh ? '#fbcfe8' : '#3f3f46';
  const micLed = sh ? '#22d3ee' : '#ef4444';

  spGroundShadow(ctx, 20, 5.2, 25, sh ? '#38bdf8' : '#ef4444');
  spGlowAura(ctx, 0, -4 + bob, 26, sh ? '#38bdf8' : '#dc2626', 0.14);

  // --- STUDIO CONDENSER MIC ON ARTICULATED BOOM ARM (viewer right) ---
  spLine(ctx, 22, 24, 21, 5, '#1e293b', 2.4);
  spLine(ctx, 21, 5, 18, 0 + bob * 0.3, '#334155', 2.2);
  spVbox(ctx, 15, -7 + bob * 0.3, 6, 9, '#94a3b8');
  spPx(ctx, 16, -6 + bob * 0.3, 4, 4, '#334155'); // grille mesh
  spPx(ctx, 16, -4 + bob * 0.3, 4, 1, '#64748b');
  spPx(ctx, 17, 0 + bob * 0.3, 2, 1, micBlink ? micLed : '#450a0a'); // ON AIR LED!

  // --- LONG CASCADING WAVY ESPRESSO-BRUNETTE HAIR (behind torso) ---
  spPoly(
    ctx,
    [
      [-12, -22 + bob],
      [12, -22 + bob],
      [15 + hairSway * 0.4, -2 + bob],
      [13 + hairSway * 0.6, 8 + bob],
      [7, 4 + bob],
      [-7, 4 + bob],
      [-13 + hairSway * 0.6, 8 + bob],
      [-15 + hairSway * 0.4, -2 + bob],
    ],
    hairMid,
  );

  // --- SCULPTED LEGS, SHEER DARK THIGH-HIGHS & CHUNKY COMBAT BOOTS (flush y = 25) ---
  spPoly(ctx, [[-10, 8 + bob * 0.4], [-2, 8 + bob * 0.4], [-3, 15], [-11, 15]], skin);
  spPx(ctx, -9, 10 + bob * 0.3, 2, 3, '#fff5f0');
  spPx(ctx, -4, 10 + bob * 0.3, 1, 4, skinShade);
  spPoly(ctx, [[2, 8 + bob * 0.4], [10, 8 + bob * 0.4], [11, 15], [3, 15]], skin);
  spPx(ctx, 7, 10 + bob * 0.3, 2, 3, '#fff5f0');
  spPx(ctx, 3, 10 + bob * 0.3, 1, 4, skinShade);

  // Matte dark thigh-high tights
  spPoly(ctx, [[-11, 14], [-3, 14], [-4, 21], [-11, 21]], '#1f1d28');
  spPx(ctx, -10, 14, 2, 6, '#383447');
  spPoly(ctx, [[3, 14], [11, 14], [11, 21], [4, 21]], '#1f1d28');
  spPx(ctx, 8, 14, 2, 6, '#383447');

  // Chunky matte-black lace-up combat boots grounded at y = 25
  spVbox(ctx, -12, 20, 7, 5, '#111218');
  spPx(ctx, -10, 21, 3, 1, '#94a3b8'); // buckle/lace glint
  spPx(ctx, -12, 24, 7, 1, '#27272a');
  spVbox(ctx, 5, 20, 7, 5, '#111218');
  spPx(ctx, 7, 21, 3, 1, '#94a3b8');
  spPx(ctx, 5, 24, 7, 1, '#27272a');

  // --- WIDE CURVY HIPS & HIGH-WAISTED CHARCOAL/DENIM SKIRT ---
  spPoly(
    ctx,
    [
      [-7, 1 + bob * 0.7],
      [7, 1 + bob * 0.7],
      [13, 10 + bob * 0.4],
      [5, 11 + bob * 0.4],
      [0, 10 + bob * 0.4],
      [-5, 11 + bob * 0.4],
      [-13, 10 + bob * 0.4],
    ],
    skirt,
  );
  spLine(ctx, -5, 2 + bob * 0.7, -7, 10 + bob * 0.4, '#333447', 1.2);
  spLine(ctx, 5, 2 + bob * 0.7, 7, 10 + bob * 0.4, '#333447', 1.2);
  // Leather belt & crisp silver buckle
  spPx(ctx, -7, 1 + bob * 0.7, 14, 2, '#09090b');
  spPx(ctx, -2, 1 + bob * 0.7, 4, 2, '#cbd5e1');
  spPx(ctx, -1, 1 + bob * 0.7, 2, 1, '#09090b');

  // --- NARROW CINCHED WAIST & BOMBASTIC SNUG WHITE TEE + CROPPED MOTO JACKET ---
  spPoly(
    ctx,
    [
      [-8, -10 + bob],
      [8, -10 + bob],
      [10, -5 + bob],
      [6, 1 + bob],
      [-6, 1 + bob],
      [-10, -5 + bob],
    ],
    '#f1f5f9',
  );
  if (!isBack) {
    // Sculpted hourglass white graphic tee bust
    spEllipse(ctx, -4.0, -5.5 + bob, 4.7, 4.1, '#f8fafc', '#0d111b', 0.9);
    spEllipse(ctx, 4.0, -5.5 + bob, 4.7, 4.1, '#f8fafc', '#0d111b', 0.9);
    spPx(ctx, -7, -2 + bob, 6, 1, '#cbd5e1');
    spPx(ctx, 1, -2 + bob, 6, 1, '#cbd5e1');
    spPx(ctx, -6, -8 + bob, 4, 1, '#ffffff');
    spPx(ctx, 2, -8 + bob, 4, 1, '#ffffff');
    // Subtle tiny red sneaker-heart graphic emblem on shirt center
    spPx(ctx, -2, -5 + bob, 4, 2, sneaker);
    spPx(ctx, -2, -3 + bob, 4, 1, '#94a3b8');

    // Open cropped leather moto jacket framing waist & bust!
    spPoly(ctx, [[-12, -11 + bob], [-5, -10 + bob], [-5, 0 + bob], [-11, -1 + bob]], jacket);
    spPoly(ctx, [[12, -11 + bob], [5, -10 + bob], [5, 0 + bob], [11, -1 + bob]], jacket);
    spLine(ctx, -5, -10 + bob, -5, -1 + bob, jacketHi, 1.1); // metallic lapel zip
    spLine(ctx, 5, -10 + bob, 5, -1 + bob, jacketHi, 1.1);
    spPx(ctx, -10, -8 + bob, 3, 1, jacketMid);
    spPx(ctx, 7, -8 + bob, 3, 1, jacketMid);
    // Minimal dark choker necklace
    spPx(ctx, -4, -11 + bob, 8, 1, '#09090b');
    spPx(ctx, -1, -10 + bob, 2, 1, '#cbd5e1');
  } else {
    // Cropped moto jacket back panel & waist belt strap
    spPoly(ctx, [[-12, -11 + bob], [12, -11 + bob], [9, 0 + bob], [-9, 0 + bob]], jacket);
    spPx(ctx, -8, -9 + bob, 16, 2, jacketMid);
    spPx(ctx, -7, -2 + bob, 14, 1, jacketHi);
  }

  // Fitted leather moto sleeves & confident sassy pose
  spPoly(ctx, [[-11, -10 + bob], [-16, -6 + bob], [-15, 2 + bob], [-10, 2 + bob], [-10, -4 + bob]], jacket);
  spPx(ctx, -14, -6 + bob, 2, 5, jacketHi);
  spPx(ctx, -11, 2 + bob, 3, 2, skin); // hand resting casually at hip
  spPoly(ctx, [[11, -10 + bob], [16, -6 + bob], [15, 1 + bob], [10, 1 + bob], [10, -4 + bob]], jacket);
  spPx(ctx, 13, -6 + bob, 2, 5, jacketHi);
  spPx(ctx, 12, 0 + bob, 3, 2, skin);

  // --- SCULPTED ANIME HEAD ---
  spEllipse(ctx, 0, -18.5 + bob, 7.9, 7.5, skin);

  // Iconic blunt straight-across brunette bangs & cheek-framing waves
  spPoly(
    ctx,
    [
      [-10, -21 + bob],
      [-8, -26 + bob],
      [0, -27 + bob],
      [8, -26 + bob],
      [10, -21 + bob],
      [11, -11 + bob],
      [8, -11 + bob],
      [7, -20 + bob],
      [-7, -20 + bob],
      [-8, -11 + bob],
      [-11, -11 + bob],
    ],
    hair,
  );
  // Crisp glossy anime hair-band highlight across blunt bangs
  spPx(ctx, -7, -24 + bob, 14, 2, hairHi);
  spPx(ctx, -8, -20 + bob, 16, 1, hairMid);

  // Cute satin hair ribbon tucked neatly beside bangs
  spPoly(ctx, [[6, -24 + bob], [12, -26 + bob], [11, -21 + bob]], ribbon);
  spPoly(ctx, [[6, -24 + bob], [11, -20 + bob], [8, -18 + bob]], ribbonHi, '#0d111b', 0.7);
  spPx(ctx, 6, -24 + bob, 2, 2, ribbonHi);

  // --- LITERAL ICONIC RED & WHITE HIGH-TOP SNEAKER BALANCED ON HER HEAD! ---
  // Canvas upper angled slightly jauntily
  spPoly(
    ctx,
    [
      [-10, -34 + bob],
      [0, -34 + bob],
      [3, -29 + bob],
      [9, -29 + bob],
      [9, -26 + bob],
      [-10, -26 + bob],
    ],
    sneaker,
  );
  spPx(ctx, -9, -33 + bob, 4, 3, sneakerDeep);
  // Crisp white rubber midsole, toe cap & dangling laces!
  spPx(ctx, -11, -27 + bob, 21, 2, '#f8fafc');
  spEllipse(ctx, 7.5, -28 + bob, 2.2, 1.8, '#f8fafc', '#0d111b', 0.8);
  spLine(ctx, -2, -33 + bob, 2, -29 + bob, '#f8fafc', 1.1);
  spLine(ctx, 0, -33 + bob, 3, -30 + bob, '#f8fafc', 1.0);
  // Little circular ankle star badge on sneaker
  spEllipse(ctx, -6, -30.5 + bob, 1.8, 1.8, '#f8fafc', '#0d111b', 0.6);
  spPx(ctx, -6, -31 + bob, 1, 1, sneaker);

  if (isBack) {
    // Rich cascading wavy espresso-brunette hair from rear angle!
    spPoly(
      ctx,
      [
        [-11, -24 + bob],
        [11, -24 + bob],
        [14 + hairSway * 0.4, -2 + bob],
        [12 + hairSway * 0.6, 8 + bob],
        [0, 6 + bob],
        [-12 + hairSway * 0.6, 8 + bob],
        [-14 + hairSway * 0.4, -2 + bob],
      ],
      hair,
    );
    spPx(ctx, -8, -21 + bob, 16, 2, hairHi);
    spPx(ctx, -10, -10 + bob, 20, 2, hairMid);
    // Heel tab of sneaker visible from behind
    spPx(ctx, -9, -33 + bob, 2, 6, '#f8fafc');
  } else {
    // Signature bold WINGED BLACK EYELINER & deadpan smoky-hazel side-eye!
    spLine(ctx, -7, -18.5 + bob, -2, -18.0 + bob, '#09090b', 1.8);
    spLine(ctx, 2, -18.0 + bob, 7, -18.5 + bob, '#09090b', 1.8);
    spPx(ctx, -5, -17.5 + bob, 3, 2, '#64748b');
    spPx(ctx, 2, -17.5 + bob, 3, 2, '#64748b');
    spPx(ctx, -5, -17.5 + bob, 1, 2, '#09090b'); // sly side-eye look
    spPx(ctx, 2, -17.5 + bob, 1, 2, '#09090b');
    spPx(ctx, -4, -17.5 + bob, 1, 1, '#f8fafc');
    spPx(ctx, 3, -17.5 + bob, 1, 1, '#f8fafc');
    // Subtle cheek blush
    spPx(ctx, -6, -14.5 + bob, 2, 1, '#f4a9a8');
    spPx(ctx, 4, -14.5 + bob, 2, 1, '#f4a9a8');
    // Wry unbothered rose half-smirk
    spLine(ctx, -2.5, -13 + bob, 2, -13.5 + bob, '#9f1239', 1.1);
    spPx(ctx, 2, -14 + bob, 1, 1, '#be123c');
  }

  spFourPointStar(ctx, -17, -23 + hairSway * 0.4, 2.0, sh ? '#7dd3fc' : '#f8fafc');
  spFourPointStar(ctx, 19, -15 - hairSway * 0.4, 1.8, micLed);
}

function drawTechnoblade(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 2.8) * 1.1;
  const robe = pal.shiny ? '#2563eb' : '#b91c1c';
  const fur = '#f8fafc';
  const pig = '#f9a8d4';
  const gold = '#facc15';

  drawGroundShadow(ctx, 24, 6, 26, '#facc15');
  // Iconic diamond sword!
  poly(ctx, [[16, -24 + breathe], [22, -28 + breathe], [26, -20 + breathe], [15, 6 + breathe], [11, 4 + breathe]], '#38bdf8');
  px(ctx, 13, 3 + breathe, 8, 3, '#78350f');

  // Royal crimson cape + snowy ermine trim
  poly(ctx, [[-14, -10 + breathe], [14, -10 + breathe], [19, 24], [-19, 24]], robe);
  voxelBox(ctx, -14, -9 + breathe, 28, 5, fur);
  px(ctx, -12, -7 + breathe, 2, 2, '#0f172a');
  px(ctx, 0, -7 + breathe, 2, 2, '#0f172a');
  px(ctx, 10, -7 + breathe, 2, 2, '#0f172a');

  // Iconic Minecraft pig-king square voxel head + jeweled gold crown!
  voxelBox(ctx, -11, -26 + breathe, 22, 18, pig);
  voxelBox(ctx, -11, -33 + breathe, 22, 7, gold);
  px(ctx, -8, -36 + breathe, 3, 4, gold);
  px(ctx, -1, -37 + breathe, 3, 5, gold);
  px(ctx, 6, -36 + breathe, 3, 4, gold);
  px(ctx, -6, -31 + breathe, 3, 3, '#ef4444');
  px(ctx, 3, -31 + breathe, 3, 3, '#38bdf8');
  if (!isBack) {
    px(ctx, -9, -19 + breathe, 4, 3, '#0f172a');
    px(ctx, 5, -19 + breathe, 4, 3, '#0f172a');
    voxelBox(ctx, -5, -15 + breathe, 10, 5, '#f472b6', '#9d174d', false);
    px(ctx, -3, -13 + breathe, 2, 2, '#831843');
    px(ctx, 1, -13 + breathe, 2, 2, '#831843');
  }
}

function drawVsauceMichael(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 2.5) * 1.1;
  const jacket = pal.shiny ? '#ca8a04' : '#334155';
  const skin = '#f5c6a5';
  const beard = '#451a03';

  drawGroundShadow(ctx, 20, 5.5, 26, '#38bdf8');
  // Floating glowing question mark hologram!
  px(ctx, 17, -26 + bob * 2, 6, 2, '#facc15');
  px(ctx, 21, -24 + bob * 2, 2, 5, '#facc15');
  px(ctx, 18, -19 + bob * 2, 3, 2, '#facc15');
  px(ctx, 18, -14 + bob * 2, 3, 3, '#facc15');

  // Blazer & crisp collared shirt
  voxelBox(ctx, -11, -7 + bob, 22, 21, jacket);
  voxelBox(ctx, -8, 14, 6, 11, '#0f172a');
  voxelBox(ctx, 2, 14, 6, 11, '#0f172a');
  if (!isBack) px(ctx, -4, -7 + bob, 8, 13, '#38bdf8');

  // Iconic bald dome, dark thick-rimmed glasses, & neat beard
  voxelBox(ctx, -9, -26 + bob, 18, 18, skin);
  px(ctx, -5, -25 + bob, 6, 2, '#fde8d7');
  if (!isBack) {
    voxelBox(ctx, -8, -19 + bob, 7, 5, '#f8fafc', '#0f172a', false);
    voxelBox(ctx, 1, -19 + bob, 7, 5, '#f8fafc', '#0f172a', false);
    px(ctx, -6, -18 + bob, 3, 3, '#1e293b');
    px(ctx, 3, -18 + bob, 3, 3, '#1e293b');
    px(ctx, -1, -18 + bob, 2, 2, '#0f172a');
    poly(ctx, [[-8, -14 + bob], [8, -14 + bob], [6, -7 + bob], [-6, -7 + bob]], beard);
  }
}

function drawTrogdor(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const pulse = Math.sin(t * 5) * 1.4;
  const green = pal.shiny ? '#fde047' : '#22c55e';
  const flame = '#f97316';

  drawGroundShadow(ctx, 25, 6, 26, '#f97316');
  // S-shaped serpentine dragon body
  poly(ctx, [[-8, 22], [12, 18], [16, 4], [-2, -6], [-6, -24]], green);
  poly(ctx, [[0, 22], [20, 14], [22, -2], [4, -10], [2, -24]], shadeHex(green, 0.8));
  // One HUGE beefy arm coming out the back of his neck!
  voxelBox(ctx, -26, -18, 18, 9, green);
  voxelBox(ctx, -28, -22, 8, 12, '#16a34a');
  px(ctx, -31, -20, 3, 2, '#fff');
  px(ctx, -31, -14, 3, 2, '#fff');
  // Consummate V's spines
  px(ctx, 18, 2, 4, 4, '#facc15');
  px(ctx, 16, 10, 4, 4, '#facc15');
  // Dragon head + angry brow + fire jet!
  voxelBox(ctx, -10, -32, 20, 12, green);
  if (!isBack) {
    px(ctx, -1, -29, 4, 3, '#fff');
    px(ctx, 1, -28, 2, 2, '#0f172a');
    poly(ctx, [[10, -28], [26, -34 + pulse], [29, -24], [22, -22 - pulse], [10, -22]], flame);
    px(ctx, 14, -26, 8, 4, '#fef08a');
  }
}

function drawAdamSmasher(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 2.2) * 0.9;
  const gunmetal = pal.shiny ? '#38bdf8' : '#27272a';
  const plate = '#3f3f46';
  const red = '#ef4444';

  drawGroundShadow(ctx, 29, 7, 26, '#ef4444');
  // Shoulder missile pod
  voxelBox(ctx, -26, -24 + breathe, 14, 14, '#18181b');
  px(ctx, -24, -21 + breathe, 3, 3, red);
  px(ctx, -19, -21 + breathe, 3, 3, red);
  px(ctx, -24, -16 + breathe, 3, 3, '#facc15');
  // Hulking borg frame
  voxelBox(ctx, -16, 10, 11, 15, gunmetal);
  voxelBox(ctx, 5, 10, 11, 15, gunmetal);
  voxelBox(ctx, -20, -12 + breathe, 40, 24, gunmetal);
  voxelBox(ctx, -14, -8 + breathe, 28, 12, plate);
  // Hydraulic arms + HMG cannon
  voxelBox(ctx, -28, -4 + breathe, 9, 18, plate);
  voxelBox(ctx, 19, -4 + breathe, 11, 16, '#18181b');
  px(ctx, 24, -2 + breathe, 9, 3, '#64748b');
  // Pale cyber skull head with glowing red optics
  voxelBox(ctx, -9, -26 + breathe, 18, 14, '#cbd5e1');
  voxelBox(ctx, -10, -28 + breathe, 20, 4, gunmetal);
  if (!isBack) {
    px(ctx, -6, -21 + breathe, 4, 3, red);
    px(ctx, 2, -21 + breathe, 4, 3, red);
  }
}

function drawMario(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 4.2) * 1.1;
  const red = pal.shiny ? '#22c55e' : '#dc2626';
  const blue = '#1d4ed8';
  const skin = '#f5c29b';
  const stache = '#451a03';

  drawGroundShadow(ctx, 20, 5.5, 26, red);
  voxelBox(ctx, -10, 16, 8, 8, '#78350f');
  voxelBox(ctx, 2, 16, 8, 8, '#78350f');
  voxelBox(ctx, -11, 2 + bob, 22, 15, blue);
  voxelBox(ctx, -12, -8 + bob, 24, 12, red);
  voxelBox(ctx, -9, -6 + bob, 18, 12, blue);
  if (!isBack) {
    px(ctx, -7, -2 + bob, 3, 3, '#facc15');
    px(ctx, 4, -2 + bob, 3, 3, '#facc15');
  }
  voxelBox(ctx, -18, -4 + bob, 6, 9, red);
  voxelBox(ctx, 12, -4 + bob, 6, 9, red);
  voxelBox(ctx, -20, 3 + bob, 6, 6, '#f8fafc');
  voxelBox(ctx, 14, 3 + bob, 6, 6, '#f8fafc');
  voxelBox(ctx, -9, -24 + bob, 18, 16, skin);
  voxelBox(ctx, -12, -31 + bob, 24, 8, red);
  if (!isBack) {
    px(ctx, -3, -30 + bob, 6, 5, '#f8fafc');
    px(ctx, -1, -29 + bob, 2, 3, red);
    px(ctx, -6, -20 + bob, 3, 4, '#0f172a');
    px(ctx, 3, -20 + bob, 3, 4, '#0f172a');
    voxelBox(ctx, -3, -17 + bob, 6, 4, '#e8a27a', '#0f172a', false);
    px(ctx, -8, -14 + bob, 16, 3, stache);
  }
}

function drawGanondorf(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 2.5) * 1.1;
  const armor = '#1e293b';
  const skin = pal.shiny ? '#38bdf8' : '#3f5a4a';
  const hair = '#b91c1c';
  const gold = '#eab308';

  drawGroundShadow(ctx, 25, 6.5, 26, '#a855f7');
  poly(ctx, [[-15, -10 + breathe], [15, -10 + breathe], [22, 23], [-22, 23]], '#581c87');
  voxelBox(ctx, -13, -10 + breathe, 26, 22, armor);
  px(ctx, -10, -8 + breathe, 20, 3, gold);
  px(ctx, -5, -4 + breathe, 10, 12, '#7f1d1d');
  voxelBox(ctx, -11, 12, 9, 13, armor);
  voxelBox(ctx, 2, 12, 9, 13, armor);
  voxelBox(ctx, -10, -27 + breathe, 20, 17, skin);
  poly(ctx, [[-13, -22 + breathe], [-10, -35 + breathe], [10, -35 + breathe], [13, -22 + breathe]], hair);
  px(ctx, -10, -26 + breathe, 20, 2, gold);
  px(ctx, -2, -29 + breathe, 4, 4, '#dc2626');
  if (!isBack) {
    px(ctx, -6, -20 + breathe, 4, 3, '#facc15');
    px(ctx, 2, -20 + breathe, 4, 3, '#facc15');
    px(ctx, -10, -14 + breathe, 20, 5, hair);
  }
}

function drawFrieza(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const float = Math.sin(t * 3.6) * 1.8;
  const white = '#f8fafc';
  const bio = pal.shiny ? '#facc15' : '#9333ea';

  drawGroundShadow(ctx, 19, 5, 26, bio);
  drawGlowAura(ctx, 0, -4 + float, 28, bio, 0.22);
  // Long whip tail
  poly(ctx, [[6, 12 + float], [26, 16 + float], [28, 8 + float], [24, 14 + float], [6, 18 + float]], white);
  voxelBox(ctx, -9, 10 + float, 6, 14, white);
  voxelBox(ctx, 3, 10 + float, 6, 14, white);
  voxelBox(ctx, -10, -8 + float, 20, 19, white);
  voxelBox(ctx, -5, -4 + float, 10, 7, bio, '#0f172a', false);
  voxelBox(ctx, -10, -26 + float, 20, 17, white);
  voxelBox(ctx, -7, -27 + float, 14, 7, bio, '#0f172a', false);
  if (!isBack) {
    px(ctx, -6, -18 + float, 4, 3, '#dc2626');
    px(ctx, 2, -18 + float, 4, 3, '#dc2626');
    px(ctx, -5, -13 + float, 10, 2, bio);
  }
}

function drawCell(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 3.1) * 1.1;
  const green = pal.shiny ? '#38bdf8' : '#4d7c0f';
  const dark = '#1a2e05';
  const wing = '#0f172a';

  drawGroundShadow(ctx, 24, 6, 26, '#84cc16');
  poly(ctx, [[-12, -10 + breathe], [-28, -22 + breathe], [-24, 10 + breathe], [-12, 8 + breathe]], wing);
  poly(ctx, [[12, -10 + breathe], [28, -22 + breathe], [24, 10 + breathe], [12, 8 + breathe]], wing);
  voxelBox(ctx, -10, 10, 8, 15, dark);
  voxelBox(ctx, 2, 10, 8, 15, dark);
  voxelBox(ctx, -12, -9 + breathe, 24, 20, green);
  px(ctx, -7, -5 + breathe, 3, 3, dark);
  px(ctx, 4, -4 + breathe, 3, 3, dark);
  px(ctx, -2, 3 + breathe, 4, 4, dark);
  // Iconic V-shaped Perfect Cell crown!
  poly(ctx, [[-11, -24 + breathe], [-16, -39 + breathe], [-5, -30 + breathe], [5, -30 + breathe], [16, -39 + breathe], [11, -24 + breathe]], dark);
  voxelBox(ctx, -10, -25 + breathe, 20, 16, '#f8fafc');
  if (!isBack) {
    px(ctx, -6, -19 + breathe, 4, 3, '#dc2626');
    px(ctx, 2, -19 + breathe, 4, 3, '#dc2626');
    px(ctx, -9, -15 + breathe, 2, 6, '#7c3aed');
    px(ctx, 7, -15 + breathe, 2, 6, '#7c3aed');
  }
}

function drawBuu(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const wobble = Math.sin(t * 4.4) * 1.6;
  const pink = pal.shiny ? '#38bdf8' : '#f472b6';
  const cape = '#7e22ce';

  drawGroundShadow(ctx, 24, 6.5, 26, pink);
  poly(ctx, [[-15, -10 + wobble], [15, -10 + wobble], [22, 18], [-22, 18]], cape);
  voxelBox(ctx, -16, 12, 11, 12, '#f8fafc');
  voxelBox(ctx, 5, 12, 11, 12, '#f8fafc');
  voxelBox(ctx, -15, -10 + wobble, 30, 23, pink);
  px(ctx, -15, 7 + wobble, 30, 5, '#0f172a');
  voxelBox(ctx, -5, 6 + wobble, 10, 7, '#facc15', '#0f172a', false);
  px(ctx, -2, 8 + wobble, 4, 3, '#0f172a');
  // Head tentacle antenna!
  poly(ctx, [[-4, -27 + wobble], [14, -36 + wobble], [18, -28 + wobble], [6, -24 + wobble]], pink);
  voxelBox(ctx, -11, -26 + wobble, 22, 16, pink);
  if (!isBack) {
    px(ctx, -7, -20 + wobble, 5, 2, '#0f172a');
    px(ctx, 2, -20 + wobble, 5, 2, '#0f172a');
    px(ctx, -5, -15 + wobble, 10, 2, '#9d174d');
  }
}

function drawMasterHand(ctx: CanvasRenderingContext2D, _pal: SpritePalette, _isBack: boolean, t: number): void {
  const float = Math.sin(t * 2.8) * 3.0;
  drawGroundShadow(ctx, 22, 6, 26, '#e2e8f0');
  drawGlowAura(ctx, 0, -4 + float, 30, '#e0f2fe', 0.22);
  // Crisp floating white leather master glove!
  voxelBox(ctx, -14, -2 + float, 28, 22, '#f8fafc');
  voxelBox(ctx, -13, 18 + float, 26, 6, '#e2e8f0');
  // Four upright fingers + opposable thumb
  voxelBox(ctx, -14, -24 + float, 6, 22, '#f8fafc');
  voxelBox(ctx, -7, -29 + float, 6, 27, '#f8fafc');
  voxelBox(ctx, 0, -27 + float, 6, 25, '#f8fafc');
  voxelBox(ctx, 7, -21 + float, 6, 19, '#f8fafc');
  voxelBox(ctx, -23, -6 + float, 9, 14, '#f8fafc');
  // Glove seam lines
  px(ctx, -6, 2 + float, 2, 10, '#cbd5e1');
  px(ctx, 1, 2 + float, 2, 10, '#cbd5e1');
  px(ctx, 7, 4 + float, 2, 8, '#cbd5e1');
}

function drawChaos(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const pulse = Math.sin(t * 5) * 1.5;
  const water = pal.shiny ? '#fbbf24' : '#0284c7';
  const bright = pal.shiny ? '#fef08a' : '#7dd3fc';

  drawGroundShadow(ctx, 22, 6, 26, bright);
  drawGlowAura(ctx, 0, -6, 32, bright, 0.28);
  poly(ctx, [[-11, -24], [-25, -28 + pulse], [-15, -12]], water);
  poly(ctx, [[11, -24], [25, -28 - pulse], [15, -12]], water);
  voxelBox(ctx, -10, 10, 7, 15, water);
  voxelBox(ctx, 3, 10, 7, 15, water);
  voxelBox(ctx, -12, -10, 24, 21, water);
  // Floating glowing pink Chaos brain nucleus
  voxelBox(ctx, -4, -5, 8, 9, '#ec4899', '#0284c7', false);
  px(ctx, -2, -3, 4, 4, '#fdf2f8');
  voxelBox(ctx, -11, -26, 22, 16, water);
  px(ctx, -8, -24, 16, 2, bright);
  if (!isBack) {
    px(ctx, -7, -19, 5, 4, '#22c55e');
    px(ctx, 2, -19, 5, 4, '#22c55e');
    px(ctx, -5, -18, 2, 2, '#fef08a');
    px(ctx, 3, -18, 2, 2, '#fef08a');
  }
}

function drawDoflamingo(ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number): void {
  const sway = Math.sin(t * 3) * 1.4;
  const pink = pal.shiny ? '#38bdf8' : '#ec4899';
  const skin = '#f5c6a5';
  const hair = '#fde047';

  drawGroundShadow(ctx, 26, 6.5, 26, pink);
  // Huge iconic fluffy pink flamingo feather coat!
  poly(
    ctx,
    [
      [-22, -14 + sway * 0.3],
      [22, -14 + sway * 0.3],
      [27, 8],
      [21, 20],
      [14, 14],
      [-14, 14],
      [-21, 20],
      [-27, 8],
    ],
    pink,
  );
  px(ctx, -20, -10, 40, 3, '#f9a8d4');
  // White shirt & striped maroon pants
  voxelBox(ctx, -9, -8, 18, 20, '#f8fafc');
  voxelBox(ctx, -9, 12, 7, 13, '#881337');
  voxelBox(ctx, 2, 12, 7, 13, '#881337');
  voxelBox(ctx, -9, -25, 18, 16, skin);
  poly(ctx, [[-11, -24], [-8, -32], [0, -34], [8, -32], [11, -24]], hair);
  if (!isBack) {
    // Signature sharp red spiky sunglasses!
    poly(ctx, [[-12, -21], [-1, -18], [-3, -15], [-10, -16]], '#dc2626');
    poly(ctx, [[12, -21], [1, -18], [3, -15], [10, -16]], '#dc2626');
    px(ctx, -4, -12, 8, 2, '#0f172a');
    px(ctx, -3, -12, 6, 1, '#fff');
  }
}

const BESPOKE_SPRITES: Record<
  string,
  (ctx: CanvasRenderingContext2D, pal: SpritePalette, isBack: boolean, t: number) => void
> = {
  // 3 Starters
  nin_boss_bowser: drawBowser,
  sg_boss_metal_sonic: drawMetalSonic,
  hk_boss_hollow_knight: drawHollowKnight,
  // 10 Gym Leaders
  sg_boss_eggman: drawEggman,
  arc_boss_jinx_boss: drawJinx,
  ds_artorias: drawArtorias,
  dm_boss_cyberdemon: drawCyberdemon,
  ps_boss_thor: drawThor,
  hd_boss_hades: drawHades,
  op_boss_kaido: drawKaido,
  kny_boss_muzan: drawMuzan,
  jjk_boss_sukuna: drawSukuna,
  bl_boss_aizen: drawAizen,
  // Creators & Iconic Crossovers
  shoeonhead: drawShoe0nHead,
  ironmouse: drawIronmouseUpgraded,
  technoblade: drawTechnoblade,
  vsauce_michael: drawVsauceMichael,
  hr_boss_trogdor: drawTrogdor,
  cp_boss_smasher: drawAdamSmasher,
  nin_boss_ganondorf: drawGanondorf,
  db_boss_frieza: drawFrieza,
  db_boss_cell: drawCell,
  db_boss_kid_buu: drawBuu,
  db_boss_majin_buu: drawBuu,
  nin_boss_master_hand: drawMasterHand,
  sg_boss_chaos_zero: drawChaos,
  op_boss_doflamingo: drawDoflamingo,
  // Expanded Iconic Bosses & Creators (Batch 2: +25 -> 52 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_EXTRA,
  // Expanded Iconic Bosses Across Remaining Universes (Batch 3: +25 -> 77 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_EXPANSION,
  // Creators, VTubers, Dark Souls & Matte South Park (Batch 4: +25 -> 102 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_BATCH4,
  ...BESPOKE_SPRITES_BATCH5,
  // Expansion Pack V (Batch 6: +25 -> 152 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_BATCH6,
  // Expansion Pack VI (Batch 7: +5 -> 157 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_BATCH7,
  // Expansion Pack VII (Batch 8: +11 -> 168 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_BATCH8,
  // Expansion Pack VIII (Batch 9: +25 -> 193 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_BATCH9,
  // Expansion Pack IX — OVA Creator Girls (Batch 10: +4 -> 198 total bespoke 1:1 sprites!)
  ...BESPOKE_SPRITES_BATCH10,
};

export function getBespokeSpriteIds(): string[] {
  return Object.keys(BESPOKE_SPRITES);
}

export function getBespokeSpriteCount(): number {
  return Object.keys(BESPOKE_SPRITES).length;
}

export const BESPOKE_SPRITE_COUNT = Object.keys(BESPOKE_SPRITES).length;

export function hasBespokeSprite(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(BESPOKE_SPRITES, id);
}

// ---------------------------------------------------------------------------
// NAMESAKE-AWARE PROCEDURAL FALLBACK (All remaining species out of 324!)
// ---------------------------------------------------------------------------

function numToHex(n: number | undefined, fallback: string): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return `#${(n >>> 0).toString(16).padStart(6, '0')}`;
}

function drawSouthParkSprite(
  ctx: CanvasRenderingContext2D,
  entry: BossCatalogEntry,
  pal: SpritePalette,
  isBack: boolean,
  t: number,
): void {
  const sp = entry.southParkSpec;
  const bob = Math.sin(t * 4.5) * 1.0;
  const coat = pal.shiny ? '#fde047' : numToHex(sp?.coatColor, pal.p);
  const pants = numToHex(sp?.pantsColor, '#1e293b');
  const skin = numToHex(sp?.skinColor, '#f5c6a5');
  const hat = numToHex(sp?.hatColor, pal.s);
  const accent = numToHex(sp?.accentColor, '#fde047');

  drawGroundShadow(ctx, 19, 5, 25);
  // Crisp construction-paper cutout style!
  voxelBox(ctx, -14, 15, 11, 8, '#0f172a');
  voxelBox(ctx, 3, 15, 11, 8, '#0f172a');
  voxelBox(ctx, -14, 10, 28, 7, pants);
  voxelBox(ctx, -16, -6 + bob, 32, 18, coat);
  if (!isBack) px(ctx, -1, -5 + bob, 2, 16, shadeHex(coat, 0.65));
  // Round big South Park paper head
  ctx.fillStyle = '#0d111b';
  ctx.beginPath();
  ctx.arc(0, -16 + bob, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -16 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hat cap / hair silhouette
  ctx.fillStyle = sp?.hairColor !== undefined ? numToHex(sp.hairColor, hat) : hat;
  ctx.beginPath();
  ctx.arc(0, -18 + bob, 13.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  if (!sp?.hairStyle || sp?.hatStyle) {
    px(ctx, -14, -20 + bob, 28, 4, accent);
  }
  // Iconic big oval touching white paper eyes
  if (!isBack) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(-4.5, -15 + bob, 4.5, 5.2, 0, 0, Math.PI * 2);
    ctx.ellipse(4.5, -15 + bob, 4.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -4, -15 + bob, 2, 2, '#0f172a');
    px(ctx, 3, -15 + bob, 2, 2, '#0f172a');
    if (sp?.glasses === 'shades') {
      px(ctx, -9, -17 + bob, 18, 4, '#0f172a');
    } else if (sp?.isCanadian) {
      // Classic flappy Canadian head seam
      px(ctx, -12, -10 + bob, 24, 1.5, '#0f172a');
    } else {
      px(ctx, -3, -8 + bob, 6, 2, '#0f172a');
    }
  }
}

function drawProceduralVectormon(
  ctx: CanvasRenderingContext2D,
  sp: VectormonSpecies,
  pal: SpritePalette,
  isBack: boolean,
  t: number,
): void {
  const entry = BOSS_BY_ID[sp.id];
  if (entry?.kind === 'south_park' && entry.southParkSpec) {
    drawSouthParkSprite(ctx, entry, pal, isBack, t);
    return;
  }

  const h = hashStr(sp.id);
  const breathe = Math.sin(t * (2.6 + (h % 5) * 0.35)) * (sp.spriteShape === 'winged' ? 2.2 : 1.1);
  const p = pal.p;
  const s = pal.s;
  const a = pal.a;
  const isHumanoid = entry?.kind === 'creator' || entry?.kind === 'themed';
  const skin = isHumanoid ? '#f4d3c3' : p;

  drawGroundShadow(ctx, sp.spriteShape === 'armored' ? 25 : 21, 6, 26, a);

  // Subtle ambient rim aura for mystic/cyber/shiny bosses
  if (sp.spriteShape === 'mystic' || sp.spriteShape === 'cyber' || pal.shiny) {
    drawGlowAura(ctx, 0, -6 + breathe, 30, a, 0.16);
  }

  // Distinct back silhouettes by shape + hash variant
  const backVariant = h % 3;
  if (sp.spriteShape === 'winged') {
    const flap = Math.sin(t * 7.5 + (h % 7)) * 3.5;
    poly(
      ctx,
      [
        [-11, -8 + breathe],
        [-30, -20 + flap + breathe],
        [-27, 4 + flap + breathe],
        [-14, 12 + breathe],
      ],
      s,
    );
    poly(
      ctx,
      [
        [11, -8 + breathe],
        [30, -20 + flap + breathe],
        [27, 4 + flap + breathe],
        [14, 12 + breathe],
      ],
      s,
    );
    px(ctx, -24, -10 + flap + breathe, 8, 2, a);
    px(ctx, 16, -10 + flap + breathe, 8, 2, a);
  } else if (sp.spriteShape === 'cyber') {
    // Jet boosters / thruster fins / antennas
    voxelBox(ctx, -23, -12 + breathe, 7, 19, '#334155');
    voxelBox(ctx, 16, -12 + breathe, 7, 19, '#334155');
    px(ctx, -21, -8 + breathe, 3, 10, a);
    px(ctx, 18, -8 + breathe, 3, 10, a);
    px(ctx, -18, -22 + breathe, 2, 12, '#cbd5e1');
    px(ctx, 17, -22 + breathe, 2, 12, '#cbd5e1');
    px(ctx, -18, -24 + breathe, 2, 2, a);
    px(ctx, 17, -24 + breathe, 2, 2, a);
  } else if (backVariant === 0 && (sp.spriteShape === 'mystic' || sp.spriteShape === 'armored')) {
    // Billowing heroic/dark cape
    poly(
      ctx,
      [
        [-13, -10 + breathe],
        [13, -10 + breathe],
        [20, 22],
        [8, 18],
        [0, 24],
        [-8, 18],
        [-20, 22],
      ],
      shadeHex(s, 0.85),
    );
  } else if (backVariant === 1) {
    // Sweeping creature tail
    poly(ctx, [[8, 13], [24, 9 + breathe], [27, 16], [14, 21]], s);
  }

  // Distinct legs/stance
  const legW = sp.spriteShape === 'armored' ? 9 : 7;
  voxelBox(ctx, -11 - (legW - 7) * 0.5, 11, legW, 14, shadeHex(s, 0.78));
  voxelBox(ctx, 4, 11, legW, 14, shadeHex(s, 0.78));
  // Boots/claws accent
  px(ctx, -12, 22, legW + 1, 3, '#0f172a');
  px(ctx, 4, 22, legW + 1, 3, '#0f172a');

  // Sculpted beveled torso
  const bodyW = sp.spriteShape === 'armored' ? 30 : sp.spriteShape === 'agile' ? 20 : 24;
  voxelBox(ctx, -bodyW / 2, -9 + breathe, bodyW, 21, p);
  // Layered armor plates / jacket lapels / belt
  voxelBox(ctx, -bodyW / 2 + 4, -4 + breathe, bodyW - 8, 11, s);
  px(ctx, -bodyW / 2, 7 + breathe, bodyW, 3, '#0f172a');
  px(ctx, -4, 6 + breathe, 8, 5, a);

  // Arms + weapon silhouette based on hash
  const armW = sp.spriteShape === 'armored' ? 8 : 6;
  voxelBox(ctx, -bodyW / 2 - armW, -7 + breathe, armW, 14, sp.spriteShape === 'armored' ? s : p);
  voxelBox(ctx, bodyW / 2, -7 + breathe, armW, 14, sp.spriteShape === 'armored' ? s : p);
  const weaponMod = h % 5;
  if (weaponMod === 0) {
    // Energy blade
    poly(
      ctx,
      [
        [bodyW / 2 + 5, -24 + breathe],
        [bodyW / 2 + 9, -28 + breathe],
        [bodyW / 2 + 9, 4 + breathe],
        [bodyW / 2 + 4, 4 + breathe],
      ],
      '#cbd5e1',
    );
    px(ctx, bodyW / 2 + 6, -22 + breathe, 2, 22, a);
  } else if (weaponMod === 1) {
    // Heavy staff/spear
    px(ctx, -bodyW / 2 - 7, -30 + breathe, 2, 46, '#475569');
    voxelBox(ctx, -bodyW / 2 - 9, -34 + breathe, 6, 6, a, '#0f172a', false);
  } else if (weaponMod === 2) {
    // Shield
    voxelBox(ctx, -bodyW / 2 - 10, -4 + breathe, 9, 15, s);
    px(ctx, -bodyW / 2 - 7, -1 + breathe, 3, 9, a);
  }

  // Head with crisp voxel outline
  const headW = isHumanoid ? 18 : 22;
  const headH = isHumanoid ? 16 : 15;
  voxelBox(ctx, -headW / 2, -26 + breathe, headW, headH, isHumanoid ? skin : p);

  // Distinct headgear/horns/crest
  if (sp.spriteShape === 'horned') {
    poly(ctx, [[-headW / 2, -22 + breathe], [-headW / 2 - 8, -35 + breathe], [-headW / 2 + 3, -27 + breathe]], '#f1f5f9');
    poly(ctx, [[headW / 2, -22 + breathe], [headW / 2 + 8, -35 + breathe], [headW / 2 - 3, -27 + breathe]], '#f1f5f9');
  } else if (sp.spriteShape === 'mystic') {
    poly(ctx, [[-headW / 2, -25 + breathe], [0, -37 + breathe], [headW / 2, -25 + breathe]], a);
  } else if (sp.spriteShape === 'armored') {
    voxelBox(ctx, -headW / 2 - 1, -29 + breathe, headW + 2, 6, s);
    px(ctx, -2, -33 + breathe, 4, 5, a);
  } else if (isHumanoid) {
    // Styled hair cap
    const hairCol = entry?.creatorProfile ? numToHex(entry.creatorProfile.primaryColor, shadeHex(s, 0.72)) : shadeHex(s, 0.72);
    poly(
      ctx,
      [
        [-headW / 2 - 2, -22 + breathe],
        [-headW / 2, -31 + breathe],
        [0, -33 + breathe],
        [headW / 2, -31 + breathe],
        [headW / 2 + 2, -22 + breathe],
        [headW / 2 - 2, -25 + breathe],
        [-headW / 2 + 2, -25 + breathe],
      ],
      hairCol,
    );
  } else {
    // Pointed creature ears / dorsal crest
    poly(ctx, [[-headW / 2, -24 + breathe], [-headW / 2 - 4, -34 + breathe], [-2, -26 + breathe]], s);
    poly(ctx, [[headW / 2, -24 + breathe], [headW / 2 + 4, -34 + breathe], [2, -26 + breathe]], s);
  }

  // Expressive eyes / visors
  if (!isBack) {
    if (sp.spriteShape === 'cyber') {
      voxelBox(ctx, -headW / 2 + 2, -21 + breathe, headW - 4, 5, '#090d16', '#0d111b', false);
      px(ctx, -5, -19 + breathe, 10, 2, a);
    } else {
      px(ctx, -6, -20 + breathe, 4, 4, '#f8fafc');
      px(ctx, 2, -20 + breathe, 4, 4, '#f8fafc');
      px(ctx, -5, -19 + breathe, 2, 3, a);
      px(ctx, 3, -19 + breathe, 2, 3, a);
      px(ctx, -4, -19 + breathe, 1, 1, '#fff');
      px(ctx, 4, -19 + breathe, 1, 1, '#fff');
    }
    // Subtle mouth / mask trim
    px(ctx, -3, -13 + breathe, 6, 1, '#0f172a');
  } else {
    px(ctx, -headW / 2 + 2, -22 + breathe, headW - 4, 3, shadeHex(s, 0.72));
  }
}

// ---------------------------------------------------------------------------
// PUBLIC EXPORTS: Vectormon, Character, Vector Ball
// ---------------------------------------------------------------------------

export function drawVectormonSpriteV2(
  ctx: CanvasRenderingContext2D,
  sp: VectormonSpecies,
  cx: number,
  cy: number,
  scale: number,
  isBack: boolean,
  shiny: boolean,
  time = 0,
): void {
  // Subtle classic 2-frame idle step (quantized every ~0.42s for crisp handheld charm)
  const frame2 = Math.floor(time * 2.4) % 2;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + (frame2 === 1 ? -1 : 0)));
  ctx.scale(scale * (frame2 === 1 ? 1.02 : 1), scale * (frame2 === 1 ? 0.98 : 1));

  const pal = makePal(sp, shiny);
  const bespoke = BESPOKE_SPRITES[sp.id];
  if (bespoke) {
    bespoke(ctx, pal, isBack, time);
  } else {
    drawProceduralVectormon(ctx, sp, pal, isBack, time);
  }

  if (shiny) {
    drawShinySparkles(ctx, time);
  }

  ctx.restore();
}

/** Framed high-contrast Collector Battle Portrait Card rendered in Vectormon battles */
export function drawBattlePortraitCard(
  ctx: CanvasRenderingContext2D,
  sp: VectormonSpecies,
  x: number,
  y: number,
  size: number,
  shiny: boolean,
  time: number,
  accentColor: string,
): void {
  ctx.save();
  ctx.fillStyle = shiny ? '#422006' : '#0f172a';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = shiny ? '#facc15' : accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.rect(x + 3, y + 3, size - 6, size - 6);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x, y + size);
  grad.addColorStop(0, shiny ? 'rgba(250,204,21,0.35)' : `${accentColor}44`);
  grad.addColorStop(1, 'rgba(2,6,23,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
  drawVectormonSpriteV2(ctx, sp, x + size * 0.5, y + size * 0.72, size / 78, false, shiny, time);
  ctx.restore();
}

export function drawVectorBallTileV2(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  time = 0,
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Soft glossy outer glow ring
  drawGlowAura(ctx, x, y, 11, color, 0.16);

  // Crisp outer ring
  ctx.fillStyle = '#0d111b';
  ctx.beginPath();
  ctx.arc(x, y, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Top colored hemisphere with bevel highlight + shade
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 5.7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = lightenHex(color, 1.32);
  ctx.beginPath();
  ctx.arc(x - 1.8, y - 2.3, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Bottom ceramic hemisphere with soft underside shadow
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(x, y, 5.7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(x + 0.5, y + 2.3, 3.6, 0, Math.PI);
  ctx.fill();

  // Center band & button latch with pulsing shine
  px(ctx, x - 6, y - 1, 12, 2, '#0d111b');
  px(ctx, x - 2, y - 2, 4, 4, '#0d111b');
  px(ctx, x - 1, y - 1, 2, 2, Math.sin(time * 6) > 0.35 ? '#fef08a' : '#f8fafc');
}

export function drawCharacterSpriteV2(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: FacingDir,
  step: number,
  coat: string,
  hair: string,
  skin: string,
  isProfMon = false,
  isGym = false,
  isPlayer = false,
  time = 0,
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const idleBob = step === 0 ? Math.round(Math.sin(time * 3.4) * 0.45) : 0;
  const stride = step === 1 ? 2 : step === 2 ? -2 : 0;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(7, 10, 19, 0.34)';
  ctx.beginPath();
  ctx.ellipse(ix + 12, iy + 21, 7.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated beveled boots
  voxelBox(ctx, ix + 7, iy + 17 - Math.max(0, stride), 4, 4, '#1e293b', '#0d111b', false);
  voxelBox(ctx, ix + 13, iy + 17 + Math.min(0, stride), 4, 4, '#1e293b', '#0d111b', false);
  px(ctx, ix + 7, iy + 20 - Math.max(0, stride), 4, 1, '#475569');
  px(ctx, ix + 13, iy + 20 + Math.min(0, stride), 4, 1, '#475569');

  // Backpack on player (visible from back/sides)
  if (isPlayer && facing === 'up') {
    voxelBox(ctx, ix + 7, iy + 10 + idleBob, 10, 8, '#eab308');
    px(ctx, ix + 8, iy + 13 + idleBob, 8, 2, '#92400e');
  } else if (isPlayer && (facing === 'left' || facing === 'right')) {
    const bx = facing === 'left' ? ix + 16 : ix + 4;
    voxelBox(ctx, bx, iy + 11 + idleBob, 4, 7, '#eab308');
  }

  // Torso jacket with crisp voxel shading
  voxelBox(ctx, ix + 6, iy + 11 + idleBob, 12, 7, coat);
  // Arms swinging subtly with step
  voxelBox(ctx, ix + 4, iy + 11 + idleBob + (stride > 0 ? -1 : 0), 2, 6, shadeHex(coat, 0.85), '#0d111b', false);
  voxelBox(ctx, ix + 18, iy + 11 + idleBob + (stride < 0 ? -1 : 0), 2, 6, shadeHex(coat, 0.85), '#0d111b', false);
  px(ctx, ix + 4, iy + 16 + idleBob, 2, 2, skin);
  px(ctx, ix + 18, iy + 16 + idleBob, 2, 2, skin);

  if (isProfMon) {
    // Crisp white lab coat + iconic Rasta tie stripe!
    px(ctx, ix + 11, iy + 11 + idleBob, 2, 2, '#16a34a');
    px(ctx, ix + 11, iy + 13 + idleBob, 2, 2, '#facc15');
    px(ctx, ix + 11, iy + 15 + idleBob, 2, 2, '#dc2626');
  } else if (isPlayer) {
    // White zipper stripe & collar on Red-style trainer jacket
    px(ctx, ix + 11, iy + 12 + idleBob, 2, 6, '#f8fafc');
    px(ctx, ix + 8, iy + 11 + idleBob, 8, 1, '#f8fafc');
  } else if (isGym) {
    // Gold championship trim & emblem belt
    px(ctx, ix + 6, iy + 15 + idleBob, 12, 2, '#facc15');
    px(ctx, ix + 11, iy + 11 + idleBob, 2, 4, '#f8fafc');
  }

  // Head
  voxelBox(ctx, ix + 7, iy + 4 + idleBob, 10, 7, skin);

  // Hair / Hat / Rasta Tam
  if (isProfMon) {
    px(ctx, ix + 4, iy + 4 + idleBob, 3, 9, hair);
    px(ctx, ix + 17, iy + 4 + idleBob, 3, 9, hair);
    voxelBox(ctx, ix + 5, iy + 0 + idleBob, 14, 5, '#16a34a');
    px(ctx, ix + 6, iy + 2 + idleBob, 12, 2, '#facc15');
    px(ctx, ix + 6, iy + 4 + idleBob, 12, 1, '#dc2626');
  } else if (isPlayer) {
    // Iconic sculpted crimson/white trainer cap with angled brim
    voxelBox(ctx, ix + 6, iy + 0 + idleBob, 12, 5, '#ef4444');
    px(ctx, ix + 9, iy + 1 + idleBob, 6, 2, '#f8fafc');
    px(ctx, ix + 11, iy + 2 + idleBob, 2, 1, '#ef4444');
    if (facing === 'left') px(ctx, ix + 3, iy + 4 + idleBob, 5, 2, '#b91c1c');
    else if (facing === 'right') px(ctx, ix + 16, iy + 4 + idleBob, 5, 2, '#b91c1c');
    else if (facing === 'down') px(ctx, ix + 6, iy + 4 + idleBob, 12, 2, '#b91c1c');
    // Hair peeks beneath cap
    px(ctx, ix + 6, iy + 5 + idleBob, 2, 3, hair);
    px(ctx, ix + 16, iy + 5 + idleBob, 2, 3, hair);
  } else {
    voxelBox(ctx, ix + 6, iy + 1 + idleBob, 12, 4, hair);
    px(ctx, ix + 6, iy + 5 + idleBob, 2, 2, hair);
    px(ctx, ix + 16, iy + 5 + idleBob, 2, 2, hair);
    if (isGym) {
      // Glowing gold Gym Leader crest band
      px(ctx, ix + 7, iy + 2 + idleBob, 10, 2, '#facc15');
      px(ctx, ix + 11, iy + 1 + idleBob, 2, 3, '#fff');
    }
  }

  // Expressive eyes + blink
  const blink = (time * 0.9 + (ix % 17)) % 5.5 > 5.38;
  if (facing !== 'up' && !blink) {
    const shift = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
    px(ctx, ix + 9 + shift, iy + 7 + idleBob, 2, 3, '#0d111b');
    px(ctx, ix + 13 + shift, iy + 7 + idleBob, 2, 3, '#0d111b');
    px(ctx, ix + 9 + shift, iy + 7 + idleBob, 1, 1, '#fff');
    px(ctx, ix + 13 + shift, iy + 7 + idleBob, 1, 1, '#fff');
  }
}

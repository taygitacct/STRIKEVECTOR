/**
 * Modern-season (S25–S27 / 4K Maya) borderless construction-paper cutout rigs
 * for the four main South Park boys: Stan Marsh, Kyle Broflovski, Eric Cartman,
 * and Kenny McCormick.
 *
 * Design principles:
 * - Zero thick outer comic ink strokes: exterior paper layers separate via
 *   canonical TV color values and soft offset matte drop shadows (`#0f172a`
 *   at subtle alpha, zero blur halos, zero bloom/GI/specular glow).
 * - Crisp hairline dark strokes strictly for internal seams (zippers, collars,
 *   pocket flaps, snap buttons, shoe creases, eye contact seams, pupils,
 *   eyebrows, replacement mouth cutouts, drawstrings).
 * - Subtle procedural cardstock fiber grain flecks painted deterministically on
 *   large paper surfaces (works identically in PixiJS v8 and Canvas 2D with zero
 *   external assets, plus Canvas 2D callers can overlay the shared 256×256
 *   tileable cardstock canvas pattern clipped strictly to the silhouette).
 * - Pure deterministic expression, blink, mouth, hand-pose, and 3/4 facing
 *   helpers exported for Node unit tests.
 */

import type { Graphics } from 'pixi.js';
import type { SouthParkCharacterSpec } from './southPark';
import type { FighterAction, SouthParkBoyId } from './types';
import type { MeleeWeaponId, SouthParkMeleeId } from './weapons';

export type BoyEyeState =
  | 'neutral'
  | 'determined'
  | 'angry'
  | 'shocked'
  | 'blink'
  | 'wince'
  | 'dead';

export type BoyMouthState =
  | 'neutral'
  | 'talk'
  | 'shout_o'
  | 'grimace'
  | 'smirk'
  | 'wobble'
  | 'hidden';

export type BoyHandState = 'rest' | 'grip' | 'fist' | 'open';

export interface BoyCanonPalette {
  skin: number;
  skinShade: number;
  coat: number;
  coatShade: number;
  coatLit: number;
  pants: number;
  pantsShade: number;
  hat: number;
  hatShade: number;
  hatLit: number;
  trim: number;
  trimShade: number;
  trimLit: number;
  mittens: number;
  mittensShade: number;
  shoes: number;
  shoesLit: number;
  hair: number;
  collar: number;
  collarShade: number;
  seam: number;
  shadow: number;
  blinkPeriodSec: number;
  blinkOffsetSec: number;
}

/**
 * Authentic modern-season TV matte construction-paper palettes.
 */
export const SOUTH_PARK_BOY_CANON_PALETTES: Record<SouthParkBoyId, BoyCanonPalette> = {
  stan: {
    skin: 0xfbe4be,
    skinShade: 0xe8cca0,
    coat: 0x8f5b3d,
    coatShade: 0x73472e,
    coatLit: 0xa16b4a,
    pants: 0x3e5d8e,
    pantsShade: 0x2f4870,
    hat: 0x3462a8,
    hatShade: 0x264b84,
    hatLit: 0x4575bd,
    trim: 0xd92b3a,
    trimShade: 0xb01e2b,
    trimLit: 0xe84351,
    mittens: 0xd92b3a,
    mittensShade: 0xb01e2b,
    shoes: 0x16181f,
    shoesLit: 0x2a2f3a,
    hair: 0x4a2b18,
    collar: 0xd92b3a,
    collarShade: 0xa81c29,
    seam: 0x171412,
    shadow: 0x0f172a,
    blinkPeriodSec: 3.7,
    blinkOffsetSec: 0.4,
  },
  kyle: {
    skin: 0xfce6c0,
    skinShade: 0xe8cea1,
    coat: 0xee6325,
    coatShade: 0xc94e18,
    coatLit: 0xf6783d,
    pants: 0x14663a,
    pantsShade: 0x0e4d2b,
    hat: 0x53bb22,
    hatShade: 0x3b9115,
    hatLit: 0x67cf35,
    trim: 0x15803d,
    trimShade: 0x0e5e2c,
    trimLit: 0x22994c,
    mittens: 0x38a13b,
    mittensShade: 0x277a2a,
    shoes: 0x16181f,
    shoesLit: 0x2a2f3a,
    hair: 0xc2410c,
    collar: 0x15803d,
    collarShade: 0x0f5e2d,
    seam: 0x171412,
    shadow: 0x0f172a,
    blinkPeriodSec: 4.3,
    blinkOffsetSec: 1.7,
  },
  cartman: {
    skin: 0xfbe5bf,
    skinShade: 0xe8cda0,
    coat: 0xd71d3f,
    coatShade: 0xb01431,
    coatLit: 0xe53455,
    pants: 0x78462a,
    pantsShade: 0x5c341d,
    hat: 0x00b5c4,
    hatShade: 0x008f9c,
    hatLit: 0x1cc9d6,
    trim: 0xfacc15,
    trimShade: 0xd9aa06,
    trimLit: 0xfde047,
    mittens: 0xfacc15,
    mittensShade: 0xd9aa06,
    shoes: 0x16181f,
    shoesLit: 0x2a2f3a,
    hair: 0x5c3418,
    collar: 0xb01431,
    collarShade: 0x8d0e26,
    seam: 0x171412,
    shadow: 0x0f172a,
    blinkPeriodSec: 3.1,
    blinkOffsetSec: 2.3,
  },
  kenny: {
    skin: 0xf7d7b2,
    skinShade: 0xe2be96,
    coat: 0xed7100,
    coatShade: 0xc75b00,
    coatLit: 0xf78822,
    pants: 0xdc6400,
    pantsShade: 0xb55000,
    hat: 0xed7100,
    hatShade: 0xc75b00,
    hatLit: 0xf78822,
    trim: 0x5c3418,
    trimShade: 0x3a1f0d,
    trimLit: 0x734423,
    mittens: 0x5c3418,
    mittensShade: 0x3a1f0d,
    shoes: 0x16181f,
    shoesLit: 0x2a2f3a,
    hair: 0xeab308,
    collar: 0x5c3418,
    collarShade: 0x3a1f0d,
    seam: 0x171412,
    shadow: 0x0f172a,
    blinkPeriodSec: 4.9,
    blinkOffsetSec: 0.9,
  },
};

export interface BoyExpressionInput {
  boyId: SouthParkBoyId;
  action: FighterAction;
  actionProgress: number;
  timeSec: number;
  isWindup?: boolean;
  isBlocking?: boolean;
  flashWhite?: boolean;
  reducedFlashing?: boolean;
  expressionOverride?: BoyEyeState;
  mouthOverride?: BoyMouthState;
  hasWeapon?: boolean;
}

export interface BoyExpressionState {
  eyeState: BoyEyeState;
  mouthState: BoyMouthState;
  handState: BoyHandState;
  blinkAmount: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  headTiltRad: number;
  jawOpen: number;
  showTempleHair: boolean;
}

export interface BoyFacingOffsets {
  /** Shift for crown/pom-pom and upper hat curve. */
  hatShiftX: number;
  /** Shift for zipper placket / buttons. */
  placketShiftX: number;
  /** Shift for eyes and nose/mouth group. */
  faceShiftX: number;
  /** Shift for directional paper drop shadows. */
  shadowX: number;
  shadowY: number;
  /** Slight horizontal parallax for back vs front foot. */
  backFootShiftX: number;
  frontFootShiftX: number;
}

export function isMainSouthParkBoyId(id: string | undefined): id is SouthParkBoyId {
  return id === 'stan' || id === 'kyle' || id === 'cartman' || id === 'kenny';
}

/**
 * Pure deterministic expression, blink, mouth, and hand-pose resolver
 * mirroring South Park's modern replacement-animation library.
 */
export function resolveBoyExpression(input: BoyExpressionInput): BoyExpressionState {
  const palette = SOUTH_PARK_BOY_CANON_PALETTES[input.boyId];
  const {
    boyId,
    action,
    timeSec,
    isWindup = false,
    isBlocking = false,
    flashWhite = false,
    reducedFlashing = false,
    expressionOverride,
    mouthOverride,
    hasWeapon = false,
  } = input;

  const isAttack =
    action === 'light1' ||
    action === 'light2' ||
    action === 'light3' ||
    action === 'heavy' ||
    action === 'airSlam' ||
    action === 'special' ||
    action === 'riposte';

  // Staggered natural blink cycle (120ms close/open), disabled under reducedFlashing
  let blinkAmount = 0;
  if (!reducedFlashing && !expressionOverride && action === 'idle') {
    const period = palette.blinkPeriodSec;
    const phase = ((timeSec + palette.blinkOffsetSec) % period + period) % period;
    const blinkDur = 0.14;
    if (phase < blinkDur) {
      blinkAmount = Math.sin((phase / blinkDur) * Math.PI);
    }
  }

  let eyeState: BoyEyeState = 'neutral';
  let mouthState: BoyMouthState = 'neutral';
  let handState: BoyHandState = hasWeapon ? 'grip' : 'rest';
  let pupilOffsetX = 0.35;
  let pupilOffsetY = 0;
  let headTiltRad = 0;
  let jawOpen = 0;
  let showTempleHair = false;

  if (action === 'downed') {
    eyeState = 'dead';
    mouthState = 'wobble';
    handState = 'open';
    headTiltRad = 0.18;
    showTempleHair = true;
  } else if (flashWhite || action === 'hitstun' || action === 'staggered') {
    eyeState = flashWhite ? 'wince' : 'shocked';
    mouthState = 'wobble';
    handState = 'open';
    pupilOffsetY = -0.25;
    jawOpen = 0.85;
    showTempleHair = true;
  } else if (action === 'powerup' || action === 'special') {
    eyeState = 'angry';
    mouthState = 'shout_o';
    handState = 'open';
    pupilOffsetX = 0.55;
    jawOpen = 0.92;
    showTempleHair = true;
  } else if (isWindup || action === 'windup') {
    eyeState = 'determined';
    mouthState = 'grimace';
    handState = hasWeapon ? 'grip' : 'fist';
    pupilOffsetX = 0.65;
    pupilOffsetY = 0.1;
    jawOpen = 0.35;
    showTempleHair = boyId === 'kyle';
  } else if (isAttack) {
    eyeState = 'angry';
    mouthState =
      action === 'heavy' || action === 'airSlam' || action === 'light3'
        ? 'shout_o'
        : boyId === 'cartman'
          ? 'smirk'
          : 'talk';
    handState = hasWeapon ? 'grip' : 'fist';
    pupilOffsetX = 0.7;
    jawOpen = reducedFlashing ? 0.65 : 0.48 + Math.abs(Math.sin(timeSec * 22)) * 0.48;
  } else if (isBlocking || action === 'block') {
    eyeState = 'determined';
    mouthState = 'grimace';
    handState = 'fist';
    pupilOffsetX = 0.45;
  } else if (action === 'run' || action === 'dash') {
    eyeState = 'determined';
    mouthState = boyId === 'cartman' ? 'smirk' : 'neutral';
    handState = hasWeapon ? 'grip' : 'fist';
    pupilOffsetX = 0.75;
    pupilOffsetY = -0.08;
  } else if (action === 'jump' || action === 'fall') {
    eyeState = action === 'jump' ? 'determined' : 'shocked';
    mouthState = action === 'jump' ? 'talk' : 'shout_o';
    handState = 'open';
    pupilOffsetY = action === 'jump' ? -0.4 : 0.4;
    jawOpen = action === 'fall' ? 0.6 : 0.25;
  } else {
    // Idle
    eyeState = blinkAmount > 0.72 ? 'blink' : 'neutral';
    mouthState = boyId === 'cartman' ? 'smirk' : 'neutral';
    handState = hasWeapon ? 'grip' : 'rest';
    pupilOffsetX = 0.42;
  }

  if (expressionOverride) {
    eyeState = expressionOverride;
  }
  if (mouthOverride) {
    mouthState = mouthOverride;
  }

  // Kenny's mouth is ALWAYS muffled/hidden behind his tied orange parka hood
  if (boyId === 'kenny') {
    mouthState = 'hidden';
    jawOpen = 0;
  }

  return {
    eyeState,
    mouthState,
    handState,
    blinkAmount: expressionOverride ? 0 : blinkAmount,
    pupilOffsetX,
    pupilOffsetY,
    headTiltRad,
    jawOpen,
    showTempleHair,
  };
}

/**
 * Computes coherent 3/4 facing parallax offsets so South Park cutouts turn
 * like layered Maya paper rigs instead of sliding only the eyes.
 */
export function computeBoyFacingOffsets(
  facing: 1 | -1,
  widthMult: number,
  scale: number,
): BoyFacingOffsets {
  return {
    hatShiftX: facing * 1.15 * scale,
    placketShiftX: facing * 2.4 * Math.min(1.25, widthMult) * scale,
    faceShiftX: facing * 3.1 * scale,
    shadowX: 1.45 * scale,
    shadowY: 2.15 * scale,
    backFootShiftX: -facing * 1.8 * scale,
    frontFootShiftX: facing * 1.8 * scale,
  };
}

// ---------------------------------------------------------------------------
// Shared Procedural Cardstock Paper Grain (Canvas 2D Pattern Cache)
// ---------------------------------------------------------------------------

let cachedCardstockCanvas: HTMLCanvasElement | null = null;
let cachedCardstockPattern: CanvasPattern | null = null;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a tileable 256×256 matte construction-paper cardstock texture
 * (microscopic pulp fibers + subtle speckling + warm/cool luminance jitter).
 * Cached once per runtime and reused across portraits, Training Lab, and VS.
 */
export function getCardstockGrainPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  if (!cachedCardstockCanvas) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext('2d');
    if (g) {
      const rand = mulberry32(0x50a271c3);
      // Neutral mid-grey base for soft-light / overlay compositing
      g.fillStyle = 'rgba(128, 128, 128, 1)';
      g.fillRect(0, 0, size, size);

      // Fine matte speckles
      const img = g.getImageData(0, 0, size, size);
      const data = img.data;
      for (let i = 0; i < data.length; i += 4) {
        const jitter = (rand() - 0.5) * 34;
        const v = Math.max(85, Math.min(172, Math.round(128 + jitter)));
        data[i] = v;
        data[i + 1] = Math.max(82, v - 1);
        data[i + 2] = Math.max(80, v - 3);
        data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);

      // Subtle pulp fibers
      g.lineCap = 'round';
      for (let i = 0; i < 420; i++) {
        const fx = rand() * size;
        const fy = rand() * size;
        const ang = rand() * Math.PI * 2;
        const len = 3 + rand() * 8;
        const bright = rand() > 0.48;
        g.strokeStyle = bright
          ? `rgba(255, 250, 240, ${0.12 + rand() * 0.14})`
          : `rgba(38, 34, 30, ${0.1 + rand() * 0.12})`;
        g.lineWidth = 0.6 + rand() * 0.7;
        g.beginPath();
        g.moveTo(fx, fy);
        g.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
        g.stroke();
      }
    }
    cachedCardstockCanvas = canvas;
    cachedCardstockPattern = null;
  }
  if (!cachedCardstockPattern && cachedCardstockCanvas) {
    cachedCardstockPattern = ctx.createPattern(cachedCardstockCanvas, 'repeat');
  }
  return cachedCardstockPattern;
}

/**
 * Deterministic lightweight cardstock fiber flecks drawn directly onto large
 * paper shapes so PixiJS v8 WebGL2 and Canvas 2D share identical subtle
 * scanned-construction-paper texture with zero mask/filter overhead.
 */
function drawPaperGrainFlecks(
  g: Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  s: number,
  flashWhite: boolean,
): void {
  if (flashWhite || rx < 6 || ry < 6) return;
  const rand = mulberry32(seed);
  const count = Math.min(18, Math.max(6, Math.round((rx * ry) / 48)));
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 0.84;
    const px = cx + Math.cos(a) * rx * rad;
    const py = cy + Math.sin(a) * ry * rad;
    const len = (1.6 + rand() * 2.2) * s;
    const dir = rand() * Math.PI;
    const dx = Math.cos(dir) * len * 0.5;
    const dy = Math.sin(dir) * len * 0.5;
    const isLight = rand() > 0.45;
    g.moveTo(px - dx, py - dy).lineTo(px + dx, py + dy);
    g.stroke({
      width: Math.max(0.55, 0.72 * s),
      color: isLight ? 0xfff8eb : 0x1c1917,
      alpha: isLight ? 0.08 : 0.065,
      cap: 'round',
    });
  }
}

// ---------------------------------------------------------------------------
// Shared Drawing Helpers (Borderless Layers + Soft Matte Drop Shadows)
// ---------------------------------------------------------------------------

function fillPaperRectRounded(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: number,
  shadowColor: number,
  shX: number,
  shY: number,
  shadowAlpha = 0.16,
): void {
  if (shadowAlpha > 0) {
    g.roundRect(x + shX, y + shY, w, h, r).fill({ color: shadowColor, alpha: shadowAlpha });
  }
  g.roundRect(x, y, w, h, r).fill({ color });
}

function drawBoyMitten(
  g: Graphics,
  x: number,
  y: number,
  facing: 1 | -1,
  s: number,
  color: number,
  shadeColor: number,
  shadowColor: number,
  shX: number,
  shY: number,
  handState: BoyHandState,
  seamColor: number,
  flashWhite: boolean,
): void {
  const rx = handState === 'open' ? 6.6 * s : handState === 'fist' ? 6.0 * s : 6.1 * s;
  const ry = handState === 'open' ? 6.0 * s : handState === 'fist' ? 5.6 * s : 5.7 * s;

  // Soft shadow on sleeve / body
  g.ellipse(x + shX * 0.55, y + shY * 0.55, rx, ry).fill({
    color: shadowColor,
    alpha: 0.16,
  });

  // Main rounded mitten palm (borderless)
  g.ellipse(x, y, rx, ry).fill({ color });

  // Iconic South Park tiny rounded thumb tab
  const thumbX = x + facing * (handState === 'open' ? -4.8 : 4.2) * s;
  const thumbY = y - (handState === 'grip' ? 2.6 : 1.8) * s;
  g.ellipse(thumbX, thumbY, 2.7 * s, 2.3 * s).fill({ color });

  if (!flashWhite) {
    // Subtle lower shade crease separating thumb pad
    g.beginPath()
      .arc(x + facing * 1.4 * s, y + 0.6 * s, 3.2 * s, 0.35, Math.PI * 0.85)
      .stroke({ width: 0.85 * s, color: shadeColor, alpha: 0.65, cap: 'round' });
    if (handState === 'fist') {
      g.moveTo(x - facing * 2.2 * s, y + 0.5 * s).lineTo(x + facing * 3.1 * s, y + 0.5 * s);
      g.stroke({ width: 0.9 * s, color: seamColor, alpha: 0.45, cap: 'round' });
    }
  }
}

function drawBoyBoots(
  g: Graphics,
  x: number,
  y: number,
  bodyY: number,
  facing: 1 | -1,
  s: number,
  wMul: number,
  action: FighterAction,
  runPhase: number,
  pal: BoyCanonPalette,
  off: BoyFacingOffsets,
  pantsCol: number,
  pantsShade: number,
  shoeCol: number,
  shoeLit: number,
  flashWhite: boolean,
  isCartman: boolean,
): void {
  const isRun = action === 'run';
  const stepA = isRun ? Math.sin(runPhase) * 6.5 * s : 0;
  const stepB = isRun ? -Math.sin(runPhase) * 6.5 * s : 0;
  const liftA = isRun ? Math.max(0, Math.sin(runPhase)) * 3.2 * s : 0;
  const liftB = isRun ? Math.max(0, -Math.sin(runPhase)) * 3.2 * s : 0;

  const legGap = (isCartman ? 10.5 : 8.2) * s * (isCartman ? 1.0 : wMul);
  const backLegX = x - legGap + off.backFootShiftX + stepB;
  const frontLegX = x + legGap + off.frontFootShiftX + stepA;

  // Ground contact shadow (flat matte felt oval under boots)
  g.ellipse(x, y + 1.2 * s, (isCartman ? 26 : 19) * s, 3.8 * s).fill({
    color: pal.shadow,
    alpha: 0.24,
  });

  // Borderless pants base block with subtle back-to-front crease
  const pantsW = isCartman ? 39 * s : 26.5 * s * wMul;
  const pantsH = 14.5 * s;
  const pantsTopY = bodyY - 21.5 * s;
  g.roundRect(x - pantsW * 0.5, pantsTopY, pantsW, pantsH, 3.2 * s).fill({
    color: pantsCol,
  });

  // Subtle center inseam separating left/right pant legs
  if (!flashWhite) {
    g.moveTo(x + off.placketShiftX * 0.35, pantsTopY + 5 * s).lineTo(
      x + off.placketShiftX * 0.35,
      pantsTopY + pantsH - 1 * s,
    );
    g.stroke({ width: 1.05 * s, color: pantsShade, alpha: 0.72, cap: 'round' });
    // Slight shadow strip cast by bottom edge of coat onto pants
    g.roundRect(x - pantsW * 0.5, pantsTopY, pantsW, 3.5 * s, 1.5 * s).fill({
      color: pal.shadow,
      alpha: 0.16,
    });
  }

  // Distinct South Park wide low-profile rounded boots (flat soles!)
  const bootRx = (isCartman ? 11.2 : 9.4) * s;
  const bootRy = (isCartman ? 4.4 : 4.2) * s;

  // Back boot (slightly recessed tone)
  g.ellipse(backLegX + facing * 1.4 * s, y - 2.1 * s - liftB, bootRx, bootRy).fill({
    color: shoeCol,
  });
  // Flatten sole edge
  g.rect(
    backLegX + facing * 1.4 * s - bootRx * 0.88,
    y - 2.1 * s - liftB,
    bootRx * 1.76,
    bootRy * 0.72,
  ).fill({ color: shoeCol });

  // Front boot
  g.ellipse(frontLegX + facing * 1.8 * s, y - 1.8 * s - liftA, bootRx, bootRy).fill({
    color: shoeCol,
  });
  g.rect(
    frontLegX + facing * 1.8 * s - bootRx * 0.88,
    y - 1.8 * s - liftA,
    bootRx * 1.76,
    bootRy * 0.72,
  ).fill({ color: shoeCol });

  if (!flashWhite) {
    // Soft matte toe bevel strip (readability against dark floors)
    g.ellipse(
      frontLegX + facing * 3.1 * s,
      y - 3.0 * s - liftA,
      bootRx * 0.58,
      bootRy * 0.34,
    ).fill({ color: shoeLit, alpha: 0.55 });
  }
}

// ---------------------------------------------------------------------------
// Replacement-Animation Eyes, Lids, Brows & Mouths (Modern S25–S27 Maya Style)
// ---------------------------------------------------------------------------

function drawBoyFace(
  g: Graphics,
  headX: number,
  headY: number,
  headRx: number,
  headRy: number,
  facing: 1 | -1,
  s: number,
  boyId: SouthParkBoyId,
  pal: BoyCanonPalette,
  off: BoyFacingOffsets,
  expr: BoyExpressionState,
  skinCol: number,
  flashWhite: boolean,
): void {
  const isKenny = boyId === 'kenny';
  const eyeCenterX = headX + off.faceShiftX;
  const eyeCenterY = headY - (isKenny ? 0.4 : 2.1) * s;

  // Signature touching oval eyes tilted subtly inward (~11° at top)
  const eyeRx = (isKenny ? 5.15 : 5.35) * s;
  const eyeRy = (isKenny ? 6.85 : 6.95) * s;
  const leftEyeX = eyeCenterX - eyeRx * 0.9;
  const rightEyeX = eyeCenterX + eyeRx * 0.9;

  // Subtle drop shadow behind whites inside Kenny's deep hood
  if (isKenny && !flashWhite) {
    g.ellipse(leftEyeX, eyeCenterY + 0.8 * s, eyeRx * 1.03, eyeRy * 1.03).fill({
      color: pal.shadow,
      alpha: 0.25,
    });
    g.ellipse(rightEyeX, eyeCenterY + 0.8 * s, eyeRx * 1.03, eyeRy * 1.03).fill({
      color: pal.shadow,
      alpha: 0.25,
    });
  }

  // Borderless stark matte white eye ovals (with subtle crease seam where they touch)
  const whiteCol = 0xfefefe;
  const drawTiltOval = (cx: number, cy: number, rx: number, ry: number, tilt: number, col: number) => {
    const segs = 16;
    const pts: number[] = [];
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const lx = Math.cos(a) * rx;
      const ly = Math.sin(a) * ry;
      pts.push(cx + lx * cosT - ly * sinT, cy + lx * sinT + ly * cosT);
    }
    g.poly(pts).fill({ color: col });
  };

  drawTiltOval(leftEyeX, eyeCenterY, eyeRx, eyeRy, 0.19, whiteCol);
  drawTiltOval(rightEyeX, eyeCenterY, eyeRx, eyeRy, -0.19, whiteCol);

  // Subtle center contact crease line between touching eyes
  g.moveTo(eyeCenterX, eyeCenterY - eyeRy * 0.58).lineTo(
    eyeCenterX,
    eyeCenterY + eyeRy * 0.56,
  );
  g.stroke({ width: 0.85 * s, color: pal.seam, alpha: 0.22, cap: 'round' });

  // Pupils / Dead X-eyes / Wince chevrons
  if (expr.eyeState === 'dead') {
    for (const ex of [leftEyeX, rightEyeX]) {
      const d = 2.6 * s;
      g.moveTo(ex - d, eyeCenterY - d).lineTo(ex + d, eyeCenterY + d);
      g.moveTo(ex + d, eyeCenterY - d).lineTo(ex - d, eyeCenterY + d);
      g.stroke({ width: 1.45 * s, color: pal.seam, cap: 'round' });
    }
  } else if (expr.eyeState === 'wince') {
    // Tightly pinched comic > < squint eyes
    g.moveTo(leftEyeX - 2.6 * s, eyeCenterY - 2.2 * s)
      .lineTo(leftEyeX + 1.8 * s, eyeCenterY)
      .lineTo(leftEyeX - 2.6 * s, eyeCenterY + 2.2 * s);
    g.moveTo(rightEyeX + 2.6 * s, eyeCenterY - 2.2 * s)
      .lineTo(rightEyeX - 1.8 * s, eyeCenterY)
      .lineTo(rightEyeX + 2.6 * s, eyeCenterY + 2.2 * s);
    g.stroke({ width: 1.5 * s, color: pal.seam, cap: 'round', join: 'round' });
  } else {
    const pupilR = expr.eyeState === 'shocked' ? 1.25 * s : 1.72 * s;
    const pxOff = expr.pupilOffsetX * facing * 1.9 * s;
    const pyOff = expr.pupilOffsetY * 2.1 * s;
    g.circle(leftEyeX + pxOff * 0.8 + facing * 1.25 * s, eyeCenterY + pyOff, pupilR).fill({
      color: 0x09090b,
    });
    g.circle(rightEyeX + pxOff * 0.8 - facing * 0.1 * s, eyeCenterY + pyOff, pupilR).fill({
      color: 0x09090b,
    });
  }

  // Eyelid overlays matched to the exact surrounding paper tone (skin / hood recess)
  const lidCol = isKenny ? pal.trimShade : skinCol;
  if (expr.eyeState === 'blink' || expr.blinkAmount > 0.08) {
    const amt = expr.eyeState === 'blink' ? 1.0 : Math.min(1, expr.blinkAmount);
    const lidH = eyeRy * 2.1 * amt;
    g.rect(leftEyeX - eyeRx - 1.2 * s, eyeCenterY - eyeRy - 0.8 * s, eyeRx * 2.15, lidH * 0.54).fill({
      color: lidCol,
    });
    g.rect(leftEyeX - eyeRx - 1.2 * s, eyeCenterY + eyeRy + 0.8 * s - lidH * 0.54, eyeRx * 2.15, lidH * 0.54).fill({
      color: lidCol,
    });
    g.rect(rightEyeX - eyeRx - 1.2 * s, eyeCenterY - eyeRy - 0.8 * s, eyeRx * 2.15, lidH * 0.54).fill({
      color: lidCol,
    });
    g.rect(rightEyeX - eyeRx - 1.2 * s, eyeCenterY + eyeRy + 0.8 * s - lidH * 0.54, eyeRx * 2.15, lidH * 0.54).fill({
      color: lidCol,
    });
    if (amt > 0.65) {
      g.moveTo(leftEyeX - 3.8 * s, eyeCenterY).lineTo(leftEyeX + 3.8 * s, eyeCenterY);
      g.moveTo(rightEyeX - 3.8 * s, eyeCenterY).lineTo(rightEyeX + 3.8 * s, eyeCenterY);
      g.stroke({ width: 1.05 * s, color: pal.seam, alpha: 0.72, cap: 'round' });
    }
  } else if (expr.eyeState === 'angry') {
    // Angled cropped upper eyelids (iconic angry South Park stare!)
    g.poly([
      leftEyeX - eyeRx - 1.2 * s, eyeCenterY - eyeRy - 1 * s,
      leftEyeX + eyeRx + 0.5 * s, eyeCenterY - eyeRy - 1 * s,
      leftEyeX + eyeRx + 0.5 * s, eyeCenterY - eyeRy * 0.08,
      leftEyeX - eyeRx - 1.2 * s, eyeCenterY - eyeRy * 0.78,
    ]).fill({ color: lidCol });
    g.poly([
      rightEyeX - eyeRx - 0.5 * s, eyeCenterY - eyeRy - 1 * s,
      rightEyeX + eyeRx + 1.2 * s, eyeCenterY - eyeRy - 1 * s,
      rightEyeX + eyeRx + 1.2 * s, eyeCenterY - eyeRy * 0.78,
      rightEyeX - eyeRx - 0.5 * s, eyeCenterY - eyeRy * 0.08,
    ]).fill({ color: lidCol });
    // Crisp dark brow edge lines
    g.moveTo(leftEyeX - eyeRx * 0.92, eyeCenterY - eyeRy * 0.72).lineTo(
      eyeCenterX - 0.4 * s,
      eyeCenterY - eyeRy * 0.14,
    );
    g.moveTo(rightEyeX + eyeRx * 0.92, eyeCenterY - eyeRy * 0.72).lineTo(
      eyeCenterX + 0.4 * s,
      eyeCenterY - eyeRy * 0.14,
    );
    g.stroke({ width: 1.4 * s, color: pal.seam, cap: 'round' });
  } else if (expr.eyeState === 'determined') {
    // Flat deadpan / slightly furrowed upper lids
    g.rect(
      leftEyeX - eyeRx - 1.2 * s,
      eyeCenterY - eyeRy - 1 * s,
      eyeRx * 4.1 + 2 * s,
      eyeRy * 0.58,
    ).fill({ color: lidCol });
    g.moveTo(leftEyeX - eyeRx * 0.85, eyeCenterY - eyeRy * 0.45).lineTo(
      rightEyeX + eyeRx * 0.85,
      eyeCenterY - eyeRy * 0.45,
    );
    g.stroke({ width: 1.1 * s, color: pal.seam, alpha: 0.75, cap: 'round' });
  }

  // Cartman's signature double-chin curve underneath face
  if (boyId === 'cartman' && !flashWhite) {
    g.beginPath()
      .arc(headX + off.faceShiftX * 0.35, headY + headRy * 0.28, headRx * 0.54, 0.34, Math.PI - 0.34)
      .stroke({ width: 1.15 * s, color: pal.seam, alpha: 0.58, cap: 'round' });
  }

  // Replacement-animation mouth cutout library (suppressed for Kenny)
  if (expr.mouthState === 'hidden') return;
  const mx = eyeCenterX;
  const my = headY + (boyId === 'cartman' ? 7.6 : 8.4) * s;

  switch (expr.mouthState) {
    case 'shout_o': {
      const h = (3.6 + expr.jawOpen * 3.1) * s;
      g.ellipse(mx, my + 0.6 * s, 4.4 * s, h).fill({ color: 0x161214 });
      // Tiny red tongue arc at bottom
      g.ellipse(mx, my + h * 0.58, 2.7 * s, Math.max(1.2 * s, h * 0.32)).fill({ color: 0xc24150 });
      break;
    }
    case 'talk': {
      // Classic flat-top D-shaped talking cutout
      const h = (2.8 + expr.jawOpen * 2.5) * s;
      g.roundRect(mx - 4.5 * s, my - 1.2 * s, 9 * s, h, 2.8 * s).fill({ color: 0x161214 });
      g.rect(mx - 3.3 * s, my - 1.0 * s, 6.6 * s, 1.45 * s).fill({ color: 0xf8fafc });
      break;
    }
    case 'grimace': {
      g.roundRect(mx - 5.2 * s, my - 1.5 * s, 10.4 * s, 4.2 * s, 1.8 * s).fill({
        color: 0xf8fafc,
      });
      g.roundRect(mx - 5.2 * s, my - 1.5 * s, 10.4 * s, 4.2 * s, 1.8 * s).stroke({
        width: 1.0 * s,
        color: pal.seam,
      });
      g.moveTo(mx - 4.8 * s, my + 0.6 * s).lineTo(mx + 4.8 * s, my + 0.6 * s);
      g.stroke({ width: 0.85 * s, color: pal.seam, alpha: 0.72 });
      break;
    }
    case 'smirk': {
      // Smug asymmetrical Cartman curl
      g.moveTo(mx - 4.2 * s, my + 0.7 * s)
        .quadraticCurveTo(mx + 0.4 * s, my + 1.2 * s, mx + 4.6 * s * facing, my - 1.3 * s);
      g.stroke({ width: 1.35 * s, color: pal.seam, cap: 'round' });
      break;
    }
    case 'wobble': {
      g.moveTo(mx - 4.8 * s, my + 0.4 * s)
        .quadraticCurveTo(mx - 2.3 * s, my - 2.0 * s, mx, my + 0.6 * s)
        .quadraticCurveTo(mx + 2.3 * s, my + 2.8 * s, mx + 4.8 * s, my - 0.6 * s);
      g.stroke({ width: 1.4 * s, color: pal.seam, cap: 'round' });
      break;
    }
    case 'neutral':
    default: {
      // Clean resting deadpan line
      g.moveTo(mx - 3.6 * s, my).lineTo(mx + 3.6 * s, my);
      g.stroke({ width: 1.3 * s, color: pal.seam, cap: 'round' });
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Per-Boy Hat / Hood Cutout Builders (Borderless + Soft Layer Shadows)
// ---------------------------------------------------------------------------

function drawStanBeanie(
  g: Graphics,
  headX: number,
  headY: number,
  headR: number,
  s: number,
  pal: BoyCanonPalette,
  off: BoyFacingOffsets,
  hatCol: number,
  trimCol: number,
  hairCol: number,
  flashWhite: boolean,
): void {
  const hx = headX + off.hatShiftX * 0.4;
  // Subtle dark-brown hairline bangs peeking neatly under the brim corners
  if (!flashWhite) {
    g.poly([
      headX - headR * 0.88, headY - 4.2 * s,
      headX - headR * 0.56, headY - 5.2 * s,
      headX - headR * 0.72, headY - 1.2 * s,
    ]).fill({ color: hairCol });
    g.poly([
      headX + headR * 0.88, headY - 4.2 * s,
      headX + headR * 0.56, headY - 5.2 * s,
      headX + headR * 0.72, headY - 1.2 * s,
    ]).fill({ color: hairCol });
  }

  // Soft shadow cast by red brim onto forehead
  if (!flashWhite) {
    g.ellipse(headX, headY - 4.3 * s, headR * 0.99, 5.1 * s).fill({
      color: pal.shadow,
      alpha: 0.16,
    });
  }

  // Royal-blue dome beanie crown (borderless)
  g.beginPath()
    .arc(hx, headY - 5.2 * s, headR * 1.03, Math.PI, Math.PI * 2)
    .fill({ color: hatCol });
  drawPaperGrainFlecks(g, hx, headY - headR * 0.62, headR * 0.8, headR * 0.34, 1011, s, flashWhite);

  // Low curved crimson knit cuff brim
  g.roundRect(hx - headR * 1.06, headY - 11.4 * s, headR * 2.12, 6.8 * s, 3.2 * s).fill({
    color: trimCol,
  });
  if (!flashWhite) {
    // Subtle vertical knit seam notches inside cuff
    for (let i = -2; i <= 2; i++) {
      const kx = hx + i * 6.4 * s;
      g.moveTo(kx, headY - 10.6 * s).lineTo(kx, headY - 5.6 * s);
      g.stroke({ width: 0.75 * s, color: pal.trimShade, alpha: 0.32, cap: 'round' });
    }
  }

  // Centered puffy crimson pom-pom + soft base shadow
  const pomX = hx + off.hatShiftX * 0.55;
  const pomY = headY - headR * 1.03 - 6.2 * s;
  if (!flashWhite) {
    g.ellipse(pomX, pomY + 3.2 * s, 5.4 * s, 3.2 * s).fill({
      color: pal.shadow,
      alpha: 0.18,
    });
  }
  g.circle(pomX, pomY, 5.4 * s).fill({ color: trimCol });
  if (!flashWhite) {
    g.circle(pomX - 1.1 * s, pomY - 1.2 * s, 2.2 * s).fill({
      color: pal.trimLit,
      alpha: 0.55,
    });
  }
}

function drawKyleUshanka(
  g: Graphics,
  headX: number,
  headY: number,
  headR: number,
  s: number,
  pal: BoyCanonPalette,
  off: BoyFacingOffsets,
  hatCol: number,
  flapCol: number,
  hairCol: number,
  showTempleHair: boolean,
  flashWhite: boolean,
): void {
  const hx = headX + off.hatShiftX * 0.35;

  // Burnt-orange curly tufts peeking beside temples (subtle at rest, fuller during windup/hit!)
  if (!flashWhite) {
    const tuftR = showTempleHair ? 4.4 * s : 2.7 * s;
    const tuftOffset = showTempleHair ? headR * 0.99 : headR * 0.93;
    g.circle(headX - tuftOffset, headY + 0.5 * s, tuftR).fill({ color: hairCol });
    g.circle(headX + tuftOffset, headY + 0.5 * s, tuftR).fill({ color: hairCol });
    if (showTempleHair) {
      g.circle(headX - tuftOffset + 1.2 * s, headY - 3.6 * s, tuftR * 0.85).fill({ color: hairCol });
      g.circle(headX + tuftOffset - 1.2 * s, headY - 3.6 * s, tuftR * 0.85).fill({ color: hairCol });
    }
  }

  // Soft shadow under front brim and side ear flaps onto head
  if (!flashWhite) {
    g.roundRect(hx - headR * 1.16, headY - 10.6 * s, headR * 2.32, 6.2 * s, 2.6 * s).fill({
      color: pal.shadow,
      alpha: 0.16,
    });
  }

  // Wide padded rounded side ear-flaps hanging beside cheeks (darker green!)
  const flapW = 8.4 * s;
  const flapH = 19.5 * s;
  const flapY = headY - 11.2 * s;
  fillPaperRectRounded(
    g,
    hx - headR * 1.24,
    flapY,
    flapW,
    flapH,
    3.6 * s,
    flapCol,
    pal.shadow,
    off.shadowX * 0.55,
    off.shadowY * 0.45,
    flashWhite ? 0 : 0.14,
  );
  fillPaperRectRounded(
    g,
    hx + headR * 1.24 - flapW,
    flapY,
    flapW,
    flapH,
    3.6 * s,
    flapCol,
    pal.shadow,
    off.shadowX * 0.55,
    off.shadowY * 0.45,
    flashWhite ? 0 : 0.14,
  );

  // Oversized boxy lime-green ushanka body (borderless rounded top)
  const capW = headR * 2.24;
  const capH = 17.5 * s;
  const capX = hx - capW * 0.5;
  const capY = headY - headR * 1.18 - 3.5 * s;
  g.roundRect(capX, capY, capW, capH, 4.8 * s).fill({ color: hatCol });
  drawPaperGrainFlecks(g, hx, capY + capH * 0.46, capW * 0.44, capH * 0.38, 2027, s, flashWhite);

  // Iconic thick folded front fleece flap sitting over the brow
  const frontFlapW = headR * 1.56;
  const frontFlapH = 9.6 * s;
  const frontFlapX = hx - frontFlapW * 0.5;
  const frontFlapY = headY - headR * 1.0 - 1.2 * s;
  if (!flashWhite) {
    g.roundRect(frontFlapX, frontFlapY + 1.5 * s, frontFlapW, frontFlapH, 2.6 * s).fill({
      color: pal.shadow,
      alpha: 0.16,
    });
  }
  g.roundRect(frontFlapX, frontFlapY, frontFlapW, frontFlapH, 2.6 * s).fill({
    color: flapCol,
  });
  // Slight bright lime upper highlight edge along top fold
  if (!flashWhite) {
    g.roundRect(frontFlapX + 2.2 * s, frontFlapY + 1.1 * s, frontFlapW - 4.4 * s, 2.2 * s, 1 * s).fill({
      color: pal.hatLit,
      alpha: 0.35,
    });
  }
}

function drawCartmanBeanie(
  g: Graphics,
  headX: number,
  headY: number,
  headRx: number,
  headRy: number,
  s: number,
  pal: BoyCanonPalette,
  off: BoyFacingOffsets,
  hatCol: number,
  trimCol: number,
  flashWhite: boolean,
): void {
  const hx = headX + off.hatShiftX * 0.35;

  // Soft shadow cast by yellow brim onto broad forehead
  if (!flashWhite) {
    g.ellipse(headX, headY - 4.4 * s, headRx * 0.98, 5.2 * s).fill({
      color: pal.shadow,
      alpha: 0.15,
    });
  }

  // Broad cyan/teal knit beanie upper dome hugging horizontal oval head
  const domePts: number[] = [];
  const domeSegs = 20;
  for (let i = 0; i <= domeSegs; i++) {
    const a = Math.PI + (i / domeSegs) * Math.PI;
    domePts.push(
      hx + Math.cos(a) * headRx * 1.03,
      headY - 6.0 * s + Math.sin(a) * headRy * 0.92,
    );
  }
  g.poly(domePts).fill({ color: hatCol });
  drawPaperGrainFlecks(g, hx, headY - headRy * 0.68, headRx * 0.72, headRy * 0.28, 3031, s, flashWhite);

  // Low bright-yellow cuff brim hugging wide head right above eyes
  g.roundRect(hx - headRx * 1.04, headY - 12.2 * s, headRx * 2.08, 7.2 * s, 3.5 * s).fill({
    color: trimCol,
  });
  if (!flashWhite) {
    for (let i = -2; i <= 2; i++) {
      const kx = hx + i * 7.2 * s;
      g.moveTo(kx, headY - 11.2 * s).lineTo(kx, headY - 6.0 * s);
      g.stroke({ width: 0.75 * s, color: pal.trimShade, alpha: 0.32, cap: 'round' });
    }
  }

  // Chunky centered yellow pom-pom
  const pomX = hx + off.hatShiftX * 0.55;
  const pomY = headY - headRy * 1.05 - 5.4 * s;
  if (!flashWhite) {
    g.ellipse(pomX, pomY + 3.2 * s, 6.0 * s, 3.4 * s).fill({
      color: pal.shadow,
      alpha: 0.16,
    });
  }
  g.ellipse(pomX, pomY, 6.2 * s, 5.4 * s).fill({ color: trimCol });
  if (!flashWhite) {
    g.ellipse(pomX - 1.3 * s, pomY - 1.2 * s, 2.4 * s, 1.9 * s).fill({
      color: pal.trimLit,
      alpha: 0.6,
    });
  }
}

// ---------------------------------------------------------------------------
// Craft-Matte Episode Weapons (Matching south_park.png Cardboard/Craft Aesthetic)
// ---------------------------------------------------------------------------

function drawSouthParkMatteWeapon(
  g: Graphics,
  frontArmX: number,
  frontArmY: number,
  facing: 1 | -1,
  s: number,
  swing: number,
  spm: SouthParkMeleeId | undefined,
  mw: MeleeWeaponId,
  shadowCol: number,
  seamCol: number,
  flashWhite: boolean,
  accent: number,
): void {
  const swingAng = swing > 0 ? facing * (0.25 + swing * 0.92) : -facing * 0.36;
  const dirX = Math.sin(swingAng);
  const dirY = -Math.cos(swingAng);
  const tipX = frontArmX + dirX * 33 * s + facing * 13 * s;
  const tipY = frontArmY + dirY * 27 * s;

  // Soft shadow directly under weapon grip
  if (!flashWhite) {
    g.moveTo(frontArmX + 1.5 * s, frontArmY + 2 * s).lineTo(tipX + 1.5 * s, tipY + 2 * s);
    g.stroke({ width: 5.2 * s, color: shadowCol, alpha: 0.14, cap: 'round' });
  }

  if (spm === 'sp_sword_truths') {
    // Sword of a Thousand Truths: matte steel-blue broad facet blade + gold crossguard
    g.moveTo(frontArmX, frontArmY).lineTo(tipX, tipY);
    g.stroke({ width: 5.8 * s, color: flashWhite ? 0xffffff : 0x4f7ca8, cap: 'round' });
    g.moveTo(frontArmX, frontArmY).lineTo(tipX, tipY);
    g.stroke({ width: 2.3 * s, color: flashWhite ? 0xffffff : 0x9fc4e6, cap: 'round' });
    // Layered gold crossguard
    const gx = frontArmX + facing * 3.5 * s;
    g.moveTo(gx - 6.5 * s, frontArmY + 4.2 * s).lineTo(gx + 6.5 * s, frontArmY - 4.2 * s);
    g.stroke({ width: 3.8 * s, color: 0xc98a1f, cap: 'round' });
    g.circle(frontArmX - facing * 4 * s, frontArmY + 3.5 * s, 2.8 * s).fill({ color: 0xb45309 });
  } else if (spm === 'sp_elf_staff') {
    // High Jew Elf King's Staff: matte bark branch + flat twine + faceted emerald cutout
    const gripX = frontArmX - facing * 8 * s;
    const gripY = frontArmY + 11 * s;
    g.moveTo(gripX, gripY).lineTo(tipX, tipY);
    g.stroke({ width: 4.6 * s, color: 0x6f4324, cap: 'round' });
    g.circle(tipX, tipY, 6.2 * s).fill({ color: 0x16803c });
    g.circle(tipX - 1.5 * s, tipY - 1.6 * s, 2.5 * s).fill({ color: 0x52c46d, alpha: 0.65 });
  } else if (spm === 'sp_nightstick') {
    // Officer Cartman's Authoritah! Nightstick
    const endX = tipX * 0.92 + frontArmX * 0.08;
    const endY = tipY * 0.92 + frontArmY * 0.08;
    g.moveTo(frontArmX, frontArmY).lineTo(endX, endY);
    g.stroke({ width: 5.4 * s, color: 0x20242c, cap: 'round' });
    g.circle(endX, endY, 2.4 * s).fill({ color: 0x64748b });
    g.moveTo(frontArmX, frontArmY).lineTo(frontArmX - facing * 7.5 * s, frontArmY - 7.5 * s);
    g.stroke({ width: 3.8 * s, color: 0x3b4252, cap: 'round' });
  } else if (spm === 'sp_ninja_sai') {
    // Mysterion / Ninja Kenny's twin-pronged matte steel Sai
    g.moveTo(frontArmX, frontArmY).lineTo(tipX, tipY);
    g.stroke({ width: 3.4 * s, color: 0x9aa6b5, cap: 'round' });
    g.moveTo(frontArmX - 5.2 * s, frontArmY - 3 * s).lineTo(frontArmX + 5.2 * s, frontArmY + 3 * s);
    g.stroke({ width: 2.8 * s, color: 0x5b2a82, cap: 'round' });
    g.moveTo(frontArmX - 4.5 * s, frontArmY - 2.6 * s).lineTo(frontArmX + dirX * 9 * s - 4 * s, frontArmY + dirY * 8 * s);
    g.moveTo(frontArmX + 4.5 * s, frontArmY + 2.6 * s).lineTo(frontArmX + dirX * 9 * s + 4 * s, frontArmY + dirY * 8 * s);
    g.stroke({ width: 2.1 * s, color: 0x798494, cap: 'round' });
  } else if (mw === 'staff') {
    g.moveTo(frontArmX - facing * 8 * s, frontArmY + 8 * s).lineTo(tipX, tipY);
    g.stroke({ width: 4.0 * s, color: 0xa66126, cap: 'round' });
    g.moveTo(tipX, tipY).lineTo(tipX + facing * 9 * s, tipY + 4 * s);
    g.stroke({ width: 5.0 * s, color: 0x1e2028, cap: 'round' });
  } else if (mw === 'umbrella') {
    g.moveTo(frontArmX, frontArmY).lineTo(tipX, tipY);
    g.stroke({ width: 3.3 * s, color: 0x64748b, cap: 'round' });
    g.beginPath().arc(tipX, tipY, 11 * s, Math.PI, Math.PI * 2).fill({ color: accent });
  } else {
    g.moveTo(frontArmX, frontArmY).lineTo(tipX, tipY);
    g.stroke({
      width: 4.4 * s,
      color: mw === 'dual_daggers' ? 0x94a3b8 : 0x7d4c27,
      cap: 'round',
    });
    if (mw !== 'dual_daggers') {
      g.moveTo(frontArmX, frontArmY).lineTo(tipX, tipY);
      g.stroke({ width: 0.9 * s, color: seamCol, alpha: 0.3, cap: 'round' });
    }
  }
}

// ---------------------------------------------------------------------------
// Main Shared Borderless Cutout Entry Point (Stan / Kyle / Cartman / Kenny)
// ---------------------------------------------------------------------------

export interface DrawSouthParkBoyCutoutOptions {
  boyId: SouthParkBoyId;
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  action: FighterAction;
  actionProgress: number;
  runPhase: number;
  time: number;
  sp: SouthParkCharacterSpec;
  flashWhite: boolean;
  isBlocking: boolean;
  isWindup: boolean;
  isPlayer: boolean;
  reducedFlashing?: boolean;
  southParkMelee?: SouthParkMeleeId;
  meleeWeapon?: MeleeWeaponId;
  expressionOverride?: BoyEyeState;
  mouthOverride?: BoyMouthState;
}

/**
 * Draws Stan, Kyle, Cartman, or Kenny as an authentic borderless modern-season
 * construction-paper cutout with soft layered shadows, staggered blinking,
 * replacement mouths/hands, subtle cardstock flecks, and matte episode weapons.
 */
export function drawSouthParkBoyCutout(
  g: Graphics,
  opts: DrawSouthParkBoyCutoutOptions,
): void {
  const {
    boyId,
    x,
    y,
    facing,
    action,
    actionProgress,
    runPhase,
    time,
    sp,
    flashWhite,
    isBlocking,
    isWindup,
    isPlayer,
    reducedFlashing = false,
    southParkMelee,
    meleeWeapon,
    expressionOverride,
    mouthOverride,
  } = opts;

  const pal = SOUTH_PARK_BOY_CANON_PALETTES[boyId];
  const isCartman = boyId === 'cartman';
  const isKenny = boyId === 'kenny';
  const isKyle = boyId === 'kyle';
  const isStan = boyId === 'stan';

  const s = opts.scale * (sp.heightMult || 1);
  const wMul = isCartman ? 1.38 : isKenny ? 0.97 : isKyle ? 0.98 : 1.0;
  const off = computeBoyFacingOffsets(facing, wMul, s);

  // Authentic South Park hop-shuffle waddle cycle
  const waddle = action === 'run' ? Math.sin(runPhase * 2) * 2.8 * s : 0;
  const hopY =
    action === 'run'
      ? Math.abs(Math.cos(runPhase)) * 4.8 * s
      : reducedFlashing
        ? 0
        : Math.sin(time * 2.3 + pal.blinkOffsetSec) * 0.45 * s;
  const bodyY = y - hopY;

  const hasWeapon = isPlayer && Boolean(southParkMelee || meleeWeapon);
  const expr = resolveBoyExpression({
    boyId,
    action,
    actionProgress,
    timeSec: time,
    isWindup,
    isBlocking,
    flashWhite,
    reducedFlashing,
    expressionOverride,
    mouthOverride,
    hasWeapon,
  });

  const skin = flashWhite ? 0xffffff : pal.skin;
  const coat = flashWhite ? 0xffffff : pal.coat;
  const coatShade = flashWhite ? 0xffffff : pal.coatShade;
  const pants = flashWhite ? 0xffffff : pal.pants;
  const pantsShade = flashWhite ? 0xffffff : pal.pantsShade;
  const hat = flashWhite ? 0xffffff : pal.hat;
  const trim = flashWhite ? 0xffffff : pal.trim;
  const mittens = flashWhite ? 0xffffff : pal.mittens;
  const shoes = flashWhite ? 0xffffff : pal.shoes;
  const shoeLit = flashWhite ? 0xffffff : pal.shoesLit;

  // 1. Pants & wide rounded flat-soled black boots
  drawBoyBoots(
    g,
    x,
    y,
    bodyY,
    facing,
    s,
    wMul,
    action,
    runPhase,
    pal,
    off,
    pants,
    pantsShade,
    shoes,
    shoeLit,
    flashWhite,
    isCartman,
  );

  // Arm swing kinematics
  const isAttack =
    action === 'light1' ||
    action === 'light2' ||
    action === 'light3' ||
    action === 'heavy' ||
    action === 'airSlam' ||
    action === 'special' ||
    action === 'riposte';
  const swing = isAttack ? Math.sin(Math.min(1, actionProgress * 1.4) * Math.PI) : 0;

  const shoulderY = bodyY - (isCartman ? 42.5 : 43.5) * s;
  const backArmX = x - facing * ((isCartman ? 24.5 : 17.5) * wMul * 0.92 - swing * 4) * s;
  const backArmY = bodyY - 29.5 * s;
  const frontArmX = x + facing * ((isCartman ? 23.0 : 17.0) * wMul * 0.9 + swing * 20) * s;
  const frontArmY = bodyY - (31.5 + swing * 8.5) * s;

  // 2. Back sleeve + mitten (slightly deeper shaded layer behind torso)
  g.moveTo(x - facing * (isCartman ? 18 : 12.2) * s, shoulderY + 3.5 * s).lineTo(backArmX, backArmY);
  g.stroke({
    width: (isCartman ? 11.4 : 8.8) * s,
    color: coatShade,
    cap: 'round',
  });
  drawBoyMitten(
    g,
    backArmX,
    backArmY,
    facing,
    s,
    flashWhite ? 0xffffff : pal.mittensShade,
    pal.mittensShade,
    pal.shadow,
    off.shadowX * 0.45,
    off.shadowY * 0.45,
    expr.handState === 'grip' ? 'rest' : expr.handState,
    pal.seam,
    flashWhite,
  );

  // 3. Bespoke borderless torso / winter coat per character
  const torsoTopY = bodyY - 46.5 * s;
  const torsoBotY = bodyY - 16.5 * s;

  if (isCartman) {
    // Plump wide pear-shaped dome torso bulging over short legs!
    if (!flashWhite) {
      g.ellipse(x + off.shadowX * 0.7, bodyY - 30 * s + off.shadowY * 0.7, 26.8 * s, 17.5 * s).fill({
        color: pal.shadow,
        alpha: 0.14,
      });
    }
    g.poly([
      x - 16.5 * s + waddle * 0.15, torsoTopY + 1 * s,
      x + 16.5 * s + waddle * 0.15, torsoTopY + 1 * s,
      x + 25.5 * s, bodyY - 34 * s,
      x + 26.8 * s, bodyY - 22.5 * s,
      x + 20.5 * s, torsoBotY + 0.8 * s,
      x - 20.5 * s, torsoBotY + 0.8 * s,
      x - 26.8 * s, bodyY - 22.5 * s,
      x - 25.5 * s, bodyY - 34 * s,
    ]).fill({ color: coat });
    // Soft rounded coat belly fill rounding out polygon corners
    g.ellipse(x + waddle * 0.08, bodyY - 27.5 * s, 26.2 * s, 13.8 * s).fill({
      color: coat,
    });
    drawPaperGrainFlecks(g, x, bodyY - 29 * s, 21 * s, 11 * s, 4049, s, flashWhite);

    if (!flashWhite) {
      // Center front placket seam + 3 matte black snap buttons
      const px = x + off.placketShiftX * 0.7;
      g.moveTo(px, torsoTopY + 3 * s).lineTo(px, torsoBotY + 0.5 * s);
      g.stroke({ width: 1.05 * s, color: pal.seam, alpha: 0.65 });
      for (const by of [bodyY - 37.5 * s, bodyY - 30.2 * s, bodyY - 22.8 * s]) {
        g.circle(px, by, 1.8 * s).fill({ color: 0x161416 });
      }
      // Subtle lower coat overhang fold shadow
      g.beginPath()
        .arc(x, bodyY - 22.5 * s, 21 * s, 0.25, Math.PI - 0.25)
        .stroke({ width: 1.1 * s, color: coatShade, alpha: 0.35, cap: 'round' });
    }
  } else if (isKenny) {
    // Compact puffy rounded orange parka with slight waist taper & quilt lines
    if (!flashWhite) {
      g.roundRect(x - 16.2 * s + off.shadowX * 0.7, torsoTopY + off.shadowY * 0.6, 32.4 * s, 30.5 * s, 7.5 * s).fill({
        color: pal.shadow,
        alpha: 0.14,
      });
    }
    g.poly([
      x - 14.5 * s + waddle * 0.2, torsoTopY,
      x + 14.5 * s + waddle * 0.2, torsoTopY,
      x + 18.8 * s, torsoBotY,
      x - 18.8 * s, torsoBotY,
    ]).fill({ color: coat });
    g.roundRect(x - 16.5 * s + waddle * 0.1, torsoTopY, 33 * s, 30.2 * s, 6.5 * s).fill({
      color: coat,
    });
    drawPaperGrainFlecks(g, x, bodyY - 30.5 * s, 14 * s, 11 * s, 5051, s, flashWhite);

    if (!flashWhite) {
      const px = x + off.placketShiftX * 0.75;
      // Central parka zipper line
      g.moveTo(px, torsoTopY + 2 * s).lineTo(px, torsoBotY);
      g.stroke({ width: 1.05 * s, color: pal.seam, alpha: 0.68 });
      // Subtle horizontal puff quilt line across waist
      g.moveTo(x - 15 * s, bodyY - 25.5 * s).lineTo(x + 15 * s, bodyY - 25.5 * s);
      g.stroke({ width: 0.9 * s, color: coatShade, alpha: 0.35, cap: 'round' });
      // Dark-brown collar tuck beneath hood
      g.ellipse(px, torsoTopY + 2.2 * s, 6.8 * s, 2.8 * s).fill({ color: trim });
    }
  } else {
    // Stan & Kyle balanced 4th-grader trapezoid coat (borderless + soft drop shadow)
    const topW = 14.5 * s * wMul;
    const botW = 18.8 * s * wMul;
    if (!flashWhite) {
      g.poly([
        x - topW + waddle * 0.2 + off.shadowX * 0.65, torsoTopY + off.shadowY * 0.6,
        x + topW + waddle * 0.2 + off.shadowX * 0.65, torsoTopY + off.shadowY * 0.6,
        x + botW + off.shadowX * 0.65, torsoBotY + off.shadowY * 0.6,
        x - botW + off.shadowX * 0.65, torsoBotY + off.shadowY * 0.6,
      ]).fill({ color: pal.shadow, alpha: 0.14 });
    }
    g.poly([
      x - topW + waddle * 0.2, torsoTopY,
      x + topW + waddle * 0.2, torsoTopY,
      x + botW, torsoBotY,
      x - botW, torsoBotY,
    ]).fill({ color: coat });
    drawPaperGrainFlecks(g, x, bodyY - 30.5 * s, 14 * s, 11 * s, isStan ? 6067 : 7079, s, flashWhite);

    if (!flashWhite) {
      const px = x + off.placketShiftX * 0.72;
      // Clean zipper placket line
      g.moveTo(px, torsoTopY + 2 * s).lineTo(px, torsoBotY);
      g.stroke({ width: 1.05 * s, color: pal.seam, alpha: 0.68 });

      if (isStan) {
        // Stan's signature crimson fold-over collar!
        g.poly([
          x - 10.5 * s + waddle * 0.15, torsoTopY - 0.5 * s,
          x + 10.5 * s + waddle * 0.15, torsoTopY - 0.5 * s,
          px + 5.8 * s, torsoTopY + 6.4 * s,
          px, torsoTopY + 4.4 * s,
          px - 5.8 * s, torsoTopY + 6.4 * s,
        ]).fill({ color: pal.collar });
        // Faint shadow cast by collar lapels onto brown jacket
        g.moveTo(px - 6.2 * s, torsoTopY + 6.8 * s)
          .lineTo(px, torsoTopY + 5.0 * s)
          .lineTo(px + 6.2 * s, torsoTopY + 6.8 * s);
        g.stroke({ width: 1.0 * s, color: pal.shadow, alpha: 0.22, cap: 'round' });
      } else if (isKyle) {
        // Kyle's dark-green turtleneck collar peek
        g.roundRect(x - 7.5 * s + off.placketShiftX * 0.3, torsoTopY - 0.8 * s, 15 * s, 4.6 * s, 1.8 * s).fill({
          color: pal.collar,
        });
        // Two flat orange patch pockets with folded top flaps!
        for (const side of [-1, 1]) {
          const pocketX = x + side * 8.6 * s + off.placketShiftX * 0.25 - 4.3 * s;
          const pocketY = bodyY - 29.8 * s;
          g.roundRect(pocketX, pocketY, 8.6 * s, 8.4 * s, 1.4 * s).fill({
            color: coatShade,
            alpha: 0.28,
          });
          g.moveTo(pocketX, pocketY).lineTo(pocketX + 8.6 * s, pocketY);
          g.moveTo(pocketX, pocketY).lineTo(pocketX, pocketY + 8.4 * s);
          g.moveTo(pocketX + 8.6 * s, pocketY).lineTo(pocketX + 8.6 * s, pocketY + 8.4 * s);
          g.moveTo(pocketX, pocketY + 8.4 * s).lineTo(pocketX + 8.6 * s, pocketY + 8.4 * s);
          g.stroke({ width: 0.85 * s, color: pal.seam, alpha: 0.48 });
          // Small top flap crease
          g.moveTo(pocketX - 0.3 * s, pocketY + 2.4 * s).lineTo(pocketX + 8.9 * s, pocketY + 2.4 * s);
          g.stroke({ width: 0.85 * s, color: pal.seam, alpha: 0.45 });
        }
      }
    }
  }

  // 4. Oversized Construction-Paper Head + Soft Shadow onto Coat Collar
  const headR = 18.8 * s;
  const headX = x + waddle * 0.22;
  const headY = bodyY - 60.5 * s;
  const headRx = isCartman ? headR * 1.19 : headR * 1.02;
  const headRy = isCartman ? headR * 0.96 : headR * 0.97;

  // Soft pop-up-book shadow cast by the head onto upper coat/collar
  if (!flashWhite) {
    g.ellipse(headX + off.shadowX * 0.35, headY + 4.4 * s, headRx * 0.88, headRy * 0.86).fill({
      color: pal.shadow,
      alpha: 0.2,
    });
  }

  if (isKenny) {
    // Kenny's SOLID puffy orange hood shell enveloping his head (NO hollow ring!)
    g.ellipse(headX, headY - 0.6 * s, headRx * 1.15, headRy * 1.13).fill({ color: hat });
    drawPaperGrainFlecks(g, headX, headY - 8 * s, headRx * 0.78, headRy * 0.45, 8089, s, flashWhite);
    // Subtle dark-brown fur outer rim & deep dark hood recess framing eyes/bridge with blink clearance
    g.ellipse(headX + off.faceShiftX * 0.78, headY + 0.3 * s, 13.6 * s, 11.2 * s).fill({
      color: trim,
    });
    g.ellipse(headX + off.faceShiftX * 0.85, headY + 0.4 * s, 11.9 * s, 9.4 * s).fill({
      color: flashWhite ? 0xffffff : pal.trimShade,
    });
    // Narrow visible skin patch peeking inside muffled hood
    g.ellipse(headX + off.faceShiftX * 0.92, headY + 0.3 * s, 8.2 * s, 5.4 * s).fill({
      color: skin,
    });
  } else {
    // Borderless round construction-paper head
    g.ellipse(headX, headY, headRx, headRy).fill({ color: skin });
    drawPaperGrainFlecks(g, headX, headY + 4 * s, headRx * 0.7, headRy * 0.55, 9091, s, flashWhite);
  }

  // 5. Eyes, Eyelids, Brows, Double-Chin & Replacement Mouth Cutouts
  drawBoyFace(
    g,
    headX,
    headY,
    headRx,
    headRy,
    facing,
    s,
    boyId,
    pal,
    off,
    expr,
    skin,
    flashWhite,
  );

  // 6. Character Signature Hats (Borderless layered cutouts)
  if (isStan) {
    drawStanBeanie(
      g,
      headX,
      headY,
      headR,
      s,
      pal,
      off,
      hat,
      trim,
      flashWhite ? 0xffffff : pal.hair,
      flashWhite,
    );
  } else if (isKyle) {
    drawKyleUshanka(
      g,
      headX,
      headY,
      headR,
      s,
      pal,
      off,
      hat,
      trim,
      flashWhite ? 0xffffff : pal.hair,
      expr.showTempleHair,
      flashWhite,
    );
  } else if (isCartman) {
    drawCartmanBeanie(
      g,
      headX,
      headY,
      headRx,
      headRy,
      s,
      pal,
      off,
      hat,
      trim,
      flashWhite,
    );
  } else if (isKenny && !flashWhite) {
    // Dangling tied black hood drawstrings rendered cleanly in front of the hood bottom rim
    const dxTie = headX + off.faceShiftX * 0.55;
    const dyTie = headY + headRy * 0.68;
    const sway = Math.sin(time * 4.5 + runPhase) * 1.4 * s * (reducedFlashing ? 0 : 1);
    g.moveTo(dxTie - 2.6 * s, dyTie).lineTo(dxTie - 3.9 * s + sway * 0.4, dyTie + 11.2 * s);
    g.moveTo(dxTie + 2.6 * s, dyTie).lineTo(dxTie + 3.4 * s + sway * 0.5, dyTie + 10.1 * s);
    g.stroke({ width: 1.25 * s, color: 0x161416, cap: 'round' });
    g.circle(dxTie, dyTie + 0.3 * s, 1.55 * s).fill({ color: 0x161416 });
    g.circle(dxTie - 3.9 * s + sway * 0.4, dyTie + 11.2 * s, 1.3 * s).fill({ color: 0x161416 });
    g.circle(dxTie + 3.4 * s + sway * 0.5, dyTie + 10.1 * s, 1.3 * s).fill({ color: 0x161416 });
  }

  // 7. Front Sleeve + Mitten (overlapping torso with subtle cast shadow!)
  const frontShoulderX = x + facing * (isCartman ? 18.2 : 12.2) * s;
  if (!flashWhite) {
    g.moveTo(frontShoulderX + off.shadowX * 0.5, shoulderY + 3.5 * s + off.shadowY * 0.5)
      .lineTo(frontArmX + off.shadowX * 0.5, frontArmY + off.shadowY * 0.5);
    g.stroke({
      width: (isCartman ? 11.4 : 8.8) * s,
      color: pal.shadow,
      alpha: 0.14,
      cap: 'round',
    });
  }
  g.moveTo(frontShoulderX, shoulderY + 3.5 * s).lineTo(frontArmX, frontArmY);
  g.stroke({
    width: (isCartman ? 11.4 : 8.8) * s,
    color: coat,
    cap: 'round',
  });
  drawBoyMitten(
    g,
    frontArmX,
    frontArmY,
    facing,
    s,
    mittens,
    pal.mittensShade,
    pal.shadow,
    off.shadowX * 0.45,
    off.shadowY * 0.45,
    expr.handState,
    pal.seam,
    flashWhite,
  );

  // 8. Craft-matte Episode Melee Weapons
  if (isPlayer) {
    drawSouthParkMatteWeapon(
      g,
      frontArmX,
      frontArmY,
      facing,
      s,
      swing,
      southParkMelee,
      meleeWeapon ?? 'sword',
      pal.shadow,
      pal.seam,
      flashWhite,
      trim,
    );
  }

  // 9. Borderless matte cardboard trash-can lid / pillow shield when blocking
  if (isBlocking) {
    fillPaperRectRounded(
      g,
      x + facing * (isCartman ? 26 : 21) * s,
      bodyY - 47 * s,
      7.4 * s,
      32 * s,
      3.4 * s,
      flashWhite ? 0xffffff : 0x9aa6b5,
      pal.shadow,
      off.shadowX * 0.7,
      off.shadowY * 0.6,
      0.2,
    );
  }
}

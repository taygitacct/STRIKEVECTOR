/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack (Phase 3: +25 Iconic Species)
 * Expands total hand-crafted bespoke coverage from 27 -> 52 flagship bosses across
 * Dark Souls, Dragon Ball, One Piece, Nintendo, JoJo, Chainsaw Man, Matrix,
 * Cyberpunk, Arcane, and Creator Icons.
 */
import {
  spEllipse,
  spFourPointStar,
  spGlowAura,
  spGroundShadow,
  spLine,
  spMix,
  spPoly,
  spPx,
  spVbox,
} from './vectormonSpritePrimitives';
import { drawSevikaUpgraded } from './vectormonSpritesBatch18';

export interface ExtraSpritePalette {
  p: string;
  s: string;
  a: string;
  shiny: boolean;
}

export type BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
) => void;

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, outline = '#0d111b'): void {
  ctx.fillStyle = outline;
  ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, Math.round(h) + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function tri(ctx: CanvasRenderingContext2D, pts: [number, number][], fill: string, outline = '#0d111b'): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawVaelor(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.1;
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [15, 16 + b], [-15, 16 + b]], pal.shiny ? '#fbbf24' : '#334155');
  box(ctx, -9, -12 + b, 18, 22, pal.shiny ? '#fde047' : '#475569');
  box(ctx, -7, -26 + b, 14, 14, '#1e293b');
  tri(ctx, [[-7, -26 + b], [0, -34 + b], [7, -26 + b]], pal.a);
  if (!isBack) {
    r(ctx, -4, -20 + b, 8, 2, '#f97316');
    r(ctx, -3, -20 + b, 6, 1, '#fef08a');
  }
  box(ctx, 11, -24 + b, 3, 38, '#94a3b8');
  r(ctx, 11, -24 + b, 3, 8, '#f97316');
}

function drawOrnsteinSmough(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.2) * 1.0;
  // Golden Lion Knight silhouette
  const gold = pal.shiny ? '#67e8f9' : '#f59e0b';
  tri(ctx, [[-10, -14 + b], [10, -14 + b], [14, 16 + b], [-14, 16 + b]], '#991b1b');
  box(ctx, -10, -12 + b, 20, 22, gold);
  box(ctx, -8, -26 + b, 16, 14, gold);
  tri(ctx, [[-2, -26 + b], [0, -36 + b], [4, -26 + b]], '#dc2626');
  tri(ctx, [[-8, -24 + b], [-14, -29 + b], [-6, -20 + b]], gold);
  tri(ctx, [[8, -24 + b], [14, -29 + b], [6, -20 + b]], gold);
  if (!isBack) {
    r(ctx, -5, -19 + b, 4, 2, '#0f172a');
    r(ctx, 1, -19 + b, 4, 2, '#0f172a');
  }
  // Dragonslayer cross-spear
  box(ctx, 12, -28 + b, 2, 42, '#fde047');
  tri(ctx, [[13, -34 + b], [9, -22 + b], [17, -22 + b]], '#fef08a');
}

function drawNamelessKing(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.5) * 1.2;
  const robe = pal.shiny ? '#fde047' : '#334155';
  tri(ctx, [[-12, -12 + b], [12, -12 + b], [17, 16 + b], [-17, 16 + b]], '#1e293b');
  box(ctx, -9, -12 + b, 18, 22, robe);
  // Storm mane + golden crown
  tri(ctx, [[-13, -18 + b], [-8, -32 + b], [0, -24 + b], [8, -32 + b], [13, -18 + b]], '#e2e8f0');
  box(ctx, -7, -26 + b, 14, 12, '#0f172a');
  r(ctx, -7, -28 + b, 14, 4, '#facc15');
  if (!isBack) {
    r(ctx, -4, -21 + b, 3, 2, '#38bdf8');
    r(ctx, 2, -21 + b, 3, 2, '#38bdf8');
  }
  // Storm swordspear
  box(ctx, 13, -28 + b, 2, 40, '#f59e0b');
  tri(ctx, [[14, -36 + b], [11, -24 + b], [17, -24 + b]], '#38bdf8');
}

function drawGael(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.4) * 1.2;
  const crimson = pal.shiny ? '#a855f7' : '#b91c1c';
  tri(ctx, [[-16, -14 + b], [16, -14 + b], [20, 14 + b], [-18, 16 + b]], crimson);
  box(ctx, -9, -12 + b, 18, 22, '#475569');
  // Pointed hood
  tri(ctx, [[-9, -12 + b], [0, -34 + b], [9, -12 + b]], crimson);
  if (!isBack) {
    r(ctx, -5, -20 + b, 10, 5, '#e2e8f0');
    r(ctx, -3, -22 + b, 2, 2, '#ef4444');
    r(ctx, 2, -22 + b, 2, 2, '#ef4444');
  }
  // Broken greatsword
  box(ctx, 12, -26 + b, 4, 34, '#94a3b8');
  r(ctx, 10, -2 + b, 8, 2, '#334155');
}

function drawMalakor(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.0) * 1.0;
  tri(ctx, [[-12, -14 + b], [12, -14 + b], [16, 16 + b], [-16, 16 + b]], pal.shiny ? '#fde047' : '#18181b');
  box(ctx, -9, -12 + b, 18, 22, '#27272a');
  r(ctx, -6, -8 + b, 12, 2, '#f97316');
  r(ctx, -4, -3 + b, 8, 2, '#ef4444');
  box(ctx, -7, -26 + b, 14, 14, '#3f3f46');
  r(ctx, -7, -30 + b, 3, 5, '#f59e0b');
  r(ctx, -1, -32 + b, 3, 7, '#f97316');
  r(ctx, 4, -30 + b, 3, 5, '#f59e0b');
  if (!isBack) {
    r(ctx, -4, -20 + b, 8, 2, '#fb923c');
  }
  // Coiled flame sword
  box(ctx, 12, -28 + b, 3, 40, '#f97316');
  r(ctx, 13, -24 + b, 1, 22, '#fef08a');
}

function drawVegetaSaiyan(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.0) * 1.0;
  box(ctx, -8, -10 + b, 16, 20, '#1d4ed8');
  box(ctx, -11, -12 + b, 22, 10, '#f8fafc');
  box(ctx, -12, -14 + b, 5, 6, pal.shiny ? '#38bdf8' : '#f59e0b');
  box(ctx, 7, -14 + b, 5, 6, pal.shiny ? '#38bdf8' : '#f59e0b');
  // Flame hair
  tri(ctx, [[-9, -20 + b], [-5, -36 + b], [0, -30 + b], [5, -36 + b], [9, -20 + b]], '#0f172a');
  box(ctx, -7, -23 + b, 14, 11, '#fde0b5');
  if (!isBack) {
    r(ctx, -5, -19 + b, 4, 2, '#0f172a');
    r(ctx, 1, -19 + b, 5, 4, '#ef4444'); // Scouter
  }
}

function drawMajinVegeta(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.6) * 1.0;
  box(ctx, -8, -10 + b, 16, 22, '#1d4ed8');
  tri(ctx, [[-11, -20 + b], [-6, -37 + b], [0, -31 + b], [6, -37 + b], [11, -20 + b]], pal.shiny ? '#38bdf8' : '#facc15');
  box(ctx, -7, -23 + b, 14, 11, '#fde0b5');
  if (!isBack) {
    r(ctx, -1, -22 + b, 2, 2, '#0f172a'); // M mark
    r(ctx, -5, -18 + b, 3, 2, '#22d3ee');
    r(ctx, 2, -18 + b, 3, 2, '#22d3ee');
  }
}

function drawGokuBlack(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.0) * 1.0;
  box(ctx, -9, -12 + b, 18, 24, '#18181b');
  r(ctx, -9, 2 + b, 18, 3, '#dc2626');
  const hair = pal.shiny ? '#fde047' : '#f472b6'; // SSJ Rose
  tri(ctx, [[-12, -22 + b], [-5, -36 + b], [2, -28 + b], [10, -35 + b], [12, -20 + b]], hair);
  box(ctx, -7, -23 + b, 14, 11, '#fde0b5');
  if (!isBack) {
    r(ctx, -4, -18 + b, 3, 2, '#ec4899');
    r(ctx, 2, -18 + b, 3, 2, '#ec4899');
  }
}

function drawBrolyDbs(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.0) * 1.0;
  box(ctx, -13, -14 + b, 26, 20, '#f0c49a');
  box(ctx, -11, 2 + b, 22, 12, '#7e22ce');
  r(ctx, -11, 2 + b, 22, 3, '#22c55e');
  tri(ctx, [[-14, -22 + b], [-7, -38 + b], [0, -30 + b], [8, -38 + b], [14, -22 + b]], pal.shiny ? '#38bdf8' : '#4ade80');
  box(ctx, -8, -26 + b, 16, 12, '#f0c49a');
  if (!isBack) {
    r(ctx, -5, -21 + b, 3, 2, '#fef08a');
    r(ctx, 2, -21 + b, 3, 2, '#fef08a');
    r(ctx, -2, -18 + b, 4, 1, '#991b1b'); // Scar
  }
}

function drawKingPiccolo(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.9) * 1.0;
  const green = pal.shiny ? '#facc15' : '#16a34a';
  box(ctx, -10, -12 + b, 20, 24, '#581c87');
  box(ctx, -8, -26 + b, 16, 14, green);
  // Antennae
  r(ctx, -5, -34 + b, 2, 8, green);
  r(ctx, 3, -34 + b, 2, 8, green);
  if (!isBack) {
    r(ctx, -5, -20 + b, 3, 2, '#ef4444');
    r(ctx, 2, -20 + b, 3, 2, '#ef4444');
    r(ctx, -4, -15 + b, 8, 2, '#0f172a');
  }
}

function drawBabyVegeta(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.0;
  box(ctx, -10, -12 + b, 20, 22, '#0f172a');
  box(ctx, -13, -14 + b, 6, 7, '#facc15');
  box(ctx, 7, -14 + b, 6, 7, '#facc15');
  tri(ctx, [[-11, -22 + b], [-4, -36 + b], [4, -36 + b], [11, -22 + b]], pal.shiny ? '#fde047' : '#e2e8f0');
  box(ctx, -7, -23 + b, 14, 11, '#cbd5e1');
  if (!isBack) {
    r(ctx, -5, -19 + b, 10, 2, '#ef4444');
  }
}

function drawMihawk(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.7) * 1.0;
  box(ctx, -9, -12 + b, 18, 26, '#7f1d1d');
  r(ctx, -2, -10 + b, 4, 14, '#f8fafc');
  // Plumed wide-brim hat
  r(ctx, -15, -26 + b, 30, 4, '#0f172a');
  box(ctx, -7, -34 + b, 14, 9, '#1e293b');
  tri(ctx, [[7, -32 + b], [17, -36 + b], [11, -26 + b]], pal.shiny ? '#38bdf8' : '#e2e8f0');
  box(ctx, -6, -22 + b, 12, 10, '#fde0b5');
  if (!isBack) {
    r(ctx, -4, -18 + b, 3, 2, '#facc15');
    r(ctx, 1, -18 + b, 3, 2, '#facc15');
  }
  // Yoru black blade
  box(ctx, 12, -32 + b, 3, 46, '#0f172a');
  r(ctx, 8, -8 + b, 11, 2, '#facc15');
}

function drawMewtwo(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 2.0;
  // Curved purple tail
  tri(ctx, [[5, 8 + b], [18, 4 + b], [15, -10 + b], [10, -8 + b], [12, 2 + b]], pal.shiny ? '#4ade80' : '#a855f7');
  box(ctx, -8, -10 + b, 16, 20, '#f1f5f9');
  box(ctx, -7, -25 + b, 14, 14, '#f1f5f9');
  tri(ctx, [[-7, -25 + b], [-5, -34 + b], [-1, -25 + b]], '#e2e8f0');
  tri(ctx, [[1, -25 + b], [5, -34 + b], [7, -25 + b]], '#e2e8f0');
  if (!isBack) {
    r(ctx, -4, -19 + b, 3, 3, '#a855f7');
    r(ctx, 2, -19 + b, 3, 3, '#a855f7');
  }
}

function drawRidley(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const flap = Math.sin(t * 7) * 4;
  const body = pal.shiny ? '#f59e0b' : '#7e22ce';
  // Huge wings
  tri(ctx, [[-6, -8], [-24, -22 + flap], [-18, 2 + flap]], '#991b1b');
  tri(ctx, [[6, -8], [24, -22 + flap], [18, 2 + flap]], '#991b1b');
  box(ctx, -7, -12, 14, 24, body);
  // Horned snout
  tri(ctx, [[-6, -12], [0, -30], [6, -12]], body);
  if (!isBack) {
    r(ctx, -4, -20, 3, 2, '#facc15');
    r(ctx, 1, -20, 3, 2, '#facc15');
  }
}

function drawDio(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.0) * 1.1;
  const gold = pal.shiny ? '#38bdf8' : '#facc15';
  tri(ctx, [[-12, -12 + b], [12, -12 + b], [16, 16 + b], [-16, 16 + b]], '#7f1d1d');
  box(ctx, -9, -12 + b, 18, 22, gold);
  r(ctx, -4, -10 + b, 8, 8, '#0f172a');
  tri(ctx, [[-11, -22 + b], [-5, -34 + b], [0, -28 + b], [5, -34 + b], [11, -22 + b]], '#fde047');
  box(ctx, -7, -23 + b, 14, 11, '#fde0b5');
  if (!isBack) {
    r(ctx, -2, -23 + b, 4, 3, '#22c55e'); // Heart headband
    r(ctx, -5, -18 + b, 3, 2, '#ef4444');
    r(ctx, 2, -18 + b, 3, 2, '#ef4444');
  }
}

function drawGunDevil(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 6.0) * 1.5;
  const metal = pal.shiny ? '#facc15' : '#475569';
  // Radial barrel crown
  tri(ctx, [[-18, -24 + b], [-12, -12 + b], [-4, -16 + b]], metal);
  tri(ctx, [[18, -24 + b], [12, -12 + b], [4, -16 + b]], metal);
  box(ctx, -10, -14 + b, 20, 26, '#1e293b');
  box(ctx, -7, -28 + b, 14, 14, '#e2e8f0');
  if (!isBack) {
    r(ctx, -4, -22 + b, 3, 3, '#ef4444');
    r(ctx, 1, -22 + b, 3, 3, '#ef4444');
    r(ctx, -4, -16 + b, 8, 2, '#0f172a');
  }
}

function drawAgentSmith(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.0) * 0.8;
  box(ctx, -9, -12 + b, 18, 26, '#0f172a');
  r(ctx, -2, -10 + b, 4, 14, pal.shiny ? '#facc15' : '#22c55e');
  box(ctx, -7, -26 + b, 14, 14, '#f5d0b5');
  r(ctx, -7, -28 + b, 14, 4, '#1e293b');
  if (!isBack) {
    r(ctx, -6, -20 + b, 5, 3, '#020617');
    r(ctx, 1, -20 + b, 5, 3, '#020617');
    r(ctx, -1, -19 + b, 2, 1, '#94a3b8');
  }
}

function drawJohnnySilverhand(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.6) * 0.9;
  box(ctx, -9, -12 + b, 18, 24, '#18181b');
  box(ctx, -13, -10 + b, 4, 18, '#cbd5e1'); // Silver chrome arm
  box(ctx, -7, -26 + b, 14, 14, '#f5d0b5');
  r(ctx, -9, -28 + b, 18, 6, '#09090b');
  if (!isBack) {
    r(ctx, -6, -20 + b, 5, 3, pal.shiny ? '#38bdf8' : '#ef4444'); // Shades
    r(ctx, 1, -20 + b, 5, 3, pal.shiny ? '#38bdf8' : '#ef4444');
  }
}

// ---------------------------------------------------------------------------
// REBECCA — Cyberpunk: Edgerunners S1 Solo (Deep-Research Perfected Edition)
//   Normal: Pale cyan-white synth-skin, spiky mint-green twin-tails w/ neon
//           pink inner streaks, iconic solid red sclera + acid-green iris eyes,
//           pink blush & winged eyeliner, wild fang grin, pink neck skull,
//           horned stomach tattoo & right-thigh "PK DICK" band tattoo, black
//           crop top & high-cut shorts w/ eye-catching hourglass proportions,
//           oversized dark-teal/navy coat w/ green accents, slender tattooed
//           human arms w/ punk wrist cuffs & painted nails, and "GUTS" shotgun!
//   Shiny:  Neon Overdrive / David-Jacket Tribute — bubblegum-pink twin-tails,
//           oversized yellow/white jacket, slender human arms & neon cuffs!
// ---------------------------------------------------------------------------
function drawRebecca(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 4.6) * 1.1;
  const hairBounce = Math.sin(t * 4.2) * 1.4;
  const spark = Math.sin(t * 6.0) * 1.0;
  const sh = pal.shiny;

  const skin = sh ? '#f2eff8' : '#ddf4f2';
  const skinShade = sh ? '#cfc3df' : '#a9d6d3';
  const skinHi = sh ? '#ffffff' : '#f4ffff';
  const hair = sh ? '#ff4da6' : '#3ee6c4';
  const hairMid = sh ? '#c92177' : '#18b599';
  const hairInner = sh ? '#3ee6c4' : '#ff2e93';
  const hairHi = sh ? '#ffd1e8' : '#b8fff0';
  const coat = sh ? '#facc15' : '#13202c';
  const coatMid = sh ? '#fde047' : '#21374a';
  const coatDeep = sh ? '#b45309' : '#0b131b';
  const coatAccent = sh ? '#18181b' : '#4ade80';
  const topCol = '#14131c';
  const topHi = '#322f42';
  const tatPink = sh ? '#06b6d4' : '#ff3b9a';
  const cuffR = sh ? '#e879f9' : '#ff3b9a';
  const cuffL = sh ? '#84cc16' : '#4ade80';
  const sclera = sh ? '#ff2e93' : '#ef233c';
  const iris = sh ? '#fde047' : '#84ff33';
  const gutsMain = sh ? '#f43f5e' : '#22d3ee';
  const gutsSplash = sh ? '#fde047' : '#ff2e93';

  spGroundShadow(ctx, 21, 5.2, 25, sh ? '#fde047' : '#ff2e93');
  spGlowAura(ctx, 0, -4 + bob, 29, sh ? '#facc15' : '#3ee6c4', 0.16);

  // --- SPIKY CHAOTIC TWIN-TAILS (swept aggressively behind head & shoulders) ---
  // Left spiky twin-tail (viewer left)
  spPoly(
    ctx,
    [
      [-7, -23 + bob],
      [-15, -27 + bob - hairBounce * 0.4],
      [-21, -21 + bob + hairBounce * 0.3],
      [-17, -19 + bob + hairBounce * 0.2],
      [-22, -13 + bob + hairBounce * 0.5],
      [-15, -14 + bob + hairBounce * 0.2],
      [-16, -8 + bob + hairBounce * 0.6],
      [-10, -14 + bob],
    ],
    hair,
  );
  spPoly(
    ctx,
    [
      [-13, -19 + bob],
      [-18, -14 + bob + hairBounce * 0.4],
      [-12, -13 + bob],
    ],
    hairInner,
    null,
  );
  spPx(ctx, -18, -23 + bob, 3, 2, hairHi);

  // Right spiky twin-tail (viewer right)
  spPoly(
    ctx,
    [
      [7, -23 + bob],
      [15, -27 + bob - hairBounce * 0.4],
      [21, -21 + bob + hairBounce * 0.3],
      [17, -19 + bob + hairBounce * 0.2],
      [22, -13 + bob + hairBounce * 0.5],
      [15, -14 + bob + hairBounce * 0.2],
      [16, -8 + bob + hairBounce * 0.6],
      [10, -14 + bob],
    ],
    hair,
  );
  spPoly(
    ctx,
    [
      [13, -19 + bob],
      [18, -14 + bob + hairBounce * 0.4],
      [12, -13 + bob],
    ],
    hairInner,
    null,
  );
  spPx(ctx, 15, -23 + bob, 3, 2, hairHi);

  // --- "GUTS" CUSTOM CARNAGE POWER SHOTGUN (slung heroically behind/beside right side) ---
  spPoly(
    ctx,
    [
      [8, -1 + bob],
      [26, -15 + bob],
      [28, -10 + bob],
      [11, 5 + bob],
    ],
    '#18181f',
  );
  // Chaotic teal/cyan + hot-pink Edgerunners paint splatter over barrel!
  spLine(ctx, 11, 0 + bob, 25, -11 + bob, gutsMain, 3.0);
  spPx(ctx, 15, -5 + bob, 4, 2, gutsSplash);
  spPx(ctx, 21, -10 + bob, 3, 2, gutsSplash);
  spPx(ctx, 24, -14 + bob, 3, 2, '#94a3b8'); // chunky muzzle brake
  spPx(ctx, 22, -14 + bob, 2, 1, '#fef08a'); // holographic sight dot!

  // --- WIDE CURVY SCULPTED LEGS, "PK DICK" THIGH TATTOO & COMBAT BOOTS (flush y = 25) ---
  // Left sculpted pale cyan-white thigh (viewer left = Rebecca's RIGHT thigh → "PK DICK" band!)
  spPoly(
    ctx,
    [
      [-10, 4 + bob * 0.5],
      [-2, 5 + bob * 0.5],
      [-3, 15],
      [-12, 15],
      [-12, 8 + bob * 0.5],
    ],
    skin,
  );
  spPx(ctx, -10, 7 + bob * 0.4, 2, 5, skinHi);
  spPx(ctx, -4, 7 + bob * 0.4, 1, 6, skinShade);
  // Signature hot-pink "PK DICK" right-thigh band tattoo!
  spPx(ctx, -12, 9 + bob * 0.4, 9, 2, tatPink);
  spPx(ctx, -11, 9 + bob * 0.4, 1, 1, '#0d111b');
  spPx(ctx, -9, 10 + bob * 0.4, 1, 1, '#0d111b');
  spPx(ctx, -7, 9 + bob * 0.4, 1, 1, '#0d111b');
  spPx(ctx, -5, 10 + bob * 0.4, 1, 1, '#0d111b');

  // Right sculpted pale cyan-white thigh (viewer right)
  spPoly(
    ctx,
    [
      [2, 5 + bob * 0.5],
      [10, 4 + bob * 0.5],
      [12, 8 + bob * 0.5],
      [12, 15],
      [3, 15],
    ],
    skin,
  );
  spPx(ctx, 8, 7 + bob * 0.4, 2, 5, skinHi);
  spPx(ctx, 3, 7 + bob * 0.4, 1, 6, skinShade);
  // Pink tactical leg strap accent
  spPx(ctx, 3, 11 + bob * 0.3, 9, 1, topCol);
  spPx(ctx, 8, 11 + bob * 0.3, 2, 1, tatPink);

  // Dark cyberpunk thigh socks & chunky neon-trimmed lace-up boots (flush y = 25)
  spPoly(ctx, [[-12, 14], [-3, 14], [-4, 21], [-12, 21]], topCol);
  spPx(ctx, -12, 14, 9, 1, tatPink);
  spPoly(ctx, [[3, 14], [12, 14], [12, 21], [4, 21]], topCol);
  spPx(ctx, 3, 14, 9, 1, coatAccent);

  spVbox(ctx, -13, 20, 8, 5, '#0f1018');
  spPx(ctx, -11, 21, 4, 1, '#64748b'); // laces
  spPx(ctx, -13, 24, 8, 1, tatPink); // magenta sole pop
  spVbox(ctx, 5, 20, 8, 5, '#0f1018');
  spPx(ctx, 7, 21, 4, 1, '#64748b');
  spPx(ctx, 5, 24, 8, 1, coatAccent); // green sole pop

  // --- CURVY HIPS & HIGH-CUT BLACK SHORTS ---
  spPoly(
    ctx,
    [
      [-6, 1 + bob * 0.7],
      [6, 1 + bob * 0.7],
      [12, 5 + bob * 0.5],
      [9, 9 + bob * 0.5],
      [1, 8 + bob * 0.5],
      [-1, 8 + bob * 0.5],
      [-9, 9 + bob * 0.5],
      [-12, 5 + bob * 0.5],
    ],
    topCol,
  );
  spLine(ctx, -11, 5 + bob * 0.5, 11, 5 + bob * 0.5, topHi, 0.9);
  spPx(ctx, -10, 8 + bob * 0.5, 5, 1, tatPink);
  spPx(ctx, 5, 8 + bob * 0.5, 5, 1, coatAccent);

  // --- NARROW CINCHED EXPOSED MIDRIFF + PINK HORNED RAM-SKULL STOMACH TATTOO! ---
  spPoly(
    ctx,
    [
      [-6, -3 + bob],
      [6, -3 + bob],
      [5, 1 + bob * 0.7],
      [-5, 1 + bob * 0.7],
    ],
    skin,
  );
  if (!isBack) {
    // Signature pink horned skull/imp tattoo across belly!
    spPx(ctx, -3, -2 + bob, 6, 2, tatPink);
    spPx(ctx, -4, -3 + bob, 1, 1, tatPink); // left horn
    spPx(ctx, 3, -3 + bob, 1, 1, tatPink); // right horn
    spPx(ctx, -2, -1 + bob, 1, 1, skin); // skull eye cutout
    spPx(ctx, 1, -1 + bob, 1, 1, skin);
  } else {
    spPx(ctx, -2, -1 + bob, 4, 1, skinShade);
  }

  // --- EYE-CATCHING BOMBASTIC HOURGLASS BUST & BLACK ATHLETIC CROP TOP ---
  spPoly(
    ctx,
    [
      [-7, -10 + bob],
      [7, -10 + bob],
      [9, -5 + bob],
      [6, -2 + bob],
      [-6, -2 + bob],
      [-9, -5 + bob],
    ],
    skin,
  );
  if (!isBack) {
    // Eye-catching sculpted hourglass bust in minimal black athletic crop top!
    spEllipse(ctx, -4.3, -5.6 + bob, 5.1, 4.3, topCol, '#0d111b', 0.9);
    spEllipse(ctx, 4.3, -5.6 + bob, 5.1, 4.3, topCol, '#0d111b', 0.9);
    spPx(ctx, -7, -2 + bob, 6, 1, '#09090b');
    spPx(ctx, 1, -2 + bob, 6, 1, '#09090b');
    spPx(ctx, -7, -8 + bob, 4, 1, topHi);
    spPx(ctx, 3, -8 + bob, 4, 1, topHi);
    spPx(ctx, -6, -7 + bob, 2, 1, '#64748b'); // crisp cel sheen
    spPx(ctx, 4, -7 + bob, 2, 1, '#64748b');
    // Neon-pink halter straps & sternum accent
    spLine(ctx, -4, -10 + bob, -4, -8 + bob, tatPink, 1.1);
    spLine(ctx, 4, -10 + bob, 4, -8 + bob, tatPink, 1.1);
    spPx(ctx, -1, -7 + bob, 2, 3, skin);
    spPx(ctx, -1, -4 + bob, 2, 1, tatPink);
    // Pale neck + signature jawless pink skull tattoo right beneath chin!
    spPx(ctx, -3, -12 + bob, 6, 3, skin);
    spPx(ctx, -2, -11 + bob, 4, 1, tatPink);
    spPx(ctx, -1, -10 + bob, 2, 1, tatPink);
  } else {
    spPx(ctx, -7, -7 + bob, 14, 3, topCol);
    spPx(ctx, -6, -7 + bob, 12, 1, tatPink);
  }

  // --- OVERSIZED DARK-TEAL/NAVY EDGERUNNER COAT DRAPED OFF SHOULDERS ---
  if (!isBack) {
    // Open wide left & right coat lapels framing her sculpted hourglass frame
    spPoly(
      ctx,
      [
        [-13, -11 + bob],
        [-7, -10 + bob],
        [-7, 3 + bob],
        [-15, 6 + bob],
        [-17, -2 + bob],
      ],
      coat,
    );
    spPoly(
      ctx,
      [
        [13, -11 + bob],
        [7, -10 + bob],
        [7, 3 + bob],
        [15, 6 + bob],
        [17, -2 + bob],
      ],
      coat,
    );
    // Iconic acid-green inner coat lining & popped tech-collar rim!
    spLine(ctx, -7, -10 + bob, -7, 3 + bob, coatAccent, 1.4);
    spLine(ctx, 7, -10 + bob, 7, 3 + bob, coatAccent, 1.4);
    spPx(ctx, -13, -8 + bob, 4, 2, coatMid);
    spPx(ctx, 9, -8 + bob, 4, 2, coatMid);
    spPx(ctx, -14, 3 + bob, 6, 1, coatAccent);
    spPx(ctx, 8, 3 + bob, 6, 1, coatAccent);
    // High flared Edgerunner collar behind neck
    spPoly(ctx, [[-11, -11 + bob], [-6, -15 + bob], [6, -15 + bob], [11, -11 + bob]], coatDeep);
    spPx(ctx, -7, -14 + bob, 14, 1, coatAccent);
  } else {
    // Iconic oversized Edgerunner coat back with neon green collar + pink cyber decal!
    spPoly(
      ctx,
      [
        [-14, -12 + bob],
        [14, -12 + bob],
        [16, 6 + bob],
        [-16, 6 + bob],
      ],
      coat,
    );
    spPx(ctx, -11, -10 + bob, 22, 2, coatMid);
    spPx(ctx, -14, 4 + bob, 28, 2, coatAccent);
    spVbox(ctx, -5, -7 + bob, 10, 8, coatDeep);
    spFourPointStar(ctx, 0, -3 + bob, 3.0, tatPink);
    spPoly(ctx, [[-10, -11 + bob], [-6, -15 + bob], [6, -15 + bob], [10, -11 + bob]], coatDeep);
    spPx(ctx, -6, -14 + bob, 12, 1, coatAccent);
  }

  // --- SLENDER SCULPTED HUMAN ARMS, PUNK WRIST CUFFS & PAINTED NAILS ---
  // Right arm (viewer left): natural bare arm draped past open coat sleeve, hand on hip!
  spPoly(
    ctx,
    [
      [-9, -9.5 + bob],
      [-13, -7 + bob],
      [-16.5, -1.5 + bob],
      [-14.5, 4 + bob],
      [-11.5, 3 + bob],
      [-13.2, -1.2 + bob],
      [-10.5, -5.8 + bob],
      [-8, -7.2 + bob],
    ],
    skin,
    '#0d111b',
    1.1,
  );
  // Subtle forearm highlight, inner elbow crease & tiny punk tattoo ink bands
  spLine(ctx, -13.5, -4.8 + bob, -15.2, -1.2 + bob, skinHi, 0.9);
  spLine(ctx, -12.6, -2.0 + bob, -11.9, 1.5 + bob, skinShade, 0.8);
  spLine(ctx, -14.8, -3.2 + bob, -12.8, -2.6 + bob, tatPink, 0.75);
  spPx(ctx, -15.2, -1.3 + bob, 1.1, 1.1, coatAccent);
  spLine(ctx, -15.6, -0.1 + bob, -13.2, 0.6 + bob, '#0d111b', 0.65);
  // Slim punk wrist cuff w/ hot-pink accent stripe
  spPx(ctx, -15.2, 1.8 + bob, 3.6, 1.5, topCol);
  spPx(ctx, -15.0, 2.1 + bob, 3.2, 0.8, cuffR);
  // Slender human hand resting cheekily near hip
  spEllipse(ctx, -12.6, 4.6 + bob, 2.3, 2.0, skin, '#0d111b', 0.95);
  spLine(ctx, -13.8, 5.2 + bob, -13.2, 6.6 + bob, skin, 1.1);
  spLine(ctx, -12.6, 5.5 + bob, -12.1, 6.8 + bob, skin, 1.0);
  spPx(ctx, -13.6, 6.2 + bob, 0.9, 0.9, tatPink); // tiny pink painted nail
  spPx(ctx, -12.4, 6.4 + bob, 0.9, 0.9, tatPink);

  // Left arm (viewer right): natural bare human arm extending to grip GUTS!
  spPoly(
    ctx,
    [
      [9, -9.5 + bob],
      [13, -6.8 + bob],
      [16.2, -2.2 + bob],
      [15.4, 2.4 + bob],
      [12.4, 1.8 + bob],
      [12.9, -1.6 + bob],
      [10.2, -5.6 + bob],
      [8, -7.2 + bob],
    ],
    skin,
    '#0d111b',
    1.1,
  );
  // Subtle forearm highlight, shading & matching mint/pink forearm ink accents
  spLine(ctx, 13.6, -4.5 + bob, 14.9, -1.4 + bob, skinHi, 0.9);
  spLine(ctx, 12.1, -2.0 + bob, 12.6, 1.0 + bob, skinShade, 0.8);
  spLine(ctx, 12.2, -3.2 + bob, 14.4, -2.6 + bob, coatAccent, 0.75);
  spPx(ctx, 13.4, -1.7 + bob, 1.1, 1.1, tatPink);
  spLine(ctx, 12.4, -0.8 + bob, 14.8, -0.3 + bob, '#0d111b', 0.65);
  // Slim punk wrist cuff w/ neon-green accent stripe
  spPx(ctx, 12.3, 0.2 + bob, 3.6, 1.5, topCol);
  spPx(ctx, 12.6, 0.5 + bob, 3.0, 0.8, cuffL);
  // Slender human hand curled around GUTS receiver
  spEllipse(ctx, 14.2, 2.4 + bob, 2.3, 1.9, skin, '#0d111b', 0.95);
  spPx(ctx, 13.4, 3.4 + bob, 0.9, 0.9, coatAccent); // mint/green painted nail
  spPx(ctx, 14.6, 3.3 + bob, 0.9, 0.9, coatAccent);

  // --- SCULPTED ANIME HEAD ---
  spEllipse(ctx, 0, -19 + bob, 8.1, 7.6, skin);

  // Chaotic spiky mint-green bangs framing face w/ neon pink inner tips!
  spPoly(
    ctx,
    [
      [-9, -21 + bob],
      [-8, -28 + bob],
      [-2, -29 + bob],
      [3, -29 + bob],
      [8, -27 + bob],
      [10, -20 + bob],
      [8, -14 + bob],
      [6, -21 + bob],
      [3, -20 + bob],
      [0, -23 + bob],
      [-3, -20 + bob],
      [-6, -21 + bob],
      [-8, -14 + bob],
    ],
    hair,
  );
  spPx(ctx, -6, -26 + bob, 12, 2, hairHi);
  spPx(ctx, -8, -16 + bob, 2, 3, hairInner); // pink inner cheek locks
  spPx(ctx, 6, -16 + bob, 2, 3, hairInner);
  // Wild standing spiky ahoge tuft on top (tucked inside 68x66 bounds)
  spPoly(ctx, [[-1, -28 + bob], [3, -32.2 + bob], [4, -28 + bob]], hair);
  spPx(ctx, 2, -31.2 + bob, 1, 2.5, hairInner);

  if (isBack) {
    // Rich spiky mint twin-tails hair back view + magenta underside tips
    spPoly(
      ctx,
      [
        [-9, -25 + bob],
        [9, -25 + bob],
        [10, -13 + bob],
        [5, -11 + bob],
        [0, -13 + bob],
        [-5, -11 + bob],
        [-10, -13 + bob],
      ],
      hair,
    );
    spPx(ctx, -6, -22 + bob, 12, 2, hairHi);
    spPx(ctx, -7, -14 + bob, 14, 2, hairMid);
    spPx(ctx, -6, -12 + bob, 12, 1, hairInner);
  } else {
    // Heavy graphic winged black eyeliner framing ICONIC RED-SCLERA / ACID-GREEN EYES!
    spLine(ctx, -7.5, -20 + bob, -1.5, -19.2 + bob, '#09090b', 2.0);
    spLine(ctx, 1.5, -19.2 + bob, 7.5, -20 + bob, '#09090b', 2.0);
    // Solid crimson-red sclera!
    spPx(ctx, -6, -19 + bob, 4.5, 3.5, sclera);
    spPx(ctx, 1.5, -19 + bob, 4.5, 3.5, sclera);
    // Vibrant glowing neon acid-green iris ring + tiny manic dark pupil!
    spPx(ctx, -4.5, -18.5 + bob, 2.5, 2.5, iris);
    spPx(ctx, 2, -18.5 + bob, 2.5, 2.5, iris);
    spPx(ctx, -3.5, -17.5 + bob, 1, 1, '#09090b');
    spPx(ctx, 3, -17.5 + bob, 1, 1, '#09090b');
    spPx(ctx, -5, -18.5 + bob, 1, 1, '#ffffff');
    spPx(ctx, 1.5, -18.5 + bob, 1, 1, '#ffffff');
    // Heavy diffused hot-pink Edgerunners blush across cheeks!
    spPx(ctx, -7, -15 + bob, 3, 2, 'rgba(255, 59, 154, 0.55)');
    spPx(ctx, 4, -15 + bob, 3, 2, 'rgba(255, 59, 154, 0.55)');
    // Wild unhinged wide fang-and-tooth Edgerunner grin!
    spPoly(
      ctx,
      [
        [-4, -14 + bob],
        [4, -14 + bob],
        [3, -11.2 + bob],
        [-3, -11.2 + bob],
      ],
      '#7f1d1d',
      '#09090b',
      0.8,
    );
    spPx(ctx, -3, -14 + bob, 6, 1, '#ffffff'); // razor-sharp toothy grin
    spPx(ctx, -2, -12 + bob, 4, 1, '#fb7185'); // cheeky tongue peeking
  }

  // Trigger-style neon kinetic sparkles around wrist cuffs & GUTS barrel
  spFourPointStar(ctx, -19, -4 + spark * 0.6, 2.2, tatPink);
  spFourPointStar(ctx, 26, -18 - spark * 0.6, 2.8, iris);
}

function drawViktorArcane(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 1.0;
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [14, 16 + b], [-14, 16 + b]], '#312e81');
  box(ctx, -8, -12 + b, 16, 22, '#1e293b');
  box(ctx, -7, -26 + b, 14, 14, '#cbd5e1');
  if (!isBack) {
    r(ctx, -4, -20 + b, 8, 3, pal.shiny ? '#facc15' : '#38bdf8');
  }
  // Arcane shoulder hex claw
  box(ctx, 10, -28 + b, 4, 16, '#f59e0b');
  r(ctx, 9, -32 + b, 6, 4, '#38bdf8');
}

// ---------------------------------------------------------------------------
// ZENTREYA — Cyber Dragon Sovereign (Reference-Accurate Overhaul)
//   Normal: Silver-white shaggy bob, floating crimson/white energy antlers,
//           black/cyan vertical cyber-ear headgear, cropped matte-black tech jacket,
//           red streamers, back katana, sculpted crimson hourglass bodysuit,
//           wide hips & thighs, black/cyan mecha greaves & glowing soles!
//   Shiny:  Punk Dragon variant — fiery crimson shaggy hair, golden-amber slit
//           dragon eyes, spiked silver O-ring choker, red/black striped cuffs &
//           cheeky fang-and-tongue grin!
// ---------------------------------------------------------------------------
function drawZentreya(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 2.9) * 0.9;
  const sway = Math.sin(t * 2.3) * 1.6;
  const spark = Math.sin(t * 4.5) * 1.2;
  const sh = pal.shiny;

  const skin = '#f8eae7';
  const skinShade = '#dfb8b3';
  const hair = sh ? '#cf2a1e' : '#edf1f6';
  const hairMid = sh ? '#9c1b12' : '#c6cfdb';
  const hairDeep = sh ? '#69100b' : '#8592a6';
  const hairHi = sh ? '#ff7459' : '#ffffff';
  const jacket = '#111218';
  const jacketMid = '#222530';
  const jacketHi = '#3c4254';
  const suit = sh ? '#1a1a22' : '#e11d43';
  const suitDeep = sh ? '#0d0e14' : '#96122c';
  const suitHi = sh ? '#3f3f4e' : '#ff6b81';
  const cyan = sh ? '#fbbf24' : '#14f0d8';
  const cyanDeep = sh ? '#d97706' : '#0891b2';
  const antlerRed = '#ef233c';
  const ribbonRed = sh ? '#dc2626' : '#d91e41';
  const eyeCol = sh ? '#f59e0b' : '#e11d48';
  const eyeHi = sh ? '#fef08a' : '#fda4af';

  spGroundShadow(ctx, 21, 5.2, 25, cyan);
  spGlowAura(ctx, 0, -5 + bob, 28, sh ? '#ef4444' : '#14f0d8', 0.16);

  // Flowing twin crimson ribbon streamers sweeping dynamically behind jacket
  spPoly(
    ctx,
    [
      [-10, -7 + bob],
      [-21 - sway * 0.5, -1 + bob],
      [-26 + sway * 0.4, 9 + bob],
      [-21 + sway * 0.9, 16 + bob],
      [-17 + sway * 0.9, 15 + bob],
      [-22 + sway * 0.4, 9 + bob],
      [-17 - sway * 0.4, 0 + bob],
    ],
    ribbonRed,
    '#0d111b',
    1.0,
  );
  // Subtle white lettering ticks along left streamer
  spPx(ctx, -24 + sway * 0.3, 6 + bob, 2, 1, 'rgba(255,255,255,0.75)');
  spPx(ctx, -23 + sway * 0.5, 9 + bob, 2, 1, 'rgba(255,255,255,0.75)');
  spPx(ctx, -21 + sway * 0.7, 12 + bob, 2, 1, 'rgba(255,255,255,0.75)');

  spPoly(
    ctx,
    [
      [10, -6 + bob],
      [21 + sway * 0.5, 2 + bob],
      [25 - sway * 0.4, 11 + bob],
      [19 - sway * 0.8, 15 + bob],
      [17 - sway * 0.7, 13 + bob],
      [21 - sway * 0.3, 10 + bob],
      [16 + sway * 0.3, 2 + bob],
    ],
    ribbonRed,
    '#0d111b',
    1.0,
  );
  spPx(ctx, 21 - sway * 0.3, 9 + bob, 2, 1, 'rgba(255,255,255,0.75)');
  spPx(ctx, 19 - sway * 0.6, 12 + bob, 2, 1, 'rgba(255,255,255,0.75)');

  // Floating craggy crimson & white energy antler wisps around head!
  for (const side of [-1, 1] as const) {
    spPoly(
      ctx,
      [
        [side * 10, -18 + bob],
        [side * 16, -24 + bob + spark * 0.5],
        [side * 14, -30 + bob + spark],
        [side * 17, -33 + bob + spark],
        [side * 18, -28 + bob + spark * 0.7],
        [side * 20, -24 + bob + spark * 0.4],
        [side * 14, -19 + bob],
      ],
      antlerRed,
      '#0d111b',
      0.8,
    );
    spPoly(
      ctx,
      [
        [side * 12, -20 + bob],
        [side * 16, -23 + bob + spark * 0.5],
        [side * 15, -26 + bob + spark * 0.7],
        [side * 13, -23 + bob],
      ],
      '#ffffff',
      null,
    );
  }

  // Dark cyber katana/scabbard slung diagonally across back of shoulders
  spLine(ctx, -20, -14 + bob, 19, 3 + bob, '#0b0c12', 4.0);
  spLine(ctx, -19, -14 + bob, 17, 2 + bob, '#2e3342', 1.6);
  spPx(ctx, -21, -15 + bob, 3, 2, cyan); // glowing pommel accent
  spPx(ctx, -10, -10 + bob, 3, 3, jacketMid); // guard

  // Sleek angled power-stance legs: thick sculpted crimson thighs + black/cyan mecha greaves
  // Left leg (stepped outward left, anchored flush at y = 25)
  spPoly(
    ctx,
    [
      [-9, 3 + bob * 0.4],
      [-2, 4 + bob * 0.4],
      [-3, 13],
      [-12, 13],
      [-11, 6 + bob * 0.4],
    ],
    suit,
  );
  // Crisp thigh cel highlight & inner shadow
  spPx(ctx, -10, 7 + bob * 0.4, 2, 4, suitHi);
  spPx(ctx, -4, 7 + bob * 0.4, 1, 5, suitDeep);
  // Glossy black mechanized lower thigh / knee / shin armor
  spPoly(
    ctx,
    [
      [-12, 12],
      [-3, 12],
      [-6, 22],
      [-13, 22],
    ],
    jacket,
  );
  spPoly(ctx, [[-11, 13], [-7, 13], [-9, 17], [-12, 16]], jacketHi, null);
  spPx(ctx, -13, 16, 2, 4, ribbonRed); // crimson calf fin stripe
  spPx(ctx, -8, 13, 2, 2, cyan); // glowing knee cap
  spPx(ctx, -10, 17, 3, 1, cyan);
  spPx(ctx, -12, 18, 1, 3, cyanDeep);
  // Heeled black cyber boot with glowing cyan platform sole
  spVbox(ctx, -14, 21, 7, 4, jacket);
  spPx(ctx, -13, 21, 4, 1, cyan);
  spPx(ctx, -14, 24, 6, 1, cyan);

  // Right leg (stepped outward right, anchored flush at y = 25)
  spPoly(
    ctx,
    [
      [2, 4 + bob * 0.4],
      [9, 3 + bob * 0.4],
      [11, 6 + bob * 0.4],
      [12, 13],
      [3, 13],
    ],
    suit,
  );
  spPx(ctx, 8, 7 + bob * 0.4, 2, 4, suitHi);
  spPx(ctx, 3, 7 + bob * 0.4, 1, 5, suitDeep);
  spPoly(
    ctx,
    [
      [3, 12],
      [12, 12],
      [13, 22],
      [6, 22],
    ],
    jacket,
  );
  spPoly(ctx, [[7, 13], [11, 13], [12, 16], [9, 17]], jacketHi, null);
  spPx(ctx, 11, 16, 2, 4, ribbonRed);
  spPx(ctx, 6, 13, 2, 2, cyan);
  spPx(ctx, 7, 17, 3, 1, cyan);
  spPx(ctx, 11, 18, 1, 3, cyanDeep);
  spVbox(ctx, 7, 21, 7, 4, jacket);
  spPx(ctx, 9, 21, 4, 1, cyan);
  spPx(ctx, 8, 24, 6, 1, cyan);

  // Wide curvy sculpted hourglass pelvis & high-cut bodysuit center seam
  spPoly(
    ctx,
    [
      [-5, -1 + bob],
      [5, -1 + bob],
      [11, 4 + bob * 0.5],
      [8, 8 + bob * 0.5],
      [1, 9 + bob * 0.5],
      [-1, 9 + bob * 0.5],
      [-8, 8 + bob * 0.5],
      [-11, 4 + bob * 0.5],
    ],
    suit,
  );
  // Dark high-cut pelvic armor frame & glowing cyan V-emblem
  spPoly(
    ctx,
    [
      [-5, 2 + bob * 0.6],
      [-1, 8 + bob * 0.5],
      [1, 8 + bob * 0.5],
      [5, 2 + bob * 0.6],
      [6, 3 + bob * 0.6],
      [1, 9 + bob * 0.5],
      [-1, 9 + bob * 0.5],
      [-6, 3 + bob * 0.6],
    ],
    jacket,
    null,
  );
  spPx(ctx, -1, 5 + bob * 0.5, 2, 2, cyan);
  spLine(ctx, -5, 1 + bob * 0.7, -2, 4 + bob * 0.6, cyanDeep, 0.9);
  spLine(ctx, 5, 1 + bob * 0.7, 2, 4 + bob * 0.6, cyanDeep, 0.9);

  // Signature sharp black + cyan outer hip-armor pods!
  spPoly(ctx, [[-12, 1 + bob * 0.6], [-9, 0 + bob * 0.6], [-8, 6 + bob * 0.5], [-11, 6 + bob * 0.5]], jacket);
  spPoly(ctx, [[12, 1 + bob * 0.6], [9, 0 + bob * 0.6], [8, 6 + bob * 0.5], [11, 6 + bob * 0.5]], jacket);
  spPx(ctx, -11, 1 + bob * 0.6, 2, 4, cyan);
  spPx(ctx, 9, 1 + bob * 0.6, 2, 4, cyan);

  // Narrow cinched waist & bombastic crimson bodysuit torso
  spPoly(
    ctx,
    [
      [-7, -10 + bob],
      [7, -10 + bob],
      [10, -5 + bob],
      [5, 1 + bob],
      [-5, 1 + bob],
      [-10, -5 + bob],
    ],
    suit,
  );
  if (!isBack) {
    // Black tactical stomach core slot & ribs framing narrow hourglass waist
    spPx(ctx, -1, -2 + bob, 2, 5, jacket);
    spPx(ctx, -2, -3 + bob, 4, 1, jacketMid);
    spLine(ctx, -5, -1 + bob, -3, 1 + bob, jacket, 1.0);
    spLine(ctx, 5, -1 + bob, 3, 1 + bob, jacket, 1.0);

    // Voluptuous sculpted crimson bust with deep rounded under-shadow + glossy cel sheen!
    spEllipse(ctx, -4.0, -5.2 + bob, 4.7, 4.0, suit, '#0d111b', 0.9);
    spEllipse(ctx, 4.0, -5.2 + bob, 4.7, 4.0, suit, '#0d111b', 0.9);
    spPx(ctx, -7, -2 + bob, 6, 1, suitDeep);
    spPx(ctx, 1, -2 + bob, 6, 1, suitDeep);
    spPx(ctx, -6, -8 + bob, 4, 1, suitHi);
    spPx(ctx, 2, -8 + bob, 4, 1, suitHi);
    spPx(ctx, -5, -7 + bob, 2, 1, '#ffd5dc');
    spPx(ctx, 3, -7 + bob, 2, 1, '#ffd5dc');
    // Subtle cyan tech neckline circuit detail
    spLine(ctx, -3, -9 + bob, 3, -9 + bob, cyan, 1.0);
    spPx(ctx, -1, -10 + bob, 2, 1, jacket);
  } else {
    // Back crimson armor contour under cropped jacket hem
    spPx(ctx, -3, -2 + bob, 6, 3, jacket);
    spPx(ctx, -1, -1 + bob, 2, 2, cyan);
  }

  // Iconic open cropped matte-black techwear jacket with broad shoulders & puffy dropped sleeves!
  if (!isBack) {
    // Left jacket lapel/side shell draped openly off shoulder
    spPoly(
      ctx,
      [
        [-12, -11 + bob],
        [-5, -11 + bob],
        [-4, -2 + bob],
        [-11, -1 + bob],
        [-14, -4 + bob],
      ],
      jacket,
    );
    spPoly(
      ctx,
      [
        [12, -11 + bob],
        [5, -11 + bob],
        [4, -2 + bob],
        [11, -1 + bob],
        [14, -4 + bob],
      ],
      jacket,
    );
    // Crisp metallic zipper edges framing the crimson chest
    spLine(ctx, -5, -10 + bob, -4, -2 + bob, jacketHi, 1.0);
    spLine(ctx, 5, -10 + bob, 4, -2 + bob, jacketHi, 1.0);
    spPx(ctx, -11, -8 + bob, 3, 1, cyan);
    spPx(ctx, 8, -8 + bob, 3, 1, cyan);
  } else {
    // Full cropped techwear jacket back with cyan spinal emblem
    spPoly(
      ctx,
      [
        [-13, -11 + bob],
        [13, -11 + bob],
        [12, -1 + bob],
        [-12, -1 + bob],
      ],
      jacket,
    );
    spPx(ctx, -9, -9 + bob, 18, 2, jacketMid);
    spVbox(ctx, -3, -8 + bob, 6, 6, jacketMid);
    spPx(ctx, -1, -7 + bob, 2, 4, cyan);
    spPx(ctx, -11, -3 + bob, 4, 1, ribbonRed);
    spPx(ctx, 7, -3 + bob, 4, 1, ribbonRed);
  }

  // Right raised puffy dropped sleeve (viewer left) gripping katana behind shoulder!
  spPoly(
    ctx,
    [
      [-11, -10 + bob],
      [-21, -9 + bob],
      [-22, -2 + bob],
      [-15, 1 + bob],
      [-10, -3 + bob],
    ],
    jacket,
  );
  spPoly(ctx, [[-19, -8 + bob], [-13, -8 + bob], [-14, -4 + bob], [-20, -4 + bob]], jacketMid, null);
  spPx(ctx, -19, -9 + bob, 4, 1, cyan);
  if (sh) {
    // Punk Dragon red-and-black striped sleeve accent (from image 1!)
    spPx(ctx, -20, -6 + bob, 5, 1, '#dc2626');
    spPx(ctx, -20, -3 + bob, 5, 1, '#dc2626');
  } else {
    spPx(ctx, -19, -10 + bob, 4, 1, ribbonRed);
  }
  // Raised black-gloved hand on katana grip
  spVbox(ctx, -18, -13 + bob, 4, 4, jacketMid);
  spPx(ctx, -17, -12 + bob, 2, 1, cyan);

  // Left bent sleeve resting hand confidently on wide hip (viewer right)
  spPoly(
    ctx,
    [
      [11, -10 + bob],
      [16, -6 + bob],
      [17, 1 + bob],
      [11, 2 + bob],
      [10, -3 + bob],
    ],
    jacket,
  );
  if (sh) {
    spPx(ctx, 13, -4 + bob, 4, 1, '#dc2626');
    spPx(ctx, 13, -1 + bob, 4, 1, '#dc2626');
  }
  spPx(ctx, 12, -8 + bob, 3, 1, ribbonRed);
  // Black gloved hand resting against hip
  spPx(ctx, 10, 1 + bob * 0.7, 3, 3, jacketMid);
  spPx(ctx, 10, 2 + bob * 0.7, 1, 1, cyan);

  // High black tech collar with glowing cyan interior (or spiked silver punk choker in Shiny!)
  spPoly(ctx, [[-7, -10 + bob], [7, -10 + bob], [6, -15 + bob], [-6, -15 + bob]], jacket);
  spPx(ctx, -4, -12 + bob, 8, 2, cyan);
  spPx(ctx, -2, -13 + bob, 4, 3, skinShade);
  if (sh) {
    // Spiked punk leather choker & silver O-ring from reference image 1!
    spPx(ctx, -4, -12 + bob, 8, 2, '#0b0c12');
    spPx(ctx, -5, -12 + bob, 1, 1, '#e2e8f0');
    spPx(ctx, 4, -12 + bob, 1, 1, '#e2e8f0');
    spEllipse(ctx, 0, -10 + bob, 1.8, 1.8, '#18181b', '#e2e8f0', 0.9);
  }

  // Sculpted sleek anime head
  spEllipse(ctx, 0, -18 + bob, 7.8, 7.6, skin);

  // Iconic sleek black vertical cyber-ear headgear horns with glowing cyan lights!
  spPoly(ctx, [[-7, -23 + bob], [-4, -34 + bob], [-2, -25 + bob]], jacket);
  spPoly(ctx, [[7, -23 + bob], [4, -34 + bob], [2, -25 + bob]], jacket);
  spPx(ctx, -6, -26 + bob, 2, 3, jacketMid);
  spPx(ctx, 4, -26 + bob, 2, 3, jacketMid);
  spPx(ctx, -8, -22 + bob, 2, 3, cyan); // glowing ear-pod vents
  spPx(ctx, 6, -22 + bob, 2, 3, cyan);

  // Shaggy silver-white bob hair (normal) / fiery crimson dragon shaggy hair (shiny!)
  spPoly(
    ctx,
    [
      [-9, -20 + bob],
      [-8, -26 + bob],
      [-2, -28 + bob],
      [4, -28 + bob],
      [9, -25 + bob],
      [10, -18 + bob],
      [7, -14 + bob],
      [4, -20 + bob],
      [0, -18 + bob],
      [-3, -21 + bob],
      [-7, -14 + bob],
    ],
    hair,
  );
  // Crisp anime shaggy side tufts framing cheeks
  spPoly(ctx, [[-10, -20 + bob], [-7, -20 + bob], [-8, -11 + bob], [-11, -13 + bob]], hairMid);
  spPoly(ctx, [[10, -20 + bob], [7, -20 + bob], [8, -11 + bob], [11, -13 + bob]], hairMid);
  spPoly(ctx, [[-8, -14 + bob], [-12, -16 + bob], [-8, -17 + bob]], hair);
  spPoly(ctx, [[8, -14 + bob], [12, -16 + bob], [8, -17 + bob]], hair);
  // Swept sheen band
  spPx(ctx, -5, -25 + bob, 10, 1, hairHi);
  spPx(ctx, -6, -22 + bob, 4, 1, hairDeep);

  if (isBack) {
    // Rich layered shaggy back bob with glowing ear-mount core
    spPoly(
      ctx,
      [
        [-9, -23 + bob],
        [9, -23 + bob],
        [11 + sway * 0.3, -11 + bob],
        [7 + sway * 0.4, -9 + bob],
        [0, -11 + bob],
        [-7 + sway * 0.4, -9 + bob],
        [-11 + sway * 0.3, -11 + bob],
      ],
      hair,
    );
    spPx(ctx, -6, -20 + bob, 12, 2, hairHi);
    spPx(ctx, -5, -13 + bob, 10, 2, hairMid);
  } else {
    // Sharp expressive anime eyes (cool crimson in Normal, fiery golden-amber dragon slits in Shiny!)
    spPx(ctx, -6, -19 + bob, 4, 1, '#09090b');
    spPx(ctx, 2, -19 + bob, 4, 1, '#09090b');
    spPx(ctx, -5, -18 + bob, 3, 2, eyeCol);
    spPx(ctx, 2, -18 + bob, 3, 2, eyeCol);
    spPx(ctx, -4, -18 + bob, 1, 2, sh ? '#1a0b02' : '#4c0519'); // crisp slit pupil
    spPx(ctx, 3, -18 + bob, 1, 2, sh ? '#1a0b02' : '#4c0519');
    spPx(ctx, -5, -18 + bob, 1, 1, eyeHi);
    spPx(ctx, 2, -18 + bob, 1, 1, eyeHi);
    // Faint cheek blush
    spPx(ctx, -6, -15 + bob, 2, 1, '#fda4af');
    spPx(ctx, 4, -15 + bob, 2, 1, '#fda4af');

    if (sh) {
      // Cheeky Punk Dragon fang-and-tongue grin (from reference image 1!)
      spPoly(ctx, [[-3, -14 + bob], [3, -14 + bob], [2, -12 + bob], [-2, -12 + bob]], '#450a0a', null);
      spPx(ctx, -1, -13 + bob, 2, 2, '#fb7185'); // cute tongue peeking out
      spPx(ctx, -2, -14 + bob, 1, 1, '#ffffff');
      spPx(ctx, 1, -14 + bob, 1, 1, '#ffffff');
    } else {
      // Cool confident cyber smirk
      spLine(ctx, -2, -14 + bob, 2, -15 + bob, '#9f1239', 1.0);
    }
  }

  spFourPointStar(ctx, -19, -24 + spark * 0.5, 2.0, cyan);
  spFourPointStar(ctx, 20, -17 - spark * 0.5, 2.2, antlerRed);
}

// ---------------------------------------------------------------------------
// SHYLILY — Ocean Orca Bikini Siren (Iconic Swimwear Update)
//   Dual-tone midnight-navy & pearl-white hair w/ ahoge & orca fin ears,
//   wet-look navy/white orca halter bikini w/ choker straps & cyan side-ties,
//   bare sculpted hourglass midriff & thighs, thigh strap, beach sandals,
//   sweeping orca tail, ocean bubbles & smug womp-womp fang grin!
// ---------------------------------------------------------------------------
function drawShylily(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.4) * 1.2;
  const tailWave = Math.sin(t * 3.8) * 2.2;
  const sway = Math.sin(t * 2.4) * 1.3;
  const bubbleRise = (t * 8) % 12;
  const sh = pal.shiny;

  const skin = '#fde6e7';
  const skinShade = '#e2b5b8';
  const skinHi = '#fff6f6';
  const navy = sh ? '#312e81' : '#0f172a';
  const navyMid = sh ? '#4338ca' : '#1e293b';
  const white = sh ? '#fff7ed' : '#f8fafc';
  const whiteShade = sh ? '#fed7aa' : '#cbd5e1';
  const cyan = sh ? '#f472b6' : '#22d3ee';
  const cyanDeep = sh ? '#be185d' : '#0284c7';
  const suitMain = sh ? '#ec4899' : '#0f172a';
  const suitTrim = sh ? '#fde047' : '#22d3ee';
  const suitCup = sh ? '#fff1f2' : '#f8fafc';
  const gold = '#fde047';

  spGroundShadow(ctx, 22, 5.5, 25, cyan);
  spGlowAura(ctx, 0, -4 + bob, 28, cyan, 0.2);

  // Iconic sweeping countershaded Orca tail curving up gracefully behind hips!
  spPoly(
    ctx,
    [
      [4, 8 + bob],
      [17 + sway, 12 + tailWave * 0.3],
      [25 + sway, 4 + tailWave],
      [29 + sway, -3 + tailWave],
      [23 + sway, 0 + tailWave * 0.8],
      [19 + sway, 5 + tailWave * 0.4],
      [11, 7 + bob],
    ],
    navy,
  );
  // Crisp white orca belly countershading along tail underside
  spPoly(
    ctx,
    [
      [8, 9 + bob],
      [18 + sway, 11 + tailWave * 0.3],
      [23 + sway, 5 + tailWave * 0.7],
      [19 + sway, 7 + tailWave * 0.4],
    ],
    white,
    null,
  );
  // Glossy marine sheen on tail fluke
  spPoly(
    ctx,
    [
      [25 + sway, 4 + tailWave],
      [30 + sway, 8 + tailWave],
      [22 + sway, 8 + tailWave * 0.8],
    ],
    navyMid,
  );
  spPx(ctx, 24 + sway, 0 + tailWave * 0.8, 2, 2, spMix(cyan, '#fff', 0.45));

  // Long cascading dual-tone midnight-navy & icy-white streaked back hair
  spPoly(
    ctx,
    [
      [-12, -21 + bob],
      [12, -21 + bob],
      [16 + sway * 0.5, 3 + bob],
      [13 + sway, 16 + bob],
      [-13 + sway, 16 + bob],
      [-16 + sway * 0.5, 3 + bob],
    ],
    navy,
  );
  spPoly(ctx, [[-11, -18 + bob], [-7, -18 + bob], [-9 + sway * 0.6, 13 + bob], [-13 + sway * 0.8, 12 + bob]], white, null);
  spPoly(ctx, [[11, -18 + bob], [7, -18 + bob], [9 + sway * 0.6, 13 + bob], [13 + sway * 0.8, 12 + bob]], white, null);

  // Bare sculpted curvy hourglass thighs, calves & strappy beach sandals grounded at y = 25
  // Left leg
  spPoly(
    ctx,
    [
      [-11, 5 + bob * 0.4],
      [-2, 5 + bob * 0.4],
      [-3, 15],
      [-6, 22],
      [-10, 22],
      [-12, 12 + bob * 0.3],
    ],
    skin,
  );
  spPx(ctx, -10, 8 + bob * 0.3, 2, 6, skinHi);
  spPx(ctx, -4, 8 + bob * 0.3, 1, 7, skinShade);
  // Subtle nautical thigh strap + tiny gold charm on viewer left thigh
  spPx(ctx, -12, 11 + bob * 0.3, 9, 1, suitMain);
  spPx(ctx, -10, 11 + bob * 0.3, 2, 1, suitTrim);
  spPx(ctx, -9, 12 + bob * 0.3, 1, 1, gold);
  // Left cyan ankle strap & sleek beach sandal
  spPx(ctx, -10, 21, 5, 1, suitTrim);
  spVbox(ctx, -11, 22, 6, 3, navyMid);
  spPx(ctx, -10, 22, 4, 1, suitTrim);
  spPx(ctx, -11, 24, 6, 1, white);

  // Right leg
  spPoly(
    ctx,
    [
      [2, 5 + bob * 0.4],
      [11, 5 + bob * 0.4],
      [12, 12 + bob * 0.3],
      [10, 22],
      [6, 22],
      [3, 15],
    ],
    skin,
  );
  spPx(ctx, 8, 8 + bob * 0.3, 2, 6, skinHi);
  spPx(ctx, 3, 8 + bob * 0.3, 1, 7, skinShade);
  // Right gold anklet + sleek beach sandal
  spPx(ctx, 5, 21, 5, 1, gold);
  spVbox(ctx, 5, 22, 6, 3, navyMid);
  spPx(ctx, 6, 22, 4, 1, suitTrim);
  spPx(ctx, 5, 24, 6, 1, white);

  // Wide curvy bare hips & sleek low-rise side-tie orca bikini bottoms!
  spPoly(
    ctx,
    [
      [-6, 1 + bob * 0.7],
      [6, 1 + bob * 0.7],
      [12, 5 + bob * 0.4],
      [10, 9 + bob * 0.4],
      [2, 9 + bob * 0.4],
      [-2, 9 + bob * 0.4],
      [-10, 9 + bob * 0.4],
      [-12, 5 + bob * 0.4],
    ],
    skin,
  );
  if (!isBack) {
    // Low-rise navy triangle bikini bottom w/ cyan trim & pearl-white stripe
    spPoly(
      ctx,
      [
        [-9, 3 + bob * 0.5],
        [9, 3 + bob * 0.5],
        [1, 9 + bob * 0.4],
        [-1, 9 + bob * 0.4],
      ],
      suitMain,
    );
    spLine(ctx, -9, 3 + bob * 0.5, 9, 3 + bob * 0.5, suitTrim, 1.3);
    spPx(ctx, -3, 4 + bob * 0.5, 6, 1, white);
    // Dangling playful cyan side-tie ribbons on both hips!
    spLine(ctx, -10, 3.5 + bob * 0.5, -13, 6.5 + bob * 0.4, suitTrim, 1.2);
    spLine(ctx, -10, 3.5 + bob * 0.5, -12, 8 + bob * 0.4, white, 1.0);
    spLine(ctx, 10, 3.5 + bob * 0.5, 13, 6.5 + bob * 0.4, suitTrim, 1.2);
    spLine(ctx, 10, 3.5 + bob * 0.5, 12, 8 + bob * 0.4, white, 1.0);
    spPx(ctx, -10, 3 + bob * 0.5, 2, 2, gold);
    spPx(ctx, 8, 3 + bob * 0.5, 2, 2, gold);
  } else {
    // Sleek bikini bottom back coverage + side-tie bows
    spPoly(
      ctx,
      [
        [-10, 3 + bob * 0.5],
        [10, 3 + bob * 0.5],
        [7, 8 + bob * 0.4],
        [0, 9 + bob * 0.4],
        [-7, 8 + bob * 0.4],
      ],
      suitMain,
    );
    spLine(ctx, -10, 3 + bob * 0.5, 10, 3 + bob * 0.5, suitTrim, 1.3);
    spLine(ctx, -10, 3.5 + bob * 0.5, -13, 7 + bob * 0.4, suitTrim, 1.2);
    spLine(ctx, 10, 3.5 + bob * 0.5, 13, 7 + bob * 0.4, suitTrim, 1.2);
  }

  // Smooth bare sculpted hourglass torso, narrow cinched waist & bikini top!
  spPoly(
    ctx,
    [
      [-8, -9 + bob],
      [8, -9 + bob],
      [10, -4 + bob],
      [5, 2 + bob * 0.8],
      [-5, 2 + bob * 0.8],
      [-10, -4 + bob],
    ],
    skin,
  );
  if (!isBack) {
    // Soft midriff cel highlight & subtle navel dot
    spPx(ctx, -3, -1 + bob * 0.9, 2, 2, skinHi);
    spPx(ctx, 0, 1 + bob * 0.8, 1, 1, skinShade);
    spPx(ctx, -4, -1 + bob * 0.9, 1, 3, skinShade);
    spPx(ctx, 3, -1 + bob * 0.9, 1, 3, skinShade);

    // Iconic Orca wet-look white & midnight-navy halter bikini top with bold hourglass curves!
    spEllipse(ctx, -4.3, -4.6 + bob, 5.0, 4.2, suitCup, '#0d111b', 1.0);
    spEllipse(ctx, 4.3, -4.6 + bob, 5.0, 4.2, suitCup, '#0d111b', 1.0);
    // Crisp wet-look under-shadow, navy orca trim bands & glossy specular sheen
    spPx(ctx, -7, -2 + bob, 6, 1, whiteShade);
    spPx(ctx, 1, -2 + bob, 6, 1, whiteShade);
    spLine(ctx, -8.5, -2.6 + bob, 8.5, -2.6 + bob, suitMain, 1.3);
    spLine(ctx, -7.2, -2.2 + bob, -1.2, -8.0 + bob, suitTrim, 1.2);
    spLine(ctx, 7.2, -2.2 + bob, 1.2, -8.0 + bob, suitTrim, 1.2);
    spPx(ctx, -6, -7 + bob, 4, 1, '#ffffff');
    spPx(ctx, 2, -7 + bob, 4, 1, '#ffffff');
    spPx(ctx, -5, -6 + bob, 2, 1, '#e0f2fe');
    spPx(ctx, 3, -6 + bob, 2, 1, '#e0f2fe');
    // Subtle sun-kissed collarbone & sternum highlights
    spLine(ctx, -5, -9.2 + bob, -2, -8.6 + bob, skinHi, 0.9);
    spLine(ctx, 5, -9.2 + bob, 2, -8.6 + bob, skinHi, 0.9);
    spPx(ctx, -1, -7 + bob, 2, 2, skin);
    // Signature halter straps connecting straight up into her orca choker!
    spLine(ctx, -3.6, -8.2 + bob, -2.2, -10.8 + bob, suitMain, 1.4);
    spLine(ctx, 3.6, -8.2 + bob, 2.2, -10.8 + bob, suitMain, 1.4);
    // Center gold ring/anchor clasp
    spEllipse(ctx, 0, -4.8 + bob, 1.5, 1.5, gold, '#0d111b', 0.7);
    spPx(ctx, 0, -5 + bob, 1, 1, '#fef9c3');
  } else {
    // Sleek bare back w/ glossy shoulder blade highlights & cyan halter bow!
    spPx(ctx, -2, -6 + bob, 4, 5, skinShade);
    spPx(ctx, -6, -8 + bob, 3, 2, skinHi);
    spPx(ctx, 3, -8 + bob, 3, 2, skinHi);
    spLine(ctx, -8.5, -4 + bob, 8.5, -4 + bob, suitMain, 1.5);
    spLine(ctx, -2.5, -10.5 + bob, 0, -4 + bob, suitMain, 1.3);
    spLine(ctx, 2.5, -10.5 + bob, 0, -4 + bob, suitMain, 1.3);
    spPoly(ctx, [[0, -4 + bob], [-5.5, -2 + bob], [-4, 1.5 + bob]], suitTrim);
    spPoly(ctx, [[0, -4 + bob], [5.5, -2 + bob], [4, 1.5 + bob]], suitTrim);
    spPx(ctx, -1, -5 + bob, 2, 2, gold);
  }

  // Sculpted cel-outlined bare arms (viewer left hand on hip + viewer right raised w/ drink!)
  // Viewer left arm resting playfully on curvy hip near cyan tie
  spPoly(
    ctx,
    [
      [-8, -9 + bob],
      [-15, -4 + bob],
      [-16, 2 + bob],
      [-11, 4 + bob],
      [-11, 1 + bob],
      [-13, 0 + bob],
      [-9, -5 + bob],
    ],
    skin,
  );
  spPx(ctx, -14, -3 + bob, 2, 3, skinHi);
  spPx(ctx, -13, 1 + bob, 3, 1, suitTrim); // cyan beach bangle
  spPx(ctx, -12, 2 + bob, 3, 2, skin);

  // Viewer right arm raised cheerfully holding an iced tropical lagoon drink!
  spPoly(
    ctx,
    [
      [8, -9 + bob],
      [15, -6 + bob],
      [19, -9 + bob],
      [19, -6 + bob],
      [15, -2 + bob],
      [9, -5 + bob],
    ],
    skin,
  );
  spPx(ctx, 13, -7 + bob, 3, 1, skinHi);
  spPx(ctx, 16, -7 + bob, 2, 1, gold); // gold beach bangle
  if (!isBack) {
    // Cute cel-shaded iced Blue-Lagoon cocktail cup with tiny pink umbrella!
    const dx = 18;
    const dy = -15 + bob;
    spPoly(ctx, [[dx, dy], [dx + 6, dy], [dx + 5, dy + 8], [dx + 1, dy + 8]], sh ? '#f472b6' : '#22d3ee');
    spPx(ctx, dx + 1, dy + 1, 4, 2, '#ffffff'); // ice + foam rim
    spPx(ctx, dx + 1, dy + 4, 4, 3, sh ? '#be185d' : '#0284c7');
    spLine(ctx, dx + 3, dy, dx + 5, dy - 5, '#fef08a', 0.9); // straw
    // Tiny cute umbrella canopy
    spPoly(ctx, [[dx - 1, dy - 2], [dx + 3, dy - 5], [dx + 5, dy - 2]], sh ? '#fde047' : '#ff5da2', '#0d111b', 0.6);
  }

  // Neck + iconic orca choker w/ glowing cyan pendant + sculpted head
  spPx(ctx, -2, -11.5 + bob, 4, 3.5, skinShade);
  spPx(ctx, -3.5, -10.5 + bob, 7, 1.5, suitMain);
  spPx(ctx, -1, -9.5 + bob, 2, 1.5, suitTrim);
  spEllipse(ctx, 0, -17.5 + bob, 8.6, 8.2, skin);

  // Expressive sculpted Orca fin/ear tufts with glossy white & cyan inner patch
  spPoly(ctx, [[-9, -22 + bob], [-15, -34 + bob], [-6, -28 + bob], [-3, -24 + bob]], navy);
  spPoly(ctx, [[9, -22 + bob], [15, -34 + bob], [6, -28 + bob], [3, -24 + bob]], navy);
  spPx(ctx, -12, -30 + bob, 2, 3, white);
  spPx(ctx, 10, -30 + bob, 2, 3, white);
  spPx(ctx, -10, -27 + bob, 2, 1, cyan);
  spPx(ctx, 8, -27 + bob, 2, 1, cyan);

  // Dual-tone navy crown with layered jagged bangs, white streak & bouncy ahoge!
  spPoly(
    ctx,
    [
      [-10, -19 + bob],
      [-9, -26 + bob],
      [-3, -29 + bob],
      [4, -29 + bob],
      [10, -26 + bob],
      [10, -19 + bob],
      [7, -21 + bob],
      [4, -19 + bob],
      [1, -22 + bob],
      [-2, -19 + bob],
      [-5, -22 + bob],
      [-8, -19 + bob],
    ],
    navy,
  );
  // Signature icy-white front streak & glossy cyan sheen band
  spPoly(ctx, [[-3, -28 + bob], [1, -28 + bob], [0, -20 + bob], [-4, -20 + bob]], white, null);
  spPx(ctx, -6, -26 + bob, 12, 1, cyan);
  // Jaunty tinted retro beach sunglasses pushed up on top of her bangs!
  spEllipse(ctx, -4.5, -25.8 + bob, 2.8, 1.9, sh ? '#fde047' : '#38bdf8', '#0d111b', 0.8);
  spEllipse(ctx, 4.5, -25.8 + bob, 2.8, 1.9, sh ? '#fde047' : '#38bdf8', '#0d111b', 0.8);
  spLine(ctx, -1.8, -25.8 + bob, 1.8, -25.8 + bob, gold, 1.0);
  spPx(ctx, -6, -26.5 + bob, 2, 1, '#ffffff');
  spPx(ctx, 3, -26.5 + bob, 2, 1, '#ffffff');
  // Iconic cheeky ahoge curl on top
  spLine(ctx, 0, -29 + bob, 4 + sway * 0.5, -34.5 + bob, navy, 2.3);
  spLine(ctx, 2, -32 + bob, 5 + sway * 0.5, -33.2 + bob, white, 1.0);
  // Sweeping sculpted side locks framing cheeks
  spPoly(ctx, [[-11, -20 + bob], [-7, -20 + bob], [-8, -8 + bob], [-12, -10 + bob]], navy);
  spPoly(ctx, [[11, -20 + bob], [7, -20 + bob], [8, -8 + bob], [12, -10 + bob]], navy);
  spPx(ctx, -10, -18 + bob, 1.5, 8, white);
  spPx(ctx, 8.5, -18 + bob, 1.5, 8, white);

  if (isBack) {
    // Rich white-streaked navy waterfall hair
    spPoly(
      ctx,
      [
        [-10, -22 + bob],
        [10, -22 + bob],
        [13 + sway * 0.4, 5 + bob],
        [9 + sway * 0.7, 15 + bob],
        [-9 + sway * 0.7, 15 + bob],
        [-13 + sway * 0.4, 5 + bob],
      ],
      navy,
    );
    spPoly(ctx, [[-4, -20 + bob], [4, -20 + bob], [6 + sway * 0.6, 13 + bob], [-6 + sway * 0.6, 13 + bob]], white, null);
    spPx(ctx, -7, -18 + bob, 14, 2, cyan);
  } else {
    // Bold winged dark eyeliner framing sparkling layered ocean-cyan anime eyes!
    spLine(ctx, -7.2, -18.8 + bob, -1.8, -18.2 + bob, '#09090b', 1.9);
    spLine(ctx, 1.8, -18.2 + bob, 7.2, -18.8 + bob, '#09090b', 1.9);
    spPx(ctx, -5.5, -17.8 + bob, 3.8, 3.8, cyanDeep);
    spPx(ctx, 1.7, -17.8 + bob, 3.8, 3.8, cyanDeep);
    spPx(ctx, -5.5, -15.2 + bob, 3.8, 1.4, cyan);
    spPx(ctx, 1.7, -15.2 + bob, 3.8, 1.4, cyan);
    spPx(ctx, -4, -17.2 + bob, 1.3, 1.6, '#09090b');
    spPx(ctx, 2.7, -17.2 + bob, 1.3, 1.6, '#09090b');
    spPx(ctx, -5.2, -17.6 + bob, 1.6, 1.5, '#ffffff');
    spPx(ctx, 2.0, -17.6 + bob, 1.6, 1.5, '#ffffff');
    spPx(ctx, -2.5, -14.8 + bob, 0.9, 0.9, '#e0f2fe');
    spPx(ctx, 4.5, -14.8 + bob, 0.9, 0.9, '#e0f2fe');
    // Soft diffused rosy cheek blush
    spPx(ctx, -6.5, -13.5 + bob, 2.8, 1.4, 'rgba(253, 164, 175, 0.6)');
    spPx(ctx, 3.7, -13.5 + bob, 2.8, 1.4, 'rgba(253, 164, 175, 0.6)');
    // Smug cheeky open womp-womp fang grin!
    spPoly(ctx, [[-3, -13 + bob], [3, -13 + bob], [2, -10.8 + bob], [-2, -10.8 + bob]], '#9f1239', '#0d111b', 0.7);
    spPx(ctx, -2, -11.8 + bob, 4, 1, '#fb7185');
    spPx(ctx, -2, -13 + bob, 1, 1, '#ffffff');
    spPx(ctx, 1, -13 + bob, 1, 1, '#ffffff');
  }

  // Rising translucent ocean bubbles & tropical sparkles
  spEllipse(ctx, -19, -12 - bubbleRise * 0.6, 3.0, 3.0, 'rgba(255,255,255,0.24)', cyan, 1.0);
  spPx(ctx, -20, -13 - bubbleRise * 0.6, 1, 1, '#ffffff');
  spEllipse(ctx, 22, -21 - ((bubbleRise + 6) % 12) * 0.5, 2.2, 2.2, 'rgba(255,255,255,0.22)', white, 0.9);
  spFourPointStar(ctx, -21, 3 + sway * 0.5, 2.6, cyan);
  spFourPointStar(ctx, 24, -10 - sway * 0.5, 2.3, gold);
}

function drawPewDiePie(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.0;
  box(ctx, -9, -12 + b, 18, 24, '#0f172a');
  r(ctx, -9, -6 + b, 18, 3, pal.shiny ? '#facc15' : '#ef4444');
  r(ctx, -9, 2 + b, 18, 3, pal.shiny ? '#facc15' : '#ef4444');
  box(ctx, -7, -26 + b, 14, 14, '#fde0b5');
  r(ctx, -8, -29 + b, 16, 5, '#d97706');
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#38bdf8');
    r(ctx, 1, -20 + b, 3, 2, '#38bdf8');
  }
}

function drawMarkiplier(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.0;
  box(ctx, -9, -12 + b, 18, 24, '#b91c1c');
  box(ctx, -7, -26 + b, 14, 14, '#fde0b5');
  r(ctx, -8, -29 + b, 16, 5, '#0f172a');
  r(ctx, -9, -22 + b, 2, 7, '#22d3ee'); // Headphones
  r(ctx, 7, -22 + b, 2, 7, '#22d3ee');
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#0f172a');
    r(ctx, 1, -20 + b, 3, 2, '#0f172a');
    r(ctx, -4, -15 + b, 8, 2, pal.shiny ? '#facc15' : '#ec4899'); // Iconic pink mustache
  }
}

export const BESPOKE_SPRITES_EXTRA: Record<string, BespokeSpriteDrawer> = {
  ds_vaelor: drawVaelor,
  ds_ornstein_smough: drawOrnsteinSmough,
  ds_nameless_king: drawNamelessKing,
  ds_gael: drawGael,
  ds_malakor: drawMalakor,
  db_boss_vegeta_saiyan: drawVegetaSaiyan,
  db_boss_majin_vegeta: drawMajinVegeta,
  db_boss_goku_black: drawGokuBlack,
  db_boss_broly_dbs: drawBrolyDbs,
  db_boss_king_piccolo: drawKingPiccolo,
  db_boss_baby_vegeta: drawBabyVegeta,
  op_boss_mihawk: drawMihawk,
  nin_boss_mewtwo: drawMewtwo,
  nin_boss_ridley: drawRidley,
  jojo_boss_dio: drawDio,
  csm_boss_gun_devil: drawGunDevil,
  mx_boss_smith: drawAgentSmith,
  cp_boss_johnny: drawJohnnySilverhand,
  cp_boss_rebecca: drawRebecca,
  arc_boss_viktor: drawViktorArcane,
  arc_boss_sevika_boss: drawSevikaUpgraded,
  zentreya: drawZentreya,
  shylily: drawShylily,
  pewdiepie: drawPewDiePie,
  markiplier: drawMarkiplier,
};

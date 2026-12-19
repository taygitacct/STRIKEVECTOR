/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack (Phase 3: +25 Iconic Species)
 * Expands total hand-crafted bespoke coverage from 27 -> 52 flagship bosses across
 * Dark Souls, Dragon Ball, One Piece, Nintendo, JoJo, Chainsaw Man, Matrix,
 * Cyberpunk, Arcane, and Creator Icons.
 */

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

function drawRebecca(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 6.0) * 1.3;
  const mint = pal.shiny ? '#fde047' : '#5eead4';
  box(ctx, -8, -10 + b, 16, 20, '#0f172a');
  box(ctx, -13, -24 + b, 5, 16, mint);
  box(ctx, 8, -24 + b, 5, 16, mint);
  box(ctx, -7, -24 + b, 14, 12, '#e2e8f0');
  if (!isBack) {
    r(ctx, -4, -19 + b, 3, 3, '#ec4899');
    r(ctx, 1, -19 + b, 3, 3, '#ec4899');
  }
  box(ctx, 10, -8 + b, 10, 5, '#ef4444'); // Oversized shotgun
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

function drawSevika(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.4) * 1.0;
  box(ctx, -9, -12 + b, 18, 24, '#7f1d1d');
  // Mechanical shimmer slot arm
  box(ctx, 9, -12 + b, 7, 20, pal.shiny ? '#38bdf8' : '#a855f7');
  r(ctx, 10, -8 + b, 5, 4, '#facc15');
  box(ctx, -7, -26 + b, 14, 14, '#c08b6a');
  r(ctx, -8, -28 + b, 16, 5, '#0f172a');
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#f59e0b');
    r(ctx, 2, -20 + b, 3, 2, '#f59e0b');
  }
}

function drawZentreya(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.0) * 1.1;
  const red = pal.shiny ? '#facc15' : '#dc2626';
  tri(ctx, [[-8, -26 + b], [-14, -36 + b], [-3, -27 + b]], red);
  tri(ctx, [[8, -26 + b], [14, -36 + b], [3, -27 + b]], red);
  box(ctx, -9, -12 + b, 18, 24, '#18181b');
  box(ctx, -7, -26 + b, 14, 14, '#f8fafc');
  if (!isBack) {
    r(ctx, -6, -20 + b, 12, 3, red); // Glowing visor
  }
}

function drawShylily(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.4) * 1.2;
  const accent = pal.shiny ? '#fde047' : '#22d3ee';
  // Orca ears
  tri(ctx, [[-9, -24 + b], [-12, -34 + b], [-3, -26 + b]], '#0f172a');
  tri(ctx, [[9, -24 + b], [12, -34 + b], [3, -26 + b]], '#0f172a');
  box(ctx, -9, -12 + b, 18, 24, '#0f172a');
  r(ctx, -5, -8 + b, 10, 14, '#f8fafc');
  box(ctx, -7, -26 + b, 14, 14, '#fde2e4');
  if (!isBack) {
    r(ctx, -4, -19 + b, 3, 3, accent);
    r(ctx, 1, -19 + b, 3, 3, accent);
  }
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
  arc_boss_sevika_boss: drawSevika,
  zentreya: drawZentreya,
  shylily: drawShylily,
  pewdiepie: drawPewDiePie,
  markiplier: drawMarkiplier,
};

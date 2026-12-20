/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack V (Batch 6: +25 Iconic Species)
 * Expands bespoke coverage from 127 -> 152 across Jujutsu Kaisen, Demon Slayer,
 * Chainsaw Man, JoJo, Bleach, Hollow Knight, Hades, Arcane, and DOOM.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function box(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#0d111b',
): void {
  ctx.fillStyle = outline;
  ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, Math.round(h) + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function tri(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  outline = '#0d111b',
): void {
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

function ring(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  stroke: string,
  width = 2.4,
): void {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---- Jujutsu Kaisen (3) ----

function drawMahoraga(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 1.1;
  const body = pal.shiny ? '#dbeafe' : '#f1f5f9';
  const shade = pal.shiny ? '#93c5fd' : '#cbd5e1';
  const wheel = pal.shiny ? '#38bdf8' : '#facc15';
  const rot = t * 0.9;

  // Eight-Handled Dharma Wheel hovering behind head
  ctx.save();
  ctx.translate(0, -25 + b);
  ctx.rotate(rot);
  ring(ctx, 0, 0, 12, '#0d111b', 4.4);
  ring(ctx, 0, 0, 12, wheel, 2.4);
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const x1 = Math.cos(a) * 11;
    const y1 = Math.sin(a) * 11;
    const x2 = Math.cos(a) * 16;
    const y2 = Math.sin(a) * 16;
    ctx.strokeStyle = '#0d111b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = wheel;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // Flowing white crest-tail behind head
  tri(ctx, [[-4, -22 + b], [4, -22 + b], [14, -4 + b], [-14, -4 + b]], shade);
  // Muscular armored legs & loin sash
  box(ctx, -9, 6 + b, 7, 13, body);
  box(ctx, 2, 6 + b, 7, 13, body);
  box(ctx, -10, 2 + b, 20, 6, '#1e293b');
  r(ctx, -2, 3 + b, 4, 12, '#334155');
  // Broad towering torso
  box(ctx, -12, -12 + b, 24, 15, body);
  r(ctx, -10, -8 + b, 20, 2, shade);
  // Left clawed arm & right Sword of Extermination
  box(ctx, -17, -10 + b, 5, 15, body);
  box(ctx, 12, -10 + b, 5, 13, body);
  tri(ctx, [[15, -2 + b], [20, -4 + b], [26, 13 + b], [16, 11 + b]], wheel);
  // Winged eyeless head
  box(ctx, -7, -23 + b, 14, 11, body);
  tri(ctx, [[-7, -20 + b], [-18, -26 + b], [-7, -14 + b]], body);
  tri(ctx, [[7, -20 + b], [18, -26 + b], [7, -14 + b]], body);
  if (!isBack) {
    r(ctx, -4, -15 + b, 8, 2, '#0f172a');
    r(ctx, -2, -14 + b, 4, 2, '#ef4444');
  }
}

function drawToji(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.9) * 0.9;
  const shirt = pal.shiny ? '#1e293b' : '#0f172a';
  const pants = pal.shiny ? '#e2e8f0' : '#f5f5dc';
  const curse = pal.shiny ? '#c084fc' : '#94a3b8';

  // Loose cream pants & dark sandals
  box(ctx, -9, 4 + b, 8, 14, pants);
  box(ctx, 1, 4 + b, 8, 14, pants);
  r(ctx, -9, 17 + b, 8, 3, '#1c1917');
  r(ctx, 1, 17 + b, 8, 3, '#1c1917');
  // Tight dark compression shirt
  box(ctx, -9, -10 + b, 18, 15, shirt);
  r(ctx, -13, -9 + b, 4, 12, '#e2b89a');
  r(ctx, 9, -9 + b, 4, 12, '#e2b89a');
  // Wrapped Inventory Curse worm draped across shoulder
  box(ctx, -12, -12 + b, 24, 5, curse);
  r(ctx, -11, -11 + b, 4, 3, '#475569');
  r(ctx, 8, -11 + b, 4, 3, '#64748b');
  // Inverted Spear of Heaven glowing dagger in right hand
  tri(ctx, [[12, 0 + b], [19, -9 + b], [23, -10 + b], [15, 2 + b]], '#e2e8f0');
  r(ctx, 15, -6 + b, 5, 2, '#38bdf8');
  r(ctx, 11, 1 + b, 4, 4, '#dc2626');
  // Head & messy black hair
  box(ctx, -7, -23 + b, 14, 12, '#f1c29b');
  r(ctx, -8, -25 + b, 16, 6, '#09090b');
  r(ctx, -9, -22 + b, 4, 5, '#09090b');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#1e293b');
    r(ctx, 2, -18 + b, 3, 2, '#1e293b');
    r(ctx, 4, -14 + b, 3, 1, '#7c2d12');
    r(ctx, -3, -14 + b, 6, 1, '#7c2d12');
  }
}

function drawKenjaku(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.1) * 0.8;
  const robe = pal.shiny ? '#312e81' : '#111827';
  const kesa = pal.shiny ? '#f59e0b' : '#eab308';

  // Swirling mini Uzumaki cursed sphere on left
  ctx.save();
  ctx.translate(-17, -4 + b);
  ctx.rotate(t * 2.6);
  ring(ctx, 0, 0, 6, '#0d111b', 3.4);
  ring(ctx, 0, 0, 6, '#a855f7', 1.8);
  r(ctx, -2, -2, 4, 4, '#1e1b4b');
  ctx.restore();

  // Flowing monk robes & golden kesa sash
  tri(ctx, [[-11, -10 + b], [11, -10 + b], [15, 18 + b], [-15, 18 + b]], robe);
  tri(ctx, [[-9, -9 + b], [-2, -9 + b], [10, 15 + b], [2, 15 + b]], kesa);
  // Head, long black hair & iconic forehead stitches
  box(ctx, -7, -23 + b, 14, 13, '#f3d2b3');
  r(ctx, -9, -26 + b, 18, 6, '#09090b');
  r(ctx, -10, -20 + b, 3, 14, '#09090b');
  r(ctx, 7, -20 + b, 3, 14, '#09090b');
  if (!isBack) {
    // Stitched brow scar
    r(ctx, -6, -20 + b, 12, 1, '#7f1d1d');
    for (let sx = -5; sx <= 5; sx += 3) r(ctx, sx, -21 + b, 1, 3, '#1f2937');
    r(ctx, -5, -17 + b, 3, 2, '#1e293b');
    r(ctx, 2, -17 + b, 3, 2, '#1e293b');
    r(ctx, -3, -13 + b, 6, 1, '#7c2d12');
  }
}

// ---- Demon Slayer (3) ----

function drawYoriichi(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.4) * 0.9;
  const haori = pal.shiny ? '#f97316' : '#dc2626';

  // Flowing dark flame ponytail
  tri(ctx, [[-3, -24 + b], [9, -22 + b], [16, -2 + b], [6, -6 + b]], '#18181b');
  // Haori & dark demon-slayer hakama
  box(ctx, -9, 3 + b, 18, 15, '#111827');
  box(ctx, -12, -10 + b, 24, 16, haori);
  r(ctx, -4, -9 + b, 8, 15, '#18181b');
  // Blazing crimson Nichirin katana
  tri(ctx, [[10, 0 + b], [25, -18 + b], [27, -16 + b], [12, 2 + b]], '#ef4444');
  r(ctx, 18, -11 + b, 4, 2, '#fef08a');
  r(ctx, 8, 0 + b, 5, 3, '#18181b');
  // Head, Hanafuda earrings & Sun mark
  box(ctx, -7, -23 + b, 14, 12, '#f5d0b5');
  r(ctx, -8, -26 + b, 16, 6, '#18181b');
  if (!isBack) {
    // Crimson Sun mark
    r(ctx, -6, -21 + b, 4, 3, '#991b1b');
    r(ctx, -5, -17 + b, 3, 2, '#7f1d1d');
    r(ctx, 2, -17 + b, 3, 2, '#7f1d1d');
    // Hanafuda earrings
    r(ctx, -9, -15 + b, 2, 4, '#f8fafc');
    r(ctx, 7, -15 + b, 2, 4, '#f8fafc');
    r(ctx, -9, -13 + b, 2, 1, '#dc2626');
    r(ctx, 7, -13 + b, 2, 1, '#dc2626');
  }
}

function drawDoma(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.8) * 1.1;
  const robe = pal.shiny ? '#4c1d95' : '#831843';
  const fan = pal.shiny ? '#38bdf8' : '#facc15';

  // Floating ice lotus crystals
  r(ctx, -20, -14 + b * 1.5, 4, 4, '#bae6fd');
  r(ctx, 18, -16 - b * 1.5, 4, 4, '#e0f2fe');
  // Flowing plum robe & black shoulder cape
  tri(ctx, [[-11, -9 + b], [11, -9 + b], [15, 18 + b], [-15, 18 + b]], robe);
  box(ctx, -11, -11 + b, 22, 6, '#18181b');
  // Twin serrated golden war fans
  tri(ctx, [[-11, -1 + b], [-24, -10 + b], [-22, 6 + b]], fan);
  tri(ctx, [[11, -1 + b], [24, -10 + b], [22, 6 + b]], fan);
  // Platinum blond hair with crimson crown blotch
  box(ctx, -7, -23 + b, 14, 12, '#fef9c3');
  r(ctx, -9, -26 + b, 18, 6, '#fde68a');
  r(ctx, -6, -26 + b, 12, 3, '#991b1b');
  if (!isBack) {
    // Rainbow-pastel eyes
    r(ctx, -5, -18 + b, 3, 2, '#f472b6');
    r(ctx, 2, -18 + b, 3, 2, '#38bdf8');
    r(ctx, -3, -14 + b, 6, 1, '#991b1b');
  }
}

function drawGyutaro(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.1) * 1.1;
  const skin = pal.shiny ? '#cbd5e1' : '#94a3b8';
  const blood = pal.shiny ? '#f97316' : '#dc2626';

  // Wild green-tipped black hair
  tri(ctx, [[-10, -24 + b], [0, -30 + b], [10, -24 + b], [13, -14 + b], [-13, -14 + b]], '#14532d');
  // Baggy dark sash pants
  box(ctx, -10, 4 + b, 20, 14, '#1c1917');
  r(ctx, -10, 3 + b, 20, 3, '#7f1d1d');
  // Gaunt scarred torso
  box(ctx, -8, -10 + b, 16, 14, skin);
  r(ctx, -6, -6 + b, 4, 2, '#0f766e');
  r(ctx, 2, -4 + b, 5, 2, '#0f766e');
  // Twin curved crimson blood sickles
  tri(ctx, [[-12, -2 + b], [-24, -10 + b], [-22, 2 + b], [-14, 1 + b]], blood);
  tri(ctx, [[12, -2 + b], [24, -10 + b], [22, 2 + b], [14, 1 + b]], blood);
  // Head & feral smirk
  box(ctx, -7, -23 + b, 14, 12, skin);
  r(ctx, -9, -24 + b, 18, 4, '#22c55e');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#facc15');
    r(ctx, 2, -18 + b, 3, 2, '#facc15');
    r(ctx, -4, -14 + b, 8, 2, '#7f1d1d');
  }
}

// ---- Chainsaw Man (3) ----

function drawDarknessDevil(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 1.9) * 1.8;
  const cloak = pal.shiny ? '#1e1b4b' : '#09090b';
  const glow = pal.shiny ? '#c084fc' : '#f8fafc';

  // Cosmic void ring behind silhouette
  ring(ctx, 0, -6 + b, 19, '#1e293b', 4);
  ring(ctx, 0, -6 + b, 19, pal.shiny ? '#a855f7' : '#94a3b8', 1.4);

  // Tattered floating black shroud + 4 outstretched limbs
  tri(ctx, [[-12, -14 + b], [12, -14 + b], [18, 20 + b], [0, 14 + b], [-18, 20 + b]], cloak);
  r(ctx, -22, -8 + b, 10, 4, cloak);
  r(ctx, 12, -8 + b, 10, 4, cloak);
  r(ctx, -20, 4 + b, 9, 4, cloak);
  r(ctx, 11, 4 + b, 9, 4, cloak);
  // Subtle floating bone/astronaut dots
  r(ctx, -22, -16 - b, 4, 4, '#e2e8f0');
  r(ctx, 18, -16 + b, 4, 4, '#e2e8f0');
  // Four pale eyes inside hood void
  box(ctx, -9, -24 + b, 18, 12, cloak, '#334155');
  if (!isBack) {
    r(ctx, -6, -20 + b, 3, 2, glow);
    r(ctx, 3, -20 + b, 3, 2, glow);
    r(ctx, -4, -16 + b, 2, 2, glow);
    r(ctx, 2, -16 + b, 2, 2, glow);
  }
}

function drawRezeBomb(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.2;
  const steel = pal.shiny ? '#64748b' : '#334155';
  const spark = pal.shiny ? '#38bdf8' : '#facc15';

  // Explosive fuse sparks
  const sp = Math.sin(t * 14) > 0 ? 2 : 0;
  r(ctx, -16, -8 + b - sp, 4, 4, '#f97316');
  r(ctx, 14, -4 + b + sp, 4, 4, spark);
  // Torpedo fin apron skirt
  tri(ctx, [[-10, 0 + b], [10, 0 + b], [16, 17 + b], [4, 12 + b], [-4, 16 + b], [-16, 17 + b]], '#1e293b');
  box(ctx, -8, -10 + b, 16, 12, '#0f172a');
  // Arm fuses
  box(ctx, -14, -8 + b, 6, 12, '#475569');
  box(ctx, 8, -8 + b, 6, 12, '#475569');
  // Metallic torpedo bomb head & fins
  box(ctx, -9, -24 + b, 18, 14, steel);
  tri(ctx, [[-9, -24 + b], [0, -32 + b], [9, -24 + b]], '#475569');
  r(ctx, -12, -18 + b, 3, 6, '#94a3b8');
  r(ctx, 9, -18 + b, 3, 6, '#94a3b8');
  if (!isBack) {
    r(ctx, -6, -18 + b, 12, 3, spark);
    r(ctx, -3, -13 + b, 6, 2, '#f97316');
  }
}

function drawPochitaHero(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.1) * 1.1;
  const armor = pal.shiny ? '#1e293b' : '#09090b';
  const blade = pal.shiny ? '#facc15' : '#cbd5e1';

  // Floating scarf collar behind neck
  r(ctx, -16, -12 + b, 32, 4, '#be123c');
  // Legs & heavy muscular torso
  box(ctx, -9, 5 + b, 7, 13, armor);
  box(ctx, 2, 5 + b, 7, 13, armor);
  box(ctx, -11, -11 + b, 22, 16, armor);
  // Twin chainsaw arms extending sideways
  r(ctx, -26, -7 + b, 16, 4, blade);
  r(ctx, -24, -9 + b, 3, 2, '#f8fafc');
  r(ctx, -18, -9 + b, 3, 2, '#f8fafc');
  r(ctx, 10, -7 + b, 16, 4, blade);
  r(ctx, 15, -9 + b, 3, 2, '#f8fafc');
  r(ctx, 21, -9 + b, 3, 2, '#f8fafc');
  // Lower extra arms
  box(ctx, -15, -1 + b, 6, 10, armor);
  box(ctx, 9, -1 + b, 6, 10, armor);
  // Chainsaw head + blazing blade horn
  box(ctx, -8, -23 + b, 16, 12, armor);
  tri(ctx, [[-3, -23 + b], [0, -35 + b], [3, -23 + b]], blade);
  if (!isBack) {
    r(ctx, -5, -18 + b, 4, 2, '#f97316');
    r(ctx, 1, -18 + b, 4, 2, '#f97316');
    r(ctx, -6, -14 + b, 12, 2, '#f8fafc');
  }
}

// ---- JoJo's Bizarre Adventure (3) ----

function drawDiavolo(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.7) * 1.0;
  const hair = pal.shiny ? '#38bdf8' : '#ec4899';
  const king = pal.shiny ? '#eab308' : '#dc2626';

  // King Crimson phantom silhouette rising behind shoulder
  box(ctx, -15, -24 + b, 30, 14, king, '#450a0a');
  r(ctx, -12, -21 + b, 4, 3, '#f8fafc');
  r(ctx, 8, -21 + b, 4, 3, '#f8fafc');
  r(ctx, -4, -22 + b, 8, 2, '#fef08a');

  // Dark purple trousers & mesh torso
  box(ctx, -9, 4 + b, 18, 14, '#3b0764');
  box(ctx, -8, -9 + b, 16, 13, '#f3c6a5');
  // Fishnet straps
  for (let y = -8; y <= 2; y += 4) r(ctx, -8, y + b, 16, 1, '#1e1b4b');
  for (let x = -6; x <= 6; x += 4) r(ctx, x, -9 + b, 1, 13, '#1e1b4b');
  // Iconic spotted magenta hair
  box(ctx, -7, -21 + b, 14, 12, '#f3c6a5');
  r(ctx, -9, -24 + b, 18, 6, hair);
  r(ctx, -7, -22 + b, 3, 2, '#09090b');
  r(ctx, 3, -23 + b, 3, 2, '#09090b');
  if (!isBack) {
    r(ctx, -5, -16 + b, 3, 2, '#10b981');
    r(ctx, 2, -16 + b, 3, 2, '#10b981');
  }
}

function drawPucci(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.2) * 0.9;
  const robe = pal.shiny ? '#312e81' : '#18181b';
  const gold = pal.shiny ? '#38bdf8' : '#facc15';

  // Floating clock-halo disc (Made in Heaven)
  ring(ctx, 0, -18 + b, 14, '#0d111b', 3.4);
  ring(ctx, 0, -18 + b, 14, gold, 1.8);
  r(ctx, -1, -30 + b, 2, 10, gold);
  r(ctx, 0, -19 + b, 8, 2, gold);

  // Priest vestments & gold cross belt
  tri(ctx, [[-10, -10 + b], [10, -10 + b], [14, 18 + b], [-14, 18 + b]], robe);
  r(ctx, -2, -9 + b, 4, 24, gold);
  r(ctx, -8, -4 + b, 16, 3, gold);
  // Head & geometric white hair
  box(ctx, -7, -23 + b, 14, 12, '#9a6b4c');
  r(ctx, -8, -25 + b, 16, 5, '#f8fafc');
  r(ctx, -8, -20 + b, 2, 6, '#f8fafc');
  r(ctx, 6, -20 + b, 2, 6, '#f8fafc');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#f8fafc');
    r(ctx, 2, -17 + b, 3, 2, '#f8fafc');
  }
}

function drawKars(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.8) * 1.1;
  const hair = pal.shiny ? '#f472b6' : '#581c87';
  const blade = pal.shiny ? '#38bdf8' : '#e2e8f0';

  // Flowing violet hair & dramatic light-blade arm wing
  tri(ctx, [[-10, -24 + b], [10, -24 + b], [16, 12 + b], [-14, 12 + b]], hair);
  tri(ctx, [[10, -8 + b], [28, -20 + b], [26, -6 + b], [12, 2 + b]], blade);
  // Muscular torso & loincloth
  box(ctx, -9, 4 + b, 18, 13, '#312e81');
  box(ctx, -9, -10 + b, 18, 14, '#f1c29b');
  r(ctx, -10, -10 + b, 20, 3, '#facc15');
  // Floating Red Stone of Aja glow
  r(ctx, -20, -12 + b, 5, 5, '#ef4444');
  r(ctx, -19, -11 + b, 3, 3, '#fecaca');
  // Head & gold tribal headband
  box(ctx, -7, -23 + b, 14, 12, '#f1c29b');
  r(ctx, -8, -24 + b, 16, 4, '#facc15');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#ef4444');
    r(ctx, 2, -18 + b, 3, 2, '#ef4444');
  }
}

// ---- Bleach (3) ----

function drawUlquiorra(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 1.1;
  const wing = pal.shiny ? '#312e81' : '#09090b';
  const lance = pal.shiny ? '#38bdf8' : '#10b981';

  // Sweeping Segunda Etapa bat wings
  tri(ctx, [[-8, -10 + b], [-28, -24 + b], [-26, 2 + b], [-12, 6 + b]], wing);
  tri(ctx, [[8, -10 + b], [28, -24 + b], [26, 2 + b], [12, 6 + b]], wing);
  // Pale slender Arrancar body & black legs
  box(ctx, -8, 4 + b, 16, 14, '#f8fafc');
  box(ctx, -8, -10 + b, 16, 14, '#09090b');
  r(ctx, -2, -5 + b, 4, 4, '#e2e8f0'); // Hollow hole
  // Glowing emerald Lanza del Relampago javelin
  tri(ctx, [[15, -24 + b], [19, -28 + b], [21, -22 + b], [18, 18 + b], [16, 18 + b]], lance);
  // Horned skull-crown head & emerald tear streaks
  box(ctx, -7, -23 + b, 14, 12, '#f8fafc');
  tri(ctx, [[-7, -23 + b], [-14, -31 + b], [-3, -24 + b]], '#e2e8f0');
  tri(ctx, [[7, -23 + b], [14, -31 + b], [3, -24 + b]], '#e2e8f0');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, lance);
    r(ctx, 2, -18 + b, 3, 2, lance);
    r(ctx, -4, -16 + b, 1, 5, lance);
    r(ctx, 3, -16 + b, 1, 5, lance);
  }
}

function drawGrimmjow(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 1.1;
  const hair = pal.shiny ? '#38bdf8' : '#0ea5e9';

  // White hakama trousers & open Arrancar jacket
  box(ctx, -10, 4 + b, 20, 14, '#f8fafc');
  r(ctx, -10, 3 + b, 20, 3, '#09090b');
  box(ctx, -10, -10 + b, 20, 14, '#f8fafc');
  r(ctx, -4, -9 + b, 8, 13, '#f3c6a5');
  r(ctx, -2, -3 + b, 4, 4, '#09090b'); // Hollow hole
  // Glowing Pantera claw slash
  tri(ctx, [[12, -8 + b], [26, -12 + b], [22, -2 + b], [13, 0 + b]], '#38bdf8');
  // Head, spiky cyan hair & right jawbone mask
  box(ctx, -7, -22 + b, 14, 12, '#f3c6a5');
  tri(ctx, [[-10, -22 + b], [-6, -30 + b], [0, -24 + b], [6, -30 + b], [10, -22 + b]], hair);
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#0284c7');
    r(ctx, 2, -17 + b, 3, 2, '#0284c7');
    r(ctx, 2, -13 + b, 6, 3, '#f8fafc');
  }
}

function drawYamamoto(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.0) * 0.7;
  const flame = pal.shiny ? '#38bdf8' : '#f97316';

  // Blazing Ryujin Jakka aura behind shoulders
  tri(ctx, [[-16, 4 + b], [-22, -14 + b], [-8, -6 + b]], flame);
  tri(ctx, [[16, 4 + b], [22, -16 + b], [8, -6 + b]], '#facc15');
  // Captain white haori over black shihakusho
  box(ctx, -10, -10 + b, 20, 28, '#f8fafc');
  r(ctx, -4, -9 + b, 8, 26, '#09090b');
  r(ctx, -10, -10 + b, 20, 3, '#09090b');
  // Blazing katana blade on right
  tri(ctx, [[12, -18 + b], [15, -22 + b], [17, 16 + b], [13, 16 + b]], flame);
  // Bald scarred head & long white beard
  box(ctx, -7, -23 + b, 14, 12, '#e2b89a');
  r(ctx, -6, -15 + b, 12, 9, '#f8fafc');
  if (!isBack) {
    r(ctx, -5, -20 + b, 1, 5, '#7f1d1d'); // Cross scar
    r(ctx, -6, -18 + b, 12, 2, '#f8fafc'); // Brows
  }
}

// ---- Hollow Knight (3) ----

function drawMantisLords(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.6) * 0.9;
  const cloak = pal.shiny ? '#0ea5e9' : '#be123c';
  const shell = '#e2e8f0';

  // Sleek tall crimson mantle
  tri(ctx, [[-7, -10 + b], [7, -10 + b], [13, 18 + b], [-13, 18 + b]], cloak);
  // Diagonal mantis lance
  tri(ctx, [[-22, 10 + b], [22, -18 + b], [25, -16 + b], [-19, 12 + b]], '#cbd5e1');
  // Tall curved mantis horns & narrow head
  box(ctx, -6, -24 + b, 12, 13, shell);
  tri(ctx, [[-6, -24 + b], [-14, -34 + b], [-2, -24 + b]], shell);
  tri(ctx, [[6, -24 + b], [14, -34 + b], [2, -24 + b]], shell);
  if (!isBack) {
    r(ctx, -4, -19 + b, 3, 2, '#09090b');
    r(ctx, 1, -19 + b, 3, 2, '#09090b');
  }
}

function drawSoulMaster(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 2.0;
  const robe = pal.shiny ? '#312e81' : '#1e3a8a';
  const soul = pal.shiny ? '#facc15' : '#e0f2fe';

  // Orbiting glowing Soul Orbs
  const ox = Math.cos(t * 3.2) * 18;
  const oy = Math.sin(t * 3.2) * 7;
  ring(ctx, ox, -4 + b + oy, 4, '#38bdf8', 2);
  r(ctx, ox - 2, -6 + b + oy, 4, 4, soul);
  ring(ctx, -ox, -4 + b - oy, 4, '#38bdf8', 2);
  r(ctx, -ox - 2, -6 + b - oy, 4, 4, soul);

  // Rotund levitating Sanctum cloak
  tri(ctx, [[-12, -12 + b], [12, -12 + b], [16, 12 + b], [0, 17 + b], [-16, 12 + b]], robe);
  r(ctx, -10, -8 + b, 20, 4, '#3b82f6');
  // Curled pale bug-mask head
  box(ctx, -8, -24 + b, 16, 12, '#f8fafc');
  tri(ctx, [[-8, -24 + b], [-14, -30 + b], [-4, -24 + b]], '#e2e8f0');
  tri(ctx, [[8, -24 + b], [14, -30 + b], [4, -24 + b]], '#e2e8f0');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 4, '#09090b');
    r(ctx, 2, -19 + b, 3, 4, '#09090b');
  }
}

function drawBrokenVessel(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.8) * 1.1;
  const inf = pal.shiny ? '#38bdf8' : '#f97316';
  const cloak = '#475569';

  // Ragged slate cloak & small nail sword
  tri(ctx, [[-8, -8 + b], [8, -8 + b], [12, 16 + b], [-12, 16 + b]], cloak);
  tri(ctx, [[9, 2 + b], [24, -6 + b], [24, -2 + b], [11, 5 + b]], '#cbd5e1');
  // Cracked Vessel skull overflowing with Infection bubbles
  box(ctx, -8, -22 + b, 16, 14, '#f8fafc');
  r(ctx, -4, -29 + b, 9, 8, inf);
  r(ctx, -11, -26 + b, 6, 6, '#fb923c');
  r(ctx, 6, -27 + b, 6, 6, '#facc15');
  tri(ctx, [[-8, -22 + b], [-14, -28 + b], [-5, -21 + b]], '#e2e8f0');
  if (!isBack) {
    r(ctx, -5, -16 + b, 4, 5, '#09090b');
    r(ctx, 2, -16 + b, 4, 5, '#09090b');
    r(ctx, 3, -15 + b, 2, 2, inf);
  }
}

// ---- Hades I & II (3) ----

function drawCerberus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.4) * 1.0;
  const fur = pal.shiny ? '#312e81' : '#991b1b';
  const eye = pal.shiny ? '#38bdf8' : '#facc15';

  // Broad hound chest & massive legs
  box(ctx, -13, 6 + b, 8, 12, '#7f1d1d');
  box(ctx, 5, 6 + b, 8, 12, '#7f1d1d');
  box(ctx, -15, -8 + b, 30, 16, fur);
  r(ctx, -14, -9 + b, 28, 3, '#f59e0b'); // Gold spiked collar
  // Three snapping underworld hound heads
  box(ctx, -20, -21 + b, 12, 12, fur);
  box(ctx, -6, -25 + b, 12, 14, fur);
  box(ctx, 8, -21 + b, 12, 12, fur);
  if (!isBack) {
    for (const hx of [-16, -2, 12]) {
      r(ctx, hx - 2, -16 + b, 3, 2, eye);
      r(ctx, hx + 3, -16 + b, 3, 2, eye);
      r(ctx, hx - 1, -12 + b, 6, 2, '#f8fafc');
    }
  }
}

function drawLernie(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.6) * 1.5;
  const bone = pal.shiny ? '#fde68a' : '#e2e8f0';
  const jade = pal.shiny ? '#ec4899' : '#10b981';

  // Coiled emerald Styx base
  box(ctx, -16, 4 + b * 0.5, 32, 12, jade);
  // Two flanking serpent necks & skulls
  r(ctx, -18, -10 + b, 5, 16, jade);
  box(ctx, -23, -20 + b, 11, 10, bone);
  r(ctx, 13, -10 - b, 5, 16, jade);
  box(ctx, 12, -20 - b, 11, 10, bone);
  // Crowned main bone hydra neck & skull
  r(ctx, -4, -14 + b, 8, 20, jade);
  box(ctx, -9, -27 + b, 18, 14, bone);
  r(ctx, -7, -30 + b, 14, 4, '#f59e0b');
  if (!isBack) {
    r(ctx, -6, -22 + b, 4, 3, '#f43f5e');
    r(ctx, 2, -22 + b, 4, 3, '#f43f5e');
    r(ctx, -20, -16 + b, 3, 2, '#f43f5e');
    r(ctx, 16, -16 - b, 3, 2, '#f43f5e');
  }
}

function drawTheseus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 0.9;
  const armor = pal.shiny ? '#38bdf8' : '#f59e0b';
  const cape = pal.shiny ? '#f43f5e' : '#0284c7';

  // Royal blue Elysium cape & bronze legs
  tri(ctx, [[-11, -9 + b], [11, -9 + b], [15, 17 + b], [-15, 17 + b]], cape);
  box(ctx, -8, 4 + b, 6, 13, armor);
  box(ctx, 2, 4 + b, 6, 13, armor);
  box(ctx, -9, -9 + b, 18, 14, armor);
  // Round bronze shield on left & spear on right
  ring(ctx, -14, -1 + b, 8, '#0d111b', 3.4);
  ring(ctx, -14, -1 + b, 8, '#fde047', 2.2);
  tri(ctx, [[15, -24 + b], [18, -30 + b], [20, -24 + b], [18, 18 + b], [16, 18 + b]], '#cbd5e1');
  // Crested champion helm
  box(ctx, -7, -23 + b, 14, 12, armor);
  r(ctx, -2, -29 + b, 4, 7, '#0ea5e9');
  if (!isBack) {
    r(ctx, -5, -18 + b, 10, 3, '#09090b');
  }
}

// ---- Arcane (2) ----

function drawSilco(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.0) * 0.7;
  const coat = pal.shiny ? '#1e293b' : '#09090b';
  const accent = pal.shiny ? '#38bdf8' : '#991b1b';

  // Crisp tailored overcoat & red vest
  box(ctx, -9, -9 + b, 18, 27, coat);
  r(ctx, -4, -9 + b, 8, 20, accent);
  r(ctx, -1, -8 + b, 2, 18, '#facc15');
  // Drifting purple shimmer cigar smoke
  r(ctx, 13, -15 + b - Math.sin(t * 2) * 2, 4, 4, '#c084fc');
  // Head & slicked hair
  box(ctx, -7, -22 + b, 14, 12, '#e2b89a');
  r(ctx, -8, -25 + b, 16, 5, '#1e293b');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#1e293b');
    // Scarred glowing Shimmer eye
    r(ctx, 2, -18 + b, 4, 4, '#581c87');
    r(ctx, 3, -17 + b, 2, 2, '#f97316');
  }
}

function drawWarwick(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.1) * 1.1;
  const fur = pal.shiny ? '#334155' : '#475569';
  const neon = pal.shiny ? '#a855f7' : '#22c55e';

  // Glowing green chem-tech tanks behind shoulders
  box(ctx, -14, -17 + b, 6, 12, neon);
  box(ctx, 8, -17 + b, 6, 12, neon);
  // Broad hunched wolf torso & claws
  box(ctx, -12, -10 + b, 24, 18, fur);
  box(ctx, -16, -4 + b, 6, 15, '#1e293b');
  box(ctx, 10, -4 + b, 6, 15, '#1e293b');
  r(ctx, -16, 10 + b, 6, 3, '#cbd5e1');
  r(ctx, 10, 10 + b, 6, 3, '#cbd5e1');
  box(ctx, -10, 8 + b, 8, 10, '#1e293b');
  box(ctx, 2, 8 + b, 8, 10, '#1e293b');
  // Pointed wolf ears & iron-muzzled snout
  tri(ctx, [[-8, -22 + b], [-12, -32 + b], [-2, -23 + b]], fur);
  tri(ctx, [[8, -22 + b], [12, -32 + b], [2, -23 + b]], fur);
  box(ctx, -8, -24 + b, 16, 14, fur);
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 2, neon);
    r(ctx, 2, -19 + b, 3, 2, neon);
    r(ctx, -6, -14 + b, 12, 4, '#64748b'); // Brass/iron muzzle
  }
}

// ---- DOOM (2) ----

function drawDavoth(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.2) * 0.9;
  const armor = pal.shiny ? '#334155' : '#991b1b';
  const energy = pal.shiny ? '#38bdf8' : '#ef4444';

  // Titanic armored legs & chest mech-plate
  box(ctx, -12, 4 + b, 10, 15, '#1e293b');
  box(ctx, 2, 4 + b, 10, 15, '#1e293b');
  box(ctx, -14, -12 + b, 28, 17, armor);
  r(ctx, -19, -15 + b, 8, 11, armor); // Heavy pauldrons
  r(ctx, 11, -15 + b, 8, 11, armor);
  // Blazing red Crucible greatsword on right
  tri(ctx, [[17, -24 + b], [23, -24 + b], [24, 10 + b], [16, 10 + b]], energy);
  r(ctx, 18, -20 + b, 4, 26, '#fecaca');
  // Horned dark helm
  box(ctx, -7, -25 + b, 14, 12, armor);
  tri(ctx, [[-7, -24 + b], [-14, -32 + b], [-3, -24 + b]], '#1e293b');
  tri(ctx, [[7, -24 + b], [14, -32 + b], [3, -24 + b]], '#1e293b');
  if (!isBack) {
    r(ctx, -5, -20 + b, 10, 3, energy);
  }
}

function drawKhanMaykr(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.6) * 1.8;
  const ivory = pal.shiny ? '#e0f2fe' : '#f8fafc';
  const gold = pal.shiny ? '#a855f7' : '#f59e0b';

  // Floating radiant cyan Argent halo
  ring(ctx, 0, -24 + b, 11, '#0d111b', 3.4);
  ring(ctx, 0, -24 + b, 11, '#38bdf8', 2.0);
  // Six floating golden geometric angel wing-blades
  tri(ctx, [[-9, -12 + b], [-28, -22 + b], [-18, -6 + b]], gold);
  tri(ctx, [[9, -12 + b], [28, -22 + b], [18, -6 + b]], gold);
  tri(ctx, [[-10, -2 + b], [-26, -4 + b], [-16, 6 + b]], ivory);
  tri(ctx, [[10, -2 + b], [26, -4 + b], [16, 6 + b]], ivory);
  // Seraphic white & gold robes
  tri(ctx, [[-9, -10 + b], [9, -10 + b], [13, 18 + b], [-13, 18 + b]], ivory);
  r(ctx, -4, -9 + b, 8, 22, gold);
  // Crowned angular mask helm
  box(ctx, -7, -23 + b, 14, 13, ivory);
  r(ctx, -8, -25 + b, 16, 4, gold);
  if (!isBack) {
    r(ctx, -5, -18 + b, 10, 2, '#ef4444');
    r(ctx, -3, -14 + b, 6, 2, '#38bdf8');
  }
}

export const BESPOKE_SPRITES_BATCH6: Record<string, BespokeSpriteDrawer> = {
  jjk_boss_mahoraga: drawMahoraga,
  jjk_boss_toji: drawToji,
  jjk_boss_kenjaku: drawKenjaku,
  kny_boss_yoriichi: drawYoriichi,
  kny_boss_doma: drawDoma,
  kny_boss_gyutaro: drawGyutaro,
  csm_boss_darkness: drawDarknessDevil,
  csm_boss_reze_bomb: drawRezeBomb,
  csm_boss_pochita_hero: drawPochitaHero,
  jojo_boss_diavolo: drawDiavolo,
  jojo_boss_pucci: drawPucci,
  jojo_boss_kars: drawKars,
  bl_boss_ulquiorra: drawUlquiorra,
  bl_boss_grimmjow: drawGrimmjow,
  bl_boss_yamamoto: drawYamamoto,
  hk_boss_mantis_lords: drawMantisLords,
  hk_boss_soul_master: drawSoulMaster,
  hk_boss_broken_vessel: drawBrokenVessel,
  hd_boss_cerberus: drawCerberus,
  hd_boss_lernie: drawLernie,
  hd_boss_theseus: drawTheseus,
  arc_boss_silco: drawSilco,
  arc_boss_warwick: drawWarwick,
  dm_boss_davoth: drawDavoth,
  dm_boss_khan_maykr: drawKhanMaykr,
};

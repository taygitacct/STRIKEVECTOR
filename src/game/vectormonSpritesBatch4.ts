/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack III (Batch 4: +25 Iconic Species)
 * Breaks the 100-sprite milestone! Expands bespoke coverage from 77 -> 102 across
 * fan-favorite Creators & VTubers, Dark Souls bosses, and matte-paper South Park legends.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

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

function drawAsmongold(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.1;
  const shirt = pal.shiny ? '#a855f7' : '#334155';
  // Massive warrior sword on back
  box(ctx, -18, -32 + b, 4, 48, '#94a3b8');
  r(ctx, -20, -2 + b, 8, 3, '#facc15');
  // Torso & lanky arms
  box(ctx, -9, -8 + b, 18, 22, shirt);
  r(ctx, -13, -6 + b, 4, 15, '#e8be9e');
  r(ctx, 9, -6 + b, 4, 15, '#e8be9e');
  // Long stringy hair + beard
  box(ctx, -10, -26 + b, 20, 18, '#3f2e21');
  box(ctx, -8, -23 + b, 16, 13, '#e8be9e');
  r(ctx, -7, -25 + b, 14, 3, '#e8be9e'); // receding hairline detail
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -6, -13 + b, 12, 4, '#3f2e21'); // scruff beard
    r(ctx, -2, -12 + b, 4, 2, '#e8be9e');
  }
  // Soda cup
  box(ctx, 11, 2 + b, 6, 9, '#ef4444');
  r(ctx, 13, -3 + b, 2, 5, '#f8fafc');
}

function drawCaseOh(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.6) * 0.9;
  const hoodie = pal.shiny ? '#38bdf8' : '#1e293b';
  // Colossal wide frame
  box(ctx, -19, -12 + b, 38, 28, hoodie);
  r(ctx, -14, -4 + b, 28, 12, '#0f172a');
  // Ginger hair & full beard
  box(ctx, -11, -28 + b, 22, 16, '#ea580c');
  box(ctx, -9, -24 + b, 18, 10, '#f5c6a5');
  r(ctx, -10, -16 + b, 20, 8, '#c2410c');
  if (!isBack) {
    r(ctx, -5, -21 + b, 3, 2, '#0f172a');
    r(ctx, 2, -21 + b, 3, 2, '#0f172a');
    r(ctx, -3, -14 + b, 6, 2, '#f8fafc');
  }
  // Floating shockwave pebbles from heavy presence
  r(ctx, -22, 14, 4, 3, '#64748b');
  r(ctx, 18, 14, 4, 3, '#64748b');
  r(ctx, -14, 17, 28, 3, '#334155');
}

function drawIShowSpark(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.abs(Math.sin(t * 6.5)) * -3.5;
  const kit = pal.shiny ? '#22d3ee' : '#dc2626';
  // Jersey + #7 stripe
  box(ctx, -9, -8 + b, 18, 20, kit);
  r(ctx, -9, 10 + b, 18, 4, '#15803d');
  if (!isBack) {
    r(ctx, -2, -3 + b, 4, 8, '#facc15');
  }
  // High-energy spark hair
  box(ctx, -9, -26 + b, 18, 16, '#5c3a21');
  r(ctx, -11, -28 + b, 4, 5, '#0f172a');
  r(ctx, -5, -30 + b, 4, 6, '#0f172a');
  r(ctx, 1, -30 + b, 4, 6, '#0f172a');
  r(ctx, 7, -28 + b, 4, 5, '#0f172a');
  if (!isBack) {
    r(ctx, -5, -20 + b, 4, 3, '#f8fafc');
    r(ctx, 1, -20 + b, 4, 3, '#f8fafc');
    r(ctx, -4, -19 + b, 2, 2, '#0f172a');
    r(ctx, 2, -19 + b, 2, 2, '#0f172a');
    r(ctx, -5, -14 + b, 10, 3, '#f8fafc'); // hype grin
  }
  // Lightning spark ticks
  const s = Math.sin(t * 14) > 0 ? 1 : -1;
  r(ctx, 12, -22 + b + s, 4, 2, '#fde047');
  r(ctx, -16, -16 + b - s, 4, 2, '#fde047');
}

function drawMoistBlade(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.5) * 0.9;
  const tee = pal.shiny ? '#1e293b' : '#f8fafc';
  // Classic plain white tee + jeans
  box(ctx, -9, -8 + b, 18, 18, tee);
  box(ctx, -8, 10 + b, 16, 8, '#1d4ed8');
  // Long dark hair + beard
  box(ctx, -10, -26 + b, 20, 22, '#292524');
  box(ctx, -7, -23 + b, 14, 12, '#f1c6a7');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -6, -14 + b, 12, 4, '#292524');
  }
  // Gleaming moist katana held calmly
  box(ctx, 10, -22 + b, 3, 34, '#38bdf8');
  r(ctx, 8, 2 + b, 7, 3, '#0f172a');
}

function drawKaiCenat(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.abs(Math.sin(t * 5.2)) * -2.2;
  const fit = pal.shiny ? '#a855f7' : '#ef4444';
  box(ctx, -9, -8 + b, 18, 20, fit);
  r(ctx, -3, -6 + b, 6, 4, '#facc15'); // chain
  box(ctx, -8, -24 + b, 16, 15, '#5b3a24');
  // Iconic braided dreads
  for (let i = -3; i <= 3; i += 1) {
    r(ctx, i * 3 - 1, -28 + b, 2, 10, '#18181b');
  }
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 2, '#0f172a');
    r(ctx, 2, -19 + b, 3, 2, '#0f172a');
    r(ctx, -4, -14 + b, 8, 3, '#f8fafc');
  }
  // Hype mic
  box(ctx, 11, -12 + b, 4, 14, '#334155');
  r(ctx, 10, -16 + b, 6, 5, '#cbd5e1');
}

function drawNinjaHyper(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.4;
  const hair = pal.shiny ? '#f43f5e' : '#22d3ee';
  // Yellow/blue gamer hoodie
  box(ctx, -9, -8 + b, 18, 22, '#0284c7');
  r(ctx, -4, -8 + b, 8, 16, '#facc15');
  // Spiky cyan hair + golden headband
  box(ctx, -8, -23 + b, 16, 14, '#f5d0b5');
  tri(ctx, [[-11, -22 + b], [-5, -34 + b], [2, -23 + b]], hair);
  tri(ctx, [[-3, -24 + b], [6, -35 + b], [12, -22 + b]], hair);
  r(ctx, -9, -22 + b, 18, 3, '#facc15');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#0f172a');
    r(ctx, 2, -17 + b, 3, 2, '#0f172a');
    r(ctx, -3, -12 + b, 6, 2, '#0f172a');
  }
}

function drawJacksepticeye(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.6) * 1.3;
  const green = pal.shiny ? '#facc15' : '#22c55e';
  box(ctx, -9, -8 + b, 18, 22, '#15803d');
  r(ctx, -2, -8 + b, 4, 20, '#18181b');
  // Flat cap + energetic hair
  box(ctx, -8, -23 + b, 16, 14, '#f1c29b');
  box(ctx, -10, -28 + b, 20, 6, '#334155');
  r(ctx, -6, -25 + b, 12, 3, green);
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0284c7');
    r(ctx, 2, -18 + b, 3, 2, '#0284c7');
    r(ctx, -4, -14 + b, 8, 3, '#5c3a21');
  }
  // Floating septic eyeball companion (Sam!)
  const sy = Math.sin(t * 5.2) * 3;
  box(ctx, 13, -18 + sy, 9, 9, green);
  r(ctx, 15, -16 + sy, 5, 5, '#f8fafc');
  r(ctx, 16, -15 + sy, 3, 3, '#0284c7');
}

function drawJerma985(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.4) * 1.2;
  const suit = pal.shiny ? '#ec4899' : '#1e3a8a';
  box(ctx, -8, -7 + b, 16, 20, suit);
  r(ctx, -2, -7 + b, 4, 16, '#ef4444');
  // Hair & unhinged grin
  box(ctx, -8, -24 + b, 16, 16, '#f5c6a5');
  r(ctx, -9, -27 + b, 18, 6, '#4b2e19');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 3, '#0f172a');
    r(ctx, 2, -19 + b, 3, 3, '#0f172a');
    // Iconic wide grin
    r(ctx, -6, -13 + b, 12, 4, '#f8fafc');
    r(ctx, -6, -11 + b, 12, 1, '#0f172a');
  }
  // Tiny suspicious dumbbell
  r(ctx, -16, 2 + b, 6, 2, '#64748b');
  box(ctx, -18, -1 + b, 3, 8, '#334155');
}

function drawDrDisrespect(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 1.0;
  const vest = pal.shiny ? '#22d3ee' : '#dc2626';
  // Tall black tactical vest
  box(ctx, -11, -10 + b, 22, 24, '#0f172a');
  r(ctx, -8, -7 + b, 16, 16, vest);
  // Black steel mullet
  box(ctx, -10, -29 + b, 20, 14, '#09090b');
  r(ctx, -11, -18 + b, 4, 10, '#09090b');
  r(ctx, 7, -18 + b, 4, 10, '#09090b');
  box(ctx, -8, -24 + b, 16, 13, '#e8be9e');
  if (!isBack) {
    // Prototype scopes (crimson shades)
    box(ctx, -9, -22 + b, 18, 6, '#dc2626');
    r(ctx, -7, -20 + b, 14, 2, '#fef08a');
    // Ethiopian poisonous caterpillar mustache
    r(ctx, -6, -15 + b, 12, 3, '#09090b');
  }
}

function drawMoriCalliope(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.3;
  const pink = pal.shiny ? '#38bdf8' : '#f472b6';
  // Massive grim reaper scythe
  box(ctx, 13, -34 + b, 3, 50, '#18181b');
  tri(ctx, [[15, -34 + b], [-12, -30 + b], [8, -22 + b]], '#94a3b8');
  // Black reaper gown & veil
  tri(ctx, [[-10, -8 + b], [10, -8 + b], [15, 17 + b], [-15, 17 + b]], '#18181b');
  r(ctx, -4, -6 + b, 8, 12, '#dc2626');
  // Long pink hair + tiara
  box(ctx, -11, -26 + b, 22, 18, pink);
  box(ctx, -8, -23 + b, 16, 12, '#fde2e4');
  r(ctx, -5, -28 + b, 10, 3, '#facc15');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 3, '#dc2626');
    r(ctx, 2, -18 + b, 3, 3, '#dc2626');
  }
}

function drawGawrGura(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.5;
  const blue = pal.shiny ? '#f472b6' : '#38bdf8';
  // Shark tail
  tri(ctx, [[-10, 8 + b], [-22, 2 + b], [-18, 14 + b]], blue);
  // Blue & white shark hoodie
  box(ctx, -9, -8 + b, 18, 21, '#f8fafc');
  r(ctx, -9, -8 + b, 18, 6, blue);
  // Iconic shark hood
  box(ctx, -11, -27 + b, 22, 18, blue);
  tri(ctx, [[-5, -27 + b], [0, -34 + b], [5, -27 + b]], blue);
  box(ctx, -7, -21 + b, 14, 11, '#fde8e8');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 3, '#0284c7');
    r(ctx, 2, -17 + b, 3, 3, '#0284c7');
    r(ctx, -7, -23 + b, 14, 2, '#f8fafc'); // shark teeth hood trim
  }
  // Golden trident
  box(ctx, 13, -24 + b, 2, 36, '#facc15');
  r(ctx, 10, -28 + b, 8, 5, '#38bdf8');
}

function drawCDawgVA(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.1;
  const suit = pal.shiny ? '#f59e0b' : '#334155';
  // Welsh gentleman suit + crown
  box(ctx, -9, -8 + b, 18, 22, suit);
  r(ctx, -3, -8 + b, 6, 14, '#f8fafc');
  r(ctx, -1, -6 + b, 2, 10, '#dc2626');
  box(ctx, -8, -23 + b, 16, 14, '#f1c6a5');
  r(ctx, -9, -27 + b, 18, 6, '#3f2e21');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -5, -14 + b, 10, 3, '#3f2e21');
  }
  // Mini monke plush on shoulder
  box(ctx, -16, -15 + b, 7, 7, '#78350f');
  r(ctx, -15, -13 + b, 5, 4, '#d6b49c');
}

function drawDeacons(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 1.1;
  const robe = pal.shiny ? '#6366f1' : '#991b1b';
  // Flanking acolyte silhouettes
  box(ctx, -20, -6 + b, 9, 20, '#450a0a');
  box(ctx, 11, -6 + b, 9, 20, '#450a0a');
  // Archdeacon center figure
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [14, 17 + b], [-14, 17 + b]], robe);
  r(ctx, -3, -10 + b, 6, 26, '#facc15');
  box(ctx, -7, -26 + b, 14, 14, '#e5e7eb');
  tri(ctx, [[-7, -26 + b], [0, -37 + b], [7, -26 + b]], robe);
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#ef4444');
    r(ctx, 1, -20 + b, 3, 2, '#ef4444');
  }
  // Glowing golden candlestick staff
  box(ctx, 10, -28 + b, 3, 40, '#facc15');
  r(ctx, 8, -32 + b, 7, 5, '#fef08a');
}

function drawAbyssWatchers(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.4) * 1.4;
  const cloak = pal.shiny ? '#1e3a8a' : '#27272a';
  // Flowing tattered mantle
  tri(ctx, [[-12, -10 + b], [12, -10 + b], [17, 17 + b], [-17, 17 + b]], cloak);
  r(ctx, -6, -8 + b, 12, 16, '#52525b');
  // Signature pointed Farron helm
  box(ctx, -7, -24 + b, 14, 13, '#71717a');
  tri(ctx, [[-8, -24 + b], [0, -38 + b], [8, -24 + b]], cloak);
  if (!isBack) {
    r(ctx, -4, -19 + b, 8, 2, '#ef4444'); // embered eye slit
  }
  // Farron Greatsword & parry dagger
  box(ctx, 11, -26 + b, 3, 40, '#cbd5e1');
  r(ctx, 8, 0 + b, 9, 3, '#f59e0b');
  box(ctx, -16, -2 + b, 3, 18, '#94a3b8');
}

function drawPontiffSulyvahn(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.4;
  // Twin greatswords (Profaned Flame & Moonlit Frost)
  const fire = pal.shiny ? '#22d3ee' : '#f97316';
  const frost = pal.shiny ? '#f43f5e' : '#6366f1';
  box(ctx, -19, -28 + b, 4, 42, fire);
  box(ctx, 15, -28 + b, 4, 42, frost);
  // Tattered regal robes & wings
  tri(ctx, [[-8, -10 + b], [-22, -16 + b], [-16, 12 + b]], '#1e293b');
  tri(ctx, [[8, -10 + b], [22, -16 + b], [16, 12 + b]], '#1e293b');
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [15, 17 + b], [-15, 17 + b]], '#f1f5f9');
  r(ctx, -4, -10 + b, 8, 26, '#7f1d1d');
  // Crowned metallic visage
  box(ctx, -7, -26 + b, 14, 14, '#cbd5e1');
  r(ctx, -9, -31 + b, 18, 5, '#facc15');
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#f97316');
    r(ctx, 1, -20 + b, 3, 2, '#6366f1');
  }
}

function drawSisterFriede(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.2;
  const ice = pal.shiny ? '#f43f5e' : '#7dd3fc';
  // Twin frost & blackflame scythes
  box(ctx, 13, -32 + b, 3, 46, '#334155');
  tri(ctx, [[14, -32 + b], [-10, -28 + b], [6, -20 + b]], ice);
  // Nunnery black habit + white wimple
  tri(ctx, [[-10, -10 + b], [10, -10 + b], [15, 17 + b], [-15, 17 + b]], '#18181b');
  box(ctx, -8, -26 + b, 16, 16, '#09090b');
  box(ctx, -6, -23 + b, 12, 11, '#f8fafc');
  if (!isBack) {
    r(ctx, -4, -19 + b, 3, 2, '#334155');
    r(ctx, 1, -19 + b, 3, 2, '#334155');
  }
}

// --- SOUTH PARK BOSSES (Strict flat matte construction-paper cutouts, ZERO glow!) ---

function drawMechaStreisand(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.2) * 0.8;
  const steel = pal.shiny ? '#9ca3af' : '#64748b';
  // Flat matte mecha dinosaur body
  box(ctx, -15, -14 + b, 30, 26, steel);
  box(ctx, -12, 10 + b, 9, 8, '#475569');
  box(ctx, 3, 10 + b, 9, 8, '#475569');
  // Triangle dorsal plates
  tri(ctx, [[-16, -8 + b], [-24, -14 + b], [-16, -1 + b]], '#b91c1c');
  tri(ctx, [[16, -8 + b], [24, -14 + b], [16, -1 + b]], '#b91c1c');
  // Paper head with iconic wig silhouette
  box(ctx, -11, -30 + b, 22, 17, '#a16207');
  box(ctx, -8, -26 + b, 16, 12, '#d4d4d8');
  if (!isBack) {
    r(ctx, -5, -22 + b, 4, 3, '#b91c1c');
    r(ctx, 1, -22 + b, 4, 3, '#b91c1c');
    r(ctx, -5, -17 + b, 10, 2, '#0f172a');
  }
}

function drawCthulhu(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 0.9;
  const hide = pal.shiny ? '#3f6212' : '#4d7c5d';
  // Flat matte bat wings
  tri(ctx, [[-12, -12 + b], [-25, -24 + b], [-20, 6 + b]], '#3f624c');
  tri(ctx, [[12, -12 + b], [25, -24 + b], [20, 6 + b]], '#3f624c');
  // Heavy body
  box(ctx, -14, -10 + b, 28, 25, hide);
  box(ctx, -11, -28 + b, 22, 19, hide);
  // Tentacle face (flat construction paper)
  if (!isBack) {
    r(ctx, -6, -22 + b, 4, 3, '#facc15');
    r(ctx, 2, -22 + b, 4, 3, '#facc15');
    for (let i = -3; i <= 3; i += 2) {
      box(ctx, i * 3 - 1, -15 + b, 3, 10, '#3f624c');
    }
  }
}

function drawSatan(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 0.8;
  const red = pal.shiny ? '#9333ea' : '#b91c1c';
  // Huge matte broad chest + tiny legs
  box(ctx, -16, -12 + b, 32, 22, red);
  box(ctx, -9, 10 + b, 18, 8, '#18181b');
  box(ctx, -10, -28 + b, 20, 16, red);
  tri(ctx, [[-9, -28 + b], [-14, -37 + b], [-4, -28 + b]], '#d6d3d1');
  tri(ctx, [[9, -28 + b], [14, -37 + b], [4, -28 + b]], '#d6d3d1');
  if (!isBack) {
    r(ctx, -5, -23 + b, 4, 4, '#f8fafc');
    r(ctx, 1, -23 + b, 4, 4, '#f8fafc');
    r(ctx, -4, -22 + b, 2, 2, '#0f172a');
    r(ctx, 2, -22 + b, 2, 2, '#0f172a');
    r(ctx, -4, -17 + b, 8, 2, '#0f172a');
  }
}

function drawCrabKing(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 0.9;
  const shell = pal.shiny ? '#0284c7' : '#dc2626';
  // Matte cardboard crab claws
  box(ctx, -23, -12 + b, 10, 12, shell);
  box(ctx, 13, -12 + b, 10, 12, shell);
  box(ctx, -14, -14 + b, 28, 22, shell);
  // Gold paper crown
  tri(ctx, [[-8, -14 + b], [-5, -23 + b], [0, -16 + b], [5, -23 + b], [8, -14 + b]], '#eab308');
  if (!isBack) {
    r(ctx, -6, -9 + b, 4, 4, '#f8fafc');
    r(ctx, 2, -9 + b, 4, 4, '#f8fafc');
    r(ctx, -5, -8 + b, 2, 2, '#0f172a');
    r(ctx, 3, -8 + b, 2, 2, '#0f172a');
    r(ctx, -4, -2 + b, 8, 2, '#0f172a');
  }
}

function drawDarthChef(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 0.7;
  const armor = pal.shiny ? '#334155' : '#18181b';
  box(ctx, -14, -10 + b, 28, 26, armor);
  r(ctx, -5, -4 + b, 10, 10, '#475569');
  r(ctx, -3, -2 + b, 2, 2, '#b91c1c');
  r(ctx, 1, -2 + b, 2, 2, '#16a34a');
  // Iconic round matte helmet
  box(ctx, -12, -29 + b, 24, 19, armor);
  if (!isBack) {
    r(ctx, -7, -23 + b, 5, 4, '#94a3b8');
    r(ctx, 2, -23 + b, 5, 4, '#94a3b8');
    tri(ctx, [[-4, -17 + b], [4, -17 + b], [0, -11 + b]], '#475569');
  }
  // Matte spatula saber
  box(ctx, 15, -24 + b, 3, 30, '#b91c1c');
}

function drawSantaClaus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.2) * 0.8;
  const suit = pal.shiny ? '#15803d' : '#b91c1c';
  box(ctx, -14, -8 + b, 28, 23, suit);
  r(ctx, -14, 2 + b, 28, 4, '#18181b');
  r(ctx, -3, 1 + b, 6, 6, '#eab308');
  box(ctx, -11, -26 + b, 22, 18, '#f5c6a5');
  r(ctx, -12, -28 + b, 24, 6, suit);
  r(ctx, -12, -23 + b, 24, 4, '#f8fafc');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 3, '#0f172a');
    r(ctx, 2, -18 + b, 3, 3, '#0f172a');
    box(ctx, -10, -14 + b, 20, 10, '#f8fafc');
  }
}

function drawJesusBoss(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 0.7;
  const sash = pal.shiny ? '#2563eb' : '#b91c1c';
  box(ctx, -10, -8 + b, 20, 24, '#f5f5f4');
  r(ctx, -9, -8 + b, 6, 22, sash);
  box(ctx, -11, -27 + b, 22, 18, '#78350f');
  box(ctx, -8, -24 + b, 16, 13, '#f5c6a5');
  // Simple flat halo ring (matte gold, no glow!)
  r(ctx, -9, -32 + b, 18, 2, '#ca8a04');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 3, '#0f172a');
    r(ctx, 2, -19 + b, 3, 3, '#0f172a');
    r(ctx, -6, -14 + b, 12, 4, '#78350f');
  }
}

function drawPcPrincipal(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.2) * 0.8;
  const polo = pal.shiny ? '#16a34a' : '#2563eb';
  box(ctx, -13, -8 + b, 26, 22, polo);
  r(ctx, -12, 12 + b, 24, 6, '#d6b48e');
  box(ctx, -11, -27 + b, 22, 19, '#f5c6a5');
  r(ctx, -12, -29 + b, 24, 6, '#92400e');
  if (!isBack) {
    // Iconic matte Oakley sunglasses
    box(ctx, -9, -22 + b, 18, 5, '#18181b');
    r(ctx, -4, -14 + b, 8, 2, '#0f172a');
  }
}

function drawBatDad(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 0.9;
  const suit = pal.shiny ? '#4f46e5' : '#334155';
  // Matte cardboard cape
  tri(ctx, [[-12, -8 + b], [-22, 14 + b], [22, 14 + b], [12, -8 + b]], '#18181b');
  box(ctx, -12, -8 + b, 24, 21, suit);
  r(ctx, -4, -4 + b, 8, 5, '#eab308');
  box(ctx, -11, -27 + b, 22, 19, '#18181b');
  tri(ctx, [[-10, -27 + b], [-11, -35 + b], [-4, -27 + b]], '#18181b');
  tri(ctx, [[10, -27 + b], [11, -35 + b], [4, -27 + b]], '#18181b');
  if (!isBack) {
    r(ctx, -7, -20 + b, 5, 3, '#f8fafc');
    r(ctx, 2, -20 + b, 5, 3, '#f8fafc');
    box(ctx, -6, -15 + b, 12, 6, '#f5c6a5');
  }
}

export const BESPOKE_SPRITES_BATCH4: Record<string, BespokeSpriteDrawer> = {
  asmongold: drawAsmongold,
  caseoh: drawCaseOh,
  ishowspark: drawIShowSpark,
  moist_blade: drawMoistBlade,
  kai_cenat: drawKaiCenat,
  ninja_hyper: drawNinjaHyper,
  jacksepticeye: drawJacksepticeye,
  jerma985: drawJerma985,
  dr_disrespect: drawDrDisrespect,
  mori_calliope: drawMoriCalliope,
  gawr_gura: drawGawrGura,
  cdawgva: drawCDawgVA,
  ds_deacons: drawDeacons,
  ds_abyss_watchers: drawAbyssWatchers,
  ds_pontiff: drawPontiffSulyvahn,
  ds_friede: drawSisterFriede,
  mecha_streisand: drawMechaStreisand,
  cthulhu: drawCthulhu,
  satan: drawSatan,
  crab_king: drawCrabKing,
  darth_chef: drawDarthChef,
  santa_claus_boss: drawSantaClaus,
  jesus_boss: drawJesusBoss,
  pc_principal_boss: drawPcPrincipal,
  bat_dad_boss: drawBatDad,
};

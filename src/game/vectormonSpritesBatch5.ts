/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack IV (Batch 5: +25 Iconic Species)
 * Expands bespoke coverage from 102 -> 127 across Dragon Ball Super, One Piece,
 * PlayStation/Xbox legends, The Matrix, Cyberpunk 2077, and Streets of Rage.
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

// ---- Dragon Ball Super & GT (6) ----

function drawBeerus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.2) * 1.1;
  const fur = pal.shiny ? '#c084fc' : '#9333ea';
  // Long cat tail
  r(ctx, 10, 4 + b, 8, 3, fur);
  r(ctx, 16, -2 + b, 3, 7, fur);
  // Egyptian pants & gold sash
  box(ctx, -9, 4 + b, 18, 12, '#0ea5e9');
  r(ctx, -10, 2 + b, 20, 4, '#facc15');
  r(ctx, -2, 6 + b, 4, 10, '#f8fafc');
  // Lean purple torso & ornate collar
  box(ctx, -7, -8 + b, 14, 11, fur);
  box(ctx, -10, -10 + b, 20, 4, '#0f172a');
  r(ctx, -9, -9 + b, 18, 2, '#facc15');
  // Tall pointed Sphynx ears
  tri(ctx, [[-8, -18 + b], [-11, -34 + b], [-2, -20 + b]], fur);
  tri(ctx, [[8, -18 + b], [11, -34 + b], [2, -20 + b]], fur);
  // Head & piercing yellow eyes
  box(ctx, -8, -22 + b, 16, 12, fur);
  if (!isBack) {
    r(ctx, -6, -18 + b, 4, 3, '#facc15');
    r(ctx, 2, -18 + b, 4, 3, '#facc15');
    r(ctx, -5, -17 + b, 2, 2, '#0f172a');
    r(ctx, 3, -17 + b, 2, 2, '#0f172a');
    r(ctx, -2, -14 + b, 4, 2, '#1e1b24');
  }
  // Tiny Hakai orb
  r(ctx, -17, -6 + b, 5, 5, '#e879f9');
  r(ctx, -16, -5 + b, 3, 3, '#fdf4ff');
}

function drawGoldenFrieza(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.4;
  const gold = pal.shiny ? '#fef08a' : '#facc15';
  const darkGold = '#ca8a04';
  const violet = '#581c87';
  // Whip tail curled high
  r(ctx, 8, 6 + b, 10, 3, gold);
  r(ctx, 16, -4 + b, 3, 12, gold);
  r(ctx, 12, -6 + b, 6, 3, darkGold);
  // Sleek golden legs & chest
  box(ctx, -8, 2 + b, 6, 13, gold);
  box(ctx, 2, 2 + b, 6, 13, gold);
  box(ctx, -9, -10 + b, 18, 13, gold);
  r(ctx, -5, -7 + b, 10, 6, violet);
  r(ctx, -13, -8 + b, 4, 9, gold);
  r(ctx, 9, -8 + b, 4, 9, gold);
  // Golden head with deep purple crown dome
  box(ctx, -8, -22 + b, 16, 12, gold);
  r(ctx, -7, -23 + b, 14, 5, violet);
  if (!isBack) {
    r(ctx, -5, -16 + b, 3, 2, '#ef4444');
    r(ctx, 2, -16 + b, 3, 2, '#ef4444');
  }
  r(ctx, -18, -12 + b, 5, 5, '#e879f9');
}

function drawHit(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.4) * 0.8;
  const coat = pal.shiny ? '#6366f1' : '#312e81';
  // Long flared assassin trench coat
  tri(ctx, [[-11, -10 + b], [11, -10 + b], [16, 16 + b], [-16, 16 + b]], coat);
  r(ctx, -4, -9 + b, 8, 24, '#1e1b4b');
  // Broad purple shoulder pads
  box(ctx, -14, -12 + b, 8, 7, '#4c1d95');
  box(ctx, 6, -12 + b, 8, 7, '#4c1d95');
  // Ridged lavender dome head
  box(ctx, -7, -24 + b, 14, 12, '#a78bfa');
  r(ctx, -2, -25 + b, 4, 5, '#7c3aed');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 2, '#f43f5e');
    r(ctx, 2, -19 + b, 3, 2, '#f43f5e');
    r(ctx, -4, -14 + b, 8, 2, '#1e1b4b');
  }
}

function drawJiren(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 0.7;
  const red = pal.shiny ? '#f97316' : '#dc2626';
  // Heavy muscular frame & Pride Trooper suit
  box(ctx, -11, 4 + b, 9, 12, '#0f172a');
  box(ctx, 2, 4 + b, 9, 12, '#0f172a');
  box(ctx, -14, -12 + b, 28, 17, red);
  r(ctx, -8, -4 + b, 16, 9, '#0f172a');
  r(ctx, -19, -10 + b, 6, 14, red);
  r(ctx, 13, -10 + b, 6, 14, red);
  r(ctx, -19, 0 + b, 6, 5, '#f8fafc');
  r(ctx, 13, 0 + b, 6, 5, '#f8fafc');
  // Iconic bald gray head & huge black eyes
  box(ctx, -8, -25 + b, 16, 13, '#cbd5e1');
  if (!isBack) {
    r(ctx, -6, -19 + b, 4, 4, '#0f172a');
    r(ctx, 2, -19 + b, 4, 4, '#0f172a');
    r(ctx, -5, -18 + b, 1, 1, '#f8fafc');
    r(ctx, 3, -18 + b, 1, 1, '#f8fafc');
  }
}

function drawZamasu(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.1) * 1.2;
  const skin = pal.shiny ? '#86efac' : '#4ade80';
  // Radiant halo ring behind shoulders
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -12 + b, 18, 0, Math.PI * 2);
  ctx.stroke();
  // Kaioshin dark robes & gold trim
  tri(ctx, [[-11, -10 + b], [11, -10 + b], [14, 15 + b], [-14, 15 + b]], '#1e1b4b');
  r(ctx, -10, -10 + b, 20, 4, '#facc15');
  r(ctx, -3, -6 + b, 6, 18, '#dc2626');
  // Wild white mohawk hair
  tri(ctx, [[-10, -18 + b], [-4, -36 + b], [6, -24 + b]], '#f8fafc');
  tri(ctx, [[-2, -20 + b], [8, -32 + b], [12, -18 + b]], '#e2e8f0');
  box(ctx, -7, -21 + b, 14, 11, skin);
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#0f172a');
    r(ctx, 2, -17 + b, 3, 2, '#0f172a');
    r(ctx, -3, -13 + b, 6, 1, '#14532d');
  }
}

function drawOmegaShenron(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.7) * 0.9;
  const shell = pal.shiny ? '#e0f2fe' : '#f8fafc';
  // Massive spiked back plates
  tri(ctx, [[-12, -12 + b], [-22, -24 + b], [-8, -2 + b]], '#cbd5e1');
  tri(ctx, [[12, -12 + b], [22, -24 + b], [8, -2 + b]], '#cbd5e1');
  // Broad white dragon torso with 7 glowing Dragon Balls on chest
  box(ctx, -13, -12 + b, 26, 26, shell);
  const balls: [number, number][] = [
    [0, -7], [-6, -3], [6, -3], [-6, 3], [6, 3], [-3, 8], [3, 8],
  ];
  for (const [bx, by] of balls) {
    r(ctx, bx - 1.5, by + b, 3, 3, '#f97316');
  }
  // Horned dragon skull head
  box(ctx, -9, -24 + b, 18, 12, shell);
  tri(ctx, [[-8, -24 + b], [-16, -34 + b], [-3, -24 + b]], '#38bdf8');
  tri(ctx, [[8, -24 + b], [16, -34 + b], [3, -24 + b]], '#38bdf8');
  if (!isBack) {
    r(ctx, -6, -20 + b, 4, 2, '#ef4444');
    r(ctx, 2, -20 + b, 4, 2, '#ef4444');
  }
}

// ---- One Piece (8) ----

function drawBlackbeard(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.3) * 0.8;
  const coat = pal.shiny ? '#581c87' : '#18181b';
  // Wide dark pirate coat & crimson sash
  box(ctx, -16, -10 + b, 32, 24, coat);
  r(ctx, -15, 2 + b, 30, 5, '#dc2626');
  r(ctx, -14, -9 + b, 28, 3, '#facc15');
  // Wild black beard & tricorn hat
  box(ctx, -10, -20 + b, 20, 14, '#e0ac69');
  box(ctx, -11, -13 + b, 22, 10, '#09090b');
  box(ctx, -16, -26 + b, 32, 6, '#09090b');
  r(ctx, -9, -31 + b, 18, 6, '#09090b');
  r(ctx, -2, -29 + b, 4, 3, '#facc15');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#0f172a');
    r(ctx, 2, -17 + b, 3, 2, '#0f172a');
    r(ctx, -4, -12 + b, 8, 2, '#f8fafc');
  }
  // Yami darkness orb
  r(ctx, 14, -4 + b, 6, 6, '#a855f7');
}

function drawBigMom(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.2) * 0.8;
  const dress = pal.shiny ? '#f472b6' : '#ec4899';
  // Huge striped pink gown
  tri(ctx, [[-14, -10 + b], [14, -10 + b], [20, 16 + b], [-20, 16 + b]], dress);
  r(ctx, -16, 4 + b, 32, 3, '#fbcfe8');
  r(ctx, -18, 10 + b, 36, 3, '#fbcfe8');
  // Curly pink hair & Napoleon tricorn hat
  box(ctx, -14, -22 + b, 28, 16, '#f9a8d4');
  box(ctx, -11, -20 + b, 22, 12, '#fde2e4');
  box(ctx, -17, -28 + b, 34, 7, '#db2777');
  tri(ctx, [[-8, -28 + b], [0, -37 + b], [8, -28 + b]], '#9d174d');
  r(ctx, -3, -27 + b, 6, 4, '#f8fafc'); // hat skull emblem
  if (!isBack) {
    r(ctx, -6, -16 + b, 3, 2, '#0f172a');
    r(ctx, 3, -16 + b, 3, 2, '#0f172a');
    r(ctx, -5, -12 + b, 10, 3, '#be123c');
  }
}

function drawAkainu(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.6) * 0.7;
  const suit = pal.shiny ? '#991b1b' : '#dc2626';
  // Draped white Marine Admiral coat
  box(ctx, -15, -10 + b, 30, 24, '#f8fafc');
  box(ctx, -8, -9 + b, 16, 22, suit);
  r(ctx, -15, -11 + b, 7, 4, '#facc15');
  r(ctx, 8, -11 + b, 7, 4, '#facc15');
  // Head + white Marine cap
  box(ctx, -8, -22 + b, 16, 12, '#eab676');
  box(ctx, -11, -27 + b, 22, 6, '#f8fafc');
  r(ctx, -9, -22 + b, 18, 2, '#0f172a');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, 4, -13 + b, 6, 2, '#78350f'); // cigar
  }
  // Glowing magma fist
  box(ctx, 13, -4 + b, 8, 9, '#ef4444');
  r(ctx, 14, -2 + b, 6, 5, '#facc15');
}

function drawKatakuri(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.1) * 0.9;
  const hair = pal.shiny ? '#e11d48' : '#881337';
  // Trident Mogura
  r(ctx, 15, -30 + b, 3, 44, '#94a3b8');
  r(ctx, 12, -32 + b, 9, 4, '#facc15');
  // Tall black vest & spiked boots
  box(ctx, -11, -10 + b, 22, 24, '#18181b');
  r(ctx, -9, -6 + b, 18, 4, '#e2e8f0');
  // Iconic massive white scarf covering lower face
  box(ctx, -12, -15 + b, 24, 9, '#f1f5f9');
  // Spiked maroon hair
  box(ctx, -9, -24 + b, 18, 10, '#f1c27d');
  tri(ctx, [[-11, -22 + b], [-7, -33 + b], [0, -24 + b]], hair);
  tri(ctx, [[11, -22 + b], [7, -33 + b], [0, -24 + b]], hair);
  if (!isBack) {
    r(ctx, -6, -19 + b, 3, 2, '#ef4444');
    r(ctx, 3, -19 + b, 3, 2, '#ef4444');
  }
}

function drawEnel(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.3;
  // Iconic taiko drum thunder ring behind back
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -8 + b, 17, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + t * 0.4;
    box(ctx, Math.cos(a) * 17 - 2, -8 + b + Math.sin(a) * 17 - 2, 4, 4, '#1e293b');
  }
  // Golden staff
  r(ctx, -16, -24 + b, 3, 38, '#facc15');
  // Bare torso + loose patterned hakama
  box(ctx, -11, 2 + b, 22, 13, '#f8fafc');
  r(ctx, -11, 2 + b, 22, 4, '#0284c7');
  box(ctx, -8, -10 + b, 16, 12, '#f1c27d');
  // Bandana & long earlobes
  box(ctx, -8, -22 + b, 16, 12, '#f1c27d');
  box(ctx, -9, -24 + b, 18, 5, '#e2e8f0');
  r(ctx, -11, -16 + b, 2, 10, '#f1c27d');
  r(ctx, 9, -16 + b, 2, 10, '#f1c27d');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#0f172a');
    r(ctx, 2, -17 + b, 3, 2, '#0f172a');
  }
}

function drawCrocodile(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.4) * 0.7;
  const fur = pal.shiny ? '#94a3b8' : '#18181b';
  // Fur-trimmed dark syndicate coat
  box(ctx, -14, -10 + b, 28, 25, fur);
  r(ctx, -8, -8 + b, 16, 20, '#d97706');
  r(ctx, -14, -12 + b, 28, 4, '#334155');
  // Massive golden hook hand
  box(ctx, -19, -2 + b, 6, 8, '#facc15');
  r(ctx, -20, -6 + b, 4, 4, '#fef08a');
  // Slicked hair + stitched scar
  box(ctx, -8, -23 + b, 16, 12, '#e0ac69');
  r(ctx, -9, -25 + b, 18, 5, '#09090b');
  if (!isBack) {
    r(ctx, -6, -16 + b, 12, 1, '#7c2d12'); // scar
    r(ctx, -5, -19 + b, 3, 2, '#0f172a');
    r(ctx, 2, -19 + b, 3, 2, '#0f172a');
    r(ctx, 4, -13 + b, 7, 2, '#78350f'); // cigar
  }
}

function drawArlong(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 0.9;
  const skin = pal.shiny ? '#22d3ee' : '#0284c7';
  // Dorsal fin
  tri(ctx, [[-4, -16 + b], [-14, -22 + b], [-4, -4 + b]], skin);
  // Open Hawaiian shirt & shorts
  box(ctx, -12, -10 + b, 24, 18, '#facc15');
  r(ctx, -4, -9 + b, 8, 16, skin);
  box(ctx, -11, 8 + b, 22, 7, '#0f172a');
  // Sharkman head + jagged sawtooth nose
  box(ctx, -9, -22 + b, 18, 12, skin);
  if (!isBack) {
    tri(ctx, [[-2, -18 + b], [14, -17 + b], [-2, -14 + b]], skin);
    r(ctx, -6, -19 + b, 3, 2, '#fef08a');
    r(ctx, 1, -19 + b, 3, 2, '#fef08a');
    r(ctx, -5, -13 + b, 10, 3, '#f8fafc');
  }
}

function drawLucci(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.2) * 0.8;
  const suit = pal.shiny ? '#334155' : '#09090b';
  // Sleek CP9 tuxedo
  box(ctx, -10, -10 + b, 20, 25, suit);
  r(ctx, -3, -9 + b, 6, 12, '#f8fafc');
  // Hattori the white pigeon on shoulder!
  box(ctx, -16, -15 + b, 6, 6, '#f8fafc');
  r(ctx, -17, -14 + b, 2, 2, '#f97316');
  // Head + tall black top hat
  box(ctx, -7, -21 + b, 14, 11, '#eab676');
  box(ctx, -11, -24 + b, 22, 3, suit);
  box(ctx, -7, -36 + b, 14, 13, suit);
  r(ctx, -7, -26 + b, 14, 2, '#dc2626');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -2, -12 + b, 4, 3, '#09090b'); // goatee
  }
}

// ---- PlayStation & Xbox Legends (5) ----

function drawSweetTooth(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 0.9;
  const flame = Math.sin(t * 12) > 0 ? '#f97316' : '#facc15';
  // Flaming hair crest
  tri(ctx, [[-10, -22 + b], [-6, -36 + b], [0, -25 + b]], '#ef4444');
  tri(ctx, [[10, -22 + b], [6, -36 + b], [0, -25 + b]], flame);
  tri(ctx, [[-5, -24 + b], [0, -40 + b], [5, -24 + b]], flame);
  // Heavy black harness pants & bare torso
  box(ctx, -12, -10 + b, 24, 24, pal.shiny ? '#475569' : '#1e293b');
  r(ctx, -8, -8 + b, 16, 12, '#e2b49a');
  r(ctx, -10, -4 + b, 20, 3, '#09090b');
  // Bloodied machete
  r(ctx, 14, -18 + b, 4, 24, '#cbd5e1');
  r(ctx, 14, -18 + b, 4, 6, '#dc2626');
  // White clown mask
  box(ctx, -9, -23 + b, 18, 13, '#f8fafc');
  if (!isBack) {
    r(ctx, -6, -19 + b, 4, 4, '#0f172a');
    r(ctx, 2, -19 + b, 4, 4, '#0f172a');
    r(ctx, -2, -15 + b, 4, 3, '#ef4444'); // red nose
    r(ctx, -6, -12 + b, 12, 2, '#dc2626');
  }
}

function drawNefarious(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.5) * 1.1;
  const armor = pal.shiny ? '#a855f7' : '#6d28d9';
  // Thin mechanical limbs & purple chassis
  box(ctx, -9, -8 + b, 18, 22, armor);
  r(ctx, -3, -4 + b, 6, 6, '#4ade80');
  // Iconic elongated purple chrome skull head + emerald glowing brain dome
  box(ctx, -8, -28 + b, 16, 20, armor);
  box(ctx, -9, -31 + b, 18, 6, '#22c55e');
  r(ctx, -6, -30 + b, 12, 3, '#86efac');
  if (!isBack) {
    r(ctx, -6, -20 + b, 4, 3, '#4ade80');
    r(ctx, 2, -20 + b, 4, 3, '#4ade80');
    r(ctx, -4, -14 + b, 8, 3, '#0f172a');
  }
}

function drawClockwerk(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.2) * 0.9;
  const bronze = pal.shiny ? '#94a3b8' : '#475569';
  // Giant sweeping metallic owl wings
  tri(ctx, [[-10, -8 + b], [-24, -18 + b], [-20, 8 + b]], bronze);
  tri(ctx, [[10, -8 + b], [24, -18 + b], [20, 8 + b]], bronze);
  r(ctx, -20, -10 + b, 6, 2, '#f59e0b');
  r(ctx, 14, -10 + b, 6, 2, '#f59e0b');
  // Armored bronze torso
  box(ctx, -11, -12 + b, 22, 26, bronze);
  r(ctx, -6, -4 + b, 12, 12, '#1e293b');
  // Mechanical owl head & blazing amber eyes
  box(ctx, -9, -24 + b, 18, 12, '#334155');
  tri(ctx, [[-9, -24 + b], [-12, -31 + b], [-4, -24 + b]], '#f59e0b');
  tri(ctx, [[9, -24 + b], [12, -31 + b], [4, -24 + b]], '#f59e0b');
  if (!isBack) {
    r(ctx, -6, -20 + b, 4, 4, '#f59e0b');
    r(ctx, 2, -20 + b, 4, 4, '#f59e0b');
    tri(ctx, [[-2, -16 + b], [2, -16 + b], [0, -12 + b]], '#facc15');
  }
}

function drawFulgore(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 0.9;
  const steel = pal.shiny ? '#e2e8f0' : '#94a3b8';
  // Twin glowing plasma wrist blades
  r(ctx, -20, -4 + b, 8, 3, '#38bdf8');
  r(ctx, -22, 1 + b, 10, 3, '#38bdf8');
  r(ctx, 12, -4 + b, 8, 3, '#38bdf8');
  r(ctx, 12, 1 + b, 10, 3, '#38bdf8');
  // Heavy cybernetic torso + red core reactor
  box(ctx, -11, -10 + b, 22, 24, steel);
  r(ctx, -4, -5 + b, 8, 8, '#ef4444');
  // Knight-cyber helmet with twin hair plumes & glowing crimson visor
  box(ctx, -8, -24 + b, 16, 14, steel);
  r(ctx, -2, -32 + b, 4, 9, '#0f172a');
  if (!isBack) {
    r(ctx, -6, -18 + b, 12, 3, '#ef4444');
  }
}

function drawJackOfBlades(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 0.9;
  const cloak = pal.shiny ? '#dc2626' : '#991b1b';
  // Crimson hooded mantle & dark plate armor
  tri(ctx, [[-12, -12 + b], [12, -12 + b], [18, 16 + b], [-18, 16 + b]], cloak);
  box(ctx, -8, -8 + b, 16, 20, '#1e1b24');
  // Sword of Aeons gleaming beside hip
  r(ctx, 14, -22 + b, 4, 34, '#38bdf8');
  // Horned bone-white theater mask inside crimson hood
  box(ctx, -10, -26 + b, 20, 15, cloak);
  box(ctx, -7, -23 + b, 14, 11, '#f8fafc');
  tri(ctx, [[-6, -24 + b], [-11, -33 + b], [-2, -24 + b]], '#e2e8f0');
  tri(ctx, [[6, -24 + b], [11, -33 + b], [2, -24 + b]], '#e2e8f0');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 2, '#0f172a');
    r(ctx, 2, -19 + b, 3, 2, '#0f172a');
    r(ctx, -3, -15 + b, 6, 2, '#7f1d1d');
  }
}

// ---- The Matrix (2) ----

function drawAgentSmith(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.8) * 0.7;
  // Subtle Matrix green digital rain flecks behind suit
  r(ctx, -16, -22 + ((t * 20) % 24), 2, 6, '#4ade80');
  r(ctx, 15, -18 + ((t * 26) % 24), 2, 6, '#22c55e');
  // Crisp black Agent suit & tie
  box(ctx, -11, -10 + b, 22, 25, pal.shiny ? '#1e293b' : '#09090b');
  r(ctx, -3, -9 + b, 6, 14, '#f8fafc');
  r(ctx, -1, -8 + b, 2, 13, '#0f172a');
  // Head + slicked dark hair + iconic shades
  box(ctx, -7, -22 + b, 14, 12, '#f1c6a8');
  r(ctx, -8, -24 + b, 16, 4, '#09090b');
  if (!isBack) {
    r(ctx, -6, -18 + b, 12, 3, '#09090b');
    r(ctx, -4, -17 + b, 3, 1, '#4ade80');
    r(ctx, 1, -17 + b, 3, 1, '#4ade80');
  }
}

function drawTheTwins(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 1.1;
  const coat = pal.shiny ? '#f1f5f9' : '#cbd5e1';
  // Twin side-by-side phasing silhouettes
  for (const dx of [-8, 8]) {
    box(ctx, dx - 6, -8 + b, 12, 22, coat);
    box(ctx, dx - 5, -20 + b, 10, 11, '#f8fafc');
    // Pale dreadlocks
    r(ctx, dx - 6, -21 + b, 3, 12, '#e2e8f0');
    r(ctx, dx + 3, -21 + b, 3, 12, '#e2e8f0');
    if (!isBack) {
      r(ctx, dx - 4, -16 + b, 8, 2, '#0f172a');
    }
  }
}

// ---- Cyberpunk 2077 (3) ----

function drawPanam(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.9) * 0.8;
  // Long sniper rifle across back
  r(ctx, -18, -22 + b, 32, 3, '#334155');
  r(ctx, -20, -21 + b, 6, 4, '#b45309');
  // Aldecaldo leather jacket & jeans
  box(ctx, -10, -10 + b, 20, 16, pal.shiny ? '#d97706' : '#b45309');
  box(ctx, -9, 6 + b, 18, 9, '#1e3a8a');
  r(ctx, -8, -8 + b, 16, 4, '#92400e');
  // Dark hair + crimson nomad headscarf
  box(ctx, -8, -23 + b, 16, 13, '#1e1b24');
  box(ctx, -7, -20 + b, 14, 10, '#c68642');
  r(ctx, -8, -24 + b, 16, 3, '#dc2626');
  if (!isBack) {
    r(ctx, -5, -16 + b, 3, 2, '#0f172a');
    r(ctx, 2, -16 + b, 3, 2, '#0f172a');
  }
}

function drawJudy(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.1) * 0.9;
  const hair = pal.shiny ? '#38bdf8' : '#16a34a';
  // Tech overalls & dark tee
  box(ctx, -9, -9 + b, 18, 24, '#334155');
  r(ctx, -7, -9 + b, 14, 7, '#0f172a');
  r(ctx, -7, -3 + b, 14, 3, '#ec4899');
  // Asymmetrical teal/pink bob hair
  box(ctx, -8, -21 + b, 16, 12, '#f1c6a8');
  r(ctx, -9, -23 + b, 14, 5, hair);
  r(ctx, -10, -20 + b, 4, 10, '#ec4899');
  // BD wreath goggles
  r(ctx, -8, -24 + b, 16, 2, '#38bdf8');
  if (!isBack) {
    r(ctx, -5, -16 + b, 3, 2, '#0f172a');
    r(ctx, 2, -16 + b, 3, 2, '#0f172a');
  }
}

function drawJackie(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.7) * 0.8;
  // Twin golden pistols
  r(ctx, -17, -1 + b, 6, 4, '#facc15');
  r(ctx, 11, -1 + b, 6, 4, '#facc15');
  // Broad crimson/black Samurai jacket
  box(ctx, -12, -10 + b, 24, 24, pal.shiny ? '#b91c1c' : '#991b1b');
  r(ctx, -6, -9 + b, 12, 18, '#18181b');
  r(ctx, -12, -11 + b, 24, 3, '#facc15');
  // Tall slicked pompadour + goatee
  box(ctx, -8, -22 + b, 16, 12, '#d9a066');
  box(ctx, -8, -27 + b, 16, 6, '#18181b');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -3, -13 + b, 6, 2, '#18181b');
  }
}

// ---- Streets of Rage (1) ----

function drawMrX(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.3) * 0.7;
  const suit = pal.shiny ? '#9333ea' : '#7c3aed';
  // Classic Syndicate purple tuxedo & crimson tie
  box(ctx, -13, -10 + b, 26, 25, suit);
  r(ctx, -4, -9 + b, 8, 16, '#f8fafc');
  r(ctx, -1, -8 + b, 2, 12, '#ef4444');
  // Tommy gun barrel across chest
  r(ctx, -16, 2 + b, 32, 4, '#18181b');
  r(ctx, -4, 4 + b, 8, 6, '#334155');
  // Tall hair + wide Syndicate sunglasses
  box(ctx, -8, -22 + b, 16, 12, '#e8be9e');
  r(ctx, -9, -26 + b, 18, 5, '#09090b');
  if (!isBack) {
    r(ctx, -7, -18 + b, 14, 3, '#09090b');
    r(ctx, -4, -13 + b, 8, 2, '#f8fafc');
  }
}

export const BESPOKE_SPRITES_BATCH5: Record<string, BespokeSpriteDrawer> = {
  db_boss_beerus: drawBeerus,
  db_boss_golden_frieza: drawGoldenFrieza,
  db_boss_hit: drawHit,
  db_boss_jiren: drawJiren,
  db_boss_zamasu: drawZamasu,
  db_boss_omega_shenron: drawOmegaShenron,
  op_boss_blackbeard: drawBlackbeard,
  op_boss_bigmom: drawBigMom,
  op_boss_akainu: drawAkainu,
  op_boss_katakuri: drawKatakuri,
  op_boss_enel: drawEnel,
  op_boss_crocodile: drawCrocodile,
  op_boss_arlong: drawArlong,
  op_boss_lucci: drawLucci,
  ps_boss_sweet_tooth: drawSweetTooth,
  ps_boss_nefarious: drawNefarious,
  ps_boss_clockwerk: drawClockwerk,
  xb_boss_fulgore: drawFulgore,
  xb_boss_jack_blades: drawJackOfBlades,
  mx_boss_smith_mega: drawAgentSmith,
  mx_boss_twins: drawTheTwins,
  cp_boss_panam: drawPanam,
  cp_boss_judy: drawJudy,
  cp_boss_jackie: drawJackie,
  sg_boss_mrx: drawMrX,
};

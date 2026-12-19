/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack II (Batch 3: +25 Iconic Species)
 * Expands total hand-crafted bespoke coverage from 52 -> 77 flagship bosses across
 * Hazbin Hotel, Xbox, PlayStation, Hollow Knight, Hades, Jujutsu Kaisen, Demon Slayer,
 * Chainsaw Man, Bleach, JoJo, DOOM, Nintendo, One Piece, and South Park.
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

function drawAdam(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.2) * 1.4;
  const wing = Math.sin(t * 5.0) * 2.5;
  const gold = pal.shiny ? '#38bdf8' : '#facc15';
  // Angelic wings
  tri(ctx, [[-8, -10 + b], [-24, -24 + wing], [-20, 4 + wing]], '#f8fafc');
  tri(ctx, [[8, -10 + b], [24, -24 + wing], [20, 4 + wing]], '#f8fafc');
  // Exorcist robe
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [16, 16 + b], [-16, 16 + b]], '#e2e8f0');
  r(ctx, -3, -10 + b, 6, 24, gold);
  // Horned mask + floating halo
  box(ctx, -8, -26 + b, 16, 14, '#18181b');
  tri(ctx, [[-7, -26 + b], [-12, -36 + b], [-3, -26 + b]], gold);
  tri(ctx, [[7, -26 + b], [12, -36 + b], [3, -26 + b]], gold);
  r(ctx, -9, -36 + b, 18, 2, gold);
  if (!isBack) {
    r(ctx, -5, -21 + b, 4, 3, '#fef08a');
    r(ctx, 1, -21 + b, 4, 3, '#fef08a');
    r(ctx, -4, -15 + b, 8, 2, '#fef08a');
  }
  // Golden axe-guitar
  box(ctx, 12, -26 + b, 3, 38, gold);
  tri(ctx, [[13, -30 + b], [8, -20 + b], [18, -20 + b]], '#fde047');
}

function drawVox(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 1.1;
  const cyan = pal.shiny ? '#f43f5e' : '#22d3ee';
  // Pinstripe suit
  box(ctx, -9, -8 + b, 18, 22, '#1e3a8a');
  r(ctx, -2, -8 + b, 4, 20, '#ef4444');
  // Antennae
  r(ctx, -6, -34 + b, 2, 10, '#94a3b8');
  r(ctx, 4, -34 + b, 2, 10, '#94a3b8');
  r(ctx, -10, -35 + b, 5, 2, cyan);
  r(ctx, 5, -35 + b, 5, 2, cyan);
  // Flat-screen TV head
  box(ctx, -12, -25 + b, 24, 17, '#0f172a');
  r(ctx, -10, -23 + b, 20, 13, isBack ? '#1e293b' : cyan);
  if (!isBack) {
    r(ctx, -7, -20 + b, 5, 3, '#ef4444');
    r(ctx, 2, -20 + b, 5, 3, '#0f172a');
    r(ctx, 3, -19 + b, 3, 1, '#ef4444');
    r(ctx, -6, -13 + b, 12, 2, '#0f172a');
  }
}

function drawTartarus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 1.0;
  const fur = pal.shiny ? '#e2e8f0' : '#f1f5f9';
  box(ctx, -13, -14 + b, 26, 26, fur);
  box(ctx, -11, -10 + b, 22, 14, '#7f1d1d');
  r(ctx, -7, -28 + b, 14, 14, '#64748b');
  // White mohawk crest
  r(ctx, -3, -34 + b, 6, 8, fur);
  if (!isBack) {
    r(ctx, -4, -23 + b, 3, 2, '#facc15');
    r(ctx, 2, -23 + b, 3, 2, '#facc15');
    r(ctx, -3, -18 + b, 6, 2, '#0f172a');
  }
  // Fist of Rukt gravity hammer
  box(ctx, 13, -24 + b, 3, 38, '#334155');
  box(ctx, 9, -30 + b, 11, 10, '#475569');
  r(ctx, 10, -29 + b, 9, 2, '#38bdf8');
}

function drawAtriox(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.0;
  const armor = pal.shiny ? '#facc15' : '#991b1b';
  box(ctx, -12, -14 + b, 24, 26, '#27272a');
  box(ctx, -13, -14 + b, 9, 10, armor); // Banished red shoulder plate
  box(ctx, -7, -28 + b, 14, 14, '#52525b');
  r(ctx, -5, -18 + b, 10, 4, '#f8fafc'); // White braids/beard
  if (!isBack) {
    r(ctx, -4, -23 + b, 3, 2, '#f97316');
    r(ctx, 2, -23 + b, 3, 2, '#f97316');
  }
  // Chainbreaker mace
  box(ctx, 12, -26 + b, 3, 40, '#18181b');
  box(ctx, 8, -32 + b, 11, 11, armor);
  r(ctx, 10, -29 + b, 7, 2, '#fef08a');
}

function drawRaam(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.3) * 1.0;
  const glow = pal.shiny ? '#38bdf8' : '#ef4444';
  // Swirling Kryll aura specks
  r(ctx, -18 + Math.sin(t * 5) * 3, -16, 4, 2, '#0f172a');
  r(ctx, 15 + Math.cos(t * 5) * 3, -24, 4, 2, '#0f172a');
  // Locust General heavy armor
  box(ctx, -12, -14 + b, 24, 28, '#1e293b');
  r(ctx, -8, -8 + b, 16, 3, glow);
  box(ctx, -8, -28 + b, 16, 14, '#334155');
  if (!isBack) {
    r(ctx, -5, -23 + b, 4, 2, glow);
    r(ctx, 1, -23 + b, 4, 2, glow);
  }
  // Jagged bayonet blade
  box(ctx, 12, -20 + b, 4, 34, '#64748b');
}

function drawZeus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.2;
  const bolt = pal.shiny ? '#38bdf8' : '#fde047';
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [16, 16 + b], [-16, 16 + b]], '#f8fafc');
  box(ctx, -9, -12 + b, 18, 16, '#e2e8f0');
  box(ctx, -10, -14 + b, 6, 6, '#f59e0b');
  box(ctx, 4, -14 + b, 6, 6, '#f59e0b');
  box(ctx, -7, -26 + b, 14, 14, '#f1c29b');
  r(ctx, -8, -28 + b, 16, 4, '#f8fafc'); // White hair
  r(ctx, -7, -17 + b, 14, 7, '#f8fafc'); // Flowing beard
  if (!isBack) {
    r(ctx, -4, -22 + b, 3, 2, bolt);
    r(ctx, 2, -22 + b, 3, 2, bolt);
  }
  // Lightning bolt staff
  tri(ctx, [[12, -32 + b], [18, -22 + b], [13, -18 + b], [17, -6 + b], [10, -16 + b]], bolt);
}

function drawGascoigne(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.2) * 1.0;
  const coat = pal.shiny ? '#7f1d1d' : '#18181b';
  tri(ctx, [[-10, -12 + b], [10, -12 + b], [15, 16 + b], [-15, 16 + b]], coat);
  // Tricorne hunter hat
  r(ctx, -14, -26 + b, 28, 4, '#0f172a');
  box(ctx, -7, -33 + b, 14, 8, '#1e293b');
  // Bandaged face
  box(ctx, -6, -22 + b, 12, 10, '#cbd5e1');
  if (!isBack) {
    r(ctx, -6, -20 + b, 12, 3, '#f8fafc'); // Eyewrap bandage
    r(ctx, -3, -16 + b, 6, 2, '#334155');
  }
  // Hunter Axe
  box(ctx, 11, -24 + b, 3, 38, '#52525b');
  tri(ctx, [[14, -28 + b], [22, -22 + b], [14, -14 + b]], '#94a3b8');
}

function drawRadiance(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, _isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.0) * 2.4;
  const glow = pal.shiny ? '#38bdf8' : '#fef08a';
  // Radiant halo crown spikes
  for (let i = 0; i < 6; i += 1) {
    const a = -Math.PI + (i / 5) * Math.PI;
    tri(
      ctx,
      [
        [Math.cos(a) * 10, -12 + b + Math.sin(a) * 10],
        [Math.cos(a) * 24, -12 + b + Math.sin(a) * 24],
        [Math.cos(a + 0.25) * 10, -12 + b + Math.sin(a + 0.25) * 10],
      ],
      glow,
    );
  }
  // Moth wings
  tri(ctx, [[-6, -8 + b], [-22, -2 + b], [-14, 16 + b]], '#f8fafc');
  tri(ctx, [[6, -8 + b], [22, -2 + b], [14, 16 + b]], '#f8fafc');
  box(ctx, -7, -18 + b, 14, 24, '#ffffff');
  r(ctx, -4, -10 + b, 3, 3, '#f59e0b');
  r(ctx, 1, -10 + b, 3, 3, '#f59e0b');
}

function drawGrimm(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.6) * 1.5;
  const red = pal.shiny ? '#38bdf8' : '#dc2626';
  // Bat-cloak silhouette
  tri(ctx, [[-10, -14 + b], [10, -14 + b], [20, 14 + b], [8, 8 + b], [0, 16 + b], [-8, 8 + b], [-20, 14 + b]], '#18181b');
  r(ctx, -6, -12 + b, 12, 18, red);
  // Horned troupe mask
  box(ctx, -7, -26 + b, 14, 13, '#f8fafc');
  tri(ctx, [[-7, -26 + b], [-12, -37 + b], [-2, -26 + b]], '#0f172a');
  tri(ctx, [[7, -26 + b], [12, -37 + b], [2, -26 + b]], '#0f172a');
  if (!isBack) {
    r(ctx, -4, -21 + b, 3, 4, red);
    r(ctx, 1, -21 + b, 3, 4, red);
  }
}

function drawChronos(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.5) * 1.5;
  const gold = pal.shiny ? '#22d3ee' : '#f59e0b';
  // Rotating clock halo behind head
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -18 + b, 17, 0, Math.PI * 2);
  ctx.stroke();
  r(ctx, -1, -34 + b, 2, 16, gold);
  // Titan robes
  tri(ctx, [[-10, -12 + b], [10, -12 + b], [15, 16 + b], [-15, 16 + b]], '#18181b');
  r(ctx, -4, -12 + b, 8, 26, gold);
  box(ctx, -7, -26 + b, 14, 13, '#cbd5e1');
  if (!isBack) {
    r(ctx, -5, -21 + b, 4, 2, gold);
    r(ctx, 1, -21 + b, 4, 2, gold);
    r(ctx, -6, -15 + b, 12, 8, '#94a3b8'); // Long Titan beard
  }
  // Golden scythe
  box(ctx, 13, -30 + b, 2, 44, gold);
  tri(ctx, [[13, -30 + b], [-4, -36 + b], [4, -26 + b]], '#fef08a');
}

function drawMahito(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.4) * 1.1;
  const hair = pal.shiny ? '#f472b6' : '#93c5fd';
  box(ctx, -8, -10 + b, 16, 22, '#0f172a');
  // Messy stitch-punk hair
  tri(ctx, [[-10, -24 + b], [-4, -34 + b], [2, -29 + b], [9, -33 + b], [11, -18 + b]], hair);
  box(ctx, -7, -22 + b, 14, 12, '#fde0b5');
  if (!isBack) {
    // Facial stitches
    r(ctx, -6, -16 + b, 12, 1, '#1e293b');
    r(ctx, -2, -22 + b, 1, 10, '#1e293b');
    r(ctx, -5, -19 + b, 3, 2, '#0f172a');
    r(ctx, 2, -19 + b, 3, 2, '#0f172a');
  }
}

function drawJogo(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.1) * 1.0;
  const lava = pal.shiny ? '#38bdf8' : '#f97316';
  // Volcano cape
  box(ctx, -10, -8 + b, 20, 22, '#44403c');
  // Volcano crater head
  box(ctx, -9, -25 + b, 18, 17, '#57534e');
  r(ctx, -7, -28 + b, 14, 4, '#292524');
  // Glowing lava plume
  r(ctx, -5, -33 + b, 10, 5, lava);
  r(ctx, -2, -36 + b, 4, 3, '#fef08a');
  if (!isBack) {
    // Cyclops eye
    box(ctx, -4, -19 + b, 8, 7, '#0f172a');
    r(ctx, -2, -17 + b, 4, 3, '#facc15');
    r(ctx, -5, -10 + b, 10, 2, '#0f172a'); // Blackened teeth
  }
}

function drawKokushibo(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.0) * 1.0;
  const moon = pal.shiny ? '#38bdf8' : '#c084fc';
  // Purple/black kimono haori
  box(ctx, -10, -10 + b, 20, 24, '#581c87');
  r(ctx, -3, -10 + b, 6, 24, '#18181b');
  // Spiked ponytail
  tri(ctx, [[-11, -24 + b], [-5, -36 + b], [4, -34 + b], [12, -22 + b]], '#0f172a');
  box(ctx, -7, -24 + b, 14, 13, '#e2e8f0');
  if (!isBack) {
    // Signature 6 eyes
    r(ctx, -5, -21 + b, 2, 1, '#facc15'); r(ctx, 3, -21 + b, 2, 1, '#facc15');
    r(ctx, -5, -18 + b, 3, 2, '#ef4444'); r(ctx, 2, -18 + b, 3, 2, '#ef4444');
    r(ctx, -5, -15 + b, 2, 1, '#facc15'); r(ctx, 3, -15 + b, 2, 1, '#facc15');
  }
  // Flesh katana with eyes
  box(ctx, 12, -30 + b, 3, 44, moon);
  r(ctx, 13, -16 + b, 1, 2, '#facc15');
}

function drawAkaza(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.0) * 1.1;
  const hair = pal.shiny ? '#38bdf8' : '#ec4899';
  // Cropped pink-striped haori
  box(ctx, -9, -10 + b, 18, 12, '#be123c');
  box(ctx, -9, 2 + b, 18, 12, '#f8fafc');
  // Spiky magenta hair
  tri(ctx, [[-10, -22 + b], [-4, -34 + b], [3, -31 + b], [10, -22 + b]], hair);
  box(ctx, -7, -23 + b, 14, 12, '#e2e8f0');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 2, '#facc15');
    r(ctx, 2, -19 + b, 3, 2, '#facc15');
    // Blue demon tattoo stripes
    r(ctx, -6, -16 + b, 12, 1, '#1d4ed8');
    r(ctx, -4, -14 + b, 8, 1, '#1d4ed8');
  }
}

function drawMakima(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.5) * 0.9;
  const hair = pal.shiny ? '#facc15' : '#e11d48';
  // Public Safety suit
  box(ctx, -8, -8 + b, 16, 22, '#f8fafc');
  r(ctx, -2, -8 + b, 4, 18, '#0f172a'); // Black tie
  // Long braided hair
  box(ctx, -9, -26 + b, 18, 18, hair);
  r(ctx, -2, -10 + b, 4, 22, hair);
  if (!isBack) {
    box(ctx, -6, -22 + b, 12, 10, '#fde0b5');
    // Concentric golden control eyes
    r(ctx, -4, -18 + b, 3, 3, '#facc15');
    r(ctx, -3, -17 + b, 1, 1, '#991b1b');
    r(ctx, 1, -18 + b, 3, 3, '#facc15');
    r(ctx, 2, -17 + b, 1, 1, '#991b1b');
  }
}

function drawKatanaMan(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.7) * 1.0;
  const blade = pal.shiny ? '#facc15' : '#cbd5e1';
  // Trenchcoat
  box(ctx, -9, -10 + b, 18, 24, '#18181b');
  r(ctx, -3, -10 + b, 6, 18, '#3f3f46');
  // Visor cap + forehead katana
  box(ctx, -8, -24 + b, 16, 12, '#0f172a');
  r(ctx, -11, -24 + b, 22, 3, '#27272a');
  tri(ctx, [[-1, -25 + b], [1, -40 + b], [3, -25 + b]], blade);
  if (!isBack) {
    r(ctx, -5, -17 + b, 10, 3, '#94a3b8'); // Teeth grill
  }
  // Dual arm katanas
  box(ctx, -13, -18 + b, 2, 28, blade);
  box(ctx, 11, -18 + b, 2, 28, blade);
}

function drawYhwach(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.0;
  const trim = pal.shiny ? '#38bdf8' : '#ef4444';
  // Flowing Quincy Emperor mantle
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [16, 16 + b], [-16, 16 + b]], '#09090b');
  r(ctx, -4, -10 + b, 8, 24, '#f8fafc');
  r(ctx, -1, -10 + b, 2, 24, trim);
  // Long black hair
  box(ctx, -9, -26 + b, 18, 16, '#0f172a');
  if (!isBack) {
    box(ctx, -6, -22 + b, 12, 10, '#fde0b5');
    // Almighty multi-pupil eyes
    r(ctx, -5, -19 + b, 4, 2, '#ef4444');
    r(ctx, 1, -19 + b, 4, 2, '#ef4444');
    r(ctx, -5, -15 + b, 10, 3, '#0f172a'); // Iconic mustache
  }
}

function drawKira(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.0) * 1.0;
  const suit = pal.shiny ? '#0f172a' : '#7e22ce';
  // Tailored purple suit
  box(ctx, -9, -10 + b, 18, 24, suit);
  r(ctx, -2, -10 + b, 4, 18, '#facc15'); // Killer Queen skull tie
  // Combed blonde hair
  box(ctx, -7, -26 + b, 14, 13, '#facc15');
  if (!isBack) {
    box(ctx, -6, -22 + b, 12, 10, '#fde0b5');
    r(ctx, -4, -18 + b, 3, 2, '#334155');
    r(ctx, 1, -18 + b, 3, 2, '#334155');
  }
  // Tiny Sheer Heart Attack tank beside him
  box(ctx, 10, 6 + b, 8, 7, '#27272a');
  r(ctx, 12, 8 + b, 4, 2, '#facc15');
}

function drawMarauder(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.3) * 1.0;
  const axe = pal.shiny ? '#38bdf8' : '#ef4444';
  box(ctx, -10, -12 + b, 20, 24, '#3f3f46');
  // Horned Night Sentinel helmet
  box(ctx, -8, -26 + b, 16, 14, '#52525b');
  tri(ctx, [[-8, -24 + b], [-15, -34 + b], [-5, -20 + b]], '#d6d3d1');
  tri(ctx, [[8, -24 + b], [15, -34 + b], [5, -20 + b]], '#d6d3d1');
  if (!isBack) {
    r(ctx, -5, -21 + b, 4, 2, '#ef4444');
    r(ctx, 1, -21 + b, 4, 2, '#ef4444');
    r(ctx, -4, -16 + b, 8, 2, '#f97316');
  }
  // Argent Energy Battle Axe
  box(ctx, 12, -26 + b, 3, 40, '#27272a');
  tri(ctx, [[15, -28 + b], [23, -20 + b], [15, -10 + b]], axe);
  tri(ctx, [[12, -28 + b], [6, -20 + b], [12, -10 + b]], axe);
}

function drawIconOfSin(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 1.2;
  const sigil = pal.shiny ? '#38bdf8' : '#ef4444';
  // Towering cyber-titan torso
  box(ctx, -13, -14 + b, 26, 28, '#292524');
  r(ctx, -9, -10 + b, 18, 4, sigil);
  // Iconic ram-horned goat skull
  box(ctx, -9, -27 + b, 18, 15, '#e7e5e4');
  tri(ctx, [[-9, -25 + b], [-22, -32 + b], [-14, -14 + b]], '#78716c');
  tri(ctx, [[9, -25 + b], [22, -32 + b], [14, -14 + b]], '#78716c');
  if (!isBack) {
    r(ctx, -2, -25 + b, 4, 4, sigil); // Forehead argent core
    r(ctx, -6, -19 + b, 4, 3, '#0f172a');
    r(ctx, 2, -19 + b, 4, 3, '#0f172a');
  }
}

function drawDedede(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 1.0;
  const robe = pal.shiny ? '#7e22ce' : '#dc2626';
  // Royal cape & white fur trim
  box(ctx, -11, -10 + b, 22, 24, robe);
  r(ctx, -11, -10 + b, 22, 4, '#f8fafc');
  r(ctx, -3, -10 + b, 6, 24, '#facc15');
  // Blue penguin head + golden crown beanie
  box(ctx, -8, -24 + b, 16, 14, '#2563eb');
  box(ctx, -8, -32 + b, 16, 8, robe);
  r(ctx, -8, -25 + b, 16, 2, '#f8fafc');
  r(ctx, -2, -36 + b, 4, 4, '#facc15');
  if (!isBack) {
    r(ctx, -5, -16 + b, 10, 4, '#f59e0b'); // Beak
    r(ctx, -4, -21 + b, 2, 3, '#0f172a');
    r(ctx, 2, -21 + b, 2, 3, '#0f172a');
  }
  // Wooden mallet
  box(ctx, 12, -24 + b, 3, 34, '#92400e');
  box(ctx, 7, -30 + b, 13, 10, '#78350f');
  r(ctx, 10, -27 + b, 7, 4, '#facc15');
}

function drawKRool(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.0;
  const skin = pal.shiny ? '#38bdf8' : '#16a34a';
  // Red royal cape & golden belly plate
  tri(ctx, [[-12, -12 + b], [12, -12 + b], [16, 16 + b], [-16, 16 + b]], '#991b1b');
  box(ctx, -10, -10 + b, 20, 22, skin);
  box(ctx, -6, -6 + b, 12, 16, '#facc15');
  // Crooked golden crown
  box(ctx, -7, -26 + b, 14, 14, skin);
  r(ctx, -7, -31 + b, 14, 5, '#facc15');
  r(ctx, -6, -34 + b, 3, 3, '#facc15');
  r(ctx, 3, -34 + b, 3, 3, '#facc15');
  if (!isBack) {
    r(ctx, -4, -21 + b, 3, 3, '#ef4444'); // Wild bloodshot eye
    r(ctx, 2, -21 + b, 3, 2, '#fef08a');
    r(ctx, -5, -15 + b, 10, 3, '#f8fafc');
  }
}

function drawBuggy(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.0) * 1.2;
  const nose = pal.shiny ? '#38bdf8' : '#ef4444';
  // Pirate captain coat + floating Bara Bara hands
  box(ctx, -10, -10 + b, 20, 22, '#991b1b');
  box(ctx, -18, -6 - b * 2, 5, 6, '#fde0b5'); // Detached hand L
  box(ctx, 13, -12 + b * 2, 5, 6, '#fde0b5'); // Detached hand R
  // Tricorne Jolly Roger hat
  r(ctx, -15, -26 + b, 30, 5, '#0f172a');
  box(ctx, -8, -32 + b, 16, 7, '#1e293b');
  r(ctx, -3, -30 + b, 6, 3, '#f8fafc');
  // Blue pigtails & red clown nose
  r(ctx, -10, -22 + b, 4, 10, '#38bdf8');
  r(ctx, 6, -22 + b, 4, 10, '#38bdf8');
  box(ctx, -6, -22 + b, 12, 11, '#fde0b5');
  if (!isBack) {
    r(ctx, -2, -18 + b, 4, 4, nose); // Iconic red nose!
    r(ctx, -5, -13 + b, 10, 2, '#0f172a');
  }
}

function drawManBearPig(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.0;
  const fur = pal.shiny ? '#f59e0b' : '#44403c';
  // Hulking flat paper-cutout beast
  box(ctx, -13, -14 + b, 26, 26, fur);
  r(ctx, -13, -14 + b, 10, 6, '#f472b6'); // Pig arm accent
  box(ctx, -9, -27 + b, 18, 14, fur);
  r(ctx, -10, -32 + b, 5, 6, fur); // Bear ear
  r(ctx, 5, -32 + b, 5, 6, '#f472b6'); // Pig ear
  if (!isBack) {
    r(ctx, -5, -22 + b, 3, 3, '#ef4444');
    r(ctx, 2, -22 + b, 3, 3, '#ef4444');
    box(ctx, -5, -18 + b, 10, 5, '#f9a8d4'); // Pig snout
    r(ctx, -3, -16 + b, 2, 2, '#0f172a');
    r(ctx, 1, -16 + b, 2, 2, '#0f172a');
  }
}

function drawProfessorChaos(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.0;
  const foil = pal.shiny ? '#fde047' : '#cbd5e1';
  const cape = pal.shiny ? '#38bdf8' : '#16a34a';
  // Green villain cape
  tri(ctx, [[-11, -8 + b], [11, -8 + b], [16, 16 + b], [-16, 16 + b]], cape);
  // Tinfoil armor torso + spiky gauntlets
  box(ctx, -9, -10 + b, 18, 18, foil);
  box(ctx, -15, -6 + b, 6, 8, foil);
  box(ctx, 9, -6 + b, 6, 8, foil);
  // Iconic square tinfoil helmet
  box(ctx, -9, -26 + b, 18, 16, foil);
  r(ctx, -7, -23 + b, 14, 2, '#94a3b8');
  if (!isBack) {
    r(ctx, -6, -18 + b, 12, 4, '#0f172a'); // Visor slit
    r(ctx, -4, -17 + b, 3, 2, '#fde047');
    r(ctx, 1, -17 + b, 3, 2, '#fde047');
  }
}

export const BESPOKE_SPRITES_EXPANSION: Record<string, BespokeSpriteDrawer> = {
  // Hazbin Hotel (2)
  hh_boss_adam: drawAdam,
  hh_boss_vox: drawVox,
  // Xbox Classics (3)
  xb_boss_tartarus: drawTartarus,
  xb_boss_atriox: drawAtriox,
  xb_boss_raam: drawRaam,
  // PlayStation Classics (2)
  ps_boss_zeus: drawZeus,
  ps_boss_gascoigne: drawGascoigne,
  // Hollow Knight (2)
  hk_boss_radiance: drawRadiance,
  hk_boss_grimm: drawGrimm,
  // Hades (1)
  hd_boss_chronos: drawChronos,
  // Jujutsu Kaisen (2)
  jjk_boss_mahito: drawMahito,
  jjk_boss_jogo: drawJogo,
  // Demon Slayer (2)
  kny_boss_kokushibo: drawKokushibo,
  kny_boss_akaza: drawAkaza,
  // Chainsaw Man (2)
  csm_boss_makima: drawMakima,
  csm_boss_katana: drawKatanaMan,
  // Bleach (1)
  bl_boss_yhwach: drawYhwach,
  // JoJo's Bizarre Adventure (1)
  jojo_boss_kira: drawKira,
  // DOOM (2)
  dm_boss_marauder: drawMarauder,
  dm_boss_icon_of_sin: drawIconOfSin,
  // Nintendo Classics (2)
  nin_boss_dedede: drawDedede,
  nin_boss_krool: drawKRool,
  // One Piece (1)
  op_boss_buggy: drawBuggy,
  // South Park (2)
  manbearpig: drawManBearPig,
  professor_chaos_boss: drawProfessorChaos,
};

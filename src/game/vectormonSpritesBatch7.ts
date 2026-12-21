/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack VI (Batch 7: +5 Species)
 * Upgrades 5 previously-procedural species to fully bespoke drawers:
 * Kashimo (Jujutsu Kaisen), Neff (Altered Beast), White Defender (Silksong),
 * Weather Report (JoJo Part 6), and Dorio (Cyberpunk Edgerunners).
 * Each design preserves the 68x66 bounding box, bottom-center (0,26) anchor,
 * and 1x-silhouette readability invariants shared with all bespoke sprites.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  if (c.length < 6) return [120, 120, 120];
  return [
    parseInt(c.slice(0, 2), 16) || 0,
    parseInt(c.slice(2, 4), 16) || 0,
    parseInt(c.slice(4, 6), 16) || 0,
  ];
}

function adj(hex: string, f: number, add = 0): string {
  const [r, g, b] = parseHex(hex);
  return `#${clampByte(r * f + add).toString(16).padStart(2, '0')}${clampByte(g * f + add).toString(16).padStart(2, '0')}${clampByte(b * f + add).toString(16).padStart(2, '0')}`;
}

function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return `#${clampByte(ar + (br - ar) * t).toString(16).padStart(2, '0')}${clampByte(ag + (bg - ag) * t).toString(16).padStart(2, '0')}${clampByte(ab + (bb - ab) * t).toString(16).padStart(2, '0')}`;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Integer-snapped voxel block with crisp dark outline + top-left lit rim. */
function vbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  outline = '#0d111b',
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
  if (iw >= 3 && ih >= 3) {
    ctx.fillStyle = adj(base, 1.28, 12);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillRect(ix, iy, 1, ih);
    ctx.fillStyle = adj(base, 0.66);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

function poly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  outline = '#0d111b',
  lineW = 1.5,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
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

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function groundShadow(
  ctx: CanvasRenderingContext2D,
  rx = 22,
  ry = 6.5,
  y = 26,
  tint?: string,
): void {
  ell(ctx, 0, y, rx, ry, 'rgba(7,10,19,0.36)');
  ell(ctx, 0, y + 1, rx * 0.7, ry * 0.6, 'rgba(7,10,19,0.22)');
  if (tint) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ell(ctx, 0, y - 1, rx * 0.82, ry * 0.55, tint);
    ctx.restore();
  }
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 0.22,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- Jujutsu Kaisen ----

/** Thunder God sorcerer: jagged lightning hair, hollow dark eyes, scarred chest, flanking cyan arcs. */
function drawKashimo(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const skin = pal.shiny ? '#fef08a' : '#e7d7c9';
  const hair = pal.shiny ? '#a5f3fc' : '#f1f5f9';
  const volt = pal.shiny ? '#fef08a' : '#22d3ee';
  const robe = pal.shiny ? '#0e7490' : '#1e293b';
  const crackle = Math.sin(t * 14) > 0;

  groundShadow(ctx, 21, 6, 26, volt);
  glow(ctx, 0, -8, 34, volt, 0.18);

  // Lightning arcs flanking the body (phase-flipped zigzags)
  const boltPhase = Math.floor(t * 6) % 2;
  const boltPts: [number, number][] = boltPhase
    ? [[-26, -18], [-19, -12], [-24, -6], [-16, 2], [-21, 9]]
    : [[-25, -14], [-18, -8], [-23, 0], [-15, 7], [-20, 13]];
  poly(ctx, boltPts, volt, '', 2.2);
  poly(
    ctx,
    boltPts.map(([x, y]) => [-x, y] as [number, number]),
    volt,
    '',
    2.2,
  );
  if (crackle) {
    poly(ctx, [[16, -24], [12, -17], [17, -13], [12, -6]], '#a5f3fc', '', 1.6);
    poly(ctx, [[-13, -26], [-17, -19], [-12, -15]], '#a5f3fc', '', 1.6);
  }

  // Loose haori robe hanging off shoulders
  poly(ctx, [[-17, -8], [-20, 18], [-12, 15], [-13, -6]], robe);
  poly(ctx, [[17, -8], [20, 18], [12, 15], [13, -6]], robe);
  px(ctx, -20, 14, 8, 4, adj(robe, 1.3));
  px(ctx, 12, 14, 8, 4, adj(robe, 1.3));

  // Lean wiry legs (black cropped pants + bare ankles)
  vbox(ctx, -9, 10, 7, 10, '#111827');
  vbox(ctx, 2, 10, 7, 10, '#111827');
  vbox(ctx, -8, 20, 5, 5, skin);
  vbox(ctx, 3, 20, 5, 5, skin);
  px(ctx, -10, 24, 8, 2, '#0f172a');
  px(ctx, 2, 24, 8, 2, '#0f172a');

  // Bare muscular torso with chest scar
  vbox(ctx, -11, -10, 22, 21, skin);
  px(ctx, -9, -8, 18, 2, adj(skin, 0.85));
  px(ctx, -2, -4, 1, 12, adj(skin, 0.72));
  poly(ctx, [[-8, 0], [-4, 4], [-8, 8], [-3, 10]], '#b45309', '', 1.4);
  // Rope belt with gold knot
  vbox(ctx, -11, 8, 22, 4, '#7c2d12');
  px(ctx, -2, 8, 4, 4, '#fbbf24');

  // Arms with crackling fists
  vbox(ctx, -18, -8, 7, 12, skin);
  vbox(ctx, 11, -8, 7, 12, skin);
  vbox(ctx, -17, 4, 6, 7, skin);
  vbox(ctx, 11, 4, 6, 7, skin);
  px(ctx, -17, 9, 6, 3, adj(skin, 0.8));
  px(ctx, 11, 9, 6, 3, adj(skin, 0.8));
  if (crackle) {
    // Softened crackle: thin flickering streaks instead of geometric triangles
    px(ctx, -19, 5, 1, 4, '#a5f3fc');
    px(ctx, -17, 8, 1, 4, volt);
    px(ctx, -20, 11, 2, 2, '#a5f3fc');
    px(ctx, 18, 5, 1, 4, '#a5f3fc');
    px(ctx, 16, 8, 1, 4, volt);
    px(ctx, 18, 11, 2, 2, '#a5f3fc');
    px(ctx, -16, 13, 3, 1, '#a5f3fc');
    px(ctx, 13, 13, 3, 1, '#a5f3fc');
  }

  // Head: jagged lightning hair + hollow dark eyes
  vbox(ctx, -9, -26, 18, 16, skin);
  poly(
    ctx,
    [
      [-10, -24],
      [-13, -34],
      [-7, -28],
      [-4, -37],
      [0, -29],
      [4, -36],
      [7, -28],
      [12, -33],
      [10, -24],
    ],
    hair,
  );
  px(ctx, -8, -25, 16, 2, adj(hair, 0.85));
  if (!isBack) {
    vbox(ctx, -7, -20, 6, 4, '#111827', '');
    vbox(ctx, 1, -20, 6, 4, '#111827', '');
    px(ctx, -5, -19, 3, 2, volt);
    px(ctx, 2, -19, 3, 2, volt);
    px(ctx, -5, -19, 1, 1, '#fff');
    px(ctx, 2, -19, 1, 1, '#fff');
    px(ctx, -4, -14, 8, 2, '#0f172a');
    px(ctx, -3, -14, 2, 1, '#fff');
    px(ctx, 1, -14, 2, 1, '#fff');
  } else {
    px(ctx, -7, -24, 14, 8, hair);
  }
}

// ---- Sega Genesis ----

/** Altered Beast werewolf: hunched digitigrade body, spiked pauldron, green furnace eyes, soul-fire. */
function drawNeff(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const fur = pal.shiny ? '#c4b5fd' : '#4b5563';
  const furDark = pal.shiny ? '#8b5cf6' : '#374151';
  const belly = pal.shiny ? '#ede9fe' : '#9ca3af';
  const steel = pal.shiny ? '#a5b4fc' : '#6b7280';
  const aura = pal.shiny ? '#22d3ee' : '#4ade80';
  const snarl = Math.sin(t * 9) > 0;
  const breathe = Math.sin(t * 3.2) * 1.2;

  groundShadow(ctx, 25, 7, 26, aura);
  glow(ctx, 0, -6, 32, '#a855f7', 0.15);

  // Digitigrade hind leg + clawed paw
  vbox(ctx, 4, 6 + breathe, 9, 12, furDark);
  vbox(ctx, 6, 16, 7, 7, furDark);
  px(ctx, 4, 23, 11, 3, '#1f2937');
  px(ctx, 4, 23, 2, 3, '#e5e7eb');
  px(ctx, 8, 23, 2, 3, '#e5e7eb');
  px(ctx, 12, 23, 2, 3, '#e5e7eb');

  // Hunched torso sloping from tall shoulders to hips
  poly(
    ctx,
    [
      [-16, -14 + breathe],
      [-4, -18 + breathe],
      [10, -12 + breathe],
      [13, 4],
      [6, 12],
      [-10, 10],
      [-16, -2],
    ],
    fur,
  );
  if (!isBack) {
    ell(ctx, -7, 0 + breathe, 6, 9, belly);
    px(ctx, -10, -4 + breathe, 6, 1, adj(belly, 0.8));
    px(ctx, -10, 0 + breathe, 6, 1, adj(belly, 0.8));
    px(ctx, -10, 4 + breathe, 6, 1, adj(belly, 0.8));
  }

  // Spiked steel pauldron
  vbox(ctx, -18, -16 + breathe, 12, 7, steel);
  poly(ctx, [[-16, -16 + breathe], [-14, -23 + breathe], [-11, -16 + breathe]], '#e5e7eb');
  poly(ctx, [[-11, -16 + breathe], [-9, -21 + breathe], [-7, -16 + breathe]], '#e5e7eb');

  // Clawed forearm reaching forward
  vbox(ctx, -22, -4 + breathe, 8, 6, fur);
  vbox(ctx, -25, 1 + breathe, 7, 10, furDark);
  px(ctx, -26, 10 + breathe, 9, 3, '#1f2937');
  px(ctx, -26, 12 + breathe, 2, 4, '#e5e7eb');
  px(ctx, -22, 12 + breathe, 2, 4, '#e5e7eb');
  px(ctx, -18, 12 + breathe, 2, 4, '#e5e7eb');

  // Wolf head: long snout, swept ears, glowing eyes
  vbox(ctx, -14, -28 + breathe, 16, 13, fur);
  vbox(ctx, -22, -24 + breathe, 12, 8, furDark);
  vbox(ctx, -24, -20 + breathe, 5, 5, '#1f2937');
  poly(ctx, [[-2, -28 + breathe], [2, -36 + breathe], [5, -27 + breathe]], fur);
  poly(ctx, [[-8, -28 + breathe], [-6, -35 + breathe], [-2, -28 + breathe]], furDark);
  px(ctx, 0, -33 + breathe, 2, 4, '#f9a8d4');
  if (!isBack) {
    px(ctx, -12, -25 + breathe, 4, 2, aura);
    px(ctx, -11, -25 + breathe, 2, 1, '#fff');
    if (snarl) {
      vbox(ctx, -22, -16 + breathe, 11, 3, '#450a0a', '');
      px(ctx, -21, -16 + breathe, 2, 3, '#fff');
      px(ctx, -17, -16 + breathe, 2, 3, '#fff');
      px(ctx, -13, -16 + breathe, 2, 3, '#fff');
    } else {
      px(ctx, -22, -16 + breathe, 10, 1, '#0f172a');
    }
  } else {
    px(ctx, -12, -27 + breathe, 12, 8, furDark);
  }

  // Purple soul-fire wisps
  const flick = Math.sin(t * 11) > 0;
  px(ctx, 12, -18 + (flick ? -2 : 0), 3, 3, '#a855f7');
  px(ctx, 14, -14 + (flick ? 0 : -2), 2, 2, '#c084fc');
  px(ctx, 16, -20 + (flick ? 1 : 0), 2, 2, '#c084fc');

  // Purple/green theme trim across the dark fur (ties to #4c1d95 / #4ade80)
  px(ctx, -25, 4 + breathe, 7, 1, '#7c3aed');
  px(ctx, -25, 7 + breathe, 7, 1, '#a855f7');
  px(ctx, 6, 18, 7, 1, '#7c3aed');
  px(ctx, 6, 20, 7, 1, '#a855f7');
  px(ctx, -2, -17 + breathe, 3, 1, '#4ade80');
  px(ctx, 2, -15 + breathe, 3, 1, '#22c55e');
  px(ctx, 6, -13 + breathe, 3, 1, '#4ade80');
  px(ctx, 13, -17 + (flick ? -2 : 0), 1, 1, aura);
  px(ctx, -14, -14 + breathe, 3, 2, '#6d28d9');
}

// ---- Hollow Knight: Silksong ----

/** Silksong Dung Defender: squat carapace dome, gold band, twin horns, rounded dung fists. */
function drawWhiteDefender(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const shell = pal.shiny ? '#fef9c3' : '#e7e5e4';
  const shellDark = pal.shiny ? '#fde047' : '#a8a29e';
  const dung = pal.shiny ? '#a16207' : '#78716c';
  const dungDark = pal.shiny ? '#713f12' : '#57534e';
  const gold = pal.shiny ? '#fbf18a' : '#fbbf24';
  const wobble = Math.sin(t * 2.8) * 1.4;

  groundShadow(ctx, 26, 7.5, 26, '#78716c');

  // Stubby rolling dung base with embedded pebbles
  ell(ctx, 0, 12, 24, 13, dungDark);
  ell(ctx, 0, 10 + wobble * 0.3, 22, 11, dung);
  px(ctx, -16, 8, 4, 3, '#44403c');
  px(ctx, 8, 12, 5, 3, '#44403c');
  px(ctx, -4, 16, 4, 3, '#44403c');
  px(ctx, 14, 4, 3, 3, '#44403c');
  px(ctx, -18, 2, 3, 3, '#44403c');
  // Stubby legs
  vbox(ctx, -18, 18, 8, 7, '#292524');
  vbox(ctx, 10, 18, 8, 7, '#292524');
  px(ctx, -19, 23, 10, 2, '#1c1917');
  px(ctx, 9, 23, 10, 2, '#1c1917');

  // Pale carapace dome with ring seams + gold band
  ctx.fillStyle = '#0d111b';
  ctx.beginPath();
  ctx.ellipse(0, -2 + wobble * 0.4, 22, 17, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.ellipse(0, -2 + wobble * 0.4, 20, 15, 0, Math.PI, 0);
  ctx.fill();
  px(ctx, -18, -6 + wobble * 0.4, 36, 2, shellDark);
  px(ctx, -14, -11 + wobble * 0.4, 28, 2, shellDark);
  px(ctx, -8, -15 + wobble * 0.4, 16, 2, shellDark);
  px(ctx, -20, -2 + wobble * 0.4, 40, 2, gold);

  // Twin curved horns
  poly(ctx, [[-14, -12], [-20, -22], [-24, -34], [-17, -26], [-11, -14]], shell);
  poly(ctx, [[14, -12], [20, -22], [24, -34], [17, -26], [11, -14]], shell);

  // Stubby rounded arms with heavy dung fists (ellipses, not boxes)
  ell(ctx, 0, 7, 27, 5.5, '#0d111b');
  ell(ctx, -23, 7, 6, 8, dung);
  ell(ctx, 23, 7, 6, 8, dung);
  ell(ctx, 0, 7, 25, 4, dung);
  ell(ctx, -26, 15, 7, 6, '#0d111b');
  ell(ctx, 26, 15, 7, 6, '#0d111b');
  ell(ctx, -26, 14, 6, 5, '#44403c');
  ell(ctx, 26, 14, 6, 5, '#44403c');
  px(ctx, -28, 12, 3, 2, shellDark);
  px(ctx, 25, 12, 3, 2, shellDark);

  // Tiny furious eyes + sewn mouth
  if (!isBack) {
    px(ctx, -8, -4, 5, 6, '#1c1917');
    px(ctx, 3, -4, 5, 6, '#1c1917');
    px(ctx, -7, -3, 3, 3, '#fef3c7');
    px(ctx, 4, -3, 3, 3, '#fef3c7');
    px(ctx, -7, -2, 2, 2, '#b91c1c');
    px(ctx, 4, -2, 2, 2, '#b91c1c');
    px(ctx, -10, -7, 7, 2, '#292524');
    px(ctx, 3, -7, 7, 2, '#292524');
    px(ctx, -5, 5, 10, 2, '#292524');
    px(ctx, -4, 4, 1, 4, '#292524');
    px(ctx, 0, 4, 1, 4, '#292524');
    px(ctx, 4, 4, 1, 4, '#292524');
  } else {
    px(ctx, -12, -8, 24, 4, shellDark);
  }

  // Drifting fly specks
  const flyA = Math.sin(t * 5);
  px(ctx, 16 + flyA * 3, -24 + flyA, 2, 1, '#292524');
  px(ctx, -18 - flyA * 2, -20 - flyA, 2, 1, '#292524');
}

// ---- JoJo: Stone Ocean ----

/** Storm Stand user: cloud hair, floating cross-legged coat pose, twin water pillars. */
function drawWeatherReport(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const coat = pal.shiny ? '#fef9c3' : '#f8fafc';
  const coatShade = pal.shiny ? '#fde68a' : '#cbd5e1';
  const skin = pal.shiny ? '#fde68a' : '#e7d7c9';
  const sky = pal.shiny ? '#fbbf24' : '#38bdf8';
  const cloud = pal.shiny ? '#a78bfa' : '#64748b';
  const cloudDark = pal.shiny ? '#7c3aed' : '#475569';
  const gold = pal.shiny ? '#fff7c2' : '#fbbf24';
  const float = Math.sin(t * 2.2) * 2;
  const rainOn = Math.sin(t * 8);

  groundShadow(ctx, 16, 4.5, 27, sky);
  glow(ctx, 0, -8 + float, 32, sky, 0.16);

  // Rain streaks
  if (rainOn > -0.4) {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 7; i++) {
      const rx = -26 + i * 8.5;
      const ry = -34 + ((i * 13 + t * 60) % 56);
      px(ctx, rx, ry, 1, 5, '#7dd3fc');
    }
    ctx.globalAlpha = 1;
  }

  // Twin water pillars — rounded domed tops, gently tapering shafts, droplets
  for (const [bx, bodyCol, hiCol, domeCol] of [
    [-25, sky, '#bae6fd', '#7dd3fc'],
    [25, mix(sky, '#fff', 0.35), '#fff', '#e0f2fe'],
  ] as Array<[number, string, string, string]>) {
    ell(ctx, bx, -18 + float, 4.5, 3, '#0d111b');
    ell(ctx, bx, -18 + float, 3.5, 2.2, domeCol);
    ell(ctx, bx, -21 + float, 3, 2.2, domeCol);
    ell(ctx, bx, -23.5 + float, 2, 1.8, domeCol);
    ell(ctx, bx, 13 + float, 5, 4, bodyCol);
    px(ctx, bx - 2.5, -18 + float, 5, 30, bodyCol);
    px(ctx, bx - 2, -12 + float, 4, 24, bodyCol);
    px(ctx, bx - 1.5, -6 + float, 3, 18, bodyCol);
    px(ctx, bx - 1.5, -16 + float, 1, 26, hiCol);
    px(ctx, bx - 5, -26 + float, 1, 2, hiCol);
    px(ctx, bx + 4, -25 + float, 1, 2, hiCol);
  }

  // Cross-legged float with coat hem
  poly(
    ctx,
    [
      [-12, 6 + float],
      [12, 6 + float],
      [15, 16 + float],
      [6, 20 + float],
      [0, 15 + float],
      [-6, 20 + float],
      [-15, 16 + float],
    ],
    coatShade,
  );
  px(ctx, -10, 18 + float, 6, 3, '#334155');
  px(ctx, 4, 18 + float, 6, 3, '#334155');

  // Open white rain coat with lapels + snail button
  vbox(ctx, -13, -12 + float, 26, 20, coat);
  poly(ctx, [[-13, -12 + float], [-4, -12 + float], [-6, 6 + float], [-13, 4 + float]], coatShade);
  poly(ctx, [[13, -12 + float], [4, -12 + float], [6, 6 + float], [13, 4 + float]], coatShade);
  ell(ctx, 0, -2 + float, 4, 4, gold);
  ell(ctx, 0, -2 + float, 2, 2, '#92400e');

  // Arms spread wide channeling the storm
  vbox(ctx, -23, -10 + float, 10, 5, coat);
  vbox(ctx, 13, -10 + float, 10, 5, coat);
  vbox(ctx, -27, -14 + float, 6, 8, skin);
  vbox(ctx, 21, -14 + float, 6, 8, skin);

  // Head + billowing storm-cloud hair
  vbox(ctx, -9, -26 + float, 18, 15, skin);
  ell(ctx, 0, -30 + float, 14, 6, cloud);
  ell(ctx, -8, -32 + float, 6, 4, cloudDark);
  ell(ctx, 8, -32 + float, 6, 4, cloudDark);
  ell(ctx, 0, -34 + float, 8, 4, cloud);
  if (rainOn > 0.3) {
    poly(ctx, [[-3, -36 + float], [1, -32 + float], [-2, -31 + float], [2, -27 + float]], gold, '', 1.4);
  }
  if (!isBack) {
    px(ctx, -6, -21 + float, 4, 2, '#1e3a8a');
    px(ctx, 2, -21 + float, 4, 2, '#1e3a8a');
    px(ctx, -5, -21 + float, 2, 1, sky);
    px(ctx, 3, -21 + float, 2, 1, sky);
    px(ctx, -3, -15 + float, 6, 1, '#7f1d1d');
  } else {
    ell(ctx, 0, -30 + float, 13, 5, cloudDark);
  }
}

// ---- Cyberpunk: Edgerunners ----

/** Chrome gorilla-arm enforcer: oversized pistons dwarf a tiny undercut head, open red jacket. */
function drawDorio(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const chrome = pal.shiny ? '#fef08a' : '#cbd5e1';
  const chromeDark = pal.shiny ? '#ca8a04' : '#647480';
  const jacket = pal.shiny ? '#f97316' : '#dc2626';
  const jacketDark = pal.shiny ? '#c2410c' : '#991b1b';
  const pants = '#1e293b';
  const skin = pal.shiny ? '#fcd34d' : '#d9a77e';
  const hair = pal.shiny ? '#fef9c3' : '#e2e8f0';
  const stomp = Math.sin(t * 4) * 1.1;

  groundShadow(ctx, 26, 7, 26, '#f97316');

  // Massive chrome gorilla arms (dominant silhouette)
  vbox(ctx, -30, -12 + stomp, 13, 16, chrome);
  vbox(ctx, 17, -12 + stomp, 13, 16, chrome);
  vbox(ctx, -32, 2 + stomp, 12, 14, chromeDark);
  vbox(ctx, 20, 2 + stomp, 12, 14, chromeDark);
  vbox(ctx, -33, 14 + stomp, 13, 10, chrome);
  vbox(ctx, 20, 14 + stomp, 13, 10, chrome);
  px(ctx, -31, 16 + stomp, 3, 6, chromeDark);
  px(ctx, -26, 16 + stomp, 3, 6, chromeDark);
  px(ctx, 22, 16 + stomp, 3, 6, chromeDark);
  px(ctx, 27, 16 + stomp, 3, 6, chromeDark);
  px(ctx, -33, 22 + stomp, 13, 2, '#94a3b8');
  px(ctx, 20, 22 + stomp, 13, 2, '#94a3b8');
  px(ctx, -22, -6 + stomp, 2, 12, '#f97316');
  px(ctx, 20, -6 + stomp, 2, 12, '#f97316');

  // Stocky legs
  vbox(ctx, -12, 12, 10, 12, pants);
  vbox(ctx, 2, 12, 10, 12, pants);
  vbox(ctx, -14, 21, 12, 4, '#0f172a');
  vbox(ctx, 2, 21, 12, 4, '#0f172a');
  px(ctx, -13, 21, 4, 2, chrome);
  px(ctx, 9, 21, 4, 2, chrome);

  // Barrel torso, open red jacket over plated chest
  vbox(ctx, -17, -14 + stomp * 0.6, 34, 27, jacket);
  vbox(ctx, -8, -10 + stomp * 0.6, 16, 20, chromeDark);
  px(ctx, -6, -8 + stomp * 0.6, 12, 2, chrome);
  px(ctx, -6, -3 + stomp * 0.6, 12, 2, chrome);
  px(ctx, -6, 2 + stomp * 0.6, 12, 2, chrome);
  poly(ctx, [[-17, -14], [-21, -20], [-13, -13]], jacketDark);
  poly(ctx, [[17, -14], [21, -20], [13, -13]], jacketDark);
  px(ctx, -17, 11 + stomp * 0.6, 34, 3, jacketDark);

  // Small head with cropped undercut — swept-back flat mohawk strip (distinct
  // silhouette from Kashimo's jagged lightning crown)
  vbox(ctx, -8, -30 + stomp * 0.6, 16, 15, skin);
  px(ctx, -8, -28 + stomp * 0.6, 2, 6, adj(skin, 0.8));
  px(ctx, 6, -28 + stomp * 0.6, 2, 6, adj(skin, 0.8));
  poly(
    ctx,
    [
      [-9, -28 + stomp * 0.6],
      [-9, -31 + stomp * 0.6],
      [-5, -32.5 + stomp * 0.6],
      [2, -33 + stomp * 0.6],
      [8, -31 + stomp * 0.6],
      [11, -26 + stomp * 0.6],
      [8, -27.5 + stomp * 0.6],
      [-9, -27.5 + stomp * 0.6],
    ],
    hair,
  );
  px(ctx, -9, -28 + stomp * 0.6, 20, 1, adj(hair, 0.7));
  px(ctx, -6, -30 + stomp * 0.6, 12, 1, adj(hair, 0.82));
  px(ctx, -4, -31.5 + stomp * 0.6, 9, 1, '#f8fafc');
  if (!isBack) {
    px(ctx, -6, -24 + stomp * 0.6, 4, 2, '#0f172a');
    px(ctx, 2, -24 + stomp * 0.6, 4, 2, '#0f172a');
    px(ctx, -5, -24 + stomp * 0.6, 2, 1, '#f97316');
    px(ctx, 3, -24 + stomp * 0.6, 2, 1, '#f97316');
    px(ctx, -8, -26 + stomp * 0.6, 5, 2, '#7c2d12');
    px(ctx, -4, -19 + stomp * 0.6, 8, 2, '#0f172a');
    px(ctx, -3, -19 + stomp * 0.6, 1, 2, '#fff');
    px(ctx, -1, -19 + stomp * 0.6, 1, 2, '#fff');
    px(ctx, 1, -19 + stomp * 0.6, 1, 2, '#fff');
  } else {
    px(ctx, -7, -29 + stomp * 0.6, 14, 8, adj(skin, 0.85));
    poly(
      ctx,
      [
        [-9, -28 + stomp * 0.6],
        [-9, -31 + stomp * 0.6],
        [0, -33 + stomp * 0.6],
        [9, -31 + stomp * 0.6],
        [9, -28 + stomp * 0.6],
        [4, -29 + stomp * 0.6],
        [-4, -29 + stomp * 0.6],
      ],
      hair,
    );
  }
}

export const BESPOKE_SPRITES_BATCH7: Record<string, BespokeSpriteDrawer> = {
  jjk_boss_kashimo: drawKashimo,
  sg_boss_neff: drawNeff,
  hk_boss_dung_defender: drawWhiteDefender,
  jojo_boss_weather: drawWeatherReport,
  cp_boss_dorio: drawDorio,
};
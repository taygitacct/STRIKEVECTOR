/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack IX (Batch 10: +4 OVA Creator Girls + Ironmouse Upgrade)
 * Completes bespoke 12 / 12 coverage across all OVA Special Lookbook creators (194 -> 198 / 324 total):
 *   - Pokimane (Cozy Crown Sovereign — wavy chestnut hair, lilac halo, star hairpin, cozy knit & skirt)
 *   - Emiru (Starforged Cosplay Empress — hime bangs, giant pink bow, curvy corset cosplay, star-puff buddy)
 *   - Fuslie (Guitar Riff Showstopper — layered dark hair, coral stage jacket, slung electric guitar, music notes)
 *   - Dokibird (Golden Trophy Dragoon — gold-to-violet hair, shades, purple vest, trophy cup & dragoon bird)
 *   - Ironmouse (Upgraded Pink Demoness of High Notes — scalloped bat wings, curved horns, curvy plum/pink corset,
 *     bell choker, drill twin-tails, floating mic/notes, spade tail)
 *
 * Every sprite honors the 68x66 bounding box, bottom-center (0, 26) anchor, distinct back view,
 * shiny palette variant, crisp #0d111b ink outline, and 1x silhouette readability.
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
  if (ih >= 3) {
    ctx.fillStyle = adj(base, 1.18, 12);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillStyle = adj(base, 0.72);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
  }
  if (iw >= 4) {
    ctx.fillStyle = adj(base, 1.1, 6);
    ctx.fillRect(ix, iy, 1, ih - 1);
    ctx.fillStyle = adj(base, 0.78);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

function poly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string,
  outline: string | null = '#0d111b',
  lineWidth = 1.2,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function ellipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  outline: string | null = '#0d111b',
  lineWidth = 1,
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function line(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1.4,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function groundShadow(ctx: CanvasRenderingContext2D, rx: number, ry: number, y: number, glow: string): void {
  ctx.save();
  ctx.globalAlpha = 0.42;
  ellipse(ctx, 0, y, rx, ry, '#05070d', null);
  ctx.globalAlpha = 0.16;
  ellipse(ctx, 0, y, rx * 1.16, ry * 1.25, glow, null);
  ctx.restore();
}

function glowAura(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  const i = r * 0.32;
  poly(
    ctx,
    [
      [cx, cy - r],
      [cx + i, cy - i],
      [cx + r, cy],
      [cx + i, cy + i],
      [cx, cy + r],
      [cx - i, cy + i],
      [cx - r, cy],
      [cx - i, cy - i],
    ],
    color,
    null,
  );
}

// ---------------------------------------------------------------------------
// 1. POKIMANE — Cozy Crown Sovereign
// ---------------------------------------------------------------------------
function drawPokimane(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 2.8) * 1.0;
  const sway = Math.sin(t * 2.1) * 1.4;
  const sh = pal.shiny;

  const skin = '#f7d5bf';
  const skinShade = '#dfa98c';
  const hair = sh ? '#6ee7b7' : '#6d4430';
  const hairDark = sh ? '#047857' : '#3d2216';
  const hairHi = sh ? '#d1fae5' : '#9c6b4d';
  const lilac = sh ? '#fda4af' : '#c084fc';
  const lilacDeep = sh ? '#e11d48' : '#7e22ce';
  const cream = '#faf6f0';
  const skirt = sh ? '#1e293b' : '#334155';
  const gold = '#fde047';
  const goldDeep = '#ca8a04';
  const eyeCol = sh ? '#be123c' : '#78350f';

  groundShadow(ctx, 19, 5.2, 25, lilac);
  glowAura(ctx, 0, -2 + bob, 26, lilac, 0.16);

  // Floating pastel-lilac Cozy Halo crown hovering above hair
  const haloY = -30 + bob * 0.65;
  ctx.save();
  ctx.strokeStyle = '#0d111b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, haloY, 12.5, 3.2, -0.06, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, haloY, 12.5, 3.2, -0.06, 0, Math.PI * 2);
  ctx.stroke();
  drawFourPointStar(ctx, -11, haloY - 1, 2.8, lilac);
  drawFourPointStar(ctx, 12, haloY - 2, 2.2, '#fff');
  ctx.restore();

  // Flowing back wavy chestnut hair cascade
  poly(
    ctx,
    [
      [-12, -22 + bob],
      [12, -22 + bob],
      [16 + sway * 0.5, -2 + bob],
      [14 + sway, 14 + bob],
      [6, 10 + bob],
      [0, 16 + bob],
      [-7, 10 + bob],
      [-15 + sway, 13 + bob],
      [-16 + sway * 0.4, -2 + bob],
    ],
    hairDark,
  );
  poly(
    ctx,
    [
      [-10, -20 + bob],
      [10, -20 + bob],
      [13 + sway * 0.4, -1 + bob],
      [10 + sway * 0.8, 9 + bob],
      [0, 12 + bob],
      [-10 + sway * 0.8, 9 + bob],
      [-13 + sway * 0.4, -1 + bob],
    ],
    hair,
    null,
  );

  // Legs, knee-high lavender socks, and chunky cream sneakers
  vbox(ctx, -6, 11, 4, 11, skinShade);
  vbox(ctx, 2, 11, 4, 11, skin);
  vbox(ctx, -6, 14, 4, 6, lilac);
  vbox(ctx, 2, 14, 4, 6, lilac);
  px(ctx, -6, 14, 4, 1, '#fff');
  px(ctx, 2, 14, 4, 1, '#fff');
  // Sneakers
  vbox(ctx, -8, 20, 6, 5, cream);
  vbox(ctx, 2, 20, 6, 5, cream);
  px(ctx, -8, 23, 6, 2, lilacDeep);
  px(ctx, 2, 23, 6, 2, lilacDeep);
  px(ctx, -7, 21, 3, 1, '#fff');
  px(ctx, 3, 21, 3, 1, '#fff');

  // Pleated slate skirt with subtle gold belt buckle
  poly(
    ctx,
    [
      [-7, 2 + bob],
      [7, 2 + bob],
      [12, 13 + bob * 0.4],
      [-12, 13 + bob * 0.4],
    ],
    skirt,
  );
  // Crisp pleat shadow ticks
  px(ctx, -7, 5 + bob * 0.6, 1, 8, '#1e293b');
  px(ctx, -2, 4 + bob * 0.6, 1, 9, '#1e293b');
  px(ctx, 3, 4 + bob * 0.6, 1, 9, '#1e293b');
  px(ctx, 7, 5 + bob * 0.6, 1, 8, '#1e293b');
  px(ctx, -11, 11 + bob * 0.4, 22, 1, lilac);
  // Belt
  vbox(ctx, -7, 1 + bob, 14, 2, '#1e293b');
  px(ctx, -2, 1 + bob, 4, 2, gold);
  px(ctx, -1, 1 + bob, 2, 1, '#fff');

  // Cozy off-shoulder knit cropped sweater / bodice
  poly(
    ctx,
    [
      [-10, -7 + bob],
      [10, -7 + bob],
      [8, 2 + bob],
      [-8, 2 + bob],
    ],
    cream,
  );
  // Lavender knit collar drape & rib trim
  poly(
    ctx,
    [
      [-11, -8 + bob],
      [-5, -5 + bob],
      [0, -4 + bob],
      [5, -5 + bob],
      [11, -8 + bob],
      [10, -3 + bob],
      [-10, -3 + bob],
    ],
    lilac,
  );
  px(ctx, -8, -3 + bob, 16, 1, adj(lilac, 1.24, 10));
  px(ctx, -7, 0 + bob, 14, 1, '#cbd5e1');

  // Graceful sleeves & hands
  poly(ctx, [[-11, -6 + bob], [-15, 2 + bob], [-11, 5 + bob], [-8, -2 + bob]], cream);
  poly(ctx, [[11, -6 + bob], [15, 2 + bob], [11, 5 + bob], [8, -2 + bob]], cream);
  ellipse(ctx, -12, 5 + bob, 2.2, 2.0, skin);
  ellipse(ctx, 12, 5 + bob, 2.2, 2.0, skin);
  // Neck
  px(ctx, -2, -10 + bob, 4, 4, skinShade);

  // Sculpted head
  ellipse(ctx, 0, -17 + bob, 8.8, 8.6, skin);

  // Lush wavy hair top & crown gloss band
  poly(
    ctx,
    [
      [-10, -18 + bob],
      [-9, -25 + bob],
      [-3, -28 + bob],
      [4, -28 + bob],
      [10, -25 + bob],
      [10, -17 + bob],
      [7, -21 + bob],
      [1, -22 + bob],
      [-5, -20 + bob],
    ],
    hair,
  );
  // Specular hair sheen band
  px(ctx, -6, -25 + bob, 5, 1, hairHi);
  px(ctx, 1, -25 + bob, 6, 1, hairHi);
  // Face-framing side curls
  poly(ctx, [[-10, -21 + bob], [-12, -10 + bob], [-8, -6 + bob], [-7, -15 + bob]], hair);
  poly(ctx, [[10, -21 + bob], [12, -10 + bob], [8, -6 + bob], [7, -15 + bob]], hair);
  px(ctx, -10, -16 + bob, 1, 5, hairHi);
  px(ctx, 9, -16 + bob, 1, 5, hairHi);

  // Lavender star hairpin
  drawFourPointStar(ctx, 7, -22 + bob, 3.2, lilac);
  px(ctx, 7, -22 + bob, 1, 1, '#fff');

  if (isBack) {
    // Distinct back view: cascading chestnut waves + back lilac ribbon tie
    poly(
      ctx,
      [
        [-9, -22 + bob],
        [9, -22 + bob],
        [12 + sway * 0.4, 2 + bob],
        [7 + sway * 0.7, 13 + bob],
        [0, 15 + bob],
        [-7 + sway * 0.7, 13 + bob],
        [-12 + sway * 0.4, 2 + bob],
      ],
      hair,
    );
    px(ctx, -6, -18 + bob, 12, 2, hairHi);
    px(ctx, -4, -9 + bob, 8, 2, hairDark);
    poly(ctx, [[-4, -2 + bob], [-9, 1 + bob], [-6, 5 + bob], [0, 0 + bob]], lilac);
    poly(ctx, [[4, -2 + bob], [9, 1 + bob], [6, 5 + bob], [0, 0 + bob]], lilac);
    vbox(ctx, -1, -2 + bob, 2, 2, gold);
  } else {
    // Expressive honey-hazel eyes, soft lashes, warm smile & cozy blush
    px(ctx, -6, -18 + bob, 4, 1, '#1e1b2e');
    px(ctx, 2, -18 + bob, 4, 1, '#1e1b2e');
    px(ctx, -5, -17 + bob, 3, 3, eyeCol);
    px(ctx, 2, -17 + bob, 3, 3, eyeCol);
    px(ctx, -5, -15 + bob, 3, 1, adj(eyeCol, 1.45, 20));
    px(ctx, 2, -15 + bob, 3, 1, adj(eyeCol, 1.45, 20));
    px(ctx, -5, -17 + bob, 1, 1, '#fff');
    px(ctx, 2, -17 + bob, 1, 1, '#fff');
    // Subtle cheek blush & soft smile
    px(ctx, -6, -13 + bob, 2, 1, '#f9a8d4');
    px(ctx, 4, -13 + bob, 2, 1, '#f9a8d4');
    line(ctx, -2, -12 + bob, 2, -12 + bob, '#b45349', 1.1);
    // Necklace pendant
    line(ctx, -3, -8 + bob, 3, -8 + bob, goldDeep, 0.9);
    px(ctx, 0, -7 + bob, 1, 1, gold);
  }

  // Orbiting cozy sparkle charms
  const sp1 = Math.sin(t * 3.1) * 2.2;
  drawFourPointStar(ctx, -18, -8 + sp1, 2.8, lilac);
  drawFourPointStar(ctx, 18, -14 - sp1, 2.5, gold);
  drawFourPointStar(ctx, 17, 10 + sp1 * 0.6, 1.8, '#fff');
}

// ---------------------------------------------------------------------------
// 2. EMIRU — Starforged Cosplay Empress
//    (Curvy hourglass stylized silhouette matching user request accurately)
// ---------------------------------------------------------------------------
function drawEmiru(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 3.0) * 1.0;
  const puffBob = Math.sin(t * 4.4) * 2.5;
  const sway = Math.sin(t * 2.2) * 1.3;
  const sh = pal.shiny;

  const skin = '#fce2d6';
  const skinShade = '#e2b5a2';
  const hair = sh ? '#312e81' : '#181822';
  const hairHi = sh ? '#818cf8' : '#3f4259';
  const pink = sh ? '#67e8f9' : '#f472b6';
  const pinkDeep = sh ? '#0891b2' : '#be185d';
  const cream = '#fff8fb';
  const gold = '#fde047';
  const eyeCol = sh ? '#06b6d4' : '#7e22ce';

  groundShadow(ctx, 20, 5.4, 25, pink);
  glowAura(ctx, 0, -3 + bob, 27, pink, 0.17);

  // Floating mini star-puff buddy (cosplay Kirby nod!)
  const pxBuddyX = 19;
  const pxBuddyY = -12 + puffBob;
  ellipse(ctx, pxBuddyX, pxBuddyY, 5.6, 5.2, sh ? '#a5f3fc' : '#f9a8d4');
  ellipse(ctx, pxBuddyX - 3, pxBuddyY + 4, 2.2, 1.4, pinkDeep);
  ellipse(ctx, pxBuddyX + 3, pxBuddyY + 4, 2.2, 1.4, pinkDeep);
  px(ctx, pxBuddyX - 2, pxBuddyY - 2, 1, 2, '#0d111b');
  px(ctx, pxBuddyX + 1, pxBuddyY - 2, 1, 2, '#0d111b');
  px(ctx, pxBuddyX - 4, pxBuddyY + 1, 1, 1, '#fb7185');
  px(ctx, pxBuddyX + 3, pxBuddyY + 1, 1, 1, '#fb7185');

  // Giant plush pastel-pink bow behind crown
  poly(ctx, [[-3, -26 + bob], [-16, -32 + bob], [-18, -22 + bob], [-6, -22 + bob]], pink);
  poly(ctx, [[3, -26 + bob], [16, -32 + bob], [18, -22 + bob], [6, -22 + bob]], pink);
  px(ctx, -14, -29 + bob, 7, 2, adj(pink, 1.25, 14));
  px(ctx, 7, -29 + bob, 7, 2, adj(pink, 1.25, 14));
  px(ctx, -14, -24 + bob, 5, 1, pinkDeep);
  px(ctx, 9, -24 + bob, 5, 1, pinkDeep);
  vbox(ctx, -3, -28 + bob, 6, 5, pinkDeep);
  px(ctx, -2, -27 + bob, 2, 2, '#fff');

  // Long silky dark hair back drape
  poly(
    ctx,
    [
      [-12, -21 + bob],
      [12, -21 + bob],
      [15 + sway * 0.4, 2 + bob],
      [12 + sway, 15 + bob],
      [-12 + sway, 15 + bob],
      [-15 + sway * 0.4, 2 + bob],
    ],
    hair,
  );

  // Legs, white lace thigh-highs & platform Mary Jane shoes
  vbox(ctx, -6, 11, 4, 11, cream);
  vbox(ctx, 2, 11, 4, 11, cream);
  px(ctx, -6, 12, 4, 1, pink);
  px(ctx, 2, 12, 4, 1, pink);
  px(ctx, -6, 10, 4, 2, skinShade);
  px(ctx, 2, 10, 4, 2, skin);
  vbox(ctx, -8, 21, 6, 4, '#18181b');
  vbox(ctx, 2, 21, 6, 4, '#18181b');
  px(ctx, -7, 21, 4, 1, pink);
  px(ctx, 3, 21, 4, 1, pink);

  // Ruffled layered cosplay skirt flaring cleanly from cinched hourglass waist
  poly(
    ctx,
    [
      [-6, 1 + bob],
      [6, 1 + bob],
      [15, 12 + bob * 0.4],
      [-15, 12 + bob * 0.4],
    ],
    pinkDeep,
  );
  poly(
    ctx,
    [
      [-6, 1 + bob],
      [6, 1 + bob],
      [13, 10 + bob * 0.4],
      [-13, 10 + bob * 0.4],
    ],
    pink,
    null,
  );
  // Crisp white lace scallop hem
  for (let x = -13; x <= 11; x += 4) {
    px(ctx, x, 10 + bob * 0.4, 3, 2, cream);
  }
  px(ctx, -10, 10 + bob * 0.4, 2, 1, gold);
  px(ctx, 0, 10 + bob * 0.4, 2, 1, gold);
  px(ctx, 9, 10 + bob * 0.4, 2, 1, gold);

  // Tailored curvy hourglass corset bodice with sculpted bust volume & specular shading
  poly(
    ctx,
    [
      [-7, -9 + bob],
      [7, -9 + bob],
      [10, -4 + bob],
      [6, 2 + bob],
      [-6, 2 + bob],
      [-10, -4 + bob],
    ],
    cream,
  );
  // Corset waist side panels (emphasizes narrow waist → fuller bust proportion)
  poly(ctx, [[-6, -3 + bob], [-9, -3 + bob], [-6, 2 + bob], [-3, 2 + bob]], pinkDeep, null);
  poly(ctx, [[6, -3 + bob], [9, -3 + bob], [6, 2 + bob], [3, 2 + bob]], pinkDeep, null);
  if (!isBack) {
    // Sculpted dual bust contours with soft under-shadow + crisp top cel highlights
    ellipse(ctx, -3.9, -4.4 + bob, 4.3, 3.6, cream, '#0d111b', 0.85);
    ellipse(ctx, 3.9, -4.4 + bob, 4.3, 3.6, cream, '#0d111b', 0.85);
    // Warm shaded under-curve giving clear rounded volume at 1x pixel scale
    px(ctx, -7, -2 + bob, 6, 1, '#f9a8d4');
    px(ctx, 1, -2 + bob, 6, 1, '#f9a8d4');
    px(ctx, -6, -7 + bob, 4, 1, '#fff');
    px(ctx, 2, -7 + bob, 4, 1, '#fff');
    // Subtle sweetheart ribbon lace bow at center chest
    px(ctx, -1, -6 + bob, 2, 2, pinkDeep);
    px(ctx, -2, -5 + bob, 4, 1, pink);
    // Soft collarbone skin peek above sweetheart neckline
    poly(ctx, [[-5, -9 + bob], [5, -9 + bob], [2, -7 + bob], [-2, -7 + bob]], skin, null);
    px(ctx, -1, -8 + bob, 2, 1, skinShade);
    // Delicate corset seam lines
    line(ctx, -2, -1 + bob, -1, 2 + bob, pinkDeep, 0.9);
    line(ctx, 2, -1 + bob, 1, 2 + bob, pinkDeep, 0.9);
  } else {
    // Distinct back corset lacing
    px(ctx, -2, -6 + bob, 4, 8, pinkDeep);
    for (let y = -5; y <= 0; y += 2) {
      px(ctx, -2, y + bob, 4, 1, cream);
    }
  }

  // Puff shoulders & gloved wrists
  ellipse(ctx, -10, -7 + bob, 3.2, 2.7, pink);
  ellipse(ctx, 10, -7 + bob, 3.2, 2.7, pink);
  poly(ctx, [[-11, -5 + bob], [-15, 2 + bob], [-12, 4 + bob], [-8, -2 + bob]], skin);
  poly(ctx, [[11, -5 + bob], [15, 2 + bob], [12, 4 + bob], [8, -2 + bob]], skin);
  vbox(ctx, -15, 2 + bob, 3, 2, pink);
  vbox(ctx, 12, 2 + bob, 3, 2, pink);

  // Neck + sculpted head
  px(ctx, -2, -11 + bob, 4, 3, skinShade);
  ellipse(ctx, 0, -17 + bob, 8.6, 8.4, skin);

  // Hime-cut raven bangs & crisp sheen band
  poly(
    ctx,
    [
      [-10, -18 + bob],
      [-9, -25 + bob],
      [-2, -27 + bob],
      [5, -27 + bob],
      [10, -24 + bob],
      [10, -18 + bob],
      [6, -20 + bob],
      [-6, -20 + bob],
    ],
    hair,
  );
  px(ctx, -6, -24 + bob, 12, 1, hairHi);
  // Straight hime side-locks
  vbox(ctx, -10, -20 + bob, 3, 12, hair);
  vbox(ctx, 7, -20 + bob, 3, 12, hair);
  px(ctx, -9, -15 + bob, 1, 5, hairHi);
  px(ctx, 8, -15 + bob, 1, 5, hairHi);

  if (isBack) {
    // Long flowing back hair & trailing pink bow tails
    poly(
      ctx,
      [
        [-10, -22 + bob],
        [10, -22 + bob],
        [12 + sway * 0.4, 5 + bob],
        [8 + sway * 0.7, 15 + bob],
        [-8 + sway * 0.7, 15 + bob],
        [-12 + sway * 0.4, 5 + bob],
      ],
      hair,
    );
    px(ctx, -7, -18 + bob, 14, 2, hairHi);
    poly(ctx, [[-3, -24 + bob], [-10 + sway, -8 + bob], [-5 + sway, -6 + bob], [0, -22 + bob]], pink);
    poly(ctx, [[3, -24 + bob], [10 + sway, -8 + bob], [5 + sway, -6 + bob], [0, -22 + bob]], pink);
    // Waist ribbon bow
    poly(ctx, [[-2, 2 + bob], [-8, 0 + bob], [-7, 5 + bob]], pinkDeep);
    poly(ctx, [[2, 2 + bob], [8, 0 + bob], [7, 5 + bob]], pinkDeep);
    vbox(ctx, -1, 1 + bob, 2, 2, gold);
  } else {
    // Large sparkling anime eyes & playful smirk
    px(ctx, -6, -18 + bob, 4, 1, '#09090b');
    px(ctx, 2, -18 + bob, 4, 1, '#09090b');
    px(ctx, -5, -17 + bob, 3, 4, eyeCol);
    px(ctx, 2, -17 + bob, 3, 4, eyeCol);
    px(ctx, -5, -14 + bob, 3, 1, pink);
    px(ctx, 2, -14 + bob, 3, 1, pink);
    px(ctx, -5, -17 + bob, 1, 1, '#fff');
    px(ctx, 2, -17 + bob, 1, 1, '#fff');
    px(ctx, -6, -13 + bob, 2, 1, '#fda4af');
    px(ctx, 4, -13 + bob, 2, 1, '#fda4af');
    line(ctx, -2, -12 + bob, 2, -13 + bob, '#be123c', 1.1);
    // Small pink choker
    px(ctx, -3, -10 + bob, 6, 1, pinkDeep);
    px(ctx, 0, -9 + bob, 1, 1, gold);
  }

  drawFourPointStar(ctx, -18, -14 + sway, 2.8, gold);
  drawFourPointStar(ctx, -16, 4 - sway, 2.0, pink);
}

// ---------------------------------------------------------------------------
// 3. FUSLIE — Guitar Riff Showstopper
// ---------------------------------------------------------------------------
function drawFuslie(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 3.4) * 1.1;
  const noteY = (t * 14) % 14;
  const sh = pal.shiny;

  const skin = '#f5d0b5';
  const skinShade = '#d9a484';
  const hair = sh ? '#0f172a' : '#2a1a17';
  const hairHi = sh ? '#38bdf8' : '#784838';
  const coral = sh ? '#2dd4bf' : '#fb7185';
  const coralDeep = sh ? '#0f766e' : '#be123c';
  const denim = sh ? '#1e3a8a' : '#272f42';
  const gold = '#fde047';

  groundShadow(ctx, 20, 5.4, 25, coral);
  glowAura(ctx, 0, -2 + bob, 27, coral, 0.16);

  // Floating musical notes
  px(ctx, 19, -12 - noteY * 0.4, 2, 6, gold);
  px(ctx, 17, -7 - noteY * 0.4, 3, 2, gold);
  px(ctx, 21, -12 - noteY * 0.4, 2, 1, gold);
  px(ctx, -21, -6 - ((noteY + 6) % 14) * 0.35, 2, 5, coral);
  px(ctx, -23, -2 - ((noteY + 6) % 14) * 0.35, 3, 2, coral);

  // Flowing back hair layers
  poly(
    ctx,
    [
      [-11, -22 + bob],
      [11, -22 + bob],
      [14, -4 + bob],
      [11, 8 + bob],
      [-11, 8 + bob],
      [-14, -4 + bob],
    ],
    hair,
  );

  // Legs & sleek heeled ankle boots
  vbox(ctx, -6, 11, 4, 10, skinShade);
  vbox(ctx, 2, 11, 4, 10, skin);
  vbox(ctx, -7, 19, 5, 6, '#18181b');
  vbox(ctx, 2, 19, 5, 6, '#18181b');
  px(ctx, -7, 20, 5, 1, gold);
  px(ctx, 2, 20, 5, 1, gold);

  // High-waisted pleated stage skirt + gold chain belt
  poly(
    ctx,
    [
      [-7, 1 + bob],
      [7, 1 + bob],
      [12, 12 + bob * 0.4],
      [-12, 12 + bob * 0.4],
    ],
    denim,
  );
  px(ctx, -8, 1 + bob, 16, 2, '#111827');
  line(ctx, -6, 3 + bob, 0, 5 + bob, gold, 1.0);
  line(ctx, 0, 5 + bob, 6, 3 + bob, gold, 1.0);

  // Cropped coral stage jacket over black halter top
  poly(
    ctx,
    [
      [-10, -8 + bob],
      [10, -8 + bob],
      [9, 1 + bob],
      [-9, 1 + bob],
    ],
    coral,
  );
  if (!isBack) {
    poly(ctx, [[-4, -8 + bob], [4, -8 + bob], [3, 1 + bob], [-3, 1 + bob]], '#18181b', null);
    px(ctx, -9, -8 + bob, 3, 2, '#fff');
    px(ctx, 6, -8 + bob, 3, 2, '#fff');
  } else {
    px(ctx, -6, -5 + bob, 12, 2, '#fff');
    drawFourPointStar(ctx, 0, -2 + bob, 3.0, gold);
  }
  // Jacket sleeves
  poly(ctx, [[-10, -7 + bob], [-15, 1 + bob], [-11, 3 + bob], [-7, -2 + bob]], coralDeep);
  poly(ctx, [[10, -7 + bob], [15, 1 + bob], [11, 3 + bob], [7, -2 + bob]], coralDeep);
  ellipse(ctx, -12, 3 + bob, 2.2, 2.0, skin);
  ellipse(ctx, 12, 3 + bob, 2.2, 2.0, skin);

  // Iconic slung electric guitar!
  if (!isBack) {
    // Guitar strap
    line(ctx, -6, -8 + bob, 8, 5 + bob, '#111827', 2.2);
    // Guitar neck + headstock angled dynamically across right shoulder
    line(ctx, -5, 1 + bob, 19, -15 + bob, '#78350f', 3.4);
    line(ctx, -5, 1 + bob, 19, -15 + bob, '#fef3c7', 1.1);
    poly(ctx, [[18, -17 + bob], [23, -20 + bob], [25, -16 + bob], [20, -13 + bob]], coralDeep);
    px(ctx, 21, -20 + bob, 1, 1, gold);
    px(ctx, 23, -19 + bob, 1, 1, gold);
    // Sculpted double-cut coral guitar body
    ellipse(ctx, -7, 3 + bob, 6.2, 5.2, coral);
    ellipse(ctx, -12, 6 + bob, 4.4, 3.6, coralDeep);
    px(ctx, -8, 1 + bob, 4, 4, '#fff');
    px(ctx, -6, 2 + bob, 2, 2, '#18181b');
    px(ctx, -11, 5 + bob, 2, 1, gold);
  }

  // Neck + sculpted head
  px(ctx, -2, -11 + bob, 4, 3, skinShade);
  ellipse(ctx, 0, -17 + bob, 8.6, 8.5, skin);

  // Layered caramel-kissed espresso hair + swept curtain bangs
  poly(
    ctx,
    [
      [-10, -18 + bob],
      [-9, -25 + bob],
      [-2, -28 + bob],
      [5, -28 + bob],
      [10, -24 + bob],
      [10, -18 + bob],
      [4, -22 + bob],
      [-4, -22 + bob],
    ],
    hair,
  );
  px(ctx, -6, -25 + bob, 5, 1, hairHi);
  px(ctx, 2, -24 + bob, 5, 1, hairHi);
  poly(ctx, [[-10, -21 + bob], [-12, -9 + bob], [-8, -6 + bob], [-7, -15 + bob]], hair);
  poly(ctx, [[10, -21 + bob], [12, -9 + bob], [8, -6 + bob], [7, -15 + bob]], hair);

  if (isBack) {
    poly(
      ctx,
      [
        [-9, -22 + bob],
        [9, -22 + bob],
        [12, 1 + bob],
        [7, 10 + bob],
        [-7, 10 + bob],
        [-12, 1 + bob],
      ],
      hair,
    );
    px(ctx, -6, -18 + bob, 12, 2, hairHi);
    // Diagonal guitar strap visible across back
    line(ctx, -7, -6 + bob, 8, 2 + bob, '#111827', 2.4);
    line(ctx, -7, -6 + bob, 8, 2 + bob, gold, 0.8);
  } else {
    // Energetic winking showstopper grin
    px(ctx, -6, -18 + bob, 4, 1, '#0d111b');
    px(ctx, 2, -17 + bob, 4, 1, '#0d111b'); // wink!
    px(ctx, -5, -17 + bob, 3, 3, '#3f221b');
    px(ctx, -5, -17 + bob, 1, 1, '#fff');
    px(ctx, -6, -13 + bob, 2, 1, '#fb7185');
    px(ctx, 4, -13 + bob, 2, 1, '#fb7185');
    poly(ctx, [[-3, -13 + bob], [3, -13 + bob], [2, -10 + bob], [-2, -10 + bob]], '#be123c', null);
    px(ctx, -2, -13 + bob, 4, 1, '#fff');
  }
}

// ---------------------------------------------------------------------------
// 4. DOKIBIRD — Golden Trophy Dragoon
// ---------------------------------------------------------------------------
function drawDokibird(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 3.3) * 1.1;
  const wingFlap = Math.sin(t * 7.2) * 2.2;
  const sway = Math.sin(t * 2.5) * 1.5;
  const sh = pal.shiny;

  const skin = '#f9d8c2';
  const skinShade = '#e0ab8b';
  const goldHair = sh ? '#f43f5e' : '#facc15';
  const goldHairHi = sh ? '#fecdd3' : '#fef08a';
  const purple = sh ? '#18181b' : '#7e22ce';
  const purpleBright = sh ? '#f59e0b' : '#a855f7';
  const gold = '#f59e0b';
  const goldBright = '#fde047';
  const white = '#f8fafc';

  groundShadow(ctx, 20, 5.4, 25, goldBright);
  glowAura(ctx, 0, -3 + bob, 27, goldBright, 0.16);

  // Cute round yellow Dragoon bird buddy hovering by left shoulder!
  const bx = -19;
  const by = -10 + Math.sin(t * 4.5) * 2.2;
  ellipse(ctx, bx - 4, by + wingFlap * 0.4, 3.0, 1.8, goldBright);
  ellipse(ctx, bx, by, 5.0, 4.4, goldBright);
  poly(ctx, [[bx + 4, by], [bx + 8, by + 1], [bx + 4, by + 3]], '#f97316', '#0d111b', 0.9);
  px(ctx, bx + 1, by - 2, 1, 2, '#0d111b');
  px(ctx, bx - 1, by - 5, 2, 2, purpleBright);

  // Gleaming Golden Trophy Cup raised aloft in right hand!
  const tx = 18;
  const ty = -10 + bob;
  vbox(ctx, tx - 3, ty + 8, 6, 3, '#78350f');
  px(ctx, tx - 1, ty + 4, 2, 4, gold);
  poly(ctx, [[tx - 5, ty - 5], [tx + 5, ty - 5], [tx + 3, ty + 4], [tx - 3, ty + 4]], goldBright);
  line(ctx, tx - 5, ty - 3, tx - 7, ty, gold, 1.4);
  line(ctx, tx + 5, ty - 3, tx + 7, ty, gold, 1.4);
  px(ctx, tx - 3, ty - 3, 2, 5, '#fff');
  drawFourPointStar(ctx, tx + 5, ty - 7, 2.8, '#fff');

  // Sweeping blonde-to-violet back hair tail
  poly(
    ctx,
    [
      [-11, -21 + bob],
      [11, -21 + bob],
      [14 + sway, 0 + bob],
      [11 + sway * 1.2, 10 + bob],
      [-11 + sway * 0.5, 8 + bob],
      [-13, -4 + bob],
    ],
    purple,
  );
  poly(ctx, [[-10, -21 + bob], [10, -21 + bob], [11, -6 + bob], [-11, -6 + bob]], goldHair, null);

  // Legs & yellow-trimmed combat boots
  vbox(ctx, -6, 11, 4, 10, skinShade);
  vbox(ctx, 2, 11, 4, 10, skin);
  vbox(ctx, -7, 18, 5, 7, '#18181b');
  vbox(ctx, 2, 18, 5, 7, '#18181b');
  px(ctx, -7, 19, 5, 2, goldBright);
  px(ctx, 2, 19, 5, 2, goldBright);

  // Athletic shorts with gold utility belt & side pouch
  vbox(ctx, -8, 2 + bob, 16, 10, '#1e1b2e');
  px(ctx, -1, 7 + bob, 2, 5, '#0d111b');
  vbox(ctx, -8, 1 + bob, 16, 3, gold);
  vbox(ctx, -10, 3 + bob, 4, 5, purple);
  px(ctx, -9, 4 + bob, 2, 1, goldBright);

  // Cropped royal-purple vest jacket over crisp white tank
  poly(
    ctx,
    [
      [-10, -8 + bob],
      [10, -8 + bob],
      [9, 2 + bob],
      [-9, 2 + bob],
    ],
    purple,
  );
  if (!isBack) {
    poly(ctx, [[-4, -8 + bob], [4, -8 + bob], [3, 2 + bob], [-3, 2 + bob]], white, null);
    px(ctx, -8, -7 + bob, 2, 8, goldBright);
    px(ctx, 6, -7 + bob, 2, 8, goldBright);
  } else {
    // Winged gold dragoon back emblem
    poly(ctx, [[-7, -5 + bob], [0, -1 + bob], [7, -5 + bob], [5, 0 + bob], [-5, 0 + bob]], goldBright);
  }
  // Arms (right raised toward trophy!)
  line(ctx, -9, -6 + bob, -13, 2 + bob, skin, 3.0);
  line(ctx, 9, -6 + bob, 16, -2 + bob, skin, 3.0);

  // Neck + sculpted head
  px(ctx, -2, -11 + bob, 4, 3, skinShade);
  ellipse(ctx, 0, -17 + bob, 8.6, 8.4, skin);

  // Playful spiky ahoge + golden hair with purple tips
  poly(ctx, [[-2, -27 + bob], [1, -34 + bob], [4, -27 + bob]], goldHair);
  poly(
    ctx,
    [
      [-10, -18 + bob],
      [-9, -25 + bob],
      [-2, -28 + bob],
      [6, -27 + bob],
      [10, -24 + bob],
      [10, -18 + bob],
      [5, -21 + bob],
      [-5, -21 + bob],
    ],
    goldHair,
  );
  px(ctx, -6, -25 + bob, 10, 1, goldHairHi);
  // Slanted stylish violet sunglasses perched across her brow
  vbox(ctx, -8, -24 + bob, 7, 4, purpleBright);
  vbox(ctx, 1, -24 + bob, 7, 4, purpleBright);
  px(ctx, -1, -23 + bob, 2, 1, goldBright);
  px(ctx, -7, -23 + bob, 3, 1, '#fff');
  px(ctx, 2, -23 + bob, 3, 1, '#fff');

  if (isBack) {
    poly(
      ctx,
      [
        [-9, -21 + bob],
        [9, -21 + bob],
        [11 + sway * 0.5, 4 + bob],
        [6 + sway * 0.8, 10 + bob],
        [-6 + sway * 0.5, 10 + bob],
        [-11, 4 + bob],
      ],
      goldHair,
    );
    poly(ctx, [[-9, 2 + bob], [9, 2 + bob], [6 + sway * 0.8, 10 + bob], [-6 + sway * 0.5, 10 + bob]], purple, null);
    px(ctx, -5, -18 + bob, 10, 2, goldHairHi);
  } else {
    // Bold mischievous grin & violet-gold eyes
    px(ctx, -6, -18 + bob, 4, 1, '#0d111b');
    px(ctx, 2, -18 + bob, 4, 1, '#0d111b');
    px(ctx, -5, -17 + bob, 3, 3, purpleBright);
    px(ctx, 2, -17 + bob, 3, 3, purpleBright);
    px(ctx, -5, -17 + bob, 1, 1, '#fff');
    px(ctx, 2, -17 + bob, 1, 1, '#fff');
    poly(ctx, [[-3, -13 + bob], [3, -13 + bob], [2, -10 + bob], [-2, -10 + bob]], '#be123c', null);
    px(ctx, -2, -13 + bob, 4, 1, '#fff');
  }
}

// ---------------------------------------------------------------------------
// 5. IRONMOUSE (UPGRADED) — Pink Demoness of High Notes
//    (Batch 10 overhaul w/ articulated bat wings, drill twin-tails, curvy
//     plum/magenta corset silhouette, bell choker, mic & frost-demon shiny)
// ---------------------------------------------------------------------------
export function drawIronmouseUpgraded(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const flt = Math.sin(t * 3.8) * 1.8;
  const flap = Math.sin(t * 5.0) * 3.0;
  const sway = Math.sin(t * 2.4) * 1.4;
  const sh = pal.shiny;

  const skin = '#fde4ee';
  const skinShade = '#e3b3c8';
  const hair = sh ? '#7dd3fc' : '#f472b6';
  const hairDeep = sh ? '#0284c7' : '#db2777';
  const hairHi = sh ? '#e0f2fe' : '#fbcfe8';
  const velvet = sh ? '#1e3a8a' : '#581c87';
  const velvetDeep = sh ? '#172554' : '#3b0764';
  const accent = sh ? '#38bdf8' : '#ec4899';
  const cream = '#fdf2f8';
  const gold = '#fde047';
  const horn = '#18181b';

  groundShadow(ctx, 23, 5.8, 26, accent);
  glowAura(ctx, 0, -4 + flt, 30, accent, 0.22);

  // Sinuous spade-tipped demon tail sweeping gracefully behind
  line(ctx, 6, 8 + flt, 18 + sway, 13 + flt * 0.5, hairDeep, 2.2);
  line(ctx, 18 + sway, 13 + flt * 0.5, 24 + sway * 1.2, 4 + flt * 0.3, hairDeep, 2.0);
  poly(
    ctx,
    [
      [24 + sway * 1.2, 0 + flt * 0.3],
      [28 + sway * 1.2, 4 + flt * 0.3],
      [24 + sway * 1.2, 7 + flt * 0.3],
      [20 + sway * 1.2, 4 + flt * 0.3],
    ],
    accent,
  );

  // Wide articulated scalloped bat-demon wings with bone ribs
  poly(
    ctx,
    [
      [-6, -6 + flt],
      [-28, -20 + flt + flap * 0.6],
      [-31, -4 + flt + flap],
      [-22, -2 + flt + flap * 0.5],
      [-18, 6 + flt + flap * 0.4],
      [-11, 2 + flt],
    ],
    velvet,
  );
  line(ctx, -8, -5 + flt, -27, -18 + flt + flap * 0.6, '#0d111b', 1.4);
  line(ctx, -18, -11 + flt + flap * 0.3, -24, -3 + flt + flap * 0.6, hairDeep, 1.0);
  line(ctx, -14, -7 + flt, -17, 4 + flt + flap * 0.3, hairDeep, 1.0);

  poly(
    ctx,
    [
      [6, -6 + flt],
      [28, -20 + flt + flap * 0.6],
      [31, -4 + flt + flap],
      [22, -2 + flt + flap * 0.5],
      [18, 6 + flt + flap * 0.4],
      [11, 2 + flt],
    ],
    velvet,
  );
  line(ctx, 8, -5 + flt, 27, -18 + flt + flap * 0.6, '#0d111b', 1.4);
  line(ctx, 18, -11 + flt + flap * 0.3, 24, -3 + flt + flap * 0.6, hairDeep, 1.0);
  line(ctx, 14, -7 + flt, 17, 4 + flt + flap * 0.3, hairDeep, 1.0);

  // Floating delicate broken halo crown
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -32 + flt * 0.7, 9.5, 2.5, 0, 0.25, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Legs, sheer thigh-highs & heeled lace boots
  vbox(ctx, -6, 12 + flt * 0.2, 4, 9, skinShade);
  vbox(ctx, 2, 12 + flt * 0.2, 4, 9, skin);
  vbox(ctx, -6, 13 + flt * 0.2, 4, 5, '#18181b');
  vbox(ctx, 2, 13 + flt * 0.2, 4, 5, '#18181b');
  vbox(ctx, -7, 19 + flt * 0.2, 5, 6, velvetDeep);
  vbox(ctx, 2, 19 + flt * 0.2, 5, 6, velvetDeep);
  px(ctx, -6, 20 + flt * 0.2, 3, 1, accent);
  px(ctx, 3, 20 + flt * 0.2, 3, 1, accent);

  // Layered scalloped gothic-lolita ruffled skirt
  poly(
    ctx,
    [
      [-7, 1 + flt],
      [7, 1 + flt],
      [18, 13 + flt * 0.5],
      [-18, 13 + flt * 0.5],
    ],
    velvetDeep,
  );
  poly(
    ctx,
    [
      [-6, 1 + flt],
      [6, 1 + flt],
      [15, 11 + flt * 0.5],
      [-15, 11 + flt * 0.5],
    ],
    velvet,
    null,
  );
  for (let x = -15; x <= 13; x += 4) {
    px(ctx, x, 11 + flt * 0.5, 3, 2, cream);
  }
  px(ctx, -12, 9 + flt * 0.5, 24, 1, accent);

  // Curvy hourglass plum-velvet & magenta fitted corset bodice
  poly(
    ctx,
    [
      [-7, -9 + flt],
      [7, -9 + flt],
      [10, -4 + flt],
      [6, 2 + flt],
      [-6, 2 + flt],
      [-10, -4 + flt],
    ],
    velvet,
  );
  if (!isBack) {
    // Sculpted fuller bust contours with soft cream lace trim & magenta keylight rim
    ellipse(ctx, -4.0, -4.2 + flt, 4.4, 3.7, accent, '#0d111b', 0.9);
    ellipse(ctx, 4.0, -4.2 + flt, 4.4, 3.7, accent, '#0d111b', 0.9);
    px(ctx, -7, -2 + flt, 6, 1, velvetDeep);
    px(ctx, 1, -2 + flt, 6, 1, velvetDeep);
    px(ctx, -6, -7 + flt, 4, 1, cream);
    px(ctx, 2, -7 + flt, 4, 1, cream);
    px(ctx, -1, -6 + flt, 2, 2, gold);
    // Heart-cutout skin peek + center lacing
    poly(ctx, [[-4, -9 + flt], [4, -9 + flt], [2, -7 + flt], [-2, -7 + flt]], skin, null);
    line(ctx, 0, -2 + flt, 0, 2 + flt, cream, 1.0);
  } else {
    // Back satin waist bow + corset lacing
    px(ctx, -2, -6 + flt, 4, 8, accent);
    for (let y = -5; y <= 0; y += 2) px(ctx, -2, y + flt, 4, 1, cream);
    poly(ctx, [[-2, 2 + flt], [-9, -1 + flt], [-8, 5 + flt]], accent);
    poly(ctx, [[2, 2 + flt], [9, -1 + flt], [8, 5 + flt]], accent);
    vbox(ctx, -1, 1 + flt, 2, 2, gold);
  }

  // Puff shoulder frills & slender arms (left holding floating rose-gold mic!)
  ellipse(ctx, -10, -7 + flt, 3.0, 2.5, velvetDeep);
  ellipse(ctx, 10, -7 + flt, 3.0, 2.5, velvetDeep);
  line(ctx, -10, -5 + flt, -14, 1 + flt, skin, 2.6);
  line(ctx, 10, -5 + flt, 14, 1 + flt, skin, 2.6);
  // Floating rose-gold stage mic
  line(ctx, -14, 1 + flt, -18, -5 + flt, '#18181b', 2.0);
  ellipse(ctx, -19, -7 + flt, 2.6, 3.0, gold);
  px(ctx, -20, -8 + flt, 1, 2, '#fff');

  // Neck + gold bell collar choker
  px(ctx, -2, -11 + flt, 4, 3, skinShade);
  px(ctx, -3, -10 + flt, 6, 1, '#18181b');
  vbox(ctx, -1, -9 + flt, 2, 2, gold);

  // Twin bouncy drill-curl twin-tails cascading outside shoulders
  for (const side of [-1, 1] as const) {
    poly(
      ctx,
      [
        [side * 9, -23 + flt],
        [side * 16 + sway * 0.3, -16 + flt],
        [side * 20 + sway * 0.5, -5 + flt],
        [side * 17 + sway * 0.7, 8 + flt],
        [side * 12 + sway * 0.4, 3 + flt],
        [side * 11, -12 + flt],
      ],
      hair,
    );
    // Drill spiral shadow ribs
    px(ctx, side * 14 + sway * 0.4 - 1, -12 + flt, 4, 1, hairDeep);
    px(ctx, side * 15 + sway * 0.5 - 1, -6 + flt, 4, 1, hairDeep);
    px(ctx, side * 14 + sway * 0.6 - 1, 0 + flt, 4, 1, hairDeep);
    px(ctx, side * 13 + sway * 0.3 - 1, -16 + flt, 3, 1, hairHi);
  }

  // Sculpted head
  ellipse(ctx, 0, -17 + flt, 8.8, 8.4, skin);

  // Lush bubble-gum pink crown + sweeping side bangs
  poly(
    ctx,
    [
      [-10, -18 + flt],
      [-9, -25 + flt],
      [-3, -28 + flt],
      [4, -28 + flt],
      [10, -25 + flt],
      [10, -18 + flt],
      [5, -21 + flt],
      [-5, -21 + flt],
    ],
    hair,
  );
  px(ctx, -6, -25 + flt, 12, 1, hairHi);
  // Tiny gold-and-pink heart hairclips
  px(ctx, -7, -23 + flt, 3, 2, gold);
  px(ctx, 5, -23 + flt, 3, 2, accent);

  // Sculpted curved obsidian demon horns peeking through hair
  poly(ctx, [[-8, -24 + flt], [-13, -34 + flt], [-7, -29 + flt], [-4, -25 + flt]], horn);
  poly(ctx, [[8, -24 + flt], [13, -34 + flt], [7, -29 + flt], [4, -25 + flt]], horn);
  px(ctx, -11, -31 + flt, 2, 2, hairDeep);
  px(ctx, 10, -31 + flt, 2, 2, hairDeep);

  if (isBack) {
    // Rich twin-tail back crown + glowing wing-root crest
    poly(
      ctx,
      [
        [-9, -22 + flt],
        [9, -22 + flt],
        [10, -10 + flt],
        [-10, -10 + flt],
      ],
      hair,
    );
    px(ctx, -6, -19 + flt, 12, 2, hairHi);
    px(ctx, -5, -13 + flt, 10, 2, hairDeep);
  } else {
    // Expressive large luminous magenta-violet eyes, dual catchlights & playful fang smirk
    px(ctx, -6, -18 + flt, 4, 1, '#1e1b2e');
    px(ctx, 2, -18 + flt, 4, 1, '#1e1b2e');
    px(ctx, -5, -17 + flt, 3, 4, hairDeep);
    px(ctx, 2, -17 + flt, 3, 4, hairDeep);
    px(ctx, -5, -14 + flt, 3, 1, mix(accent, '#fff', 0.45));
    px(ctx, 2, -14 + flt, 3, 1, mix(accent, '#fff', 0.45));
    px(ctx, -5, -17 + flt, 1, 1, '#fff');
    px(ctx, 2, -17 + flt, 1, 1, '#fff');
    px(ctx, -6, -13 + flt, 2, 1, '#fda4af');
    px(ctx, 4, -13 + flt, 2, 1, '#fda4af');
    poly(ctx, [[-3, -12 + flt], [3, -12 + flt], [2, -10 + flt], [-2, -10 + flt]], '#be123c', null);
    px(ctx, 1, -12 + flt, 1, 1, '#fff'); // tiny playful fang
  }

  // Rising opera sparkle notes
  const nY = (t * 10) % 12;
  drawFourPointStar(ctx, -23, -18 - nY * 0.35, 2.2, hairHi);
  drawFourPointStar(ctx, 23, -14 - ((nY + 5) % 12) * 0.35, 2.4, gold);
}

export const BESPOKE_SPRITES_BATCH10: Record<string, BespokeSpriteDrawer> = {
  pokimane: drawPokimane,
  emiru: drawEmiru,
  fuslie: drawFuslie,
  dokibird: drawDokibird,
};

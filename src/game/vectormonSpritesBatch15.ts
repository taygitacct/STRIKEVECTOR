/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XIV (Batch 15: Set 5 Remaining Wildcards)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Misty Olszewski (`cp_boss_misty`): Esoterica Tarot Oracle w/ spiky platinum-blonde mullet,
 *     smudged goth eyes, violet-and-gold layered tarot tunic, beaded necklace & orbiting Major
 *     Arcana cards. Shiny: Mystic amethyst & gold halter bikini w/ stardust sarong wrap.
 *   - Falling Devil (`csm_boss_falling`): Primal Fear / Gravity Chef w/ iconic tilted floating
 *     porcelain head & dark hair drape, crisp white chef apron over deep burgundy-obsidian gown,
 *     tattered gravity wings, silver cleaver & orbiting inverted plates. Shiny: Bistro crimson
 *     & ivory chef-trimmed halter bikini w/ ruby apron-wrap sash.
 *   - Uraume (`jjk_boss_uraume`): Frost Calm retainer w/ sleek icy-white bob & signature crimson
 *     side streak, calm rose-crimson eyes, flowing white-ice kimono robe & swirling glacial shards.
 *     Shiny: Glacier-cyan & snow-white kimono-wrap halter bikini w/ translucent frost sarong.
 */
import {
  spAdj,
  spEllipse,
  spFourPointStar,
  spGlowAura,
  spGroundShadow,
  spLine,
  spPoly,
  spPx,
  spVbox,
} from './vectormonSpritePrimitives';
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

const INK = '#0d111b';

/** Shared mini Major Arcana Tarot card helper for Misty (4x coordinates). */
function drawTarotCard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  bg: string,
  accent: string,
  glyph: 'star' | 'sun' | 'moon',
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  spVbox(ctx, -11, -17, 22, 34, bg, INK);
  spLine(ctx, -8, -14, 8, -14, accent, 1.8);
  spLine(ctx, -8, 14, 8, 14, accent, 1.8);
  if (glyph === 'star') {
    spFourPointStar(ctx, 0, -1, 6.2, accent);
  } else if (glyph === 'sun') {
    spEllipse(ctx, 0, -1, 5.5, 5.5, accent, INK, 1.8);
    spLine(ctx, 0, -10, 0, -7, accent, 1.8);
    spLine(ctx, 0, 5, 0, 8, accent, 1.8);
    spLine(ctx, -9, -1, -6, -1, accent, 1.8);
    spLine(ctx, 6, -1, 9, -1, accent, 1.8);
  } else {
    spEllipse(ctx, -1, -1, 5.5, 6.5, accent, null);
    spEllipse(ctx, 2.5, -2, 4.8, 5.4, bg, null);
  }
  ctx.restore();
}

/** Shared faceted ice-crystal shard helper for Uraume (4x coordinates). */
function drawIceShard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle: number,
  fill: string,
  hi: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  spPoly(
    ctx,
    [
      [0, -ry],
      [rx, 0],
      [0, ry],
      [-rx, 0],
    ],
    fill,
    INK,
    3.2,
  );
  spPoly(
    ctx,
    [
      [0, -ry + 3],
      [rx * 0.45, -1],
      [0, ry * 0.3],
      [-rx * 0.35, -2],
    ],
    hi,
    null,
  );
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 1. MISTY OLSZEWSKI — Esoterica Tarot Oracle (4x Rig)
// ---------------------------------------------------------------------------
export const drawMisty: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.6) * 3.4;
  const sway = Math.sin(t * 1.9) * 4.6;
  const pulse = Math.sin(t * 4.8);

  const skin = sh ? '#f6d8dc' : '#f7dee3';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#fff5f7';

  const hair = '#fef08a';
  const hairMid = '#fde047';
  const hairHi = '#fefce8';
  const hairShade = '#ca8a04';

  const violet = sh ? '#7e22ce' : '#4c1d95';
  const violetHi = sh ? '#c084fc' : '#8b5cf6';
  const obsidian = '#1e1b2e';
  const gold = '#facc15';
  const goldDark = '#a16207';
  const rose = '#f472b6';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, violetHi);
  spGlowAura(ctx, 0, -8 + bob, 122, sh ? gold : violetHi, 0.16);

  // Orbiting glowing golden-violet Major Arcana Tarot halo arc behind shoulders
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(0, -48 + bob * 0.7, 90, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();
  drawTarotCard(ctx, -90, -56 + bob + Math.sin(t * 3.2) * 5, -0.26, '#1e1b4b', gold, 'moon');
  drawTarotCard(ctx, 90, -58 + bob + Math.cos(t * 2.9) * 5, 0.24, '#3b0764', gold, 'sun');
  drawTarotCard(ctx, 84, 6 + bob * 0.6 + Math.sin(t * 3.6) * 4, 0.14, '#1e1b4b', violetHi, 'star');

  // Sweeping mystic violet Esoterica capelet behind torso (normal) or sheer stardust wrap (shiny)
  if (!sh) {
    spPoly(
      ctx,
      [
        [-38, -46 + bob],
        [38, -46 + bob],
        [62 + sway * 0.5, 42 + bob * 0.5],
        [32, 32 + bob * 0.5],
        [0, 44 + bob * 0.5],
        [-32, 32 + bob * 0.5],
        [-62 + sway * 0.5, 42 + bob * 0.5],
      ],
      obsidian,
      INK,
      4.6,
    );
    spLine(ctx, -56 + sway * 0.4, 34 + bob * 0.5, 0, 40 + bob * 0.5, gold, 3.6);
    spLine(ctx, 0, 40 + bob * 0.5, 56 + sway * 0.4, 34 + bob * 0.5, gold, 3.6);
    spLine(ctx, -38, -28 + bob, -48 + sway * 0.3, 24 + bob * 0.5, violetHi, 3.0);
    spLine(ctx, 38, -28 + bob, 48 + sway * 0.3, 24 + bob * 0.5, violetHi, 3.0);
  } else {
    spPoly(
      ctx,
      [
        [-52, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-42 + sway * 0.6, 66],
        [-72 + sway * 0.7, 56],
      ],
      'rgba(192, 132, 252, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [52, 8 + bob * 0.6],
        [26, 2 + bob * 0.6],
        [42 + sway * 0.6, 66],
        [72 + sway * 0.7, 56],
      ],
      'rgba(192, 132, 252, 0.42)',
      INK,
      3.8,
    );
    spFourPointStar(ctx, -54 + sway * 0.4, 34, 4.4, gold);
    spFourPointStar(ctx, 54 + sway * 0.4, 40, 4.2, '#ffffff');
    spFourPointStar(ctx, -46 + sway * 0.5, 52, 3.6, violetHi);
    spFourPointStar(ctx, 46 + sway * 0.5, 22, 3.6, gold);
  }

  // Sculpted hourglass legs & gothic laced ankle boots / gold sandals (flush y = 100)
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-7, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-44, 30 + bob * 0.45],
    ],
    sh ? skin : '#2d243f',
    INK,
    4.4,
  );
  spPoly(
    ctx,
    [
      [7, 20 + bob * 0.45],
      [38, 18 + bob * 0.45],
      [44, 30 + bob * 0.45],
      [42, 60],
      [10, 62],
    ],
    sh ? skin : '#2d243f',
    INK,
    4.4,
  );
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#4c3e6b');
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#4c3e6b');

  // Subtle mesh seam lines on dark goth tights in normal mode
  if (!sh) {
    spLine(ctx, -38, 40 + bob * 0.25, -10, 44 + bob * 0.2, obsidian, 2.2);
    spLine(ctx, 10, 44 + bob * 0.2, 38, 40 + bob * 0.25, obsidian, 2.2);
  }

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : obsidian, INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : obsidian, INK, 4.4);
  if (!sh) {
    spLine(ctx, -36, 65, -18, 71, violetHi, 3.0);
    spLine(ctx, 18, 71, 36, 65, violetHi, 3.0);
    spLine(ctx, -35, 77, -19, 83, violetHi, 3.0);
    spLine(ctx, 19, 83, 35, 77, violetHi, 3.0);
  } else {
    spLine(ctx, -40, 72, -16, 78, gold, 3.6);
    spLine(ctx, 16, 78, 40, 72, gold, 3.6);
    spEllipse(ctx, -28, 75, 4, 4, violetHi, INK, 1.8);
    spEllipse(ctx, 28, 75, 4, 4, violetHi, INK, 1.8);
  }
  spVbox(ctx, -46, 87, 29, 13, obsidian, INK);
  spVbox(ctx, 17, 87, 29, 13, obsidian, INK);
  spPx(ctx, -44, 96, 25, 3, gold);
  spPx(ctx, 19, 96, 25, 3, gold);

  // Curvy hourglass hips & Esoterica crescent belt / amethyst bikini bottoms
  spPoly(
    ctx,
    [
      [-28, 4 + bob * 0.7],
      [28, 4 + bob * 0.7],
      [48, 20 + bob * 0.5],
      [34, 34 + bob * 0.45],
      [0, 30 + bob * 0.45],
      [-34, 34 + bob * 0.45],
      [-48, 20 + bob * 0.5],
    ],
    violet,
    INK,
    4.6,
  );
  spPx(ctx, -38, 10 + bob * 0.6, 76, 6, goldDark);
  spEllipse(ctx, 0, 13 + bob * 0.6, 10, 9, gold, INK, 3.0);
  spEllipse(ctx, 3, 12 + bob * 0.6, 6, 7, violet, null); // crescent clasp
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  } else {
    spPx(ctx, -28, 11 + bob * 0.6, 5, 4, gold);
    spPx(ctx, 23, 11 + bob * 0.6, 5, 4, gold);
  }

  // Slender waist / toned midriff
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : violet,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
    spLine(ctx, -16, -6 + bob * 0.9, -12, 3 + bob * 0.7, skinHi, 2.6);
  } else {
    spLine(ctx, 0, -14 + bob, 0, 6 + bob * 0.7, gold, 3.2);
    spLine(ctx, -12, -8 + bob * 0.9, 12, -8 + bob * 0.9, violetHi, 2.4);
  }

  // Upper torso & hourglass bust
  spPoly(
    ctx,
    [
      [-34, -46 + bob],
      [34, -46 + bob],
      [38, -22 + bob],
      [23, -10 + bob],
      [-23, -10 + bob],
      [-38, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? violet : obsidian, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? violet : obsidian, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, violetHi, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, violetHi, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, gold, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, gold, 4.0);
    // Beaded Esoterica tarot necklace & tiny crescent charm
    spEllipse(ctx, 0, -24 + bob, 6.5, 6.5, gold, INK, 2.6);
    spEllipse(ctx, -8, -44 + bob, 3, 3, violetHi, INK, 1.4);
    spEllipse(ctx, 0, -40 + bob, 3.5, 3.5, gold, INK, 1.6);
    spEllipse(ctx, 8, -44 + bob, 3, 3, violetHi, INK, 1.4);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    spPx(ctx, -11, -53 + bob, 22, 4, obsidian); // choker
    spPx(ctx, -2, -53 + bob, 4, 4, rose);
  } else {
    // DISTINCT BACK VIEW: Giant golden tarot Sunburst Wheel sigil on capelet / shiny tie
    if (!sh) {
      spPoly(ctx, [[-40, -44 + bob], [40, -44 + bob], [44, -4 + bob], [-44, -4 + bob]], violet, INK, 4.4);
      spEllipse(ctx, 0, -24 + bob, 14, 14, gold, INK, 3.4);
      spEllipse(ctx, 0, -24 + bob, 7, 7, obsidian, null);
      spFourPointStar(ctx, 0, -24 + bob, 8.5, violetHi);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, gold, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
      spEllipse(ctx, 0, -24 + bob, 8, 8, violetHi, gold, 2.6);
    }
  }

  // Slender arms w/ stacked crystal bracelets & raised tarot reading pose
  spPoly(ctx, [[-38, -42 + bob], [-58, -22 + bob], [-60, 8 + bob], [-44, 12 + bob], [-40, 2 + bob], [-44, -20 + bob]], skin, INK, 4.2);
  spPx(ctx, -58, -6 + bob, 14, 5, gold);
  spPx(ctx, -58, 0 + bob, 14, 5, violetHi);
  spPoly(ctx, [[38, -42 + bob], [58, -26 + bob], [74, -20 + bob], [70, -4 + bob], [50, -10 + bob], [42, -22 + bob]], skin, INK, 4.2);
  spPx(ctx, 60, -20 + bob, 12, 5, gold);
  spPx(ctx, 56, -14 + bob, 12, 5, violetHi);
  // Active floating crystal aura diamond held above right hand
  spPoly(ctx, [[76, -34 + bob + pulse * 3], [86, -46 + bob + pulse * 3], [96, -34 + bob + pulse * 3], [86, -22 + bob + pulse * 3]], violetHi, INK, 3.0);
  spFourPointStar(ctx, 86, -34 + bob + pulse * 3, 6.2, '#ffffff');

  // Sculpted head + spiky Blade-Runner platinum-blonde pixie mullet!
  spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-38, -86 + bob],
      [-46, -106 + bob],
      [-26, -120 + bob],
      [0, -124 + bob],
      [28, -118 + bob],
      [46, -104 + bob],
      [38, -82 + bob],
      [32, -58 + bob],
      [18, -90 + bob],
      [0, -96 + bob],
      [-18, -90 + bob],
      [-32, -58 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  // Feathered spiky fringe highlights & subtle ear cuffs
  spPx(ctx, -20, -114 + bob, 40, 6, hairHi);
  spLine(ctx, -38, -102 + bob, -24, -112 + bob, hairMid, 4.0);
  spLine(ctx, 24, -112 + bob, 38, -100 + bob, hairMid, 4.0);
  spEllipse(ctx, -32, -74 + bob, 5, 7, gold, INK, 2.2); // silver/gold hoop earrings
  spEllipse(ctx, 32, -74 + bob, 5, 7, gold, INK, 2.2);

  if (isBack) {
    // Full spiky blonde mullet nape view
    spPoly(
      ctx,
      [
        [-36, -104 + bob],
        [36, -104 + bob],
        [42, -62 + bob],
        [24, -46 + bob],
        [0, -54 + bob],
        [-24, -46 + bob],
        [-42, -62 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPx(ctx, -24, -92 + bob, 48, 6, hairHi);
    spLine(ctx, -26, -68 + bob, 26, -68 + bob, hairShade, 3.6);
    spEllipse(ctx, 0, -58 + bob, 9, 6, violetHi, INK, 2.4); // back hair clip
  } else {
    // Iconic Pris-style smudged dark goth eyeliner, soft violet-blue eyes & gentle oracle smile
    spPx(ctx, -24, -85 + bob, 19, 13, '#1e1b2e'); // smokey eyeshadow halo
    spPx(ctx, 5, -85 + bob, 19, 13, '#1e1b2e');
    spPx(ctx, -20, -82 + bob, 12, 9, '#f8fafc');
    spPx(ctx, 8, -82 + bob, 12, 9, '#f8fafc');
    spPx(ctx, -16, -81 + bob, 7, 7, '#6366f1');
    spPx(ctx, 11, -81 + bob, 7, 7, '#6366f1');
    spPx(ctx, -14, -79 + bob, 3, 3, INK);
    spPx(ctx, 13, -79 + bob, 3, 3, INK);
    spPx(ctx, -19, -81 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -81 + bob, 3, 3, '#ffffff');
    spEllipse(ctx, -21, -69 + bob, 6, 3.5, 'rgba(244, 114, 182, 0.45)', null);
    spEllipse(ctx, 21, -69 + bob, 6, 3.5, 'rgba(244, 114, 182, 0.45)', null);
    spLine(ctx, -8, -62 + bob, 8, -62 + bob, '#a21caf', 3.6);
  }
  if (sh) {
    // Gold tarot star hairpin clip in shiny beachwear mode
    spFourPointStar(ctx, 24, -104 + bob, 9.0, gold);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. FALLING DEVIL — Primal Fear / Gravity Chef (4x Rig)
// ---------------------------------------------------------------------------
export const drawFallingDevil: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.2) * 3.8;
  const sway = Math.sin(t * 1.7) * 5.0;
  const floatHead = Math.sin(t * 3.1) * 4.2;
  const pulse = Math.sin(t * 5.4);

  const skin = sh ? '#ece7eb' : '#e5e7eb';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#f8fafc';

  const burgundy = sh ? '#9f1239' : '#450a0a';
  const burgundyHi = sh ? '#e11d48' : '#7f1d1d';
  const ivory = '#f8fafc';
  const apronShade = '#cbd5e1';
  const orange = '#f97316';
  const orangeHi = '#fdba74';
  const gold = '#facc15';
  const steel = '#cbd5e1';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 82, 20, 101, orange);
  spGlowAura(ctx, 0, -8 + bob, 124, orange, 0.16);

  // Orbiting inverted gravity halo ring & floating porcelain bistro plate
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = orange;
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.ellipse(0, -46 + bob * 0.6, 94, 24, -0.14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Floating upside-down plate & cloche gleam
  spEllipse(ctx, -86, -42 + bob + Math.sin(t * 2.9) * 5, 18, 7, ivory, INK, 3.0);
  spEllipse(ctx, -86, -46 + bob + Math.sin(t * 2.9) * 5, 11, 5, apronShade, INK, 2.0);
  spFourPointStar(ctx, -92, -62 + bob + pulse * 2.0, 6.2, orangeHi);

  // Iconic tattered crimson-obsidian multi-drape gravity wings behind chef silhouette
  spPoly(
    ctx,
    [
      [-24, -38 + bob],
      [-76, -80 + bob + sway * 0.4],
      [-108, -42 + bob + sway * 0.6],
      [-86, -8 + bob + sway * 0.4],
      [-98, 22 + bob + sway * 0.5],
      [-56, 12 + bob],
      [-24, -8 + bob],
    ],
    burgundy,
    INK,
    4.6,
  );
  spLine(ctx, -38, -28 + bob, -96, -42 + bob + sway * 0.5, burgundyHi, 3.4);
  spLine(ctx, -40, -14 + bob, -86, 12 + bob + sway * 0.4, orange, 2.8);

  spPoly(
    ctx,
    [
      [24, -38 + bob],
      [76, -80 + bob - sway * 0.4],
      [108, -42 + bob - sway * 0.6],
      [86, -8 + bob - sway * 0.4],
      [98, 22 + bob - sway * 0.5],
      [56, 12 + bob],
      [24, -8 + bob],
    ],
    burgundy,
    INK,
    4.6,
  );
  spLine(ctx, 38, -28 + bob, 96, -42 + bob - sway * 0.5, burgundyHi, 3.4);
  spLine(ctx, 40, -14 + bob, 86, 12 + bob - sway * 0.4, orange, 2.8);

  // Long sculpted legs & crisp white chef trousers / shiny sheer ruby apron wrap
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-7, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-44, 30 + bob * 0.45],
    ],
    sh ? skin : ivory,
    INK,
    4.4,
  );
  spPoly(
    ctx,
    [
      [7, 20 + bob * 0.45],
      [38, 18 + bob * 0.45],
      [44, 30 + bob * 0.45],
      [42, 60],
      [10, 62],
    ],
    sh ? skin : ivory,
    INK,
    4.4,
  );
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, sh ? skinHi : apronShade);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, sh ? skinHi : apronShade);

  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-24, 2 + bob * 0.6],
        [-40 + sway * 0.5, 66],
        [-70 + sway * 0.7, 56],
      ],
      'rgba(225, 29, 72, 0.44)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 8 + bob * 0.6],
        [24, 2 + bob * 0.6],
        [40 + sway * 0.5, 66],
        [70 + sway * 0.7, 56],
      ],
      'rgba(225, 29, 72, 0.44)',
      INK,
      3.8,
    );
  }

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : ivory, INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : ivory, INK, 4.4);
  spVbox(ctx, -46, 87, 29, 13, sh ? ivory : '#18181b', INK);
  spVbox(ctx, 17, 87, 29, 13, sh ? ivory : '#18181b', INK);
  spPx(ctx, -44, 96, 25, 3, orange);
  spPx(ctx, 19, 96, 25, 3, orange);

  // Curvy hourglass hips & chef apron skirt / bistro burgundy bikini bottoms
  spPoly(
    ctx,
    [
      [-28, 4 + bob * 0.7],
      [28, 4 + bob * 0.7],
      [48, 20 + bob * 0.5],
      [34, 34 + bob * 0.45],
      [0, 30 + bob * 0.45],
      [-34, 34 + bob * 0.45],
      [-48, 20 + bob * 0.5],
    ],
    sh ? burgundy : ivory,
    INK,
    4.6,
  );
  if (!sh) {
    spPoly(ctx, [[-26, 12 + bob * 0.6], [26, 12 + bob * 0.6], [36, 54], [-36, 54]], ivory, INK, 4.4);
    spLine(ctx, -30, 48, 30, 48, orange, 3.6);
    spLine(ctx, -18, 18 + bob * 0.5, -24, 50, apronShade, 3.0);
    spLine(ctx, 18, 18 + bob * 0.5, 24, 50, apronShade, 3.0);
    spPx(ctx, -36, 10 + bob * 0.6, 72, 6, burgundy);
  } else {
    spPx(ctx, -38, 10 + bob * 0.6, 76, 6, ivory);
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Slender waist / toned midriff
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : burgundy,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    // Double-breasted white chef buttons
    spEllipse(ctx, -8, -8 + bob * 0.9, 2.8, 2.8, gold, INK, 1.4);
    spEllipse(ctx, 8, -8 + bob * 0.9, 2.8, 2.8, gold, INK, 1.4);
    spEllipse(ctx, -8, 1 + bob * 0.8, 2.8, 2.8, gold, INK, 1.4);
    spEllipse(ctx, 8, 1 + bob * 0.8, 2.8, 2.8, gold, INK, 1.4);
  }

  // Upper torso & hourglass bust
  spPoly(
    ctx,
    [
      [-34, -46 + bob],
      [34, -46 + bob],
      [38, -22 + bob],
      [23, -10 + bob],
      [-23, -10 + bob],
      [-38, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? ivory : burgundy, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? ivory : burgundy, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? apronShade : burgundyHi, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? apronShade : burgundyHi, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? burgundyHi : orange, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? burgundyHi : orange, 4.0);
    // Double-breasted apron bib & crimson neckerchief bow
    if (!sh) {
      spPoly(ctx, [[-14, -42 + bob], [14, -42 + bob], [12, -12 + bob], [-12, -12 + bob]], ivory, INK, 3.4);
      spEllipse(ctx, -6, -34 + bob, 2.6, 2.6, gold, INK, 1.4);
      spEllipse(ctx, 6, -34 + bob, 2.6, 2.6, gold, INK, 1.4);
      spEllipse(ctx, -6, -22 + bob, 2.6, 2.6, gold, INK, 1.4);
      spEllipse(ctx, 6, -22 + bob, 2.6, 2.6, gold, INK, 1.4);
    }
    spEllipse(ctx, 0, -45 + bob, 7, 5, burgundyHi, INK, 2.4);
    spVbox(ctx, -10, -56 + bob, 20, 10, burgundy, INK); // stylized clean collar band (zero gore!)
    spLine(ctx, -10, -56 + bob, 10, -56 + bob, orange, 2.6);
  } else {
    // DISTINCT BACK VIEW: Giant tied white chef apron bow & trailing sashes!
    spPoly(ctx, [[0, 2 + bob * 0.7], [-32, -14 + bob * 0.7], [-28, 18 + bob * 0.6]], ivory, INK, 4.0);
    spPoly(ctx, [[0, 2 + bob * 0.7], [32, -14 + bob * 0.7], [28, 18 + bob * 0.6]], ivory, INK, 4.0);
    spEllipse(ctx, 0, 2 + bob * 0.7, 9, 9, orange, INK, 3.2);
    spLine(ctx, -28, -26 + bob, 28, -26 + bob, ivory, 4.4);
    spFourPointStar(ctx, 0, -26 + bob, 8.0, gold);
  }

  // Arms: left resting gracefully, right brandishing gleaming silver Chef's Cleaver!
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-58, 8 + bob], [-42, 10 + bob], [-42, -18 + bob]], sh ? skin : burgundy, INK, 4.2);
  spPx(ctx, -58, 0 + bob, 14, 6, ivory);
  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], sh ? skin : burgundy, INK, 4.2);
  spPx(ctx, 64, -20 + bob, 10, 10, ivory);

  // Gleaming oversized Chef's Cleaver sweeping up-right with gravity flare
  spPoly(
    ctx,
    [
      [68, -16 + bob],
      [112, -48 + bob],
      [120, -26 + bob],
      [78, 0 + bob],
    ],
    steel,
    INK,
    4.0,
  );
  spLine(ctx, 78, -2 + bob, 118, -27 + bob, '#ffffff', 3.4); // razor blade edge
  spEllipse(ctx, 104, -36 + bob, 4, 4, '#18181b', INK, 1.8); // classic cleaver hang hole
  spLine(ctx, 62, -12 + bob, 72, -18 + bob, '#451a03', 6.4); // dark wood handle
  spFourPointStar(ctx, 118, -48 + bob, 8.0 + pulse * 2.0, orangeHi);

  // Iconic floating tilted porcelain head hovering slightly above collar (strictly T-rated!)
  const hx = 4;
  const hy = -86 + bob + floatHead * 0.5;
  spEllipse(ctx, hx, hy, 28, 26, skin, INK, 4.8);
  // Flowing dark raven hair sweeping cleanly around floating porcelain head
  spPoly(
    ctx,
    [
      [hx - 34, hy - 8],
      [hx - 28, hy - 34],
      [hx, hy - 36],
      [hx + 28, hy - 32],
      [hx + 34, hy - 6],
      [hx + 30, hy + 20],
      [hx + 16, hy - 8],
      [hx - 14, hy - 8],
      [hx - 30, hy + 20],
    ],
    '#18121e',
    INK,
    4.6,
  );
  spPx(ctx, hx - 18, hy - 28, 34, 5, '#4c3e5e');
  // Subtle glowing amber gravity ring between collar and hovering head
  spLine(ctx, -12, -57 + bob, 12, -57 + bob, orangeHi, 2.8);

  if (isBack) {
    spPoly(
      ctx,
      [
        [hx - 32, hy - 22],
        [hx + 32, hy - 22],
        [hx + 36, hy + 20],
        [hx, hy + 26],
        [hx - 36, hy + 20],
      ],
      '#18121e',
      INK,
      4.6,
    );
    spPx(ctx, hx - 22, hy - 10, 44, 6, '#4c3e5e');
    spEllipse(ctx, hx, hy + 16, 8, 5, orange, INK, 2.4);
  } else {
    // Eerie serene doll-like glowing amber eyes & polite "Bon Appétit" smile
    spLine(ctx, hx - 20, hy - 4, hx - 6, hy - 3, INK, 4.4);
    spLine(ctx, hx + 6, hy - 3, hx + 20, hy - 4, INK, 4.4);
    spPx(ctx, hx - 17, hy - 1, 10, 7, '#fff7ed');
    spPx(ctx, hx + 7, hy - 1, 10, 7, '#fff7ed');
    spPx(ctx, hx - 14, hy, 5, 5, orange);
    spPx(ctx, hx + 10, hy, 5, 5, orange);
    spPx(ctx, hx - 12, hy + 2, 2, 2, INK);
    spPx(ctx, hx + 12, hy + 2, 2, 2, INK);
    spLine(ctx, hx - 8, hy + 15, hx + 8, hy + 14, burgundyHi, 3.4);
  }
  if (sh) {
    // Crisp white mini chef-hat ribbon clip tucked cleanly inside y >= -32
    spEllipse(ctx, hx - 18, hy - 31, 10, 7, ivory, INK, 2.8);
    spPx(ctx, hx - 25, hy - 28, 14, 4, burgundyHi);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. URAUME — Frost Calm / Sukuna's Retainer (4x Rig)
// ---------------------------------------------------------------------------
export const drawUraume: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 3.0;
  const sway = Math.sin(t * 1.8) * 4.8;
  const pulse = Math.sin(t * 5.0);

  const skin = '#fef4f4';
  const skinShade = spAdj(skin, 0.88);
  const skinHi = '#ffffff';

  const hair = '#e2e8f0';
  const hairHi = '#ffffff';
  const streak = '#be123c'; // signature Uraume crimson side streak!

  const robe = sh ? '#0284c7' : '#f8fafc';
  const robeShade = sh ? '#0369a1' : '#cbd5e1';
  const navy = '#1e293b';
  const ice = '#7dd3fc';
  const iceDeep = '#38bdf8';
  const iceBright = '#e0f2fe';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, iceDeep);
  spGlowAura(ctx, 0, -6 + bob, 122, ice, sh ? 0.22 : 0.17);

  // Swirling Frost Calm ice-crystal halo & orbiting jagged icicles!
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = iceBright;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, -48 + bob * 0.6, 88, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.restore();
  drawIceShard(ctx, -90, -52 + bob + Math.sin(t * 3.4) * 5, 11, 24, -0.35, ice, iceBright);
  drawIceShard(ctx, 90, -56 + bob + Math.cos(t * 3.0) * 5, 12, 26, 0.32, iceDeep, iceBright);
  drawIceShard(ctx, -78, 8 + bob * 0.5, 9, 18, -0.5, iceBright, '#ffffff');
  spFourPointStar(ctx, -92, -80 + bob + pulse * 2.0, 5.8, '#ffffff');
  spFourPointStar(ctx, 92, -24 + bob - pulse * 2.0, 6.2, iceBright);

  // Flowing draped Frost Calm monk robe hem (normal) or sheer glacier frost sarong (shiny)
  if (!sh) {
    spPoly(
      ctx,
      [
        [-28, 6 + bob * 0.7],
        [28, 6 + bob * 0.7],
        [56 + sway * 0.4, 62],
        [24, 66],
        [-24, 66],
        [-56 + sway * 0.4, 62],
      ],
      robe,
      INK,
      4.6,
    );
    spLine(ctx, -48 + sway * 0.35, 56, 48 + sway * 0.35, 56, iceDeep, 4.4);
    spLine(ctx, -18, 12 + bob * 0.6, -32 + sway * 0.3, 60, robeShade, 3.4);
    spLine(ctx, 18, 12 + bob * 0.6, 32 + sway * 0.3, 60, robeShade, 3.4);
  } else {
    spPoly(
      ctx,
      [
        [-50, 10 + bob * 0.6],
        [-26, 4 + bob * 0.6],
        [-44 + sway * 0.6, 68],
        [-74 + sway * 0.7, 56],
      ],
      'rgba(125, 211, 252, 0.46)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 10 + bob * 0.6],
        [26, 4 + bob * 0.6],
        [44 + sway * 0.6, 68],
        [74 + sway * 0.7, 56],
      ],
      'rgba(125, 211, 252, 0.46)',
      INK,
      3.8,
    );
    spFourPointStar(ctx, -56 + sway * 0.4, 38, 4.5, '#ffffff');
    spFourPointStar(ctx, 56 + sway * 0.4, 28, 4.2, iceBright);
  }

  // Sculpted hourglass legs & crisp traditional zori sandals / white tabi socks (flush y = 100)
  if (sh) {
    spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], skin, INK, 4.4);
    spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], skin, INK, 4.4);
    spPx(ctx, -36, 28 + bob * 0.35, 8, 24, skinHi);
    spPx(ctx, 28, 28 + bob * 0.35, 8, 24, skinHi);
    spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], skin, INK, 4.2);
    spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], skin, INK, 4.2);
    spLine(ctx, -38, 76, -18, 79, iceBright, 3.4); // pearl anklet
    spEllipse(ctx, 28, 78, 4, 4, '#ffffff', INK, 1.8);
  } else {
    spPoly(ctx, [[-34, 62], [-14, 62], [-16, 90], [-34, 90]], robe, INK, 4.4);
    spPoly(ctx, [[14, 62], [34, 62], [34, 90], [16, 90]], robe, INK, 4.4);
  }
  spVbox(ctx, -40, 88, 28, 12, sh ? iceDeep : navy, INK);
  spVbox(ctx, 12, 88, 28, 12, sh ? iceDeep : navy, INK);
  spPx(ctx, -38, 96, 24, 3, iceBright);
  spPx(ctx, 14, 96, 24, 3, iceBright);

  // Curvy hips & slate-navy obi sash / icy cerulean bikini bottoms
  spPoly(
    ctx,
    [
      [-28, 4 + bob * 0.7],
      [28, 4 + bob * 0.7],
      [48, 20 + bob * 0.5],
      [34, 34 + bob * 0.45],
      [0, 30 + bob * 0.45],
      [-34, 34 + bob * 0.45],
      [-48, 20 + bob * 0.5],
    ],
    sh ? robe : navy,
    INK,
    4.6,
  );
  spPx(ctx, -36, 10 + bob * 0.6, 72, 6, ice);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, '#ffffff', 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, '#ffffff', 4.2);
  } else {
    spVbox(ctx, -10, 8 + bob * 0.6, 20, 10, iceBright, INK);
  }

  // Slender waist / toned midriff
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : robe,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spLine(ctx, -18, -12 + bob, 14, 6 + bob * 0.7, navy, 4.0); // crossed kimono wrap
  }

  // Upper torso & hourglass bust
  spPoly(
    ctx,
    [
      [-34, -46 + bob],
      [34, -46 + bob],
      [38, -22 + bob],
      [23, -10 + bob],
      [-23, -10 + bob],
      [-38, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, robe, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, robe, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, iceBright, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, iceBright, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? iceBright : navy, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? iceBright : navy, 4.0);
    if (!sh) {
      spLine(ctx, -20, -44 + bob, 2, -14 + bob, navy, 4.4);
      spLine(ctx, 20, -44 + bob, -2, -14 + bob, navy, 4.4);
    }
    spFourPointStar(ctx, 0, -24 + bob, 6.8, sh ? '#ffffff' : iceDeep);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
  } else {
    // DISTINCT BACK VIEW: Trailing obi frost-bow + crystalline snowflake mandala crest!
    spPoly(ctx, [[0, 2 + bob * 0.7], [-30, -14 + bob * 0.7], [-26, 20 + bob * 0.6]], ice, INK, 3.8);
    spPoly(ctx, [[0, 2 + bob * 0.7], [30, -14 + bob * 0.7], [26, 20 + bob * 0.6]], ice, INK, 3.8);
    spEllipse(ctx, 0, 2 + bob * 0.7, 9, 9, '#ffffff', INK, 3.0);
    spLine(ctx, -28, -24 + bob, 28, -24 + bob, sh ? '#ffffff' : navy, 4.2);
    spFourPointStar(ctx, 0, -26 + bob, 11.0, iceBright);
  }

  // Arms: wide draped kimono sleeves in normal, sculpted bare arms summoning frost lotus in shiny!
  if (!sh) {
    spPoly(ctx, [[-38, -42 + bob], [-64, -18 + bob], [-54, 22 + bob], [-36, 12 + bob], [-42, -18 + bob]], robe, INK, 4.2);
    spPoly(ctx, [[38, -42 + bob], [64, -18 + bob], [54, 22 + bob], [36, 12 + bob], [42, -18 + bob]], robe, INK, 4.2);
    spLine(ctx, -60, 12 + bob, -40, 14 + bob, iceDeep, 4.0);
    spLine(ctx, 40, 14 + bob, 60, 12 + bob, iceDeep, 4.0);
  } else {
    spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-58, 6 + bob], [-42, 8 + bob], [-42, -18 + bob]], skin, INK, 4.2);
    spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], skin, INK, 4.2);
  }
  // Floating glowing Frost Calm ice-lotus prism above right palm!
  drawIceShard(ctx, 80, -34 + bob + pulse * 2.5, 10, 16, 0, iceBright, '#ffffff');
  drawIceShard(ctx, 68, -28 + bob + pulse * 2.5, 7, 12, -0.6, ice, iceBright);
  drawIceShard(ctx, 92, -28 + bob + pulse * 2.5, 7, 12, 0.6, ice, iceBright);

  // Sculpted head + sleek white asymmetrical bob & SIGNATURE CRIMSON SIDE STREAK!
  spEllipse(ctx, 0, -82 + bob, 30, 29, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -118 + bob],
      [0, -122 + bob],
      [32, -118 + bob],
      [38, -84 + bob],
      [34, -56 + bob],
      [20, -86 + bob],
      [0, -94 + bob],
      [-20, -86 + bob],
      [-34, -56 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  // Crisp snow-white hair gloss + Uraume's iconic crimson streak curving down the right!
  spPx(ctx, -20, -112 + bob, 36, 6, hairHi);
  spPoly(
    ctx,
    [
      [18, -112 + bob],
      [30, -104 + bob],
      [34, -58 + bob],
      [22, -60 + bob],
      [22, -92 + bob],
    ],
    streak,
    INK,
    2.8,
  );

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -104 + bob],
        [36, -104 + bob],
        [38, -56 + bob],
        [0, -48 + bob],
        [-38, -56 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPx(ctx, -24, -92 + bob, 48, 6, hairHi);
    spPoly(ctx, [[16, -102 + bob], [32, -100 + bob], [34, -58 + bob], [18, -56 + bob]], streak, INK, 2.6);
    spFourPointStar(ctx, -18, -98 + bob, 7.5, iceBright);
  } else {
    // Cool stoic crimson-rose eyes & composed deadpan mouth
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.6);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.6);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, -16, -80 + bob, 7, 7, streak);
    spPx(ctx, 11, -80 + bob, 7, 7, streak);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
    spLine(ctx, -7, -62 + bob, 7, -62 + bob, '#be123c', 3.4);
  }
  if (sh) {
    // Tiny sparkling snowflake hairclip
    spFourPointStar(ctx, -24, -102 + bob, 8.5, '#ffffff');
  }

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH15: Record<string, BespokeSpriteDrawer> = {
  cp_boss_misty: drawMisty,
  csm_boss_falling: drawFallingDevil,
  jjk_boss_uraume: drawUraume,
};

/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XI (Batch 12: Set 2 Anime Blades & Hunters)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Shinobu Kocho (`kny_boss_shinobu`): Insect Hashira w/ butterfly hair ornament, flowing
 *     ivory-to-teal-and-lavender butterfly-wing haori, needle Nichirin blade & orbiting wisteria
 *     butterflies. Shiny: Wisteria-lilac & teal butterfly halter bikini w/ sheer wing wrap.
 *   - Quanxi (`csm_boss_quanxi`): First Devil Hunter w/ long platinum ponytail, black eyepatch,
 *     tailored dark suit, curved dao katana & glowing cyan crossbow bolt arcs. Shiny: Ice-cyan &
 *     black sporty halter bikini w/ translucent resort wrap & chilled drink.
 *   - Yachiru Unohana (`bl_boss_unohana`): First Kenpachi w/ glossy jet-black hair (braided plait
 *     normal / unbound scarred Kenpachi shiny), white 4th Division Captain haori w/ crimson obi &
 *     swirling Bankai Minazuki blade arcs. Shiny: Crimson-and-ivory halter bikini w/ sheer wrap.
 */
import {
  spAdj,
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
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

const INK = '#0d111b';

// Small stylized butterfly helper for Shinobu
function drawButterfly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  wingA: string,
  wingB: string,
  flap: number,
): void {
  const s = r * (0.65 + 0.35 * Math.abs(Math.cos(flap)));
  spPoly(
    ctx,
    [
      [cx, cy],
      [cx - s * 1.1, cy - s * 0.9],
      [cx - s * 1.3, cy + s * 0.1],
      [cx - s * 0.4, cy + s * 0.6],
    ],
    wingA,
    INK,
    2.6,
  );
  spPoly(
    ctx,
    [
      [cx, cy],
      [cx + s * 1.1, cy - s * 0.9],
      [cx + s * 1.3, cy + s * 0.1],
      [cx + s * 0.4, cy + s * 0.6],
    ],
    wingB,
    INK,
    2.6,
  );
  spPx(ctx, cx - 2, cy - r * 0.45, 4, r * 0.9, INK);
}

// ---------------------------------------------------------------------------
// 1. SHINOBU KOCHO — Insect Hashira (4x Rig)
// ---------------------------------------------------------------------------
export const drawShinobu: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.8) * 3.4;
  const sway = Math.sin(t * 2.0) * 5.0;
  const pulse = Math.sin(t * 4.8);

  const skin = sh ? '#f6d5be' : '#f8e0cf';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = spMix(skin, '#ffffff', 0.36);

  const hair = '#18142b';
  const hairTip = sh ? '#e879f9' : '#a855f7';
  const hairHi = '#c084fc';

  const corps = sh ? '#7e22ce' : '#1e1b3a';
  const corpsHi = sh ? '#a855f7' : '#312e81';
  const teal = sh ? '#2dd4bf' : '#5eead4';
  const wisteria = sh ? '#e879f9' : '#c084fc';
  const wingIvory = sh ? '#fdf4ff' : '#f8fafc';
  const gold = '#fde047';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 76, 19, 101, wisteria);
  spGlowAura(ctx, 0, -6 + bob, 118, wisteria, 0.16);

  // Orbiting glowing wisteria butterflies
  const bx1 = -88 + Math.cos(t * 2.1) * 8;
  const by1 = -58 + bob + Math.sin(t * 3.0) * 10;
  const bx2 = 88 + Math.sin(t * 1.8) * 7;
  const by2 = -20 + bob + Math.cos(t * 2.6) * 9;
  drawButterfly(ctx, bx1, by1, 16, wisteria, teal, t * 6.2);
  drawButterfly(ctx, bx2, by2, 13, teal, wisteria, t * 5.4 + 1.2);

  // Flowing butterfly-wing haori backdrop (sheer scalloped wrap in shiny)
  ctx.save();
  if (sh) ctx.globalAlpha = 0.68;
  spPoly(
    ctx,
    [
      [-38, -44 + bob],
      [-76 - sway * 0.4, -18 + bob],
      [-92 + sway * 0.5, 42 + bob * 0.5],
      [-58 + sway * 0.4, 58 + bob * 0.4],
      [-28, 32 + bob * 0.5],
    ],
    wingIvory,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [38, -44 + bob],
      [76 + sway * 0.4, -18 + bob],
      [92 - sway * 0.5, 42 + bob * 0.5],
      [58 - sway * 0.4, 58 + bob * 0.4],
      [28, 32 + bob * 0.5],
    ],
    wingIvory,
    INK,
    4.6,
  );
  // Signature scalloped mint-teal & lavender butterfly wing tips
  spPoly(
    ctx,
    [
      [-86 + sway * 0.3, 18 + bob * 0.6],
      [-92 + sway * 0.5, 42 + bob * 0.5],
      [-58 + sway * 0.4, 58 + bob * 0.4],
      [-52 + sway * 0.3, 28 + bob * 0.5],
    ],
    teal,
    INK,
    3.6,
  );
  spPoly(
    ctx,
    [
      [86 - sway * 0.3, 18 + bob * 0.6],
      [92 - sway * 0.5, 42 + bob * 0.5],
      [58 - sway * 0.4, 58 + bob * 0.4],
      [52 - sway * 0.3, 28 + bob * 0.5],
    ],
    teal,
    INK,
    3.6,
  );
  // Pink-lavender inner wing dots & dark vein lines
  spLine(ctx, -44, -20 + bob, -76 + sway * 0.3, 30 + bob * 0.5, INK, 3.2);
  spLine(ctx, 44, -20 + bob, 76 - sway * 0.3, 30 + bob * 0.5, INK, 3.2);
  spEllipse(ctx, -70 + sway * 0.3, 42 + bob * 0.5, 8, 6, wisteria, INK, 2.8);
  spEllipse(ctx, 70 - sway * 0.3, 42 + bob * 0.5, 8, 6, wisteria, INK, 2.8);
  ctx.restore();

  // Rear dark hair silhouette (tucked bob w/ purple tips)
  spPoly(
    ctx,
    [
      [-46, -104 + bob],
      [46, -104 + bob],
      [52, -52 + bob],
      [34, -38 + bob],
      [-34, -38 + bob],
      [-52, -52 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  spPx(ctx, -46, -62 + bob, 14, 16, hairTip);
  spPx(ctx, 32, -62 + bob, 14, 16, hairTip);

  // Sculpted hourglass legs & butterfly kyahan wraps / lavender sandals (flush y = 100)
  spPoly(
    ctx,
    [
      [-36, 18 + bob * 0.45],
      [-7, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-44, 30 + bob * 0.45],
    ],
    sh ? skin : '#17152f',
    INK,
    4.4,
  );
  spPoly(
    ctx,
    [
      [7, 20 + bob * 0.45],
      [36, 18 + bob * 0.45],
      [44, 30 + bob * 0.45],
      [42, 60],
      [10, 62],
    ],
    sh ? skin : '#17152f',
    INK,
    4.4,
  );
  spPx(ctx, -36, 28 + bob * 0.35, 7, 24, sh ? skinHi : corpsHi);
  spPx(ctx, 29, 28 + bob * 0.35, 7, 24, sh ? skinHi : corpsHi);

  if (!sh) {
    // White butterfly-patterned kyahan calf wraps & zori sandals
    spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], '#f1f5f9', INK, 4.4);
    spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], '#f1f5f9', INK, 4.4);
    spLine(ctx, -40, 68, -14, 72, teal, 4.0);
    spLine(ctx, 14, 72, 40, 68, teal, 4.0);
    spLine(ctx, -39, 80, -15, 84, wisteria, 3.8);
    spLine(ctx, 15, 84, 39, 80, wisteria, 3.8);
    spVbox(ctx, -45, 89, 28, 11, '#f8fafc', INK);
    spVbox(ctx, 17, 89, 28, 11, '#f8fafc', INK);
    spPx(ctx, -42, 91, 22, 4, wisteria);
    spPx(ctx, 20, 91, 22, 4, wisteria);
  } else {
    spPoly(ctx, [[-40, 58], [-14, 58], [-19, 91], [-39, 91]], skin, INK, 4.2);
    spPoly(ctx, [[14, 58], [40, 58], [39, 91], [19, 91]], skin, INK, 4.2);
    spVbox(ctx, -44, 89, 27, 11, wisteria, INK);
    spVbox(ctx, 17, 89, 27, 11, wisteria, INK);
    spPx(ctx, -41, 91, 21, 3, gold);
    spPx(ctx, 20, 91, 21, 3, gold);
  }

  // Wide feminine hips & hakama skirt / lavender-teal butterfly bikini bottoms
  spPoly(
    ctx,
    [
      [-26, 6 + bob * 0.7],
      [26, 6 + bob * 0.7],
      [48, 22 + bob * 0.5],
      [34, 38 + bob * 0.45],
      [0, 34 + bob * 0.45],
      [-34, 38 + bob * 0.45],
      [-48, 22 + bob * 0.5],
    ],
    corps,
    INK,
    4.6,
  );
  if (!sh) {
    // Crisp white Corps belt + butterfly scabbard strap
    spPx(ctx, -38, 8 + bob * 0.65, 76, 8, '#f8fafc');
    spVbox(ctx, -9, 7 + bob * 0.65, 18, 10, '#cbd5e1', INK);
  } else {
    spLine(ctx, -48, 20 + bob * 0.5, -34, 12 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 20 + bob * 0.5, 34, 12 + bob * 0.6, gold, 4.2);
    spPx(ctx, -44, 18 + bob * 0.5, 8, 6, teal);
    spPx(ctx, 36, 18 + bob * 0.5, 8, 6, teal);
  }

  // Slender cinched waist
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 8 + bob * 0.7],
      [-22, 8 + bob * 0.7],
    ],
    sh ? skin : corps,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spPx(ctx, -3, -10 + bob, 6, 6, gold);
    spPx(ctx, -3, 0 + bob * 0.8, 6, 6, gold);
  }

  // Upper torso & bust
  spPoly(
    ctx,
    [
      [-32, -46 + bob],
      [32, -46 + bob],
      [36, -22 + bob],
      [22, -10 + bob],
      [-22, -10 + bob],
      [-36, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  if (!isBack) {
    spEllipse(ctx, -16, -25 + bob, 19, 16, corps, INK, 4.2);
    spEllipse(ctx, 16, -25 + bob, 19, 16, corps, INK, 4.2);
    spEllipse(ctx, -19, -30 + bob, 9, 5, corpsHi, null);
    spEllipse(ctx, 13, -30 + bob, 9, 5, corpsHi, null);
    if (sh) {
      spLine(ctx, -16, -40 + bob, -4, -55 + bob, teal, 4.0);
      spLine(ctx, 16, -40 + bob, 4, -55 + bob, teal, 4.0);
      spFourPointStar(ctx, 0, -24 + bob, 7, gold);
      spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    } else {
      spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
      spPx(ctx, -14, -50 + bob, 28, 7, corps);
      spPx(ctx, -3, -44 + bob, 6, 32, gold);
      // White butterfly haori lapels
      spPoly(ctx, [[-44, -46 + bob], [-20, -44 + bob], [-24, 6 + bob], [-48, 8 + bob]], wingIvory, INK, 4.4);
      spPoly(ctx, [[44, -46 + bob], [20, -44 + bob], [24, 6 + bob], [48, 8 + bob]], wingIvory, INK, 4.4);
      spLine(ctx, -20, -44 + bob, -24, 6 + bob, wisteria, 3.6);
      spLine(ctx, 20, -44 + bob, 24, 6 + bob, wisteria, 3.6);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Full Insect Hashira haori back panel + white kanji diamond emblem
      spPoly(
        ctx,
        [
          [-46, -46 + bob],
          [46, -46 + bob],
          [56 + sway * 0.4, 24 + bob],
          [-56 + sway * 0.4, 24 + bob],
        ],
        wingIvory,
        INK,
        4.8,
      );
      spLine(ctx, 0, -42 + bob, 0, 20 + bob, teal, 4.0);
      spPoly(
        ctx,
        [
          [0, -34 + bob],
          [14, -20 + bob],
          [0, -6 + bob],
          [-14, -20 + bob],
        ],
        corps,
        INK,
        3.6,
      );
      spPx(ctx, -5, -24 + bob, 10, 8, gold);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, teal, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, teal, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, teal, 3.6);
      drawButterfly(ctx, 0, -24 + bob, 11, wisteria, gold, t * 2.2);
    }
  }

  // Slender arms: left holding sheath, right extending needle-tip Stinger Nichirin Blade!
  spPoly(
    ctx,
    [
      [-38, -42 + bob],
      [-56, -20 + bob],
      [-54, 6 + bob],
      [-40, 4 + bob],
      [-42, -18 + bob],
    ],
    sh ? skin : wingIvory,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -42 + bob],
      [58, -26 + bob],
      [74, -18 + bob],
      [70, -4 + bob],
      [52, -10 + bob],
      [42, -22 + bob],
    ],
    sh ? skin : wingIvory,
    INK,
    4.2,
  );
  // Iconic Insect Hashira Stinger Nichirin Blade (slender silver needle + butterfly tsuba!)
  spPoly(ctx, [[70, -14 + bob], [114, -46 + bob], [116, -42 + bob], [74, -8 + bob]], '#e2e8f0', INK, 3.6);
  spLine(ctx, 76, -13 + bob, 112, -43 + bob, wisteria, 2.8);
  drawButterfly(ctx, 68, -11 + bob, 9.5, teal, wisteria, 0.2);
  spFourPointStar(ctx, 116, -45 + bob, 7.5 + pulse * 2.2, teal);

  // Sculpted head + Shinobu's bob + iconic butterfly hairpin clip!
  spEllipse(ctx, 0, -82 + bob, 31, 30, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -118 + bob],
      [0, -124 + bob],
      [32, -118 + bob],
      [38, -84 + bob],
      [34, -56 + bob],
      [20, -82 + bob],
      [4, -92 + bob],
      [-16, -78 + bob],
      [-34, -58 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -110 + bob, 36, 7, hairHi);
  // Iconic purple-teal butterfly hair ornament on back-right crown
  drawButterfly(ctx, 26, -108 + bob, 16, wisteria, teal, 0.4 + Math.sin(t * 4) * 0.12);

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
    spPx(ctx, -34, -64 + bob, 68, 8, hairTip);
    spPx(ctx, -24, -92 + bob, 48, 7, hairHi);
    drawButterfly(ctx, 0, -56 + bob, 18, wisteria, teal, 0.35);
  } else {
    // Serene violet Hashira eyes with white lower sheen & warm composed smile
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.8);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.8);
    spPx(ctx, -20, -81 + bob, 12, 10, '#f8fafc');
    spPx(ctx, 8, -81 + bob, 12, 10, '#f8fafc');
    spPx(ctx, -17, -80 + bob, 8, 8, '#6d28d9');
    spPx(ctx, 10, -80 + bob, 8, 8, '#6d28d9');
    spPx(ctx, -17, -75 + bob, 8, 3, '#e879f9');
    spPx(ctx, 10, -75 + bob, 8, 3, '#e879f9');
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, -24, -69 + bob, 9, 5, 'rgba(232, 121, 249, 0.36)');
    spPx(ctx, 15, -69 + bob, 9, 5, 'rgba(232, 121, 249, 0.36)');
    spLine(ctx, -8, -63 + bob, 8, -63 + bob, '#db2777', 3.6);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. QUANXI — First Devil Hunter / Crossbow Hybrid (4x Rig)
// ---------------------------------------------------------------------------
export const drawQuanxi: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.4) * 3.2;
  const sway = Math.sin(t * 1.8) * 5.4;
  const pulse = Math.sin(t * 5.0);

  const skin = sh ? '#f1cfb0' : '#f3d6bd';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = spMix(skin, '#ffffff', 0.32);

  const hair = sh ? '#f8fafc' : '#f1f5f9';
  const hairShade = '#cbd5e1';
  const hairHi = '#ffffff';

  const suit = sh ? '#0f172a' : '#111827';
  const suitHi = sh ? '#334155' : '#273449';
  const shirt = '#f8fafc';
  const cyan = '#38bdf8';
  const cyanHi = '#bae6fd';
  const steel = '#cbd5e1';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 76, 19, 101, cyan);
  spGlowAura(ctx, 0, -6 + bob, 114, cyan, 0.14);

  // Subtle floating Crossbow Hybrid arc behind shoulders
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(0, -48 + bob * 0.6, 86, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();
  ctx.restore();
  // Floating crossbow bolt tips & kinetic sparks
  spPoly(ctx, [[-86, -42 + bob], [-72, -48 + bob], [-72, -36 + bob]], cyanHi, INK, 3.0);
  spPoly(ctx, [[86, -42 + bob], [72, -48 + bob], [72, -36 + bob]], cyanHi, INK, 3.0);
  spFourPointStar(ctx, -88, -42 + bob, 5.2 + pulse * 1.4, cyan);
  spFourPointStar(ctx, 88, -42 + bob, 5.2 - pulse * 1.4, cyanHi);

  // Long sweeping platinum ponytail cascading behind torso
  spPoly(
    ctx,
    [
      [-18, -96 + bob],
      [18, -96 + bob],
      [34 + sway * 0.5, -24 + bob],
      [18 + sway * 0.8, 36 + bob * 0.5],
      [-6 + sway * 0.6, 20 + bob * 0.6],
      [-26 + sway * 0.4, -40 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -6 + sway * 0.25, -72 + bob, 14, 52, hairShade);
  spLine(ctx, 8 + sway * 0.35, -74 + bob, 14 + sway * 0.6, 12 + bob * 0.5, hairHi, 4.0);

  // Shiny fluttering open white resort shirt cape
  if (sh) {
    spPoly(
      ctx,
      [
        [-48, -42 + bob],
        [-28, -38 + bob],
        [-44 + sway * 0.6, 54],
        [-72 + sway * 0.7, 46],
      ],
      'rgba(248, 250, 252, 0.68)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [48, -42 + bob],
        [28, -38 + bob],
        [44 + sway * 0.6, 54],
        [72 + sway * 0.7, 46],
      ],
      'rgba(248, 250, 252, 0.68)',
      INK,
      3.8,
    );
  }

  // Sculpted long athletic legs & sleek boots (flush y = 100)
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-6, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-44, 30 + bob * 0.45],
    ],
    sh ? skin : suit,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [6, 20 + bob * 0.45],
      [38, 18 + bob * 0.45],
      [44, 30 + bob * 0.45],
      [42, 60],
      [10, 62],
    ],
    sh ? skin : suit,
    INK,
    4.6,
  );
  spPx(ctx, -36, 28 + bob * 0.35, 8, 26, sh ? skinHi : suitHi);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 26, sh ? skinHi : suitHi);

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 91], [-40, 91]], sh ? skin : '#0b0f19', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 91], [17, 91]], sh ? skin : '#0b0f19', INK, 4.4);
  spVbox(ctx, -46, 87, 29, 13, '#0b0f19', INK);
  spVbox(ctx, 17, 87, 29, 13, '#0b0f19', INK);
  spPx(ctx, -44, 97, 25, 3, cyan);
  spPx(ctx, 19, 97, 25, 3, cyan);

  // Curvy hips & tailored belt / sporty cyan-black bikini bottoms
  spPoly(
    ctx,
    [
      [-26, 4 + bob * 0.7],
      [26, 4 + bob * 0.7],
      [46, 18 + bob * 0.5],
      [34, 34 + bob * 0.45],
      [0, 30 + bob * 0.45],
      [-34, 34 + bob * 0.45],
      [-46, 18 + bob * 0.5],
    ],
    suit,
    INK,
    4.6,
  );
  if (!sh) {
    spPx(ctx, -36, 12 + bob * 0.55, 72, 6, '#334155');
    spVbox(ctx, -8, 10 + bob * 0.55, 16, 10, steel, INK);
  } else {
    spLine(ctx, -46, 18 + bob * 0.5, -34, 10 + bob * 0.6, cyan, 4.4);
    spLine(ctx, 46, 18 + bob * 0.5, 34, 10 + bob * 0.6, cyan, 4.4);
  }

  // Slender athletic waist / bare midriff
  spPoly(
    ctx,
    [
      [-23, -14 + bob],
      [23, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : suit,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
    spLine(ctx, -16, -6 + bob * 0.9, -12, 3 + bob * 0.7, skinHi, 2.8);
  } else {
    spPoly(ctx, [[-8, -14 + bob], [8, -14 + bob], [5, 6 + bob * 0.7], [-5, 6 + bob * 0.7]], shirt, INK, 3.0);
    spPx(ctx, -2, -14 + bob, 4, 16, '#090d16'); // crisp Public Safety black tie
  }

  // Upper torso & hourglass silhouette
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
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? cyan : suit, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? cyan : suit, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? cyanHi : suitHi, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? cyanHi : suitHi, null);
    spVbox(ctx, -11, -59 + bob, 22, 15, skin, INK);
    if (!sh) {
      // Crisp Public Safety white shirt collar, black tie, blazer lapels & ID badge
      spPoly(ctx, [[-14, -46 + bob], [14, -46 + bob], [8, -26 + bob], [-8, -26 + bob]], shirt, INK, 3.4);
      spPx(ctx, -3, -44 + bob, 6, 18, '#090d16');
      spPoly(ctx, [[-48, -46 + bob], [-16, -46 + bob], [-24, -6 + bob], [-46, -6 + bob]], suit, INK, 4.4);
      spPoly(ctx, [[48, -46 + bob], [16, -46 + bob], [24, -6 + bob], [46, -6 + bob]], suit, INK, 4.4);
      spLine(ctx, -16, -44 + bob, -23, -18 + bob, suitHi, 3.6);
      spLine(ctx, 16, -44 + bob, 23, -18 + bob, suitHi, 3.6);
      spVbox(ctx, 25, -34 + bob, 12, 8, shirt, INK); // Public Safety ID badge
      spPx(ctx, 27, -32 + bob, 8, 2, cyan);
      spEllipse(ctx, -20, -14 + bob, 2.8, 2.8, steel, INK, 1.5); // blazer buttons
      spEllipse(ctx, -20, -24 + bob, 2.8, 2.8, steel, INK, 1.5);
    } else {
      spLine(ctx, -16, -42 + bob, -4, -55 + bob, suit, 4.2);
      spLine(ctx, 16, -42 + bob, 4, -55 + bob, suit, 4.2);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Tailored Public Safety blazer back + diagonal katana scabbard
      spPoly(
        ctx,
        [
          [-48, -46 + bob],
          [48, -46 + bob],
          [48, -4 + bob],
          [-48, -4 + bob],
        ],
        suit,
        INK,
        4.8,
      );
      spLine(ctx, 0, -44 + bob, 0, -8 + bob, suitHi, 3.8);
      spLine(ctx, -36, -44 + bob, 32, 10 + bob, '#334155', 7.0);
      spLine(ctx, -36, -44 + bob, 32, 10 + bob, cyan, 2.4);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, suit, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, suit, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, suit, 3.6);
    }
  }

  // Arms: left resting on hip / sword scabbard, right holding curved Dao Katana!
  spPoly(
    ctx,
    [
      [-38, -42 + bob],
      [-58, -20 + bob],
      [-60, 8 + bob],
      [-44, 14 + bob],
      [-38, 6 + bob],
      [-48, -2 + bob],
      [-44, -22 + bob],
    ],
    sh ? skin : suit,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -42 + bob],
      [58, -24 + bob],
      [74, -18 + bob],
      [70, -2 + bob],
      [50, -8 + bob],
      [42, -22 + bob],
    ],
    sh ? skin : suit,
    INK,
    4.2,
  );
  // Curved Quanxi Dao Katana sweeping up-right
  spPoly(
    ctx,
    [
      [68, -14 + bob],
      [112, -52 + bob],
      [116, -44 + bob],
      [74, -4 + bob],
    ],
    steel,
    INK,
    4.0,
  );
  spLine(ctx, 74, -12 + bob, 110, -48 + bob, cyanHi, 3.0);
  spPx(ctx, 64, -16 + bob, 10, 8, '#334155');
  spFourPointStar(ctx, 114, -49 + bob, 7.5 + pulse * 2.0, cyan);

  // Sculpted head + platinum swept bangs + iconic black eyepatch!
  spEllipse(ctx, 0, -82 + bob, 31, 30, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -88 + bob],
      [-30, -120 + bob],
      [0, -124 + bob],
      [30, -118 + bob],
      [38, -86 + bob],
      [30, -64 + bob],
      [18, -90 + bob],
      [-4, -94 + bob],
      [-20, -76 + bob],
      [-34, -64 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -18, -114 + bob, 36, 7, hairHi);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -104 + bob],
        [36, -104 + bob],
        [36, -58 + bob],
        [0, -50 + bob],
        [-36, -58 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spEllipse(ctx, 0, -66 + bob, 14, 12, '#090d16', INK, 3.6); // ponytail tie band
    spPx(ctx, -24, -92 + bob, 48, 7, hairHi);
  } else {
    // Cool stoic left eye + signature black right-eye eyepatch!
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.6);
    spPx(ctx, -20, -81 + bob, 12, 9, '#f8fafc');
    spPx(ctx, -16, -80 + bob, 7, 7, '#475569');
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, -18, -80 + bob, 2, 2, '#ffffff');
    // Black eyepatch + diagonal strap across right eye
    spLine(ctx, -24, -94 + bob, 30, -74 + bob, '#090d16', 4.4);
    spPoly(
      ctx,
      [
        [4, -87 + bob],
        [27, -86 + bob],
        [24, -70 + bob],
        [6, -71 + bob],
      ],
      '#090d16',
      INK,
      3.8,
    );
    // Cool unbothered lip line
    spLine(ctx, -7, -63 + bob, 9, -64 + bob, '#9d5b5b', 3.4);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. YACHIRU UNOHANA — First Kenpachi / Minazuki (4x Rig)
// ---------------------------------------------------------------------------
export const drawUnohana: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 3.2;
  const sway = Math.sin(t * 1.9) * 4.8;
  const pulse = Math.sin(t * 4.6);

  const skin = sh ? '#f7e0d0' : '#fae6d8';
  const skinShade = spAdj(skin, 0.86);
  const skinHi = '#fff5ee';

  const hair = '#0f121e';
  const hairMid = '#1e2438';
  const hairHi = '#64748b';

  const haori = '#f8fafc';
  const shiha = '#111827';
  const crimson = '#dc2626';
  const crimsonBright = '#f87171';
  const gold = '#facc15';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, crimson);
  spGlowAura(ctx, 0, -4 + bob, 118, crimson, sh ? 0.22 : 0.16);

  // Swirling translucent Bankai Minazuki blood-crimson slash arc!
  ctx.save();
  ctx.globalAlpha = sh ? 0.62 : 0.48;
  ctx.strokeStyle = crimson;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(10, -10 + bob, 96, -Math.PI * 0.72, Math.PI * 0.22);
  ctx.stroke();
  ctx.strokeStyle = crimsonBright;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(10, -10 + bob, 90, -Math.PI * 0.64, Math.PI * 0.14);
  ctx.stroke();
  ctx.restore();

  // Glossy cascading obsidian hair backdrop (unbound Kenpachi volume in shiny)
  spPoly(
    ctx,
    [
      [-48, -106 + bob],
      [48, -106 + bob],
      [62 + sway * 0.5, -18 + bob],
      [44 + sway * 0.8, 42 + bob * 0.5],
      [0, 30 + bob * 0.5],
      [-44 + sway * 0.7, 42 + bob * 0.5],
      [-60 + sway * 0.4, -18 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -38, -94 + bob, 76, 10, hairHi);
  spPx(ctx, 28, -56 + bob, 14, 42, hairMid);

  // Shiny translucent crimson silk kimono wrap off arms
  if (sh) {
    spPoly(
      ctx,
      [
        [-52, -28 + bob],
        [-28, -22 + bob],
        [-42 + sway * 0.5, 68],
        [-74 + sway * 0.7, 58],
      ],
      'rgba(220, 38, 38, 0.52)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [52, -28 + bob],
        [28, -22 + bob],
        [42 + sway * 0.5, 68],
        [74 + sway * 0.7, 58],
      ],
      'rgba(220, 38, 38, 0.52)',
      INK,
      3.8,
    );
  }

  // Legs & white tabi / red lacquered sandals (flush y = 100)
  spPoly(
    ctx,
    [
      [-40, 18 + bob * 0.45],
      [-6, 20 + bob * 0.45],
      [-10, 62],
      [-44, 60],
      [-46, 30 + bob * 0.45],
    ],
    sh ? skin : shiha,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [6, 20 + bob * 0.45],
      [40, 18 + bob * 0.45],
      [46, 30 + bob * 0.45],
      [44, 60],
      [10, 62],
    ],
    sh ? skin : shiha,
    INK,
    4.6,
  );
  spPx(ctx, -38, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#334155');
  spPx(ctx, 30, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#334155');

  spPoly(ctx, [[-44, 58], [-12, 58], [-18, 90], [-42, 90]], sh ? skin : shiha, INK, 4.4);
  spPoly(ctx, [[12, 58], [44, 58], [42, 90], [18, 90]], sh ? skin : shiha, INK, 4.4);
  spVbox(ctx, -46, 89, 29, 11, sh ? crimson : '#f8fafc', INK);
  spVbox(ctx, 17, 89, 29, 11, sh ? crimson : '#f8fafc', INK);
  spPx(ctx, -44, 92, 25, 3, sh ? gold : crimson);
  spPx(ctx, 19, 92, 25, 3, sh ? gold : crimson);

  // Curvy hips & pleated black hakama / crimson-gold silk bikini bottoms
  spPoly(
    ctx,
    [
      [-28, 4 + bob * 0.7],
      [28, 4 + bob * 0.7],
      [50, 22 + bob * 0.5],
      [36, 38 + bob * 0.45],
      [0, 34 + bob * 0.45],
      [-36, 38 + bob * 0.45],
      [-50, 22 + bob * 0.5],
    ],
    sh ? crimson : shiha,
    INK,
    4.6,
  );
  // Crimson waist obi sash & golden knot
  spPx(ctx, -36, 8 + bob * 0.6, 72, 9, sh ? gold : crimson);
  spVbox(ctx, -9, 7 + bob * 0.6, 18, 11, sh ? crimson : gold, INK);

  // Narrow waist
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : shiha,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  }

  // Sculpted hourglass torso & bust
  spPoly(
    ctx,
    [
      [-34, -46 + bob],
      [34, -46 + bob],
      [38, -22 + bob],
      [24, -10 + bob],
      [-24, -10 + bob],
      [-38, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? crimson : shiha, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? crimson : shiha, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? crimsonBright : '#334155', null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? crimsonBright : '#334155', null);
    spVbox(ctx, -11, -59 + bob, 22, 15, skin, INK);
    if (!sh) {
      // Crisp white 4th Division Captain Haori lapels + white kimono collar
      spLine(ctx, -16, -44 + bob, 0, -22 + bob, '#f8fafc', 6.0);
      spLine(ctx, 16, -44 + bob, 0, -22 + bob, '#f8fafc', 6.0);
      spPoly(ctx, [[-48, -46 + bob], [-20, -44 + bob], [-26, 8 + bob], [-50, 10 + bob]], haori, INK, 4.6);
      spPoly(ctx, [[48, -46 + bob], [20, -44 + bob], [26, 8 + bob], [50, 10 + bob]], haori, INK, 4.6);
      spLine(ctx, -20, -44 + bob, -26, 8 + bob, crimson, 3.4);
      spLine(ctx, 20, -44 + bob, 26, 8 + bob, crimson, 3.4);
      // Signature front braided plait resting over chest!
      spPoly(ctx, [[-6, -44 + bob], [6, -44 + bob], [4, 2 + bob], [-4, 2 + bob]], hair, INK, 3.4);
      spPx(ctx, -4, -30 + bob, 8, 4, crimson);
      spPx(ctx, -4, -14 + bob, 8, 4, crimson);
    } else {
      // Iconic First Kenpachi diagonal collarbone scar!
      spLine(ctx, -14, -50 + bob, 16, -34 + bob, '#be123c', 4.0);
      spLine(ctx, -16, -42 + bob, -4, -55 + bob, gold, 4.0);
      spLine(ctx, 16, -42 + bob, 4, -55 + bob, gold, 4.0);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Iconic white Captain Haori w/ stylized 4th Division diamond emblem!
      spPoly(
        ctx,
        [
          [-48, -46 + bob],
          [48, -46 + bob],
          [56 + sway * 0.4, 26 + bob],
          [-56 + sway * 0.4, 26 + bob],
        ],
        haori,
        INK,
        4.8,
      );
      spPoly(
        ctx,
        [
          [0, -34 + bob],
          [16, -18 + bob],
          [0, -2 + bob],
          [-16, -18 + bob],
        ],
        '#0f172a',
        INK,
        3.8,
      );
      spPx(ctx, -6, -24 + bob, 12, 12, haori);
      spPx(ctx, -3, -21 + bob, 6, 6, crimson);
      spPx(ctx, -22, 6 + bob, 44, 10, crimson);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, gold, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
      spVbox(ctx, -8, -28 + bob, 16, 10, crimson, INK);
    }
  }

  // Slender arms: right wielding glowing crimson Bankai Minazuki katana!
  spPoly(
    ctx,
    [
      [-38, -42 + bob],
      [-56, -20 + bob],
      [-56, 8 + bob],
      [-40, 6 + bob],
      [-42, -18 + bob],
    ],
    sh ? skin : haori,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -42 + bob],
      [58, -26 + bob],
      [74, -18 + bob],
      [70, -2 + bob],
      [52, -8 + bob],
      [42, -22 + bob],
    ],
    sh ? skin : haori,
    INK,
    4.2,
  );
  // Bankai Minazuki blade glowing with crimson edge
  spPoly(ctx, [[70, -14 + bob], [116, -50 + bob], [118, -44 + bob], [74, -6 + bob]], crimson, INK, 4.0);
  spLine(ctx, 74, -13 + bob, 114, -46 + bob, crimsonBright, 3.2);
  spPx(ctx, 64, -16 + bob, 10, 8, gold);
  spFourPointStar(ctx, 118, -48 + bob, 8.0 + pulse * 2.0, crimsonBright);

  // Sculpted head + sleek jet-black parted bangs
  spEllipse(ctx, 0, -82 + bob, 31, 30, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -120 + bob],
      [0, -124 + bob],
      [32, -120 + bob],
      [38, -86 + bob],
      [36, -56 + bob],
      [22, -82 + bob],
      [0, -96 + bob],
      [-22, -82 + bob],
      [-36, -56 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -112 + bob, 40, 7, hairHi);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -104 + bob],
        [36, -104 + bob],
        [38, -52 + bob],
        [0, -46 + bob],
        [-38, -52 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPx(ctx, -24, -92 + bob, 48, 7, hairHi);
    spPx(ctx, -6, -70 + bob, 12, 8, crimson);
  } else {
    // Serene yet chilling violet-crimson Kenpachi eyes + composed smile
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.6);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.6);
    spPx(ctx, -20, -81 + bob, 12, 9, '#f8fafc');
    spPx(ctx, 8, -81 + bob, 12, 9, '#f8fafc');
    spPx(ctx, -16, -80 + bob, 7, 7, sh ? crimson : '#4f46e5');
    spPx(ctx, 10, -80 + bob, 7, 7, sh ? crimson : '#4f46e5');
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 12, -78 + bob, 3, 3, INK);
    spPx(ctx, -18, -80 + bob, 2, 2, '#ffffff');
    spPx(ctx, 9, -80 + bob, 2, 2, '#ffffff');
    spLine(ctx, -8, -63 + bob, 8, -63 + bob, crimson, 3.6);
  }

  spFourPointStar(ctx, -78, -46 + pulse * 4, 7.5, crimsonBright);
  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH12: Record<string, BespokeSpriteDrawer> = {
  kny_boss_shinobu: drawShinobu,
  csm_boss_quanxi: drawQuanxi,
  bl_boss_unohana: drawUnohana,
};

/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XIX (Batch 20: Set 10 Optional Boss Wildcards)
 * Upgrades existing legacy sprites in-place (routed from Batch 5, Expansion & Batch 6 — zero overlap!)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Big Mom / Charlotte Linlin (`op_boss_bigmom`): One Piece Yonko Empress w/ wild cotton-candy
 *     pink hair, towering bicorne pirate hat Napoleon (grinning face + blade), hot-pink polka-dot
 *     dress & rose mantle, flanking Homies Zeus (storm cloud) & Prometheus (blazing sun). Shiny:
 *     Totto Land Summer Resort magenta-gold halter bikini, hibiscus clasp, scalloped sarong & cool
 *     vacation shades on Napoleon, Zeus & Prometheus.
 *   - The Radiance (`hk_boss_radiance`): Hollow Knight Absolute Moth Goddess w/ 3-tier soaring
 *     ivory/gold moth wings, 3-pronged crown crest, orbiting radiant light spears, sunlit halo
 *     disc, fluffy white collar & glowing amber-orange eyes. Shiny: Solstice Sanctuary amber-gold
 *     & pearl-ivory filigree halter bikini, sunburst lotus crown clip & sheer sunrise sarong.
 *   - Gyutaro & Daki — Upper Rank 6 (`kny_boss_gyutaro`): Dual sibling showcase starring Daki
 *     foreground w/ white-to-lime hair, kanzashi pins, crimson-gold obi halter bodice & twisting
 *     floating Obi ribbons, flanked by Gyutaro w/ wild emerald-black hair & jagged crimson Blood
 *     Sickles. Shiny: Yoshiwara Summer Matsuri crimson-lime halter bikini, sheer obi sarong &
 *     blossom sparks.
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

// ---------------------------------------------------------------------------
// 1. BIG MOM (CHARLOTTE LINLIN) — Yonko Empress of Totto Land (4x Rig)
// ---------------------------------------------------------------------------
export const drawBigMomUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.1) * 2.8;
  const sway = Math.sin(t * 1.6) * 4.5;
  const floatZ = Math.sin(t * 3.1) * 5.0;
  const floatP = Math.cos(t * 2.8) * 5.0;

  const skin = sh ? '#f9d6c2' : '#f7d8c6';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = '#fff3ea';

  const hair = sh ? '#ff7ac6' : '#f472b6';
  const hairShade = '#db2777';
  const hairHi = '#fbcfe8';

  const dress = sh ? '#db2777' : '#ec4899';
  const dressDark = '#9d174d';
  const dressDot = '#fdf2f8';
  const navy = sh ? '#1e293b' : '#172554';
  const navyHi = '#334155';
  const gold = sh ? '#fde047' : '#facc15';
  const goldDark = '#a16207';
  const crimson = '#dc2626';
  const cloudCol = sh ? '#cffafe' : '#f1f5f9';
  const cloudShade = sh ? '#67e8f9' : '#94a3b8';
  const sunCol = sh ? '#fb923c' : '#f97316';
  const sunCore = sh ? '#fef08a' : '#fde047';

  // Mirror Zeus & Prometheus cleanly in back view
  const zDir = isBack ? 1 : -1;
  const pDir = -zDir;

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 94, 20, 101, hair);
  spGlowAura(ctx, pDir * 44, -40 + bob, 92, sunCol, 0.16);
  spGlowAura(ctx, zDir * 44, -44 + bob, 88, sh ? '#22d3ee' : '#e2e8f0', 0.14);

  // ---- Floating Homie: Zeus (Storm Cloud) ----
  const zx = zDir * 94;
  const zy = -66 + floatZ;
  spEllipse(ctx, zx, zy + 4, 22, 14, cloudShade, INK, 4.0);
  spEllipse(ctx, zx - 10, zy - 4, 13, 11, cloudCol, INK, 3.6);
  spEllipse(ctx, zx + 10, zy - 2, 13, 11, cloudCol, INK, 3.6);
  spEllipse(ctx, zx, zy - 10, 14, 11, cloudCol, INK, 3.6);
  // Crisp Zeus bolt beneath cloud
  spPoly(
    ctx,
    [
      [zx - 4, zy + 16],
      [zx + 5, zy + 16],
      [zx - 1, zy + 28],
      [zx + 6, zy + 28],
      [zx - 7, zy + 42],
      [zx - 1, zy + 30],
      [zx - 8, zy + 30],
    ],
    gold,
    INK,
    2.8,
  );
  if (!isBack) {
    if (sh) {
      spPx(ctx, zx - 11, zy - 6, 9, 5, INK);
      spPx(ctx, zx + 2, zy - 6, 9, 5, INK);
      spLine(ctx, zx - 12, zy - 4, zx + 12, zy - 4, '#38bdf8', 2.0);
    } else {
      spEllipse(ctx, zx - 6, zy - 4, 2.8, 2.8, INK, null);
      spEllipse(ctx, zx + 6, zy - 4, 2.8, 2.8, INK, null);
    }
    spLine(ctx, zx - 6, zy + 4, zx + 6, zy + 4, '#475569', 2.6);
  }

  // ---- Floating Homie: Prometheus (Blazing Sun) ----
  const px = pDir * 96;
  const py = -54 + floatP;
  // Jagged radiating fire spikes
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + t * 0.9;
    const x1 = px + Math.cos(a) * 18;
    const y1 = py + Math.sin(a) * 18;
    const x2 = px + Math.cos(a) * 28;
    const y2 = py + Math.sin(a) * 28;
    spLine(ctx, x1, y1, x2, y2, sunCol, 6.2);
    spLine(ctx, x1, y1, x2, y2, sunCore, 2.8);
  }
  spEllipse(ctx, px, py, 20, 20, sunCol, INK, 4.2);
  spEllipse(ctx, px, py, 12, 12, sunCore, null);
  if (!isBack) {
    if (sh) {
      spPx(ctx, px - 10, py - 5, 8, 5, INK);
      spPx(ctx, px + 2, py - 5, 8, 5, INK);
      spLine(ctx, px - 11, py - 3, px + 11, py - 3, '#f43f5e', 2.0);
    } else {
      spEllipse(ctx, px - 5, py - 3, 2.8, 2.8, INK, null);
      spEllipse(ctx, px + 5, py - 3, 2.8, 2.8, INK, null);
    }
    spLine(ctx, px - 7, py + 5, px + 7, py + 5, crimson, 2.8);
  }

  // ---- Wild Cotton-Candy Pink Hair Cascade ----
  spPoly(
    ctx,
    [
      [-48, -94 + bob],
      [48, -94 + bob],
      [74 + sway * 0.6, -12 + bob * 0.6],
      [62 + sway * 0.8, 44 + bob * 0.4],
      [34 + sway * 0.4, 28 + bob * 0.4],
      [0, 52 + bob * 0.4],
      [-34 + sway * 0.4, 28 + bob * 0.4],
      [-62 + sway * 0.8, 44 + bob * 0.4],
      [-74 + sway * 0.6, -12 + bob * 0.6],
    ],
    hair,
    INK,
    4.8,
  );
  spLine(ctx, -38, -56 + bob, -48 + sway * 0.5, 22 + bob * 0.4, hairShade, 3.2);
  spLine(ctx, 38, -56 + bob, 48 + sway * 0.5, 22 + bob * 0.4, hairShade, 3.2);
  spLine(ctx, -20, -68 + bob, 18, -68 + bob, hairHi, 3.4);

  // ---- Back cape mantle (normal) OR translucent scalloped beach sarong (shiny) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-52, -32 + bob],
        [52, -32 + bob],
        [78 + sway * 0.6, 82],
        [36 + sway * 0.4, 92],
        [0, 78],
        [-36 + sway * 0.4, 92],
        [-78 + sway * 0.6, 82],
      ],
      dressDark,
      INK,
      4.6,
    );
  } else {
    spPoly(
      ctx,
      [
        [-48, 12 + bob * 0.5],
        [-22, 10 + bob * 0.5],
        [-46 + sway * 0.8, 86],
        [-78 + sway, 72],
      ],
      'rgba(236, 72, 153, 0.44)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [48, 12 + bob * 0.5],
        [22, 10 + bob * 0.5],
        [46 + sway * 0.8, 86],
        [78 + sway, 72],
      ],
      'rgba(250, 204, 21, 0.36)',
      INK,
      3.8,
    );
    spLine(ctx, -44, 20 + bob * 0.4, -68 + sway * 0.9, 68, dressDot, 2.4);
    spLine(ctx, 44, 20 + bob * 0.4, 68 + sway * 0.9, 68, dressDot, 2.4);
  }

  // ---- Legs / Polka-dot Yonko Gown (feet flush at y = 100) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-44, 6 + bob * 0.6],
        [44, 6 + bob * 0.6],
        [64, 88],
        [32, 94],
        [0, 86],
        [-32, 94],
        [-64, 88],
      ],
      dress,
      INK,
      4.8,
    );
    // Signature cream polka-dots & scalloped hem ruffle
    for (const [dx, dy] of [
      [-32, 28],
      [0, 24],
      [32, 28],
      [-42, 54],
      [-14, 52],
      [14, 52],
      [42, 54],
      [-28, 76],
      [0, 74],
      [28, 76],
    ] as const) {
      spEllipse(ctx, dx, dy + bob * 0.35, 6.2, 6.2, dressDot, null);
    }
    spLine(ctx, -60, 86, 60, 86, dressDot, 4.0);
    // Yonko crimson/gold boots flush at y = 100
    spPoly(ctx, [[-34, 88], [-10, 88], [-8, 100], [-38, 100]], crimson, INK, 4.2);
    spPoly(ctx, [[10, 88], [34, 88], [38, 100], [8, 100]], crimson, INK, 4.2);
    spLine(ctx, -36, 95, -10, 95, gold, 3.2);
    spLine(ctx, 10, 95, 36, 95, gold, 3.2);
  } else {
    // Confident statuesque bare thighs + golden strapped platform wedges flush at y = 100
    spPoly(ctx, [[-44, 18 + bob * 0.4], [-10, 18 + bob * 0.4], [-14, 86], [-38, 86]], skin, INK, 4.6);
    spPoly(ctx, [[10, 18 + bob * 0.4], [44, 18 + bob * 0.4], [38, 86], [14, 86]], skinShade, INK, 4.6);
    spLine(ctx, -32, 28, -30, 66, skinHi, 3.0);
    spLine(ctx, 14, 34, 36, 38, gold, 3.0);
    for (const dir of [-1, 1] as const) {
      const lx = dir * 25;
      spPoly(
        ctx,
        [
          [lx - 13, 84],
          [lx + 13, 84],
          [lx + 16, 100],
          [lx - 16, 100],
        ],
        crimson,
        INK,
        4.2,
      );
      spLine(ctx, lx - 16, 95, lx + 16, 95, gold, 4.2);
      spEllipse(ctx, lx, 87, 4.0, 4.0, dressDot, INK, 1.8);
    }
  }

  // ---- Torso: Regal Yonko Silhouette (normal gown OR tropical halter bikini) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-48, -46 + bob],
        [48, -46 + bob],
        [40, 8 + bob * 0.6],
        [46, 18 + bob * 0.5],
        [-46, 18 + bob * 0.5],
        [-40, 8 + bob * 0.6],
      ],
      dress,
      INK,
      4.8,
    );
    // Golden Yonko sash belt
    spLine(ctx, -44, 6 + bob * 0.6, 44, 6 + bob * 0.6, gold, 6.2);
    spEllipse(ctx, 0, 6 + bob * 0.6, 8.5, 8.5, crimson, INK, 3.2);
    // Pearl necklace & lapel accents
    if (!isBack) {
      spPoly(
        ctx,
        [
          [-38, -46 + bob],
          [38, -46 + bob],
          [22, -24 + bob * 0.85],
          [0, -14 + bob * 0.8],
          [-22, -24 + bob * 0.85],
        ],
        skin,
        INK,
        3.8,
      );
      for (const pxOff of [-16, -8, 0, 8, 16]) {
        spEllipse(ctx, pxOff, -34 + bob + Math.abs(pxOff) * 0.25, 4.2, 4.2, dressDot, INK, 1.8);
      }
    } else {
      spPoly(ctx, [[-18, -38 + bob], [18, -38 + bob], [10, 4 + bob * 0.6], [-10, 4 + bob * 0.6]], dressDark, INK, 3.6);
      spLine(ctx, -38, -44 + bob, 38, -44 + bob, gold, 3.6);
    }
  } else {
    spPoly(
      ctx,
      [
        [-44, -46 + bob],
        [44, -46 + bob],
        [36, 8 + bob * 0.6],
        [46, 24 + bob * 0.4],
        [-46, 24 + bob * 0.4],
        [-36, 8 + bob * 0.6],
      ],
      skin,
      INK,
      4.6,
    );
    if (!isBack) {
      // Magenta & tropical-gold halter bikini top w/ hibiscus clasp
      spPoly(ctx, [[-34, -31 + bob], [-5, -26 + bob], [-8, -8 + bob * 0.85], [-35, -12 + bob * 0.85]], dress, INK, 4.0);
      spPoly(ctx, [[34, -31 + bob], [5, -26 + bob], [8, -8 + bob * 0.85], [35, -12 + bob * 0.85]], dress, INK, 4.0);
      spLine(ctx, -32, -13 + bob * 0.85, -10, -10 + bob * 0.85, gold, 3.8);
      spLine(ctx, 10, -10 + bob * 0.85, 32, -13 + bob * 0.85, gold, 3.8);
      spLine(ctx, -24, -31 + bob, -10, -46 + bob, gold, 3.2);
      spLine(ctx, 24, -31 + bob, 10, -46 + bob, gold, 3.2);
      spFourPointStar(ctx, 0, -17 + bob * 0.85, 8.2, gold);
      spEllipse(ctx, 0, -17 + bob * 0.85, 3.6, 3.6, crimson, INK, 1.8);
      // Matching scalloped polka-dot bottom
      spPoly(
        ctx,
        [
          [-44, 10 + bob * 0.5],
          [44, 10 + bob * 0.5],
          [24, 28 + bob * 0.4],
          [0, 34 + bob * 0.4],
          [-24, 28 + bob * 0.4],
        ],
        dress,
        INK,
        4.2,
      );
      spLine(ctx, -40, 13 + bob * 0.5, 40, 13 + bob * 0.5, gold, 3.6);
      spEllipse(ctx, -22, 18 + bob * 0.45, 3.8, 3.8, dressDot, null);
      spEllipse(ctx, 22, 18 + bob * 0.45, 3.8, 3.8, dressDot, null);
    } else {
      spLine(ctx, 0, -40 + bob, 0, 10 + bob * 0.6, skinShade, 2.8);
      spLine(ctx, -34, -22 + bob * 0.9, 34, -22 + bob * 0.9, gold, 3.8);
      spPoly(ctx, [[0, -22 + bob * 0.9], [-14, -30 + bob * 0.9], [-11, -14 + bob * 0.9]], dress, INK, 2.8);
      spPoly(ctx, [[0, -22 + bob * 0.9], [14, -30 + bob * 0.9], [11, -14 + bob * 0.9]], dress, INK, 2.8);
      spEllipse(ctx, 0, -22 + bob * 0.9, 4.2, 4.2, gold, INK, 1.8);
      spPoly(
        ctx,
        [
          [-44, 10 + bob * 0.5],
          [44, 10 + bob * 0.5],
          [30, 30 + bob * 0.4],
          [0, 24 + bob * 0.4],
          [-30, 30 + bob * 0.4],
        ],
        dress,
        INK,
        4.2,
      );
      spLine(ctx, -40, 13 + bob * 0.5, 40, 13 + bob * 0.5, gold, 3.6);
    }
  }

  // ---- Arms + golden rings ----
  spPoly(ctx, [[-44, -40 + bob], [-60, -30 + bob], [-68, -2 + bob * 0.7], [-52, 2 + bob * 0.7]], sh ? skin : dress, INK, 4.4);
  spPoly(ctx, [[44, -40 + bob], [60, -30 + bob], [68, -2 + bob * 0.7], [52, 2 + bob * 0.7]], sh ? skin : dress, INK, 4.4);
  spEllipse(ctx, -60, 0 + bob * 0.7, 9.0, 9.0, skin, INK, 3.6);
  spEllipse(ctx, 60, 0 + bob * 0.7, 9.0, 9.0, skin, INK, 3.6);
  spLine(ctx, -66, -2 + bob * 0.7, -54, -2 + bob * 0.7, gold, 3.2);
  spLine(ctx, 54, -2 + bob * 0.7, 66, -2 + bob * 0.7, gold, 3.2);

  // ---- Head & Iconic Face ----
  spEllipse(ctx, 0, -76 + bob, 32, 30, skin, INK, 4.6);
  if (!isBack) {
    // Fierce lined eyes + scarlet lipstick grin
    spEllipse(ctx, -12, -74 + bob, 7.6, 6.2, '#ffffff', INK, 3.2);
    spEllipse(ctx, 12, -74 + bob, 7.6, 6.2, '#ffffff', INK, 3.2);
    spEllipse(ctx, -12, -73 + bob, 4.2, 4.6, INK, null);
    spEllipse(ctx, 12, -73 + bob, 4.2, 4.6, INK, null);
    spPx(ctx, -14, -76 + bob, 3, 3, '#ffffff');
    spPx(ctx, 10, -76 + bob, 3, 3, '#ffffff');
    spLine(ctx, -22, -82 + bob, -5, -79 + bob, INK, 4.6);
    spLine(ctx, 5, -79 + bob, 22, -82 + bob, INK, 4.6);
    // Bold scarlet Mama-Mama grin
    spPoly(ctx, [[-16, -61 + bob], [16, -61 + bob], [11, -52 + bob], [-11, -52 + bob]], '#ffffff', crimson, 3.4);
    spLine(ctx, -13, -57 + bob, 13, -57 + bob, INK, 2.0);
    // Rosy cheeks
    spEllipse(ctx, -21, -64 + bob, 5.5, 3.2, '#fb7185', null);
    spEllipse(ctx, 21, -64 + bob, 5.5, 3.2, '#fb7185', null);
    if (sh) {
      // Chic pink heart-tint sunglasses perched near brow
      spLine(ctx, -24, -84 + bob, 24, -84 + bob, gold, 3.0);
      spEllipse(ctx, -12, -84 + bob, 7.2, 5.0, '#f43f5e', gold, 2.2);
      spEllipse(ctx, 12, -84 + bob, 7.2, 5.0, '#f43f5e', gold, 2.2);
    }
  } else {
    spPoly(ctx, [[-34, -80 + bob], [34, -80 + bob], [38, -32 + bob], [0, -22 + bob], [-38, -32 + bob]], hair, INK, 4.6);
    spLine(ctx, -16, -78 + bob, -18, -32 + bob, hairShade, 3.2);
    spLine(ctx, 16, -78 + bob, 18, -32 + bob, hairShade, 3.2);
  }

  // ---- Towering Bicorne Pirate Hat: NAPOLEON ----
  spPoly(
    ctx,
    [
      [-64, -92 + bob],
      [-40, -132 + bob],
      [0, -142 + bob],
      [40, -132 + bob],
      [64, -92 + bob],
      [34, -96 + bob],
      [0, -90 + bob],
      [-34, -96 + bob],
    ],
    navy,
    INK,
    4.8,
  );
  // Gold pirate brim trim
  spLine(ctx, -56, -96 + bob, 0, -94 + bob, gold, 4.0);
  spLine(ctx, 0, -94 + bob, 56, -96 + bob, gold, 4.0);
  spLine(ctx, -32, -126 + bob, 32, -126 + bob, navyHi, 3.0);
  // Crimson side plume feather
  spPoly(ctx, [[38, -124 + bob], [68 + sway * 0.4, -142 + bob], [58 + sway * 0.3, -110 + bob]], crimson, INK, 3.6);
  if (!isBack) {
    // Napoleon's expressive skull emblem & eyes
    spEllipse(ctx, 0, -114 + bob, 12, 10, dressDot, INK, 3.2);
    if (sh) {
      spPx(ctx, -9, -118 + bob, 8, 5, INK);
      spPx(ctx, 1, -118 + bob, 8, 5, INK);
      spLine(ctx, -10, -116 + bob, 10, -116 + bob, '#38bdf8', 1.8);
    } else {
      spEllipse(ctx, -5, -115 + bob, 2.8, 3.2, goldDark, null);
      spEllipse(ctx, 5, -115 + bob, 2.8, 3.2, goldDark, null);
    }
    spLine(ctx, -5, -109 + bob, 5, -109 + bob, INK, 2.2);
  } else {
    spEllipse(ctx, 0, -116 + bob, 10, 8, gold, INK, 3.0);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. THE RADIANCE — Absolute Moth Goddess of Light (4x Rig)
// ---------------------------------------------------------------------------
export const drawRadianceUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.2) * 3.4;
  const wingFlap = Math.sin(t * 2.5) * 6.0;
  const sway = Math.sin(t * 1.8) * 4.2;
  const pulse = Math.sin(t * 4.5);

  const ivory = '#fffef7';
  const ivoryShade = '#e7e0c9';
  const gold = sh ? '#fbbf24' : '#f59e0b';
  const goldBright = '#fef08a';
  const peach = sh ? '#fb923c' : '#ea580c';
  const coreLight = '#fef9c3';
  const aquaTip = sh ? '#38bdf8' : '#fde047';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 82, 18, 101, gold);
  spGlowAura(ctx, 0, -24 + bob, 124, goldBright, 0.22);
  spGlowAura(ctx, 0, -64 + bob, 86, peach, 0.14);

  // ---- Sunlit Concentric Halo Disc & 7 Orbiting Light Spears ----
  ctx.beginPath();
  ctx.strokeStyle = goldBright;
  ctx.lineWidth = 4.6;
  ctx.ellipse(0, -62 + bob, 64 + pulse * 2, 64 + pulse * 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = peach;
  ctx.lineWidth = 2.6;
  ctx.ellipse(0, -62 + bob, 50, 50, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI + Math.sin(t * 0.9) * 0.05;
    const x1 = Math.cos(a) * 68;
    const y1 = -62 + bob + Math.sin(a) * 68;
    const x2 = Math.cos(a) * 102;
    const y2 = -62 + bob + Math.sin(a) * 102;
    spLine(ctx, x1, y1, x2, y2, gold, 6.2);
    spLine(ctx, x1, y1, x2, y2, ivory, 2.8);
  }

  // ---- Soaring 3-Tier Ivory-and-Gold Absolute Moth Wings ----
  for (const dir of [-1, 1] as const) {
    // Upper soaring moth wing
    spPoly(
      ctx,
      [
        [dir * 20, -40 + bob],
        [dir * 92, -104 + bob + wingFlap],
        [dir * 124, -68 + bob + wingFlap * 1.15],
        [dir * 104, -18 + bob + wingFlap * 0.85],
        [dir * 32, -8 + bob],
      ],
      ivory,
      INK,
      4.6,
    );
    spLine(ctx, dir * 34, -34 + bob, dir * 108, -68 + bob + wingFlap, gold, 4.2);
    spLine(ctx, dir * 40, -24 + bob, dir * 94, -36 + bob + wingFlap * 0.9, peach, 3.0);
    // Wing eyespot jewel
    spEllipse(ctx, dir * 82, -56 + bob + wingFlap * 0.8, 9.5, 9.5, aquaTip, gold, 2.8);
    spEllipse(ctx, dir * 82, -56 + bob + wingFlap * 0.8, 4.0, 4.0, ivory, null);

    // Lower trailing moth wing
    spPoly(
      ctx,
      [
        [dir * 22, -12 + bob],
        [dir * 96, -8 + bob + wingFlap * 0.55],
        [dir * 86, 44 + bob + wingFlap * 0.65],
        [dir * 42, 32 + bob + wingFlap * 0.35],
        [dir * 18, 12 + bob],
      ],
      ivoryShade,
      INK,
      4.4,
    );
    spLine(ctx, dir * 30, 0 + bob, dir * 78, 28 + bob + wingFlap * 0.55, gold, 3.4);
  }

  // ---- Translucent Sunrise Sarong (shiny only) ----
  if (sh) {
    spPoly(
      ctx,
      [
        [-34, 14 + bob * 0.5],
        [-12, 12 + bob * 0.5],
        [-34 + sway * 0.8, 86],
        [-64 + sway, 68],
      ],
      'rgba(251, 191, 36, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [34, 14 + bob * 0.5],
        [12, 12 + bob * 0.5],
        [34 + sway * 0.8, 86],
        [64 + sway, 68],
      ],
      'rgba(56, 189, 248, 0.36)',
      INK,
      3.8,
    );
    spLine(ctx, -32, 22 + bob * 0.4, -56 + sway * 0.9, 66, goldBright, 2.2);
    spLine(ctx, 32, 22 + bob * 0.4, 56 + sway * 0.9, 66, goldBright, 2.2);
  }

  // ---- Lower Tapered Moth Silhouette (normal) OR Sculpted Legs + Heels (shiny) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-24, 10 + bob * 0.5],
        [24, 10 + bob * 0.5],
        [14, 72],
        [0, 100],
        [-14, 72],
      ],
      ivory,
      INK,
      4.6,
    );
    spLine(ctx, 0, 16 + bob * 0.5, 0, 88, gold, 3.8);
    spLine(ctx, -14, 24 + bob * 0.5, -8, 66, ivoryShade, 2.6);
    spLine(ctx, 14, 24 + bob * 0.5, 8, 66, ivoryShade, 2.6);
    // Tiny radiant hover glow beneath pointed tip
    spFourPointStar(ctx, 0, 96, 8.0 + pulse * 1.5, goldBright);
  } else {
    spPoly(ctx, [[-32, 18 + bob * 0.4], [-8, 18 + bob * 0.4], [-12, 86], [-28, 86]], ivory, INK, 4.6);
    spPoly(ctx, [[8, 18 + bob * 0.4], [32, 18 + bob * 0.4], [28, 86], [12, 86]], ivoryShade, INK, 4.6);
    for (const dir of [-1, 1] as const) {
      const lx = dir * 20;
      spPoly(ctx, [[lx - 11, 84], [lx + 11, 84], [lx + 13, 100], [lx - 13, 100]], ivory, INK, 4.2);
      spLine(ctx, lx - 13, 95, lx + 13, 95, gold, 4.0);
    }
  }

  // ---- Torso + Fluffy Snow-White Moth Collar ----
  spPoly(
    ctx,
    [
      [-32, -42 + bob],
      [32, -42 + bob],
      [22, 10 + bob * 0.6],
      [32, 22 + bob * 0.4],
      [-32, 22 + bob * 0.4],
      [-22, 10 + bob * 0.6],
    ],
    ivory,
    INK,
    4.6,
  );
  if (!sh) {
    // Fluffy layered moth-fur collar ruff
    spPoly(
      ctx,
      [
        [-38, -46 + bob],
        [38, -46 + bob],
        [44, -24 + bob * 0.85],
        [20, -14 + bob * 0.85],
        [0, -4 + bob * 0.8],
        [-20, -14 + bob * 0.85],
        [-44, -24 + bob * 0.85],
      ],
      coreLight,
      INK,
      4.4,
    );
    if (!isBack) {
      // Sacred chest sigil
      spFourPointStar(ctx, 0, -24 + bob * 0.85, 11.0, gold);
      spEllipse(ctx, 0, -24 + bob * 0.85, 4.2, 4.2, peach, null);
    } else {
      spVbox(ctx, -6, -34 + bob, 12, 34, gold, INK);
    }
  } else {
    // Amber-gold & pearl-ivory filigree halter bikini
    if (!isBack) {
      spPoly(ctx, [[-25, -30 + bob], [-4, -26 + bob], [-6, -12 + bob * 0.85], [-26, -15 + bob * 0.85]], gold, INK, 3.8);
      spPoly(ctx, [[25, -30 + bob], [4, -26 + bob], [6, -12 + bob * 0.85], [26, -15 + bob * 0.85]], gold, INK, 3.8);
      spLine(ctx, -22, -16 + bob * 0.85, -8, -14 + bob * 0.85, peach, 3.2);
      spLine(ctx, 8, -14 + bob * 0.85, 22, -16 + bob * 0.85, peach, 3.2);
      spLine(ctx, -18, -30 + bob, -8, -42 + bob, gold, 3.2);
      spLine(ctx, 18, -30 + bob, 8, -42 + bob, gold, 3.2);
      spEllipse(ctx, 0, -18 + bob * 0.85, 4.6, 4.6, aquaTip, INK, 2.0);
      spPoly(
        ctx,
        [
          [-30, 10 + bob * 0.5],
          [30, 10 + bob * 0.5],
          [16, 26 + bob * 0.4],
          [0, 31 + bob * 0.4],
          [-16, 26 + bob * 0.4],
        ],
        gold,
        INK,
        4.0,
      );
      spLine(ctx, -28, 12 + bob * 0.5, 28, 12 + bob * 0.5, peach, 3.2);
    } else {
      spLine(ctx, -24, -22 + bob * 0.9, 24, -22 + bob * 0.9, gold, 3.6);
      spPoly(ctx, [[0, -22 + bob * 0.9], [-12, -28 + bob * 0.9], [-10, -14 + bob * 0.9]], aquaTip, INK, 2.6);
      spPoly(ctx, [[0, -22 + bob * 0.9], [12, -28 + bob * 0.9], [10, -14 + bob * 0.9]], aquaTip, INK, 2.6);
      spEllipse(ctx, 0, -22 + bob * 0.9, 3.8, 3.8, goldBright, INK, 1.8);
      spPoly(
        ctx,
        [
          [-30, 10 + bob * 0.5],
          [30, 10 + bob * 0.5],
          [20, 28 + bob * 0.4],
          [0, 22 + bob * 0.4],
          [-20, 28 + bob * 0.4],
        ],
        gold,
        INK,
        4.0,
      );
    }
  }

  // ---- Iconic 3-Pronged Crown Head ----
  spPoly(
    ctx,
    [
      [-28, -62 + bob],
      [-36, -104 + bob],
      [-16, -92 + bob],
      [0, -140 + bob],
      [16, -92 + bob],
      [36, -104 + bob],
      [28, -62 + bob],
      [0, -44 + bob],
    ],
    ivory,
    INK,
    4.8,
  );
  spLine(ctx, 0, -132 + bob, 0, -82 + bob, gold, 3.6);
  // Shiny sunburst lotus hairpin on crown
  if (sh) {
    spFourPointStar(ctx, 22, -98 + bob, 9.6, aquaTip);
    spEllipse(ctx, 22, -98 + bob, 3.8, 3.8, peach, INK, 1.8);
  }
  if (!isBack) {
    // Glowing fiery orange-gold Radiance eyes
    spPoly(ctx, [[-18, -72 + bob], [-4, -64 + bob], [-8, -56 + bob], [-20, -64 + bob]], INK, INK, 2.4);
    spPoly(ctx, [[18, -72 + bob], [4, -64 + bob], [8, -56 + bob], [20, -64 + bob]], INK, INK, 2.4);
    spLine(ctx, -16, -67 + bob, -8, -62 + bob, peach, 3.8);
    spLine(ctx, 8, -62 + bob, 16, -67 + bob, peach, 3.8);
    spPx(ctx, -12, -66 + bob, 3, 3, goldBright);
    spPx(ctx, 9, -66 + bob, 3, 3, goldBright);
  } else {
    spLine(ctx, 0, -102 + bob, 0, -52 + bob, ivoryShade, 3.6);
    spEllipse(ctx, 0, -76 + bob, 8.0, 8.0, goldBright, INK, 2.8);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. GYUTARO & DAKI (UPPER 6) — Twin Sickles & Obi Ribbons (4x Rig)
// ---------------------------------------------------------------------------
export const drawGyutaroUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 2.8;
  const sway = Math.sin(t * 2.0) * 5.0;
  const pulse = Math.sin(t * 4.4);

  // Daki foreground palette
  const dSkin = sh ? '#fce7eb' : '#f8ecec';
  const dSkinShade = spAdj(dSkin, 0.84);
  const dHair = '#f8fafc';
  const dHairTip = sh ? '#34d399' : '#84cc16';
  const crimson = sh ? '#e11d48' : '#be123c';
  const magenta = sh ? '#fb7185' : '#db2777';
  const gold = sh ? '#fde047' : '#facc15';
  const limeEye = '#a3e635';

  // Gyutaro flanking sibling palette
  const gSkin = '#9ca89e';
  const gHair = '#18181b';
  const gHairTip = '#10b981';
  const blood = '#dc2626';

  const gDir = isBack ? -1 : 1;

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 96, 19, 101, dHairTip);
  spGlowAura(ctx, -12, -16 + bob, 104, magenta, 0.15);
  spGlowAura(ctx, gDir * 54, -22 + bob, 86, gHairTip, 0.14);

  // ---- Backlayer: Twisting Floating Crimson-Gold Obi Ribbons ----
  for (const dir of [-1, 1] as const) {
    spPoly(
      ctx,
      [
        [-10 + dir * 24, -18 + bob * 0.8],
        [dir * 96, -84 + bob + sway],
        [dir * 114, -58 + bob + sway * 1.15],
        [dir * 66, -12 + bob + sway * 0.7],
        [dir * 88, 36 + bob - sway * 0.8],
        [dir * 62, 54 + bob - sway * 0.6],
        [dir * 24, 8 + bob * 0.6],
      ],
      dir === -1 ? crimson : magenta,
      INK,
      4.4,
    );
    spLine(ctx, dir * 32, -22 + bob * 0.8, dir * 102, -62 + bob + sway, gold, 3.0);
  }

  // ---- Flanking Sibling: Gyutaro emerging on side w/ Twin Blood Sickles ----
  const gx = gDir * 60;
  const gy = -24 + Math.sin(t * 2.2 + 1.0) * 3.0;
  // Twin jagged crimson-and-black Blood Sickles
  spLine(ctx, gx, gy + 18, gx + gDir * 36, gy - 54, '#27272a', 5.8);
  spPoly(
    ctx,
    [
      [gx + gDir * 34, gy - 54],
      [gx + gDir * 56, gy - 84],
      [gx + gDir * 62, gy - 44],
      [gx + gDir * 44, gy - 38],
    ],
    blood,
    INK,
    4.0,
  );
  spLine(ctx, gx + gDir * 38, gy - 56, gx + gDir * 54, gy - 72, sh ? gHairTip : '#fca5a5', 2.8);
  // Gyutaro gaunt torso + spiky emerald-black hair
  spPoly(ctx, [[gx - 18, gy - 12], [gx + 18, gy - 12], [gx + 14, gy + 44], [gx - 14, gy + 44]], gSkin, INK, 4.2);
  if (sh) {
    // Festive crimson-gold matsuri shoulder wrap
    spLine(ctx, gx - 16, gy - 6, gx + 16, gy + 28, crimson, 5.2);
    spLine(ctx, gx - 16, gy - 6, gx + 16, gy + 28, gold, 2.0);
  }
  spEllipse(ctx, gx, gy - 30, 17, 17, gSkin, INK, 4.2);
  spPoly(
    ctx,
    [
      [gx - 20, gy - 30],
      [gx - 24, gy - 56],
      [gx - 8, gy - 64],
      [gx, gy - 54],
      [gx + 8, gy - 64],
      [gx + 24, gy - 56],
      [gx + 20, gy - 30],
    ],
    gHair,
    INK,
    4.0,
  );
  spLine(ctx, gx - 14, gy - 54, gx - 18, gy - 42, gHairTip, 3.2);
  spLine(ctx, gx + 14, gy - 54, gx + 18, gy - 42, gHairTip, 3.2);
  if (!isBack) {
    spEllipse(ctx, gx - 6, gy - 28, 3.4, 3.0, gold, INK, 1.8);
    spEllipse(ctx, gx + 6, gy - 28, 3.4, 3.0, gold, INK, 1.8);
    spLine(ctx, gx - 8, gy - 18, gx + 8, gy - 18, '#450a0a', 2.6);
    if (sh) {
      // Cool summer festival shades resting on forehead
      spPx(ctx, gx - 12, gy - 40, 10, 5, crimson);
      spPx(ctx, gx + 2, gy - 40, 10, 5, crimson);
    }
  } else {
    spLine(ctx, gx, gy - 8, gx, gy + 38, '#52525b', 3.0);
  }

  // ---- Foreground Focal: DAKI ----
  const dx = -gDir * 14;
  // White-to-lime cascading hair behind Daki
  spPoly(
    ctx,
    [
      [dx - 34, -92 + bob],
      [dx + 34, -92 + bob],
      [dx + 48 + sway * 0.6, 18 + bob * 0.5],
      [dx + 22 + sway * 0.4, 52 + bob * 0.4],
      [dx, 36 + bob * 0.4],
      [dx - 22 + sway * 0.4, 52 + bob * 0.4],
      [dx - 48 + sway * 0.6, 18 + bob * 0.5],
    ],
    dHair,
    INK,
    4.6,
  );
  // Toxic lime-green dyed hair tips
  spPoly(
    ctx,
    [
      [dx - 44 + sway * 0.6, 10 + bob * 0.5],
      [dx - 20 + sway * 0.4, 18 + bob * 0.4],
      [dx - 22 + sway * 0.4, 52 + bob * 0.4],
      [dx - 48 + sway * 0.6, 22 + bob * 0.5],
    ],
    dHairTip,
    INK,
    3.6,
  );
  spPoly(
    ctx,
    [
      [dx + 44 + sway * 0.6, 10 + bob * 0.5],
      [dx + 20 + sway * 0.4, 18 + bob * 0.4],
      [dx + 22 + sway * 0.4, 52 + bob * 0.4],
      [dx + 48 + sway * 0.6, 22 + bob * 0.5],
    ],
    dHairTip,
    INK,
    3.6,
  );

  // Shiny translucent obi beach sarong wrap
  if (sh) {
    spPoly(
      ctx,
      [
        [dx - 32, 16 + bob * 0.5],
        [dx - 14, 14 + bob * 0.5],
        [dx - 34 + sway * 0.8, 84],
        [dx - 62 + sway, 68],
      ],
      'rgba(225, 29, 72, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [dx + 32, 16 + bob * 0.5],
        [dx + 14, 14 + bob * 0.5],
        [dx + 34 + sway * 0.8, 84],
        [dx + 62 + sway, 68],
      ],
      'rgba(52, 211, 153, 0.40)',
      INK,
      3.8,
    );
  }

  // Slender legs + crimson/gold sandals flush at y = 100
  spPoly(ctx, [[dx - 30, 18 + bob * 0.4], [dx - 8, 18 + bob * 0.4], [dx - 12, 86], [dx - 26, 86]], dSkin, INK, 4.6);
  spPoly(ctx, [[dx + 8, 18 + bob * 0.4], [dx + 30, 18 + bob * 0.4], [dx + 26, 86], [dx + 12, 86]], dSkinShade, INK, 4.6);
  for (const dir of [-1, 1] as const) {
    const lx = dx + dir * 19;
    spPoly(ctx, [[lx - 11, 84], [lx + 11, 84], [lx + 13, 100], [lx - 13, 100]], crimson, INK, 4.2);
    spLine(ctx, lx - 13, 94, lx + 13, 94, gold, 3.6);
  }

  // Daki torso
  spPoly(
    ctx,
    [
      [dx - 30, -44 + bob],
      [dx + 30, -44 + bob],
      [dx + 22, 6 + bob * 0.6],
      [dx + 32, 24 + bob * 0.4],
      [dx - 32, 24 + bob * 0.4],
      [dx - 22, 6 + bob * 0.6],
    ],
    dSkin,
    INK,
    4.6,
  );
  if (!sh) {
    // Ornate courtesan crimson-and-gold halter obi bodice
    spPoly(ctx, [[dx - 24, -28 + bob], [dx + 24, -28 + bob], [dx + 20, -4 + bob * 0.8], [dx - 20, -4 + bob * 0.8]], crimson, INK, 4.0);
    spLine(ctx, dx - 22, -26 + bob, dx + 22, -26 + bob, gold, 3.6);
    spLine(ctx, dx - 20, -6 + bob * 0.8, dx + 20, -6 + bob * 0.8, gold, 3.6);
    spPoly(ctx, [[dx - 30, 10 + bob * 0.5], [dx + 30, 10 + bob * 0.5], [dx + 28, 32 + bob * 0.4], [dx - 28, 32 + bob * 0.4]], crimson, INK, 4.0);
    spLine(ctx, dx - 28, 13 + bob * 0.5, dx + 28, 13 + bob * 0.5, gold, 3.4);
    if (isBack) {
      // Huge ornate butterfly Obi bow knot
      spPoly(ctx, [[dx, 6 + bob * 0.6], [dx - 28, -10 + bob * 0.7], [dx - 24, 24 + bob * 0.5]], magenta, INK, 3.6);
      spPoly(ctx, [[dx, 6 + bob * 0.6], [dx + 28, -10 + bob * 0.7], [dx + 24, 24 + bob * 0.5]], magenta, INK, 3.6);
      spVbox(ctx, dx - 6, 0 + bob * 0.6, 12, 12, gold, INK);
    }
  } else {
    // Crimson-rose & toxic-lime summer halter bikini
    if (!isBack) {
      spPoly(ctx, [[dx - 24, -30 + bob], [dx - 4, -26 + bob], [dx - 6, -12 + bob * 0.85], [dx - 25, -15 + bob * 0.85]], crimson, INK, 3.8);
      spPoly(ctx, [[dx + 24, -30 + bob], [dx + 4, -26 + bob], [dx + 6, -12 + bob * 0.85], [dx + 25, -15 + bob * 0.85]], crimson, INK, 3.8);
      spLine(ctx, dx - 22, -16 + bob * 0.85, dx - 8, -14 + bob * 0.85, dHairTip, 3.4);
      spLine(ctx, dx + 8, -14 + bob * 0.85, dx + 22, -16 + bob * 0.85, dHairTip, 3.4);
      spEllipse(ctx, dx, -18 + bob * 0.85, 4.2, 4.2, gold, INK, 1.8);
      spPoly(
        ctx,
        [
          [dx - 30, 10 + bob * 0.5],
          [dx + 30, 10 + bob * 0.5],
          [dx + 16, 26 + bob * 0.4],
          [dx, 32 + bob * 0.4],
          [dx - 16, 26 + bob * 0.4],
        ],
        crimson,
        INK,
        4.0,
      );
      spLine(ctx, dx - 28, 12 + bob * 0.5, dx + 28, 12 + bob * 0.5, dHairTip, 3.2);
    } else {
      spLine(ctx, dx - 22, -22 + bob * 0.9, dx + 22, -22 + bob * 0.9, dHairTip, 3.6);
      spPoly(ctx, [[dx, -22 + bob * 0.9], [dx - 13, -29 + bob * 0.9], [dx - 10, -14 + bob * 0.9]], crimson, INK, 2.6);
      spPoly(ctx, [[dx, -22 + bob * 0.9], [dx + 13, -29 + bob * 0.9], [dx + 10, -14 + bob * 0.9]], crimson, INK, 2.6);
      spEllipse(ctx, dx, -22 + bob * 0.9, 3.6, 3.6, gold, INK, 1.8);
      spPoly(
        ctx,
        [
          [dx - 30, 10 + bob * 0.5],
          [dx + 30, 10 + bob * 0.5],
          [dx + 20, 28 + bob * 0.4],
          [dx, 22 + bob * 0.4],
          [dx - 20, 28 + bob * 0.4],
        ],
        crimson,
        INK,
        4.0,
      );
    }
  }

  // ---- Daki Head, Hairpins & Expressive Eyes ----
  spEllipse(ctx, dx, -74 + bob, 27, 27, dSkin, INK, 4.6);
  spPoly(
    ctx,
    [
      [dx - 30, -72 + bob],
      [dx - 29, -100 + bob],
      [dx, -110 + bob],
      [dx + 29, -100 + bob],
      [dx + 30, -72 + bob],
      [dx + 16, -86 + bob],
      [dx, -84 + bob],
      [dx - 16, -86 + bob],
    ],
    dHair,
    INK,
    4.4,
  );
  // Ornate pink-and-gold kanzashi hairpins
  spLine(ctx, dx - 18, -94 + bob, dx - 40, -114 + bob, gold, 3.6);
  spLine(ctx, dx + 18, -94 + bob, dx + 40, -114 + bob, gold, 3.6);
  spFourPointStar(ctx, dx - 30, -100 + bob, 8.6, magenta);
  spFourPointStar(ctx, dx + 30, -100 + bob, 8.6, sh ? dHairTip : crimson);

  if (!isBack) {
    spEllipse(ctx, dx - 11, -70 + bob, 7.6, 6.8, '#ffffff', INK, 3.0);
    spEllipse(ctx, dx + 11, -70 + bob, 7.6, 6.8, '#ffffff', INK, 3.0);
    spEllipse(ctx, dx - 11, -69 + bob, 5.0, 5.4, limeEye, null);
    spEllipse(ctx, dx + 11, -69 + bob, 5.0, 5.4, limeEye, null);
    spPx(ctx, dx - 13, -73 + bob, 3, 3, '#ffffff');
    spPx(ctx, dx + 9, -73 + bob, 3, 3, '#ffffff');
    spLine(ctx, dx - 20, -77 + bob, dx - 4, -74 + bob, INK, 4.4);
    spLine(ctx, dx + 4, -74 + bob, dx + 20, -77 + bob, INK, 4.4);
    spEllipse(ctx, dx - 17, -60 + bob, 5.2, 3.0, '#fb7185', null);
    spEllipse(ctx, dx + 17, -60 + bob, 5.2, 3.0, '#fb7185', null);
    spLine(ctx, dx - 6, -57 + bob, dx + 6, -58 + bob, crimson, 3.2);
  } else {
    spPoly(
      ctx,
      [
        [dx - 30, -78 + bob],
        [dx + 30, -78 + bob],
        [dx + 32, -36 + bob],
        [dx, -26 + bob],
        [dx - 32, -36 + bob],
      ],
      dHair,
      INK,
      4.4,
    );
  }

  // Subtle blossom / venom sparks
  spFourPointStar(ctx, -84, -42 + pulse * 5, 6.0, sh ? '#fbcfe8' : limeEye);
  spFourPointStar(ctx, 88, -18 - pulse * 5, 5.8, gold);

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH20: Record<string, BespokeSpriteDrawer> = {
  op_boss_bigmom: drawBigMomUpgraded,
  hk_boss_radiance: drawRadianceUpgraded,
  kny_boss_gyutaro: drawGyutaroUpgraded,
};

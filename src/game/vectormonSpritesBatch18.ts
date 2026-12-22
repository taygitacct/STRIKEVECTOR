/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XVII (Batch 18: Set 8 Heavy Hitters & Hell Crew)
 * Upgrades existing legacy sprites in-place (routed from Extra & Batch 9 — zero overlap!)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Sevika (`arc_boss_sevika_boss`): Zaun Heavyweight w/ scarred brow, tousled undercut bob,
 *     cropped burgundy jacket, taped right forearm & massive Jinx-built Slot-Machine mechanical
 *     left arm w/ 3 spinning jackpot reels, side crank & piston shoulder. Shiny: Last Drop
 *     Boardwalk burgundy/gold halter bikini, amber sarong & cyan-gold Neon Jackpot arm livery.
 *   - Velvette (`hh_boss_velvette`): Backbone of the Vees w/ warm brown skin, giant sculpted
 *     magenta twin pigtails & oversized bows, split pink/indigo fashion blazer, plaid mini-skirt,
 *     platform boots & floating viral selfie smartphone w/ rising heart sparks. Shiny: Pentagram
 *     Beach Influencer hot-pink & sky-blue halter bikini, pearl bows, magenta sarong & heart shades.
 *   - Lute (`hh_boss_lute`): Exorcist Lieutenant w/ wide multi-feathered angel wings, cracked
 *     tilted golden halo, horned matte-black LED helmet mask (glowing chevron eyes & grin),
 *     obsidian/white X-harness tunic & gleaming Angelic Steel Spear. Shiny: Heavenly Coastline
 *     unmasked Lute w/ silver-white angled bob, sharp golden eyes, ivory-sapphire halter bikini
 *     & translucent pearl-white angelic sarong.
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
// 1. SEVIKA — Zaun Heavyweight / Slot-Machine Arm (4x Rig)
// ---------------------------------------------------------------------------
export const drawSevikaUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 2.8;
  const sway = Math.sin(t * 1.9) * 4.0;
  const pulse = Math.sin(t * 5.2);

  const skin = sh ? '#c58c65' : '#bf845e';
  const skinShade = spAdj(skin, 0.8);
  const skinHi = '#dfb08e';

  const hair = '#1a1f2e';
  const hairMid = '#2c354c';
  const hairHi = '#4d5b7a';

  const jacket = sh ? '#7f1d1d' : '#6b1d22';
  const jacketHi = sh ? '#b91c1c' : '#9f2c33';
  const topWrap = '#e7e0d2';
  const pants = '#3b2c26';
  const pantsShade = '#241a16';
  const brass = sh ? '#fbbf24' : '#d99e26';
  const brassHi = '#fef08a';
  const steel = sh ? '#334155' : '#475569';
  const steelDark = '#1e293b';
  const armAccent = sh ? '#06b6d4' : '#a855f7';
  const armGlow = sh ? '#67e8f9' : '#f472b6';
  const gold = '#facc15';
  const red = '#dc2626';

  // Anatomically consistent side for the huge prosthetic Slot-Machine left arm
  const armDir = isBack ? -1 : 1;
  const humDir = -armDir;

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 82, 19, 101, armAccent);
  spGlowAura(ctx, armDir * 34, -8 + bob, 114, armAccent, 0.16);

  // Subtle shimmering jackpot sparks arcing off the slot-machine arm
  spFourPointStar(ctx, armDir * 98, -26 + bob + pulse * 3, 6.5, gold);
  spFourPointStar(ctx, armDir * 88, 22 + bob - pulse * 2.5, 5.2, armGlow);
  spFourPointStar(ctx, humDir * 78, -54 + bob + pulse * 2, 4.6, '#fde68a');

  // Shiny boardwalk silk sarong wrap billowing behind hips
  if (sh) {
    spPoly(
      ctx,
      [
        [-42, 18 + bob * 0.5],
        [-22, 14 + bob * 0.5],
        [-40 + sway * 0.7, 74],
        [-68 + sway * 0.85, 62],
      ],
      'rgba(217, 119, 6, 0.44)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [42, 18 + bob * 0.5],
        [22, 14 + bob * 0.5],
        [42 + sway * 0.7, 72],
        [68 + sway * 0.85, 58],
      ],
      'rgba(153, 27, 27, 0.46)',
      INK,
      3.8,
    );
    spLine(ctx, -38, 22 + bob * 0.4, -60 + sway * 0.8, 60, brassHi, 2.2);
    spLine(ctx, 38, 22 + bob * 0.4, 60 + sway * 0.8, 58, brassHi, 2.2);
  }

  // ---- Athletic legs, cargo pants (normal) / bare tanned thighs (shiny) & heavy boots ----
  if (!sh) {
    // Left cargo trouser leg
    spPoly(
      ctx,
      [
        [-38, 18 + bob * 0.4],
        [-6, 20 + bob * 0.4],
        [-10, 74],
        [-38, 74],
      ],
      pants,
      INK,
      4.6,
    );
    // Right cargo trouser leg
    spPoly(
      ctx,
      [
        [6, 20 + bob * 0.4],
        [38, 18 + bob * 0.4],
        [40, 74],
        [12, 74],
      ],
      pantsShade,
      INK,
      4.6,
    );
    // Cargo knee patches & stitch seams
    spVbox(ctx, -34, 42, 14, 15, pantsShade, INK);
    spVbox(ctx, 22, 42, 14, 15, pants, INK);
    spLine(ctx, -22, 22 + bob * 0.4, -24, 70, '#574137', 2.4);
    spLine(ctx, 24, 22 + bob * 0.4, 26, 70, '#44322a', 2.4);
    if (isBack) {
      spVbox(ctx, -31, 24, 15, 10, pantsShade, INK);
      spVbox(ctx, 16, 24, 15, 10, pants, INK);
    }
  } else {
    // Strong sculpted bare thighs + ankle wrap straps
    spPoly(
      ctx,
      [
        [-38, 16 + bob * 0.4],
        [-8, 18 + bob * 0.4],
        [-12, 72],
        [-34, 72],
      ],
      skin,
      INK,
      4.6,
    );
    spPoly(
      ctx,
      [
        [8, 18 + bob * 0.4],
        [38, 16 + bob * 0.4],
        [36, 72],
        [14, 72],
      ],
      skinShade,
      INK,
      4.6,
    );
    spLine(ctx, -28, 28, -26, 58, skinHi, 3.0);
    spLine(ctx, 26, 28, 28, 58, skinHi, 2.2);
    // Gold thigh chain accent
    spLine(ctx, 12, 34, 34, 38, brass, 2.8);
    spEllipse(ctx, 23, 36, 3.5, 3.5, armGlow, INK, 1.8);
  }

  // Heavy laced Zaun combat boots (soles strictly flush at y = 100)
  for (const dir of [-1, 1] as const) {
    const bx = dir * 24;
    spPoly(
      ctx,
      [
        [bx - 16, 68],
        [bx + 16, 68],
        [bx + 18, 92],
        [bx + 20, 100],
        [bx - 20, 100],
        [bx - 18, 92],
      ],
      steelDark,
      INK,
      4.6,
    );
    spLine(ctx, bx - 16, 94, bx + 16, 94, '#0f172a', 3.4);
    spLine(ctx, bx - 10, 74, bx + 10, 74, brass, 2.8);
    spLine(ctx, bx - 11, 82, bx + 11, 82, brass, 2.4);
    spLine(ctx, bx - 12, 70, bx - 12, 88, steel, 2.6);
  }

  // ---- Torso: muscular athletic frame ----
  spPoly(
    ctx,
    [
      [-40, -48 + bob],
      [40, -48 + bob],
      [30, 10 + bob * 0.6],
      [40, 26 + bob * 0.4],
      [-40, 26 + bob * 0.4],
      [-30, 10 + bob * 0.6],
    ],
    skin,
    INK,
    4.6,
  );
  // Subtle collarbone & abs / back musculature shading
  if (!isBack) {
    spLine(ctx, -20, -40 + bob, -6, -36 + bob, skinShade, 2.6);
    spLine(ctx, 20, -40 + bob, 6, -36 + bob, skinShade, 2.6);
    spLine(ctx, 0, -14 + bob * 0.8, 0, 8 + bob * 0.6, skinShade, 2.2);
    spLine(ctx, -10, -2 + bob * 0.7, -4, -1 + bob * 0.7, skinShade, 2.0);
    spLine(ctx, 10, -2 + bob * 0.7, 4, -1 + bob * 0.7, skinShade, 2.0);
  } else {
    spLine(ctx, 0, -42 + bob, 0, 12 + bob * 0.6, skinShade, 2.8);
    spLine(ctx, -18, -32 + bob, -8, -16 + bob * 0.8, skinShade, 2.4);
    spLine(ctx, 18, -32 + bob, 8, -16 + bob * 0.8, skinShade, 2.4);
  }

  // ---- Outfit: cropped burgundy brawler jacket & wrap (normal) OR bikini (shiny) ----
  if (!sh) {
    // Cream bandaged inner chest wrap
    spPoly(
      ctx,
      [
        [-28, -34 + bob],
        [28, -34 + bob],
        [24, -4 + bob * 0.8],
        [-24, -4 + bob * 0.8],
      ],
      topWrap,
      INK,
      4.0,
    );
    spLine(ctx, -24, -22 + bob, 24, -18 + bob, '#c9bfb0', 2.8);
    spLine(ctx, -24, -12 + bob, 22, -10 + bob, '#c9bfb0', 2.6);

    if (!isBack) {
      // Open cropped burgundy leather brawler vest flaps
      spPoly(
        ctx,
        [
          [-44, -50 + bob],
          [-16, -48 + bob],
          [-22, 6 + bob * 0.6],
          [-40, 2 + bob * 0.6],
        ],
        jacket,
        INK,
        4.6,
      );
      spPoly(
        ctx,
        [
          [44, -50 + bob],
          [16, -48 + bob],
          [22, 6 + bob * 0.6],
          [40, 2 + bob * 0.6],
        ],
        jacket,
        INK,
        4.6,
      );
      spLine(ctx, -20, -44 + bob, -26, 0 + bob * 0.6, jacketHi, 3.2);
      spLine(ctx, 20, -44 + bob, 26, 0 + bob * 0.6, jacketHi, 3.2);
      // Heavy riveted Zaun utility belt + brass buckle
      spPoly(
        ctx,
        [
          [-38, 12 + bob * 0.5],
          [38, 12 + bob * 0.5],
          [40, 26 + bob * 0.4],
          [-40, 26 + bob * 0.4],
        ],
        steelDark,
        INK,
        4.2,
      );
      spVbox(ctx, -11, 13 + bob * 0.5, 22, 12, brass, INK);
      spPx(ctx, -6, 16 + bob * 0.5, 12, 6, steelDark);
    } else {
      // Distinct back view: full riveted burgundy brawler jacket + spine harness buckle
      spPoly(
        ctx,
        [
          [-44, -50 + bob],
          [44, -50 + bob],
          [38, 8 + bob * 0.6],
          [-38, 8 + bob * 0.6],
        ],
        jacket,
        INK,
        4.6,
      );
      spLine(ctx, -32, -46 + bob, -30, 4 + bob * 0.6, jacketHi, 3.2);
      spLine(ctx, 32, -46 + bob, 30, 4 + bob * 0.6, jacketHi, 3.2);
      spLine(ctx, -28, -32 + bob, 28, -32 + bob, steelDark, 4.4);
      spVbox(ctx, -9, -37 + bob, 18, 10, brass, INK);
      // Heavy belt rear
      spPoly(
        ctx,
        [
          [-38, 12 + bob * 0.5],
          [38, 12 + bob * 0.5],
          [40, 26 + bob * 0.4],
          [-40, 26 + bob * 0.4],
        ],
        steelDark,
        INK,
        4.2,
      );
      spLine(ctx, -24, 19 + bob * 0.45, 24, 19 + bob * 0.45, brass, 2.8);
    }
  } else {
    // Shiny Last Drop Boardwalk halter bikini (burgundy + jackpot gold hardware)
    if (!isBack) {
      spLine(ctx, -22, -48 + bob, -18, -28 + bob, brass, 3.6);
      spLine(ctx, 22, -48 + bob, 18, -28 + bob, brass, 3.6);
      spPoly(
        ctx,
        [
          [-32, -26 + bob],
          [-6, -34 + bob],
          [-2, -12 + bob * 0.8],
          [-30, -10 + bob * 0.8],
        ],
        red,
        INK,
        4.0,
      );
      spPoly(
        ctx,
        [
          [32, -26 + bob],
          [6, -34 + bob],
          [2, -12 + bob * 0.8],
          [30, -10 + bob * 0.8],
        ],
        red,
        INK,
        4.0,
      );
      spEllipse(ctx, 0, -21 + bob * 0.9, 5.5, 5.5, brassHi, INK, 2.6);
      spLine(ctx, -24, -22 + bob, -10, -27 + bob, '#fca5a5', 2.4);
      spLine(ctx, 10, -27 + bob, 24, -22 + bob, '#fca5a5', 2.4);
      // Bikini bottoms + gold hip rings
      spPoly(
        ctx,
        [
          [-36, 12 + bob * 0.5],
          [36, 12 + bob * 0.5],
          [12, 30 + bob * 0.3],
          [-12, 30 + bob * 0.3],
        ],
        red,
        INK,
        4.2,
      );
      spEllipse(ctx, -32, 16 + bob * 0.5, 5, 5, brassHi, INK, 2.4);
      spEllipse(ctx, 32, 16 + bob * 0.5, 5, 5, brassHi, INK, 2.4);
    } else {
      // Back bikini straps + golden bow tie
      spLine(ctx, -20, -48 + bob, 0, -20 + bob, brass, 3.4);
      spLine(ctx, 20, -48 + bob, 0, -20 + bob, brass, 3.4);
      spLine(ctx, -32, -16 + bob * 0.8, 32, -16 + bob * 0.8, red, 4.6);
      spPoly(ctx, [[0, -16 + bob * 0.8], [-16, -24 + bob * 0.8], [-12, -8 + bob * 0.8]], brass, INK, 2.8);
      spPoly(ctx, [[0, -16 + bob * 0.8], [16, -24 + bob * 0.8], [12, -8 + bob * 0.8]], brass, INK, 2.8);
      spEllipse(ctx, 0, -16 + bob * 0.8, 4.5, 4.5, brassHi, INK, 2.2);
      // Rear bikini bottom
      spPoly(
        ctx,
        [
          [-36, 12 + bob * 0.5],
          [36, 12 + bob * 0.5],
          [20, 30 + bob * 0.3],
          [-20, 30 + bob * 0.3],
        ],
        red,
        INK,
        4.2,
      );
      spLine(ctx, -28, 16 + bob * 0.45, 28, 16 + bob * 0.45, brass, 2.6);
    }
  }

  // ---- Human arm (wrapped forearm + brass knuckle ring) ----
  spPoly(
    ctx,
    [
      [humDir * 36, -46 + bob],
      [humDir * 56, -42 + bob],
      [humDir * 68, 6 + bob * 0.6],
      [humDir * 50, 12 + bob * 0.6],
      [humDir * 38, -16 + bob * 0.8],
    ],
    skinShade,
    INK,
    4.6,
  );
  // Taped fighter forearm wrap
  spPoly(
    ctx,
    [
      [humDir * 44, -14 + bob * 0.8],
      [humDir * 62, -10 + bob * 0.7],
      [humDir * 68, 8 + bob * 0.6],
      [humDir * 50, 14 + bob * 0.6],
    ],
    topWrap,
    INK,
    3.6,
  );
  spLine(ctx, humDir * 46, -4 + bob * 0.7, humDir * 64, 0 + bob * 0.6, '#b8ada0', 2.4);
  // Clenched fist + gold knuckle ring
  spEllipse(ctx, humDir * 60, 18 + bob * 0.5, 11.5, 11, skin, INK, 4.2);
  spLine(ctx, humDir * 52, 19 + bob * 0.5, humDir * 68, 19 + bob * 0.5, brass, 3.2);

  // ---- ICONIC MASSIVE SLOT-MACHINE PROSTHETIC ARM (Jinx-built heavy chrome) ----
  // Heavy riveted brass & steel shoulder pauldron mount
  spPoly(
    ctx,
    [
      [armDir * 32, -56 + bob],
      [armDir * 68, -56 + bob],
      [armDir * 78, -32 + bob],
      [armDir * 62, -20 + bob],
      [armDir * 34, -26 + bob],
    ],
    steel,
    INK,
    4.8,
  );
  spLine(ctx, armDir * 38, -50 + bob, armDir * 66, -48 + bob, brass, 4.2);
  spEllipse(ctx, armDir * 56, -38 + bob, 9, 9, armAccent, INK, 3.0);
  spEllipse(ctx, armDir * 56, -38 + bob, 4, 4, armGlow, null);

  // Rear exhaust canister pipes (visible extra prominently in back view!)
  if (isBack) {
    for (const offset of [0, 16]) {
      spPoly(
        ctx,
        [
          [armDir * (44 + offset), -28 + bob],
          [armDir * (56 + offset), -28 + bob],
          [armDir * (60 + offset), 4 + bob * 0.6],
          [armDir * (48 + offset), 4 + bob * 0.6],
        ],
        steelDark,
        INK,
        3.8,
      );
      spLine(ctx, armDir * (50 + offset), -24 + bob, armDir * (54 + offset), 0 + bob * 0.6, armAccent, 3.8);
    }
  }

  // Oversized Slot-Machine Chassis Forearm
  const sxMin = armDir > 0 ? 44 : -106;
  spPoly(
    ctx,
    [
      [armDir * 44, -24 + bob * 0.8],
      [armDir * 94, -20 + bob * 0.7],
      [armDir * 106, 20 + bob * 0.5],
      [armDir * 92, 34 + bob * 0.4],
      [armDir * 48, 30 + bob * 0.5],
    ],
    steelDark,
    INK,
    5.0,
  );
  // Brass trim plates + graffiti accent stripes
  spLine(ctx, armDir * 48, -19 + bob * 0.8, armDir * 92, -16 + bob * 0.7, brass, 4.0);
  spLine(ctx, armDir * 52, 26 + bob * 0.5, armDir * 92, 29 + bob * 0.4, armAccent, 3.8);

  if (!isBack) {
    // 3 spinning Slot-Machine Reel Windows showing lucky 7 / jackpot icons!
    const reelShift = Math.floor(t * 3.5) % 3;
    const reelCols = [gold, armGlow, '#4ade80'];
    for (let i = 0; i < 3; i += 1) {
      const rx = 50 + i * 14;
      spVbox(ctx, rx, -8 + bob * 0.7, 12, 22, '#f8fafc', INK);
      const rc = reelCols[(i + reelShift) % 3]!;
      spPx(ctx, rx + 3, -2 + bob * 0.7, 6, 4, rc);
      spPx(ctx, rx + 4, 4 + bob * 0.7, 4, 7, rc);
      spLine(ctx, rx + 1, 2 + bob * 0.7, rx + 11, 2 + bob * 0.7, '#94a3b8', 1.2);
    }
    // Side brass pull-crank lever w/ red casino ball knob
    const leverTilt = Math.sin(t * 2.8) * 6;
    spLine(ctx, 94, -4 + bob * 0.6, 114, -22 + bob * 0.6 + leverTilt, steel, 4.2);
    spEllipse(ctx, 116, -24 + bob * 0.6 + leverTilt, 7.5, 7.5, sh ? '#22d3ee' : red, INK, 3.2);
    spPx(ctx, 113, -28 + bob * 0.6 + leverTilt, 3, 3, '#ffffff');
  } else {
    // Back view chassis plating, vents & glowing shimmer core window
    spVbox(ctx, sxMin + 12, -8 + bob * 0.7, 40, 26, steel, INK);
    spEllipse(ctx, armDir * 74, 5 + bob * 0.65, 10, 8, armAccent, INK, 2.8);
    spEllipse(ctx, armDir * 74, 5 + bob * 0.65, 5, 4, armGlow, null);
    for (let v = 0; v < 3; v += 1) {
      spLine(ctx, armDir * 56, -4 + v * 8 + bob * 0.7, armDir * 90, -2 + v * 8 + bob * 0.7, INK, 2.4);
    }
  }

  // Oversized heavy iron mechanical fist
  spPoly(
    ctx,
    [
      [armDir * 52, 26 + bob * 0.5],
      [armDir * 96, 28 + bob * 0.4],
      [armDir * 98, 56 + bob * 0.3],
      [armDir * 82, 62 + bob * 0.3],
      [armDir * 54, 56 + bob * 0.3],
    ],
    steel,
    INK,
    4.8,
  );
  // Glowing knuckle studs on heavy fist
  for (const kn of [60, 72, 84]) {
    spEllipse(ctx, armDir * kn, 44 + bob * 0.35, 4.2, 4.2, brassHi, INK, 2.0);
  }
  spLine(ctx, armDir * 56, 36 + bob * 0.4, armDir * 92, 37 + bob * 0.35, armGlow, 2.4);

  // ---- Neck & Head ----
  spVbox(ctx, -11, -56 + bob, 22, 16, skinShade, INK);
  spEllipse(ctx, 0, -82 + bob, 28, 30, skin, INK, 4.6);

  // Tousled dark slate-black hair w/ sharp side-shaved undercut silhouette
  if (!isBack) {
    spPoly(
      ctx,
      [
        [-32, -80 + bob],
        [-30, -110 + bob],
        [-6, -120 + bob],
        [24, -114 + bob],
        [34, -92 + bob],
        [26, -74 + bob],
        [18, -94 + bob],
        [0, -98 + bob],
        [-18, -92 + bob],
        [-24, -76 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -20, -108 + bob, 8, -112 + bob, hairHi, 3.8);
    spLine(ctx, 12, -106 + bob, 24, -96 + bob, hairMid, 3.2);
    // Sharp swept side lock
    spPoly(
      ctx,
      [
        [-28, -92 + bob],
        [-40, -68 + bob],
        [-26, -70 + bob],
      ],
      hair,
      INK,
      3.6,
    );
    // Shiny aviators pushed up into hair
    if (sh) {
      spEllipse(ctx, -12, -100 + bob, 9.5, 6.5, '#0f172a', brassHi, 2.8);
      spEllipse(ctx, 12, -100 + bob, 9.5, 6.5, '#0f172a', brassHi, 2.8);
      spLine(ctx, -3, -100 + bob, 3, -100 + bob, brassHi, 2.8);
      spLine(ctx, -17, -103 + bob, -11, -103 + bob, '#38bdf8', 2.0);
      spLine(ctx, 7, -103 + bob, 13, -103 + bob, '#38bdf8', 2.0);
    }

    // Fierce amber eyes, brows & iconic diagonal brow scar
    spEllipse(ctx, -11, -78 + bob, 7.2, 6.4, '#f8fafc', INK, 3.0);
    spEllipse(ctx, 11, -78 + bob, 7.2, 6.4, '#f8fafc', INK, 3.0);
    spEllipse(ctx, -11, -78 + bob, 4.6, 5.2, '#d97706', null);
    spEllipse(ctx, 11, -78 + bob, 4.6, 5.2, '#d97706', null);
    spPx(ctx, -13, -81 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -81 + bob, 3, 3, '#ffffff');
    spLine(ctx, -20, -86 + bob, -4, -83 + bob, INK, 4.8);
    spLine(ctx, 4, -83 + bob, 20, -86 + bob, INK, 4.8);
    // Iconic brow/cheek battle scar
    spLine(ctx, -16, -90 + bob, -10, -68 + bob, '#7c2d12', 2.6);
    // Confident Zaun smirk
    spLine(ctx, -7, -64 + bob, 9, -66 + bob, '#5c261d', 3.4);
    spLine(ctx, 5, -65 + bob, 10, -68 + bob, '#5c261d', 2.4);
  } else {
    // Full sculpted back hair + buzzed undercut taper
    spPoly(
      ctx,
      [
        [-31, -82 + bob],
        [-28, -112 + bob],
        [0, -120 + bob],
        [28, -112 + bob],
        [31, -82 + bob],
        [22, -62 + bob],
        [-22, -62 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPoly(
      ctx,
      [
        [-18, -72 + bob],
        [18, -72 + bob],
        [15, -54 + bob],
        [-15, -54 + bob],
      ],
      hairMid,
      INK,
      3.4,
    );
    spLine(ctx, -16, -104 + bob, 16, -104 + bob, hairHi, 3.6);
    spLine(ctx, -10, -86 + bob, -4, -74 + bob, hairMid, 2.8);
    spLine(ctx, 10, -86 + bob, 4, -74 + bob, hairMid, 2.8);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. VELVETTE — Backbone of the Vees / Fashion Overlord (4x Rig)
// ---------------------------------------------------------------------------
export const drawVelvetteUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 3.1) * 3.2;
  const bounce = Math.sin(t * 4.4) * 5.2;
  const pulse = Math.sin(t * 5.5);

  // Canon rich warm brown skin from themedUniversesBatchA.ts (`0xa16207`)
  const skin = sh ? '#b06d2e' : '#a46428';
  const skinShade = spAdj(skin, 0.78);
  const skinHi = '#c98849';

  const hair = sh ? '#ec4899' : '#db2777';
  const hairDeep = sh ? '#9d174d' : '#831843';
  const hairHi = sh ? '#fbcfe8' : '#f9a8d4';

  const indigo = sh ? '#0284c7' : '#1e1b4b';
  const indigoHi = sh ? '#7dd3fc' : '#4338ca';
  const hotPink = sh ? '#f43f5e' : '#f472b6';
  const cream = '#fdf2f8';
  const gold = '#fde047';
  const phoneCol = sh ? '#38bdf8' : '#f472b6';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 74, 18, 101, hotPink);
  spGlowAura(ctx, isBack ? 0 : 28, -8 + bob, 112, phoneCol, 0.16);

  // ---- Giant sculpted twin fashion pigtails (rear mass + glossy sheen + oversized bows) ----
  for (const sx of [-1, 1] as const) {
    spPoly(
      ctx,
      [
        [sx * 24, -92 + bob],
        [sx * 76, -82 + bob],
        [sx * 102 + bounce * 0.4 * sx, -34 + bob],
        [sx * 94 + bounce * 0.7 * sx, 22 + bob],
        [sx * 64 + bounce * 0.6 * sx, 16 + bob],
        [sx * 72, -26 + bob],
        [sx * 36, -60 + bob],
      ],
      hair,
      INK,
      4.8,
    );
    // Undercut deep berry shade ribbon
    spPoly(
      ctx,
      [
        [sx * 40, -64 + bob],
        [sx * 72, -26 + bob],
        [sx * 64 + bounce * 0.6 * sx, 16 + bob],
        [sx * 46, -16 + bob],
      ],
      hairDeep,
      null,
    );
    // Glossy anime hair sheen strip
    spLine(ctx, sx * 50, -76 + bob, sx * 86 + bounce * 0.3 * sx, -30 + bob, hairHi, 4.6);
    spLine(ctx, sx * 86 + bounce * 0.3 * sx, -30 + bob, sx * 82 + bounce * 0.6 * sx, 6 + bob, hairHi, 3.6);

    // Oversized gothic-fashion bow tying each pigtail
    spPoly(
      ctx,
      [
        [sx * 26, -88 + bob],
        [sx * 54, -110 + bob],
        [sx * 58, -78 + bob],
      ],
      sh ? '#ffffff' : indigo,
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [sx * 26, -88 + bob],
        [sx * 48, -68 + bob],
        [sx * 58, -86 + bob],
      ],
      hotPink,
      INK,
      3.8,
    );
    spEllipse(ctx, sx * 30, -88 + bob, 8.5, 8.5, sh ? gold : hairHi, INK, 2.8);
  }

  // Shiny translucent beach influencer sarong wrap billowing behind hips
  if (sh) {
    spPoly(
      ctx,
      [
        [-40, 16 + bob * 0.5],
        [-20, 12 + bob * 0.5],
        [-38 + bounce * 0.5, 72],
        [-64 + bounce * 0.7, 60],
      ],
      'rgba(244, 114, 182, 0.42)',
      INK,
      3.6,
    );
    spPoly(
      ctx,
      [
        [40, 16 + bob * 0.5],
        [20, 12 + bob * 0.5],
        [38 + bounce * 0.5, 72],
        [64 + bounce * 0.7, 60],
      ],
      'rgba(56, 189, 248, 0.42)',
      INK,
      3.6,
    );
  }

  // ---- Sculpted legs & chunky platform boots (soles strictly flush at y = 100) ----
  spPoly(
    ctx,
    [
      [-28, 22 + bob * 0.4],
      [-6, 22 + bob * 0.4],
      [-10, 74],
      [-28, 74],
    ],
    skin,
    INK,
    4.4,
  );
  spPoly(
    ctx,
    [
      [6, 22 + bob * 0.4],
      [28, 22 + bob * 0.4],
      [28, 74],
      [10, 74],
    ],
    skinShade,
    INK,
    4.4,
  );
  spLine(ctx, -20, 28 + bob * 0.4, -21, 66, skinHi, 2.6);
  // Gold waist/thigh chain on shiny
  if (sh) {
    spLine(ctx, 11, 34, 27, 40, gold, 2.6);
    spEllipse(ctx, 19, 37, 3.2, 3.2, hairHi, INK, 1.6);
  }
  // High chunky platform fashion boots (bottom at y = 100)
  for (const dir of [-1, 1] as const) {
    const bx = dir * 19;
    spPoly(
      ctx,
      [
        [bx - 12, 68],
        [bx + 12, 68],
        [bx + 14, 92],
        [bx + 15, 100],
        [bx - 15, 100],
        [bx - 14, 92],
      ],
      sh ? '#0f172a' : indigo,
      INK,
      4.4,
    );
    // Thick platform sole bar
    spLine(ctx, bx - 14, 95, bx + 14, 95, '#090c14', 4.6);
    spLine(ctx, bx - 11, 74, bx + 11, 74, hotPink, 3.0);
    spLine(ctx, bx - 11, 82, bx + 11, 82, hairHi, 2.2);
  }

  // ---- Torso: hourglass fashion frame ----
  spPoly(
    ctx,
    [
      [-28, -42 + bob],
      [28, -42 + bob],
      [20, 4 + bob * 0.7],
      [34, 24 + bob * 0.4],
      [-34, 24 + bob * 0.4],
      [-20, 4 + bob * 0.7],
    ],
    skin,
    INK,
    4.6,
  );

  // ---- Outfit: split pink/indigo blazer & plaid skirt (normal) OR influencer bikini (shiny) ----
  if (!sh) {
    // Flared split-tone plaid fashion mini-skirt
    spPoly(
      ctx,
      [
        [-30, 8 + bob * 0.5],
        [30, 8 + bob * 0.5],
        [48, 38 + bob * 0.4],
        [-48, 38 + bob * 0.4],
      ],
      indigo,
      INK,
      4.6,
    );
    spLine(ctx, -18, 10 + bob * 0.5, -28, 36 + bob * 0.4, hair, 3.4);
    spLine(ctx, 0, 10 + bob * 0.5, 0, 36 + bob * 0.4, hotPink, 3.2);
    spLine(ctx, 18, 10 + bob * 0.5, 28, 36 + bob * 0.4, hair, 3.4);
    spLine(ctx, -42, 30 + bob * 0.4, 42, 30 + bob * 0.4, hairHi, 2.8);

    // Split-palette cropped fashion blazer (pink L / indigo R)
    spPoly(
      ctx,
      [
        [-30, -40 + bob],
        [0, -40 + bob],
        [0, 12 + bob * 0.5],
        [-26, 12 + bob * 0.5],
      ],
      hair,
      INK,
      4.2,
    );
    spPoly(
      ctx,
      [
        [0, -40 + bob],
        [30, -40 + bob],
        [26, 12 + bob * 0.5],
        [0, 12 + bob * 0.5],
      ],
      indigo,
      INK,
      4.2,
    );
    if (!isBack) {
      // Crisp ruffled white collar & heart choker
      spPoly(ctx, [[-18, -40 + bob], [0, -24 + bob], [18, -40 + bob]], cream, INK, 3.4);
      spLine(ctx, -14, -46 + bob, 14, -46 + bob, INK, 3.6);
      spEllipse(ctx, 0, -45 + bob, 5, 5, hotPink, INK, 2.0);
      spLine(ctx, -26, -24 + bob, -10, -24 + bob, hairHi, 2.8);
      spLine(ctx, 10, -24 + bob, 26, -24 + bob, indigoHi, 2.8);
      // Studded fashion belt w/ pink heart buckle
      spPoly(
        ctx,
        [
          [-28, 4 + bob * 0.55],
          [28, 4 + bob * 0.55],
          [30, 14 + bob * 0.5],
          [-30, 14 + bob * 0.5],
        ],
        '#0f172a',
        INK,
        3.8,
      );
      spEllipse(ctx, 0, 9 + bob * 0.52, 7.5, 6.5, hotPink, INK, 2.4);
      spPx(ctx, -3, 6 + bob * 0.52, 3, 2, '#ffffff');
    } else {
      // Distinct back view: split seam + oversized hot-pink satin back sash bow!
      spLine(ctx, 0, -38 + bob, 0, 12 + bob * 0.5, hairHi, 3.6);
      spPoly(
        ctx,
        [
          [0, 6 + bob * 0.55],
          [-30, -6 + bob * 0.55],
          [-26, 20 + bob * 0.45],
        ],
        hotPink,
        INK,
        4.0,
      );
      spPoly(
        ctx,
        [
          [0, 6 + bob * 0.55],
          [30, -6 + bob * 0.55],
          [26, 20 + bob * 0.45],
        ],
        hotPink,
        INK,
        4.0,
      );
      spPoly(ctx, [[-8, 12 + bob * 0.5], [-18, 44 + bob * 0.4], [-6, 40 + bob * 0.4]], hair, INK, 3.0);
      spPoly(ctx, [[8, 12 + bob * 0.5], [18, 44 + bob * 0.4], [6, 40 + bob * 0.4]], hair, INK, 3.0);
      spEllipse(ctx, 0, 8 + bob * 0.55, 8.5, 8.5, hairHi, INK, 2.8);
    }
  } else {
    // Shiny Pentagram Beach Influencer ruffled halter bikini (hot-pink & sky-blue)
    if (!isBack) {
      spLine(ctx, -16, -44 + bob, -14, -24 + bob, indigoHi, 3.4);
      spLine(ctx, 16, -44 + bob, 14, -24 + bob, indigoHi, 3.4);
      spPoly(
        ctx,
        [
          [-26, -24 + bob],
          [-4, -30 + bob],
          [-2, -10 + bob * 0.8],
          [-24, -10 + bob * 0.8],
        ],
        hotPink,
        INK,
        3.8,
      );
      spPoly(
        ctx,
        [
          [26, -24 + bob],
          [4, -30 + bob],
          [2, -10 + bob * 0.8],
          [24, -10 + bob * 0.8],
        ],
        indigo,
        INK,
        3.8,
      );
      spEllipse(ctx, 0, -18 + bob * 0.85, 5, 5, gold, INK, 2.2);
      // Ruffled bikini bottoms
      spPoly(
        ctx,
        [
          [-32, 12 + bob * 0.5],
          [32, 12 + bob * 0.5],
          [10, 32 + bob * 0.3],
          [-10, 32 + bob * 0.3],
        ],
        hotPink,
        INK,
        4.0,
      );
      spLine(ctx, -30, 16 + bob * 0.45, 30, 16 + bob * 0.45, indigoHi, 3.2);
      spEllipse(ctx, -28, 16 + bob * 0.45, 4.5, 4.5, gold, INK, 2.0);
      spEllipse(ctx, 28, 16 + bob * 0.45, 4.5, 4.5, gold, INK, 2.0);
    } else {
      spLine(ctx, -16, -44 + bob, 0, -16 + bob * 0.8, indigoHi, 3.2);
      spLine(ctx, 16, -44 + bob, 0, -16 + bob * 0.8, indigoHi, 3.2);
      spLine(ctx, -28, -14 + bob * 0.8, 28, -14 + bob * 0.8, hotPink, 4.2);
      spPoly(ctx, [[0, -14 + bob * 0.8], [-16, -22 + bob * 0.8], [-14, -6 + bob * 0.8]], indigoHi, INK, 2.8);
      spPoly(ctx, [[0, -14 + bob * 0.8], [16, -22 + bob * 0.8], [14, -6 + bob * 0.8]], indigoHi, INK, 2.8);
      spEllipse(ctx, 0, -14 + bob * 0.8, 4.5, 4.5, gold, INK, 2.0);
      spPoly(
        ctx,
        [
          [-32, 12 + bob * 0.5],
          [32, 12 + bob * 0.5],
          [18, 32 + bob * 0.3],
          [-18, 32 + bob * 0.3],
        ],
        hotPink,
        INK,
        4.0,
      );
      spLine(ctx, -24, 16 + bob * 0.45, 24, 16 + bob * 0.45, gold, 2.8);
    }
  }

  // ---- Arms (sassy hand-on-hip left, selfie-snapping right) ----
  const armFillL = sh ? skin : hair;
  const armFillR = sh ? skin : indigo;
  // Left arm angled on hip
  spPoly(
    ctx,
    [
      [-28, -36 + bob],
      [-48, -12 + bob * 0.8],
      [-32, 14 + bob * 0.5],
      [-22, 8 + bob * 0.5],
      [-34, -10 + bob * 0.8],
      [-22, -24 + bob],
    ],
    armFillL,
    INK,
    4.2,
  );
  spEllipse(ctx, -28, 12 + bob * 0.5, 7.5, 7.5, skin, INK, 3.2);
  // Right arm lifted snapping a viral selfie
  spPoly(
    ctx,
    [
      [28, -36 + bob],
      [50, -24 + bob * 0.9],
      [44, 0 + bob * 0.7],
      [34, -4 + bob * 0.7],
      [38, -20 + bob * 0.9],
      [22, -26 + bob],
    ],
    armFillR,
    INK,
    4.2,
  );
  spEllipse(ctx, 44, -2 + bob * 0.75, 7.5, 7.5, skin, INK, 3.2);

  // ---- Neck & Head ----
  spVbox(ctx, -9, -52 + bob, 18, 14, skinShade, INK);
  spEllipse(ctx, 0, -78 + bob, 27, 28, skin, INK, 4.6);

  // Crown hair + swooped asymmetric bangs
  if (!isBack) {
    spPoly(
      ctx,
      [
        [-32, -68 + bob],
        [-34, -98 + bob],
        [-14, -114 + bob],
        [14, -114 + bob],
        [34, -98 + bob],
        [32, -68 + bob],
        [18, -86 + bob],
        [0, -68 + bob],
        [-18, -86 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -20, -104 + bob, 20, -104 + bob, hairHi, 4.0);
    // Heart shades perched on crown in shiny mode
    if (sh) {
      spEllipse(ctx, -12, -98 + bob, 9, 7, hotPink, gold, 2.8);
      spEllipse(ctx, 12, -98 + bob, 9, 7, hotPink, gold, 2.8);
      spLine(ctx, -3, -98 + bob, 3, -98 + bob, gold, 2.6);
    }

    // Fierce hot-pink glowing eyes + crisp winged eyeliner
    spEllipse(ctx, -11, -74 + bob, 7.8, 7.2, '#ffffff', INK, 3.2);
    spEllipse(ctx, 11, -74 + bob, 7.8, 7.2, '#ffffff', INK, 3.2);
    spEllipse(ctx, -11, -74 + bob, 5.2, 5.8, hotPink, null);
    spEllipse(ctx, 11, -74 + bob, 5.2, 5.8, hotPink, null);
    spPx(ctx, -14, -78 + bob, 3.5, 3.5, '#ffffff');
    spPx(ctx, 8, -78 + bob, 3.5, 3.5, '#ffffff');
    spLine(ctx, -22, -80 + bob, -4, -79 + bob, INK, 4.8);
    spLine(ctx, 4, -79 + bob, 22, -80 + bob, INK, 4.8);
    // Winged liner flicks
    spLine(ctx, -22, -80 + bob, -26, -84 + bob, INK, 3.4);
    spLine(ctx, 22, -80 + bob, 26, -84 + bob, INK, 3.4);
    // Cheek blush & smug fashion smirk
    spEllipse(ctx, -18, -63 + bob, 5, 2.8, '#fb7185', null);
    spEllipse(ctx, 18, -63 + bob, 5, 2.8, '#fb7185', null);
    spLine(ctx, -7, -60 + bob, 8, -62 + bob, '#5b1d36', 3.4);
    spLine(ctx, 4, -61 + bob, 9, -63 + bob, hotPink, 2.2);

    // ---- Floating glowing Viral Smartphone + rising heart sparks ----
    const phoneY = -18 + bob + Math.sin(t * 4.5) * 5;
    spPoly(
      ctx,
      [
        [54, phoneY - 22],
        [86, phoneY - 22],
        [86, phoneY + 26],
        [54, phoneY + 26],
      ],
      phoneCol,
      INK,
      4.4,
    );
    spVbox(ctx, 59, phoneY - 16, 22, 22, cream, INK);
    spLine(ctx, 62, phoneY + 12, 78, phoneY + 12, indigo, 3.0);
    spEllipse(ctx, 64, phoneY + 19, 3.2, 3.2, '#f43f5e', null);
    spFourPointStar(ctx, 70, phoneY - 5, 5.5 + pulse * 1.2, gold);
    // Rising viral heart sparks above phone
    for (let i = 0; i < 3; i += 1) {
      const phase = (t * 0.9 + i * 0.33) % 1;
      const hx = 70 + Math.sin(t * 4 + i * 2) * 14;
      const hy = phoneY - 28 - phase * 48;
      ctx.save();
      ctx.globalAlpha = (1 - phase) * 0.9;
      spFourPointStar(ctx, hx, hy, 5.5, i % 2 === 0 ? '#f43f5e' : hairHi);
      ctx.restore();
    }
  } else {
    // Full twin-parted hair back crown w/ glossy highlight arcs
    spPoly(
      ctx,
      [
        [-33, -72 + bob],
        [-32, -100 + bob],
        [0, -114 + bob],
        [32, -100 + bob],
        [33, -72 + bob],
        [24, -52 + bob],
        [-24, -52 + bob],
      ],
      hairDeep,
      INK,
      4.6,
    );
    spLine(ctx, 0, -110 + bob, 0, -54 + bob, INK, 4.0);
    spLine(ctx, -20, -96 + bob, -10, -98 + bob, hairHi, 3.4);
    spLine(ctx, 10, -98 + bob, 20, -96 + bob, hairHi, 3.4);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. LUTE — Exorcist Lieutenant (4x Rig)
// ---------------------------------------------------------------------------
export const drawLuteUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.7) * 3.0;
  const flap = Math.sin(t * 3.8) * 8.0;
  const sway = Math.sin(t * 2.1) * 4.5;

  const skin = '#f1f5f9';
  const skinShade = '#cbd5e1';
  const hair = '#e2e8f0';
  const hairHi = '#ffffff';
  const armor = sh ? '#f8fafc' : '#f1f5f9';
  const armorShade = sh ? '#cbd5e1' : '#94a3b8';
  const dark = sh ? '#1e3a8a' : '#1e293b';
  const darkLite = sh ? '#3b82f6' : '#475569';
  const wing = sh ? '#dbeafe' : '#64748b';
  const wingMid = sh ? '#93c5fd' : '#475569';
  const wingTip = sh ? '#facc15' : '#e2e8f0';
  const gold = sh ? '#38bdf8' : '#facc15';
  const goldCore = sh ? '#e0f2fe' : '#fef9c3';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 84, 19, 101, gold);
  spGlowAura(ctx, 0, -14 + bob, 122, gold, 0.16);

  // ---- Wide multi-feathered Exorcist angelic wings (layered pinions + gold tips) ----
  for (const sx of [-1, 1] as const) {
    spPoly(
      ctx,
      [
        [sx * 16, -32 + bob],
        [sx * 78, -76 + flap * 0.7],
        [sx * 116, -54 + flap],
        [sx * 108, -10 + flap * 0.5],
        [sx * 92, 34 + flap * 0.25],
        [sx * 52, 46 + bob],
        [sx * 18, 12 + bob],
      ],
      wing,
      INK,
      4.8,
    );
    // Layered outer pinion feathers
    spPoly(
      ctx,
      [
        [sx * 38, -36 + bob],
        [sx * 108, -50 + flap],
        [sx * 96, -28 + flap * 0.7],
        [sx * 38, -18 + bob],
      ],
      wingMid,
      INK,
      3.4,
    );
    spPoly(
      ctx,
      [
        [sx * 36, -12 + bob],
        [sx * 98, -14 + flap * 0.5],
        [sx * 86, 10 + flap * 0.3],
        [sx * 34, 12 + bob],
      ],
      wingMid,
      INK,
      3.4,
    );
    // Crisp glowing wingtip edge highlights & feather barb division lines
    spLine(ctx, sx * 64, -68 + flap * 0.65, sx * 112, -52 + flap, wingTip, 4.4);
    spLine(ctx, sx * 52, -32 + bob, sx * 102, -32 + flap * 0.75, wingTip, 3.0);
    spLine(ctx, sx * 38, -22 + bob, sx * 92, -16 + flap * 0.55, INK, 2.8);
    spLine(ctx, sx * 34, 4 + bob, sx * 82, 16 + flap * 0.3, INK, 2.8);
    spLine(ctx, sx * 30, 22 + bob, sx * 68, 34 + flap * 0.2, wingMid, 3.0);
    spLine(ctx, sx * 58, -56 + flap * 0.5, sx * 74, -40 + flap * 0.45, wingTip, 2.4);
  }

  // ---- Long gleaming Angelic Steel Spear angled behind/beside shoulder ----
  spLine(ctx, 56, 94, 78, -78 + bob * 0.6, dark, 10.0);
  spLine(ctx, 56, 94, 78, -78 + bob * 0.6, gold, 4.4);
  // Leather spear grip wraps
  for (const gt of [0.32, 0.38, 0.44, 0.50]) {
    const gx = 56 + (78 - 56) * gt;
    const gy = 94 + (-78 + bob * 0.6 - 94) * gt;
    spLine(ctx, gx - 5, gy - 1, gx + 5, gy + 1, '#0f172a', 2.8);
  }
  // Gleaming cross-guard + double-edged radiant spearhead (tip safely at y = -126)
  spPoly(
    ctx,
    [
      [62, -74 + bob * 0.6],
      [94, -70 + bob * 0.6],
      [92, -62 + bob * 0.6],
      [60, -66 + bob * 0.6],
    ],
    gold,
    INK,
    3.4,
  );
  spPoly(
    ctx,
    [
      [64, -72 + bob * 0.6],
      [81, -126 + bob * 0.5],
      [92, -68 + bob * 0.6],
      [78, -60 + bob * 0.6],
    ],
    goldCore,
    INK,
    4.2,
  );
  spLine(ctx, 78, -64 + bob * 0.6, 81, -120 + bob * 0.5, gold, 3.2);
  spFourPointStar(ctx, 81, -104 + bob * 0.5, 6.2, '#ffffff');

  // Shiny translucent pearl-white angelic sarong wrap
  if (sh) {
    spPoly(
      ctx,
      [
        [-38, 16 + bob * 0.5],
        [-18, 12 + bob * 0.5],
        [-36 + sway * 0.6, 72],
        [-62 + sway * 0.75, 58],
      ],
      'rgba(224, 242, 254, 0.5)',
      INK,
      3.6,
    );
    spPoly(
      ctx,
      [
        [38, 16 + bob * 0.5],
        [18, 12 + bob * 0.5],
        [36 + sway * 0.6, 72],
        [62 + sway * 0.75, 58],
      ],
      'rgba(147, 197, 253, 0.45)',
      INK,
      3.6,
    );
  }

  // ---- Legs, obsidian greaves (normal) / bare athletic legs (shiny) & armored boots ----
  if (!sh) {
    spPoly(ctx, [[-28, 22 + bob * 0.4], [-6, 22 + bob * 0.4], [-10, 76], [-28, 76]], dark, INK, 4.4);
    spPoly(ctx, [[6, 22 + bob * 0.4], [28, 22 + bob * 0.4], [28, 76], [10, 76]], dark, INK, 4.4);
    spLine(ctx, -20, 30, -21, 70, darkLite, 2.8);
    spLine(ctx, 20, 30, 21, 70, darkLite, 2.8);
  } else {
    spPoly(ctx, [[-28, 20 + bob * 0.4], [-6, 20 + bob * 0.4], [-10, 76], [-28, 76]], skin, INK, 4.4);
    spPoly(ctx, [[6, 20 + bob * 0.4], [28, 20 + bob * 0.4], [28, 76], [10, 76]], skinShade, INK, 4.4);
    // Feather anklet ribbons
    spLine(ctx, -27, 68, -9, 68, gold, 3.4);
    spLine(ctx, 9, 68, 27, 68, gold, 3.4);
  }
  // White armored boots (soles strictly flush at y = 100)
  for (const dir of [-1, 1] as const) {
    const bx = dir * 19;
    spPoly(
      ctx,
      [
        [bx - 12, 72],
        [bx + 12, 72],
        [bx + 14, 92],
        [bx + 15, 100],
        [bx - 15, 100],
        [bx - 14, 92],
      ],
      armor,
      INK,
      4.4,
    );
    spLine(ctx, bx - 14, 96, bx + 14, 96, INK, 4.0);
    spLine(ctx, bx - 10, 78, bx + 10, 78, gold, 2.8);
  }

  // ---- Torso: sculpted armored Exorcist frame ----
  spPoly(
    ctx,
    [
      [-30, -40 + bob],
      [30, -40 + bob],
      [22, 6 + bob * 0.65],
      [36, 24 + bob * 0.4],
      [-36, 24 + bob * 0.4],
      [-22, 6 + bob * 0.65],
    ],
    sh ? skin : armor,
    INK,
    4.6,
  );

  // ---- Outfit: crisp Exorcist tunic (normal) OR ivory-sapphire halter bikini (shiny) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-32, -38 + bob],
        [32, -38 + bob],
        [46, 48 + bob * 0.3],
        [0, 38 + bob * 0.3],
        [-46, 48 + bob * 0.3],
      ],
      armor,
      INK,
      4.6,
    );
    spLine(ctx, -26, -34 + bob, -38, 42 + bob * 0.3, '#ffffff', 3.4);
    spLine(ctx, 26, -34 + bob, 38, 42 + bob * 0.3, armorShade, 3.2);
    // Obsidian waist sash & gold cross-buckle belt
    spPoly(
      ctx,
      [
        [-30, 6 + bob * 0.5],
        [30, 6 + bob * 0.5],
        [32, 20 + bob * 0.45],
        [-32, 20 + bob * 0.45],
      ],
      dark,
      INK,
      4.0,
    );
    spVbox(ctx, -9, 7 + bob * 0.5, 18, 12, gold, INK);
    // Armored shoulder pauldrons
    for (const sx of [-1, 1] as const) {
      spPoly(
        ctx,
        [
          [sx * 24, -44 + bob],
          [sx * 50, -38 + bob],
          [sx * 48, -14 + bob],
          [sx * 24, -18 + bob],
        ],
        dark,
        INK,
        4.2,
      );
      spLine(ctx, sx * 26, -40 + bob, sx * 48, -36 + bob, gold, 3.4);
    }
    if (!isBack) {
      // High-contrast collar X-emblem & gold spine strip
      spLine(ctx, -22, -36 + bob, 0, -4 + bob * 0.8, dark, 6.2);
      spLine(ctx, 22, -36 + bob, 0, -4 + bob * 0.8, dark, 6.2);
      spLine(ctx, 0, -18 + bob * 0.9, 0, 8 + bob * 0.5, gold, 4.6);
    } else {
      // Distinct back view: twin crossed wing-harness straps & ornate gold spine clasp
      spLine(ctx, -28, -34 + bob, 28, 14 + bob * 0.5, dark, 6.4);
      spLine(ctx, 28, -34 + bob, -28, 14 + bob * 0.5, dark, 6.4);
      spEllipse(ctx, 0, -10 + bob * 0.7, 11, 11, gold, INK, 3.0);
      spEllipse(ctx, 0, -10 + bob * 0.7, 5, 5, dark, null);
    }
  } else {
    // Shiny Heavenly Coastline halter bikini (ivory & royal sapphire w/ gold trim)
    if (!isBack) {
      spLine(ctx, -16, -44 + bob, -14, -24 + bob, gold, 3.4);
      spLine(ctx, 16, -44 + bob, 14, -24 + bob, gold, 3.4);
      spPoly(
        ctx,
        [
          [-26, -24 + bob],
          [-4, -32 + bob],
          [-2, -10 + bob * 0.8],
          [-24, -10 + bob * 0.8],
        ],
        dark,
        INK,
        3.8,
      );
      spPoly(
        ctx,
        [
          [26, -24 + bob],
          [4, -32 + bob],
          [2, -10 + bob * 0.8],
          [24, -10 + bob * 0.8],
        ],
        dark,
        INK,
        3.8,
      );
      spLine(ctx, -22, -22 + bob, -8, -28 + bob, armor, 2.4);
      spLine(ctx, 8, -28 + bob, 22, -22 + bob, armor, 2.4);
      spEllipse(ctx, 0, -18 + bob * 0.85, 5, 5, '#fde047', INK, 2.2);
      // Bikini bottoms
      spPoly(
        ctx,
        [
          [-32, 12 + bob * 0.5],
          [32, 12 + bob * 0.5],
          [10, 32 + bob * 0.3],
          [-10, 32 + bob * 0.3],
        ],
        dark,
        INK,
        4.0,
      );
      spLine(ctx, -30, 16 + bob * 0.45, 30, 16 + bob * 0.45, '#fde047', 2.8);
    } else {
      spLine(ctx, -16, -44 + bob, 0, -16 + bob * 0.8, '#fde047', 3.2);
      spLine(ctx, 16, -44 + bob, 0, -16 + bob * 0.8, '#fde047', 3.2);
      spLine(ctx, -28, -14 + bob * 0.8, 28, -14 + bob * 0.8, dark, 4.4);
      spPoly(ctx, [[0, -14 + bob * 0.8], [-16, -22 + bob * 0.8], [-14, -6 + bob * 0.8]], armor, INK, 2.8);
      spPoly(ctx, [[0, -14 + bob * 0.8], [16, -22 + bob * 0.8], [14, -6 + bob * 0.8]], armor, INK, 2.8);
      spPoly(
        ctx,
        [
          [-32, 12 + bob * 0.5],
          [32, 12 + bob * 0.5],
          [18, 32 + bob * 0.3],
          [-18, 32 + bob * 0.3],
        ],
        dark,
        INK,
        4.0,
      );
      spLine(ctx, -24, 16 + bob * 0.45, 24, 16 + bob * 0.45, '#fde047', 2.8);
    }
  }

  // ---- Arms (left fist ready, right gripping spear shaft) ----
  const armFill = sh ? skin : dark;
  spPoly(
    ctx,
    [
      [-32, -32 + bob],
      [-50, -10 + bob * 0.8],
      [-46, 18 + bob * 0.6],
      [-34, 18 + bob * 0.6],
      [-36, -6 + bob * 0.8],
      [-26, -22 + bob],
    ],
    armFill,
    INK,
    4.2,
  );
  spEllipse(ctx, -40, 22 + bob * 0.55, 8.5, 8.5, sh ? skin : armor, INK, 3.4);
  spPoly(
    ctx,
    [
      [32, -32 + bob],
      [56, -16 + bob * 0.8],
      [68, 2 + bob * 0.65],
      [56, 8 + bob * 0.65],
      [44, -8 + bob * 0.8],
      [26, -22 + bob],
    ],
    armFill,
    INK,
    4.2,
  );
  spEllipse(ctx, 62, 6 + bob * 0.65, 8.5, 8.5, sh ? skin : armor, INK, 3.4);

  // ---- Floating tilted cracked golden halo (safely inside y >= -124) ----
  ctx.save();
  ctx.translate(0, -116 + bob + Math.sin(t * 4.5) * 2.5);
  ctx.rotate(-0.14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 9.5, 0, 0.25, Math.PI * 2 - 0.15);
  ctx.stroke();
  ctx.strokeStyle = sh ? '#fde047' : gold;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 9.5, 0, 0.25, Math.PI * 2 - 0.15);
  ctx.stroke();
  ctx.restore();

  // ---- Head: LED Exorcist helmet (normal) OR canon unmasked silver-bob Lute (shiny) ----
  spVbox(ctx, -9, -50 + bob, 18, 14, sh ? skinShade : dark, INK);

  if (!sh) {
    // Twin swept white/black Exorcist helm horns
    for (const sx of [-1, 1] as const) {
      spPoly(
        ctx,
        [
          [sx * 16, -78 + bob],
          [sx * 36, -104 + bob],
          [sx * 46, -120 + bob],
          [sx * 28, -86 + bob],
        ],
        armor,
        INK,
        4.2,
      );
      spLine(ctx, sx * 22, -88 + bob, sx * 40, -110 + bob, dark, 3.4);
    }
    // Rounded matte-black Exorcist LED helmet mask
    spEllipse(ctx, 0, -76 + bob, 30, 29, dark, INK, 4.8);
    spLine(ctx, -20, -94 + bob, 20, -94 + bob, darkLite, 3.6);

    if (!isBack) {
      // Glowing fierce LED Exorcist chevron eyes
      spPoly(ctx, [[-22, -80 + bob], [-4, -73 + bob], [-8, -66 + bob], [-22, -73 + bob]], gold, null);
      spPoly(ctx, [[22, -80 + bob], [4, -73 + bob], [8, -66 + bob], [22, -73 + bob]], gold, null);
      spPx(ctx, -18, -77 + bob, 7, 4, goldCore);
      spPx(ctx, 11, -77 + bob, 7, 4, goldCore);
      // Razor-sharp glowing Exorcist LED grin
      spLine(ctx, -18, -62 + bob, -9, -55 + bob, goldCore, 3.8);
      spLine(ctx, -9, -55 + bob, 0, -61 + bob, goldCore, 3.8);
      spLine(ctx, 0, -61 + bob, 9, -55 + bob, goldCore, 3.8);
      spLine(ctx, 9, -55 + bob, 18, -62 + bob, goldCore, 3.8);
    } else {
      // Canon silver-white bob haircut emerging beneath back of helmet
      spPoly(
        ctx,
        [
          [-30, -70 + bob],
          [30, -70 + bob],
          [34, -38 + bob],
          [0, -30 + bob],
          [-34, -38 + bob],
        ],
        hair,
        INK,
        4.4,
      );
      spLine(ctx, -14, -66 + bob, -16, -38 + bob, armorShade, 3.2);
      spLine(ctx, 14, -66 + bob, 16, -38 + bob, armorShade, 3.2);
    }
  } else {
    // Shiny unmasked Lute — crisp silver-white angled bob + fierce golden eyes
    spEllipse(ctx, 0, -76 + bob, 27, 28, skin, INK, 4.6);
    if (!isBack) {
      spPoly(
        ctx,
        [
          [-32, -52 + bob],
          [-34, -96 + bob],
          [0, -108 + bob],
          [34, -96 + bob],
          [32, -52 + bob],
          [22, -62 + bob],
          [16, -86 + bob],
          [-4, -74 + bob],
          [-20, -86 + bob],
          [-24, -60 + bob],
        ],
        hair,
        INK,
        4.6,
      );
      spLine(ctx, -20, -96 + bob, 20, -96 + bob, hairHi, 4.0);
      // Sharp fierce golden eyes + determined glare
      spEllipse(ctx, -11, -72 + bob, 7.2, 6.2, '#ffffff', INK, 3.0);
      spEllipse(ctx, 11, -72 + bob, 7.2, 6.2, '#ffffff', INK, 3.0);
      spEllipse(ctx, -11, -72 + bob, 4.5, 5.0, '#eab308', null);
      spEllipse(ctx, 11, -72 + bob, 4.5, 5.0, '#eab308', null);
      spPx(ctx, -13, -75 + bob, 3, 3, '#ffffff');
      spPx(ctx, 9, -75 + bob, 3, 3, '#ffffff');
      spLine(ctx, -20, -80 + bob, -4, -77 + bob, INK, 4.4);
      spLine(ctx, 4, -77 + bob, 20, -80 + bob, INK, 4.4);
      spLine(ctx, -7, -58 + bob, 8, -59 + bob, '#64748b', 3.4);
    } else {
      spPoly(
        ctx,
        [
          [-33, -72 + bob],
          [-32, -98 + bob],
          [0, -108 + bob],
          [32, -98 + bob],
          [33, -72 + bob],
          [36, -38 + bob],
          [0, -30 + bob],
          [-36, -38 + bob],
        ],
        hair,
        INK,
        4.6,
      );
      spLine(ctx, -16, -90 + bob, -18, -38 + bob, armorShade, 3.2);
      spLine(ctx, 16, -90 + bob, 18, -38 + bob, armorShade, 3.2);
      spLine(ctx, -20, -96 + bob, 20, -96 + bob, hairHi, 3.8);
    }
  }

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH18: Record<string, BespokeSpriteDrawer> = {
  arc_boss_sevika_boss: drawSevikaUpgraded,
  hh_boss_velvette: drawVelvetteUpgraded,
  hh_boss_lute: drawLuteUpgraded,
};

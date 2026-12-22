/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XII (Batch 13: Set 3 Arcane & Underworld)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Ambessa Medarda (`arc_boss_ambessa`): Noxian Warlord General w/ rich bronze-brown skin,
 *     silver-streaked war braids, crimson-gold fur-collared wolf cape, sculpted armored hourglass
 *     silhouette & twin ember-edged Drakehound chain-blades. Shiny: Gold & crimson Medarda halter
 *     bikini w/ torque collar & translucent silk wrap.
 *   - Black Rose Deceiver / LeBlanc (`arc_boss_leblanc_echo`): Noxian shadow sorceress w/ jagged
 *     golden-crimson Black Rose crown, corseted obsidian-crimson mantle, floating illusion sigil &
 *     scarlet rose staff. Shiny: Black & rose-gold halter bikini w/ translucent scarlet smoke wrap.
 *   - Headmistress Hecate (`hd_boss_hecate`): Titaness of Witchcraft w/ giant curved obsidian
 *     witch hat & golden crescent band, glowing emerald eyes beneath shadowed brim, Crossroads
 *     robes, triple-moon halo & blazing Umbral Flame torches. Shiny: Emerald & gold crescent
 *     halter bikini w/ starry shawl & golden-trimmed witch hat.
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

// ---------------------------------------------------------------------------
// 1. AMBESSA MEDARDA — Noxian Warlord General (4x Rig)
// ---------------------------------------------------------------------------
export const drawAmbessa: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.4) * 3.0;
  const sway = Math.sin(t * 1.9) * 5.0;
  const pulse = Math.sin(t * 4.8);

  const skin = sh ? '#8c4c27' : '#854621';
  const skinShade = spAdj(skin, 0.78);
  const skinHi = spMix(skin, '#f5c79e', 0.34);

  const hair = '#1c1917';
  const hairSilver = '#cbd5e1';
  const gold = '#f59e0b';
  const goldHi = '#fde68a';
  const crimson = sh ? '#e11d48' : '#991b1b';
  const crimsonMid = sh ? '#f43f5e' : '#dc2626';
  const armor = '#2b1b18';
  const fur = sh ? '#fef3c7' : '#e7e5e4';
  const steel = '#cbd5e1';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 82, 20, 101, gold);
  spGlowAura(ctx, 0, -4 + bob, 118, '#f97316', sh ? 0.19 : 0.14);

  // Heavy sweeping Noxian crimson wolf war-cape (translucent silk wrap in shiny)
  ctx.save();
  if (sh) ctx.globalAlpha = 0.56;
  spPoly(
    ctx,
    [
      [-52, -46 + bob],
      [52, -46 + bob],
      [74 + sway * 0.5, 58 + bob * 0.4],
      [28 + sway * 0.3, 66 + bob * 0.3],
      [-28 + sway * 0.3, 66 + bob * 0.3],
      [-74 + sway * 0.5, 58 + bob * 0.4],
    ],
    crimson,
    INK,
    4.8,
  );
  // Gold hem stripe
  spLine(ctx, -64 + sway * 0.4, 48 + bob * 0.4, 64 + sway * 0.4, 48 + bob * 0.4, gold, 4.4);
  ctx.restore();

  // Cropped silver-streaked hair & braided back silhouette
  spPoly(
    ctx,
    [
      [-42, -104 + bob],
      [42, -104 + bob],
      [48, -58 + bob],
      [30, -44 + bob],
      [-30, -44 + bob],
      [-48, -58 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  spPx(ctx, -38, -86 + bob, 12, 18, hairSilver);
  spPx(ctx, 26, -86 + bob, 12, 18, hairSilver);

  // Strong sculpted athletic legs & gold-trimmed Noxian war greaves (flush y = 100)
  spPoly(
    ctx,
    [
      [-44, 16 + bob * 0.45],
      [-7, 18 + bob * 0.45],
      [-10, 62],
      [-46, 60],
      [-50, 28 + bob * 0.45],
    ],
    sh ? skin : armor,
    INK,
    4.8,
  );
  spPoly(
    ctx,
    [
      [7, 18 + bob * 0.45],
      [44, 16 + bob * 0.45],
      [50, 28 + bob * 0.45],
      [46, 60],
      [10, 62],
    ],
    sh ? skin : armor,
    INK,
    4.8,
  );
  spPx(ctx, -40, 28 + bob * 0.35, 9, 24, sh ? skinHi : '#451a13');
  spPx(ctx, 31, 28 + bob * 0.35, 9, 24, sh ? skinHi : '#451a13');
  if (!sh) {
    spPx(ctx, -46, 40 + bob * 0.3, 38, 6, gold);
    spPx(ctx, 8, 40 + bob * 0.3, 38, 6, gold);
  }

  spPoly(ctx, [[-46, 58], [-12, 58], [-18, 90], [-44, 90]], sh ? skin : armor, INK, 4.6);
  spPoly(ctx, [[12, 58], [46, 58], [44, 90], [18, 90]], sh ? skin : armor, INK, 4.6);
  spVbox(ctx, -50, 86, 32, 14, sh ? '#b45309' : '#1c1210', INK);
  spVbox(ctx, 18, 86, 32, 14, sh ? '#b45309' : '#1c1210', INK);
  spPx(ctx, -48, 96, 28, 4, gold);
  spPx(ctx, 20, 96, 28, 4, gold);

  // Curvy powerful hips & armored faulds / crimson-gold bikini bottoms
  spPoly(
    ctx,
    [
      [-30, 4 + bob * 0.7],
      [30, 4 + bob * 0.7],
      [52, 20 + bob * 0.5],
      [36, 36 + bob * 0.45],
      [0, 32 + bob * 0.45],
      [-36, 36 + bob * 0.45],
      [-52, 20 + bob * 0.5],
    ],
    sh ? crimson : armor,
    INK,
    4.8,
  );
  spPx(ctx, -40, 10 + bob * 0.6, 80, 7, gold);
  spVbox(ctx, -10, 8 + bob * 0.6, 20, 11, crimsonMid, INK);

  // Defined athletic waist / bare midriff
  spPoly(
    ctx,
    [
      [-26, -14 + bob],
      [26, -14 + bob],
      [25, 6 + bob * 0.7],
      [-25, 6 + bob * 0.7],
    ],
    sh ? skin : armor,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
    spLine(ctx, -14, -8 + bob * 0.9, -10, 2 + bob * 0.7, skinHi, 3.0);
    spLine(ctx, 14, -8 + bob * 0.9, 10, 2 + bob * 0.7, skinHi, 3.0);
  } else {
    spLine(ctx, 0, -14 + bob, 0, 6 + bob * 0.7, gold, 3.8);
  }

  // Sculpted broad-shouldered hourglass torso & bust
  spPoly(
    ctx,
    [
      [-38, -46 + bob],
      [38, -46 + bob],
      [42, -22 + bob],
      [26, -10 + bob],
      [-26, -10 + bob],
      [-42, -22 + bob],
    ],
    skin,
    INK,
    4.6,
  );

  if (!isBack) {
    spEllipse(ctx, -19, -25 + bob, 21, 18, sh ? crimson : armor, INK, 4.4);
    spEllipse(ctx, 19, -25 + bob, 21, 18, sh ? crimson : armor, INK, 4.4);
    spEllipse(ctx, -22, -30 + bob, 10, 5, sh ? crimsonMid : gold, null);
    spEllipse(ctx, 16, -30 + bob, 10, 5, sh ? crimsonMid : gold, null);
    spVbox(ctx, -12, -59 + bob, 24, 15, skin, INK);
    if (!sh) {
      // Sculpted Noxian gold chest harness + wolf-fur shoulder mantle
      spLine(ctx, -26, -44 + bob, 0, -24 + bob, gold, 5.2);
      spLine(ctx, 26, -44 + bob, 0, -24 + bob, gold, 5.2);
      spVbox(ctx, -8, -28 + bob, 16, 12, gold, INK);
      spEllipse(ctx, -40, -44 + bob, 18, 12, fur, INK, 4.2);
      spEllipse(ctx, 40, -44 + bob, 18, 12, fur, INK, 4.2);
    } else {
      // Ornate Medarda gold collar torque
      spLine(ctx, -22, -46 + bob, 22, -46 + bob, gold, 5.6);
      spLine(ctx, -18, -40 + bob, -6, -54 + bob, gold, 4.2);
      spLine(ctx, 18, -40 + bob, 6, -54 + bob, gold, 4.2);
      spFourPointStar(ctx, 0, -24 + bob, 7.5, goldHi);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Furred Noxian shoulder mantle + burnished gold wolf chevron plate!
      spPoly(
        ctx,
        [
          [-52, -46 + bob],
          [52, -46 + bob],
          [46, -24 + bob],
          [-46, -24 + bob],
        ],
        fur,
        INK,
        4.6,
      );
      spPoly(
        ctx,
        [
          [0, -28 + bob],
          [22, -12 + bob],
          [0, 6 + bob],
          [-22, -12 + bob],
        ],
        gold,
        INK,
        4.0,
      );
      spFourPointStar(ctx, 0, -11 + bob, 7.5, crimson);
    } else {
      spLine(ctx, -34, -24 + bob, 34, -24 + bob, gold, 4.4);
      spLine(ctx, -12, -54 + bob, -16, -24 + bob, gold, 3.8);
      spLine(ctx, 12, -54 + bob, 16, -24 + bob, gold, 3.8);
      spVbox(ctx, -8, -28 + bob, 16, 10, crimson, INK);
    }
  }

  // Sculpted muscular arms + twin curved Drakehound chain-blades!
  spPoly(
    ctx,
    [
      [-40, -42 + bob],
      [-60, -22 + bob],
      [-68, 2 + bob],
      [-52, 12 + bob],
      [-40, 2 + bob],
      [-46, -20 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -64, -4 + bob, 16, 8, gold); // bracer
  spPoly(
    ctx,
    [
      [40, -42 + bob],
      [60, -22 + bob],
      [70, -12 + bob],
      [62, 6 + bob],
      [46, -8 + bob],
      [44, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, 56, -12 + bob, 16, 8, gold);

  // Twin jagged Drakehound blades (right raised, left sweeping)
  spPoly(ctx, [[-64, 4 + bob], [-104, 24 + bob], [-108, 12 + bob], [-72, -6 + bob]], steel, INK, 4.0);
  spLine(ctx, -70, 2 + bob, -102, 18 + bob, '#f97316', 3.0);
  spPoly(ctx, [[64, -6 + bob], [108, -32 + bob], [112, -18 + bob], [70, 6 + bob]], steel, INK, 4.0);
  spLine(ctx, 70, -4 + bob, 106, -26 + bob, '#f97316', 3.0);
  spFourPointStar(ctx, 110, -26 + bob, 7.5 + pulse * 2.0, goldHi);

  // Head + fierce silver-streaked war-braids & gold ear cuffs
  spEllipse(ctx, 0, -82 + bob, 31, 30, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -88 + bob],
      [-30, -118 + bob],
      [0, -124 + bob],
      [30, -118 + bob],
      [36, -88 + bob],
      [32, -68 + bob],
      [18, -94 + bob],
      [0, -100 + bob],
      [-18, -94 + bob],
      [-32, -68 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -114 + bob, 40, 7, hairSilver);
  // Gold Medarda ear rings
  spEllipse(ctx, -32, -74 + bob, 6, 8, gold, INK, 2.8);
  spEllipse(ctx, 32, -74 + bob, 6, 8, gold, INK, 2.8);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -104 + bob],
        [36, -104 + bob],
        [36, -60 + bob],
        [0, -52 + bob],
        [-36, -60 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -18, -96 + bob, -18, -56 + bob, hairSilver, 4.0);
    spLine(ctx, 18, -96 + bob, 18, -56 + bob, hairSilver, 4.0);
    spPx(ctx, -10, -78 + bob, 20, 6, gold);
  } else {
    // Fierce commanding golden-amber Noxian eyes & bold smirk
    spLine(ctx, -24, -85 + bob, -6, -81 + bob, INK, 5.2);
    spLine(ctx, 6, -81 + bob, 24, -85 + bob, INK, 5.2);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fef3c7');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fef3c7');
    spPx(ctx, -16, -80 + bob, 7, 7, gold);
    spPx(ctx, 11, -80 + bob, 7, 7, gold);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    // Faint cheek war scar + confident smirk
    spLine(ctx, 14, -72 + bob, 22, -64 + bob, '#5c2c12', 2.6);
    spLine(ctx, -8, -62 + bob, 10, -65 + bob, '#7f1d1d', 3.8);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. BLACK ROSE DECEIVER (LEBLANC) — Noxian Shadow Sorceress (4x Rig)
// ---------------------------------------------------------------------------
export const drawLeBlanc: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.8) * 3.6;
  const sway = Math.sin(t * 2.0) * 5.2;
  const pulse = Math.sin(t * 5.2);

  const skin = sh ? '#f6dede' : '#f4e0e0';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#fff5f5';

  const hair = '#16111c';
  const hairHi = '#f43f5e';
  const obsidian = '#110d17';
  const obsHi = '#2c2238';
  const rose = '#f43f5e';
  const roseDark = '#9f1239';
  const gold = '#facc15';
  const goldDark = '#b45309';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 76, 19, 101, rose);
  spGlowAura(ctx, 0, -6 + bob, 118, rose, sh ? 0.22 : 0.16);

  // Floating Black Rose Illusion Sigil behind left shoulder
  const sx = -86 + Math.cos(t * 2.1) * 4;
  const sy = -44 + bob + Math.sin(t * 2.6) * 7;
  spPoly(
    ctx,
    [
      [sx, sy - 26],
      [sx + 20, sy],
      [sx, sy + 26],
      [sx - 20, sy],
    ],
    obsidian,
    gold,
    4.0,
  );
  spEllipse(ctx, sx, sy, 10, 10, rose, INK, 3.0);
  spFourPointStar(ctx, sx, sy, 7 + pulse * 2.0, gold);

  // Sweeping jagged shadow cloak (translucent scarlet smoke wrap in shiny)
  ctx.save();
  if (sh) ctx.globalAlpha = 0.56;
  spPoly(
    ctx,
    [
      [-48, -48 + bob],
      [48, -48 + bob],
      [74 + sway * 0.6, 52 + bob * 0.4],
      [34 + sway * 0.4, 38 + bob * 0.4],
      [0, 68 + bob * 0.3],
      [-34 + sway * 0.4, 38 + bob * 0.4],
      [-74 + sway * 0.6, 52 + bob * 0.4],
    ],
    sh ? roseDark : obsidian,
    INK,
    4.8,
  );
  spLine(ctx, -46, -42 + bob, -64 + sway * 0.5, 42 + bob * 0.4, rose, 3.4);
  spLine(ctx, 46, -42 + bob, 64 + sway * 0.5, 42 + bob * 0.4, rose, 3.4);
  ctx.restore();

  // Hair backdrop
  spPoly(
    ctx,
    [
      [-42, -104 + bob],
      [42, -104 + bob],
      [50, -48 + bob],
      [26, -34 + bob],
      [-26, -34 + bob],
      [-50, -48 + bob],
    ],
    hair,
    INK,
    4.6,
  );

  // Sculpted legs & thigh-high obsidian-gold heels (flush y = 100)
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-7, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-44, 30 + bob * 0.45],
    ],
    skin,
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
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, skinHi);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, skinHi);

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : obsidian, INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : obsidian, INK, 4.4);
  spVbox(ctx, -45, 88, 28, 12, sh ? roseDark : obsidian, INK);
  spVbox(ctx, 17, 88, 28, 12, sh ? roseDark : obsidian, INK);
  spPx(ctx, -43, 96, 24, 3, gold);
  spPx(ctx, 19, 96, 24, 3, gold);

  // Curvy hourglass hips & corseted skirt / side-chain bikini bottoms
  spPoly(
    ctx,
    [
      [-28, 4 + bob * 0.7],
      [28, 4 + bob * 0.7],
      [48, 20 + bob * 0.5],
      [34, 36 + bob * 0.45],
      [0, 32 + bob * 0.45],
      [-34, 36 + bob * 0.45],
      [-48, 20 + bob * 0.5],
    ],
    sh ? obsidian : roseDark,
    INK,
    4.6,
  );
  spPx(ctx, -36, 12 + bob * 0.55, 72, 6, gold);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Narrow waist
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : obsidian,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spLine(ctx, 0, -14 + bob, 0, 6 + bob * 0.7, gold, 3.6);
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
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? obsidian : roseDark, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? obsidian : roseDark, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? obsHi : rose, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? obsHi : rose, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, gold, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, gold, 4.0);
    spFourPointStar(ctx, 0, -24 + bob, 7.0, gold);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    if (!sh) {
      // Sharp upturned Noxian sorceress collar horns
      spPoly(ctx, [[-44, -44 + bob], [-20, -44 + bob], [-28, -76 + bob], [-50, -64 + bob]], obsidian, gold, 3.6);
      spPoly(ctx, [[44, -44 + bob], [20, -44 + bob], [28, -76 + bob], [50, -64 + bob]], obsidian, gold, 3.6);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Blooming crimson-and-gold Black Rose emblem across dark mantle!
      spPoly(
        ctx,
        [
          [-46, -46 + bob],
          [46, -46 + bob],
          [52 + sway * 0.4, 18 + bob],
          [-52 + sway * 0.4, 18 + bob],
        ],
        obsidian,
        INK,
        4.8,
      );
      spEllipse(ctx, 0, -20 + bob, 18, 16, rose, gold, 3.8);
      spEllipse(ctx, 0, -20 + bob, 8, 8, roseDark, INK, 2.8);
      spFourPointStar(ctx, 0, -20 + bob, 6.0, gold);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, gold, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
      spEllipse(ctx, 0, -24 + bob, 8, 8, rose, gold, 3.0);
    }
  }

  // Slender arms: right gripping ornate Black Rose Staff!
  spPoly(
    ctx,
    [
      [-38, -42 + bob],
      [-58, -20 + bob],
      [-58, 8 + bob],
      [-42, 12 + bob],
      [-38, 4 + bob],
      [-44, -18 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -42 + bob],
      [58, -24 + bob],
      [76, -16 + bob],
      [72, 0 + bob],
      [52, -8 + bob],
      [42, -22 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  // Ornate golden-crimson Black Rose staff
  spLine(ctx, 82, 86, 82, -62 + bob, goldDark, 7.0);
  spLine(ctx, 82, 86, 82, -62 + bob, gold, 3.2);
  spPoly(
    ctx,
    [
      [82, -92 + bob],
      [98, -70 + bob],
      [82, -52 + bob],
      [66, -70 + bob],
    ],
    gold,
    INK,
    3.8,
  );
  spEllipse(ctx, 82, -71 + bob, 10, 10, rose, '#fff1f2', 2.8);
  spFourPointStar(ctx, 82, -71 + bob, 8.0 + pulse * 2.4, '#ffffff');

  // Head + razor-sleek dark bob + iconic Black Rose golden-crimson jagged crown!
  spEllipse(ctx, 0, -82 + bob, 30, 29, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -118 + bob],
      [0, -122 + bob],
      [32, -118 + bob],
      [36, -86 + bob],
      [32, -60 + bob],
      [20, -88 + bob],
      [0, -96 + bob],
      [-20, -88 + bob],
      [-32, -60 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -112 + bob, 40, 6, hairHi);

  // Iconic floating jagged Black Rose crown circlet (tucked inside y >= -32 box)
  spPoly(
    ctx,
    [
      [-34, -104 + bob],
      [-26, -124 + bob],
      [-10, -110 + bob],
      [0, -128 + bob],
      [10, -110 + bob],
      [26, -124 + bob],
      [34, -104 + bob],
    ],
    gold,
    INK,
    4.2,
  );
  spEllipse(ctx, 0, -116 + bob, 6, 7, rose, INK, 2.8);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -104 + bob],
        [36, -104 + bob],
        [36, -58 + bob],
        [0, -52 + bob],
        [-36, -58 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPx(ctx, -24, -92 + bob, 48, 6, hairHi);
  } else {
    // Piercing enigmatic crimson-gold eyes + signature twin cheek markings
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.8);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.8);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, -16, -80 + bob, 7, 7, rose);
    spPx(ctx, 11, -80 + bob, 7, 7, rose);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spPx(ctx, -16, -69 + bob, 4, 7, rose); // twin Black Rose eye marks
    spPx(ctx, 12, -69 + bob, 4, 7, rose);
    spLine(ctx, -8, -62 + bob, 9, -64 + bob, roseDark, 3.8);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. HEADMISTRESS HECATE — Titaness of Witchcraft / Hades II (4x Rig)
// ---------------------------------------------------------------------------
export const drawHecate: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 3.8;
  const sway = Math.sin(t * 1.9) * 5.2;
  const flicker = Math.sin(t * 6.5);

  const skin = sh ? '#c5d6cc' : '#cfd8d3';
  const skinShade = spAdj(skin, 0.82);
  const skinHi = '#edf7f2';

  const robe = sh ? '#064e3b' : '#0f1f1c';
  const robeHi = sh ? '#059669' : '#1e3a34';
  const jade = '#4ade80';
  const jadeBright = '#bbf7d0';
  const gold = '#facc15';
  const goldDark = '#a16207';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 80, 20, 101, jade);
  spGlowAura(ctx, 0, -8 + bob, 122, jade, sh ? 0.22 : 0.17);

  // Floating Golden Triple-Moon Halo behind shoulders
  ctx.save();
  ctx.globalAlpha = 0.54;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(0, -48 + bob * 0.7, 84, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
  spEllipse(ctx, -64, -84 + bob * 0.7, 10, 14, gold, INK, 2.8);
  spEllipse(ctx, 64, -84 + bob * 0.7, 10, 14, gold, INK, 2.8);

  // Billowing glowing emerald flame hair flowing below the giant witch hat!
  spPoly(
    ctx,
    [
      [-48, -90 + bob],
      [48, -90 + bob],
      [68 + sway * 0.6, -12 + bob],
      [48 + sway * 0.8, 34 + bob * 0.5],
      [0, 18 + bob * 0.5],
      [-48 + sway * 0.7, 34 + bob * 0.5],
      [-68 + sway * 0.5, -12 + bob],
    ],
    jade,
    INK,
    4.6,
  );
  spPx(ctx, -38, -72 + bob, 76, 12, jadeBright);

  // Shiny translucent starry-teal shawl off arms
  if (sh) {
    spPoly(
      ctx,
      [
        [-54, -28 + bob],
        [-28, -22 + bob],
        [-44 + sway * 0.6, 62],
        [-76 + sway * 0.7, 52],
      ],
      'rgba(74, 222, 128, 0.36)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [54, -28 + bob],
        [28, -22 + bob],
        [44 + sway * 0.6, 62],
        [76 + sway * 0.7, 52],
      ],
      'rgba(74, 222, 128, 0.36)',
      INK,
      3.8,
    );
    spFourPointStar(ctx, -56 + sway * 0.4, 24 + bob * 0.4, 4.2, gold);
    spFourPointStar(ctx, 56 + sway * 0.4, 34 + bob * 0.4, 4.5, jadeBright);
    spFourPointStar(ctx, -48 + sway * 0.5, 48 + bob * 0.2, 3.4, '#ffffff');
    spFourPointStar(ctx, 48 + sway * 0.5, 16 + bob * 0.5, 3.4, gold);
  }

  // Sculpted hourglass legs & witch boots (flush y = 100)
  spPoly(
    ctx,
    [
      [-40, 18 + bob * 0.45],
      [-6, 20 + bob * 0.45],
      [-10, 62],
      [-44, 60],
      [-46, 30 + bob * 0.45],
    ],
    skin,
    INK,
    4.4,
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
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -38, 28 + bob * 0.35, 8, 24, skinHi);
  spPx(ctx, 30, 28 + bob * 0.35, 8, 24, skinHi);

  spPoly(ctx, [[-44, 58], [-12, 58], [-18, 90], [-42, 90]], robe, INK, 4.4);
  spPoly(ctx, [[12, 58], [44, 58], [42, 90], [18, 90]], robe, INK, 4.4);
  spVbox(ctx, -47, 87, 30, 13, '#07120f', INK);
  spVbox(ctx, 17, 87, 30, 13, '#07120f', INK);
  spPx(ctx, -45, 96, 26, 3, gold);
  spPx(ctx, 19, 96, 26, 3, gold);

  // Curvy hips & golden crescent belt / emerald-gold bikini bottoms
  spPoly(
    ctx,
    [
      [-28, 4 + bob * 0.7],
      [28, 4 + bob * 0.7],
      [50, 20 + bob * 0.5],
      [34, 36 + bob * 0.45],
      [0, 32 + bob * 0.45],
      [-34, 36 + bob * 0.45],
      [-50, 20 + bob * 0.5],
    ],
    robe,
    INK,
    4.6,
  );
  spPx(ctx, -38, 10 + bob * 0.6, 76, 7, goldDark);
  spEllipse(ctx, 0, 14 + bob * 0.6, 12, 8, gold, INK, 3.2);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Sculpted toned midriff & waist
  spPoly(
    ctx,
    [
      [-23, -14 + bob],
      [23, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  spLine(ctx, -18, 2 + bob * 0.75, 18, 2 + bob * 0.75, gold, 3.2);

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
    spEllipse(ctx, -20, -30 + bob, 9, 5, robeHi, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, robeHi, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, gold, 4.2);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, gold, 4.2);
    spFourPointStar(ctx, 0, -24 + bob, 7.5, jade);
    spVbox(ctx, -11, -59 + bob, 22, 15, skin, INK);
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Crossroads witch mantle w/ glowing golden triple-moon phase sigil!
      spPoly(
        ctx,
        [
          [-48, -46 + bob],
          [48, -46 + bob],
          [56 + sway * 0.4, 24 + bob],
          [-56 + sway * 0.4, 24 + bob],
        ],
        robe,
        INK,
        4.8,
      );
      spEllipse(ctx, 0, -16 + bob, 14, 14, gold, INK, 3.6);
      spEllipse(ctx, -22, -16 + bob, 8, 12, jade, INK, 3.0);
      spEllipse(ctx, 22, -16 + bob, 8, 12, jade, INK, 3.0);
    } else {
      spLine(ctx, -32, -24 + bob, 32, -24 + bob, gold, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
      spEllipse(ctx, 0, -24 + bob, 9, 9, jade, gold, 3.0);
    }
  }

  // Sculpted arms holding TWIN blazing Umbral Flame Lunar Torches!
  spPoly(
    ctx,
    [
      [-38, -42 + bob],
      [-58, -24 + bob],
      [-76, -18 + bob],
      [-72, -2 + bob],
      [-52, -8 + bob],
      [-42, -22 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -42 + bob],
      [58, -24 + bob],
      [76, -18 + bob],
      [72, -2 + bob],
      [52, -8 + bob],
      [42, -22 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  // Left & Right Umbral Flame Torches
  for (const dir of [-1, 1] as const) {
    const tx = dir * 82;
    const ty = -24 + bob;
    spLine(ctx, tx, ty + 28, tx, ty - 18, goldDark, 7.0);
    spLine(ctx, tx, ty + 28, tx, ty - 18, gold, 3.2);
    // Blazing layered emerald witch flame + rising embers
    spPoly(
      ctx,
      [
        [tx, ty - 52 - flicker * 4],
        [tx + 14, ty - 24],
        [tx, ty - 12],
        [tx - 14, ty - 24],
      ],
      jade,
      INK,
      3.6,
    );
    spPoly(
      ctx,
      [
        [tx, ty - 42 - flicker * 3],
        [tx + 7, ty - 25],
        [tx, ty - 16],
        [tx - 7, ty - 25],
      ],
      jadeBright,
      null,
    );
    spEllipse(ctx, tx + dir * 8, ty - 56 - flicker * 3, 3.2, 3.2, jadeBright, INK, 1.4);
    spFourPointStar(ctx, tx, ty - 26, 7.5 + flicker * 1.5, '#ffffff');
  }

  // Shadowed veiled witch face beneath brim + giant curved obsidian witch hat!
  spEllipse(ctx, 0, -82 + bob, 30, 28, isBack ? robe : '#091411', INK, 4.8);
  if (!isBack) {
    // Glowing iconic lime-emerald witch eyes peering beneath shadowed hat brim
    spPx(ctx, -20, -82 + bob, 13, 8, jade);
    spPx(ctx, 7, -82 + bob, 13, 8, jade);
    spPx(ctx, -16, -80 + bob, 6, 4, '#ffffff');
    spPx(ctx, 11, -80 + bob, 6, 4, '#ffffff');
    spLine(ctx, -8, -64 + bob, 8, -64 + bob, jadeBright, 3.0);
  }

  // Iconic giant sweeping Hecate Witch Hat + golden crescent band
  spPoly(
    ctx,
    [
      [-86, -88 + bob],
      [0, -108 + bob],
      [86, -88 + bob],
      [50, -76 + bob],
      [-50, -76 + bob],
    ],
    robe,
    INK,
    5.0,
  );
  // Sweeping pointed witch cone curling dramatically right (kept inside top sprite edge)
  spPoly(
    ctx,
    [
      [-38, -94 + bob],
      [-26, -122 + bob],
      [22, -128 + bob],
      [54, -114 + bob],
      [26, -112 + bob],
      [38, -94 + bob],
    ],
    robe,
    INK,
    4.8,
  );
  // Golden witch hat band, crescent emblem & mystic brim runes
  spLine(ctx, -74, -88 + bob, 0, -104 + bob, jade, 2.6);
  spLine(ctx, 0, -104 + bob, 74, -88 + bob, jade, 2.6);
  spPx(ctx, -20, -120 + bob, 32, 4, robeHi); // hat cone fold sheen
  spPx(ctx, -40, -100 + bob, 80, 9, gold);
  spEllipse(ctx, 0, -96 + bob, 11, 11, jade, INK, 3.0);
  spEllipse(ctx, 2, -97 + bob, 5, 5, '#ffffff', null);
  spEllipse(ctx, -56, -86 + bob, 4, 4, gold, null);
  spEllipse(ctx, 56, -86 + bob, 4, 4, gold, null);
  spFourPointStar(ctx, -38, -86 + bob, 4.2, jadeBright);
  spFourPointStar(ctx, 38, -86 + bob, 4.2, jadeBright);

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH13: Record<string, BespokeSpriteDrawer> = {
  arc_boss_ambessa: drawAmbessa,
  arc_boss_leblanc_echo: drawLeBlanc,
  hd_boss_hecate: drawHecate,
};

/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XVI (Batch 17: Set 7 Anime Icons)
 * Upgrades existing legacy sprites in-place (routed from Expansion, Batch 6 & main registry — zero overlap!)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Makima (`csm_boss_makima`): Control Devil w/ light-auburn braided ponytail, golden concentric
 *     ringed eyes, crisp Public Safety shirt/tie, open trenchcoat drape & crimson control chains.
 *     Shiny: Kyoto Resort ivory & black-tie halter bikini w/ translucent crimson silk wrap.
 *   - Reze (`csm_boss_reze_bomb`): Bomb Devil hybrid w/ angular steel torpedo helm, glowing amber
 *     visor/fuse vents, grenade-pin choker & explosive fin skirt. Shiny: Iconic poolside human Reze
 *     w/ deep violet bob, emerald eyes, black pin choker & violet-gold fireworks halter bikini.
 *   - Jinx (`arc_boss_jinx_boss`): Arcane Loose Cannon w/ ultra-long electric-cyan twin braids,
 *     glowing magenta shimmer eyes, X-harness crop top, cyan cloud tattoos & massive Fishbones
 *     shark rocket launcher. Shiny: Zaun Boardwalk neon-pink & cyan halter bikini w/ holo wrap.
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
// 1. MAKIMA — Control Devil / Public Safety Director (4x Rig)
// ---------------------------------------------------------------------------
export const drawMakimaUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.2) * 3.0;
  const sway = Math.sin(t * 1.7) * 4.6;
  const pulse = Math.sin(t * 4.8);

  const skin = sh ? '#f9d8c4' : '#fae0d0';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#fff5ee';

  const hair = '#e14957'; // iconic Makima light coral-auburn
  const hairMid = '#f43f5e';
  const hairHi = '#fda4af';

  const shirt = '#f8fafc';
  const suit = '#18181b';
  const coat = '#27272a';
  const coatHi = '#52525b';
  const gold = '#facc15';
  const crimson = '#dc2626';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, crimson);
  spGlowAura(ctx, 0, -8 + bob, 124, sh ? gold : crimson, 0.16);

  // Iconic floating golden-crimson Control Halo & radiating chains behind shoulders!
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, -56 + bob * 0.7, 86, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.restore();
  // Swirling crimson Control Chains arcing cleanly left & right
  for (const dir of [-1, 1] as const) {
    spLine(ctx, dir * 18, -10 + bob * 0.6, dir * 88, -56 + bob + Math.sin(t * 3 + dir) * 4, crimson, 4.4);
    spLine(ctx, dir * 18, -10 + bob * 0.6, dir * 88, -56 + bob + Math.sin(t * 3 + dir) * 4, '#fca5a5', 1.6);
    spEllipse(ctx, dir * 56, -34 + bob * 0.8, 5, 4, gold, INK, 1.8);
    spEllipse(ctx, dir * 82, -52 + bob + Math.sin(t * 3 + dir) * 4, 5, 4, gold, INK, 1.8);
  }
  spFourPointStar(ctx, -90, -58 + bob + pulse * 1.6, 5.8, gold);
  spFourPointStar(ctx, 90, -58 + bob - pulse * 1.6, 5.8, '#ffffff');

  // Draped Public Safety dark trenchcoat (normal) or sheer crimson silk resort wrap (shiny)
  if (!sh) {
    spPoly(
      ctx,
      [
        [-48, -46 + bob],
        [48, -46 + bob],
        [68 + sway * 0.45, 58],
        [34, 50],
        [0, 56],
        [-34, 50],
        [-68 + sway * 0.45, 58],
      ],
      coat,
      INK,
      4.8,
    );
    spLine(ctx, -46, -42 + bob, -60 + sway * 0.4, 52, coatHi, 3.4);
    spLine(ctx, 46, -42 + bob, 60 + sway * 0.4, 52, coatHi, 3.4);
  } else {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-42 + sway * 0.6, 68],
        [-72 + sway * 0.7, 56],
      ],
      'rgba(220, 38, 38, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 8 + bob * 0.6],
        [26, 2 + bob * 0.6],
        [42 + sway * 0.6, 68],
        [72 + sway * 0.7, 56],
      ],
      'rgba(220, 38, 38, 0.42)',
      INK,
      3.8,
    );
  }

  // Sculpted hourglass legs: tailored black dress trousers or bare porcelain legs (flush y = 100)
  spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], sh ? skin : suit, INK, 4.4);
  spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], sh ? skin : suit, INK, 4.4);
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#3f3f46');
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#3f3f46');

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : suit, INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : suit, INK, 4.4);
  if (sh) {
    spLine(ctx, -40, 74, -16, 78, gold, 3.6);
    spLine(ctx, 16, 78, 40, 74, gold, 3.6);
  }
  spVbox(ctx, -46, 87, 29, 13, '#09090b', INK);
  spVbox(ctx, 17, 87, 29, 13, '#09090b', INK);
  spPx(ctx, -44, 96, 25, 3, gold);
  spPx(ctx, 19, 96, 25, 3, gold);

  // Curvy hourglass hips & tailored black belt / resort ivory-black bikini bottoms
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
    suit,
    INK,
    4.6,
  );
  spPx(ctx, -38, 10 + bob * 0.6, 76, 6, sh ? shirt : '#3f3f46');
  spVbox(ctx, -8, 9 + bob * 0.6, 16, 8, gold, INK);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Slender waist / crisp white shirt & black tie (or bare midriff in shiny)
  spPoly(ctx, [[-22, -14 + bob], [22, -14 + bob], [22, 6 + bob * 0.7], [-22, 6 + bob * 0.7]], sh ? skin : shirt, INK, 4.4);
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spPx(ctx, -4, -14 + bob, 8, 18, suit); // crisp Public Safety tie!
    spLine(ctx, -14, -8 + bob, -10, 4 + bob * 0.7, '#cbd5e1', 2.4);
    spLine(ctx, 14, -8 + bob, 10, 4 + bob * 0.7, '#cbd5e1', 2.4);
  }

  // Upper torso & hourglass bust
  spPoly(ctx, [[-34, -46 + bob], [34, -46 + bob], [38, -22 + bob], [23, -10 + bob], [-23, -10 + bob], [-38, -22 + bob]], skin, INK, 4.4);
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, shirt, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, shirt, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, '#e2e8f0', null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, '#e2e8f0', null);
    if (!sh) {
      // Crisp shirt collar & iconic Public Safety black tie knot!
      spPoly(ctx, [[-18, -46 + bob], [18, -46 + bob], [10, -34 + bob], [-10, -34 + bob]], shirt, INK, 3.2);
      spPx(ctx, -4, -44 + bob, 8, 34, suit);
      spEllipse(ctx, 0, -40 + bob, 5, 5, suit, INK, 2.0);
    } else {
      spLine(ctx, -16, -42 + bob, -4, -55 + bob, suit, 4.2);
      spLine(ctx, 16, -42 + bob, 4, -55 + bob, suit, 4.2);
      spPx(ctx, -3, -28 + bob, 6, 14, suit); // playful micro tie accent on halter
    }
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
  } else {
    // DISTINCT BACK VIEW: Sculpted long Makima coral-auburn braid cascading down spine!
    if (!sh) {
      spPoly(ctx, [[-44, -46 + bob], [44, -46 + bob], [42, -6 + bob], [-42, -6 + bob]], coat, INK, 4.6);
      spLine(ctx, 0, -42 + bob, 0, -8 + bob, coatHi, 3.4);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, suit, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, suit, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, suit, 3.6);
    }
    // Signature thick braided hair tail down the back!
    spPoly(
      ctx,
      [
        [-10, -58 + bob],
        [10, -58 + bob],
        [12 + sway * 0.4, 24 + bob * 0.5],
        [0 + sway * 0.5, 42 + bob * 0.4],
        [-12 + sway * 0.4, 24 + bob * 0.5],
      ],
      hair,
      INK,
      4.4,
    );
    spLine(ctx, -6, -42 + bob, 6 + sway * 0.2, -32 + bob, hairMid, 3.2);
    spLine(ctx, -7, -20 + bob, 7 + sway * 0.3, -10 + bob, hairMid, 3.2);
    spLine(ctx, -6, 2 + bob * 0.7, 6 + sway * 0.4, 12 + bob * 0.6, hairMid, 3.2);
    spEllipse(ctx, 0 + sway * 0.45, 28 + bob * 0.5, 8, 5, suit, INK, 2.2); // black ribbon tie
  }

  // Arms: serene composed posture, subtle gloved hand raising "Bang." gesture!
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-58, 8 + bob], [-42, 10 + bob], [-42, -18 + bob]], sh ? skin : shirt, INK, 4.2);
  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], sh ? skin : shirt, INK, 4.2);
  spPx(ctx, 64, -18 + bob, 10, 6, skin);
  spFourPointStar(ctx, 84, -14 + bob + pulse * 2.0, 6.2, gold);

  // Sculpted head + signature center-parted Makima hair & long side locks
  spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -118 + bob],
      [0, -122 + bob],
      [32, -118 + bob],
      [36, -86 + bob],
      [34, -44 + bob],
      [20, -48 + bob],
      [22, -88 + bob],
      [0, -96 + bob],
      [-22, -88 + bob],
      [-20, -48 + bob],
      [-34, -44 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -18, -112 + bob, 36, 6, hairHi);

  if (isBack) {
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [34, -56 + bob], [-34, -56 + bob]], hair, INK, 4.6);
    spPx(ctx, -22, -94 + bob, 44, 6, hairHi);
    spEllipse(ctx, 0, -58 + bob, 10, 6, suit, INK, 2.4);
  } else {
    // ICONIC concentric golden ringed Control Devil eyes & serene slight smile
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.6);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.6);
    spEllipse(ctx, -13, -78 + bob, 8, 7, '#fffbeb', INK, 2.4);
    spEllipse(ctx, 13, -78 + bob, 8, 7, '#fffbeb', INK, 2.4);
    spEllipse(ctx, -13, -78 + bob, 6, 5.5, gold, '#991b1b', 2.0);
    spEllipse(ctx, 13, -78 + bob, 6, 5.5, gold, '#991b1b', 2.0);
    spEllipse(ctx, -13, -78 + bob, 2.6, 2.6, '#991b1b', null);
    spEllipse(ctx, 13, -78 + bob, 2.6, 2.6, '#991b1b', null);
    spLine(ctx, -7, -62 + bob, 8, -63 + bob, '#be123c', 3.4);
    if (sh) {
      // Gold halo-accent resort sunglasses perched on brow
      spVbox(ctx, -22, -106 + bob, 18, 9, '#18181b', gold);
      spVbox(ctx, 4, -106 + bob, 18, 9, '#18181b', gold);
      spPx(ctx, -20, -104 + bob, 14, 2, gold);
      spPx(ctx, 6, -104 + bob, 14, 2, gold);
    }
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. REZE — Bomb Devil / Poolside Fireworks Girl (4x Rig)
// ---------------------------------------------------------------------------
export const drawRezeBombUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.9) * 3.6;
  const sway = Math.sin(t * 2.2) * 4.8;
  const spark = Math.sin(t * 10);

  const skin = sh ? '#f7dfd4' : '#e2e8f0';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = '#fff7f2';

  const steel = '#334155';
  const steelHi = '#94a3b8';
  const dark = '#0f172a';
  const purple = '#312e81';
  const purpleHi = '#6366f1';
  const amber = '#f59e0b';
  const fire = '#f97316';
  const gold = '#facc15';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, sh ? purpleHi : fire);
  spGlowAura(ctx, 0, -6 + bob, 122, sh ? gold : fire, 0.17);

  // Orbiting explosive sparks / poolside fireworks behind shoulders
  spFourPointStar(ctx, -88, -44 + bob + spark * 3.0, 8.5, gold);
  spFourPointStar(ctx, 88, -50 + bob - spark * 3.0, 9.0, fire);
  spFourPointStar(ctx, -74, 16 + bob * 0.5, 6.0, sh ? '#fde047' : amber);
  spFourPointStar(ctx, 76, 12 + bob * 0.5, 6.5, sh ? purpleHi : gold);

  // Shiny translucent orange-gold firework sarong wrap
  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-42 + sway * 0.6, 66],
        [-72 + sway * 0.7, 56],
      ],
      'rgba(249, 115, 22, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 8 + bob * 0.6],
        [26, 2 + bob * 0.6],
        [42 + sway * 0.6, 66],
        [72 + sway * 0.7, 56],
      ],
      'rgba(249, 115, 22, 0.42)',
      INK,
      3.8,
    );
  }

  // Sculpted hourglass legs & sleek boots / poolside sandals (flush y = 100)
  spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], sh ? skin : dark, INK, 4.4);
  spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], sh ? skin : dark, INK, 4.4);
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, sh ? skinHi : steel);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, sh ? skinHi : steel);

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : '#1e293b', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : '#1e293b', INK, 4.4);
  if (sh) {
    spLine(ctx, -40, 74, -16, 78, gold, 3.6);
    spLine(ctx, 16, 78, 40, 74, gold, 3.6);
  }
  spVbox(ctx, -46, 87, 29, 13, dark, INK);
  spVbox(ctx, 17, 87, 29, 13, dark, INK);
  spPx(ctx, -44, 96, 25, 3, gold);
  spPx(ctx, 19, 96, 25, 3, gold);

  // Curvy hourglass hips & stylized torpedo-fin apron skirt (normal) / violet bikini bottoms (shiny)
  if (!sh) {
    spPoly(
      ctx,
      [
        [-28, 4 + bob * 0.7],
        [28, 4 + bob * 0.7],
        [56 + sway * 0.35, 50],
        [24, 38],
        [0, 52],
        [-24, 38],
        [-56 + sway * 0.35, 50],
      ],
      steel,
      INK,
      4.6,
    );
    spLine(ctx, -48 + sway * 0.3, 44, -22, 18 + bob * 0.5, amber, 3.8);
    spLine(ctx, 48 + sway * 0.3, 44, 22, 18 + bob * 0.5, amber, 3.8);
    spPx(ctx, -36, 10 + bob * 0.6, 72, 6, fire);
  } else {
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
      purple,
      INK,
      4.6,
    );
    spPx(ctx, -38, 10 + bob * 0.6, 76, 6, gold);
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Slender waist / toned midriff
  spPoly(ctx, [[-22, -14 + bob], [22, -14 + bob], [22, 6 + bob * 0.7], [-22, 6 + bob * 0.7]], sh ? skin : dark, INK, 4.4);
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spPx(ctx, -4, -12 + bob, 8, 16, steelHi); // steel corset fuse strip
  }

  // Upper torso & hourglass bust
  spPoly(ctx, [[-34, -46 + bob], [34, -46 + bob], [38, -22 + bob], [23, -10 + bob], [-23, -10 + bob], [-38, -22 + bob]], skin, INK, 4.4);
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? purple : dark, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? purple : dark, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? purpleHi : steel, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? purpleHi : steel, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? gold : amber, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? gold : amber, 4.0);
    // ICONIC black choker with grenade pull-ring pin!
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    spPx(ctx, -11, -53 + bob, 22, 5, '#09090b');
    spEllipse(ctx, 12, -50 + bob, 5, 5, gold, INK, 2.0); // grenade pull-pin ring!
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Torpedo fin spine vents + sparking exhaust!
      spPoly(ctx, [[-36, -44 + bob], [36, -44 + bob], [30, -8 + bob], [-30, -8 + bob]], steel, INK, 4.4);
      spVbox(ctx, -12, -36 + bob, 24, 18, dark, INK);
      spPx(ctx, -6, -32 + bob, 12, 4, fire);
      spPx(ctx, -6, -24 + bob, 12, 4, gold);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, gold, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
      spEllipse(ctx, 0, -24 + bob, 6, 6, '#10b981', gold, 2.2);
    }
  }

  // Arms wrapped in crackling fuse bands (normal) or bare poolside arms (shiny)
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-60, 8 + bob], [-44, 12 + bob], [-40, 2 + bob], [-44, -20 + bob]], sh ? skin : steel, INK, 4.2);
  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], sh ? skin : steel, INK, 4.2);
  spPx(ctx, -58, -4 + bob, 14, 6, sh ? gold : fire);
  spPx(ctx, 64, -20 + bob, 10, 7, sh ? gold : fire);

  if (!sh) {
    // ICONIC Bomb Devil angular steel torpedo-head helmet (normal mode)!
    spPoly(
      ctx,
      [
        [-32, -56 + bob],
        [-36, -86 + bob],
        [-22, -110 + bob],
        [0, -124 + bob],
        [22, -110 + bob],
        [36, -86 + bob],
        [32, -56 + bob],
      ],
      steel,
      INK,
      5.0,
    );
    // Side stabilizer torpedo fins
    spPoly(ctx, [[-34, -84 + bob], [-52, -74 + bob], [-32, -62 + bob]], steelHi, INK, 3.8);
    spPoly(ctx, [[34, -84 + bob], [52, -74 + bob], [32, -62 + bob]], steelHi, INK, 3.8);
    spPx(ctx, -18, -108 + bob, 36, 5, steelHi);
    if (!isBack) {
      // Blazing amber-yellow visor slit & jagged torpedo grin vent
      spPoly(ctx, [[-24, -88 + bob], [24, -88 + bob], [18, -76 + bob], [-18, -76 + bob]], gold, INK, 3.2);
      spLine(ctx, -14, -66 + bob, 14, -66 + bob, fire, 4.8);
      spPx(ctx, -10, -68 + bob, 4, 4, dark);
      spPx(ctx, -2, -68 + bob, 4, 4, dark);
      spPx(ctx, 6, -68 + bob, 4, 4, dark);
    } else {
      spLine(ctx, 0, -118 + bob, 0, -58 + bob, dark, 5.2);
      spEllipse(ctx, 0, -82 + bob, 10, 10, fire, INK, 3.0);
    }
  } else {
    // ICONIC POOLSIDE HUMAN REZE: deep violet bob, emerald eyes & sweet smile!
    spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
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
      purple,
      INK,
      4.8,
    );
    spPx(ctx, -20, -112 + bob, 38, 6, purpleHi);
    if (isBack) {
      spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [36, -56 + bob], [0, -48 + bob], [-36, -56 + bob]], purple, INK, 4.6);
      spPx(ctx, -24, -92 + bob, 48, 6, purpleHi);
    } else {
      // Sparkling emerald Reze eyes & charming playful smile
      spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.6);
      spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.6);
      spPx(ctx, -20, -81 + bob, 12, 9, '#ecfdf5');
      spPx(ctx, 8, -81 + bob, 12, 9, '#ecfdf5');
      spPx(ctx, -16, -80 + bob, 7, 7, '#10b981');
      spPx(ctx, 11, -80 + bob, 7, 7, '#10b981');
      spPx(ctx, -14, -78 + bob, 3, 3, INK);
      spPx(ctx, 13, -78 + bob, 3, 3, INK);
      spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
      spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
      spLine(ctx, -8, -62 + bob, 9, -63 + bob, '#db2777', 3.6);
    }
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. JINX — Arcane / Loose Cannon w/ Fishbones (4x Rig)
// ---------------------------------------------------------------------------
export const drawJinxUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 3.1) * 3.8;
  const sway = Math.sin(t * 2.6) * 6.0;
  const pulse = Math.sin(t * 6.4);

  const skin = '#f8eae4';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#ffffff';

  const hair = sh ? '#06b6d4' : '#00b4d8';
  const hairHi = '#67e8f9';
  const pink = '#ff2a85';
  const pinkHi = '#f472b6';
  const dark = '#18181b';
  const denim = '#1e3a5f';
  const metal = '#475569';
  const gold = '#facc15';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 82, 20, 101, pink);
  spGlowAura(ctx, 0, -6 + bob, 122, sh ? hairHi : pink, 0.17);

  // ICONIC ULTRA-LONG FLOWING ELECTRIC-CYAN TWIN BRAIDS w/ gold brass ties!
  spPoly(
    ctx,
    [
      [-32, -92 + bob],
      [-74 + sway * 0.6, -24 + bob],
      [-86 + sway * 0.9, 54],
      [-64 + sway * 0.8, 66],
      [-52 + sway * 0.6, -12 + bob],
      [-26, -64 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [32, -92 + bob],
      [74 - sway * 0.6, -24 + bob],
      [86 - sway * 0.9, 54],
      [64 - sway * 0.8, 66],
      [52 - sway * 0.6, -12 + bob],
      [26, -64 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  // Gold brass bullet braid cuffs & glossy braid chevrons
  spVbox(ctx, -84 + sway * 0.8, 36, 24, 9, gold, INK);
  spVbox(ctx, 60 - sway * 0.8, 36, 24, 9, gold, INK);
  spLine(ctx, -58 + sway * 0.4, -22 + bob, -72 + sway * 0.7, 26, hairHi, 3.6);
  spLine(ctx, 58 - sway * 0.4, -22 + bob, 72 - sway * 0.7, 26, hairHi, 3.6);

  // Shiny translucent Zaun neon-pink holographic wrap sash
  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-42 + sway * 0.6, 66],
        [-72 + sway * 0.7, 56],
      ],
      'rgba(255, 42, 133, 0.38)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 8 + bob * 0.6],
        [26, 2 + bob * 0.6],
        [42 + sway * 0.6, 66],
        [72 + sway * 0.7, 56],
      ],
      'rgba(103, 232, 249, 0.38)',
      INK,
      3.8,
    );
  }

  // Sculpted punk hourglass legs & mismatching combat boots (flush y = 100)
  spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], skin, INK, 4.4);
  spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], skin, INK, 4.4);
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, skinHi);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, skinHi);
  spLine(ctx, -32, 34 + bob * 0.3, -24, 48 + bob * 0.2, pink, 3.4); // punk garter stripe

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : '#0f172a', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : '#0f172a', INK, 4.4);
  if (sh) {
    spLine(ctx, -40, 74, -16, 78, pink, 3.8);
    spLine(ctx, 16, 78, 40, 74, hairHi, 3.8);
  } else {
    spPx(ctx, -40, 66, 26, 6, pink);
    spPx(ctx, 14, 72, 26, 6, hairHi);
  }
  spVbox(ctx, -46, 87, 29, 13, '#0f172a', INK);
  spVbox(ctx, 17, 87, 29, 13, '#0f172a', INK);
  spPx(ctx, -44, 96, 25, 3, pink);
  spPx(ctx, 19, 96, 25, 3, hairHi);

  // Curvy hourglass hips & bullet belt / Zaun neon bikini bottoms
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
    sh ? hair : denim,
    INK,
    4.6,
  );
  // Signature golden bullet ammo belt!
  spPx(ctx, -38, 10 + bob * 0.6, 76, 6, dark);
  spPx(ctx, -30, 10 + bob * 0.6, 7, 8, gold);
  spPx(ctx, -12, 10 + bob * 0.6, 7, 8, gold);
  spPx(ctx, 6, 10 + bob * 0.6, 7, 8, gold);
  spPx(ctx, 24, 10 + bob * 0.6, 7, 8, gold);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, pink, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, pink, 4.2);
  }

  // Slender waist / toned midriff w/ stylized blue cloud tattoo peek
  spPoly(ctx, [[-22, -14 + bob], [22, -14 + bob], [22, 6 + bob * 0.7], [-22, 6 + bob * 0.7]], skin, INK, 4.4);
  spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  spEllipse(ctx, -14, -4 + bob * 0.85, 5, 4, hairHi, null); // signature cloud tattoo!
  spEllipse(ctx, -10, -8 + bob * 0.85, 4, 3, hair, null);

  // Upper torso & hourglass bust + iconic neon-pink X-harness crop top
  spPoly(ctx, [[-34, -46 + bob], [34, -46 + bob], [38, -22 + bob], [23, -10 + bob], [-23, -10 + bob], [-38, -22 + bob]], skin, INK, 4.4);
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? pink : dark, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? pink : dark, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? pinkHi : '#3f3f46', null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? pinkHi : '#3f3f46', null);
    spLine(ctx, -16, -42 + bob, 16, -12 + bob, pink, 4.2); // X-harness straps!
    spLine(ctx, 16, -42 + bob, -16, -12 + bob, sh ? hairHi : pink, 4.2);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
  } else {
    // DISTINCT BACK VIEW: Crossed pink X-harness & graffiti cloud mark
    spLine(ctx, -28, -42 + bob, 26, -10 + bob, pink, 4.8);
    spLine(ctx, 28, -42 + bob, -26, -10 + bob, sh ? hairHi : pink, 4.8);
    spEllipse(ctx, 0, -24 + bob, 9, 7, hairHi, INK, 2.6);
  }

  // Arms: punk wrist wraps & hoisting HUGE Fishbones shark rocket launcher!
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-60, 8 + bob], [-44, 12 + bob], [-40, 2 + bob], [-44, -20 + bob]], skin, INK, 4.2);
  spPx(ctx, -58, -2 + bob, 14, 7, pink);
  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], skin, INK, 4.2);
  spPx(ctx, 62, -20 + bob, 12, 7, hairHi);

  // MASSIVE ICONIC FISHBONES SHARK ROCKET LAUNCHER!
  spPoly(
    ctx,
    [
      [48, -32 + bob],
      [112, -46 + bob],
      [120, -24 + bob],
      [108, -10 + bob],
      [52, -8 + bob],
    ],
    metal,
    INK,
    4.6,
  );
  // Painted white shark teeth & glowing yellow Fishbones eye!
  spPoly(ctx, [[94, -36 + bob], [104, -26 + bob], [98, -20 + bob], [112, -22 + bob], [106, -12 + bob]], '#f8fafc', INK, 2.4);
  spEllipse(ctx, 84, -30 + bob, 6, 6, gold, INK, 2.4);
  spEllipse(ctx, 84, -30 + bob, 2.5, 2.5, INK, null);
  spLine(ctx, 56, -24 + bob, 76, -28 + bob, pink, 4.4);
  spFourPointStar(ctx, 120, -28 + bob, 9.0 + pulse * 2.4, pink);
  spFourPointStar(ctx, -84, -38 + bob - pulse * 2.0, 6.2, hairHi);

  // Sculpted head + wild spiky cyan bangs & manic magenta shimmer eyes!
  spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -118 + bob],
      [0, -124 + bob],
      [32, -118 + bob],
      [38, -84 + bob],
      [30, -64 + bob],
      [18, -90 + bob],
      [0, -96 + bob],
      [-18, -90 + bob],
      [-30, -64 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -114 + bob, 40, 6, hairHi);

  if (isBack) {
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [36, -58 + bob], [-36, -58 + bob]], hair, INK, 4.6);
    spPx(ctx, -24, -92 + bob, 48, 6, hairHi);
    spEllipse(ctx, 0, -64 + bob, 9, 6, pink, INK, 2.4);
  } else {
    // Heavy black eyeliner framing glowing manic neon-magenta Shimmer eyes!
    spLine(ctx, -24, -85 + bob, -6, -81 + bob, INK, 5.0);
    spLine(ctx, 6, -81 + bob, 24, -85 + bob, INK, 5.0);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, -16, -80 + bob, 7, 7, pink);
    spPx(ctx, 11, -80 + bob, 7, 7, pink);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
    // Unhinged chaotic toothy grin!
    spPoly(ctx, [[-12, -64 + bob], [12, -64 + bob], [9, -56 + bob], [-9, -56 + bob]], '#7f1d1d', INK, 3.0);
    spPx(ctx, -10, -64 + bob, 20, 4, '#ffffff');
    if (sh) {
      // Oversized pink-tinted punk shades perched on head
      spVbox(ctx, -22, -106 + bob, 18, 9, pink, INK);
      spVbox(ctx, 4, -106 + bob, 18, 9, pink, INK);
      spPx(ctx, -20, -104 + bob, 14, 3, '#fbcfe8');
      spPx(ctx, 6, -104 + bob, 14, 3, '#fbcfe8');
    }
  }

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH17: Record<string, BespokeSpriteDrawer> = {
  csm_boss_makima: drawMakimaUpgraded,
  csm_boss_reze_bomb: drawRezeBombUpgraded,
  arc_boss_jinx_boss: drawJinxUpgraded,
};

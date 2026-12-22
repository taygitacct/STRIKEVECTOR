/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XIII (Batch 14: Set 4 Hellish & Mythic)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Carmilla Carmine (`hh_boss_carmilla`): Angelic Arms Overlord w/ sweeping white-and-black
 *     twin crescent hair horns, burgundy-obsidian combat bodice & glowing cyan Angelic Steel
 *     ballet blade heels. Shiny: Burgundy-rose & silver Angelic halter bikini w/ ribbon wraps.
 *   - Rosie (`hh_boss_rosie`): Cannibal Town Overlord w/ rose-adorned crimson Edwardian hat,
 *     vintage hollow dark eyes, puffed crimson bodice & ruffled parasol. Shiny: Crimson-rose
 *     & ivory ruffled boardwalk halter bikini w/ lace wrap & rose sun-hat.
 *   - Eris / Strife (`hd_boss_eris`): Hades II Chaos rival w/ spiky black-magenta hair, tattered
 *     crimson-tipped crow wings, golden Apple of Discord emblem & massive Rail of Adamant.
 *     Shiny: Sunset-magenta & gold halter bikini w/ glowing winged beach flare.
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
// 1. CARMILLA CARMINE — Angelic Arms Overlord (4x Rig)
// ---------------------------------------------------------------------------
export const drawCarmilla: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.7) * 3.4;
  const sway = Math.sin(t * 2.0) * 5.0;
  const pulse = Math.sin(t * 5.2);

  const skin = sh ? '#d8d2e2' : '#cfc8d9';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = '#f3effa';

  const hair = '#f8fafc';
  const hairStripe = '#18181b';
  const bodice = sh ? '#9f1239' : '#18181b';
  const bodiceMid = sh ? '#e11d48' : '#3f3f46';
  const crimson = '#f43f5e';
  const angelic = '#67e8f9';
  const silver = '#e2e8f0';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 76, 19, 101, crimson);
  spGlowAura(ctx, 0, -6 + bob, 116, sh ? angelic : crimson, 0.16);

  // Orbiting glowing Angelic Steel spear-shards
  const sx = 92 + Math.cos(t * 2.0) * 4;
  const sy = -42 + bob + Math.sin(t * 2.8) * 7;
  spPoly(ctx, [[sx, sy - 26], [sx + 8, sy], [sx, sy + 26], [sx - 8, sy]], angelic, INK, 3.6);
  spFourPointStar(ctx, sx, sy, 7 + pulse * 2.0, '#ffffff');

  // Iconic massive twin white-and-black crescent hair horns sweeping behind shoulders!
  spPoly(
    ctx,
    [
      [-26, -98 + bob],
      [-74, -120 + bob],
      [-94 + sway * 0.4, -52 + bob],
      [-64 + sway * 0.6, 26 + bob * 0.5],
      [-38 + sway * 0.4, 10 + bob * 0.5],
      [-58 + sway * 0.3, -52 + bob],
      [-42, -88 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPoly(
    ctx,
    [
      [26, -98 + bob],
      [74, -120 + bob],
      [94 - sway * 0.4, -52 + bob],
      [64 - sway * 0.6, 26 + bob * 0.5],
      [38 - sway * 0.4, 10 + bob * 0.5],
      [58 - sway * 0.3, -52 + bob],
      [42, -88 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  // Signature bold black diagonal Carmine hair stripes & glossy sheen bands
  spLine(ctx, -68, -96 + bob, -80 + sway * 0.3, -56 + bob, hairStripe, 8.0);
  spLine(ctx, -66 + sway * 0.3, -44 + bob, -56 + sway * 0.4, -12 + bob, hairStripe, 7.0);
  spLine(ctx, -56 + sway * 0.4, -2 + bob * 0.7, -50 + sway * 0.55, 16 + bob * 0.5, hairStripe, 5.4);
  spLine(ctx, -74, -84 + bob, -84 + sway * 0.3, -44 + bob, '#ffffff', 3.4);
  spLine(ctx, 68, -96 + bob, 80 - sway * 0.3, -56 + bob, hairStripe, 8.0);
  spLine(ctx, 66 - sway * 0.3, -44 + bob, 56 - sway * 0.4, -12 + bob, hairStripe, 7.0);
  spLine(ctx, 56 - sway * 0.4, -2 + bob * 0.7, 50 - sway * 0.55, 16 + bob * 0.5, hairStripe, 5.4);
  spLine(ctx, 74, -84 + bob, 84 - sway * 0.3, -44 + bob, '#ffffff', 3.4);
  spFourPointStar(ctx, -90 + sway * 0.4, -18 + bob * 0.7, 5.5 + pulse * 1.4, angelic);
  spFourPointStar(ctx, 90 - sway * 0.4, 8 + bob * 0.6, 5.0 - pulse * 1.2, crimson);

  // Shiny translucent crimson dance wrap floating off hips
  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-40 + sway * 0.5, 68],
        [-68 + sway * 0.7, 58],
      ],
      'rgba(244, 63, 94, 0.48)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 8 + bob * 0.6],
        [26, 2 + bob * 0.6],
        [40 + sway * 0.5, 68],
        [68 + sway * 0.7, 58],
      ],
      'rgba(244, 63, 94, 0.48)',
      INK,
      3.8,
    );
  }

  // Long sculpted dancer legs & Angelic Steel ballet blade heels (flush y = 100)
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
  spPx(ctx, -36, 28 + bob * 0.35, 7, 24, skinHi);
  spPx(ctx, 29, 28 + bob * 0.35, 7, 24, skinHi);

  // Strapped Angelic Steel ballet greaves / crisscrossed ribbons
  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : '#27272a', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : '#27272a', INK, 4.4);
  spLine(ctx, -40, 64, -14, 72, sh ? crimson : angelic, 4.0);
  spLine(ctx, 14, 72, 40, 64, sh ? crimson : angelic, 4.0);
  spLine(ctx, -39, 78, -15, 86, angelic, 4.0);
  spLine(ctx, 15, 86, 39, 78, angelic, 4.0);
  spVbox(ctx, -46, 88, 29, 12, '#0f172a', INK);
  spVbox(ctx, 17, 88, 29, 12, '#0f172a', INK);
  // Gleaming Angelic Steel ballet blade edges & strap clasps
  spPx(ctx, -44, 96, 25, 4, angelic);
  spPx(ctx, 19, 96, 25, 4, angelic);
  spLine(ctx, -42, 92, -20, 92, '#ffffff', 2.4);
  spLine(ctx, 20, 92, 42, 92, '#ffffff', 2.4);
  spVbox(ctx, -31, 61, 8, 6, silver, INK);
  spVbox(ctx, 23, 61, 8, 6, silver, INK);
  spPx(ctx, -30, 79, 6, 4, crimson);
  spPx(ctx, 24, 79, 6, 4, crimson);

  // Curvy hourglass hips & high-slit combat skirt / silver-trimmed bikini bottoms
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
    bodice,
    INK,
    4.6,
  );
  spPx(ctx, -38, 12 + bob * 0.55, 76, 5, sh ? silver : crimson);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, silver, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, silver, 4.2);
  }

  // Slender cinched waist
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : bodice,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spLine(ctx, 0, -14 + bob, 0, 6 + bob * 0.7, silver, 3.2);
  }

  // Sculpted hourglass torso & bust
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
    spEllipse(ctx, -17, -25 + bob, 20, 17, bodice, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, bodice, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, bodiceMid, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, bodiceMid, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? silver : crimson, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? silver : crimson, 4.0);
    spFourPointStar(ctx, 0, -24 + bob, 7.0, angelic);
    spLine(ctx, -28, -42 + bob, 28, -42 + bob, silver, 2.6);
    spPx(ctx, -8, -49 + bob, 16, 4, sh ? crimson : '#18181b'); // slim velvet choker
    spPx(ctx, -2, -49 + bob, 4, 4, angelic);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
  } else {
    // DISTINCT BACK VIEW: Crossed silver Angelic corset lacing & rose Carmine seal!
    spLine(ctx, -28, -26 + bob, 28, -26 + bob, sh ? silver : crimson, 4.4);
    spLine(ctx, -14, -44 + bob, 14, -12 + bob, angelic, 3.6);
    spLine(ctx, 14, -44 + bob, -14, -12 + bob, angelic, 3.6);
    spPoly(ctx, [[0, -32 + bob], [10, -22 + bob], [0, -12 + bob], [-10, -22 + bob]], crimson, INK, 3.2);
  }

  // Graceful gloved arms in ballet poise
  spPoly(
    ctx,
    [
      [-38, -42 + bob],
      [-58, -26 + bob],
      [-64, 4 + bob],
      [-48, 12 + bob],
      [-42, -2 + bob],
      [-46, -22 + bob],
    ],
    sh ? skin : '#18181b',
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -42 + bob],
      [58, -26 + bob],
      [78, -28 + bob],
      [82, -14 + bob],
      [56, -8 + bob],
      [42, -22 + bob],
    ],
    sh ? skin : '#18181b',
    INK,
    4.2,
  );
  if (sh) {
    // Glowing Angelic Steel fan/blade tip
    spPoly(ctx, [[78, -24 + bob], [104, -48 + bob], [96, -18 + bob]], angelic, INK, 3.4);
  } else {
    spPx(ctx, -60, 0 + bob, 12, 6, crimson);
    spPx(ctx, 68, -24 + bob, 12, 6, crimson);
  }

  // Sculpted head + sleek white swept bangs & fierce Carmilla gaze
  spEllipse(ctx, 0, -82 + bob, 30, 29, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-30, -118 + bob],
      [0, -122 + bob],
      [30, -118 + bob],
      [36, -86 + bob],
      [28, -64 + bob],
      [18, -90 + bob],
      [0, -96 + bob],
      [-18, -90 + bob],
      [-28, -64 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -18, -112 + bob, 36, 6, '#e2e8f0');
  spEllipse(ctx, -24, -102 + bob, 6, 4, silver, INK, 2.4); // twin hair-horn clasps
  spEllipse(ctx, 24, -102 + bob, 6, 4, silver, INK, 2.4);

  if (isBack) {
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [34, -60 + bob], [-34, -60 + bob]], hair, INK, 4.6);
    spPx(ctx, -32, -84 + bob, 64, 8, hairStripe);
    spPx(ctx, -22, -98 + bob, 44, 5, '#ffffff');
    spEllipse(ctx, 0, -68 + bob, 11, 7, crimson, INK, 3.0); // rear hair tie
  } else {
    // Iconic crimson sclera & sharp poised pink-red irises
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.8);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.8);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fda4af');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fda4af');
    spPx(ctx, -16, -80 + bob, 7, 7, crimson);
    spPx(ctx, 11, -80 + bob, 7, 7, crimson);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spLine(ctx, -8, -63 + bob, 9, -64 + bob, '#be123c', 3.6);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. ROSIE — Cannibal Town Overlord (4x Rig)
// ---------------------------------------------------------------------------
export const drawRosie: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 3.2;
  const sway = Math.sin(t * 1.8) * 4.6;

  const skin = '#f1ecee';
  const skinShade = spAdj(skin, 0.86);
  const skinHi = '#ffffff';

  const crimson = sh ? '#e11d48' : '#9f1239';
  const rose = '#fb7185';
  const roseHi = '#fda4af';
  const ivory = '#fff5f5';
  const dark = '#1c1218';
  const gold = '#facc15';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 76, 19, 101, rose);
  spGlowAura(ctx, 0, -6 + bob, 114, rose, 0.14);

  // Vintage ruffled crimson-and-ivory Parasol behind right shoulder
  const px = 80;
  const py = -52 + bob * 0.9;
  spLine(ctx, px - 6, 48 + bob * 0.5, px, py - 24, dark, 5.2);
  spLine(ctx, px - 6, 48 + bob * 0.5, px - 14, 54 + bob * 0.5, gold, 4.4); // curved brass handle hook
  spPoly(
    ctx,
    [
      [px - 44, py],
      [px, py - 34],
      [px + 44, py],
      [px + 22, py - 8],
      [px, py + 2],
      [px - 22, py - 8],
    ],
    sh ? ivory : crimson,
    INK,
    4.2,
  );
  // Radial parasol ribbing & delicate scalloped lace trim
  spLine(ctx, px, py - 32, px - 22, py - 7, sh ? rose : dark, 2.8);
  spLine(ctx, px, py - 32, px, py, sh ? rose : dark, 2.8);
  spLine(ctx, px, py - 32, px + 22, py - 7, sh ? rose : dark, 2.8);
  spLine(ctx, px - 40, py, px + 40, py, roseHi, 4.0);
  spEllipse(ctx, px - 30, py - 2, 7, 4, ivory, INK, 2.0);
  spEllipse(ctx, px - 12, py - 4, 7, 4, ivory, INK, 2.0);
  spEllipse(ctx, px + 12, py - 4, 7, 4, ivory, INK, 2.0);
  spEllipse(ctx, px + 30, py - 2, 7, 4, ivory, INK, 2.0);
  spFourPointStar(ctx, px, py - 34, 6.5, gold);
  // Floating vintage rose petals
  spEllipse(ctx, -84 + sway * 0.4, -36 + bob * 0.6, 6, 3.5, roseHi, INK, 2.0);
  spEllipse(ctx, -68 + sway * 0.6, 20 + bob * 0.3, 5, 3, rose, INK, 2.0);

  // Flared vintage Edwardian skirt / sheer ivory boardwalk lace wrap
  if (!sh) {
    spPoly(
      ctx,
      [
        [-28, 6 + bob * 0.7],
        [28, 6 + bob * 0.7],
        [62 + sway * 0.4, 62],
        [28, 68],
        [-28, 68],
        [-62 + sway * 0.4, 62],
      ],
      crimson,
      INK,
      4.8,
    );
    spLine(ctx, -56 + sway * 0.35, 56, 56 + sway * 0.35, 56, ivory, 5.0);
    spLine(ctx, -46 + sway * 0.3, 46, 46 + sway * 0.3, 46, dark, 3.6);
    // Crisp pleated Edwardian skirt folds & hem lace scallops
    spLine(ctx, -18, 12 + bob * 0.65, -36 + sway * 0.3, 62, dark, 3.2);
    spLine(ctx, 18, 12 + bob * 0.65, 36 + sway * 0.3, 62, dark, 3.2);
    spEllipse(ctx, -38 + sway * 0.4, 63, 9, 4.5, ivory, INK, 2.2);
    spEllipse(ctx, -14 + sway * 0.4, 65, 9, 4.5, ivory, INK, 2.2);
    spEllipse(ctx, 14 + sway * 0.4, 65, 9, 4.5, ivory, INK, 2.2);
    spEllipse(ctx, 38 + sway * 0.4, 63, 9, 4.5, ivory, INK, 2.2);
  } else {
    ctx.save();
    ctx.globalAlpha = 0.52;
    spPoly(
      ctx,
      [
        [-50, 10 + bob * 0.6],
        [-26, 4 + bob * 0.6],
        [-42 + sway * 0.5, 66],
        [-70 + sway * 0.6, 56],
      ],
      ivory,
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 10 + bob * 0.6],
        [26, 4 + bob * 0.6],
        [42 + sway * 0.5, 66],
        [70 + sway * 0.6, 56],
      ],
      ivory,
      INK,
      3.8,
    );
    ctx.restore();
  }

  // Legs & glossy vintage Edwardian ankle boots / red heels (flush y = 100)
  if (sh) {
    spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], skin, INK, 4.4);
    spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], skin, INK, 4.4);
    spPx(ctx, -36, 28 + bob * 0.35, 7, 24, skinHi);
    spPx(ctx, 29, 28 + bob * 0.35, 7, 24, skinHi);
    spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], skin, INK, 4.2);
    spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], skin, INK, 4.2);
  } else {
    spPoly(ctx, [[-34, 62], [-14, 62], [-16, 90], [-34, 90]], dark, INK, 4.4);
    spPoly(ctx, [[14, 62], [34, 62], [34, 90], [16, 90]], dark, INK, 4.4);
  }
  spVbox(ctx, -40, 88, 28, 12, sh ? crimson : dark, INK);
  spVbox(ctx, 12, 88, 28, 12, sh ? crimson : dark, INK);
  spPx(ctx, -38, 96, 24, 3, roseHi);
  spPx(ctx, 14, 96, 24, 3, roseHi);

  // Curvy hips & ruffled boardwalk bikini bottoms / corset skirt top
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
    sh ? crimson : dark,
    INK,
    4.6,
  );
  spPx(ctx, -34, 10 + bob * 0.6, 68, 6, roseHi);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, dark, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, dark, 4.2);
  }

  // Cinched waist
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    sh ? skin : dark,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    // Corset waist lacing & satin seam highlights
    spLine(ctx, 0, -14 + bob, 0, 6 + bob * 0.7, roseHi, 2.6);
    spLine(ctx, -8, -9 + bob * 0.85, 8, -4 + bob * 0.8, gold, 2.2);
    spLine(ctx, 8, -9 + bob * 0.85, -8, -4 + bob * 0.8, gold, 2.2);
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
    spEllipse(ctx, -17, -25 + bob, 20, 17, crimson, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, crimson, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, rose, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, rose, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? ivory : dark, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? ivory : dark, 4.0);
    spEllipse(ctx, 0, -24 + bob, 7, 7, ivory, INK, 2.8); // pearl brooch
    spLine(ctx, -18, -40 + bob, 18, -40 + bob, ivory, 3.0); // ruffled lace collar trim
    spEllipse(ctx, -14, -44 + bob, 6, 4, ivory, INK, 2.0);
    spEllipse(ctx, 0, -42 + bob, 6, 4, ivory, INK, 2.0);
    spEllipse(ctx, 14, -44 + bob, 6, 4, ivory, INK, 2.0);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    // Dark velvet choker & tiny pearl pendant strand
    spPx(ctx, -11, -54 + bob, 22, 4, dark);
    spEllipse(ctx, -6, -48 + bob, 2.4, 2.4, ivory, INK, 1.4);
    spEllipse(ctx, 0, -46 + bob, 3.0, 3.0, ivory, INK, 1.5);
    spEllipse(ctx, 6, -48 + bob, 2.4, 2.4, ivory, INK, 1.4);
  } else {
    // DISTINCT BACK VIEW: Giant Edwardian bustle bow!
    spPoly(
      ctx,
      [
        [0, 2 + bob * 0.7],
        [-30, -14 + bob * 0.7],
        [-26, 18 + bob * 0.6],
      ],
      rose,
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [0, 2 + bob * 0.7],
        [30, -14 + bob * 0.7],
        [26, 18 + bob * 0.6],
      ],
      rose,
      INK,
      3.8,
    );
    spEllipse(ctx, 0, 2 + bob * 0.7, 9, 9, crimson, INK, 3.2);
    spLine(ctx, -28, -24 + bob, 28, -24 + bob, dark, 4.2);
  }

  // Slender arms (puffed crimson sleeves + ivory lace cuffs in normal)
  if (!sh) {
    spEllipse(ctx, -40, -38 + bob, 14, 12, crimson, INK, 4.0);
    spEllipse(ctx, 40, -38 + bob, 14, 12, crimson, INK, 4.0);
    spPx(ctx, -48, -32 + bob, 14, 4, ivory);
    spPx(ctx, 34, -32 + bob, 14, 4, ivory);
  }
  spPoly(ctx, [[-38, -38 + bob], [-58, -18 + bob], [-56, 8 + bob], [-42, 8 + bob], [-42, -16 + bob]], sh ? skin : dark, INK, 4.2);
  spPoly(ctx, [[38, -38 + bob], [58, -22 + bob], [74, -18 + bob], [70, -4 + bob], [50, -8 + bob], [42, -20 + bob]], sh ? skin : dark, INK, 4.2);
  if (!sh) {
    spPx(ctx, -56, 4 + bob, 14, 4, ivory); // glove wrist ruffle
    spPx(ctx, 66, -18 + bob, 6, 12, ivory);
  }

  // Sculpted dark crimson-burgundy Edwardian finger-wave bob hair (behind head & neck)
  const hair = sh ? '#6b1230' : '#4a0d24';
  const hairHi = sh ? '#be123c' : '#881337';
  spPoly(
    ctx,
    [
      [-38, -86 + bob],
      [-44, -64 + bob],
      [-36, -46 + bob],
      [-20, -48 + bob],
      [0, -44 + bob],
      [20, -48 + bob],
      [36, -46 + bob],
      [44, -64 + bob],
      [38, -86 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  // Vintage alabaster head + sculpted cheek curls + hollow dark eyes, blush & sharp grin!
  spEllipse(ctx, 0, -80 + bob, 30, 28, skin, INK, 4.8);
  if (!isBack) {
    // Classic hollow dark oval Rosie eyes with subtle brow arch
    spEllipse(ctx, -13, -80 + bob, 8, 10, dark, INK, 2.8);
    spEllipse(ctx, 13, -80 + bob, 8, 10, dark, INK, 2.8);
    spLine(ctx, -20, -90 + bob, -6, -92 + bob, INK, 2.6);
    spLine(ctx, 6, -92 + bob, 20, -90 + bob, INK, 2.6);
    // Rosy vintage cheek dots
    spEllipse(ctx, -22, -70 + bob, 6, 4, rose, null);
    spEllipse(ctx, 22, -70 + bob, 6, 4, rose, null);
    // Charming sharp-tooth grin
    spPoly(ctx, [[-12, -64 + bob], [12, -64 + bob], [8, -56 + bob], [-8, -56 + bob]], '#f8fafc', INK, 3.0);
    spLine(ctx, -6, -64 + bob, -6, -57 + bob, INK, 2.0);
    spLine(ctx, 0, -64 + bob, 0, -56 + bob, INK, 2.0);
    spLine(ctx, 6, -64 + bob, 6, -57 + bob, INK, 2.0);
    // Curled Edwardian finger-wave side locks framing both cheeks
    spPoly(ctx, [[-34, -84 + bob], [-42, -68 + bob], [-36, -54 + bob], [-24, -56 + bob], [-26, -70 + bob]], hair, INK, 3.8);
    spPoly(ctx, [[34, -84 + bob], [42, -68 + bob], [36, -54 + bob], [24, -56 + bob], [26, -70 + bob]], hair, INK, 3.8);
    spLine(ctx, -36, -76 + bob, -31, -60 + bob, hairHi, 3.4);
    spLine(ctx, 36, -76 + bob, 31, -60 + bob, hairHi, 3.4);
  } else {
    // Full sculpted Edwardian curled bob back view beneath hat
    spPoly(
      ctx,
      [
        [-38, -88 + bob],
        [38, -88 + bob],
        [44, -64 + bob],
        [30, -48 + bob],
        [0, -44 + bob],
        [-30, -48 + bob],
        [-44, -64 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -28, -76 + bob, 28, -76 + bob, hairHi, 4.6);
    spLine(ctx, -26, -60 + bob, 26, -60 + bob, hairHi, 3.6);
    spEllipse(ctx, 0, -52 + bob, 8, 6, rose, INK, 2.4); // tucked nape curl pin
  }

  // Iconic wide-brim rose-adorned Edwardian sun-hat (strictly tucked y >= -32!)
  // Delicate rose-ivory feather plume curving subtly behind crown
  spPoly(ctx, [[16, -108 + bob], [44, -124 + bob], [56, -110 + bob], [28, -98 + bob]], roseHi, INK, 3.2);
  spLine(ctx, 20, -106 + bob, 48, -114 + bob, ivory, 2.6);
  spPoly(
    ctx,
    [
      [-76, -86 + bob],
      [0, -104 + bob],
      [76, -86 + bob],
      [46, -74 + bob],
      [-46, -74 + bob],
    ],
    crimson,
    INK,
    4.8,
  );
  // Subtle scalloped brim edge highlight
  spLine(ctx, -68, -86 + bob, 0, -98 + bob, roseHi, 2.6);
  spLine(ctx, 0, -98 + bob, 68, -86 + bob, roseHi, 2.6);
  spPoly(
    ctx,
    [
      [-36, -94 + bob],
      [-30, -122 + bob],
      [30, -122 + bob],
      [36, -94 + bob],
    ],
    crimson,
    INK,
    4.6,
  );
  spPx(ctx, -22, -118 + bob, 44, 5, rose);
  spPx(ctx, -34, -102 + bob, 68, 7, dark);
  spEllipse(ctx, -26, -98 + bob, 4, 3, gold, INK, 1.8); // hatpin clasp
  // Giant blooming coral-pink roses pinned on hat brim w/ leaf tufts
  spEllipse(ctx, -34, -100 + bob, 7, 4, '#14532d', INK, 2.0);
  spEllipse(ctx, 24, -100 + bob, 7, 4, '#14532d', INK, 2.0);
  spEllipse(ctx, -24, -106 + bob, 11, 10, rose, INK, 3.0);
  spEllipse(ctx, -24, -106 + bob, 5, 4, ivory, null);
  spEllipse(ctx, -6, -110 + bob, 13, 11, roseHi, INK, 3.0);
  spEllipse(ctx, -6, -110 + bob, 6, 5, '#ffe4e6', null);
  spEllipse(ctx, 14, -106 + bob, 10, 9, rose, INK, 3.0);
  spEllipse(ctx, 14, -106 + bob, 4.5, 4, ivory, null);
  spFourPointStar(ctx, -40, -114 + bob, 5.5, gold);

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. ERIS (STRIFE) — Hades II Chaos Rival w/ Rail of Adamant (4x Rig)
// ---------------------------------------------------------------------------
export const drawEris: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 3.0) * 3.8;
  const flap = Math.sin(t * 4.4) * 5.0;
  const pulse = Math.sin(t * 6.0);

  const skin = '#f3dcd2';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = '#fff5f0';

  const hair = '#181421';
  const hairTip = sh ? '#f472b6' : '#f43f5e';
  const wingBase = sh ? '#4c1d46' : '#1b1429';
  const wingTip = sh ? '#fb7185' : '#e11d48';
  const armor = sh ? '#db2777' : '#2e1f3a';
  const armorHi = sh ? '#f472b6' : '#581c87';
  const gold = '#facc15';
  const goldDark = '#a16207';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 80, 20, 101, wingTip);
  spGlowAura(ctx, 0, -6 + bob, 120, wingTip, 0.17);

  // Huge tattered obsidian-and-crimson Strife crow/bat wings (kept inside x:[-32,32]!)
  spPoly(
    ctx,
    [
      [-18, -32 + bob],
      [-74, -84 + bob + flap],
      [-116, -54 + bob + flap * 0.8],
      [-94, -18 + bob + flap * 0.6],
      [-104, 14 + bob + flap * 0.4],
      [-60, 4 + bob],
      [-22, -10 + bob],
    ],
    wingBase,
    INK,
    4.8,
  );
  spLine(ctx, -74, -82 + bob + flap, -114, -54 + bob + flap * 0.8, wingTip, 5.2);
  spLine(ctx, -94, -18 + bob + flap * 0.6, -102, 12 + bob + flap * 0.4, wingTip, 4.4);
  // Layered crow wing feather barbs & gloss ribs
  spLine(ctx, -34, -26 + bob, -96, -46 + bob + flap * 0.7, '#3b2450', 3.4);
  spLine(ctx, -36, -18 + bob, -86, -14 + bob + flap * 0.5, '#3b2450', 3.2);
  spLine(ctx, -40, -10 + bob, -76, 6 + bob + flap * 0.3, wingTip, 2.8);

  spPoly(
    ctx,
    [
      [18, -32 + bob],
      [74, -84 + bob + flap],
      [116, -54 + bob + flap * 0.8],
      [94, -18 + bob + flap * 0.6],
      [104, 14 + bob + flap * 0.4],
      [60, 4 + bob],
      [22, -10 + bob],
    ],
    wingBase,
    INK,
    4.8,
  );
  spLine(ctx, 74, -82 + bob + flap, 114, -54 + bob + flap * 0.8, wingTip, 5.2);
  spLine(ctx, 94, -18 + bob + flap * 0.6, 102, 12 + bob + flap * 0.4, wingTip, 4.4);
  spLine(ctx, 34, -26 + bob, 96, -46 + bob + flap * 0.7, '#3b2450', 3.4);
  spLine(ctx, 36, -18 + bob, 86, -14 + bob + flap * 0.5, '#3b2450', 3.2);
  spLine(ctx, 40, -10 + bob, 76, 6 + bob + flap * 0.3, wingTip, 2.8);

  // Shiny translucent coral-spark sarong wrap
  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-40, 66],
        [-68, 56],
      ],
      'rgba(251, 113, 133, 0.48)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [50, 8 + bob * 0.6],
        [26, 2 + bob * 0.6],
        [40, 66],
        [68, 56],
      ],
      'rgba(251, 113, 133, 0.48)',
      INK,
      3.8,
    );
  }

  // Agile sculpted hourglass legs & buckled combat boots (flush y = 100)
  spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], skin, INK, 4.4);
  spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], skin, INK, 4.4);
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, skinHi);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, skinHi);

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : '#1c1917', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : '#1c1917', INK, 4.4);
  spVbox(ctx, -46, 87, 29, 13, '#1c1917', INK);
  spVbox(ctx, 17, 87, 29, 13, '#1c1917', INK);
  spPx(ctx, -44, 96, 25, 3, gold);
  spPx(ctx, 19, 96, 25, 3, gold);

  // Curvy hips & Golden Apple of Discord belt charm / bikini bottoms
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
    armor,
    INK,
    4.6,
  );
  spPx(ctx, -36, 10 + bob * 0.6, 72, 6, goldDark);
  // Belt strap studs & gleaming Golden Apple of Discord emblem!
  spPx(ctx, -28, 11 + bob * 0.6, 5, 4, gold);
  spPx(ctx, 23, 11 + bob * 0.6, 5, 4, gold);
  spEllipse(ctx, 0, 14 + bob * 0.6, 10, 9, gold, INK, 3.2);
  spLine(ctx, 0, 5 + bob * 0.6, 2, 1 + bob * 0.6, INK, 2.4); // apple stem
  spEllipse(ctx, -3.5, 11 + bob * 0.6, 3, 2, '#fef9c3', null); // gloss highlight
  spVbox(ctx, -38, 63, 10, 6, gold, INK); // boot buckles
  spVbox(ctx, 28, 63, 10, 6, gold, INK);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Toned midriff & waist
  spPoly(ctx, [[-23, -14 + bob], [23, -14 + bob], [22, 6 + bob * 0.7], [-22, 6 + bob * 0.7]], skin, INK, 4.4);
  spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);

  // Upper torso & hourglass bust
  spPoly(ctx, [[-34, -46 + bob], [34, -46 + bob], [38, -22 + bob], [23, -10 + bob], [-23, -10 + bob], [-38, -22 + bob]], skin, INK, 4.4);
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, armor, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, armor, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, armorHi, null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, armorHi, null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, gold, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, gold, 4.0);
    spEllipse(ctx, 0, -24 + bob, 6, 6, gold, INK, 2.6);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
  } else {
    // DISTINCT BACK VIEW: Ammo bandolier + Golden Apple crest between wing roots!
    spLine(ctx, -28, -24 + bob, 28, -24 + bob, gold, 4.2);
    spLine(ctx, -24, -44 + bob, 24, 2 + bob, goldDark, 7.0);
    spEllipse(ctx, 0, -24 + bob, 9, 9, gold, INK, 3.0);
  }

  // Arms: left on hip, right hoisting massive brass-and-crimson Rail of Adamant!
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-60, 8 + bob], [-44, 12 + bob], [-40, 2 + bob], [-44, -20 + bob]], skin, INK, 4.2);
  spPx(ctx, -58, -4 + bob, 14, 7, wingTip); // gunner glove cuff
  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [76, -18 + bob], [72, -2 + bob], [52, -8 + bob], [42, -22 + bob]], skin, INK, 4.2);
  spPx(ctx, 64, -20 + bob, 12, 7, wingTip);

  // Massive brass-and-crimson Rail of Adamant w/ cooling vents, sight & recoil glow
  spPoly(
    ctx,
    [
      [62, -20 + bob],
      [112, -32 + bob],
      [116, -18 + bob],
      [66, -6 + bob],
    ],
    goldDark,
    INK,
    4.2,
  );
  spLine(ctx, 68, -18 + bob, 110, -27 + bob, gold, 4.0);
  spPx(ctx, 74, -18 + bob, 6, 8, '#1c1917'); // barrel cooling vents
  spPx(ctx, 86, -21 + bob, 6, 8, '#1c1917');
  spPx(ctx, 98, -24 + bob, 6, 8, wingTip); // hot glowing chamber slot
  spLine(ctx, 78, -27 + bob, 92, -31 + bob, '#1c1917', 3.4); // iron sight ridge
  spLine(ctx, 66, -8 + bob, 62, 6 + bob, '#1c1917', 4.6); // pistol grip
  spEllipse(ctx, 116, -25 + bob, 4, 8, '#fef08a', wingTip, 2.2); // muzzle flare ring
  spFourPointStar(ctx, 120, -25 + bob, 8.5 + pulse * 2.2, wingTip);
  spFourPointStar(ctx, -88, -42 + bob + flap * 0.6, 5.5 - pulse * 1.4, gold);

  // Head + spiky wild black hair w/ magenta-crimson highlights!
  spEllipse(ctx, 0, -82 + bob, 30, 29, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-38, -86 + bob],
      [-46, -110 + bob],
      [-18, -120 + bob],
      [0, -126 + bob],
      [20, -120 + bob],
      [46, -108 + bob],
      [38, -84 + bob],
      [30, -60 + bob],
      [18, -90 + bob],
      [0, -96 + bob],
      [-18, -90 + bob],
      [-30, -60 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -114 + bob, 38, 7, hairTip);
  spLine(ctx, -36, -104 + bob, -22, -114 + bob, '#fb7185', 3.4);
  spLine(ctx, 22, -112 + bob, 38, -102 + bob, '#fb7185', 3.4);

  if (isBack) {
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [36, -58 + bob], [-36, -58 + bob]], hair, INK, 4.6);
    spPx(ctx, -24, -90 + bob, 48, 7, hairTip);
  } else {
    // Mischievous glowing rose-magenta eyes & cocky toothy grin
    spLine(ctx, -24, -85 + bob, -6, -81 + bob, INK, 5.0);
    spLine(ctx, 6, -81 + bob, 24, -85 + bob, INK, 5.0);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fff1f2');
    spPx(ctx, -16, -80 + bob, 7, 7, wingTip);
    spPx(ctx, 11, -80 + bob, 7, 7, wingTip);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spLine(ctx, -10, -63 + bob, 11, -67 + bob, '#be123c', 4.0);
  }

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH14: Record<string, BespokeSpriteDrawer> = {
  hh_boss_carmilla: drawCarmilla,
  hh_boss_rosie: drawRosie,
  hd_boss_eris: drawEris,
};

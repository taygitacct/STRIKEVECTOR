/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XV (Batch 16: Set 6 Night City Crew)
 * Upgrades existing legacy sprites in-place (imported by Batch 5 & Batch 7 — zero overlap!)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Panam Palmer (`cp_boss_panam`): Aldecaldos Nomad Ace w/ warm bronze skin, dark messy
 *     ponytail, crimson nomad headband, cropped amber-leather Aldecaldos jacket, jeans &
 *     silenced Overwatch sniper rifle. Shiny: Badlands sunset & crimson halter bikini w/ wrap.
 *   - Judy Alvarez (`cp_boss_judy`): Mox Braindance Virtuoso w/ asymmetrical green-and-pink
 *     bob, glowing cyan BD wreath, stylized forearm tattoos, charcoal tech overalls & floating
 *     BD shard. Shiny: Laguna Bend teal & neon-pink halter bikini w/ translucent lagoon wrap.
 *   - Dorio (`cp_boss_dorio`): Edgerunners S1 enforcer w/ athletic hourglass silhouette, canon
 *     burgundy-maroon ponytail, plum/charcoal cropped jacket & massive chrome Gorilla Arms.
 *     Shiny: Heatwave plum & gold halter bikini w/ amber hazard chrome arms & translucent sash.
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
// 1. PANAM PALMER — Aldecaldos Nomad Ace (4x Rig)
// ---------------------------------------------------------------------------
export const drawPanamUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.6) * 3.4;
  const sway = Math.sin(t * 1.9) * 4.8;
  const pulse = Math.sin(t * 5.0);

  const skin = sh ? '#c98850' : '#c6864a';
  const skinShade = spAdj(skin, 0.82);
  const skinHi = '#e8b382';

  const hair = '#18141a';
  const hairHi = '#3f3444';
  const red = '#dc2626';
  const redHi = '#f87171';

  const jacket = sh ? '#991b1b' : '#b45309';
  const jacketHi = sh ? '#ef4444' : '#f59e0b';
  const dark = '#18181b';
  const denim = '#1e3a5f';
  const denimHi = '#3b6491';
  const gold = '#facc15';
  const steel = '#94a3b8';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, jacketHi);
  spGlowAura(ctx, 0, -6 + bob, 118, jacketHi, 0.14);

  // Silenced Overwatch anti-materiel sniper rifle slung diagonally behind torso
  spPoly(
    ctx,
    [
      [-104, 18 + bob * 0.5],
      [98, -76 + bob],
      [104, -66 + bob],
      [-98, 28 + bob * 0.5],
    ],
    '#334155',
    INK,
    4.0,
  );
  // Wood/tan nomad stock & heavy suppressor barrel tip
  spPoly(ctx, [[-110, 22 + bob * 0.5], [-74, 4 + bob * 0.5], [-68, 18 + bob * 0.5], [-104, 34 + bob * 0.5]], '#92400e', INK, 3.8);
  spLine(ctx, 56, -54 + bob, 98, -73 + bob, '#cbd5e1', 3.4);
  spVbox(ctx, 18, -56 + bob, 32, 10, '#0f172a', INK); // tactical scope housing
  spPx(ctx, 44, -54 + bob, 5, 6, jacketHi); // glowing amber lens
  spFourPointStar(ctx, 104, -71 + bob, 6.4 + pulse * 1.8, gold);

  // High sweeping messy dark-espresso ponytail behind head/shoulder
  spPoly(
    ctx,
    [
      [-14, -96 + bob],
      [20, -96 + bob],
      [48 + sway * 0.6, -42 + bob],
      [58 + sway * 0.9, -4 + bob * 0.6],
      [34 + sway * 0.7, 14 + bob * 0.6],
      [18 + sway * 0.5, -28 + bob],
      [-12, -56 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  spLine(ctx, 24, -84 + bob, 44 + sway * 0.6, -12 + bob * 0.7, hairHi, 4.0);

  // Shiny translucent Badlands sunset desert wrap off hips
  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-42 + sway * 0.6, 66],
        [-72 + sway * 0.7, 56],
      ],
      'rgba(245, 158, 11, 0.44)',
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
      'rgba(245, 158, 11, 0.44)',
      INK,
      3.8,
    );
  }

  // Sculpted hourglass legs: rugged blue nomad jeans or bare bronzed legs in shiny (flush y = 100)
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-7, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-44, 30 + bob * 0.45],
    ],
    sh ? skin : denim,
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
    sh ? skin : denim,
    INK,
    4.4,
  );
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, sh ? skinHi : denimHi);
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, sh ? skinHi : denimHi);
  if (!sh) {
    // Tactical knee seam panels & thigh holster strap
    spLine(ctx, -41, 40 + bob * 0.2, -10, 42 + bob * 0.2, dark, 3.2);
    spLine(ctx, 10, 42 + bob * 0.2, 41, 40 + bob * 0.2, dark, 3.2);
    spPx(ctx, -42, 28 + bob * 0.35, 34, 5, '#451a03');
  }

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : '#3b2416', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : '#3b2416', INK, 4.4);
  if (sh) {
    spLine(ctx, -40, 74, -16, 79, gold, 3.8);
    spLine(ctx, 16, 79, 40, 74, gold, 3.8);
  }
  spVbox(ctx, -46, 87, 29, 13, '#27170e', INK);
  spVbox(ctx, 17, 87, 29, 13, '#27170e', INK);
  spPx(ctx, -44, 96, 25, 3, jacketHi);
  spPx(ctx, 19, 96, 25, 3, jacketHi);

  // Curvy hourglass hips & nomad belt / crimson bikini bottoms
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
    sh ? jacket : denim,
    INK,
    4.6,
  );
  spPx(ctx, -38, 10 + bob * 0.6, 76, 6, '#451a03');
  spVbox(ctx, -9, 9 + bob * 0.6, 18, 9, gold, INK);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Sculpted toned midriff & harness strap
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [22, 6 + bob * 0.7],
      [-22, 6 + bob * 0.7],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  spLine(ctx, -16, -6 + bob * 0.9, -12, 3 + bob * 0.7, skinHi, 2.6);
  if (!sh) {
    spLine(ctx, -20, -14 + bob, 20, 6 + bob * 0.7, '#451a03', 4.6); // shoulder strap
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
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? jacket : dark, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? jacket : dark, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? jacketHi : '#3f3f46', null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? jacketHi : '#3f3f46', null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? gold : '#451a03', 4.0);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? gold : '#451a03', 4.0);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    if (!sh) {
      // Cropped amber-leather Aldecaldos jacket flaps with high shearling collar
      spPoly(ctx, [[-48, -46 + bob], [-16, -46 + bob], [-24, -10 + bob], [-46, -12 + bob]], jacket, INK, 4.4);
      spPoly(ctx, [[48, -46 + bob], [16, -46 + bob], [24, -10 + bob], [46, -12 + bob]], jacket, INK, 4.4);
      spLine(ctx, -46, -42 + bob, -18, -42 + bob, jacketHi, 4.4);
      spLine(ctx, 18, -42 + bob, 46, -42 + bob, jacketHi, 4.4);
      spPx(ctx, -38, -28 + bob, 14, 5, '#fef3c7'); // Aldecaldos chest patch
    } else {
      spEllipse(ctx, 0, -24 + bob, 5, 5, gold, INK, 2.2);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Cropped Aldecaldos jacket back w/ iconic golden horse-head nomad crest!
      spPoly(ctx, [[-48, -46 + bob], [48, -46 + bob], [44, -8 + bob], [-44, -8 + bob]], jacket, INK, 4.6);
      spLine(ctx, -42, -38 + bob, 42, -38 + bob, jacketHi, 5.0);
      spEllipse(ctx, 0, -22 + bob, 13, 13, gold, INK, 3.2);
      spFourPointStar(ctx, 0, -22 + bob, 7.5, '#78350f');
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, gold, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
    }
  }

  // Arms: leather nomad fingerless gloves, left on hip, right gripping sling
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-60, 8 + bob], [-44, 12 + bob], [-40, 2 + bob], [-44, -20 + bob]], sh ? skin : jacket, INK, 4.2);
  spPx(ctx, -58, -2 + bob, 14, 7, dark);
  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], sh ? skin : jacket, INK, 4.2);
  spPx(ctx, 62, -20 + bob, 11, 7, dark);

  // Sculpted head + iconic crimson nomad headscarf & stray espresso bangs!
  spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-34, -84 + bob],
      [-32, -118 + bob],
      [0, -124 + bob],
      [32, -118 + bob],
      [36, -84 + bob],
      [28, -62 + bob],
      [18, -90 + bob],
      [0, -96 + bob],
      [-18, -90 + bob],
      [-28, -62 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  // Iconic bold crimson Aldecaldo bandana / headband
  spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [36, -92 + bob], [-36, -92 + bob]], red, INK, 3.8);
  spLine(ctx, -30, -98 + bob, 30, -98 + bob, redHi, 3.0);

  if (isBack) {
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [32, -62 + bob], [-32, -62 + bob]], hair, INK, 4.6);
    spPx(ctx, -34, -100 + bob, 68, 9, red);
    spEllipse(ctx, 0, -76 + bob, 11, 8, red, INK, 2.8); // ponytail red tie knot
    spLine(ctx, 0, -72 + bob, -14, -56 + bob, redHi, 4.2);
    spLine(ctx, 0, -72 + bob, 14, -56 + bob, redHi, 4.2);
  } else {
    // Fierce expressive amber-hazel eyes & confident nomad smirk
    spLine(ctx, -24, -85 + bob, -6, -82 + bob, INK, 4.8);
    spLine(ctx, 6, -82 + bob, 24, -85 + bob, INK, 4.8);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fffbeb');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fffbeb');
    spPx(ctx, -16, -80 + bob, 7, 7, '#b45309');
    spPx(ctx, 11, -80 + bob, 7, 7, '#b45309');
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
    spLine(ctx, -8, -62 + bob, 10, -64 + bob, '#7c2d12', 3.8);
    if (sh) {
      // Tinted nomad aviator sunglasses perched on headband!
      spVbox(ctx, -22, -108 + bob, 18, 10, '#1e293b', gold);
      spVbox(ctx, 4, -108 + bob, 18, 10, '#1e293b', gold);
      spPx(ctx, -20, -106 + bob, 14, 3, steel);
      spPx(ctx, 6, -106 + bob, 14, 3, steel);
    }
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. JUDY ALVAREZ — Mox Braindance Virtuoso (4x Rig)
// ---------------------------------------------------------------------------
export const drawJudyUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.8) * 3.4;
  const sway = Math.sin(t * 2.1) * 4.6;
  const pulse = Math.sin(t * 5.6);

  const skin = sh ? '#f1c2a0' : '#f1c6a8';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = '#fce5d4';

  const green = sh ? '#14b8a6' : '#16a34a';
  const greenHi = sh ? '#5eead4' : '#4ade80';
  const pink = '#ec4899';
  const pinkHi = '#f472b6';
  const cyan = '#38bdf8';
  const cyanHi = '#bae6fd';
  const slate = '#334155';
  const dark = '#0f172a';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 78, 19, 101, pink);
  spGlowAura(ctx, 0, -6 + bob, 118, cyan, 0.15);

  // Floating holographic Braindance editing shard & glowing data ring!
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(0, -48 + bob * 0.6, 86, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
  spPoly(ctx, [[-98, -50 + bob + pulse * 3], [-86, -64 + bob + pulse * 3], [-74, -50 + bob + pulse * 3], [-86, -36 + bob + pulse * 3]], cyan, INK, 3.0);
  spFourPointStar(ctx, -86, -50 + bob + pulse * 3, 5.8, '#ffffff');
  // Floating glowing Mox monowire arc sweeping right
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = pinkHi;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(62, -26 + bob, 32, -0.9, 1.1);
  ctx.stroke();
  ctx.restore();

  // Shiny translucent Laguna Bend teal lagoon-wave sarong wrap
  if (sh) {
    spPoly(
      ctx,
      [
        [-50, 8 + bob * 0.6],
        [-26, 2 + bob * 0.6],
        [-42 + sway * 0.6, 66],
        [-72 + sway * 0.7, 56],
      ],
      'rgba(56, 189, 248, 0.44)',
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
      'rgba(56, 189, 248, 0.44)',
      INK,
      3.8,
    );
  }

  // Sculpted hourglass legs: slate Mox overalls or bare legs w/ rose-ink thigh mark (flush y = 100)
  spPoly(ctx, [[-38, 18 + bob * 0.45], [-7, 20 + bob * 0.45], [-10, 62], [-42, 60], [-44, 30 + bob * 0.45]], sh ? skin : slate, INK, 4.4);
  spPoly(ctx, [[7, 20 + bob * 0.45], [38, 18 + bob * 0.45], [44, 30 + bob * 0.45], [42, 60], [10, 62]], sh ? skin : slate, INK, 4.4);
  spPx(ctx, -36, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#475569');
  spPx(ctx, 28, 28 + bob * 0.35, 8, 24, sh ? skinHi : '#475569');
  if (!sh) {
    spPx(ctx, -38, 44 + bob * 0.2, 22, 6, pink); // Mox patch on overalls leg
    spPx(ctx, 18, 36 + bob * 0.2, 18, 5, cyan);
  } else {
    // Stylized rose & cyan spiderweb/floral ink accents on thigh
    spLine(ctx, -32, 34 + bob * 0.3, -22, 46 + bob * 0.2, pink, 3.0);
    spEllipse(ctx, -28, 40 + bob * 0.25, 4, 4, cyan, null);
  }

  spPoly(ctx, [[-42, 58], [-12, 58], [-17, 90], [-40, 90]], sh ? skin : dark, INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 90], [17, 90]], sh ? skin : dark, INK, 4.4);
  if (sh) {
    spLine(ctx, -40, 74, -16, 78, pink, 3.8);
    spLine(ctx, 16, 78, 40, 74, greenHi, 3.8);
  }
  spVbox(ctx, -46, 87, 29, 13, dark, INK);
  spVbox(ctx, 17, 87, 29, 13, dark, INK);
  spPx(ctx, -44, 96, 25, 3, pink);
  spPx(ctx, 19, 96, 25, 3, cyan);

  // Curvy hourglass hips & utility belt / teal-pink Mox bikini bottoms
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
    sh ? green : slate,
    INK,
    4.6,
  );
  spPx(ctx, -38, 10 + bob * 0.6, 76, 6, pink);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, pinkHi, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, pinkHi, 4.2);
  } else {
    spVbox(ctx, -10, 9 + bob * 0.6, 20, 9, cyan, INK);
  }

  // Sculpted toned midriff & waist
  spPoly(ctx, [[-22, -14 + bob], [22, -14 + bob], [22, 6 + bob * 0.7], [-22, 6 + bob * 0.7]], sh ? skin : slate, INK, 4.4);
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
    spLine(ctx, -16, -6 + bob * 0.9, -12, 3 + bob * 0.7, skinHi, 2.6);
  } else {
    spPx(ctx, -18, -10 + bob * 0.85, 36, 7, dark);
  }

  // Upper torso & hourglass bust
  spPoly(ctx, [[-34, -46 + bob], [34, -46 + bob], [38, -22 + bob], [23, -10 + bob], [-23, -10 + bob], [-38, -22 + bob]], skin, INK, 4.4);
  if (!isBack) {
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? pink : dark, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? pink : dark, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? pinkHi : '#334155', null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? pinkHi : '#334155', null);
    spLine(ctx, -16, -42 + bob, -4, -55 + bob, sh ? greenHi : pink, 4.2);
    spLine(ctx, 16, -42 + bob, 4, -55 + bob, sh ? greenHi : pink, 4.2);
    if (!sh) {
      // Dropped overall bib & pink Mox emblem across chest
      spPoly(ctx, [[-18, -32 + bob], [18, -32 + bob], [14, -10 + bob], [-14, -10 + bob]], slate, INK, 3.4);
      spLine(ctx, -14, -22 + bob, 14, -22 + bob, pink, 3.8);
      spEllipse(ctx, -13, -30 + bob, 3, 3, '#facc15', INK, 1.4); // overall brass snap
      spEllipse(ctx, 13, -30 + bob, 3, 3, '#facc15', INK, 1.4);
    } else {
      spEllipse(ctx, 0, -24 + bob, 5.5, 5.5, cyan, INK, 2.2);
    }
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
  } else {
    // DISTINCT BACK VIEW: Crossed tech overall straps & neon-pink Mox heart-crest!
    spLine(ctx, -28, -42 + bob, 26, -4 + bob, sh ? greenHi : slate, 6.0);
    spLine(ctx, 28, -42 + bob, -26, -4 + bob, sh ? greenHi : slate, 6.0);
    spEllipse(ctx, 0, -24 + bob, 10, 10, pink, INK, 3.0);
    spFourPointStar(ctx, 0, -24 + bob, 6.0, cyanHi);
  }

  // Slender tattooed arms (signature pink/cyan stylized sleeve ink!)
  spPoly(ctx, [[-38, -42 + bob], [-58, -20 + bob], [-60, 8 + bob], [-44, 12 + bob], [-40, 2 + bob], [-44, -20 + bob]], skin, INK, 4.2);
  spLine(ctx, -50, -30 + bob, -55, -8 + bob, pink, 3.4);
  spLine(ctx, -46, -24 + bob, -52, -2 + bob, cyan, 2.8);
  spPx(ctx, -58, -4 + bob, 14, 6, dark);

  spPoly(ctx, [[38, -42 + bob], [58, -24 + bob], [74, -18 + bob], [70, -2 + bob], [50, -8 + bob], [42, -22 + bob]], skin, INK, 4.2);
  spLine(ctx, 48, -32 + bob, 64, -16 + bob, greenHi, 3.2);
  spLine(ctx, 50, -24 + bob, 62, -10 + bob, pink, 2.8);
  spPx(ctx, 64, -20 + bob, 10, 7, pink);

  // Sculpted head + asymmetrical half-shaved electric green & hot-pink bob + glowing BD wreath!
  spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-34, -118 + bob],
      [-2, -124 + bob],
      [30, -114 + bob],
      [34, -84 + bob],
      [24, -86 + bob],
      [18, -94 + bob],
      [-4, -96 + bob],
      [-18, -82 + bob],
      [-28, -56 + bob],
      [-40, -68 + bob],
    ],
    green,
    INK,
    4.8,
  );
  // Signature hot-pink cascading left side locks & bright highlight!
  spPoly(ctx, [[-38, -96 + bob], [-20, -96 + bob], [-24, -54 + bob], [-40, -62 + bob]], pink, INK, 3.6);
  spPx(ctx, -20, -114 + bob, 32, 6, greenHi);
  spLine(ctx, -34, -86 + bob, -30, -62 + bob, pinkHi, 3.4);
  // Glowing cyan Braindance wreath headset resting across brow!
  spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [36, -94 + bob], [-36, -94 + bob]], '#0e7490', INK, 3.4);
  spPx(ctx, -30, -101 + bob, 60, 4, cyanHi);
  spEllipse(ctx, -30, -99 + bob, 5, 5, pink, INK, 2.0);
  spEllipse(ctx, 30, -99 + bob, 5, 5, pink, INK, 2.0);

  if (isBack) {
    // Shaved undercut right temple + green-pink layered bob nape
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [32, -74 + bob], [16, -68 + bob], [-16, -54 + bob], [-36, -60 + bob]], green, INK, 4.6);
    spPoly(ctx, [[-34, -102 + bob], [-12, -102 + bob], [-18, -54 + bob], [-36, -58 + bob]], pink, INK, 3.6);
    spPx(ctx, 18, -74 + bob, 14, 16, '#475569'); // undercut buzz fade
  } else {
    // Expressive sharp hazel-amber eyes & cheeky tech-genius grin
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 4.6);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 4.6);
    spPx(ctx, -20, -81 + bob, 12, 9, '#f8fafc');
    spPx(ctx, 8, -81 + bob, 12, 9, '#f8fafc');
    spPx(ctx, -16, -80 + bob, 7, 7, '#a16207');
    spPx(ctx, 11, -80 + bob, 7, 7, '#a16207');
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
    spEllipse(ctx, -21, -69 + bob, 6, 3.5, 'rgba(236, 72, 153, 0.4)', null);
    spEllipse(ctx, 21, -69 + bob, 6, 3.5, 'rgba(236, 72, 153, 0.4)', null);
    spLine(ctx, -8, -62 + bob, 9, -63 + bob, '#db2777', 3.6);
  }
  if (sh) {
    spFourPointStar(ctx, 22, -108 + bob, 8.0, pinkHi);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. DORIO — Edgerunners S1 / Maine's Crew Enforcer (4x Rig)
// ---------------------------------------------------------------------------
export const drawDorioUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 3.0;
  const sway = Math.sin(t * 1.9) * 4.4;
  const pulse = Math.sin(t * 5.0);

  const skin = sh ? '#e5b278' : '#dfa972';
  const skinShade = spAdj(skin, 0.82);
  const skinHi = '#f7d2a4';

  const hair = '#991b1b'; // canon Edgerunners crimson-burgundy!
  const hairHi = '#ef4444';
  const plum = sh ? '#7e22ce' : '#6b21a8';
  const plumHi = sh ? '#c084fc' : '#a855f7';
  const dark = '#18181b';
  const chrome = sh ? '#e2e8f0' : '#cbd5e1';
  const chromeDark = '#64748b';
  const orange = '#f97316';
  const gold = '#facc15';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 84, 20, 101, orange);
  spGlowAura(ctx, 0, -6 + bob, 122, sh ? gold : plumHi, 0.16);

  // Flowing canon crimson-burgundy high ponytail sweeping behind shoulders
  spPoly(
    ctx,
    [
      [-14, -96 + bob],
      [18, -96 + bob],
      [44 + sway * 0.5, -44 + bob],
      [52 + sway * 0.8, 0 + bob * 0.6],
      [28 + sway * 0.6, 16 + bob * 0.6],
      [12 + sway * 0.4, -32 + bob],
      [-10, -56 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  spLine(ctx, 22, -84 + bob, 40 + sway * 0.5, -8 + bob * 0.7, hairHi, 4.2);

  // Shiny translucent Heatwave amber wrap off hips
  if (sh) {
    spPoly(
      ctx,
      [
        [-54, 8 + bob * 0.6],
        [-28, 2 + bob * 0.6],
        [-44 + sway * 0.6, 66],
        [-74 + sway * 0.7, 56],
      ],
      'rgba(249, 115, 22, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [54, 8 + bob * 0.6],
        [28, 2 + bob * 0.6],
        [44 + sway * 0.6, 66],
        [74 + sway * 0.7, 56],
      ],
      'rgba(249, 115, 22, 0.42)',
      INK,
      3.8,
    );
  }

  // Strong athletic hourglass legs & combat boots (flush y = 100)
  spPoly(ctx, [[-42, 18 + bob * 0.45], [-6, 20 + bob * 0.45], [-10, 62], [-46, 60], [-48, 30 + bob * 0.45]], sh ? skin : dark, INK, 4.6);
  spPoly(ctx, [[6, 20 + bob * 0.45], [42, 18 + bob * 0.45], [48, 30 + bob * 0.45], [46, 60], [10, 62]], sh ? skin : dark, INK, 4.6);
  spPx(ctx, -40, 28 + bob * 0.35, 9, 24, sh ? skinHi : '#334155');
  spPx(ctx, 31, 28 + bob * 0.35, 9, 24, sh ? skinHi : '#334155');

  spPoly(ctx, [[-46, 58], [-12, 58], [-18, 90], [-44, 90]], sh ? skin : '#0f172a', INK, 4.4);
  spPoly(ctx, [[12, 58], [46, 58], [44, 90], [18, 90]], sh ? skin : '#0f172a', INK, 4.4);
  if (sh) {
    spLine(ctx, -44, 72, -16, 78, gold, 4.0);
    spLine(ctx, 16, 78, 44, 72, gold, 4.0);
  }
  spVbox(ctx, -48, 86, 32, 14, '#0f172a', INK);
  spVbox(ctx, 16, 86, 32, 14, '#0f172a', INK);
  spPx(ctx, -46, 96, 28, 4, orange);
  spPx(ctx, 18, 96, 28, 4, orange);

  // Curvy strong hips & tactical belt / plum-gold bikini bottoms
  spPoly(
    ctx,
    [
      [-32, 4 + bob * 0.7],
      [32, 4 + bob * 0.7],
      [52, 20 + bob * 0.5],
      [36, 34 + bob * 0.45],
      [0, 30 + bob * 0.45],
      [-36, 34 + bob * 0.45],
      [-52, 20 + bob * 0.5],
    ],
    sh ? plum : dark,
    INK,
    4.6,
  );
  spPx(ctx, -40, 10 + bob * 0.6, 80, 6, orange);
  if (sh) {
    spLine(ctx, -50, 18 + bob * 0.5, -36, 10 + bob * 0.6, gold, 4.4);
    spLine(ctx, 50, 18 + bob * 0.5, 36, 10 + bob * 0.6, gold, 4.4);
  } else {
    spVbox(ctx, -10, 8 + bob * 0.6, 20, 10, chrome, INK);
  }

  // Athletic sculpted waist / toned abs highlight
  spPoly(ctx, [[-25, -14 + bob], [25, -14 + bob], [24, 6 + bob * 0.7], [-24, 6 + bob * 0.7]], sh ? skin : '#27272a', INK, 4.4);
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
    spLine(ctx, -12, -10 + bob, -10, 2 + bob * 0.8, skinShade, 2.8);
    spLine(ctx, 12, -10 + bob, 10, 2 + bob * 0.8, skinShade, 2.8);
  } else {
    spPx(ctx, -8, -10 + bob, 16, 12, chromeDark);
  }

  // Athletic hourglass upper torso & bust
  spPoly(ctx, [[-38, -46 + bob], [38, -46 + bob], [42, -22 + bob], [26, -10 + bob], [-26, -10 + bob], [-42, -22 + bob]], skin, INK, 4.4);
  if (!isBack) {
    spEllipse(ctx, -18, -25 + bob, 21, 17, sh ? plum : dark, INK, 4.2);
    spEllipse(ctx, 18, -25 + bob, 21, 17, sh ? plum : dark, INK, 4.2);
    spEllipse(ctx, -22, -30 + bob, 9, 5, sh ? plumHi : '#3f3f46', null);
    spEllipse(ctx, 15, -30 + bob, 9, 5, sh ? plumHi : '#3f3f46', null);
    spLine(ctx, -18, -42 + bob, -6, -55 + bob, sh ? gold : orange, 4.2);
    spLine(ctx, 18, -42 + bob, 6, -55 + bob, sh ? gold : orange, 4.2);
    spVbox(ctx, -11, -58 + bob, 22, 14, skin, INK);
    if (!sh) {
      // Iconic cropped plum-purple Edgerunners bomber jacket panels
      spPoly(ctx, [[-50, -46 + bob], [-18, -46 + bob], [-26, -10 + bob], [-48, -12 + bob]], plum, INK, 4.6);
      spPoly(ctx, [[50, -46 + bob], [18, -46 + bob], [26, -10 + bob], [48, -12 + bob]], plum, INK, 4.6);
      spLine(ctx, -46, -42 + bob, -20, -42 + bob, plumHi, 4.2);
      spLine(ctx, 20, -42 + bob, 46, -42 + bob, plumHi, 4.2);
    } else {
      spEllipse(ctx, 0, -24 + bob, 6, 6, gold, INK, 2.4);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Plum Edgerunners jacket back + Maine's Crew amber spine emblem
      spPoly(ctx, [[-50, -46 + bob], [50, -46 + bob], [46, -6 + bob], [-46, -6 + bob]], plum, INK, 4.8);
      spLine(ctx, 0, -44 + bob, 0, -10 + bob, orange, 5.2);
      spFourPointStar(ctx, 0, -26 + bob, 9.5, gold);
    } else {
      spLine(ctx, -32, -24 + bob, 32, -24 + bob, gold, 4.4);
      spLine(ctx, -12, -54 + bob, -16, -24 + bob, gold, 3.8);
      spLine(ctx, 12, -54 + bob, 16, -24 + bob, gold, 3.8);
    }
  }

  // ICONIC MASSIVE CHROME GORILLA ARMS (kept cleanly within x:[-32, 32]!)
  for (const dir of [-1, 1] as const) {
    const ax = dir * 48;
    // Upper chrome shoulder bicep piston
    spVbox(ctx, dir === -1 ? ax - 32 : ax - 4, -44 + bob, 36, 30, chrome, INK);
    spPx(ctx, dir === -1 ? ax - 28 : ax, -40 + bob, 28, 6, '#ffffff');
    spPx(ctx, dir === -1 ? ax - 16 : ax + 8, -36 + bob, 8, 18, orange); // glowing joint piston
    // Heavy hydraulic forearm & armored gauntlet fist!
    spVbox(ctx, dir === -1 ? ax - 38 : ax, -16 + bob, 38, 34, chromeDark, INK);
    spVbox(ctx, dir === -1 ? ax - 36 : ax + 2, 16 + bob, 34, 24, chrome, INK);
    spPx(ctx, dir === -1 ? ax - 32 : ax + 6, 20 + bob, 26, 6, orange); // hazard knuckle bar
    spLine(ctx, dir === -1 ? ax - 28 : ax + 10, 28 + bob, dir === -1 ? ax - 28 : ax + 10, 38 + bob, chromeDark, 3.4);
    spLine(ctx, dir === -1 ? ax - 16 : ax + 22, 28 + bob, dir === -1 ? ax - 16 : ax + 22, 38 + bob, chromeDark, 3.4);
  }
  spFourPointStar(ctx, -84, 34 + bob + pulse * 2.0, 6.2, orange);
  spFourPointStar(ctx, 84, 34 + bob - pulse * 2.0, 6.2, gold);

  // Sculpted head + canon crimson-burgundy high ponytail bangs & cyber cheek seams!
  spEllipse(ctx, 0, -82 + bob, 30, 28, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-34, -86 + bob],
      [-30, -118 + bob],
      [0, -124 + bob],
      [30, -118 + bob],
      [36, -86 + bob],
      [28, -64 + bob],
      [18, -92 + bob],
      [-4, -96 + bob],
      [-20, -88 + bob],
      [-30, -64 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -18, -114 + bob, 36, 6, hairHi);
  spEllipse(ctx, -32, -74 + bob, 5, 6, gold, INK, 2.0); // subtle gold hoop earrings
  spEllipse(ctx, 32, -74 + bob, 5, 6, gold, INK, 2.0);

  if (isBack) {
    spPoly(ctx, [[-34, -104 + bob], [34, -104 + bob], [32, -62 + bob], [-32, -62 + bob]], hair, INK, 4.6);
    spEllipse(ctx, 0, -76 + bob, 12, 8, orange, INK, 2.8);
    spPx(ctx, -20, -96 + bob, 40, 6, hairHi);
  } else {
    // Fierce confident brows, glowing orange-amber eyes & cyberware cheek seams
    spLine(ctx, -24, -86 + bob, -6, -82 + bob, INK, 5.0);
    spLine(ctx, 6, -82 + bob, 24, -86 + bob, INK, 5.0);
    spPx(ctx, -20, -81 + bob, 12, 9, '#fff7ed');
    spPx(ctx, 8, -81 + bob, 12, 9, '#fff7ed');
    spPx(ctx, -16, -80 + bob, 7, 7, orange);
    spPx(ctx, 11, -80 + bob, 7, 7, orange);
    spPx(ctx, -14, -78 + bob, 3, 3, INK);
    spPx(ctx, 13, -78 + bob, 3, 3, INK);
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 9, -80 + bob, 3, 3, '#ffffff');
    spLine(ctx, -26, -70 + bob, -14, -68 + bob, '#334155', 2.4); // cyberware seams
    spLine(ctx, 14, -68 + bob, 26, -70 + bob, '#334155', 2.4);
    spLine(ctx, -9, -62 + bob, 10, -64 + bob, '#7f1d1d', 3.8);
  }

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH16: Record<string, BespokeSpriteDrawer> = {
  cp_boss_panam: drawPanamUpgraded,
  cp_boss_judy: drawJudyUpgraded,
  cp_boss_dorio: drawDorioUpgraded,
};

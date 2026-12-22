/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack X (Batch 11: Set 1 Cyberpunk Ladies)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Song So Mi / Songbird (`cp_boss_songbird`): Blackwall netrunner w/ crimson evening-tech
 *     bodysuit, exposed metallic spine cyber-rig, glowing cyan holo hair streaks, and floating
 *     Blackwall breach diamond. Shiny: Black Sapphire sapphire/gold halter bikini & translucent wrap.
 *   - Rogue Amendiares (`cp_boss_rogue`): Queen of the Afterlife w/ swept platinum-silver hair,
 *     cropped black leather moto jacket (gold Afterlife back emblem), crimson-gold hourglass bustier,
 *     shades & silenced Liberty pistol. Shiny: 2023 flashback jet-black hair & black/gold bikini.
 *   - Kiwi (`cp_boss_kiwi`): Edgerunners ice netrunner w/ razor-cut magenta bob, cyan-vented
 *     jaw cyber-mask, draped off-shoulder netrunner coat, glowing smoke & ICE cube. Shiny:
 *     platinum-cyan bob, cobalt/magenta halter bikini & mask pushed aside showing wry smirk.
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
// 1. SONG SO MI (SONGBIRD) — Phantom Liberty Blackwall Netrunner (4x Rig)
// ---------------------------------------------------------------------------
export const drawSongbird: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.9) * 3.8;
  const sway = Math.sin(t * 2.1) * 5.2;
  const pulse = Math.sin(t * 5.4);

  const skin = sh ? '#f4cfae' : '#f1cfb0';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = spMix(skin, '#ffffff', 0.32);

  const hair = sh ? '#cbd5e1' : '#1b1d30';
  const hairMid = sh ? '#94a3b8' : '#2e3352';
  const hairHi = sh ? '#ffffff' : '#67e8f9';
  const holo = sh ? '#38bdf8' : '#22d3ee';
  const wallRed = sh ? '#fbbf24' : '#f43f5e';
  const wallGlow = sh ? '#fef08a' : '#fda4af';

  const chrome = sh ? '#e2e8f0' : '#94a3b8';
  const chromeDark = sh ? '#475569' : '#334155';
  const chromeHi = '#f8fafc';

  const suit = sh ? '#1d4ed8' : '#9f1239';
  const suitMid = sh ? '#2563eb' : '#e11d48';
  const suitDark = sh ? '#172554' : '#4c0519';
  const trimGold = sh ? '#facc15' : '#fda4af';

  ctx.save();
  ctx.scale(0.25, 0.25);

  // Ground shadow & Blackwall/Sapphire ambient glow
  spGroundShadow(ctx, 76, 19, 101, wallRed);
  spGlowAura(ctx, 0, -6 + bob, 114, sh ? '#38bdf8' : '#f43f5e', 0.16);

  // Floating Blackwall / Sapphire Breach Diamond orbiting behind shoulder
  const dx = 92 + Math.cos(t * 1.9) * 5;
  const dy = -48 + bob * 1.1 + Math.sin(t * 2.6) * 8;
  spPoly(
    ctx,
    [
      [dx, dy - 30],
      [dx + 22, dy],
      [dx, dy + 30],
      [dx - 22, dy],
    ],
    wallRed,
    INK,
    4.0,
  );
  spPoly(
    ctx,
    [
      [dx, dy - 16],
      [dx + 12, dy],
      [dx, dy + 16],
      [dx - 12, dy],
    ],
    wallGlow,
    null,
  );
  spLine(ctx, dx - 30, dy - 10, dx - 14, dy - 2, holo, 3.0);
  spLine(ctx, dx + 14, dy + 6, dx + 30, dy + 12, wallRed, 3.0);
  spFourPointStar(ctx, dx, dy, 10 + pulse * 2.2, '#ffffff');

  // Sweeping asymmetric hair backdrop (obsidian-indigo / silver-platinum)
  spPoly(
    ctx,
    [
      [-46, -104 + bob],
      [48, -104 + bob],
      [62 + sway * 0.5, -24 + bob],
      [34 + sway * 0.7, 22 + bob],
      [6 + sway * 0.5, 4 + bob],
      [-28 + sway * 0.6, 12 + bob],
      [-58 + sway * 0.4, -28 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spLine(ctx, -38, -76 + bob, -46 + sway * 0.4, -14 + bob, holo, 3.6);
  spLine(ctx, 38, -72 + bob, 44 + sway * 0.4, -2 + bob, hairMid, 4.0);

  // Shiny translucent sapphire resort wrap floating off hips
  if (sh) {
    spPoly(
      ctx,
      [
        [-52, 8 + bob * 0.6],
        [-28, 2 + bob * 0.6],
        [-38 + sway * 0.5, 76],
        [-70 + sway * 0.7, 68],
      ],
      'rgba(56, 189, 248, 0.58)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [52, 8 + bob * 0.6],
        [28, 2 + bob * 0.6],
        [38 + sway * 0.5, 76],
        [70 + sway * 0.7, 68],
      ],
      'rgba(56, 189, 248, 0.58)',
      INK,
      3.8,
    );
  }

  // Sculpted hourglass legs & sleek cyber-heels / summer sandals (flush y = 100)
  // Left thigh (viewer left)
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-7, 22 + bob * 0.45],
      [-10, 62],
      [-44, 60],
      [-46, 30 + bob * 0.45],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -38, 30 + bob * 0.3, 8, 22, skinHi);
  spPx(ctx, -14, 30 + bob * 0.3, 5, 24, skinShade);
  // Chrome neural thigh band
  spPx(ctx, -45, 42 + bob * 0.3, 36, 6, chromeDark);
  spPx(ctx, -43, 44 + bob * 0.3, 30, 2, holo);

  // Right thigh (viewer right)
  spPoly(
    ctx,
    [
      [7, 22 + bob * 0.45],
      [38, 18 + bob * 0.45],
      [46, 30 + bob * 0.45],
      [44, 60],
      [10, 62],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, 30, 30 + bob * 0.3, 8, 22, skinHi);
  spPx(ctx, 9, 30 + bob * 0.3, 5, 24, skinShade);

  // Calves & footwear (Normal: obsidian/chrome cyber boots; Shiny: tanned calves + gold sandals)
  if (!sh) {
    spPoly(ctx, [[-44, 58], [-12, 58], [-18, 92], [-42, 92]], '#121526', INK, 4.4);
    spPoly(ctx, [[12, 58], [44, 58], [42, 92], [18, 92]], '#121526', INK, 4.4);
    spPx(ctx, -38, 62, 6, 24, chrome);
    spPx(ctx, 32, 62, 6, 24, chrome);
    spVbox(ctx, -48, 86, 30, 14, '#0f1322', INK);
    spVbox(ctx, 18, 86, 30, 14, '#0f1322', INK);
    spPx(ctx, -46, 97, 26, 3, wallRed);
    spPx(ctx, 20, 97, 26, 3, wallRed);
  } else {
    spPoly(ctx, [[-42, 58], [-14, 58], [-19, 92], [-40, 92]], skin, INK, 4.2);
    spPoly(ctx, [[14, 58], [42, 58], [40, 92], [19, 92]], skin, INK, 4.2);
    spVbox(ctx, -44, 89, 28, 11, '#ca8a04', INK);
    spVbox(ctx, 16, 89, 28, 11, '#ca8a04', INK);
    spPx(ctx, -42, 91, 24, 3, trimGold);
    spPx(ctx, 18, 91, 24, 3, trimGold);
  }

  // Wide curvy hips & sleek skirt/bikini bottoms
  spPoly(
    ctx,
    [
      [-26, 6 + bob * 0.7],
      [26, 6 + bob * 0.7],
      [48, 20 + bob * 0.5],
      [34, 36 + bob * 0.45],
      [0, 32 + bob * 0.45],
      [-34, 36 + bob * 0.45],
      [-48, 20 + bob * 0.5],
    ],
    sh ? suit : suitDark,
    INK,
    4.6,
  );
  if (sh) {
    // Gold side ties
    spLine(ctx, -48, 20 + bob * 0.5, -36, 14 + bob * 0.6, trimGold, 4.2);
    spLine(ctx, 48, 20 + bob * 0.5, 36, 14 + bob * 0.6, trimGold, 4.2);
    spPx(ctx, -44, 18 + bob * 0.5, 8, 6, trimGold);
    spPx(ctx, 36, 18 + bob * 0.5, 8, 6, trimGold);
  } else {
    spPx(ctx, -42, 16 + bob * 0.5, 84, 5, trimGold);
    spPx(ctx, -18, 18 + bob * 0.5, 36, 5, holo);
  }

  // Narrow cinched waist / exposed midriff
  spPoly(
    ctx,
    [
      [-23, -14 + bob],
      [23, -14 + bob],
      [22, 8 + bob * 0.7],
      [-22, 8 + bob * 0.7],
    ],
    sh ? skin : suit,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 5, skinShade);
    spLine(ctx, -18, -6 + bob * 0.9, -12, 4 + bob * 0.7, skinHi, 3.0);
  } else {
    spLine(ctx, 0, -14 + bob, 0, 8 + bob * 0.7, holo, 3.2);
    spPx(ctx, -14, -8 + bob, 6, 10, suitMid);
    spPx(ctx, 8, -8 + bob, 6, 10, suitMid);
  }

  // Sculpted hourglass upper torso & bust (Normal: crimson netrunner gown; Shiny: sapphire halter bikini)
  spPoly(
    ctx,
    [
      [-32, -46 + bob],
      [32, -46 + bob],
      [38, -22 + bob],
      [23, -11 + bob],
      [-23, -11 + bob],
      [-38, -22 + bob],
    ],
    skin,
    INK,
    4.4,
  );

  if (!isBack) {
    // Bust volume (cel-shaded hourglass curve)
    spEllipse(ctx, -17, -26 + bob, 20, 17, suit, INK, 4.2);
    spEllipse(ctx, 17, -26 + bob, 20, 17, suit, INK, 4.2);
    spEllipse(ctx, -20, -31 + bob, 10, 6, suitMid, null);
    spEllipse(ctx, 14, -31 + bob, 10, 6, suitMid, null);
    spPx(ctx, -23, -34 + bob, 8, 3, '#ffffff');
    spPx(ctx, 11, -34 + bob, 8, 3, '#ffffff');
    spLine(ctx, -16, -42 + bob, -4, -56 + bob, trimGold, 4.0);
    spLine(ctx, 16, -42 + bob, 4, -56 + bob, trimGold, 4.0);
    spFourPointStar(ctx, 0, -24 + bob, 6.5, sh ? trimGold : holo);
    // Neck + metallic chrome cyber-collar
    spVbox(ctx, -11, -60 + bob, 22, 16, skin, INK);
    spPx(ctx, -15, -52 + bob, 30, 6, chromeDark);
    spPx(ctx, -12, -50 + bob, 24, 2, holo);
  } else {
    // DISTINCT BACK VIEW: Iconic exposed chrome cyber-spine chassis & pulsing neural tubes!
    spPx(ctx, -24, -46 + bob, 48, 34, chromeDark);
    spPoly(
      ctx,
      [
        [-14, -54 + bob],
        [14, -54 + bob],
        [10, 8 + bob * 0.7],
        [-10, 8 + bob * 0.7],
      ],
      chrome,
      INK,
      4.0,
    );
    for (let i = 0; i < 6; i++) {
      const sy = -44 + i * 8 + bob * 0.9;
      spPx(ctx, -7, sy, 14, 4, i % 2 === 0 ? wallRed : holo);
      spPx(ctx, -18, sy + 1, 8, 3, chromeHi);
      spPx(ctx, 10, sy + 1, 8, 3, chromeHi);
    }
    if (sh) {
      // Crisp bikini knot & straps over exposed back
      spLine(ctx, -30, -26 + bob, -14, -26 + bob, trimGold, 4.2);
      spLine(ctx, 14, -26 + bob, 30, -26 + bob, trimGold, 4.2);
      spLine(ctx, -10, -54 + bob, -16, -26 + bob, trimGold, 3.6);
      spLine(ctx, 10, -54 + bob, 16, -26 + bob, trimGold, 3.6);
    }
  }

  // Sleek sculpted shoulders & arms (chrome-lined sleeves/forearms)
  spPoly(
    ctx,
    [
      [-32, -42 + bob],
      [-48, -32 + bob],
      [-60, -8 + bob],
      [-48, 12 + bob],
      [-36, 6 + bob],
      [-44, -10 + bob],
      [-34, -28 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  spPx(ctx, -56, -2 + bob, 13, 8, chromeDark);
  spPx(ctx, -54, 0 + bob, 9, 3, holo);

  // Raised right hand summoning Blackwall arcs
  spPoly(
    ctx,
    [
      [32, -42 + bob],
      [48, -34 + bob],
      [68, -22 + bob],
      [74, -42 + bob],
      [62, -46 + bob],
      [56, -32 + bob],
      [36, -28 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  spPx(ctx, 60, -40 + bob, 12, 6, chrome);
  spFourPointStar(ctx, 68, -50 + bob, 6 + pulse * 1.6, holo);

  // Sculpted chrome-accented head & cyber-temple headset
  spEllipse(ctx, 0, -82 + bob, 32, 30, skin, INK, 4.8);
  // Metal neural temple plate
  spPoly(ctx, [[-34, -84 + bob], [-24, -88 + bob], [-24, -74 + bob], [-34, -78 + bob]], chrome, INK, 3.6);
  spPoly(ctx, [[34, -84 + bob], [24, -88 + bob], [24, -74 + bob], [34, -78 + bob]], chrome, INK, 3.6);
  spPx(ctx, -32, -82 + bob, 6, 3, wallRed);
  spPx(ctx, 26, -82 + bob, 6, 3, holo);

  // Sharp asymmetric swept bangs with glowing holo edge
  spPoly(
    ctx,
    [
      [-36, -88 + bob],
      [-30, -118 + bob],
      [-4, -124 + bob],
      [26, -116 + bob],
      [38, -86 + bob],
      [32, -62 + bob],
      [22, -88 + bob],
      [6, -92 + bob],
      [-14, -78 + bob],
      [-28, -94 + bob],
      [-34, -66 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -20, -112 + bob, 34, 7, hairHi);
  spLine(ctx, -12, -108 + bob, 18, -104 + bob, holo, 3.4);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -102 + bob],
        [36, -102 + bob],
        [38, -58 + bob],
        [10, -48 + bob],
        [-10, -48 + bob],
        [-38, -58 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPx(ctx, -24, -92 + bob, 48, 7, hairHi);
    spPx(ctx, -10, -70 + bob, 20, 6, holo);
  } else {
    // Sharp fierce netrunner eyes (glowing cyan iris + crimson cyber-ring)
    spLine(ctx, -24, -84 + bob, -6, -82 + bob, INK, 5.0);
    spLine(ctx, 6, -82 + bob, 24, -84 + bob, INK, 5.0);
    spPx(ctx, -21, -81 + bob, 13, 10, '#f8fafc');
    spPx(ctx, 8, -81 + bob, 13, 10, '#f8fafc');
    spPx(ctx, -17, -80 + bob, 8, 8, holo);
    spPx(ctx, 11, -80 + bob, 8, 8, wallRed);
    spPx(ctx, -15, -78 + bob, 4, 4, INK);
    spPx(ctx, 13, -78 + bob, 4, 4, INK);
    spPx(ctx, -19, -80 + bob, 3, 3, '#ffffff');
    spPx(ctx, 10, -80 + bob, 3, 3, '#ffffff');
    // Subtle composed lip tint + blush
    spPx(ctx, -25, -69 + bob, 9, 5, 'rgba(244, 63, 94, 0.36)');
    spPx(ctx, 16, -69 + bob, 9, 5, 'rgba(244, 63, 94, 0.36)');
    spLine(ctx, -9, -63 + bob, 9, -64 + bob, wallRed, 3.6);
  }

  spFourPointStar(ctx, -74, -52 + pulse * 4, 8.5, wallRed);
  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. ROGUE AMENDIARES — Queen of the Afterlife (4x Rig)
// ---------------------------------------------------------------------------
export const drawRogue: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 3.4;
  const sway = Math.sin(t * 1.9) * 4.4;
  const glint = Math.sin(t * 4.8);

  const skin = sh ? '#dca57f' : '#e0b08f';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = spMix(skin, '#ffffff', 0.3);

  // Normal: 2077 swept platinum-silver w/ dark undercut | Shiny: 2023 jet-black rocker hair
  const hair = sh ? '#18181f' : '#cbd5e1';
  const hairDark = sh ? '#09090d' : '#64748b';
  const hairHi = sh ? '#64748b' : '#ffffff';

  const gold = '#facc15';
  const goldDark = '#a16207';
  const crimson = sh ? '#e11d48' : '#b91c1c';
  const leather = '#18181b';
  const leatherHi = '#3f3f46';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 76, 19, 101, gold);
  spGlowAura(ctx, 0, -4 + bob, 112, sh ? '#f43f5e' : '#facc15', 0.14);

  // Iconic Afterlife Neon Halo Arc floating subtly behind shoulders
  ctx.save();
  ctx.globalAlpha = sh ? 0.32 : 0.42;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(0, -44 + bob * 0.6, 86, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();

  // Flowing voluminous swept hair behind head
  spPoly(
    ctx,
    [
      [-52, -108 + bob],
      [42, -112 + bob],
      [62 + sway * 0.5, -52 + bob],
      [48 + sway * 0.7, -8 + bob],
      [18 + sway * 0.4, -18 + bob],
      [-34 + sway * 0.4, -20 + bob],
      [-58 + sway * 0.3, -64 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -40, -96 + bob, 72, 10, hairHi);
  spPx(ctx, 26, -64 + bob, 18, 28, hairDark);

  // Shiny open translucent sunset wrap behind elbows
  if (sh) {
    spPoly(
      ctx,
      [
        [-58, -18 + bob],
        [-30, -14 + bob],
        [-42 + sway * 0.6, 62],
        [-74 + sway * 0.7, 54],
      ],
      'rgba(225, 29, 72, 0.52)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [58, -18 + bob],
        [30, -14 + bob],
        [42 + sway * 0.6, 62],
        [74 + sway * 0.7, 54],
      ],
      'rgba(225, 29, 72, 0.52)',
      INK,
      3.8,
    );
  }

  // Sculpted hourglass legs & heeled tactical boots / gold sandals (flush y = 100)
  spPoly(
    ctx,
    [
      [-40, 18 + bob * 0.45],
      [-6, 20 + bob * 0.45],
      [-10, 62],
      [-44, 60],
      [-48, 30 + bob * 0.45],
    ],
    sh ? skin : leather,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [6, 20 + bob * 0.45],
      [40, 18 + bob * 0.45],
      [48, 30 + bob * 0.45],
      [44, 60],
      [10, 62],
    ],
    sh ? skin : leather,
    INK,
    4.6,
  );
  spPx(ctx, -38, 28 + bob * 0.35, 8, 26, sh ? skinHi : leatherHi);
  spPx(ctx, 30, 28 + bob * 0.35, 8, 26, sh ? skinHi : leatherHi);
  if (!sh) {
    // Tactical gold thigh holster strap
    spPx(ctx, -45, 36 + bob * 0.3, 38, 7, goldDark);
    spPx(ctx, -43, 38 + bob * 0.3, 32, 3, gold);
  } else {
    spPx(ctx, -28, 36 + bob * 0.3, 18, 4, gold);
  }

  // Lower legs & boots
  spPoly(ctx, [[-44, 58], [-12, 58], [-18, 92], [-42, 92]], sh ? skin : '#111117', INK, 4.4);
  spPoly(ctx, [[12, 58], [44, 58], [42, 92], [18, 92]], sh ? skin : '#111117', INK, 4.4);
  spVbox(ctx, -48, 86, 30, 14, sh ? goldDark : '#09090d', INK);
  spVbox(ctx, 18, 86, 30, 14, sh ? goldDark : '#09090d', INK);
  spPx(ctx, -46, 97, 26, 3, gold);
  spPx(ctx, 20, 97, 26, 3, gold);

  // Curvy hips & high-waisted leather shorts / black-gold bikini bottoms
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
    leather,
    INK,
    4.6,
  );
  // Gold belt buckle & chain
  spPx(ctx, -38, 12 + bob * 0.55, 76, 6, goldDark);
  spVbox(ctx, -10, 10 + bob * 0.55, 20, 10, gold, INK);
  if (sh) {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, gold, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, gold, 4.2);
  }

  // Narrow waist / bare midriff
  spPoly(
    ctx,
    [
      [-24, -14 + bob],
      [24, -14 + bob],
      [23, 6 + bob * 0.7],
      [-23, 6 + bob * 0.7],
    ],
    skin,
    INK,
    4.4,
  );
  spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  if (sh) {
    spLine(ctx, -22, 2 + bob * 0.75, 22, 2 + bob * 0.75, gold, 3.2);
  }

  // Upper torso & hourglass bustier / halter bikini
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
    spEllipse(ctx, -17, -25 + bob, 20, 17, sh ? leather : crimson, INK, 4.2);
    spEllipse(ctx, 17, -25 + bob, 20, 17, sh ? leather : crimson, INK, 4.2);
    spEllipse(ctx, -20, -30 + bob, 9, 5, sh ? leatherHi : '#f87171', null);
    spEllipse(ctx, 14, -30 + bob, 9, 5, sh ? leatherHi : '#f87171', null);
    spLine(ctx, -18, -42 + bob, -6, -54 + bob, gold, 3.8);
    spLine(ctx, 18, -42 + bob, 6, -54 + bob, gold, 3.8);
    // Gold Afterlife chain & dog-tags
    spLine(ctx, -10, -48 + bob, 0, -28 + bob, gold, 3.4);
    spLine(ctx, 10, -48 + bob, 0, -28 + bob, gold, 3.4);
    spVbox(ctx, -4, -30 + bob, 8, 9, gold, INK);
    spVbox(ctx, -11, -59 + bob, 22, 15, skin, INK);

    if (!sh) {
      // Cropped open black leather Afterlife moto jacket lapels!
      spPoly(
        ctx,
        [
          [-48, -46 + bob],
          [-26, -46 + bob],
          [-26, -6 + bob],
          [-50, -4 + bob],
          [-58, -22 + bob],
        ],
        leather,
        INK,
        4.6,
      );
      spPoly(
        ctx,
        [
          [48, -46 + bob],
          [26, -46 + bob],
          [26, -6 + bob],
          [50, -4 + bob],
          [58, -22 + bob],
        ],
        leather,
        INK,
        4.6,
      );
      spLine(ctx, -26, -46 + bob, -26, -6 + bob, gold, 4.0);
      spLine(ctx, 26, -46 + bob, 26, -6 + bob, gold, 4.0);
      spPx(ctx, -48, -36 + bob, 14, 7, leatherHi);
      spPx(ctx, 34, -36 + bob, 14, 7, leatherHi);
    }
  } else {
    if (!sh) {
      // DISTINCT BACK VIEW: Cropped moto jacket featuring iconic gold AFTERLIFE chevron emblem!
      spPoly(
        ctx,
        [
          [-48, -48 + bob],
          [48, -48 + bob],
          [52, -4 + bob],
          [-52, -4 + bob],
        ],
        leather,
        INK,
        4.8,
      );
      spPx(ctx, -40, -42 + bob, 80, 6, leatherHi);
      spPoly(
        ctx,
        [
          [0, -34 + bob],
          [18, -20 + bob],
          [0, -10 + bob],
          [-18, -20 + bob],
        ],
        gold,
        INK,
        3.6,
      );
      spFourPointStar(ctx, 0, -21 + bob, 6.5, crimson);
    } else {
      // Shiny bikini back knot + bare sun-kissed shoulders
      spLine(ctx, -32, -24 + bob, 32, -24 + bob, gold, 4.4);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, gold, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, gold, 3.6);
      spVbox(ctx, -6, -28 + bob, 12, 8, leather, INK);
    }
  }

  // Sculpted arms: left hand on hip, right hand holding silenced Liberty "PRIDE" pistol!
  spPoly(
    ctx,
    [
      [-40, -42 + bob],
      [-58, -22 + bob],
      [-64, 4 + bob],
      [-46, 16 + bob],
      [-36, 8 + bob],
      [-48, -2 + bob],
      [-44, -22 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  spPx(ctx, -56, -4 + bob, 12, 6, gold); // gold bangle cuff

  spPoly(
    ctx,
    [
      [40, -42 + bob],
      [60, -26 + bob],
      [78, -20 + bob],
      [74, -4 + bob],
      [54, -8 + bob],
      [42, -22 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  if (!sh) {
    // Silenced gold-trimmed Liberty pistol ("PRIDE")
    spPoly(
      ctx,
      [
        [72, -16 + bob],
        [108, -24 + bob],
        [110, -14 + bob],
        [74, -6 + bob],
      ],
      '#27272a',
      INK,
      4.0,
    );
    spLine(ctx, 78, -16 + bob, 102, -21 + bob, gold, 3.6);
    spFourPointStar(ctx, 114, -22 + bob, 7.5 + glint * 2.0, gold);
  } else {
    // Shiny chilled Afterlife cocktail glass!
    spPoly(
      ctx,
      [
        [68, -20 + bob],
        [96, -20 + bob],
        [82, -2 + bob],
      ],
      'rgba(250, 204, 21, 0.85)',
      INK,
      3.8,
    );
    spLine(ctx, 82, -2 + bob, 82, 12 + bob, '#f8fafc', 4.0);
    spLine(ctx, 74, 12 + bob, 90, 12 + bob, '#f8fafc', 4.0);
    spLine(ctx, 88, -20 + bob, 98, -36 + bob, crimson, 3.4);
  }

  // Head + swept asymmetric side-parted hair + cat-eye shades
  spEllipse(ctx, 0, -82 + bob, 31, 30, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -92 + bob],
      [-28, -122 + bob],
      [4, -126 + bob],
      [34, -114 + bob],
      [40, -84 + bob],
      [30, -64 + bob],
      [20, -90 + bob],
      [0, -96 + bob],
      [-18, -82 + bob],
      [-32, -62 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -18, -116 + bob, 38, 7, hairHi);
  spPx(ctx, -34, -84 + bob, 12, 22, hairDark);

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
    spPx(ctx, -24, -92 + bob, 48, 8, hairHi);
  } else {
    // Sleek dark gold-rimmed aviator shades + fierce red smirk
    spPoly(
      ctx,
      [
        [-28, -88 + bob],
        [-4, -86 + bob],
        [-8, -72 + bob],
        [-26, -74 + bob],
      ],
      '#09090d',
      gold,
      3.8,
    );
    spPoly(
      ctx,
      [
        [4, -86 + bob],
        [28, -88 + bob],
        [26, -74 + bob],
        [8, -72 + bob],
      ],
      '#09090d',
      gold,
      3.8,
    );
    spLine(ctx, -4, -84 + bob, 4, -84 + bob, gold, 3.6);
    spLine(ctx, -22, -82 + bob, -14, -78 + bob, 'rgba(255,255,255,0.68)', 3.0);
    spLine(ctx, 10, -82 + bob, 18, -78 + bob, 'rgba(255,255,255,0.68)', 3.0);
    // Confident Rogue half-smirk
    spLine(ctx, -8, -62 + bob, 11, -66 + bob, crimson, 4.0);
  }

  spFourPointStar(ctx, -74, -56 - glint * 3, 6.5, gold);
  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. KIWI — Edgerunners S1 Ice Netrunner (4x Rig)
// ---------------------------------------------------------------------------
export const drawKiwi: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.7) * 3.5;
  const sway = Math.sin(t * 2.0) * 4.2;
  const smoke = Math.sin(t * 3.1);

  const skin = sh ? '#f7e1ea' : '#f4dde6';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#fff5f9';

  // Normal: razor-sharp crimson-magenta bob | Shiny: electric ice-cyan & platinum bob
  const hair = sh ? '#38bdf8' : '#e11d48';
  const hairDark = sh ? '#0369a1' : '#881337';
  const hairHi = sh ? '#e0f2fe' : '#fda4af';

  const ice = sh ? '#f472b6' : '#22d3ee';
  const coat = sh ? '#1e3a8a' : '#0f172a';
  const coatMid = sh ? '#2563eb' : '#1e293b';
  const maskCol = sh ? '#e0f2fe' : '#cbd5e1';
  const maskDark = sh ? '#0284c7' : '#334155';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 74, 19, 101, ice);
  spGlowAura(ctx, 0, -6 + bob, 110, ice, 0.15);

  // Floating translucent ICE cube hologram orbiting beside right shoulder
  const ix = -88;
  const iy = -46 + bob * 1.1 + Math.sin(t * 2.4) * 6;
  ctx.save();
  ctx.globalAlpha = sh ? 0.48 : 0.44;
  spVbox(ctx, ix - 16, iy - 16, 32, 32, sh ? '#f472b6' : '#22d3ee', ice);
  ctx.restore();
  spLine(ctx, ix - 16, iy - 16, ix + 16, iy + 16, '#ffffff', 2.8);
  spLine(ctx, ix + 16, iy - 16, ix - 16, iy + 16, '#ffffff', 2.8);

  // Curling translucent holographic cigarette smoke wisps drifting up-right
  spLine(ctx, 72 + smoke * 4, -36 + bob, 86 - smoke * 6, -74 + bob, 'rgba(226,232,240,0.68)', 5.0);
  spLine(ctx, 86 - smoke * 6, -74 + bob, 74 + smoke * 8, -112 + bob, 'rgba(226,232,240,0.42)', 4.2);

  // Sleek sculpted legs & thigh-high black netrunner boots (flush y = 100)
  spPoly(
    ctx,
    [
      [-38, 18 + bob * 0.45],
      [-7, 20 + bob * 0.45],
      [-10, 62],
      [-42, 60],
      [-45, 30 + bob * 0.45],
    ],
    sh ? skin : '#141c2f',
    INK,
    4.4,
  );
  spPoly(
    ctx,
    [
      [7, 20 + bob * 0.45],
      [38, 18 + bob * 0.45],
      [45, 30 + bob * 0.45],
      [42, 60],
      [10, 62],
    ],
    sh ? skin : '#141c2f',
    INK,
    4.4,
  );
  spPx(ctx, -36, 30 + bob * 0.35, 7, 24, sh ? skinHi : '#334155');
  spPx(ctx, 29, 30 + bob * 0.35, 7, 24, sh ? skinHi : '#334155');
  spPx(ctx, -44, 42 + bob * 0.3, 35, 5, ice);

  // Boots (flush y = 100)
  spPoly(ctx, [[-42, 58], [-12, 58], [-18, 92], [-40, 92]], sh ? skin : '#090d16', INK, 4.4);
  spPoly(ctx, [[12, 58], [42, 58], [40, 92], [18, 92]], sh ? skin : '#090d16', INK, 4.4);
  spVbox(ctx, -46, 86, 28, 14, '#090d16', INK);
  spVbox(ctx, 18, 86, 28, 14, '#090d16', INK);
  spPx(ctx, -44, 97, 24, 3, ice);
  spPx(ctx, 20, 97, 24, 3, ice);

  // Curvy hips & matte-white utility belt / side-tie bikini bottoms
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
    sh ? '#0f172a' : coat,
    INK,
    4.6,
  );
  if (!sh) {
    // Signature white/cyan netrunner hip canisters
    spVbox(ctx, -50, 12 + bob * 0.55, 16, 14, '#e2e8f0', INK);
    spVbox(ctx, 34, 12 + bob * 0.55, 16, 14, '#e2e8f0', INK);
    spPx(ctx, -46, 16 + bob * 0.55, 8, 4, ice);
    spPx(ctx, 38, 16 + bob * 0.55, 8, 4, ice);
  } else {
    spLine(ctx, -48, 18 + bob * 0.5, -34, 10 + bob * 0.6, ice, 4.2);
    spLine(ctx, 48, 18 + bob * 0.5, 34, 10 + bob * 0.6, ice, 4.2);
  }

  // Narrow waist / midriff
  spPoly(
    ctx,
    [
      [-22, -14 + bob],
      [22, -14 + bob],
      [21, 6 + bob * 0.7],
      [-21, 6 + bob * 0.7],
    ],
    sh ? skin : coatMid,
    INK,
    4.4,
  );
  if (sh) {
    spPx(ctx, -2, -2 + bob * 0.8, 4, 4, skinShade);
  } else {
    spLine(ctx, 0, -14 + bob, 0, 6 + bob * 0.7, ice, 3.0);
  }

  // Sculpted hourglass torso & bust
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
    spEllipse(ctx, -16, -25 + bob, 19, 16, sh ? '#1d4ed8' : coat, INK, 4.2);
    spEllipse(ctx, 16, -25 + bob, 19, 16, sh ? '#1d4ed8' : coat, INK, 4.2);
    spEllipse(ctx, -19, -30 + bob, 8, 5, sh ? '#60a5fa' : coatMid, null);
    spEllipse(ctx, 13, -30 + bob, 8, 5, sh ? '#60a5fa' : coatMid, null);
    spLine(ctx, -14, -40 + bob, -4, -54 + bob, ice, 3.8);
    spLine(ctx, 14, -40 + bob, 4, -54 + bob, ice, 3.8);
    spVbox(ctx, -10, -58 + bob, 20, 14, skin, INK);
    if (!sh) {
      // Draped high-collar off-shoulder netrunner coat lapels
      spPoly(
        ctx,
        [
          [-48, -42 + bob],
          [-24, -44 + bob],
          [-26, 2 + bob],
          [-54, 14 + bob],
        ],
        coat,
        INK,
        4.6,
      );
      spPoly(
        ctx,
        [
          [48, -42 + bob],
          [24, -44 + bob],
          [26, 2 + bob],
          [54, 14 + bob],
        ],
        coat,
        INK,
        4.6,
      );
      spLine(ctx, -24, -44 + bob, -26, 2 + bob, ice, 3.6);
      spLine(ctx, 24, -44 + bob, 26, 2 + bob, ice, 3.6);
    }
  } else {
    // DISTINCT BACK VIEW: Twin glowing cyan nape data-jack ports + draped netrunner coat spine!
    spPx(ctx, -10, -56 + bob, 20, 14, skin);
    spPx(ctx, -7, -52 + bob, 5, 5, ice);
    spPx(ctx, 2, -52 + bob, 5, 5, ice);
    if (!sh) {
      spPoly(
        ctx,
        [
          [-48, -44 + bob],
          [48, -44 + bob],
          [54 + sway * 0.4, 24 + bob],
          [-54 + sway * 0.4, 24 + bob],
        ],
        coat,
        INK,
        4.8,
      );
      spLine(ctx, 0, -40 + bob, 0, 20 + bob, ice, 4.4);
      spPx(ctx, -18, -28 + bob, 36, 6, coatMid);
    } else {
      spLine(ctx, -30, -24 + bob, 30, -24 + bob, ice, 4.2);
      spLine(ctx, -10, -54 + bob, -14, -24 + bob, ice, 3.6);
      spLine(ctx, 10, -54 + bob, 14, -24 + bob, ice, 3.6);
    }
  }

  // Slender arms: left relaxed, right holding slim glowing cigarette!
  spPoly(
    ctx,
    [
      [-38, -40 + bob],
      [-56, -18 + bob],
      [-52, 8 + bob],
      [-38, 6 + bob],
      [-42, -16 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [38, -40 + bob],
      [56, -24 + bob],
      [70, -32 + bob],
      [76, -22 + bob],
      [56, -10 + bob],
      [40, -20 + bob],
    ],
    skin,
    INK,
    4.2,
  );
  // Slim cyber cigarette + glowing ember tip
  spLine(ctx, 64, -28 + bob, 82, -36 + bob, '#f8fafc', 3.4);
  spPx(ctx, 80, -38 + bob, 5, 5, sh ? '#f472b6' : '#38bdf8');

  // Sculpted head + blunt razor-cut magenta/cyan bob + signature removable jaw mask!
  spEllipse(ctx, 0, -82 + bob, 30, 29, skin, INK, 4.8);
  spPoly(
    ctx,
    [
      [-36, -86 + bob],
      [-32, -118 + bob],
      [0, -124 + bob],
      [32, -118 + bob],
      [38, -84 + bob],
      [38, -56 + bob],
      [24, -54 + bob],
      [24, -84 + bob],
      [-24, -84 + bob],
      [-24, -54 + bob],
      [-38, -56 + bob],
    ],
    hair,
    INK,
    4.8,
  );
  spPx(ctx, -22, -110 + bob, 44, 7, hairHi);
  spPx(ctx, -34, -64 + bob, 10, 8, hairDark);
  spPx(ctx, 24, -64 + bob, 10, 8, hairDark);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -106 + bob],
        [36, -106 + bob],
        [38, -54 + bob],
        [-38, -54 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spPx(ctx, -26, -90 + bob, 52, 7, hairHi);
    spPx(ctx, -36, -60 + bob, 72, 6, hairDark);
  } else {
    // Cool hooded netrunner eyes
    spLine(ctx, -22, -82 + bob, -6, -81 + bob, INK, 4.6);
    spLine(ctx, 6, -81 + bob, 22, -82 + bob, INK, 4.6);
    spPx(ctx, -19, -79 + bob, 11, 8, '#f8fafc');
    spPx(ctx, 8, -79 + bob, 11, 8, '#f8fafc');
    spPx(ctx, -16, -78 + bob, 6, 6, ice);
    spPx(ctx, 11, -78 + bob, 6, 6, ice);
    spPx(ctx, -14, -76 + bob, 3, 3, INK);
    spPx(ctx, 13, -76 + bob, 3, 3, INK);

    if (!sh) {
      // Iconic angular metallic jaw cyber-mask with glowing cyan vents!
      spPoly(
        ctx,
        [
          [-26, -71 + bob],
          [26, -71 + bob],
          [20, -51 + bob],
          [0, -47 + bob],
          [-20, -51 + bob],
        ],
        maskCol,
        INK,
        4.2,
      );
      spPx(ctx, -16, -64 + bob, 32, 4, maskDark);
      spPx(ctx, -14, -63 + bob, 9, 2, ice);
      spPx(ctx, 5, -63 + bob, 9, 2, ice);
      spPx(ctx, -4, -56 + bob, 8, 4, maskDark);
    } else {
      // Shiny: cool sly smirk + jaw mask tucked playfully onto collar!
      spLine(ctx, -8, -61 + bob, 10, -64 + bob, '#db2777', 3.6);
      spVbox(ctx, -14, -50 + bob, 28, 8, maskCol, INK);
      spPx(ctx, -10, -47 + bob, 20, 3, ice);
    }
  }

  spFourPointStar(ctx, -88, -46 + bob, 6.5, '#ffffff');
  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH11: Record<string, BespokeSpriteDrawer> = {
  cp_boss_songbird: drawSongbird,
  cp_boss_rogue: drawRogue,
  cp_boss_kiwi: drawKiwi,
};

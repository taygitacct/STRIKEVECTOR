/**
 * Bespoke 4x Hero Sprites — Batch 21 (Set 11: Cyberpunk Heroines)
 * Dedicated playable themed heroes (NOT in BOSS_CATALOG / VECTORMON_DEX).
 * Registered in `src/game/vectormonHeroSprites.ts` so `vectormonSprites.test.ts`
 * keeps its strict zero-dead-keys invariant across all 324 catalog bosses.
 *
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   X: -136 .. +136  (center = 0)
 *   Y: -160 .. +104  (feet flush at y = +100 .. +104)
 *   Outlines: 4.0 - 5.6 px (#0d111b)
 *
 * - Lucy Kushinada (`cp_lucy`): Edgerunners S1 deep-dive netrunner — asymmetric
 *   white/pastel-rainbow bob, red geometric eyeliner, cropped off-the-shoulder
 *   white jacket w/ black hex paneling, dark purple/red netrunner unitard,
 *   white short-shorts, grey high stockings, chunky black/red knee boots, hip
 *   pouch, exposed spinal neural ports on back, and glowing red Monowire whip.
 *   Shiny: Moonlit Pastel Holo halter bikini & sheer white wrap sarong.
 *
 * - Female V / Valerie (`cp_v_female`): Cyberpunk 2077 promotional merc —
 *   vibrant crimson-red undercut, weathered tan/brown Samurai bomber jacket
 *   with glowing cyan LED collar, iconic red/white Samurai oni crest on back,
 *   dark inner crop, black biker pants w/ waist chain, heavy boots, and twin
 *   gleaming Mantis Blades. Shiny: Afterlife Sunset charcoal/crimson halter
 *   bikini w/ cyan LED piping & open cropped tan leather vest.
 *
 * - Talia Yang (`cp_talia`): Edgerunners S2 Maelstrom-linked cat-silhouette
 *   assassin — vibrant hot-pink hair w/ long sweeping cat-tail braid, natural
 *   human eyes (uniquely un-replaced), black stand-collar utility jacket w/
 *   crimson contrast piping, chrome forearm/leg augments, cargo track bottoms,
 *   dark cyber-athletic boots, and twin chrome Mantis Blades. Shiny: Chrome
 *   Alley Racer strapped black/hot-pink bikini w/ sheer dark mesh thigh wrap.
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
// 1. LUCY KUSHINADA (`cp_lucy`) — Cyberpunk: Edgerunners Deep-Dive Netrunner
// ---------------------------------------------------------------------------
export const drawLucyKushinada: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.6) * 3.0;
  const sway = Math.sin(t * 2.1) * 4.8;
  const wireWave = Math.sin(t * 4.0) * 9.0;

  const skin = '#fde6ea';
  const skinShade = spAdj(skin, 0.88);
  const skinHi = '#fff5f7';

  const hairWhite = '#f4f6ff';
  const hairShade = '#c7d2fe';
  const hairPink = '#f9a8d4';
  const hairBlue = '#93c5fd';
  const hairLav = '#c4b5fd';

  const suit = sh ? '#0f172a' : '#1e1b2e';
  const suitShade = '#0b0a14';
  const red = sh ? '#fb7185' : '#e11d48';
  const redBright = sh ? '#fda4af' : '#f43f5e';
  const cyan = '#38bdf8';
  const jacket = '#f8fafc';
  const jacketShade = '#cbd5e1';
  const sockGrey = '#94a3b8';
  const sockShade = '#64748b';
  const boot = '#18181b';
  const wireColor = sh ? '#38bdf8' : '#fb3b6e';
  const wireCore = sh ? '#e0f2fe' : '#ffe4e6';

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & cool ambient aura
  spGroundShadow(ctx, 72, 18, 101, wireColor);
  spGlowAura(ctx, 0, -10 + bob, 112, sh ? '#7dd3fc' : '#f472b6', 0.16);

  // 2. Back hair cascade (asymmetric bob — longer on left side)
  spPoly(
    ctx,
    [
      [-38, -96 + bob],
      [38, -96 + bob],
      [44 + sway * 0.5, -24 + bob],
      [26 + sway * 0.4, -14 + bob],
      [0, -22 + bob],
      [-28 + sway * 0.7, -4 + bob],
      [-52 + sway * 0.9, -12 + bob],
      [-46 + sway * 0.4, -64 + bob],
    ],
    hairWhite,
    INK,
    4.6,
  );
  // Pastel rainbow under-layers on back bob
  spPoly(
    ctx,
    [
      [-45 + sway * 0.6, -42 + bob],
      [-28 + sway * 0.7, -40 + bob],
      [-30 + sway * 0.75, -8 + bob],
      [-50 + sway * 0.85, -14 + bob],
    ],
    hairPink,
    INK,
    2.8,
  );
  spPoly(
    ctx,
    [
      [20 + sway * 0.3, -44 + bob],
      [38 + sway * 0.4, -46 + bob],
      [42 + sway * 0.5, -24 + bob],
      [24 + sway * 0.4, -18 + bob],
    ],
    hairBlue,
    INK,
    2.8,
  );
  spLine(ctx, -18, -86 + bob, -24 + sway * 0.5, -28 + bob, hairLav, 6.0);

  // 3. Monowire arc behind silhouette (left trailing filament)
  ctx.save();
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, 4 + bob);
  ctx.bezierCurveTo(-96, -24 + wireWave * 0.5, -118, 22 - wireWave * 0.6, -74, 58 + wireWave * 0.4);
  ctx.stroke();
  ctx.strokeStyle = wireCore;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // 4. Legs, stockings & knee boots (soles flush at y = 100)
  if (sh) {
    // Bare slender legs with slim cyber ankle cuffs & strappy white sandals
    spPoly(
      ctx,
      [[-29, 20 + bob * 0.4], [-9, 20 + bob * 0.4], [-13, 94], [-29, 94]],
      skinShade,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [[9, 20 + bob * 0.4], [29, 20 + bob * 0.4], [29, 94], [13, 94]],
      skin,
      INK,
      4.4,
    );
    // Strappy red-trimmed beach sandals
    spPoly(ctx, [[-34, 92], [-10, 92], [-8, 100], [-36, 100]], jacket, INK, 4.0);
    spPoly(ctx, [[10, 92], [34, 92], [36, 100], [8, 100]], jacket, INK, 4.0);
    spLine(ctx, -31, 90, -13, 90, red, 3.8);
    spLine(ctx, 13, 90, 31, 90, red, 3.8);
    // Cyber-ring ankle band
    spLine(ctx, -30, 81, -12, 81, cyan, 4.2);
    spLine(ctx, 12, 81, 30, 81, redBright, 4.2);
  } else {
    // Dark netrunner thighs + high grey stockings + black/red knee-high boots
    spPoly(
      ctx,
      [[-29, 20 + bob * 0.4], [-9, 20 + bob * 0.4], [-13, 94], [-29, 94]],
      sockShade,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [[9, 20 + bob * 0.4], [29, 20 + bob * 0.4], [29, 94], [13, 94]],
      sockGrey,
      INK,
      4.4,
    );
    // Upper netrunner thigh peeking above stockings
    spPoly(ctx, [[-30, 20 + bob * 0.4], [-9, 20 + bob * 0.4], [-10, 36 + bob * 0.3], [-29, 36 + bob * 0.3]], suitShade, INK, 3.4);
    spPoly(ctx, [[9, 20 + bob * 0.4], [30, 20 + bob * 0.4], [29, 36 + bob * 0.3], [10, 36 + bob * 0.3]], suit, INK, 3.4);
    // Knee-high black boots w/ crimson sole & strap trim (bottom y = 100)
    spPoly(ctx, [[-31, 56], [-11, 56], [-8, 100], [-36, 100]], boot, INK, 4.4);
    spPoly(ctx, [[11, 56], [31, 56], [36, 100], [8, 100]], boot, INK, 4.4);
    spLine(ctx, -35, 96, -9, 96, red, 4.4);
    spLine(ctx, 9, 96, 35, 96, red, 4.4);
    spLine(ctx, -30, 62, -12, 62, redBright, 3.8);
    spLine(ctx, 12, 62, 30, 62, redBright, 3.8);
  }

  // 5. Torso & Outfit
  if (sh) {
    // Moonlit Pastel Holo halter bikini + sheer wrap sarong
    // Midriff / waist
    spPoly(
      ctx,
      [
        [-24, -34 + bob],
        [24, -34 + bob],
        [19, 0 + bob * 0.7],
        [31, 22 + bob * 0.4],
        [-31, 22 + bob * 0.4],
        [-19, 0 + bob * 0.7],
      ],
      skin,
      INK,
      4.4,
    );
    spLine(ctx, -18, -2 + bob * 0.7, -14, -22 + bob, skinShade, 3.8);
    // Iridescent bikini bottoms
    spPoly(
      ctx,
      [
        [-31, 10 + bob * 0.5],
        [31, 10 + bob * 0.5],
        [14, 28 + bob * 0.3],
        [0, 32 + bob * 0.3],
        [-14, 28 + bob * 0.3],
      ],
      jacket,
      INK,
      4.2,
    );
    spLine(ctx, -31, 13 + bob * 0.5, 31, 13 + bob * 0.5, redBright, 3.8);
    // Halter bikini top (iridescent white/pink/cyan triangles)
    if (!isBack) {
      spPoly(ctx, [[-23, -18 + bob], [-3, -24 + bob], [-6, -6 + bob], [-22, -8 + bob]], jacket, INK, 4.0);
      spPoly(ctx, [[23, -18 + bob], [3, -24 + bob], [6, -6 + bob], [22, -8 + bob]], jacket, INK, 4.0);
      spLine(ctx, -19, -15 + bob, -7, -15 + bob, hairPink, 4.0);
      spLine(ctx, 7, -15 + bob, 19, -15 + bob, hairBlue, 4.0);
      spEllipse(ctx, 0, -14 + bob, 5, 5, redBright, INK, 3.0);
      // Halter neck straps
      spLine(ctx, -14, -23 + bob, -6, -39 + bob, red, 3.2);
      spLine(ctx, 14, -23 + bob, 6, -39 + bob, red, 3.2);
    } else {
      // Exposed back strap tie & red/white neural spinal ports
      spLine(ctx, -23, -15 + bob, 23, -15 + bob, red, 3.8);
      spPoly(ctx, [[-4, -15 + bob], [-16, -4 + bob], [-11, 2 + bob]], hairPink, INK, 2.8);
      spPoly(ctx, [[4, -15 + bob], [16, -4 + bob], [11, 2 + bob]], hairBlue, INK, 2.8);
      spVbox(ctx, -5, -36 + bob, 10, 26, suit, INK);
      spPx(ctx, -2, -31 + bob, 4, 4, redBright);
      spPx(ctx, -2, -23 + bob, 4, 4, '#f8fafc');
      spPx(ctx, -2, -15 + bob, 4, 4, cyan);
    }
    // Sheer translucent white wrap sarong knotted at right hip
    ctx.save();
    ctx.globalAlpha = 0.68;
    spPoly(
      ctx,
      [
        [-31, 14 + bob * 0.5],
        [32, 12 + bob * 0.5],
        [44 + sway * 0.5, 54 + bob * 0.2],
        [10 + sway * 0.3, 46 + bob * 0.2],
        [-28 + sway * 0.4, 58 + bob * 0.2],
      ],
      '#f1f5f9',
      INK,
      3.8,
    );
    ctx.restore();
    // Hip knot & cyber pouch clip
    spEllipse(ctx, 30, 14 + bob * 0.5, 7, 5, hairPink, INK, 3.2);
    spVbox(ctx, -38, 12 + bob * 0.4, 15, 16, boot, INK);
    spLine(ctx, -36, 17 + bob * 0.4, -25, 17 + bob * 0.4, redBright, 3.0);
  } else {
    // Dark netrunner unitard torso
    spPoly(
      ctx,
      [
        [-25, -34 + bob],
        [25, -34 + bob],
        [20, 4 + bob * 0.7],
        [30, 20 + bob * 0.5],
        [-30, 20 + bob * 0.5],
        [-20, 4 + bob * 0.7],
      ],
      suit,
      INK,
      4.5,
    );
    // Red cyber circuit trim lines
    spLine(ctx, -16, -24 + bob, -10, 6 + bob * 0.7, red, 3.4);
    spLine(ctx, 16, -24 + bob, 10, 6 + bob * 0.7, red, 3.4);
    if (!isBack) {
      // Exposed sternum cutout w/ glowing diamond netrunner clasp
      spPoly(ctx, [[-11, -34 + bob], [11, -34 + bob], [6, -14 + bob], [0, -8 + bob], [-6, -14 + bob]], skin, INK, 3.4);
      spLine(ctx, -11, -34 + bob, 11, -34 + bob, redBright, 3.8);
      spPoly(ctx, [[0, -25 + bob], [5, -19 + bob], [0, -13 + bob], [-5, -19 + bob]], redBright, INK, 2.6);
    } else {
      // Iconic exposed spinal neural ports & modular back lines
      spPoly(ctx, [[-10, -34 + bob], [10, -34 + bob], [8, 2 + bob * 0.7], [-8, 2 + bob * 0.7]], '#111827', INK, 3.6);
      for (let i = 0; i < 4; i++) {
        spVbox(ctx, -5, -30 + i * 8 + bob, 10, 5, i % 2 === 0 ? redBright : '#e2e8f0', INK);
      }
      spLine(ctx, -20, -22 + bob, -9, -12 + bob, red, 3.2);
      spLine(ctx, 20, -22 + bob, 9, -12 + bob, red, 3.2);
    }

    // White short-shorts over unitard
    spPoly(
      ctx,
      [
        [-31, 6 + bob * 0.5],
        [31, 6 + bob * 0.5],
        [34, 29 + bob * 0.3],
        [4, 29 + bob * 0.3],
        [0, 20 + bob * 0.4],
        [-4, 29 + bob * 0.3],
        [-34, 29 + bob * 0.3],
      ],
      jacket,
      INK,
      4.4,
    );
    spLine(ctx, -31, 10 + bob * 0.5, 31, 10 + bob * 0.5, boot, 4.0);
    // Small black hip pouch
    spVbox(ctx, -40, 8 + bob * 0.4, 15, 19, boot, INK);
    spLine(ctx, -38, 14 + bob * 0.4, -27, 14 + bob * 0.4, redBright, 3.0);

    // Cropped off-the-shoulder floating white jacket w/ black hex panels
    spPoly(
      ctx,
      [
        [-44, -28 + bob],
        [-18, -32 + bob],
        [-16, -2 + bob * 0.8],
        [-36, 0 + bob * 0.8],
        [-48, -10 + bob],
      ],
      jacket,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [
        [44, -28 + bob],
        [18, -32 + bob],
        [16, -2 + bob * 0.8],
        [36, 0 + bob * 0.8],
        [48, -10 + bob],
      ],
      jacket,
      INK,
      4.4,
    );
    // Back panel connects floating shoulders cleanly on back view
    if (isBack) {
      spPoly(
        ctx,
        [[-36, -32 + bob], [36, -32 + bob], [28, -8 + bob], [-28, -8 + bob]],
        jacketShade,
        INK,
        4.2,
      );
      spLine(ctx, -20, -24 + bob, 20, -24 + bob, boot, 3.8);
      spVbox(ctx, -6, -28 + bob, 12, 16, boot, INK);
      spPx(ctx, -2, -23 + bob, 4, 8, redBright);
    }
    // Black geometric hex accents on jacket shoulders
    spPoly(ctx, [[-40, -24 + bob], [-28, -26 + bob], [-26, -16 + bob], [-38, -14 + bob]], boot, INK, 2.8);
    spPoly(ctx, [[40, -24 + bob], [28, -26 + bob], [26, -16 + bob], [38, -14 + bob]], boot, INK, 2.8);
    spLine(ctx, -38, -4 + bob * 0.8, -20, -4 + bob * 0.8, red, 3.2);
    spLine(ctx, 20, -4 + bob * 0.8, 38, -4 + bob * 0.8, red, 3.2);
  }

  // 6. Slender Arms & Right-Wrist Glowing Monowire Whip
  spPoly(ctx, [[-34, -20 + bob], [-46, -14 + bob], [-48, 12 + bob * 0.7], [-36, 12 + bob * 0.7]], skinShade, INK, 4.0);
  spPoly(ctx, [[34, -20 + bob], [48, -10 + bob], [58, 10 + bob * 0.7], [44, 14 + bob * 0.7]], skin, INK, 4.0);
  // Forearm wrist interface cuff
  spVbox(ctx, 45, 5 + bob * 0.7, 13, 8, boot, INK);
  spPx(ctx, 48, 7 + bob * 0.7, 7, 4, wireColor);

  // Foreground sweeping Monowire filament
  ctx.save();
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(56, 10 + bob * 0.7);
  ctx.bezierCurveTo(106, -10 + wireWave * 0.4, 122, -56 - wireWave * 0.6, 86, -86 + wireWave * 0.4);
  ctx.stroke();
  ctx.strokeStyle = wireCore;
  ctx.lineWidth = 3.0;
  ctx.stroke();
  ctx.restore();

  // Subtle floating cyberdeck holo-card near left hand
  if (!isBack) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    spPoly(
      ctx,
      [[-86, -24 + bob * 1.1], [-58, -32 + bob * 1.1], [-54, -10 + bob * 1.1], [-82, -2 + bob * 1.1]],
      sh ? '#0284c7' : '#312e81',
      cyan,
      3.0,
    );
    spLine(ctx, -78, -20 + bob * 1.1, -60, -25 + bob * 1.1, '#e0f2fe', 2.8);
    spLine(ctx, -76, -12 + bob * 1.1, -62, -16 + bob * 1.1, redBright, 2.8);
    ctx.restore();
  }

  // 7. Neck & Head
  spVbox(ctx, -9, -46 + bob, 18, 16, skinShade, INK);
  spLine(ctx, -9, -37 + bob, 9, -37 + bob, red, 3.2);
  spEllipse(ctx, 0, -72 + bob, 32, 30, skin, INK, 4.6);
  spEllipse(ctx, -10, -82 + bob, 10, 6, skinHi, null);

  // 8. Front Face OR Back Hair Crown
  if (isBack) {
    // Sleek back crown with subtle pastel streaks
    spPoly(
      ctx,
      [
        [-36, -70 + bob],
        [-34, -102 + bob],
        [0, -112 + bob],
        [34, -102 + bob],
        [36, -70 + bob],
        [24, -46 + bob],
        [0, -52 + bob],
        [-28, -42 + bob],
      ],
      hairWhite,
      INK,
      4.4,
    );
    spLine(ctx, -18, -96 + bob, -14, -56 + bob, hairBlue, 5.2);
    spLine(ctx, 14, -96 + bob, 18, -56 + bob, hairPink, 5.2);
    spLine(ctx, -4, -102 + bob, 4, -58 + bob, hairLav, 4.6);
  } else {
    // Pastel purple anime eyes + sweeping red geometric eyeliner + red lips
    spEllipse(ctx, -14, -67 + bob, 9.2, 8.6, '#ffffff', INK, 3.2);
    spEllipse(ctx, 14, -67 + bob, 9.2, 8.6, '#ffffff', INK, 3.2);
    spEllipse(ctx, -14, -66 + bob, 6.2, 7.2, '#a78bfa', null);
    spEllipse(ctx, 14, -66 + bob, 6.2, 7.2, '#a78bfa', null);
    spEllipse(ctx, -14, -65 + bob, 3.2, 4.2, '#4c1d95', null);
    spEllipse(ctx, 14, -65 + bob, 3.2, 4.2, '#4c1d95', null);
    spPx(ctx, -18, -71 + bob, 5, 5, '#ffffff');
    spPx(ctx, 10, -71 + bob, 5, 5, '#ffffff');
    // Geometric red eyeliner wings
    spLine(ctx, -28, -73 + bob, -5, -73 + bob, INK, 4.8);
    spLine(ctx, 5, -73 + bob, 28, -73 + bob, INK, 4.8);
    spLine(ctx, -29, -71 + bob, -21, -67 + bob, redBright, 3.6);
    spLine(ctx, 29, -71 + bob, 21, -67 + bob, redBright, 3.6);
    spLine(ctx, -26, -63 + bob, -19, -63 + bob, red, 2.8);
    spLine(ctx, 19, -63 + bob, 26, -63 + bob, red, 2.8);
    // Bold red lips
    spEllipse(ctx, 0, -51 + bob, 6.2, 2.8, redBright, INK, 2.2);

    // Asymmetric white + pastel-rainbow bob crown & side bangs
    spPoly(
      ctx,
      [
        [-38, -68 + bob],
        [-36, -104 + bob],
        [0, -114 + bob],
        [36, -104 + bob],
        [38, -68 + bob],
        [30, -40 + bob],
        [24, -76 + bob],
        [8, -82 + bob],
        [-4, -78 + bob],
        [-22, -84 + bob],
        [-26, -24 + bob],
        [-38, -32 + bob],
      ],
      hairWhite,
      INK,
      4.4,
    );
    // Pastel rainbow streaks sweeping through crown & longer left lock
    spLine(ctx, -30, -78 + bob, -31, -34 + bob, hairPink, 5.2);
    spLine(ctx, -20, -96 + bob, -4, -99 + bob, hairBlue, 4.4);
    spLine(ctx, 6, -100 + bob, 24, -94 + bob, hairLav, 4.4);
    spLine(ctx, 28, -74 + bob, 28, -46 + bob, hairBlue, 4.0);
  }

  // 9. Accent monowire sparks
  spFourPointStar(ctx, 84, -84 + wireWave * 0.35, 9, wireCore);
  spFourPointStar(ctx, -76, 56 + wireWave * 0.3, 6.5, hairPink);

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. FEMALE V / VALERIE (`cp_v_female`) — Cyberpunk 2077 Samurai Merc
// ---------------------------------------------------------------------------
export const drawFemaleV: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.8) * 3.2;
  const sway = Math.sin(t * 2.3) * 3.8;
  const glint = 0.5 + 0.5 * Math.sin(t * 3.6);

  const skin = '#f6cfb0';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = '#ffe8d6';

  const hair = '#e11d48';
  const hairDark = '#881337';
  const hairHi = '#fb7185';
  const undercut = '#271722';

  const jacketBrown = '#7c5035';
  const jacketLight = '#a66d46';
  const jacketDark = '#4a2e1d';
  const ledCyan = '#22d3ee';
  const ledCore = '#cffafe';
  const pants = '#18181b';
  const pantsHi = '#334155';
  const steel = '#cbd5e1';
  const steelDark = '#64748b';
  const redSamurai = '#ef4444';

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & neon cyan-crimson Night City aura
  spGroundShadow(ctx, 74, 19, 101, sh ? ledCyan : redSamurai);
  spGlowAura(ctx, 0, -8 + bob, 114, sh ? '#22d3ee' : '#e11d48', 0.16);

  // 2. Legs & heavy Cyberpunk biker boots (soles flush at y = 100)
  if (sh) {
    // Bare athletic legs w/ holster thigh strap & cuffed crimson/charcoal boots
    spPoly(
      ctx,
      [[-31, 20 + bob * 0.4], [-9, 20 + bob * 0.4], [-13, 94], [-31, 94]],
      skinShade,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [[9, 20 + bob * 0.4], [31, 20 + bob * 0.4], [31, 94], [13, 94]],
      skin,
      INK,
      4.4,
    );
    // Thigh strap holster on right leg
    spLine(ctx, 10, 38 + bob * 0.2, 30, 38 + bob * 0.2, pants, 5.2);
    spVbox(ctx, 25, 34 + bob * 0.2, 9, 13, steelDark, INK);
    // Short charcoal ankle boots w/ cyan LED sole line (bottom y = 100)
    spPoly(ctx, [[-34, 72], [-11, 72], [-8, 100], [-38, 100]], pants, INK, 4.4);
    spPoly(ctx, [[11, 72], [34, 72], [38, 100], [8, 100]], pants, INK, 4.4);
    spLine(ctx, -37, 96, -9, 96, ledCyan, 4.0);
    spLine(ctx, 9, 96, 37, 96, ledCyan, 4.0);
    spLine(ctx, -33, 78, -12, 78, redSamurai, 3.6);
    spLine(ctx, 12, 78, 33, 78, redSamurai, 3.6);
  } else {
    // Tight black leather tactical pants + heavy boots
    spPoly(
      ctx,
      [[-31, 18 + bob * 0.4], [-8, 18 + bob * 0.4], [-12, 94], [-31, 94]],
      pants,
      INK,
      4.5,
    );
    spPoly(
      ctx,
      [[8, 18 + bob * 0.4], [31, 18 + bob * 0.4], [31, 94], [12, 94]],
      pants,
      INK,
      4.5,
    );
    spLine(ctx, -22, 32, -20, 62, pantsHi, 3.6);
    spLine(ctx, 22, 32, 20, 62, pantsHi, 3.6);
    // Knee seam armor pads
    spVbox(ctx, -28, 52, 16, 11, pantsHi, INK);
    spVbox(ctx, 12, 52, 16, 11, pantsHi, INK);
    // Heavy combat boots (bottom y = 100)
    spPoly(ctx, [[-34, 74], [-10, 74], [-7, 100], [-38, 100]], '#0f172a', INK, 4.6);
    spPoly(ctx, [[10, 74], [34, 74], [38, 100], [7, 100]], '#0f172a', INK, 4.6);
    spLine(ctx, -36, 95, -8, 95, ledCyan, 3.8);
    spLine(ctx, 8, 95, 36, 95, ledCyan, 3.8);
    spLine(ctx, -33, 81, -11, 81, redSamurai, 3.4);
    spLine(ctx, 11, 81, 33, 81, redSamurai, 3.4);
  }

  // 3. Forearm Mantis Blades (gleaming metallic edge behind arms/shoulders)
  spPoly(
    ctx,
    [
      [-52, 6 + bob * 0.7],
      [-92, -16 + bob * 0.5],
      [-114, -6 + bob * 0.4],
      [-74, 18 + bob * 0.6],
    ],
    steel,
    INK,
    4.2,
  );
  spLine(ctx, -92, -14 + bob * 0.5, -110, -6 + bob * 0.4, ledCyan, 3.6);
  spPoly(
    ctx,
    [
      [52, 6 + bob * 0.7],
      [92, -16 + bob * 0.5],
      [114, -6 + bob * 0.4],
      [74, 18 + bob * 0.6],
    ],
    steel,
    INK,
    4.2,
  );
  spLine(ctx, 92, -14 + bob * 0.5, 110, -6 + bob * 0.4, ledCyan, 3.6);

  // 4. Torso & Samurai Bomber Jacket / Shiny Afterlife Sunset Bikini
  if (sh) {
    // Athletic midriff & torso
    spPoly(
      ctx,
      [
        [-27, -34 + bob],
        [27, -34 + bob],
        [20, 0 + bob * 0.7],
        [33, 22 + bob * 0.4],
        [-33, 22 + bob * 0.4],
        [-20, 0 + bob * 0.7],
      ],
      skin,
      INK,
      4.4,
    );
    // Charcoal & crimson sporty bikini bottoms w/ cyan piping + waist chain
    spPoly(
      ctx,
      [
        [-33, 10 + bob * 0.5],
        [33, 10 + bob * 0.5],
        [15, 29 + bob * 0.3],
        [0, 32 + bob * 0.3],
        [-15, 29 + bob * 0.3],
      ],
      pants,
      INK,
      4.4,
    );
    spLine(ctx, -32, 13 + bob * 0.5, 32, 13 + bob * 0.5, ledCyan, 3.8);
    // Silver waist chain draped on hip
    spLine(ctx, -30, 17 + bob * 0.5, -2, 24 + bob * 0.4, steel, 3.0);
    // Bikini top
    if (!isBack) {
      spPoly(ctx, [[-25, -20 + bob], [-3, -24 + bob], [-6, -5 + bob], [-24, -7 + bob]], pants, INK, 4.2);
      spPoly(ctx, [[25, -20 + bob], [3, -24 + bob], [6, -5 + bob], [24, -7 + bob]], pants, INK, 4.2);
      spLine(ctx, -23, -21 + bob, -4, -23 + bob, redSamurai, 3.8);
      spLine(ctx, 4, -23 + bob, 23, -21 + bob, redSamurai, 3.8);
      spLine(ctx, -23, -7 + bob, -5, -6 + bob, ledCyan, 3.2);
      spLine(ctx, 5, -6 + bob, 23, -7 + bob, ledCyan, 3.2);
      spLine(ctx, -16, -24 + bob, -6, -40 + bob, redSamurai, 3.4);
      spLine(ctx, 16, -24 + bob, 6, -40 + bob, redSamurai, 3.4);
    } else {
      spLine(ctx, -26, -14 + bob, 26, -14 + bob, redSamurai, 4.4);
      spVbox(ctx, -5, -18 + bob, 10, 8, ledCyan, INK);
    }
    // Cropped open tan leather Samurai vest / shrug with cyan collar LED
    if (isBack) {
      spPoly(
        ctx,
        [[-40, -34 + bob], [40, -34 + bob], [32, -8 + bob], [-32, -8 + bob]],
        jacketBrown,
        INK,
        4.4,
      );
      // Mini Samurai oni emblem on vest back
      spEllipse(ctx, 0, -21 + bob, 10, 9, redSamurai, INK, 2.8);
      spLine(ctx, -6, -26 + bob, -2, -20 + bob, '#f8fafc', 2.6);
      spLine(ctx, 6, -26 + bob, 2, -20 + bob, '#f8fafc', 2.6);
    } else {
      spPoly(ctx, [[-40, -34 + bob], [-20, -34 + bob], [-16, -4 + bob], [-38, -2 + bob]], jacketBrown, INK, 4.4);
      spPoly(ctx, [[40, -34 + bob], [20, -34 + bob], [16, -4 + bob], [38, -2 + bob]], jacketBrown, INK, 4.4);
    }
    // Glowing cyan collar rim
    spPoly(
      ctx,
      [[-28, -32 + bob], [-34, -50 + bob], [34, -50 + bob], [28, -32 + bob]],
      jacketDark,
      INK,
      4.2,
    );
    spLine(ctx, -29, -46 + bob, 29, -46 + bob, ledCyan, 4.6);
  } else {
    // Signature tan/brown weathered Samurai bomber jacket w/ high glowing cyan collar
    // Inner dark crop shirt
    spPoly(
      ctx,
      [[-20, -32 + bob], [20, -32 + bob], [18, 12 + bob * 0.6], [-18, 12 + bob * 0.6]],
      pants,
      INK,
      4.0,
    );
    // Bomber jacket body
    spPoly(
      ctx,
      [
        [-42, -34 + bob],
        [42, -34 + bob],
        [36, 12 + bob * 0.6],
        [20, 12 + bob * 0.6],
        [18, -10 + bob],
        [-18, -10 + bob],
        [-20, 12 + bob * 0.6],
        [-36, 12 + bob * 0.6],
      ],
      isBack ? jacketBrown : jacketBrown,
      INK,
      4.8,
    );
    if (isBack) {
      // Fill full jacket back & paint iconic oversized red/white Samurai oni logo!
      spPoly(
        ctx,
        [[-36, -32 + bob], [36, -32 + bob], [32, 12 + bob * 0.6], [-32, 12 + bob * 0.6]],
        jacketBrown,
        INK,
        4.4,
      );
      spLine(ctx, -30, 8 + bob * 0.6, 30, 8 + bob * 0.6, jacketDark, 4.4);
      // Iconic Samurai demon mask emblem
      spPoly(
        ctx,
        [
          [0, -28 + bob],
          [19, -22 + bob],
          [16, -2 + bob],
          [0, 4 + bob],
          [-16, -2 + bob],
          [-19, -22 + bob],
        ],
        redSamurai,
        INK,
        3.4,
      );
      // Horns & fierce white eyes/grin
      spPoly(ctx, [[-12, -23 + bob], [-19, -32 + bob], [-6, -26 + bob]], '#f8fafc', INK, 2.4);
      spPoly(ctx, [[12, -23 + bob], [19, -32 + bob], [6, -26 + bob]], '#f8fafc', INK, 2.4);
      spLine(ctx, -10, -14 + bob, -3, -11 + bob, '#f8fafc', 3.4);
      spLine(ctx, 10, -14 + bob, 3, -11 + bob, '#f8fafc', 3.4);
      spLine(ctx, -8, -4 + bob, 8, -4 + bob, '#f8fafc', 3.2);
    } else {
      // Front leather jacket panels & metallic buckle trim
      spLine(ctx, -28, -28 + bob, -24, 8 + bob * 0.6, jacketLight, 4.0);
      spLine(ctx, 28, -28 + bob, 24, 8 + bob * 0.6, jacketLight, 4.0);
      spVbox(ctx, -33, -16 + bob, 11, 8, jacketDark, INK);
      spVbox(ctx, 22, -16 + bob, 11, 8, jacketDark, INK);
      spLine(ctx, -16, -26 + bob, 16, -26 + bob, redSamurai, 3.6);
      spPx(ctx, -4, -18 + bob, 8, 8, ledCyan);
    }
    // Iconic high standing bomber collar with glowing cyan LED interior
    spPoly(
      ctx,
      [[-30, -32 + bob], [-36, -54 + bob], [36, -54 + bob], [30, -32 + bob]],
      jacketDark,
      INK,
      4.6,
    );
    spLine(ctx, -30, -48 + bob, 30, -48 + bob, ledCyan, 5.6);
    spLine(ctx, -26, -48 + bob, 26, -48 + bob, ledCore, 2.4);
    // Belt & silver waist chain on biker pants
    spLine(ctx, -31, 14 + bob * 0.5, 31, 14 + bob * 0.5, jacketDark, 6.4);
    spVbox(ctx, -7, 10 + bob * 0.5, 14, 9, steel, INK);
    spLine(ctx, -28, 19 + bob * 0.4, -4, 27 + bob * 0.3, steel, 3.0);
  }

  // 5. Arms (sleek cuffed sleeves or bare shiny arms + Mantis Blade wrist mounts)
  spPoly(
    ctx,
    [[-37, -26 + bob], [-51, -12 + bob], [-57, 10 + bob * 0.7], [-43, 12 + bob * 0.7]],
    sh ? skinShade : jacketDark,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [[37, -26 + bob], [51, -12 + bob], [57, 10 + bob * 0.7], [43, 12 + bob * 0.7]],
    sh ? skin : jacketBrown,
    INK,
    4.2,
  );
  spVbox(ctx, -58, 3 + bob * 0.7, 14, 10, steelDark, INK);
  spVbox(ctx, 44, 3 + bob * 0.7, 14, 10, steelDark, INK);
  spPx(ctx, -54, 6 + bob * 0.7, 6, 4, ledCyan);
  spPx(ctx, 48, 6 + bob * 0.7, 6, 4, ledCyan);

  // 6. Neck & Head
  spVbox(ctx, -9, -48 + bob, 18, 16, skinShade, INK);
  spEllipse(ctx, 0, -74 + bob, 31, 30, skin, INK, 4.6);
  spEllipse(ctx, -9, -84 + bob, 10, 6, skinHi, null);

  // 7. Signature Crimson-Red Undercut Hair + Sharp Merc Face / Back Nape
  if (isBack) {
    // Shaved dark undercut nape
    spPoly(
      ctx,
      [[-28, -56 + bob], [28, -56 + bob], [22, -40 + bob], [-22, -40 + bob]],
      undercut,
      INK,
      4.0,
    );
    // Textured crimson swept back top
    spPoly(
      ctx,
      [
        [-34, -68 + bob],
        [-36, -98 + bob],
        [-10, -116 + bob],
        [20, -114 + bob],
        [38, -94 + bob],
        [34, -66 + bob],
        [10, -56 + bob],
        [-18, -56 + bob],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -18, -104 + bob, -10, -64 + bob, hairHi, 4.6);
    spLine(ctx, 8, -104 + bob, 14, -66 + bob, hairDark, 4.4);
  } else {
    // Shaved right side undercut patch
    spPoly(ctx, [[22, -88 + bob], [33, -84 + bob], [31, -60 + bob], [21, -62 + bob]], undercut, INK, 3.2);
    // Fierce cyan-hazel eyes, sharp brow, subtle cheek cyberware seam
    spEllipse(ctx, -14, -69 + bob, 9.0, 7.6, '#ffffff', INK, 3.2);
    spEllipse(ctx, 13, -69 + bob, 9.0, 7.6, '#ffffff', INK, 3.2);
    spEllipse(ctx, -14, -68 + bob, 5.8, 6.2, ledCyan, null);
    spEllipse(ctx, 13, -68 + bob, 5.8, 6.2, ledCyan, null);
    spEllipse(ctx, -14, -68 + bob, 2.8, 3.4, '#0f172a', null);
    spEllipse(ctx, 13, -68 + bob, 2.8, 3.4, '#0f172a', null);
    spPx(ctx, -18, -72 + bob, 4.5, 4.5, '#ffffff');
    spPx(ctx, 9, -72 + bob, 4.5, 4.5, '#ffffff');
    spLine(ctx, -26, -78 + bob, -6, -75 + bob, INK, 5.0);
    spLine(ctx, 5, -75 + bob, 25, -79 + bob, INK, 5.0);
    // Subtle cheek cyberware line
    spLine(ctx, -24, -61 + bob, -15, -57 + bob, steelDark, 2.6);
    spLine(ctx, 22, -61 + bob, 14, -57 + bob, steelDark, 2.6);
    // Confident merc smirk
    spLine(ctx, -6, -54 + bob, 7, -56 + bob, '#7f1d1d', 3.4);

    // Swept crimson-red undercut top crest (taller volume leaning left-right)
    spPoly(
      ctx,
      [
        [-36, -64 + bob],
        [-38, -96 + bob],
        [-14, -118 + bob],
        [18, -116 + bob],
        [36, -98 + bob],
        [24, -84 + bob],
        [2, -88 + bob],
        [-14, -76 + bob],
        [-24, -86 + bob + sway * 0.2],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -20, -104 + bob, 4, -108 + bob, hairHi, 4.8);
    spLine(ctx, -6, -96 + bob, 18, -96 + bob, hairDark, 3.8);
  }

  // 8. Mantis blade glint spark
  spFourPointStar(ctx, 108, -7 + bob * 0.4, 7 + glint * 3, ledCore);
  spFourPointStar(ctx, -108, -7 + bob * 0.4, 6 + (1 - glint) * 2.5, ledCyan);

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. TALIA YANG (`cp_talia`) — Edgerunners S2 Cat-Silhouette Maelstrom Blade
// ---------------------------------------------------------------------------
export const drawTaliaYang: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 3.0) * 3.2;
  const tailSway = Math.sin(t * 2.4) * 9.5;

  const skin = '#f9d6be';
  const skinShade = spAdj(skin, 0.85);
  const skinHi = '#fff0e6';

  const hairPink = '#ec4899';
  const hairHot = '#f472b6';
  const hairDark = '#9d174d';

  const black = '#12131c';
  const charcoal = '#272938';
  const crimson = '#e11d48';
  const chrome = '#cbd5e1';
  const chromeDark = '#475569';
  const eyeAmber = '#10b981';

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & electric rose/chrome aura
  spGroundShadow(ctx, 74, 18, 101, sh ? hairHot : crimson);
  spGlowAura(ctx, 0, -6 + bob, 114, sh ? '#f472b6' : '#e11d48', 0.16);

  // 2. Signature Long Pink Cat-Tail Braid sweeping behind silhouette
  const drawBraid = (xOffset: number, yShift: number) => {
    const segs = [
      [xOffset, -54 + bob + yShift, 15],
      [xOffset + (isBack ? 4 : 18) + tailSway * 0.25, -26 + bob + yShift, 14],
      [xOffset + (isBack ? 10 : 38) + tailSway * 0.5, 4 + bob + yShift, 13],
      [xOffset + (isBack ? 18 : 56) + tailSway * 0.78, 34 + bob * 0.6 + yShift, 12],
      [xOffset + (isBack ? 28 : 72) + tailSway, 62 + bob * 0.3 + yShift, 10],
    ];
    for (let i = 0; i < segs.length; i++) {
      const [sx, sy, sr] = segs[i]!;
      spEllipse(ctx, sx, sy, sr, sr * 1.15, i % 2 === 0 ? hairPink : hairHot, INK, 4.0);
      if (i === segs.length - 1) {
        // Pointed cat-tail tip with crimson tie band
        spPoly(
          ctx,
          [[sx - 6, sy + 6], [sx + 6, sy + 6], [sx + 10 + tailSway * 0.2, sy + 24]],
          hairPink,
          INK,
          3.6,
        );
        spLine(ctx, sx - 7, sy + 7, sx + 7, sy + 7, crimson, 4.0);
      }
    }
  };
  if (!isBack) {
    drawBraid(26, 0);
  }

  // 3. Heavy Maelstrom Chrome-Augmented Forearm Blades
  spPoly(
    ctx,
    [
      [-50, 8 + bob * 0.7],
      [-90, -14 + bob * 0.5],
      [-110, -2 + bob * 0.4],
      [-70, 20 + bob * 0.6],
    ],
    chrome,
    INK,
    4.2,
  );
  spLine(ctx, -84, -10 + bob * 0.5, -106, -2 + bob * 0.4, crimson, 3.6);
  spPoly(
    ctx,
    [
      [50, 8 + bob * 0.7],
      [90, -14 + bob * 0.5],
      [110, -2 + bob * 0.4],
      [70, 20 + bob * 0.6],
    ],
    chrome,
    INK,
    4.2,
  );
  spLine(ctx, 84, -10 + bob * 0.5, 106, -2 + bob * 0.4, crimson, 3.6);

  // 4. Legs — Chrome-plated cargo/track bottoms OR Shiny mesh thigh wrap
  if (sh) {
    spPoly(
      ctx,
      [[-30, 18 + bob * 0.4], [-9, 18 + bob * 0.4], [-13, 94], [-30, 94]],
      skinShade,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [[9, 18 + bob * 0.4], [30, 18 + bob * 0.4], [30, 94], [13, 94]],
      skin,
      INK,
      4.4,
    );
    // Chrome lower shin cyber-plates (signature heavily chromed frame)
    spPoly(ctx, [[-31, 62], [-12, 62], [-10, 94], [-32, 94]], chromeDark, INK, 4.2);
    spPoly(ctx, [[12, 62], [31, 62], [32, 94], [10, 94]], chrome, INK, 4.2);
    spLine(ctx, -29, 76, -13, 76, crimson, 3.4);
    spLine(ctx, 13, 76, 29, 76, crimson, 3.4);
    // Sheer dark mesh thigh wrap
    ctx.save();
    ctx.globalAlpha = 0.58;
    spPoly(ctx, [[-31, 20 + bob * 0.4], [31, 20 + bob * 0.4], [33, 48 + bob * 0.2], [-33, 48 + bob * 0.2]], black, INK, 3.4);
    ctx.restore();
    // Dark cyber-athletic boots (bottom y = 100)
    spPoly(ctx, [[-34, 86], [-10, 86], [-8, 100], [-37, 100]], black, INK, 4.4);
    spPoly(ctx, [[10, 86], [34, 86], [37, 100], [8, 100]], black, INK, 4.4);
    spLine(ctx, -35, 96, -9, 96, hairHot, 3.8);
    spLine(ctx, 9, 96, 35, 96, hairHot, 3.8);
  } else {
    // Sleek wide-taper black cargo/track pants w/ chrome knees & ankle straps
    spPoly(
      ctx,
      [[-32, 16 + bob * 0.4], [-7, 16 + bob * 0.4], [-11, 90], [-33, 90]],
      black,
      INK,
      4.6,
    );
    spPoly(
      ctx,
      [[7, 16 + bob * 0.4], [32, 16 + bob * 0.4], [33, 90], [11, 90]],
      black,
      INK,
      4.6,
    );
    spLine(ctx, -28, 28, -28, 72, crimson, 3.6);
    spLine(ctx, 28, 28, 28, 72, crimson, 3.6);
    // Chrome knee pistons
    spVbox(ctx, -28, 48, 16, 12, chrome, INK);
    spVbox(ctx, 12, 48, 16, 12, chrome, INK);
    spLine(ctx, -33, 82, -11, 82, chromeDark, 4.6);
    spLine(ctx, 11, 82, 33, 82, chromeDark, 4.6);
    // Cyber-athletic boots (bottom y = 100)
    spPoly(ctx, [[-35, 86], [-9, 86], [-7, 100], [-38, 100]], charcoal, INK, 4.6);
    spPoly(ctx, [[9, 86], [35, 86], [38, 100], [7, 100]], charcoal, INK, 4.6);
    spLine(ctx, -36, 96, -8, 96, crimson, 4.0);
    spLine(ctx, 8, 96, 36, 96, crimson, 4.0);
  }

  // 5. Torso & Outfit
  if (sh) {
    // Shiny Chrome Alley Racer strapped black/hot-pink bikini
    spPoly(
      ctx,
      [
        [-25, -34 + bob],
        [25, -34 + bob],
        [19, 0 + bob * 0.7],
        [31, 22 + bob * 0.4],
        [-31, 22 + bob * 0.4],
        [-19, 0 + bob * 0.7],
      ],
      skin,
      INK,
      4.4,
    );
    // Black & hot-pink strapped bikini bottom w/ silver buckles
    spPoly(
      ctx,
      [
        [-32, 10 + bob * 0.5],
        [32, 10 + bob * 0.5],
        [14, 28 + bob * 0.3],
        [0, 31 + bob * 0.3],
        [-14, 28 + bob * 0.3],
      ],
      black,
      INK,
      4.4,
    );
    spLine(ctx, -31, 13 + bob * 0.5, 31, 13 + bob * 0.5, hairHot, 3.8);
    spVbox(ctx, -29, 9 + bob * 0.5, 7, 8, chrome, INK);
    spVbox(ctx, 22, 9 + bob * 0.5, 7, 8, chrome, INK);
    // Racer halter top
    if (!isBack) {
      spPoly(ctx, [[-23, -22 + bob], [23, -22 + bob], [19, -5 + bob], [-19, -5 + bob]], black, INK, 4.2);
      spLine(ctx, -22, -20 + bob, 22, -20 + bob, hairHot, 3.8);
      spLine(ctx, -18, -7 + bob, 18, -7 + bob, crimson, 3.4);
      spLine(ctx, -12, -23 + bob, -6, -39 + bob, hairHot, 3.4);
      spLine(ctx, 12, -23 + bob, 6, -39 + bob, hairHot, 3.4);
    } else {
      spLine(ctx, -23, -15 + bob, 23, -15 + bob, hairHot, 4.2);
      // Exposed Maelstrom spine chrome bar
      spVbox(ctx, -6, -34 + bob, 12, 30, chromeDark, INK);
      spPx(ctx, -2, -29 + bob, 4, 4, crimson);
      spPx(ctx, -2, -21 + bob, 4, 4, crimson);
      spPx(ctx, -2, -13 + bob, 4, 4, crimson);
    }
  } else {
    // Sleek black stand-collar utility/biker jacket w/ crimson contrast panels
    spPoly(
      ctx,
      [
        [-38, -32 + bob],
        [38, -32 + bob],
        [32, 16 + bob * 0.5],
        [-32, 16 + bob * 0.5],
      ],
      black,
      INK,
      4.8,
    );
    spPoly(
      ctx,
      [[-22, -32 + bob], [22, -32 + bob], [16, 12 + bob * 0.6], [-16, 12 + bob * 0.6]],
      charcoal,
      INK,
      3.8,
    );
    if (!isBack) {
      // Diagonal biker zipper & red chest piping
      spLine(ctx, -6, -32 + bob, 4, 14 + bob * 0.6, chrome, 3.8);
      spLine(ctx, -28, -24 + bob, -18, 6 + bob * 0.6, crimson, 4.0);
      spLine(ctx, 28, -24 + bob, 18, 6 + bob * 0.6, crimson, 4.0);
    } else {
      // Maelstrom chrome spinal armor rig & shoulder plates
      spPoly(ctx, [[-12, -32 + bob], [12, -32 + bob], [8, 12 + bob * 0.6], [-8, 12 + bob * 0.6]], chromeDark, INK, 3.8);
      for (let i = 0; i < 4; i++) {
        spPx(ctx, -3, -27 + i * 9 + bob, 6, 5, i % 2 === 0 ? crimson : chrome);
      }
      spLine(ctx, -30, -24 + bob, -12, -16 + bob, crimson, 3.8);
      spLine(ctx, 30, -24 + bob, 12, -16 + bob, crimson, 3.8);
    }
    // Stand collar
    spPoly(
      ctx,
      [[-22, -32 + bob], [-26, -48 + bob], [26, -48 + bob], [22, -32 + bob]],
      black,
      INK,
      4.4,
    );
    spLine(ctx, -22, -44 + bob, 22, -44 + bob, crimson, 3.8);
    // Utility belt
    spLine(ctx, -32, 14 + bob * 0.5, 32, 14 + bob * 0.5, chromeDark, 5.4);
    spVbox(ctx, -7, 10 + bob * 0.5, 14, 9, chrome, INK);
  }

  // 6. Chrome-Augmented Arms
  spPoly(
    ctx,
    [[-36, -24 + bob], [-49, -10 + bob], [-54, 12 + bob * 0.7], [-41, 14 + bob * 0.7]],
    sh ? chrome : black,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [[36, -24 + bob], [49, -10 + bob], [54, 12 + bob * 0.7], [41, 14 + bob * 0.7]],
    sh ? chrome : black,
    INK,
    4.2,
  );
  spVbox(ctx, -56, 4 + bob * 0.7, 14, 10, chrome, INK);
  spVbox(ctx, 42, 4 + bob * 0.7, 14, 10, chrome, INK);
  spPx(ctx, -52, 7 + bob * 0.7, 6, 4, crimson);
  spPx(ctx, 46, 7 + bob * 0.7, 6, 4, crimson);

  // 7. Neck & Head
  spVbox(ctx, -8, -46 + bob, 16, 15, skinShade, INK);
  spEllipse(ctx, 0, -72 + bob, 31, 29, skin, INK, 4.6);
  spEllipse(ctx, -9, -82 + bob, 9, 5, skinHi, null);

  // 8. Front Face (natural human eyes!) OR Back View (cat-tail braid front layer!)
  if (isBack) {
    spPoly(
      ctx,
      [
        [-34, -68 + bob],
        [-34, -102 + bob],
        [0, -114 + bob],
        [34, -102 + bob],
        [34, -68 + bob],
        [24, -46 + bob],
        [0, -52 + bob],
        [-24, -46 + bob],
      ],
      hairPink,
      INK,
      4.6,
    );
    spLine(ctx, -18, -98 + bob, -4, -104 + bob, hairHot, 4.6);
    // Draw iconic long pink cat-tail braid prominently down the back
    drawBraid(0, 6);
  } else {
    // Expressive natural human eyes (uniquely un-replaced despite Maelstrom links!)
    spEllipse(ctx, -14, -67 + bob, 9.2, 8.6, '#ffffff', INK, 3.2);
    spEllipse(ctx, 14, -67 + bob, 9.2, 8.6, '#ffffff', INK, 3.2);
    spEllipse(ctx, -14, -66 + bob, 5.8, 6.8, sh ? crimson : eyeAmber, null);
    spEllipse(ctx, 14, -66 + bob, 5.8, 6.8, sh ? crimson : eyeAmber, null);
    spEllipse(ctx, -14, -65 + bob, 3.0, 3.8, '#0f172a', null);
    spEllipse(ctx, 14, -65 + bob, 3.0, 3.8, '#0f172a', null);
    spPx(ctx, -18, -71 + bob, 4.5, 4.5, '#ffffff');
    spPx(ctx, 10, -71 + bob, 4.5, 4.5, '#ffffff');
    // Sharp cat-like winged liner
    spLine(ctx, -27, -74 + bob, -6, -73 + bob, INK, 5.0);
    spLine(ctx, 6, -73 + bob, 27, -74 + bob, INK, 5.0);
    // Subtle cheek cyberware seam
    spLine(ctx, -23, -59 + bob, -15, -56 + bob, chromeDark, 2.4);
    spLine(ctx, 23, -59 + bob, 15, -56 + bob, chromeDark, 2.4);
    // Small confident grin
    spLine(ctx, -6, -52 + bob, 6, -53 + bob, '#9f3a3a', 3.4);

    // 90s anime pink crown + feline pointed side tufts evoking a cat silhouette
    spPoly(
      ctx,
      [
        [-38, -66 + bob],
        [-40, -104 + bob],
        [-28, -122 + bob],
        [-14, -106 + bob],
        [0, -112 + bob],
        [14, -106 + bob],
        [28, -122 + bob],
        [40, -104 + bob],
        [38, -66 + bob],
        [24, -84 + bob],
        [8, -80 + bob],
        [0, -88 + bob],
        [-10, -80 + bob],
        [-24, -84 + bob],
      ],
      hairPink,
      INK,
      4.6,
    );
    spLine(ctx, -26, -108 + bob, -18, -94 + bob, hairHot, 4.4);
    spLine(ctx, 26, -108 + bob, 18, -94 + bob, hairHot, 4.4);
    spLine(ctx, -10, -96 + bob, 12, -96 + bob, spMix(hairDark, hairPink, 0.35), 3.6);
  }

  // 9. Accent blade sparks
  spFourPointStar(ctx, 102, -4 + bob * 0.4, 7.5, crimson);
  spFourPointStar(ctx, -98, -6 + bob * 0.4, 6.0, hairHot);

  ctx.restore();
};

export const BESPOKE_HERO_SPRITES_BATCH21: Record<string, BespokeSpriteDrawer> = {
  cp_lucy: drawLucyKushinada,
  cp_v_female: drawFemaleV,
  cp_talia: drawTaliaYang,
};

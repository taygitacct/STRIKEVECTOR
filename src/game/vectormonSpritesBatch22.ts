/**
 * Bespoke 4x Hero Sprites — Batch 22 (Set 12: Arcane Piltover & Zaun)
 * Dedicated playable themed heroes (NOT in BOSS_CATALOG / VECTORMON_DEX).
 * Registered in `src/game/vectormonHeroSprites.ts` so `vectormonSprites.test.ts`
 * keeps its strict zero-dead-keys invariant across all 324 catalog bosses.
 *
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   X: -136 .. +136  (center = 0)
 *   Y: -160 .. +104  (feet flush at y = +100 .. +104)
 *   Outlines: 4.0 - 5.6 px (#0d111b)
 *
 * - Vi (`arc_vi`): Arcane Enforcer / Piltover Brawler — bold hot-pink undercut
 *   swept across brow, sharp blue-grey eyes, crisp "VI" cheek tattoo, cropped
 *   crimson biker jacket w/ Piltover brass clasps & dark wrapped tank, strapped
 *   cargo trousers, heavy combat boots, and massive twin pneumatic Atlas Gauntlets
 *   with glowing cyan Hextech cores & brass pressure valves. Shiny: Zaun Beachside
 *   Brawler hot-pink/crimson cross-strap halter bikini, frayed slate beach shorts,
 *   & rose-gold/aqua summer Hextech gauntlets.
 *
 * - Caitlyn Kiramman (`arc_caitlyn`): Arcane Piltover Sheriff Commander — deep
 *   midnight-navy hair in a high disciplined ponytail, crisp sapphire eyes,
 *   structured navy/gold double-breasted uniform with asymmetric gilded shoulder
 *   pauldron, white cravat collar, crimson throat ribbon, brown leather bandolier,
 *   buckled Enforcer boots, and her massive Hextech Sniper Railgun w/ glowing
 *   cyan chamber & brass optic scope. Shiny: Progress Day Poolside navy/gold
 *   halter bikini w/ crimson bow choker, sheer navy-gold sarong wrap, sunglasses
 *   perched on her crown, & pearl-white/gold summer railgun.
 *
 * - Mel Medarda (`arc_mel`): Arcane Golden Arcana Councilor — rich deep-ebony
 *   skin adorned w/ luminous golden facial freckles, brow chevrons, & runic arm
 *   markings, sculptural black curly twists w/ gold hairline cuffs & beads,
 *   amber-gold eyes, iconic ivory-and-gold petal-sleeve Councilor gown w/ gilded
 *   architectural shoulder armor & flowing gold-trimmed skirt, and orbiting
 *   golden solar barrier hexagons. Shiny: Golden Arcana Resort radiant-gold &
 *   ivory halter bikini w/ Medarda medallion, sheer ivory-gold waist drape, &
 *   sun-disc aura.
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
// 1. VI (`arc_vi`) — Arcane · Twin Atlas Gauntlets
// ---------------------------------------------------------------------------
export const drawArcaneVi: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.9) * 3.0;
  const fistBob = Math.sin(t * 3.4) * 4.2;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);

  const skin = sh ? '#f2c6a6' : '#f4cfb4';
  const skinShade = spAdj(skin, 0.84);
  const skinHi = spMix(skin, '#ffffff', 0.2);

  const hairPink = sh ? '#fb7185' : '#ec4899';
  const hairShade = spAdj(hairPink, 0.72);
  const hairBuzz = sh ? '#4c1d3d' : '#31152b';
  const hairHi = spMix(hairPink, '#fde68a', 0.34);

  const jacket = sh ? '#881337' : '#991b1b';
  const jacketDark = spAdj(jacket, 0.72);
  const jacketHi = spMix(jacket, '#fca5a5', 0.25);

  const pants = sh ? '#334155' : '#1f2937';
  const pantsDark = spAdj(pants, 0.72);
  const boot = sh ? '#451a03' : '#111827';

  const metal = sh ? '#e2c2a2' : '#475569';
  const metalDark = sh ? '#92400e' : '#1e293b';
  const metalHi = sh ? '#fef3c7' : '#94a3b8';
  const brass = sh ? '#fde047' : '#eab308';
  const hexGlow = sh ? '#2dd4bf' : '#38bdf8';
  const hexCore = spMix(hexGlow, '#ffffff', 0.55);

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & ambient Hextech pulse aura
  spGroundShadow(ctx, 88, 20, 101, hexGlow);
  spGlowAura(ctx, 0, -4 + bob, 118, hexGlow, 0.14 + pulse * 0.05);
  spGlowAura(ctx, -84, 6 + fistBob, 52, hexGlow, 0.2 + pulse * 0.08);
  spGlowAura(ctx, 84, 6 - fistBob * 0.8, 52, hexGlow, 0.2 + pulse * 0.08);

  // 2. Back hair cascade / undercut nape shadow
  if (isBack) {
    spPoly(
      ctx,
      [
        [-36, -98 + bob],
        [36, -98 + bob],
        [44, -64 + bob],
        [24, -46 + bob],
        [-24, -46 + bob],
        [-40, -64 + bob],
      ],
      hairBuzz,
      INK,
      4.6,
    );
    spPoly(
      ctx,
      [
        [-34, -108 + bob],
        [10, -118 + bob],
        [42, -96 + bob],
        [36, -68 + bob],
        [6, -74 + bob],
        [-26, -66 + bob],
      ],
      hairPink,
      INK,
      4.6,
    );
  }

  // 3. Legs & heavy combat boots (soles flush at y = 100 .. 103)
  const legColor = sh ? skin : pants;
  const legShade = sh ? skinShade : pantsDark;

  // Left leg
  spPoly(
    ctx,
    [
      [-36, 18 + bob * 0.3],
      [-8, 18 + bob * 0.3],
      [-10, 68],
      [-34, 68],
    ],
    legShade,
    INK,
    4.6,
  );
  // Right leg
  spPoly(
    ctx,
    [
      [8, 18 + bob * 0.3],
      [36, 18 + bob * 0.3],
      [34, 68],
      [10, 68],
    ],
    legColor,
    INK,
    4.6,
  );

  // Knee straps / bandages
  if (!sh) {
    spLine(ctx, -34, 48, -10, 48, '#64748b', 4.6);
    spLine(ctx, 10, 48, 34, 48, '#94a3b8', 4.6);
    spVbox(ctx, -28, 42, 12, 10, brass, INK);
    spVbox(ctx, 16, 42, 12, 10, brass, INK);
  }

  // Combat boots (soles flush at y = 101)
  spPoly(
    ctx,
    [
      [-36, 62],
      [-10, 62],
      [-8, 101],
      [-42, 101],
    ],
    boot,
    INK,
    4.8,
  );
  spPoly(
    ctx,
    [
      [10, 62],
      [36, 62],
      [42, 101],
      [8, 101],
    ],
    boot,
    INK,
    4.8,
  );
  // Boot toe caps & laces
  spLine(ctx, -40, 95, -10, 95, '#334155', 4.4);
  spLine(ctx, 10, 95, 40, 95, '#475569', 4.4);
  spLine(ctx, -28, 69, -18, 69, brass, 3.8);
  spLine(ctx, -28, 77, -18, 77, brass, 3.8);
  spLine(ctx, 18, 69, 28, 69, brass, 3.8);
  spLine(ctx, 18, 77, 28, 77, brass, 3.8);

  // 4. Torso, jacket, & shiny beachwear alternate
  if (sh) {
    // Sun-kissed athletic hourglass torso
    spPoly(
      ctx,
      [
        [-28, -36 + bob],
        [28, -36 + bob],
        [20, 6 + bob * 0.65],
        [36, 26 + bob * 0.35],
        [-36, 26 + bob * 0.35],
        [-20, 6 + bob * 0.65],
      ],
      skin,
      INK,
      4.6,
    );
    spLine(ctx, -18, -32 + bob, -18, -4 + bob * 0.8, skinShade, 3.4);
    spLine(ctx, 18, -32 + bob, 18, -4 + bob * 0.8, skinHi, 3.2);

    // Frayed slate beach shorts with brass buckle belt
    spPoly(
      ctx,
      [
        [-36, 16 + bob * 0.4],
        [36, 16 + bob * 0.4],
        [40, 42 + bob * 0.25],
        [6, 42 + bob * 0.25],
        [0, 31 + bob * 0.3],
        [-6, 42 + bob * 0.25],
        [-40, 42 + bob * 0.25],
      ],
      pants,
      INK,
      4.6,
    );
    spLine(ctx, -34, 19 + bob * 0.4, 34, 19 + bob * 0.4, jacket, 6.2);
    spVbox(ctx, -8, 14 + bob * 0.4, 16, 10, brass, INK);

    if (isBack) {
      // Crossed pink/crimson back halter ties + tattoo stripe
      spLine(ctx, -20, -34 + bob, 18, -12 + bob * 0.85, hairPink, 5.2);
      spLine(ctx, 20, -34 + bob, -18, -12 + bob * 0.85, jacket, 5.2);
      spLine(ctx, -24, -14 + bob * 0.85, 24, -14 + bob * 0.85, hairPink, 4.8);
      spEllipse(ctx, 0, -14 + bob * 0.85, 6, 6, brass, INK, 3.2);
      // Iconic Zaun back gear tattoo hint
      spLine(ctx, -8, -30 + bob, -4, -18 + bob * 0.85, '#334155', 3.4);
      spLine(ctx, 8, -30 + bob, 4, -18 + bob * 0.85, '#334155', 3.4);
    } else {
      // Hot-pink & crimson sporty cross-strap halter bikini top
      spPoly(
        ctx,
        [
          [-26, -28 + bob],
          [-4, -22 + bob],
          [-6, -6 + bob * 0.85],
          [-26, -8 + bob * 0.85],
        ],
        jacket,
        INK,
        4.2,
      );
      spPoly(
        ctx,
        [
          [26, -28 + bob],
          [4, -22 + bob],
          [6, -6 + bob * 0.85],
          [26, -8 + bob * 0.85],
        ],
        hairPink,
        INK,
        4.2,
      );
      spLine(ctx, -20, -28 + bob, 0, -40 + bob, hairPink, 4.4);
      spLine(ctx, 20, -28 + bob, 0, -40 + bob, jacket, 4.4);
      spEllipse(ctx, 0, -15 + bob * 0.88, 5.5, 5.5, brass, INK, 3.2);
      spLine(ctx, -22, -23 + bob, -10, -19 + bob, jacketHi, 3.2);
      spLine(ctx, 10, -19 + bob, 22, -23 + bob, hairHi, 3.2);
      // Abs & navel hint
      spLine(ctx, 0, -2 + bob * 0.8, 0, 10 + bob * 0.6, skinShade, 3.0);
    }
  } else {
    // Hip & strapped combat belt base
    spPoly(
      ctx,
      [
        [-36, 12 + bob * 0.45],
        [36, 12 + bob * 0.45],
        [38, 30 + bob * 0.3],
        [-38, 30 + bob * 0.3],
      ],
      pants,
      INK,
      4.6,
    );
    spLine(ctx, -35, 16 + bob * 0.45, 35, 16 + bob * 0.45, '#78350f', 7.2);
    spVbox(ctx, -9, 10 + bob * 0.45, 18, 12, brass, INK);

    // Cropped crimson biker jacket torso
    spPoly(
      ctx,
      [
        [-38, -36 + bob],
        [38, -36 + bob],
        [30, 10 + bob * 0.6],
        [-30, 10 + bob * 0.6],
      ],
      jacket,
      INK,
      4.8,
    );

    if (isBack) {
      // Back panel seams, crimson chevron stripe & brass harness
      spPoly(
        ctx,
        [
          [-24, -34 + bob],
          [24, -34 + bob],
          [18, 6 + bob * 0.6],
          [-18, 6 + bob * 0.6],
        ],
        jacketDark,
        INK,
        3.8,
      );
      spPoly(
        ctx,
        [
          [-14, -22 + bob],
          [0, -8 + bob * 0.85],
          [14, -22 + bob],
          [0, -16 + bob * 0.9],
        ],
        jacketHi,
        INK,
        3.4,
      );
      spLine(ctx, -34, -28 + bob, 34, -28 + bob, brass, 3.6);
      spLine(ctx, -28, 8 + bob * 0.6, 28, 8 + bob * 0.6, '#111827', 5.2);
    } else {
      // Dark wrapped tank / bandage shirt under open jacket
      spPoly(
        ctx,
        [
          [-16, -34 + bob],
          [16, -34 + bob],
          [14, 10 + bob * 0.6],
          [-14, 10 + bob * 0.6],
        ],
        '#cbd5e1',
        INK,
        3.8,
      );
      spLine(ctx, -12, -20 + bob, 12, -16 + bob * 0.9, '#64748b', 3.4);
      spLine(ctx, -12, -6 + bob * 0.8, 12, -10 + bob * 0.85, '#64748b', 3.4);
      // Crimson lapels & brass studs
      spPoly(
        ctx,
        [
          [-38, -36 + bob],
          [-12, -34 + bob],
          [-16, -4 + bob * 0.8],
          [-32, -12 + bob * 0.85],
        ],
        jacketHi,
        INK,
        3.8,
      );
      spPoly(
        ctx,
        [
          [38, -36 + bob],
          [12, -34 + bob],
          [16, -4 + bob * 0.8],
          [32, -12 + bob * 0.85],
        ],
        jacketHi,
        INK,
        3.8,
      );
      spPx(ctx, -26, -24 + bob, 6, 6, brass);
      spPx(ctx, 20, -24 + bob, 6, 6, brass);
      // Black choker band
      spLine(ctx, -12, -38 + bob, 12, -38 + bob, '#111827', 6.4);
    }

    // Piltover shoulder armor pauldrons
    spPoly(
      ctx,
      [
        [-50, -34 + bob],
        [-30, -40 + bob],
        [-26, -16 + bob * 0.85],
        [-48, -14 + bob * 0.85],
      ],
      metal,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [
        [50, -34 + bob],
        [30, -40 + bob],
        [26, -16 + bob * 0.85],
        [48, -14 + bob * 0.85],
      ],
      metal,
      INK,
      4.4,
    );
    spLine(ctx, -46, -30 + bob, -32, -34 + bob, brass, 3.8);
    spLine(ctx, 32, -34 + bob, 46, -30 + bob, brass, 3.8);
  }

  // 5. Bare upper arms connecting torso to gauntlets
  spPoly(
    ctx,
    [
      [-52, -24 + bob],
      [-34, -26 + bob],
      [-40, 2 + bob * 0.6],
      [-60, 0 + bob * 0.6],
    ],
    sh ? skinShade : jacketDark,
    INK,
    4.4,
  );
  spPoly(
    ctx,
    [
      [34, -26 + bob],
      [52, -24 + bob],
      [60, 0 + bob * 0.6],
      [40, 2 + bob * 0.6],
    ],
    sh ? skin : jacket,
    INK,
    4.4,
  );

  // 6. Signature Twin Pneumatic ATLAS GAUNTLETS (huge mechanical fists!)
  const drawGauntlet = (side: -1 | 1, gyOffset: number) => {
    const gx = side * 78;
    const gy = 8 + gyOffset;
    // Outer forearm cuff housing
    spPoly(
      ctx,
      [
        [gx - side * 34, gy - 32],
        [gx + side * 26, gy - 38],
        [gx + side * 38, gy - 2],
        [gx + side * 34, gy + 36],
        [gx - side * 14, gy + 44],
        [gx - side * 36, gy + 14],
      ],
      metal,
      INK,
      5.2,
    );
    // Dark lower plating bevel
    spPoly(
      ctx,
      [
        [gx - side * 30, gy + 8],
        [gx + side * 30, gy + 4],
        [gx + side * 32, gy + 34],
        [gx - side * 12, gy + 40],
      ],
      metalDark,
      INK,
      3.8,
    );
    // Brass wrist piston band & warning stripe
    spLine(ctx, gx - side * 28, gy - 18, gx + side * 26, gy - 22, brass, 5.4);
    spLine(ctx, gx - side * 24, gy - 28, gx + side * 20, gy - 32, metalHi, 3.8);
    // Armored knuckles
    for (let i = 0; i < 3; i += 1) {
      const kx = gx + side * (16 + i * 2);
      const ky = gy - 8 + i * 14;
      spVbox(ctx, kx - 8, ky - 6, 16, 12, brass, INK);
    }
    if (isBack) {
      // Back pneumatic exhaust twin cylinders
      spVbox(ctx, gx - side * 18 - 6, gy - 12, 12, 26, metalHi, INK);
      spEllipse(ctx, gx - side * 4, gy + 14, 9, 9, hexGlow, INK, 3.6);
      spEllipse(ctx, gx - side * 4, gy + 14, 4.5, 4.5, hexCore, null);
    } else {
      // Glowing front Hextech core disc
      spEllipse(ctx, gx - side * 6, gy + 2, 14, 14, '#0f172a', INK, 3.8);
      spEllipse(ctx, gx - side * 6, gy + 2, 9.5, 9.5, hexGlow, null);
      spEllipse(ctx, gx - side * 6, gy + 2, 5, 5, hexCore, null);
      // Diagonal metallic sheen
      spLine(ctx, gx - side * 22, gy - 8, gx - side * 12, gy - 16, metalHi, 3.4);
    }
  };
  drawGauntlet(-1, fistBob);
  drawGauntlet(1, -fistBob * 0.8);

  // 7. Neck & head
  spPoly(
    ctx,
    [
      [-10, -48 + bob],
      [10, -48 + bob],
      [12, -32 + bob],
      [-12, -32 + bob],
    ],
    skinShade,
    INK,
    4.0,
  );
  spEllipse(ctx, 0, -76 + bob, 33, 31, skin, INK, 4.6);

  // 8. Bold swept magenta undercut hair + bangs
  if (!isBack) {
    // Buzzed dark right side undercut patch
    spPoly(
      ctx,
      [
        [20, -90 + bob],
        [35, -78 + bob],
        [31, -56 + bob],
        [18, -60 + bob],
      ],
      hairBuzz,
      INK,
      3.8,
    );
    // Swept hot-pink crown & aggressive left fringe
    spPoly(
      ctx,
      [
        [-38, -64 + bob],
        [-42, -96 + bob],
        [-18, -118 + bob],
        [22, -114 + bob],
        [38, -90 + bob],
        [22, -88 + bob],
        [4, -92 + bob],
        [-14, -76 + bob],
        [-22, -56 + bob],
      ],
      hairPink,
      INK,
      4.6,
    );
    // Spiky upper locks
    spPoly(
      ctx,
      [
        [-28, -108 + bob],
        [-6, -124 + bob],
        [14, -112 + bob],
        [-6, -104 + bob],
      ],
      hairShade,
      INK,
      4.0,
    );
    spLine(ctx, -28, -102 + bob, 10, -106 + bob, hairHi, 4.4);
    spLine(ctx, -30, -82 + bob, -18, -94 + bob, hairHi, 3.8);

    // Expressive blue-grey eyes + fierce brows + "VI" cheek tattoo
    spEllipse(ctx, -12, -70 + bob, 9.0, 8.2, '#ffffff', INK, 3.6);
    spEllipse(ctx, 16, -70 + bob, 8.6, 8.0, '#ffffff', INK, 3.6);
    spEllipse(ctx, -11, -69 + bob, 5.8, 6.6, '#38bdf8', null);
    spEllipse(ctx, 17, -69 + bob, 5.6, 6.4, '#38bdf8', null);
    spEllipse(ctx, -11, -69 + bob, 2.8, 3.4, INK, null);
    spEllipse(ctx, 17, -69 + bob, 2.6, 3.2, INK, null);
    spPx(ctx, -15, -74 + bob, 4.5, 4.5, '#ffffff');
    spPx(ctx, 13, -74 + bob, 4.5, 4.5, '#ffffff');
    // Fierce angled brows
    spLine(ctx, -23, -81 + bob, -4, -76 + bob, hairBuzz, 5.0);
    spLine(ctx, 6, -76 + bob, 25, -82 + bob, hairBuzz, 5.0);
    // Iconic small black "VI" tattoo beneath right eye
    spLine(ctx, 10, -56 + bob, 13, -50 + bob, INK, 2.8);
    spLine(ctx, 16, -50 + bob, 13, -50 + bob, INK, 1.0);
    spLine(ctx, 17, -56 + bob, 14, -50 + bob, INK, 2.8);
    spLine(ctx, 21, -56 + bob, 21, -50 + bob, INK, 2.8);
    // Confident smirk + blush
    spEllipse(ctx, -20, -58 + bob, 6.0, 3.2, '#fb7185', null);
    spLine(ctx, -6, -52 + bob, 8, -54 + bob, '#7f1d1d', 3.6);
  } else {
    spLine(ctx, -22, -104 + bob, 18, -104 + bob, hairHi, 4.4);
  }

  // 9. Hextech spark accents
  spFourPointStar(ctx, -104, -18 + fistBob * 0.5, 8.5, hexGlow);
  spFourPointStar(ctx, 102, -20 - fistBob * 0.5, 7.5, brass);

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. CAITLYN KIRAMMAN (`arc_caitlyn`) — Arcane · Piltover Sheriff Commander
// ---------------------------------------------------------------------------
export const drawCaitlynKiramman: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.5) * 2.8;
  const sway = Math.sin(t * 2.0) * 5.0;
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.4);

  const skin = sh ? '#f7d5bd' : '#f8dcc6';
  const skinShade = spAdj(skin, 0.85);
  const hair = sh ? '#172554' : '#1e3a8a';
  const hairDark = spAdj(hair, 0.65);
  const hairHi = spMix(hair, '#60a5fa', 0.42);

  const navy = sh ? '#1e3a8a' : '#172554';
  const navyDark = spAdj(navy, 0.68);
  const navyHi = spMix(navy, '#3b82f6', 0.35);
  const gold = sh ? '#fde047' : '#eab308';
  const goldDark = spAdj(gold, 0.72);
  const crimson = sh ? '#f43f5e' : '#b91c1c';
  const leather = '#78350f';
  const white = '#f8fafc';
  const hexCyan = '#38bdf8';

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & subtle Piltover glow
  spGroundShadow(ctx, 80, 19, 101, hexCyan);
  spGlowAura(ctx, 0, -8 + bob, 110, sh ? gold : hexCyan, 0.12 + pulse * 0.04);

  // 2. Back hair ponytail / coat tail capelet
  spPoly(
    ctx,
    [
      [-18, -94 + bob],
      [18, -94 + bob],
      [34 + sway * 0.9, 6 + bob * 0.6],
      [10 + sway, 46 + bob * 0.4],
      [-12 + sway * 0.7, 36 + bob * 0.45],
      [-30 + sway * 0.5, -2 + bob * 0.7],
    ],
    hairDark,
    INK,
    4.6,
  );
  if (!sh) {
    // Sweeping commander navy coat tail / half-cape
    spPoly(
      ctx,
      [
        [-38, -28 + bob],
        [38, -28 + bob],
        [54 + sway * 0.45, 58 + bob * 0.3],
        [14, 66 + bob * 0.2],
        [-14, 66 + bob * 0.2],
        [-54 + sway * 0.45, 58 + bob * 0.3],
      ],
      navyDark,
      INK,
      4.6,
    );
    spLine(ctx, -48 + sway * 0.4, 54 + bob * 0.3, 48 + sway * 0.4, 54 + bob * 0.3, gold, 4.4);
  }

  // 3. Long Hextech Sniper Railgun (angled behind torso / hero side)
  const gunFill = sh ? '#f1f5f9' : '#334155';
  const gunTrim = sh ? gold : '#94a3b8';
  const drawRailgun = () => {
    // Stock & main barrel running bottom-left to top-right
    spPoly(
      ctx,
      [
        [-84, 52 + bob * 0.3],
        [-54, 34 + bob * 0.4],
        [84, -96 + bob * 0.9],
        [94, -84 + bob * 0.9],
        [-42, 48 + bob * 0.4],
        [-74, 66 + bob * 0.3],
      ],
      gunFill,
      INK,
      4.6,
    );
    // Gold/metal twin rails
    spLine(ctx, -40, 26 + bob * 0.5, 86, -92 + bob * 0.9, gunTrim, 4.2);
    // Glowing cyan Hextech crystal chamber
    spEllipse(ctx, 18, -32 + bob * 0.65, 11, 11, '#0f172a', INK, 3.6);
    spEllipse(ctx, 18, -32 + bob * 0.65, 7, 7, hexCyan, null);
    spPx(ctx, 15, -35 + bob * 0.65, 4, 4, '#e0f2fe');
    // Optic sniper scope perched on top
    spPoly(
      ctx,
      [
        [-14, -18 + bob * 0.6],
        [24, -52 + bob * 0.7],
        [30, -45 + bob * 0.7],
        [-8, -11 + bob * 0.6],
      ],
      gold,
      INK,
      3.8,
    );
    spEllipse(ctx, 29, -49 + bob * 0.7, 5, 5, hexCyan, INK, 2.8);
    // Muzzle flash star
    spFourPointStar(ctx, 94, -94 + bob * 0.9, 8.5 + pulse * 2.5, hexCyan);
  };
  if (!isBack) {
    drawRailgun();
  }

  // 4. Legs & tall buckled Enforcer boots (soles flush at y = 100 .. 103)
  spPoly(
    ctx,
    [
      [-28, 22 + bob * 0.3],
      [-6, 22 + bob * 0.3],
      [-9, 64],
      [-26, 64],
    ],
    sh ? skinShade : navyDark,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [6, 22 + bob * 0.3],
      [28, 22 + bob * 0.3],
      [26, 64],
      [9, 64],
    ],
    sh ? skin : navy,
    INK,
    4.6,
  );

  // Boots or sleek poolside heeled sandals
  if (sh) {
    spPoly(ctx, [[-26, 62], [-9, 62], [-10, 96], [-24, 96]], skinShade, INK, 4.4);
    spPoly(ctx, [[9, 62], [26, 62], [24, 96], [10, 96]], skin, INK, 4.4);
    spVbox(ctx, -28, 92, 20, 9, gold, INK);
    spVbox(ctx, 8, 92, 20, 9, gold, INK);
    spLine(ctx, -26, 86, -10, 86, navy, 4.0);
    spLine(ctx, 10, 86, 26, 86, navy, 4.0);
  } else {
    spPoly(
      ctx,
      [
        [-28, 56],
        [-7, 56],
        [-6, 101],
        [-32, 101],
      ],
      '#0f172a',
      INK,
      4.6,
    );
    spPoly(
      ctx,
      [
        [7, 56],
        [28, 56],
        [32, 101],
        [6, 101],
      ],
      '#0f172a',
      INK,
      4.6,
    );
    spLine(ctx, -28, 62, -7, 62, gold, 4.4);
    spLine(ctx, 7, 62, 28, 62, gold, 4.4);
    spLine(ctx, -28, 86, -8, 86, leather, 4.0);
    spLine(ctx, 8, 86, 28, 86, leather, 4.0);
  }

  // 5. Torso / uniform or shiny bikini + sheer sarong
  if (sh) {
    // Graceful slender torso
    spPoly(
      ctx,
      [
        [-26, -34 + bob],
        [26, -34 + bob],
        [18, 6 + bob * 0.65],
        [34, 24 + bob * 0.35],
        [-34, 24 + bob * 0.35],
        [-18, 6 + bob * 0.65],
      ],
      skin,
      INK,
      4.6,
    );
    // Navy & gold sheer wrap sarong
    spPoly(
      ctx,
      [
        [-35, 16 + bob * 0.4],
        [35, 16 + bob * 0.4],
        [44 + sway * 0.3, 52 + bob * 0.2],
        [12, 48 + bob * 0.2],
        [-6, 34 + bob * 0.3],
        [-38, 42 + bob * 0.25],
      ],
      navyHi,
      INK,
      4.4,
    );
    spLine(ctx, -34, 18 + bob * 0.4, 34, 18 + bob * 0.4, gold, 5.2);
    spEllipse(ctx, -18, 22 + bob * 0.4, 6, 6, gold, INK, 3.0);

    if (isBack) {
      spLine(ctx, -18, -32 + bob, 18, -14 + bob * 0.85, gold, 4.6);
      spLine(ctx, 18, -32 + bob, -18, -14 + bob * 0.85, gold, 4.6);
      spLine(ctx, -22, -14 + bob * 0.85, 22, -14 + bob * 0.85, navy, 5.0);
      spEllipse(ctx, 0, -14 + bob * 0.85, 5.5, 5.5, crimson, INK, 3.0);
    } else {
      // Navy & metallic-gold halter bikini top
      spPoly(
        ctx,
        [
          [-24, -28 + bob],
          [-3, -22 + bob],
          [-6, -6 + bob * 0.85],
          [-24, -8 + bob * 0.85],
        ],
        navy,
        INK,
        4.2,
      );
      spPoly(
        ctx,
        [
          [24, -28 + bob],
          [3, -22 + bob],
          [6, -6 + bob * 0.85],
          [24, -8 + bob * 0.85],
        ],
        navy,
        INK,
        4.2,
      );
      spLine(ctx, -22, -26 + bob, -4, -21 + bob, gold, 3.6);
      spLine(ctx, 4, -21 + bob, 22, -26 + bob, gold, 3.6);
      // Crimson ribbon choker + center gold clasp
      spLine(ctx, -11, -39 + bob, 11, -39 + bob, crimson, 5.4);
      spEllipse(ctx, 0, -16 + bob * 0.88, 5, 5, gold, INK, 3.0);
      spLine(ctx, -18, -28 + bob, -4, -40 + bob, gold, 3.8);
      spLine(ctx, 18, -28 + bob, 4, -40 + bob, gold, 3.8);
    }
  } else {
    // Structured Piltover Commander uniform jacket
    spPoly(
      ctx,
      [
        [-34, -34 + bob],
        [34, -34 + bob],
        [24, 12 + bob * 0.55],
        [36, 30 + bob * 0.35],
        [-36, 30 + bob * 0.35],
        [-24, 12 + bob * 0.55],
      ],
      navy,
      INK,
      4.6,
    );
    // Waist leather belt + gold buckle
    spLine(ctx, -28, 12 + bob * 0.55, 28, 12 + bob * 0.55, leather, 6.8);
    spVbox(ctx, -8, 6 + bob * 0.55, 16, 12, gold, INK);

    if (isBack) {
      // Gold Kiramman diamond crest on upper back + belt sash
      spPoly(
        ctx,
        [
          [0, -28 + bob],
          [14, -14 + bob * 0.85],
          [0, 0 + bob * 0.7],
          [-14, -14 + bob * 0.85],
        ],
        gold,
        INK,
        3.8,
      );
      spPoly(
        ctx,
        [
          [0, -20 + bob],
          [7, -14 + bob * 0.85],
          [0, -8 + bob * 0.75],
          [-7, -14 + bob * 0.85],
        ],
        hexCyan,
        INK,
        2.6,
      );
      spLine(ctx, -30, -26 + bob, 30, -26 + bob, goldDark, 3.8);
    } else {
      // Crisp white frilly blouse collar & crimson ribbon tie
      spPoly(
        ctx,
        [
          [-12, -34 + bob],
          [12, -34 + bob],
          [0, -14 + bob * 0.85],
        ],
        white,
        INK,
        3.8,
      );
      spLine(ctx, -12, -36 + bob, 12, -36 + bob, crimson, 5.8);
      spPx(ctx, -3, -29 + bob, 6, 11, crimson);
      // Double-breasted gold buttons
      spPx(ctx, -14, -18 + bob, 5, 5, gold);
      spPx(ctx, 9, -18 + bob, 5, 5, gold);
      spPx(ctx, -12, -4 + bob * 0.8, 5, 5, gold);
      spPx(ctx, 7, -4 + bob * 0.8, 5, 5, gold);
      // Diagonal brown leather bandolier strap
      spLine(ctx, -26, -32 + bob, 24, 12 + bob * 0.55, leather, 6.2);
      // Asymmetric armored gold-trimmed shoulder pauldron (left shoulder)
      spPoly(
        ctx,
        [
          [-46, -34 + bob],
          [-20, -40 + bob],
          [-18, -14 + bob * 0.85],
          [-44, -12 + bob * 0.85],
        ],
        navyHi,
        INK,
        4.4,
      );
      spLine(ctx, -44, -30 + bob, -22, -36 + bob, gold, 4.4);
      spLine(ctx, -42, -16 + bob * 0.85, -20, -18 + bob * 0.85, gold, 3.8);
    }
  }

  // Arms
  spPoly(
    ctx,
    [
      [-42, -26 + bob],
      [-28, -28 + bob],
      [-36, 10 + bob * 0.5],
      [-50, 8 + bob * 0.5],
    ],
    sh ? skinShade : navyDark,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [28, -28 + bob],
      [42, -26 + bob],
      [50, 8 + bob * 0.5],
      [36, 10 + bob * 0.5],
    ],
    sh ? skin : navy,
    INK,
    4.2,
  );

  // If back view, draw railgun over shoulders so back silhouette clearly sports rifle
  if (isBack) {
    drawRailgun();
  }

  // 6. Neck & head
  spPoly(
    ctx,
    [
      [-9, -48 + bob],
      [9, -48 + bob],
      [11, -32 + bob],
      [-11, -32 + bob],
    ],
    skinShade,
    INK,
    4.0,
  );
  spEllipse(ctx, 0, -76 + bob, 31, 31, skin, INK, 4.6);

  // 7. Hair crown & disciplined ponytail ring
  spPoly(
    ctx,
    [
      [-36, -64 + bob],
      [-38, -98 + bob],
      [-12, -118 + bob],
      [18, -116 + bob],
      [38, -96 + bob],
      [36, -64 + bob],
      [22, -84 + bob],
      [0, -90 + bob],
      [-22, -84 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  spLine(ctx, -20, -104 + bob, 16, -104 + bob, hairHi, 4.2);

  // Back ponytail clasp OR Commander cap / sunglasses
  if (isBack) {
    spEllipse(ctx, 0, -92 + bob, 12, 8, gold, INK, 3.8);
    spEllipse(ctx, 0, -92 + bob, 6, 4.5, crimson, null);
    spLine(ctx, -18, -82 + bob, -10, -56 + bob, hairHi, 3.4);
  } else {
    if (sh) {
      // Gold-framed sunglasses perched on crown
      spEllipse(ctx, -14, -99 + bob, 12, 8, '#0f172a', gold, 3.4);
      spEllipse(ctx, 14, -99 + bob, 12, 8, '#0f172a', gold, 3.4);
      spLine(ctx, -2, -99 + bob, 2, -99 + bob, gold, 3.4);
      spLine(ctx, -18, -101 + bob, -10, -98 + bob, hexCyan, 2.8);
    } else {
      // Crisp Enforcer beret-cap crest w/ Kiramman gold emblem
      spPoly(
        ctx,
        [
          [-34, -98 + bob],
          [-26, -124 + bob],
          [26, -124 + bob],
          [34, -98 + bob],
        ],
        navy,
        INK,
        4.4,
      );
      spLine(ctx, -32, -102 + bob, 32, -102 + bob, gold, 4.6);
      spEllipse(ctx, 0, -112 + bob, 6.5, 6.5, gold, INK, 3.0);
    }

    // Sharp sapphire eyes, poised lashes & calm smile
    spEllipse(ctx, -13, -70 + bob, 8.6, 7.6, '#ffffff', INK, 3.4);
    spEllipse(ctx, 13, -70 + bob, 8.6, 7.6, '#ffffff', INK, 3.4);
    spEllipse(ctx, -13, -69 + bob, 5.4, 6.2, '#2563eb', null);
    spEllipse(ctx, 13, -69 + bob, 5.4, 6.2, '#2563eb', null);
    spEllipse(ctx, -13, -69 + bob, 2.6, 3.0, INK, null);
    spEllipse(ctx, 13, -69 + bob, 2.6, 3.0, INK, null);
    spPx(ctx, -16, -73 + bob, 4.2, 4.2, '#e0f2fe');
    spPx(ctx, 10, -73 + bob, 4.2, 4.2, '#e0f2fe');
    spLine(ctx, -23, -76 + bob, -4, -75 + bob, INK, 4.8);
    spLine(ctx, 4, -75 + bob, 23, -76 + bob, INK, 4.8);
    spEllipse(ctx, -20, -58 + bob, 5.2, 2.8, '#fca5a5', null);
    spEllipse(ctx, 20, -58 + bob, 5.2, 2.8, '#fca5a5', null);
    spLine(ctx, -6, -52 + bob, 6, -52 + bob, '#9f1239', 3.4);
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. MEL MEDARDA (`arc_mel`) — Arcane · Golden Arcana Councilor
// ---------------------------------------------------------------------------
export const drawMelMedarda: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.3) * 3.2;
  const sway = Math.sin(t * 1.9) * 4.6;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.8);

  const skin = sh ? '#6e3d23' : '#5e321b';
  const skinShade = spAdj(skin, 0.78);
  const skinHi = spMix(skin, '#d97706', 0.28);

  const hair = sh ? '#fef9c3' : '#18101c';
  const hairHi = sh ? '#ffffff' : '#4b3b55';

  const gold = '#facc15';
  const goldWarm = '#f59e0b';
  const goldLight = '#fef08a';
  const ivory = sh ? '#fffbeb' : '#f8fafc';
  const ivoryShade = sh ? '#fef3c7' : '#cbd5e1';
  const obsidian = '#1c1224';

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & radiant solar barrier aura
  spGroundShadow(ctx, 84, 19, 101, gold);
  spGlowAura(ctx, 0, -14 + bob, 124, gold, 0.16 + pulse * 0.06);

  // 2. Orbiting golden solar barrier hexagon / halo behind Mel
  const hexR = 68 + pulse * 4;
  const hexPts: [number, number][] = [];
  for (let i = 0; i < 6; i += 1) {
    const ang = t * 0.45 + (i * Math.PI) / 3;
    hexPts.push([Math.cos(ang) * hexR, -28 + bob + Math.sin(ang) * hexR * 0.76]);
  }
  ctx.save();
  ctx.strokeStyle = sh ? goldLight : gold;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  hexPts.forEach(([hx, hy], idx) => {
    if (idx === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Floating twin solar prism nodes
  spFourPointStar(ctx, -84, -46 + Math.sin(t * 2.8) * 6, 10, goldLight);
  spFourPointStar(ctx, 84, -20 + Math.cos(t * 2.6) * 6, 10, goldLight);

  // 3. Flowing white-gold petal cape/skirt tail behind legs
  if (!sh) {
    spPoly(
      ctx,
      [
        [-32, -8 + bob * 0.6],
        [32, -8 + bob * 0.6],
        [56 + sway * 0.4, 92 + bob * 0.1],
        [18, 96],
        [0, 82],
        [-18, 96],
        [-56 + sway * 0.4, 92 + bob * 0.1],
      ],
      ivoryShade,
      INK,
      4.6,
    );
    spLine(ctx, -50 + sway * 0.35, 88, 50 + sway * 0.35, 88, gold, 4.8);
  } else {
    // Sheer luminous ivory-gold resort waist drape
    spPoly(
      ctx,
      [
        [-34, 14 + bob * 0.4],
        [34, 14 + bob * 0.4],
        [54 + sway * 0.45, 76 + bob * 0.15],
        [18, 72 + bob * 0.15],
        [-6, 48 + bob * 0.25],
        [-38, 60 + bob * 0.2],
      ],
      ivoryShade,
      INK,
      4.2,
    );
    spLine(ctx, -32, 17 + bob * 0.4, 32, 17 + bob * 0.4, gold, 5.2);
  }

  // 4. Sculpted dark-skin legs & golden sandals (soles flush at y = 101)
  spPoly(
    ctx,
    [
      [-26, 22 + bob * 0.3],
      [-6, 22 + bob * 0.3],
      [-10, 94],
      [-24, 94],
    ],
    skinShade,
    INK,
    4.6,
  );
  spPoly(
    ctx,
    [
      [6, 22 + bob * 0.3],
      [26, 22 + bob * 0.3],
      [24, 94],
      [10, 94],
    ],
    skin,
    INK,
    4.6,
  );
  // Golden ankle cuffs & high sandals flush at y = 101
  spVbox(ctx, -28, 92, 20, 9, gold, INK);
  spVbox(ctx, 8, 92, 20, 9, gold, INK);
  spLine(ctx, -24, 83, -10, 83, goldLight, 4.2);
  spLine(ctx, 10, 83, 24, 83, goldLight, 4.2);

  // 5. Torso: iconic white/gold petal Councilor gown OR Golden Arcana Resort bikini
  if (sh) {
    spPoly(
      ctx,
      [
        [-26, -34 + bob],
        [26, -34 + bob],
        [18, 6 + bob * 0.65],
        [34, 24 + bob * 0.35],
        [-34, 24 + bob * 0.35],
        [-18, 6 + bob * 0.65],
      ],
      skin,
      INK,
      4.6,
    );
    spLine(ctx, 0, -2 + bob * 0.8, 0, 12 + bob * 0.6, goldLight, 3.0);

    if (isBack) {
      // Golden Medarda spinal lattice straps
      spLine(ctx, -18, -32 + bob, 18, -12 + bob * 0.85, gold, 4.8);
      spLine(ctx, 18, -32 + bob, -18, -12 + bob * 0.85, gold, 4.8);
      spEllipse(ctx, 0, -18 + bob * 0.85, 7, 7, goldLight, INK, 3.2);
      spLine(ctx, -22, -12 + bob * 0.85, 22, -12 + bob * 0.85, goldWarm, 4.8);
    } else {
      // Radiant-gold & ivory halter bikini with Medarda chest medallion
      spPoly(
        ctx,
        [
          [-25, -28 + bob],
          [-4, -22 + bob],
          [-6, -6 + bob * 0.85],
          [-25, -8 + bob * 0.85],
        ],
        gold,
        INK,
        4.2,
      );
      spPoly(
        ctx,
        [
          [25, -28 + bob],
          [4, -22 + bob],
          [6, -6 + bob * 0.85],
          [25, -8 + bob * 0.85],
        ],
        gold,
        INK,
        4.2,
      );
      spLine(ctx, -18, -28 + bob, 0, -40 + bob, goldLight, 4.0);
      spLine(ctx, 18, -28 + bob, 0, -40 + bob, goldLight, 4.0);
      spEllipse(ctx, 0, -16 + bob * 0.88, 6.5, 6.5, ivory, INK, 3.2);
      spEllipse(ctx, 0, -16 + bob * 0.88, 3, 3, goldWarm, null);
      // Golden runic collarbone sheen
      spLine(ctx, -16, -34 + bob, -8, -28 + bob, goldLight, 3.0);
      spLine(ctx, 16, -34 + bob, 8, -28 + bob, goldLight, 3.0);
    }
  } else {
    // Sleek gilded bodice & high-slit ivory petal gown
    spPoly(
      ctx,
      [
        [-30, -34 + bob],
        [30, -34 + bob],
        [20, 8 + bob * 0.6],
        [38, 36 + bob * 0.3],
        [8, 30 + bob * 0.35],
        [-8, 30 + bob * 0.35],
        [-38, 36 + bob * 0.3],
        [-20, 8 + bob * 0.6],
      ],
      ivory,
      INK,
      4.6,
    );
    // Gold corset lattice plate
    spPoly(
      ctx,
      [
        [-20, -30 + bob],
        [20, -30 + bob],
        [14, 14 + bob * 0.55],
        [0, 26 + bob * 0.4],
        [-14, 14 + bob * 0.55],
      ],
      gold,
      INK,
      4.0,
    );
    // Architectural gilded shoulder pads
    spPoly(
      ctx,
      [
        [-48, -32 + bob],
        [-24, -40 + bob],
        [-22, -16 + bob * 0.85],
        [-44, -14 + bob * 0.85],
      ],
      gold,
      INK,
      4.4,
    );
    spPoly(
      ctx,
      [
        [48, -32 + bob],
        [24, -40 + bob],
        [22, -16 + bob * 0.85],
        [44, -14 + bob * 0.85],
      ],
      gold,
      INK,
      4.4,
    );

    if (isBack) {
      // Open back Medarda golden spine filigree
      spLine(ctx, 0, -32 + bob, 0, 14 + bob * 0.55, goldLight, 4.6);
      spEllipse(ctx, 0, -16 + bob * 0.8, 8, 8, obsidian, goldLight, 3.4);
      spEllipse(ctx, 0, -2 + bob * 0.7, 5, 5, goldWarm, INK, 2.8);
    } else {
      // Sheer dark inner collar & dual-strap black choker
      spPoly(
        ctx,
        [
          [-14, -34 + bob],
          [14, -34 + bob],
          [0, -16 + bob * 0.85],
        ],
        obsidian,
        INK,
        3.6,
      );
      spLine(ctx, -11, -39 + bob, 11, -39 + bob, obsidian, 5.2);
      spLine(ctx, -12, -26 + bob, 12, -26 + bob, goldLight, 3.4);
      spLine(ctx, -8, -10 + bob * 0.8, 8, -10 + bob * 0.8, goldWarm, 3.4);
      spEllipse(ctx, 0, 6 + bob * 0.6, 5.5, 5.5, ivory, INK, 2.8);
    }
  }

  // Arms w/ golden arm cuffs
  spPoly(
    ctx,
    [
      [-42, -24 + bob],
      [-28, -26 + bob],
      [-36, 12 + bob * 0.5],
      [-50, 10 + bob * 0.5],
    ],
    skinShade,
    INK,
    4.2,
  );
  spPoly(
    ctx,
    [
      [28, -26 + bob],
      [42, -24 + bob],
      [50, 10 + bob * 0.5],
      [36, 12 + bob * 0.5],
    ],
    skin,
    INK,
    4.2,
  );
  spLine(ctx, -46, -2 + bob * 0.6, -33, 0 + bob * 0.6, gold, 4.6);
  spLine(ctx, 33, 0 + bob * 0.6, 46, -2 + bob * 0.6, gold, 4.6);

  // Open petal sleeve drapes (normal mode)
  if (!sh) {
    spPoly(
      ctx,
      [
        [-48, -18 + bob],
        [-38, -18 + bob],
        [-58 - sway * 0.3, 30 + bob * 0.3],
        [-68 - sway * 0.3, 22 + bob * 0.3],
      ],
      ivory,
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [38, -18 + bob],
        [48, -18 + bob],
        [68 + sway * 0.3, 22 + bob * 0.3],
        [58 + sway * 0.3, 30 + bob * 0.3],
      ],
      ivory,
      INK,
      3.8,
    );
  }

  // 6. Neck & head
  spPoly(
    ctx,
    [
      [-9, -48 + bob],
      [9, -48 + bob],
      [11, -32 + bob],
      [-11, -32 + bob],
    ],
    skinShade,
    INK,
    4.0,
  );
  spEllipse(ctx, 0, -76 + bob, 31, 31, skin, INK, 4.6);

  // 7. Sculptural curly twists + gold hairline cuffs & beads
  spPoly(
    ctx,
    [
      [-38, -60 + bob],
      [-40, -96 + bob],
      [-18, -118 + bob],
      [18, -118 + bob],
      [40, -96 + bob],
      [38, -60 + bob],
      [26, -84 + bob],
      [0, -90 + bob],
      [-26, -84 + bob],
    ],
    hair,
    INK,
    4.6,
  );
  // Textured curly twists cascade on back/sides
  for (let i = -2; i <= 2; i += 1) {
    const tx = i * 14;
    if (isBack || Math.abs(i) === 2) {
      spLine(ctx, tx, -96 + bob, tx * 1.15 + sway * 0.2, -38 + bob * 0.8, hair, 8.6);
      spPx(ctx, tx - 3, -64 + bob * 0.9, 6, 5, gold);
    }
  }
  // Golden hairline crown beads
  spPx(ctx, -20, -92 + bob, 6, 5, gold);
  spPx(ctx, 14, -92 + bob, 6, 5, gold);
  spLine(ctx, -18, -106 + bob, 18, -106 + bob, hairHi, 4.2);

  if (isBack) {
    // Ornate golden twist clasp at nape
    spEllipse(ctx, 0, -82 + bob, 11, 7, gold, INK, 3.6);
    spEllipse(ctx, 0, -82 + bob, 5, 3.5, ivory, null);
  } else {
    // Iconic golden brow/cheek freckles & luminous markings
    spPx(ctx, -4, -90 + bob, 8, 5, goldLight);
    spLine(ctx, 0, -86 + bob, 0, -78 + bob, gold, 3.2);
    spPx(ctx, -24, -60 + bob, 4.5, 4.5, goldLight);
    spPx(ctx, -18, -56 + bob, 3.5, 3.5, gold);
    spPx(ctx, 19, -60 + bob, 4.5, 4.5, goldLight);
    spPx(ctx, 15, -56 + bob, 3.5, 3.5, gold);
    spLine(ctx, -8, -42 + bob, 8, -42 + bob, gold, 3.0);

    // Regal amber-gold cat-eyes & winged liner
    spEllipse(ctx, -13, -70 + bob, 8.8, 7.6, '#ffffff', INK, 3.4);
    spEllipse(ctx, 13, -70 + bob, 8.8, 7.6, '#ffffff', INK, 3.4);
    spEllipse(ctx, -13, -69 + bob, 5.5, 6.2, sh ? goldLight : goldWarm, null);
    spEllipse(ctx, 13, -69 + bob, 5.5, 6.2, sh ? goldLight : goldWarm, null);
    spEllipse(ctx, -13, -69 + bob, 2.5, 3.0, INK, null);
    spEllipse(ctx, 13, -69 + bob, 2.5, 3.0, INK, null);
    spPx(ctx, -16, -73 + bob, 4.0, 4.0, '#fffbeb');
    spPx(ctx, 10, -73 + bob, 4.0, 4.0, '#fffbeb');
    spLine(ctx, -24, -76 + bob, -4, -74 + bob, INK, 4.8);
    spLine(ctx, 4, -74 + bob, 24, -76 + bob, INK, 4.8);
    // Poised metallic-rose smile & cheekbone highlight
    spLine(ctx, -22, -62 + bob, -15, -62 + bob, skinHi, 3.2);
    spLine(ctx, 15, -62 + bob, 22, -62 + bob, skinHi, 3.2);
    spLine(ctx, -6, -52 + bob, 6, -52 + bob, '#b45309', 3.6);
  }

  ctx.restore();
};

export const BESPOKE_HERO_SPRITES_BATCH22: Record<string, BespokeSpriteDrawer> = {
  arc_vi: drawArcaneVi,
  arc_caitlyn: drawCaitlynKiramman,
  arc_mel: drawMelMedarda,
};

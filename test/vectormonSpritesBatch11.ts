/**
 * STRIKEVECTOR — Bespoke Sprite Batch 11
 * 
 * 4× Authoring Space: 272 x 264 (scaled 0.25x -> 68 x 66 engine grid)
 *   X: -136 .. +136  (center = 0)
 *   Y: -160 .. +104  (feet flush at y = +100 .. +104)
 *   Outlines: 4.0 - 5.6 px (#0d111b)
 * 
 * Place your custom sprite functions here. Export as `BESPOKE_SPRITES_BATCH11`
 * and register them in `src/game/vectormonSprites.ts`.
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

// ------------------------------------------------------------------
// CUSTOM SPRITES — Replace these with your own geometry & palettes
// ------------------------------------------------------------------

/**
 *  Asian Woman with short cute hair, hourglass figure, lewd anime proportions
 *   - Normal: String bikini (minimal coverage)
 *   - Shiny: Fully nude variant with detailed anatomy (nipples, vagina, butt)
 * 
 * @param ctx - Canvas 2D context (wraps via `ctx.scale(0.25, 0.25)` internally)
 * @param pal - Shiny or normal palette (`pal.shiny === true` for nude variant)
 * @param isBack - `true` = back view (detailed rear anatomy for nude variant)
 * @param t - Time in seconds (drives smooth idle animation: bob, sway, float)
 */
export const drawAsianWoman4x: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.8) * 3.6;
  const sway = Math.sin(t * 2.0) * 5.2;

  const ink = '#0d111b';
  const skin = sh ? '#f5d0a8' : '#f2c4a0';
  const skinShade = spAdj(skin, 0.82);
  const accent = sh ? (isBack ? '#e88a7c' : '#e47a5c') : '#38b6d2';
  const hair = sh ? '#4a2c2a' : '#8b5a2c';
  const hairHi = spMix(hair, '#ffffff', 0.35);

  ctx.save();
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & ambient glow (feet line at y = 101)
  spGroundShadow(ctx, 74, 19, 101, accent);
  spGlowAura(ctx, 0, -8 + bob, 108, accent, 0.16);

  // 2. Back hair layer (sways with sway, cascading shorter style)
  spPoly(
    ctx,
    [
      [-42, -78 + bob],
      [42, -78 + bob],
      [58 + sway, 28 + bob],
      [32 + sway * 0.5, 48 + bob],
      [0, 38 + bob],
      [-32 + sway * 0.5, 48 + bob],
      [-58 + sway, 28 + bob],
    ],
    hair,
    ink,
    4.6,
  );

  // 3. Legs & footwear (soles flush at y = +100 .. +104, hourglass - tapered)
  spPoly(
    ctx,
    [[-28, 22 + bob * 0.35], [-8, 22 + bob * 0.35], [-16, 96], [-30, 96]],
    skinShade,
    ink,
    4.4,
  );
  spPoly(
    ctx,
    [[8, 22 + bob * 0.35], [28, 22 + bob * 0.35], [30, 96], [16, 96]],
    skin,
    ink,
    4.4,
  );

  // 4. Hips (wider for hourglass, curvy hips emphasized)
  spPoly(
    ctx,
    [
      [-36, 8 + bob],
      [36, 8 + bob],
      [32, 28 + bob * 0.5],
      [28, 38 + bob * 0.4],
      [-28, 38 + bob * 0.4],
      [-32, 28 + bob * 0.5],
    ],
    sh ? '#f5d2a6' : '#f2c6a2',
    ink,
    4.6,
  );

  // 5. Waist (narrower for hourglass figure)
  spPoly(
    ctx,
    [
      [-22, -8 + bob],
      [22, -8 + bob],
      [18, 6 + bob * 0.6],
      [20, 16 + bob * 0.4],
      [-20, 16 + bob * 0.4],
      [-18, 6 + bob * 0.6],
    ],
    sh ? '#e8cda4' : '#e4c8a6',
    ink,
    4.6,
  );

  // 6. Chest / Bust (hourglass - generous curves, detailed anatomy for shiny nude variant)
  const bustY = -28 + bob;
  const bustRadius = 26;

  // Bust base (larger for hourglass proportions)
  spEllipse(ctx, 0, bustY, bustRadius * 2, bustRadius * 1.4, skin, ink, 4.6);

  // Bust shadow/highlight detail
  spPoly(
    ctx,
    [
      [-24, bustY - 8 + bob],
      [-20, bustY - 16 + bob],
      [0, bustY - 20 + bob],
      [20, bustY - 16 + bob],
      [24, bustY - 8 + bob],
      [20, bustY + 4 + bob],
      [0, bustY + 8 + bob],
      [-20, bustY + 4 + bob],
    ],
    sh ? (isBack ? '#e08a74' : '#dc7a5c') : '#d4c6a4',
    ink,
    4.4,
  );

  // 7. Neck & shoulders (detailed for nude variant, bikini straps for normal)
  if (isBack) {
    // Back view - detailed spine/shoulder blade area for nude variant
    spPoly(
      ctx,
      [
        [-18, -48 + bob],
        [-24, -56 + bob],
        [-22, -42 + bob],
        [-12, -40 + bob],
        [0, -38 + bob],
        [12, -40 + bob],
        [22, -42 + bob],
        [24, -56 + bob],
        [18, -48 + bob],
      ],
      sh ? '#e8c8a2' : '#e4c6a8',
      ink,
      4.4,
    );

    // Shiny variant: back anatomy details (spine line, shoulder blades, hip curves)
    if (sh) {
      // Spine line
      spLine(ctx, -6, -42 + bob, -6, 8 + bob * 0.5, ink, 3.2);
      // Shoulder blades
      spPoly(
        ctx,
        [
          [-30, -50 + bob],
          [-36, -58 + bob],
          [-28, -44 + bob],
          [-20, -46 + bob],
        ],
        sh ? '#e08a74' : '#d4c6a4',
        ink,
        3.6,
      );
      spPoly(
        ctx,
        [
          [30, -50 + bob],
          [36, -58 + bob],
          [28, -44 + bob],
          [20, -46 + bob],
        ],
        sh ? '#e08a74' : '#d4c6a4',
        ink,
        3.6,
      );
      // Back hips (detailed curves for nude variant)
      spPoly(
        ctx,
        [
          [-32, 26 + bob * 0.5],
          [-36, 34 + bob * 0.4],
          [-30, 42 + bob * 0.4],
          [-26, 36 + bob * 0.4],
        ],
        sh ? '#e8c8a2' : '#e4c6a8',
        ink,
        3.6,
      );
      spPoly(
        ctx,
        [
          [32, 26 + bob * 0.5],
          [36, 34 + bob * 0.4],
          [30, 42 + bob * 0.4],
          [26, 36 + bob * 0.4],
        ],
        sh ? '#e8c8a2' : '#e4c6a8',
        ink,
        3.6,
      );
    } else {
      // Normal variant: bikini back straps
      spPoly(
        ctx,
        [
          [-12, -42 + bob],
          [-20, -52 + bob],
          [-18, -38 + bob],
          [-8, -40 + bob],
        ],
        accent,
        ink,
        3.8,
      );
      spPoly(
        ctx,
        [
          [12, -42 + bob],
          [20, -52 + bob],
          [18, -38 + bob],
          [8, -40 + bob],
        ],
        accent,
        ink,
        3.8,
      );
      // Bikini bottom back
      spPoly(
        ctx,
        [
          [-28, 30 + bob * 0.5],
          [-32, 36 + bob * 0.4],
          [-26, 42 + bob * 0.4],
          [-24, 36 + bob * 0.4],
          [24, 36 + bob * 0.4],
          [26, 42 + bob * 0.4],
          [32, 36 + bob * 0.4],
          [28, 30 + bob * 0.5],
        ],
        accent,
        ink,
        3.8,
      );
    }
  } else {
    // Front view - detailed chest/hips for nude variant, bikini top for normal
    // Hips (wider for hourglass, detailed curves for nude variant)
    spPoly(
      ctx,
      [
        [-36, 8 + bob],
        [36, 8 + bob],
        [32, 28 + bob * 0.5],
        [28, 38 + bob * 0.4],
        [-28, 38 + bob * 0.4],
        [-32, 28 + bob * 0.5],
      ],
      sh ? '#f5d2a6' : '#f2c6a2',
      ink,
      4.6,
    );

    // Waist (narrower for hourglass)
    spPoly(
      ctx,
      [
        [-22, -8 + bob],
        [22, -8 + bob],
        [18, 6 + bob * 0.6],
        [20, 16 + bob * 0.4],
        [-20, 16 + bob * 0.4],
        [-18, 6 + bob * 0.6],
      ],
      sh ? '#e8cda4' : '#e4c8a6',
      ink,
      4.6,
    );

    // Chest - detailed anatomy for nude variant, bikini top for normal
    if (sh) {
      // Front chest anatomy (generous curves for hourglass)
      spPoly(
        ctx,
        [
          [-24, bustY - 6 + bob],
          [-20, bustY - 14 + bob],
          [0, bustY - 18 + bob],
          [20, bustY - 14 + bob],
          [24, bustY - 6 + bob],
          [20, bustY + 2 + bob],
          [0, bustY + 6 + bob],
          [-20, bustY + 2 + bob],
        ],
        sh ? '#f0d0a8' : '#f2c6a2',
        ink,
        4.4,
      );

      // Nipples (perky, detailed for nude variant)
      spEllipse(ctx, -12, bustY - 8 + bob, 5.5, 6.5, accent, null);
      spEllipse(ctx, 12, bustY - 8 + bob, 5.5, 6.5, accent, null);

      // Chest shadow/highlight
      spPoly(
        ctx,
        [
          [-18, bustY - 4 + bob],
          [-14, bustY - 8 + bob],
          [0, bustY - 10 + bob],
          [14, bustY - 8 + bob],
          [18, bustY - 4 + bob],
          [14, bustY + 2 + bob],
          [0, bustY + 4 + bob],
          [-14, bustY + 2 + bob],
        ],
        sh ? '#e8cda4' : '#e4c8a6',
        ink,
        4.2,
      );

      // Belly/navel area (slight curve for nude variant)
      spEllipse(ctx, 0, 12 + bob, 16, 14, sh ? '#e8cda4' : '#e4c8a6', ink, 4.4);

      // Hips - detailed curves for nude variant
      spPoly(
        ctx,
        [
          [-32, 26 + bob * 0.5],
          [-36, 34 + bob * 0.4],
          [-30, 42 + bob * 0.4],
          [-26, 36 + bob * 0.4],
          [26, 36 + bob * 0.4],
          [30, 42 + bob * 0.4],
          [36, 34 + bob * 0.4],
          [32, 26 + bob * 0.5],
        ],
        sh ? '#f5d2a6' : '#f2c6a2',
        ink,
        4.4,
      );

      // Anal area (detailed for nude variant - anime butt proportions)
      spPoly(
        ctx,
        [
          [-24, 40 + bob * 0.4],
          [-28, 46 + bob * 0.3],
          [-22, 48 + bob * 0.3],
          [-18, 44 + bob * 0.3],
          [18, 44 + bob * 0.3],
          [22, 48 + bob * 0.3],
          [28, 46 + bob * 0.3],
          [24, 40 + bob * 0.4],
        ],
        sh ? '#f2c4a0' : '#f2c6a2',
        ink,
        4.2,
      );

      // Front hips - detailed curves for nude variant
      spPoly(
        ctx,
        [
          [-32, 26 + bob * 0.5],
          [-36, 34 + bob * 0.4],
          [-30, 42 + bob * 0.4],
          [-26, 36 + bob * 0.4],
          [26, 36 + bob * 0.4],
          [30, 42 + bob * 0.4],
          [36, 34 + bob * 0.4],
          [32, 26 + bob * 0.5],
        ],
        sh ? '#f5d2a6' : '#f2c6a2',
        ink,
        4.4,
      );
    } else {
      // Normal variant: bikini top
      spPoly(
        ctx,
        [
          [-18, -38 + bob],
          [-24, -46 + bob],
          [-22, -34 + bob],
          [-12, -36 + bob],
          [0, -34 + bob],
          [12, -36 + bob],
          [22, -34 + bob],
          [24, -46 + bob],
          [18, -38 + bob],
        ],
        accent,
        ink,
        4.0,
      );

      // Bikini bottom front
      spPoly(
        ctx,
        [
          [-22, 32 + bob * 0.5],
          [-26, 36 + bob * 0.4],
          [-24, 40 + bob * 0.4],
          [-22, 36 + bob * 0.4],
          [22, 36 + bob * 0.4],
          [24, 40 + bob * 0.4],
          [26, 36 + bob * 0.4],
          [22, 32 + bob * 0.5],
        ],
        accent,
        ink,
        4.0,
      );
    }

    // 8. Head
    spEllipse(ctx, 0, -72 + bob, 34, 32, skin, ink, 4.6);

    // 9. Short cute hair (asymmetrical bob style, layered)
    spPoly(
      ctx,
      [
        [-36, -72 + bob],
        [-34, -102 + bob],
        [0, -114 + bob],
        [34, -102 + bob],
        [36, -72 + bob],
        [24, -88 + bob],
        [0, -90 + bob],
        [-24, -88 + bob],
        [-18, -94 + bob],
        [-8, -108 + bob],
        [0, -110 + bob],
        [8, -108 + bob],
        [18, -94 + bob],
      ],
      hair,
      ink,
      4.4,
    );

    // Hair highlights (short cute style - glossy layers)
    spLine(ctx, -20, -96 + bob, -6, -100 + bob, hairHi, 3.8);
    spLine(ctx, 6, -100 + bob, 20, -96 + bob, hairHi, 3.8);

    // 10. Face (front view - anime-style cute features)
    spEllipse(ctx, -14, -67 + bob, 9.2, 9, '#ffffff', ink, 3.4);
    spEllipse(ctx, 14, -67 + bob, 9.2, 9, '#ffffff', ink, 3.4);
    spEllipse(ctx, -14, -66 + bob, 6.2, 7.2, accent, null);
    spEllipse(ctx, 14, -66 + bob, 6.2, 7.2, accent, null);
    spPx(ctx, -18, -71 + bob, 4.5, 4.5, '#ffffff');
    spPx(ctx, 10, -71 + bob, 4.5, 4.5, '#ffffff');
    spLine(ctx, -24, -74 + bob, -6, -73 + bob, ink, 5.0);
    spLine(ctx, 6, -73 + bob, 24, -74 + bob, ink, 5.0);
    spEllipse(ctx, -20, -55 + bob, 6.2, 3.2, '#f9a8d4', null);
    spEllipse(ctx, 20, -55 + bob, 6.2, 3.2, '#f9a8d4', null);
    spLine(ctx, -6, -52 + bob, 6, -52 + bob, '#9f3a3a', 3.4);

    // 11. Accent charm / sparkle
    spFourPointStar(ctx, 72, -62 + Math.sin(t * 3.1) * 7, 8, '#fde047');

    ctx.restore();
  };
};

// ------------------------------------------------------------------
// Register your sprites in the master pack
// ------------------------------------------------------------------

export const BESPOKE_SPRITES_BATCH11: Record<string, BespokeSpriteDrawer> = {
  '_asian_woman': drawAsianWoman4x,
};

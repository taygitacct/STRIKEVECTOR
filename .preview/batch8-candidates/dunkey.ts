/**
 * Batch 8 draft — VIDEOGAMEDUNKE (STRIKE / horned) — Big 'Ol Boss Gremlin.
 * Material showcase: MASSIVE organic-gradient belly with wet specular sheen,
 * gold-CHROME env-mapped shoulder pauldrons & cigar band, glass soda-jar
 * chest tank with fizz bubbles, ivory horn nubs, and emissive ember breath.
 * Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, groundShadow, metalBox, mix, organicBox, px, poly, vbox } from './_shared';

export const drawDunkey: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const wobble = Math.sin(t * 3.0) * 1.6;
  const hide = pal.shiny ? '#fde047' : '#ec4899';
  const hideDeep = pal.shiny ? '#fbbf24' : '#be185d';
  const gold = pal.shiny ? '#fef08a' : '#facc15';
  const chrome = '#94a3b8';
  const belly = mix(hide, '#fdf2f8', 0.45);

  groundShadow(ctx, 26, 7, 26, hide);
  glow(ctx, 0, -2, 30, hide, 0.14);

  // ---- Stubby chrome-toed boots ----
  vbox(ctx, -14, 17, 11, 8, '#111827');
  vbox(ctx, 3, 17, 11, 8, '#111827');
  metalBox(ctx, -15, 19, 5, 6, chrome); // toe caps
  metalBox(ctx, 10, 19, 5, 6, chrome);
  px(ctx, -14, 20, 3, 1, '#f8fafc');
  px(ctx, 11, 20, 3, 1, '#f8fafc');

  // ---- Enormous organic belly (wet specular sheen band) ----
  organicBox(ctx, -19, -4 + wobble * 0.4, 38, 23, hide);
  organicBox(ctx, -13, 1 + wobble * 0.4, 26, 16, belly);
  // ---- Dark inner vest framing the belly (breaks up the flat pink block) ----
  poly(
    ctx,
    [
      [-19, -4 + wobble * 0.4],
      [-12, -4 + wobble * 0.4],
      [-8, 5 + wobble * 0.4],
      [-11, 19],
      [-19, 19],
    ],
    hideDeep,
  );
  poly(
    ctx,
    [
      [19, -4 + wobble * 0.4],
      [12, -4 + wobble * 0.4],
      [8, 5 + wobble * 0.4],
      [11, 19],
      [19, 19],
    ],
    hideDeep,
  );
  px(ctx, -9, 4 + wobble * 0.4, 1, 12, adj(hideDeep, 0.65)); // vest inner bevel shade
  px(ctx, 8, 4 + wobble * 0.4, 1, 12, adj(hideDeep, 0.65));
  px(ctx, -12, -4 + wobble * 0.4, 3, 1, adj(hideDeep, 1.4, 10)); // vest collar edge light
  px(ctx, 9, -4 + wobble * 0.4, 3, 1, adj(hideDeep, 1.4, 10));
  // Wet sheen highlight arc across belly
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-4, 4 + wobble * 0.4, 9, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Belly button
  px(ctx, -1, 11, 3, 2, hideDeep);
  // Navel stretch marks
  px(ctx, -11, 8, 3, 1, hideDeep);
  px(ctx, 8, 8, 3, 1, hideDeep);

  // ---- Soda-jar chest tank with fizz (left flank, set into the vest) ----
  ctx.save();
  ctx.globalAlpha = 0.8;
  poly(
    ctx,
    [
      [-18, 0 + wobble * 0.4],
      [-11, -2 + wobble * 0.4],
      [-10, 8 + wobble * 0.4],
      [-17, 9],
    ],
    '#164e63',
    '#0d111b',
    1.2,
  );
  ctx.restore();
  px(ctx, -17, 1 + wobble * 0.4, 6, 1, '#7dd3fc'); // tank glass rim light
  const fizz = (t * 6) % 1;
  px(ctx, -16, 6 - fizz * 6, 2, 2, '#e0f2fe');
  px(ctx, -14, 8 - ((fizz + 0.5) % 1) * 7, 1, 1, '#bae6fd');
  glow(ctx, -14, 4, 5, '#7dd3fc', 0.18);

  // ---- ANGLED gold-chrome env-mapped shoulder pauldrons ----
  poly(
    ctx,
    [
      [-27, -2 + wobble * 0.4],
      [-25, -11 + wobble * 0.4],
      [-14, -8 + wobble * 0.4],
      [-16, 0 + wobble * 0.4],
    ],
    gold,
  );
  poly(
    ctx,
    [
      [27, -2 + wobble * 0.4],
      [25, -11 + wobble * 0.4],
      [14, -8 + wobble * 0.4],
      [16, 0 + wobble * 0.4],
    ],
    gold,
  );
  // Angled top-edge specular + dark bevel seam under the plate
  poly(
    ctx,
    [
      [-25, -11 + wobble * 0.4],
      [-14, -8 + wobble * 0.4],
      [-14.5, -7 + wobble * 0.4],
      [-24.5, -10 + wobble * 0.4],
    ],
    '#fef9c3',
    '',
    0,
  );
  poly(
    ctx,
    [
      [25, -11 + wobble * 0.4],
      [14, -8 + wobble * 0.4],
      [14.5, -7 + wobble * 0.4],
      [24.5, -10 + wobble * 0.4],
    ],
    '#fef9c3',
    '',
    0,
  );
  px(ctx, -24, -2 + wobble * 0.4, 8, 1, adj(gold, 0.55)); // shadow seam
  px(ctx, 16, -2 + wobble * 0.4, 8, 1, adj(gold, 0.55));
  // Rivets
  px(ctx, -23, -5 + wobble * 0.4, 2, 2, '#0d111b');
  px(ctx, 21, -5 + wobble * 0.4, 2, 2, '#0d111b');

  // ---- Stubby arms hanging past belly ----
  vbox(ctx, -23, 2 + wobble * 0.4, 7, 12, hide);
  vbox(ctx, 16, 2 + wobble * 0.4, 7, 12, hide);
  px(ctx, -22, 12 + wobble * 0.4, 5, 3, hideDeep); // claws
  px(ctx, 17, 12 + wobble * 0.4, 5, 3, hideDeep);

  // ---- Head: wide goblin with cigar ----
  vbox(ctx, -13, -24 + wobble, 26, 17, hide);
  px(ctx, -11, -23 + wobble, 22, 2, adj(hide, 1.25, 12)); // forehead sheen
  // Ivory horn nubs (horned silhouette)
  poly(ctx, [[-13, -22 + wobble], [-18, -29 + wobble], [-9, -24 + wobble]], '#f1f5f9');
  poly(ctx, [[13, -22 + wobble], [18, -29 + wobble], [9, -24 + wobble]], '#f1f5f9');
  // Big crooked grin
  if (!isBack) {
    // Wide dark scowl cavity so the grin reads clearly at 1x-2x
    vbox(ctx, -10, -14 + wobble, 20, 7, '#450a0a', '#0d111b');
    px(ctx, -10, -14 + wobble, 20, 1, '#27060a'); // cavity top shadow
    px(ctx, -8, -14 + wobble, 5, 3, '#fef9c3'); // big buck tooth
    px(ctx, 1, -14 + wobble, 4, 3, '#fef9c3'); // big buck tooth
    px(ctx, -8, -14 + wobble, 5, 1, '#ffffff'); // tooth glint
    px(ctx, 1, -14 + wobble, 4, 1, '#ffffff');
    px(ctx, -4, -9 + wobble, 9, 2, '#dc2626'); // tongue
    // Heavy-angled green eyes: thick dark brow wedges for 1x readability
    poly(ctx, [[-10, -21 + wobble], [-2, -19 + wobble], [-2, -17 + wobble], [-10, -18 + wobble]], hideDeep);
    poly(ctx, [[10, -21 + wobble], [2, -19 + wobble], [2, -17 + wobble], [10, -18 + wobble]], hideDeep);
    px(ctx, -9, -18 + wobble, 6, 3, '#d9f99d');
    px(ctx, 3, -18 + wobble, 6, 3, '#d9f99d');
    px(ctx, -7, -17 + wobble, 3, 2, '#16a34a');
    px(ctx, 5, -17 + wobble, 3, 2, '#16a34a');
    px(ctx, -5, -17 + wobble, 1, 1, '#052e16'); // pupil slits
    px(ctx, 7, -17 + wobble, 1, 1, '#052e16');
    // Lit cigar with gold chrome band + ember glow (phase-flamed)
    poly(
      ctx,
      [
        [6, -11 + wobble],
        [19, -8 + wobble],
        [19, -5 + wobble],
        [6, -8 + wobble],
      ],
      '#7c2d12',
    );
    poly(
      ctx,
      [
        [6, -11 + wobble],
        [19, -8 + wobble],
        [19, -7 + wobble],
        [6, -10 + wobble],
      ],
      '#a16207',
      '',
      0,
    ); // cigar top light
    metalBox(ctx, 6, -11 + wobble, 4, 5, gold); // gold chrome band
    px(ctx, 7, -10 + wobble, 2, 1, '#fef9c3');
    const ember = Math.sin(t * 9) > 0;
    px(ctx, 18, -8 + wobble, 4, 4, ember ? '#f97316' : '#dc2626'); // ember tip
    px(ctx, 19, -7 + wobble, 2, 2, ember ? '#fde047' : '#f97316'); // hot core
    if (ember) {
      glow(ctx, 21, -6 + wobble, 6, '#fb923c', 0.55);
      px(ctx, 21, -11 + wobble, 2, 2, 'rgba(251,146,60,0.55)'); // smoke pixel
      px(ctx, 23, -14 + wobble, 2, 2, 'rgba(251,146,60,0.3)');
      px(ctx, 22, -17 + wobble, 1, 1, 'rgba(251,146,60,0.2)');
    }
  } else {
    // Back: wrinkled neck folds
    px(ctx, -9, -12 + wobble, 18, 1, hideDeep);
    px(ctx, -7, -16 + wobble, 14, 1, hideDeep);
  }
};
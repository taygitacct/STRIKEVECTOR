/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack XVIII (Batch 19: Set 9 Dark Fantasy & Mythic Bosses)
 * Upgrades existing legacy sprites in-place (routed from Batch 4 & Batch 6 — zero overlap!)
 * Authored in 4x Canvas 2D space (272 x 264 scaled 0.25x -> 68 x 66 engine grid):
 *   - Blackflame Sister Friede (`ds_friede`): Painted World of Ariandel nun w/ peaked charcoal-navy
 *     hooded habit, ivory wimple veil, pale frost-kissed features, towering curved Great Scythe of
 *     Ariandel w/ rime mist, and shorter Blackflame Scythe wreathed in obsidian-and-ember flame.
 *     Shiny: Painted Ash Frost-Beach unhooded silver-white waist-length hair, frost-lily clip,
 *     ivory & frost-cyan halter bikini w/ obsidian piping, rosary charm & sheer blackflame sarong.
 *   - Khan Maykr (`dm_boss_khan_maykr`): Ruler of Urdak celestial cyber-seraph w/ 3-tier articulated
 *     ivory-and-gold mechanical wings, glowing cerulean energy veins, cathedral crown helm, dark
 *     obsidian visor core, fluted porcelain armor chassis, rotating golden halo turbine & Urdak
 *     Judgment Staff. Shiny: Urdak Solar Sanctuary unmasked pearl-blonde wavy hair, floating mini
 *     halo, glowing cyan eyes, porcelain & solar-gold filigree halter bikini & sky-cyan sheer sarong.
 *   - Sisters of Battle (`hk_boss_mantis_lords`): Hollow Knight triple-crown mantis honor guard w/
 *     regal center lead flanked symmetrically by twin armored sisters, tall swept forked ivory
 *     horn-masks, narrow glowing emerald eyes, pointed emerald noble cloaks & 3 gleaming ivory
 *     needle lances. Shiny: Fungal Coastline Regalia jade-emerald & pearl-gold halter bikini, golden
 *     collar ring, scalloped translucent seafoam sarong & floral-clipped twin honor sisters.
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
// 1. BLACKFLAME SISTER FRIEDE — Painted World of Ariandel (4x Rig)
// ---------------------------------------------------------------------------
export const drawSisterFriedeUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.1) * 2.8;
  const sway = Math.sin(t * 1.65) * 4.8;
  const flicker = Math.sin(t * 6.4);
  const pulse = Math.sin(t * 3.8);

  const skin = sh ? '#f7e4df' : '#eee0dc';
  const skinShade = spAdj(skin, 0.82);
  const skinHi = '#fff5f2';

  const habit = sh ? '#1e293b' : '#1b202e';
  const habitMid = sh ? '#334155' : '#2d3447';
  const habitShade = '#11151f';
  const wimple = sh ? '#f1f5f9' : '#d6dce6';
  const wimpleShade = '#94a3b8';

  const hair = sh ? '#e2e8f0' : '#cbd5e1';
  const hairShade = '#94a3b8';
  const hairHi = '#ffffff';

  const frost = sh ? '#38bdf8' : '#7dd3fc';
  const frostBright = '#e0f2fe';
  const ember = sh ? '#fb7185' : '#f43f5e';
  const emberCore = '#fff1f2';
  const steel = '#cbd5e1';
  const steelDark = '#475569';
  const gold = sh ? '#fcd34d' : '#cbd5e1';
  const darkFlame = '#1c121a';

  // Keep Great Scythe on Friede's right, Blackflame Scythe on her left (mirror in back view)
  const frostDir = isBack ? 1 : -1;
  const flameDir = -frostDir;

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 84, 19, 101, sh ? frost : ember);
  spGlowAura(ctx, frostDir * 30, -18 + bob, 98, frost, 0.14);
  spGlowAura(ctx, flameDir * 34, -8 + bob, 92, ember, 0.15);

  // Subtle Painted World falling ash / frost motes
  spFourPointStar(ctx, frostDir * 98, -76 + ((t * 14) % 140), 4.6, frostBright);
  spFourPointStar(ctx, flameDir * 92, -46 + ((t * 11 + 52) % 130), 4.4, sh ? '#fde68a' : emberCore);
  spPx(ctx, frostDir * 68, -98 + pulse * 6, 4, 4, frost);
  spPx(ctx, flameDir * 72, -108 - pulse * 5, 4, 4, ember);

  // ---- Backlayer: Great Scythe of Ariandel (tall curved frost blade) ----
  const gx = frostDir * 62;
  spLine(ctx, gx - frostDir * 8, 98, gx + frostDir * 10, -124 + bob * 0.7, steelDark, 7.6);
  spLine(ctx, gx - frostDir * 8, 98, gx + frostDir * 10, -124 + bob * 0.7, steel, 3.0);
  // Great Scythe frost-encrusted curved crescent blade
  spPoly(
    ctx,
    [
      [gx + frostDir * 10, -124 + bob * 0.7],
      [gx - frostDir * 24, -142 + bob * 0.7],
      [gx - frostDir * 64, -134 + bob * 0.7],
      [gx - frostDir * 72, -106 + bob * 0.7],
      [gx - frostDir * 44, -118 + bob * 0.7],
      [gx - frostDir * 14, -112 + bob * 0.7],
    ],
    steel,
    INK,
    4.6,
  );
  // Rime ice edge sheen along Great Scythe
  spLine(
    ctx,
    gx - frostDir * 22,
    -136 + bob * 0.7,
    gx - frostDir * 66,
    -112 + bob * 0.7,
    frostBright,
    4.0,
  );
  spLine(
    ctx,
    gx - frostDir * 16,
    -122 + bob * 0.7,
    gx - frostDir * 52,
    -124 + bob * 0.7,
    frost,
    2.6,
  );
  // Small icy collar wrap & tassel near top of shaft
  spPoly(
    ctx,
    [
      [gx + frostDir * 2, -116 + bob * 0.7],
      [gx + frostDir * 18, -118 + bob * 0.7],
      [gx + frostDir * 15, -104 + bob * 0.7],
      [gx + frostDir * 1, -102 + bob * 0.7],
    ],
    wimpleShade,
    INK,
    3.6,
  );

  // ---- Backlayer: Shorter Blackflame Scythe w/ billowing dark-ember flames ----
  const fx = flameDir * 56;
  spLine(ctx, fx - flameDir * 12, 62 + bob * 0.5, fx + flameDir * 20, -76 + bob * 0.8, '#27272a', 6.4);
  spLine(ctx, fx - flameDir * 12, 62 + bob * 0.5, fx + flameDir * 20, -76 + bob * 0.8, steelDark, 2.4);
  // Blackflame licking tongues around curved blade
  spPoly(
    ctx,
    [
      [fx + flameDir * 16, -78 + bob * 0.8],
      [fx + flameDir * 44, -108 + bob * 0.8 + flicker * 3.5],
      [fx + flameDir * 66, -86 + bob * 0.8 - flicker * 2.5],
      [fx + flameDir * 60, -58 + bob * 0.8 + flicker * 3],
      [fx + flameDir * 36, -54 + bob * 0.8],
      [fx + flameDir * 20, -64 + bob * 0.8],
    ],
    darkFlame,
    ember,
    3.4,
  );
  // Blackflame curved inner blade
  spPoly(
    ctx,
    [
      [fx + flameDir * 18, -76 + bob * 0.8],
      [fx + flameDir * 48, -86 + bob * 0.8],
      [fx + flameDir * 64, -62 + bob * 0.8],
      [fx + flameDir * 40, -68 + bob * 0.8],
    ],
    '#3f3f46',
    INK,
    4.2,
  );
  // White-hot inner Blackflame core streak
  spLine(
    ctx,
    fx + flameDir * 26,
    -76 + bob * 0.8,
    fx + flameDir * 56,
    -72 + bob * 0.8 + flicker * 2,
    emberCore,
    3.0,
  );
  spFourPointStar(ctx, fx + flameDir * 56, -98 + bob * 0.8 - pulse * 4, 6.0, ember);

  // ---- Back cape / flowing silver-white hair (shiny) OR nun mantle veil (normal) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-42, -96 + bob],
        [42, -96 + bob],
        [68 + sway * 0.7, 36 + bob * 0.4],
        [52 + sway * 0.5, 92],
        [18 + sway * 0.3, 86],
        [0, 96],
        [-18 + sway * 0.3, 86],
        [-52 + sway * 0.5, 92],
        [-68 + sway * 0.7, 36 + bob * 0.4],
      ],
      habitShade,
      INK,
      4.8,
    );
  } else {
    // Waist-length cascading silver-white hair
    spPoly(
      ctx,
      [
        [-38, -94 + bob],
        [38, -94 + bob],
        [56 + sway * 0.8, 12 + bob * 0.6],
        [36 + sway * 0.6, 52 + bob * 0.4],
        [14 + sway * 0.4, 40 + bob * 0.4],
        [0, 56 + bob * 0.4],
        [-14 + sway * 0.4, 40 + bob * 0.4],
        [-36 + sway * 0.6, 52 + bob * 0.4],
        [-56 + sway * 0.8, 12 + bob * 0.6],
      ],
      hair,
      INK,
      4.6,
    );
    spLine(ctx, -22, -62 + bob, -34 + sway * 0.6, 36 + bob * 0.4, hairShade, 3.0);
    spLine(ctx, 22, -62 + bob, 34 + sway * 0.6, 36 + bob * 0.4, hairShade, 3.0);
    // Translucent frost-and-blackflame silk beach sarong behind hips
    spPoly(
      ctx,
      [
        [-36, 16 + bob * 0.5],
        [-18, 14 + bob * 0.5],
        [-36 + sway * 0.85, 86],
        [-66 + sway, 72],
      ],
      'rgba(56, 189, 248, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [36, 16 + bob * 0.5],
        [18, 14 + bob * 0.5],
        [38 + sway * 0.85, 86],
        [68 + sway, 70],
      ],
      'rgba(244, 63, 94, 0.40)',
      INK,
      3.8,
    );
    spLine(ctx, -34, 22 + bob * 0.4, -56 + sway * 0.9, 68, frostBright, 2.2);
    spLine(ctx, 34, 22 + bob * 0.4, 58 + sway * 0.9, 68, emberCore, 2.2);
  }

  // ---- Skirt & legs (feet strictly flush at y = 100) ----
  if (!sh) {
    // Full layered monastic robe skirt
    spPoly(
      ctx,
      [
        [-30, 4 + bob * 0.6],
        [30, 4 + bob * 0.6],
        [52 + sway * 0.35, 92],
        [24 + sway * 0.25, 96],
        [0, 90],
        [-24 + sway * 0.25, 96],
        [-52 + sway * 0.35, 92],
      ],
      habit,
      INK,
      4.8,
    );
    // Center pale-ash liturgical tabard drape w/ ember frost trim
    spPoly(
      ctx,
      [
        [-12, 8 + bob * 0.6],
        [12, 8 + bob * 0.6],
        [18 + sway * 0.2, 88],
        [0 + sway * 0.15, 96],
        [-18 + sway * 0.2, 88],
      ],
      habitMid,
      INK,
      3.6,
    );
    spLine(ctx, 0, 12 + bob * 0.6, 0 + sway * 0.15, 86, wimpleShade, 2.8);
    // Bare pale feet peeking cleanly beneath habit hem at y = 100
    spPoly(ctx, [[-26, 90], [-10, 90], [-8, 100], [-30, 100]], skinShade, INK, 4.0);
    spPoly(ctx, [[10, 90], [26, 90], [30, 100], [8, 100]], skin, INK, 4.0);
    // Subtle frost rime along skirt hem
    spLine(ctx, -46 + sway * 0.3, 88, -14 + sway * 0.2, 92, frost, 3.0);
    spLine(ctx, 14 + sway * 0.2, 92, 46 + sway * 0.3, 88, frost, 3.0);
  } else {
    // Slender pale bare legs with crisscrossed obsidian/frost ankle ribbons
    spPoly(ctx, [[-34, 16 + bob * 0.4], [-9, 18 + bob * 0.4], [-13, 88], [-30, 88]], skin, INK, 4.6);
    spPoly(ctx, [[9, 18 + bob * 0.4], [34, 16 + bob * 0.4], [30, 88], [13, 88]], skinShade, INK, 4.6);
    spLine(ctx, -26, 26, -24, 68, skinHi, 2.8);
    spLine(ctx, 24, 26, 22, 68, skinHi, 2.0);
    // Ribbon wraps on shins & delicate strapped beach sandals flush at y = 100
    for (const dir of [-1, 1] as const) {
      const lx = dir * 21;
      spLine(ctx, lx - 9, 76, lx + 9, 82, habit, 3.0);
      spLine(ctx, lx + 9, 76, lx - 9, 82, frost, 2.6);
      spPoly(
        ctx,
        [
          [lx - 11, 86],
          [lx + 11, 86],
          [lx + 14, 100],
          [lx - 14, 100],
        ],
        skin,
        INK,
        4.2,
      );
      spLine(ctx, lx - 14, 96, lx + 14, 96, habit, 3.8);
      spLine(ctx, lx - 8, 90, lx + 8, 90, gold, 2.4);
    }
  }

  // ---- Torso: Slender monastic habit bodice (normal) OR ivory/frost halter bikini (shiny) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-34, -46 + bob],
        [34, -46 + bob],
        [26, 6 + bob * 0.7],
        [32, 16 + bob * 0.6],
        [-32, 16 + bob * 0.6],
        [-26, 6 + bob * 0.7],
      ],
      habit,
      INK,
      4.6,
    );
    // Crisp ivory monastic wimple bib (front & draped shoulder mantle back)
    if (!isBack) {
      spPoly(
        ctx,
        [
          [-30, -46 + bob],
          [30, -46 + bob],
          [22, -16 + bob * 0.9],
          [0, -8 + bob * 0.85],
          [-22, -16 + bob * 0.9],
        ],
        wimple,
        INK,
        4.2,
      );
      // Thin iron/silver Ariandel rosary cross at chest
      spLine(ctx, 0, -34 + bob, 0, -14 + bob * 0.9, steelDark, 3.4);
      spLine(ctx, -7, -26 + bob * 0.95, 7, -26 + bob * 0.95, steelDark, 3.4);
      spPx(ctx, -2, -28 + bob * 0.95, 4, 4, frost);
    } else {
      // Back shoulder mantle w/ silver cross clasp & trailing twin veil ribbons
      spPoly(
        ctx,
        [
          [-36, -48 + bob],
          [36, -48 + bob],
          [32, -8 + bob * 0.85],
          [0, 4 + bob * 0.75],
          [-32, -8 + bob * 0.85],
        ],
        habitMid,
        INK,
        4.2,
      );
      spPoly(
        ctx,
        [
          [-16, -42 + bob],
          [16, -42 + bob],
          [22 + sway * 0.4, 28 + bob * 0.5],
          [8 + sway * 0.3, 18 + bob * 0.5],
          [-8 + sway * 0.3, 18 + bob * 0.5],
          [-22 + sway * 0.4, 28 + bob * 0.5],
        ],
        wimpleShade,
        INK,
        3.6,
      );
      spLine(ctx, 0, -28 + bob * 0.9, 0, -8 + bob * 0.8, steel, 3.4);
      spLine(ctx, -6, -21 + bob * 0.9, 6, -21 + bob * 0.9, steel, 3.4);
    }
    // Tied waist cord belt
    spLine(ctx, -28, 4 + bob * 0.7, 28, 4 + bob * 0.7, wimpleShade, 4.4);
    spLine(ctx, 0, 4 + bob * 0.7, -8 + sway * 0.25, 34 + bob * 0.5, wimpleShade, 3.0);
    spLine(ctx, 0, 4 + bob * 0.7, 8 + sway * 0.25, 38 + bob * 0.5, wimpleShade, 3.0);
  } else {
    // Graceful pale torso + sculpted shoulders
    spPoly(
      ctx,
      [
        [-32, -46 + bob],
        [32, -46 + bob],
        [24, 6 + bob * 0.6],
        [34, 24 + bob * 0.4],
        [-34, 24 + bob * 0.4],
        [-24, 6 + bob * 0.6],
      ],
      skin,
      INK,
      4.6,
    );
    // Subtle waist/collarbone shading
    if (!isBack) {
      spLine(ctx, -18, -38 + bob, -5, -35 + bob, skinShade, 2.4);
      spLine(ctx, 18, -38 + bob, 5, -35 + bob, skinShade, 2.4);
      spLine(ctx, 0, -32 + bob, 0, -20 + bob * 0.9, gold, 2.2);
      spFourPointStar(ctx, 0, -18 + bob * 0.9, 3.8, frost);
      // Ivory-and-frost-cyan halter bikini top w/ obsidian trim
      spPoly(ctx, [[-25, -31 + bob], [-4, -27 + bob], [-6, -12 + bob * 0.85], [-26, -15 + bob * 0.85]], wimple, INK, 3.8);
      spPoly(ctx, [[25, -31 + bob], [4, -27 + bob], [6, -12 + bob * 0.85], [26, -15 + bob * 0.85]], wimple, INK, 3.8);
      spLine(ctx, -22, -16 + bob * 0.85, -8, -14 + bob * 0.85, frost, 3.4);
      spLine(ctx, 8, -14 + bob * 0.85, 22, -16 + bob * 0.85, frost, 3.4);
      spLine(ctx, -18, -31 + bob, -8, -46 + bob, habit, 3.0);
      spLine(ctx, 18, -31 + bob, 8, -46 + bob, habit, 3.0);
      spEllipse(ctx, 0, -18 + bob * 0.85, 4.0, 4.0, ember, INK, 2.0);
      // Bikini bottom w/ obsidian side ties & frost trim
      spPoly(
        ctx,
        [
          [-32, 10 + bob * 0.5],
          [32, 10 + bob * 0.5],
          [16, 26 + bob * 0.4],
          [0, 32 + bob * 0.4],
          [-16, 26 + bob * 0.4],
        ],
        wimple,
        INK,
        4.0,
      );
      spLine(ctx, -28, 13 + bob * 0.5, 28, 13 + bob * 0.5, frost, 3.0);
      spEllipse(ctx, -32, 12 + bob * 0.5, 4.0, 3.0, ember, INK, 1.8);
      spEllipse(ctx, 32, 12 + bob * 0.5, 4.0, 3.0, ember, INK, 1.8);
    } else {
      // Back view: slender spine shade, tied halter strap & back bow knot
      spLine(ctx, 0, -40 + bob, 0, 10 + bob * 0.6, skinShade, 2.6);
      spLine(ctx, -24, -22 + bob * 0.9, 24, -22 + bob * 0.9, habit, 3.4);
      spPoly(ctx, [[0, -22 + bob * 0.9], [-12, -28 + bob * 0.9], [-9, -15 + bob * 0.9]], frost, INK, 2.6);
      spPoly(ctx, [[0, -22 + bob * 0.9], [12, -28 + bob * 0.9], [9, -15 + bob * 0.9]], frost, INK, 2.6);
      spEllipse(ctx, 0, -22 + bob * 0.9, 3.6, 3.6, ember, INK, 1.8);
      spPoly(
        ctx,
        [
          [-32, 10 + bob * 0.5],
          [32, 10 + bob * 0.5],
          [22, 28 + bob * 0.4],
          [0, 24 + bob * 0.4],
          [-22, 28 + bob * 0.4],
        ],
        wimple,
        INK,
        4.0,
      );
      spLine(ctx, -28, 13 + bob * 0.5, 28, 13 + bob * 0.5, frost, 3.0);
    }
  }

  // ---- Arms gripping the dual scythes ----
  const armSleeve = sh ? skin : habitMid;
  spPoly(
    ctx,
    [
      [frostDir * 28, -42 + bob],
      [frostDir * 44, -36 + bob],
      [frostDir * 56, -8 + bob * 0.8],
      [frostDir * 44, -4 + bob * 0.8],
    ],
    armSleeve,
    INK,
    4.2,
  );
  spEllipse(ctx, frostDir * 50, -6 + bob * 0.8, 7.5, 7.0, skin, INK, 3.4);

  spPoly(
    ctx,
    [
      [flameDir * 28, -42 + bob],
      [flameDir * 44, -36 + bob],
      [flameDir * 52, -16 + bob * 0.8],
      [flameDir * 40, -12 + bob * 0.8],
    ],
    armSleeve,
    INK,
    4.2,
  );
  spEllipse(ctx, flameDir * 46, -14 + bob * 0.8, 7.5, 7.0, skin, INK, 3.4);

  // ---- Head, Hood (normal) OR Silver-White Hair + Frost Lily (shiny) ----
  spEllipse(ctx, 0, -76 + bob, 28, 28, skin, INK, 4.6);

  if (!sh) {
    // Peaked Ariandel hooded nun habit wrapping around face
    spPoly(
      ctx,
      [
        [-38, -56 + bob],
        [-36, -98 + bob],
        [0, -124 + bob],
        [36, -98 + bob],
        [38, -56 + bob],
        [24, -44 + bob],
        [22, -74 + bob],
        [0, -94 + bob],
        [-22, -74 + bob],
        [-24, -44 + bob],
      ],
      isBack ? habit : habit,
      INK,
      4.8,
    );
    if (!isBack) {
      // Crisp pale ivory wimple framing cheeks
      spLine(ctx, -23, -72 + bob, -20, -48 + bob, wimple, 4.0);
      spLine(ctx, 23, -72 + bob, 20, -48 + bob, wimple, 4.0);
      spLine(ctx, -18, -94 + bob, 0, -108 + bob, habitMid, 3.0);
      spLine(ctx, 18, -94 + bob, 0, -108 + bob, habitMid, 3.0);
      // Serene cold gaze beneath deep hood shadow
      spEllipse(ctx, -11, -72 + bob, 7.2, 6.2, '#ffffff', INK, 3.0);
      spEllipse(ctx, 11, -72 + bob, 7.2, 6.2, '#ffffff', INK, 3.0);
      spEllipse(ctx, -11, -71 + bob, 4.6, 5.2, frost, null);
      spEllipse(ctx, 11, -71 + bob, 4.6, 5.2, frost, null);
      spPx(ctx, -13, -75 + bob, 3, 3, '#ffffff');
      spPx(ctx, 9, -75 + bob, 3, 3, '#ffffff');
      spLine(ctx, -20, -79 + bob, -4, -76 + bob, INK, 4.2);
      spLine(ctx, 4, -76 + bob, 20, -79 + bob, INK, 4.2);
      spLine(ctx, -5, -59 + bob, 6, -59 + bob, '#a16268', 3.0);
    } else {
      // Back hood seam & draped fold highlights
      spLine(ctx, 0, -120 + bob, 0, -52 + bob, habitMid, 3.4);
      spLine(ctx, -24, -92 + bob, -18, -56 + bob, habitShade, 3.0);
      spLine(ctx, 24, -92 + bob, 18, -56 + bob, habitShade, 3.0);
    }
  } else {
    // Shiny unhooded crown silver hair + wispy parted bangs + frost-lily clip
    spPoly(
      ctx,
      [
        [-32, -74 + bob],
        [-31, -102 + bob],
        [0, -112 + bob],
        [31, -102 + bob],
        [32, -74 + bob],
        [18, -88 + bob],
        [0, -86 + bob],
        [-18, -88 + bob],
      ],
      hair,
      INK,
      4.4,
    );
    spLine(ctx, -18, -98 + bob, 0, -104 + bob, hairHi, 3.8);
    spLine(ctx, 6, -102 + bob, 22, -96 + bob, hairHi, 3.4);
    if (!isBack) {
      // Side framing silver locks
      spPoly(ctx, [[-31, -76 + bob], [-22, -74 + bob], [-26, -34 + bob], [-35, -42 + bob]], hair, INK, 3.4);
      spPoly(ctx, [[31, -76 + bob], [22, -74 + bob], [26, -34 + bob], [35, -42 + bob]], hair, INK, 3.4);
      // Frost-lily summer hair clip
      spFourPointStar(ctx, 24, -92 + bob, 9.5, frostBright);
      spEllipse(ctx, 24, -92 + bob, 3.6, 3.6, ember, INK, 1.8);
      // Serene icy eyes & faint rose blush
      spEllipse(ctx, -11, -72 + bob, 7.6, 6.8, '#ffffff', INK, 3.0);
      spEllipse(ctx, 11, -72 + bob, 7.6, 6.8, '#ffffff', INK, 3.0);
      spEllipse(ctx, -11, -71 + bob, 5.0, 5.6, frost, null);
      spEllipse(ctx, 11, -71 + bob, 5.0, 5.6, frost, null);
      spPx(ctx, -13, -75 + bob, 3, 3, '#ffffff');
      spPx(ctx, 9, -75 + bob, 3, 3, '#ffffff');
      spLine(ctx, -20, -79 + bob, -4, -76 + bob, INK, 4.4);
      spLine(ctx, 4, -76 + bob, 20, -79 + bob, INK, 4.4);
      spEllipse(ctx, -17, -62 + bob, 5.0, 2.8, '#fda4af', null);
      spEllipse(ctx, 17, -62 + bob, 5.0, 2.8, '#fda4af', null);
      spLine(ctx, -5, -58 + bob, 6, -59 + bob, '#b55666', 3.0);
    } else {
      spPoly(
        ctx,
        [
          [-32, -78 + bob],
          [32, -78 + bob],
          [34, -36 + bob],
          [0, -26 + bob],
          [-34, -36 + bob],
        ],
        hair,
        INK,
        4.4,
      );
      spFourPointStar(ctx, 22, -88 + bob, 8.5, frostBright);
      spEllipse(ctx, 22, -88 + bob, 3.2, 3.2, ember, INK, 1.8);
      spLine(ctx, -14, -92 + bob, -14, -36 + bob, hairShade, 3.0);
      spLine(ctx, 14, -92 + bob, 14, -36 + bob, hairShade, 3.0);
    }
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 2. KHAN MAYKR — Ruler of Urdak (4x Rig)
// ---------------------------------------------------------------------------
export const drawKhanMaykrUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.2) * 3.4;
  const wingFlap = Math.sin(t * 1.9) * 5.2;
  const sway = Math.sin(t * 1.7) * 4.2;
  const pulse = Math.sin(t * 4.4);

  const skin = sh ? '#f1f5f9' : '#e2e8f0';
  const skinShade = '#94a3b8';

  const porcelain = sh ? '#f8fafc' : '#f1f5f9';
  const porcelainShade = '#cbd5e1';
  const gold = sh ? '#fbbf24' : '#eab308';
  const goldDark = '#a16207';
  const goldHi = '#fef08a';
  const crimson = sh ? '#f43f5e' : '#dc2626';
  const maykrBlue = sh ? '#22d3ee' : '#38bdf8';
  const maykrCore = '#e0f2fe';
  const hair = '#fef3c7';
  const hairShade = '#d9b56e';

  const staffDir = isBack ? -1 : 1;

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 84, 18, 101, maykrBlue);
  spGlowAura(ctx, 0, -24 + bob, 118, maykrBlue, 0.16);
  spGlowAura(ctx, 0, -56 + bob, 72, gold, 0.14);

  // Rotating Urdak geometric halo turbine behind head/shoulders
  ctx.beginPath();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4.4;
  ctx.ellipse(0, -78 + bob, 56 + pulse * 1.5, 56 + pulse * 1.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = maykrBlue;
  ctx.lineWidth = 2.8;
  ctx.ellipse(0, -78 + bob, 42, 42, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + t * 0.45;
    const rx = Math.cos(ang) * 56;
    const ry = Math.sin(ang) * 56;
    spEllipse(ctx, rx, -78 + bob + ry, 5.0, 5.0, i % 2 === 0 ? goldHi : maykrBlue, INK, 2.0);
  }

  // ---- Wide 3-Tier Articulated Maykr Seraph Wings ----
  for (const dir of [-1, 1] as const) {
    // Upper soaring pinion
    spPoly(
      ctx,
      [
        [dir * 26, -44 + bob],
        [dir * 102, -98 + bob + wingFlap],
        [dir * 124, -76 + bob + wingFlap * 1.15],
        [dir * 78, -32 + bob + wingFlap * 0.6],
        [dir * 30, -26 + bob],
      ],
      porcelain,
      INK,
      4.6,
    );
    spLine(
      ctx,
      dir * 38,
      -42 + bob,
      dir * 112,
      -78 + bob + wingFlap,
      gold,
      4.2,
    );
    spLine(
      ctx,
      dir * 46,
      -34 + bob,
      dir * 96,
      -58 + bob + wingFlap * 0.8,
      maykrBlue,
      3.0,
    );

    // Mid sweeping pinion
    spPoly(
      ctx,
      [
        [dir * 28, -28 + bob],
        [dir * 112, -46 + bob + wingFlap * 0.7],
        [dir * 118, -20 + bob + wingFlap * 0.85],
        [dir * 66, -2 + bob + wingFlap * 0.45],
        [dir * 28, -8 + bob],
      ],
      porcelainShade,
      INK,
      4.4,
    );
    spLine(
      ctx,
      dir * 38,
      -20 + bob,
      dir * 108,
      -28 + bob + wingFlap * 0.75,
      maykrBlue,
      3.2,
    );

    // Lower trailing wing vane
    spPoly(
      ctx,
      [
        [dir * 26, -6 + bob],
        [dir * 90, 4 + bob + wingFlap * 0.45],
        [dir * 80, 32 + bob + wingFlap * 0.5],
        [dir * 44, 24 + bob + wingFlap * 0.3],
        [dir * 24, 12 + bob],
      ],
      porcelain,
      INK,
      4.2,
    );
    spLine(
      ctx,
      dir * 34,
      6 + bob,
      dir * 78,
      20 + bob + wingFlap * 0.45,
      gold,
      3.4,
    );
  }

  // ---- Orbital Judgment Staff ----
  const sx = staffDir * 72;
  spLine(ctx, sx, 98, sx + staffDir * 4, -104 + bob * 0.6, goldDark, 7.2);
  spLine(ctx, sx, 98, sx + staffDir * 4, -104 + bob * 0.6, gold, 3.2);
  // Staff diamond crown emitter
  spPoly(
    ctx,
    [
      [sx + staffDir * 4, -130 + bob * 0.6],
      [sx + staffDir * 20, -104 + bob * 0.6],
      [sx + staffDir * 4, -84 + bob * 0.6],
      [sx - staffDir * 12, -104 + bob * 0.6],
    ],
    porcelain,
    INK,
    4.2,
  );
  spEllipse(ctx, sx + staffDir * 4, -106 + bob * 0.6, 8.0 + pulse * 1.2, 8.0 + pulse * 1.2, maykrBlue, INK, 2.4);
  spFourPointStar(ctx, sx + staffDir * 4, -106 + bob * 0.6, 12.0 + pulse * 2.5, maykrCore);

  // ---- Back cape / translucent solar-aqua sarong (shiny) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-30, 12 + bob * 0.6],
        [30, 12 + bob * 0.6],
        [52 + sway * 0.4, 88],
        [18 + sway * 0.25, 96],
        [0, 82],
        [-18 + sway * 0.25, 96],
        [-52 + sway * 0.4, 88],
      ],
      crimson,
      INK,
      4.4,
    );
    spLine(ctx, -38 + sway * 0.3, 82, -18 + sway * 0.25, 90, gold, 3.6);
    spLine(ctx, 38 + sway * 0.3, 82, 18 + sway * 0.25, 90, gold, 3.6);
  } else {
    // Flowing pearl-blonde wavy hair back cascade
    spPoly(
      ctx,
      [
        [-34, -96 + bob],
        [34, -96 + bob],
        [46 + sway * 0.7, 16 + bob * 0.5],
        [24 + sway * 0.5, 42 + bob * 0.4],
        [0, 28 + bob * 0.4],
        [-24 + sway * 0.5, 42 + bob * 0.4],
        [-46 + sway * 0.7, 16 + bob * 0.5],
      ],
      hair,
      INK,
      4.4,
    );
    spLine(ctx, -20, -56 + bob, -28 + sway * 0.5, 28 + bob * 0.4, hairShade, 3.0);
    spLine(ctx, 20, -56 + bob, 28 + sway * 0.5, 28 + bob * 0.4, hairShade, 3.0);
    // Translucent sky-cyan seraphic beach sarong
    spPoly(
      ctx,
      [
        [-36, 16 + bob * 0.5],
        [-16, 14 + bob * 0.5],
        [-34 + sway * 0.75, 86],
        [-64 + sway, 70],
      ],
      'rgba(34, 211, 238, 0.42)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [36, 16 + bob * 0.5],
        [16, 14 + bob * 0.5],
        [34 + sway * 0.75, 86],
        [64 + sway, 70],
      ],
      'rgba(254, 240, 138, 0.36)',
      INK,
      3.8,
    );
  }

  // ---- Lower robes / sculpted legs & gilded heels (flush at y = 100) ----
  if (!sh) {
    // Tapered ceremonial fluted Maykr armored gown
    spPoly(
      ctx,
      [
        [-30, 6 + bob * 0.6],
        [30, 6 + bob * 0.6],
        [44, 92],
        [18, 98],
        [0, 92],
        [-18, 98],
        [-44, 92],
      ],
      porcelain,
      INK,
      4.8,
    );
    spLine(ctx, 0, 8 + bob * 0.6, 0, 90, gold, 4.6);
    spLine(ctx, -20, 12 + bob * 0.6, -28, 92, porcelainShade, 3.2);
    spLine(ctx, 20, 12 + bob * 0.6, 28, 92, porcelainShade, 3.2);
    // Urdak base greaves touching ground cleanly at y = 100
    spPoly(ctx, [[-34, 90], [-10, 90], [-8, 100], [-36, 100]], gold, INK, 4.2);
    spPoly(ctx, [[10, 90], [34, 90], [36, 100], [8, 100]], gold, INK, 4.2);
  } else {
    spPoly(ctx, [[-33, 18 + bob * 0.4], [-9, 18 + bob * 0.4], [-13, 86], [-29, 86]], skin, INK, 4.6);
    spPoly(ctx, [[9, 18 + bob * 0.4], [33, 18 + bob * 0.4], [29, 86], [13, 86]], skinShade, INK, 4.6);
    spLine(ctx, -24, 28, -22, 68, '#ffffff', 2.8);
    spLine(ctx, 12, 34, 30, 38, gold, 2.8);
    // White-gold strapped wedges flush at y = 100
    for (const dir of [-1, 1] as const) {
      const lx = dir * 21;
      spPoly(
        ctx,
        [
          [lx - 11, 84],
          [lx + 11, 84],
          [lx + 14, 100],
          [lx - 14, 100],
        ],
        porcelain,
        INK,
        4.2,
      );
      spLine(ctx, lx - 14, 95, lx + 14, 95, gold, 4.0);
      spLine(ctx, lx - 8, 86, lx + 8, 86, maykrBlue, 2.6);
    }
  }

  // ---- Torso: Fluted Maykr armor (normal) OR porcelain & gold filigree bikini (shiny) ----
  if (!sh) {
    spPoly(
      ctx,
      [
        [-38, -48 + bob],
        [38, -48 + bob],
        [24, 8 + bob * 0.6],
        [34, 18 + bob * 0.6],
        [-34, 18 + bob * 0.6],
        [-24, 8 + bob * 0.6],
      ],
      porcelain,
      INK,
      4.8,
    );
    // Ornate golden pectoral collar
    spPoly(
      ctx,
      [
        [-36, -46 + bob],
        [36, -46 + bob],
        [24, -22 + bob * 0.85],
        [0, -10 + bob * 0.8],
        [-24, -22 + bob * 0.85],
      ],
      gold,
      INK,
      4.2,
    );
    if (!isBack) {
      // Glowing cyan Urdak sternum core orb
      spEllipse(ctx, 0, -24 + bob * 0.85, 11, 12, maykrBlue, INK, 3.6);
      spFourPointStar(ctx, 0, -24 + bob * 0.85, 8.5, maykrCore);
    } else {
      // Dorsal spine pylon & golden core ring
      spVbox(ctx, -8, -40 + bob, 16, 46, goldDark, INK);
      spEllipse(ctx, 0, -18 + bob * 0.85, 8, 8, maykrBlue, INK, 3.0);
    }
    // Floating ceremonial shoulder pauldrons
    for (const dir of [-1, 1] as const) {
      spPoly(
        ctx,
        [
          [dir * 28, -56 + bob],
          [dir * 58, -46 + bob],
          [dir * 48, -22 + bob * 0.9],
          [dir * 26, -28 + bob * 0.9],
        ],
        porcelain,
        INK,
        4.4,
      );
      spLine(ctx, dir * 32, -48 + bob, dir * 50, -40 + bob, gold, 3.8);
    }
  } else {
    // Sleek alabaster torso
    spPoly(
      ctx,
      [
        [-32, -46 + bob],
        [32, -46 + bob],
        [23, 6 + bob * 0.6],
        [34, 24 + bob * 0.4],
        [-34, 24 + bob * 0.4],
        [-23, 6 + bob * 0.6],
      ],
      skin,
      INK,
      4.6,
    );
    if (!isBack) {
      // Filigree porcelain-and-solar-gold halter bikini top w/ cyan core gems
      spPoly(ctx, [[-25, -31 + bob], [-4, -27 + bob], [-6, -12 + bob * 0.85], [-26, -15 + bob * 0.85]], porcelain, INK, 3.8);
      spPoly(ctx, [[25, -31 + bob], [4, -27 + bob], [6, -12 + bob * 0.85], [26, -15 + bob * 0.85]], porcelain, INK, 3.8);
      spLine(ctx, -22, -16 + bob * 0.85, -8, -14 + bob * 0.85, gold, 3.6);
      spLine(ctx, 8, -14 + bob * 0.85, 22, -16 + bob * 0.85, gold, 3.6);
      spLine(ctx, -18, -31 + bob, -8, -46 + bob, gold, 3.2);
      spLine(ctx, 18, -31 + bob, 8, -46 + bob, gold, 3.2);
      spEllipse(ctx, 0, -19 + bob * 0.85, 5.2, 5.2, maykrBlue, INK, 2.2);
      spPx(ctx, -2, -21 + bob * 0.85, 3, 3, maykrCore);
      // Matching bottom w/ golden hip-chain
      spPoly(
        ctx,
        [
          [-32, 10 + bob * 0.5],
          [32, 10 + bob * 0.5],
          [16, 26 + bob * 0.4],
          [0, 32 + bob * 0.4],
          [-16, 26 + bob * 0.4],
        ],
        porcelain,
        INK,
        4.0,
      );
      spLine(ctx, -28, 12 + bob * 0.5, 28, 12 + bob * 0.5, gold, 3.4);
      spEllipse(ctx, 0, 14 + bob * 0.5, 4.0, 4.0, maykrBlue, INK, 1.8);
    } else {
      spLine(ctx, 0, -40 + bob, 0, 10 + bob * 0.6, skinShade, 2.6);
      spLine(ctx, -24, -22 + bob * 0.9, 24, -22 + bob * 0.9, gold, 3.4);
      spPoly(ctx, [[0, -22 + bob * 0.9], [-12, -28 + bob * 0.9], [-10, -15 + bob * 0.9]], maykrBlue, INK, 2.6);
      spPoly(ctx, [[0, -22 + bob * 0.9], [12, -28 + bob * 0.9], [10, -15 + bob * 0.9]], maykrBlue, INK, 2.6);
      spEllipse(ctx, 0, -22 + bob * 0.9, 3.8, 3.8, goldHi, INK, 1.8);
      spPoly(
        ctx,
        [
          [-32, 10 + bob * 0.5],
          [32, 10 + bob * 0.5],
          [22, 28 + bob * 0.4],
          [0, 24 + bob * 0.4],
          [-22, 28 + bob * 0.4],
        ],
        porcelain,
        INK,
        4.0,
      );
      spLine(ctx, -28, 12 + bob * 0.5, 28, 12 + bob * 0.5, gold, 3.4);
    }
  }

  // ---- Arms + golden bracers ----
  const armFill = sh ? skin : porcelainShade;
  spPoly(
    ctx,
    [
      [staffDir * 30, -38 + bob],
      [staffDir * 44, -32 + bob],
      [staffDir * 68, -14 + bob * 0.8],
      [staffDir * 58, -4 + bob * 0.8],
    ],
    armFill,
    INK,
    4.2,
  );
  spLine(ctx, staffDir * 52, -20 + bob * 0.8, staffDir * 64, -10 + bob * 0.8, gold, 4.2);
  spEllipse(ctx, staffDir * 66, -10 + bob * 0.8, 7.5, 7.5, sh ? skin : porcelain, INK, 3.4);

  const offDir = -staffDir;
  spPoly(
    ctx,
    [
      [offDir * 30, -38 + bob],
      [offDir * 44, -32 + bob],
      [offDir * 54, -2 + bob * 0.7],
      [offDir * 40, 2 + bob * 0.7],
    ],
    armFill,
    INK,
    4.2,
  );
  spLine(ctx, offDir * 40, -14 + bob * 0.8, offDir * 52, -10 + bob * 0.8, gold, 3.8);
  spEllipse(ctx, offDir * 48, 2 + bob * 0.7, 7.0, 7.0, sh ? skin : porcelain, INK, 3.2);

  // ---- Head: Iconic Cathedral Crown Helm (normal) OR unmasked seraph (shiny) ----
  if (!sh) {
    // Sweeping porcelain-and-gold Maykr cathedral miter helm
    spPoly(
      ctx,
      [
        [-28, -58 + bob],
        [-32, -88 + bob],
        [-14, -112 + bob],
        [0, -138 + bob],
        [14, -112 + bob],
        [32, -88 + bob],
        [28, -58 + bob],
        [0, -48 + bob],
      ],
      porcelain,
      INK,
      4.8,
    );
    spLine(ctx, 0, -134 + bob, 0, -56 + bob, gold, 4.2);
    spLine(ctx, -20, -96 + bob, 0, -124 + bob, gold, 3.2);
    spLine(ctx, 20, -96 + bob, 0, -124 + bob, gold, 3.2);
    if (!isBack) {
      // Dark obsidian faceplate slit + glowing cerulean ocular core
      spPoly(
        ctx,
        [
          [-18, -68 + bob],
          [0, -82 + bob],
          [18, -68 + bob],
          [12, -56 + bob],
          [0, -52 + bob],
          [-12, -56 + bob],
        ],
        '#0f172a',
        INK,
        3.6,
      );
      spEllipse(ctx, 0, -68 + bob, 6.2, 7.2, maykrBlue, null);
      spPx(ctx, -2, -71 + bob, 4, 4, maykrCore);
      spLine(ctx, -12, -66 + bob, -6, -68 + bob, maykrBlue, 2.6);
      spLine(ctx, 6, -68 + bob, 12, -66 + bob, maykrBlue, 2.6);
    } else {
      spEllipse(ctx, 0, -84 + bob, 8, 8, maykrBlue, INK, 3.0);
    }
  } else {
    spEllipse(ctx, 0, -76 + bob, 27, 27, skin, INK, 4.6);
    spPoly(
      ctx,
      [
        [-31, -74 + bob],
        [-30, -100 + bob],
        [0, -110 + bob],
        [30, -100 + bob],
        [31, -74 + bob],
        [18, -88 + bob],
        [0, -86 + bob],
        [-18, -88 + bob],
      ],
      hair,
      INK,
      4.4,
    );
    // Golden ear-fins & sleek crown diadem
    spPoly(ctx, [[-26, -80 + bob], [-42, -96 + bob], [-28, -66 + bob]], gold, INK, 3.2);
    spPoly(ctx, [[26, -80 + bob], [42, -96 + bob], [28, -66 + bob]], gold, INK, 3.2);
    spLine(ctx, -20, -98 + bob, 20, -98 + bob, goldHi, 3.8);
    if (!isBack) {
      spEllipse(ctx, -11, -72 + bob, 7.4, 6.6, '#ffffff', INK, 3.0);
      spEllipse(ctx, 11, -72 + bob, 7.4, 6.6, '#ffffff', INK, 3.0);
      spEllipse(ctx, -11, -71 + bob, 4.8, 5.4, maykrBlue, null);
      spEllipse(ctx, 11, -71 + bob, 4.8, 5.4, maykrBlue, null);
      spPx(ctx, -13, -75 + bob, 3, 3, '#ffffff');
      spPx(ctx, 9, -75 + bob, 3, 3, '#ffffff');
      spLine(ctx, -19, -79 + bob, -4, -76 + bob, INK, 4.2);
      spLine(ctx, 4, -76 + bob, 19, -79 + bob, INK, 4.2);
      spLine(ctx, -5, -59 + bob, 6, -59 + bob, '#94a3b8', 3.0);
    } else {
      spPoly(
        ctx,
        [
          [-31, -78 + bob],
          [31, -78 + bob],
          [32, -38 + bob],
          [0, -28 + bob],
          [-32, -38 + bob],
        ],
        hair,
        INK,
        4.4,
      );
      spLine(ctx, -14, -92 + bob, -14, -38 + bob, hairShade, 3.0);
      spLine(ctx, 14, -92 + bob, 14, -38 + bob, hairShade, 3.0);
    }
  }

  ctx.restore();
};

// ---------------------------------------------------------------------------
// 3. SISTERS OF BATTLE — Mantis Lords / Triple Honor (4x Rig)
// ---------------------------------------------------------------------------
function drawMantisSister(
  ctx: CanvasRenderingContext2D,
  cx: number,
  scale: number,
  yOffset: number,
  sh: boolean,
  isBack: boolean,
  bob: number,
  sway: number,
  isLead: boolean,
  dir: number,
): void {
  const chitin = sh ? '#1e293b' : '#18181b';
  const chitinHi = sh ? '#475569' : '#3f3f46';
  const ivory = sh ? '#f8fafc' : '#e5e7eb';
  const ivoryShade = '#cbd5e1';
  const cloak = sh ? '#059669' : '#15803d';
  const cloakMid = sh ? '#10b981' : '#16a34a';
  const cloakDark = '#064e3b';
  const emerald = sh ? '#6ee7b7' : '#4ade80';
  const gold = '#facc15';
  const goldHi = '#fef08a';
  const lance = sh ? '#fef9c3' : '#f1f5f9';

  ctx.save();
  ctx.translate(cx, yOffset);
  ctx.scale(scale, scale);

  // ---- Back sweeping ivory needle lance ----
  const lx = isLead ? -58 : dir * 48;
  spLine(ctx, lx - (isLead ? -14 : dir * 24), 84, lx + (isLead ? 12 : dir * 16), -114 + bob, '#334155', 6.4);
  spLine(ctx, lx - (isLead ? -14 : dir * 24), 84, lx + (isLead ? 12 : dir * 16), -114 + bob, lance, 3.4);
  spPoly(
    ctx,
    [
      [lx + (isLead ? 12 : dir * 16), -140 + bob],
      [lx + (isLead ? 22 : dir * 26), -104 + bob],
      [lx + (isLead ? 2 : dir * 6), -104 + bob],
    ],
    lance,
    INK,
    3.8,
  );
  spLine(
    ctx,
    lx + (isLead ? 12 : dir * 16),
    -134 + bob,
    lx + (isLead ? 12 : dir * 16),
    -108 + bob,
    emerald,
    2.6,
  );

  // ---- Back flowing mantle / scalloped seafoam sarong (shiny) ----
  if (!sh || !isLead) {
    spPoly(
      ctx,
      [
        [-32, -38 + bob],
        [32, -38 + bob],
        [52 + sway * 0.6, 56],
        [24 + sway * 0.4, 34],
        [0, 62],
        [-24 + sway * 0.4, 34],
        [-52 + sway * 0.6, 56],
      ],
      isBack ? cloak : cloakDark,
      INK,
      4.4,
    );
    if (sh) {
      spLine(ctx, -40 + sway * 0.4, 46, 0, 56, gold, 3.2);
      spLine(ctx, 40 + sway * 0.4, 46, 0, 56, gold, 3.2);
    }
  } else {
    // Lead sister shiny scalloped translucent seafoam sarong
    spPoly(
      ctx,
      [
        [-34, 14 + bob * 0.5],
        [-14, 12 + bob * 0.5],
        [-32 + sway * 0.8, 78],
        [-62 + sway, 62],
      ],
      'rgba(16, 185, 129, 0.46)',
      INK,
      3.8,
    );
    spPoly(
      ctx,
      [
        [34, 14 + bob * 0.5],
        [14, 12 + bob * 0.5],
        [32 + sway * 0.8, 78],
        [62 + sway, 62],
      ],
      'rgba(110, 231, 183, 0.44)',
      INK,
      3.8,
    );
    spLine(ctx, -32, 20 + bob * 0.4, -54 + sway * 0.85, 62, goldHi, 2.2);
    spLine(ctx, 32, 20 + bob * 0.4, 54 + sway * 0.85, 62, goldHi, 2.2);
  }

  // ---- Graceful chitin legs planted strictly flush at y = 100 ----
  spPoly(ctx, [[-24, 22 + bob * 0.4], [-8, 22 + bob * 0.4], [-14, 96], [-22, 100]], chitin, INK, 4.2);
  spPoly(ctx, [[8, 22 + bob * 0.4], [24, 22 + bob * 0.4], [22, 100], [14, 96]], chitin, INK, 4.2);
  spLine(ctx, -18, 30, -16, 84, chitinHi, 2.4);
  spLine(ctx, 18, 30, 16, 84, chitinHi, 2.4);

  // ---- Slender noble torso ----
  spPoly(
    ctx,
    [
      [-26, -42 + bob],
      [26, -42 + bob],
      [18, 6 + bob * 0.6],
      [28, 24 + bob * 0.4],
      [-28, 24 + bob * 0.4],
      [-18, 6 + bob * 0.6],
    ],
    chitin,
    INK,
    4.6,
  );

  if (!sh) {
    // Sharp emerald noble capelet collar & chest crest
    spPoly(
      ctx,
      [
        [-34, -44 + bob],
        [34, -44 + bob],
        [24, -12 + bob * 0.85],
        [0, -2 + bob * 0.8],
        [-24, -12 + bob * 0.85],
      ],
      cloakMid,
      INK,
      4.2,
    );
    spLine(ctx, 0, -40 + bob, 0, -6 + bob * 0.8, emerald, 3.0);
    if (isBack) {
      // Crossed dorsal mantis wing-plate ridge
      spPoly(ctx, [[-20, -24 + bob], [-6, -34 + bob], [-4, 16 + bob * 0.6], [-24, 8 + bob * 0.6]], cloakDark, INK, 3.2);
      spPoly(ctx, [[20, -24 + bob], [6, -34 + bob], [4, 16 + bob * 0.6], [24, 8 + bob * 0.6]], cloakDark, INK, 3.2);
      spLine(ctx, -16, -28 + bob, 16, 8 + bob * 0.6, gold, 2.6);
      spLine(ctx, 16, -28 + bob, -16, 8 + bob * 0.6, gold, 2.6);
    }
  } else {
    // Jade-emerald & pearl-gold halter bikini + golden collar ring
    spLine(ctx, -16, -39 + bob, 16, -39 + bob, gold, 3.4);
    if (!isBack) {
      spPoly(ctx, [[-22, -29 + bob], [-3, -25 + bob], [-5, -10 + bob * 0.85], [-23, -13 + bob * 0.85]], cloakMid, INK, 3.6);
      spPoly(ctx, [[22, -29 + bob], [3, -25 + bob], [5, -10 + bob * 0.85], [23, -13 + bob * 0.85]], cloakMid, INK, 3.6);
      spLine(ctx, -20, -14 + bob * 0.85, -7, -12 + bob * 0.85, gold, 3.2);
      spLine(ctx, 7, -12 + bob * 0.85, 20, -14 + bob * 0.85, gold, 3.2);
      spEllipse(ctx, 0, -17 + bob * 0.85, 4.0, 4.0, gold, INK, 1.8);
      spEllipse(ctx, 0, 12 + bob * 0.5, 3.2, 3.2, emerald, INK, 1.6);
      // Bikini bottom
      spPoly(
        ctx,
        [
          [-26, 12 + bob * 0.5],
          [26, 12 + bob * 0.5],
          [14, 26 + bob * 0.4],
          [0, 30 + bob * 0.4],
          [-14, 26 + bob * 0.4],
        ],
        cloakMid,
        INK,
        3.8,
      );
      spLine(ctx, -24, 14 + bob * 0.5, 24, 14 + bob * 0.5, gold, 3.0);
    } else {
      spLine(ctx, -22, -20 + bob * 0.9, 22, -20 + bob * 0.9, gold, 3.4);
      spPoly(ctx, [[0, -20 + bob * 0.9], [-11, -26 + bob * 0.9], [-9, -13 + bob * 0.9]], emerald, INK, 2.6);
      spPoly(ctx, [[0, -20 + bob * 0.9], [11, -26 + bob * 0.9], [9, -13 + bob * 0.9]], emerald, INK, 2.6);
      spEllipse(ctx, 0, -20 + bob * 0.9, 3.4, 3.4, goldHi, INK, 1.8);
      spPoly(
        ctx,
        [
          [-26, 12 + bob * 0.5],
          [26, 12 + bob * 0.5],
          [18, 28 + bob * 0.4],
          [0, 22 + bob * 0.4],
          [-18, 28 + bob * 0.4],
        ],
        cloakMid,
        INK,
        3.8,
      );
      spLine(ctx, -24, 14 + bob * 0.5, 24, 14 + bob * 0.5, gold, 3.0);
    }
  }

  // ---- Forearms / mantis scythe-claws ----
  spPoly(ctx, [[-26, -34 + bob], [-36, -28 + bob], [-52, -10 + bob * 0.8], [-42, -6 + bob * 0.8]], chitin, INK, 3.8);
  spPoly(ctx, [[26, -34 + bob], [36, -28 + bob], [50, -14 + bob * 0.8], [40, -10 + bob * 0.8]], chitin, INK, 3.8);

  // ---- Iconic Swept Forked Ivory Mantis Horn-Mask ----
  spPoly(
    ctx,
    [
      [-24, -64 + bob],
      [-32, -110 + bob],
      [-48, -142 + bob],
      [-18, -120 + bob],
      [-6, -92 + bob],
      [6, -92 + bob],
      [18, -120 + bob],
      [48, -142 + bob],
      [32, -110 + bob],
      [24, -64 + bob],
      [0, -46 + bob],
    ],
    ivory,
    INK,
    4.6,
  );
  // Subtle forehead chitin ridge shading
  spLine(ctx, -18, -110 + bob, -10, -86 + bob, ivoryShade, 2.8);
  spLine(ctx, 18, -110 + bob, 10, -86 + bob, ivoryShade, 2.8);

  // Shiny floral pearl-gold horn clip
  if (sh) {
    spFourPointStar(ctx, 26, -102 + bob, 8.8, goldHi);
    spEllipse(ctx, 26, -102 + bob, 3.4, 3.4, emerald, INK, 1.8);
  }

  if (!isBack) {
    // Narrow razor-sharp glowing emerald mantis eyes
    spPoly(
      ctx,
      [
        [-19, -72 + bob],
        [-5, -66 + bob],
        [-7, -58 + bob],
        [-20, -64 + bob],
      ],
      INK,
      INK,
      2.4,
    );
    spPoly(
      ctx,
      [
        [19, -72 + bob],
        [5, -66 + bob],
        [7, -58 + bob],
        [20, -64 + bob],
      ],
      INK,
      INK,
      2.4,
    );
    spLine(ctx, -16, -68 + bob, -8, -64 + bob, emerald, 3.4);
    spLine(ctx, 8, -64 + bob, 16, -68 + bob, emerald, 3.4);
  } else {
    // Sleek carved carapace ridge across back of mask
    spLine(ctx, 0, -90 + bob, 0, -52 + bob, ivoryShade, 3.4);
    spLine(ctx, -16, -78 + bob, 0, -64 + bob, chitinHi, 2.6);
    spLine(ctx, 16, -78 + bob, 0, -64 + bob, chitinHi, 2.6);
  }

  ctx.restore();
}

export const drawMantisLordsUpgraded: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.6) * 2.8;
  const sway = Math.sin(t * 2.0) * 4.2;
  const pulse = Math.sin(t * 4.2);

  const emerald = sh ? '#6ee7b7' : '#4ade80';
  const accent = sh ? '#fde047' : '#16a34a';

  ctx.save();
  ctx.scale(0.25, 0.25);

  spGroundShadow(ctx, 102, 19, 101, emerald);
  spGlowAura(ctx, 0, -14 + bob, 120, emerald, 0.14);

  // Subtle Hallownest honor-wind slash arcs & floating spores / seafoam sparks
  spFourPointStar(ctx, -96, -54 + pulse * 5, 6.2, accent);
  spFourPointStar(ctx, 96, -62 - pulse * 5, 6.2, accent);
  spPx(ctx, -56, -112 - pulse * 4, 4, 4, emerald);
  spPx(ctx, 58, -116 + pulse * 4, 4, 4, emerald);

  // Flanking twin honor-guard sisters behind lead mantis
  drawMantisSister(ctx, -64, 0.72, 22, sh, isBack, bob * 0.85, sway * 0.75, false, -1);
  drawMantisSister(ctx, 64, 0.72, 22, sh, isBack, -bob * 0.85, -sway * 0.75, false, 1);

  // Lead center Mantis Lord in foreground (feet flush at y = 100)
  drawMantisSister(ctx, 0, 0.96, 4, sh, isBack, bob, sway, true, -1);

  ctx.restore();
};

export const BESPOKE_SPRITES_BATCH19: Record<string, BespokeSpriteDrawer> = {
  ds_friede: drawSisterFriedeUpgraded,
  dm_boss_khan_maykr: drawKhanMaykrUpgraded,
  hk_boss_mantis_lords: drawMantisLordsUpgraded,
};

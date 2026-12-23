/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack III (Batch 4: +25 Iconic Species)
 * Breaks the 100-sprite milestone! Expands bespoke coverage from 77 -> 102 across
 * fan-favorite Creators & VTubers, Dark Souls bosses, and matte-paper South Park legends.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';
import { drawSisterFriedeUpgraded } from './vectormonSpritesBatch19';
import {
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

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, outline = '#0d111b'): void {
  ctx.fillStyle = outline;
  ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, Math.round(h) + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function tri(ctx: CanvasRenderingContext2D, pts: [number, number][], fill: string, outline = '#0d111b'): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawAsmongold(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.8) * 0.85;
  const hairSway = Math.round(Math.sin(t * 3.4) * 1);
  const browRaise = Math.sin(t * 1.9) > 0.15 ? -2 : 0;
  const sipLift = Math.max(0, Math.sin(t * 1.4 - 0.8)) > 0.7 ? -2 : 0;
  const roachX = Math.round(Math.sin(t * 2.7) * 5);
  const antWiggle = Math.sin(t * 14) > 0 ? -1 : 0;

  // Palette (normal vs shiny OTK Royal Edition)
  const outline = '#0b0e14';
  const skin = '#e7bfa1';
  const skinShade = '#c69573';
  const skinHi = '#f7dcc5';
  const hairBase = '#4b3423';
  const hairDark = '#2b1c12';
  const hairHi = '#6e4e35';
  const shirt = pal.shiny ? '#6d28d9' : '#363c46';
  const shirtDark = pal.shiny ? '#4c1d95' : '#22262e';
  const shirtHi = pal.shiny ? '#8b5cf6' : '#4b5361';
  const jeans = pal.shiny ? '#1e293b' : '#2c3f59';
  const jeansShade = pal.shiny ? '#0f172a' : '#1e2b3d';
  const jeansHi = pal.shiny ? '#334155' : '#3d5575';
  const gold = pal.shiny ? '#fef08a' : '#f5b82e';
  const goldDark = '#b45309';
  const runeGlow = pal.shiny ? '#e879f9' : '#f59e0b';
  const canBody = pal.shiny ? '#f59e0b' : '#8b0d24';
  const canHi = pal.shiny ? '#fde68a' : '#d92646';

  // Subtle grounded contact shadow at y = 26
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(-13, 25, 26, 2);

  // --- OVERSIZED RAID-TIER GREATSWORD (behind silhouette for crisp face read) ---
  ctx.save();
  ctx.translate(isBack ? -12 : -15, -4 + b);
  ctx.rotate(isBack ? -0.34 : -0.22);
  // Blade outline & forged steel bevel
  box(ctx, -3, -30, 6, 38, '#94a3b8', outline);
  r(ctx, -2, -29, 2, 36, '#cbd5e1'); // lit bevel edge
  r(ctx, 1, -29, 2, 36, '#64748b'); // shaded bevel edge
  r(ctx, 0, -24, 1, 27, runeGlow); // fuller rune vein
  // Tip bevel
  tri(ctx, [[-3, -30], [0, -37], [3, -30]], '#cbd5e1', outline);
  r(ctx, -1, -34, 1, 4, '#f8fafc');
  // Gilded crossguard & grip
  box(ctx, -8, 6, 16, 4, gold, outline);
  r(ctx, -7, 6, 14, 1, '#fef08a');
  r(ctx, -7, 9, 14, 1, goldDark);
  r(ctx, -2, 10, 4, 8, '#3b2416');
  box(ctx, -3, 17, 6, 4, gold, outline);
  ctx.restore();

  // --- TALL LANKY LEGS (grounded flush at y = 26) ---
  // Left leg
  box(ctx, -7, 9 + b * 0.25, 6, 14, jeans, outline);
  r(ctx, -6, 11 + b * 0.25, 2, 9, jeansHi);
  r(ctx, -2, 10 + b * 0.25, 1, 12, jeansShade);
  // Right leg
  box(ctx, 1, 9 + b * 0.25, 6, 14, jeans, outline);
  r(ctx, 2, 11 + b * 0.25, 2, 9, jeansHi);
  r(ctx, 6, 10 + b * 0.25, 1, 12, jeansShade);
  // Grounded worn canvas sneakers (feet anchored y = 26)
  box(ctx, -8, 22, 7, 4, '#272c35', outline);
  r(ctx, -8, 25, 7, 1, '#e2e8f0'); // white rubber sole
  r(ctx, -7, 23, 3, 1, '#cbd5e1'); // toe cap
  box(ctx, 1, 22, 7, 4, '#272c35', outline);
  r(ctx, 1, 25, 7, 1, '#e2e8f0');
  r(ctx, 4, 23, 3, 1, '#cbd5e1');

  // --- PLAIN EVERYDAY CHARCOAL T-SHIRT ("Same Shirt" Tribute!) ---
  // Jeans waist + dark leather belt + tiny Kaise silver heart charm
  r(ctx, -7, 8 + b * 0.5, 14, 2, '#1f1916');
  r(ctx, -2, 8 + b * 0.5, 4, 2, gold); // buckle
  if (!isBack) {
    r(ctx, 4, 9 + b * 0.5, 2, 2, '#f472b6'); // subtle heart keychain nod
  } else {
    // Back denim pockets
    r(ctx, -6, 12 + b * 0.3, 4, 3, jeansShade);
    r(ctx, 2, 12 + b * 0.3, 4, 3, jeansShade);
  }
  // Slender torso
  box(ctx, -8, -10 + b, 16, 18, shirt, outline);
  r(ctx, -7, -9 + b, 14, 2, shirtHi); // shoulder highlight
  r(ctx, -6, -4 + b, 1, 10, shirtDark); // draped cotton fold
  r(ctx, 4, -2 + b, 1, 9, shirtDark);
  r(ctx, -7, 6 + b, 14, 2, shirtDark); // bottom hem shade
  // Relaxed short sleeves
  box(ctx, -12, -10 + b, 4, 7, shirt, outline);
  r(ctx, -11, -9 + b, 2, 2, shirtHi);
  box(ctx, 8, -10 + b, 4, 7, shirt, outline);
  r(ctx, 9, -9 + b, 2, 2, shirtHi);

  // --- LONG SKINNY LANKY ARMS ---
  // Right arm (sword side, thin forearms)
  box(ctx, -12, -3 + b, 3, 13, skin, outline);
  r(ctx, -12, 8 + b, 3, 3, skinShade);
  // Left arm (holding iconic Dr Pepper can!)
  box(ctx, 9, -3 + b + sipLift * 0.5, 3, 11, skin, outline);
  r(ctx, 9, 6 + b + sipLift * 0.5, 3, 3, skinShade);

  // --- SIGNATURE RED DR PEPPER CAN + BENT WHITE STRAW ---
  if (!isBack) {
    box(ctx, 11, 2 + b + sipLift, 5, 8, canBody, outline);
    r(ctx, 11, 2 + b + sipLift, 5, 1, '#cbd5e1'); // metallic aluminum rim
    r(ctx, 12, 4 + b + sipLift, 2, 4, canHi); // logo glint
    r(ctx, 11, 9 + b + sipLift, 5, 1, '#94a3b8'); // base rim
    r(ctx, 13, -3 + b + sipLift, 1, 5, '#f8fafc'); // white straw
    r(ctx, 12, -3 + b + sipLift, 2, 1, '#f8fafc'); // bendy tip
  }

  // --- LANKY FORWARD NECK ---
  box(ctx, -3, -13 + b, 6, 4, skinShade, outline);
  r(ctx, -2, -12 + b, 4, 2, skin);

  // --- BACK LAYER OF LONG, UNKEMPT SHOULDER-LENGTH HAIR ---
  box(ctx, -11, -28 + b, 22, 18, hairDark, outline);
  // Left & right cascading messy hair strands past shoulders
  box(ctx, -12 + hairSway * 0.3, -17 + b, 5, 11, hairBase, outline);
  r(ctx, -11 + hairSway * 0.3, -16 + b, 2, 9, hairHi);
  r(ctx, -10 + hairSway * 0.5, -7 + b, 2, 3, hairDark);
  box(ctx, 7 + hairSway * 0.3, -17 + b, 5, 11, hairBase, outline);
  r(ctx, 8 + hairSway * 0.3, -16 + b, 2, 9, hairHi);
  r(ctx, 9 + hairSway * 0.5, -7 + b, 2, 3, hairDark);

  // --- HEAD & FACE ---
  if (!isBack) {
    // Narrow angular face with prominent high receding forehead
    box(ctx, -7, -29 + b, 14, 17, skin, outline);
    r(ctx, -6, -29 + b, 12, 4, skinHi); // high shiny receding forehead!
    r(ctx, -3, -28 + b, 4, 2, '#fff7ed'); // iconic bald-glint specular
    // Receding M-shaped temple hair wisps framing forehead
    r(ctx, -8, -28 + b, 3, 7, hairBase);
    r(ctx, 5, -28 + b, 3, 7, hairBase);
    r(ctx, -7, -29 + b, 2, 3, hairDark);
    r(ctx, 5, -29 + b, 2, 3, hairDark);
    r(ctx, -5, -26 + b, 1, 2, hairBase); // thin side wisp
    r(ctx, 4, -26 + b, 1, 2, hairBase);

    // Subtle hollow gamer cheeks & narrow jaw shadow
    r(ctx, -7, -18 + b, 1, 5, skinShade);
    r(ctx, 6, -18 + b, 1, 5, skinShade);
    r(ctx, -5, -13 + b, 10, 1, skinShade);

    // Expressive thick eyebrows — SIGNATURE SKEPTICAL EYEBROW RAISE!
    r(ctx, -6, -23 + b + browRaise, 5, 2, hairDark); // arched raised left brow
    r(ctx, 1, -22 + b, 5, 2, hairDark); // lowered right brow

    // Eyes + under-eye tired gamer shadow
    r(ctx, -5, -20 + b, 4, 2, '#f8fafc');
    r(ctx, 1, -20 + b, 4, 2, '#f8fafc');
    r(ctx, -4, -20 + b, 2, 2, '#1e293b');
    r(ctx, 2, -20 + b, 2, 2, '#1e293b');
    r(ctx, -5, -18 + b, 3, 1, '#b88b70'); // faint eye bag
    r(ctx, 2, -18 + b, 3, 1, '#b88b70');

    // Narrow nose bridge
    r(ctx, -1, -20 + b, 2, 4, skinShade);
    r(ctx, 0, -20 + b, 1, 3, skinHi);

    // Iconic scruffy brown mustache + chin goatee (framing mouth, NOT wide beard!)
    r(ctx, -4, -15 + b, 8, 2, hairBase); // mustache
    r(ctx, -2, -14 + b, 4, 1, '#f8fafc'); // subtle smirk / "there it is" grin
    r(ctx, -3, -13 + b, 6, 3, hairBase); // chin goatee tuft
    r(ctx, -2, -11 + b, 4, 1, hairDark);
    r(ctx, -5, -14 + b, 1, 1, '#7c5d47'); // subtle jaw stubble
    r(ctx, 4, -14 + b, 1, 1, '#7c5d47');
  } else {
    // Full unkempt shoulder-length brown hair waterfall on back view!
    box(ctx, -9, -28 + b, 18, 23, hairBase, outline);
    r(ctx, -7, -26 + b, 2, 18, hairHi);
    r(ctx, -2, -25 + b, 2, 20, hairDark);
    r(ctx, 3, -27 + b, 2, 19, hairHi);
    r(ctx, 6, -24 + b, 2, 17, hairDark);
    // Jagged messy bottom tips
    r(ctx, -8 + hairSway * 0.4, -6 + b, 3, 4, hairDark);
    r(ctx, -3 + hairSway * 0.5, -5 + b, 3, 5, hairBase);
    r(ctx, 2 + hairSway * 0.4, -5 + b, 3, 4, hairDark);
    r(ctx, 6 + hairSway * 0.5, -6 + b, 2, 3, hairBase);
  }

  // --- CROOKED GOLDEN ONE TRUE KING (OTK) CROWN ---
  ctx.save();
  ctx.translate(1, -30 + b);
  ctx.rotate(0.18); // signature rakish tilt!
  box(ctx, -6, -3, 12, 4, gold, outline);
  tri(ctx, [[-6, -3], [-6, -8], [-2, -3]], gold, outline);
  tri(ctx, [[-2, -3], [0, -9], [2, -3]], gold, outline);
  tri(ctx, [[2, -3], [6, -8], [6, -3]], gold, outline);
  r(ctx, -5, -1, 10, 1, '#fef08a'); // gleaming top band
  r(ctx, -1, -2, 2, 2, pal.shiny ? '#38bdf8' : '#dc2626'); // center royal gem
  ctx.restore();

  // --- THE ROACH KING RETINUE (shoulder roach + scuttling floor roach!) ---
  // Loyal tiny shoulder roach perched on right/left shoulder
  const srX = isBack ? 6 : -10;
  const srY = -11 + b;
  r(ctx, srX, srY, 4, 2, '#5c2d0c');
  r(ctx, srX + 1, srY - 1, 2, 1, '#92400e'); // glossy chitin highlight
  r(ctx, srX - 1, srY - 2 + antWiggle, 1, 2, '#3b1d07'); // twitching antenna
  r(ctx, srX + 4, srY - 2 - antWiggle, 1, 2, '#3b1d07');
  // Scuttling floor roach beside his sneakers
  const frX = 11 + roachX;
  r(ctx, frX, 24, 5, 2, '#5c2d0c');
  r(ctx, frX + 1, 23, 3, 1, '#b45309');
  r(ctx, frX + (roachX >= 0 ? 5 : -1), 23 + antWiggle, 2, 1, '#3b1d07');
}

// ---------------------------------------------------------------------------
// FILIAN — Acrobatic Rindo Cat-Girl Gremlin (Emiru/Ironmouse Hourglass Polish)
//   Normal: Snowy-white hair w/ lavender tips, oversized twitching cat ears,
//           cropped white/royal-violet hoodie, black velvet bell choker,
//           pleated skater skirt w/ VR trackers, Welch's fruit snack pouch,
//           fluffy swaying cat tail, big violet eyes & cheeky fang :3 grin!
//   Shiny:  Gilian / Neon Cyber-Grape variant — periwinkle-indigo hair,
//           electric cyan eyes, indigo/cyan hoodie & glowing trackers!
// ---------------------------------------------------------------------------
function drawFilian(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const hop = Math.abs(Math.sin(t * 4.4)) * -1.4;
  const tailWave = Math.sin(t * 3.8) * 2.2;
  const earTwitch = Math.sin(t * 5.6) > 0.7 ? -1.4 : 0;
  const snackBob = Math.sin(t * 5.0) * 1.3;
  const sh = pal.shiny;

  const skin = '#fdeae0';
  const skinShade = '#e6bfb0';
  const hair = sh ? '#c7d2fe' : '#f7f8fc';
  const hairMid = sh ? '#818cf8' : '#d2dae8';
  const hairTip = sh ? '#38bdf8' : '#ddd6fe';
  const hairHi = '#ffffff';
  const earPink = sh ? '#93c5fd' : '#f9a8d4';
  const earDeep = sh ? '#2563eb' : '#db2777';
  const hoodMain = sh ? '#312e81' : '#f1f5f9';
  const hoodShade = sh ? '#1e1b4b' : '#cbd5e1';
  const hoodTrim = sh ? '#06b6d4' : '#7c3aed';
  const hoodTrimDeep = sh ? '#0e7490' : '#4c1d95';
  const hoodTrimHi = sh ? '#67e8f9' : '#c084fc';
  const skirt = '#181524';
  const skirtHi = '#3b3256';
  const eyeTop = sh ? '#0284c7' : '#6b21a8';
  const eyeBot = sh ? '#67e8f9' : '#d8b4fe';
  const trackerLed = sh ? '#67e8f9' : '#f0abfc';
  const bellGold = '#facc15';

  spGroundShadow(ctx, 20, 5.0, 25, hoodTrimHi);
  spGlowAura(ctx, 0, -4 + hop, 27, sh ? '#22d3ee' : '#a855f7', 0.16);

  // --- LONG FLUFFY SWAYING CAT TAIL ---
  if (!isBack) {
    spPoly(
      ctx,
      [
        [6, 8 + hop * 0.6],
        [14, 7 + hop * 0.5],
        [20 + tailWave * 0.5, 1 + hop * 0.4],
        [23 + tailWave, -7 + hop * 0.3],
        [20 + tailWave, -11 + hop * 0.3],
        [16 + tailWave * 0.7, -5 + hop * 0.4],
        [14 + tailWave * 0.3, 2 + hop * 0.5],
        [7, 4 + hop * 0.6],
      ],
      hair,
    );
    spPoly(
      ctx,
      [
        [18 + tailWave * 0.7, -5 + hop * 0.3],
        [23 + tailWave, -7 + hop * 0.3],
        [20 + tailWave, -11 + hop * 0.3],
        [16 + tailWave * 0.8, -8 + hop * 0.3],
      ],
      hairTip,
      null,
    );
    spPx(ctx, 19 + tailWave, -9 + hop * 0.3, 2, 2, hairHi);
  }

  // --- SCULPTED ATHLETIC LEGS, THIGH-HIGHS, VR ANKLE TRACKERS & SNEAKERS (flush y = 25) ---
  // Left sculpted thigh
  spPoly(ctx, [[-10, 8 + hop * 0.5], [-2, 8 + hop * 0.5], [-3, 16], [-11, 16]], skin);
  spPx(ctx, -9, 10 + hop * 0.3, 2, 4, '#fff6f0');
  spPx(ctx, -4, 10 + hop * 0.3, 1, 5, skinShade);
  // Right sculpted thigh
  spPoly(ctx, [[2, 8 + hop * 0.5], [10, 8 + hop * 0.5], [11, 16], [3, 16]], skin);
  spPx(ctx, 7, 10 + hop * 0.3, 2, 4, '#fff6f0');
  spPx(ctx, 3, 10 + hop * 0.3, 1, 5, skinShade);

  // Thigh-high socks with violet garter bands
  spPoly(ctx, [[-11, 15], [-3, 15], [-4, 22], [-11, 22]], hair);
  spPx(ctx, -11, 15, 8, 2, hoodTrim);
  spPx(ctx, -10, 18, 6, 1, hoodTrimHi);
  spPoly(ctx, [[3, 15], [11, 15], [11, 22], [4, 22]], hair);
  spPx(ctx, 3, 15, 8, 2, hoodTrim);
  spPx(ctx, 4, 18, 6, 1, hoodTrimHi);

  // Glowing VR ankle tracker pucks
  spVbox(ctx, -12, 19, 3, 3, '#1e1b29');
  spPx(ctx, -11, 20, 1, 1, trackerLed);
  spVbox(ctx, 9, 19, 3, 3, '#1e1b29');
  spPx(ctx, 10, 20, 1, 1, trackerLed);

  // Chunky white/violet platform sneaker boots (grounded y = 25)
  spVbox(ctx, -12, 21, 7, 4, '#f8fafc');
  spPx(ctx, -12, 22, 7, 1, hoodTrim);
  spPx(ctx, -12, 24, 7, 1, hoodTrimDeep);
  spVbox(ctx, 5, 21, 7, 4, '#f8fafc');
  spPx(ctx, 5, 22, 7, 1, hoodTrim);
  spPx(ctx, 5, 24, 7, 1, hoodTrimDeep);

  // --- WIDE CURVY HIPS & FLARED PLEATED SKATER SKIRT + VR HIP TRACKER ---
  spPoly(
    ctx,
    [
      [-7, 1 + hop * 0.8],
      [7, 1 + hop * 0.8],
      [13, 10 + hop * 0.5],
      [6, 11 + hop * 0.5],
      [0, 10 + hop * 0.5],
      [-6, 11 + hop * 0.5],
      [-13, 10 + hop * 0.5],
    ],
    skirt,
  );
  // Crisp pleat sheen highlights & lilac hem
  spLine(ctx, -5, 2 + hop * 0.7, -8, 10 + hop * 0.5, skirtHi, 1.2);
  spLine(ctx, 0, 2 + hop * 0.7, 0, 9 + hop * 0.5, skirtHi, 1.2);
  spLine(ctx, 5, 2 + hop * 0.7, 8, 10 + hop * 0.5, skirtHi, 1.2);
  spLine(ctx, -12, 9 + hop * 0.5, 12, 9 + hop * 0.5, hoodTrimHi, 1.2);
  // Waist belt + Vive-style hip tracker puck
  spPx(ctx, -7, 1 + hop * 0.8, 14, 2, hoodTrim);
  spVbox(ctx, -2, 0 + hop * 0.8, 4, 3, '#1e1b29');
  spPx(ctx, -1, 1 + hop * 0.8, 2, 1, trackerLed);

  // --- NARROW CINCHED WAIST & BOMBASTIC CROPPED HOODIE ---
  // Tiny peek of smooth midriff skin above belt
  spPoly(ctx, [[-5, -2 + hop], [5, -2 + hop], [6, 1 + hop * 0.8], [-6, 1 + hop * 0.8]], skin);
  spPx(ctx, -1, -1 + hop, 2, 1, skinShade);

  // Fitted sculpted cropped hoodie bodice
  spPoly(
    ctx,
    [
      [-8, -10 + hop],
      [8, -10 + hop],
      [10, -5 + hop],
      [6, -1 + hop],
      [-6, -1 + hop],
      [-10, -5 + hop],
    ],
    hoodMain,
  );
  if (!isBack) {
    // Voluptuous cel-shaded hoodie bust curves + open zip keyhole
    spEllipse(ctx, -4.1, -5.6 + hop, 4.7, 4.0, hoodMain, '#0d111b', 0.9);
    spEllipse(ctx, 4.1, -5.6 + hop, 4.7, 4.0, hoodMain, '#0d111b', 0.9);
    spPx(ctx, -7, -2 + hop, 6, 1, hoodShade);
    spPx(ctx, 1, -2 + hop, 6, 1, hoodShade);
    spPx(ctx, -6, -8 + hop, 4, 1, hairHi);
    spPx(ctx, 2, -8 + hop, 4, 1, hairHi);
    // Cute open neckline skin V + violet drawstrings w/ gold aglets
    spPoly(ctx, [[-3, -10 + hop], [3, -10 + hop], [0, -6 + hop]], skin, '#0d111b', 0.8);
    spLine(ctx, -1, -6 + hop, -1, -1 + hop, '#64748b', 0.9);
    spLine(ctx, -3, -8 + hop, -4, -1 + hop, hoodTrim, 1.0);
    spLine(ctx, 3, -8 + hop, 4, -1 + hop, hoodTrim, 1.0);
    spPx(ctx, -4, -1 + hop, 1, 1, bellGold);
    spPx(ctx, 3, -1 + hop, 1, 1, bellGold);
    spPx(ctx, -6, -1 + hop, 12, 1, hoodTrim);
    // Black velvet cat choker + golden bell!
    spPx(ctx, -5, -11 + hop, 10, 2, '#18181b');
    spEllipse(ctx, 0, -9.5 + hop, 2.0, 2.0, bellGold, '#0d111b', 0.9);
    spPx(ctx, -1, -10 + hop, 1, 1, '#fef9c3');
  } else {
    // Draped purple-trimmed back hood + crisp seam
    spPoly(
      ctx,
      [
        [-8, -10 + hop],
        [8, -10 + hop],
        [6, -1 + hop],
        [-6, -1 + hop],
      ],
      hoodMain,
    );
    spPoly(ctx, [[-7, -10 + hop], [7, -10 + hop], [5, -3 + hop], [-5, -3 + hop]], hoodTrimDeep);
    spPx(ctx, -4, -8 + hop, 8, 2, hoodTrimHi);
  }

  // Sporty baggy violet sleeves & dynamic pose
  // Right arm (viewer left) playfully bent at hip
  spPoly(
    ctx,
    [
      [-10, -10 + hop],
      [-16, -6 + hop],
      [-17, 1 + hop],
      [-11, 2 + hop],
      [-9, -4 + hop],
    ],
    hoodTrimDeep,
  );
  spPx(ctx, -14, -7 + hop, 3, 5, hoodTrimHi);
  spPx(ctx, -12, 1 + hop, 3, 3, skin);
  spPx(ctx, -16, -1 + hop, 5, 1, hoodMain);

  // Left arm (viewer right) holding Welch's-style fruit snack pouch aloft!
  spPoly(
    ctx,
    [
      [10, -10 + hop],
      [17, -7 + hop + snackBob * 0.4],
      [19, -1 + hop + snackBob * 0.4],
      [13, 1 + hop + snackBob * 0.4],
      [9, -4 + hop],
    ],
    hoodTrimDeep,
  );
  spPx(ctx, 13, -7 + hop + snackBob * 0.4, 3, 4, hoodTrimHi);
  spPx(ctx, 16, -2 + hop + snackBob * 0.4, 3, 3, skin);

  // --- WELCH'S-STYLE GRAPE FRUIT SNACK POUCH + FLOATING GUMMIES ---
  if (!isBack) {
    const sy = -10 + hop + snackBob;
    spVbox(ctx, 16, sy, 8, 9, sh ? '#0e7490' : '#6d28d9');
    spPx(ctx, 17, sy + 1, 6, 2, sh ? '#67e8f9' : '#e879f9');
    spPx(ctx, 17, sy + 4, 6, 3, '#f8fafc');
    spPx(ctx, 18, sy + 5, 4, 1, sh ? '#0891b2' : '#7e22ce');
    spPx(ctx, 17, sy - 3, 2, 2, '#f472b6');
    spPx(ctx, 21, sy - 5, 2, 2, sh ? '#fde047' : '#c084fc');
    spPx(ctx, 20, sy - 2, 2, 2, '#ef4444');
  }

  // --- BACK LAYER OF FLUFFY SNOWY-WHITE CAT-GIRL HAIR ---
  spPoly(
    ctx,
    [
      [-11, -24 + hop],
      [11, -24 + hop],
      [13, -11 + hop],
      [9, -9 + hop],
      [-9, -9 + hop],
      [-13, -11 + hop],
    ],
    hairMid,
  );

  // --- OVERSIZED EXPRESSIVE TWITCHING CAT EARS (NEKOMIMI!) ---
  spPoly(
    ctx,
    [
      [-10, -24 + hop],
      [-13, -36 + hop + earTwitch],
      [-2, -26 + hop],
    ],
    hair,
  );
  spPoly(
    ctx,
    [
      [-9, -25 + hop],
      [-11, -33 + hop + earTwitch],
      [-4, -26 + hop],
    ],
    earPink,
    earDeep,
    0.9,
  );
  spPoly(
    ctx,
    [
      [10, -24 + hop],
      [13, -36 + hop],
      [2, -26 + hop],
    ],
    hair,
  );
  spPoly(
    ctx,
    [
      [9, -25 + hop],
      [11, -33 + hop],
      [4, -26 + hop],
    ],
    earPink,
    earDeep,
    0.9,
  );

  // --- SCULPTED ANIME HEAD ---
  spEllipse(ctx, 0, -18.5 + hop, 8.2, 7.8, skin);

  // Fluffy layered bangs + bouncy cheek tufts
  spPoly(
    ctx,
    [
      [-9, -22 + hop],
      [-7, -27 + hop],
      [0, -28 + hop],
      [7, -27 + hop],
      [9, -22 + hop],
      [11, -13 + hop],
      [8, -11 + hop],
      [6, -19 + hop],
      [2, -19 + hop],
      [0, -22 + hop],
      [-2, -19 + hop],
      [-6, -19 + hop],
      [-8, -11 + hop],
      [-11, -13 + hop],
    ],
    hair,
  );
  spPx(ctx, -6, -25 + hop, 12, 2, hairHi);
  spPx(ctx, -10, -14 + hop, 3, 2, hairTip);
  spPx(ctx, 7, -14 + hop, 3, 2, hairTip);
  // Cute violet star hair clip
  spFourPointStar(ctx, -7, -22 + hop, 2.4, hoodTrim);
  spPx(ctx, -7, -22 + hop, 1, 1, hairHi);

  if (isBack) {
    // Rich full snowy-white bob back view + lavender tips + tail curling center-back!
    spPoly(
      ctx,
      [
        [-10, -24 + hop],
        [10, -24 + hop],
        [12, -11 + hop],
        [8, -8 + hop],
        [0, -10 + hop],
        [-8, -8 + hop],
        [-12, -11 + hop],
      ],
      hair,
    );
    spPx(ctx, -7, -21 + hop, 14, 2, hairHi);
    spPx(ctx, -9, -11 + hop, 18, 2, hairTip);
    spPoly(
      ctx,
      [
        [-3, 10 + hop * 0.5],
        [3, 10 + hop * 0.5],
        [6 + tailWave * 0.5, 2 + hop * 0.4],
        [4 + tailWave, -5 + hop * 0.3],
        [0 + tailWave, -4 + hop * 0.3],
        [1 + tailWave * 0.4, 3 + hop * 0.4],
      ],
      hair,
    );
    spPx(ctx, 1 + tailWave, -4 + hop * 0.3, 3, 2, hairTip);
  } else {
    // Iconic BIG bright Violet-Purple Anime Eyes!
    spPx(ctx, -6, -19.5 + hop, 5, 1, '#120f1c');
    spPx(ctx, 1, -19.5 + hop, 5, 1, '#120f1c');
    spPx(ctx, -5, -18.5 + hop, 4, 4, eyeTop);
    spPx(ctx, 1, -18.5 + hop, 4, 4, eyeTop);
    spPx(ctx, -5, -16 + hop, 4, 2, eyeBot);
    spPx(ctx, 1, -16 + hop, 4, 2, eyeBot);
    spPx(ctx, -5, -18.5 + hop, 2, 2, '#ffffff');
    spPx(ctx, 1, -18.5 + hop, 2, 2, '#ffffff');
    spPx(ctx, -2, -15 + hop, 1, 1, '#ffffff');
    spPx(ctx, 4, -15 + hop, 1, 1, '#ffffff');
    // Rosy cheek blush
    spPx(ctx, -7, -14.5 + hop, 2, 1, '#fda4af');
    spPx(ctx, 5, -14.5 + hop, 2, 1, '#fda4af');
    // Cheeky little fang grin (:3 gremlin smile!)
    spLine(ctx, -2.5, -13 + hop, -0.5, -12 + hop, '#9f1239', 0.9);
    spLine(ctx, -0.5, -12 + hop, 1.5, -13 + hop, '#9f1239', 0.9);
    spPx(ctx, -2, -13 + hop, 1, 1, '#ffffff'); // tiny cute fang!
  }

  spFourPointStar(ctx, -18, -22 - Math.abs(snackBob) * 0.4, 2.2, hoodTrimHi);
  spFourPointStar(ctx, 21, -20 + snackBob * 0.4, 2.0, bellGold);
}

function drawCaseOh(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.6) * 0.9;
  const hoodie = pal.shiny ? '#38bdf8' : '#1e293b';
  // Colossal wide frame
  box(ctx, -19, -12 + b, 38, 28, hoodie);
  r(ctx, -14, -4 + b, 28, 12, '#0f172a');
  // Ginger hair & full beard
  box(ctx, -11, -28 + b, 22, 16, '#ea580c');
  box(ctx, -9, -24 + b, 18, 10, '#f5c6a5');
  r(ctx, -10, -16 + b, 20, 8, '#c2410c');
  if (!isBack) {
    r(ctx, -5, -21 + b, 3, 2, '#0f172a');
    r(ctx, 2, -21 + b, 3, 2, '#0f172a');
    r(ctx, -3, -14 + b, 6, 2, '#f8fafc');
  }
  // Floating shockwave pebbles from heavy presence
  r(ctx, -22, 14, 4, 3, '#64748b');
  r(ctx, 18, 14, 4, 3, '#64748b');
  r(ctx, -14, 17, 28, 3, '#334155');
}

function drawIShowSpark(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.abs(Math.sin(t * 6.5)) * -3.5;
  const kit = pal.shiny ? '#22d3ee' : '#dc2626';
  // Jersey + #7 stripe
  box(ctx, -9, -8 + b, 18, 20, kit);
  r(ctx, -9, 10 + b, 18, 4, '#15803d');
  if (!isBack) {
    r(ctx, -2, -3 + b, 4, 8, '#facc15');
  }
  // High-energy spark hair
  box(ctx, -9, -26 + b, 18, 16, '#5c3a21');
  r(ctx, -11, -28 + b, 4, 5, '#0f172a');
  r(ctx, -5, -30 + b, 4, 6, '#0f172a');
  r(ctx, 1, -30 + b, 4, 6, '#0f172a');
  r(ctx, 7, -28 + b, 4, 5, '#0f172a');
  if (!isBack) {
    r(ctx, -5, -20 + b, 4, 3, '#f8fafc');
    r(ctx, 1, -20 + b, 4, 3, '#f8fafc');
    r(ctx, -4, -19 + b, 2, 2, '#0f172a');
    r(ctx, 2, -19 + b, 2, 2, '#0f172a');
    r(ctx, -5, -14 + b, 10, 3, '#f8fafc'); // hype grin
  }
  // Lightning spark ticks
  const s = Math.sin(t * 14) > 0 ? 1 : -1;
  r(ctx, 12, -22 + b + s, 4, 2, '#fde047');
  r(ctx, -16, -16 + b - s, 4, 2, '#fde047');
}

function drawMoistBlade(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.5) * 0.9;
  const tee = pal.shiny ? '#1e293b' : '#f8fafc';
  // Classic plain white tee + jeans
  box(ctx, -9, -8 + b, 18, 18, tee);
  box(ctx, -8, 10 + b, 16, 8, '#1d4ed8');
  // Long dark hair + beard
  box(ctx, -10, -26 + b, 20, 22, '#292524');
  box(ctx, -7, -23 + b, 14, 12, '#f1c6a7');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -6, -14 + b, 12, 4, '#292524');
  }
  // Gleaming moist katana held calmly
  box(ctx, 10, -22 + b, 3, 34, '#38bdf8');
  r(ctx, 8, 2 + b, 7, 3, '#0f172a');
}

function drawKaiCenat(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.abs(Math.sin(t * 5.2)) * -2.2;
  const fit = pal.shiny ? '#a855f7' : '#ef4444';
  box(ctx, -9, -8 + b, 18, 20, fit);
  r(ctx, -3, -6 + b, 6, 4, '#facc15'); // chain
  box(ctx, -8, -24 + b, 16, 15, '#5b3a24');
  // Iconic braided dreads
  for (let i = -3; i <= 3; i += 1) {
    r(ctx, i * 3 - 1, -28 + b, 2, 10, '#18181b');
  }
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 2, '#0f172a');
    r(ctx, 2, -19 + b, 3, 2, '#0f172a');
    r(ctx, -4, -14 + b, 8, 3, '#f8fafc');
  }
  // Hype mic
  box(ctx, 11, -12 + b, 4, 14, '#334155');
  r(ctx, 10, -16 + b, 6, 5, '#cbd5e1');
}

function drawNinjaHyper(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.4;
  const hair = pal.shiny ? '#f43f5e' : '#22d3ee';
  // Yellow/blue gamer hoodie
  box(ctx, -9, -8 + b, 18, 22, '#0284c7');
  r(ctx, -4, -8 + b, 8, 16, '#facc15');
  // Spiky cyan hair + golden headband
  box(ctx, -8, -23 + b, 16, 14, '#f5d0b5');
  tri(ctx, [[-11, -22 + b], [-5, -34 + b], [2, -23 + b]], hair);
  tri(ctx, [[-3, -24 + b], [6, -35 + b], [12, -22 + b]], hair);
  r(ctx, -9, -22 + b, 18, 3, '#facc15');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 2, '#0f172a');
    r(ctx, 2, -17 + b, 3, 2, '#0f172a');
    r(ctx, -3, -12 + b, 6, 2, '#0f172a');
  }
}

function drawJacksepticeye(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.6) * 1.3;
  const green = pal.shiny ? '#facc15' : '#22c55e';
  box(ctx, -9, -8 + b, 18, 22, '#15803d');
  r(ctx, -2, -8 + b, 4, 20, '#18181b');
  // Flat cap + energetic hair
  box(ctx, -8, -23 + b, 16, 14, '#f1c29b');
  box(ctx, -10, -28 + b, 20, 6, '#334155');
  r(ctx, -6, -25 + b, 12, 3, green);
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0284c7');
    r(ctx, 2, -18 + b, 3, 2, '#0284c7');
    r(ctx, -4, -14 + b, 8, 3, '#5c3a21');
  }
  // Floating septic eyeball companion (Sam!)
  const sy = Math.sin(t * 5.2) * 3;
  box(ctx, 13, -18 + sy, 9, 9, green);
  r(ctx, 15, -16 + sy, 5, 5, '#f8fafc');
  r(ctx, 16, -15 + sy, 3, 3, '#0284c7');
}

function drawJerma985(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 5.4) * 1.2;
  const suit = pal.shiny ? '#ec4899' : '#1e3a8a';
  box(ctx, -8, -7 + b, 16, 20, suit);
  r(ctx, -2, -7 + b, 4, 16, '#ef4444');
  // Hair & unhinged grin
  box(ctx, -8, -24 + b, 16, 16, '#f5c6a5');
  r(ctx, -9, -27 + b, 18, 6, '#4b2e19');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 3, '#0f172a');
    r(ctx, 2, -19 + b, 3, 3, '#0f172a');
    // Iconic wide grin
    r(ctx, -6, -13 + b, 12, 4, '#f8fafc');
    r(ctx, -6, -11 + b, 12, 1, '#0f172a');
  }
  // Tiny suspicious dumbbell
  r(ctx, -16, 2 + b, 6, 2, '#64748b');
  box(ctx, -18, -1 + b, 3, 8, '#334155');
}

function drawDrDisrespect(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 1.0;
  const vest = pal.shiny ? '#22d3ee' : '#dc2626';
  // Tall black tactical vest
  box(ctx, -11, -10 + b, 22, 24, '#0f172a');
  r(ctx, -8, -7 + b, 16, 16, vest);
  // Black steel mullet
  box(ctx, -10, -29 + b, 20, 14, '#09090b');
  r(ctx, -11, -18 + b, 4, 10, '#09090b');
  r(ctx, 7, -18 + b, 4, 10, '#09090b');
  box(ctx, -8, -24 + b, 16, 13, '#e8be9e');
  if (!isBack) {
    // Prototype scopes (crimson shades)
    box(ctx, -9, -22 + b, 18, 6, '#dc2626');
    r(ctx, -7, -20 + b, 14, 2, '#fef08a');
    // Ethiopian poisonous caterpillar mustache
    r(ctx, -6, -15 + b, 12, 3, '#09090b');
  }
}

// ---------------------------------------------------------------------------
// MORI CALLIOPE — Pink Reaper Princess (Group 1 Upgrade)
//   Massive crescent scythe, translucent bridal veil & gothic spiked tiara,
//   tattered fang-shoulder cape, sculpted hourglass slit gown, asymmetrical stocking!
// ---------------------------------------------------------------------------
function drawMoriCalliope(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.1) * 1.1;
  const sway = Math.sin(t * 2.1) * 1.4;
  const wispY = (t * 9) % 12;
  const sh = pal.shiny;

  const skin = '#fde4ea';
  const skinShade = '#e2b5bf';
  const hair = sh ? '#7dd3fc' : '#f472b6';
  const hairDeep = sh ? '#0284c7' : '#db2777';
  const hairHi = sh ? '#e0f2fe' : '#fbcfe8';
  const gown = sh ? '#1e1b4b' : '#18181b';
  const gownDeep = sh ? '#0f172a' : '#09090b';
  const crimson = sh ? '#f472b6' : '#dc2626';
  const gold = '#facc15';
  const veil = sh ? 'rgba(224,242,254,0.48)' : 'rgba(248,250,252,0.46)';
  const steel = '#cbd5e1';
  const steelShade = '#64748b';

  spGroundShadow(ctx, 23, 5.6, 25, crimson);
  spGlowAura(ctx, 0, -4 + bob, 30, sh ? '#38bdf8' : '#e11d48', 0.2);

  // Massive iconic Grim Reaper Scythe angled dramatically behind shoulder
  spLine(ctx, 18, 23 + bob * 0.3, 12, -29 + bob, gownDeep, 4.0);
  spLine(ctx, 18, 23 + bob * 0.3, 12, -29 + bob, '#3f3f46', 2.0);
  spPx(ctx, 14, -10 + bob, 2, 3, crimson); // red grip wrap
  spPx(ctx, 16, 4 + bob, 2, 3, crimson);
  // Gold skull collar mounting the blade
  spVbox(ctx, 10, -30 + bob, 5, 4, gold);
  // Sweeping wicked crescent blade with silver bevel & ghostly red edge
  spPoly(
    ctx,
    [
      [13, -30 + bob],
      [-5, -33 + bob],
      [-21, -24 + bob],
      [-10, -24 + bob],
      [1, -26 + bob],
      [12, -23 + bob],
    ],
    steelShade,
  );
  spPoly(
    ctx,
    [
      [11, -29 + bob],
      [-5, -31 + bob],
      [-19, -25 + bob],
      [-6, -26 + bob],
      [10, -25 + bob],
    ],
    steel,
    null,
  );
  spLine(ctx, -19, -25 + bob, -2, -31 + bob, crimson, 1.1);

  // Translucent flowing bridal-reaper veil drifting behind silhouette
  spPoly(
    ctx,
    [
      [-10, -26 + bob],
      [10, -26 + bob],
      [19 + sway * 1.1, 4 + bob],
      [15 + sway * 1.3, 18 + bob],
      [-15 + sway * 1.3, 18 + bob],
      [-19 + sway * 1.1, 4 + bob],
    ],
    veil,
    '#e2e8f0',
    0.7,
  );

  // Long straight Hololive pink hair back drape
  spPoly(
    ctx,
    [
      [-11, -22 + bob],
      [11, -22 + bob],
      [14 + sway * 0.5, 4 + bob],
      [12 + sway * 0.9, 17 + bob],
      [-12 + sway * 0.9, 17 + bob],
      [-14 + sway * 0.5, 4 + bob],
    ],
    hair,
  );
  spPx(ctx, -10, 6 + bob, 20, 2, hairDeep);

  // Tattered gothic reaper cape with billowing tails behind dress
  spPoly(
    ctx,
    [
      [-13, -9 + bob],
      [13, -9 + bob],
      [19 + sway * 0.6, 15 + bob],
      [11 + sway * 0.4, 11 + bob],
      [0, 16 + bob],
      [-11 + sway * 0.4, 11 + bob],
      [-19 + sway * 0.6, 15 + bob],
    ],
    gownDeep,
  );

  // Asymmetrical legwear (left sleek black thigh-high stocking, right bare porcelain leg) + gothic boots!
  spVbox(ctx, -6, 10, 4, 12, gown);
  spPx(ctx, -6, 11, 4, 1, crimson); // garter ribbon
  spVbox(ctx, 2, 10, 4, 12, skin);
  spPx(ctx, 2, 14, 4, 1, skinShade);
  spVbox(ctx, -7, 20, 5, 5, gownDeep);
  spVbox(ctx, 2, 20, 5, 5, gownDeep);
  spPx(ctx, -7, 21, 5, 1, gold);
  spPx(ctx, 2, 21, 5, 1, gold);

  // High-slit gothic hourglass gown flaring smoothly from cinched waist
  spPoly(
    ctx,
    [
      [-6, 1 + bob],
      [6, 1 + bob],
      [15, 16 + bob * 0.4],
      [6, 17 + bob * 0.4],
      [3, 10 + bob * 0.4], // dramatic thigh slit peeking right leg!
      [-2, 17 + bob * 0.4],
      [-15, 16 + bob * 0.4],
    ],
    gown,
  );
  // Crimson silk inner sash & gold chain belt
  spPoly(ctx, [[-4, 1 + bob], [2, 1 + bob], [0, 15 + bob * 0.4], [-6, 14 + bob * 0.4]], crimson, null);
  spLine(ctx, -6, 2 + bob, 6, 3 + bob, gold, 1.3);
  spPx(ctx, -12, 14 + bob * 0.4, 9, 1, '#3f3f46');

  // Bombastic hourglass strapped gothic corset bodice
  spPoly(
    ctx,
    [
      [-8, -9 + bob],
      [8, -9 + bob],
      [11, -4 + bob],
      [6, 1 + bob],
      [-6, 1 + bob],
      [-11, -4 + bob],
    ],
    gown,
  );
  if (!isBack) {
    // Sculpted full bust contours with deep velvet shadow, crisp rim sheen & gothic cleavage cutout
    spEllipse(ctx, -4.1, -4.3 + bob, 4.5, 3.8, '#27272a', '#09090b', 0.9);
    spEllipse(ctx, 4.1, -4.3 + bob, 4.5, 3.8, '#27272a', '#09090b', 0.9);
    spPx(ctx, -7, -2 + bob, 6, 1, crimson);
    spPx(ctx, 1, -2 + bob, 6, 1, crimson);
    spPx(ctx, -6, -7 + bob, 4, 1, steel);
    spPx(ctx, 2, -7 + bob, 4, 1, steel);
    // Sweetheart / keyhole skin cutout framed by crimson straps
    spPoly(ctx, [[-4, -9 + bob], [4, -9 + bob], [2, -5 + bob], [-2, -5 + bob]], skin, null);
    spLine(ctx, -3, -8 + bob, 0, -4 + bob, crimson, 1.0);
    spLine(ctx, 3, -8 + bob, 0, -4 + bob, crimson, 1.0);
    spPx(ctx, -1, -6 + bob, 2, 2, gold);
  } else {
    // Back corset gold lacing & crimson ribbon tails
    spPx(ctx, -2, -6 + bob, 4, 7, crimson);
    for (let y = -5; y <= 0; y += 2) spPx(ctx, -2, y + bob, 4, 1, gold);
    spPoly(ctx, [[-2, 1 + bob], [-8, 0 + bob], [-6, 6 + bob]], crimson);
    spPoly(ctx, [[2, 1 + bob], [8, 0 + bob], [6, 6 + bob]], crimson);
  }

  // Signature spiked gothic fang-shoulder cape mantle & detached sleeves
  spPoly(ctx, [[-12, -9 + bob], [-6, -9 + bob], [-11, -3 + bob], [-15, -13 + bob]], gownDeep);
  spPoly(ctx, [[12, -9 + bob], [6, -9 + bob], [11, -3 + bob], [15, -13 + bob]], gownDeep);
  spPx(ctx, -13, -10 + bob, 2, 2, crimson);
  spPx(ctx, 11, -10 + bob, 2, 2, crimson);
  spLine(ctx, -10, -5 + bob, -15, 2 + bob, skin, 2.6);
  spLine(ctx, 10, -5 + bob, 14, 0 + bob, skin, 2.6); // right hand gripping scythe shaft!
  spPoly(ctx, [[-12, -2 + bob], [-16, 4 + bob], [-12, 5 + bob], [-10, -1 + bob]], gown);
  spPoly(ctx, [[11, -2 + bob], [15, 3 + bob], [11, 4 + bob], [10, -1 + bob]], gown);
  spPx(ctx, -15, 3 + bob, 3, 1, gold);
  spPx(ctx, 11, 2 + bob, 4, 1, gold);

  // Neck + black ribbon choker + sculpted head
  spPx(ctx, -2, -11 + bob, 4, 3, skinShade);
  spPx(ctx, -3, -10 + bob, 6, 1, gownDeep);
  spPx(ctx, -1, -9 + bob, 2, 1, crimson);
  spEllipse(ctx, 0, -17 + bob, 8.7, 8.4, skin);

  // Straight pink hime-cut crown & cheek-framing side locks
  spPoly(
    ctx,
    [
      [-10, -18 + bob],
      [-9, -25 + bob],
      [-3, -28 + bob],
      [4, -28 + bob],
      [10, -24 + bob],
      [10, -18 + bob],
      [5, -21 + bob],
      [-5, -21 + bob],
    ],
    hair,
  );
  spPx(ctx, -6, -25 + bob, 12, 1, hairHi);
  spVbox(ctx, -10, -20 + bob, 3, 13, hair);
  spVbox(ctx, 7, -20 + bob, 3, 13, hair);
  spPx(ctx, -9, -15 + bob, 1, 6, hairHi);
  spPx(ctx, 8, -15 + bob, 1, 6, hairHi);

  // Iconic dark gothic spiked tiara with gold filigree!
  spPoly(ctx, [[-8, -26 + bob], [-6, -32 + bob], [-3, -27 + bob], [0, -34 + bob], [3, -27 + bob], [6, -32 + bob], [8, -26 + bob]], gownDeep);
  spPx(ctx, -7, -27 + bob, 14, 1, gold);
  spPx(ctx, -1, -31 + bob, 2, 2, crimson);

  if (isBack) {
    // Long flowing pink hair waterfall behind semi-sheer bridal veil
    spPoly(
      ctx,
      [
        [-10, -22 + bob],
        [10, -22 + bob],
        [13 + sway * 0.4, 6 + bob],
        [9 + sway * 0.7, 17 + bob],
        [-9 + sway * 0.7, 17 + bob],
        [-13 + sway * 0.4, 6 + bob],
      ],
      hair,
    );
    spPx(ctx, -7, -18 + bob, 14, 2, hairHi);
    spPoly(
      ctx,
      [
        [-9, -24 + bob],
        [9, -24 + bob],
        [15 + sway, 14 + bob],
        [-15 + sway, 14 + bob],
      ],
      veil,
      null,
    );
  } else {
    // Fierce glowing crimson-pink anime eyes, dual catchlights & confident reaper smirk
    spPx(ctx, -6, -18 + bob, 4, 1, '#09090b');
    spPx(ctx, 2, -18 + bob, 4, 1, '#09090b');
    spPx(ctx, -5, -17 + bob, 3, 4, crimson);
    spPx(ctx, 2, -17 + bob, 3, 4, crimson);
    spPx(ctx, -5, -14 + bob, 3, 1, spMix(hair, '#fff', 0.4));
    spPx(ctx, 2, -14 + bob, 3, 1, spMix(hair, '#fff', 0.4));
    spPx(ctx, -5, -17 + bob, 1, 1, '#ffffff');
    spPx(ctx, 2, -17 + bob, 1, 1, '#ffffff');
    spPx(ctx, -6, -13 + bob, 2, 1, '#fda4af');
    spPx(ctx, 4, -13 + bob, 2, 1, '#fda4af');
    spLine(ctx, -2, -12 + bob, 2, -13 + bob, '#9f1239', 1.1);
  }

  // Rising ghostly Dead Beat soul sparkles
  spFourPointStar(ctx, -20, -14 - wispY * 0.4, 2.5, hairHi);
  spFourPointStar(ctx, 23, -12 - ((wispY + 5) % 12) * 0.4, 2.2, crimson);
}

// ---------------------------------------------------------------------------
// GAWR GURA — Atlantean Apex Shark Idol (Emiru/Ironmouse Hourglass Polish)
//   Normal: Pale ice-blue hair w/ ahoge & twin locks, iconic navy/blue shark
//           hood w/ dorsal fins, crimson lining & white teeth, cropped shark
//           hoodie hourglass silhouette, sweeping caudal tail, golden trident,
//           bright sapphire eyes & mischievous sharp shark-teeth grin!
//   Shiny:  Red Gura / REFLECT variant — crimson/charcoal shark hoodie, icy
//           silver-rose hair, glowing blood-red eyes & crimson-gold trident!
// ---------------------------------------------------------------------------
function drawGawrGura(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.4) * 1.1;
  const tailSway = Math.sin(t * 3.1) * 2.0;
  const sparkle = Math.sin(t * 4.8) * 1.0;
  const sh = pal.shiny;

  const skin = '#fdeae3';
  const skinShade = '#e5beb3';
  const hair = sh ? '#f1e8ec' : '#d8effd';
  const hairMid = sh ? '#d4b4bf' : '#9ed2f5';
  const hairHi = '#ffffff';
  const hoodMain = sh ? '#b91c1c' : '#38bdf8';
  const hoodDeep = sh ? '#7f1d1d' : '#0369a1';
  const hoodHi = sh ? '#f87171' : '#bae6fd';
  const navy = sh ? '#1f161b' : '#0f2547';
  const navyHi = sh ? '#3f2c35' : '#1e4278';
  const mouthRed = sh ? '#450a0a' : '#e11d48';
  const eyeTop = sh ? '#dc2626' : '#0284c7';
  const eyeBot = sh ? '#fca5a5' : '#7dd3fc';
  const gold = '#facc15';
  const goldHi = '#fef08a';
  const prongCol = sh ? '#ef4444' : '#38bdf8';

  spGroundShadow(ctx, 21, 5.2, 25, sh ? '#ef4444' : '#38bdf8');
  spGlowAura(ctx, 0, -4 + bob, 28, sh ? '#dc2626' : '#38bdf8', 0.16);

  // --- SWEEPING GLOSSY SHARK TAIL (asymmetrical caudal lobe!) ---
  if (!isBack) {
    spPoly(
      ctx,
      [
        [-8, 6 + bob * 0.5],
        [-17, 7 + bob * 0.5 + tailSway * 0.4],
        [-24, 1 + bob * 0.4 + tailSway * 0.8],
        [-26, -3 + bob * 0.4 + tailSway],
        [-22, 5 + bob * 0.5 + tailSway * 0.7],
        [-24, 13 + bob * 0.5 + tailSway * 0.8],
        [-18, 12 + bob * 0.5 + tailSway * 0.4],
        [-8, 11 + bob * 0.5],
      ],
      hoodMain,
    );
    spLine(ctx, -10, 9 + bob * 0.5, -20, 8 + bob * 0.5 + tailSway * 0.5, '#f8fafc', 1.4);
    spPx(ctx, -23, 0 + bob * 0.4 + tailSway * 0.8, 2, 3, hoodHi);
  }

  // --- GOLDEN ATLANTEAN TRIDENT (held heroically on viewer right) ---
  spLine(ctx, 18, 24, 14, -22 + bob * 0.6, gold, 2.6);
  spLine(ctx, 17, 23, 13.5, -21 + bob * 0.6, goldHi, 1.0);
  // Trident cross-guard & iconic 3 sharp Atlantean prongs
  spVbox(ctx, 9, -20 + bob * 0.6, 10, 3, gold);
  spPoly(ctx, [[13, -20 + bob * 0.6], [14, -34 + bob * 0.6], [16, -20 + bob * 0.6]], prongCol);
  spPoly(ctx, [[9, -19 + bob * 0.6], [8, -29 + bob * 0.6], [11, -20 + bob * 0.6]], prongCol);
  spPoly(ctx, [[17, -19 + bob * 0.6], [20, -29 + bob * 0.6], [18, -20 + bob * 0.6]], prongCol);
  spPx(ctx, 13, -28 + bob * 0.6, 1, 5, '#ffffff');
  spPx(ctx, 13, -19 + bob * 0.6, 2, 1, sh ? '#fca5a5' : '#e0f2fe');

  // --- SCULPTED CURVY LEGS, WHITE SOCKS & STREETWEAR SNEAKERS (flush y = 25) ---
  // Thick sculpted anime thighs
  spPoly(ctx, [[-10, 8 + bob * 0.4], [-2, 8 + bob * 0.4], [-3, 17], [-11, 17]], skin);
  spPx(ctx, -9, 10 + bob * 0.3, 2, 5, '#fff6f0');
  spPx(ctx, -4, 10 + bob * 0.3, 1, 5, skinShade);
  spPoly(ctx, [[2, 8 + bob * 0.4], [10, 8 + bob * 0.4], [11, 17], [3, 17]], skin);
  spPx(ctx, 7, 10 + bob * 0.3, 2, 5, '#fff6f0');
  spPx(ctx, 3, 10 + bob * 0.3, 1, 5, skinShade);
  // Crisp white crew socks with navy shark stripe
  spPoly(ctx, [[-11, 16], [-3, 16], [-4, 22], [-11, 22]], '#f8fafc');
  spPx(ctx, -11, 16, 8, 2, navy);
  spPoly(ctx, [[3, 16], [11, 16], [11, 22], [4, 22]], '#f8fafc');
  spPx(ctx, 3, 16, 8, 2, navy);
  // Chunky navy/blue & white streetwear sneakers grounded at y = 25
  spVbox(ctx, -12, 21, 7, 4, navy);
  spPx(ctx, -11, 22, 5, 1, hoodMain);
  spPx(ctx, -12, 24, 7, 1, '#f8fafc');
  spVbox(ctx, 5, 21, 7, 4, navy);
  spPx(ctx, 6, 22, 5, 1, hoodMain);
  spPx(ctx, 5, 24, 7, 1, '#f8fafc');

  // --- HIGH-WAISTED NAVY PLEATED SHORTS / SKIRT ---
  spPoly(
    ctx,
    [
      [-7, 1 + bob * 0.7],
      [7, 1 + bob * 0.7],
      [13, 10 + bob * 0.4],
      [5, 11 + bob * 0.4],
      [0, 9 + bob * 0.4],
      [-5, 11 + bob * 0.4],
      [-13, 10 + bob * 0.4],
    ],
    navy,
  );
  spLine(ctx, -5, 2 + bob * 0.7, -8, 10 + bob * 0.4, navyHi, 1.2);
  spLine(ctx, 5, 2 + bob * 0.7, 8, 10 + bob * 0.4, navyHi, 1.2);
  spLine(ctx, -12, 9 + bob * 0.4, 12, 9 + bob * 0.4, hoodMain, 1.2);
  spPx(ctx, -6, 1 + bob * 0.7, 12, 2, '#f8fafc'); // crisp belt trim

  // --- NARROW WAIST & BOMBASTIC CROPPED SHARK HOODIE ---
  spPoly(ctx, [[-5, -2 + bob], [5, -2 + bob], [6, 1 + bob * 0.7], [-6, 1 + bob * 0.7]], skin);
  spPoly(
    ctx,
    [
      [-8, -10 + bob],
      [8, -10 + bob],
      [10, -5 + bob],
      [6, -1 + bob],
      [-6, -1 + bob],
      [-10, -5 + bob],
    ],
    hoodMain,
  );
  if (!isBack) {
    // Voluptuous sculpted shark hoodie bust over white belly patch!
    spEllipse(ctx, -4.1, -5.5 + bob, 4.7, 4.1, '#f8fafc', '#0d111b', 0.9);
    spEllipse(ctx, 4.1, -5.5 + bob, 4.7, 4.1, '#f8fafc', '#0d111b', 0.9);
    spPx(ctx, -7, -2 + bob, 6, 1, '#cbd5e1');
    spPx(ctx, 1, -2 + bob, 6, 1, '#cbd5e1');
    spPx(ctx, -6, -8 + bob, 4, 1, '#ffffff');
    spPx(ctx, 2, -8 + bob, 4, 1, '#ffffff');
    // Blue open-front hoodie lapels framing white shark-belly chest
    spPoly(ctx, [[-9, -10 + bob], [-5, -10 + bob], [-5, -1 + bob], [-9, -2 + bob]], hoodMain);
    spPoly(ctx, [[9, -10 + bob], [5, -10 + bob], [5, -1 + bob], [9, -2 + bob]], hoodMain);
    spPx(ctx, -5, -10 + bob, 1, 9, navy);
    spPx(ctx, 4, -10 + bob, 1, 9, navy);
    // Cute stylized navy shark emblem pin on left chest
    spPx(ctx, 6, -6 + bob, 2, 2, navy);
    spPx(ctx, 7, -7 + bob, 1, 1, '#f8fafc');
    // Navy crop choker/collar band
    spPx(ctx, -4, -11 + bob, 8, 2, navy);
  } else {
    // Shark hoodie back with crisp dorsal spine ridge!
    spPoly(ctx, [[-8, -10 + bob], [8, -10 + bob], [6, -1 + bob], [-6, -1 + bob]], hoodMain);
    spPoly(ctx, [[-2, -9 + bob], [0, -13 + bob], [2, -9 + bob], [1, -1 + bob], [-1, -1 + bob]], navy);
  }

  // Oversized blue hoodie sleeves & playful hands
  spPoly(
    ctx,
    [
      [-10, -10 + bob],
      [-16, -5 + bob],
      [-17, 2 + bob],
      [-11, 2 + bob],
      [-9, -4 + bob],
    ],
    hoodMain,
  );
  spPx(ctx, -16, 0 + bob, 5, 2, hoodDeep);
  spPx(ctx, -12, 2 + bob, 3, 2, skin);
  spPoly(
    ctx,
    [
      [10, -10 + bob],
      [17, -6 + bob],
      [17, 0 + bob],
      [12, 1 + bob],
      [9, -4 + bob],
    ],
    hoodMain,
  );
  spPx(ctx, 14, -4 + bob, 3, 3, hoodHi);
  spPx(ctx, 13, -1 + bob, 3, 3, skin); // hand gripping trident shaft

  // --- ICONIC OVERSIZED SHARK HOOD WITH DORSAL FIN & WHITE FELT TEETH! ---
  // Back shell of shark hood
  spPoly(
    ctx,
    [
      [-13, -11 + bob],
      [-12, -26 + bob],
      [-6, -30 + bob],
      [0, -31 + bob],
      [6, -30 + bob],
      [12, -26 + bob],
      [13, -11 + bob],
    ],
    hoodMain,
  );
  // Signature stiff shark dorsal fin + two cute side hood-fins on top!
  spPoly(ctx, [[-3, -29 + bob], [1, -37 + bob], [5, -29 + bob]], navy);
  spPx(ctx, -1, -33 + bob, 2, 3, hoodMain);
  spPoly(ctx, [[-11, -26 + bob], [-15, -31 + bob], [-8, -28 + bob]], navy);
  spPoly(ctx, [[11, -26 + bob], [15, -31 + bob], [8, -28 + bob]], navy);

  if (isBack) {
    // Back view: full shark hood seam + dark dorsal stripe + sweeping tail!
    spPx(ctx, -1, -29 + bob, 2, 18, navy);
    spPx(ctx, -8, -24 + bob, 4, 3, hoodHi);
    spPx(ctx, 4, -24 + bob, 4, 3, hoodHi);
    // Flowing pale-blue lower twin hair tips peeking beneath hood
    spPoly(ctx, [[-11, -11 + bob], [-7, -11 + bob], [-8, -4 + bob], [-12, -6 + bob]], hair);
    spPoly(ctx, [[11, -11 + bob], [7, -11 + bob], [8, -4 + bob], [12, -6 + bob]], hair);
    // Prominent shark tail rising out center-back
    spPoly(
      ctx,
      [
        [-2, 8 + bob * 0.5],
        [2, 8 + bob * 0.5],
        [5 + tailSway * 0.5, 2 + bob * 0.4],
        [9 + tailSway, -4 + bob * 0.4],
        [1 + tailSway * 0.7, -1 + bob * 0.4],
        [-3 + tailSway * 0.5, 3 + bob * 0.4],
      ],
      hoodMain,
    );
  } else {
    // Crimson inner shark-hood lining framing face!
    spEllipse(ctx, 0, -18.5 + bob, 9.8, 8.6, mouthRed, '#0d111b', 1.0);
    // Iconic row of crisp WHITE TRIANGULAR SHARK TEETH lining the hood opening!
    for (let tx = -7; tx <= 5; tx += 3) {
      spPoly(
        ctx,
        [
          [tx, -26 + bob],
          [tx + 1.5, -23.2 + bob],
          [tx + 3, -26 + bob],
        ],
        '#f8fafc',
        '#0d111b',
        0.5,
      );
    }

    // Soft sculpted anime face nestled inside shark hood
    spEllipse(ctx, 0, -17.5 + bob, 7.6, 7.2, skin);

    // Pale ice-blue hair locks framing cheeks + iconic wispy ahoge!
    spPoly(
      ctx,
      [
        [-8, -19 + bob],
        [-7, -24 + bob],
        [0, -25 + bob],
        [7, -24 + bob],
        [8, -19 + bob],
        [9, -11 + bob],
        [6, -12 + bob],
        [5, -18 + bob],
        [1, -18 + bob],
        [0, -21 + bob],
        [-1, -18 + bob],
        [-5, -18 + bob],
        [-6, -12 + bob],
        [-9, -11 + bob],
      ],
      hair,
    );
    spPx(ctx, -5, -22 + bob, 10, 1, hairHi);
    spPx(ctx, -8, -14 + bob, 2, 3, hairMid);
    spPx(ctx, 6, -14 + bob, 2, 3, hairMid);
    // Signature dark navy cube/shark-fin hair clip
    spVbox(ctx, -7, -22 + bob, 3, 2, navy);

    // Big sparkling Sapphire (or Red Gura crimson) anime eyes!
    spPx(ctx, -5.5, -18.5 + bob, 4, 1, '#09090b');
    spPx(ctx, 1.5, -18.5 + bob, 4, 1, '#09090b');
    spPx(ctx, -5, -17.5 + bob, 3.5, 3, eyeTop);
    spPx(ctx, 1.5, -17.5 + bob, 3.5, 3, eyeTop);
    spPx(ctx, -5, -15.5 + bob, 3.5, 1.5, eyeBot);
    spPx(ctx, 1.5, -15.5 + bob, 3.5, 1.5, eyeBot);
    spPx(ctx, -5, -17.5 + bob, 1.5, 1.5, '#ffffff');
    spPx(ctx, 1.5, -17.5 + bob, 1.5, 1.5, '#ffffff');
    // Rosy cheek blush
    spPx(ctx, -6, -14 + bob, 2, 1, '#fda4af');
    spPx(ctx, 4, -14 + bob, 2, 1, '#fda4af');
    // Mischievous iconic triangular SHARK-TEETH GRIN ("a"!)
    spPoly(ctx, [[-3, -13 + bob], [3, -13 + bob], [2, -11 + bob], [-2, -11 + bob]], '#9f1239', null);
    spPx(ctx, -2, -13 + bob, 1, 1, '#ffffff');
    spPx(ctx, 0, -13 + bob, 1, 1, '#ffffff');
    spPx(ctx, 2, -13 + bob, 1, 1, '#ffffff');
  }

  spFourPointStar(ctx, -19, -14 + sparkle, 2.2, sh ? '#fca5a5' : '#bae6fd');
  spFourPointStar(ctx, 21, -26 - sparkle, 2.5, goldHi);
}

function drawCDawgVA(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.1;
  const suit = pal.shiny ? '#f59e0b' : '#334155';
  // Welsh gentleman suit + crown
  box(ctx, -9, -8 + b, 18, 22, suit);
  r(ctx, -3, -8 + b, 6, 14, '#f8fafc');
  r(ctx, -1, -6 + b, 2, 10, '#dc2626');
  box(ctx, -8, -23 + b, 16, 14, '#f1c6a5');
  r(ctx, -9, -27 + b, 18, 6, '#3f2e21');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 2, '#0f172a');
    r(ctx, 2, -18 + b, 3, 2, '#0f172a');
    r(ctx, -5, -14 + b, 10, 3, '#3f2e21');
  }
  // Mini monke plush on shoulder
  box(ctx, -16, -15 + b, 7, 7, '#78350f');
  r(ctx, -15, -13 + b, 5, 4, '#d6b49c');
}

function drawDeacons(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 1.1;
  const robe = pal.shiny ? '#6366f1' : '#991b1b';
  // Flanking acolyte silhouettes
  box(ctx, -20, -6 + b, 9, 20, '#450a0a');
  box(ctx, 11, -6 + b, 9, 20, '#450a0a');
  // Archdeacon center figure
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [14, 17 + b], [-14, 17 + b]], robe);
  r(ctx, -3, -10 + b, 6, 26, '#facc15');
  box(ctx, -7, -26 + b, 14, 14, '#e5e7eb');
  tri(ctx, [[-7, -26 + b], [0, -37 + b], [7, -26 + b]], robe);
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#ef4444');
    r(ctx, 1, -20 + b, 3, 2, '#ef4444');
  }
  // Glowing golden candlestick staff
  box(ctx, 10, -28 + b, 3, 40, '#facc15');
  r(ctx, 8, -32 + b, 7, 5, '#fef08a');
}

function drawAbyssWatchers(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.4) * 1.4;
  const cloak = pal.shiny ? '#1e3a8a' : '#27272a';
  // Flowing tattered mantle
  tri(ctx, [[-12, -10 + b], [12, -10 + b], [17, 17 + b], [-17, 17 + b]], cloak);
  r(ctx, -6, -8 + b, 12, 16, '#52525b');
  // Signature pointed Farron helm
  box(ctx, -7, -24 + b, 14, 13, '#71717a');
  tri(ctx, [[-8, -24 + b], [0, -38 + b], [8, -24 + b]], cloak);
  if (!isBack) {
    r(ctx, -4, -19 + b, 8, 2, '#ef4444'); // embered eye slit
  }
  // Farron Greatsword & parry dagger
  box(ctx, 11, -26 + b, 3, 40, '#cbd5e1');
  r(ctx, 8, 0 + b, 9, 3, '#f59e0b');
  box(ctx, -16, -2 + b, 3, 18, '#94a3b8');
}

function drawPontiffSulyvahn(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.8) * 1.4;
  // Twin greatswords (Profaned Flame & Moonlit Frost)
  const fire = pal.shiny ? '#22d3ee' : '#f97316';
  const frost = pal.shiny ? '#f43f5e' : '#6366f1';
  box(ctx, -19, -28 + b, 4, 42, fire);
  box(ctx, 15, -28 + b, 4, 42, frost);
  // Tattered regal robes & wings
  tri(ctx, [[-8, -10 + b], [-22, -16 + b], [-16, 12 + b]], '#1e293b');
  tri(ctx, [[8, -10 + b], [22, -16 + b], [16, 12 + b]], '#1e293b');
  tri(ctx, [[-11, -12 + b], [11, -12 + b], [15, 17 + b], [-15, 17 + b]], '#f1f5f9');
  r(ctx, -4, -10 + b, 8, 26, '#7f1d1d');
  // Crowned metallic visage
  box(ctx, -7, -26 + b, 14, 14, '#cbd5e1');
  r(ctx, -9, -31 + b, 18, 5, '#facc15');
  if (!isBack) {
    r(ctx, -4, -20 + b, 3, 2, '#f97316');
    r(ctx, 1, -20 + b, 3, 2, '#6366f1');
  }
}

function drawSisterFriede(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.2;
  const ice = pal.shiny ? '#f43f5e' : '#7dd3fc';
  // Twin frost & blackflame scythes
  box(ctx, 13, -32 + b, 3, 46, '#334155');
  tri(ctx, [[14, -32 + b], [-10, -28 + b], [6, -20 + b]], ice);
  // Nunnery black habit + white wimple
  tri(ctx, [[-10, -10 + b], [10, -10 + b], [15, 17 + b], [-15, 17 + b]], '#18181b');
  box(ctx, -8, -26 + b, 16, 16, '#09090b');
  box(ctx, -6, -23 + b, 12, 11, '#f8fafc');
  if (!isBack) {
    r(ctx, -4, -19 + b, 3, 2, '#334155');
    r(ctx, 1, -19 + b, 3, 2, '#334155');
  }
}

// --- SOUTH PARK BOSSES (Strict flat matte construction-paper cutouts, ZERO glow!) ---

function drawMechaStreisand(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.2) * 0.8;
  const steel = pal.shiny ? '#9ca3af' : '#64748b';
  // Flat matte mecha dinosaur body
  box(ctx, -15, -14 + b, 30, 26, steel);
  box(ctx, -12, 10 + b, 9, 8, '#475569');
  box(ctx, 3, 10 + b, 9, 8, '#475569');
  // Triangle dorsal plates
  tri(ctx, [[-16, -8 + b], [-24, -14 + b], [-16, -1 + b]], '#b91c1c');
  tri(ctx, [[16, -8 + b], [24, -14 + b], [16, -1 + b]], '#b91c1c');
  // Paper head with iconic wig silhouette
  box(ctx, -11, -30 + b, 22, 17, '#a16207');
  box(ctx, -8, -26 + b, 16, 12, '#d4d4d8');
  if (!isBack) {
    r(ctx, -5, -22 + b, 4, 3, '#b91c1c');
    r(ctx, 1, -22 + b, 4, 3, '#b91c1c');
    r(ctx, -5, -17 + b, 10, 2, '#0f172a');
  }
}

function drawCthulhu(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 2.5) * 0.9;
  const hide = pal.shiny ? '#3f6212' : '#4d7c5d';
  // Flat matte bat wings
  tri(ctx, [[-12, -12 + b], [-25, -24 + b], [-20, 6 + b]], '#3f624c');
  tri(ctx, [[12, -12 + b], [25, -24 + b], [20, 6 + b]], '#3f624c');
  // Heavy body
  box(ctx, -14, -10 + b, 28, 25, hide);
  box(ctx, -11, -28 + b, 22, 19, hide);
  // Tentacle face (flat construction paper)
  if (!isBack) {
    r(ctx, -6, -22 + b, 4, 3, '#facc15');
    r(ctx, 2, -22 + b, 4, 3, '#facc15');
    for (let i = -3; i <= 3; i += 2) {
      box(ctx, i * 3 - 1, -15 + b, 3, 10, '#3f624c');
    }
  }
}

function drawSatan(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.4) * 0.8;
  const red = pal.shiny ? '#9333ea' : '#b91c1c';
  // Huge matte broad chest + tiny legs
  box(ctx, -16, -12 + b, 32, 22, red);
  box(ctx, -9, 10 + b, 18, 8, '#18181b');
  box(ctx, -10, -28 + b, 20, 16, red);
  tri(ctx, [[-9, -28 + b], [-14, -37 + b], [-4, -28 + b]], '#d6d3d1');
  tri(ctx, [[9, -28 + b], [14, -37 + b], [4, -28 + b]], '#d6d3d1');
  if (!isBack) {
    r(ctx, -5, -23 + b, 4, 4, '#f8fafc');
    r(ctx, 1, -23 + b, 4, 4, '#f8fafc');
    r(ctx, -4, -22 + b, 2, 2, '#0f172a');
    r(ctx, 2, -22 + b, 2, 2, '#0f172a');
    r(ctx, -4, -17 + b, 8, 2, '#0f172a');
  }
}

function drawCrabKing(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 0.9;
  const shell = pal.shiny ? '#0284c7' : '#dc2626';
  // Matte cardboard crab claws
  box(ctx, -23, -12 + b, 10, 12, shell);
  box(ctx, 13, -12 + b, 10, 12, shell);
  box(ctx, -14, -14 + b, 28, 22, shell);
  // Gold paper crown
  tri(ctx, [[-8, -14 + b], [-5, -23 + b], [0, -16 + b], [5, -23 + b], [8, -14 + b]], '#eab308');
  if (!isBack) {
    r(ctx, -6, -9 + b, 4, 4, '#f8fafc');
    r(ctx, 2, -9 + b, 4, 4, '#f8fafc');
    r(ctx, -5, -8 + b, 2, 2, '#0f172a');
    r(ctx, 3, -8 + b, 2, 2, '#0f172a');
    r(ctx, -4, -2 + b, 8, 2, '#0f172a');
  }
}

function drawDarthChef(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 0.7;
  const armor = pal.shiny ? '#334155' : '#18181b';
  box(ctx, -14, -10 + b, 28, 26, armor);
  r(ctx, -5, -4 + b, 10, 10, '#475569');
  r(ctx, -3, -2 + b, 2, 2, '#b91c1c');
  r(ctx, 1, -2 + b, 2, 2, '#16a34a');
  // Iconic round matte helmet
  box(ctx, -12, -29 + b, 24, 19, armor);
  if (!isBack) {
    r(ctx, -7, -23 + b, 5, 4, '#94a3b8');
    r(ctx, 2, -23 + b, 5, 4, '#94a3b8');
    tri(ctx, [[-4, -17 + b], [4, -17 + b], [0, -11 + b]], '#475569');
  }
  // Matte spatula saber
  box(ctx, 15, -24 + b, 3, 30, '#b91c1c');
}

function drawSantaClaus(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.2) * 0.8;
  const suit = pal.shiny ? '#15803d' : '#b91c1c';
  box(ctx, -14, -8 + b, 28, 23, suit);
  r(ctx, -14, 2 + b, 28, 4, '#18181b');
  r(ctx, -3, 1 + b, 6, 6, '#eab308');
  box(ctx, -11, -26 + b, 22, 18, '#f5c6a5');
  r(ctx, -12, -28 + b, 24, 6, suit);
  r(ctx, -12, -23 + b, 24, 4, '#f8fafc');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 3, '#0f172a');
    r(ctx, 2, -18 + b, 3, 3, '#0f172a');
    box(ctx, -10, -14 + b, 20, 10, '#f8fafc');
  }
}

function drawJesusBoss(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.0) * 0.7;
  const sash = pal.shiny ? '#2563eb' : '#b91c1c';
  box(ctx, -10, -8 + b, 20, 24, '#f5f5f4');
  r(ctx, -9, -8 + b, 6, 22, sash);
  box(ctx, -11, -27 + b, 22, 18, '#78350f');
  box(ctx, -8, -24 + b, 16, 13, '#f5c6a5');
  // Simple flat halo ring (matte gold, no glow!)
  r(ctx, -9, -32 + b, 18, 2, '#ca8a04');
  if (!isBack) {
    r(ctx, -5, -19 + b, 3, 3, '#0f172a');
    r(ctx, 2, -19 + b, 3, 3, '#0f172a');
    r(ctx, -6, -14 + b, 12, 4, '#78350f');
  }
}

function drawPcPrincipal(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.2) * 0.8;
  const polo = pal.shiny ? '#16a34a' : '#2563eb';
  box(ctx, -13, -8 + b, 26, 22, polo);
  r(ctx, -12, 12 + b, 24, 6, '#d6b48e');
  box(ctx, -11, -27 + b, 22, 19, '#f5c6a5');
  r(ctx, -12, -29 + b, 24, 6, '#92400e');
  if (!isBack) {
    // Iconic matte Oakley sunglasses
    box(ctx, -9, -22 + b, 18, 5, '#18181b');
    r(ctx, -4, -14 + b, 8, 2, '#0f172a');
  }
}

function drawBatDad(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.5) * 0.9;
  const suit = pal.shiny ? '#4f46e5' : '#334155';
  // Matte cardboard cape
  tri(ctx, [[-12, -8 + b], [-22, 14 + b], [22, 14 + b], [12, -8 + b]], '#18181b');
  box(ctx, -12, -8 + b, 24, 21, suit);
  r(ctx, -4, -4 + b, 8, 5, '#eab308');
  box(ctx, -11, -27 + b, 22, 19, '#18181b');
  tri(ctx, [[-10, -27 + b], [-11, -35 + b], [-4, -27 + b]], '#18181b');
  tri(ctx, [[10, -27 + b], [11, -35 + b], [4, -27 + b]], '#18181b');
  if (!isBack) {
    r(ctx, -7, -20 + b, 5, 3, '#f8fafc');
    r(ctx, 2, -20 + b, 5, 3, '#f8fafc');
    box(ctx, -6, -15 + b, 12, 6, '#f5c6a5');
  }
}

export const BESPOKE_SPRITES_BATCH4: Record<string, BespokeSpriteDrawer> = {
  asmongold: drawAsmongold,
  caseoh: drawCaseOh,
  ishowspark: drawIShowSpark,
  moist_blade: drawMoistBlade,
  kai_cenat: drawKaiCenat,
  ninja_hyper: drawNinjaHyper,
  jacksepticeye: drawJacksepticeye,
  jerma985: drawJerma985,
  dr_disrespect: drawDrDisrespect,
  mori_calliope: drawMoriCalliope,
  gawr_gura: drawGawrGura,
  cdawgva: drawCDawgVA,
  ds_deacons: drawDeacons,
  ds_abyss_watchers: drawAbyssWatchers,
  ds_pontiff: drawPontiffSulyvahn,
  ds_friede: drawSisterFriedeUpgraded,
  mecha_streisand: drawMechaStreisand,
  cthulhu: drawCthulhu,
  satan: drawSatan,
  crab_king: drawCrabKing,
  darth_chef: drawDarthChef,
  santa_claus_boss: drawSantaClaus,
  jesus_boss: drawJesusBoss,
  pc_principal_boss: drawPcPrincipal,
  bat_dad_boss: drawBatDad,
  filian: drawFilian,
};

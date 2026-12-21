/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack III (Batch 4: +25 Iconic Species)
 * Breaks the 100-sprite milestone! Expands bespoke coverage from 77 -> 102 across
 * fan-favorite Creators & VTubers, Dark Souls bosses, and matte-paper South Park legends.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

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

function drawFilian(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const hop = Math.abs(Math.sin(t * 4.4)) * -1.4;
  const tailWave = Math.round(Math.sin(t * 3.9) * 2);
  const earTwitch = Math.sin(t * 5.6) > 0.72 ? -1 : 0;
  const snackBob = Math.round(Math.sin(t * 5.2) * 1.1);
  const outline = '#120f1c';

  // Palette (normal iconic Rindo white/violet vs shiny Cyber-Grape neon edition)
  const hair = '#f5f7fc';
  const hairShade = '#cbd5e1';
  const hairLav = '#ddd6fe';
  const earPink = '#f9a8d4';
  const skin = '#fde6d5';
  const skinShade = '#e9c1a7';
  const eyeTop = pal.shiny ? '#06b6d4' : '#6b21a8';
  const eyeBot = pal.shiny ? '#67e8f9' : '#c084fc';
  const hoodMain = pal.shiny ? '#4c1d95' : '#f1f5f9';
  const hoodShade = pal.shiny ? '#2e1065' : '#cbd5e1';
  const sleeveCol = pal.shiny ? '#0e7490' : '#4c1d95';
  const sleeveHi = pal.shiny ? '#22d3ee' : '#7c3aed';
  const skirt = '#1e1b29';
  const skirtHi = '#3b3352';
  const accent = pal.shiny ? '#22d3ee' : '#a855f7';
  const bellGold = '#facc15';
  const trackerLed = pal.shiny ? '#67e8f9' : '#e879f9';

  // Subtle grounded contact shadow at y = 26
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(-11, 25, 22, 2);

  // --- LONG FLUFFY SWAYING WHITE-AND-LAVENDER CAT TAIL ---
  const tx = isBack ? 0 : 8;
  ctx.save();
  if (!isBack) {
    box(ctx, tx, 9 + hop, 6, 4, hair, outline);
    box(ctx, tx + 4, 5 + hop + tailWave * 0.4, 5, 5, hair, outline);
    box(ctx, tx + 7 + tailWave * 0.5, 0 + hop + tailWave * 0.6, 5, 6, hair, outline);
    box(ctx, tx + 6 + tailWave, -5 + hop + tailWave * 0.7, 5, 5, hairLav, outline);
    r(ctx, tx + 7 + tailWave, -4 + hop + tailWave * 0.7, 2, 3, '#ffffff');
    r(ctx, tx + 2, 10 + hop, 3, 2, hairShade);
  }
  ctx.restore();

  // --- LEGS, THIGH-HIGHS, VR ANKLE TRACKERS & SNEAKER BOOTS (grounded y = 26) ---
  // Left & right slim athletic thighs
  box(ctx, -6, 13 + hop * 0.4, 5, 4, skin, outline);
  box(ctx, 1, 13 + hop * 0.4, 5, 4, skin, outline);
  // White & violet thigh-high athletic socks
  box(ctx, -6, 16 + hop * 0.3, 5, 7, hair, outline);
  r(ctx, -6, 16 + hop * 0.3, 5, 2, accent); // violet garter band
  r(ctx, -6, 19 + hop * 0.3, 5, 1, accent);
  box(ctx, 1, 16 + hop * 0.3, 5, 7, hair, outline);
  r(ctx, 1, 16 + hop * 0.3, 5, 2, accent);
  r(ctx, 1, 19 + hop * 0.3, 5, 1, accent);
  // Glowing tiny VR ankle tracker pucks!
  r(ctx, -7, 20 + hop * 0.2, 2, 2, '#1e1b29');
  r(ctx, -7, 20 + hop * 0.2, 1, 1, trackerLed);
  r(ctx, 5, 20 + hop * 0.2, 2, 2, '#1e1b29');
  r(ctx, 6, 20 + hop * 0.2, 1, 1, trackerLed);
  // Chunky white & violet sneaker boots (bottom flush y = 26)
  box(ctx, -7, 22, 6, 4, '#f8fafc', outline);
  r(ctx, -7, 23, 6, 1, accent);
  r(ctx, -7, 25, 6, 1, '#581c87'); // violet sole trim
  box(ctx, 1, 22, 6, 4, '#f8fafc', outline);
  r(ctx, 1, 23, 6, 1, accent);
  r(ctx, 1, 25, 6, 1, '#581c87');

  // --- PLEATED SKATER SKIRT + WAIST VR TRACKER ---
  box(ctx, -8, 8 + hop * 0.7, 16, 6, skirt, outline);
  r(ctx, -7, 9 + hop * 0.7, 2, 4, skirtHi);
  r(ctx, -2, 9 + hop * 0.7, 2, 4, skirtHi);
  r(ctx, 3, 9 + hop * 0.7, 2, 4, skirtHi);
  r(ctx, -7, 13 + hop * 0.7, 14, 1, accent); // crisp lilac hem stripe
  // Waist belt + Vive-style VR hip tracker
  r(ctx, -7, 8 + hop * 0.7, 14, 2, accent);
  r(ctx, -2, 7 + hop * 0.7, 4, 3, '#1e1b29');
  r(ctx, -1, 8 + hop * 0.7, 2, 1, trackerLed);

  // --- CROPPED SPORTY WHITE & ROYAL-VIOLET HOODIE ---
  box(ctx, -7, -7 + hop, 14, 15, hoodMain, outline);
  r(ctx, -6, 6 + hop, 12, 2, accent); // cropped hem stripe
  if (!isBack) {
    // Center zip + violet drawstrings + soft fabric highlight
    r(ctx, 0, -6 + hop, 1, 13, '#64748b');
    r(ctx, -3, -5 + hop, 1, 6, accent);
    r(ctx, 2, -5 + hop, 1, 6, accent);
    r(ctx, -3, 1 + hop, 1, 1, bellGold);
    r(ctx, 2, 1 + hop, 1, 1, bellGold);
    r(ctx, -6, -6 + hop, 3, 4, '#ffffff');
    // Black velvet cat-choker + golden bell!
    r(ctx, -5, -9 + hop, 10, 2, '#18181b');
    box(ctx, -2, -8 + hop, 4, 3, bellGold, outline);
    r(ctx, -1, -7 + hop, 1, 1, '#fef9c3');
  } else {
    // Draped purple-trimmed hood on back view
    box(ctx, -7, -8 + hop, 14, 9, sleeveCol, outline);
    r(ctx, -5, -6 + hop, 10, 2, sleeveHi);
    r(ctx, -4, -3 + hop, 8, 3, hoodMain);
  }

  // Sporty pushed-up violet sleeves & agile arms
  box(ctx, -12, -6 + hop, 5, 10, sleeveCol, outline);
  r(ctx, -11, -5 + hop, 2, 7, sleeveHi);
  r(ctx, -11, 3 + hop, 3, 3, skin); // playful right paw hand
  box(ctx, 7, -6 + hop + snackBob * 0.4, 5, 10, sleeveCol, outline);
  r(ctx, 8, -5 + hop + snackBob * 0.4, 2, 7, sleeveHi);
  r(ctx, 8, 3 + hop + snackBob * 0.4, 3, 3, skin);

  // --- WELCH'S-STYLE GRAPE FRUIT SNACK POUCH (front left hand!) ---
  if (!isBack) {
    const sy = -1 + hop + snackBob;
    box(ctx, 11, sy, 7, 9, '#6d28d9', outline);
    r(ctx, 12, sy + 1, 5, 2, '#e879f9'); // glossy wrapper sheen
    r(ctx, 12, sy + 4, 5, 3, '#f8fafc'); // label band
    r(ctx, 13, sy + 5, 3, 1, '#7e22ce');
    // Tiny floating gummy fruit snacks popping out!
    r(ctx, 12, sy - 3, 2, 2, '#f472b6');
    r(ctx, 15, sy - 5, 2, 2, '#c084fc');
    r(ctx, 14, sy - 2, 2, 2, pal.shiny ? '#fde047' : '#ef4444');
  }

  // --- BACK LAYER OF FLUFFY WHITE CAT-GIRL BOB HAIR ---
  box(ctx, -11, -27 + hop, 22, 20, hairShade, outline);
  box(ctx, -12, -23 + hop, 5, 14, hair, outline); // left bouncy cheek tuft
  r(ctx, -11, -13 + hop, 3, 4, hairLav);
  box(ctx, 7, -23 + hop, 5, 14, hair, outline); // right bouncy cheek tuft
  r(ctx, 8, -13 + hop, 3, 4, hairLav);

  // --- OVERSIZED EXPRESSIVE WHITE CAT EARS (NEKOMIMI!) ---
  // Left ear
  tri(ctx, [[-9, -25 + hop], [-12, -37 + hop + earTwitch], [-2, -27 + hop]], hair, outline);
  tri(ctx, [[-8, -26 + hop], [-10, -34 + hop + earTwitch], [-4, -27 + hop]], earPink, '#be185d');
  // Right ear
  tri(ctx, [[9, -25 + hop], [12, -37 + hop], [2, -27 + hop]], hair, outline);
  tri(ctx, [[8, -26 + hop], [10, -34 + hop], [4, -27 + hop]], earPink, '#be185d');

  // --- HEAD & FACE ---
  if (!isBack) {
    // Soft rounded anime face
    box(ctx, -8, -26 + hop, 16, 17, skin, outline);
    r(ctx, -7, -14 + hop, 14, 1, '#fda4af'); // rosy cheek blush base
    r(ctx, -7, -14 + hop, 3, 2, '#fbcfe8');
    r(ctx, 4, -14 + hop, 3, 2, '#fbcfe8');
    // Snowy-white layered bangs sweeping across forehead
    box(ctx, -9, -28 + hop, 18, 7, hair, outline);
    r(ctx, -8, -27 + hop, 16, 2, '#ffffff');
    r(ctx, -5, -22 + hop, 3, 3, hair);
    r(ctx, -1, -22 + hop, 3, 4, hair); // center wispy strand
    r(ctx, 4, -22 + hop, 3, 3, hair);
    // Cute violet star hair clips!
    r(ctx, -8, -24 + hop, 3, 2, accent);
    r(ctx, -7, -25 + hop, 1, 4, '#f8fafc');
    // Iconic BIG bright Violet-Purple Anime Eyes!
    r(ctx, -6, -19 + hop, 4, 5, eyeTop);
    r(ctx, -6, -16 + hop, 4, 2, eyeBot);
    r(ctx, -6, -19 + hop, 2, 2, '#ffffff'); // glossy sparkle highlight
    r(ctx, -3, -15 + hop, 1, 1, '#f8fafc');
    r(ctx, -7, -20 + hop, 5, 1, '#1e1b29'); // crisp anime upper lash
    r(ctx, 2, -19 + hop, 4, 5, eyeTop);
    r(ctx, 2, -16 + hop, 4, 2, eyeBot);
    r(ctx, 2, -19 + hop, 2, 2, '#ffffff');
    r(ctx, 5, -15 + hop, 1, 1, '#f8fafc');
    r(ctx, 2, -20 + hop, 5, 1, '#1e1b29');
    // Cheeky little fang grin (:3 gremlin smile!)
    r(ctx, -3, -12 + hop, 6, 1, '#7f1d1d');
    r(ctx, -2, -11 + hop, 4, 1, '#fb7185');
    r(ctx, -2, -12 + hop, 1, 2, '#f8fafc'); // tiny cute fang!
    r(ctx, 0, -13 + hop, 1, 1, skinShade); // tiny button nose
  } else {
    // Back view: full fluffy snowy-white bob hair + lavender tips + tail curling up!
    box(ctx, -10, -27 + hop, 20, 21, hair, outline);
    r(ctx, -9, -25 + hop, 3, 15, '#ffffff');
    r(ctx, -3, -24 + hop, 3, 16, hairShade);
    r(ctx, 3, -25 + hop, 3, 15, '#ffffff');
    r(ctx, 7, -23 + hop, 2, 13, hairShade);
    r(ctx, -9, -9 + hop, 18, 3, hairLav); // soft lavender bob tip gradient
    // Iconic fluffy cat tail rising right up center-back!
    box(ctx, -3, 10 + hop, 6, 4, hair, outline);
    box(ctx, 1 + tailWave * 0.4, 5 + hop, 5, 6, hair, outline);
    box(ctx, 3 + tailWave * 0.7, 0 + hop, 5, 6, hairLav, outline);
  }
  void hoodShade;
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

function drawMoriCalliope(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 3.6) * 1.3;
  const pink = pal.shiny ? '#38bdf8' : '#f472b6';
  // Massive grim reaper scythe
  box(ctx, 13, -34 + b, 3, 50, '#18181b');
  tri(ctx, [[15, -34 + b], [-12, -30 + b], [8, -22 + b]], '#94a3b8');
  // Black reaper gown & veil
  tri(ctx, [[-10, -8 + b], [10, -8 + b], [15, 17 + b], [-15, 17 + b]], '#18181b');
  r(ctx, -4, -6 + b, 8, 12, '#dc2626');
  // Long pink hair + tiara
  box(ctx, -11, -26 + b, 22, 18, pink);
  box(ctx, -8, -23 + b, 16, 12, '#fde2e4');
  r(ctx, -5, -28 + b, 10, 3, '#facc15');
  if (!isBack) {
    r(ctx, -5, -18 + b, 3, 3, '#dc2626');
    r(ctx, 2, -18 + b, 3, 3, '#dc2626');
  }
}

function drawGawrGura(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const b = Math.sin(t * 4.8) * 1.5;
  const blue = pal.shiny ? '#f472b6' : '#38bdf8';
  // Shark tail
  tri(ctx, [[-10, 8 + b], [-22, 2 + b], [-18, 14 + b]], blue);
  // Blue & white shark hoodie
  box(ctx, -9, -8 + b, 18, 21, '#f8fafc');
  r(ctx, -9, -8 + b, 18, 6, blue);
  // Iconic shark hood
  box(ctx, -11, -27 + b, 22, 18, blue);
  tri(ctx, [[-5, -27 + b], [0, -34 + b], [5, -27 + b]], blue);
  box(ctx, -7, -21 + b, 14, 11, '#fde8e8');
  if (!isBack) {
    r(ctx, -5, -17 + b, 3, 3, '#0284c7');
    r(ctx, 2, -17 + b, 3, 3, '#0284c7');
    r(ctx, -7, -23 + b, 14, 2, '#f8fafc'); // shark teeth hood trim
  }
  // Golden trident
  box(ctx, 13, -24 + b, 2, 36, '#facc15');
  r(ctx, 10, -28 + b, 8, 5, '#38bdf8');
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
  ds_friede: drawSisterFriede,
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

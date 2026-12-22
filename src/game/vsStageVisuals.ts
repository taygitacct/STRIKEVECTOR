import type { VsStageDef, VsSwarmArchetype } from './vampireSurvivorsData';

/**
 * Wider classic Vampire Survivors–style world zoom (~84% more visible arena area
 * than the legacy 1.25× zoom) so approaching hordes, props, and kiting lanes read clearly.
 */
export const VS_WORLD_ZOOM = 0.92;
export const VS_WORLD_TILE = 84;

export interface VsStageLightingProfile {
  /** Normalized directional light cast offset (upper-left sun/moon -> lower-right SE shadow). */
  shadowDx: number;
  shadowDy: number;
  /** Core base occlusion alpha right underneath an object/actor. */
  coreAlpha: number;
  /** Soft outer penumbra alpha. */
  penumbraAlpha: number;
  /** RGB string used in shadow gradients/fills. */
  shadowRgb: string;
  /** Flat matte paper cutout shadow posture (strictly enabled for Frozen South Park Basin). */
  matteFlat: boolean;
  /** Gentle ambient foliage/glow accent. */
  ambientTint: string;
}

const DEFAULT_LIGHTING: VsStageLightingProfile = {
  shadowDx: 0.78,
  shadowDy: 0.42,
  coreAlpha: 0.44,
  penumbraAlpha: 0.18,
  shadowRgb: '4, 10, 8',
  matteFlat: false,
  ambientTint: 'rgba(217, 249, 157, 0.58)',
};

export function getStageLightingProfile(stageId: VsStageDef['id']): VsStageLightingProfile {
  switch (stageId) {
    case 'mad_forest':
      return {
        shadowDx: 0.85,
        shadowDy: 0.44,
        coreAlpha: 0.48,
        penumbraAlpha: 0.22,
        shadowRgb: '3, 12, 6',
        matteFlat: false,
        ambientTint: 'rgba(217, 249, 157, 0.62)',
      };
    case 'inlaid_library':
      return {
        shadowDx: 0.7,
        shadowDy: 0.48,
        coreAlpha: 0.46,
        penumbraAlpha: 0.22,
        shadowRgb: '12, 5, 16',
        matteFlat: false,
        ambientTint: 'rgba(251, 191, 36, 0.42)',
      };
    case 'night_city':
      return {
        shadowDx: 0.65,
        shadowDy: 0.5,
        coreAlpha: 0.48,
        penumbraAlpha: 0.2,
        shadowRgb: '4, 8, 18',
        matteFlat: false,
        ambientTint: 'rgba(56, 189, 248, 0.36)',
      };
    case 'abyss_kiln':
      return {
        shadowDx: 0.82,
        shadowDy: 0.46,
        coreAlpha: 0.5,
        penumbraAlpha: 0.24,
        shadowRgb: '14, 4, 4',
        matteFlat: false,
        ambientTint: 'rgba(251, 146, 60, 0.46)',
      };
    case 'boss_pantheon':
      return {
        shadowDx: 0.76,
        shadowDy: 0.44,
        coreAlpha: 0.45,
        penumbraAlpha: 0.2,
        shadowRgb: '10, 6, 18',
        matteFlat: false,
        ambientTint: 'rgba(251, 191, 36, 0.38)',
      };
    case 'neon_foundry':
      return {
        shadowDx: 0.72,
        shadowDy: 0.48,
        coreAlpha: 0.46,
        penumbraAlpha: 0.2,
        shadowRgb: '3, 7, 16',
        matteFlat: false,
        ambientTint: 'rgba(56, 189, 248, 0.38)',
      };
    case 'south_park_basin':
      // Strict matte construction-paper shadows (no soft glow or gradient sheen)
      return {
        shadowDx: 0.55,
        shadowDy: 0.36,
        coreAlpha: 0.24,
        penumbraAlpha: 0,
        shadowRgb: '15, 23, 42',
        matteFlat: true,
        ambientTint: 'rgba(226, 232, 240, 0.48)',
      };
    case 'clockwork_spire':
      return {
        shadowDx: 0.84,
        shadowDy: 0.42,
        coreAlpha: 0.46,
        penumbraAlpha: 0.2,
        shadowRgb: '14, 9, 4',
        matteFlat: false,
        ambientTint: 'rgba(251, 191, 36, 0.44)',
      };
    default:
      return DEFAULT_LIGHTING;
  }
}

/**
 * Fast zero-shadowBlur soft directional ellipse shadow (two-layer penumbra + contact core).
 * In matteFlat mode (South Park stage), draws a clean flat construction-paper offset oval.
 */
export function drawSoftDirectionalShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  profile: VsStageLightingProfile,
  castLen = 0,
  alphaScale = 1,
): void {
  const safeRx = Math.max(1, rx);
  const safeRy = Math.max(1, ry);
  const ox = profile.shadowDx * castLen;
  const oy = profile.shadowDy * castLen;

  if (profile.matteFlat) {
    ctx.fillStyle = `rgba(${profile.shadowRgb}, ${(profile.coreAlpha * alphaScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x + ox * 0.55, y + oy * 0.55, safeRx, safeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Outer feathered cast penumbra
  if (castLen > 0.5 || profile.penumbraAlpha > 0) {
    const px = x + ox * 0.68;
    const py = y + oy * 0.68;
    const prx = safeRx * (castLen > 0 ? 1.24 : 1.18);
    const pry = safeRy * (castLen > 0 ? 1.18 : 1.15);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, pry / prx);
    const grad = ctx.createRadialGradient(0, 0, prx * 0.16, 0, 0, prx);
    grad.addColorStop(0, `rgba(${profile.shadowRgb}, ${(profile.penumbraAlpha * alphaScale * 1.15).toFixed(3)})`);
    grad.addColorStop(0.58, `rgba(${profile.shadowRgb}, ${(profile.penumbraAlpha * alphaScale * 0.62).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${profile.shadowRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, prx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ground contact ambient occlusion right underneath base
  ctx.save();
  ctx.translate(x + ox * 0.16, y + oy * 0.14);
  ctx.scale(1, safeRy / safeRx);
  const core = ctx.createRadialGradient(0, 0, safeRx * 0.1, 0, 0, safeRx * 0.96);
  core.addColorStop(0, `rgba(${profile.shadowRgb}, ${(profile.coreAlpha * alphaScale).toFixed(3)})`);
  core.addColorStop(0.65, `rgba(${profile.shadowRgb}, ${(profile.coreAlpha * alphaScale * 0.45).toFixed(3)})`);
  core.addColorStop(1, `rgba(${profile.shadowRgb}, 0)`);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, safeRx * 0.96, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Soft skewed rectangular cast shadow for fences, bookshelves, kiosks, and benches.
 */
export function drawSoftRectShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  profile: VsStageLightingProfile,
  castLen = 14,
  alphaScale = 1,
): void {
  const ox = profile.shadowDx * castLen;
  const oy = profile.shadowDy * castLen;
  const x0 = x;
  const y0 = y + h;
  const x1 = x + w;
  const y1 = y + h;

  if (profile.matteFlat) {
    ctx.fillStyle = `rgba(${profile.shadowRgb}, ${(profile.coreAlpha * alphaScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x1 + ox * 0.65, y1 + oy * 0.65);
    ctx.lineTo(x0 + ox * 0.65, y0 + oy * 0.65);
    ctx.closePath();
    ctx.fill();
    return;
  }

  ctx.save();
  // Soft outer fringe polygon
  const pad = 4;
  ctx.fillStyle = `rgba(${profile.shadowRgb}, ${(profile.penumbraAlpha * alphaScale * 0.72).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(x0 - pad * 0.5, y0 - 1);
  ctx.lineTo(x1 + pad * 0.5, y1 - 1);
  ctx.lineTo(x1 + ox + pad, y1 + oy + pad * 0.7);
  ctx.lineTo(x0 + ox - pad * 0.2, y0 + oy + pad * 0.7);
  ctx.closePath();
  ctx.fill();

  // Closer core contact strip fading toward cast tip
  const grad = ctx.createLinearGradient(x0, y0, x0 + ox, y0 + oy);
  grad.addColorStop(0, `rgba(${profile.shadowRgb}, ${(profile.coreAlpha * alphaScale * 0.92).toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(${profile.shadowRgb}, ${(profile.penumbraAlpha * alphaScale * 0.9).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${profile.shadowRgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - 1);
  ctx.lineTo(x1, y1 - 1);
  ctx.lineTo(x1 + ox, y1 + oy);
  ctx.lineTo(x0 + ox, y0 + oy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Phase 1 Hero Stage: Mad Forest Layered Foliage, Bushes, Fences & Trees
// ---------------------------------------------------------------------------

export function drawForestBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  variant: number,
  profile: VsStageLightingProfile,
  time: number,
  reducedFlashing: boolean,
): void {
  const sway = reducedFlashing ? 0 : Math.sin(time * 1.65 + x * 0.04 + y * 0.03) * 1.1 * scale;
  const r = 13.5 * scale;

  drawSoftDirectionalShadow(ctx, x, y + r * 0.48, r * 1.32, r * 0.56, profile, 9 * scale, 0.92);

  // Dark base foliage silhouette
  ctx.fillStyle = variant === 2 ? '#123620' : '#0f2f1c';
  ctx.beginPath();
  ctx.arc(x - r * 0.62 + sway * 0.35, y + r * 0.14, r * 0.68, 0, Math.PI * 2);
  ctx.arc(x + r * 0.62 + sway * 0.35, y + r * 0.16, r * 0.64, 0, Math.PI * 2);
  ctx.arc(x + sway * 0.55, y - r * 0.16, r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  // Mid leaf tufts
  ctx.fillStyle = variant === 0 ? '#1b5a2f' : variant === 1 ? '#1e6333' : '#255e2c';
  ctx.beginPath();
  ctx.arc(x - r * 0.42 + sway * 0.7, y - r * 0.06, r * 0.54, 0, Math.PI * 2);
  ctx.arc(x + r * 0.38 + sway * 0.7, y - r * 0.02, r * 0.48, 0, Math.PI * 2);
  ctx.arc(x - r * 0.04 + sway * 0.8, y - r * 0.34, r * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Upper-left sun-kissed leaf rim puffs
  ctx.fillStyle = variant === 2 ? '#4d7c2b' : '#2e8b47';
  ctx.beginPath();
  ctx.arc(x - r * 0.3 + sway, y - r * 0.32, r * 0.34, 0, Math.PI * 2);
  ctx.arc(x + r * 0.1 + sway, y - r * 0.46, r * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // Tiny wild berries / pale woodland blossoms on select variants
  if (variant === 1) {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(x - r * 0.22 + sway * 0.6, y + r * 0.04, 1.8 * scale, 0, Math.PI * 2);
    ctx.arc(x + r * 0.34 + sway * 0.6, y - r * 0.1, 1.6 * scale, 0, Math.PI * 2);
    ctx.arc(x + r * 0.06 + sway * 0.6, y - r * 0.24, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x - r * 0.36 + sway * 0.6, y - r * 0.18, 1.6 * scale, 0, Math.PI * 2);
    ctx.arc(x + r * 0.24 + sway * 0.6, y - r * 0.28, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawForestRockCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  variant: number,
  profile: VsStageLightingProfile,
): void {
  drawSoftDirectionalShadow(ctx, x, y + 7 * scale, 21 * scale, 10 * scale, profile, 12 * scale, 0.95);

  // Side pebble stone
  const px = variant === 0 ? x - 14 * scale : x + 13 * scale;
  const py = y + 4 * scale;
  ctx.fillStyle = '#3f4844';
  ctx.beginPath();
  ctx.ellipse(px, py, 7.5 * scale, 5.2 * scale, variant === 0 ? -0.2 : 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#68736d';
  ctx.beginPath();
  ctx.ellipse(px - 1.5 * scale, py - 1.6 * scale, 4.2 * scale, 2.4 * scale, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Main boulder shaded base
  ctx.fillStyle = '#37403c';
  ctx.beginPath();
  ctx.ellipse(x, y + 1 * scale, 17.5 * scale, 12.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Mid facet
  ctx.fillStyle = '#535e58';
  ctx.beginPath();
  ctx.ellipse(x - 1.6 * scale, y - 1.2 * scale, 14.2 * scale, 9.6 * scale, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // Upper-left light bevel
  ctx.fillStyle = '#75827b';
  ctx.beginPath();
  ctx.ellipse(x - 5.2 * scale, y - 4.2 * scale, 7.8 * scale, 4.6 * scale, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Draped moss patch
  ctx.fillStyle = '#256032';
  ctx.beginPath();
  ctx.ellipse(x - 3 * scale, y - 5.6 * scale, 8.6 * scale, 4.2 * scale, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8a4b';
  ctx.beginPath();
  ctx.ellipse(x - 5 * scale, y - 6.8 * scale, 4.8 * scale, 2.1 * scale, -0.25, 0, Math.PI * 2);
  ctx.fill();
}

export function drawForestFence(
  ctx: CanvasRenderingContext2D,
  drawX: number,
  drawY: number,
  variant: number,
  profile: VsStageLightingProfile,
): void {
  const railX = drawX + 8;
  const railW = 68;
  const baseY = drawY + 46;

  // Unified angled SE soft shadow under fence span & posts
  drawSoftRectShadow(ctx, railX, baseY - 4, railW, 4, profile, 16, 0.92);
  drawSoftDirectionalShadow(ctx, railX + 9, baseY, 7, 3.8, profile, 14, 0.8);
  drawSoftDirectionalShadow(ctx, railX + railW - 9, baseY, 7, 3.8, profile, 14, 0.8);

  // Grass tufts tucked behind posts
  ctx.fillStyle = '#1f5e2e';
  ctx.beginPath();
  ctx.arc(railX + 10, baseY - 1, 5.5, 0, Math.PI * 2);
  ctx.arc(railX + railW - 10, baseY - 1, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Lower horizontal wooden rail (shaded underside + lit top edge)
  ctx.fillStyle = '#4e3119';
  ctx.fillRect(railX, drawY + 35, railW, 5.5);
  ctx.fillStyle = '#754a26';
  ctx.fillRect(railX, drawY + 35, railW, 2.4);

  // Upper horizontal wooden rail
  ctx.fillStyle = '#5a381d';
  ctx.fillRect(railX, drawY + 25, railW, 5.5);
  ctx.fillStyle = '#8b5a30';
  ctx.fillRect(railX, drawY + 25, railW, 2.2);

  // Subtle wood-knot crack detail
  if (variant % 2 === 1) {
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(railX + 26, drawY + 27, 8, 1.5);
    ctx.fillRect(railX + 42, drawY + 37, 10, 1.5);
  }

  // Two vertical end posts (with center post on longer aesthetic read)
  for (const px of [railX + 6, railX + railW / 2 - 3.5, railX + railW - 13]) {
    ctx.fillStyle = '#4a2d16';
    ctx.fillRect(px, drawY + 18, 7.5, 29);
    ctx.fillStyle = '#7c4f2a';
    ctx.fillRect(px, drawY + 18, 4.2, 28);
    // Chamfered post cap highlighted upper-left
    ctx.fillStyle = '#a47143';
    ctx.fillRect(px - 0.5, drawY + 17, 8.5, 2.8);
  }
}

export function drawForestTrunk(
  ctx: CanvasRenderingContext2D,
  drawX: number,
  drawY: number,
  scale: number,
  profile: VsStageLightingProfile,
): void {
  // Long soft canopy + trunk shadow projected southeast from upper-left sun
  drawSoftDirectionalShadow(
    ctx,
    drawX,
    drawY + 11 * scale,
    30 * scale,
    13.5 * scale,
    profile,
    30 * scale,
    1.0,
  );

  // Small mossy root cluster collar
  ctx.fillStyle = '#1b4b26';
  ctx.beginPath();
  ctx.ellipse(drawX - 8 * scale, drawY + 10 * scale, 6 * scale, 3 * scale, -0.35, 0, Math.PI * 2);
  ctx.ellipse(drawX + 7 * scale, drawY + 11 * scale, 5.5 * scale, 2.8 * scale, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Flared roots & trunk base
  ctx.fillStyle = '#3f2513';
  ctx.beginPath();
  ctx.moveTo(drawX - 10 * scale, drawY + 12 * scale);
  ctx.quadraticCurveTo(drawX - 6.5 * scale, drawY + 2 * scale, drawX - 6 * scale, drawY - 18 * scale);
  ctx.lineTo(drawX + 6 * scale, drawY - 18 * scale);
  ctx.quadraticCurveTo(drawX + 6.5 * scale, drawY + 2 * scale, drawX + 10.5 * scale, drawY + 12 * scale);
  ctx.closePath();
  ctx.fill();

  // Lit upper-left bark half
  ctx.fillStyle = '#6a4224';
  ctx.beginPath();
  ctx.moveTo(drawX - 9.5 * scale, drawY + 11.5 * scale);
  ctx.quadraticCurveTo(drawX - 6 * scale, drawY + 2 * scale, drawX - 5.8 * scale, drawY - 18 * scale);
  ctx.lineTo(drawX + 0.5 * scale, drawY - 18 * scale);
  ctx.lineTo(drawX - 0.5 * scale, drawY + 12 * scale);
  ctx.closePath();
  ctx.fill();

  // Bark ridge highlights
  ctx.fillStyle = '#855632';
  ctx.fillRect(drawX - 4 * scale, drawY - 14 * scale, 1.8 * scale, 21 * scale);
  ctx.fillStyle = '#2d1a0d';
  ctx.fillRect(drawX + 2 * scale, drawY - 12 * scale, 1.6 * scale, 19 * scale);
}

export function drawForestCanopy(
  ctx: CanvasRenderingContext2D,
  kind: 'tree' | 'pine',
  x: number,
  y: number,
  scale: number,
  variant: number,
  time: number,
  reducedFlashing: boolean,
  alpha: number,
): void {
  const sway = reducedFlashing ? 0 : Math.sin(time * 1.15 + x * 0.025 + y * 0.02) * 1.9 * scale;
  ctx.save();
  ctx.globalAlpha = alpha;

  if (kind === 'tree') {
    const r = 28 * scale;
    // Deep under-crown shadow volume
    ctx.fillStyle = variant === 2 ? '#123a21' : '#0f361e';
    ctx.beginPath();
    ctx.arc(x - r * 0.36 + sway * 0.45, y + r * 0.22, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.38 + sway * 0.45, y + r * 0.22, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.04 + sway * 0.5, y - r * 0.14, r * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Mid foliage canopy puffs
    ctx.fillStyle = variant === 0 ? '#166534' : variant === 1 ? '#1a6e38' : '#256632';
    ctx.beginPath();
    ctx.arc(x - r * 0.42 + sway * 0.75, y - r * 0.02, r * 0.56, 0, Math.PI * 2);
    ctx.arc(x + r * 0.34 + sway * 0.75, y + r * 0.02, r * 0.52, 0, Math.PI * 2);
    ctx.arc(x - r * 0.02 + sway * 0.85, y - r * 0.34, r * 0.64, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit upper-left crown highlights
    ctx.fillStyle = variant === 2 ? '#4d8b35' : '#22a055';
    ctx.beginPath();
    ctx.arc(x - r * 0.26 + sway, y - r * 0.34, r * 0.42, 0, Math.PI * 2);
    ctx.arc(x + r * 0.08 + sway, y - r * 0.5, r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Crisp dapple highlight specks
    ctx.fillStyle = variant === 2 ? '#84cc16' : '#4ade80';
    ctx.beginPath();
    ctx.arc(x - r * 0.38 + sway, y - r * 0.44, r * 0.13, 0, Math.PI * 2);
    ctx.arc(x - r * 0.1 + sway, y - r * 0.6, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 3-tier scalloped alpine pine with split lit/shaded faces
    const s = 27 * scale;
    const tiers = [
      { yOff: s * 0.62, topOff: -s * 0.55, w: s * 1.12, dark: '#0b351e', mid: '#12532d', hi: '#1b6d3c', swayMul: 0.45 },
      { yOff: s * 0.12, topOff: -s * 1.05, w: s * 0.88, dark: '#0e3f23', mid: '#166534', hi: '#228b49', swayMul: 0.72 },
      { yOff: -s * 0.36, topOff: -s * 1.62, w: s * 0.64, dark: '#114b2a', mid: '#1b7a3f', hi: '#2fa359', swayMul: 1.0 },
    ];
    for (const tier of tiers) {
      const tx = x + sway * tier.swayMul;
      // Right/full shaded triangle
      ctx.fillStyle = tier.dark;
      ctx.beginPath();
      ctx.moveTo(tx, y + tier.topOff);
      ctx.lineTo(tx + tier.w, y + tier.yOff);
      ctx.lineTo(tx, y + tier.yOff + 4 * scale);
      ctx.lineTo(tx - tier.w, y + tier.yOff);
      ctx.closePath();
      ctx.fill();
      // Left sunlit needle face
      ctx.fillStyle = tier.mid;
      ctx.beginPath();
      ctx.moveTo(tx, y + tier.topOff);
      ctx.lineTo(tx + tier.w * 0.12, y + tier.yOff + 3 * scale);
      ctx.lineTo(tx - tier.w, y + tier.yOff);
      ctx.closePath();
      ctx.fill();
      // Upper-left crisp highlight wedge
      ctx.fillStyle = tier.hi;
      ctx.beginPath();
      ctx.moveTo(tx, y + tier.topOff);
      ctx.lineTo(tx - tier.w * 0.18, y + (tier.topOff + tier.yOff) * 0.56);
      ctx.lineTo(tx - tier.w * 0.68, y + tier.yOff - 2 * scale);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Phase 2 Polished Stage Props Across All Remaining 7 Biomes
// ---------------------------------------------------------------------------

export function drawStagePillarOrKiosk(
  ctx: CanvasRenderingContext2D,
  stageId: VsStageDef['id'],
  kind: 'pillar' | 'kiosk' | 'tree' | 'pine',
  x: number,
  y: number,
  scale: number,
  variant: number,
  time: number,
  reducedFlashing: boolean,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;

  if (stageId === 'south_park_basin') {
    // Strictly matte construction-paper evergreen tree / snowbank (zero neon/glow)
    const s = 25 * scale;
    if (kind === 'pine' || kind === 'tree') {
      ctx.fillStyle = '#2d4f3f';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.4);
      ctx.lineTo(x + s * 0.96, y + s * 0.52);
      ctx.lineTo(x - s * 0.96, y + s * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3f6a54';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.4);
      ctx.lineTo(x + s * 0.08, y + s * 0.52);
      ctx.lineTo(x - s * 0.96, y + s * 0.52);
      ctx.closePath();
      ctx.fill();
      // Matte snow cap triangle
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.4);
      ctx.lineTo(x + s * 0.44, y - s * 0.56);
      ctx.lineTo(x - s * 0.44, y - s * 0.56);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 14, y - 28, 28, 40);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x - 16, y - 32, 32, 7);
    }
    ctx.restore();
    return;
  }

  if (kind === 'kiosk') {
    const accent = variant === 0 ? '#22d3ee' : variant === 1 ? '#facc15' : '#f472b6';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 19, y - 28, 38, 44);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 17, y - 26, 22, 40);
    // Awning stripe
    ctx.fillStyle = accent;
    ctx.fillRect(x - 21, y - 31, 42, 6);
    // Lit screen
    ctx.fillStyle = '#020617';
    ctx.fillRect(x - 12, y - 19, 24, 15);
    ctx.fillStyle = accent;
    ctx.globalAlpha = alpha * (reducedFlashing ? 0.65 : 0.72 + Math.sin(time * 4 + x) * 0.14);
    ctx.fillRect(x - 10, y - 17, 20, 11);
    ctx.restore();
    return;
  }

  // Fluted architectural pillar (Kiln, Pantheon, Foundry, Clockwork Spire)
  const w = 26 * scale;
  const h = 48 * scale;
  const baseCol =
    stageId === 'abyss_kiln'
      ? '#291c1c'
      : stageId === 'clockwork_spire'
        ? '#5c4119'
        : stageId === 'neon_foundry'
          ? '#1e293b'
          : '#475569';
  const litCol =
    stageId === 'abyss_kiln'
      ? '#4d3131'
      : stageId === 'clockwork_spire'
        ? '#a1732c'
        : stageId === 'neon_foundry'
          ? '#334155'
          : '#64748b';
  const trimCol =
    stageId === 'abyss_kiln'
      ? '#ef4444'
      : stageId === 'clockwork_spire'
        ? '#fbbf24'
        : stageId === 'neon_foundry'
          ? '#38bdf8'
          : variant === 1
            ? '#fbbf24'
            : '#cbd5e1';

  ctx.fillStyle = baseCol;
  ctx.fillRect(x - w / 2, y - h + 14, w, h);
  // Left sunlit facet
  ctx.fillStyle = litCol;
  ctx.fillRect(x - w / 2, y - h + 14, w * 0.42, h);
  // Capital & base plinth
  ctx.fillStyle = trimCol;
  ctx.fillRect(x - w * 0.62, y - h + 11, w * 1.24, 5);
  ctx.fillRect(x - w * 0.58, y + 9, w * 1.16, 4);
  // Fluting seams
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x - 2, y - h + 18, 2, h - 10);
  ctx.fillRect(x + 5, y - h + 18, 2, h - 10);
  if (stageId === 'abyss_kiln') {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - h + 22);
    ctx.lineTo(x + 3, y - h + 34);
    ctx.lineTo(x - 2, y + 4);
    ctx.stroke();
  } else if (stageId === 'clockwork_spire') {
    // Rotating brass gear halo at pillar crown
    const gearR = 11 * scale;
    const ang = reducedFlashing ? 0 : time * 0.9 + variant;
    ctx.save();
    ctx.translate(x, y - h + 9);
    ctx.rotate(ang);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, gearR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Overhauled Default Hero ("Blue" / core_cyan & Core Starter Fighters)
// ---------------------------------------------------------------------------

export interface VsHeroDrawOptions {
  x: number;
  footY: number;
  facing: number;
  characterId: string;
  primaryColor: string;
  accentColor: string;
  auraColor: string;
  transformTier: number;
  hasTransformHair: boolean;
  isMoving: boolean;
  walkAnim: number;
  time: number;
  hurt: boolean;
  reducedFlashing: boolean;
  matteFlat: boolean;
}

export function drawVsHeroSprite(ctx: CanvasRenderingContext2D, opts: VsHeroDrawOptions): void {
  const {
    x,
    footY,
    facing,
    characterId,
    primaryColor,
    accentColor,
    auraColor,
    transformTier,
    hasTransformHair,
    isMoving,
    walkAnim,
    time,
    hurt,
    reducedFlashing,
    matteFlat,
  } = opts;

  const dir = facing >= 0 ? 1 : -1;
  const isBlueHero = characterId === 'core_cyan';
  const stride = isMoving ? Math.sin(walkAnim * 1.15) : 0;
  const bob = isMoving ? Math.abs(Math.sin(walkAnim * 1.15)) * 2.4 : Math.sin(time * 3.4) * 1.1;
  const outline = hurt ? '#7f1d1d' : '#09090b';

  // Signature palette (extra crisp azure-cobalt anime styling for Blue / core_cyan)
  const hairMain = hurt ? '#fca5a5' : isBlueHero ? '#0284c7' : primaryColor;
  const hairDark = hurt ? '#ef4444' : isBlueHero ? '#0c4a6e' : '#1e293b';
  const hairHi = hurt ? '#ffffff' : isBlueHero ? '#7dd3fc' : accentColor;
  const coatMain = hurt ? '#ef4444' : isBlueHero ? '#1e3a8a' : primaryColor;
  const coatDark = hurt ? '#b91c1c' : '#0f172a';
  const coatTrim = hurt ? '#fecaca' : isBlueHero ? '#38bdf8' : accentColor;
  const scarfMain = hurt ? '#f87171' : isBlueHero ? '#22d3ee' : accentColor;
  const scarfShade = hurt ? '#b91c1c' : isBlueHero ? '#0e7490' : primaryColor;
  const skin = hurt ? '#fee2e2' : '#fde2c4';
  const skinShade = hurt ? '#fca5a5' : '#e7b58f';

  ctx.save();
  ctx.translate(x, footY - bob);
  ctx.scale(dir, 1);

  // Subtle running speed dust puffs behind boots
  if (isMoving && !reducedFlashing && !matteFlat) {
    const puff = Math.abs(Math.sin(walkAnim * 1.6));
    ctx.fillStyle = `rgba(224, 242, 254, ${(0.22 + puff * 0.25).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-10 - puff * 4, -1, 3.2 - puff * 0.8, 0, Math.PI * 2);
    ctx.arc(-15 - puff * 6, -3.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Dynamic Flowing Scarf Tail (streams further back while moving)
  const scarfWave = reducedFlashing ? 0 : Math.sin(time * (isMoving ? 10.5 : 4.2)) * (isMoving ? 3.8 : 1.9);
  const tailLen = isMoving ? 22 : 14;
  ctx.fillStyle = scarfShade;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.quadraticCurveTo(-tailLen * 0.55, -23 + scarfWave * 0.5, -tailLen, -17 + scarfWave);
  ctx.lineTo(-tailLen + 3, -12 + scarfWave * 0.9);
  ctx.quadraticCurveTo(-tailLen * 0.45, -16 + scarfWave * 0.3, -3, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright upper scarf ribbon
  ctx.fillStyle = scarfMain;
  ctx.beginPath();
  ctx.moveTo(-4, -23);
  ctx.quadraticCurveTo(-tailLen * 0.5, -26 + scarfWave * 0.55, -tailLen + 1, -21 + scarfWave * 0.95);
  ctx.lineTo(-tailLen + 3, -17 + scarfWave * 0.85);
  ctx.quadraticCurveTo(-tailLen * 0.45, -21 + scarfWave * 0.35, -3, -19);
  ctx.closePath();
  ctx.fill();

  // 2. Back Arm
  ctx.save();
  ctx.translate(-5, -19);
  ctx.rotate(-stride * 0.42 + 0.15);
  ctx.fillStyle = coatDark;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.fillRect(-2.5, 0, 5, 9.5);
  ctx.strokeRect(-2.5, 0, 5, 9.5);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, 10.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Articulated Legs & Armored Boots
  const drawLeg = (hipX: number, swing: number, isFront: boolean) => {
    ctx.save();
    ctx.translate(hipX, -9.5);
    ctx.rotate(swing * 0.52);
    // Trouser
    ctx.fillStyle = isFront ? '#1e293b' : '#0f172a';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-3, 0, 6, 7);
    ctx.strokeRect(-3, 0, 6, 7);
    // Boot
    ctx.fillStyle = isFront ? coatMain : coatDark;
    ctx.beginPath();
    ctx.moveTo(-3.2, 5.5);
    ctx.lineTo(4.2, 5.5);
    ctx.lineTo(5.2, 10.2);
    ctx.lineTo(-3.6, 10.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Boot cuff trim
    ctx.fillStyle = coatTrim;
    ctx.fillRect(-3.1, 5.2, 6.8, 1.8);
    ctx.restore();
  };
  drawLeg(-3.2, -stride, false);
  drawLeg(3.2, stride, true);

  // 4. Cropped Tech Jacket Torso
  ctx.fillStyle = coatMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-8.5, -22.5);
  ctx.lineTo(8.5, -22.5);
  ctx.lineTo(7, -8.5);
  ctx.lineTo(-7.2, -8.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner shirt vest + white center panel
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-2.5, -22);
  ctx.lineTo(3.8, -22);
  ctx.lineTo(2.8, -10);
  ctx.lineTo(-2.2, -10);
  ctx.closePath();
  ctx.fill();

  // Jacket belt + glowing core buckle
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-7.2, -11, 14.4, 2.8);
  ctx.fillStyle = transformTier >= 2 ? auraColor : coatTrim;
  ctx.beginPath();
  ctx.moveTo(1.2, -12.1);
  ctx.lineTo(3.8, -9.6);
  ctx.lineTo(1.2, -7.1);
  ctx.lineTo(-1.4, -9.6);
  ctx.closePath();
  ctx.fill();

  // Chest Vector Emblem (signature Blue triangle/diamond)
  ctx.fillStyle = transformTier >= 2 ? auraColor : '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(1, -19.2);
  ctx.lineTo(4.1, -16);
  ctx.lineTo(1, -13.2);
  ctx.lineTo(-2, -16);
  ctx.closePath();
  ctx.fill();

  // Scarf collar wrap
  ctx.fillStyle = scarfMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-8.8, -24.5, 17.6, 5.2, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(-5.5, -23.5, 7, 1.4);

  // 5. Front Arm + Signature Vector Energy Wand/Blade
  ctx.save();
  ctx.translate(5.5, -19);
  ctx.rotate(stride * 0.36 - 0.32);
  ctx.fillStyle = coatMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.fillRect(-2.4, 0, 5.2, 9);
  ctx.strokeRect(-2.4, 0, 5.2, 9);
  // Cuff
  ctx.fillStyle = coatTrim;
  ctx.fillRect(-2.5, 6.8, 5.4, 2);
  // Hand
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0.4, 10.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Mini glowing energy emitter/wand (only for Blue & starter core strikers)
  if (isBlueHero && !matteFlat) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0.8, 10.5);
    ctx.lineTo(9.5, 6);
    ctx.stroke();
    ctx.strokeStyle = transformTier >= 2 ? auraColor : '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(1.2, 10.3);
    ctx.lineTo(9.5, 6);
    ctx.stroke();
    ctx.fillStyle = transformTier >= 2 ? auraColor : '#38bdf8';
    ctx.beginPath();
    ctx.arc(10.8, 5.4, 2.8 + Math.sin(time * 8) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Sculpted Anime Head & Expressive Face
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0.6, -30.5, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft cheek/chin cel shadow
  ctx.fillStyle = skinShade;
  ctx.beginPath();
  ctx.arc(0.6, -29.2, 8.1, 0.2, Math.PI - 0.15);
  ctx.fill();

  // Determined Anime Eyes (bright cyan/gold iris depending on transform tier)
  const eyeColor = transformTier >= 2 ? auraColor : isBlueHero ? '#0ea5e9' : accentColor;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0.2, -32.1, 3.2, 3.4);
  ctx.fillRect(4.8, -32.1, 2.7, 3.4);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(1.1, -31.8, 2.2, 2.9);
  ctx.fillRect(5.2, -31.8, 1.9, 2.9);
  ctx.fillStyle = eyeColor;
  ctx.fillRect(1.3, -30.6, 1.8, 1.5);
  ctx.fillRect(5.3, -30.6, 1.6, 1.5);
  // Crisp white eye gleams
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1.2, -31.7, 1.1, 1.1);
  ctx.fillRect(5.2, -31.7, 1, 1);
  // Determined angled brow + confident grin
  ctx.strokeStyle = hairDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-0.3, -33.4);
  ctx.lineTo(3.5, -32.6);
  ctx.moveTo(4.6, -32.7);
  ctx.lineTo(7.8, -33.5);
  ctx.stroke();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(2.4, -26.8);
  ctx.quadraticCurveTo(4.2, -26, 5.4, -27.2);
  ctx.stroke();

  // 7. Signature Spiky Anime Hair + Forehead Band (skipped only when DBZ transformation hair overrides crown)
  if (!hasTransformHair) {
    // Swept back hair volume
    ctx.fillStyle = hairDark;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7.2, -29.5);
    ctx.lineTo(-13.8, -32.5);
    ctx.lineTo(-9.5, -35.8);
    ctx.lineTo(-12.8, -40.8);
    ctx.lineTo(-4.8, -39.2);
    ctx.lineTo(-2.5, -45.2);
    ctx.lineTo(3.8, -40.2);
    ctx.lineTo(9.4, -42.5);
    ctx.lineTo(8.8, -34.2);
    ctx.lineTo(-7.2, -29.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main vibrant hair spikes
    ctx.fillStyle = hairMain;
    ctx.beginPath();
    ctx.moveTo(-7.8, -30.5);
    ctx.lineTo(-12.2, -33.8);
    ctx.lineTo(-8.2, -36.4);
    ctx.lineTo(-10.2, -40.2);
    ctx.lineTo(-3.2, -38.8);
    ctx.lineTo(-1.2, -44.2);
    ctx.lineTo(3.6, -39.4);
    ctx.lineTo(8.5, -41.4);
    ctx.lineTo(8.2, -34.6);
    // Front bangs framing eyes
    ctx.lineTo(5.6, -32.2);
    ctx.lineTo(3.4, -34.8);
    ctx.lineTo(0.8, -31.8);
    ctx.lineTo(-2.4, -34.5);
    ctx.lineTo(-5.8, -31.4);
    ctx.closePath();
    ctx.fill();

    // Bright cel-shaded upper highlight ribbon across hair crown
    ctx.fillStyle = hairHi;
    ctx.beginPath();
    ctx.moveTo(-6.2, -37.2);
    ctx.lineTo(-1.2, -41.2);
    ctx.lineTo(3.2, -37.6);
    ctx.lineTo(6.8, -38.8);
    ctx.lineTo(5.8, -36.5);
    ctx.lineTo(2.4, -36);
    ctx.lineTo(-1, -38.2);
    ctx.closePath();
    ctx.fill();
  }

  // Sleek cyan hero headband rim (always anchors the anime silhouette cleanly)
  ctx.fillStyle = transformTier >= 2 ? auraColor : coatTrim;
  ctx.fillRect(-7.2, -35.8, 15.8, 2.3);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Canvas 2D Fun Anime-Style Slimes (+ Translucent Jelly Cores!)
// ---------------------------------------------------------------------------

export function drawSwarmArchetype2D(
  ctx: CanvasRenderingContext2D,
  archetype: VsSwarmArchetype,
  x: number,
  y: number,
  radius: number,
  facing: number,
  color: string,
  glowColor: string,
  kind: 'minion' | 'miniboss' | 'boss',
  wobblePhase: number,
  frozen: boolean,
  hitFlash: boolean,
  profile: VsStageLightingProfile,
  translucent = false,
): void {
  const effectiveArchetype: VsSwarmArchetype = profile.matteFlat ? 'cutout' : archetype;
  const fill = hitFlash ? '#ffffff' : frozen ? '#bae6fd' : color;
  const dir = facing >= 0 ? 1 : -1;
  const rawSin = Math.sin(wobblePhase * 1.35);
  const bounce = frozen ? 0 : Math.abs(rawSin);
  const squash = frozen ? 0 : Math.cos(wobblePhase * 2.7) * 0.14;
  const hop = bounce * (effectiveArchetype === 'flyer' ? 9 : kind === 'boss' ? 9 : kind === 'miniboss' ? 7 : 6);
  const rx = radius * (1.06 + squash);
  const ry = radius * (0.94 - squash);
  const baseY = y + radius * 0.42 - hop;
  const outlineCol = hitFlash ? '#ffffff' : '#0f172a';
  const showTranslucent = translucent && !profile.matteFlat && !hitFlash;

  // Dynamic shrinking directional soft shadow
  drawSoftDirectionalShadow(
    ctx,
    x,
    y + radius * 0.48,
    radius * (1.1 - hop * 0.03),
    radius * 0.36,
    profile,
    kind === 'boss' ? 14 : kind === 'miniboss' ? 10 : 7,
    showTranslucent ? 0.68 : 0.92,
  );

  // Subtle elite/boss ring
  if (kind !== 'minion') {
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = kind === 'boss' ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.arc(x, baseY - ry * 0.45, radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(dir, 1);

  if (effectiveArchetype === 'cutout') {
    // Strictly flat matte construction-paper cutout slime (Frozen South Park Basin)
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(-rx, -ry * 1.25, 0, -ry * 1.22);
    ctx.quadraticCurveTo(rx, -ry * 1.25, rx, 0);
    ctx.quadraticCurveTo(0, ry * 0.25, -rx, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-rx * 0.28, -ry * 0.48, Math.max(1.8, radius * 0.14), 0, Math.PI * 2);
    ctx.arc(rx * 0.28, -ry * 0.48, Math.max(1.8, radius * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Winged imp-slime flapping bat wings (drawn behind jelly body)
  if (effectiveArchetype === 'flyer') {
    const flap = frozen ? 0 : Math.sin(wobblePhase * 3.8) * ry * 0.46;
    ctx.fillStyle = hitFlash ? '#ffffff' : glowColor;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.6;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(side * rx * 0.55, -ry * 0.55);
      ctx.quadraticCurveTo(side * rx * 1.38, -ry * 1.35 + flap, side * rx * 1.68, -ry * 0.58 + flap);
      ctx.quadraticCurveTo(side * rx * 1.28, -ry * 0.46 + flap * 0.6, side * rx * 1.22, -ry * 0.15 + flap * 0.4);
      ctx.quadraticCurveTo(side * rx * 0.9, -ry * 0.28 + flap * 0.25, side * rx * 0.55, -ry * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Crystal/armored dorsal spikes behind brute slime dome
  if (effectiveArchetype === 'brute') {
    ctx.fillStyle = hitFlash ? '#ffffff' : glowColor;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.5;
    for (const sx of [-0.52, 0, 0.52]) {
      const tipH = sx === 0 ? -ry * 1.48 : -ry * 1.28;
      ctx.beginPath();
      ctx.moveTo(rx * (sx - 0.18), -ry * 0.72);
      ctx.lineTo(rx * sx, tipH);
      ctx.lineTo(rx * (sx + 0.18), -ry * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 1. Translucent Inner Nucleus & Floating Jelly Bubbles (drawn BEFORE semi-transparent dome!)
  if (showTranslucent) {
    const coreBob = Math.sin(wobblePhase * 2.1) * ry * 0.08;
    ctx.save();
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = 0.68;
    ctx.beginPath();
    ctx.arc(0, -ry * 0.44 + coreBob, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(-radius * 0.07, -ry * 0.5 + coreBob, radius * 0.13, 0, Math.PI * 2);
    ctx.fill();
    // Rising tiny suspended jelly bubbles
    ctx.beginPath();
    ctx.arc(radius * 0.34, -ry * 0.66 - coreBob * 1.2, Math.max(1.4, radius * 0.11), 0, Math.PI * 2);
    ctx.arc(-radius * 0.4, -ry * 0.28 + coreBob * 0.7, Math.max(1.2, radius * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Plump Anime Slime Teardrop-Bell Dome
  ctx.save();
  ctx.fillStyle = fill;
  ctx.globalAlpha = showTranslucent ? 0.66 : 0.94;
  ctx.beginPath();
  ctx.moveTo(-rx * 1.04, 0);
  if (effectiveArchetype === 'brute') {
    ctx.bezierCurveTo(-rx * 1.15, -ry * 1.08, -rx * 0.65, -ry * 1.28, 0, -ry * 1.28);
    ctx.bezierCurveTo(rx * 0.65, -ry * 1.28, rx * 1.15, -ry * 1.08, rx * 1.04, 0);
  } else {
    ctx.bezierCurveTo(-rx * 1.08, -ry * 0.82, -rx * 0.62, -ry * 1.38, 0, -ry * 1.38);
    ctx.bezierCurveTo(rx * 0.62, -ry * 1.38, rx * 1.08, -ry * 0.82, rx * 1.04, 0);
  }
  ctx.quadraticCurveTo(0, ry * 0.34, -rx * 1.04, 0);
  ctx.closePath();
  ctx.fill();

  // Internal glossy bottom bounce rim (gives classic anime jelly translucency!)
  ctx.globalAlpha = hitFlash ? 0.4 : 0.36;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, -ry * 0.02, rx * 0.72, ry * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp cel outline
  ctx.globalAlpha = 1;
  ctx.strokeStyle = kind === 'boss' ? glowColor : outlineCol;
  ctx.lineWidth = kind === 'boss' ? 2.4 : 1.75;
  ctx.stroke();

  // Double glossy anime specular sheen bubble
  ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.36, -ry * 0.82, rx * 0.24, ry * 0.14, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-rx * 0.1, -ry * 1.06, Math.max(1.2, radius * 0.09), 0, Math.PI * 2);
  ctx.fill();

  // 3. Super Expressive Anime Slime Faces!
  const ex = rx * 0.12;
  const spread = rx * 0.31;
  const eyeY = -ry * 0.44;
  const eyeR = Math.max(2, radius * 0.15);

  // Cute rosy cheek blushes (except fierce brute/boss)
  if (effectiveArchetype !== 'brute' && kind !== 'boss' && !hitFlash) {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.56)';
    ctx.beginPath();
    ctx.ellipse(ex - spread - radius * 0.12, eyeY + radius * 0.18, radius * 0.14, radius * 0.07, 0, 0, Math.PI * 2);
    ctx.ellipse(ex + spread + radius * 0.12, eyeY + radius * 0.18, radius * 0.14, radius * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy anime eyes
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.ellipse(ex - spread, eyeY, eyeR * 0.9, eyeR * 1.15, 0, 0, Math.PI * 2);
  ctx.ellipse(ex + spread, eyeY, eyeR * 0.9, eyeR * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind === 'boss' ? '#fde047' : effectiveArchetype === 'caster' ? '#e879f9' : '#ffffff';
  ctx.beginPath();
  ctx.arc(ex - spread + eyeR * 0.25, eyeY - eyeR * 0.32, Math.max(1, eyeR * 0.38), 0, Math.PI * 2);
  ctx.arc(ex + spread + eyeR * 0.25, eyeY - eyeR * 0.32, Math.max(1, eyeR * 0.38), 0, Math.PI * 2);
  ctx.fill();

  // Fierce brows for brute/boss
  if (effectiveArchetype === 'brute' || kind === 'boss') {
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = Math.max(1.4, radius * 0.1);
    ctx.beginPath();
    ctx.moveTo(ex - spread - eyeR, eyeY - eyeR * 1.45);
    ctx.lineTo(ex - spread + eyeR * 0.85, eyeY - eyeR * 0.72);
    ctx.moveTo(ex + spread + eyeR, eyeY - eyeR * 1.45);
    ctx.lineTo(ex + spread - eyeR * 0.85, eyeY - eyeR * 0.72);
    ctx.stroke();
  }

  // Playful anime mouth (:3 grin, fang smirk, or fierce smile)
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = Math.max(1.2, radius * 0.08);
  ctx.beginPath();
  if (effectiveArchetype === 'flyer') {
    ctx.moveTo(ex - radius * 0.2, eyeY + radius * 0.22);
    ctx.quadraticCurveTo(ex, eyeY + radius * 0.34, ex + radius * 0.2, eyeY + radius * 0.2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex + radius * 0.06, eyeY + radius * 0.22, 1.8, 2.2);
  } else {
    ctx.arc(ex - radius * 0.1, eyeY + radius * 0.2, radius * 0.1, 0.1, Math.PI - 0.1);
    ctx.arc(ex + radius * 0.1, eyeY + radius * 0.2, radius * 0.1, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  // 4. Crooked Wizard Hat on Caster Slime
  if (effectiveArchetype === 'caster' && kind === 'minion') {
    ctx.fillStyle = '#312e81';
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -ry * 1.18, rx * 0.92, ry * 0.22, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-rx * 0.56, -ry * 1.18);
    ctx.lineTo(-rx * 0.22, -ry * 2.08);
    ctx.lineTo(rx * 0.54, -ry * 1.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold star hatband
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-rx * 0.45, -ry * 1.32, rx * 0.9, Math.max(2, ry * 0.14));
  }

  // 5. Ornate King Slime Crown / Mini-Boss Horns
  if (kind === 'boss') {
    const cy = -ry * 1.24;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, cy + 4);
    ctx.lineTo(-10, cy - 8);
    ctx.lineTo(-4, cy - 1);
    ctx.lineTo(0, cy - 12);
    ctx.lineTo(4, cy - 1);
    ctx.lineTo(10, cy - 8);
    ctx.lineTo(10, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Center royal gem
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'miniboss') {
    const hy = -ry * 1.08;
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(side * 6, hy + 3);
      ctx.lineTo(side * 12, hy - 8);
      ctx.lineTo(side * 2, hy + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

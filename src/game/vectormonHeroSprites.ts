/**
 * Dedicated registry for bespoke 4x playable themed-hero sprites (Sets 11–19).
 * Kept intentionally separate from `BESPOKE_SPRITES` (324 BOSS_CATALOG / VECTORMON_DEX
 * species) so `vectormonSprites.test.ts` retains its strict zero-dead-keys invariant.
 */
import { spPx } from './vectormonSpritePrimitives';
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';
import { BESPOKE_HERO_SPRITES_BATCH21 } from './vectormonSpritesBatch21';

export const BESPOKE_HERO_SPRITES: Record<string, BespokeSpriteDrawer> = {
  ...BESPOKE_HERO_SPRITES_BATCH21,
};

export const BESPOKE_HERO_SPRITE_COUNT = Object.keys(BESPOKE_HERO_SPRITES).length;

export function getBespokeHeroSpriteIds(): string[] {
  return Object.keys(BESPOKE_HERO_SPRITES);
}

export function getBespokeHeroSpriteCount(): number {
  return Object.keys(BESPOKE_HERO_SPRITES).length;
}

export function hasBespokeHeroSprite(id: string | null | undefined): boolean {
  if (!id) return false;
  return Object.prototype.hasOwnProperty.call(BESPOKE_HERO_SPRITES, id);
}

export function getBespokeHeroSprite(id: string | null | undefined): BespokeSpriteDrawer | null {
  if (!id || !hasBespokeHeroSprite(id)) return null;
  return BESPOKE_HERO_SPRITES[id] ?? null;
}

function drawHeroShinySparkles(ctx: CanvasRenderingContext2D, time: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(time * 9);
  const s = pulse > 0.5 ? 2 : 1;
  spPx(ctx, 18, -28, s * 2 + 1, 1, '#fef08a');
  spPx(ctx, 18 + s, -28 - s, 1, s * 2 + 1, '#fef08a');
  spPx(ctx, -22, -16, s * 2 + 1, 1, '#e0f2fe');
  spPx(ctx, -22 + s, -16 - s, 1, s * 2 + 1, '#e0f2fe');
  spPx(ctx, 22, 6, 3, 1, '#fde047');
  spPx(ctx, 23, 5, 1, 3, '#fde047');
}

function makeDefaultHeroPalette(accentHex: string, shiny: boolean): ExtraSpritePalette {
  return {
    p: shiny ? '#fde047' : accentHex,
    s: shiny ? '#0f172a' : '#1e293b',
    a: shiny ? '#f472b6' : accentHex,
    shiny,
  };
}

/**
 * Draws a bespoke playable hero sprite centered horizontally at `(x, y)` with feet
 * resting on `y` (matching `drawBespokeBossSprite`'s coordinate contract).
 */
export function drawBespokeHeroSprite(
  ctx: CanvasRenderingContext2D,
  opts: {
    heroId: string;
    x: number;
    y: number;
    scale: number;
    time: number;
    isBack?: boolean;
    shiny?: boolean;
    accentHex?: string;
    staticPose?: boolean;
  },
): boolean {
  const drawer = getBespokeHeroSprite(opts.heroId);
  if (!drawer) return false;
  const t = opts.staticPose ? 0 : opts.time;
  const frame2 = opts.staticPose ? 0 : Math.floor(t * 2.4) % 2;
  ctx.save();
  ctx.translate(Math.round(opts.x), Math.round(opts.y + (frame2 === 1 ? -1 : 0)));
  // Match drawBespokeBossSprite feet offset (baseline y = +26 in 68x66 space)
  ctx.scale(opts.scale * (frame2 === 1 ? 1.02 : 1), opts.scale * (frame2 === 1 ? 0.98 : 1));
  ctx.translate(0, -26);
  drawer(ctx, makeDefaultHeroPalette(opts.accentHex ?? '#38bdf8', Boolean(opts.shiny)), Boolean(opts.isBack), t);
  if (opts.shiny) {
    drawHeroShinySparkles(ctx, t);
  }
  ctx.restore();
  return true;
}

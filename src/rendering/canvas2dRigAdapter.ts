import type { Graphics } from 'pixi.js';
import type { BossCatalogEntry } from '../game/bossCatalog';
import {
  createInitialRigState,
  updateRigAndDraw,
  type RigState,
  type StickAppearance,
} from '../game/rig';
import type { FighterAction } from '../game/types';
import { getCardstockGrainPattern } from '../game/southParkBoysRig';
import { drawBespokeBossSprite, hasBespokeBossSprite } from './bespokeBossSprite';

type ColorInput = number | string | undefined | null;

interface PixiFillOptions {
  color?: ColorInput;
  alpha?: number;
}

interface PixiStrokeOptions {
  color?: ColorInput;
  alpha?: number;
  width?: number;
  cap?: CanvasLineCap;
  join?: CanvasLineJoin;
}

export function hexNumberToCss(color: number): string {
  return '#' + (color & 0xffffff).toString(16).padStart(6, '0');
}

function resolveColorAndAlpha(
  input: ColorInput | PixiFillOptions | PixiStrokeOptions,
  fallbackColor: number,
): { css: string; alpha: number } {
  if (typeof input === 'number') {
    return { css: hexNumberToCss(input), alpha: 1 };
  }
  if (typeof input === 'string') {
    return { css: input, alpha: 1 };
  }
  if (input && typeof input === 'object') {
    const rawColor = input.color;
    const css =
      typeof rawColor === 'number'
        ? hexNumberToCss(rawColor)
        : typeof rawColor === 'string'
          ? rawColor
          : hexNumberToCss(fallbackColor);
    const alpha =
      typeof input.alpha === 'number' && Number.isFinite(input.alpha)
        ? Math.max(0, Math.min(1, input.alpha))
        : 1;
    return { css, alpha };
  }
  return { css: hexNumberToCss(fallbackColor), alpha: 1 };
}

function isPointObjectArray(
  pts: unknown[],
): pts is Array<{ x: number; y: number }> {
  return pts.length > 0 && typeof pts[0] === 'object' && pts[0] !== null;
}

/**
 * Lightweight Canvas2D shim implementing the exact PixiJS v8 `Graphics` subset
 * called by `src/game/rig.ts` and `src/rendering/vector25d.ts`.
 *
 * Semantics mirror PixiJS v8:
 * - Chaining `.fill(...).stroke(...)` paints the same shape path twice.
 * - Calling any shape/path starter after `.fill()` or `.stroke()` implicitly
 *   starts a fresh Canvas2D path so shapes never bleed into one another.
 */
export class Canvas2DGraphicsAdapter {
  private readonly ctx: CanvasRenderingContext2D;
  private hasPainted = false;
  private baseAlpha = 1;

  constructor(ctx: CanvasRenderingContext2D, baseAlpha = 1) {
    this.ctx = ctx;
    this.baseAlpha = baseAlpha;
  }

  public setBaseAlpha(alpha: number): void {
    this.baseAlpha = Math.max(0, Math.min(1, alpha));
  }

  public reset(): void {
    this.hasPainted = false;
    this.ctx.beginPath();
  }

  private prepareShape(): void {
    if (this.hasPainted) {
      this.ctx.beginPath();
      this.hasPainted = false;
    }
  }

  public beginPath(): this {
    this.ctx.beginPath();
    this.hasPainted = false;
    return this;
  }

  public moveTo(x: number, y: number): this {
    this.prepareShape();
    this.ctx.moveTo(x, y);
    return this;
  }

  public lineTo(x: number, y: number): this {
    this.ctx.lineTo(x, y);
    return this;
  }

  public quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): this {
    this.ctx.quadraticCurveTo(cpx, cpy, x, y);
    return this;
  }

  public circle(x: number, y: number, r: number): this {
    if (r <= 0 || !Number.isFinite(r)) return this;
    this.prepareShape();
    this.ctx.moveTo(x + r, y);
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    return this;
  }

  public ellipse(x: number, y: number, rx: number, ry: number): this {
    if (rx <= 0 || ry <= 0 || !Number.isFinite(rx) || !Number.isFinite(ry)) {
      return this;
    }
    this.prepareShape();
    this.ctx.moveTo(x + rx, y);
    this.ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    return this;
  }

  public rect(x: number, y: number, w: number, h: number): this {
    this.prepareShape();
    this.ctx.rect(x, y, w, h);
    return this;
  }

  public roundRect(x: number, y: number, w: number, h: number, r = 0): this {
    this.prepareShape();
    const absW = Math.abs(w);
    const absH = Math.abs(h);
    const clampedR = Math.max(0, Math.min(r, absW * 0.5, absH * 0.5));
    if (typeof this.ctx.roundRect === 'function') {
      this.ctx.roundRect(x, y, w, h, clampedR);
    } else {
      this.ctx.moveTo(x + clampedR, y);
      this.ctx.lineTo(x + w - clampedR, y);
      this.ctx.quadraticCurveTo(x + w, y, x + w, y + clampedR);
      this.ctx.lineTo(x + w, y + h - clampedR);
      this.ctx.quadraticCurveTo(x + w, y + h, x + w - clampedR, y + h);
      this.ctx.lineTo(x + clampedR, y + h);
      this.ctx.quadraticCurveTo(x, y + h, x, y + h - clampedR);
      this.ctx.lineTo(x, y + clampedR);
      this.ctx.quadraticCurveTo(x, y, x + clampedR, y);
      this.ctx.closePath();
    }
    return this;
  }

  public poly(points: number[] | Array<{ x: number; y: number }>, close = true): this {
    if (!points || points.length === 0) return this;
    this.prepareShape();
    if (isPointObjectArray(points)) {
      this.ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i += 1) {
        this.ctx.lineTo(points[i].x, points[i].y);
      }
    } else {
      const nums = points as number[];
      if (nums.length < 4) return this;
      this.ctx.moveTo(nums[0], nums[1]);
      for (let i = 2; i < nums.length - 1; i += 2) {
        this.ctx.lineTo(nums[i], nums[i + 1]);
      }
    }
    if (close) this.ctx.closePath();
    return this;
  }

  public arc(
    x: number,
    y: number,
    r: number,
    startAngle: number,
    endAngle: number,
    anticlockwise = false,
  ): this {
    if (r <= 0 || !Number.isFinite(r)) return this;
    // Note: intentionally does not inject moveTo when chained right after moveTo/lineTo,
    // matching PixiJS v8 arc() subpath behavior.
    if (this.hasPainted) {
      this.ctx.beginPath();
      this.hasPainted = false;
    }
    this.ctx.arc(x, y, r, startAngle, endAngle, anticlockwise);
    return this;
  }

  public fill(style?: ColorInput | PixiFillOptions): this {
    const { css, alpha } = resolveColorAndAlpha(style, 0xffffff);
    const prevAlpha = this.ctx.globalAlpha;
    this.ctx.globalAlpha = prevAlpha * alpha * this.baseAlpha;
    this.ctx.fillStyle = css;
    this.ctx.fill();
    this.ctx.globalAlpha = prevAlpha;
    this.hasPainted = true;
    return this;
  }

  public stroke(style?: ColorInput | PixiStrokeOptions): this {
    const { css, alpha } = resolveColorAndAlpha(style, 0x000000);
    const opts = style && typeof style === 'object' ? style : undefined;
    const prevAlpha = this.ctx.globalAlpha;
    const prevWidth = this.ctx.lineWidth;
    const prevCap = this.ctx.lineCap;
    const prevJoin = this.ctx.lineJoin;

    this.ctx.globalAlpha = prevAlpha * alpha * this.baseAlpha;
    this.ctx.strokeStyle = css;
    this.ctx.lineWidth =
      opts?.width !== undefined && Number.isFinite(opts.width) ? opts.width : 1;
    this.ctx.lineCap = opts?.cap ?? 'butt';
    this.ctx.lineJoin = opts?.join ?? 'miter';
    this.ctx.stroke();

    this.ctx.globalAlpha = prevAlpha;
    this.ctx.lineWidth = prevWidth;
    this.ctx.lineCap = prevCap;
    this.ctx.lineJoin = prevJoin;
    this.hasPainted = true;
    return this;
  }

  public asPixiGraphics(): Graphics {
    return this as unknown as Graphics;
  }
}

/**
 * Builds the exact `StickAppearance` used by `StickFighterEngine` for any catalog boss.
 * Normalizes `appearance.scale` against `southParkSpec.heightMult` and `universeSpec.scale`
 * because `rig.ts` multiplies those internally.
 */
export function buildBossRigAppearance(
  entry: BossCatalogEntry,
  targetEffectiveScale: number,
  reducedFlashing = false,
): StickAppearance {
  let normalizedScale = targetEffectiveScale;
  if (entry.southParkSpec) {
    const mult = entry.southParkSpec.heightMult || 1;
    normalizedScale = targetEffectiveScale / mult;
  } else if (entry.universeSpec) {
    const mult = entry.universeSpec.scale || 1;
    normalizedScale = targetEffectiveScale / mult;
  }

  return {
    primaryColor: entry.primaryColor,
    glowColor: entry.glowColor,
    lineWidth: entry.kind === 'dark_souls' ? 3.8 : 3.2,
    scale: normalizedScale,
    archetype: 'boss',
    bossAccessory: entry.creatorProfile?.accessory,
    isDarkSouls: entry.kind === 'dark_souls',
    reducedFlashing,
    southParkSpec: entry.southParkSpec,
    themedSpec: entry.universeSpec,
    bespokeBossId: hasBespokeBossSprite(entry.id) ? entry.id : undefined,
    bespokeBossScale: targetEffectiveScale,
  };
}

/** Builds a player/hero Striker `StickAppearance` for Training Lab, Boss Play, and Draft Arena. */
export function buildPlayerRigAppearance(
  targetScale: number,
  reducedFlashing = false,
  overrides?: {
    primaryColor?: number;
    glowColor?: number;
    archetype?: StickAppearance['archetype'];
    meleeWeapon?: StickAppearance['meleeWeapon'];
  },
): StickAppearance {
  return {
    primaryColor: overrides?.primaryColor ?? 0x0ea5e9,
    glowColor: overrides?.glowColor ?? 0x38bdf8,
    lineWidth: 3.4,
    scale: targetScale,
    archetype: overrides?.archetype ?? 'player',
    meleeWeapon: overrides?.meleeWeapon ?? 'sword',
    reducedFlashing,
  };
}

interface CachedRigEntry {
  key: string;
  bossId: string;
  scale: number;
  rig: RigState;
  appearance: StickAppearance;
}

/**
 * Lightweight per-shell cache of settled `RigState` objects keyed by unit/entity ID.
 * Keeps IK limbs, capes, and scarves smoothly animating across frames without
 * resetting or reallocating rigs on every draw tick.
 */
export class RigCache {
  private readonly entries = new Map<string, CachedRigEntry>();

  public getBossRig(
    key: string,
    entry: BossCatalogEntry,
    x: number,
    y: number,
    facing: 1 | -1,
    targetScale: number,
    reducedFlashing = false,
  ): { rig: RigState; appearance: StickAppearance } {
    const existing = this.entries.get(key);
    if (
      existing &&
      existing.bossId === entry.id &&
      Math.abs(existing.scale - targetScale) < 0.02
    ) {
      return existing;
    }
    const appearance = buildBossRigAppearance(entry, targetScale, reducedFlashing);
    const rig = createSettledRig(x, y, facing, appearance, 'idle', 0.35);
    const created: CachedRigEntry = {
      key,
      bossId: entry.id,
      scale: targetScale,
      rig,
      appearance,
    };
    this.entries.set(key, created);
    return created;
  }

  public getHeroRig(
    key: string,
    tag: string,
    x: number,
    y: number,
    facing: 1 | -1,
    targetScale: number,
    primaryColor: number,
    glowColor: number,
    archetype: StickAppearance['archetype'] = 'player',
  ): { rig: RigState; appearance: StickAppearance } {
    const existing = this.entries.get(key);
    if (
      existing &&
      existing.bossId === tag &&
      Math.abs(existing.scale - targetScale) < 0.02
    ) {
      return existing;
    }
    const appearance = buildPlayerRigAppearance(targetScale, false, {
      primaryColor,
      glowColor,
      archetype,
    });
    const rig = createSettledRig(x, y, facing, appearance, 'idle', 0.25);
    const created: CachedRigEntry = {
      key,
      bossId: tag,
      scale: targetScale,
      rig,
      appearance,
    };
    this.entries.set(key, created);
    return created;
  }

  public prune(activeKeys: Set<string>): void {
    for (const k of this.entries.keys()) {
      if (!activeKeys.has(k)) {
        this.entries.delete(k);
      }
    }
  }

  public clear(): void {
    this.entries.clear();
  }
}

/**
 * Steps a rig briefly so IK joints and scarf nodes settle cleanly on frame 0
 * (prevents stretched scarves or awkward initial stances in static gallery frames).
 */
export function createSettledRig(
  x: number,
  y: number,
  facing: 1 | -1,
  appearance: StickAppearance,
  action: FighterAction = 'idle',
  time = 0.4,
): RigState {
  const rig = createInitialRigState(x, y);
  // Seed scarf nodes cleanly behind facing direction
  for (let i = 0; i < rig.scarfNodes.length; i += 1) {
    const sx = x - facing * (i * 6.5 * appearance.scale);
    const sy = y - 54 * appearance.scale + Math.sin(i * 0.7) * 2 * appearance.scale;
    rig.scarfNodes[i] = { x: sx, y: sy };
    rig.scarfPrev[i] = { x: sx, y: sy };
  }
  const noopCtx = createNoopContext();
  if (noopCtx) {
    const adapter = new Canvas2DGraphicsAdapter(noopCtx);
    const g = adapter.asPixiGraphics();
    for (let i = 0; i < 6; i += 1) {
      updateRigAndDraw(
        g,
        g,
        rig,
        x,
        y,
        facing,
        action,
        0.5,
        0,
        0,
        time + i * 0.016,
        0.05,
        appearance,
        false,
        false,
        false,
      );
    }
  }
  return rig;
}

function createNoopContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  return c.getContext('2d');
}

export interface DrawRigToCanvasOptions {
  rig: RigState;
  x: number;
  y: number;
  facing: 1 | -1;
  action: FighterAction;
  actionProgress?: number;
  runPhase?: number;
  vy?: number;
  time: number;
  dt: number;
  appearance: StickAppearance;
  flashWhite?: boolean;
  isBlocking?: boolean;
  isWindup?: boolean;
  glowAlpha?: number;
  /** Set true to force the procedural stick/cutout rig instead of a bespoke pixel sprite. */
  preferRig?: boolean;
}

/**
 * Draws a boss's bespoke pixel sprite when available (unless `preferRig` is set),
 * falling back cleanly to the exact in-game rig via `updateRigAndDraw`.
 * South Park cutouts render strictly matte (zero additive glow).
 */
export function drawRigToCanvas(
  ctx: CanvasRenderingContext2D,
  opts: DrawRigToCanvasOptions,
): void {
  const isPaperCutout = Boolean(opts.appearance.southParkSpec);

  if (!opts.preferRig && opts.appearance.bespokeBossId) {
    const drewSprite = drawBespokeBossSprite(ctx, {
      bossId: opts.appearance.bespokeBossId,
      x: opts.x,
      y: opts.y,
      facing: opts.facing,
      scale: opts.appearance.bespokeBossScale ?? opts.appearance.scale,
      time: opts.time,
      action: opts.action,
      actionProgress: opts.actionProgress,
      runPhase: opts.runPhase,
      vy: opts.vy,
      isWindup: opts.isWindup,
      flashWhite: opts.flashWhite,
      isPaperCutout,
      reducedFlashing: opts.appearance.reducedFlashing,
    });
    if (drewSprite) return;
  }

  const glowAlpha = isPaperCutout ? 0 : (opts.glowAlpha ?? 0.36);
  const spId = opts.appearance.southParkSpec?.id;
  const applyPaperGrain =
    isPaperCutout &&
    !opts.flashWhite &&
    (spId === 'stan' || spId === 'kyle' || spId === 'cartman' || spId === 'kenny');

  ctx.save();
  const mainAdapter = new Canvas2DGraphicsAdapter(ctx, 1);
  // Capture glow (or borderless South Park cutout for silhouette-clipped paper grain)
  // into a lightweight scratch buffer with zero extra allocations.
  let glowCanvas: HTMLCanvasElement | null = null;
  let glowAdapter: Canvas2DGraphicsAdapter | null = null;

  if ((glowAlpha > 0.02 || applyPaperGrain) && typeof document !== 'undefined') {
    const srcW = ctx.canvas.width;
    const srcH = ctx.canvas.height;
    if (srcW > 0 && srcH > 0) {
      if (glowAlpha > 0.02) {
        glowCanvas = getScratchGlowCanvas(srcW, srcH);
        const gCtx = glowCanvas?.getContext('2d');
        if (gCtx && glowCanvas) {
          gCtx.save();
          gCtx.setTransform(ctx.getTransform());
          glowAdapter = new Canvas2DGraphicsAdapter(gCtx, 1);
        }
      }
      const scratchBody = getScratchBodyCanvas(srcW, srcH);
      const bCtx = scratchBody?.getContext('2d');
      if (scratchBody && bCtx) {
        bCtx.save();
        bCtx.setTransform(ctx.getTransform());
        const bodyAdapter = new Canvas2DGraphicsAdapter(bCtx, 1);
        const bodyGlow = glowAdapter ?? new Canvas2DGraphicsAdapter(bCtx, 0);
        updateRigAndDraw(
          bodyAdapter.asPixiGraphics(),
          bodyGlow.asPixiGraphics(),
          opts.rig,
          opts.x,
          opts.y,
          opts.facing,
          opts.action,
          opts.actionProgress ?? 0,
          opts.runPhase ?? 0,
          opts.vy ?? 0,
          opts.time,
          opts.dt,
          opts.appearance,
          opts.flashWhite ?? false,
          opts.isBlocking ?? false,
          opts.isWindup ?? false,
        );
        bCtx.restore();
        glowCanvas?.getContext('2d')?.restore();

        // Subtle scanned-cardstock fiber texture strictly clipped to the boy silhouette
        if (applyPaperGrain) {
          const grainPat = getCardstockGrainPattern(bCtx);
          if (grainPat) {
            bCtx.save();
            bCtx.setTransform(1, 0, 0, 1, 0, 0);
            bCtx.globalCompositeOperation = 'source-atop';
            bCtx.globalAlpha = 0.14;
            bCtx.fillStyle = grainPat;
            bCtx.fillRect(0, 0, scratchBody.width, scratchBody.height);
            bCtx.restore();
          }
        }

        // Composite in identity space so HiDPI transforms aren't applied twice
        // while preserving caller globalAlpha (e.g. fading defeated units in Vector Chess).
        const callerAlpha = ctx.globalAlpha;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (glowCanvas && glowAlpha > 0.02) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = callerAlpha * glowAlpha;
          ctx.drawImage(glowCanvas, 0, 0);
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = callerAlpha;
        ctx.drawImage(scratchBody, 0, 0);
        ctx.restore();
        ctx.restore();
        return;
      }
      glowCanvas?.getContext('2d')?.restore();
    }
  }

  const noopGlow = new Canvas2DGraphicsAdapter(ctx, 0);
  updateRigAndDraw(
    mainAdapter.asPixiGraphics(),
    noopGlow.asPixiGraphics(),
    opts.rig,
    opts.x,
    opts.y,
    opts.facing,
    opts.action,
    opts.actionProgress ?? 0,
    opts.runPhase ?? 0,
    opts.vy ?? 0,
    opts.time,
    opts.dt,
    opts.appearance,
    opts.flashWhite ?? false,
    opts.isBlocking ?? false,
    opts.isWindup ?? false,
  );
  ctx.restore();
}

let cachedGlowCanvas: HTMLCanvasElement | null = null;
let cachedBodyCanvas: HTMLCanvasElement | null = null;

function getScratchGlowCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedGlowCanvas) cachedGlowCanvas = document.createElement('canvas');
  if (cachedGlowCanvas.width !== w) cachedGlowCanvas.width = w;
  if (cachedGlowCanvas.height !== h) cachedGlowCanvas.height = h;
  const ctx = cachedGlowCanvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }
  return cachedGlowCanvas;
}

function getScratchBodyCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedBodyCanvas) cachedBodyCanvas = document.createElement('canvas');
  if (cachedBodyCanvas.width !== w) cachedBodyCanvas.width = w;
  if (cachedBodyCanvas.height !== h) cachedBodyCanvas.height = h;
  const ctx = cachedBodyCanvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }
  return cachedBodyCanvas;
}

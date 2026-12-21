/**
 * LRU-cached GPU sprite-sheet baker (`src/render3d/vectormonSpriteAtlasCache.ts`).
 *
 * Lazily renders `drawVectormonSpriteV2()` (2 idle frames + shiny variant) for
 * all 194 bespoke namesake sprites + procedural fallbacks, and
 * `drawCharacterSpriteV2()` (4 directions × 2 walk frames) for the Player,
 * Prof. Mon, Gym Leaders, Rival Kai, and town NPCs onto crisp `NearestFilter`,
 * `SRGBColorSpace` `CanvasTexture` sheets with 1 px extruded gutters.
 *
 * Enforces **South Park matte-paper rules** (`bossKind === 'south_park'` →
 * `isMattePaper = true`, zero emissive/bloom/wet sheen).
 */

import * as THREE from 'three';
import {
  drawCharacterSpriteV2,
  drawVectormonSpriteV2,
} from '../game/vectormonSprites';
import type { FacingDir, NpcRole, VectormonSpecies } from '../game/vectormonTypes';

export interface CachedSpriteEntry {
  key: string;
  texture: THREE.CanvasTexture;
  isMattePaper: boolean;
  lastUsedTick: number;
  dispose: () => void;
}

/**
 * Pure headless LRU tracker (unit-testable with zero DOM/Three.js context).
 */
export class SpriteLruTracker<T extends { dispose: () => void }> {
  private readonly maxEntries: number;
  private readonly store = new Map<string, T>();
  public evictions = 0;

  constructor(maxEntries = 96) {
    this.maxEntries = Math.max(4, Math.floor(maxEntries));
  }

  public get size(): number {
    return this.store.size;
  }

  public get(key: string): T | undefined {
    const item = this.store.get(key);
    if (!item) return undefined;
    // Refresh recency (Map preserves insertion order)
    this.store.delete(key);
    this.store.set(key, item);
    return item;
  }

  public set(key: string, value: T): void {
    const existing = this.store.get(key);
    if (existing) {
      if (existing !== value) existing.dispose();
      this.store.delete(key);
    }
    this.store.set(key, value);
    while (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.store.get(oldestKey);
      this.store.delete(oldestKey);
      oldest?.dispose();
      this.evictions += 1;
    }
  }

  public keys(): string[] {
    return Array.from(this.store.keys());
  }

  public clear(): void {
    for (const item of this.store.values()) {
      item.dispose();
    }
    this.store.clear();
  }
}

function extrudeCellGutter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  // Top, bottom, left, right 1 px border extrusions prevent bleed under any GPU rounding
  ctx.drawImage(ctx.canvas, x, y, w, 1, x, y - 1, w, 1);
  ctx.drawImage(ctx.canvas, x, y + h - 1, w, 1, x, y + h, w, 1);
  ctx.drawImage(ctx.canvas, x, y, 1, h, x - 1, y, 1, h);
  ctx.drawImage(ctx.canvas, x + w - 1, y, 1, h, x + w, y, 1, h);
}

function createCrispTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const CHAR_ROWS: readonly FacingDir[] = ['down', 'left', 'right', 'up'];
const CHAR_CELL = 24;
const CHAR_PAD = 1;
const CHAR_SLOT = CHAR_CELL + CHAR_PAD * 2;

const MON_CELL = 64;
const MON_PAD = 1;
const MON_SLOT = MON_CELL + MON_PAD * 2;

export class VectormonSpriteAtlasCache {
  private readonly lru: SpriteLruTracker<CachedSpriteEntry>;
  private tick = 0;

  constructor(maxEntries = 96) {
    this.lru = new SpriteLruTracker<CachedSpriteEntry>(maxEntries);
  }

  public get size(): number {
    return this.lru.size;
  }

  public get evictions(): number {
    return this.lru.evictions;
  }

  public getCharacterSheet(params: {
    key: string;
    role: NpcRole | 'player';
    coat: string;
    hair: string;
    skin: string;
  }): CachedSpriteEntry {
    this.tick += 1;
    const hit = this.lru.get(params.key);
    if (hit) {
      hit.lastUsedTick = this.tick;
      return hit;
    }

    const canvas = document.createElement('canvas');
    canvas.width = CHAR_SLOT * 2;
    canvas.height = CHAR_SLOT * 4;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const isProfMon = params.role === 'prof_mon';
    const isGym = params.role === 'gym_leader';
    const isPlayer = params.role === 'player';

    for (let r = 0; r < CHAR_ROWS.length; r += 1) {
      const facing = CHAR_ROWS[r]!;
      for (let c = 0; c < 2; c += 1) {
        const ox = c * CHAR_SLOT + CHAR_PAD;
        const oy = r * CHAR_SLOT + CHAR_PAD;
        drawCharacterSpriteV2(
          ctx,
          ox,
          oy,
          facing,
          c === 0 ? 0 : (r % 2 === 0 ? 1 : 2),
          params.coat,
          params.hair,
          params.skin,
          isProfMon,
          isGym,
          isPlayer,
          c * 0.35,
        );
        extrudeCellGutter(ctx, ox, oy, CHAR_CELL, CHAR_CELL);
      }
    }

    const texture = createCrispTexture(canvas);
    const entry: CachedSpriteEntry = {
      key: params.key,
      texture,
      isMattePaper: false,
      lastUsedTick: this.tick,
      dispose: () => texture.dispose(),
    };
    this.lru.set(params.key, entry);
    return entry;
  }

  public getSpeciesSheet(species: VectormonSpecies, shiny: boolean): CachedSpriteEntry {
    this.tick += 1;
    const key = `mon_${species.id}_${shiny ? 's' : 'n'}`;
    const hit = this.lru.get(key);
    if (hit) {
      hit.lastUsedTick = this.tick;
      return hit;
    }

    const canvas = document.createElement('canvas');
    canvas.width = MON_SLOT * 2;
    canvas.height = MON_SLOT;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    for (let c = 0; c < 2; c += 1) {
      const ox = c * MON_SLOT + MON_PAD;
      const oy = MON_PAD;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, MON_CELL, MON_CELL);
      ctx.clip();
      drawVectormonSpriteV2(
        ctx,
        species,
        ox + MON_CELL * 0.5,
        oy + MON_CELL * 0.62,
        0.92,
        false,
        shiny,
        c * 0.45,
      );
      ctx.restore();
      extrudeCellGutter(ctx, ox, oy, MON_CELL, MON_CELL);
    }

    const texture = createCrispTexture(canvas);
    const entry: CachedSpriteEntry = {
      key,
      texture,
      isMattePaper: species.bossKind === 'south_park',
      lastUsedTick: this.tick,
      dispose: () => texture.dispose(),
    };
    this.lru.set(key, entry);
    return entry;
  }

  public dispose(): void {
    this.lru.clear();
  }
}

/**
 * Helper computing crisp padded UV rectangle inside a 2×4 character sheet.
 * Row layout: `0=down, 1=left, 2=right, 3=up`.
 */
export function getCharacterCellUv(col: number, row: number): [number, number, number, number] {
  const w = CHAR_SLOT * 2;
  const h = CHAR_SLOT * 4;
  const u0 = (col * CHAR_SLOT + CHAR_PAD) / w;
  const uScale = CHAR_CELL / w;
  const v0 = 1 - ((row + 1) * CHAR_SLOT - CHAR_PAD) / h;
  const vScale = CHAR_CELL / h;
  return [u0, v0, uScale, vScale];
}

/**
 * Helper computing crisp padded UV rectangle inside a 2×1 Vectormon species sheet.
 */
export function getSpeciesCellUv(frame: number): [number, number, number, number] {
  const col = frame % 2;
  const w = MON_SLOT * 2;
  const h = MON_SLOT;
  const u0 = (col * MON_SLOT + MON_PAD) / w;
  const uScale = MON_CELL / w;
  const v0 = MON_PAD / h;
  const vScale = MON_CELL / h;
  return [u0, v0, uScale, vScale];
}

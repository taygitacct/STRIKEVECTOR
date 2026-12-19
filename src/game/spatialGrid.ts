/**
 * Reusable zero-GC 2D Spatial Hash Grid for high-density hordes (1,000+ entities).
 * Backed by `Int32SpatialHashGrid` (`src/sim/spatialHash.ts`) so rebuilds and
 * queries avoid `Map` and bucket-array allocations during 60 FPS loops.
 */

import { Int32SpatialHashGrid } from '../sim/spatialHash.ts';

export interface SpatialPoint {
  x: number;
  y: number;
}

export class SpatialHashGrid<T extends SpatialPoint> {
  public readonly cellSize: number;
  private grid: Int32SpatialHashGrid;
  private itemsRef: readonly T[] = [];
  private xs: Float32Array;
  private ys: Float32Array;
  private readonly bucketCount = 2048;

  constructor(cellSize = 96, initialCapacity = 2048) {
    this.cellSize = Math.max(16, cellSize);
    const cap = Math.max(64, Math.floor(initialCapacity));
    this.xs = new Float32Array(cap);
    this.ys = new Float32Array(cap);
    this.grid = new Int32SpatialHashGrid({
      cellSize: this.cellSize,
      entityCapacity: cap,
      bucketCount: this.bucketCount,
    });
  }

  private ensureCapacity(required: number): void {
    if (required <= this.xs.length) return;
    let nextCap = this.xs.length;
    while (nextCap < required) nextCap *= 2;
    this.xs = new Float32Array(nextCap);
    this.ys = new Float32Array(nextCap);
    this.grid = new Int32SpatialHashGrid({
      cellSize: this.cellSize,
      entityCapacity: nextCap,
      bucketCount: this.bucketCount,
    });
  }

  public clear(): void {
    this.grid.clear();
    this.itemsRef = [];
  }

  public rebuild(items: readonly T[]): void {
    const n = items.length;
    this.ensureCapacity(n);
    this.itemsRef = items;
    const xs = this.xs;
    const ys = this.ys;
    for (let i = 0; i < n; i += 1) {
      const item = items[i]!;
      xs[i] = item.x;
      ys[i] = item.y;
    }
    this.grid.rebuildFromArrays(n, xs, ys);
  }

  /** Collect every entity in cells overlapping the circle `(x, y, radius)` into `out`. */
  public queryRadius(x: number, y: number, radius: number, out: T[] = []): T[] {
    out.length = 0;
    const items = this.itemsRef;
    if (items.length === 0) return out;
    this.grid.forEachInRadius(x, y, radius, this.xs, this.ys, (idx) => {
      out.push(items[idx]!);
    });
    return out;
  }

  /** Find nearest entity within `maxRadius` without scanning the full horde array. */
  public findNearest(x: number, y: number, maxRadius: number): T | null {
    const items = this.itemsRef;
    if (items.length === 0) return null;
    const idx = this.grid.findNearest(x, y, maxRadius, this.xs, this.ys);
    return idx >= 0 ? (items[idx] ?? null) : null;
  }

  public getActiveBucketCount(): number {
    const heads = this.grid.cellHead;
    let active = 0;
    for (let i = 0; i < heads.length; i += 1) {
      if (heads[i] !== -1) active += 1;
    }
    return active;
  }
}

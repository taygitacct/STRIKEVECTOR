/**
 * Reusable zero-allocation-friendly 2D Spatial Hash Grid for high-density hordes (1,000+ entities).
 * Reuses internal bucket arrays across frames to avoid GC spikes during 60 FPS loops.
 */

export interface SpatialPoint {
  x: number;
  y: number;
}

export class SpatialHashGrid<T extends SpatialPoint> {
  public readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly buckets = new Map<number, T[]>();
  private readonly activeKeys: number[] = [];

  constructor(cellSize = 96) {
    this.cellSize = Math.max(16, cellSize);
    this.invCellSize = 1 / this.cellSize;
  }

  private hashCell(cx: number, cy: number): number {
    // Shift signed coordinates into positive 16-bit halves for collision-free integer keys
    // within [-32768, 32767] cells (at 96px cells, covers +/- 3.1M world pixels).
    return ((cx + 32768) << 16) ^ (cy + 32768);
  }

  public clear(): void {
    for (let i = 0; i < this.activeKeys.length; i += 1) {
      const bucket = this.buckets.get(this.activeKeys[i]!);
      if (bucket) bucket.length = 0;
    }
    this.activeKeys.length = 0;
  }

  public rebuild(items: readonly T[]): void {
    this.clear();
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]!;
      const cx = Math.floor(item.x * this.invCellSize);
      const cy = Math.floor(item.y * this.invCellSize);
      const key = this.hashCell(cx, cy);
      let bucket = this.buckets.get(key);
      if (!bucket) {
        bucket = [];
        this.buckets.set(key, bucket);
      }
      if (bucket.length === 0) {
        this.activeKeys.push(key);
      }
      bucket.push(item);
    }
  }

  /** Invoke callback for every entity in cells overlapping the circle (x, y, radius). */
  public queryRadius(x: number, y: number, radius: number, out: T[] = []): T[] {
    out.length = 0;
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCy = Math.floor((y - radius) * this.invCellSize);
    const maxCy = Math.floor((y + radius) * this.invCellSize);
    const rSq = radius * radius;

    for (let cy = minCy; cy <= maxCy; cy += 1) {
      for (let cx = minCx; cx <= maxCx; cx += 1) {
        const bucket = this.buckets.get(this.hashCell(cx, cy));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i += 1) {
          const item = bucket[i]!;
          const dx = item.x - x;
          const dy = item.y - y;
          if (dx * dx + dy * dy <= rSq) {
            out.push(item);
          }
        }
      }
    }
    return out;
  }

  /** Find nearest entity within maxRadius without scanning the full horde array. */
  public findNearest(x: number, y: number, maxRadius: number): T | null {
    const minCx = Math.floor((x - maxRadius) * this.invCellSize);
    const maxCx = Math.floor((x + maxRadius) * this.invCellSize);
    const minCy = Math.floor((y - maxRadius) * this.invCellSize);
    const maxCy = Math.floor((y + maxRadius) * this.invCellSize);
    let best: T | null = null;
    let bestDistSq = maxRadius * maxRadius;

    for (let cy = minCy; cy <= maxCy; cy += 1) {
      for (let cx = minCx; cx <= maxCx; cx += 1) {
        const bucket = this.buckets.get(this.hashCell(cx, cy));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i += 1) {
          const item = bucket[i]!;
          const dx = item.x - x;
          const dy = item.y - y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = item;
          }
        }
      }
    }
    return best;
  }

  public getActiveBucketCount(): number {
    return this.activeKeys.length;
  }
}

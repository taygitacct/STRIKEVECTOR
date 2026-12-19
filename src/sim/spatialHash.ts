/**
 * HD-2D Overhaul — Phase 3 Zero-GC Intrusive Spatial Hash Grid & Swept Collisions
 * (`src/sim/spatialHash.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/06-spatial-partitioning-and-fixed-timestep-sim.md`:
 * - Flat `Int32Array` intrusive linked-list buckets (zero `Map` / array allocation per tick)
 * - Open-world power-of-two spatial hash `(gx * 73856093) ^ (gz * 19349663)`
 * - Swept segment-vs-circle projectile collision to eliminate high-speed tunneling
 * - Dedicated small `BossColliderList` for oversized bosses
 */

import type { EntitySoA } from './contracts.ts';

function nextPowerOfTwo(value: number): number {
  let n = 16;
  const target = Math.max(16, Math.floor(value));
  while (n < target && n < (1 << 20)) {
    n <<= 1;
  }
  return n;
}

export interface Int32SpatialHashConfig {
  /** World-space (or pixel-space) width of one square cell. Default `2.25`. */
  cellSize?: number;
  /** Maximum number of entity indices this grid can store. Default `2048`. */
  entityCapacity?: number;
  /** Power-of-two bucket count for open-world hashing. Default `1024`. */
  bucketCount?: number;
}

/**
 * Zero-GC uniform spatial hash grid backed by flat `Int32Array` intrusive linked lists.
 * Supports thousands of dynamic entities per tick with zero JS heap allocations.
 */
export class Int32SpatialHashGrid {
  public readonly cellSize: number;
  public readonly invCellSize: number;
  public readonly entityCapacity: number;
  public readonly bucketCount: number;
  public readonly bucketMask: number;

  public readonly cellHead: Int32Array;
  public readonly entityNext: Int32Array;
  private readonly bucketStamp: Uint32Array;
  private queryStamp = 0;

  private insertedCount = 0;

  constructor(config: Int32SpatialHashConfig = {}) {
    const cellSize = config.cellSize ?? 2.25;
    this.cellSize = Number.isFinite(cellSize) && cellSize > 0 ? cellSize : 2.25;
    this.invCellSize = 1 / this.cellSize;
    this.entityCapacity = Math.max(1, Math.floor(config.entityCapacity ?? 2048));
    this.bucketCount = nextPowerOfTwo(config.bucketCount ?? 1024);
    this.bucketMask = this.bucketCount - 1;

    this.cellHead = new Int32Array(this.bucketCount);
    this.cellHead.fill(-1);
    this.entityNext = new Int32Array(this.entityCapacity);
    this.entityNext.fill(-1);
    this.bucketStamp = new Uint32Array(this.bucketCount);
  }

  private nextQueryStamp(): number {
    this.queryStamp = (this.queryStamp + 1) >>> 0;
    if (this.queryStamp === 0) {
      this.bucketStamp.fill(0);
      this.queryStamp = 1;
    }
    return this.queryStamp;
  }

  /** Integer hash of grid cell `(gx, gz)` masked to power-of-two bucket index. */
  public hashCell(gx: number, gz: number): number {
    return ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & this.bucketMask;
  }

  /** Reset all buckets in O(bucketCount) with zero allocations. */
  public clear(): void {
    this.cellHead.fill(-1);
    this.insertedCount = 0;
  }

  /** Insert entity slot `index` located at `(x, z)` into the grid. */
  public insert(index: number, x: number, z: number): void {
    if (index < 0 || index >= this.entityCapacity) return;
    const gx = Math.floor(x * this.invCellSize);
    const gz = Math.floor(z * this.invCellSize);
    const bucket = this.hashCell(gx, gz);
    this.entityNext[index] = this.cellHead[bucket]!;
    this.cellHead[bucket] = index;
    this.insertedCount += 1;
  }

  /** Rebuild the grid directly from an `EntitySoA` buffer (uses `posX` / `posZ`). */
  public rebuildFromSoA(
    soa: EntitySoA,
    layerMask = 0,
    limit = soa.capacity,
  ): number {
    this.clear();
    const maxN = Math.min(limit, soa.capacity, this.entityCapacity);
    const { alive, layerMask: masks, posX, posZ } = soa;
    const cellHead = this.cellHead;
    const entityNext = this.entityNext;
    const invCell = this.invCellSize;
    const mask = this.bucketMask;

    for (let i = 0; i < maxN; i += 1) {
      if (alive[i] === 0) continue;
      if (layerMask !== 0 && (masks[i]! & layerMask) === 0) continue;
      const gx = Math.floor(posX[i]! * invCell);
      const gz = Math.floor(posZ[i]! * invCell);
      const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & mask;
      entityNext[i] = cellHead[bucket]!;
      cellHead[bucket] = i;
      this.insertedCount += 1;
    }
    return this.insertedCount;
  }

  /** Rebuild the grid from raw coordinate arrays (zero allocations). */
  public rebuildFromArrays(
    count: number,
    xs: Float32Array | ArrayLike<number>,
    zs: Float32Array | ArrayLike<number>,
    alive?: Uint8Array,
  ): number {
    this.clear();
    const maxN = Math.min(count, this.entityCapacity);
    const cellHead = this.cellHead;
    const entityNext = this.entityNext;
    const invCell = this.invCellSize;
    const mask = this.bucketMask;

    for (let i = 0; i < maxN; i += 1) {
      if (alive && alive[i] === 0) continue;
      const gx = Math.floor(xs[i]! * invCell);
      const gz = Math.floor(zs[i]! * invCell);
      const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & mask;
      entityNext[i] = cellHead[bucket]!;
      cellHead[bucket] = i;
      this.insertedCount += 1;
    }
    return this.insertedCount;
  }

  /**
   * Visit every candidate entity index inside the `3×3` cell neighborhood around `(x, z)`.
   * Stops early when `visitor(index)` returns `false`.
   */
  public forEachInCell3x3(
    x: number,
    z: number,
    visitor: (index: number) => boolean | void,
  ): void {
    const cx = Math.floor(x * this.invCellSize);
    const cz = Math.floor(z * this.invCellSize);
    const cellHead = this.cellHead;
    const entityNext = this.entityNext;
    const mask = this.bucketMask;
    const stamp = this.nextQueryStamp();
    const bStamp = this.bucketStamp;

    for (let dz = -1; dz <= 1; dz += 1) {
      const gz = cz + dz;
      for (let dx = -1; dx <= 1; dx += 1) {
        const gx = cx + dx;
        const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & mask;
        if (bStamp[bucket] === stamp) continue;
        bStamp[bucket] = stamp;

        let idx = cellHead[bucket]!;
        while (idx !== -1) {
          if (visitor(idx) === false) return;
          idx = entityNext[idx]!;
        }
      }
    }
  }

  /**
   * Collect entity indices within exact Euclidean `radius` around `(x, z)` into
   * a pre-allocated `Int32Array` buffer. Returns number of written indices.
   * Uses `bucketStamp` deduplication so hash-bucket collisions never emit duplicates.
   */
  public queryRadiusInto(
    x: number,
    z: number,
    radius: number,
    xs: Float32Array | ArrayLike<number>,
    zs: Float32Array | ArrayLike<number>,
    out: Int32Array,
  ): number {
    const rSq = radius * radius;
    const minGx = Math.floor((x - radius) * this.invCellSize);
    const maxGx = Math.floor((x + radius) * this.invCellSize);
    const minGz = Math.floor((z - radius) * this.invCellSize);
    const maxGz = Math.floor((z + radius) * this.invCellSize);
    const cellHead = this.cellHead;
    const entityNext = this.entityNext;
    const mask = this.bucketMask;
    const stamp = this.nextQueryStamp();
    const bStamp = this.bucketStamp;
    const maxOut = out.length;
    let written = 0;

    for (let gz = minGz; gz <= maxGz; gz += 1) {
      for (let gx = minGx; gx <= maxGx; gx += 1) {
        const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & mask;
        if (bStamp[bucket] === stamp) continue;
        bStamp[bucket] = stamp;
        let idx = cellHead[bucket]!;
        while (idx !== -1) {
          const dx = xs[idx]! - x;
          const dz = zs[idx]! - z;
          if (dx * dx + dz * dz <= rSq) {
            if (written < maxOut) {
              out[written] = idx;
              written += 1;
            } else {
              return written;
            }
          }
          idx = entityNext[idx]!;
        }
      }
    }
    return written;
  }

  /**
   * Visit every entity index strictly within `radius` around `(x, z)` with zero
   * allocations. Early-exits if `visitor(index, distSq)` returns `false`.
   */
  public forEachInRadius(
    x: number,
    z: number,
    radius: number,
    xs: Float32Array | ArrayLike<number>,
    zs: Float32Array | ArrayLike<number>,
    visitor: (index: number, distSq: number) => boolean | void,
  ): void {
    const rSq = radius * radius;
    const minGx = Math.floor((x - radius) * this.invCellSize);
    const maxGx = Math.floor((x + radius) * this.invCellSize);
    const minGz = Math.floor((z - radius) * this.invCellSize);
    const maxGz = Math.floor((z + radius) * this.invCellSize);
    const cellHead = this.cellHead;
    const entityNext = this.entityNext;
    const mask = this.bucketMask;
    const stamp = this.nextQueryStamp();
    const bStamp = this.bucketStamp;

    for (let gz = minGz; gz <= maxGz; gz += 1) {
      for (let gx = minGx; gx <= maxGx; gx += 1) {
        const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & mask;
        if (bStamp[bucket] === stamp) continue;
        bStamp[bucket] = stamp;
        let idx = cellHead[bucket]!;
        while (idx !== -1) {
          const dx = xs[idx]! - x;
          const dz = zs[idx]! - z;
          const distSq = dx * dx + dz * dz;
          if (distSq <= rSq) {
            if (visitor(idx, distSq) === false) return;
          }
          idx = entityNext[idx]!;
        }
      }
    }
  }

  /**
   * Return index of the nearest entity within `maxRadius`, or `-1` if none found.
   */
  public findNearest(
    x: number,
    z: number,
    maxRadius: number,
    xs: Float32Array | ArrayLike<number>,
    zs: Float32Array | ArrayLike<number>,
    skipIndex = -1,
  ): number {
    let bestIdx = -1;
    let bestDistSq = maxRadius * maxRadius;
    const minGx = Math.floor((x - maxRadius) * this.invCellSize);
    const maxGx = Math.floor((x + maxRadius) * this.invCellSize);
    const minGz = Math.floor((z - maxRadius) * this.invCellSize);
    const maxGz = Math.floor((z + maxRadius) * this.invCellSize);
    const cellHead = this.cellHead;
    const entityNext = this.entityNext;
    const mask = this.bucketMask;
    const stamp = this.nextQueryStamp();
    const bStamp = this.bucketStamp;

    for (let gz = minGz; gz <= maxGz; gz += 1) {
      for (let gx = minGx; gx <= maxGx; gx += 1) {
        const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & mask;
        if (bStamp[bucket] === stamp) continue;
        bStamp[bucket] = stamp;
        let idx = cellHead[bucket]!;
        while (idx !== -1) {
          if (idx !== skipIndex) {
            const dx = xs[idx]! - x;
            const dz = zs[idx]! - z;
            const distSq = dx * dx + dz * dz;
            if (distSq < bestDistSq) {
              bestDistSq = distSq;
              bestIdx = idx;
            }
          }
          idx = entityNext[idx]!;
        }
      }
    }
    return bestIdx;
  }

  public get count(): number {
    return this.insertedCount;
  }
}

/**
 * Zero-GC swept segment-vs-circle intersection test along projectile motion
 * `(x0, z0) -> (x1, z1)` against a circle `(cx, cz, combinedRadius)`.
 *
 * Returns earliest normalized impact fraction `t` in `[0, 1]`, or `-1` on miss.
 * Prevents high-speed projectiles from tunneling through thin targets.
 */
export function sweptSegmentCircleT(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  cx: number,
  cz: number,
  combinedRadius: number,
): number {
  if (combinedRadius < 0) return -1;
  const rSq = combinedRadius * combinedRadius;

  // Already overlapping at start of tick -> immediate impact at t = 0.
  const fx = x0 - cx;
  const fz = z0 - cz;
  const startDistSq = fx * fx + fz * fz;
  if (startDistSq <= rSq) return 0;

  const dx = x1 - x0;
  const dz = z1 - z0;
  const segLenSq = dx * dx + dz * dz;
  if (segLenSq <= 1e-12) return -1;

  const a = segLenSq;
  const b = 2 * (fx * dx + fz * dz);
  const c = startDistSq - rSq;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return -1;

  const sqrtDisc = Math.sqrt(disc);
  const t = (-b - sqrtDisc) / (2 * a);
  if (t >= 0 && t <= 1) return t;
  return -1;
}

export interface SweptHitResult {
  hit: boolean;
  t: number;
}

/** Object-returning wrapper around `sweptSegmentCircleT` for readability in tests/UI. */
export function sweptSegmentCircleTest(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  cx: number,
  cz: number,
  combinedRadius: number,
): SweptHitResult {
  const t = sweptSegmentCircleT(x0, z0, x1, z1, cx, cz, combinedRadius);
  return { hit: t >= 0, t };
}

/**
 * Guide 06 heuristic: true when projectile travels further than `0.8 * minTargetRadius`
 * in a single fixed tick and should use swept testing or sub-stepping.
 */
export function needsProjectileSubstep(
  vx: number,
  vz: number,
  dt: number,
  minTargetRadius: number,
): boolean {
  const stepDist = Math.hypot(vx, vz) * dt;
  return stepDist > 0.8 * Math.max(0.01, minTargetRadius);
}

/**
 * Compute recommended substep count for a fast projectile (capped at `maxSubsteps`).
 */
export function computeProjectileSubsteps(
  vx: number,
  vz: number,
  dt: number,
  minTargetRadius: number,
  maxSubsteps = 8,
): number {
  const maxStep = 0.8 * Math.max(0.01, minTargetRadius);
  const stepDist = Math.hypot(vx, vz) * dt;
  if (stepDist <= maxStep) return 1;
  return Math.min(maxSubsteps, Math.ceil(stepDist / maxStep));
}

/**
 * Dedicated small fixed-cap list for oversized bosses so the uniform grid's
 * `cellSize` can stay tuned tightly for swarm minions (Guide 06 §3).
 */
export class BossColliderList {
  public readonly capacity: number;
  public count = 0;
  public readonly entityIndex: Int32Array;
  public readonly x: Float32Array;
  public readonly z: Float32Array;
  public readonly radius: Float32Array;

  constructor(capacity = 8) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.entityIndex = new Int32Array(this.capacity);
    this.x = new Float32Array(this.capacity);
    this.z = new Float32Array(this.capacity);
    this.radius = new Float32Array(this.capacity);
  }

  public clear(): void {
    this.count = 0;
  }

  public add(entityIndex: number, x: number, z: number, radius: number): boolean {
    if (this.count >= this.capacity) return false;
    const i = this.count;
    this.entityIndex[i] = entityIndex;
    this.x[i] = x;
    this.z[i] = z;
    this.radius[i] = radius;
    this.count += 1;
    return true;
  }

  /**
   * Test a swept segment against every oversized boss in this list.
   * Returns the earliest hit boss slot index (inside `BossColliderList`), or `-1`.
   */
  public sweepSegment(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    projRadius: number,
  ): number {
    let bestSlot = -1;
    let bestT = 2;
    for (let i = 0; i < this.count; i += 1) {
      const t = sweptSegmentCircleT(
        x0,
        z0,
        x1,
        z1,
        this.x[i]!,
        this.z[i]!,
        this.radius[i]! + projRadius,
      );
      if (t >= 0 && t < bestT) {
        bestT = t;
        bestSlot = i;
      }
    }
    return bestSlot;
  }
}

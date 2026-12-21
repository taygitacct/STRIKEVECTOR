/**
 * Project G-COMMAND (Mobile Suit Command) — Zero-GC Nav Grid & Flow Fields
 * (`src/gundam/gundamNavGrid.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Scales cleanly from tight `720m` O'Neill colony streets (`navCellSizeM = 16`)
 * up to massive `3,200m+` planetary sieges and deep-space fleet sectors
 * (`navCellSizeM = 24..32`) using flat typed arrays, integer octile Dijkstra
 * (10 / 14 costs), pre-allocated binary min-heap, and an LRU flow-field cache.
 */

import {
  GUNDAM_THEATERS,
  isPointInsideObstacleXZ,
} from './gundamCatalog.ts';
import type {
  GundamAltitudeBand,
  GundamScenarioDef,
  GundamTheaterPhysics,
} from './gundamTypes.ts';

export const NAV_FLAG_WALKABLE = 0;
export const NAV_FLAG_BLOCKED = 1 << 0;
export const NAV_FLAG_DESTRUCTIBLE = 1 << 1;
export const NAV_FLAG_MINOVSKY = 1 << 2;
export const NAV_FLAG_HAZARD = 1 << 3;
export const NAV_FLAG_PORTAL = 1 << 4;

export const NAV_INF_COST = 0xffffffff;
const COST_ORTHO = 10;
const COST_DIAG = 14;
const INV_SQRT2 = Math.SQRT1_2;

// 8-neighbor offsets (orthogonal first, diagonal second)
const NEIGH_DX = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
const NEIGH_DZ = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);
const NEIGH_COST = new Uint8Array([
  COST_ORTHO,
  COST_ORTHO,
  COST_ORTHO,
  COST_ORTHO,
  COST_DIAG,
  COST_DIAG,
  COST_DIAG,
  COST_DIAG,
]);

export interface FlowVectorOut {
  x: number;
  z: number;
  reachable: boolean;
  cost: number;
}

export interface GundamFlowField {
  goalCell: number;
  goalCx: number;
  goalCz: number;
  mapVersion: number;
  lastUsedTick: number;
  /** Integer octile distance from goal (`NAV_INF_COST` if unreachable). */
  readonly integration: Uint32Array;
  /** Normalized steering vector X component per cell. */
  readonly dirX: Float32Array;
  /** Normalized steering vector Z component per cell. */
  readonly dirZ: Float32Array;
}

export interface GundamNavGridOptions {
  /** Number of cached flow fields kept in memory (LRU eviction). Default `8`. */
  cacheSize?: number;
  /** Extra padding added around solid obstacle footprints (meters). Default `2`. */
  obstaclePaddingM?: number;
}

export class GundamNavGrid {
  public readonly scenario: GundamScenarioDef;
  public readonly theater: GundamTheaterPhysics;
  public readonly cellSize: number;
  public readonly invCellSize: number;
  public readonly minX: number;
  public readonly minZ: number;
  public readonly cols: number;
  public readonly rows: number;
  public readonly cellCount: number;
  public readonly obstaclePaddingM: number;

  public readonly cellFlags: Uint8Array;
  public readonly cellRadarMul: Float32Array;
  public readonly cellObstacleCount: Uint8Array;

  private readonly obstacleActive: Uint8Array;
  private readonly obstacleIndexById: Map<string, number>;
  private readonly cache: GundamFlowField[];
  private readonly heapCell: Int32Array;
  private readonly heapCost: Uint32Array;
  private readonly heapPos: Int32Array;
  private heapSize = 0;

  private mapVersion = 1;
  private cacheTick = 0;
  private lastBakeDurationCells = 0;

  constructor(scenario: GundamScenarioDef, options: GundamNavGridOptions = {}) {
    this.scenario = scenario;
    this.theater = GUNDAM_THEATERS[scenario.theaterId];
    this.cellSize = Math.max(4, scenario.navCellSizeM);
    this.invCellSize = 1 / this.cellSize;
    this.minX = -scenario.halfWidthM;
    this.minZ = -scenario.halfDepthM;
    this.cols = Math.max(1, Math.ceil((scenario.halfWidthM * 2) / this.cellSize));
    this.rows = Math.max(1, Math.ceil((scenario.halfDepthM * 2) / this.cellSize));
    this.cellCount = this.cols * this.rows;
    this.obstaclePaddingM = Math.max(0, options.obstaclePaddingM ?? 2);

    this.cellFlags = new Uint8Array(this.cellCount);
    this.cellRadarMul = new Float32Array(this.cellCount);
    this.cellRadarMul.fill(1.0);
    this.cellObstacleCount = new Uint8Array(this.cellCount);

    this.obstacleActive = new Uint8Array(scenario.obstacles.length);
    this.obstacleActive.fill(1);
    this.obstacleIndexById = new Map();
    for (let i = 0; i < scenario.obstacles.length; i += 1) {
      this.obstacleIndexById.set(scenario.obstacles[i]!.id, i);
    }

    // Pre-allocate binary min-heap sized to cellCount (zero GC per bake)
    this.heapCell = new Int32Array(this.cellCount);
    this.heapCost = new Uint32Array(this.cellCount);
    this.heapPos = new Int32Array(this.cellCount);
    this.heapPos.fill(-1);

    const cacheSize = Math.max(1, Math.floor(options.cacheSize ?? 8));
    this.cache = [];
    for (let i = 0; i < cacheSize; i += 1) {
      this.cache.push({
        goalCell: -1,
        goalCx: -1,
        goalCz: -1,
        mapVersion: -1,
        lastUsedTick: -1,
        integration: new Uint32Array(this.cellCount),
        dirX: new Float32Array(this.cellCount),
        dirZ: new Float32Array(this.cellCount),
      });
    }

    this.bakeStaticLayers();
  }

  private bakeStaticLayers(): void {
    this.cellFlags.fill(NAV_FLAG_WALKABLE);
    this.cellRadarMul.fill(1.0);
    this.cellObstacleCount.fill(0);

    // Stamp obstacles
    for (let i = 0; i < this.scenario.obstacles.length; i += 1) {
      if (this.obstacleActive[i] === 0) continue;
      this.stampObstacle(this.scenario.obstacles[i]!, 1);
    }

    // Stamp hazard / Minovsky jamming zones
    for (const haz of this.scenario.hazards) {
      const minCx = this.clampCx(this.worldToCx(haz.x - haz.halfW));
      const maxCx = this.clampCx(this.worldToCx(haz.x + haz.halfW));
      const minCz = this.clampCz(this.worldToCz(haz.z - haz.halfD));
      const maxCz = this.clampCz(this.worldToCz(haz.z + haz.halfD));
      for (let cz = minCz; cz <= maxCz; cz += 1) {
        for (let cx = minCx; cx <= maxCx; cx += 1) {
          const idx = cz * this.cols + cx;
          if (haz.kind === 'minovsky_fog') {
            this.cellFlags[idx] |= NAV_FLAG_MINOVSKY;
          }
          if (haz.dpsWhenActive > 0) {
            this.cellFlags[idx] |= NAV_FLAG_HAZARD;
          }
          if (haz.radarMultiplier < this.cellRadarMul[idx]!) {
            this.cellRadarMul[idx] = haz.radarMultiplier;
          }
        }
      }
    }

    // Stamp O'Neill Colony airlock portals
    for (const portal of this.scenario.portals) {
      const minCx = this.clampCx(this.worldToCx(portal.x - portal.radiusM));
      const maxCx = this.clampCx(this.worldToCx(portal.x + portal.radiusM));
      const minCz = this.clampCz(this.worldToCz(portal.z - portal.radiusM));
      const maxCz = this.clampCz(this.worldToCz(portal.z + portal.radiusM));
      const rSq = portal.radiusM * portal.radiusM;
      for (let cz = minCz; cz <= maxCz; cz += 1) {
        const wz = this.cellCenterZ(cz);
        for (let cx = minCx; cx <= maxCx; cx += 1) {
          const wx = this.cellCenterX(cx);
          const dx = wx - portal.x;
          const dz = wz - portal.z;
          if (dx * dx + dz * dz <= rSq) {
            this.cellFlags[cz * this.cols + cx] |= NAV_FLAG_PORTAL;
          }
        }
      }
    }
  }

  private stampObstacle(
    obs: GundamScenarioDef['obstacles'][number],
    delta: 1 | -1,
  ): void {
    if (!obs.blocksMovement) return;
    const halfW = obs.radiusOrHalfW + this.obstaclePaddingM;
    const halfD =
      (obs.shape === 'box' ? obs.halfD : obs.radiusOrHalfW) + this.obstaclePaddingM;
    const minCx = this.clampCx(this.worldToCx(obs.x - halfW));
    const maxCx = this.clampCx(this.worldToCx(obs.x + halfW));
    const minCz = this.clampCz(this.worldToCz(obs.z - halfD));
    const maxCz = this.clampCz(this.worldToCz(obs.z + halfD));

    for (let cz = minCz; cz <= maxCz; cz += 1) {
      const wz = this.cellCenterZ(cz);
      for (let cx = minCx; cx <= maxCx; cx += 1) {
        const wx = this.cellCenterX(cx);
        if (!isPointInsideObstacleXZ(wx, wz, this.obstaclePaddingM, obs)) continue;
        const idx = cz * this.cols + cx;
        const nextCount = Math.max(0, this.cellObstacleCount[idx]! + delta);
        this.cellObstacleCount[idx] = nextCount;
        if (nextCount > 0) {
          this.cellFlags[idx] |= NAV_FLAG_BLOCKED;
          if (obs.destructible) {
            this.cellFlags[idx] |= NAV_FLAG_DESTRUCTIBLE;
          }
        } else {
          this.cellFlags[idx] &= ~(NAV_FLAG_BLOCKED | NAV_FLAG_DESTRUCTIBLE);
        }
      }
    }
  }

  /**
   * Toggle a destructible obstacle mid-match (e.g., blown-up colony building or silo).
   * Invalidates cached flow fields cleanly without rebuilding the entire map.
   */
  public setObstacleActive(obstacleId: string, active: boolean): boolean {
    const idx = this.obstacleIndexById.get(obstacleId);
    if (idx === undefined) return false;
    const flag = active ? 1 : 0;
    if (this.obstacleActive[idx] === flag) return false;
    this.obstacleActive[idx] = flag;
    this.stampObstacle(this.scenario.obstacles[idx]!, active ? 1 : -1);
    this.mapVersion += 1;
    return true;
  }

  public get version(): number {
    return this.mapVersion;
  }

  public get lastExpandedCells(): number {
    return this.lastBakeDurationCells;
  }

  public clampCx(cx: number): number {
    return cx < 0 ? 0 : cx >= this.cols ? this.cols - 1 : cx;
  }

  public clampCz(cz: number): number {
    return cz < 0 ? 0 : cz >= this.rows ? this.rows - 1 : cz;
  }

  public worldToCx(x: number): number {
    return Math.floor((x - this.minX) * this.invCellSize);
  }

  public worldToCz(z: number): number {
    return Math.floor((z - this.minZ) * this.invCellSize);
  }

  public cellCenterX(cx: number): number {
    return this.minX + (cx + 0.5) * this.cellSize;
  }

  public cellCenterZ(cz: number): number {
    return this.minZ + (cz + 0.5) * this.cellSize;
  }

  public isInBoundsCell(cx: number, cz: number): boolean {
    return cx >= 0 && cx < this.cols && cz >= 0 && cz < this.rows;
  }

  public isCellWalkable(cx: number, cz: number): boolean {
    if (!this.isInBoundsCell(cx, cz)) return false;
    return (this.cellFlags[cz * this.cols + cx]! & NAV_FLAG_BLOCKED) === 0;
  }

  public isWorldWalkable(x: number, z: number): boolean {
    return this.isCellWalkable(this.worldToCx(x), this.worldToCz(z));
  }

  /** Return Minovsky radar range multiplier at `(x, z)` (`1.0` = clear, `< 1.0` = jammed). */
  public getRadarMultiplierAt(x: number, z: number): number {
    const cx = this.clampCx(this.worldToCx(x));
    const cz = this.clampCz(this.worldToCz(z));
    return this.cellRadarMul[cz * this.cols + cx]!;
  }

  /** Return true when `(x, z)` sits inside a damaging corridor (e.g. Solar Ray). */
  public isHazardAt(x: number, z: number): boolean {
    const cx = this.clampCx(this.worldToCx(x));
    const cz = this.clampCz(this.worldToCz(z));
    return (this.cellFlags[cz * this.cols + cx]! & NAV_FLAG_HAZARD) !== 0;
  }

  /** Return true when `(x, z)` sits inside an O'Neill Colony airlock breach portal. */
  public isPortalAt(x: number, z: number): boolean {
    const cx = this.clampCx(this.worldToCx(x));
    const cz = this.clampCz(this.worldToCz(z));
    return (this.cellFlags[cz * this.cols + cx]! & NAV_FLAG_PORTAL) !== 0;
  }

  /** Return canonical elevation (meters) for an RTS altitude lane in this theater. */
  public getElevationForBand(band: GundamAltitudeBand): number {
    return this.theater.altitudeBands[band];
  }

  /**
   * Snap an arbitrary cell coordinate to the nearest walkable cell within `maxRing` cells.
   * Ensures orders clicked inside asteroids or bulkheads still resolve cleanly.
   */
  public findNearestWalkableCell(
    cx: number,
    cz: number,
    maxRing = 12,
  ): { cx: number; cz: number; index: number } | null {
    const startX = this.clampCx(cx);
    const startZ = this.clampCz(cz);
    if (this.isCellWalkable(startX, startZ)) {
      return { cx: startX, cz: startZ, index: startZ * this.cols + startX };
    }
    for (let r = 1; r <= maxRing; r += 1) {
      let bestIdx = -1;
      let bestCx = startX;
      let bestCz = startZ;
      let bestDistSq = Infinity;
      for (let dz = -r; dz <= r; dz += 1) {
        const nz = startZ + dz;
        if (nz < 0 || nz >= this.rows) continue;
        for (let dx = -r; dx <= r; dx += 1) {
          if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
          const nx = startX + dx;
          if (nx < 0 || nx >= this.cols) continue;
          if (!this.isCellWalkable(nx, nz)) continue;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestCx = nx;
            bestCz = nz;
            bestIdx = nz * this.cols + nx;
          }
        }
      }
      if (bestIdx !== -1) {
        return { cx: bestCx, cz: bestCz, index: bestIdx };
      }
    }
    return null;
  }

  // ── Pre-allocated Binary Min-Heap (Zero GC) ─────────────────────────────────

  private heapClear(): void {
    this.heapPos.fill(-1);
    this.heapSize = 0;
  }

  private heapPushOrDecrease(cell: number, cost: number): void {
    const existing = this.heapPos[cell]!;
    if (existing !== -1) {
      if (cost < this.heapCost[existing]!) {
        this.heapCost[existing] = cost;
        this.heapSiftUp(existing);
      }
      return;
    }
    const i = this.heapSize;
    this.heapSize = i + 1;
    this.heapCell[i] = cell;
    this.heapCost[i] = cost;
    this.heapPos[cell] = i;
    this.heapSiftUp(i);
  }

  private heapPop(): number {
    const topCell = this.heapCell[0]!;
    this.heapPos[topCell] = -1;
    this.heapSize -= 1;
    if (this.heapSize > 0) {
      const movedCell = this.heapCell[this.heapSize]!;
      const movedCost = this.heapCost[this.heapSize]!;
      this.heapCell[0] = movedCell;
      this.heapCost[0] = movedCost;
      this.heapPos[movedCell] = 0;
      this.heapSiftDown(0);
    }
    return topCell;
  }

  private heapSiftUp(idx: number): void {
    let i = idx;
    const cell = this.heapCell[i]!;
    const cost = this.heapCost[i]!;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.heapCost[parent]! <= cost) break;
      const pCell = this.heapCell[parent]!;
      this.heapCell[i] = pCell;
      this.heapCost[i] = this.heapCost[parent]!;
      this.heapPos[pCell] = i;
      i = parent;
    }
    this.heapCell[i] = cell;
    this.heapCost[i] = cost;
    this.heapPos[cell] = i;
  }

  private heapSiftDown(idx: number): void {
    let i = idx;
    const size = this.heapSize;
    const cell = this.heapCell[i]!;
    const cost = this.heapCost[i]!;
    while (true) {
      const left = (i << 1) + 1;
      if (left >= size) break;
      const right = left + 1;
      let smallest = left;
      if (right < size && this.heapCost[right]! < this.heapCost[left]!) {
        smallest = right;
      }
      if (this.heapCost[smallest]! >= cost) break;
      const sCell = this.heapCell[smallest]!;
      this.heapCell[i] = sCell;
      this.heapCost[i] = this.heapCost[smallest]!;
      this.heapPos[sCell] = i;
      i = smallest;
    }
    this.heapCell[i] = cell;
    this.heapCost[i] = cost;
    this.heapPos[cell] = i;
  }

  /**
   * Retrieve or bake a cached Flow Field steering every unit toward `(goalWorldX, goalWorldZ)`.
   * Shared across any number of units ordered to the same destination.
   */
  public getOrBakeFlowField(goalWorldX: number, goalWorldZ: number): GundamFlowField | null {
    const snapped = this.findNearestWalkableCell(
      this.worldToCx(goalWorldX),
      this.worldToCz(goalWorldZ),
    );
    if (!snapped) return null;

    this.cacheTick += 1;

    // Cache hit?
    let evict = this.cache[0]!;
    for (let i = 0; i < this.cache.length; i += 1) {
      const slot = this.cache[i]!;
      if (slot.goalCell === snapped.index && slot.mapVersion === this.mapVersion) {
        slot.lastUsedTick = this.cacheTick;
        return slot;
      }
      if (slot.lastUsedTick < evict.lastUsedTick) {
        evict = slot;
      }
    }

    // Bake into LRU slot (zero heap allocations)
    const integration = evict.integration;
    const dirX = evict.dirX;
    const dirZ = evict.dirZ;
    integration.fill(NAV_INF_COST);
    dirX.fill(0);
    dirZ.fill(0);

    const cols = this.cols;
    const rows = this.rows;
    const flags = this.cellFlags;

    this.heapClear();
    integration[snapped.index] = 0;
    this.heapPushOrDecrease(snapped.index, 0);

    let expanded = 0;
    while (this.heapSize > 0) {
      const curr = this.heapPop();
      const currCost = integration[curr]!;
      const cx = curr % cols;
      const cz = (curr - cx) / cols;
      expanded += 1;

      for (let d = 0; d < 8; d += 1) {
        const dx = NEIGH_DX[d]!;
        const dz = NEIGH_DZ[d]!;
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
        const nIdx = nz * cols + nx;
        if ((flags[nIdx]! & NAV_FLAG_BLOCKED) !== 0) continue;

        // Prevent diagonal corner-cutting through walls/bulkheads/asteroids
        if (d >= 4) {
          if (
            (flags[cz * cols + nx]! & NAV_FLAG_BLOCKED) !== 0 ||
            (flags[nz * cols + cx]! & NAV_FLAG_BLOCKED) !== 0
          ) {
            continue;
          }
        }

        const nextCost = currCost + NEIGH_COST[d]!;
        if (nextCost < integration[nIdx]!) {
          integration[nIdx] = nextCost;
          this.heapPushOrDecrease(nIdx, nextCost);
        }
      }
    }

    // Derive unit flow vectors pointing downhill toward lowest-cost neighbor
    for (let cz = 0; cz < rows; cz += 1) {
      const rowOffset = cz * cols;
      for (let cx = 0; cx < cols; cx += 1) {
        const idx = rowOffset + cx;
        const baseCost = integration[idx]!;
        if (baseCost === NAV_INF_COST || baseCost === 0) continue;

        let bestCost = baseCost;
        let bestDx = 0;
        let bestDz = 0;

        for (let d = 0; d < 8; d += 1) {
          const dx = NEIGH_DX[d]!;
          const dz = NEIGH_DZ[d]!;
          const nx = cx + dx;
          const nz = cz + dz;
          if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
          const nIdx = nz * cols + nx;
          if (d >= 4) {
            if (
              (flags[rowOffset + nx]! & NAV_FLAG_BLOCKED) !== 0 ||
              (flags[nz * cols + cx]! & NAV_FLAG_BLOCKED) !== 0
            ) {
              continue;
            }
          }
          const nCost = integration[nIdx]!;
          if (nCost < bestCost) {
            bestCost = nCost;
            bestDx = dx;
            bestDz = dz;
          }
        }

        if (bestDx !== 0 && bestDz !== 0) {
          dirX[idx] = bestDx * INV_SQRT2;
          dirZ[idx] = bestDz * INV_SQRT2;
        } else {
          dirX[idx] = bestDx;
          dirZ[idx] = bestDz;
        }
      }
    }

    evict.goalCell = snapped.index;
    evict.goalCx = snapped.cx;
    evict.goalCz = snapped.cz;
    evict.mapVersion = this.mapVersion;
    evict.lastUsedTick = this.cacheTick;
    this.lastBakeDurationCells = expanded;
    return evict;
  }

  /** Sample the normalized flow steering vector at world `(x, z)` into a reusable `out` object. */
  public sampleFlowVector(
    field: GundamFlowField,
    x: number,
    z: number,
    out: FlowVectorOut,
  ): FlowVectorOut {
    const cx = this.clampCx(this.worldToCx(x));
    const cz = this.clampCz(this.worldToCz(z));
    const idx = cz * this.cols + cx;
    const cost = field.integration[idx]!;
    if (cost === NAV_INF_COST) {
      out.x = 0;
      out.z = 0;
      out.reachable = false;
      out.cost = NAV_INF_COST;
      return out;
    }
    out.x = field.dirX[idx]!;
    out.z = field.dirZ[idx]!;
    out.reachable = true;
    out.cost = cost;
    return out;
  }

  /**
   * Exact 2D DDA grid raycast testing whether line-of-sight between `(x0, z0)`
   * and `(x1, z1)` is clear of movement-blocking obstacles.
   */
  public isLineOfSightClearXZ(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
  ): boolean {
    let cx = this.worldToCx(x0);
    let cz = this.worldToCz(z0);
    const endCx = this.worldToCx(x1);
    const endCz = this.worldToCz(z1);

    if (!this.isCellWalkable(cx, cz) || !this.isCellWalkable(endCx, endCz)) {
      return false;
    }

    const dx = x1 - x0;
    const dz = z1 - z0;
    const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

    const nextBoundX =
      stepX > 0
        ? this.minX + (cx + 1) * this.cellSize
        : this.minX + cx * this.cellSize;
    const nextBoundZ =
      stepZ > 0
        ? this.minZ + (cz + 1) * this.cellSize
        : this.minZ + cz * this.cellSize;

    let tMaxX = stepX !== 0 ? (nextBoundX - x0) / dx : Infinity;
    let tMaxZ = stepZ !== 0 ? (nextBoundZ - z0) / dz : Infinity;
    const tDeltaX = stepX !== 0 ? Math.abs(this.cellSize / dx) : Infinity;
    const tDeltaZ = stepZ !== 0 ? Math.abs(this.cellSize / dz) : Infinity;

    const maxSteps = this.cols + this.rows + 4;
    for (let i = 0; i < maxSteps; i += 1) {
      if (cx === endCx && cz === endCz) return true;
      if (tMaxX < tMaxZ) {
        tMaxX += tDeltaX;
        cx += stepX;
      } else {
        tMaxZ += tDeltaZ;
        cz += stepZ;
      }
      if (!this.isCellWalkable(cx, cz)) return false;
    }
    return false;
  }
}

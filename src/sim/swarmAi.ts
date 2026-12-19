/**
 * HD-2D Overhaul — Phase 3 Swarm Steering, BFS Flow-Field, Spawn Telegraphs & Boss FSM
 * (`src/sim/swarmAi.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/07-enemy-ai-swarm-steering-and-boss-telegraphs.md`:
 * - Seek (weight 1.0) + capped neighbor separation (`6–8` neighbors) to prevent 1px stacking
 * - Formations: `direct`, `ring_surround`, `sine_flock`, `wall_march`
 * - Exponential knockback decay `kbVel *= Math.exp(-drag * dt)` scaled by `1 - resist`
 * - Coarse 2D BFS flow-field for pillared rooms (recomputed on player tile change / interval)
 * - Fair spawn telegraphs (`0.9–1.4 s`, reject `< 3.0` units from player, `0.15 s` grace)
 * - Explicit Boss Telegraph FSM (`IDLE -> TELEGRAPH -> ACTIVE -> RECOVERY`) with aim-lock at ~80%
 */

import { COLLISION_LAYERS, type EntitySoA } from './contracts.ts';
import type { Int32SpatialHashGrid } from './spatialHash.ts';

export type SwarmFormation = 'direct' | 'ring_surround' | 'sine_flock' | 'wall_march';

export interface SwarmSteeringConfig {
  dt: number;
  targetX: number;
  targetZ: number;
  moveSpeed: number;
  /** Weight for target seek vector (default `1.0`). */
  seekWeight?: number;
  /** Strength of neighbor separation force (default `2.6`). */
  separationWeight?: number;
  /** Maximum neighbors inspected per entity for separation (Guide 07: `6–8`). */
  maxSeparationNeighbors?: number;
  /** Multiplier applied to combined radii for separation comfort zone (default `1.2`). */
  separationPadding?: number;
  /** Exponential knockback drag coefficient (`10–14` recommended). */
  knockbackDrag?: number;
  /** Optional formation steering mode. */
  formation?: SwarmFormation;
  /** Elapsed simulation time in seconds (used by `sine_flock`). */
  timeSec?: number;
  /** Optional layer mask filter (defaults to `COLLISION_LAYERS.ENEMY`). */
  layerMask?: number;
  /** Optional bounds clamp for closed arenas. */
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/**
 * Per-entity knockback velocity buffer paired with `EntitySoA`.
 */
export interface KnockbackBuffer {
  readonly capacity: number;
  readonly kbX: Float32Array;
  readonly kbZ: Float32Array;
  /** `[0..1]` resistance where `1` = immune to knockback. */
  readonly resist: Float32Array;
}

export function createKnockbackBuffer(capacity: number): KnockbackBuffer {
  const cap = Math.max(1, Math.floor(capacity));
  return {
    capacity: cap,
    kbX: new Float32Array(cap),
    kbZ: new Float32Array(cap),
    resist: new Float32Array(cap),
  };
}

/** Apply an impulse knockback scaled by `1 - resist[index]`. */
export function applyKnockbackImpulse(
  kb: KnockbackBuffer,
  index: number,
  impulseX: number,
  impulseZ: number,
): void {
  if (index < 0 || index >= kb.capacity) return;
  const factor = Math.max(0, 1 - kb.resist[index]!);
  kb.kbX[index] = kb.kbX[index]! + impulseX * factor;
  kb.kbZ[index] = kb.kbZ[index]! + impulseZ * factor;
}

/**
 * Advance swarm enemy steering and positions in-place with ZERO heap allocations.
 * Uses `Int32SpatialHashGrid` `3×3` cell scan capped to `maxSeparationNeighbors`.
 */
export function stepSwarmSteering(
  soa: EntitySoA,
  grid: Int32SpatialHashGrid,
  config: SwarmSteeringConfig,
  knockback?: KnockbackBuffer,
  flowField?: BfsFlowField,
): void {
  const dt = config.dt;
  if (dt <= 0) return;

  const targetX = config.targetX;
  const targetZ = config.targetZ;
  const moveSpeed = config.moveSpeed;
  const seekWeight = config.seekWeight ?? 1.0;
  const sepWeight = config.separationWeight ?? 2.6;
  const maxNeighbors = Math.max(1, Math.min(12, Math.floor(config.maxSeparationNeighbors ?? 8)));
  const sepPad = config.separationPadding ?? 1.2;
  const kbDrag = config.knockbackDrag ?? 12;
  const kbDecay = Math.exp(-kbDrag * dt);
  const formation = config.formation ?? 'direct';
  const timeSec = config.timeSec ?? 0;
  const layerFilter = config.layerMask ?? COLLISION_LAYERS.ENEMY;
  const bounds = config.bounds;

  const { alive, layerMask, posX, posZ, velX, velZ, radius, facingSign } = soa;
  const cellHead = grid.cellHead;
  const entityNext = grid.entityNext;
  const invCell = grid.invCellSize;
  const bucketMask = grid.bucketMask;
  const n = soa.capacity;

  for (let i = 0; i < n; i += 1) {
    if (alive[i] === 0) continue;
    if (layerFilter !== 0 && (layerMask[i]! & layerFilter) === 0) continue;

    const ex = posX[i]!;
    const ez = posZ[i]!;
    const er = radius[i]! > 0 ? radius[i]! : 0.4;

    // 1. Seek vector (optionally guided by BFS flow-field around pillars)
    let dirX = 0;
    let dirZ = 0;
    if (flowField && flowField.sampleDirection(ex, ez)) {
      dirX = flowField.outDirX;
      dirZ = flowField.outDirZ;
    } else if (formation === 'wall_march') {
      dirX = 0;
      dirZ = targetZ >= ez ? 1 : -1;
    } else {
      const toX = targetX - ex;
      const toZ = targetZ - ez;
      const toLen = Math.hypot(toX, toZ);
      if (toLen > 1e-4) {
        dirX = toX / toLen;
        dirZ = toZ / toLen;
      }

      if (formation === 'ring_surround' && toLen < 5.5) {
        // Blend tangent swirl once close to surround player cleanly.
        const sign = (i & 1) === 0 ? 1 : -1;
        const tx = -dirZ * sign;
        const tz = dirX * sign;
        dirX = dirX * 0.35 + tx * 0.65;
        dirZ = dirZ * 0.35 + tz * 0.65;
      } else if (formation === 'sine_flock') {
        const wave = Math.sin(timeSec * 3.8 + i * 0.7) * 0.55;
        const perpX = -dirZ;
        const perpZ = dirX;
        dirX += perpX * wave;
        dirZ += perpZ * wave;
      }
    }

    let steerX = dirX * seekWeight;
    let steerZ = dirZ * seekWeight;

    // 2. Capped neighbor separation — scan own cell (0,0) first so close overlaps
    //    are never starved by the 6–8 neighbor budget from outer cells.
    const cx = Math.floor(ex * invCell);
    const cz = Math.floor(ez * invCell);
    let sepX = 0;
    let sepZ = 0;
    let pushX = 0;
    let pushZ = 0;
    let neighborsChecked = 0;

    // 9-cell scan ordered center-first (dx, dz): (0,0) then ring of 8.
    for (let ringIdx = 0; ringIdx < 9 && neighborsChecked < maxNeighbors; ringIdx += 1) {
      let dx = 0;
      let dz = 0;
      if (ringIdx === 1) { dx = -1; dz = 0; }
      else if (ringIdx === 2) { dx = 1; dz = 0; }
      else if (ringIdx === 3) { dx = 0; dz = -1; }
      else if (ringIdx === 4) { dx = 0; dz = 1; }
      else if (ringIdx === 5) { dx = -1; dz = -1; }
      else if (ringIdx === 6) { dx = 1; dz = -1; }
      else if (ringIdx === 7) { dx = -1; dz = 1; }
      else if (ringIdx === 8) { dx = 1; dz = 1; }

      const gx = cx + dx;
      const gz = cz + dz;
      const bucket = ((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) >>> 0) & bucketMask;
      let other = cellHead[bucket]!;
      while (other !== -1) {
        if (other !== i && alive[other] !== 0) {
          const or = radius[other]! > 0 ? radius[other]! : 0.4;
          const hardDist = er + or;
          const minDist = hardDist * sepPad;
          const ox = ex - posX[other]!;
          const oz = ez - posZ[other]!;
          const distSq = ox * ox + oz * oz;
          if (distSq < minDist * minDist) {
            if (distSq > 1e-6) {
              const dist = Math.sqrt(distSq);
              const nx = ox / dist;
              const nz = oz / dist;
              if (neighborsChecked < maxNeighbors) {
                const push = (minDist - dist) / minDist;
                sepX += nx * push;
                sepZ += nz * push;
                neighborsChecked += 1;
              }
              if (dist < hardDist) {
                const overlap = (hardDist - dist) * 0.52;
                pushX += nx * overlap;
                pushZ += nz * overlap;
              }
            } else {
              const angle = (i * 2.3999632) % (Math.PI * 2);
              const nx = Math.cos(angle);
              const nz = Math.sin(angle);
              sepX += nx;
              sepZ += nz;
              pushX += nx * hardDist * 0.52;
              pushZ += nz * hardDist * 0.52;
              neighborsChecked += 1;
            }
          }
        }
        other = entityNext[other]!;
      }
    }

    steerX += sepX * sepWeight;
    steerZ += sepZ * sepWeight;

    const steerMag = Math.hypot(steerX, steerZ);
    let vx = 0;
    let vz = 0;
    if (steerMag > 1e-4) {
      const clampedScale = steerMag > 1.5 ? 1.5 / steerMag : 1;
      vx = (steerX / steerMag) * moveSpeed * Math.min(1.35, steerMag * clampedScale);
      vz = (steerZ / steerMag) * moveSpeed * Math.min(1.35, steerMag * clampedScale);
    }

    // 3. Exponential knockback decay
    if (knockback) {
      const kx = knockback.kbX[i]!;
      const kz = knockback.kbZ[i]!;
      vx += kx;
      vz += kz;
      const nkx = kx * kbDecay;
      const nkz = kz * kbDecay;
      knockback.kbX[i] = Math.abs(nkx) < 0.01 ? 0 : nkx;
      knockback.kbZ[i] = Math.abs(nkz) < 0.01 ? 0 : nkz;
    }

    velX[i] = vx;
    velZ[i] = vz;

    // Apply capped positional depenetration so crowds never collapse onto 1 pixel.
    const pushMag = Math.hypot(pushX, pushZ);
    const maxPush = er * 0.65;
    if (pushMag > maxPush) {
      const s = maxPush / pushMag;
      pushX *= s;
      pushZ *= s;
    }

    let nx = ex + vx * dt + pushX;
    let nz = ez + vz * dt + pushZ;
    if (bounds) {
      if (nx < bounds.minX + er) nx = bounds.minX + er;
      else if (nx > bounds.maxX - er) nx = bounds.maxX - er;
      if (nz < bounds.minZ + er) nz = bounds.minZ + er;
      else if (nz > bounds.maxZ - er) nz = bounds.maxZ - er;
    }

    posX[i] = nx;
    posZ[i] = nz;
    if (Math.abs(vx) > 0.05) {
      facingSign[i] = vx >= 0 ? 1 : -1;
    }
  }
}

/**
 * Coarse 2D BFS Flow-Field for navigating pillars/walls in interior arenas.
 * Pre-allocates all buffers once; recomputes only when the player tile changes
 * or `recomputeIntervalTicks` elapses (Guide 07 §3).
 */
export class BfsFlowField {
  public readonly cols: number;
  public readonly rows: number;
  public readonly cellSize: number;
  public readonly originX: number;
  public readonly originZ: number;
  public readonly recomputeIntervalTicks: number;

  public readonly walkable: Uint8Array;
  public readonly dist: Int32Array;
  public readonly dirX: Float32Array;
  public readonly dirZ: Float32Array;
  private readonly queue: Int32Array;

  private lastTargetCol = -1;
  private lastTargetRow = -1;
  private ticksSinceCompute = 9999;

  /** Updated by `sampleDirection()` to return vectors with zero heap allocations. */
  public outDirX = 0;
  public outDirZ = 0;

  constructor(
    cols: number,
    rows: number,
    cellSize: number,
    originX = 0,
    originZ = 0,
    recomputeIntervalTicks = 12,
  ) {
    this.cols = Math.max(1, Math.floor(cols));
    this.rows = Math.max(1, Math.floor(rows));
    this.cellSize = Math.max(0.25, cellSize);
    this.originX = originX;
    this.originZ = originZ;
    this.recomputeIntervalTicks = Math.max(1, Math.floor(recomputeIntervalTicks));

    const total = this.cols * this.rows;
    this.walkable = new Uint8Array(total);
    this.walkable.fill(1);
    this.dist = new Int32Array(total);
    this.dirX = new Float32Array(total);
    this.dirZ = new Float32Array(total);
    this.queue = new Int32Array(total);
  }

  public setWalkable(col: number, row: number, isWalkable: boolean): void {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return;
    this.walkable[row * this.cols + col] = isWalkable ? 1 : 0;
  }

  /** Recompute flow vectors if player moved to a new cell or tick interval elapsed. Returns true if recomputed. */
  public update(targetWorldX: number, targetWorldZ: number, force = false): boolean {
    const col = Math.max(0, Math.min(this.cols - 1, Math.floor((targetWorldX - this.originX) / this.cellSize)));
    const row = Math.max(0, Math.min(this.rows - 1, Math.floor((targetWorldZ - this.originZ) / this.cellSize)));

    this.ticksSinceCompute += 1;
    const cellChanged = col !== this.lastTargetCol || row !== this.lastTargetRow;
    if (!force && !cellChanged && this.ticksSinceCompute < this.recomputeIntervalTicks) {
      return false;
    }

    this.lastTargetCol = col;
    this.lastTargetRow = row;
    this.ticksSinceCompute = 0;

    const cols = this.cols;
    const rows = this.rows;
    const dist = this.dist;
    const walkable = this.walkable;
    const queue = this.queue;
    dist.fill(-1);

    const startIdx = row * cols + col;
    let head = 0;
    let tail = 0;
    dist[startIdx] = 0;
    queue[tail++] = startIdx;

    while (head < tail) {
      const idx = queue[head++]!;
      const c = idx % cols;
      const r = (idx - c) / cols;
      const nextD = dist[idx]! + 1;

      if (c > 0) {
        const n = idx - 1;
        if (walkable[n] === 1 && dist[n] === -1) { dist[n] = nextD; queue[tail++] = n; }
      }
      if (c + 1 < cols) {
        const n = idx + 1;
        if (walkable[n] === 1 && dist[n] === -1) { dist[n] = nextD; queue[tail++] = n; }
      }
      if (r > 0) {
        const n = idx - cols;
        if (walkable[n] === 1 && dist[n] === -1) { dist[n] = nextD; queue[tail++] = n; }
      }
      if (r + 1 < rows) {
        const n = idx + cols;
        if (walkable[n] === 1 && dist[n] === -1) { dist[n] = nextD; queue[tail++] = n; }
      }
    }

    // Build normalized downhill gradient vectors pointing toward player.
    const dirX = this.dirX;
    const dirZ = this.dirZ;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const idx = r * cols + c;
        const here = dist[idx]!;
        if (here <= 0) {
          dirX[idx] = 0;
          dirZ[idx] = 0;
          continue;
        }
        let bestD = here;
        let bx = 0;
        let bz = 0;
        for (let dr = -1; dr <= 1; dr += 1) {
          const nr = r + dr;
          if (nr < 0 || nr >= rows) continue;
          for (let dc = -1; dc <= 1; dc += 1) {
            if (dc === 0 && dr === 0) continue;
            const nc = c + dc;
            if (nc < 0 || nc >= cols) continue;
            const nIdx = nr * cols + nc;
            const nd = dist[nIdx]!;
            if (nd >= 0 && nd < bestD) {
              // Avoid cutting corners diagonally across blocked orthogonal tiles.
              if (dc !== 0 && dr !== 0) {
                if (walkable[r * cols + nc] === 0 || walkable[nr * cols + c] === 0) continue;
              }
              bestD = nd;
              bx = dc;
              bz = dr;
            }
          }
        }
        const len = Math.hypot(bx, bz);
        if (len > 1e-4) {
          dirX[idx] = bx / len;
          dirZ[idx] = bz / len;
        } else {
          dirX[idx] = 0;
          dirZ[idx] = 0;
        }
      }
    }
    return true;
  }

  /** Sample unit direction into `this.outDirX`/`this.outDirZ`. Returns false if cell is unreachable. */
  public sampleDirection(worldX: number, worldZ: number): boolean {
    const col = Math.floor((worldX - this.originX) / this.cellSize);
    const row = Math.floor((worldZ - this.originZ) / this.cellSize);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return false;
    const idx = row * this.cols + col;
    const dx = this.dirX[idx]!;
    const dz = this.dirZ[idx]!;
    if (dx === 0 && dz === 0) return false;
    this.outDirX = dx;
    this.outDirZ = dz;
    return true;
  }
}

/** Guide 07 straggler recycle rule: true when enemy is `> 1.8×` view diagonal away. */
export function shouldRecycleStraggler(
  enemyX: number,
  enemyZ: number,
  playerX: number,
  playerZ: number,
  viewDiagonal: number,
  multiplier = 1.8,
): boolean {
  const maxDist = Math.max(1, viewDiagonal) * multiplier;
  const dx = enemyX - playerX;
  const dz = enemyZ - playerZ;
  return dx * dx + dz * dz > maxDist * maxDist;
}

/**
 * Fixed-capacity grounded spawn telegraph queue (Guide 07 §4).
 * - Rejects spawns closer than `minPlayerDist` (default `3.0` units)
 * - Telegraphs for `0.9–1.4 s` before firing `onSpawn`
 * - Attaches `0.15 s` spawn grace timer before enemy deals contact damage
 */
export class SpawnTelegraphQueue {
  public readonly capacity: number;
  public readonly active: Uint8Array;
  public readonly x: Float32Array;
  public readonly z: Float32Array;
  public readonly remaining: Float32Array;
  public readonly duration: Float32Array;
  public readonly kind: Uint16Array;

  constructor(capacity = 128) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.active = new Uint8Array(this.capacity);
    this.x = new Float32Array(this.capacity);
    this.z = new Float32Array(this.capacity);
    this.remaining = new Float32Array(this.capacity);
    this.duration = new Float32Array(this.capacity);
    this.kind = new Uint16Array(this.capacity);
  }

  public enqueue(
    x: number,
    z: number,
    playerX: number,
    playerZ: number,
    kind = 0,
    durationSec = 1.1,
    minPlayerDist = 3.0,
  ): boolean {
    const dx = x - playerX;
    const dz = z - playerZ;
    if (dx * dx + dz * dz < minPlayerDist * minPlayerDist) {
      return false;
    }
    const clampedDur = Math.max(0.9, Math.min(1.4, durationSec));
    for (let i = 0; i < this.capacity; i += 1) {
      if (this.active[i] === 0) {
        this.active[i] = 1;
        this.x[i] = x;
        this.z[i] = z;
        this.duration[i] = clampedDur;
        this.remaining[i] = clampedDur;
        this.kind[i] = kind;
        return true;
      }
    }
    return false;
  }

  /** Advance active telegraphs and invoke `onSpawn(x, z, kind, graceSec)` when completed. */
  public step(
    dt: number,
    onSpawn: (x: number, z: number, kind: number, graceSec: number) => void,
    graceSec = 0.15,
  ): number {
    let spawned = 0;
    for (let i = 0; i < this.capacity; i += 1) {
      if (this.active[i] === 0) continue;
      const next = this.remaining[i]! - dt;
      if (next <= 0) {
        this.active[i] = 0;
        this.remaining[i] = 0;
        onSpawn(this.x[i]!, this.z[i]!, this.kind[i]!, graceSec);
        spawned += 1;
      } else {
        this.remaining[i] = next;
      }
    }
    return spawned;
  }

  public get activeCount(): number {
    let count = 0;
    for (let i = 0; i < this.capacity; i += 1) {
      if (this.active[i] !== 0) count += 1;
    }
    return count;
  }
}

// ---------------------------------------------------------------------------
// Explicit Boss Telegraph FSM (`IDLE -> TELEGRAPH -> ACTIVE -> RECOVERY`)
// ---------------------------------------------------------------------------

export type BossFsmPhase = 'IDLE' | 'TELEGRAPH' | 'ACTIVE' | 'RECOVERY';
export type TelegraphShape = 'line' | 'circle' | 'cone';

export interface BossMoveDef {
  id: string;
  shape: TelegraphShape;
  /** Windup telegraph duration (`0.65–1.30 s` recommended). */
  telegraphSec: number;
  /** Active attack execution duration (`0.20–0.90 s` recommended). */
  activeSec: number;
  /** Punish/recovery window duration (`0.80–1.50 s` recommended). */
  recoverySec: number;
  /** Fraction of telegraph elapsed when aim locks (`0.8` = last 20% frozen). */
  aimLockRatio?: number;
  range: number;
  radius: number;
  coneAngleRad?: number;
}

export interface BossPhaseSpec {
  /** Threshold HP fraction (`1.0`, `0.66`, `0.33`). */
  hpRatioThreshold: number;
  moves: BossMoveDef[];
  idleCooldownSec: number;
}

export interface BossTelegraphState {
  phase: BossFsmPhase;
  phaseIndex: number;
  stateTimerSec: number;
  stateDurationSec: number;
  currentMove: BossMoveDef | null;
  moveCursor: number;
  aimLocked: boolean;
  lockedTargetX: number;
  lockedTargetZ: number;
  /** Normalized progress `[0..1]` within current FSM state (for ground telegraph fill). */
  progress: number;
  /** True only on the single tick the FSM entered `ACTIVE`. */
  justActivated: boolean;
}

export class BossTelegraphFsm {
  public readonly phases: readonly BossPhaseSpec[];
  public readonly state: BossTelegraphState;

  constructor(phases: readonly BossPhaseSpec[]) {
    if (phases.length === 0) {
      throw new Error('BossTelegraphFsm requires at least one phase specification.');
    }
    // Sort descending by HP ratio threshold (e.g., 1.0 -> 0.66 -> 0.33).
    this.phases = [...phases].sort((a, b) => b.hpRatioThreshold - a.hpRatioThreshold);
    this.state = {
      phase: 'IDLE',
      phaseIndex: 0,
      stateTimerSec: 0,
      stateDurationSec: this.phases[0]!.idleCooldownSec,
      currentMove: null,
      moveCursor: 0,
      aimLocked: false,
      lockedTargetX: 0,
      lockedTargetZ: 0,
      progress: 0,
      justActivated: false,
    };
  }

  public resolvePhaseIndex(hpRatio: number): number {
    const r = Math.max(0, Math.min(1, hpRatio));
    let idx = 0;
    for (let i = 0; i < this.phases.length; i += 1) {
      if (r <= this.phases[i]!.hpRatioThreshold) {
        idx = i;
      }
    }
    return idx;
  }

  public step(
    dt: number,
    hpRatio: number,
    playerX: number,
    playerZ: number,
  ): BossTelegraphState {
    const s = this.state;
    s.justActivated = false;
    if (dt <= 0) return s;

    const targetPhaseIdx = this.resolvePhaseIndex(hpRatio);
    if (targetPhaseIdx > s.phaseIndex) {
      s.phaseIndex = targetPhaseIdx;
      s.moveCursor = 0;
    }

    const phaseSpec = this.phases[s.phaseIndex]!;
    s.stateTimerSec += dt;

    if (s.phase === 'IDLE') {
      s.progress = s.stateDurationSec > 0 ? Math.min(1, s.stateTimerSec / s.stateDurationSec) : 1;
      if (s.stateTimerSec >= s.stateDurationSec) {
        const move = phaseSpec.moves[s.moveCursor % phaseSpec.moves.length]!;
        s.moveCursor += 1;
        s.currentMove = move;
        s.phase = 'TELEGRAPH';
        s.stateTimerSec = 0;
        s.stateDurationSec = move.telegraphSec;
        s.aimLocked = false;
        s.lockedTargetX = playerX;
        s.lockedTargetZ = playerZ;
        s.progress = 0;
      }
      return s;
    }

    const move = s.currentMove!;

    if (s.phase === 'TELEGRAPH') {
      const ratio = s.stateDurationSec > 0 ? Math.min(1, s.stateTimerSec / s.stateDurationSec) : 1;
      s.progress = ratio;
      const lockAt = move.aimLockRatio ?? 0.8;
      if (!s.aimLocked) {
        s.lockedTargetX = playerX;
        s.lockedTargetZ = playerZ;
        if (ratio >= lockAt) {
          s.aimLocked = true;
        }
      }
      if (s.stateTimerSec >= s.stateDurationSec) {
        s.phase = 'ACTIVE';
        s.stateTimerSec = 0;
        s.stateDurationSec = move.activeSec;
        s.aimLocked = true;
        s.progress = 0;
        s.justActivated = true;
      }
      return s;
    }

    if (s.phase === 'ACTIVE') {
      s.progress = s.stateDurationSec > 0 ? Math.min(1, s.stateTimerSec / s.stateDurationSec) : 1;
      if (s.stateTimerSec >= s.stateDurationSec) {
        s.phase = 'RECOVERY';
        s.stateTimerSec = 0;
        s.stateDurationSec = move.recoverySec;
        s.progress = 0;
      }
      return s;
    }

    // RECOVERY
    s.progress = s.stateDurationSec > 0 ? Math.min(1, s.stateTimerSec / s.stateDurationSec) : 1;
    if (s.stateTimerSec >= s.stateDurationSec) {
      s.phase = 'IDLE';
      s.stateTimerSec = 0;
      s.stateDurationSec = phaseSpec.idleCooldownSec;
      s.currentMove = null;
      s.aimLocked = false;
      s.progress = 0;
    }
    return s;
  }
}

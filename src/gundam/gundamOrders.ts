/**
 * Project G-COMMAND (Mobile Suit Command) — M2b Pure RTS Order, Selection & Radial Aim Math
 * (`src/gundam/gundamOrders.ts`)
 *
 * Strictly headless (ZERO `three`, `react`, or DOM imports):
 * - Staggered formation slot generation aligned perpendicular to squad heading
 * - Deterministic smart right-click priority solver (Focus / Capture / Harvest / Rally / Attack-Move / Move)
 * - True 3D cockpit aim-ray enemy focus solver (`Hold Q` → Order 4)
 * - Same-type double-click selection, Idle Worker (`F1`), All-Army (`F2`), and Control Group helpers
 * - Double-tap / double-click timing helper & clamped structure rally-point calculation
 */

import type { GundamCamp, GundamUnitClass } from './gundamTypes.ts';

export interface Vec2XZ {
  readonly x: number;
  readonly z: number;
}

export interface FormationSlot {
  readonly dx: number;
  readonly dz: number;
}

/**
 * Compute staggered rectangular grid formation offsets centered around `(0, 0)`,
 * oriented perpendicular to `headingRad` (where `headingRad = atan2(dx, dz)`).
 */
export function computeFormationOffsets(
  count: number,
  headingRad: number,
  spacingM = 18,
): FormationSlot[] {
  if (count <= 0) return [];
  if (count === 1) return [{ dx: 0, dz: 0 }];

  const cols = Math.ceil(Math.sqrt(count * 1.35));
  const rows = Math.ceil(count / cols);
  // Forward unit vector along travel heading, and right vector perpendicular to it
  const fwdX = Math.sin(headingRad);
  const fwdZ = Math.cos(headingRad);
  const rightX = Math.cos(headingRad);
  const rightZ = -Math.sin(headingRad);

  const slots: FormationSlot[] = [];
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const colsInRow = row === rows - 1 ? count - row * cols : cols;
    const lateral = (col - (colsInRow - 1) * 0.5) * spacingM;
    // Slight stagger on alternating rows reads cleanly for Mobile Suits
    const rowDepth = ((rows - 1) * 0.5 - row) * spacingM * 0.92;
    slots.push({
      dx: rightX * lateral + fwdX * rowDepth,
      dz: rightZ * lateral + fwdZ * rowDepth,
    });
  }
  let sumX = 0;
  let sumZ = 0;
  for (let i = 0; i < slots.length; i += 1) {
    sumX += slots[i]!.dx;
    sumZ += slots[i]!.dz;
  }
  const cx = sumX / slots.length;
  const cz = sumZ / slots.length;
  return slots.map((s) => ({ dx: s.dx - cx, dz: s.dz - cz }));
}

export type SmartOrderKind =
  | 'focus_unit'
  | 'capture_suit'
  | 'harvest_node'
  | 'attack_structure'
  | 'set_rally'
  | 'attack_move'
  | 'move';

export interface SmartOrderInput {
  readonly clickX: number;
  readonly clickZ: number;
  readonly playerCamp: GundamCamp;
  readonly forceAttackMove?: boolean;
  readonly selectedUnitCount: number;
  readonly hasSelectedWorker: boolean;
  readonly selectedStructureId: number | null;
  readonly units: ReadonlyArray<{
    readonly id: number;
    readonly camp: GundamCamp;
    readonly alive: boolean;
    readonly x: number;
    readonly z: number;
    readonly radiusM: number;
  }>;
  readonly capturables: ReadonlyArray<{
    readonly id: string;
    readonly captured: boolean;
    readonly x: number;
    readonly z: number;
    readonly captureRadiusM: number;
  }>;
  readonly nodes: ReadonlyArray<{
    readonly id: string;
    readonly remaining: number;
    readonly x: number;
    readonly z: number;
    readonly radiusM: number;
  }>;
  readonly structures: ReadonlyArray<{
    readonly id: number;
    readonly camp: GundamCamp;
    readonly alive: boolean;
    readonly x: number;
    readonly z: number;
    readonly radiusM: number;
  }>;
}

export interface SmartOrderDecision {
  readonly kind: SmartOrderKind;
  readonly x: number;
  readonly z: number;
  readonly targetUnitId: number | null;
  readonly targetCapturableId: string | null;
  readonly targetNodeId: string | null;
  readonly targetStructureId: number | null;
  readonly markerColorHex: string;
}

/**
 * Deterministic StarCraft-style right-click order resolver.
 * Priority: Selected Structure Rally → Enemy Unit → Derelict MS → Resource Node → Enemy Structure → Move / Attack-Move.
 */
export function resolveSmartRightClickOrder(input: SmartOrderInput): SmartOrderDecision | null {
  const { clickX, clickZ, playerCamp } = input;

  // 1. If a friendly production structure is selected with no units selected, set its rally point
  if (input.selectedStructureId !== null && input.selectedUnitCount === 0 && !input.forceAttackMove) {
    return {
      kind: 'set_rally',
      x: clickX,
      z: clickZ,
      targetUnitId: null,
      targetCapturableId: null,
      targetNodeId: null,
      targetStructureId: input.selectedStructureId,
      markerColorHex: '#34d399',
    };
  }

  if (input.selectedUnitCount <= 0) return null;

  // 2. Enemy unit near cursor -> focus fire
  let bestEnemy: { id: number; x: number; z: number; d: number } | null = null;
  for (let i = 0; i < input.units.length; i += 1) {
    const u = input.units[i]!;
    if (!u.alive || u.camp === playerCamp) continue;
    const hitR = Math.max(16, u.radiusM * 2.4);
    const d = Math.hypot(u.x - clickX, u.z - clickZ);
    if (d <= hitR && (!bestEnemy || d < bestEnemy.d)) {
      bestEnemy = { id: u.id, x: u.x, z: u.z, d };
    }
  }
  if (bestEnemy) {
    return {
      kind: 'focus_unit',
      x: bestEnemy.x,
      z: bestEnemy.z,
      targetUnitId: bestEnemy.id,
      targetCapturableId: null,
      targetNodeId: null,
      targetStructureId: null,
      markerColorHex: '#fb7185',
    };
  }

  // 3. Neutral capturable derelict MS -> move into capture aura
  if (!input.forceAttackMove) {
    let bestCap: { id: string; x: number; z: number; d: number } | null = null;
    for (let i = 0; i < input.capturables.length; i += 1) {
      const c = input.capturables[i]!;
      if (c.captured) continue;
      const d = Math.hypot(c.x - clickX, c.z - clickZ);
      if (d <= Math.max(22, c.captureRadiusM * 0.9) && (!bestCap || d < bestCap.d)) {
        bestCap = { id: c.id, x: c.x, z: c.z, d };
      }
    }
    if (bestCap) {
      return {
        kind: 'capture_suit',
        x: bestCap.x,
        z: bestCap.z,
        targetUnitId: null,
        targetCapturableId: bestCap.id,
        targetNodeId: null,
        targetStructureId: null,
        markerColorHex: '#facc15',
      };
    }
  }

  // 4. Resource node -> harvest order if any worker is in selection
  if (input.hasSelectedWorker && !input.forceAttackMove) {
    let bestNode: { id: string; x: number; z: number; d: number } | null = null;
    for (let i = 0; i < input.nodes.length; i += 1) {
      const n = input.nodes[i]!;
      if (n.remaining <= 0) continue;
      const d = Math.hypot(n.x - clickX, n.z - clickZ);
      if (d <= Math.max(18, n.radiusM + 10) && (!bestNode || d < bestNode.d)) {
        bestNode = { id: n.id, x: n.x, z: n.z, d };
      }
    }
    if (bestNode) {
      return {
        kind: 'harvest_node',
        x: bestNode.x,
        z: bestNode.z,
        targetUnitId: null,
        targetCapturableId: null,
        targetNodeId: bestNode.id,
        targetStructureId: null,
        markerColorHex: '#facc15',
      };
    }
  }

  // 5. Enemy structure -> attack-move straight into weapon range of the building
  let bestEnemyStruct: { id: number; x: number; z: number; d: number } | null = null;
  for (let i = 0; i < input.structures.length; i += 1) {
    const s = input.structures[i]!;
    if (!s.alive || s.camp === playerCamp) continue;
    const d = Math.hypot(s.x - clickX, s.z - clickZ);
    if (d <= Math.max(20, s.radiusM + 8) && (!bestEnemyStruct || d < bestEnemyStruct.d)) {
      bestEnemyStruct = { id: s.id, x: s.x, z: s.z, d };
    }
  }
  if (bestEnemyStruct) {
    return {
      kind: 'attack_structure',
      x: bestEnemyStruct.x,
      z: bestEnemyStruct.z,
      targetUnitId: null,
      targetCapturableId: null,
      targetNodeId: null,
      targetStructureId: bestEnemyStruct.id,
      markerColorHex: '#fb7185',
    };
  }

  // 6. Ground destination -> Attack-Move (when A-click) or crisp Move
  if (input.forceAttackMove) {
    return {
      kind: 'attack_move',
      x: clickX,
      z: clickZ,
      targetUnitId: null,
      targetCapturableId: null,
      targetNodeId: null,
      targetStructureId: null,
      markerColorHex: '#fb7185',
    };
  }

  return {
    kind: 'move',
    x: clickX,
    z: clickZ,
    targetUnitId: null,
    targetCapturableId: null,
    targetNodeId: null,
    targetStructureId: null,
    markerColorHex: '#38bdf8',
  };
}

export interface AimRayEnemyCandidate {
  readonly id: number;
  readonly alive: boolean;
  readonly camp: GundamCamp;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heightM: number;
  readonly radiusM: number;
}

/**
 * Pick the hostile unit closest to the player's true 3D Cockpit/Chase aim ray
 * (maximizing angular accuracy inside a generous tactical cone).
 */
export function resolveAimRayFocusTarget(
  originX: number,
  originY: number,
  originZ: number,
  dirX: number,
  dirY: number,
  dirZ: number,
  playerCamp: GundamCamp,
  enemies: readonly AimRayEnemyCandidate[],
  maxRangeM = 520,
  minCosAngle = 0.86, // ~30 deg tactical cone around reticle
): { id: number; x: number; z: number } | null {
  const dLen = Math.hypot(dirX, dirY, dirZ);
  if (dLen < 1e-6) return null;
  const nx = dirX / dLen;
  const ny = dirY / dLen;
  const nz = dirZ / dLen;

  let best: { id: number; x: number; z: number; score: number } | null = null;
  for (let i = 0; i < enemies.length; i += 1) {
    const e = enemies[i]!;
    if (!e.alive || e.camp === playerCamp) continue;
    const vx = e.x - originX;
    const vy = e.y + e.heightM * 0.5 - originY;
    const vz = e.z - originZ;
    const dist = Math.hypot(vx, vy, vz);
    if (dist < 4 || dist > maxRangeM) continue;
    const dot = (vx * nx + vy * ny + vz * nz) / dist;
    if (dot < minCosAngle) continue;
    // Favor targets dead-center in reticle, breaking ties gently by proximity
    const score = (1 - dot) * 600 + dist * 0.12 - e.radiusM * 0.5;
    if (!best || score < best.score) {
      best = { id: e.id, x: e.x, z: e.z, score };
    }
  }
  return best ? { id: best.id, x: best.x, z: best.z } : null;
}

/** Clamp a structure rally point safely inside arena boundaries. */
export function resolveStructureRallyPoint(
  rawX: number,
  rawZ: number,
  halfWidthM: number,
  halfDepthM: number,
  marginM = 12,
): Vec2XZ {
  const maxX = Math.max(10, halfWidthM - marginM);
  const maxZ = Math.max(10, halfDepthM - marginM);
  return {
    x: Math.max(-maxX, Math.min(maxX, rawX)),
    z: Math.max(-maxZ, Math.min(maxZ, rawZ)),
  };
}

/** Return true if a second click/tap happened within the double-tap threshold window. */
export function isDoubleTap(lastMs: number, nowMs: number, windowMs = 340): boolean {
  return lastMs > 0 && nowMs - lastMs >= 0 && nowMs - lastMs <= windowMs;
}

export interface SelectableUnitSummary {
  readonly id: number;
  readonly defId: string;
  readonly camp: GundamCamp;
  readonly alive: boolean;
  readonly x: number;
  readonly z: number;
  readonly unitClass: GundamUnitClass;
  readonly orderKind: string;
}

/** Return IDs of all alive friendly units matching `defId` (for double-click same-type selection). */
export function findSameTypeUnits(
  units: readonly SelectableUnitSummary[],
  camp: GundamCamp,
  defId: string,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const u = units[i]!;
    if (u.alive && u.camp === camp && u.defId === defId) out.push(u.id);
  }
  return out;
}

/** Return IDs of all alive friendly non-worker combat units (`F2` Select All Army). */
export function findArmyUnits(
  units: readonly SelectableUnitSummary[],
  camp: GundamCamp,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const u = units[i]!;
    if (u.alive && u.camp === camp && u.unitClass !== 'worker' && u.unitClass !== 'pilot') {
      out.push(u.id);
    }
  }
  return out;
}

/** Return IDs of alive friendly workers currently sitting idle (`F1` Idle Worker cycle). */
export function findIdleWorkers(
  units: readonly SelectableUnitSummary[],
  camp: GundamCamp,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const u = units[i]!;
    if (u.alive && u.camp === camp && u.unitClass === 'worker' && u.orderKind === 'idle') {
      out.push(u.id);
    }
  }
  return out;
}

/** Compute centroid of the alive units belonging to `ids` for smooth camera centering. */
export function computeGroupCentroid(
  ids: Iterable<number>,
  lookup: (id: number) => { alive: boolean; x: number; z: number } | undefined,
): Vec2XZ | null {
  let sumX = 0;
  let sumZ = 0;
  let count = 0;
  for (const id of ids) {
    const u = lookup(id);
    if (!u || !u.alive) continue;
    sumX += u.x;
    sumZ += u.z;
    count += 1;
  }
  if (count === 0) return null;
  return { x: sumX / count, z: sumZ / count };
}

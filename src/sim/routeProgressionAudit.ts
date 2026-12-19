/**
 * HD-2D Overhaul — Phase 4 Route, Warp & Encounter Progression Audit
 * (`src/sim/routeProgressionAudit.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Mirrors verified Gen-1 10-slot encounter conventions from
 * `/docs/Upgrade-Docs/games/pokemon-red/data/kanto-encounter-tables.json`.
 */

import { COLLISION_LAYERS, type ColliderBox, type TileMapData } from './contracts.ts';

/** Standard Gen-1 step-check denominator (0..255). */
export const ENCOUNTER_STEP_CHECK_MAX = 256;

/** Classic 10-slot weighted table summing to exactly 256. */
export const ENCOUNTER_SLOT_WEIGHTS_256: readonly number[] = [
  51, 51, 39, 25, 25, 25, 13, 13, 11, 3,
];

export interface NormalizedEncounterEntry {
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  /** Probability share (`0..100`). */
  pct: number;
}

export interface EncounterSlot256 {
  slotIndex: number;
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  weightOutOf256: number;
  pct: number;
}

/**
 * Expand a list of encounter entries into a deterministic 10-slot Gen-1 style
 * table whose weights always sum to exactly `256`.
 */
export function normalizeEncounterSlots(
  entries: readonly NormalizedEncounterEntry[],
): EncounterSlot256[] {
  if (entries.length === 0) return [];
  const totalPct = entries.reduce((sum, e) => sum + Math.max(0.01, e.pct), 0);
  const normalized = entries.map((e) => ({
    ...e,
    normShare: Math.max(0.01, e.pct) / totalPct,
  }));

  // Assign each of the 10 canonical slots using cumulative share lookup.
  const slots: EncounterSlot256[] = [];
  let accumWeight = 0;
  for (let s = 0; s < ENCOUNTER_SLOT_WEIGHTS_256.length; s += 1) {
    const weight = ENCOUNTER_SLOT_WEIGHTS_256[s]!;
    const midpoint = (accumWeight + weight * 0.5) / ENCOUNTER_STEP_CHECK_MAX;
    accumWeight += weight;

    let cursor = 0;
    let picked = normalized[normalized.length - 1]!;
    for (let i = 0; i < normalized.length; i += 1) {
      cursor += normalized[i]!.normShare;
      if (midpoint <= cursor) {
        picked = normalized[i]!;
        break;
      }
    }

    slots.push({
      slotIndex: s,
      speciesId: picked.speciesId,
      minLevel: Math.max(1, Math.min(picked.minLevel, picked.maxLevel)),
      maxLevel: Math.max(1, Math.max(picked.minLevel, picked.maxLevel)),
      weightOutOf256: weight,
      pct: Number(((weight / ENCOUNTER_STEP_CHECK_MAX) * 100).toFixed(2)),
    });
  }
  return slots;
}

/** Deterministic wild encounter roll from a 10-slot table using `simRng` floats in `[0, 1)`. */
export function rollWildEncounter(
  slots: readonly EncounterSlot256[],
  rateOutOf256: number,
  rngCheck: number,
  rngSlot: number,
  rngLevel: number,
): { speciesId: string; level: number; slotIndex: number } | null {
  if (slots.length === 0) return null;
  const stepRoll = Math.floor(Math.max(0, Math.min(0.999999, rngCheck)) * ENCOUNTER_STEP_CHECK_MAX);
  if (stepRoll >= Math.max(0, Math.min(ENCOUNTER_STEP_CHECK_MAX, rateOutOf256))) {
    return null;
  }

  let target = Math.floor(Math.max(0, Math.min(0.999999, rngSlot)) * ENCOUNTER_STEP_CHECK_MAX);
  let chosen = slots[slots.length - 1]!;
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i]!;
    if (target < slot.weightOutOf256) {
      chosen = slot;
      break;
    }
    target -= slot.weightOutOf256;
  }

  const span = Math.max(0, chosen.maxLevel - chosen.minLevel);
  const level = chosen.minLevel + Math.floor(Math.max(0, Math.min(0.999999, rngLevel)) * (span + 1));
  return { speciesId: chosen.speciesId, level, slotIndex: chosen.slotIndex };
}

export interface TrainerAuditMeta {
  id: string;
  mapId: string;
  sightRange: number;
  teamMaxLevel: number;
  badgeId?: string;
}

export interface ProgressionAuditIssue {
  severity: 'error' | 'warning';
  code:
    | 'MISSING_TARGET_MAP'
    | 'WARP_OUT_OF_BOUNDS'
    | 'WARP_LANDS_ON_SOLID'
    | 'UNREACHABLE_MAP'
    | 'DUPLICATE_TRAINER_ID'
    | 'TRAINER_SIGHT_OUT_OF_RANGE'
    | 'PACING_REGRESSION';
  mapId: string;
  detail: string;
}

export interface ProgressionAuditReport {
  mapCount: number;
  warpCount: number;
  reachableMapIds: string[];
  unreachableMapIds: string[];
  encounterZoneCount: number;
  trainerCount: number;
  issues: ProgressionAuditIssue[];
  ok: boolean;
}

function isPointInsideSolid(
  colliders: readonly ColliderBox[],
  targetWidth: number,
  targetHeight: number,
  targetTileSize: number,
  x: number,
  z: number,
): boolean {
  const halfW = targetWidth * 0.5 * targetTileSize;
  const halfH = targetHeight * 0.5 * targetTileSize;
  const wx = x * targetTileSize - halfW + targetTileSize * 0.5;
  const wz = z * targetTileSize - halfH + targetTileSize * 0.5;
  for (let i = 0; i < colliders.length; i += 1) {
    const c = colliders[i]!;
    if ((c.layer & COLLISION_LAYERS.WALL_SOLID) === 0) continue;
    if (wx > c.minX && wx < c.maxX && wz > c.minZ && wz < c.maxZ) {
      return true;
    }
  }
  return false;
}

/**
 * Audit a connected set of `TileMapData` maps for warp safety, solid-tile landing
 * traps, BFS reachability, trainer flag uniqueness, and level pacing curves.
 */
export function auditProgressionGraph(
  maps: readonly TileMapData[],
  startMapId: string,
  trainers: readonly TrainerAuditMeta[] = [],
  orderedRouteIds: readonly string[] = [],
): ProgressionAuditReport {
  const byId = new Map<string, TileMapData>();
  for (const m of maps) {
    byId.set(m.id, m);
  }

  const issues: ProgressionAuditIssue[] = [];
  let warpCount = 0;
  let encounterZoneCount = 0;

  for (const m of maps) {
    encounterZoneCount += m.encounters.length;
    for (const w of m.warps) {
      warpCount += 1;
      const target = byId.get(w.targetMapId);
      if (!target) {
        issues.push({
          severity: 'error',
          code: 'MISSING_TARGET_MAP',
          mapId: m.id,
          detail: `Warp ${w.id} targets missing map "${w.targetMapId}"`,
        });
        continue;
      }
      if (
        w.targetX < 0 ||
        w.targetZ < 0 ||
        w.targetX >= target.width ||
        w.targetZ >= target.height
      ) {
        issues.push({
          severity: 'error',
          code: 'WARP_OUT_OF_BOUNDS',
          mapId: m.id,
          detail: `Warp ${w.id} lands out of bounds at (${w.targetX}, ${w.targetZ}) in "${target.id}" (${target.width}x${target.height})`,
        });
        continue;
      }
      if (
        isPointInsideSolid(
          target.colliders,
          target.width,
          target.height,
          target.tileSize,
          w.targetX,
          w.targetZ,
        )
      ) {
        issues.push({
          severity: 'error',
          code: 'WARP_LANDS_ON_SOLID',
          mapId: m.id,
          detail: `Warp ${w.id} lands inside WALL_SOLID at (${w.targetX}, ${w.targetZ}) in "${target.id}"`,
        });
      }
    }
  }

  // BFS reachability from start map across all directed warps.
  const reachable = new Set<string>();
  if (byId.has(startMapId)) {
    const queue: string[] = [startMapId];
    reachable.add(startMapId);
    while (queue.length > 0) {
      const curId = queue.shift()!;
      const cur = byId.get(curId)!;
      for (const w of cur.warps) {
        if (byId.has(w.targetMapId) && !reachable.has(w.targetMapId)) {
          reachable.add(w.targetMapId);
          queue.push(w.targetMapId);
        }
      }
    }
  }

  const unreachableMapIds: string[] = [];
  for (const m of maps) {
    if (!reachable.has(m.id)) {
      unreachableMapIds.push(m.id);
      issues.push({
        severity: 'error',
        code: 'UNREACHABLE_MAP',
        mapId: m.id,
        detail: `Map "${m.id}" is unreachable from start map "${startMapId}"`,
      });
    }
  }

  // Trainer flag uniqueness & sight range check.
  const seenTrainers = new Set<string>();
  for (const t of trainers) {
    if (seenTrainers.has(t.id)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_TRAINER_ID',
        mapId: t.mapId,
        detail: `Duplicate trainer flag ID "${t.id}"`,
      });
    } else {
      seenTrainers.add(t.id);
    }
    if (t.sightRange < 1 || t.sightRange > 8) {
      issues.push({
        severity: 'warning',
        code: 'TRAINER_SIGHT_OUT_OF_RANGE',
        mapId: t.mapId,
        detail: `Trainer "${t.id}" sightRange=${t.sightRange} outside recommended [1..8]`,
      });
    }
  }

  // Route pacing curve check (average wild level should be non-decreasing).
  let prevAvg = -1;
  let prevRoute = '';
  for (const routeId of orderedRouteIds) {
    const map = byId.get(routeId);
    if (!map || map.encounters.length === 0) continue;
    let sum = 0;
    for (const enc of map.encounters) {
      sum += (enc.minLevel + enc.maxLevel) * 0.5;
    }
    const avg = sum / map.encounters.length;
    if (prevAvg >= 0 && avg + 0.01 < prevAvg) {
      issues.push({
        severity: 'warning',
        code: 'PACING_REGRESSION',
        mapId: routeId,
        detail: `Avg wild level (${avg.toFixed(1)}) drops below previous route "${prevRoute}" (${prevAvg.toFixed(1)})`,
      });
    }
    prevAvg = avg;
    prevRoute = routeId;
  }

  const hasError = issues.some((i) => i.severity === 'error');
  return {
    mapCount: maps.length,
    warpCount,
    reachableMapIds: [...reachable],
    unreachableMapIds,
    encounterZoneCount,
    trainerCount: trainers.length,
    issues,
    ok: !hasError,
  };
}

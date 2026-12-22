/**
 * Project G-COMMAND (Mobile Suit Command) — M2a RTS Macro Rules
 * (`src/gundam/gundamRtsMacro.ts`)
 *
 * Pure headless RTS macro rules (ZERO `three`, `react`, or DOM imports):
 * - Faction **Area of Control / Influence** radii from HQs, Relays, and active structures
 * - Free ground placement validation + resource-node snap for Alloy Extractors
 * - Classic 4-branch **Tech Armory** upgrade tiers (`Armor`, `Weapons`, `Thrusters`, `Sensors`)
 * - Unit **Veterancy Ranks** (`Rookie → Regular → Veteran → Ace`)
 * - Cockpit FPS / 3rd-Person **`Hold Q` Radial Order** definitions (`1–4` hotkeys)
 * - Capturable neutral frontline Mobile Suit helper definitions
 */

import { GUNDAM_STRUCTURES } from './gundamCatalog.ts';
import type {
  GundamCamp,
  GundamResourceKind,
  GundamScenarioDef,
  GundamStructureKind,
} from './gundamTypes.ts';

// ── Area of Control / Influence Radii ───────────────────────────────────────

export const STRUCTURE_INFLUENCE_RADIUS_M: Readonly<Record<GundamStructureKind, number>> = {
  command_base: 165,
  ms_factory: 95,
  flight_hangar: 105,
  orbital_shipyard: 115,
  tech_armory: 95,
  defense_turret: 78,
  resource_extractor: 0,
};

export const RELAY_INFLUENCE_RADIUS_M = 115;

export interface InfluenceCircle {
  readonly x: number;
  readonly z: number;
  readonly radiusM: number;
  readonly kind: GundamStructureKind | 'relay';
}

export interface PlacementCheckInput {
  readonly kind: GundamStructureKind;
  readonly camp: GundamCamp;
  readonly x: number;
  readonly z: number;
  readonly halfWidthM: number;
  readonly halfDepthM: number;
  readonly alloy: number;
  readonly fuel: number;
  readonly isWalkable: (x: number, z: number) => boolean;
  readonly existingStructures: ReadonlyArray<{
    readonly x: number;
    readonly z: number;
    readonly kind: GundamStructureKind;
    readonly alive: boolean;
  }>;
  readonly nodes: ReadonlyArray<{
    readonly id: string;
    readonly kind: GundamResourceKind;
    readonly x: number;
    readonly z: number;
    readonly radiusM: number;
    readonly remaining: number;
    readonly claimedByStructureId: number | null;
  }>;
  readonly influenceCircles: readonly InfluenceCircle[];
  readonly enforceInfluence?: boolean;
}

export type PlacementRejectReason =
  | 'ok'
  | 'insufficient_funds'
  | 'out_of_bounds'
  | 'outside_influence'
  | 'blocked_terrain'
  | 'too_close_structure'
  | 'needs_resource_node';

export interface PlacementCheckResult {
  readonly valid: boolean;
  readonly reason: PlacementRejectReason;
  readonly snappedX: number;
  readonly snappedZ: number;
  readonly snappedNodeId: string | null;
}

/** Determine whether `(x, z)` lies within any active faction influence circle. */
export function isPointInsideInfluence(
  x: number,
  z: number,
  circles: readonly InfluenceCircle[],
  paddingM = 0,
): boolean {
  for (let i = 0; i < circles.length; i += 1) {
    const c = circles[i]!;
    if (c.radiusM <= 0) continue;
    const dx = x - c.x;
    const dz = z - c.z;
    const maxR = Math.max(0, c.radiusM - paddingM);
    if (dx * dx + dz * dz <= maxR * maxR) return true;
  }
  return false;
}

/** Pure placement validator supporting free ground snap within Area of Control and Extractor node snapping. */
export function evaluateStructurePlacement(input: PlacementCheckInput): PlacementCheckResult {
  const def = GUNDAM_STRUCTURES[input.kind];
  const snapGridM = 4;
  let sx = Math.round(input.x / snapGridM) * snapGridM;
  let sz = Math.round(input.z / snapGridM) * snapGridM;
  let snappedNodeId: string | null = null;

  if (input.alloy < def.alloyCost || input.fuel < def.fuelCost) {
    return { valid: false, reason: 'insufficient_funds', snappedX: sx, snappedZ: sz, snappedNodeId: null };
  }

  if (def.requiresResourceNode) {
    let bestDistSq = 48 * 48;
    let bestNode: PlacementCheckInput['nodes'][number] | null = null;
    for (let i = 0; i < input.nodes.length; i += 1) {
      const n = input.nodes[i]!;
      if (n.remaining <= 0 || n.claimedByStructureId !== null) continue;
      if (n.kind !== def.requiresResourceNode) continue;
      const dSq = (n.x - input.x) ** 2 + (n.z - input.z) ** 2;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        bestNode = n;
      }
    }
    if (!bestNode) {
      return { valid: false, reason: 'needs_resource_node', snappedX: sx, snappedZ: sz, snappedNodeId: null };
    }
    sx = bestNode.x;
    sz = bestNode.z;
    snappedNodeId = bestNode.id;
    return { valid: true, reason: 'ok', snappedX: sx, snappedZ: sz, snappedNodeId };
  }

  if (Math.abs(sx) + def.radiusM > input.halfWidthM || Math.abs(sz) + def.radiusM > input.halfDepthM) {
    return { valid: false, reason: 'out_of_bounds', snappedX: sx, snappedZ: sz, snappedNodeId: null };
  }

  if (input.enforceInfluence !== false && !isPointInsideInfluence(sx, sz, input.influenceCircles, 0)) {
    return { valid: false, reason: 'outside_influence', snappedX: sx, snappedZ: sz, snappedNodeId: null };
  }

  if (!input.isWalkable(sx, sz)) {
    return { valid: false, reason: 'blocked_terrain', snappedX: sx, snappedZ: sz, snappedNodeId: null };
  }

  for (let i = 0; i < input.existingStructures.length; i += 1) {
    const s = input.existingStructures[i]!;
    if (!s.alive) continue;
    const otherR = GUNDAM_STRUCTURES[s.kind].radiusM;
    const minDist = def.radiusM + otherR + 6;
    const dSq = (sx - s.x) ** 2 + (sz - s.z) ** 2;
    if (dSq < minDist * minDist) {
      return { valid: false, reason: 'too_close_structure', snappedX: sx, snappedZ: sz, snappedNodeId: null };
    }
  }

  return { valid: true, reason: 'ok', snappedX: sx, snappedZ: sz, snappedNodeId: null };
}

// ── Classic 4-Branch Tech Armory Upgrades ───────────────────────────────────

export type GundamTechBranch = 'armor' | 'weapons' | 'thrusters' | 'sensors';

export interface GundamTechUpgradeDef {
  readonly branch: GundamTechBranch;
  readonly label: string;
  readonly shortLabel: string;
  readonly maxLevel: number;
  readonly alloyCosts: readonly number[];
  readonly fuelCosts: readonly number[];
  readonly researchSec: readonly number[];
  readonly bonusSummary: string;
}

export const TECH_UPGRADE_DEFS: Readonly<Record<GundamTechBranch, GundamTechUpgradeDef>> = {
  armor: {
    branch: 'armor',
    label: 'Luna Titanium / Armor Plating',
    shortLabel: 'Armor',
    maxLevel: 3,
    alloyCosts: [100, 180, 280],
    fuelCosts: [40, 80, 140],
    researchSec: [14, 20, 26],
    bonusSummary: '+4 Armor & +10% Max HP / Lv',
  },
  weapons: {
    branch: 'weapons',
    label: 'Beam & Ballistic Calibration',
    shortLabel: 'Weapons',
    maxLevel: 3,
    alloyCosts: [110, 190, 300],
    fuelCosts: [50, 100, 160],
    researchSec: [15, 22, 28],
    bonusSummary: '+12% Weapon Damage / Lv',
  },
  thrusters: {
    branch: 'thrusters',
    label: 'Vernier Thrusters & EN Reactor',
    shortLabel: 'Thrusters',
    maxLevel: 3,
    alloyCosts: [90, 160, 240],
    fuelCosts: [60, 110, 170],
    researchSec: [12, 18, 24],
    bonusSummary: '+10% Speed & Max EN / Lv',
  },
  sensors: {
    branch: 'sensors',
    label: 'Minovsky Optics & Comms Array',
    shortLabel: 'Sensors',
    maxLevel: 2,
    alloyCosts: [100, 185],
    fuelCosts: [70, 130],
    researchSec: [14, 20],
    bonusSummary: '+15% Range & Capture Rate / Lv',
  },
};

export const TECH_BRANCH_ORDER: readonly GundamTechBranch[] = [
  'armor',
  'weapons',
  'thrusters',
  'sensors',
];

export interface CampActiveResearch {
  readonly branch: GundamTechBranch;
  readonly targetLv: number;
  progressSec: number;
  readonly durationSec: number;
}

export interface CampTechState {
  armorLv: number;
  weaponLv: number;
  thrusterLv: number;
  sensorLv: number;
  activeResearch: CampActiveResearch | null;
}

export function createInitialCampTechState(): CampTechState {
  return {
    armorLv: 0,
    weaponLv: 0,
    thrusterLv: 0,
    sensorLv: 0,
    activeResearch: null,
  };
}

export function getTechBranchLevel(tech: Readonly<CampTechState>, branch: GundamTechBranch): number {
  switch (branch) {
    case 'armor':
      return tech.armorLv;
    case 'weapons':
      return tech.weaponLv;
    case 'thrusters':
      return tech.thrusterLv;
    case 'sensors':
      return tech.sensorLv;
  }
}

export function setTechBranchLevel(tech: CampTechState, branch: GundamTechBranch, lv: number): void {
  const maxLv = TECH_UPGRADE_DEFS[branch].maxLevel;
  const clamped = Math.max(0, Math.min(maxLv, Math.floor(lv)));
  switch (branch) {
    case 'armor':
      tech.armorLv = clamped;
      break;
    case 'weapons':
      tech.weaponLv = clamped;
      break;
    case 'thrusters':
      tech.thrusterLv = clamped;
      break;
    case 'sensors':
      tech.sensorLv = clamped;
      break;
  }
}

export interface TechMultipliers {
  readonly armorAdd: number;
  readonly hpMult: number;
  readonly damageMult: number;
  readonly speedMult: number;
  readonly enMult: number;
  readonly rangeMult: number;
  readonly captureMult: number;
}

export function getTechMultipliers(tech: Readonly<CampTechState>): TechMultipliers {
  return {
    armorAdd: tech.armorLv * 4,
    hpMult: 1 + tech.armorLv * 0.1,
    damageMult: 1 + tech.weaponLv * 0.12,
    speedMult: 1 + tech.thrusterLv * 0.1,
    enMult: 1 + tech.thrusterLv * 0.1,
    rangeMult: 1 + tech.sensorLv * 0.15,
    captureMult: 1 + tech.sensorLv * 0.15,
  };
}

// ── Unit Veterancy Ranks ────────────────────────────────────────────────────

export type GundamVeterancyRank = 'rookie' | 'regular' | 'veteran' | 'ace';

export function resolveVeterancyRank(kills: number, captures: number): GundamVeterancyRank {
  const score = kills + captures;
  if (score >= 6) return 'ace';
  if (score >= 3) return 'veteran';
  if (score >= 1) return 'regular';
  return 'rookie';
}

export function getVeterancyBonusMult(rank: GundamVeterancyRank): number {
  switch (rank) {
    case 'ace':
      return 1.22;
    case 'veteran':
      return 1.13;
    case 'regular':
      return 1.06;
    case 'rookie':
      return 1.0;
  }
}

export function getVeterancyLabel(rank: GundamVeterancyRank): string {
  switch (rank) {
    case 'ace':
      return 'ACE';
    case 'veteran':
      return 'VET';
    case 'regular':
      return 'REG';
    case 'rookie':
      return 'RKT';
  }
}

// ── Capturable Neutral Frontline Mobile Suits ───────────────────────────────

export interface GundamCapturableSuit {
  readonly id: string;
  readonly defId: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly captureRadiusM: number;
  /** `0..1` capture fill; resets smoothly if contested or abandoned. */
  captureProgress: number;
  capturingCamp: GundamCamp | null;
  captured: boolean;
}

/** Build neutral capturable Mobile Suit spawns near outer Relays for `worker_hero_skirmish`. */
export function buildCapturableFrontlineSuits(scenario: GundamScenarioDef): GundamCapturableSuit[] {
  const suits: GundamCapturableSuit[] = [];
  const relays = scenario.relays;
  if (relays.length >= 1) {
    const r0 = relays[0]!;
    suits.push({
      id: `${scenario.id}_cap_gm`,
      defId: 'eff_gm',
      label: 'Derelict RGM-79 GM',
      x: r0.x - 24,
      y: r0.y,
      z: r0.z + 18,
      yaw: Math.PI * 0.35,
      captureRadiusM: 28,
      captureProgress: 0,
      capturingCamp: null,
      captured: false,
    });
  }
  if (relays.length >= 2) {
    const r1 = relays[1]!;
    suits.push({
      id: `${scenario.id}_cap_zaku`,
      defId: 'zeon_zaku_ii',
      label: 'Abandoned MS-06F Zaku II',
      x: r1.x + 24,
      y: r1.y,
      z: r1.z - 18,
      yaw: -Math.PI * 0.65,
      captureRadiusM: 28,
      captureProgress: 0,
      capturingCamp: null,
      captured: false,
    });
  }
  return suits;
}

// ── Cockpit Radial Command Wheel (`Hold Q` + `1–4` Hotkeys) ─────────────────

export type GundamRadialOrderId = 'attack_move' | 'hold' | 'rally_hero' | 'focus_aim';

export interface GundamRadialOrderDef {
  readonly id: GundamRadialOrderId;
  readonly hotkey: '1' | '2' | '3' | '4';
  readonly label: string;
  readonly shortLabel: string;
  readonly angleDeg: number; // 0 = top, 90 = right, 180 = bottom, 270 = left
}

export const RADIAL_ORDER_DEFS: readonly GundamRadialOrderDef[] = [
  { id: 'attack_move', hotkey: '1', label: 'Push Forward', shortLabel: 'PUSH', angleDeg: 0 },
  { id: 'rally_hero', hotkey: '2', label: 'Rally on Me', shortLabel: 'RALLY', angleDeg: 90 },
  { id: 'hold', hotkey: '3', label: 'Hold Position', shortLabel: 'HOLD', angleDeg: 180 },
  { id: 'focus_aim', hotkey: '4', label: 'Focus Aim Target', shortLabel: 'FOCUS', angleDeg: 270 },
];

/** Map pointer offset relative to wheel center into one of the 4 radial order slices. */
export function resolveRadialOrderFromOffset(dx: number, dy: number, deadzonePx = 18): GundamRadialOrderId | null {
  if (Math.hypot(dx, dy) < deadzonePx) return null;
  if (Math.abs(dy) >= Math.abs(dx)) {
    return dy < 0 ? 'attack_move' : 'hold';
  }
  return dx >= 0 ? 'rally_hero' : 'focus_aim';
}

// ── Upgraded-Worker Hero Opening Stat Boosts ────────────────────────────────

export const HERO_WORKER_BOOST = {
  hpMult: 1.45,
  shieldMult: 1.25,
  speedMult: 1.2,
  enMult: 1.35,
} as const;

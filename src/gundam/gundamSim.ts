/**
 * Project G-COMMAND (Mobile Suit Command) — Headless Core Simulation (M0.3)
 * (`src/gundam/gundamSim.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Covers:
 * - Heavy 18m / 60-ton Mobile Suit inertia, boost EN, Earth gravity landing lag vs Zero-G drift
 * - Stagger / Shock break (1.45× follow-up damage), directional shield arc + shatter stagger
 * - Beam Rifle EN/heat/overheat lockout, ballistic magazine/reload, shield-bypassing melee lunge
 * - Swept segment-vs-circle projectile hits (reusing `src/sim/spatialHash.ts`) — zero tunneling
 * - Fixed-timestep deterministic accumulation & seeded RNG (reusing `src/sim/simClock.ts`)
 * - SC2-style 2-resource economy (Alloy + Reactor Fuel + Supply), worker harvesting, extractors,
 *   structure placement, production queues, scrap salvage (+35% FPS hero bonus), pilot eject,
 *   and O'Neill Colony Structural Integrity tracking.
 */

import {
  FixedTimestepAccumulator,
  createSimRngStreams,
  type SimRngStreams,
} from '../sim/simClock.ts';
import {
  Int32SpatialHashGrid,
  sweptSegmentCircleT,
} from '../sim/spatialHash.ts';
import {
  GUNDAM_STRUCTURES,
  GUNDAM_THEATERS,
  GUNDAM_UNITS,
  GUNDAM_WEAPONS,
} from './gundamCatalog.ts';
import { GundamNavGrid, type FlowVectorOut } from './gundamNavGrid.ts';
import {
  HERO_WORKER_BOOST,
  RELAY_INFLUENCE_RADIUS_M,
  STRUCTURE_INFLUENCE_RADIUS_M,
  TECH_UPGRADE_DEFS,
  buildCapturableFrontlineSuits,
  createInitialCampTechState,
  getTechBranchLevel,
  getTechMultipliers,
  getVeterancyBonusMult,
  isPointInsideInfluence,
  resolveVeterancyRank,
  setTechBranchLevel,
  type CampTechState,
  type GundamCapturableSuit,
  type GundamTechBranch,
  type GundamVeterancyRank,
  type InfluenceCircle,
} from './gundamRtsMacro.ts';
import type {
  GundamAltitudeBand,
  GundamCamp,
  GundamResourceKind,
  GundamScenarioDef,
  GundamStructureKind,
  GundamTheaterPhysics,
  GundamWeaponDef,
} from './gundamTypes.ts';

export const STAGGER_DURATION_SEC = 1.5;
export const STAGGER_DAMAGE_MULTIPLIER = 1.45;
export const SHIELD_FRONT_COS = Math.cos((65 * Math.PI) / 180); // ±65° frontal arc
export const SHIELD_SHATTER_STAGGER = 45;
export const HEAT_MAX = 100;
export const HEAT_COOL_NORMAL_PER_SEC = 20;
export const HEAT_COOL_OVERHEAT_PER_SEC = 16;
export const HEAT_OVERHEAT_RECOVER = 25;
export const WORKER_HARVEST_AMOUNT = 20;
export const WORKER_HARVEST_TIME_SEC = 2.0;
export const EXTRACTOR_INCOME_PER_SEC = 6.0;
export const SALVAGE_BASE_RATIO = 0.25;
export const SALVAGE_FPS_HERO_BONUS = 1.35;
export const COLONY_STRAY_SHOT_PENALTY = 4;
export const MAX_SIM_EVENTS = 512;
export const TURRET_RANGE_M = 170;
export const TURRET_DAMAGE = 56;
export const TURRET_STAGGER = 18;
export const TURRET_COOLDOWN_SEC = 1.1;
export const RELAY_ALLOY_PER_SEC = 2.5;
export const RELAY_FUEL_PER_SEC = 1.5;

const EX_SIM_SPECS: Readonly<Record<string, { cooldownSec: number; enCost: number }>> = {
  ex_head_vulcans: { cooldownSec: 7, enCost: 12 },
  ex_core_block: { cooldownSec: 14, enCost: 16 },
  ex_beam_saber_twin: { cooldownSec: 12, enCost: 18 },
  ex_char_overdrive: { cooldownSec: 16, enCost: 10 },
  ex_gouf_heat_shock: { cooldownSec: 11, enCost: 16 },
  ex_hyper_bazooka: { cooldownSec: 15, enCost: 22 },
};

export interface GundamWeaponSlotState {
  readonly weaponId: string;
  ammo: number;
  reloadTimer: number;
  cooldownTimer: number;
  heat: number;
  overheated: boolean;
}

export type GundamUnitOrderKind =
  | 'idle'
  | 'move'
  | 'attack_move'
  | 'harvest'
  | 'return_cargo'
  | 'focus_unit';

export interface GundamUnitEntity {
  readonly id: number;
  readonly defId: string;
  readonly camp: GundamCamp;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Facing yaw in radians (`0` = `+Z`, `+PI/2` = `+X`, matching Three.js Y-up). */
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  stagger: number;
  staggerMax: number;
  staggerTimer: number;
  en: number;
  maxEn: number;
  boostActive: boolean;
  grounded: boolean;
  landingLagTimer: number;
  targetBand: GundamAltitudeBand;
  orderKind: GundamUnitOrderKind;
  orderGoalX: number;
  orderGoalZ: number;
  orderTargetUnitId: number | null;
  orderNodeId: string | null;
  carryKind: GundamResourceKind | null;
  carryAmount: number;
  harvestTimer: number;
  possessedByPlayer: boolean;
  readonly weaponSlots: GundamWeaponSlotState[];
  readonly meleeSlot: GundamWeaponSlotState | null;
  isHeroStarter?: boolean;
  kills?: number;
  captures?: number;
  veterancyRank?: GundamVeterancyRank;
  alive: boolean;
}

export interface GundamProductionItem {
  readonly unitId: string;
  progressSec: number;
  readonly buildTimeSec: number;
  readonly supplyReserved: number;
}

export interface GundamStructureEntity {
  readonly id: number;
  readonly kind: GundamStructureKind;
  readonly camp: GundamCamp;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  buildProgressSec: number;
  readonly buildTimeSec: number;
  built: boolean;
  readonly linkedNodeId: string | null;
  rallyX: number;
  rallyZ: number;
  readonly queue: GundamProductionItem[];
  turretCooldown: number;
  alive: boolean;
}

export interface GundamProjectileEntity {
  readonly id: number;
  readonly camp: GundamCamp;
  readonly sourceUnitId: number | null;
  readonly sourceWasPlayer: boolean;
  readonly weaponId: string;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  readonly radiusM: number;
  readonly damage: number;
  readonly stagger: number;
  readonly armorPen: number;
  readonly splashRadiusM: number;
  readonly colorHex: string;
  ttlSec: number;
  alive: boolean;
}

export interface GundamCampEconomy {
  alloy: number;
  fuel: number;
  supplyUsed: number;
  supplyCap: number;
  kills: number;
  losses: number;
  fpsHeroKills: number;
  salvageEarned: number;
}

export interface GundamNodeState {
  readonly id: string;
  readonly kind: GundamResourceKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radiusM: number;
  remaining: number;
  claimedByStructureId: number | null;
}

export interface GundamObstacleState {
  readonly id: string;
  readonly destructible: boolean;
  hp: number;
  readonly maxHp: number;
  alive: boolean;
}

export interface GundamRelayState {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly captureRadiusM: number;
  owner: GundamCamp | null;
  captureProgress: number; // -1 (camp_b) .. +1 (camp_a)
}

export interface GundamPlayerInput {
  /** Strafe left/right in unit-local space (`-1..+1`). */
  moveRight: number;
  /** Forward/back in unit-local space (`-1..+1`). */
  moveForward: number;
  /** Vertical thrust input (`-1..+1`, free in Zero-G or jump/hover on ground). */
  moveUp: number;
  boost: boolean;
  yaw: number;
  pitch: number;
  firePrimary: boolean;
  fireSecondary: boolean;
  fireMelee: boolean;
  weaponSlotIndex: number;
}

export type GundamSimEvent =
  | { kind: 'weapon_fire'; unitId: number; weaponId: string; x: number; y: number; z: number }
  | { kind: 'melee_hit'; attackerId: number; targetId: number; damage: number; staggered: boolean }
  | { kind: 'shield_block'; targetId: number; absorbed: number; remainingShield: number }
  | { kind: 'shield_shatter'; targetId: number }
  | { kind: 'stagger_break'; targetId: number; attackerId: number | null }
  | { kind: 'overheat'; unitId: number; weaponId: string }
  | { kind: 'unit_destroyed'; unitId: number; defId: string; camp: GundamCamp; killerCamp: GundamCamp | null; salvage: number }
  | { kind: 'pilot_eject'; fromUnitId: number; pilotUnitId: number; camp: GundamCamp }
  | { kind: 'colony_damage'; amount: number; remainingIntegrity: number }
  | { kind: 'obstacle_destroyed'; obstacleId: string }
  | { kind: 'structure_complete'; structureId: number; kindType: GundamStructureKind; camp: GundamCamp }
  | { kind: 'unit_trained'; unitId: number; defId: string; camp: GundamCamp }
  | { kind: 'relay_captured'; relayId: string; owner: GundamCamp }
  | {
      kind: 'rival_ace_arrival';
      unitId: number;
      defId: string;
      camp: GundamCamp;
      triggerReason: 'time' | 'momentum';
    }
  | { kind: 'upgrade_complete'; camp: GundamCamp; branch: GundamTechBranch; level: number }
  | { kind: 'suit_captured'; capturableId: string; unitId: number; defId: string; camp: GundamCamp }
  | { kind: 'unit_promoted'; unitId: number; defId: string; rank: GundamVeterancyRank; camp: GundamCamp }
  | {
      kind: 'ex_skill_used';
      unitId: number;
      camp: GundamCamp;
      skillId: string;
      x: number;
      y: number;
      z: number;
      targetsHit: number;
    }
  | {
      kind: 'warship_link_attack';
      camp: GundamCamp;
      x: number;
      y: number;
      z: number;
      radiusM: number;
      targetsHit: number;
      power: number;
    };

/** Pure headless loadout, cartridge & Bridge Crew modifier projection applied to a camp in `GundamSim`. */
export interface GundamLoadoutSimModifiers {
  readonly camp: GundamCamp;
  readonly hpBonusFlat?: number;
  readonly hpMult?: number;
  readonly armorBonusFlat?: number;
  readonly enBonusFlat?: number;
  readonly enMult?: number;
  readonly beamDmgMult?: number;
  readonly boostSpeedMult?: number;
  readonly staggerMult?: number;
  readonly fleetHpMult?: number;
  readonly fleetArmorFlat?: number;
  readonly fleetSpeedMult?: number;
  readonly enRegenMult?: number;
  readonly radarMult?: number;
  readonly heatCoolMult?: number;
  readonly heroEnRegenMult?: number;
  readonly heroHpRegenPerSec?: number;
  readonly salvageMult?: number;
  readonly exCooldownMult?: number;
  readonly warshipLinkPowerMult?: number;
  readonly warshipLinkCooldownMult?: number;
  readonly filledBridgeSeats?: number;
  readonly equippedExSkillIds?: readonly string[];
}

export interface GundamSimConfig {
  /** Deterministic PRNG seed (string or uint32). */
  seed?: number | string;
  /** Fixed simulation step in seconds (`1/60` default). */
  fixedDt?: number;
  /** Spatial hash cell size in meters (`16` default). */
  spatialCellSizeM?: number;
  /** Optional starting winner check override (tests can leave enabled). */
  autoSpawnInitialArmies?: boolean;
  /**
   * Opening roster preset:
   * - `'scenario_default'` (default, keeps M0 scenario tests identical)
   * - `'worker_hero_skirmish'` (HQ + workers + upgraded worker hero + neutral capturable MS)
   */
  openingMode?: 'scenario_default' | 'worker_hero_skirmish';
  /** Optional compiled Hangar Gunpla & Bridge Crew bonuses applied to the player's camp/hero. */
  loadoutModifiers?: GundamLoadoutSimModifiers;
}

function makeWeaponSlot(weaponId: string): GundamWeaponSlotState {
  const def = GUNDAM_WEAPONS[weaponId];
  return {
    weaponId,
    ammo: def ? def.ammoCapacity : 0,
    reloadTimer: 0,
    cooldownTimer: 0,
    heat: 0,
    overheated: false,
  };
}

function computeMitigatedDamage(
  rawDamage: number,
  armor: number,
  armorPen: number,
  isTargetStaggered: boolean,
): number {
  const effArmor = Math.max(0, armor * (1 - Math.min(1, Math.max(0, armorPen))));
  const base = Math.max(1, rawDamage * (100 / (100 + effArmor * 3)));
  return isTargetStaggered ? base * STAGGER_DAMAGE_MULTIPLIER : base;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class GundamSim {
  public readonly scenario: GundamScenarioDef;
  public readonly theater: GundamTheaterPhysics;
  public readonly navGrid: GundamNavGrid;
  public readonly clock: FixedTimestepAccumulator;
  public readonly rng: SimRngStreams;
  public readonly spatialGrid: Int32SpatialHashGrid;

  public readonly units: GundamUnitEntity[] = [];
  public readonly structures: GundamStructureEntity[] = [];
  public readonly projectiles: GundamProjectileEntity[] = [];
  public readonly nodes: GundamNodeState[] = [];
  public readonly obstacles: GundamObstacleState[] = [];
  public readonly relays: GundamRelayState[] = [];
  public readonly capturables: GundamCapturableSuit[] = [];
  public readonly events: GundamSimEvent[] = [];

  public readonly economy: Record<GundamCamp, GundamCampEconomy>;
  public readonly tech: Record<GundamCamp, CampTechState>;
  public readonly openingMode: 'scenario_default' | 'worker_hero_skirmish';
  public readonly loadoutModifiers: GundamLoadoutSimModifiers | null;

  public elapsedSec = 0;
  public tickCount = 0;
  public colonyIntegrity: number;
  public winner: GundamCamp | null = null;
  public readonly exCooldowns: Record<GundamCamp, Record<string, number>> = {
    camp_a: {},
    camp_b: {},
    neutral: {},
  };
  public readonly warshipLinkCooldown: Record<GundamCamp, number> = {
    camp_a: 0,
    camp_b: 0,
    neutral: 0,
  };
  public readonly overdriveTimer: Record<GundamCamp, number> = {
    camp_a: 0,
    camp_b: 0,
    neutral: 0,
  };
  private seenCampA = false;
  private seenCampB = false;

  private nextEntityId = 1;
  private readonly unitXs: Float32Array;
  private readonly unitZs: Float32Array;
  private readonly unitAlive: Uint8Array;
  private readonly unitCapacity = 512;
  private readonly flowOut: FlowVectorOut = { x: 0, z: 0, reachable: false, cost: 0 };
  private readonly queryBuf = new Int32Array(64);
  private readonly unitById = new Map<number, GundamUnitEntity>();
  private readonly playerInputs = new Map<number, GundamPlayerInput>();

  constructor(scenario: GundamScenarioDef, config: GundamSimConfig = {}) {
    this.scenario = scenario;
    this.theater = GUNDAM_THEATERS[scenario.theaterId];
    this.navGrid = new GundamNavGrid(scenario);
    this.clock = new FixedTimestepAccumulator({ fixedDt: config.fixedDt ?? 1 / 60 });
    this.rng = createSimRngStreams(config.seed ?? scenario.id);
    this.spatialGrid = new Int32SpatialHashGrid({
      cellSize: config.spatialCellSizeM ?? 16,
      entityCapacity: this.unitCapacity,
      bucketCount: 1024,
    });
    this.unitXs = new Float32Array(this.unitCapacity);
    this.unitZs = new Float32Array(this.unitCapacity);
    this.unitAlive = new Uint8Array(this.unitCapacity);

    this.colonyIntegrity = scenario.colonyMaxIntegrity;
    this.economy = {
      camp_a: {
        alloy: scenario.campASpawn.startingAlloy,
        fuel: scenario.campASpawn.startingFuel,
        supplyUsed: 0,
        supplyCap: scenario.campASpawn.startingSupplyCap,
        kills: 0,
        losses: 0,
        fpsHeroKills: 0,
        salvageEarned: 0,
      },
      camp_b: {
        alloy: scenario.campBSpawn.startingAlloy,
        fuel: scenario.campBSpawn.startingFuel,
        supplyUsed: 0,
        supplyCap: scenario.campBSpawn.startingSupplyCap,
        kills: 0,
        losses: 0,
        fpsHeroKills: 0,
        salvageEarned: 0,
      },
    };
    this.tech = {
      camp_a: createInitialCampTechState(),
      camp_b: createInitialCampTechState(),
    };
    this.openingMode = config.openingMode ?? 'scenario_default';
    this.loadoutModifiers = config.loadoutModifiers ?? null;

    for (const n of scenario.resourceNodes) {
      this.nodes.push({
        id: n.id,
        kind: n.kind,
        x: n.x,
        y: n.y,
        z: n.z,
        radiusM: n.radiusM,
        remaining: n.amount,
        claimedByStructureId: null,
      });
    }
    for (const o of scenario.obstacles) {
      this.obstacles.push({
        id: o.id,
        destructible: o.destructible,
        hp: o.maxHp,
        maxHp: o.maxHp,
        alive: true,
      });
    }
    for (const r of scenario.relays) {
      this.relays.push({
        id: r.id,
        x: r.x,
        z: r.z,
        captureRadiusM: r.captureRadiusM,
        owner: null,
        captureProgress: 0,
      });
    }

    if (config.autoSpawnInitialArmies !== false) {
      this.spawnInitialArmies();
    }
  }

  /** Normalized scenario progress (`0..1`) driving outer two-layer landmark motion (e.g. Axis drop). */
  public get phaseProgress01(): number {
    if (this.scenario.parTimeSec <= 0) return 0;
    return Math.min(1, Math.max(0, this.elapsedSec / this.scenario.parTimeSec));
  }

  /**
   * Cyclic non-lethal ambient broadside sweep phase for space corridor maps:
   * `calm` (14s) -> `telegraph` (4s) -> `sweep` (3s).
   */
  public get broadsidePhase(): 'calm' | 'telegraph' | 'sweep' {
    const hasCorridor = this.scenario.hazards.some((h) => h.kind === 'solar_ray_corridor');
    if (!hasCorridor) return 'calm';
    const cycle = this.elapsedSec % 21;
    if (cycle < 14) return 'calm';
    if (cycle < 18) return 'telegraph';
    return 'sweep';
  }

  /** Return radar clarity multiplier (`0.42..1.0+`) at world `(x, z)` accounting for Minovsky clouds & Comms Crew. */
  public getRadarMultiplierAt(x: number, z: number): number {
    let mult = 1;
    for (const haz of this.scenario.hazards) {
      if (Math.abs(x - haz.x) <= haz.halfW && Math.abs(z - haz.z) <= haz.halfD) {
        if (haz.radarMultiplier < mult) mult = haz.radarMultiplier;
      }
    }
    const commsBonus = this.loadoutModifiers?.radarMult ?? 1;
    if (commsBonus > 1) {
      mult = Math.min(1.4, mult * commsBonus);
    }
    return mult;
  }

  public drainEvents(): GundamSimEvent[] {
    if (this.events.length === 0) return [];
    const copy = this.events.slice();
    this.events.length = 0;
    return copy;
  }

  private pushEvent(event: GundamSimEvent): void {
    if (this.events.length >= MAX_SIM_EVENTS) {
      this.events.shift();
    }
    this.events.push(event);
  }

  /** External simulation subsystem hook (e.g. Commander AI Rival Ace arrival). */
  public emitEvent(event: GundamSimEvent): void {
    this.pushEvent(event);
  }

  private snapToWalkablePos(x: number, z: number): { x: number; z: number } {
    if (this.navGrid.isWorldWalkable(x, z)) return { x, z };
    const snapped = this.navGrid.findNearestWalkableCell(
      this.navGrid.worldToCx(x),
      this.navGrid.worldToCz(z),
    );
    if (!snapped) return { x, z };
    return {
      x: this.navGrid.cellCenterX(snapped.cx),
      z: this.navGrid.cellCenterZ(snapped.cz),
    };
  }

  private spawnInitialArmies(): void {
    for (const spawn of [this.scenario.campASpawn, this.scenario.campBSpawn]) {
      // Spawn initial Command Base HQ (already built)
      const hqDef = GUNDAM_STRUCTURES.command_base;
      this.structures.push({
        id: this.nextEntityId++,
        kind: 'command_base',
        camp: spawn.camp,
        x: spawn.basePos.x,
        y: spawn.basePos.y,
        z: spawn.basePos.z,
        hp: hqDef.maxHp,
        maxHp: hqDef.maxHp,
        buildProgressSec: hqDef.buildTimeSec,
        buildTimeSec: hqDef.buildTimeSec,
        built: true,
        linkedNodeId: null,
        rallyX: spawn.rallyPos.x,
        rallyZ: spawn.rallyPos.z,
        queue: [],
        turretCooldown: 0,
        alive: true,
      });
      if (spawn.camp === 'camp_a') this.seenCampA = true;
      else this.seenCampB = true;

      const facing = spawn.camp === 'camp_a' ? Math.PI * 0.5 : -Math.PI * 0.5;
      if (this.openingMode === 'worker_hero_skirmish') {
        const workerId = spawn.camp === 'camp_a' ? 'eff_ball' : 'zeon_zaku_i';
        // 2 utility workers + 1 hero-upgraded industrial rig; capture or build to earn true MS!
        for (let i = 0; i < 2; i += 1) {
          this.spawnUnit(
            workerId,
            spawn.camp,
            spawn.basePos.x + (spawn.camp === 'camp_a' ? 28 : -28),
            spawn.basePos.z + (i === 0 ? -24 : 24),
            facing,
          );
        }
        const hero = this.spawnUnit(
          workerId,
          spawn.camp,
          spawn.basePos.x + (spawn.camp === 'camp_a' ? 42 : -42),
          spawn.basePos.z,
          facing,
        );
        hero.isHeroStarter = true;
        hero.maxHp = Math.round(hero.maxHp * HERO_WORKER_BOOST.hpMult);
        hero.maxShieldHp = Math.round(hero.maxShieldHp * HERO_WORKER_BOOST.shieldMult);
        hero.maxEn = Math.round(hero.maxEn * HERO_WORKER_BOOST.enMult);
        const lm = this.loadoutModifiers;
        if (lm && lm.camp === spawn.camp) {
          const hpFlat = lm.hpBonusFlat ?? 0;
          const hpMult = lm.hpMult ?? 1;
          const enFlat = lm.enBonusFlat ?? 0;
          const enMult = lm.enMult ?? 1;
          hero.maxHp = Math.round((hero.maxHp + hpFlat) * hpMult);
          hero.maxEn = Math.round((hero.maxEn + enFlat) * enMult);
        }
        hero.hp = hero.maxHp;
        hero.shieldHp = hero.maxShieldHp;
        hero.en = hero.maxEn;
      } else {
        for (const group of spawn.initialUnits) {
          for (let i = 0; i < group.count; i += 1) {
            const spread = (i - (group.count - 1) * 0.5) * 16;
            this.spawnUnit(
              group.unitId,
              spawn.camp,
              spawn.basePos.x + group.offsetX,
              spawn.basePos.z + group.offsetZ + spread,
              facing,
            );
          }
        }
      }
    }
    if (this.openingMode === 'worker_hero_skirmish') {
      const neutralSuits = buildCapturableFrontlineSuits(this.scenario);
      for (const s of neutralSuits) {
        const snapped = this.snapToWalkablePos(s.x, s.z);
        this.capturables.push({ ...s, x: snapped.x, z: snapped.z });
      }
    }
    this.recomputeSupply();
  }

  public spawnUnit(
    defId: string,
    camp: GundamCamp,
    x: number,
    z: number,
    yaw = 0,
    elevationOverride?: number,
  ): GundamUnitEntity {
    const def = GUNDAM_UNITS[defId];
    if (!def) {
      throw new Error(`Unknown Gundam unit id: ${defId}`);
    }
    const y =
      elevationOverride !== undefined
        ? elevationOverride
        : this.theater.altitudeBands[def.defaultAltitudeBand];
    const entity: GundamUnitEntity = {
      id: this.nextEntityId++,
      defId,
      camp,
      x: Math.max(-this.scenario.halfWidthM + def.radiusM, Math.min(this.scenario.halfWidthM - def.radiusM, x)),
      y: Math.max(this.scenario.minAltitudeM, Math.min(this.scenario.maxAltitudeM, y)),
      z: Math.max(-this.scenario.halfDepthM + def.radiusM, Math.min(this.scenario.halfDepthM - def.radiusM, z)),
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      pitch: 0,
      hp: def.maxHp,
      maxHp: def.maxHp,
      shieldHp: def.shieldHp,
      maxShieldHp: def.shieldHp,
      stagger: 0,
      staggerMax: def.staggerMax,
      staggerTimer: 0,
      en: def.maxEn,
      maxEn: def.maxEn,
      boostActive: false,
      grounded: this.theater.gravityMps2 > 0 && y <= this.scenario.minAltitudeM + 0.05,
      landingLagTimer: 0,
      targetBand: def.defaultAltitudeBand,
      orderKind: 'idle',
      orderGoalX: x,
      orderGoalZ: z,
      orderTargetUnitId: null,
      orderNodeId: null,
      carryKind: null,
      carryAmount: 0,
      harvestTimer: 0,
      possessedByPlayer: false,
      weaponSlots: def.weapons.map(makeWeaponSlot),
      meleeSlot: def.meleeWeaponId ? makeWeaponSlot(def.meleeWeaponId) : null,
      isHeroStarter: false,
      kills: 0,
      captures: 0,
      veterancyRank: 'rookie',
      alive: true,
    };
    const tMult = getTechMultipliers(this.tech[camp]);
    const fleetHp =
      this.loadoutModifiers && this.loadoutModifiers.camp === camp
        ? (this.loadoutModifiers.fleetHpMult ?? 1)
        : 1;
    if (tMult.hpMult > 1 || fleetHp > 1) {
      entity.maxHp = Math.round(entity.maxHp * tMult.hpMult * fleetHp);
      entity.hp = entity.maxHp;
    }
    if (tMult.enMult > 1) {
      entity.maxEn = Math.round(entity.maxEn * tMult.enMult);
      entity.en = entity.maxEn;
    }
    this.units.push(entity);
    this.unitById.set(entity.id, entity);
    if (camp === 'camp_a') this.seenCampA = true;
    else this.seenCampB = true;
    const slotIdx = this.units.length - 1;
    if (slotIdx < this.unitCapacity) {
      this.unitXs[slotIdx] = entity.x;
      this.unitZs[slotIdx] = entity.z;
      this.unitAlive[slotIdx] = 1;
      this.spatialGrid.insert(slotIdx, entity.x, entity.z);
    }
    this.recomputeSupply();
    return entity;
  }

  public getUnitById(id: number): GundamUnitEntity | undefined {
    return this.unitById.get(id);
  }

  public setPlayerInput(unitId: number, input: GundamPlayerInput | null): void {
    const unit = this.unitById.get(unitId);
    if (!unit) return;
    if (!input) {
      unit.possessedByPlayer = false;
      this.playerInputs.delete(unitId);
      return;
    }
    unit.possessedByPlayer = true;
    this.playerInputs.set(unitId, input);
  }

  public issueMoveOrder(unitId: number, goalX: number, goalZ: number, attackMove = false): boolean {
    const u = this.unitById.get(unitId);
    if (!u || !u.alive) return false;
    u.orderKind = attackMove ? 'attack_move' : 'move';
    u.orderGoalX = goalX;
    u.orderGoalZ = goalZ;
    u.orderTargetUnitId = null;
    u.orderNodeId = null;
    return true;
  }

  public issueHarvestOrder(unitId: number, nodeId: string): boolean {
    const u = this.unitById.get(unitId);
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!u || !u.alive || !node || node.remaining <= 0) return false;
    const def = GUNDAM_UNITS[u.defId];
    if (!def || def.unitClass !== 'worker') return false;
    u.orderKind = 'harvest';
    u.orderNodeId = node.id;
    u.orderGoalX = node.x;
    u.orderGoalZ = node.z;
    return true;
  }

  public issueFocusUnitOrder(attackerId: number, targetId: number): boolean {
    const u = this.unitById.get(attackerId);
    const target = this.unitById.get(targetId);
    if (!u || !u.alive || !target || !target.alive || u.camp === target.camp) return false;
    u.orderKind = 'focus_unit';
    u.orderTargetUnitId = target.id;
    return true;
  }

  /** Stop movement cleanly and hold current position (clearing queued goals). */
  public issueHoldOrder(unitId: number): boolean {
    const u = this.unitById.get(unitId);
    if (!u || !u.alive) return false;
    u.orderKind = 'idle';
    u.orderGoalX = u.x;
    u.orderGoalZ = u.z;
    u.orderTargetUnitId = null;
    u.orderNodeId = null;
    u.vx *= 0.2;
    u.vz *= 0.2;
    return true;
  }

  /** Update rally coordinates for a friendly production structure (clamped inside bounds). */
  public setStructureRally(structureId: number, camp: GundamCamp, x: number, z: number): boolean {
    const s = this.structures.find((st) => st.id === structureId && st.alive && st.camp === camp);
    if (!s) return false;
    const maxX = Math.max(10, this.scenario.halfWidthM - 12);
    const maxZ = Math.max(10, this.scenario.halfDepthM - 12);
    s.rallyX = Math.max(-maxX, Math.min(maxX, x));
    s.rallyZ = Math.max(-maxZ, Math.min(maxZ, z));
    return true;
  }

  /** Eject a tiny EVA / Normal Suit pilot from a living non-pilot unit (GBO2 / Titanfall style). */
  public ejectPilot(unitId: number): GundamUnitEntity | null {
    const unit = this.unitById.get(unitId);
    if (!unit || !unit.alive) return null;
    const def = GUNDAM_UNITS[unit.defId];
    if (!def || def.unitClass === 'pilot') return null;

    const pilotDefId = unit.camp === 'camp_a' ? 'eff_pilot' : 'zeon_pilot';
    const wasPossessed = unit.possessedByPlayer;
    if (wasPossessed) {
      this.setPlayerInput(unit.id, null);
    }

    const offsetDist = def.radiusM + 5;
    const rawEjectX = unit.x + Math.sin(unit.yaw + Math.PI * 0.5) * offsetDist;
    const rawEjectZ = unit.z + Math.cos(unit.yaw + Math.PI * 0.5) * offsetDist;
    const safePos = this.snapToWalkablePos(rawEjectX, rawEjectZ);
    const pilot = this.spawnUnit(pilotDefId, unit.camp, safePos.x, safePos.z, unit.yaw, unit.y);

    if (wasPossessed) {
      pilot.possessedByPlayer = true;
    }

    this.pushEvent({
      kind: 'pilot_eject',
      fromUnitId: unit.id,
      pilotUnitId: pilot.id,
      camp: unit.camp,
    });
    return pilot;
  }

  /** Return active Area-of-Control circles owned by `camp` (completed structures + captured Relays). */
  public getCampInfluenceCircles(camp: GundamCamp): InfluenceCircle[] {
    const out: InfluenceCircle[] = [];
    for (let i = 0; i < this.structures.length; i += 1) {
      const s = this.structures[i]!;
      if (!s.alive || !s.built || s.camp !== camp) continue;
      const radiusM = STRUCTURE_INFLUENCE_RADIUS_M[s.kind];
      if (radiusM > 0) out.push({ x: s.x, z: s.z, radiusM, kind: s.kind });
    }
    for (let i = 0; i < this.relays.length; i += 1) {
      const r = this.relays[i]!;
      if (r.owner === camp) {
        out.push({ x: r.x, z: r.z, radiusM: RELAY_INFLUENCE_RADIUS_M, kind: 'relay' });
      }
    }
    return out;
  }

  public isInsideCampInfluence(camp: GundamCamp, x: number, z: number): boolean {
    return isPointInsideInfluence(x, z, this.getCampInfluenceCircles(camp), 0);
  }

  /** Begin researching a classic Tech Armory upgrade tier for `camp`. */
  public startTechResearch(camp: GundamCamp, branch: GundamTechBranch): boolean {
    const tech = this.tech[camp];
    if (tech.activeResearch) return false;
    const hasArmory = this.structures.some(
      (s) => s.alive && s.built && s.camp === camp && s.kind === 'tech_armory',
    );
    if (!hasArmory) return false;
    const def = TECH_UPGRADE_DEFS[branch];
    const currentLv = getTechBranchLevel(tech, branch);
    if (currentLv >= def.maxLevel) return false;
    const alloyCost = def.alloyCosts[currentLv] ?? 9999;
    const fuelCost = def.fuelCosts[currentLv] ?? 9999;
    const econ = this.economy[camp];
    if (econ.alloy < alloyCost || econ.fuel < fuelCost) return false;

    econ.alloy -= alloyCost;
    econ.fuel -= fuelCost;
    tech.activeResearch = {
      branch,
      targetLv: currentLv + 1,
      progressSec: 0,
      durationSec: def.researchSec[currentLv] ?? 18,
    };
    return true;
  }

  /** Place a new RTS structure (checks funds, map bounds, extractor node link, and optional Area of Control). */
  public placeStructure(
    camp: GundamCamp,
    kind: GundamStructureKind,
    x: number,
    z: number,
    nodeId?: string,
    enforceInfluence = false,
  ): GundamStructureEntity | null {
    const def = GUNDAM_STRUCTURES[kind];
    const econ = this.economy[camp];
    if (econ.alloy < def.alloyCost || econ.fuel < def.fuelCost) return null;

    let sx = x;
    let sz = z;
    let linkedNodeId: string | null = null;
    if (def.requiresResourceNode) {
      const node = this.nodes.find((n) => n.id === nodeId && n.remaining > 0 && n.claimedByStructureId === null);
      if (!node) return null;
      sx = node.x;
      sz = node.z;
      linkedNodeId = node.id;
    } else if (
      Math.abs(sx) + def.radiusM > this.scenario.halfWidthM ||
      Math.abs(sz) + def.radiusM > this.scenario.halfDepthM ||
      !this.navGrid.isWorldWalkable(sx, sz) ||
      (enforceInfluence && !this.isInsideCampInfluence(camp, sx, sz))
    ) {
      return null;
    }

    econ.alloy -= def.alloyCost;
    econ.fuel -= def.fuelCost;

    const structure: GundamStructureEntity = {
      id: this.nextEntityId++,
      kind,
      camp,
      x: sx,
      y: 0,
      z: sz,
      hp: Math.round(def.maxHp * 0.2),
      maxHp: def.maxHp,
      buildProgressSec: 0,
      buildTimeSec: def.buildTimeSec,
      built: false,
      linkedNodeId,
      rallyX: sx + (camp === 'camp_a' ? 36 : -36),
      rallyZ: sz,
      queue: [],
      turretCooldown: 0,
      alive: true,
    };
    this.structures.push(structure);
    if (camp === 'camp_a') this.seenCampA = true;
    else this.seenCampB = true;

    if (linkedNodeId) {
      const node = this.nodes.find((n) => n.id === linkedNodeId);
      if (node) node.claimedByStructureId = structure.id;
    }
    return structure;
  }

  /** Queue unit production inside a completed camp structure (enforces cost, tech building & supply cap). */
  public enqueueUnit(camp: GundamCamp, structureId: number, unitId: string): boolean {
    const structure = this.structures.find((s) => s.id === structureId && s.alive && s.built && s.camp === camp);
    const def = GUNDAM_UNITS[unitId];
    if (!structure || !def || def.camp !== camp || def.producedAt !== structure.kind) return false;
    if (structure.queue.length >= 5) return false;

    const econ = this.economy[camp];
    if (econ.alloy < def.cost.alloy || econ.fuel < def.cost.fuel) return false;
    if (econ.supplyUsed + def.cost.supply > econ.supplyCap) return false;

    econ.alloy -= def.cost.alloy;
    econ.fuel -= def.cost.fuel;
    structure.queue.push({
      unitId,
      progressSec: 0,
      buildTimeSec: def.cost.buildTimeSec,
      supplyReserved: def.cost.supply,
    });
    this.recomputeSupply();
    return true;
  }

  private recomputeSupply(): void {
    const usedA = { used: 0, cap: this.scenario.campASpawn.startingSupplyCap };
    const usedB = { used: 0, cap: this.scenario.campBSpawn.startingSupplyCap };

    for (const s of this.structures) {
      if (!s.alive || !s.built) continue;
      const def = GUNDAM_STRUCTURES[s.kind];
      const target = s.camp === 'camp_a' ? usedA : usedB;
      if (s.kind !== 'command_base') {
        target.cap += def.supplyProvided;
      }
      for (const item of s.queue) {
        target.used += item.supplyReserved;
      }
    }
    for (const u of this.units) {
      if (!u.alive) continue;
      const def = GUNDAM_UNITS[u.defId];
      if (!def) continue;
      if (u.camp === 'camp_a') usedA.used += def.cost.supply;
      else usedB.used += def.cost.supply;
    }

    this.economy.camp_a.supplyUsed = usedA.used;
    this.economy.camp_a.supplyCap = usedA.cap;
    this.economy.camp_b.supplyUsed = usedB.used;
    this.economy.camp_b.supplyCap = usedB.cap;
  }

  /** Advance simulation using fixed timestep accumulator (`dt` clamped safely against lag spikes). */
  public advance(rawDt: number): number {
    const steps = this.clock.step(rawDt);
    for (let i = 0; i < steps; i += 1) {
      this.stepFixed(this.clock.fixedDt);
    }
    return steps;
  }

  /** Execute exactly one deterministic fixed tick of `dt` seconds. */
  public stepFixed(dt: number): void {
    if (this.winner !== null) return;
    this.elapsedSec += dt;
    this.tickCount += 1;

    this.rebuildSpatialGrid();
    this.stepActiveSkillTimers(dt);
    this.stepStructures(dt);
    this.stepTechResearch(dt);
    this.stepUnits(dt);
    this.stepProjectiles(dt);
    this.stepRelays(dt);
    this.stepCapturables(dt);
    this.checkWinCondition();
  }

  private stepActiveSkillTimers(dt: number): void {
    const camps: readonly GundamCamp[] = ['camp_a', 'camp_b'];
    for (const c of camps) {
      if (this.warshipLinkCooldown[c] > 0) {
        this.warshipLinkCooldown[c] = Math.max(0, this.warshipLinkCooldown[c] - dt);
      }
      if (this.overdriveTimer[c] > 0) {
        this.overdriveTimer[c] = Math.max(0, this.overdriveTimer[c] - dt);
      }
      const exMap = this.exCooldowns[c];
      for (const skillId of Object.keys(exMap)) {
        const next = Math.max(0, (exMap[skillId] ?? 0) - dt);
        if (next === 0) delete exMap[skillId];
        else exMap[skillId] = next;
      }
    }
  }

  public getWarshipLinkMaxCooldown(camp: GundamCamp): number {
    const lm = this.loadoutModifiers && this.loadoutModifiers.camp === camp ? this.loadoutModifiers : null;
    const seatFactor = Math.max(0.75, 1 - Math.min(6, lm?.filledBridgeSeats ?? 0) * 0.03);
    return Math.max(10, 32 * seatFactor * (lm?.warshipLinkCooldownMult ?? 1));
  }

  public hasWarshipLinkSource(camp: GundamCamp): boolean {
    if (this.structures.some((s) => s.alive && s.built && s.camp === camp && s.kind === 'command_base')) {
      return true;
    }
    return this.units.some(
      (u) => u.alive && u.camp === camp && GUNDAM_UNITS[u.defId]?.unitClass === 'carrier',
    );
  }

  public getActiveSkillHudState(camp: GundamCamp): {
    equippedExIds: string[];
    exCooldowns: Record<string, number>;
    warshipLinkCooldown: number;
    warshipLinkMaxCooldown: number;
    warshipLinkReady: boolean;
    hasCarrierLink: boolean;
    overdriveTimer: number;
  } {
    const lm = this.loadoutModifiers && this.loadoutModifiers.camp === camp ? this.loadoutModifiers : null;
    const equippedExIds = lm?.equippedExSkillIds ? [...lm.equippedExSkillIds] : [];
    const hasCarrierLink = this.hasWarshipLinkSource(camp);
    const cd = this.warshipLinkCooldown[camp];
    return {
      equippedExIds,
      exCooldowns: { ...this.exCooldowns[camp] },
      warshipLinkCooldown: cd,
      warshipLinkMaxCooldown: this.getWarshipLinkMaxCooldown(camp),
      warshipLinkReady: hasCarrierLink && cd <= 0.001,
      hasCarrierLink,
      overdriveTimer: this.overdriveTimer[camp],
    };
  }

  /** Execute an equipped active EX/OP skill for the camp's hero unit. */
  public triggerActiveExSkill(
    camp: GundamCamp,
    skillId: string,
    aimTargetId?: number | null,
  ): { ok: boolean; reason?: string; targetsHit: number } {
    if (this.winner !== null) return { ok: false, reason: 'Match ended', targetsHit: 0 };
    const spec = EX_SIM_SPECS[skillId];
    if (!spec) return { ok: false, reason: 'Unknown EX skill', targetsHit: 0 };

    const lm = this.loadoutModifiers && this.loadoutModifiers.camp === camp ? this.loadoutModifiers : null;
    if (lm?.equippedExSkillIds && !lm.equippedExSkillIds.includes(skillId)) {
      return { ok: false, reason: 'Skill not equipped', targetsHit: 0 };
    }
    const cdLeft = this.exCooldowns[camp][skillId] ?? 0;
    if (cdLeft > 0) return { ok: false, reason: `Cooling (${cdLeft.toFixed(1)}s)`, targetsHit: 0 };

    const hero =
      this.units.find((u) => u.alive && u.camp === camp && u.possessedByPlayer) ??
      this.units.find((u) => u.alive && u.camp === camp && u.isHeroStarter);
    if (!hero) return { ok: false, reason: 'Hero unavailable', targetsHit: 0 };
    if (hero.en < spec.enCost) return { ok: false, reason: `Need ${spec.enCost} EN`, targetsHit: 0 };

    hero.en = Math.max(0, hero.en - spec.enCost);
    const cdMult = lm?.exCooldownMult ?? 1;
    this.exCooldowns[camp][skillId] = Math.max(2, spec.cooldownSec * cdMult);

    const dmgScale = (lm?.beamDmgMult ?? 1) * (this.overdriveTimer[camp] > 0 ? 1.25 : 1);
    const stagScale = lm?.staggerMult ?? 1;
    let targetsHit = 0;

    if (skillId === 'ex_core_block') {
      hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.22);
      hero.shieldHp = Math.min(hero.maxShieldHp, hero.shieldHp + hero.maxShieldHp * 0.4);
      hero.staggerTimer = 0;
      hero.stagger = 0;
      targetsHit = 1;
    } else if (skillId === 'ex_char_overdrive') {
      hero.en = Math.min(hero.maxEn, hero.en + hero.maxEn * 0.55);
      for (const s of hero.weaponSlots) {
        s.heat = 0;
        s.overheated = false;
      }
      if (hero.meleeSlot) {
        hero.meleeSlot.heat = 0;
        hero.meleeSlot.overheated = false;
      }
      this.overdriveTimer[camp] = 6.0;
      targetsHit = 1;
    } else if (skillId === 'ex_head_vulcans') {
      const candidates = this.units
        .filter((u) => u.alive && u.camp !== camp && u.camp !== 'neutral')
        .map((u) => ({ u, d: Math.hypot(u.x - hero.x, u.z - hero.z) }))
        .filter((e) => e.d <= 130)
        .sort((a, b) => a.d - b.d)
        .slice(0, 4);
      for (const { u } of candidates) {
        this.applyDamage(u, 42 * dmgScale, 28 * stagScale, 0.15, hero.id, camp, hero.possessedByPlayer, false);
        targetsHit += 1;
      }
    } else if (skillId === 'ex_beam_saber_twin') {
      hero.vx += Math.sin(hero.yaw) * 40;
      hero.vz += Math.cos(hero.yaw) * 40;
      for (const u of this.units) {
        if (!u.alive || u.camp === camp || u.camp === 'neutral') continue;
        if (Math.hypot(u.x - hero.x, u.z - hero.z) <= 46) {
          this.applyDamage(u, 115 * dmgScale, 55 * stagScale, 0.4, hero.id, camp, hero.possessedByPlayer, true);
          targetsHit += 1;
        }
      }
    } else if (skillId === 'ex_gouf_heat_shock') {
      for (const u of this.units) {
        if (!u.alive || u.camp === camp || u.camp === 'neutral') continue;
        if (Math.hypot(u.x - hero.x, u.z - hero.z) <= 68) {
          this.applyDamage(u, 78 * dmgScale, 65 * stagScale, 0.35, hero.id, camp, hero.possessedByPlayer, true);
          targetsHit += 1;
        }
      }
    } else if (skillId === 'ex_hyper_bazooka') {
      let cx = hero.x + Math.sin(hero.yaw) * 95;
      let cz = hero.z + Math.cos(hero.yaw) * 95;
      const aimU = aimTargetId ? this.unitById.get(aimTargetId) : undefined;
      if (aimU && aimU.alive && aimU.camp !== camp) {
        cx = aimU.x;
        cz = aimU.z;
      } else {
        const nearest = this.findNearestEnemy(hero, 190);
        if (nearest) {
          cx = nearest.x;
          cz = nearest.z;
        }
      }
      for (const u of this.units) {
        if (!u.alive || u.camp === camp || u.camp === 'neutral') continue;
        if (Math.hypot(u.x - cx, u.z - cz) <= 32) {
          this.applyDamage(u, 138 * dmgScale, 48 * stagScale, 0.3, hero.id, camp, hero.possessedByPlayer, true);
          targetsHit += 1;
        }
      }
      for (const st of this.structures) {
        if (!st.alive || st.camp === camp || st.camp === 'neutral') continue;
        if (Math.hypot(st.x - cx, st.z - cz) <= 36) {
          st.hp = Math.max(0, st.hp - Math.round(135 * dmgScale));
          if (st.hp === 0) st.alive = false;
          targetsHit += 1;
        }
      }
    }

    this.pushEvent({
      kind: 'ex_skill_used',
      unitId: hero.id,
      camp,
      skillId,
      x: hero.x,
      y: hero.y + (GUNDAM_UNITS[hero.defId]?.heightM ?? 18) * 0.6,
      z: hero.z,
      targetsHit,
    });
    return { ok: true, targetsHit };
  }

  /** Fire a Bridge-Crew-scaled orbital/broadside Warship Link Attack at `(targetX, targetZ)`. */
  public triggerWarshipLinkAttack(
    camp: GundamCamp,
    targetX?: number,
    targetZ?: number,
  ): { ok: boolean; reason?: string; targetsHit: number; x: number; z: number; power: number } {
    if (this.winner !== null) return { ok: false, reason: 'Match ended', targetsHit: 0, x: 0, z: 0, power: 0 };
    if (!this.hasWarshipLinkSource(camp)) {
      return { ok: false, reason: 'No HQ or Warship alive for Link Attack', targetsHit: 0, x: 0, z: 0, power: 0 };
    }
    if (this.warshipLinkCooldown[camp] > 0) {
      return {
        ok: false,
        reason: `Warship recharging (${Math.ceil(this.warshipLinkCooldown[camp])}s)`,
        targetsHit: 0,
        x: 0,
        z: 0,
        power: 0,
      };
    }

    const hero =
      this.units.find((u) => u.alive && u.camp === camp && u.possessedByPlayer) ??
      this.units.find((u) => u.alive && u.camp === camp && u.isHeroStarter) ??
      this.units.find((u) => u.alive && u.camp === camp);
    let tx = typeof targetX === 'number' && Number.isFinite(targetX) ? targetX : (hero?.x ?? 0);
    let tz = typeof targetZ === 'number' && Number.isFinite(targetZ) ? targetZ : (hero?.z ?? 0);
    if (targetX === undefined && targetZ === undefined && hero) {
      const nearest = this.findNearestEnemy(hero, 320);
      if (nearest) {
        tx = nearest.x;
        tz = nearest.z;
      } else {
        tx = hero.x + Math.sin(hero.yaw) * 110;
        tz = hero.z + Math.cos(hero.yaw) * 110;
      }
    }

    const lm = this.loadoutModifiers && this.loadoutModifiers.camp === camp ? this.loadoutModifiers : null;
    const seats = Math.min(6, Math.max(0, lm?.filledBridgeSeats ?? 0));
    const power = Math.round(240 * (1 + 0.14 * seats) * (lm?.warshipLinkPowerMult ?? 1));
    const radiusM = 46;
    let targetsHit = 0;

    for (const u of this.units) {
      if (!u.alive || u.camp === camp || u.camp === 'neutral') continue;
      if (Math.hypot(u.x - tx, u.z - tz) <= radiusM) {
        this.applyDamage(u, power, 80, 0.55, hero?.id ?? null, camp, Boolean(hero?.possessedByPlayer), true);
        targetsHit += 1;
      }
    }
    for (const st of this.structures) {
      if (!st.alive || st.camp === camp || st.camp === 'neutral') continue;
      if (Math.hypot(st.x - tx, st.z - tz) <= radiusM + 10) {
        st.hp = Math.max(0, st.hp - Math.round(power * 0.85));
        if (st.hp === 0) st.alive = false;
        targetsHit += 1;
      }
    }

    this.warshipLinkCooldown[camp] = this.getWarshipLinkMaxCooldown(camp);
    this.pushEvent({
      kind: 'warship_link_attack',
      camp,
      x: tx,
      y: 0,
      z: tz,
      radiusM,
      targetsHit,
      power,
    });
    return { ok: true, targetsHit, x: tx, z: tz, power };
  }

  private rebuildSpatialGrid(): void {
    // Compact dead units out of active array so long sieges never saturate unitCapacity (512).
    let write = 0;
    for (let i = 0; i < this.units.length; i += 1) {
      const u = this.units[i]!;
      if (u.alive) {
        this.units[write++] = u;
      }
    }
    this.units.length = write;

    const count = Math.min(this.units.length, this.unitCapacity);
    for (let i = 0; i < count; i += 1) {
      const u = this.units[i]!;
      this.unitXs[i] = u.x;
      this.unitZs[i] = u.z;
      this.unitAlive[i] = 1;
    }
    this.spatialGrid.rebuildFromArrays(count, this.unitXs, this.unitZs, this.unitAlive);
  }

  private stepStructures(dt: number): void {
    for (const s of this.structures) {
      if (!s.alive) continue;
      const def = GUNDAM_STRUCTURES[s.kind];

      if (!s.built) {
        s.buildProgressSec += dt;
        s.hp = Math.min(s.maxHp, s.hp + (s.maxHp * 0.8 * dt) / Math.max(0.1, s.buildTimeSec));
        if (s.buildProgressSec >= s.buildTimeSec) {
          s.built = true;
          s.hp = s.maxHp;
          this.recomputeSupply();
          this.pushEvent({ kind: 'structure_complete', structureId: s.id, kindType: s.kind, camp: s.camp });
        }
        continue;
      }

      // Passive Extractor income
      if (s.kind === 'resource_extractor' && s.linkedNodeId) {
        const node = this.nodes.find((n) => n.id === s.linkedNodeId);
        if (node && node.remaining > 0) {
          const harvest = Math.min(node.remaining, EXTRACTOR_INCOME_PER_SEC * dt);
          node.remaining -= harvest;
          if (node.kind === 'alloy') this.economy[s.camp].alloy += harvest;
          else this.economy[s.camp].fuel += harvest;
        }
      }

      // Point-Defense Beam Turret auto-engagement
      if (s.kind === 'defense_turret') {
        if (s.turretCooldown > 0) {
          s.turretCooldown = Math.max(0, s.turretCooldown - dt);
        } else {
          const target = this.findNearestEnemyAt(s.camp, s.x, s.z, TURRET_RANGE_M);
          if (target && this.navGrid.isLineOfSightClearXZ(s.x, s.z, target.x, target.z)) {
            s.turretCooldown = TURRET_COOLDOWN_SEC;
            const tDef = GUNDAM_UNITS[target.defId]!;
            const startY = s.y + def.heightM * 0.8;
            const targetY = target.y + tDef.heightM * 0.5;
            const dx = target.x - s.x;
            const dy = targetY - startY;
            const dz = target.z - s.z;
            const len = Math.max(1, Math.hypot(dx, dy, dz));
            const speed = 260;
            this.projectiles.push({
              id: this.nextEntityId++,
              camp: s.camp,
              sourceUnitId: null,
              sourceWasPlayer: false,
              weaponId: 'defense_beam_turret',
              x: s.x,
              y: startY,
              z: s.z,
              prevX: s.x,
              prevY: startY,
              prevZ: s.z,
              vx: (dx / len) * speed,
              vy: (dy / len) * speed,
              vz: (dz / len) * speed,
              radiusM: 1.0,
              damage: TURRET_DAMAGE,
              stagger: TURRET_STAGGER,
              armorPen: 0.55,
              splashRadiusM: 0,
              colorHex: s.camp === 'camp_a' ? '#6be7ff' : '#ff66aa',
              ttlSec: TURRET_RANGE_M / speed + 0.25,
              alive: true,
            });
            this.pushEvent({ kind: 'weapon_fire', unitId: s.id, weaponId: 'defense_beam_turret', x: s.x, y: startY, z: s.z });
          }
        }
      }

      // Production queue
      if (s.queue.length > 0) {
        const head = s.queue[0]!;
        head.progressSec += dt;
        if (head.progressSec >= head.buildTimeSec) {
          s.queue.shift();
          const facing = s.camp === 'camp_a' ? Math.PI * 0.5 : -Math.PI * 0.5;
          const rawSpawnX = s.x + (s.camp === 'camp_a' ? def.radiusM + 10 : -(def.radiusM + 10));
          const safeSpawn = this.snapToWalkablePos(rawSpawnX, s.z);
          const trained = this.spawnUnit(head.unitId, s.camp, safeSpawn.x, safeSpawn.z, facing);
          this.issueMoveOrder(trained.id, s.rallyX, s.rallyZ, true);
          this.pushEvent({ kind: 'unit_trained', unitId: trained.id, defId: head.unitId, camp: s.camp });
        }
      }
    }
  }

  private stepUnits(dt: number): void {
    const grav = this.theater.gravityMps2;
    const drag = this.theater.linearDrag;

    for (let i = 0; i < this.units.length; i += 1) {
      const u = this.units[i]!;
      if (!u.alive) continue;
      const def = GUNDAM_UNITS[u.defId]!;

      // Cooldowns, reload, heat cooling, stagger decay, EN regen
      if (u.landingLagTimer > 0) u.landingLagTimer = Math.max(0, u.landingLagTimer - dt);
      if (u.staggerTimer > 0) {
        u.staggerTimer = Math.max(0, u.staggerTimer - dt);
        if (u.staggerTimer === 0) u.stagger = 0;
      } else if (u.stagger > 0) {
        u.stagger = Math.max(0, u.stagger - def.staggerDecayPerSec * dt);
      }

      const unitLm = this.loadoutModifiers && this.loadoutModifiers.camp === u.camp ? this.loadoutModifiers : null;
      const heatCoolMult = u.isHeroStarter && unitLm ? (unitLm.heatCoolMult ?? 1) : 1;
      for (const slot of u.weaponSlots) this.tickWeaponSlot(slot, dt, heatCoolMult);
      if (u.meleeSlot) this.tickWeaponSlot(u.meleeSlot, dt, heatCoolMult);
      if (u.isHeroStarter && unitLm && (unitLm.heroHpRegenPerSec ?? 0) > 0 && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + (unitLm.heroHpRegenPerSec ?? 0) * dt);
      }

      // Desired movement vector (from player input OR autonomous AI / flow field)
      let wishX = 0;
      let wishY = 0;
      let wishZ = 0;
      let wantsBoost = false;

      if (u.staggerTimer <= 0 && u.landingLagTimer <= 0) {
        const input = this.playerInputs.get(u.id);
        if (u.possessedByPlayer && input) {
          u.yaw = normalizeAngle(input.yaw);
          u.pitch = Math.max(-1.1, Math.min(1.1, input.pitch));
          const fwdX = Math.sin(u.yaw);
          const fwdZ = Math.cos(u.yaw);
          // Right-handed Y-up: fwd × up = (sinY, 0, cosY) × (0, 1, 0) = (-cosY, 0, sinY)
          const rgtX = -Math.cos(u.yaw);
          const rgtZ = Math.sin(u.yaw);
          wishX = fwdX * input.moveForward + rgtX * input.moveRight;
          wishZ = fwdZ * input.moveForward + rgtZ * input.moveRight;
          wishY = input.moveUp;
          wantsBoost = input.boost;

          // Player weapons
          if (input.firePrimary) {
            const slotIdx = Math.max(0, Math.min(u.weaponSlots.length - 1, input.weaponSlotIndex));
            this.tryFireRanged(u, u.weaponSlots[slotIdx]!);
          }
          if (input.fireSecondary && def.secondaryWeaponId) {
            const sec = u.weaponSlots.find((w) => w.weaponId === def.secondaryWeaponId);
            if (sec) this.tryFireRanged(u, sec);
          }
          if (input.fireMelee && u.meleeSlot) {
            this.tryMeleeAttack(u, u.meleeSlot);
          }
        } else {
          const aiMove = this.stepUnitAi(u, dt);
          wishX = aiMove.x;
          wishZ = aiMove.z;
          const targetY = this.theater.altitudeBands[u.targetBand];
          const dy = targetY - u.y;
          wishY = Math.abs(dy) > 0.5 ? Math.max(-1, Math.min(1, dy * 0.25)) : 0;
        }
      }

      const lenXZ = Math.hypot(wishX, wishZ);
      if (lenXZ > 1) {
        wishX /= lenXZ;
        wishZ /= lenXZ;
      }

      // Boost EN consumption (Maintenance Crew + Capacitor/Thruster Cartridges boost EN regen)
      const lm = this.loadoutModifiers && this.loadoutModifiers.camp === u.camp ? this.loadoutModifiers : null;
      const enRegenMult = (lm?.enRegenMult ?? 1) * (u.isHeroStarter ? (lm?.heroEnRegenMult ?? 1) : 1);
      u.boostActive = wantsBoost && u.en > 4 && (lenXZ > 0.05 || Math.abs(wishY) > 0.05);
      if (u.boostActive) {
        u.en = Math.max(0, u.en - def.boostEnPerSec * dt);
      } else {
        u.en = Math.min(u.maxEn, u.en + def.enRegenPerSec * enRegenMult * dt);
      }

      // Heavy inertia acceleration scaled by mass + theater drag + Tech Thrusters + hero, Crew/Gunpla & Overdrive speed
      const tMult = getTechMultipliers(this.tech[u.camp]);
      const odSpd = u.isHeroStarter && this.overdriveTimer[u.camp] > 0 ? 1.35 : 1.0;
      const heroSpd = u.isHeroStarter ? HERO_WORKER_BOOST.speedMult * (lm?.boostSpeedMult ?? 1) * odSpd : 1.0;
      const fleetSpd = lm?.fleetSpeedMult ?? 1.0;
      const maxSpeed = (u.boostActive ? def.boostSpeedMps : def.moveSpeedMps) * tMult.speedMult * heroSpd * fleetSpd;
      const massFactor = Math.max(0.45, Math.min(1.6, 60 / Math.max(10, def.massTons)));
      const accel = (u.boostActive ? 110 : 72) * (0.65 + 0.35 * massFactor);

      u.vx += wishX * accel * dt;
      u.vz += wishZ * accel * dt;

      if (this.theater.freeVerticalThrust) {
        u.vy += wishY * accel * 0.85 * dt;
      } else {
        if (wishY > 0.1 && u.en > 2) {
          u.vy += (grav + 28 * wishY) * dt;
          u.grounded = false;
        } else {
          u.vy -= grav * dt;
        }
      }

      // Passive drag (Zero-G drifts much further than Earth gravity!)
      const damp = Math.exp(-drag * dt);
      if (lenXZ < 0.05) {
        u.vx *= damp;
        u.vz *= damp;
      } else {
        u.vx *= Math.exp(-drag * 0.35 * dt);
        u.vz *= Math.exp(-drag * 0.35 * dt);
      }
      if (this.theater.freeVerticalThrust) {
        u.vy *= Math.exp(-drag * (Math.abs(wishY) < 0.05 ? 1 : 0.35) * dt);
      }

      // Clamp horizontal velocity smoothly
      const speedXZ = Math.hypot(u.vx, u.vz);
      if (speedXZ > maxSpeed) {
        const scale = maxSpeed / speedXZ;
        u.vx *= scale;
        u.vz *= scale;
      }

      // Integrate position with map bounds + obstacle wall slide
      const nextX = Math.max(
        -this.scenario.halfWidthM + def.radiusM,
        Math.min(this.scenario.halfWidthM - def.radiusM, u.x + u.vx * dt),
      );
      const nextZ = Math.max(
        -this.scenario.halfDepthM + def.radiusM,
        Math.min(this.scenario.halfDepthM - def.radiusM, u.z + u.vz * dt),
      );
      if (this.navGrid.isWorldWalkable(nextX, u.z)) u.x = nextX;
      else u.vx *= -0.15;
      if (this.navGrid.isWorldWalkable(u.x, nextZ)) u.z = nextZ;
      else u.vz *= -0.15;

      const prevVy = u.vy;
      u.y += u.vy * dt;
      if (u.y <= this.scenario.minAltitudeM) {
        if (!u.grounded && grav > 0 && prevVy < -14) {
          u.landingLagTimer = this.theater.landingLagSec;
        }
        u.y = this.scenario.minAltitudeM;
        u.vy = 0;
        u.grounded = true;
      } else if (u.y >= this.scenario.maxAltitudeM) {
        u.y = this.scenario.maxAltitudeM;
        u.vy = 0;
      } else if (grav > 0) {
        u.grounded = false;
      }

      // Light ambient hazard corridor pressure (non-lethal; heroes keep >= 25% HP floor so map flair never wipes out a pilot)
      if (this.navGrid.isHazardAt(u.x, u.z)) {
        const activeSweep = this.broadsidePhase === 'sweep';
        for (const haz of this.scenario.hazards) {
          if (
            haz.dpsWhenActive > 0 &&
            (haz.kind !== 'solar_ray_corridor' || activeSweep) &&
            Math.abs(u.x - haz.x) <= haz.halfW &&
            Math.abs(u.z - haz.z) <= haz.halfD
          ) {
            const safetyFloor = u.maxHp * (u.possessedByPlayer || u.isHeroStarter ? 0.25 : 0.1);
            if (u.hp > safetyFloor) {
              const tick = Math.min(haz.dpsWhenActive * dt, u.hp - safetyFloor);
              if (tick > 0) {
                this.applyDamage(u, tick, 0, 0.25, null, null, false, true);
              }
            }
          }
        }
      }
    }
  }

  private tickWeaponSlot(slot: GundamWeaponSlotState, dt: number, heatCoolMult = 1): void {
    if (slot.cooldownTimer > 0) slot.cooldownTimer = Math.max(0, slot.cooldownTimer - dt);
    if (slot.reloadTimer > 0) {
      slot.reloadTimer = Math.max(0, slot.reloadTimer - dt);
      if (slot.reloadTimer === 0) {
        const def = GUNDAM_WEAPONS[slot.weaponId];
        slot.ammo = def ? def.ammoCapacity : 0;
      }
    }
    if (slot.heat > 0) {
      const rate = (slot.overheated ? HEAT_COOL_OVERHEAT_PER_SEC : HEAT_COOL_NORMAL_PER_SEC) * heatCoolMult;
      slot.heat = Math.max(0, slot.heat - rate * dt);
      if (slot.overheated && slot.heat <= HEAT_OVERHEAT_RECOVER) {
        slot.overheated = false;
      }
    }
  }

  private stepUnitAi(u: GundamUnitEntity, dt: number): { x: number; z: number } {
    const def = GUNDAM_UNITS[u.defId]!;

    // Worker gather/return cycle
    if (u.orderKind === 'harvest' && u.orderNodeId) {
      const node = this.nodes.find((n) => n.id === u.orderNodeId);
      if (!node || node.remaining <= 0) {
        u.orderKind = 'idle';
        return { x: 0, z: 0 };
      }
      const dist = Math.hypot(node.x - u.x, node.z - u.z);
      if (dist <= node.radiusM + def.radiusM + 8) {
        u.harvestTimer += dt;
        if (u.harvestTimer >= WORKER_HARVEST_TIME_SEC) {
          u.harvestTimer = 0;
          const grab = Math.min(WORKER_HARVEST_AMOUNT, node.remaining);
          node.remaining -= grab;
          u.carryKind = node.kind;
          u.carryAmount = grab;
          u.orderKind = 'return_cargo';
        }
        return { x: 0, z: 0 };
      }
      return this.steerToward(u, node.x, node.z);
    }

    if (u.orderKind === 'return_cargo') {
      const hq = this.findNearestBuiltBase(u.camp, u.x, u.z);
      if (!hq) {
        u.orderKind = 'idle';
        return { x: 0, z: 0 };
      }
      const dist = Math.hypot(hq.x - u.x, hq.z - u.z);
      if (dist <= GUNDAM_STRUCTURES[hq.kind].radiusM + def.radiusM + 10) {
        if (u.carryKind === 'alloy') this.economy[u.camp].alloy += u.carryAmount;
        else if (u.carryKind === 'fuel') this.economy[u.camp].fuel += u.carryAmount;
        u.carryAmount = 0;
        u.carryKind = null;
        u.orderKind = u.orderNodeId ? 'harvest' : 'idle';
        return { x: 0, z: 0 };
      }
      return this.steerToward(u, hq.x, hq.z);
    }

    // Combat targeting (affected by Minovsky jamming fog!)
    const radarMul = this.navGrid.getRadarMultiplierAt(u.x, u.z);
    const detectRange = def.visionRangeM * radarMul;
    let target: GundamUnitEntity | null = null;
    if (u.orderKind === 'focus_unit' && u.orderTargetUnitId !== null) {
      const forced = this.unitById.get(u.orderTargetUnitId);
      if (forced && forced.alive && forced.camp !== u.camp) {
        target = forced;
      } else {
        u.orderKind = 'idle';
        u.orderTargetUnitId = null;
      }
    } else if (u.orderKind !== 'move') {
      target = this.findNearestEnemy(u, detectRange);
    }

    if (target) {
      const dx = target.x - u.x;
      const dz = target.z - u.z;
      const dist = Math.hypot(dx, dz);
      u.yaw = Math.atan2(dx, dz);
      u.pitch = Math.atan2(target.y - u.y, Math.max(1, dist));

      const primary = u.weaponSlots[0];
      const primaryDef = primary ? GUNDAM_WEAPONS[primary.weaponId] : undefined;
      if (primary && primaryDef && dist <= primaryDef.rangeM && this.navGrid.isLineOfSightClearXZ(u.x, u.z, target.x, target.z)) {
        this.tryFireRanged(u, primary);
        return { x: 0, z: 0 };
      }
      if (u.meleeSlot && dist <= GUNDAM_WEAPONS[u.meleeSlot.weaponId]!.rangeM) {
        this.tryMeleeAttack(u, u.meleeSlot);
        return { x: 0, z: 0 };
      }
      return this.steerToward(u, target.x, target.z);
    }

    if (u.orderKind === 'move' || u.orderKind === 'attack_move') {
      const dist = Math.hypot(u.orderGoalX - u.x, u.orderGoalZ - u.z);
      if (dist <= 10) {
        u.orderKind = 'idle';
        return { x: 0, z: 0 };
      }
      return this.steerToward(u, u.orderGoalX, u.orderGoalZ);
    }

    return { x: 0, z: 0 };
  }

  private steerToward(u: GundamUnitEntity, goalX: number, goalZ: number): { x: number; z: number } {
    const field = this.navGrid.getOrBakeFlowField(goalX, goalZ);
    if (!field) return { x: 0, z: 0 };
    this.navGrid.sampleFlowVector(field, u.x, u.z, this.flowOut);
    if (!this.flowOut.reachable) return { x: 0, z: 0 };
    if (this.flowOut.x !== 0 || this.flowOut.z !== 0) {
      u.yaw = Math.atan2(this.flowOut.x, this.flowOut.z);
    }
    return { x: this.flowOut.x, z: this.flowOut.z };
  }

  private findNearestBuiltBase(camp: GundamCamp, x: number, z: number): GundamStructureEntity | null {
    let best: GundamStructureEntity | null = null;
    let bestDistSq = Infinity;
    for (const s of this.structures) {
      if (!s.alive || !s.built || s.camp !== camp || s.kind !== 'command_base') continue;
      const dSq = (s.x - x) ** 2 + (s.z - z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = s;
      }
    }
    return best;
  }

  private findNearestEnemy(unit: GundamUnitEntity, maxRadius: number): GundamUnitEntity | null {
    return this.findNearestEnemyAt(unit.camp, unit.x, unit.z, maxRadius);
  }

  private findNearestEnemyAt(
    camp: GundamCamp,
    x: number,
    z: number,
    maxRadius: number,
  ): GundamUnitEntity | null {
    let best: GundamUnitEntity | null = null;
    let bestDistSq = maxRadius * maxRadius;
    const count = this.spatialGrid.queryRadiusInto(
      x,
      z,
      maxRadius,
      this.unitXs,
      this.unitZs,
      this.queryBuf,
    );
    for (let i = 0; i < count; i += 1) {
      const other = this.units[this.queryBuf[i]!]!;
      if (!other || !other.alive || other.camp === camp) continue;
      const dx = other.x - x;
      const dz = other.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = other;
      }
    }
    return best;
  }

  /** Attempt to fire a ranged weapon slot (enforces cooldown, EN, ammo/reload, and heat/overheat). */
  public tryFireRanged(u: GundamUnitEntity, slot: GundamWeaponSlotState): boolean {
    const def = GUNDAM_WEAPONS[slot.weaponId];
    const unitDef = GUNDAM_UNITS[u.defId];
    if (!def || !unitDef || !u.alive || def.archetype === 'melee') return false;
    if (u.staggerTimer > 0 || slot.cooldownTimer > 0 || slot.reloadTimer > 0 || slot.overheated) {
      return false;
    }
    if (u.en < def.enCost) return false;
    if (def.ammoCapacity > 0 && slot.ammo <= 0) {
      slot.reloadTimer = def.reloadSec;
      return false;
    }

    u.en -= def.enCost;
    slot.cooldownTimer = def.cooldownSec;
    if (def.ammoCapacity > 0) {
      slot.ammo -= 1;
      if (slot.ammo === 0) slot.reloadTimer = def.reloadSec;
    }
    slot.heat = Math.min(HEAT_MAX, slot.heat + def.heatCost);
    if (slot.heat >= HEAT_MAX) {
      slot.overheated = true;
      this.pushEvent({ kind: 'overheat', unitId: u.id, weaponId: def.id });
    }

    const cosP = Math.cos(u.pitch);
    const dirX = Math.sin(u.yaw) * cosP;
    const dirY = Math.sin(u.pitch);
    const dirZ = Math.cos(u.yaw) * cosP;
    const muzzleDist = unitDef.radiusM + 1.5;
    const startX = u.x + dirX * muzzleDist;
    const startY = u.y + unitDef.heightM * unitDef.cockpitEyeRatio;
    const startZ = u.z + dirZ * muzzleDist;

      const tMult = getTechMultipliers(this.tech[u.camp]);
      const vetMult = getVeterancyBonusMult(u.veterancyRank ?? 'rookie');
      const heroLm =
        u.isHeroStarter && this.loadoutModifiers && this.loadoutModifiers.camp === u.camp
          ? this.loadoutModifiers
          : null;
      const odDmg = u.isHeroStarter && this.overdriveTimer[u.camp] > 0 ? 1.25 : 1;
      const gunplaDmgMult = (heroLm?.beamDmgMult ?? 1) * odDmg;
      const gunplaStaggerMult = heroLm?.staggerMult ?? 1;
      this.projectiles.push({
      id: this.nextEntityId++,
      camp: u.camp,
      sourceUnitId: u.id,
      sourceWasPlayer: u.possessedByPlayer,
      weaponId: def.id,
      x: startX,
      y: startY,
      z: startZ,
      prevX: startX,
      prevY: startY,
      prevZ: startZ,
      vx: dirX * def.projectileSpeedMps,
      vy: dirY * def.projectileSpeedMps,
      vz: dirZ * def.projectileSpeedMps,
      radiusM: def.projectileRadiusM,
      damage: def.damage * tMult.damageMult * vetMult * gunplaDmgMult,
      stagger: def.stagger * gunplaStaggerMult,
      armorPen: def.armorPen,
      splashRadiusM: def.splashRadiusM,
      colorHex: def.colorHex,
      ttlSec: (def.rangeM * tMult.rangeMult) / Math.max(10, def.projectileSpeedMps) + 0.15,
      alive: true,
    });

    this.pushEvent({ kind: 'weapon_fire', unitId: u.id, weaponId: def.id, x: startX, y: startY, z: startZ });
    return true;
  }

  /** Attempt a close-quarters melee lunge/strike (bypasses directional projectile shields!). */
  public tryMeleeAttack(u: GundamUnitEntity, slot: GundamWeaponSlotState): boolean {
    const def = GUNDAM_WEAPONS[slot.weaponId];
    if (!def || !u.alive || def.archetype !== 'melee') return false;
    if (u.staggerTimer > 0 || slot.cooldownTimer > 0 || slot.overheated || u.en < def.enCost) {
      return false;
    }

    u.en -= def.enCost;
    slot.cooldownTimer = def.cooldownSec;
    slot.heat = Math.min(HEAT_MAX, slot.heat + def.heatCost);
    if (slot.heat >= HEAT_MAX) {
      slot.overheated = true;
      this.pushEvent({ kind: 'overheat', unitId: u.id, weaponId: def.id });
    }

    // Small forward boost-lunge impulse
    u.vx += Math.sin(u.yaw) * 28;
    u.vz += Math.cos(u.yaw) * 28;

    const target = this.findNearestEnemy(u, def.rangeM + 6);
    if (!target) return true;

    const tMult = getTechMultipliers(this.tech[u.camp]);
    const vetMult = getVeterancyBonusMult(u.veterancyRank ?? 'rookie');
    const heroLm =
      u.isHeroStarter && this.loadoutModifiers && this.loadoutModifiers.camp === u.camp
        ? this.loadoutModifiers
        : null;
    const odDmg = u.isHeroStarter && this.overdriveTimer[u.camp] > 0 ? 1.25 : 1;
    const hitDmg = this.applyDamage(
      target,
      def.damage * tMult.damageMult * vetMult * (heroLm?.beamDmgMult ?? 1) * odDmg,
      def.stagger * (heroLm?.staggerMult ?? 1),
      def.armorPen,
      u.id,
      u.camp,
      u.possessedByPlayer,
      true, // melee bypasses directional projectile shields!
    );
    this.pushEvent({
      kind: 'melee_hit',
      attackerId: u.id,
      targetId: target.id,
      damage: hitDmg,
      staggered: target.staggerTimer > 0,
    });
    return true;
  }

  private stepProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.ttlSec -= dt;

      if (
        p.ttlSec <= 0 ||
        Math.abs(p.x) > this.scenario.halfWidthM ||
        Math.abs(p.z) > this.scenario.halfDepthM
      ) {
        p.alive = false;
        continue;
      }

      // Check obstacle impact (with O'Neill colony integrity damage!)
      if (!this.navGrid.isWorldWalkable(p.x, p.z)) {
        this.handleObstacleImpact(p);
        p.alive = false;
        continue;
      }

      // Swept segment-vs-circle hit check against nearby units (zero tunneling at 300+ m/s!)
      const segMinX = Math.min(p.prevX, p.x);
      const segMaxX = Math.max(p.prevX, p.x);
      const segMinZ = Math.min(p.prevZ, p.z);
      const segMaxZ = Math.max(p.prevZ, p.z);
      const midX = (segMinX + segMaxX) * 0.5;
      const midZ = (segMinZ + segMaxZ) * 0.5;
      const sweepRadius = Math.hypot(segMaxX - segMinX, segMaxZ - segMinZ) * 0.5 + 16;

      const count = this.spatialGrid.queryRadiusInto(
        midX,
        midZ,
        sweepRadius,
        this.unitXs,
        this.unitZs,
        this.queryBuf,
      );

      let hitTarget: GundamUnitEntity | null = null;
      let bestT = 2;
      for (let i = 0; i < count; i += 1) {
        const candidate = this.units[this.queryBuf[i]!]!;
        if (!candidate.alive || candidate.camp === p.camp) continue;
        const cDef = GUNDAM_UNITS[candidate.defId]!;
        const t = sweptSegmentCircleT(
          p.prevX,
          p.prevZ,
          p.x,
          p.z,
          candidate.x,
          candidate.z,
          cDef.radiusM + p.radiusM,
        );
        if (t >= 0 && t < bestT) {
          // 3D vertical altitude band check so high-flying units dodge low horizontal fire
          const hitY = p.prevY + (p.y - p.prevY) * t;
          const unitBottom = candidate.y - p.radiusM - 2;
          const unitTop = candidate.y + cDef.heightM + p.radiusM + 2;
          if (hitY < unitBottom || hitY > unitTop) continue;
          bestT = t;
          hitTarget = candidate;
        }
      }

      if (hitTarget) {
        const srcUnit = p.sourceUnitId !== null ? this.unitById.get(p.sourceUnitId) ?? null : null;
        const fromX = srcUnit ? srcUnit.x : p.prevX;
        const fromZ = srcUnit ? srcUnit.z : p.prevZ;
        this.applyDamage(
          hitTarget,
          p.damage,
          p.stagger,
          p.armorPen,
          p.sourceUnitId,
          p.camp,
          p.sourceWasPlayer,
          false,
          fromX,
          fromZ,
        );
        // Optional splash damage
        if (p.splashRadiusM > 0) {
          this.applySplashDamage(p, hitTarget.id);
        }
        p.alive = false;
      } else {
        // Check swept projectile hit against enemy structures so HQs/turrets/factories are destructible
        for (let sIdx = 0; sIdx < this.structures.length; sIdx += 1) {
          const s = this.structures[sIdx]!;
          if (!s.alive || s.camp === p.camp) continue;
          const sDef = GUNDAM_STRUCTURES[s.kind];
          const t = sweptSegmentCircleT(
            p.prevX,
            p.prevZ,
            p.x,
            p.z,
            s.x,
            s.z,
            sDef.radiusM + p.radiusM,
          );
          if (t < 0) continue;
          const hitY = p.prevY + (p.y - p.prevY) * t;
          if (hitY < s.y - p.radiusM - 3 || hitY > s.y + sDef.heightM + p.radiusM + 4) continue;
          s.hp = Math.max(0, s.hp - p.damage);
          if (s.hp <= 0) {
            s.alive = false;
            this.recomputeSupply();
            if (p.camp === 'camp_a' || p.camp === 'camp_b') {
              this.economy[p.camp].salvageEarned += Math.round(sDef.alloyCost * 0.35);
            }
          }
          p.alive = false;
          break;
        }
      }
    }

    // Compact dead projectiles in-place to keep iteration tight
    let write = 0;
    for (let i = 0; i < this.projectiles.length; i += 1) {
      if (this.projectiles[i]!.alive) {
        this.projectiles[write++] = this.projectiles[i]!;
      }
    }
    this.projectiles.length = write;
  }

  private applySplashDamage(p: GundamProjectileEntity, primaryTargetId: number): void {
    const count = this.spatialGrid.queryRadiusInto(
      p.x,
      p.z,
      p.splashRadiusM + 10,
      this.unitXs,
      this.unitZs,
      this.queryBuf,
    );
    for (let i = 0; i < count; i += 1) {
      const other = this.units[this.queryBuf[i]!]!;
      if (!other.alive || other.camp === p.camp || other.id === primaryTargetId) continue;
      const oDef = GUNDAM_UNITS[other.defId]!;
      const dy = p.y - (other.y + oDef.heightM * 0.5);
      const d = Math.hypot(other.x - p.x, dy * 0.7, other.z - p.z);
      if (d <= p.splashRadiusM) {
        const falloff = 1 - (d / p.splashRadiusM) * 0.55;
        this.applyDamage(
          other,
          p.damage * falloff,
          p.stagger * falloff,
          p.armorPen,
          p.sourceUnitId,
          p.camp,
          p.sourceWasPlayer,
          false,
          p.x,
          p.z,
        );
      }
    }
  }

  private handleObstacleImpact(p: GundamProjectileEntity): void {
    if (this.theater.tracksColonyIntegrity) {
      this.colonyIntegrity = Math.max(0, this.colonyIntegrity - COLONY_STRAY_SHOT_PENALTY);
      this.pushEvent({
        kind: 'colony_damage',
        amount: COLONY_STRAY_SHOT_PENALTY,
        remainingIntegrity: this.colonyIntegrity,
      });
    }

    for (let i = 0; i < this.scenario.obstacles.length; i += 1) {
      const obsDef = this.scenario.obstacles[i]!;
      const obsState = this.obstacles[i]!;
      if (!obsDef.destructible || !obsState.alive) continue;
      const halfW = obsDef.shape === 'box' ? obsDef.radiusOrHalfW : obsDef.radiusOrHalfW;
      const halfD = obsDef.shape === 'box' ? obsDef.halfD : obsDef.radiusOrHalfW;
      if (Math.abs(p.x - obsDef.x) <= halfW + 4 && Math.abs(p.z - obsDef.z) <= halfD + 4) {
        obsState.hp = Math.max(0, obsState.hp - p.damage);
        if (obsState.hp === 0) {
          obsState.alive = false;
          this.navGrid.setObstacleActive(obsState.id, false);
          this.pushEvent({ kind: 'obstacle_destroyed', obstacleId: obsState.id });
        }
        break;
      }
    }
  }

  /** Public damage entrypoint honoring directional shields, stagger break, and salvage rewards. */
  public applyDamage(
    target: GundamUnitEntity,
    rawDamage: number,
    rawStagger: number,
    armorPen: number,
    attackerId: number | null,
    attackerCamp: GundamCamp | null,
    attackerWasPlayer: boolean,
    bypassShield = false,
    fromX?: number,
    fromZ?: number,
  ): number {
    if (!target.alive) return 0;
    const tDef = GUNDAM_UNITS[target.defId]!;

    // Directional frontal shield check (melee & flanked shots bypass shield!)
    if (!bypassShield && target.shieldHp > 0 && fromX !== undefined && fromZ !== undefined) {
      const toSrcX = fromX - target.x;
      const toSrcZ = fromZ - target.z;
      const len = Math.hypot(toSrcX, toSrcZ);
      if (len > 0.001) {
        const fwdX = Math.sin(target.yaw);
        const fwdZ = Math.cos(target.yaw);
        const dot = (fwdX * toSrcX + fwdZ * toSrcZ) / len;
        if (dot >= SHIELD_FRONT_COS) {
          const absorbed = Math.min(target.shieldHp, rawDamage);
          target.shieldHp -= absorbed;
          this.pushEvent({
            kind: 'shield_block',
            targetId: target.id,
            absorbed,
            remainingShield: target.shieldHp,
          });
          if (target.shieldHp === 0) {
            this.pushEvent({ kind: 'shield_shatter', targetId: target.id });
            this.addStagger(target, SHIELD_SHATTER_STAGGER, attackerId);
          }
          const overflow = rawDamage - absorbed;
          if (overflow <= 0.1) return 0;
          rawDamage = overflow;
        }
      }
    }

    const tMult = getTechMultipliers(this.tech[target.camp]);
    const lm =
      this.loadoutModifiers && this.loadoutModifiers.camp === target.camp
        ? this.loadoutModifiers
        : null;
    const bonusArmor = (lm?.fleetArmorFlat ?? 0) + (target.isHeroStarter ? (lm?.armorBonusFlat ?? 0) : 0);
    const finalDmg = computeMitigatedDamage(
      rawDamage,
      tDef.armor + tMult.armorAdd + bonusArmor,
      armorPen,
      target.staggerTimer > 0,
    );
    target.hp = Math.max(0, target.hp - finalDmg);
    if (rawStagger > 0) {
      this.addStagger(target, rawStagger, attackerId);
    }

    if (target.hp === 0) {
      target.alive = false;
      this.unitById.delete(target.id);
      this.playerInputs.delete(target.id);
      this.economy[target.camp].losses += 1;

      let salvage = 0;
      if (attackerCamp && attackerCamp !== target.camp) {
        const killerLm =
          this.loadoutModifiers && this.loadoutModifiers.camp === attackerCamp ? this.loadoutModifiers : null;
        const mult = (attackerWasPlayer ? SALVAGE_FPS_HERO_BONUS : 1.0) * (killerLm?.salvageMult ?? 1.0);
        salvage = Math.round(tDef.cost.alloy * SALVAGE_BASE_RATIO * mult);
        const killerEcon = this.economy[attackerCamp];
        killerEcon.alloy += salvage;
        killerEcon.kills += 1;
        killerEcon.salvageEarned += salvage;
        if (attackerWasPlayer) killerEcon.fpsHeroKills += 1;

        if (attackerId !== null) {
          const killer = this.unitById.get(attackerId);
          if (killer && killer.alive) {
            this.awardUnitVeterancy(killer, 1, 0);
          }
        }
      }

      this.recomputeSupply();
      this.pushEvent({
        kind: 'unit_destroyed',
        unitId: target.id,
        defId: target.defId,
        camp: target.camp,
        killerCamp: attackerCamp,
        salvage,
      });
    }

    return finalDmg;
  }

  private addStagger(target: GundamUnitEntity, amount: number, attackerId: number | null): void {
    if (target.staggerTimer > 0) return;
    target.stagger = Math.min(target.staggerMax, target.stagger + amount);
    if (target.stagger >= target.staggerMax) {
      target.staggerTimer = STAGGER_DURATION_SEC;
      this.pushEvent({ kind: 'stagger_break', targetId: target.id, attackerId });
    }
  }

  private stepRelays(dt: number): void {
    for (const r of this.relays) {
      let aCount = 0;
      let bCount = 0;
      const n = this.spatialGrid.queryRadiusInto(
        r.x,
        r.z,
        r.captureRadiusM,
        this.unitXs,
        this.unitZs,
        this.queryBuf,
      );
      for (let i = 0; i < n; i += 1) {
        const u = this.units[this.queryBuf[i]!]!;
        if (!u.alive) continue;
        if (u.camp === 'camp_a') aCount += 1;
        else bCount += 1;
      }
      if (aCount > bCount) {
        r.captureProgress = Math.min(1, r.captureProgress + 0.25 * dt);
        if (r.captureProgress === 1 && r.owner !== 'camp_a') {
          r.owner = 'camp_a';
          this.pushEvent({ kind: 'relay_captured', relayId: r.id, owner: 'camp_a' });
        }
      } else if (bCount > aCount) {
        r.captureProgress = Math.max(-1, r.captureProgress - 0.25 * dt);
        if (r.captureProgress === -1 && r.owner !== 'camp_b') {
          r.owner = 'camp_b';
          this.pushEvent({ kind: 'relay_captured', relayId: r.id, owner: 'camp_b' });
        }
      }
      // Owned relays grant tactical Alloy & Reactor Fuel trickle
      if (r.owner) {
        this.economy[r.owner].alloy += RELAY_ALLOY_PER_SEC * dt;
        this.economy[r.owner].fuel += RELAY_FUEL_PER_SEC * dt;
      }
    }
  }

  private awardUnitVeterancy(unit: GundamUnitEntity, addKills: number, addCaptures: number): void {
    const prevRank = unit.veterancyRank ?? 'rookie';
    unit.kills = (unit.kills ?? 0) + addKills;
    unit.captures = (unit.captures ?? 0) + addCaptures;
    const nextRank = resolveVeterancyRank(unit.kills, unit.captures);
    if (nextRank !== prevRank) {
      unit.veterancyRank = nextRank;
      const ratio = getVeterancyBonusMult(nextRank) / getVeterancyBonusMult(prevRank);
      unit.maxHp = Math.round(unit.maxHp * ratio);
      unit.hp = Math.min(unit.maxHp, Math.round(unit.hp * ratio));
      this.pushEvent({ kind: 'unit_promoted', unitId: unit.id, defId: unit.defId, rank: nextRank, camp: unit.camp });
    }
  }

  private stepTechResearch(dt: number): void {
    for (const camp of ['camp_a', 'camp_b'] as const) {
      const tech = this.tech[camp];
      const active = tech.activeResearch;
      if (!active) continue;
      const hasArmory = this.structures.some(
        (s) => s.alive && s.built && s.camp === camp && s.kind === 'tech_armory',
      );
      if (!hasArmory) continue;
      active.progressSec += dt;
      if (active.progressSec >= active.durationSec) {
        setTechBranchLevel(tech, active.branch, active.targetLv);
        tech.activeResearch = null;
        // Apply newly completed Armor / Thrusters boosts immediately to live camp units!
        const tMult = getTechMultipliers(tech);
        for (let i = 0; i < this.units.length; i += 1) {
          const u = this.units[i]!;
          if (!u.alive || u.camp !== camp) continue;
          const def = GUNDAM_UNITS[u.defId]!;
          const heroHp = u.isHeroStarter ? HERO_WORKER_BOOST.hpMult : 1.0;
          const heroEn = u.isHeroStarter ? HERO_WORKER_BOOST.enMult : 1.0;
          const vetMult = getVeterancyBonusMult(u.veterancyRank ?? 'rookie');
          const nextMaxHp = Math.round(def.maxHp * tMult.hpMult * heroHp * vetMult);
          if (nextMaxHp > u.maxHp) {
            u.hp += nextMaxHp - u.maxHp;
            u.maxHp = nextMaxHp;
          }
          const nextMaxEn = Math.round(def.maxEn * tMult.enMult * heroEn);
          if (nextMaxEn > u.maxEn) {
            u.en += nextMaxEn - u.maxEn;
            u.maxEn = nextMaxEn;
          }
        }
        this.pushEvent({ kind: 'upgrade_complete', camp, branch: active.branch, level: active.targetLv });
      }
    }
  }

  private stepCapturables(dt: number): void {
    for (let sIdx = 0; sIdx < this.capturables.length; sIdx += 1) {
      const cap = this.capturables[sIdx]!;
      if (cap.captured) continue;
      let aCount = 0;
      let bCount = 0;
      let firstCaptorA: GundamUnitEntity | null = null;
      let firstCaptorB: GundamUnitEntity | null = null;
      const n = this.spatialGrid.queryRadiusInto(
        cap.x,
        cap.z,
        cap.captureRadiusM,
        this.unitXs,
        this.unitZs,
        this.queryBuf,
      );
      for (let i = 0; i < n; i += 1) {
        const u = this.units[this.queryBuf[i]!]!;
        if (!u.alive) continue;
        if (u.camp === 'camp_a') {
          aCount += 1;
          if (!firstCaptorA || u.isHeroStarter || u.possessedByPlayer) firstCaptorA = u;
        } else {
          bCount += 1;
          if (!firstCaptorB || u.isHeroStarter || u.possessedByPlayer) firstCaptorB = u;
        }
      }
      if (aCount > 0 && bCount === 0) {
        const rate = 0.28 * getTechMultipliers(this.tech.camp_a).captureMult;
        if (cap.capturingCamp === 'camp_a' || cap.capturingCamp === null) {
          cap.capturingCamp = 'camp_a';
          cap.captureProgress = Math.min(1, cap.captureProgress + rate * dt);
        } else {
          cap.captureProgress = Math.max(0, cap.captureProgress - rate * dt);
          if (cap.captureProgress === 0) cap.capturingCamp = 'camp_a';
        }
        if (cap.captureProgress >= 1) {
          cap.captured = true;
          const unit = this.spawnUnit(cap.defId, 'camp_a', cap.x, cap.z, cap.yaw, cap.y);
          if (firstCaptorA) this.awardUnitVeterancy(firstCaptorA, 0, 1);
          this.pushEvent({ kind: 'suit_captured', capturableId: cap.id, unitId: unit.id, defId: cap.defId, camp: 'camp_a' });
        }
      } else if (bCount > 0 && aCount === 0) {
        const rate = 0.28 * getTechMultipliers(this.tech.camp_b).captureMult;
        if (cap.capturingCamp === 'camp_b' || cap.capturingCamp === null) {
          cap.capturingCamp = 'camp_b';
          cap.captureProgress = Math.min(1, cap.captureProgress + rate * dt);
        } else {
          cap.captureProgress = Math.max(0, cap.captureProgress - rate * dt);
          if (cap.captureProgress === 0) cap.capturingCamp = 'camp_b';
        }
        if (cap.captureProgress >= 1) {
          cap.captured = true;
          const unit = this.spawnUnit(cap.defId, 'camp_b', cap.x, cap.z, cap.yaw, cap.y);
          if (firstCaptorB) this.awardUnitVeterancy(firstCaptorB, 0, 1);
          this.pushEvent({ kind: 'suit_captured', capturableId: cap.id, unitId: unit.id, defId: cap.defId, camp: 'camp_b' });
        }
      }
    }
  }

  private checkWinCondition(): void {
    if (!this.seenCampA || !this.seenCampB) return;
    const aAlive =
      this.structures.some((s) => s.alive && s.camp === 'camp_a') ||
      this.units.some((u) => u.alive && u.camp === 'camp_a');
    const bAlive =
      this.structures.some((s) => s.alive && s.camp === 'camp_b') ||
      this.units.some((u) => u.alive && u.camp === 'camp_b');
    if (aAlive && !bAlive) this.winner = 'camp_a';
    else if (bAlive && !aAlive) this.winner = 'camp_b';
  }
}

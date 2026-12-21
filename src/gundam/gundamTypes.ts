/**
 * Project G-COMMAND (Mobile Suit Command) — Core Domain Types & Contracts
 * (`src/gundam/gundamTypes.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Coordinate Convention (Right-Handed Y-Up, shared with Three.js):
 * - `+X`: East / Starboard
 * - `+Y`: Up / Altitude
 * - `+Z`: South / Aft (Camp A generally spawns West/North-West, Camp B East/South-East)
 * - 1 world unit = 1 tactical meter (lore height stored separately for HUD/compendium).
 */

/** Canonical anime broadcast release-order Gundam timeline IDs. */
export type GundamTimelineId =
  | 'uc' // 1979 — Universal Century
  | 'fc' // 1994 — Future Century (G Gundam)
  | 'ac' // 1995 — After Colony (Gundam Wing)
  | 'aw' // 1996 — After War (Gundam X)
  | 'cc' // 1999 — Correct Century (Turn A Gundam)
  | 'ce' // 2002 — Cosmic Era (Gundam SEED)
  | 'ad' // 2007 — Anno Domini (Gundam 00)
  | 'ag' // 2011 — Advanced Generation (Gundam AGE)
  | 'rc' // 2014 — Regild Century (Reconguista in G)
  | 'pd' // 2015 — Post Disaster (Iron-Blooded Orphans)
  | 'as'; // 2022 — Ad Stella (The Witch from Mercury)

/** Two opposing camps per scenario (StarCraft 2-style clean 2-faction RTS symmetry). */
export type GundamCamp = 'camp_a' | 'camp_b';

/** Camera view states supporting seamless RTS ↔ FPS Cockpit ↔ 3rd-Person switching. */
export type GundamCameraMode = 'rts' | 'fps_cockpit' | 'third_person' | 'bridge';

/** The three playable 3D theater archetypes with distinct physics & visual rules. */
export type GundamTheaterId = 'earth_gravity' | 'zero_g_space' | 'oneill_colony';

/** Soft RTS vertical altitude lanes (FPS piloting still gets free vertical travel). */
export type GundamAltitudeBand = 'low' | 'mid' | 'high';

/** Era-scaled panoramic cockpit HUD aesthetic. */
export type GundamCockpitEra =
  | 'multi_monitor'
  | 'panoramic_linear'
  | 'neural_overlay'
  | 'bridge_console';

/** High-level unit role categories for pooling, AI, and production buildings. */
export type GundamUnitClass =
  | 'pilot'
  | 'worker'
  | 'fighter'
  | 'grunt_ms'
  | 'heavy_ms'
  | 'ace_ms'
  | 'mobile_armor'
  | 'carrier';

/** Core combat weapon archetypes (matched to stamina/EN/stagger mechanics). */
export type GundamWeaponArchetype =
  | 'beam_rifle'
  | 'rapid_ballistic'
  | 'heavy_explosive'
  | 'melee'
  | 'shield'
  | 'remote_funnel'
  | 'mega_cannon';

/** StarCraft 2-adapted 2-resource economy (plus Hangar Berth supply cap). */
export type GundamResourceKind = 'alloy' | 'fuel';

/** Shared 7-building RTS macro template mirrored across both camps. */
export type GundamStructureKind =
  | 'command_base'
  | 'resource_extractor'
  | 'ms_factory'
  | 'flight_hangar'
  | 'orbital_shipyard'
  | 'tech_armory'
  | 'defense_turret';

/** Standardized Gundam Breaker modular socket anchors (shared with future `.glb` assets). */
export type GundamSocketSlot =
  | 'head'
  | 'torso'
  | 'left_arm'
  | 'right_arm'
  | 'legs'
  | 'backpack'
  | 'left_weapon'
  | 'right_weapon'
  | 'shield';

/** Color palette triple used by procedural 3D kitbash materials and HUD accents. */
export interface GundamFactionPalette {
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly visor: string;
}

export interface GundamFactionDef {
  readonly camp: GundamCamp;
  readonly name: string;
  readonly shortCode: string;
  readonly motto: string;
  readonly palette: GundamFactionPalette;
  readonly flagshipName: string;
}

export interface GundamTimelineDef {
  readonly id: GundamTimelineId;
  /** Strictly ascending 1-based anime broadcast release order (1..11). */
  readonly releaseOrder: number;
  /** First TV series broadcast year in Japan. */
  readonly releaseYear: number;
  readonly code: string;
  readonly title: string;
  readonly seriesSubtitle: string;
  readonly defaultCockpitEra: GundamCockpitEra;
  readonly campA: GundamFactionDef;
  readonly campB: GundamFactionDef;
  readonly flagshipSuitsA: readonly string[];
  readonly flagshipSuitsB: readonly string[];
  /** Whether this timeline currently has playable unit/scenario data wired. */
  readonly playableInChapterOne: boolean;
}

export interface GundamTheaterPhysics {
  readonly id: GundamTheaterId;
  readonly label: string;
  /** Downward acceleration in m/s^2 (0 in Zero-G deep space). */
  readonly gravityMps2: number;
  /** Passive velocity damping applied each second when thrusters are idle. */
  readonly linearDrag: number;
  /** Extra thruster landing recovery delay (seconds) after hard drops. */
  readonly landingLagSec: number;
  /** Soft RTS band elevations in world meters (Low / Mid / High). */
  readonly altitudeBands: Readonly<Record<GundamAltitudeBand, number>>;
  /** Baseline radar range in meters (reduced by Minovsky jamming). */
  readonly baseRadarRangeM: number;
  /** True if stray heavy beam shots can damage colony structural integrity. */
  readonly tracksColonyIntegrity: boolean;
  /** Enables 360° vertical thrust without gravity ceiling penalties. */
  readonly freeVerticalThrust: boolean;
}

export interface GundamVec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface GundamVec2 {
  readonly x: number;
  readonly z: number;
}

export interface GundamWeaponDef {
  readonly id: string;
  readonly name: string;
  readonly archetype: GundamWeaponArchetype;
  readonly damage: number;
  /** Stagger / Shock buildup applied per hit (breaks guard at target's staggerMax). */
  readonly stagger: number;
  readonly rangeM: number;
  /** Projectile velocity in m/s (`0` for instant melee / swept lunge). */
  readonly projectileSpeedMps: number;
  readonly projectileRadiusM: number;
  /** Splash radius in meters (`0` for single-target). */
  readonly splashRadiusM: number;
  /** Minimum delay between shots/swings in seconds. */
  readonly cooldownSec: number;
  /** EN cost per shot/activation. */
  readonly enCost: number;
  /** Heat buildup per shot (overheats weapon at 100%). */
  readonly heatCost: number;
  /** Shots per burst/magazine before reload (0 = energy/melee, no mag). */
  readonly ammoCapacity: number;
  readonly reloadSec: number;
  /** Armor penetration factor (`0..1`). */
  readonly armorPen: number;
  /** Visual beam/tracer hex color for 3D VFX. */
  readonly colorHex: string;
}

export interface GundamUnitCost {
  readonly alloy: number;
  readonly fuel: number;
  readonly supply: number;
  readonly buildTimeSec: number;
}

export interface GundamUnitSockets {
  readonly head: string;
  readonly torso: string;
  readonly leftArm: string;
  readonly rightArm: string;
  readonly legs: string;
  readonly backpack: string;
}

export interface GundamUnitDef {
  readonly id: string;
  readonly modelCode: string;
  readonly name: string;
  readonly timelineId: GundamTimelineId;
  readonly camp: GundamCamp;
  readonly unitClass: GundamUnitClass;
  readonly producedAt: GundamStructureKind | 'start_only';
  readonly cockpitEra: GundamCockpitEra;
  /** Official lore height/length in meters (displayed in Hangar/HUD). */
  readonly loreHeightM: number;
  /** Balanced tactical collision radius (XZ plane) in meters. */
  readonly radiusM: number;
  /** Balanced tactical height in meters (for FPS eye offset & raycasts). */
  readonly heightM: number;
  /** Camera eye height as fraction of `heightM` (0..1). */
  readonly cockpitEyeRatio: number;
  readonly massTons: number;
  readonly maxHp: number;
  readonly armor: number;
  /** Breaking threshold for stagger/shock state. */
  readonly staggerMax: number;
  readonly staggerDecayPerSec: number;
  readonly maxEn: number;
  readonly enRegenPerSec: number;
  /** Optional directional shield durability pool (`0` = no shield). */
  readonly shieldHp: number;
  readonly moveSpeedMps: number;
  readonly boostSpeedMps: number;
  readonly boostEnPerSec: number;
  readonly turnRateRadPerSec: number;
  readonly visionRangeM: number;
  readonly defaultAltitudeBand: GundamAltitudeBand;
  readonly cost: GundamUnitCost;
  readonly weapons: readonly string[];
  readonly secondaryWeaponId: string | null;
  readonly meleeWeaponId: string | null;
  readonly canPossess: boolean;
  /** Optional ace/named hero badge multiplier for GET Gauge & score bonuses. */
  readonly isAce: boolean;
  readonly palette: GundamFactionPalette;
  readonly sockets: GundamUnitSockets;
}

export interface GundamStructureDef {
  readonly kind: GundamStructureKind;
  readonly label: string;
  readonly shortLabel: string;
  readonly radiusM: number;
  readonly heightM: number;
  readonly maxHp: number;
  readonly armor: number;
  readonly alloyCost: number;
  readonly fuelCost: number;
  readonly buildTimeSec: number;
  /** Supply granted when built (e.g. Command Base). */
  readonly supplyProvided: number;
  /** True if the structure can be directly occupied in FPS mode (e.g. Turret / Bridge). */
  readonly possessable: boolean;
  /** True if the structure must be snapped onto a matching resource node. */
  readonly requiresResourceNode: GundamResourceKind | null;
}

export type GundamObstacleShape = 'cylinder' | 'box' | 'asteroid';

export interface GundamObstacleDef {
  readonly id: string;
  readonly shape: GundamObstacleShape;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radius for cylinders/asteroids, or half-width (`x`) for boxes. */
  readonly radiusOrHalfW: number;
  /** Half-depth (`z`) for boxes (ignored for cylinders/asteroids). */
  readonly halfD: number;
  readonly heightM: number;
  readonly blocksMovement: boolean;
  readonly blocksLineOfSight: boolean;
  readonly destructible: boolean;
  readonly maxHp: number;
}

export interface GundamResourceNodeDef {
  readonly id: string;
  readonly kind: GundamResourceKind;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radiusM: number;
  readonly amount: number;
  readonly zone: GundamScenarioZone;
}

export interface GundamRelayDef {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly captureRadiusM: number;
  readonly zone: GundamScenarioZone;
}

export type GundamScenarioZone = 'ground' | 'space' | 'colony_interior' | 'colony_exterior';

/** Connects two distinct playable zones (e.g., O'Neill Colony interior ↔ outer space). */
export interface GundamPortalDef {
  readonly id: string;
  readonly label: string;
  readonly fromZone: GundamScenarioZone;
  readonly toZone: GundamScenarioZone;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radiusM: number;
  readonly headingRad: number;
}

export type GundamHazardKind = 'minovsky_fog' | 'solar_ray_corridor' | 'debris_drift';

export interface GundamHazardZoneDef {
  readonly id: string;
  readonly kind: GundamHazardKind;
  readonly label: string;
  readonly x: number;
  readonly z: number;
  readonly halfW: number;
  readonly halfD: number;
  /** Radar multiplier inside this pocket (`0.4` = 60% jamming). */
  readonly radarMultiplier: number;
  /** Optional damage per second when active (e.g. Solar Ray pulse). */
  readonly dpsWhenActive: number;
}

export interface GundamSpawnClusterDef {
  readonly camp: GundamCamp;
  readonly zone: GundamScenarioZone;
  readonly basePos: GundamVec3;
  readonly rallyPos: GundamVec3;
  readonly initialUnits: ReadonlyArray<{
    readonly unitId: string;
    readonly count: number;
    readonly offsetX: number;
    readonly offsetZ: number;
  }>;
  readonly startingAlloy: number;
  readonly startingFuel: number;
  readonly startingSupplyCap: number;
}

export interface GundamScenarioDef {
  readonly id: string;
  readonly timelineId: GundamTimelineId;
  readonly chapterNumber: number;
  readonly title: string;
  readonly subtitle: string;
  readonly theaterId: GundamTheaterId;
  readonly halfWidthM: number;
  readonly halfDepthM: number;
  readonly minAltitudeM: number;
  readonly maxAltitudeM: number;
  /** Flow-field grid resolution in meters per cell (matches spatial hash granularity). */
  readonly navCellSizeM: number;
  readonly parTimeSec: number;
  readonly colonyMaxIntegrity: number;
  /** Optional Rival Ace invasion spawned on momentum or time threshold. */
  readonly rivalAceUnitId: string | null;
  readonly rivalAceTriggerSec: number;
  readonly campASpawn: GundamSpawnClusterDef;
  readonly campBSpawn: GundamSpawnClusterDef;
  readonly resourceNodes: readonly GundamResourceNodeDef[];
  readonly relays: readonly GundamRelayDef[];
  readonly obstacles: readonly GundamObstacleDef[];
  readonly portals: readonly GundamPortalDef[];
  readonly hazards: readonly GundamHazardZoneDef[];
  /** Environmental visual hints read by the 3D renderer (never used by sim math). */
  readonly skyPreset: {
    readonly backdropTop: string;
    readonly backdropBottom: string;
    readonly ambientTint: string;
    readonly keyLightColor: string;
    readonly hasOneillCylinder: boolean;
  };
}

/**
 * HD-2D Overhaul — Phase 0 Pure-Data Contracts (`src/sim/contracts.ts`)
 *
 * STRICT INVARIANT: This module MUST remain 100% pure TypeScript with ZERO
 * imports from `three`, `pixi.js`, `react`, or browser DOM globals so every
 * simulation system and fuzz suite runs cleanly in headless Node.js.
 *
 * Aligned with `/docs/Upgrade-Docs/` Guides 01, 05, 06, 08, and 10.
 */

// ---------------------------------------------------------------------------
// Guide 01 — Map, Layer, Collision & Trigger Contracts (`TileMapData`)
// ---------------------------------------------------------------------------

export type TileMapKind = 'interior' | 'town' | 'route' | 'center' | 'gym' | 'arena' | 'dungeon';

export type MapLayerKind = 'tilelayer' | 'objectgroup';

export type MapObjectCategory =
  | 'collision'
  | 'encounter'
  | 'warp'
  | 'gate'
  | 'wave_anchor'
  | 'atmosphere_zone'
  | 'npc'
  | 'item'
  | 'spawn';

export interface MapProperty {
  name: string;
  value: string | number | boolean;
}

export interface TileMapLayer {
  name: string;
  type: MapLayerKind;
  width?: number;
  height?: number;
  /** Row-major tile IDs (`0` = empty) when `type === 'tilelayer'`. */
  data?: number[];
  /** Object definitions when `type === 'objectgroup'`. */
  objects?: MapObjectDef[];
  properties?: MapProperty[];
}

export interface MapObjectDef {
  id: number;
  name: string;
  category: MapObjectCategory;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: MapProperty[];
}

export interface TilesetMeta {
  firstGid: number;
  name: string;
  tileWidth: number;
  tileHeight: number;
  imageWidth: number;
  imageHeight: number;
  columns: number;
  /** Optional UV inset in texels (default 0.5 to prevent atlas bleeding). */
  halfTexelInset?: number;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Bitmask from `COLLISION_LAYERS` (e.g., `WALL_SOLID` or `ONE_WAY_LEDGE`). */
  layer: number;
  tag: string;
}

export interface WarpDef {
  id: string;
  x: number;
  z: number;
  width: number;
  height: number;
  targetMapId: string;
  targetX: number;
  targetZ: number;
  facing?: 'up' | 'down' | 'left' | 'right';
  oneWay?: boolean;
}

export interface EncounterZoneDef {
  id: string;
  x: number;
  z: number;
  width: number;
  height: number;
  rate: number;
  minLevel: number;
  maxLevel: number;
  poolIds: string[];
  tag?: 'tall_grass' | 'water' | 'cave' | 'event';
}

export interface WaveAnchorDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  weight: number;
  kind: 'perimeter' | 'boss' | 'ambush' | 'portal';
}

export interface AtmosphereZoneDef {
  id: string;
  x: number;
  z: number;
  width: number;
  height: number;
  lightingPresetId: string;
  blendDurationSec: number;
}

export interface TileMapData {
  id: string;
  name: string;
  subtitle?: string;
  kind: TileMapKind;
  width: number;
  height: number;
  tileSize: number;
  /** Elevation per cell (row-major, length = width * height). */
  elevation: number[];
  layers: TileMapLayer[];
  tilesets: TilesetMeta[];
  colliders: ColliderBox[];
  warps: WarpDef[];
  encounters: EncounterZoneDef[];
  waveAnchors: WaveAnchorDef[];
  atmosphereZones: AtmosphereZoneDef[];
  defaultLightingPresetId: string;
  defaultCameraPresetId: CameraPresetId;
  musicHint?: string;
}

// ---------------------------------------------------------------------------
// Guide 08 — Unified Palette, LUT & Time-of-Day Lighting (`PalettePreset`)
// ---------------------------------------------------------------------------

export type TimeOfDayBand = 'morning' | 'day' | 'dusk' | 'night';

export type AccessibilityLutId =
  | 'standard_hd2d'
  | 'warm_nostalgia'
  | 'crisp_daylight'
  | 'high_contrast_night'
  | 'classic_4shade';

export interface SunLightSpec {
  color: string;
  intensity: number;
  azimuthDeg: number;
  elevationDeg: number;
  castShadow: boolean;
}

export interface HemisphereLightSpec {
  skyColor: string;
  groundColor: string;
  intensity: number;
}

export interface FogSpec {
  type: 'FogExp2' | 'Fog';
  color: string;
  density: number;
  near?: number;
  far?: number;
}

export interface PracticalLightSpec {
  lanternColor: string;
  lanternIntensityMultiplier: number;
  emissiveWindowMultiplier: number;
  maxShadowPointLights: number;
  maxPointLights: number;
}

export interface ColorGradingSpec {
  exposure: number;
  contrast: number;
  saturation: number;
  lutTexture?: string;
  lutStrength: number;
  shadowTint: string;
  highlightTint: string;
}

export interface BloomSpec {
  /** Keep >= 1.0 in HDR Three.js passes so only `toneMapped: false` emissives glow. */
  luminanceThreshold: number;
  intensity: number;
}

export interface ReadabilityFloorSpec {
  /** Minimum linear-equivalent sprite ambient floor (>= 0.40 recommended). */
  minSpriteAmbient: number;
  playerRimLightIntensity: number;
}

/**
 * Unified lighting & palette preset driving sun, hemisphere, fog, practicals,
 * color grading, bloom, and sprite legibility floors. Always interpolate RGB
 * colors in **linear** color space (e.g., `THREE.Color.lerp`).
 */
export interface PalettePreset {
  id: string;
  biome: string;
  timeBand: TimeOfDayBand;
  sun: SunLightSpec;
  hemisphere: HemisphereLightSpec;
  fog: FogSpec;
  practicalLights: PracticalLightSpec;
  grading: ColorGradingSpec;
  bloom: BloomSpec;
  readabilityFloor: ReadabilityFloorSpec;
}

export interface BiomeModifier {
  id: string;
  saturationMultiplier: number;
  fogDensityMultiplier: number;
  sunIntensityMultiplier: number;
  ambientLift: number;
  tintHex?: string;
}

export interface StormOverride {
  id: string;
  sunIntensityMultiplier: number;
  fogColor: string;
  fogDensityMultiplier: number;
  windSwayMultiplier: number;
  vignetteStrength: number;
}

// ---------------------------------------------------------------------------
// Guide 05 — Camera Choreography & Transition Contracts (`CameraPreset`)
// ---------------------------------------------------------------------------

export type CameraPresetId =
  | 'explore_town'
  | 'explore_route'
  | 'explore_interior'
  | 'swarm_arena'
  | 'battle_idle'
  | 'battle_closeup';

export type BattleTransitionStyle = 'in_place' | 'curtain_wipe' | 'zoom_slash' | 'iris';

export interface CameraPreset {
  id: CameraPresetId | string;
  pitchDeg: number;
  yawDeg: number;
  fovDeg: number;
  distance: number;
  lookOffset: readonly [number, number, number];
  dofEnabled: boolean;
  /** `0.0` = sharp swarm edges, `1.0` = full diorama tilt-shift miniature. */
  dofBlurScale: number;
  /** `0.0` = none, `0.08` = subtle cinematic letterbox bars top/bottom. */
  letterboxRatio: number;
  /** Critically damped follow stiffness (recommended `8–14`). */
  springStiffness: number;
}

export const CANONICAL_CAMERA_PRESETS: Readonly<Record<CameraPresetId, CameraPreset>> = {
  explore_town: {
    id: 'explore_town',
    pitchDeg: 36,
    yawDeg: 0,
    fovDeg: 32,
    distance: 18,
    lookOffset: [0, 0.8, 0],
    dofEnabled: true,
    dofBlurScale: 0.9,
    letterboxRatio: 0,
    springStiffness: 10,
  },
  explore_route: {
    id: 'explore_route',
    pitchDeg: 38,
    yawDeg: 0,
    fovDeg: 34,
    distance: 20,
    lookOffset: [0, 0.8, 0],
    dofEnabled: true,
    dofBlurScale: 0.75,
    letterboxRatio: 0,
    springStiffness: 11,
  },
  explore_interior: {
    id: 'explore_interior',
    pitchDeg: 42,
    yawDeg: 0,
    fovDeg: 30,
    distance: 15,
    lookOffset: [0, 0.6, 0],
    dofEnabled: true,
    dofBlurScale: 0.5,
    letterboxRatio: 0,
    springStiffness: 12,
  },
  swarm_arena: {
    id: 'swarm_arena',
    pitchDeg: 52,
    yawDeg: 0,
    fovDeg: 38,
    distance: 26,
    lookOffset: [0, 0.2, 0],
    dofEnabled: true,
    /** Relaxed per Guide 05 so perimeter swarm spawns remain crisp silhouettes. */
    dofBlurScale: 0.3,
    letterboxRatio: 0,
    springStiffness: 13,
  },
  battle_idle: {
    id: 'battle_idle',
    pitchDeg: 22,
    yawDeg: -14,
    fovDeg: 30,
    distance: 12,
    lookOffset: [0, 1.0, 0],
    dofEnabled: true,
    dofBlurScale: 0.85,
    letterboxRatio: 0.04,
    springStiffness: 9,
  },
  battle_closeup: {
    id: 'battle_closeup',
    pitchDeg: 18,
    yawDeg: -24,
    fovDeg: 28,
    distance: 8.5,
    lookOffset: [0, 1.1, 0],
    dofEnabled: true,
    dofBlurScale: 1.0,
    letterboxRatio: 0.07,
    springStiffness: 12,
  },
};

export const CANONICAL_TOD_MIN_SPRITE_AMBIENT = 0.4;

// ---------------------------------------------------------------------------
// Guide 06 — Fixed-Timestep Simulation & Zero-GC SoA (`EntitySoA`)
// ---------------------------------------------------------------------------

export const CANONICAL_FIXED_DT = 1 / 60;
export const CANONICAL_MAX_FRAME_DT = 0.1;
export const CANONICAL_MAX_STEPS_PER_FRAME = 5;

export interface SimClockConfig {
  fixedDt: number;
  maxFrameDt: number;
  maxStepsPerFrame: number;
}

export const DEFAULT_SIM_CLOCK_CONFIG: Readonly<SimClockConfig> = {
  fixedDt: CANONICAL_FIXED_DT,
  maxFrameDt: CANONICAL_MAX_FRAME_DT,
  maxStepsPerFrame: CANONICAL_MAX_STEPS_PER_FRAME,
};

/** Dual-mode collision bitmasks (Guide 06 §5). */
export const COLLISION_LAYERS = {
  WALL_SOLID: 1 << 0,
  ONE_WAY_LEDGE: 1 << 1,
  PLAYER: 1 << 2,
  ENEMY: 1 << 3,
  TRIGGER_ZONE: 1 << 4,
  PICKUP: 1 << 5,
} as const;

export type CollisionLayerMask = (typeof COLLISION_LAYERS)[keyof typeof COLLISION_LAYERS];

/**
 * Structure-of-Arrays (SoA) typed buffer layout for zero-GC entity simulation
 * and direct synchronization with Three.js `InstancedMesh` buffers.
 */
export interface EntitySoA {
  readonly capacity: number;
  activeCount: number;
  /** `1` = active slot, `0` = free slot. */
  readonly alive: Uint8Array;
  readonly kind: Uint16Array;
  readonly layerMask: Uint32Array;
  /** Current simulation positions (X, Y, Z). */
  readonly posX: Float32Array;
  readonly posY: Float32Array;
  readonly posZ: Float32Array;
  /** Previous fixed-tick positions for smooth `prev -> curr` render interpolation. */
  readonly prevX: Float32Array;
  readonly prevY: Float32Array;
  readonly prevZ: Float32Array;
  /** Velocity components. */
  readonly velX: Float32Array;
  readonly velY: Float32Array;
  readonly velZ: Float32Array;
  readonly radius: Float32Array;
  readonly hp: Float32Array;
  readonly maxHp: Float32Array;
  readonly flashTimer: Float32Array;
  readonly facingSign: Int8Array;
  /** Intrusive linked-list next index for zero-allocation spatial hash grid. */
  readonly gridNext: Int32Array;
}

/** Allocate a zero-initialized `EntitySoA` buffer set up to `capacity`. */
export function createEntitySoA(capacity: number): EntitySoA {
  const cap = Math.max(1, Math.floor(capacity));
  const gridNext = new Int32Array(cap);
  gridNext.fill(-1);
  return {
    capacity: cap,
    activeCount: 0,
    alive: new Uint8Array(cap),
    kind: new Uint16Array(cap),
    layerMask: new Uint32Array(cap),
    posX: new Float32Array(cap),
    posY: new Float32Array(cap),
    posZ: new Float32Array(cap),
    prevX: new Float32Array(cap),
    prevY: new Float32Array(cap),
    prevZ: new Float32Array(cap),
    velX: new Float32Array(cap),
    velY: new Float32Array(cap),
    velZ: new Float32Array(cap),
    radius: new Float32Array(cap),
    hp: new Float32Array(cap),
    maxHp: new Float32Array(cap),
    flashTimer: new Float32Array(cap),
    facingSign: new Int8Array(cap),
    gridNext,
  };
}

// ---------------------------------------------------------------------------
// Guide 10 — Versioned Save Envelope, Checksums & Migrations (`SaveEnvelope`)
// ---------------------------------------------------------------------------

export interface SaveEnvelope<TData = unknown> {
  /** Monotonic integer schema version (1, 2, 3...). */
  schemaVersion: number;
  /** App semver string (e.g., `"1.0.0"`). */
  appVersion: string;
  /** ISO-8601 UTC timestamp. */
  updatedAtIso: string;
  /** Deterministic hex checksum (FNV-1a 32-bit) over canonical JSON of `payload`. */
  checksum: string;
  /** Optional pre-migration snapshot tag. */
  backupTag?: string;
  payload: TData;
}

export type SaveMigrationFn<TIn = unknown, TOut = unknown> = (oldPayload: TIn) => TOut;

export type SaveValidationStatus =
  | 'ok'
  | 'invalid_structure'
  | 'future_version'
  | 'checksum_mismatch';

export interface SaveValidationResult {
  status: SaveValidationStatus;
  ok: boolean;
  reason?: string;
}

/**
 * Produce canonical JSON with sorted object keys so checksums remain stable
 * regardless of property insertion order.
 */
export function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const pairs: string[] = [];
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i]!;
    const v = record[k];
    if (v === undefined) continue;
    pairs.push(`${JSON.stringify(k)}:${canonicalJsonStringify(v)}`);
  }
  return `{${pairs.join(',')}}`;
}

/**
 * Deterministic 32-bit FNV-1a checksum matching `src/game/seededChallenges.ts`
 * hash conventions, formatted as an 8-char lowercase hex string.
 */
export function computeFnv1aChecksum(payload: unknown): string {
  const input = typeof payload === 'string' ? payload : canonicalJsonStringify(payload);
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function createSaveEnvelope<TData>(
  payload: TData,
  schemaVersion: number,
  appVersion: string,
  nowIso: string = new Date().toISOString(),
  backupTag?: string,
): SaveEnvelope<TData> {
  return {
    schemaVersion,
    appVersion,
    updatedAtIso: nowIso,
    checksum: computeFnv1aChecksum(payload),
    ...(backupTag ? { backupTag } : {}),
    payload,
  };
}

export function validateSaveEnvelope(
  raw: unknown,
  currentSchemaVersion: number,
): SaveValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { status: 'invalid_structure', ok: false, reason: 'Envelope must be an object' };
  }
  const env = raw as Partial<SaveEnvelope>;
  if (
    typeof env.schemaVersion !== 'number' ||
    !Number.isInteger(env.schemaVersion) ||
    env.schemaVersion < 1 ||
    typeof env.appVersion !== 'string' ||
    typeof env.updatedAtIso !== 'string' ||
    typeof env.checksum !== 'string' ||
    !('payload' in env)
  ) {
    return { status: 'invalid_structure', ok: false, reason: 'Missing required envelope fields' };
  }
  if (env.schemaVersion > currentSchemaVersion) {
    return {
      status: 'future_version',
      ok: false,
      reason: `Save schema v${env.schemaVersion} is newer than supported v${currentSchemaVersion}`,
    };
  }
  const expected = computeFnv1aChecksum(env.payload);
  if (env.checksum !== expected) {
    return {
      status: 'checksum_mismatch',
      ok: false,
      reason: `Checksum mismatch (expected ${expected}, got ${env.checksum})`,
    };
  }
  return { status: 'ok', ok: true };
}

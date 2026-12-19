import type { JsonStageSpec } from './stageLoader';
import { ARENA_HEIGHT, ARENA_WIDTH, FLOOR_Y, STAGE_THEMES } from './stages';
import type { StageArchitectureKind, StageLightAnchorKind } from './types';

export interface ForgePlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
}

export interface ForgeHazard {
  id: string;
  x: number;
  y: number;
  w: number;
  interval: number;
  damage: number;
}

export interface ForgeLightAnchor {
  id: string;
  x: number;
  y: number;
  kind: StageLightAnchorKind;
  color: string;
  radius: number;
  intensity: number;
}

export interface ForgeSpawnPoint {
  x: number;
  y: number;
}

export interface ForgeArenaDef {
  id: string;
  name: string;
  architecture: StageArchitectureKind;
  themeIndex: number;
  accentHex: string;
  floorY: number;
  bossId: string;
  minionCount: number;
  musicCatalogId: string;
  platforms: ForgePlatform[];
  hazards: ForgeHazard[];
  lightAnchors: ForgeLightAnchor[];
  playerSpawn: ForgeSpawnPoint;
  bossSpawn: ForgeSpawnPoint;
  updatedAt: number;
}

export const ARENA_FORGE_STORAGE_KEY = 'strikevector_arena_forge_v1';
export const FORGE_SHARE_PREFIX = 'SVAF1:';
export const MAX_SAVED_ARENAS = 24;

export const FORGE_ARCHITECTURES: Array<{
  id: StageArchitectureKind;
  label: string;
  themeIndex: number;
  accentHex: string;
}> = [
  { id: 'dojo', label: 'Ash Ink Dojo', themeIndex: 0, accentHex: '#ef4444' },
  { id: 'foundry', label: 'Dusk Foundry', themeIndex: 1, accentHex: '#f59e0b' },
  { id: 'spire', label: 'Storm Spire', themeIndex: 2, accentHex: '#38bdf8' },
  { id: 'citadel', label: 'Crimson Citadel', themeIndex: 3, accentHex: '#f43f5e' },
  { id: 'sanctum', label: 'Void Sanctum', themeIndex: 4, accentHex: '#10b981' },
  { id: 'souls', label: 'Abyssal Crypt', themeIndex: 1, accentHex: '#d97706' },
  { id: 'cyberpunk', label: 'Night City', themeIndex: 3, accentHex: '#22d3ee' },
  { id: 'matrix', label: 'Construct Grid', themeIndex: 4, accentHex: '#22c55e' },
  { id: 'dragon_ball', label: 'Tournament Ring', themeIndex: 2, accentHex: '#facc15' },
  { id: 'south_park', label: 'Paper Town', themeIndex: 0, accentHex: '#60a5fa' },
  { id: 'arena', label: 'Grand Colosseum', themeIndex: 0, accentHex: '#fb7185' },
];

export const FORGE_LIGHT_KINDS: Array<{
  id: StageLightAnchorKind;
  label: string;
  defaultColor: string;
  defaultRadius: number;
}> = [
  { id: 'brazier', label: 'Brazier', defaultColor: '#f97316', defaultRadius: 88 },
  { id: 'lantern', label: 'Lantern', defaultColor: '#fbbf24', defaultRadius: 72 },
  { id: 'neon_sign', label: 'Neon Sign', defaultColor: '#22d3ee', defaultRadius: 96 },
  { id: 'coil', label: 'Tesla Coil', defaultColor: '#a855f7', defaultRadius: 84 },
  { id: 'ember_vent', label: 'Ember Vent', defaultColor: '#ef4444', defaultRadius: 76 },
  { id: 'sky_flare', label: 'Sky Flare', defaultColor: '#38bdf8', defaultRadius: 120 },
];

export const FORGE_STARTER_BOSSES: Array<{
  id: string;
  name: string;
  title: string;
  accentHex: string;
}> = [
  {
    id: 'vector_overlord',
    name: 'Vector Overlord',
    title: 'Forge Prototype Boss',
    accentHex: '#ef4444',
  },
  {
    id: 'crimson_warden',
    name: 'Crimson Warden',
    title: 'Arena Forge Sentinel',
    accentHex: '#f43f5e',
  },
  {
    id: 'cobalt_monarch',
    name: 'Cobalt Monarch',
    title: 'High-Voltage Architect',
    accentHex: '#38bdf8',
  },
];

let nextForgeItemSeq = 1;
export function createForgeItemId(prefix: string): string {
  nextForgeItemSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${nextForgeItemSeq}`;
}

export function createDefaultForgeArena(name = 'Neon Foundry Duel'): ForgeArenaDef {
  return {
    id: createForgeItemId('arena'),
    name,
    architecture: 'foundry',
    themeIndex: 1,
    accentHex: '#f59e0b',
    floorY: FLOOR_Y,
    bossId: 'vector_overlord',
    minionCount: 2,
    musicCatalogId: '',
    platforms: [
      { id: 'plat_l', x: 170, y: 492, w: 250, h: 16, oneWay: true },
      { id: 'plat_r', x: 940, y: 492, w: 250, h: 16, oneWay: true },
      { id: 'plat_c', x: 525, y: 378, w: 310, h: 16, oneWay: true },
    ],
    hazards: [
      { id: 'haz_1', x: 610, y: FLOOR_Y, w: 140, interval: 4.5, damage: 14 },
    ],
    lightAnchors: [
      { id: 'lt_1', x: 240, y: 468, kind: 'brazier', color: '#f97316', radius: 96, intensity: 0.85 },
      { id: 'lt_2', x: 1120, y: 468, kind: 'brazier', color: '#f97316', radius: 96, intensity: 0.85 },
      { id: 'lt_3', x: 680, y: 240, kind: 'sky_flare', color: '#fbbf24', radius: 132, intensity: 0.68 },
    ],
    playerSpawn: { x: 260, y: FLOOR_Y },
    bossSpawn: { x: 1080, y: FLOOR_Y },
    updatedAt: Date.now(),
  };
}

export const FORGE_PRESETS: Array<() => ForgeArenaDef> = [
  () => createDefaultForgeArena('Neon Foundry Duel'),
  () => ({
    id: 'preset_spire',
    name: 'Storm Spire Ascent',
    architecture: 'spire',
    themeIndex: 2,
    accentHex: '#38bdf8',
    floorY: FLOOR_Y,
    bossId: 'cobalt_monarch',
    minionCount: 3,
    musicCatalogId: '',
    platforms: [
      { id: 'sp_1', x: 140, y: 515, w: 220, h: 16, oneWay: true },
      { id: 'sp_2', x: 1000, y: 515, w: 220, h: 16, oneWay: true },
      { id: 'sp_3', x: 390, y: 405, w: 200, h: 16, oneWay: true },
      { id: 'sp_4', x: 770, y: 405, w: 200, h: 16, oneWay: true },
      { id: 'sp_5', x: 560, y: 295, w: 240, h: 16, oneWay: true },
    ],
    hazards: [
      { id: 'sh_1', x: 250, y: FLOOR_Y, w: 120, interval: 4.0, damage: 12 },
      { id: 'sh_2', x: 990, y: FLOOR_Y, w: 120, interval: 4.0, damage: 12 },
    ],
    lightAnchors: [
      { id: 'sl_1', x: 180, y: 270, kind: 'coil', color: '#38bdf8', radius: 112, intensity: 0.9 },
      { id: 'sl_2', x: 1180, y: 270, kind: 'coil', color: '#a855f7', radius: 112, intensity: 0.9 },
      { id: 'sl_3', x: 680, y: 265, kind: 'neon_sign', color: '#22d3ee', radius: 124, intensity: 0.78 },
    ],
    playerSpawn: { x: 220, y: FLOOR_Y },
    bossSpawn: { x: 1120, y: FLOOR_Y },
    updatedAt: Date.now(),
  }),
  () => ({
    id: 'preset_crypt',
    name: 'Abyssal Altar',
    architecture: 'souls',
    themeIndex: 1,
    accentHex: '#d97706',
    floorY: FLOOR_Y,
    bossId: 'crimson_warden',
    minionCount: 1,
    musicCatalogId: '',
    platforms: [
      { id: 'cr_1', x: 480, y: 470, w: 400, h: 18, oneWay: true },
    ],
    hazards: [
      { id: 'ch_1', x: 340, y: FLOOR_Y, w: 100, interval: 5.2, damage: 18 },
      { id: 'ch_2', x: 920, y: FLOOR_Y, w: 100, interval: 5.2, damage: 18 },
    ],
    lightAnchors: [
      { id: 'cl_1', x: 300, y: 580, kind: 'brazier', color: '#f59e0b', radius: 120, intensity: 0.95 },
      { id: 'cl_2', x: 1060, y: 580, kind: 'brazier', color: '#f59e0b', radius: 120, intensity: 0.95 },
      { id: 'cl_3', x: 680, y: 446, kind: 'ember_vent', color: '#ef4444', radius: 104, intensity: 0.85 },
    ],
    playerSpawn: { x: 200, y: FLOOR_Y },
    bossSpawn: { x: 1140, y: FLOOR_Y },
    updatedAt: Date.now(),
  }),
];

const VALID_ARCH_SET = new Set<StageArchitectureKind>(FORGE_ARCHITECTURES.map((a) => a.id));
const VALID_LIGHT_SET = new Set<StageLightAnchorKind>(FORGE_LIGHT_KINDS.map((l) => l.id));

function clamp(n: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  }
  return fallback;
}

export function sanitizeForgeArena(raw: unknown): ForgeArenaDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<ForgeArenaDef>;
  const name = typeof obj.name === 'string' && obj.name.trim()
    ? obj.name.trim().slice(0, 48)
    : null;
  if (!name) return null;

  const arch: StageArchitectureKind =
    obj.architecture && VALID_ARCH_SET.has(obj.architecture) ? obj.architecture : 'dojo';
  const themeIndex = Math.floor(clamp(Number(obj.themeIndex), 0, STAGE_THEMES.length - 1, 0));
  const fallbackAccent = FORGE_ARCHITECTURES.find((a) => a.id === arch)?.accentHex ?? '#f59e0b';
  const floorY = Math.round(clamp(Number(obj.floorY), 460, ARENA_HEIGHT - 64, FLOOR_Y));

  const platforms: ForgePlatform[] = Array.isArray(obj.platforms)
    ? obj.platforms.slice(0, 14).map((p, idx) => ({
        id: typeof p?.id === 'string' && p.id ? p.id.slice(0, 40) : `plat_${idx}`,
        x: Math.round(clamp(Number(p?.x), 0, ARENA_WIDTH - 64, 200)),
        y: Math.round(clamp(Number(p?.y), 120, floorY - 36, floorY - 140)),
        w: Math.round(clamp(Number(p?.w), 64, ARENA_WIDTH - 80, 220)),
        h: Math.round(clamp(Number(p?.h), 12, 48, 16)),
        oneWay: typeof p?.oneWay === 'boolean' ? p.oneWay : true,
      }))
    : [];

  const hazards: ForgeHazard[] = Array.isArray(obj.hazards)
    ? obj.hazards.slice(0, 10).map((h, idx) => ({
        id: typeof h?.id === 'string' && h.id ? h.id.slice(0, 40) : `haz_${idx}`,
        x: Math.round(clamp(Number(h?.x), 0, ARENA_WIDTH - 48, 560)),
        y: Math.round(clamp(Number(h?.y), 140, floorY, floorY)),
        w: Math.round(clamp(Number(h?.w), 48, 420, 120)),
        interval: Number(clamp(Number(h?.interval), 1.8, 12, 4.5).toFixed(1)),
        damage: Math.round(clamp(Number(h?.damage), 4, 50, 14)),
      }))
    : [];

  const lightAnchors: ForgeLightAnchor[] = Array.isArray(obj.lightAnchors)
    ? obj.lightAnchors.slice(0, 14).map((l, idx) => {
        const kind: StageLightAnchorKind =
          l?.kind && VALID_LIGHT_SET.has(l.kind) ? l.kind : 'brazier';
        const meta = FORGE_LIGHT_KINDS.find((k) => k.id === kind) ?? FORGE_LIGHT_KINDS[0];
        return {
          id: typeof l?.id === 'string' && l.id ? l.id.slice(0, 40) : `lt_${idx}`,
          x: Math.round(clamp(Number(l?.x), 24, ARENA_WIDTH - 24, 300)),
          y: Math.round(clamp(Number(l?.y), 48, floorY + 8, 420)),
          kind,
          color: sanitizeHex(l?.color, meta.defaultColor),
          radius: Math.round(clamp(Number(l?.radius), 24, 210, meta.defaultRadius)),
          intensity: Number(clamp(Number(l?.intensity), 0.15, 1.15, 0.8).toFixed(2)),
        };
      })
    : [];

  const ps = obj.playerSpawn ?? { x: 240, y: floorY };
  const bs = obj.bossSpawn ?? { x: ARENA_WIDTH - 260, y: floorY };

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : createForgeItemId('arena'),
    name,
    architecture: arch,
    themeIndex,
    accentHex: sanitizeHex(obj.accentHex, fallbackAccent),
    floorY,
    bossId: typeof obj.bossId === 'string' && obj.bossId.trim() ? obj.bossId.trim().slice(0, 64) : 'vector_overlord',
    minionCount: Math.floor(clamp(Number(obj.minionCount), 0, 8, 2)),
    musicCatalogId: typeof obj.musicCatalogId === 'string' ? obj.musicCatalogId.trim().slice(0, 80) : '',
    platforms,
    hazards,
    lightAnchors,
    playerSpawn: {
      x: Math.round(clamp(Number(ps.x), 60, ARENA_WIDTH - 60, 240)),
      y: floorY,
    },
    bossSpawn: {
      x: Math.round(clamp(Number(bs.x), 80, ARENA_WIDTH - 80, ARENA_WIDTH - 260)),
      y: floorY,
    },
    updatedAt: Number.isFinite(Number(obj.updatedAt)) ? Number(obj.updatedAt) : Date.now(),
  };
}

/**
 * Convert an Arena Forge definition into a stageLoader.ts JsonStageSpec.
 */
export function forgeArenaToJsonStageSpec(arena: ForgeArenaDef): JsonStageSpec {
  const basePalette = STAGE_THEMES[arena.themeIndex % STAGE_THEMES.length] ?? STAGE_THEMES[0];
  return {
    name: arena.name,
    stageNumber: 1,
    themeIndex: arena.themeIndex,
    arenaWidth: ARENA_WIDTH,
    arenaHeight: ARENA_HEIGHT,
    floorY: arena.floorY,
    architecture: arena.architecture,
    platforms: arena.platforms.map((p) => ({
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      oneWay: p.oneWay,
    })),
    hazards: arena.hazards.map((h) => ({
      x: h.x,
      y: h.y,
      w: h.w,
      interval: h.interval,
      damage: h.damage,
    })),
    lightAnchors: arena.lightAnchors.map((l, idx) => ({
      x: l.x,
      y: l.y,
      kind: l.kind,
      color: l.color,
      radius: l.radius,
      intensity: l.intensity,
      phase: (idx * 0.9) % (Math.PI * 2),
    })),
    palette: {
      name: `${basePalette.name} (Forge)`,
      bgTop: basePalette.bgTop,
      bgBottom: basePalette.bgBottom,
      gridColor: basePalette.gridColor,
      pillarColor: basePalette.pillarColor,
      floorColor: basePalette.floorColor,
      platformFill: basePalette.platformFill,
      platformStroke: arena.accentHex,
      hazardColor: basePalette.hazardColor,
      accent: arena.accentHex,
    },
  };
}

export function encodeForgeShareCode(arena: ForgeArenaDef): string {
  const compact = {
    v: 1,
    n: arena.name,
    a: arena.architecture,
    t: arena.themeIndex,
    c: arena.accentHex,
    f: arena.floorY,
    b: arena.bossId,
    m: arena.minionCount,
    mu: arena.musicCatalogId,
    p: arena.platforms.map((p) => [p.x, p.y, p.w, p.h, p.oneWay ? 1 : 0]),
    h: arena.hazards.map((h) => [h.x, h.y, h.w, h.interval, h.damage]),
    l: arena.lightAnchors.map((l) => [l.x, l.y, l.kind, l.color, l.radius, l.intensity]),
    ps: arena.playerSpawn.x,
    bs: arena.bossSpawn.x,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${FORGE_SHARE_PREFIX}${b64}`;
}

export function decodeForgeShareCode(input: string): ForgeArenaDef | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Accept either compact SVAF1: share code OR raw Forge/JsonStageSpec JSON
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      return sanitizeForgeArena({
        ...parsed,
        id: createForgeItemId('import'),
        updatedAt: Date.now(),
      });
    } catch {
      return null;
    }
  }

  if (!trimmed.startsWith(FORGE_SHARE_PREFIX)) return null;
  try {
    const rawB64 = trimmed.slice(FORGE_SHARE_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    const pad = rawB64.length % 4 === 0 ? '' : '='.repeat(4 - (rawB64.length % 4));
    const bin = atob(rawB64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json) as {
      n?: string;
      a?: StageArchitectureKind;
      t?: number;
      c?: string;
      f?: number;
      b?: string;
      m?: number;
      mu?: string;
      p?: Array<[number, number, number, number, number?]>;
      h?: Array<[number, number, number, number, number]>;
      l?: Array<[number, number, StageLightAnchorKind, string, number, number]>;
      ps?: number;
      bs?: number;
    };
    return sanitizeForgeArena({
      id: createForgeItemId('shared'),
      name: data.n ?? 'Shared Arena',
      architecture: data.a,
      themeIndex: data.t,
      accentHex: data.c,
      floorY: data.f,
      bossId: data.b,
      minionCount: data.m,
      musicCatalogId: data.mu,
      platforms: Array.isArray(data.p)
        ? data.p.map((arr, i) => ({
            id: `p_${i}`,
            x: arr[0],
            y: arr[1],
            w: arr[2],
            h: arr[3],
            oneWay: arr[4] !== 0,
          }))
        : [],
      hazards: Array.isArray(data.h)
        ? data.h.map((arr, i) => ({
            id: `h_${i}`,
            x: arr[0],
            y: arr[1],
            w: arr[2],
            interval: arr[3],
            damage: arr[4],
          }))
        : [],
      lightAnchors: Array.isArray(data.l)
        ? data.l.map((arr, i) => ({
            id: `l_${i}`,
            x: arr[0],
            y: arr[1],
            kind: arr[2],
            color: arr[3],
            radius: arr[4],
            intensity: arr[5],
          }))
        : [],
      playerSpawn: { x: Number(data.ps ?? 240), y: Number(data.f ?? FLOOR_Y) },
      bossSpawn: { x: Number(data.bs ?? ARENA_WIDTH - 260), y: Number(data.f ?? FLOOR_Y) },
      updatedAt: Date.now(),
    });
  } catch {
    return null;
  }
}

export function loadSavedForgeArenas(): ForgeArenaDef[] {
  try {
    const raw = localStorage.getItem(ARENA_FORGE_STORAGE_KEY);
    if (!raw) return FORGE_PRESETS.map((fn) => fn());
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FORGE_PRESETS.map((fn) => fn());
    const cleaned = parsed
      .map((item) => sanitizeForgeArena(item))
      .filter((a): a is ForgeArenaDef => a !== null)
      .slice(0, MAX_SAVED_ARENAS);
    return cleaned.length > 0 ? cleaned : FORGE_PRESETS.map((fn) => fn());
  } catch {
    return FORGE_PRESETS.map((fn) => fn());
  }
}

export function saveForgeArenas(arenas: ForgeArenaDef[]): void {
  try {
    localStorage.setItem(ARENA_FORGE_STORAGE_KEY, JSON.stringify(arenas.slice(0, MAX_SAVED_ARENAS)));
  } catch {
    // ignore quota errors
  }
}

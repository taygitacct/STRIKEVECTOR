/**
 * Pure headless map adapter translating `VectormonMapDef` (42 existing grid
 * maps) and optional Tiled JSON exports into the unified Phase 0 `TileMapData`
 * contract (`src/sim/contracts.ts`).
 *
 * ZERO imports from `three`, `pixi.js`, `react`, or DOM globals.
 * Aligned with `/docs/Upgrade-Docs/01-tiled-json-to-3d-map-loader.md`.
 */

import type { VectormonMapDef, VectormonTile } from '../game/vectormonTypes';
import {
  COLLISION_LAYERS,
  type AtmosphereZoneDef,
  type CameraPresetId,
  type ColliderBox,
  type EncounterZoneDef,
  type MapObjectCategory,
  type MapObjectDef,
  type MapProperty,
  type TileMapData,
  type TileMapKind,
  type TileMapLayer,
  type TilesetMeta,
  type WarpDef,
  type WaveAnchorDef,
} from './contracts';

/** Deterministic integer GIDs for Vectormon tiles inside `TileMapLayer.data`. */
export const VECTOR_TILE_GID: Readonly<Record<VectormonTile, number>> = {
  grass: 1,
  tall_grass: 2,
  path: 3,
  water: 4,
  sand: 5,
  snow: 6,
  stone: 7,
  tree: 8,
  pine: 9,
  rock: 10,
  fence: 11,
  ledge: 12,
  wall: 13,
  roof_home: 14,
  roof_lab: 15,
  roof_center: 16,
  roof_gym: 17,
  roof_house: 18,
  door: 19,
  sign: 20,
  flowers: 21,
  floor_wood: 22,
  floor_lab: 23,
  floor_center: 24,
  floor_gym: 25,
  rug: 26,
  counter: 27,
  heal_pad: 28,
  bed: 29,
  pc: 30,
  table: 31,
  ball_stand: 32,
  stairs_up: 33,
  stairs_down: 34,
  statue: 35,
  bridge: 36,
  lava: 37,
  void_tile: 38,
  lamp: 39,
};

export const VECTOR_GID_TO_TILE: Readonly<Record<number, VectormonTile>> = Object.fromEntries(
  Object.entries(VECTOR_TILE_GID).map(([tile, gid]) => [gid, tile as VectormonTile]),
) as Record<number, VectormonTile>;

const SOLID_SET = new Set<VectormonTile>([
  'water',
  'tree',
  'pine',
  'rock',
  'fence',
  'ledge',
  'wall',
  'roof_home',
  'roof_lab',
  'roof_center',
  'roof_gym',
  'roof_house',
  'sign',
  'counter',
  'bed',
  'pc',
  'table',
  'ball_stand',
  'statue',
  'lava',
  'void_tile',
  'lamp',
]);

const CLIFF_HEIGHT_BY_TILE: Partial<Record<VectormonTile, number>> = {
  rock: 1.5,
  wall: 1.5,
  roof_home: 2.0,
  roof_lab: 2.0,
  roof_center: 2.0,
  roof_gym: 2.5,
  roof_house: 2.0,
  ledge: 0.5,
  counter: 0.75,
  statue: 1.5,
  void_tile: 1.0,
};

export function getTileElevation(tile: VectormonTile): number {
  if (tile === 'water' || tile === 'lava') return -0.15;
  if (tile === 'bridge') return 0.05;
  return CLIFF_HEIGHT_BY_TILE[tile] ?? 0;
}

export function isRoofTile(tile: VectormonTile): boolean {
  return (
    tile === 'roof_home' ||
    tile === 'roof_lab' ||
    tile === 'roof_center' ||
    tile === 'roof_gym' ||
    tile === 'roof_house'
  );
}

export function isInteriorMapKind(kind: TileMapKind | VectormonMapDef['kind']): boolean {
  return kind === 'interior' || kind === 'center' || kind === 'gym';
}

export function isInteriorSouthCutawayTile(
  kind: TileMapKind | VectormonMapDef['kind'],
  height: number,
  row: number,
  tile: VectormonTile,
): boolean {
  return isInteriorMapKind(kind) && row === height - 1 && (tile === 'wall' || tile === 'rug');
}

export interface BuildingFootprint {
  id: string;
  col: number;
  row: number;
  width: number;
  height: number;
  roofTile: VectormonTile;
  /** World-space bounds centered at `(0, 0)`. */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  /** Door column relative to `col` (`-1` if doorless). */
  doorOffsetCol: number;
  /** Door center X in world space (`null` if doorless). */
  doorWorldX: number | null;
  /** South front facade Z coordinate in world space (`maxZ`). */
  facadeZ: number;
  /** Whether the building uses the standard `w × 2` roof + `w × 1` wall/door layout. */
  hasFrontWallRow: boolean;
}

/**
 * Detect connected rectangular building footprints (`roof_*` rows + optional
 * south front `wall`/`door` row emitted by `drawBuilding()`).
 */
export function extractBuildingFootprints(
  map: Pick<VectormonMapDef, 'id' | 'width' | 'height' | 'tiles'>,
  tileSize = 1,
): BuildingFootprint[] {
  const { width, height, tiles } = map;
  const halfW = width * 0.5 * tileSize;
  const halfH = height * 0.5 * tileSize;
  const visited = new Uint8Array(width * height);
  const footprints: BuildingFootprint[] = [];
  let idxCount = 0;

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const idx = row * width + col;
      if (visited[idx]) continue;
      const tile = tiles[row]?.[col];
      if (!tile || !isRoofTile(tile)) continue;

      // Flood-measure maximal uniform roof rectangle starting at (col, row)
      let rw = 0;
      while (col + rw < width && !visited[row * width + (col + rw)] && tiles[row]?.[col + rw] === tile) {
        rw += 1;
      }
      let rh = 1;
      outer: while (row + rh < height) {
        for (let c = col; c < col + rw; c += 1) {
          if (visited[(row + rh) * width + c] || tiles[row + rh]?.[c] !== tile) {
            break outer;
          }
        }
        rh += 1;
      }

      for (let r = row; r < row + rh; r += 1) {
        for (let c = col; c < col + rw; c += 1) {
          visited[r * width + c] = 1;
        }
      }

      // Check for the flush front wall+door row directly south of the roof
      const frontRow = row + rh;
      let hasFrontWallRow = false;
      let doorOffsetCol = -1;
      if (frontRow < height) {
        let wallOrDoorCount = 0;
        for (let c = col; c < col + rw; c += 1) {
          const ft = tiles[frontRow]?.[c];
          if (ft === 'wall' || ft === 'door') {
            wallOrDoorCount += 1;
            if (ft === 'door' && doorOffsetCol === -1) {
              doorOffsetCol = c - col;
            }
          }
        }
        if (wallOrDoorCount === rw) {
          hasFrontWallRow = true;
          for (let c = col; c < col + rw; c += 1) {
            visited[frontRow * width + c] = 1;
          }
        }
      }

      const totalH = rh + (hasFrontWallRow ? 1 : 0);
      const minX = col * tileSize - halfW;
      const maxX = (col + rw) * tileSize - halfW;
      const minZ = row * tileSize - halfH;
      const maxZ = (row + totalH) * tileSize - halfH;

      footprints.push({
        id: `${map.id}_bldg_${idxCount++}`,
        col,
        row,
        width: rw,
        height: totalH,
        roofTile: tile,
        minX,
        maxX,
        minZ,
        maxZ,
        centerX: (minX + maxX) * 0.5,
        centerZ: (minZ + maxZ) * 0.5,
        doorOffsetCol,
        doorWorldX: doorOffsetCol >= 0 ? (col + doorOffsetCol + 0.5) * tileSize - halfW : null,
        facadeZ: maxZ,
        hasFrontWallRow,
      });
    }
  }

  return footprints;
}

export interface TargetMapDimension {
  width: number;
  height: number;
}

/**
 * Greedy horizontal span merger for adjacent solid tiles with matching layer
 * bitmasks, preventing diagonal snagging on internal tile seams (Guide 01 §6).
 */
export function mergeSolidTileColliders(
  tiles: readonly (readonly VectormonTile[])[],
  width: number,
  height: number,
  tileSize = 1,
): ColliderBox[] {
  const halfW = width * 0.5 * tileSize;
  const halfH = height * 0.5 * tileSize;
  const raw: ColliderBox[] = [];

  for (let row = 0; row < height; row += 1) {
    let col = 0;
    while (col < width) {
      const tile = tiles[row]?.[col];
      if (!tile || !SOLID_SET.has(tile)) {
        col += 1;
        continue;
      }
      const layer =
        tile === 'ledge' ? COLLISION_LAYERS.ONE_WAY_LEDGE : COLLISION_LAYERS.WALL_SOLID;
      const tag =
        tile === 'water' || tile === 'lava'
          ? tile
          : tile === 'ledge'
            ? 'ledge'
            : isRoofTile(tile)
              ? 'building'
              : tile;
      const startCol = col;
      col += 1;
      while (col < width) {
        const next = tiles[row]?.[col];
        if (!next || !SOLID_SET.has(next)) break;
        const nextLayer =
          next === 'ledge' ? COLLISION_LAYERS.ONE_WAY_LEDGE : COLLISION_LAYERS.WALL_SOLID;
        const nextTag =
          next === 'water' || next === 'lava'
            ? next
            : next === 'ledge'
              ? 'ledge'
              : isRoofTile(next)
                ? 'building'
                : next;
        if (nextLayer !== layer || nextTag !== tag) break;
        col += 1;
      }
      raw.push({
        minX: startCol * tileSize - halfW,
        maxX: col * tileSize - halfW,
        minZ: row * tileSize - halfH,
        maxZ: (row + 1) * tileSize - halfH,
        layer,
        tag,
      });
    }
  }

  // Vertical merge pass for identical X spans & tags (reduces box count further)
  const merged: ColliderBox[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const cur = raw[i]!;
    let combined = false;
    for (let j = merged.length - 1; j >= 0; j -= 1) {
      const prev = merged[j]!;
      if (
        prev.layer === cur.layer &&
        prev.tag === cur.tag &&
        prev.minX === cur.minX &&
        prev.maxX === cur.maxX &&
        Math.abs(prev.maxZ - cur.minZ) < 1e-6
      ) {
        prev.maxZ = cur.maxZ;
        combined = true;
        break;
      }
    }
    if (!combined) merged.push({ ...cur });
  }

  return merged;
}

/**
 * Convert a `VectormonMapDef` into a pure-data `TileMapData` centered around
 * world origin `(0, 0, 0)` for Three.js diorama rendering and headless testing.
 */
export function vectormonMapToTileMapData(
  map: VectormonMapDef,
  tileSize = 1,
  targetMapDims?: Readonly<Record<string, TargetMapDimension>>,
): TileMapData {
  const { width, height, tiles } = map;
  const total = width * height;
  const halfW = width * 0.5 * tileSize;
  const halfH = height * 0.5 * tileSize;
  const isIndoor = isInteriorMapKind(map.kind);

  const groundData = new Array<number>(total).fill(0);
  const waterData = new Array<number>(total).fill(0);
  const cliffData = new Array<number>(total).fill(0);
  const elevation = new Array<number>(total).fill(0);
  const objects: MapObjectDef[] = [];
  const encounters: EncounterZoneDef[] = [];
  let objId = 1;

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const idx = row * width + col;
      const tile = tiles[row]?.[col] ?? 'grass';
      const gid = VECTOR_TILE_GID[tile] ?? 1;
      const elev = getTileElevation(tile);
      elevation[idx] = elev;

      if (tile === 'water' || tile === 'lava') {
        waterData[idx] = gid;
        groundData[idx] = VECTOR_TILE_GID.sand;
      } else if (tile === 'bridge') {
        waterData[idx] = VECTOR_TILE_GID.water;
        groundData[idx] = gid;
      } else if (elev > 0) {
        // Keep base floor under buildings/rocks/ledges so no void peeks through
        groundData[idx] = isIndoor
          ? VECTOR_TILE_GID.floor_wood
          : VECTOR_TILE_GID.grass;
        cliffData[idx] = gid;
      } else {
        groundData[idx] = gid;
      }

      if (
        tile === 'tree' ||
        tile === 'pine' ||
        tile === 'lamp' ||
        tile === 'flowers' ||
        tile === 'sign' ||
        tile === 'fence' ||
        tile === 'tall_grass'
      ) {
        objects.push({
          id: objId++,
          name: tile,
          category: tile === 'tall_grass' ? 'encounter' : 'collision',
          x: col * tileSize - halfW,
          y: row * tileSize - halfH,
          width: tileSize,
          height: tileSize,
          properties: [{ name: 'tile', value: tile }],
        });
      }

      if (tile === 'tall_grass' && map.wildPool && map.wildPool.length > 0) {
        encounters.push({
          id: `${map.id}_grass_${col}_${row}`,
          x: col * tileSize - halfW,
          z: row * tileSize - halfH,
          width: tileSize,
          height: tileSize,
          rate: map.encounterRate ?? 0.1,
          minLevel: map.wildMinLv ?? 2,
          maxLevel: map.wildMaxLv ?? 6,
          poolIds: [...map.wildPool],
          tag: 'tall_grass',
        });
      }
    }
  }

  // NPCs & interactive items exported as objectgroup entries
  for (const npc of map.npcs) {
    const props: MapProperty[] = [
      { name: 'role', value: npc.role },
      { name: 'facing', value: npc.facing },
      { name: 'spriteColor', value: npc.spriteColor },
    ];
    if (npc.accentHex) props.push({ name: 'accentHex', value: npc.accentHex });
    if (npc.hairColor) props.push({ name: 'hairColor', value: npc.hairColor });
    if (npc.skinColor) props.push({ name: 'skinColor', value: npc.skinColor });
    objects.push({
      id: objId++,
      name: npc.name,
      category: npc.role === 'item_ball' || npc.role === 'starter_ball' ? 'item' : 'npc',
      x: npc.x * tileSize - halfW,
      y: npc.y * tileSize - halfH,
      width: tileSize,
      height: tileSize,
      properties: props,
    });
  }

  const warps: WarpDef[] = map.warps.map((w, i) => {
    const destDims = targetMapDims?.[w.toMap];
    const destHalfW = (destDims ? destDims.width : width) * 0.5 * tileSize;
    const destHalfH = (destDims ? destDims.height : height) * 0.5 * tileSize;
    return {
      id: `${map.id}_warp_${i}`,
      x: (w.x + 0.5) * tileSize - halfW,
      z: (w.y + 0.5) * tileSize - halfH,
      width: tileSize,
      height: tileSize,
      targetMapId: w.toMap,
      targetX: (w.toX + 0.5) * tileSize - destHalfW,
      targetZ: (w.toY + 0.5) * tileSize - destHalfH,
      facing: w.facing,
    };
  });

  const waveAnchors: WaveAnchorDef[] =
    map.kind === 'route'
      ? [
          { id: `${map.id}_anchor_n`, x: 0, z: -halfH + tileSize * 1.5, radius: 2, weight: 1, kind: 'perimeter' },
          { id: `${map.id}_anchor_s`, x: 0, z: halfH - tileSize * 1.5, radius: 2, weight: 1, kind: 'perimeter' },
          { id: `${map.id}_anchor_e`, x: halfW - tileSize * 1.5, z: 0, radius: 2, weight: 1, kind: 'perimeter' },
          { id: `${map.id}_anchor_w`, x: -halfW + tileSize * 1.5, z: 0, radius: 2, weight: 1, kind: 'perimeter' },
        ]
      : [];

  const atmosphereZones: AtmosphereZoneDef[] = [];
  const defaultCameraPresetId: CameraPresetId =
    map.kind === 'town'
      ? 'explore_town'
      : map.kind === 'route'
        ? 'explore_route'
        : 'explore_interior';
  const defaultLightingPresetId =
    map.kind === 'interior' || map.kind === 'center' || map.kind === 'gym'
      ? 'interior_warm'
      : `${map.id}_day`;

  const layers: TileMapLayer[] = [
    { name: 'Ground', type: 'tilelayer', width, height, data: groundData },
    { name: 'Water', type: 'tilelayer', width, height, data: waterData },
    { name: 'Cliffs', type: 'tilelayer', width, height, data: cliffData },
    { name: 'Objects', type: 'objectgroup', objects },
  ];

  const tilesets: TilesetMeta[] = [
    {
      firstGid: 1,
      name: `vectormon_${map.id}`,
      tileWidth: 16,
      tileHeight: 16,
      imageWidth: 144,
      imageHeight: 90,
      columns: 8,
      halfTexelInset: 0.5,
    },
  ];

  return {
    id: map.id,
    name: map.name,
    subtitle: map.subtitle,
    kind: map.kind as TileMapKind,
    width,
    height,
    tileSize,
    elevation,
    layers,
    tilesets,
    colliders: mergeSolidTileColliders(tiles, width, height, tileSize),
    warps,
    encounters,
    waveAnchors,
    atmosphereZones,
    defaultLightingPresetId,
    defaultCameraPresetId,
    musicHint: map.musicHint,
  };
}

/**
 * Find a safe walkable spawn cell near the center of a `TileMapData` map
 * (prefers `path` or `grass` cells with zero blocking collider overlap).
 */
export function findSafeSpawnPoint(map: TileMapData): { x: number; z: number } {
  const ground = map.layers.find((l) => l.name === 'Ground')?.data ?? [];
  const cx = Math.floor(map.width * 0.5);
  const cy = Math.floor(map.height * 0.5);
  const halfW = map.width * 0.5 * map.tileSize;
  const halfH = map.height * 0.5 * map.tileSize;

  let best: { x: number; z: number; score: number } | null = null;
  for (let row = 0; row < map.height; row += 1) {
    for (let col = 0; col < map.width; col += 1) {
      const idx = row * map.width + col;
      if ((map.elevation[idx] ?? 0) !== 0) continue;
      const wx = (col + 0.5) * map.tileSize - halfW;
      const wz = (row + 0.5) * map.tileSize - halfH;
      const blocked = map.colliders.some(
        (b) => wx > b.minX && wx < b.maxX && wz > b.minZ && wz < b.maxZ,
      );
      if (blocked) continue;
      const gid = ground[idx] ?? 0;
      const isPath = gid === VECTOR_TILE_GID.path || gid === VECTOR_TILE_GID.floor_wood;
      const dist = Math.hypot(col - cx, row - cy);
      const score = dist - (isPath ? 2.5 : 0);
      if (!best || score < best.score) {
        best = { x: wx, z: wz, score };
      }
    }
  }
  return best ? { x: best.x, z: best.z } : { x: 0, z: 0 };
}

/**
 * X-then-Z sliding collision resolver adapted from Guide 01 §3.
 * Supports solid walls (`WALL_SOLID`) and southward one-way ledge hops (`ONE_WAY_LEDGE`).
 */
export function resolveAabbMovement(
  pos: { x: number; z: number },
  dx: number,
  dz: number,
  radius: number,
  colliders: readonly ColliderBox[],
): void {
  // Resolve X axis first
  pos.x += dx;
  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i]!;
    if (
      pos.x + radius > box.minX &&
      pos.x - radius < box.maxX &&
      pos.z + radius > box.minZ &&
      pos.z - radius < box.maxZ
    ) {
      if (dx > 0) pos.x = box.minX - radius;
      else if (dx < 0) pos.x = box.maxX + radius;
    }
  }

  // Resolve Z axis second (allow southward drop across ONE_WAY_LEDGE)
  pos.z += dz;
  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i]!;
    if (box.layer === COLLISION_LAYERS.ONE_WAY_LEDGE && dz > 0) {
      continue;
    }
    if (
      pos.x + radius > box.minX &&
      pos.x - radius < box.maxX &&
      pos.z + radius > box.minZ &&
      pos.z - radius < box.maxZ
    ) {
      if (dz > 0) pos.z = box.minZ - radius;
      else if (dz < 0) pos.z = box.maxZ + radius;
    }
  }
}

export interface RawTiledMapInput {
  id?: string;
  name?: string;
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: Array<{
    name: string;
    type: 'tilelayer' | 'objectgroup';
    width?: number;
    height?: number;
    data?: number[];
    objects?: Array<{
      id: number;
      name: string;
      type?: string;
      x: number;
      y: number;
      width: number;
      height: number;
      properties?: Array<{ name: string; value: unknown }>;
    }>;
  }>;
  tilesets: Array<{
    firstgid: number;
    name: string;
    tilewidth: number;
    tileheight: number;
    imagewidth: number;
    imageheight: number;
    columns: number;
  }>;
}

function toCategory(layerName: string): MapObjectCategory {
  const lower = layerName.toLowerCase();
  if (lower.includes('encounter')) return 'encounter';
  if (lower.includes('warp')) return 'warp';
  if (lower.includes('gate')) return 'gate';
  if (lower.includes('wave')) return 'wave_anchor';
  if (lower.includes('atmosphere')) return 'atmosphere_zone';
  if (lower.includes('npc')) return 'npc';
  if (lower.includes('spawn')) return 'spawn';
  return 'collision';
}

function readStrProp(
  props: Array<{ name: string; value: unknown }> | undefined,
  key: string,
  fallback: string,
): string {
  const v = props?.find((p) => p.name === key)?.value;
  return typeof v === 'string' ? v : fallback;
}

function readNumProp(
  props: Array<{ name: string; value: unknown }> | undefined,
  key: string,
  fallback: number,
): number {
  const v = props?.find((p) => p.name === key)?.value;
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/**
 * Minimal standard Tiled JSON importer producing pure `TileMapData` across
 * `Collision`, `Encounters`, `Warps`, `Gates`, `WaveAnchors`, and `AtmosphereZones`.
 */
export function parseTiledJsonToTileMapData(raw: RawTiledMapInput): TileMapData {
  const halfW = raw.width * 0.5;
  const halfH = raw.height * 0.5;
  const colliders: ColliderBox[] = [];
  const warps: WarpDef[] = [];
  const encounters: EncounterZoneDef[] = [];
  const waveAnchors: WaveAnchorDef[] = [];
  const atmosphereZones: AtmosphereZoneDef[] = [];
  const layers: TileMapLayer[] = [];

  for (const layer of raw.layers) {
    if (layer.type === 'tilelayer') {
      layers.push({
        name: layer.name,
        type: 'tilelayer',
        width: layer.width ?? raw.width,
        height: layer.height ?? raw.height,
        data: layer.data ? [...layer.data] : [],
      });
      continue;
    }

    const cat = toCategory(layer.name);
    const outObjs: MapObjectDef[] = [];
    for (const obj of layer.objects ?? []) {
      const wx = obj.x / raw.tilewidth - halfW;
      const wz = obj.y / raw.tileheight - halfH;
      const ww = Math.max(0, obj.width / raw.tilewidth);
      const wd = Math.max(0, obj.height / raw.tileheight);
      const props: MapProperty[] = (obj.properties ?? [])
        .filter((p): p is { name: string; value: string | number | boolean } =>
          ['string', 'number', 'boolean'].includes(typeof p.value),
        )
        .map((p) => ({ name: p.name, value: p.value }));
      outObjs.push({ id: obj.id, name: obj.name, category: cat, x: wx, y: wz, width: ww, height: wd, properties: props });

      if (cat === 'collision' || cat === 'gate') {
        colliders.push({
          minX: wx,
          maxX: wx + ww,
          minZ: wz,
          maxZ: wz + wd,
          layer: obj.type === 'one_way_ledge' ? COLLISION_LAYERS.ONE_WAY_LEDGE : COLLISION_LAYERS.WALL_SOLID,
          tag: obj.type || obj.name || cat,
        });
      } else if (cat === 'warp') {
        warps.push({
          id: obj.name || `warp_${obj.id}`,
          x: wx,
          z: wz,
          width: ww || 1,
          height: wd || 1,
          targetMapId: readStrProp(obj.properties, 'targetMap', ''),
          targetX: readNumProp(obj.properties, 'targetX', 0),
          targetZ: readNumProp(obj.properties, 'targetZ', 0),
        });
      } else if (cat === 'encounter') {
        const poolStr = readStrProp(obj.properties, 'pool', '');
        encounters.push({
          id: obj.name || `enc_${obj.id}`,
          x: wx,
          z: wz,
          width: ww || 1,
          height: wd || 1,
          rate: readNumProp(obj.properties, 'rate', 0.1),
          minLevel: readNumProp(obj.properties, 'minLevel', 2),
          maxLevel: readNumProp(obj.properties, 'maxLevel', 6),
          poolIds: poolStr ? poolStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
        });
      } else if (cat === 'wave_anchor') {
        waveAnchors.push({
          id: obj.name || `anchor_${obj.id}`,
          x: wx + ww * 0.5,
          z: wz + wd * 0.5,
          radius: readNumProp(obj.properties, 'radius', 2),
          weight: readNumProp(obj.properties, 'weight', 1),
          kind: 'perimeter',
        });
      } else if (cat === 'atmosphere_zone') {
        atmosphereZones.push({
          id: obj.name || `atmo_${obj.id}`,
          x: wx,
          z: wz,
          width: ww || 1,
          height: wd || 1,
          lightingPresetId: readStrProp(obj.properties, 'lightingPresetId', 'route_day'),
          blendDurationSec: readNumProp(obj.properties, 'blendDurationSec', 1.5),
        });
      }
    }
    layers.push({ name: layer.name, type: 'objectgroup', objects: outObjs });
  }

  return {
    id: raw.id ?? raw.name ?? 'tiled_map',
    name: raw.name ?? raw.id ?? 'Tiled Map',
    kind: 'route',
    width: raw.width,
    height: raw.height,
    tileSize: 1,
    elevation: new Array<number>(raw.width * raw.height).fill(0),
    layers,
    tilesets: raw.tilesets.map((ts) => ({
      firstGid: ts.firstgid,
      name: ts.name,
      tileWidth: ts.tilewidth,
      tileHeight: ts.tileheight,
      imageWidth: ts.imagewidth,
      imageHeight: ts.imageheight,
      columns: ts.columns,
      halfTexelInset: 0.5,
    })),
    colliders,
    warps,
    encounters,
    waveAnchors,
    atmosphereZones,
    defaultLightingPresetId: 'route_day',
    defaultCameraPresetId: 'explore_route',
  };
}

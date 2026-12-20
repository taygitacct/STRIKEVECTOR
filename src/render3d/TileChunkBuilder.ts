/**
 * Chunk-merged 3D HD-2D diorama map builder (`src/render3d/TileChunkBuilder.ts`).
 *
 * Milestone A + B HD-2D Architectural Upgrade:
 * - Merges ground, water, and cliff faces into `16×16` `BufferGeometry` chunks.
 * - Replaces naive extruded building boxes with **parametric cohesive 3D building prefabs**
 *   spanning each `(roof_* + wall + door)` footprint: upright recessed doors (`y = 0 → 1.15`),
 *   timber frames, threshold steps, awnings, brass knobs, deliberately placed facade windows
 *   with flower boxes, pitched/gabled colored roofs, building emblems, and residential chimneys.
 * - Applies **interior south-wall cutaway** (`0.18` baseboard + dark matte cap + glowing exit
 *   threshold chevrons) and uses warm plaster/wainscoting walls indoors (zero exterior windows).
 * - Replaces flat gray furniture tiles with **composite 3D furniture props** (`table`, `bed`,
 *   `pc`, `ball_stand`, `counter`, `statue`, `stairs_up`, `stairs_down`, `heal_pad`, `sign`).
 * - Wires **`patchMaterialWithBayerOcclusion()`** on roofs, tree canopies, and pine tiers so
 *   walking behind structures smoothly dithers occluders (`0 → 0.72`) with zero sorting flicker.
 * - Adds **world-art micro-details**: chimney smoke puffs, lily pads, lava bubble pops,
 *   Town 8 sakura petals, snow sparkles, and dusk/night glowing window light pools.
 */

import * as THREE from 'three';
import type { TownThemePalette, VectormonMapDef, VectormonTile } from '../game/vectormonTypes';
import type { TileMapData } from '../sim/contracts';
import {
  VECTOR_GID_TO_TILE,
  VECTOR_TILE_GID,
  extractBuildingFootprints,
  isInteriorMapKind,
  type BuildingFootprint,
} from '../sim/vectormonMapAdapter';
import { patchMaterialWithBayerOcclusion, type BayerFadeHandle } from './bayerOcclusion';
import {
  EXTRA_WALL_GIDS,
  createProceduralTileAtlas,
  getAtlasUvRect,
  resolveSideWallGid,
  type TileAtlasBundle,
} from './proceduralPixelAtlas';

export const CHUNK_SIZE = 16;

export interface BuildTileMap3DOptions {
  /** Optional raw `VectormonMapDef` so door/roof footprints and town-specific accents match 1:1. */
  rawMap?: VectormonMapDef;
}

export interface BuiltTileMap3D {
  root: THREE.Group;
  atlas: TileAtlasBundle;
  chunkCount: number;
  waterMeshCount: number;
  propCount: number;
  buildingCount: number;
  lampPositions: Array<[number, number, number]>;
  setPracticalIntensity: (multiplier: number, colorHex: string) => void;
  updateWater: (elapsedSec: number) => void;
  updateFoliage: (elapsedSec: number, windMultiplier?: number) => void;
  updateOcclusion: (camera: THREE.Camera, targetX: number, targetZ: number, dt: number) => void;
  dispose: () => void;
}

interface ChunkBuffers {
  pos: number[];
  norm: number[];
  uv: number[];
  idx: number[];
}

interface OccluderEntry {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  handle: BayerFadeHandle;
  currentFade: number;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

interface FloatingPetal {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
}

function createBuffers(): ChunkBuffers {
  return { pos: [], norm: [], uv: [], idx: [] };
}

function pushQuad(
  buf: ChunkBuffers,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  nx: number,
  ny: number,
  nz: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
): void {
  const base = buf.pos.length / 3;
  buf.pos.push(
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2],
    p3[0], p3[1], p3[2],
  );
  for (let i = 0; i < 4; i += 1) {
    buf.norm.push(nx, ny, nz);
  }
  buf.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
  buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function finalizeGeometry(buf: ChunkBuffers): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setIndex(buf.idx);
  geo.computeBoundingSphere();
  return geo;
}

function seededUnit(x: number, z: number, seed: number): number {
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Zero-GC scratch vectors for per-frame Bayer camera-to-player occlusion checks
const _occDummy = new THREE.Object3D();
const _occCamPos = new THREE.Vector3();
const _occRay = new THREE.Vector3();

function rayHitsExpandedBox(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): boolean {
  let tMin = 0;
  let tMax = 1;
  // X slab
  if (Math.abs(dx) < 1e-6) {
    if (ox < minX || ox > maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  // Y slab
  if (Math.abs(dy) < 1e-6) {
    if (oy < minY || oy > maxY) return false;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  // Z slab
  if (Math.abs(dz) < 1e-6) {
    if (oz < minZ || oz > maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return tMax >= tMin && tMax >= 0 && tMin <= 1;
}

function getRoofColorHex(roofTile: VectormonTile, palette: TownThemePalette): string {
  switch (roofTile) {
    case 'roof_center':
      return palette.centerColor || '#dc2626';
    case 'roof_gym':
      return palette.gymColor || '#d97706';
    case 'roof_lab':
      return '#0284c7';
    case 'roof_home':
      return '#2563eb';
    default:
      return palette.roofAccent || '#4f46e5';
  }
}

function reconstructTilesFromMapData(map: TileMapData): VectormonTile[][] {
  const ground = map.layers.find((l) => l.name === 'Ground')?.data ?? [];
  const cliffs = map.layers.find((l) => l.name === 'Cliffs')?.data ?? [];
  const water = map.layers.find((l) => l.name === 'Water')?.data ?? [];
  const rows: VectormonTile[][] = [];
  for (let r = 0; r < map.height; r += 1) {
    const row: VectormonTile[] = [];
    for (let c = 0; c < map.width; c += 1) {
      const idx = r * map.width + c;
      const gid = cliffs[idx] || water[idx] || ground[idx] || VECTOR_TILE_GID.grass;
      row.push(VECTOR_GID_TO_TILE[gid] ?? 'grass');
    }
    rows.push(row);
  }
  return rows;
}

function buildPitchedRoofGeometry(width: number, depth: number, ridgeHeight: number, overhang: number): THREE.BufferGeometry {
  const hw = width * 0.5 + overhang;
  const hd = depth * 0.5 + overhang;
  const pos = [
    // Front slope (+Z)
    -hw, 0, hd,   hw, 0, hd,   hw, ridgeHeight, 0,   -hw, ridgeHeight, 0,
    // Back slope (-Z)
    hw, 0, -hd,   -hw, 0, -hd,  -hw, ridgeHeight, 0,   hw, ridgeHeight, 0,
    // West gable (-X)
    -hw, 0, -hd,  -hw, 0, hd,   -hw, ridgeHeight, 0,
    // East gable (+X)
    hw, 0, hd,    hw, 0, -hd,   hw, ridgeHeight, 0,
    // Bottom soffit cap
    -hw, 0, -hd,  hw, 0, -hd,   hw, 0, hd,   -hw, 0, hd,
  ];
  const idx = [
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    8, 9, 10,
    11, 12, 13,
    14, 15, 16, 14, 16, 17,
  ];
  const uvs = [
    0, 0, 2, 0, 2, 1, 0, 1,
    0, 0, 2, 0, 2, 1, 0, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function buildTileMap3D(
  map: TileMapData,
  palette: TownThemePalette,
  maxAnisotropy = 1,
  isSoftwareGl = false,
  options?: BuildTileMap3DOptions,
): BuiltTileMap3D {
  const root = new THREE.Group();
  root.name = `hd2d_map_${map.id}`;

  const atlas = createProceduralTileAtlas(palette, maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [];
  const occluders: OccluderEntry[] = [];
  const smokePuffs: SmokePuff[] = [];
  const windowGlowMats: THREE.MeshBasicMaterial[] = [];
  const healBulbMats: THREE.MeshBasicMaterial[] = [];
  const exitChevronMeshes: THREE.Mesh[] = [];
  const lavaBubbles: Array<{ mesh: THREE.Mesh; phase: number; baseY: number }> = [];

  const isIndoor = isInteriorMapKind(map.kind);
  const rawTiles = options?.rawMap?.tiles ?? reconstructTilesFromMapData(map);
  const isLavaMap = rawTiles.some((r) => r.includes('lava'));

  const groundMat = new THREE.MeshStandardMaterial({
    map: atlas.atlasTexture,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.16,
  });
  disposables.push(groundMat);

  const waterMat = new THREE.MeshStandardMaterial({
    map: atlas.waterTexture,
    roughness: isLavaMap ? 0.42 : 0.2,
    metalness: isLavaMap ? 0.05 : 0.16,
    envMapIntensity: isLavaMap ? 0.2 : 0.72,
    transparent: !isLavaMap,
    opacity: isLavaMap ? 1.0 : 0.92,
    emissive: new THREE.Color(isLavaMap ? '#9a3412' : '#000000'),
    emissiveIntensity: isLavaMap ? 0.55 : 0.0,
  });
  disposables.push(waterMat);

  const groundLayer = map.layers.find((l) => l.name === 'Ground')?.data ?? [];
  const waterLayer = map.layers.find((l) => l.name === 'Water')?.data ?? [];
  const cliffLayer = map.layers.find((l) => l.name === 'Cliffs')?.data ?? [];

  const { width, height, tileSize } = map;
  const halfW = width * 0.5 * tileSize;
  const halfH = height * 0.5 * tileSize;

  // Detect connected parametric buildings on outdoor maps so we skip naive roof/wall extrusion
  const buildingFootprints: BuildingFootprint[] = isIndoor
    ? []
    : extractBuildingFootprints({ id: map.id, width, height, tiles: rawTiles }, tileSize);
  const buildingCellMask = new Uint8Array(width * height);
  for (const b of buildingFootprints) {
    for (let r = b.row; r < b.row + b.height; r += 1) {
      for (let c = b.col; c < b.col + b.width; c += 1) {
        if (r >= 0 && r < height && c >= 0 && c < width) {
          buildingCellMask[r * width + c] = 1;
        }
      }
    }
  }

  // Natural extended ground skirt outside outdoor maps so no rectangular void frames the scene
  if (!isIndoor) {
    const skirtGeo = new THREE.PlaneGeometry(width * tileSize + 48, height * tileSize + 48);
    skirtGeo.rotateX(-Math.PI / 2);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.grass).multiplyScalar(0.76),
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.12,
    });
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(0, -0.22, 0);
    skirt.receiveShadow = !isSoftwareGl;
    root.add(skirt);
    disposables.push(skirtGeo, skirtMat);
  } else {
    // Grounded architectural slab under interior rooms
    const slabGeo = new THREE.BoxGeometry(width * tileSize + 0.5, 0.25, height * tileSize + 0.5);
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x0f1522, roughness: 0.95, metalness: 0.0 });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.set(0, -0.14, 0);
    root.add(slab);
    disposables.push(slabGeo, slabMat);
  }

  const elevAt = (col: number, row: number): number => {
    if (col < 0 || col >= width || row < 0 || row >= height) return 0;
    if (buildingCellMask[row * width + col]) return 0;
    const rawTile = rawTiles[row]?.[col];
    if (isIndoor && row === height - 1 && rawTile === 'wall') {
      // Interior south foreground cutaway baseboard
      return 0.18;
    }
    const e = map.elevation[row * width + col] ?? 0;
    return e > 0 ? e : 0;
  };

  const terrainChunks = new Map<string, ChunkBuffers>();
  const waterChunks = new Map<string, ChunkBuffers>();

  const getChunk = (store: Map<string, ChunkBuffers>, col: number, row: number): ChunkBuffers => {
    const key = `${Math.floor(col / CHUNK_SIZE)}_${Math.floor(row / CHUNK_SIZE)}`;
    let b = store.get(key);
    if (!b) {
      b = createBuffers();
      store.set(key, b);
    }
    return b;
  };

  const treeCoords: Array<[number, number]> = [];
  const pineCoords: Array<[number, number]> = [];
  const lampCoords: Array<[number, number]> = [];
  const grassTuftCoords: Array<[number, number]> = [];
  const fenceCoords: Array<[number, number]> = [];
  const flowerCoords: Array<[number, number]> = [];
  const waterCoords: Array<[number, number]> = [];
  const lavaCoords: Array<[number, number]> = [];
  const snowCoords: Array<[number, number]> = [];
  const signCoords: Array<[number, number]> = [];

  // Interior furniture & special tile positions
  const tableCoords: Array<[number, number]> = [];
  const bedCoords: Array<[number, number]> = [];
  const pcCoords: Array<[number, number]> = [];
  const ballStandCoords: Array<[number, number]> = [];
  const counterCoords: Array<[number, number]> = [];
  const statueCoords: Array<[number, number]> = [];
  const stairsUpCoords: Array<[number, number]> = [];
  const stairsDownCoords: Array<[number, number]> = [];
  const healPadCoords: Array<[number, number]> = [];
  const exitRugCoords: Array<[number, number]> = [];

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const idx = row * width + col;
      const x0 = col * tileSize - halfW;
      const x1 = x0 + tileSize;
      const z0 = row * tileSize - halfH;
      const z1 = z0 + tileSize;
      const cx = (x0 + x1) * 0.5;
      const cz = (z0 + z1) * 0.5;
      const rawTile = rawTiles[row]?.[col] ?? 'grass';

      // Always render clean base ground beneath buildings and props
      const gGid = buildingCellMask[idx]
        ? VECTOR_TILE_GID.grass
        : (groundLayer[idx] ?? 0);

      if (gGid > 0) {
        const y = gGid === VECTOR_TILE_GID.bridge ? 0.04 : 0;
        const { u0, v0, u1, v1 } = getAtlasUvRect(gGid);
        const buf = getChunk(terrainChunks, col, row);
        pushQuad(buf, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0, 1, 0, u0, v0, u1, v1);

        if (!buildingCellMask[idx]) {
          if (rawTile === 'tree') treeCoords.push([cx, cz]);
          else if (rawTile === 'pine') pineCoords.push([cx, cz]);
          else if (rawTile === 'lamp') lampCoords.push([cx, cz]);
          else if (rawTile === 'tall_grass') grassTuftCoords.push([cx, cz]);
          else if (rawTile === 'fence') fenceCoords.push([cx, cz]);
          else if (rawTile === 'flowers') flowerCoords.push([cx, cz]);
          else if (rawTile === 'snow') snowCoords.push([cx, cz]);
          else if (rawTile === 'sign') signCoords.push([cx, cz]);
          else if (rawTile === 'table') tableCoords.push([cx, cz]);
          else if (rawTile === 'bed') bedCoords.push([cx, cz]);
          else if (rawTile === 'pc') pcCoords.push([cx, cz]);
          else if (rawTile === 'ball_stand') ballStandCoords.push([cx, cz]);
          else if (rawTile === 'counter') counterCoords.push([cx, cz]);
          else if (rawTile === 'statue') statueCoords.push([cx, cz]);
          else if (rawTile === 'stairs_up') stairsUpCoords.push([cx, cz]);
          else if (rawTile === 'stairs_down') stairsDownCoords.push([cx, cz]);
          else if (rawTile === 'heal_pad') healPadCoords.push([cx, cz]);
          else if (isIndoor && row === height - 1 && rawTile === 'rug') exitRugCoords.push([cx, cz]);
        }
      }

      const wGid = waterLayer[idx] ?? 0;
      if (wGid > 0) {
        const buf = getChunk(waterChunks, col, row);
        const y = -0.14;
        pushQuad(
          buf,
          [x0, y, z1],
          [x1, y, z1],
          [x1, y, z0],
          [x0, y, z0],
          0, 1, 0,
          col * 0.35, (height - row - 1) * 0.35,
          (col + 1) * 0.35, (height - row) * 0.35,
        );
        if (rawTile === 'water') waterCoords.push([cx, cz]);
        else if (rawTile === 'lava') lavaCoords.push([cx, cz]);
      }

      // Skip naive building cliff extrusion AND tiles replaced by sculpted 3D props
      const skipExtrude =
        buildingCellMask[idx] === 1 ||
        rawTile === 'table' ||
        rawTile === 'bed' ||
        rawTile === 'pc' ||
        rawTile === 'ball_stand' ||
        rawTile === 'counter' ||
        rawTile === 'statue' ||
        rawTile === 'stairs_up' ||
        rawTile === 'stairs_down';

      const cGid = cliffLayer[idx] ?? 0;
      const topY = elevAt(col, row);
      if (!skipExtrude && cGid > 0 && topY > 0) {
        const buf = getChunk(terrainChunks, col, row);
        // Clean parapet/cutaway top cap — NEVER baked windows!
        const topUv =
          isIndoor && rawTile === 'wall'
            ? getAtlasUvRect(EXTRA_WALL_GIDS.interiorWallCap)
            : rawTile === 'wall'
              ? getAtlasUvRect(EXTRA_WALL_GIDS.wallTopTrim)
              : getAtlasUvRect(cGid);
        pushQuad(buf, [x0, topY, z1], [x1, topY, z1], [x1, topY, z0], [x0, topY, z0], 0, 1, 0, topUv.u0, topUv.v0, topUv.u1, topUv.v1);

        const sideUv = getAtlasUvRect(resolveSideWallGid(cGid, isIndoor && rawTile === 'wall'));
        const nS = elevAt(col, row + 1);
        const nN = elevAt(col, row - 1);
        const nE = elevAt(col + 1, row);
        const nW = elevAt(col - 1, row);

        if (nS < topY) {
          pushQuad(buf, [x0, nS, z1], [x1, nS, z1], [x1, topY, z1], [x0, topY, z1], 0, 0, 1, sideUv.u0, sideUv.v0, sideUv.u1, sideUv.v1);
        }
        if (nN < topY) {
          pushQuad(buf, [x1, nN, z0], [x0, nN, z0], [x0, topY, z0], [x1, topY, z0], 0, 0, -1, sideUv.u0, sideUv.v0, sideUv.u1, sideUv.v1);
        }
        if (nE < topY) {
          pushQuad(buf, [x1, nE, z1], [x1, nE, z0], [x1, topY, z0], [x1, topY, z1], 1, 0, 0, sideUv.u0, sideUv.v0, sideUv.u1, sideUv.v1);
        }
        if (nW < topY) {
          pushQuad(buf, [x0, nW, z0], [x0, nW, z1], [x0, topY, z1], [x0, topY, z0], -1, 0, 0, sideUv.u0, sideUv.v0, sideUv.u1, sideUv.v1);
        }
      }
    }
  }

  let chunkCount = 0;
  for (const [key, buf] of terrainChunks) {
    if (buf.pos.length === 0) continue;
    const geo = finalizeGeometry(buf);
    const mesh = new THREE.Mesh(geo, groundMat);
    mesh.name = `terrain_chunk_${key}`;
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    root.add(mesh);
    disposables.push(geo);
    chunkCount += 1;
  }

  let waterMeshCount = 0;
  for (const [key, buf] of waterChunks) {
    if (buf.pos.length === 0) continue;
    const geo = finalizeGeometry(buf);
    const mesh = new THREE.Mesh(geo, waterMat);
    mesh.name = `water_chunk_${key}`;
    mesh.receiveShadow = !isSoftwareGl;
    root.add(mesh);
    disposables.push(geo);
    waterMeshCount += 1;
  }

  // ---------------------------------------------------------------------------
  // Parametric 3D Building Prefabs (flush w×3 body, upright recessed door, pitched roof)
  // ---------------------------------------------------------------------------
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc9,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.14,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x6b6f78,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.12,
  });
  const woodFrameMat = new THREE.MeshStandardMaterial({
    color: 0x4c321e,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.14,
  });
  const doorPanelMat = new THREE.MeshStandardMaterial({
    color: 0x7c4d2b,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.16,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.32,
    metalness: 0.86,
    envMapIntensity: 0.7,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.76,
    metalness: 0.12,
    envMapIntensity: 0.22,
  });
  const windowFrameMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c20,
    roughness: 0.82,
    metalness: 0.0,
  });
  const chimneyMat = new THREE.MeshStandardMaterial({
    color: 0x7c5a46,
    roughness: 0.94,
    metalness: 0.0,
  });
  disposables.push(brickMat, plinthMat, woodFrameMat, doorPanelMat, brassMat, awningMat, windowFrameMat, chimneyMat);

  const lampPositions: Array<[number, number, number]> = [];
  let propCount = 0;

  for (let i = 0; i < buildingFootprints.length; i += 1) {
    const b = buildingFootprints[i]!;
    const bw = b.width * tileSize;
    const bd = b.height * tileSize;
    const wallH = b.roofTile === 'roof_gym' ? 2.15 : 1.78;
    const ridgeH = b.roofTile === 'roof_gym' ? 1.18 : 0.95;
    const group = new THREE.Group();
    group.name = b.id;

    // Foundation plinth slightly proud of base wall
    const plinthGeo = new THREE.BoxGeometry(bw + 0.08, 0.22, bd + 0.08);
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(b.centerX, 0.11, b.centerZ);
    plinth.receiveShadow = !isSoftwareGl;
    group.add(plinth);
    disposables.push(plinthGeo);

    // Main cohesive building body (clean plain masonry — ZERO window spam!)
    const bodyGeo = new THREE.BoxGeometry(bw - 0.04, wallH, bd - 0.06);
    const body = new THREE.Mesh(bodyGeo, brickMat);
    body.position.set(b.centerX, wallH * 0.5, b.centerZ);
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = !isSoftwareGl;
    group.add(body);
    disposables.push(bodyGeo);

    // Pitched/gabled roof patched with Bayer 4×4 screen-door occlusion!
    const roofHex = getRoofColorHex(b.roofTile, palette);
    const roofMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(roofHex),
      roughness: 0.72,
      metalness: b.roofTile === 'roof_lab' || b.roofTile === 'roof_gym' ? 0.16 : 0.04,
      envMapIntensity: 0.25,
    });
    const bayerHandle = patchMaterialWithBayerOcclusion(roofMat, 0);
    const roofGeo = buildPitchedRoofGeometry(bw, bd, ridgeH, 0.22);
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.position.set(b.centerX, wallH - 0.02, b.centerZ);
    roofMesh.castShadow = !isSoftwareGl;
    roofMesh.receiveShadow = !isSoftwareGl;
    group.add(roofMesh);
    disposables.push(roofGeo, roofMat);

    // Ridge beam cap
    const ridgeGeo = new THREE.BoxGeometry(bw + 0.48, 0.12, 0.16);
    const ridgeMesh = new THREE.Mesh(ridgeGeo, woodFrameMat);
    ridgeMesh.position.set(b.centerX, wallH + ridgeH - 0.02, b.centerZ);
    group.add(ridgeMesh);
    disposables.push(ridgeGeo);

    occluders.push({
      minX: b.minX - 0.3,
      maxX: b.maxX + 0.3,
      minY: wallH * 0.5,
      maxY: wallH + ridgeH + 0.2,
      minZ: b.minZ - 0.3,
      maxZ: b.maxZ + 0.3,
      handle: bayerHandle,
      currentFade: 0,
    });

    // Building emblem plaque mounted on the front roof slope
    const emblemGeo = new THREE.BoxGeometry(0.95, 0.32, 0.09);
    const emblemColor =
      b.roofTile === 'roof_center' ? 0xf8fafc : b.roofTile === 'roof_gym' ? 0xfacc15 : b.roofTile === 'roof_lab' ? 0x38bdf8 : 0xfde047;
    const emblemMat = new THREE.MeshBasicMaterial({ color: emblemColor, toneMapped: false });
    const emblem = new THREE.Mesh(emblemGeo, emblemMat);
    emblem.position.set(b.centerX, wallH + 0.36, b.facadeZ + 0.04);
    emblem.rotation.x = -0.35;
    group.add(emblem);
    disposables.push(emblemGeo, emblemMat);

    // Upright recessed door on south facade (`y = 0 → 1.15`) + threshold step + awning + spill light
    if (b.doorWorldX !== null) {
      const dx = b.doorWorldX;
      const fz = b.maxZ;

      const stepGeo = new THREE.BoxGeometry(1.12, 0.06, 0.42);
      const stepMesh = new THREE.Mesh(stepGeo, plinthMat);
      stepMesh.position.set(dx, 0.03, fz + 0.16);
      stepMesh.receiveShadow = !isSoftwareGl;
      group.add(stepMesh);

      const frameGeo = new THREE.BoxGeometry(0.92, 1.18, 0.12);
      const frame = new THREE.Mesh(frameGeo, woodFrameMat);
      frame.position.set(dx, 0.59, fz - 0.01);
      group.add(frame);

      const doorGeo = new THREE.BoxGeometry(0.72, 1.06, 0.08);
      const door = new THREE.Mesh(doorGeo, doorPanelMat);
      door.position.set(dx, 0.55, fz + 0.015);
      group.add(door);

      const knobGeo = new THREE.SphereGeometry(0.055, 6, 6);
      const knob = new THREE.Mesh(knobGeo, brassMat);
      knob.position.set(dx + 0.22, 0.52, fz + 0.075);
      group.add(knob);

      const awningGeo = new THREE.BoxGeometry(1.16, 0.09, 0.38);
      const awning = new THREE.Mesh(awningGeo, awningMat);
      awning.position.set(dx, 1.24, fz + 0.14);
      awning.rotation.x = 0.22;
      group.add(awning);

      // Subtle warm doorway spill light visible at Dusk/Night
      const spillMat = new THREE.MeshBasicMaterial({
        color: 0xffd185,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
        depthWrite: false,
      });
      windowGlowMats.push(spillMat);
      const spillGeo = new THREE.PlaneGeometry(0.84, 0.52);
      spillGeo.rotateX(-Math.PI / 2);
      const spill = new THREE.Mesh(spillGeo, spillMat);
      spill.position.set(dx, 0.025, fz + 0.36);
      group.add(spill);

      // Register door lantern accent pool when nighttime kicks in
      lampPositions.push([dx, 1.38, fz + 0.32]);
      disposables.push(stepGeo, frameGeo, doorGeo, knobGeo, awningGeo, spillGeo, spillMat);
    }

    // Deliberately placed facade windows flanking the door + charming flower boxes
    const winGeo = new THREE.BoxGeometry(0.68, 0.54, 0.08);
    const paneGeo = new THREE.PlaneGeometry(0.54, 0.4);
    const winPaneMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      toneMapped: false,
    });
    windowGlowMats.push(winPaneMat);
    const flowerBoxGeo = new THREE.BoxGeometry(0.7, 0.14, 0.18);
    const flowerTopGeo = new THREE.BoxGeometry(0.58, 0.08, 0.12);
    const flowerTopMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.8 });
    disposables.push(winGeo, paneGeo, winPaneMat, flowerBoxGeo, flowerTopGeo, flowerTopMat);

    const winOffsets: number[] = [];
    for (let c = 0; c < b.width; c += 1) {
      const wx = b.minX + (c + 0.5) * tileSize;
      if (b.doorWorldX !== null && Math.abs(wx - b.doorWorldX) < 0.9) continue;
      if (c === 0 || c === b.width - 1 || b.width >= 6) winOffsets.push(wx);
    }
    for (const wx of winOffsets) {
      const wf = new THREE.Mesh(winGeo, windowFrameMat);
      wf.position.set(wx, 0.98, b.maxZ - 0.01);
      group.add(wf);
      const pane = new THREE.Mesh(paneGeo, winPaneMat);
      pane.position.set(wx, 0.98, b.maxZ + 0.036);
      group.add(pane);
      if (b.roofTile === 'roof_home' || b.roofTile === 'roof_house') {
        const box = new THREE.Mesh(flowerBoxGeo, woodFrameMat);
        box.position.set(wx, 0.65, b.maxZ + 0.07);
        const petals = new THREE.Mesh(flowerTopGeo, flowerTopMat);
        petals.position.set(wx, 0.75, b.maxZ + 0.07);
        group.add(box, petals);
      }
    }

    // Chimney + gentle rising smoke puffs on residential homes
    if (b.roofTile === 'roof_home' || b.roofTile === 'roof_house') {
      const chimX = b.maxX - 0.75;
      const chimY = wallH + ridgeH * 0.65;
      const chimZ = b.centerZ - 0.35;
      const chimGeo = new THREE.BoxGeometry(0.38, 0.72, 0.38);
      const chim = new THREE.Mesh(chimGeo, chimneyMat);
      chim.position.set(chimX, chimY, chimZ);
      chim.castShadow = !isSoftwareGl;
      group.add(chim);
      disposables.push(chimGeo);

      const puffGeo = new THREE.DodecahedronGeometry(0.16, 0);
      const puffMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      disposables.push(puffGeo, puffMat);
      for (let p = 0; p < 3; p += 1) {
        const puff = new THREE.Mesh(puffGeo, puffMat);
        puff.position.set(chimX, chimY + 0.45 + p * 0.35, chimZ);
        group.add(puff);
        smokePuffs.push({
          mesh: puff,
          baseX: chimX,
          baseY: chimY + 0.45,
          baseZ: chimZ,
          phase: p / 3 + i * 0.17,
          speed: 0.38 + (i % 3) * 0.06,
        });
      }
    }

    root.add(group);
    propCount += 1;
  }

  // ---------------------------------------------------------------------------
  // Composite 3D Interior Furniture Props (replaces flat gray #94a3b8 squares)
  // ---------------------------------------------------------------------------
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    parent.add(m);
    disposables.push(g);
    return m;
  };

  if (
    tableCoords.length +
      bedCoords.length +
      pcCoords.length +
      ballStandCoords.length +
      counterCoords.length +
      statueCoords.length +
      stairsUpCoords.length +
      stairsDownCoords.length +
      healPadCoords.length +
      exitRugCoords.length +
      signCoords.length >
    0
  ) {
    const oakMat = new THREE.MeshStandardMaterial({ color: 0x8b5e34, roughness: 0.85, metalness: 0.0 });
    const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.9, metalness: 0.0 });
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92, metalness: 0.0 });
    const blanketMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.9, metalness: 0.0 });
    const pcCaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
    const pcScreenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
    const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.08 });
    const counterBaseMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7, metalness: 0.05 });
    const stonePropMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.06 });
    const healPinkMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4, metalness: 0.1 });
    const exitGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    disposables.push(
      oakMat,
      darkOakMat,
      mattressMat,
      blanketMat,
      pcCaseMat,
      pcScreenMat,
      counterTopMat,
      counterBaseMat,
      stonePropMat,
      healPinkMat,
      exitGlowMat,
    );

    for (const [tx, tz] of tableCoords) {
      addBox(root, 0.92, 0.1, 0.74, tx, 0.58, tz, oakMat);
      addBox(root, 0.1, 0.54, 0.1, tx - 0.36, 0.27, tz - 0.27, darkOakMat);
      addBox(root, 0.1, 0.54, 0.1, tx + 0.36, 0.27, tz - 0.27, darkOakMat);
      addBox(root, 0.1, 0.54, 0.1, tx - 0.36, 0.27, tz + 0.27, darkOakMat);
      addBox(root, 0.1, 0.54, 0.1, tx + 0.36, 0.27, tz + 0.27, darkOakMat);
      propCount += 1;
    }

    for (const [bx, bz] of bedCoords) {
      addBox(root, 0.88, 0.26, 0.94, bx, 0.13, bz, darkOakMat);
      addBox(root, 0.8, 0.18, 0.86, bx, 0.33, bz, mattressMat);
      addBox(root, 0.82, 0.12, 0.52, bx, 0.4, bz + 0.16, blanketMat);
      addBox(root, 0.52, 0.12, 0.24, bx, 0.44, bz - 0.24, mattressMat);
      propCount += 1;
    }

    for (const [px, pz] of pcCoords) {
      addBox(root, 0.84, 0.52, 0.62, px, 0.26, pz, darkOakMat);
      addBox(root, 0.64, 0.48, 0.42, px, 0.76, pz - 0.05, pcCaseMat);
      addBox(root, 0.5, 0.32, 0.04, px, 0.78, pz + 0.17, pcScreenMat);
      addBox(root, 0.5, 0.05, 0.18, px, 0.54, pz + 0.22, mattressMat);
      lampPositions.push([px, 0.95, pz + 0.45]);
      propCount += 1;
    }

    for (const [sx, sz] of ballStandCoords) {
      addBox(root, 0.92, 0.6, 0.72, sx, 0.3, sz, oakMat);
      addBox(root, 0.62, 0.06, 0.46, sx, 0.63, sz, stonePropMat);
      propCount += 1;
    }

    for (const [cx, cz] of counterCoords) {
      addBox(root, 1.0, 0.74, 0.82, cx, 0.37, cz, counterBaseMat);
      addBox(root, 1.04, 0.12, 0.9, cx, 0.78, cz, counterTopMat);
      propCount += 1;
    }

    for (const [sx, sz] of statueCoords) {
      addBox(root, 0.74, 0.32, 0.74, sx, 0.16, sz, stonePropMat);
      addBox(root, 0.46, 0.92, 0.46, sx, 0.78, sz, stonePropMat);
      addBox(root, 0.58, 0.14, 0.58, sx, 1.28, sz, counterTopMat);
      propCount += 1;
    }

    for (const [sx, sz] of stairsUpCoords) {
      for (let s = 0; s < 4; s += 1) {
        addBox(root, 0.88, 0.14 + s * 0.12, 0.22, sx, (0.14 + s * 0.12) * 0.5, sz + 0.33 - s * 0.22, oakMat);
      }
      propCount += 1;
    }

    for (const [sx, sz] of stairsDownCoords) {
      for (let s = 0; s < 4; s += 1) {
        addBox(root, 0.88, 0.52 - s * 0.11, 0.22, sx, (0.52 - s * 0.11) * 0.5, sz - 0.33 + s * 0.22, darkOakMat);
      }
      propCount += 1;
    }

    for (const [hx, hz] of healPadCoords) {
      addBox(root, 0.86, 0.16, 0.86, hx, 0.08, hz, counterTopMat);
      addBox(root, 0.66, 0.08, 0.66, hx, 0.18, hz, healPinkMat);
      const bMat = new THREE.MeshBasicMaterial({ color: 0xfde047, toneMapped: false });
      healBulbMats.push(bMat);
      const bGeo = new THREE.SphereGeometry(0.08, 8, 8);
      const b1 = new THREE.Mesh(bGeo, bMat);
      b1.position.set(hx - 0.2, 0.28, hz);
      const b2 = new THREE.Mesh(bGeo, bMat);
      b2.position.set(hx + 0.2, 0.28, hz);
      root.add(b1, b2);
      disposables.push(bMat, bGeo);
      propCount += 1;
    }

    for (const [rx, rz] of exitRugCoords) {
      // Crisp glowing exit chevron arrow pointing south out of the room
      const triGeo = new THREE.ConeGeometry(0.24, 0.36, 3);
      triGeo.rotateX(Math.PI / 2);
      const chev = new THREE.Mesh(triGeo, exitGlowMat);
      chev.position.set(rx, 0.08, rz + 0.12);
      root.add(chev);
      exitChevronMeshes.push(chev);
      disposables.push(triGeo);
    }

    for (const [sx, sz] of signCoords) {
      addBox(root, 0.12, 0.64, 0.12, sx, 0.32, sz, darkOakMat);
      addBox(root, 0.72, 0.42, 0.1, sx, 0.66, sz, oakMat);
      addBox(root, 0.6, 0.3, 0.12, sx, 0.66, sz + 0.01, counterTopMat);
      propCount += 1;
    }
  }

  // Reusable temp transform helpers (build time only)
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const foliageGroups: THREE.InstancedMesh[] = [];
  let lampGlobeMat: THREE.MeshBasicMaterial | null = null;

  // Composite 3-part deciduous trees with Bayer 4×4 occlusion fade on canopies!
  const isSakuraTown = map.id === 'town_8' || map.name.toLowerCase().includes('crimson');
  if (treeCoords.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.68, 6);
    trunkGeo.translate(0, 0.34, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.15 });
    const leafGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.18 });
    const crownGeo = new THREE.DodecahedronGeometry(0.32, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.18 });
    const canopyFade = patchMaterialWithBayerOcclusion(leafMat, 0);
    const crownFade = patchMaterialWithBayerOcclusion(crownMat, 0);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const lowers = new THREE.InstancedMesh(leafGeo, leafMat, treeCoords.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
    trunks.castShadow = !isSoftwareGl;
    lowers.castShadow = !isSoftwareGl;
    lowers.receiveShadow = !isSoftwareGl;
    crowns.castShadow = !isSoftwareGl;

    const baseLeaf = new THREE.Color(isSakuraTown ? '#f9a8d4' : palette.treeLeaf);
    const darkLeaf = new THREE.Color(isSakuraTown ? '#be185d' : palette.treeDark);

    for (let i = 0; i < treeCoords.length; i += 1) {
      const [tx, tz] = treeCoords[i]!;
      const r = seededUnit(Math.round(tx * 10), Math.round(tz * 10), 11);
      const sc = 0.88 + r * 0.24;

      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, r * Math.PI * 2, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 0.82 * sc, tz);
      dummy.scale.set(sc * 1.05, sc * 0.9, sc * 1.05);
      dummy.updateMatrix();
      lowers.setMatrixAt(i, dummy.matrix);
      colorTmp.copy(darkLeaf).lerp(baseLeaf, 0.4 + r * 0.45);
      lowers.setColorAt(i, colorTmp);

      dummy.position.set(tx, 1.24 * sc, tz);
      dummy.scale.set(sc * 0.92, sc * 0.82, sc * 0.92);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
      colorTmp.copy(baseLeaf).multiplyScalar(1.04 + r * 0.14);
      crowns.setColorAt(i, colorTmp);

      occluders.push({
        minX: tx - 0.52 * sc,
        maxX: tx + 0.52 * sc,
        minY: 0.45 * sc,
        maxY: 1.68 * sc,
        minZ: tz - 0.52 * sc,
        maxZ: tz + 0.52 * sc,
        handle: canopyFade,
        currentFade: 0,
      });
    }
    trunks.computeBoundingSphere();
    lowers.computeBoundingSphere();
    crowns.computeBoundingSphere();
    root.add(trunks, lowers, crowns);
    foliageGroups.push(crowns);
    // Keep crownFade synced with canopyFade
    const origCanopyUniform = canopyFade.uniform;
    Object.defineProperty(canopyFade, 'uniform', {
      get: () => origCanopyUniform,
    });
    // Also fade crowns gently whenever canopy fades (updated below via paired ref)
    occluders.push({
      minX: -999,
      maxX: -998,
      minY: -999,
      maxY: -998,
      minZ: -999,
      maxZ: -998,
      handle: crownFade,
      currentFade: 0,
    });
    disposables.push(trunkGeo, trunkMat, leafGeo, leafMat, crownGeo, crownMat);
    propCount += treeCoords.length;
  }

  // Composite 3-part pines (trunk + 2 conical tiers) with Bayer occlusion
  if (pineCoords.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.65, 6);
    trunkGeo.translate(0, 0.325, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.15 });
    const tierGeo = new THREE.ConeGeometry(0.52, 0.95, 7);
    const tierMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.18 });
    const tierFade = patchMaterialWithBayerOcclusion(tierMat, 0);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCoords.length);
    const lowerTiers = new THREE.InstancedMesh(tierGeo, tierMat, pineCoords.length);
    const upperTiers = new THREE.InstancedMesh(tierGeo, tierMat, pineCoords.length);
    trunks.castShadow = !isSoftwareGl;
    lowerTiers.castShadow = !isSoftwareGl;
    upperTiers.castShadow = !isSoftwareGl;

    const baseLeaf = new THREE.Color(palette.treeDark);
    const brightLeaf = new THREE.Color(palette.treeLeaf);

    for (let i = 0; i < pineCoords.length; i += 1) {
      const [px, pz] = pineCoords[i]!;
      const r = seededUnit(Math.round(px * 10), Math.round(pz * 10), 23);
      const sc = 0.88 + r * 0.26;

      dummy.position.set(px, 0, pz);
      dummy.rotation.set(0, r * Math.PI, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 0.92 * sc, pz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      lowerTiers.setMatrixAt(i, dummy.matrix);
      lowerTiers.setColorAt(i, baseLeaf);

      dummy.position.set(px, 1.48 * sc, pz);
      dummy.scale.set(sc * 0.72, sc * 0.82, sc * 0.72);
      dummy.updateMatrix();
      upperTiers.setMatrixAt(i, dummy.matrix);
      colorTmp.copy(baseLeaf).lerp(brightLeaf, 0.55 + r * 0.25);
      upperTiers.setColorAt(i, colorTmp);

      occluders.push({
        minX: px - 0.5 * sc,
        maxX: px + 0.5 * sc,
        minY: 0.4 * sc,
        maxY: 1.9 * sc,
        minZ: pz - 0.5 * sc,
        maxZ: pz + 0.5 * sc,
        handle: tierFade,
        currentFade: 0,
      });
    }
    trunks.computeBoundingSphere();
    lowerTiers.computeBoundingSphere();
    upperTiers.computeBoundingSphere();
    root.add(trunks, lowerTiers, upperTiers);
    disposables.push(trunkGeo, trunkMat, tierGeo, tierMat);
    propCount += pineCoords.length;
  }

  // Composite 3-part warm streetlamps
  if (lampCoords.length > 0) {
    const postGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.45, 6);
    postGeo.translate(0, 0.725, 0);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.78, envMapIntensity: 0.85 });
    const globeGeo = new THREE.BoxGeometry(0.24, 0.28, 0.24);
    const globeMat = new THREE.MeshBasicMaterial({ color: 0xffc66e, toneMapped: false });
    lampGlobeMat = globeMat;
    const capGeo = new THREE.ConeGeometry(0.22, 0.16, 4);

    const posts = new THREE.InstancedMesh(postGeo, postMat, lampCoords.length);
    const globes = new THREE.InstancedMesh(globeGeo, globeMat, lampCoords.length);
    const caps = new THREE.InstancedMesh(capGeo, postMat, lampCoords.length);
    posts.castShadow = !isSoftwareGl;

    for (let i = 0; i < lampCoords.length; i += 1) {
      const [lx, lz] = lampCoords[i]!;
      lampPositions.push([lx, 1.56, lz]);
      dummy.position.set(lx, 0, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      posts.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 1.56, lz);
      dummy.updateMatrix();
      globes.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 1.78, lz);
      dummy.rotation.set(0, Math.PI * 0.25, 0);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    }
    posts.computeBoundingSphere();
    globes.computeBoundingSphere();
    caps.computeBoundingSphere();
    root.add(posts, globes, caps);
    disposables.push(postGeo, postMat, globeGeo, globeMat, capGeo);
    propCount += lampCoords.length;
  }

  // Tall-grass crossed cards
  if (grassTuftCoords.length > 0) {
    const tuftGeo = new THREE.PlaneGeometry(0.86, 0.44);
    tuftGeo.translate(0, 0.22, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.18,
      side: THREE.DoubleSide,
    });
    const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, grassTuftCoords.length * 2);
    const darkG = new THREE.Color(palette.tallGrass);
    const tipG = new THREE.Color(palette.tallGrassTip);
    let k = 0;
    for (let i = 0; i < grassTuftCoords.length; i += 1) {
      const [gx, gz] = grassTuftCoords[i]!;
      const r = seededUnit(Math.round(gx * 10), Math.round(gz * 10), 47);
      dummy.position.set(gx, 0, gz + 0.14);
      dummy.rotation.set(0, (r - 0.5) * 0.3, 0);
      dummy.scale.set(0.95 + r * 0.15, 0.85 + r * 0.3, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
      colorTmp.copy(darkG).lerp(tipG, 0.45 + r * 0.35);
      inst.setColorAt(k, colorTmp);
      k += 1;

      dummy.position.set(gx + (r - 0.5) * 0.15, 0, gz - 0.1);
      dummy.rotation.set(0, Math.PI * 0.32 + r * 0.3, 0);
      dummy.scale.set(0.85, 0.72 + r * 0.25, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
      colorTmp.copy(darkG).lerp(tipG, 0.25 + r * 0.3);
      inst.setColorAt(k, colorTmp);
      k += 1;
    }
    inst.computeBoundingSphere();
    root.add(inst);
    disposables.push(tuftGeo, tuftMat);
    propCount += grassTuftCoords.length;
  }

  // Timber fences
  if (fenceCoords.length > 0) {
    const railGeo = new THREE.BoxGeometry(0.98, 0.12, 0.12);
    const postGeo = new THREE.BoxGeometry(0.14, 0.62, 0.14);
    postGeo.translate(0, 0.31, 0);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d633c, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.16 });
    const rails = new THREE.InstancedMesh(railGeo, woodMat, fenceCoords.length * 2);
    const posts = new THREE.InstancedMesh(postGeo, woodMat, fenceCoords.length * 2);
    rails.castShadow = !isSoftwareGl;
    posts.castShadow = !isSoftwareGl;
    let rIdx = 0;
    for (let i = 0; i < fenceCoords.length; i += 1) {
      const [fx, fz] = fenceCoords[i]!;
      dummy.position.set(fx, 0.22, fz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rails.setMatrixAt(rIdx, dummy.matrix);
      dummy.position.set(fx, 0.44, fz);
      dummy.updateMatrix();
      rails.setMatrixAt(rIdx + 1, dummy.matrix);

      dummy.position.set(fx - 0.36, 0, fz);
      dummy.updateMatrix();
      posts.setMatrixAt(rIdx, dummy.matrix);
      dummy.position.set(fx + 0.36, 0, fz);
      dummy.updateMatrix();
      posts.setMatrixAt(rIdx + 1, dummy.matrix);
      rIdx += 2;
    }
    rails.computeBoundingSphere();
    posts.computeBoundingSphere();
    root.add(rails, posts);
    disposables.push(railGeo, postGeo, woodMat);
    propCount += fenceCoords.length;
  }

  // Wildflowers
  if (flowerCoords.length > 0) {
    const budGeo = new THREE.BoxGeometry(0.12, 0.1, 0.12);
    budGeo.translate(0, 0.05, 0);
    const budMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.0, envMapIntensity: 0.18 });
    const buds = new THREE.InstancedMesh(budGeo, budMat, flowerCoords.length * 2);
    const swatches = [0xfacc15, 0xfb7185, 0xf8fafc, 0x38bdf8];
    let k = 0;
    for (let i = 0; i < flowerCoords.length; i += 1) {
      const [fx, fz] = flowerCoords[i]!;
      for (let j = 0; j < 2; j += 1) {
        const r = seededUnit(i, j, 89);
        dummy.position.set(fx + (r - 0.5) * 0.62, 0, fz + (seededUnit(j, i, 97) - 0.5) * 0.62);
        dummy.rotation.set(0, r * Math.PI, 0);
        dummy.scale.setScalar(0.85 + r * 0.35);
        dummy.updateMatrix();
        buds.setMatrixAt(k, dummy.matrix);
        colorTmp.setHex(swatches[(i + j) % swatches.length]!);
        buds.setColorAt(k, colorTmp);
        k += 1;
      }
    }
    buds.computeBoundingSphere();
    root.add(buds);
    disposables.push(budGeo, budMat);
  }

  // Water lily pads (calm ponds & lakes)
  if (waterCoords.length > 0) {
    const lilySpots = waterCoords.filter(([x, z]) => seededUnit(Math.round(x * 10), Math.round(z * 10), 131) > 0.76);
    if (lilySpots.length > 0) {
      const padGeo = new THREE.CircleGeometry(0.18, 7);
      padGeo.rotateX(-Math.PI / 2);
      const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
      const pads = new THREE.InstancedMesh(padGeo, padMat, lilySpots.length);
      for (let i = 0; i < lilySpots.length; i += 1) {
        const [lx, lz] = lilySpots[i]!;
        dummy.position.set(lx, -0.125, lz);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.setScalar(0.85 + seededUnit(i, 2, 137) * 0.35);
        dummy.updateMatrix();
        pads.setMatrixAt(i, dummy.matrix);
      }
      pads.computeBoundingSphere();
      root.add(pads);
      disposables.push(padGeo, padMat);
    }
  }

  // Lava bubble pops (volcanic towns & gyms)
  if (lavaCoords.length > 0) {
    const bubGeo = new THREE.SphereGeometry(0.12, 6, 5);
    const bubMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false });
    disposables.push(bubGeo, bubMat);
    const sampleCount = Math.min(8, lavaCoords.length);
    for (let i = 0; i < sampleCount; i += 1) {
      const idx = Math.floor((i * lavaCoords.length) / sampleCount);
      const [lx, lz] = lavaCoords[idx]!;
      const mesh = new THREE.Mesh(bubGeo, bubMat);
      mesh.position.set(lx, -0.13, lz);
      root.add(mesh);
      lavaBubbles.push({ mesh, phase: i * 1.2, baseY: -0.13 });
    }
  }

  // Snow crystal sparkles
  if (snowCoords.length > 0) {
    const sparkSpots = snowCoords.filter(([x, z]) => seededUnit(Math.round(x * 10), Math.round(z * 10), 149) > 0.7);
    if (sparkSpots.length > 0) {
      const sGeo = new THREE.OctahedronGeometry(0.055, 0);
      const sMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, toneMapped: false });
      const spMesh = new THREE.InstancedMesh(sGeo, sMat, sparkSpots.length);
      for (let i = 0; i < sparkSpots.length; i += 1) {
        const [sx, sz] = sparkSpots[i]!;
        dummy.position.set(sx, 0.03, sz);
        dummy.rotation.set(0, i, 0);
        dummy.scale.setScalar(0.8 + (i % 3) * 0.25);
        dummy.updateMatrix();
        spMesh.setMatrixAt(i, dummy.matrix);
      }
      spMesh.computeBoundingSphere();
      root.add(spMesh);
      disposables.push(sGeo, sMat);
    }
  }

  // Drifting Town 8 Sakura petals
  let petalMesh: THREE.InstancedMesh | null = null;
  const petals: FloatingPetal[] = [];
  if (isSakuraTown) {
    const pCount = isSoftwareGl ? 14 : 28;
    const pGeo = new THREE.PlaneGeometry(0.11, 0.07);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xfbcfe8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    petalMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
    petalMesh.frustumCulled = false;
    for (let i = 0; i < pCount; i += 1) {
      petals.push({
        x: (seededUnit(i, 1, 211) - 0.5) * width,
        y: 0.4 + seededUnit(i, 2, 211) * 3.2,
        z: (seededUnit(i, 3, 211) - 0.5) * height,
        speed: 0.45 + seededUnit(i, 4, 211) * 0.4,
        phase: seededUnit(i, 5, 211) * Math.PI * 2,
      });
    }
    root.add(petalMesh);
    disposables.push(pGeo, pMat);
  }

  const _lampTint = new THREE.Color(0xffc66e);
  const _winDayColor = new THREE.Color(0x6495c4);
  const _winNightColor = new THREE.Color(0xffd27a);
  const _winTmp = new THREE.Color();

  // Deduplicated unique Bayer handles so shared tree/pine handles get the strongest needed fade each frame
  const _handleMaxFade = new Map<BayerFadeHandle, number>();

  return {
    root,
    atlas,
    chunkCount,
    waterMeshCount,
    propCount,
    buildingCount: buildingFootprints.length,
    lampPositions,
    setPracticalIntensity: (multiplier: number, colorHex: string) => {
      const m = Math.max(0, Math.min(1.2, multiplier));
      if (lampGlobeMat) {
        _lampTint.set(colorHex);
        const hdrGain = 0.48 + m * 1.42;
        lampGlobeMat.color.copy(_lampTint).multiplyScalar(hdrGain);
      }
      // Dusk/Night warm window glazing & doorway floor spill pools
      _winTmp.copy(_winDayColor).lerp(_winNightColor, Math.min(1, m * 1.35));
      for (let i = 0; i < windowGlowMats.length; i += 1) {
        const wm = windowGlowMats[i]!;
        if (wm.transparent) {
          wm.opacity = Math.min(0.36, m * 0.4);
        } else {
          wm.color.copy(_winTmp);
        }
      }
    },
    updateWater: (elapsedSec: number) => {
      atlas.waterTexture.offset.x = Math.sin(elapsedSec * 0.55) * 0.09;
      atlas.waterTexture.offset.y = (elapsedSec * 0.14) % 1;

      for (let i = 0; i < lavaBubbles.length; i += 1) {
        const lb = lavaBubbles[i]!;
        const s = 0.4 + 0.8 * Math.max(0, Math.sin(elapsedSec * 2.4 + lb.phase));
        lb.mesh.scale.setScalar(s);
        lb.mesh.position.y = lb.baseY + Math.max(0, Math.sin(elapsedSec * 2.4 + lb.phase)) * 0.09;
      }
      for (let i = 0; i < healBulbMats.length; i += 1) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4.5 + i);
        healBulbMats[i]!.color.setHex(pulse > 0.5 ? 0xfde047 : 0xf472b6);
      }
      for (let i = 0; i < exitChevronMeshes.length; i += 1) {
        exitChevronMeshes[i]!.position.y = 0.07 + Math.sin(elapsedSec * 5.2 + i) * 0.025;
      }
    },
    updateFoliage: (elapsedSec: number, windMultiplier = 1.0) => {
      const freq = 1.1 + Math.min(2.5, (windMultiplier - 1.0) * 0.65);
      const amp = 0.008 * windMultiplier;
      for (let i = 0; i < foliageGroups.length; i += 1) {
        foliageGroups[i]!.rotation.z = Math.sin(elapsedSec * freq + i) * amp;
      }
      // Chimney smoke puffs rising gently
      for (let i = 0; i < smokePuffs.length; i += 1) {
        const sp = smokePuffs[i]!;
        const t = (elapsedSec * sp.speed + sp.phase) % 1;
        sp.mesh.position.set(
          sp.baseX + Math.sin(elapsedSec * 1.4 + sp.phase * 6) * 0.14 + t * 0.32 * windMultiplier,
          sp.baseY + t * 1.15,
          sp.baseZ,
        );
        sp.mesh.scale.setScalar(0.55 + t * 0.9);
      }
      // Town 8 sakura petals
      if (petalMesh) {
        for (let i = 0; i < petals.length; i += 1) {
          const p = petals[i]!;
          const y = 3.2 - ((elapsedSec * p.speed + p.phase) % 3.2);
          const x = p.x + Math.sin(elapsedSec * 1.1 + p.phase) * 0.65 * windMultiplier;
          const z = p.z + Math.cos(elapsedSec * 0.8 + p.phase) * 0.45;
          _occDummy.position.set(x, y, z);
          _occDummy.rotation.set(elapsedSec * 1.5 + p.phase, elapsedSec * 2 + p.phase, 0);
          _occDummy.scale.setScalar(1);
          _occDummy.updateMatrix();
          petalMesh.setMatrixAt(i, _occDummy.matrix);
        }
        petalMesh.instanceMatrix.needsUpdate = true;
      }
    },
    updateOcclusion: (camera: THREE.Camera, targetX: number, targetZ: number, dt: number) => {
      if (occluders.length === 0) return;
      camera.getWorldPosition(_occCamPos);
      _occRay.set(targetX - _occCamPos.x, 0.72 - _occCamPos.y, targetZ - _occCamPos.z);

      _handleMaxFade.clear();
      const smooth = 1 - Math.exp(-10 * Math.max(0.001, dt));
      for (let i = 0; i < occluders.length; i += 1) {
        const o = occluders[i]!;
        const hit =
          o.maxX > -900 &&
          rayHitsExpandedBox(
            _occCamPos.x,
            _occCamPos.y,
            _occCamPos.z,
            _occRay.x,
            _occRay.y,
            _occRay.z,
            o.minX,
            o.maxX,
            o.minY,
            o.maxY,
            o.minZ,
            o.maxZ,
          );
        const goal = hit ? 0.72 : 0.0;
        const prev = _handleMaxFade.get(o.handle) ?? 0;
        if (goal > prev) _handleMaxFade.set(o.handle, goal);
      }
      for (const [handle, goal] of _handleMaxFade) {
        handle.uniform.value = THREE.MathUtils.lerp(handle.uniform.value, goal, smooth);
      }
      // Keep tree crown material synced with main canopy fade when present
      for (let i = 0; i < occluders.length; i += 1) {
        const o = occluders[i]!;
        if (o.maxX <= -900 && i > 0) {
          o.handle.uniform.value = occluders[i - 1]!.handle.uniform.value;
        }
      }
    },
    dispose: () => {
      atlas.dispose();
      for (let i = 0; i < disposables.length; i += 1) {
        disposables[i]!.dispose();
      }
      disposables.length = 0;
    },
  };
}

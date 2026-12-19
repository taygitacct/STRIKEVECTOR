/**
 * Chunk-merged 3D HD-2D diorama map builder (`src/render3d/TileChunkBuilder.ts`).
 *
 * Implements Guide 01 production rules & `threejs/SKILL.md` standards:
 * - Merges ground, water, and cliff faces into `16×16` `BufferGeometry` chunks
 *   (dramatically reducing draw calls vs. 1 mesh per tile).
 * - Uses **separate top cap vs. vertical side wall UVs** with half-texel inset,
 *   omits `-Y` bottom faces and hidden shared internal cliff faces.
 * - Real repeating water texture (`wrapS = wrapT = RepeatWrapping`) so
 *   `updateWater(elapsed)` scrolls actual ripples (avoids Verified Gotcha #1).
 * - Multi-part procedural 3D props (trees, pines, streetlamps, tall-grass tufts,
 *   fences, warm lantern bulbs) built as `THREE.InstancedMesh` batches with
 *   subtle `±10%` scale/tint variation and grounded bottom-center pivots.
 * - Tracks every GPU resource for deterministic `dispose()` on map changes.
 */

import * as THREE from 'three';
import type { TownThemePalette } from '../game/vectormonTypes';
import type { TileMapData } from '../sim/contracts';
import { VECTOR_TILE_GID } from '../sim/vectormonMapAdapter';
import {
  createProceduralTileAtlas,
  getAtlasUvRect,
  resolveSideWallGid,
  type TileAtlasBundle,
} from './proceduralPixelAtlas';

export const CHUNK_SIZE = 16;

export interface BuiltTileMap3D {
  root: THREE.Group;
  atlas: TileAtlasBundle;
  chunkCount: number;
  waterMeshCount: number;
  propCount: number;
  lampPositions: Array<[number, number, number]>;
  setPracticalIntensity: (multiplier: number, colorHex: string) => void;
  updateWater: (elapsedSec: number) => void;
  updateFoliage: (elapsedSec: number, windMultiplier?: number) => void;
  dispose: () => void;
}

interface ChunkBuffers {
  pos: number[];
  norm: number[];
  uv: number[];
  idx: number[];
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

export function buildTileMap3D(
  map: TileMapData,
  palette: TownThemePalette,
  maxAnisotropy = 1,
  isSoftwareGl = false,
): BuiltTileMap3D {
  const root = new THREE.Group();
  root.name = `hd2d_map_${map.id}`;

  const atlas = createProceduralTileAtlas(palette, maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [];

  const groundMat = new THREE.MeshStandardMaterial({
    map: atlas.atlasTexture,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  disposables.push(groundMat);

  const waterMat = new THREE.MeshStandardMaterial({
    map: atlas.waterTexture,
    roughness: 0.22,
    metalness: 0.14,
    envMapIntensity: 0.7,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(waterMat);

  const groundLayer = map.layers.find((l) => l.name === 'Ground')?.data ?? [];
  const waterLayer = map.layers.find((l) => l.name === 'Water')?.data ?? [];
  const cliffLayer = map.layers.find((l) => l.name === 'Cliffs')?.data ?? [];

  const { width, height, tileSize } = map;
  const halfW = width * 0.5 * tileSize;
  const halfH = height * 0.5 * tileSize;

  // Natural extended ground skirt outside outdoor maps so no rectangular void frames the scene
  if (map.kind === 'town' || map.kind === 'route') {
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
  }

  const elevAt = (col: number, row: number): number => {
    if (col < 0 || col >= width || row < 0 || row >= height) return 0;
    const e = map.elevation[row * width + col] ?? 0;
    return e > 0 ? e : 0;
  };

  // Chunk maps (`cx_cz` -> buffers)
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

  // Instance transform collectors for composite multi-part props
  const treeCoords: Array<[number, number]> = [];
  const pineCoords: Array<[number, number]> = [];
  const lampCoords: Array<[number, number]> = [];
  const grassTuftCoords: Array<[number, number]> = [];
  const fenceCoords: Array<[number, number]> = [];
  const flowerCoords: Array<[number, number]> = [];

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const idx = row * width + col;
      const x0 = col * tileSize - halfW;
      const x1 = x0 + tileSize;
      const z0 = row * tileSize - halfH;
      const z1 = z0 + tileSize;
      const cx = (x0 + x1) * 0.5;
      const cz = (z0 + z1) * 0.5;

      const gGid = groundLayer[idx] ?? 0;
      if (gGid > 0) {
        const y = gGid === VECTOR_TILE_GID.bridge ? 0.04 : 0;
        const { u0, v0, u1, v1 } = getAtlasUvRect(gGid);
        const buf = getChunk(terrainChunks, col, row);
        pushQuad(buf, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0, 1, 0, u0, v0, u1, v1);

        if (gGid === VECTOR_TILE_GID.tree) treeCoords.push([cx, cz]);
        else if (gGid === VECTOR_TILE_GID.pine) pineCoords.push([cx, cz]);
        else if (gGid === VECTOR_TILE_GID.lamp) lampCoords.push([cx, cz]);
        else if (gGid === VECTOR_TILE_GID.tall_grass) grassTuftCoords.push([cx, cz]);
        else if (gGid === VECTOR_TILE_GID.fence) fenceCoords.push([cx, cz]);
        else if (gGid === VECTOR_TILE_GID.flowers) flowerCoords.push([cx, cz]);
      }

      const wGid = waterLayer[idx] ?? 0;
      if (wGid > 0) {
        const buf = getChunk(waterChunks, col, row);
        const y = -0.14;
        // World-space repeating UVs so scrolling water stays seamless across chunk seams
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
      }

      const cGid = cliffLayer[idx] ?? 0;
      const topY = elevAt(col, row);
      if (cGid > 0 && topY > 0) {
        const buf = getChunk(terrainChunks, col, row);
        const topUv = getAtlasUvRect(cGid);
        // Top cap (+Y)
        pushQuad(buf, [x0, topY, z1], [x1, topY, z1], [x1, topY, z0], [x0, topY, z0], 0, 1, 0, topUv.u0, topUv.v0, topUv.u1, topUv.v1);

        // Exposed vertical side walls only (skip shared internal faces between equal/taller neighbors)
        const sideUv = getAtlasUvRect(resolveSideWallGid(cGid));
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

  // Reusable temp transform helpers (only used at build time, zero GC per frame)
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const foliageGroups: THREE.InstancedMesh[] = [];
  const lampPositions: Array<[number, number, number]> = [];
  let lampGlobeMat: THREE.MeshBasicMaterial | null = null;
  let propCount = 0;

  // Composite 3-part deciduous trees (trunk + lower canopy + crown)
  if (treeCoords.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.68, 6);
    trunkGeo.translate(0, 0.34, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.15 });
    const leafGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.18 });
    const crownGeo = new THREE.DodecahedronGeometry(0.32, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.18 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const lowers = new THREE.InstancedMesh(leafGeo, leafMat, treeCoords.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
    trunks.castShadow = !isSoftwareGl;
    lowers.castShadow = !isSoftwareGl;
    lowers.receiveShadow = !isSoftwareGl;
    crowns.castShadow = !isSoftwareGl;

    const baseLeaf = new THREE.Color(palette.treeLeaf);
    const darkLeaf = new THREE.Color(palette.treeDark);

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
    }
    trunks.computeBoundingSphere();
    lowers.computeBoundingSphere();
    crowns.computeBoundingSphere();
    root.add(trunks, lowers, crowns);
    foliageGroups.push(crowns);
    disposables.push(trunkGeo, trunkMat, leafGeo, leafMat, crownGeo, crownMat);
    propCount += treeCoords.length;
  }

  // Composite 3-part pines (trunk + 2 conical tiers)
  if (pineCoords.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.65, 6);
    trunkGeo.translate(0, 0.325, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.15 });
    const tierGeo = new THREE.ConeGeometry(0.52, 0.95, 7);
    const tierMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.18 });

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
    }
    trunks.computeBoundingSphere();
    lowerTiers.computeBoundingSphere();
    upperTiers.computeBoundingSphere();
    root.add(trunks, lowerTiers, upperTiers);
    disposables.push(trunkGeo, trunkMat, tierGeo, tierMat);
    propCount += pineCoords.length;
  }

  // Composite 3-part warm streetlamps (metal post + cap + emissive lantern globe)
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

  // Tall-grass crossed cards (provides HD-2D wading depth per Guide 02 §6)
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
      // Front-biased slight Z card + angled cross blade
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

  // Timber fences (rail + posts)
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

  // Subtle wildflower accent buds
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

  const _lampTint = new THREE.Color(0xffc66e);

  return {
    root,
    atlas,
    chunkCount,
    waterMeshCount,
    propCount,
    lampPositions,
    setPracticalIntensity: (multiplier: number, colorHex: string) => {
      if (!lampGlobeMat) return;
      _lampTint.set(colorHex);
      // Scale > 1.0 pushes lantern globes past HDR bloom threshold at Dusk/Night!
      const hdrGain = 0.48 + Math.max(0, multiplier) * 1.42;
      lampGlobeMat.color.copy(_lampTint).multiplyScalar(hdrGain);
    },
    updateWater: (elapsedSec: number) => {
      // Animates real repeating pixel ripple texture (Verified Gotcha #1 fixed)
      atlas.waterTexture.offset.x = Math.sin(elapsedSec * 0.55) * 0.09;
      atlas.waterTexture.offset.y = (elapsedSec * 0.14) % 1;
    },
    updateFoliage: (elapsedSec: number, windMultiplier = 1.0) => {
      // Gentle canopy sway scaled upward during Storm weather overrides
      const freq = 1.1 + Math.min(2.5, (windMultiplier - 1.0) * 0.65);
      const amp = 0.008 * windMultiplier;
      for (let i = 0; i < foliageGroups.length; i += 1) {
        foliageGroups[i]!.rotation.z = Math.sin(elapsedSec * freq + i) * amp;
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

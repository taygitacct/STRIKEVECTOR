/**
 * Procedural pixel-art atlas, seamless repeating water ripple texture, and
 * 4-dir × 2-frame sprite sheet generator for Phase 1 HD-2D dioramas.
 *
 * Key Guarantees (Guides 01 & 02 + threejs/SKILL.md):
 * - Zero external PNG/404 dependencies (100% procedural CanvasTexture).
 * - 1 px extruded tile gutters + half-texel UV inset helper (`getTileUvRect`)
 *   to eliminate pixel bleeding during camera motion.
 * - Separate seamless repeating water texture (`wrapS = wrapT = RepeatWrapping`)
 *   so animated UV scrolling moves real pixels (avoids Verified Gotcha #1).
 * - `NearestFilter`, `generateMipmaps = false`, `SRGBColorSpace`.
 */

import * as THREE from 'three';
import type { TownThemePalette, VectormonTile } from '../game/vectormonTypes';
import { VECTOR_TILE_GID } from '../sim/vectormonMapAdapter';

export const ATLAS_TILE_PX = 16;
export const ATLAS_PAD_PX = 1;
export const ATLAS_CELL_PX = ATLAS_TILE_PX + ATLAS_PAD_PX * 2; // 18 px (1 px extruded border each side)
export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 7;
export const ATLAS_WIDTH = ATLAS_COLS * ATLAS_CELL_PX; // 144
export const ATLAS_HEIGHT = ATLAS_ROWS * ATLAS_CELL_PX; // 126

/** Extra virtual tile slot indices inside the atlas for dedicated vertical side walls & trims. */
export const EXTRA_WALL_GIDS = {
  cliffSide: 40,
  buildingBrick: 41,
  roofSlope: 42,
  ledgeSide: 43,
  buildingBrickPlain: 44,
  buildingWindow: 45,
  wallTopTrim: 46,
  interiorWall: 47,
  interiorWallCap: 48,
  roofTrim: 49,
} as const;

export interface TileAtlasBundle {
  atlasTexture: THREE.CanvasTexture;
  waterTexture: THREE.CanvasTexture;
  characterTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2d(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function drawTilePixels(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  gid: number,
  palette: TownThemePalette,
): void {
  const S = ATLAS_TILE_PX;
  const fill = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox, oy, S, S);
  };
  const dot = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, w, h);
  };

  if (gid === VECTOR_TILE_GID.grass || gid === VECTOR_TILE_GID.tree || gid === VECTOR_TILE_GID.pine || gid === VECTOR_TILE_GID.lamp || gid === VECTOR_TILE_GID.sign || gid === VECTOR_TILE_GID.fence) {
    fill(palette.grass);
    for (let y = 0; y < S; y += 2) {
      for (let x = 0; x < S; x += 2) {
        const h = hash2d(x, y, 7);
        if (h > 0.72) dot(x, y, palette.grassAlt, 2, 1);
        else if (h < 0.14) dot(x, y, shadeHex(palette.grass, 0.86), 1, 2);
      }
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.tall_grass) {
    fill(palette.tallGrass);
    for (let i = 0; i < 16; i += 2) {
      const hh = 3 + Math.floor(hash2d(i, 3, 19) * 5);
      dot(i, S - hh, shadeHex(palette.tallGrass, 0.72), 1, hh);
      dot(i + 1, S - hh - 1, palette.tallGrassTip, 1, 2);
      dot(i, 3 + (i % 4), palette.tallGrassTip, 1, 3);
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.flowers) {
    drawTilePixels(ctx, ox, oy, VECTOR_TILE_GID.grass, palette);
    const colors = ['#facc15', '#fb7185', '#f8fafc', '#38bdf8'];
    for (let i = 0; i < 5; i += 1) {
      const fx = 2 + Math.floor(hash2d(i, 1, 31) * 12);
      const fy = 2 + Math.floor(hash2d(i, 2, 31) * 12);
      dot(fx, fy + 1, '#15803d', 1, 2);
      dot(fx, fy, colors[i % colors.length]!, 2, 2);
      dot(fx, fy, '#fef08a', 1, 1);
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.path) {
    fill(palette.path);
    for (let y = 0; y < S; y += 2) {
      for (let x = 0; x < S; x += 2) {
        const h = hash2d(x, y, 41);
        if (h > 0.78) dot(x, y, shadeHex(palette.path, 1.09), 2, 1);
        else if (h < 0.16) dot(x, y, palette.pathEdge, 1, 1);
      }
    }
    dot(0, 0, shadeHex(palette.pathEdge, 0.92), S, 1);
    dot(0, S - 1, shadeHex(palette.pathEdge, 0.92), S, 1);
    return;
  }

  if (gid === VECTOR_TILE_GID.sand) {
    fill('#e2c992');
    for (let y = 0; y < S; y += 3) {
      for (let x = 0; x < S; x += 4) {
        if (hash2d(x, y, 53) > 0.5) dot(x, y, '#cbb079', 2, 1);
        else dot(x + 1, y + 1, '#f3dfae', 1, 1);
      }
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.snow) {
    fill('#e5eef8');
    for (let y = 0; y < S; y += 2) {
      for (let x = 0; x < S; x += 3) {
        const h = hash2d(x, y, 67);
        if (h > 0.8) dot(x, y, '#ffffff', 2, 1);
        else if (h < 0.18) dot(x, y, '#cbd5e1', 2, 1);
      }
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.stone || gid === VECTOR_TILE_GID.rock) {
    fill('#64748b');
    dot(0, 0, '#94a3b8', S, 2);
    dot(0, 7, '#475569', S, 1);
    dot(7, 0, '#475569', 1, 8);
    dot(3, 8, '#475569', 1, 8);
    dot(11, 8, '#475569', 1, 8);
    dot(1, 2, '#94a3b8', 5, 1);
    dot(9, 10, '#cbd5e1', 2, 1);
    return;
  }

  if (gid === EXTRA_WALL_GIDS.cliffSide) {
    fill('#5f554b');
    dot(0, 0, '#3e352e', S, 2);
    for (let row = 2; row < S; row += 4) {
      dot(0, row, row % 8 === 2 ? '#786b5e' : '#6c6054', S, 3);
      dot((row * 3) % S, row, '#3e352e', 1, 4);
      dot((row * 3 + 8) % S, row, '#8d7f71', 2, 1);
    }
    return;
  }

  if (gid === EXTRA_WALL_GIDS.ledgeSide) {
    fill('#7a6246');
    dot(0, 0, palette.grassAlt, S, 3);
    dot(0, 3, '#4e3c28', S, 1);
    for (let x = 0; x < S; x += 4) {
      dot(x, 4, '#927656', 2, 9);
      dot(x + 2, 12, '#4e3c28', 2, 4);
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.ledge) {
    fill(palette.grass);
    dot(0, S - 4, palette.grassAlt, S, 2);
    dot(0, S - 2, '#5c4631', S, 2);
    for (let x = 2; x < S; x += 4) {
      dot(x, S - 3, '#d9f99d', 2, 1);
    }
    return;
  }

  if (
    gid === VECTOR_TILE_GID.wall ||
    gid === EXTRA_WALL_GIDS.buildingBrick ||
    gid === EXTRA_WALL_GIDS.buildingBrickPlain
  ) {
    // Clean masonry / plain brick with ZERO baked repeating windows (prevents window spam on caps & wings)
    fill('#d6cbb8');
    for (let y = 0; y < S; y += 4) {
      dot(0, y + 3, '#b5a790', S, 1);
      const off = (y / 4) % 2 === 0 ? 0 : 4;
      for (let x = off; x < S; x += 8) {
        dot(x, y, '#b5a790', 1, 4);
      }
      if (hash2d(y, 3, 73) > 0.45) {
        dot(off + 1, y + 1, '#e1d7c6', 3, 1);
      }
    }
    return;
  }

  if (gid === EXTRA_WALL_GIDS.buildingWindow) {
    // Dedicated framed facade window overlay tile (sill + mullions + warm amber pane)
    fill('#3b2c20');
    dot(1, 1, '#1e293b', S - 2, S - 3);
    dot(2, 2, '#f59e0b', 5, 5);
    dot(9, 2, '#fbbf24', 5, 5);
    dot(2, 8, '#d97706', 5, 4);
    dot(9, 8, '#f59e0b', 5, 4);
    dot(3, 3, '#fef3c7', 2, 2);
    dot(10, 3, '#fef3c7', 2, 2);
    dot(0, S - 2, '#c8bfa9', S, 2);
    return;
  }

  if (gid === EXTRA_WALL_GIDS.wallTopTrim) {
    // Clean stone parapet cap — never windows!
    fill('#a8a095');
    dot(0, 0, '#c8c1b6', S, 2);
    dot(0, S - 2, '#78716c', S, 2);
    for (let x = 0; x < S; x += 8) {
      dot(x, 0, '#78716c', 1, S);
    }
    return;
  }

  if (gid === EXTRA_WALL_GIDS.interiorWall) {
    // Warm cream plaster upper wall + timber wainscoting dado rail (zero exterior night windows)
    fill('#e7dfd1');
    dot(0, 0, '#c7bca9', S, 1);
    for (let y = 2; y < 9; y += 3) {
      dot(2, y, '#dfd5c3', 12, 1);
    }
    // Dado rail
    dot(0, 9, '#6b4728', S, 1);
    dot(0, 10, '#a67449', S, 1);
    // Wainscoting lower panels
    dot(0, 11, '#855834', S, 5);
    for (let x = 0; x < S; x += 4) {
      dot(x, 11, '#5e3c22', 1, 5);
    }
    return;
  }

  if (gid === EXTRA_WALL_GIDS.interiorWallCap) {
    // Dark matte architectural cutaway ceiling cap
    fill('#1f2430');
    dot(0, 1, '#2b3242', S, S - 2);
    return;
  }

  if (gid === EXTRA_WALL_GIDS.roofTrim) {
    fill('#3b2a1e');
    dot(0, 0, '#5c412d', S, 4);
    dot(0, S - 3, '#251910', S, 3);
    return;
  }

  if (gid === VECTOR_TILE_GID.door) {
    fill('#d6cbb8');
    dot(3, 2, '#47301e', 10, 14);
    dot(4, 3, '#784e2e', 8, 13);
    dot(10, 9, '#facc15', 1, 2);
    return;
  }

  if (
    gid === VECTOR_TILE_GID.roof_home ||
    gid === VECTOR_TILE_GID.roof_lab ||
    gid === VECTOR_TILE_GID.roof_center ||
    gid === VECTOR_TILE_GID.roof_gym ||
    gid === VECTOR_TILE_GID.roof_house ||
    gid === EXTRA_WALL_GIDS.roofSlope
  ) {
    const roofBase =
      gid === VECTOR_TILE_GID.roof_center
        ? palette.centerColor
        : gid === VECTOR_TILE_GID.roof_gym
          ? palette.gymColor
          : gid === VECTOR_TILE_GID.roof_lab
            ? '#0284c7'
            : palette.roofAccent;
    fill(roofBase);
    for (let y = 0; y < S; y += 4) {
      dot(0, y + 3, shadeHex(roofBase, 0.7), S, 1);
      dot(0, y, shadeHex(roofBase, 1.16), S, 1);
      const off = (y / 4) % 2 === 0 ? 0 : 2;
      for (let x = off; x < S; x += 4) {
        dot(x, y, shadeHex(roofBase, 0.78), 1, 3);
      }
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.bridge) {
    fill('#9a6b3e');
    for (let y = 0; y < S; y += 4) {
      dot(0, y, '#b5804d', S, 3);
      dot(0, y + 3, '#5c3c20', S, 1);
    }
    dot(0, 0, '#4a2e16', 2, S);
    dot(S - 2, 0, '#4a2e16', 2, S);
    return;
  }

  if (
    gid === VECTOR_TILE_GID.floor_wood ||
    gid === VECTOR_TILE_GID.floor_lab ||
    gid === VECTOR_TILE_GID.floor_center ||
    gid === VECTOR_TILE_GID.floor_gym
  ) {
    const base =
      gid === VECTOR_TILE_GID.floor_lab
        ? '#cbd5e1'
        : gid === VECTOR_TILE_GID.floor_center
          ? '#f1f5f9'
          : gid === VECTOR_TILE_GID.floor_gym
            ? '#7f6750'
            : '#b08962';
    fill(base);
    const seam = shadeHex(base, 0.82);
    for (let y = 0; y < S; y += 4) {
      dot(0, y + 3, seam, S, 1);
      if (gid !== VECTOR_TILE_GID.floor_wood) {
        for (let x = 0; x < S; x += 8) dot(x, y, seam, 1, 4);
      }
    }
    return;
  }

  if (gid === VECTOR_TILE_GID.rug) {
    fill('#b91c1c');
    dot(2, 2, '#f59e0b', S - 4, S - 4);
    dot(3, 3, '#dc2626', S - 6, S - 6);
    return;
  }

  if (gid === VECTOR_TILE_GID.heal_pad) {
    fill('#e2e8f0');
    dot(2, 2, '#ec4899', 12, 12);
    dot(6, 4, '#ffffff', 4, 8);
    dot(4, 6, '#ffffff', 8, 4);
    return;
  }

  if (gid === VECTOR_TILE_GID.lava) {
    fill('#ea580c');
    dot(2, 3, '#facc15', 5, 2);
    dot(9, 10, '#facc15', 4, 2);
    dot(4, 12, '#9a3412', 6, 2);
    return;
  }

  // Clean underlying floor for furniture tiles (actual 3D props built in TileChunkBuilder)
  if (gid === VECTOR_TILE_GID.void_tile) {
    fill('#0b101b');
    return;
  }
  fill('#b08962');
  dot(0, 3, '#916e4b', S, 1);
  dot(0, 7, '#916e4b', S, 1);
  dot(0, 11, '#916e4b', S, 1);
  dot(0, 15, '#916e4b', S, 1);
}

/** Extrude outer 1 px border of a tile cell to avoid neighbor bleeding. */
function extrudeTileGutter(ctx: CanvasRenderingContext2D, cellX: number, cellY: number): void {
  const S = ATLAS_TILE_PX;
  const ix = cellX + ATLAS_PAD_PX;
  const iy = cellY + ATLAS_PAD_PX;
  // Top & bottom edges
  ctx.drawImage(ctx.canvas, ix, iy, S, 1, ix, cellY, S, 1);
  ctx.drawImage(ctx.canvas, ix, iy + S - 1, S, 1, ix, iy + S, S, 1);
  // Left & right edges (including extruded corners)
  ctx.drawImage(ctx.canvas, ix, cellY, 1, ATLAS_CELL_PX, cellX, cellY, 1, ATLAS_CELL_PX);
  ctx.drawImage(ctx.canvas, ix + S - 1, cellY, 1, ATLAS_CELL_PX, ix + S, cellY, 1, ATLAS_CELL_PX);
}

/**
 * Compute WebGL UV coordinates for a tile GID inside the procedural atlas with
 * an explicit half-texel inset (`0.5 / atlasSize`) per Guide 01 §4.2.
 */
export function getAtlasUvRect(gid: number): { u0: number; v0: number; u1: number; v1: number } {
  const index = Math.max(0, Math.min(ATLAS_COLS * ATLAS_ROWS - 1, gid - 1));
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  const px0 = col * ATLAS_CELL_PX + ATLAS_PAD_PX + 0.5;
  const py0 = row * ATLAS_CELL_PX + ATLAS_PAD_PX + 0.5;
  const px1 = col * ATLAS_CELL_PX + ATLAS_PAD_PX + ATLAS_TILE_PX - 0.5;
  const py1 = row * ATLAS_CELL_PX + ATLAS_PAD_PX + ATLAS_TILE_PX - 0.5;
  return {
    u0: px0 / ATLAS_WIDTH,
    v0: 1 - py1 / ATLAS_HEIGHT,
    u1: px1 / ATLAS_WIDTH,
    v1: 1 - py0 / ATLAS_HEIGHT,
  };
}

function buildWaterRippleTexture(palette: TownThemePalette): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = palette.water;
  ctx.fillRect(0, 0, size, size);

  const mid = shadeHex(palette.water, 1.12);
  const dark = shadeHex(palette.water, 0.86);
  for (let y = 0; y < size; y += 8) {
    const waveOff = (y / 8) % 2 === 0 ? 0 : 12;
    ctx.fillStyle = dark;
    ctx.fillRect(0, y, size, 2);
    ctx.fillStyle = mid;
    for (let x = waveOff; x < size; x += 24) {
      ctx.fillRect(x, y + 3, 10, 2);
    }
    ctx.fillStyle = palette.waterSpark;
    for (let x = (waveOff + 4) % size; x < size; x += 32) {
      ctx.fillRect(x, y + 3, 4, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural 4-row (Down, Left, Right, Up) × 2-column (idle/step) pixel
 * character sprite sheet (`16×20` cells with 1 px transparent gutters).
 */
function buildCharacterSpriteSheet(): THREE.CanvasTexture {
  const cw = 18;
  const ch = 22;
  const cols = 2;
  const rows = 4;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cw;
  canvas.height = rows * ch;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const ox = col * cw + 1;
      const oy = row * ch + 1;
      const stride = col === 1 ? 1 : 0;

      // Crisp 1 px dark silhouette outline (Guide 02 §5 JP Blue rule)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 3, oy + 2, 10, 16);
      ctx.fillRect(ox + 2, oy + 4, 12, 6);

      // Boots / step bounce anchored to bottom row (y = 19)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + 4, oy + 17 - stride, 3, 3);
      ctx.fillRect(ox + 9, oy + 17 - (1 - stride), 3, 3);

      // Trousers
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox + 4, oy + 14, 8, 3);

      // Neutral white/gray torso so instance `aTint` cleanly colors hero/NPCs
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(ox + 3, oy + 9, 10, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 3, oy + 12, 10, 2);

      // Scarf / belt accent
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 4, oy + 9, 8, 1);

      // Head / face
      ctx.fillStyle = '#fde6c4';
      ctx.fillRect(ox + 4, oy + 5, 8, 4);

      // Hair / cap (neutral tintable visor)
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(ox + 3, oy + 2, 10, 3);
      ctx.fillRect(ox + 2, oy + 4, 12, 1);

      // Facing cues
      ctx.fillStyle = '#0f172a';
      if (row === 0) {
        // Down (facing camera)
        ctx.fillRect(ox + 5, oy + 6, 2, 2);
        ctx.fillRect(ox + 9, oy + 6, 2, 2);
      } else if (row === 1) {
        // Left
        ctx.fillRect(ox + 4, oy + 6, 2, 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(ox + 10, oy + 5, 2, 4);
      } else if (row === 2) {
        // Right
        ctx.fillRect(ox + 10, oy + 6, 2, 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(ox + 4, oy + 5, 2, 4);
      } else {
        // Up (away from camera — back of hair/cape)
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(ox + 4, oy + 5, 8, 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTileAtlas(
  palette: TownThemePalette,
  maxAnisotropy = 1,
): TileAtlasBundle {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_WIDTH;
  canvas.height = ATLAS_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);

  const gids = [
    ...Object.values(VECTOR_TILE_GID),
    ...Object.values(EXTRA_WALL_GIDS),
  ];

  for (const gid of gids) {
    const idx = gid - 1;
    if (idx < 0 || idx >= ATLAS_COLS * ATLAS_ROWS) continue;
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    const cellX = col * ATLAS_CELL_PX;
    const cellY = row * ATLAS_CELL_PX;
    drawTilePixels(ctx, cellX + ATLAS_PAD_PX, cellY + ATLAS_PAD_PX, gid, palette);
    extrudeTileGutter(ctx, cellX, cellY);
  }

  const atlasTexture = new THREE.CanvasTexture(canvas);
  atlasTexture.magFilter = THREE.NearestFilter;
  atlasTexture.minFilter = THREE.NearestFilter;
  atlasTexture.generateMipmaps = false;
  atlasTexture.colorSpace = THREE.SRGBColorSpace;
  atlasTexture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  atlasTexture.needsUpdate = true;

  const waterTexture = buildWaterRippleTexture(palette);
  const characterTexture = buildCharacterSpriteSheet();

  return {
    atlasTexture,
    waterTexture,
    characterTexture,
    dispose: () => {
      atlasTexture.dispose();
      waterTexture.dispose();
      characterTexture.dispose();
    },
  };
}

export function isWallTileGid(gid: number): boolean {
  return (
    gid === VECTOR_TILE_GID.wall ||
    gid === VECTOR_TILE_GID.roof_home ||
    gid === VECTOR_TILE_GID.roof_lab ||
    gid === VECTOR_TILE_GID.roof_center ||
    gid === VECTOR_TILE_GID.roof_gym ||
    gid === VECTOR_TILE_GID.roof_house
  );
}

export function resolveSideWallGid(topGid: number, isIndoor = false): number {
  if (isIndoor) return EXTRA_WALL_GIDS.interiorWall;
  if (topGid === VECTOR_TILE_GID.ledge) return EXTRA_WALL_GIDS.ledgeSide;
  if (isWallTileGid(topGid)) return EXTRA_WALL_GIDS.buildingBrickPlain;
  return EXTRA_WALL_GIDS.cliffSide;
}

export type TileKindName = VectormonTile;

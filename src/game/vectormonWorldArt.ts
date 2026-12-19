import { lightenHex, mixHex, shadeHex } from './vectormonSprites';
import type { TownThemePalette, VectormonMapDef, VectormonTile } from './vectormonTypes';

const TILE = 24;

function tileAt(map: VectormonMapDef, col: number, row: number): VectormonTile {
  if (row < 0 || row >= map.height || col < 0 || col >= map.width) {
    return map.kind === 'town' || map.kind === 'route' ? 'tree' : 'wall';
  }
  return map.tiles[row][col];
}

function isRoof(t: VectormonTile): boolean {
  return (
    t === 'roof_home' ||
    t === 'roof_lab' ||
    t === 'roof_center' ||
    t === 'roof_gym' ||
    t === 'roof_house'
  );
}

function isLandEdgeForWater(t: VectormonTile): boolean {
  return t !== 'water' && t !== 'bridge' && t !== 'void_tile';
}

function hashCell(col: number, row: number): number {
  let h = (col * 374761393 + row * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 1000;
}

// ---------------------------------------------------------------------------
// Overworld / Interior Auto-Tiled Voxel-Bevel Tile Renderer
// ---------------------------------------------------------------------------

export function drawWorldTileV2(
  ctx: CanvasRenderingContext2D,
  map: VectormonMapDef,
  col: number,
  row: number,
  x: number,
  y: number,
  time: number,
): void {
  const pal = map.palette;
  const t = map.tiles[row][col];
  const n = tileAt(map, col, row - 1);
  const s = tileAt(map, col, row + 1);
  const w = tileAt(map, col - 1, row);
  const e = tileAt(map, col + 1, row);
  const h = hashCell(col, row);
  const alt = (col + row) % 2 === 0;

  switch (t) {
    case 'grass':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      break;
    case 'tall_grass':
      drawTallGrassTile(ctx, x, y, pal, h, time);
      break;
    case 'path':
      drawPathTile(ctx, x, y, pal, h, n, s, w, e);
      break;
    case 'sand':
      drawSandTile(ctx, x, y, h, n, s, w, e);
      break;
    case 'snow':
      drawSnowTile(ctx, x, y, h, n, s, w, e);
      break;
    case 'stone':
      drawStoneTile(ctx, x, y, pal, h);
      break;
    case 'flowers':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawFlowersOverlay(ctx, x, y, h, pal, time);
      break;
    case 'water':
      drawWaterTile(ctx, x, y, pal, col, row, n, s, w, e, time);
      break;
    case 'lava':
      drawLavaTile(ctx, x, y, col, row, n, s, w, e, time);
      break;
    case 'bridge':
      drawBridgeTile(ctx, x, y, pal, n, s, w, e, time);
      break;
    case 'tree':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawDeciduousTree(ctx, x, y, pal, h);
      break;
    case 'pine':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawPineTree(ctx, x, y, pal, h, map.townIndex === 5);
      break;
    case 'rock':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawBoulder(ctx, x, y, pal, h);
      break;
    case 'fence':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawFenceTile(ctx, x, y, w === 'fence', e === 'fence');
      break;
    case 'ledge':
      drawLedgeTile(ctx, x, y, pal, h);
      break;
    case 'sign':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawSignPost(ctx, x, y);
      break;
    case 'lamp':
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      drawLampPost(ctx, x, y, time);
      break;
    case 'roof_home':
      drawRoofTile(ctx, x, y, '#2563eb', '#93c5fd', n, s, w, e, 'home', col, row, time);
      break;
    case 'roof_lab':
      drawRoofTile(ctx, x, y, '#475569', '#38bdf8', n, s, w, e, 'lab', col, row, time);
      break;
    case 'roof_center':
      drawRoofTile(ctx, x, y, pal.centerColor, '#fecdd3', n, s, w, e, 'center', col, row, time);
      break;
    case 'roof_gym':
      drawRoofTile(ctx, x, y, pal.gymColor, '#facc15', n, s, w, e, 'gym', col, row, time);
      break;
    case 'roof_house':
      drawRoofTile(ctx, x, y, '#5b21b6', '#c4b5fd', n, s, w, e, 'house', col, row, time);
      break;
    case 'wall':
      drawWallTile(ctx, x, y, map, n, s, w, e, h, col, row);
      break;
    case 'door':
      drawDoorTile(ctx, x, y, map, n, time);
      break;
    case 'floor_wood':
      drawFloorWood(ctx, x, y, h, n);
      break;
    case 'floor_lab':
      drawFloorLab(ctx, x, y, col, row, n);
      break;
    case 'floor_center':
      drawFloorCenter(ctx, x, y, col, row, n);
      break;
    case 'floor_gym':
      drawFloorGym(ctx, x, y, col, row, pal, n);
      break;
    case 'rug':
      drawRugTile(ctx, x, y, map, n, s, w, e);
      break;
    case 'counter':
      drawCounterTile(ctx, x, y, map, w === 'counter', e === 'counter');
      break;
    case 'heal_pad':
      drawHealPad(ctx, x, y, time);
      break;
    case 'bed':
      drawBedTile(ctx, x, y);
      break;
    case 'pc':
      drawPcTile(ctx, x, y, time);
      break;
    case 'table':
      drawTableTile(ctx, x, y, false);
      break;
    case 'ball_stand':
      drawTableTile(ctx, x, y, true);
      break;
    case 'stairs_up':
      drawStairsTile(ctx, x, y, true);
      break;
    case 'stairs_down':
      drawStairsTile(ctx, x, y, false);
      break;
    case 'statue':
      drawStatueTile(ctx, x, y, pal, time);
      break;
    case 'void_tile':
      ctx.fillStyle = '#05080f';
      ctx.fillRect(x, y, TILE, TILE);
      break;
    default:
      drawGrassTile(ctx, x, y, pal, alt, h, n, time);
      break;
  }
}

function drawGrassTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  alt: boolean,
  h: number,
  north: VectormonTile,
  time: number,
): void {
  const base = alt ? pal.grass : pal.grassAlt;
  ctx.fillStyle = base;
  ctx.fillRect(x, y, TILE, TILE);

  // Subtle voxel micro-texture pixels
  ctx.fillStyle = shadeHex(base, 0.9);
  ctx.fillRect(x + (h % 14) + 2, y + ((h >> 3) % 14) + 2, 2, 2);
  ctx.fillRect(x + ((h >> 5) % 15) + 4, y + ((h >> 2) % 13) + 6, 2, 1);
  ctx.fillStyle = lightenHex(base, 1.12);
  ctx.fillRect(x + ((h >> 4) % 16) + 2, y + ((h >> 1) % 16) + 2, 2, 1);

  // Delicate animated grass tufts + tiny clover dots on selected cells
  if (h % 4 === 0) {
    const sway = Math.round(Math.sin(time * 2.1 + h * 0.1) * 0.6);
    const gx = x + 5 + (h % 11);
    const gy = y + 7 + ((h >> 4) % 10);
    ctx.fillStyle = shadeHex(pal.grass, 0.72);
    ctx.fillRect(gx, gy + 2, 4, 2);
    ctx.fillStyle = lightenHex(pal.grassAlt, 1.2);
    ctx.fillRect(gx + sway, gy, 1, 3);
    ctx.fillRect(gx + 2 + sway, gy - 1, 1, 4);
  } else if (h % 7 === 0) {
    const cx = x + 4 + (h % 14);
    const cy = y + 4 + ((h >> 3) % 14);
    ctx.fillStyle = lightenHex(pal.grass, 1.26);
    ctx.fillRect(cx, cy, 2, 2);
    ctx.fillRect(cx + 2, cy + 1, 1, 1);
  } else if (h % 13 === 0) {
    // Tiny stray pebble speck for organic ground variation
    ctx.fillStyle = mixHex(pal.pathEdge, pal.grass, 0.5);
    ctx.fillRect(x + 3 + (h % 16), y + 4 + ((h >> 2) % 15), 2, 1);
  }

  // Soft cast shadow from tall buildings/trees/ledges immediately north
  if (north === 'wall' || north === 'door' || north === 'ledge' || north === 'tree' || north === 'pine') {
    ctx.fillStyle = 'rgba(7, 10, 19, 0.24)';
    ctx.fillRect(x, y, TILE, 5);
    ctx.fillStyle = 'rgba(7, 10, 19, 0.11)';
    ctx.fillRect(x, y + 5, TILE, 3);
  }
}

function drawTallGrassTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  h: number,
  time: number,
): void {
  // Rich deep base bed
  ctx.fillStyle = shadeHex(pal.tallGrass, 0.88);
  ctx.fillRect(x, y, TILE, TILE);
  // Subtle recessed border
  ctx.fillStyle = shadeHex(pal.tallGrass, 0.72);
  ctx.fillRect(x, y + TILE - 2, TILE, 2);

  // Multi-row swaying layered grass blades (voxel backlit tips)
  const sway = Math.sin(time * 3.1 + (x + y) * 0.05 + h * 0.02) * 1.4;
  for (let row = 0; row < 3; row += 1) {
    const by = y + 5 + row * 7;
    for (let i = 0; i < 4; i += 1) {
      const bx = x + 1 + i * 6 + (row % 2) * 2;
      const tipX = Math.round(bx + sway);
      // Blade shadow
      ctx.fillStyle = shadeHex(pal.tallGrass, 0.65);
      ctx.fillRect(bx, by + 2, 3, 5);
      // Blade mid
      ctx.fillStyle = pal.tallGrass;
      ctx.fillRect(bx, by, 3, 5);
      // Lit swaying tip
      ctx.fillStyle = pal.tallGrassTip;
      ctx.fillRect(tipX, by - 2, 2, 3);
      ctx.fillRect(tipX + 2, by - 1, 1, 2);
    }
  }
}

function drawPathTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  h: number,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
): void {
  ctx.fillStyle = pal.path;
  ctx.fillRect(x, y, TILE, TILE);

  // Cobblestone pavers with light top rims and dark mortar seams
  const mortar = shadeHex(pal.pathEdge, 0.86);
  ctx.fillStyle = mortar;
  ctx.fillRect(x + 2, y + 11, 20, 1);
  ctx.fillRect(x + 11, y + 1, 1, 10);
  ctx.fillRect(x + 6, y + 12, 1, 10);
  ctx.fillRect(x + 17, y + 12, 1, 10);

  // Top-left bevel highlights on stones
  ctx.fillStyle = lightenHex(pal.path, 1.15);
  ctx.fillRect(x + 2, y + 2, 8, 1);
  ctx.fillRect(x + 13, y + 2, 8, 1);
  ctx.fillRect(x + 8, y + 13, 8, 1);

  // Subtle pebble noise
  ctx.fillStyle = pal.pathEdge;
  ctx.fillRect(x + 4 + (h % 5), y + 5, 2, 2);
  ctx.fillRect(x + 14 + ((h >> 3) % 5), y + 16, 2, 2);

  // Auto-tiled beveled curb edges + rounded inner corners where path meets grass/terrain
  const edgeN = n !== 'path' && n !== 'door' && n !== 'bridge';
  const edgeS = s !== 'path' && s !== 'bridge';
  const edgeW = w !== 'path' && w !== 'bridge';
  const edgeE = e !== 'path' && e !== 'bridge';
  if (edgeN) {
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(x, y, TILE, 2);
    if (n === 'wall') {
      ctx.fillStyle = 'rgba(7,10,19,0.22)';
      ctx.fillRect(x, y, TILE, 5);
    }
  }
  if (edgeS) {
    ctx.fillStyle = shadeHex(pal.pathEdge, 0.82);
    ctx.fillRect(x, y + TILE - 2, TILE, 2);
  }
  if (edgeW) {
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(x, y, 2, TILE);
  }
  if (edgeE) {
    ctx.fillStyle = shadeHex(pal.pathEdge, 0.85);
    ctx.fillRect(x + TILE - 2, y, 2, TILE);
  }
  // Soften outer corners with grass-colored 2px notches
  if (edgeN && edgeW) {
    ctx.fillStyle = pal.grass;
    ctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(x + 2, y + 2, 1, 1);
  }
  if (edgeN && edgeE) {
    ctx.fillStyle = pal.grass;
    ctx.fillRect(x + TILE - 2, y, 2, 2);
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(x + TILE - 3, y + 2, 1, 1);
  }
  if (edgeS && edgeW) {
    ctx.fillStyle = pal.grass;
    ctx.fillRect(x, y + TILE - 2, 2, 2);
    ctx.fillStyle = shadeHex(pal.pathEdge, 0.82);
    ctx.fillRect(x + 2, y + TILE - 3, 1, 1);
  }
  if (edgeS && edgeE) {
    ctx.fillStyle = pal.grass;
    ctx.fillRect(x + TILE - 2, y + TILE - 2, 2, 2);
    ctx.fillStyle = shadeHex(pal.pathEdge, 0.82);
    ctx.fillRect(x + TILE - 3, y + TILE - 3, 1, 1);
  }
}

function drawSandTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
): void {
  ctx.fillStyle = '#e7c689';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#f3ddb0';
  ctx.fillRect(x + 2, y + 5 + (h % 4), 10, 2);
  ctx.fillRect(x + 11, y + 15 - (h % 4), 10, 2);
  ctx.fillStyle = '#c89b54';
  ctx.fillRect(x + 2, y + 7 + (h % 4), 10, 1);
  ctx.fillRect(x + 11, y + 17 - (h % 4), 10, 1);
  ctx.fillRect(x + (h % 18) + 2, y + ((h >> 4) % 18) + 2, 2, 1);
  if (n === 'water' || s === 'water' || w === 'water' || e === 'water') {
    ctx.fillStyle = '#b98842';
    if (n === 'water') ctx.fillRect(x, y, TILE, 2);
    if (s === 'water') ctx.fillRect(x, y + TILE - 2, TILE, 2);
    if (w === 'water') ctx.fillRect(x, y, 2, TILE);
    if (e === 'water') ctx.fillRect(x + TILE - 2, y, 2, TILE);
  }
}

function drawSnowTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
): void {
  ctx.fillStyle = '#e2eef8';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 2, y + 3 + (h % 5), 11, 2);
  ctx.fillRect(x + 10, y + 14 - (h % 3), 10, 2);
  ctx.fillStyle = '#b8cde0';
  ctx.fillRect(x + 2, y + 5 + (h % 5), 11, 1);
  ctx.fillRect(x + (h % 17) + 2, y + ((h >> 2) % 17) + 2, 2, 2);
  // Subtle crystalline snow sparkle glints
  if (h % 3 === 0) {
    const sx = x + 3 + (h % 16);
    const sy = y + 3 + ((h >> 3) % 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, 2, 1);
    ctx.fillRect(sx, sy + 1, 1, 1);
  }
  if (n === 'wall' || n === 'pine' || n === 'tree') {
    ctx.fillStyle = 'rgba(30, 58, 95, 0.18)';
    ctx.fillRect(x, y, TILE, 5);
  }
  if (s === 'water' || w === 'water' || e === 'water') {
    ctx.fillStyle = '#94a3b8';
    if (s === 'water') ctx.fillRect(x, y + TILE - 2, TILE, 2);
    if (w === 'water') ctx.fillRect(x, y, 2, TILE);
    if (e === 'water') ctx.fillRect(x + TILE - 2, y, 2, TILE);
  }
}

function drawStoneTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  h: number,
): void {
  ctx.fillStyle = mixHex(pal.pathEdge, '#64748b', 0.45);
  ctx.fillRect(x, y, TILE, TILE);
  // 2x2 chiseled flagstone bevel blocks
  for (let ry = 0; ry < 2; ry += 1) {
    for (let rx = 0; rx < 2; rx += 1) {
      const bx = x + rx * 12 + 1;
      const by = y + ry * 12 + 1;
      const shade = (rx + ry + h) % 2 === 0 ? '#94a3b8' : '#7f8ea3';
      ctx.fillStyle = shade;
      ctx.fillRect(bx, by, 10, 10);
      ctx.fillStyle = lightenHex(shade, 1.2);
      ctx.fillRect(bx, by, 10, 1);
      ctx.fillRect(bx, by, 1, 9);
      ctx.fillStyle = shadeHex(shade, 0.7);
      ctx.fillRect(bx, by + 9, 10, 1);
      ctx.fillRect(bx + 9, by + 1, 1, 9);
    }
  }
}

function drawFlowersOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  pal: TownThemePalette,
  time: number,
): void {
  const sway = Math.round(Math.sin(time * 2.6 + h) * 0.6);
  const colors = ['#fb7185', '#fde047', '#f472b6', '#ffffff', '#60a5fa'];
  const c1 = colors[h % colors.length];
  const c2 = colors[(h + 2) % colors.length];
  const pts: [number, number, string][] = [
    [6, 7, c1],
    [16, 6, c2],
    [10, 16, c2],
    [18, 17, c1],
  ];
  for (const [fx, fy, col] of pts) {
    ctx.fillStyle = shadeHex(pal.tallGrass, 0.85);
    ctx.fillRect(x + fx + 1, y + fy + 3, 1, 3);
    ctx.fillStyle = col;
    ctx.fillRect(x + fx + sway, y + fy + 1, 3, 1);
    ctx.fillRect(x + fx + 1 + sway, y + fy, 1, 3);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + fx + 1 + sway, y + fy + 1, 1, 1);
  }
}

function drawWaterTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  col: number,
  row: number,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
  time: number,
): void {
  // Deep-to-shallow auto-tiled water
  const isEdge =
    isLandEdgeForWater(n) ||
    isLandEdgeForWater(s) ||
    isLandEdgeForWater(w) ||
    isLandEdgeForWater(e);
  ctx.fillStyle = isEdge ? lightenHex(pal.water, 1.15) : pal.water;
  ctx.fillRect(x, y, TILE, TILE);

  // Rolling pixel caustic waves
  const phase = Math.floor(time * 3.2 + col * 0.7 + row * 0.5);
  const wx = (phase * 5 + col * 7) % 14;
  ctx.fillStyle = pal.waterSpark;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(x + wx, y + 6, 7, 1);
  ctx.fillRect(x + ((wx + 9) % 16), y + 16, 6, 1);
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = shadeHex(pal.water, 0.72);
  ctx.fillRect(x + 2, y + 10, 12, 2);
  ctx.globalAlpha = 1;

  // Crisp overhanging cliff bank & animated foam where water meets land!
  const foamOff = Math.sin(time * 4 + col) > 0 ? 1 : 0;
  if (isLandEdgeForWater(n)) {
    ctx.fillStyle = shadeHex(pal.pathEdge, 0.65);
    ctx.fillRect(x, y, TILE, 3);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x, y + 3 + foamOff, TILE, 2);
  }
  if (isLandEdgeForWater(s)) {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x, y + TILE - 3 - foamOff, TILE, 2);
  }
  if (isLandEdgeForWater(w)) {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x + foamOff, y, 2, TILE);
  }
  if (isLandEdgeForWater(e)) {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x + TILE - 2 - foamOff, y, 2, TILE);
  }

  // Deterministic lily pads on select calm water tiles + periodic sun glint
  const wh = hashCell(col, row);
  if (!isEdge && wh % 17 === 0) {
    const bob = Math.round(Math.sin(time * 2.4 + wh) * 0.6);
    const lx = x + 7 + (wh % 6);
    const ly = y + 8 + ((wh >> 3) % 6) + bob;
    ctx.fillStyle = 'rgba(7, 10, 19, 0.22)';
    ctx.fillRect(lx, ly + 2, 9, 6);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(lx, ly, 9, 6);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(lx + 1, ly, 6, 2);
    ctx.fillStyle = pal.water;
    ctx.fillRect(lx + 5, ly + 2, 4, 2); // notch
    if (wh % 34 === 0) {
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(lx + 2, ly + 1, 3, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(lx + 3, ly + 1, 1, 1);
    }
  } else if (Math.sin(time * 3.8 + col * 1.9 + row * 2.7) > 0.92) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 6 + (wh % 12), y + 5 + ((wh >> 2) % 12), 2, 1);
  }
}

function drawLavaTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
  time: number,
): void {
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x, y, TILE, TILE);
  // Bubbling glowing molten veins
  const pulse = Math.sin(time * 4 + col * 1.1 + row * 0.9);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(x + 2, y + 3 + (pulse > 0 ? 1 : 0), 18, 5);
  ctx.fillRect(x + 4, y + 14 - (pulse > 0 ? 1 : 0), 16, 6);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x + 5, y + 5, 10, 2);
  ctx.fillRect(x + 7, y + 16, 9, 2);
  // Dark cooled basalt crust island
  ctx.fillStyle = '#3f2222';
  ctx.fillRect(x + 2, y + 9, 7, 4);
  ctx.fillRect(x + 15, y + 10, 6, 3);
  // Bright edge glow along land walls
  ctx.fillStyle = '#fb923c';
  if (n !== 'lava') ctx.fillRect(x, y, TILE, 2);
  if (s !== 'lava') ctx.fillRect(x, y + TILE - 2, TILE, 2);
  if (w !== 'lava') ctx.fillRect(x, y, 2, TILE);
  if (e !== 'lava') ctx.fillRect(x + TILE - 2, y, 2, TILE);
  // Animated rising lava bubble pop
  const bPhase = (time * 1.4 + col * 0.7 + row * 0.5) % 1;
  if (bPhase < 0.35 && hashCell(col, row) % 3 === 0) {
    const bx = x + 6 + (hashCell(col, row) % 10);
    const by = y + 8 + ((hashCell(col, row) >> 2) % 8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(bx, by, bPhase > 0.18 ? 4 : 2, bPhase > 0.18 ? 3 : 2);
  }
}

function drawBridgeTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
  time: number,
): void {
  // Show water underneath sides
  ctx.fillStyle = pal.water;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = pal.waterSpark;
  ctx.fillRect(x + 2, y + 4 + (Math.floor(time * 2) % 3), 2, 1);

  const horiz = w === 'bridge' || e === 'bridge' || (n === 'water' || s === 'water');
  if (horiz) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x, y + 1, TILE, TILE - 2);
    for (let px = 0; px < TILE; px += 6) {
      ctx.fillStyle = px % 12 === 0 ? '#a16207' : '#92400e';
      ctx.fillRect(x + px + 1, y + 3, 4, TILE - 6);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(x + px + 1, y + 3, 4, 1);
      // Nail studs
      ctx.fillStyle = '#3f2008';
      ctx.fillRect(x + px + 2, y + 5, 1, 1);
      ctx.fillRect(x + px + 2, y + 18, 1, 1);
    }
    // Rail posts & corner bollards
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x, y + 1, TILE, 2);
    ctx.fillRect(x, y + TILE - 3, TILE, 2);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(x + 1, y, 3, 3);
    ctx.fillRect(x + TILE - 4, y, 3, 3);
    // Cast bridge drop shadow onto water
    ctx.fillStyle = 'rgba(7, 10, 19, 0.25)';
    ctx.fillRect(x, y + TILE - 1, TILE, 2);
  } else {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 1, y, TILE - 2, TILE);
    for (let py = 0; py < TILE; py += 6) {
      ctx.fillStyle = py % 12 === 0 ? '#a16207' : '#92400e';
      ctx.fillRect(x + 3, y + py + 1, TILE - 6, 4);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(x + 3, y + py + 1, TILE - 6, 1);
      ctx.fillStyle = '#3f2008';
      ctx.fillRect(x + 5, y + py + 2, 1, 1);
      ctx.fillRect(x + 18, y + py + 2, 1, 1);
    }
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + 1, y, 2, TILE);
    ctx.fillRect(x + TILE - 3, y, 2, TILE);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(x, y + 1, 3, 3);
    ctx.fillRect(x + TILE - 3, y + 1, 3, 3);
  }
}

function drawDeciduousTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  h: number,
): void {
  // Cast ground shadow ellipse
  ctx.fillStyle = 'rgba(7, 10, 19, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + 13, y + 21, 9.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Textured bark trunk with side highlight
  ctx.fillStyle = '#3b1f0d';
  ctx.fillRect(x + 8, y + 13, 8, 9);
  ctx.fillStyle = '#6b3a1d';
  ctx.fillRect(x + 9, y + 13, 5, 8);
  ctx.fillStyle = '#8b5230';
  ctx.fillRect(x + 10, y + 14, 1, 6);

  // Layered 3D voxel leaf crown clusters
  const dark = pal.treeDark;
  const mid = pal.treeLeaf;
  const lit = lightenHex(pal.treeLeaf, 1.28);
  const crown = lightenHex(pal.treeLeaf, 1.48);

  // Deep shadow canopy base
  ctx.fillStyle = dark;
  ctx.fillRect(x + 1, y + 6, 22, 10);
  ctx.fillRect(x + 3, y + 3, 18, 13);
  // Mid foliage blocks
  ctx.fillStyle = mid;
  ctx.fillRect(x + 2, y + 5, 20, 8);
  ctx.fillRect(x + 4, y + 1, 16, 10);
  // Top-left sunlit leaf puffs
  ctx.fillStyle = lit;
  ctx.fillRect(x + 4, y + 2, 12, 5);
  ctx.fillRect(x + 3, y + 6, 7, 3);
  ctx.fillRect(x + 13, y + 5, 5, 3);
  // Bright crest pixels
  ctx.fillStyle = crown;
  ctx.fillRect(x + 6, y + 2, 5, 2);
  ctx.fillRect(x + 11, y + 4, 3, 1);
  // Occasional tiny berry/blossom accent!
  if (h % 5 === 0) {
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(x + 6, y + 8, 2, 2);
    ctx.fillRect(x + 15, y + 6, 2, 2);
  }
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  _h: number,
  snowy: boolean,
): void {
  ctx.fillStyle = 'rgba(7, 10, 19, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 22, 8.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4a2511';
  ctx.fillRect(x + 10, y + 16, 4, 6);
  const dark = pal.treeDark;
  const mid = pal.treeLeaf;
  const lit = lightenHex(mid, 1.25);

  // 3 stacked tapered conifer tiers
  ctx.fillStyle = dark;
  ctx.fillRect(x + 2, y + 12, 20, 6);
  ctx.fillRect(x + 4, y + 6, 16, 6);
  ctx.fillRect(x + 7, y + 1, 10, 6);

  ctx.fillStyle = mid;
  ctx.fillRect(x + 3, y + 12, 18, 4);
  ctx.fillRect(x + 5, y + 6, 14, 4);
  ctx.fillRect(x + 8, y + 1, 8, 4);

  ctx.fillStyle = lit;
  ctx.fillRect(x + 4, y + 12, 11, 2);
  ctx.fillRect(x + 6, y + 6, 8, 2);
  ctx.fillRect(x + 9, y + 1, 4, 2);

  if (snowy) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 4, y + 12, 15, 2);
    ctx.fillRect(x + 6, y + 6, 11, 2);
    ctx.fillRect(x + 8, y + 1, 7, 2);
  }
}

function drawBoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  _pal: TownThemePalette,
  h: number,
): void {
  ctx.fillStyle = 'rgba(7, 10, 19, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + 13, y + 20, 9.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chiseled faceted Minecraft boulder
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 3, y + 6, 18, 13);
  ctx.fillRect(x + 5, y + 4, 14, 16);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 4, y + 7, 16, 11);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x + 5, y + 5, 13, 9);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 6, y + 6, 7, 4);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x + 7, y + 6, 4, 2);
  // Subtle crack
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 12 + (h % 3), y + 10, 1, 6);
  ctx.fillRect(x + 11 + (h % 3), y + 13, 3, 1);
}

function drawFenceTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  connW: boolean,
  connE: boolean,
): void {
  ctx.fillStyle = 'rgba(7, 10, 19, 0.25)';
  ctx.fillRect(x + 2, y + 19, 20, 3);
  // Horizontal beveled rails
  const lx = connW ? x : x + 3;
  const rx = connE ? x + TILE : x + TILE - 3;
  ctx.fillStyle = '#451a03';
  ctx.fillRect(lx, y + 7, rx - lx, 4);
  ctx.fillRect(lx, y + 14, rx - lx, 4);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(lx, y + 7, rx - lx, 2);
  ctx.fillRect(lx, y + 14, rx - lx, 2);
  // Vertical posts
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + 3, y + 4, 4, 17);
  ctx.fillRect(x + 17, y + 4, 4, 17);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x + 4, y + 5, 2, 15);
  ctx.fillRect(x + 18, y + 5, 2, 15);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(x + 4, y + 5, 2, 1);
  ctx.fillRect(x + 18, y + 5, 2, 1);
}

function drawLedgeTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  h: number,
): void {
  // Stratified cliff drop wall + overhanging grass turf + hop arrow
  ctx.fillStyle = pal.grass;
  ctx.fillRect(x, y, TILE, 8);
  ctx.fillStyle = lightenHex(pal.grassAlt, 1.24);
  ctx.fillRect(x, y + 5, TILE, 3);
  // Turf overhang scallops
  ctx.fillStyle = '#0d111b';
  ctx.fillRect(x, y + 8, TILE, 2);
  // Cliff rock face
  ctx.fillStyle = '#785535';
  ctx.fillRect(x, y + 10, TILE, 11);
  ctx.fillStyle = '#5c3f26';
  ctx.fillRect(x, y + 15, TILE, 6);
  ctx.fillStyle = '#9c7349';
  ctx.fillRect(x + 2 + (h % 6), y + 11, 5, 3);
  ctx.fillRect(x + 13, y + 11, 6, 3);
  // Bottom contact shadow
  ctx.fillStyle = 'rgba(7, 10, 19, 0.34)';
  ctx.fillRect(x, y + 21, TILE, 3);
  // Subtle cream chevron indicating one-way hop down
  ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
  ctx.fillRect(x + 10, y + 13, 4, 2);
  ctx.fillRect(x + 11, y + 15, 2, 2);
}

function drawSignPost(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = 'rgba(7,10,19,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 21, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + 10, y + 13, 4, 8);
  // Carved board with bevel & iron rivets
  ctx.fillStyle = '#291508';
  ctx.fillRect(x + 2, y + 4, 20, 11);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(x + 3, y + 5, 18, 9);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x + 3, y + 5, 18, 2);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x + 6, y + 8, 12, 1);
  ctx.fillRect(x + 6, y + 10, 9, 1);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 4, y + 6, 1, 1);
  ctx.fillRect(x + 19, y + 6, 1, 1);
}

function drawLampPost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  ctx.fillStyle = 'rgba(7,10,19,0.3)';
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 21, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iron pedestal & fluted pole
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 8, y + 18, 8, 4);
  ctx.fillRect(x + 10, y + 7, 4, 12);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 11, y + 8, 1, 10);
  // Glowing glass lantern housing
  const glow = Math.sin(time * 6) > 0 ? '#fef08a' : '#fde047';
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 7, y + 1, 10, 7);
  ctx.fillStyle = glow;
  ctx.fillRect(x + 8, y + 2, 8, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 10, y + 3, 4, 2);
  // Ornate pointed cap
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 6, y, 12, 2);
}

function drawRoofTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  base: string,
  trim: string,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
  style: 'home' | 'lab' | 'center' | 'gym' | 'house',
  col: number,
  row: number,
  time: number,
): void {
  const topEdge = !isRoof(n);
  const botEdge = !isRoof(s);
  const leftEdge = !isRoof(w);
  const rightEdge = !isRoof(e);

  ctx.fillStyle = base;
  ctx.fillRect(x, y, TILE, TILE);

  if (style === 'lab') {
    // Modern brushed steel panels + skylight glass!
    ctx.fillStyle = shadeHex(base, 0.78);
    ctx.fillRect(x, y + 11, TILE, 1);
    ctx.fillRect(x + 11, y, 1, TILE);
    ctx.fillStyle = lightenHex(base, 1.24);
    ctx.fillRect(x + 2, y + 2, 8, 2);
    if ((col + row) % 2 === 0 && !botEdge) {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(x + 4, y + 5, 16, 10);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(x + 6, y + 6, 5, 3);
      ctx.fillRect(x + 12, y + 10, 4, 2);
    }
  } else {
    // Classic 3D pitched shingle rows
    const dark = shadeHex(base, 0.68);
    const lit = lightenHex(base, 1.24);
    for (let sy = 0; sy < TILE; sy += 6) {
      ctx.fillStyle = dark;
      ctx.fillRect(x, y + sy + 5, TILE, 1);
      ctx.fillStyle = lit;
      ctx.fillRect(x, y + sy, TILE, 1);
      const off = (sy / 6) % 2 === 0 ? 0 : 6;
      for (let sx = off; sx < TILE; sx += 12) {
        ctx.fillStyle = dark;
        ctx.fillRect(x + sx, y + sy, 1, 5);
      }
    }
  }

  // Top ridge cap highlight
  if (topEdge) {
    ctx.fillStyle = lightenHex(base, 1.45);
    ctx.fillRect(x, y, TILE, 3);
    ctx.fillStyle = trim;
    ctx.fillRect(x, y + 3, TILE, 1);
  }
  // Bottom eave overhang fascia & drop shadow
  if (botEdge) {
    ctx.fillStyle = trim;
    ctx.fillRect(x, y + TILE - 4, TILE, 2);
    ctx.fillStyle = '#0d111b';
    ctx.fillRect(x, y + TILE - 2, TILE, 2);
  }
  if (leftEdge) {
    ctx.fillStyle = lightenHex(base, 1.2);
    ctx.fillRect(x, y, 2, TILE);
  }
  if (rightEdge) {
    ctx.fillStyle = shadeHex(base, 0.58);
    ctx.fillRect(x + TILE - 2, y, 2, TILE);
  }

  // Iconic lit V-Center cross emblem on bottom center edge
  if (style === 'center' && botEdge && col % 2 === 0 && !leftEdge && !rightEdge) {
    const pulse = Math.sin(time * 4) > 0 ? '#ffffff' : '#fef08a';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 7, y + 4, 10, 10);
    ctx.fillStyle = pulse;
    ctx.fillRect(x + 11, y + 5, 2, 8);
    ctx.fillRect(x + 8, y + 8, 8, 2);
  }

  // Grand Gym golden parapet spikes / shield crest
  if (style === 'gym' && botEdge && !leftEdge && !rightEdge && col % 2 === 0) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 8, y + 6, 8, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 9, y + 7, 6, 6);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(x + 11, y + 8, 2, 4);
  }

  // Cute stone chimney + animated drifting smoke puffs on top-right corner of home roofs
  if (style === 'home' && topEdge && rightEdge) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 13, y + 1, 7, 10);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(x + 14, y + 2, 5, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 12, y, 9, 2);
    // Gentle rising cozy smoke puffs
    for (let i = 0; i < 3; i += 1) {
      const sp = (time * 0.65 + i * 0.33) % 1;
      const sx = x + 15 + Math.round(sp * 7 + Math.sin(time * 2 + i) * 1.5);
      const sy = y - 2 - Math.round(sp * 11);
      const sz = 2 + Math.round(sp * 3);
      ctx.save();
      ctx.globalAlpha = (1 - sp) * 0.58;
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(sx, sy, sz, sz);
      ctx.restore();
    }
  }
}

function drawWallTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  map: VectormonMapDef,
  n: VectormonTile,
  _s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
  h: number,
  col: number,
  row: number,
): void {
  const isOutdoor = map.kind === 'town' || map.kind === 'route';
  const baseWall = isOutdoor ? '#e2d9c8' : map.kind === 'gym' ? '#334155' : map.kind === 'center' ? '#f1f5f9' : '#d6cbb8';
  const darkBrick = shadeHex(baseWall, 0.78);
  const litBrick = lightenHex(baseWall, 1.1);

  ctx.fillStyle = baseWall;
  ctx.fillRect(x, y, TILE, TILE);

  // Masonry brickwork seams
  for (let by = 0; by < TILE; by += 6) {
    ctx.fillStyle = darkBrick;
    ctx.fillRect(x, y + by + 5, TILE, 1);
    const off = (by / 6) % 2 === 0 ? 0 : 6;
    for (let bx = off; bx < TILE; bx += 12) {
      ctx.fillRect(x + bx, y + by, 1, 5);
    }
    ctx.fillStyle = litBrick;
    ctx.fillRect(x + 1, y + by, TILE - 2, 1);
  }

  // Deep eave overhang shadow directly under roof!
  if (isRoof(n)) {
    ctx.fillStyle = 'rgba(7, 10, 19, 0.4)';
    ctx.fillRect(x, y, TILE, 4);
  }

  // Base foundation plinth
  ctx.fillStyle = isOutdoor ? '#64748b' : '#1e293b';
  ctx.fillRect(x, y + TILE - 4, TILE, 4);
  ctx.fillStyle = '#0d111b';
  ctx.fillRect(x, y + TILE - 1, TILE, 1);

  // Recessed warm lit paned windows on outdoor building walls!
  if (isOutdoor && isRoof(n) && (w === 'wall' || e === 'wall') && (col + row) % 2 === 1) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 5, y + 6, 14, 11);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 6, y + 7, 12, 9);
    // Warm glass glint + mullions
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 7, y + 8, 3, 2);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 11, y + 7, 2, 9);
    ctx.fillRect(x + 6, y + 11, 12, 1);
    // Beveled stone windowsill + tiny flower planter box on outdoor brick windows
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 4, y + 16, 16, 2);
    if ((col + row) % 3 === 0) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 5, y + 17, 14, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 6, y + 16, 12, 2);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(x + 7, y + 15, 2, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 13, y + 15, 2, 2);
    }
  }

  // Interior Gym pillar wall accents
  if (map.kind === 'gym' && h % 2 === 0) {
    ctx.fillStyle = map.palette.gymColor;
    ctx.fillRect(x + 4, y + 2, 3, TILE - 6);
    ctx.fillRect(x + 17, y + 2, 3, TILE - 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 3, y + 1, 5, 2);
    ctx.fillRect(x + 16, y + 1, 5, 2);
  }
}

function drawDoorTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  map: VectormonMapDef,
  n: VectormonTile,
  time: number,
): void {
  const isOutdoor = map.kind === 'town' || map.kind === 'route';
  if (isOutdoor) {
    // Wall surround + arched wooden doorway with warm spill light!
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x, y, TILE, TILE);
    if (isRoof(n)) {
      ctx.fillStyle = 'rgba(7,10,19,0.4)';
      ctx.fillRect(x, y, TILE, 4);
    }
    // Arch frame
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 3, y + 2, 18, 22);
    // Warm sunlit glass transom + paneled door
    const glow = Math.sin(time * 2.2) > 0 ? '#fde68a' : '#fcd34d';
    ctx.fillStyle = n === 'roof_center' ? '#38bdf8' : n === 'roof_gym' ? '#facc15' : '#92400e';
    ctx.fillRect(x + 5, y + 4, 14, 18);
    ctx.fillStyle = glow;
    ctx.fillRect(x + 6, y + 5, 12, 6);
    // Center seam & brass handle
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 11, y + 5, 2, 17);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 14, y + 14, 2, 2);
    // Stone threshold mat
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 4, y + 21, 16, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 6, y + 22, 12, 1);
  } else {
    // Interior exit rug doormat
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 2, y + 6, 20, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 4, y + 8, 16, 10);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(x + 5, y + 9, 14, 8);
  }
}

function drawFloorWood(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  _h: number,
  n: VectormonTile,
): void {
  ctx.fillStyle = '#a46f3d';
  ctx.fillRect(x, y, TILE, TILE);
  for (let py = 0; py < TILE; py += 6) {
    ctx.fillStyle = py % 12 === 0 ? '#b87f49' : '#9c6635';
    ctx.fillRect(x, y + py, TILE, 5);
    ctx.fillStyle = '#cf965d';
    ctx.fillRect(x, y + py, TILE, 1);
    ctx.fillStyle = '#6f4520';
    ctx.fillRect(x, y + py + 5, TILE, 1);
    const sx = py % 12 === 0 ? 11 : 20;
    ctx.fillRect(x + sx, y + py, 1, 5);
  }
  if (n === 'wall') {
    ctx.fillStyle = 'rgba(7,10,19,0.28)';
    ctx.fillRect(x, y, TILE, 5);
  }
}

function drawFloorLab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  n: VectormonTile,
): void {
  const c = (col + row) % 2 === 0 ? '#dce6f2' : '#c6d6e8';
  ctx.fillStyle = c;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = lightenHex(c, 1.09);
  ctx.fillRect(x + 1, y + 1, TILE - 2, 1);
  ctx.fillStyle = shadeHex(c, 0.88);
  ctx.fillRect(x, y + TILE - 1, TILE, 1);
  if (n === 'wall') {
    ctx.fillStyle = 'rgba(7,10,19,0.24)';
    ctx.fillRect(x, y, TILE, 5);
  }
}

function drawFloorCenter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  n: VectormonTile,
): void {
  const c = (col + row) % 2 === 0 ? '#f8fafc' : '#ffe4e6';
  ctx.fillStyle = c;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#fecdd3';
  ctx.fillRect(x, y + TILE - 1, TILE, 1);
  ctx.fillRect(x + TILE - 1, y, 1, TILE);
  // Subtle diagonal ceramic floor sheen
  if ((col + row) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x + 3, y + 3, 5, 2);
    ctx.fillRect(x + 4, y + 5, 2, 2);
  }
  if (n === 'wall') {
    ctx.fillStyle = 'rgba(7,10,19,0.2)';
    ctx.fillRect(x, y, TILE, 5);
  }
}

function drawFloorGym(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  pal: TownThemePalette,
  n: VectormonTile,
): void {
  const c = (col + row) % 2 === 0 ? '#1e293b' : '#283548';
  ctx.fillStyle = c;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = mixHex(pal.gymColor, '#475569', 0.65);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  if (n === 'wall') {
    ctx.fillStyle = 'rgba(7,10,19,0.34)';
    ctx.fillRect(x, y, TILE, 5);
  }
}

function drawRugTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  map: VectormonMapDef,
  n: VectormonTile,
  s: VectormonTile,
  w: VectormonTile,
  e: VectormonTile,
): void {
  const accent = map.kind === 'gym' ? map.palette.gymColor : '#b91c1c';
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#facc15';
  if (n !== 'rug') ctx.fillRect(x, y + 1, TILE, 2);
  if (s !== 'rug') ctx.fillRect(x, y + TILE - 3, TILE, 2);
  if (w !== 'rug') ctx.fillRect(x + 1, y, 2, TILE);
  if (e !== 'rug') ctx.fillRect(x + TILE - 3, y, 2, TILE);
  ctx.fillStyle = lightenHex(accent, 1.15);
  ctx.fillRect(x + 6, y + 6, 12, 12);
}

function drawCounterTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  map: VectormonMapDef,
  _connW: boolean,
  _connE: boolean,
): void {
  const top = map.kind === 'center' ? '#e11d48' : '#78350f';
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y + 2, TILE, TILE - 2);
  ctx.fillStyle = top;
  ctx.fillRect(x, y + 3, TILE, 10);
  ctx.fillStyle = lightenHex(top, 1.25);
  ctx.fillRect(x, y + 3, TILE, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x, y + 13, TILE, 9);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x, y + 19, TILE, 3);
}

function drawHealPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
  const pulse = Math.sin(time * 5) > 0 ? '#ef4444' : '#f43f5e';
  for (let i = 0; i < 6; i += 1) {
    const bx = x + 6 + (i % 3) * 6;
    const by = y + 7 + Math.floor(i / 3) * 9;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx - 1, by - 1, 4, 4);
    ctx.fillStyle = pulse;
    ctx.fillRect(bx, by, 2, 2);
  }
}

function drawBedTile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#a46f3d';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + 2, y + 1, 20, 22);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x + 3, y + 2, 18, 4);
  // Crisp white pillow
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x + 4, y + 6, 16, 5);
  // Plush crimson duvet quilt
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x + 4, y + 11, 16, 11);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x + 4, y + 11, 16, 2);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x + 4, y + 20, 16, 2);
}

function drawPcTile(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 3, y + 13, 18, 9);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 2, y + 2, 20, 13);
  const scan = Math.floor(time * 8) % 8;
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(x + 4, y + 4, 16, 9);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(x + 4, y + 4 + scan, 16, 2);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(x + 5, y + 5, 5, 2);
  // Keyboard tray
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x + 5, y + 16, 14, 3);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(x + 17, y + 12, 2, 2);
}

function drawTableTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isBallStand: boolean,
): void {
  ctx.fillStyle = 'rgba(7,10,19,0.28)';
  ctx.fillRect(x + 2, y + 18, 20, 4);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + 1, y + 3, 22, 16);
  ctx.fillStyle = isBallStand ? '#f8fafc' : '#b45309';
  ctx.fillRect(x + 2, y + 4, 20, 11);
  ctx.fillStyle = isBallStand ? '#cbd5e1' : '#d97706';
  ctx.fillRect(x + 2, y + 4, 20, 2);
  if (isBallStand) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 9, y + 7, 6, 4);
  }
}

function drawStairsTile(ctx: CanvasRenderingContext2D, x: number, y: number, up: boolean): void {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 4; i += 1) {
    const shade = up ? 140 + i * 25 : 220 - i * 28;
    ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.85)}, ${Math.round(shade * 0.65)})`;
    ctx.fillRect(x + 2, y + i * 6 + 1, TILE - 4, 4);
  }
}

function drawStatueTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: TownThemePalette,
  time: number,
): void {
  ctx.fillStyle = 'rgba(7,10,19,0.34)';
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 22, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 4, y + 14, 16, 8);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x + 6, y + 4, 12, 12);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x + 7, y + 5, 10, 2);
  // Glowing crystal eyes on Gym statue!
  const eye = Math.sin(time * 4) > 0 ? '#fde047' : pal.gymColor;
  ctx.fillStyle = eye;
  ctx.fillRect(x + 8, y + 8, 2, 2);
  ctx.fillRect(x + 14, y + 8, 2, 2);
}

// ---------------------------------------------------------------------------
// Dynamic Overworld Lighting, Atmospheric Tint & Biome Particles
// ---------------------------------------------------------------------------

export function renderOverworldLightingV2(
  ctx: CanvasRenderingContext2D,
  map: VectormonMapDef,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  time: number,
): void {
  // 1. Dynamic additive light pools around glowing tiles (lamps, lava, PC, heal_pad, statue, doors)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const startCol = Math.max(0, Math.floor(camX / TILE) - 1);
  const endCol = Math.min(map.width - 1, Math.ceil((camX + viewW) / TILE) + 1);
  const startRow = Math.max(0, Math.floor(camY / TILE) - 1);
  const endRow = Math.min(map.height - 1, Math.ceil((camY + viewH) / TILE) + 1);

  for (let row = startRow; row <= endRow; row += 1) {
    for (let col = startCol; col <= endCol; col += 1) {
      const t = map.tiles[row][col];
      let color = '';
      let radius = 0;
      let alpha = 0;
      if (t === 'lamp') {
        color = '#fde047';
        radius = 44 + Math.sin(time * 5 + col) * 2;
        alpha = 0.22;
      } else if (t === 'lava') {
        color = '#f97316';
        radius = 36 + Math.sin(time * 4 + col + row) * 3;
        alpha = 0.16;
      } else if (t === 'pc') {
        color = '#38bdf8';
        radius = 34;
        alpha = 0.16;
      } else if (t === 'heal_pad') {
        color = '#fb7185';
        radius = 36 + Math.sin(time * 5) * 4;
        alpha = 0.2;
      } else if (t === 'statue') {
        color = '#facc15';
        radius = 30;
        alpha = 0.12;
      } else if (t === 'door' && (map.kind === 'town' || map.kind === 'route')) {
        color = '#fde68a';
        radius = 28;
        alpha = 0.14;
      }
      if (!color) continue;
      const sx = col * TILE - camX + TILE / 2;
      const sy = row * TILE - camY + TILE / 2;
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Subtle atmospheric biome tint
  const ti = map.townIndex ?? 1;
  let tint = '';
  let particleCol = '#fef9c3';
  let fallDown = false;
  if (ti === 5) {
    tint = 'rgba(186, 230, 253, 0.08)';
    particleCol = '#ffffff';
    fallDown = true;
  } else if (ti === 6) {
    tint = 'rgba(76, 29, 149, 0.11)';
    particleCol = '#c084fc';
  } else if (ti === 8) {
    tint = 'rgba(190, 18, 60, 0.07)';
    particleCol = '#fda4af';
    fallDown = true;
  } else if (ti === 9) {
    tint = 'rgba(153, 27, 27, 0.12)';
    particleCol = '#fb923c';
  } else if (ti === 10) {
    tint = 'rgba(250, 204, 21, 0.06)';
    particleCol = '#fef08a';
  } else if (ti === 4) {
    tint = 'rgba(249, 115, 22, 0.07)';
    particleCol = '#fed7aa';
  }

  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // 3. Soft drifting outdoor cloud shadows (subtle depth across sunny towns & routes)
  if ((map.kind === 'town' || map.kind === 'route') && ti !== 6 && ti !== 9) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.065)';
    for (let c = 0; c < 3; c += 1) {
      const cw = 96 + (c % 2) * 32;
      const ch = 44 + c * 10;
      const cx = ((c * 145 + time * 9 - camX * 0.4) % (viewW + cw * 2) + (viewW + cw * 2)) % (viewW + cw * 2) - cw;
      const cy = ((c * 102 + 28 - camY * 0.4) % (viewH + ch * 2) + (viewH + ch * 2)) % (viewH + ch * 2) - ch;
      ctx.beginPath();
      ctx.ellipse(cx + cw * 0.5, cy + ch * 0.5, cw * 0.5, ch * 0.42, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Drifting atmospheric motes (outdoor maps only)
  if (map.kind === 'town' || map.kind === 'route') {
    const count = ti === 5 || ti === 8 ? 20 : 12;
    for (let i = 0; i < count; i += 1) {
      const seed = i * 97.3;
      const speedX = fallDown ? 12 + (i % 5) * 3 : 7 + (i % 4) * 2;
      const speedY = fallDown ? 16 + (i % 4) * 5 : -8 - (i % 3) * 3;
      const swayX = ti === 8 ? Math.sin(time * 2.4 + seed) * 6 : 0;
      const px = ((seed * 3.1 + time * speedX + swayX - camX * 0.25) % viewW + viewW) % viewW;
      const py = ((seed * 2.7 + time * speedY - camY * 0.25) % viewH + viewH) % viewH;
      const size = i % 3 === 0 ? 2 : 1;
      ctx.fillStyle = particleCol;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 3 + seed);
      ctx.fillRect(Math.round(px), Math.round(py), size, size);
    }
    // Gentle warm fireflies during evening/night hours
    const hr = new Date().getHours();
    if (hr >= 18 || hr < 6) {
      for (let i = 0; i < 6; i += 1) {
        const fx = ((i * 73 + Math.sin(time * 1.1 + i * 2) * 18 - camX * 0.35) % viewW + viewW) % viewW;
        const fy = ((i * 59 + Math.cos(time * 0.9 + i * 3) * 14 - camY * 0.35) % viewH + viewH) % viewH;
        const glow = Math.max(0, Math.sin(time * 3.2 + i * 1.7));
        if (glow > 0.25) {
          ctx.fillStyle = '#fef08a';
          ctx.globalAlpha = glow * 0.7;
          ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // 4. Soft screen edge vignette to pop the character & UI
  const vig = ctx.createRadialGradient(
    viewW / 2,
    viewH / 2,
    viewW * 0.34,
    viewW / 2,
    viewH / 2,
    viewW * 0.68,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5, 8, 18, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);
}

// ---------------------------------------------------------------------------
// Panoramic Textured Battle Backdrop V2
// ---------------------------------------------------------------------------

export function renderBattleBackdropV2(
  ctx: CanvasRenderingContext2D,
  map: VectormonMapDef,
  isGymLeader: boolean,
  viewW: number,
  _viewH: number,
  time: number,
): void {
  const pal = map.palette;
  const ti = map.townIndex ?? 1;

  // Sky gradient tuned to Gym Leader arena or Biome
  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  if (isGymLeader) {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.6, mixHex(pal.gymColor, '#0f172a', 0.45));
    sky.addColorStop(1, '#1e293b');
  } else if (ti === 5) {
    sky.addColorStop(0, '#0c4a6e');
    sky.addColorStop(0.55, '#38bdf8');
    sky.addColorStop(1, '#e0f2fe');
  } else if (ti === 9) {
    sky.addColorStop(0, '#1c1010');
    sky.addColorStop(0.55, '#7f1d1d');
    sky.addColorStop(1, '#ea580c');
  } else if (ti === 6) {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.6, '#312e81');
    sky.addColorStop(1, '#4c1d95');
  } else if (ti === 10) {
    sky.addColorStop(0, '#1e3a8a');
    sky.addColorStop(0.55, '#0ea5e9');
    sky.addColorStop(1, '#fef08a');
  } else {
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.55, '#7dd3fc');
    sky.addColorStop(1, '#e0f2fe');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, 128);

  // Drifting pixel clouds or stars
  if (isGymLeader || ti === 6 || ti === 9) {
    for (let i = 0; i < 20; i += 1) {
      const sx = (i * 53 + 17) % viewW;
      const sy = (i * 29 + 9) % 72;
      ctx.fillStyle = ti === 9 ? '#fb923c' : '#fef08a';
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2.5 + i);
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 95 + time * (4 + i)) % (viewW + 60)) - 30;
      const cy = 18 + (i % 2) * 18;
      ctx.fillRect(Math.round(cx), cy, 28, 6);
      ctx.fillRect(Math.round(cx) + 5, cy - 4, 16, 4);
    }
  }

  // Far atmospheric haze mountain ridge (subtle depth layer behind near ridge)
  ctx.fillStyle = isGymLeader ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.22)';
  for (let mx = 0; mx < viewW; mx += 28) {
    const mh = 26 + ((mx * 11 + ti * 13) % 30);
    ctx.fillRect(mx, 102 - mh, 28, mh + 12);
  }

  // Distant voxel mountain/pillar horizon silhouette
  ctx.fillStyle = isGymLeader ? '#0d1424' : shadeHex(pal.treeDark, 0.9);
  for (let mx = 0; mx < viewW; mx += 20) {
    const mh = 18 + ((mx * 7 + ti * 19) % 28);
    ctx.fillRect(mx, 108 - mh, 20, mh + 20);
    ctx.fillStyle = isGymLeader ? mixHex(pal.gymColor, '#0d1424', 0.72) : pal.treeLeaf;
    ctx.fillRect(mx, 108 - mh, 20, 3);
    ctx.fillStyle = isGymLeader ? '#0d1424' : shadeHex(pal.treeDark, 0.9);
  }

  // Ground field plane with horizontal depth strips + subtle grass blade texture
  const groundGrad = ctx.createLinearGradient(0, 102, 0, 192);
  groundGrad.addColorStop(0, isGymLeader ? '#1e293b' : pal.grassAlt);
  groundGrad.addColorStop(1, isGymLeader ? '#0f172a' : shadeHex(pal.grass, 0.78));
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, 102, viewW, 90);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 102, viewW, 2);
  if (!isGymLeader) {
    ctx.fillStyle = lightenHex(pal.grassAlt, 1.18);
    for (let i = 0; i < 16; i += 1) {
      const tx = (i * 23 + ti * 9) % (viewW - 6);
      const ty = 114 + ((i * 19) % 62);
      ctx.fillRect(tx, ty, 3, 2);
      ctx.fillRect(tx + 1, ty - 2, 1, 2);
    }
  }

  // Dramatic volumetric spotlights for Gym Leader battles, soft diagonal sunbeams outdoors
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (isGymLeader) {
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(212, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(300, 128);
    ctx.lineTo(168, 128);
    ctx.closePath();
    ctx.fill();
  } else if (ti !== 6 && ti !== 9) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#fef9c3';
    for (let b = 0; b < 2; b += 1) {
      const bx = 28 + b * 112;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 36, 0);
      ctx.lineTo(bx + 92, 128);
      ctx.lineTo(bx + 44, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Beveled 3D battle arena pedestals (enemy upper-right, player lower-left)
  drawArenaPad(ctx, 234, 110, 62, 16, isGymLeader ? '#334155' : pal.path, isGymLeader ? '#facc15' : pal.pathEdge);
  drawArenaPad(ctx, 86, 174, 70, 19, isGymLeader ? '#334155' : pal.path, isGymLeader ? '#facc15' : pal.pathEdge);
}

function drawArenaPad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  topCol: string,
  rimCol: string,
): void {
  // Ground cast rim
  ctx.fillStyle = 'rgba(7, 10, 19, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, rx + 3, ry + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Beveled vertical thickness wall
  ctx.fillStyle = shadeHex(rimCol, 0.65);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Top surface
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Inner crisp ring highlight
  ctx.strokeStyle = lightenHex(topCol, 1.25);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 6, ry - 3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Panoramic Animated Title Screen Backdrop V2
// ---------------------------------------------------------------------------

export function renderTitleBackdropV2(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  time: number,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, '#070f24');
  sky.addColorStop(0.42, '#162f60');
  sky.addColorStop(0.75, '#253b6e');
  sky.addColorStop(1, '#09111f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  // Twinkling pixel starfield
  for (let i = 0; i < 36; i += 1) {
    const sx = (i * 61 + 19) % viewW;
    const sy = (i * 37 + 11) % 155;
    ctx.fillStyle = i % 5 === 0 ? '#fde047' : '#e0f2fe';
    ctx.globalAlpha = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.7));
    ctx.fillRect(sx, sy, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 1;

  // Voxel silhouette mountain range along horizon
  ctx.fillStyle = '#0c1a36';
  for (let mx = 0; mx < viewW; mx += 16) {
    const mh = 26 + ((mx * 13) % 44);
    ctx.fillRect(mx, 206 - mh, 16, mh + 90);
    ctx.fillStyle = '#1e3a6e';
    ctx.fillRect(mx, 206 - mh, 16, 2);
    ctx.fillStyle = '#0c1a36';
  }

  // Dramatic glowing showcase spotlight behind starter
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createRadialGradient(viewW / 2, 148, 8, viewW / 2, 148, 88);
  beam.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  beam.addColorStop(0.55, 'rgba(250, 204, 21, 0.12)');
  beam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.arc(viewW / 2, 148, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Glowing voxel display pedestal
  drawArenaPad(ctx, viewW / 2, 174, 62, 13, '#1e293b', '#38bdf8');

  // Subtle retro CRT scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < viewH; y += 4) ctx.fillRect(0, y, viewW, 1);
}

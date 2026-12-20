import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { VECTORMON_MAPS } from '../game/vectormonWorld';
import { COLLISION_LAYERS } from './contracts';
import {
  VECTOR_TILE_GID,
  findSafeSpawnPoint,
  mergeSolidTileColliders,
  parseTiledJsonToTileMapData,
  resolveAabbMovement,
  vectormonMapToTileMapData,
} from './vectormonMapAdapter';

test('vectormonMapAdapter.ts stays strictly pure (no rendering or DOM imports)', () => {
  const src = readFileSync(resolve(process.cwd(), 'src/sim/vectormonMapAdapter.ts'), 'utf8');
  assert.doesNotMatch(src, /from\s+['"](three|pixi\.js|pixi-filters|react|react-dom)['"]/);
  assert.doesNotMatch(src, /\b(window|document|localStorage)\b/);
});

test('all 42 Vectormon maps convert cleanly to TileMapData with safe spawns', () => {
  const ids = Object.keys(VECTORMON_MAPS);
  assert.equal(ids.length, 42);
  for (const id of ids) {
    const def = VECTORMON_MAPS[id]!;
    const mapped = vectormonMapToTileMapData(def);
    assert.equal(mapped.id, def.id);
    assert.equal(mapped.elevation.length, def.width * def.height);
    assert.ok(mapped.layers.some((l) => l.name === 'Ground'));
    assert.ok(mapped.layers.some((l) => l.name === 'Cliffs'));
    const spawn = findSafeSpawnPoint(mapped);
    assert.ok(Number.isFinite(spawn.x) && Number.isFinite(spawn.z));
    for (const box of mapped.colliders) {
      assert.ok(box.maxX > box.minX && box.maxZ > box.minZ);
    }
  }
});

test('greedy AABB collider merging collapses adjacent cliff tiles into single boxes', () => {
  const grid = [
    ['rock', 'rock', 'rock', 'grass'],
    ['rock', 'rock', 'rock', 'grass'],
  ] as const;
  const boxes = mergeSolidTileColliders(grid, 4, 2, 1);
  assert.equal(boxes.length, 1);
  assert.equal(boxes[0]!.minX, -2);
  assert.equal(boxes[0]!.maxX, 1);
  assert.equal(boxes[0]!.minZ, -1);
  assert.equal(boxes[0]!.maxZ, 1);
  assert.equal(boxes[0]!.layer, COLLISION_LAYERS.WALL_SOLID);
});

test('resolveAabbMovement slides on solid walls and allows southward ledge hops', () => {
  const wall = { minX: 1, maxX: 2, minZ: -2, maxZ: 2, layer: COLLISION_LAYERS.WALL_SOLID, tag: 'rock' };
  const p = { x: 0.5, z: 0 };
  resolveAabbMovement(p, 1.0, 0.5, 0.3, [wall]);
  assert.ok(Math.abs(p.x - 0.7) < 1e-6, `Expected stop at 0.7, got ${p.x}`);
  assert.ok(Math.abs(p.z - 0.5) < 1e-6, `Expected smooth Z slide to 0.5, got ${p.z}`);

  const ledge = { minX: -2, maxX: 2, minZ: 0.5, maxZ: 1.0, layer: COLLISION_LAYERS.ONE_WAY_LEDGE, tag: 'ledge' };
  const hopSouth = { x: 0, z: 0.2 };
  resolveAabbMovement(hopSouth, 0, 1.2, 0.2, [ledge]);
  assert.ok(Math.abs(hopSouth.z - 1.4) < 1e-6, `Expected southward hop to pass ledge, got ${hopSouth.z}`);

  const blockNorth = { x: 0, z: 1.4 };
  resolveAabbMovement(blockNorth, 0, -1.0, 0.2, [ledge]);
  assert.ok(Math.abs(blockNorth.z - 1.2) < 1e-6, `Expected northward walk blocked at 1.2, got ${blockNorth.z}`);
});

test('parseTiledJsonToTileMapData handles cross-game object layers', () => {
  const map = parseTiledJsonToTileMapData({
    id: 'test_tiled',
    name: 'Test Route',
    width: 10,
    height: 10,
    tilewidth: 16,
    tileheight: 16,
    layers: [
      { name: 'Ground', type: 'tilelayer', width: 10, height: 10, data: new Array(100).fill(VECTOR_TILE_GID.grass) },
      {
        name: 'Warps',
        type: 'objectgroup',
        objects: [{ id: 1, name: 'to_town', x: 16, y: 32, width: 16, height: 16, properties: [{ name: 'targetMap', value: 'town_1' }] }],
      },
      {
        name: 'AtmosphereZones',
        type: 'objectgroup',
        objects: [{ id: 2, name: 'dusk_grove', x: 0, y: 0, width: 64, height: 64, properties: [{ name: 'lightingPresetId', value: 'dusk' }] }],
      },
    ],
    tilesets: [{ firstgid: 1, name: 'base', tilewidth: 16, tileheight: 16, imagewidth: 128, imageheight: 128, columns: 8 }],
  });
  assert.equal(map.warps[0]!.targetMapId, 'town_1');
  assert.equal(map.atmosphereZones[0]!.lightingPresetId, 'dusk');
});

test('vectormonMapToTileMapData centers warp targetX/targetZ in target map space', async () => {
  const { extractBuildingFootprints, isInteriorSouthCutawayTile } = await import('./vectormonMapAdapter');
  const dims = Object.fromEntries(
    Object.entries(VECTORMON_MAPS).map(([id, m]) => [id, { width: m.width, height: m.height }]),
  );
  const town1 = vectormonMapToTileMapData(VECTORMON_MAPS.town_1!, 1, dims);
  const homeWarp = town1.warps.find((w) => w.targetMapId === 'home_downstairs')!;
  assert.ok(homeWarp);
  // home_downstairs is 10x8, target tile (4, 6) centered -> (4.5 - 5, 6.5 - 4) = (-0.5, 2.5)
  assert.equal(homeWarp.targetX, -0.5);
  assert.equal(homeWarp.targetZ, 2.5);

  // Verify every warp across all 42 maps stays strictly inside its target map's centered bounds
  for (const def of Object.values(VECTORMON_MAPS)) {
    const mapped = vectormonMapToTileMapData(def, 1, dims);
    for (const w of mapped.warps) {
      const dest = dims[w.targetMapId];
      assert.ok(dest, `Missing dest map ${w.targetMapId}`);
      assert.ok(Math.abs(w.targetX) < dest.width * 0.5, `Warp ${w.id} targetX ${w.targetX} out of bounds`);
      assert.ok(Math.abs(w.targetZ) < dest.height * 0.5, `Warp ${w.id} targetZ ${w.targetZ} out of bounds`);
    }
  }

  // Building footprint extraction on New Vector Town detects all 4 buildings with upright doors
  const bldgs = extractBuildingFootprints(VECTORMON_MAPS.town_1!, 1);
  assert.equal(bldgs.length, 4);
  for (const b of bldgs) {
    assert.equal(b.hasFrontWallRow, true);
    assert.equal(b.height, 3);
    assert.ok(b.doorOffsetCol >= 0 && b.doorWorldX !== null);
  }

  // Interior south-wall cutaway detection
  assert.equal(isInteriorSouthCutawayTile('interior', 8, 7, 'wall'), true);
  assert.equal(isInteriorSouthCutawayTile('interior', 8, 7, 'rug'), true);
  assert.equal(isInteriorSouthCutawayTile('interior', 8, 0, 'wall'), false);
  assert.equal(isInteriorSouthCutawayTile('town', 16, 15, 'wall'), false);
});


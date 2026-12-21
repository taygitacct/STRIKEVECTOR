/**
 * Automated verification suite for the Vectormon HD-2D Overhaul
 * (`src/render3d/vectormonHd2dAdapter.test.ts`).
 *
 * Covers Phase 6 test matrix:
 * - All 42 maps: biome classification, interior south-wall cutaway, target-map centered warps
 * - Building-footprint extraction (flush vertical door anchor, `hasFrontWallRow`)
 * - Sprite atlas LRU eviction & UV gutter bounds
 * - 14/14 flagship 3D boss ID matching
 * - Weather inference, tier budgets, Reduced Flashing & South Park matte-paper guards
 * - Zero breaking invariants on save keys & map coverage
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { VECTORMON_MAPS } from '../game/vectormonWorld';
import {
  FINALE_3D_BOSS_LIST,
  matchFinale3DBossId,
} from '../rendering/finale3DBossManifest';
import {
  getWeatherParticleCount,
  shouldEnableWetFloorReflections,
} from '../rendering/environmentalWeather';
import { getHd2dPostFxTierBudget } from '../sim/lightingMath';
import {
  extractBuildingFootprints,
  isInteriorMapKind,
  isInteriorSouthCutawayTile,
  vectormonMapToTileMapData,
  type TargetMapDimension,
} from '../sim/vectormonMapAdapter';
import {
  SpriteLruTracker,
  getCharacterCellUv,
  getSpeciesCellUv,
} from './vectormonSpriteAtlasCache';
import {
  inferVectormonWeatherKind,
  mapTierToGraphicsQuality,
} from './Hd2dWeatherLayer';

const ALL_MAP_LIST = Object.values(VECTORMON_MAPS);
const ALL_MAP_DIMS: Record<string, TargetMapDimension> = Object.fromEntries(
  ALL_MAP_LIST.map((m) => [m.id, { width: m.width, height: m.height }]),
);

test('all 42 maps convert with centered target warps and valid indoor cutaway flags', () => {
  assert.equal(ALL_MAP_LIST.length, 42, 'expected 42 connected Vectormon maps');

  for (const map of ALL_MAP_LIST) {
    const data = vectormonMapToTileMapData(map, 1, ALL_MAP_DIMS);
    assert.equal(data.id, map.id);

    for (let i = 0; i < data.warps.length; i += 1) {
      const w = data.warps[i]!;
      const raw = map.warps[i]!;
      const dest = VECTORMON_MAPS[raw.toMap];
      assert.ok(dest, `warp target map ${raw.toMap} must exist for ${map.id}`);
      const expectX = raw.toX + 0.5 - dest.width * 0.5;
      const expectZ = raw.toY + 0.5 - dest.height * 0.5;
      assert.ok(
        Math.abs(w.targetX - expectX) < 1e-6 && Math.abs(w.targetZ - expectZ) < 1e-6,
        `warp ${map.id}->${raw.toMap} target mismatch: got (${w.targetX},${w.targetZ}) want (${expectX},${expectZ})`,
      );
    }

    if (isInteriorMapKind(map.kind)) {
      const southRow = map.tiles[map.height - 1] ?? [];
      const hasWall = southRow.includes('wall');
      assert.ok(
        hasWall || southRow.includes('rug'),
        `interior ${map.id} should define a south wall or exit rug row`,
      );
      if (hasWall) {
        assert.equal(
          isInteriorSouthCutawayTile(map.kind, map.height, map.height - 1, 'wall'),
          true,
          `interior ${map.id} south wall must trigger cutaway`,
        );
      }
      assert.equal(
        isInteriorSouthCutawayTile(map.kind, map.height, 0, 'wall'),
        false,
        `interior ${map.id} north wall must remain full height`,
      );
    }
  }
});

test('extractBuildingFootprints detects flush vertical door anchors on New Vector Town', () => {
  const town1 = VECTORMON_MAPS.town_1!;
  const buildings = extractBuildingFootprints(town1, 1);
  assert.ok(buildings.length >= 4, `expected at least 4 buildings in town_1, got ${buildings.length}`);
  for (const b of buildings) {
    assert.equal(b.hasFrontWallRow, true, `${b.id} must merge its front wall row`);
    assert.ok(b.doorOffsetCol >= 0, `${b.id} must anchor an upright front door`);
    assert.ok(
      b.doorWorldX !== null && b.doorWorldX > b.minX && b.doorWorldX < b.maxX,
      `${b.id} doorWorldX must fall inside the building facade width`,
    );
    assert.equal(b.height, 3, `${b.id} should merge roof(2) + front wall(1) into 3 tiles`);
  }
});

test('SpriteLruTracker evicts oldest unused textures and preserves recently touched entries', () => {
  const disposed: string[] = [];
  const makeEntry = (id: string) => ({ dispose: () => disposed.push(id) });
  const lru = new SpriteLruTracker<{ dispose: () => void }>(4);

  lru.set('a', makeEntry('a'));
  lru.set('b', makeEntry('b'));
  lru.set('c', makeEntry('c'));
  lru.set('d', makeEntry('d'));
  assert.equal(lru.size, 4);
  assert.equal(lru.evictions, 0);

  // Touch 'a' so 'b' becomes the oldest entry
  assert.ok(lru.get('a'));
  lru.set('e', makeEntry('e'));
  assert.equal(lru.size, 4);
  assert.equal(lru.evictions, 1);
  assert.deepEqual(disposed, ['b']);
  assert.ok(lru.get('a'));
  assert.equal(lru.get('b'), undefined);
});

test('character and species atlas UV rects stay strictly inside [0, 1] with extruded gutters', () => {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const [u0, v0, us, vs] = getCharacterCellUv(col, row);
      assert.ok(u0 > 0 && u0 + us < 1, `char U out of gutter bounds (${col},${row})`);
      assert.ok(v0 > 0 && v0 + vs < 1, `char V out of gutter bounds (${col},${row})`);
    }
  }
  for (let frame = 0; frame < 2; frame += 1) {
    const [u0, v0, us, vs] = getSpeciesCellUv(frame);
    assert.ok(u0 > 0 && u0 + us < 1, `species U out of gutter bounds (${frame})`);
    assert.ok(v0 > 0 && v0 + vs < 1, `species V out of gutter bounds (${frame})`);
  }
});

test('all 17 flagship 3D bosses match cleanly via matchFinale3DBossId', () => {
  assert.equal(FINALE_3D_BOSS_LIST.length, 17, 'expected 17 flagship 3D boss specs');
  for (const spec of FINALE_3D_BOSS_LIST) {
    const matched = matchFinale3DBossId(spec.matchBossIds[0]!, spec.label);
    assert.equal(matched, spec.id, `expected ${spec.matchBossIds[0]} to match ${spec.id}`);
    assert.ok(
      spec.modelPath.startsWith('./assets/models/') && spec.modelPath.endsWith('.glb'),
      `${spec.id} modelPath must be relative zero-404 path`,
    );
  }
});

test('weather, Reduced Flashing, South Park matte paper, and tier budgets obey invariants', () => {
  // South Park strictly matte: wet-floor sheen NEVER enabled
  assert.equal(shouldEnableWetFloorReflections('rain', 'ultra', true, false), false);
  assert.equal(shouldEnableWetFloorReflections('embers', 'high', true, false), false);

  // Reduced Flashing strictly disables wet sheen & reduces weather density
  assert.equal(shouldEnableWetFloorReflections('rain', 'ultra', false, true), false);
  const fullRain = getWeatherParticleCount('rain', 'high', false);
  const calmRain = getWeatherParticleCount('rain', 'high', true);
  assert.ok(calmRain < fullRain, 'reducedFlashing must reduce weather particle density');

  // Indoor maps suppress exterior weather
  assert.equal(inferVectormonWeatherKind('home_downstairs', 'Home 1F', true, true), 'none');
  assert.equal(inferVectormonWeatherKind('town_5', 'Frostveil Town', false, false), 'snow');
  assert.equal(inferVectormonWeatherKind('town_4', 'Emberforge City', false, false), 'embers');
  assert.equal(inferVectormonWeatherKind('town_1', 'New Vector Town', false, true), 'rain');

  // Tier mapping & budgets
  assert.equal(mapTierToGraphicsQuality('cinematic'), 'ultra');
  assert.equal(mapTierToGraphicsQuality('balanced'), 'high');
  assert.equal(mapTierToGraphicsQuality('performance'), 'classic');

  const swBudget = getHd2dPostFxTierBudget('cinematic', true, false);
  assert.equal(swBudget.pixelRatioCap, 1.0, 'software WebGL must cap pixel ratio to 1.0');
  assert.equal(swBudget.shadowMapSize, 0, 'software WebGL must disable shadow maps');
});

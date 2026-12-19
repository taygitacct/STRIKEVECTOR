import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import {
  CANONICAL_CAMERA_PRESETS,
  CANONICAL_FIXED_DT,
  CANONICAL_TOD_MIN_SPRITE_AMBIENT,
  COLLISION_LAYERS,
  canonicalJsonStringify,
  computeFnv1aChecksum,
  createEntitySoA,
  createSaveEnvelope,
  validateSaveEnvelope,
  type CameraPreset,
  type PalettePreset,
  type SaveEnvelope,
  type TileMapData,
} from './contracts';

test('src/sim/contracts.ts stays strictly pure (no rendering or DOM imports)', () => {
  const src = readFileSync(resolve(process.cwd(), 'src/sim/contracts.ts'), 'utf8');
  assert.doesNotMatch(src, /from\s+['"](three|pixi\.js|pixi-filters|react|react-dom)['"]/);
  assert.doesNotMatch(src, /\b(window|document|localStorage)\b/);
});

test('createEntitySoA allocates clean zero-GC typed arrays with -1 gridNext sentinels', () => {
  const soa = createEntitySoA(500);
  assert.equal(soa.capacity, 500);
  assert.equal(soa.activeCount, 0);
  assert.equal(soa.posX.length, 500);
  assert.equal(soa.prevX.length, 500);
  assert.equal(soa.velZ.length, 500);
  assert.equal(soa.alive.length, 500);
  assert.equal(soa.gridNext.length, 500);
  assert.equal(soa.gridNext[0], -1);
  assert.equal(soa.gridNext[499], -1);
  assert.equal(soa.alive[0], 0);

  const clamped = createEntitySoA(0);
  assert.equal(clamped.capacity, 1);
});

test('COLLISION_LAYERS bitmasks are distinct powers of two', () => {
  const values = Object.values(COLLISION_LAYERS);
  const unique = new Set(values);
  assert.equal(unique.size, values.length);
  for (const v of values) {
    assert.ok(v > 0 && (v & (v - 1)) === 0, `Expected power of two, got ${v}`);
  }
});

test('CANONICAL_CAMERA_PRESETS relax DoF blur for swarm_arena and keep fixed dt at 1/60', () => {
  assert.equal(CANONICAL_FIXED_DT, 1 / 60);
  const town: CameraPreset = CANONICAL_CAMERA_PRESETS.explore_town;
  const swarm: CameraPreset = CANONICAL_CAMERA_PRESETS.swarm_arena;
  assert.ok(swarm.dofBlurScale <= 0.35 && swarm.dofBlurScale < town.dofBlurScale);
  assert.ok(CANONICAL_TOD_MIN_SPRITE_AMBIENT >= 0.4);
});

test('SaveEnvelope checksum is canonical, deterministic, and detects corruption / future schemas', () => {
  const a = { z: 1, a: { b: 2, a: 3 }, list: [1, { y: true, x: false }] };
  const b = { list: [1, { x: false, y: true }], a: { a: 3, b: 2 }, z: 1 };
  assert.equal(canonicalJsonStringify(a), canonicalJsonStringify(b));
  assert.equal(computeFnv1aChecksum(a), computeFnv1aChecksum(b));

  const env: SaveEnvelope<typeof a> = createSaveEnvelope(a, 2, '1.0.0', '2026-12-19T12:00:00Z', 'pre_v2');
  assert.equal(env.checksum.length, 8);
  assert.equal(validateSaveEnvelope(env, 2).status, 'ok');
  assert.equal(validateSaveEnvelope(env, 1).status, 'future_version');

  const tampered = { ...env, payload: { ...a, z: 999 } };
  assert.equal(validateSaveEnvelope(tampered, 2).status, 'checksum_mismatch');
  assert.equal(validateSaveEnvelope(null, 2).status, 'invalid_structure');
});

test('TileMapData and PalettePreset contracts accept clean pure-data payloads', () => {
  const map: TileMapData = {
    id: 'route_1',
    name: 'Route 1',
    kind: 'route',
    width: 2,
    height: 2,
    tileSize: 1,
    elevation: [0, 0, 0, 1],
    layers: [{ name: 'ground', type: 'tilelayer', width: 2, height: 2, data: [1, 1, 1, 2] }],
    tilesets: [],
    colliders: [{ minX: 1, maxX: 2, minZ: 1, maxZ: 2, layer: COLLISION_LAYERS.WALL_SOLID, tag: 'cliff' }],
    warps: [],
    encounters: [],
    waveAnchors: [],
    atmosphereZones: [],
    defaultLightingPresetId: 'route_day',
    defaultCameraPresetId: 'explore_route',
  };
  const palette: PalettePreset = {
    id: 'route_night_lantern',
    biome: 'woodland',
    timeBand: 'night',
    sun: { color: '#89a8e8', intensity: 0.95, azimuthDeg: 225, elevationDeg: 34, castShadow: true },
    hemisphere: { skyColor: '#334d80', groundColor: '#1d2430', intensity: 0.85 },
    fog: { type: 'FogExp2', color: '#1a243b', density: 0.022 },
    practicalLights: {
      lanternColor: '#ff9e42',
      lanternIntensityMultiplier: 1.35,
      emissiveWindowMultiplier: 1.25,
      maxShadowPointLights: 2,
      maxPointLights: 8,
    },
    grading: {
      exposure: 1.05,
      contrast: 1.06,
      saturation: 0.94,
      lutStrength: 0.65,
      shadowTint: '#182442',
      highlightTint: '#ffe3b8',
    },
    bloom: { luminanceThreshold: 1.0, intensity: 0.48 },
    readabilityFloor: { minSpriteAmbient: 0.42, playerRimLightIntensity: 0.25 },
  };
  assert.equal(map.colliders.length, 1);
  assert.ok(palette.bloom.luminanceThreshold >= 1.0);
  assert.ok(palette.readabilityFloor.minSpriteAmbient >= CANONICAL_TOD_MIN_SPRITE_AMBIENT);
});

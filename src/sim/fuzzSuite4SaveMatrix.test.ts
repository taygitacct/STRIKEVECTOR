/**
 * Phase 6 CI Invariant Suite 4 — Save Migration & Corrupt-Byte Matrix (`src/sim/fuzzSuite4SaveMatrix.test.ts`)
 *
 * Tests `SaveEnvelope` checksum verification, forward-only migration chains (`v1 -> v2 -> v3`),
 * deprecated map/item redirects, corrupt-byte `.bak` fallback, future-version write guard,
 * and atomic `.tmp` swap cleanup using an in-memory `StorageLike` double.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createSaveEnvelope } from './contracts.ts';
import {
  clearSaveWithEnvelope,
  getBackupKey,
  getTempKey,
  loadSaveWithEnvelope,
  resolveSafeItemId,
  resolveSafeMapId,
  saveWithEnvelope,
  type SavePipelineOptions,
  type StorageLike,
} from './saveEnvelope.ts';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { store.set(k, v); },
    removeItem: (k) => { store.delete(k); },
  };
}

interface TestSaveV3 {
  name: string;
  mapId: string;
  coins: number;
  items: string[];
  migratedTag: string;
}

const VALID_MAPS = new Set(['town_1', 'route_1', 'town_2']);
const VALID_ITEMS = new Set(['potion', 'ultra_ball', 'vector_ball']);

const TEST_OPTS: SavePipelineOptions<TestSaveV3> = {
  key: 'sv_test_save',
  currentSchemaVersion: 3,
  appVersion: '3.0.0',
  nowIso: () => '2026-12-19T12:00:00.000Z',
  migrations: {
    // v1 -> v2: rename old gold -> coins & add migratedTag
    1: (old: unknown) => {
      const r = old as Record<string, unknown>;
      return {
        name: String(r.name ?? 'HERO'),
        mapId: String(r.mapId ?? 'town_1'),
        coins: Number(r.gold ?? 0),
        items: Array.isArray(r.items) ? r.items : [],
        migratedTag: 'v1_to_v2',
      };
    },
    // v2 -> v3: remap deprecated map & item aliases
    2: (old: unknown) => {
      const r = old as Record<string, unknown>;
      const rawItems = Array.isArray(r.items) ? r.items : [];
      return {
        ...r,
        mapId: resolveSafeMapId(r.mapId, VALID_MAPS, 'town_1'),
        items: rawItems
          .map((id) => resolveSafeItemId(String(id), VALID_ITEMS))
          .filter((x): x is string => x !== null),
        migratedTag: `${String(r.migratedTag ?? 'v2')}_to_v3`,
      };
    },
  },
  legacyAdapter: (raw) =>
    raw && typeof raw === 'object' && 'gold' in raw
      ? { fromVersion: 1, payload: raw }
      : null,
  validateAndSanitize: (payload) => {
    const r = payload as TestSaveV3;
    return {
      name: String(r.name || 'HERO'),
      mapId: resolveSafeMapId(r.mapId, VALID_MAPS, 'town_1'),
      coins: Math.max(0, Number.isFinite(r.coins) ? Math.floor(r.coins) : 0),
      items: Array.isArray(r.items) ? r.items : [],
      migratedTag: String(r.migratedTag ?? 'fresh'),
    };
  },
};

test('saveEnvelope stays pure headless TS without rendering/DOM globals', () => {
  const src = fs.readFileSync(new URL('./saveEnvelope.ts', import.meta.url), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\bfrom\s+['"](three|pixi\.js|react)['"]/);
  assert.doesNotMatch(code, /\b(window|document|localStorage)\b/);
});

test('CI Suite 4: legacy v1 save auto-wraps, runs v1->v2->v3 chain, redirects deprecated IDs, and keeps .bak', () => {
  const storage = createMemoryStorage();
  const legacyRaw = JSON.stringify({
    name: 'ARIA',
    mapId: 'old_beta_town',
    gold: 420,
    items: ['old_potion', 'hyper_ball', 'deleted_relic'],
  });
  storage.setItem(TEST_OPTS.key, legacyRaw);

  const res = loadSaveWithEnvelope(storage, TEST_OPTS);
  assert.equal(res.status, 'migrated');
  assert.equal(res.schemaVersion, 3);
  assert.equal(res.data?.name, 'ARIA');
  assert.equal(res.data?.mapId, 'town_1');
  assert.equal(res.data?.coins, 420);
  assert.deepEqual(res.data?.items, ['potion', 'ultra_ball']);
  assert.equal(res.data?.migratedTag, 'v1_to_v2_to_v3');

  // Raw legacy bytes preserved in .bak and .tmp cleaned up atomically.
  assert.equal(storage.getItem(getBackupKey(TEST_OPTS.key)), legacyRaw);
  assert.equal(storage.getItem(getTempKey(TEST_OPTS.key)), null);

  // Subsequent load is 'ok' with verified checksum.
  const res2 = loadSaveWithEnvelope(storage, TEST_OPTS);
  assert.equal(res2.status, 'ok');
  assert.equal(res2.data?.coins, 420);
});

test('CI Suite 4: corrupt-byte checksum failure recovers cleanly from rolling .bak snapshot', () => {
  const storage = createMemoryStorage();
  saveWithEnvelope(storage, TEST_OPTS, {
    name: 'KAI',
    mapId: 'route_1',
    coins: 100,
    items: ['potion'],
    migratedTag: 'ok',
  });
  saveWithEnvelope(storage, TEST_OPTS, {
    name: 'KAI',
    mapId: 'town_2',
    coins: 250,
    items: ['potion', 'ultra_ball'],
    migratedTag: 'ok',
  });

  // Flip a field inside the live JSON without updating checksum -> checksum mismatch.
  const liveParsed = JSON.parse(storage.getItem(TEST_OPTS.key)!) as {
    payload: TestSaveV3;
  };
  liveParsed.payload.coins = 999999;
  storage.setItem(TEST_OPTS.key, JSON.stringify(liveParsed));

  const recovered = loadSaveWithEnvelope(storage, TEST_OPTS);
  assert.equal(recovered.status, 'recovered_backup');
  assert.equal(recovered.data?.coins, 100);
  assert.equal(recovered.data?.mapId, 'route_1');

  // Missing primary save after interrupted swap also restores from .bak.
  storage.removeItem(TEST_OPTS.key);
  const restored = loadSaveWithEnvelope(storage, TEST_OPTS);
  assert.equal(restored.status, 'recovered_backup');
  assert.equal(restored.data?.coins, 100);

  clearSaveWithEnvelope(storage, TEST_OPTS.key);
  assert.equal(loadSaveWithEnvelope(storage, TEST_OPTS).status, 'empty');
});

test('CI Suite 4: future schemaVersion rejects load and blocks accidental overwrite', () => {
  const storage = createMemoryStorage();
  const futureEnv = createSaveEnvelope(
    { name: 'NOVA', mapId: 'town_1', coins: 777, items: [], migratedTag: 'v99' },
    99,
    '99.0.0',
    '2030-01-01T00:00:00.000Z',
  );
  const rawFuture = JSON.stringify(futureEnv);
  storage.setItem(TEST_OPTS.key, rawFuture);

  const loaded = loadSaveWithEnvelope(storage, TEST_OPTS);
  assert.equal(loaded.status, 'future_version');
  assert.equal(loaded.data, null);

  const writeAttempt = saveWithEnvelope(storage, TEST_OPTS, {
    name: 'OLD_CLIENT',
    mapId: 'town_1',
    coins: 0,
    items: [],
    migratedTag: 'old',
  });
  assert.equal(writeAttempt.ok, false);
  assert.equal(writeAttempt.blockedByFutureVersion, true);
  assert.equal(storage.getItem(TEST_OPTS.key), rawFuture, 'Newer save must remain untouched');
});

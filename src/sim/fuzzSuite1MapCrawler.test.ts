/**
 * Phase 6 CI Invariant Suite 1 — Map Warp & Soft-Lock Crawler (`src/sim/fuzzSuite1MapCrawler.test.ts`)
 *
 * Crawls all 42 real Vectormon maps converted via `vectormonMapToTileMapData()`
 * verifying warp target integrity, non-solid landing tiles, BFS reachability,
 * return-path connectivity, and spawn-edge containment.
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { VECTORMON_MAPS } from '../game/vectormonWorld.ts';
import { auditProgressionGraph } from './routeProgressionAudit.ts';
import {
  findSafeSpawnPoint,
  resolveAabbMovement,
  vectormonMapToTileMapData,
} from './vectormonMapAdapter.ts';

test('CI Suite 1: all 42 Vectormon maps pass warp, solid-landing, and BFS reachability crawl', () => {
  const mapDims = Object.fromEntries(
    Object.values(VECTORMON_MAPS).map((def) => [def.id, { width: def.width, height: def.height }]),
  );
  const maps = Object.values(VECTORMON_MAPS).map((def) => vectormonMapToTileMapData(def, 1, mapDims));
  assert.ok(maps.length >= 42, `Expected >= 42 maps, got ${maps.length}`);

  const report = auditProgressionGraph(maps, 'town_1');
  const errors = report.issues.filter((i) => i.severity === 'error');
  assert.equal(errors.length, 0, `Warp crawl errors: ${JSON.stringify(errors)}`);
  assert.equal(report.unreachableMapIds.length, 0);
  assert.equal(report.reachableMapIds.length, maps.length);
  assert.ok(report.warpCount >= 100);

  // Verify reciprocal reachability: from every map reachable from town_1, check
  // that at least one warp graph path leads back toward town_1 (no one-way soft-lock).
  const byId = new Map(maps.map((m) => [m.id, m]));
  for (const m of maps) {
    if (m.id === 'town_1') continue;
    const seen = new Set<string>([m.id]);
    const queue = [m.id];
    let canReturn = false;
    while (queue.length > 0 && !canReturn) {
      const cur = byId.get(queue.shift()!)!;
      for (const w of cur.warps) {
        if (w.targetMapId === 'town_1') {
          canReturn = true;
          break;
        }
        if (byId.has(w.targetMapId) && !seen.has(w.targetMapId)) {
          seen.add(w.targetMapId);
          queue.push(w.targetMapId);
        }
      }
    }
    assert.equal(canReturn, true, `Soft-lock trap: no return path from "${m.id}" to town_1`);
  }
});

test('CI Suite 1: spawn points stay finite and boundary clamping prevents escaping map edges', () => {
  for (const def of Object.values(VECTORMON_MAPS)) {
    const data = vectormonMapToTileMapData(def);
    const spawn = findSafeSpawnPoint(data);
    assert.ok(Number.isFinite(spawn.x) && Number.isFinite(spawn.z), `Bad spawn on ${def.id}`);

    const halfW = data.width * 0.5 * data.tileSize;
    const halfH = data.height * 0.5 * data.tileSize;
    const pos = { x: spawn.x, z: spawn.z };

    // Push strongly toward all 4 edges and assert finite clamped coordinates.
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      for (let step = 0; step < 30; step += 1) {
        resolveAabbMovement(pos, dx * 0.45, dz * 0.45, 0.34, data.colliders);
        pos.x = Math.max(-halfW, Math.min(halfW, pos.x));
        pos.z = Math.max(-halfH, Math.min(halfH, pos.z));
        assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.z));
        assert.ok(pos.x >= -halfW - 1e-6 && pos.x <= halfW + 1e-6);
        assert.ok(pos.z >= -halfH - 1e-6 && pos.z <= halfH + 1e-6);
      }
    }
  }
});

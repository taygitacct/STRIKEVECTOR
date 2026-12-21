import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { GUNDAM_SCENARIOS, GUNDAM_SCENARIO_MAP } from './gundamCatalog.ts';
import {
  GundamNavGrid,
  NAV_INF_COST,
  type FlowVectorOut,
} from './gundamNavGrid.ts';
import type { GundamScenarioDef } from './gundamTypes.ts';

function followFlowField(
  grid: GundamNavGrid,
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  maxSteps = 400,
): { reached: boolean; steps: number; hitBlocked: boolean } {
  const field = grid.getOrBakeFlowField(goalX, goalZ);
  assert.ok(field, `Expected flow field for goal (${goalX}, ${goalZ})`);

  let x = startX;
  let z = startZ;
  const out: FlowVectorOut = { x: 0, z: 0, reachable: false, cost: NAV_INF_COST };
  const goalSnap = grid.findNearestWalkableCell(grid.worldToCx(goalX), grid.worldToCz(goalZ));
  assert.ok(goalSnap);

  for (let i = 0; i < maxSteps; i += 1) {
    const cx = grid.worldToCx(x);
    const cz = grid.worldToCz(z);
    if (!grid.isCellWalkable(cx, cz)) {
      return { reached: false, steps: i, hitBlocked: true };
    }
    if (cx === goalSnap.cx && cz === goalSnap.cz) {
      return { reached: true, steps: i, hitBlocked: false };
    }
    grid.sampleFlowVector(field, x, z, out);
    if (!out.reachable || (out.x === 0 && out.z === 0)) {
      return { reached: false, steps: i, hitBlocked: false };
    }
    // Verify unit vector normalization
    const mag = Math.hypot(out.x, out.z);
    assert.ok(Math.abs(mag - 1) < 1e-4, `Flow vector not normalized: ${mag}`);
    x += out.x * grid.cellSize * 0.6;
    z += out.z * grid.cellSize * 0.6;
  }
  return { reached: false, steps: maxSteps, hitBlocked: false };
}

test('All 3 UC 1979 maps have 100% flow-field reachability between bases, resources, relays, and portals', () => {
  for (const scenario of GUNDAM_SCENARIOS) {
    const grid = new GundamNavGrid(scenario);
    const a = scenario.campASpawn.basePos;
    const b = scenario.campBSpawn.basePos;

    // Camp A <-> Camp B full cross-map navigation
    const aToB = followFlowField(grid, a.x, a.z, b.x, b.z);
    assert.equal(aToB.reached, true, `${scenario.id}: Camp A cannot reach Camp B`);
    assert.equal(aToB.hitBlocked, false, `${scenario.id}: flow path clipped a blocked cell`);

    // Every resource node, relay, and portal reachable from Camp A
    for (const node of scenario.resourceNodes) {
      const res = followFlowField(grid, a.x, a.z, node.x, node.z);
      assert.equal(res.reached, true, `${scenario.id}: node ${node.id} unreachable from Camp A`);
    }
    for (const relay of scenario.relays) {
      const res = followFlowField(grid, a.x, a.z, relay.x, relay.z);
      assert.equal(res.reached, true, `${scenario.id}: relay ${relay.id} unreachable from Camp A`);
    }
    for (const portal of scenario.portals) {
      const res = followFlowField(grid, a.x, a.z, portal.x, portal.z);
      assert.equal(res.reached, true, `${scenario.id}: portal ${portal.id} unreachable from Camp A`);
    }
  }
});

test('Side 7 colony bulkhead blocks direct LOS and forces flow paths cleanly through airlocks', () => {
  const side7 = GUNDAM_SCENARIO_MAP.uc_side_7!;
  const grid = new GundamNavGrid(side7);

  // Straight line across bulkhead upper section (z = -55) is blocked
  assert.equal(grid.isLineOfSightClearXZ(60, -55, 190, -55), false);
  // Straight line through central launch airlock (z = 0) is open
  assert.equal(grid.isLineOfSightClearXZ(60, 0, 190, 0), true);
  // Portal flag stamped on central breach
  assert.equal(grid.isPortalAt(125, 0), true);
  assert.equal(grid.isPortalAt(-100, 0), false);

  // Destroying a factory shed frees its cells and invalidates the flow-field version
  const beforeVersion = grid.version;
  assert.equal(grid.isWorldWalkable(16, -64), false);
  const changed = grid.setObstacleActive('s7_bldg_ne', false);
  assert.equal(changed, true);
  assert.equal(grid.version, beforeVersion + 1);
  assert.equal(grid.isWorldWalkable(16, -64), true);
  assert.equal(grid.isLineOfSightClearXZ(-30, -64, 65, -64), true);
});

test('Flow-field LRU cache hits cleanly and snaps blocked goals to nearest walkable cell', () => {
  const loum = GUNDAM_SCENARIO_MAP.uc_battle_of_loum!;
  const grid = new GundamNavGrid(loum, { cacheSize: 4 });

  const first = grid.getOrBakeFlowField(0, 0);
  const second = grid.getOrBakeFlowField(4, 4); // same cell (25, 15)
  assert.ok(first && second);
  assert.equal(first.goalCell, second.goalCell);
  assert.equal(first, second, 'Same goal cell should return cached flow field instance');

  // Clicking directly inside Shoal Boulder NW-1 (-135, -120) still resolves to walkable cell
  assert.equal(grid.isWorldWalkable(-135, -120), false);
  const snappedField = grid.getOrBakeFlowField(-135, -120);
  assert.ok(snappedField);
  assert.equal(grid.isCellWalkable(snappedField.goalCx, snappedField.goalCz), true);

  // Theater hazard & radar checks
  assert.ok(grid.getRadarMultiplierAt(0, 0) < 0.7);
  assert.equal(grid.isHazardAt(0, 0), true);
  assert.equal(grid.getRadarMultiplierAt(-300, -180), 1.0);
  assert.equal(grid.getElevationForBand('low'), -24);
  assert.equal(grid.getElevationForBand('high'), 36);
});

test('Massive 3.2km x 3.2km planetary/space sector bakes flow field quickly with zero NaNs', () => {
  const megaSector: GundamScenarioDef = {
    ...GUNDAM_SCENARIO_MAP.uc_battle_of_loum!,
    id: 'bench_a_baoa_qu_3200m',
    halfWidthM: 1600,
    halfDepthM: 1600,
    navCellSizeM: 32, // 100 x 100 = 10,000 cells
    obstacles: [
      { id: 'fort_core', shape: 'cylinder', label: 'A Baoa Qu Core', x: 0, y: 0, z: 0, radiusOrHalfW: 190, halfD: 190, heightM: 320, blocksMovement: true, blocksLineOfSight: true, destructible: false, maxHp: 99999 },
      { id: 'reef_w', shape: 'asteroid', label: 'Debris Reef W', x: -640, y: 0, z: -280, radiusOrHalfW: 120, halfD: 120, heightM: 90, blocksMovement: true, blocksLineOfSight: true, destructible: false, maxHp: 9999 },
      { id: 'reef_e', shape: 'asteroid', label: 'Debris Reef E', x: 640, y: 0, z: 280, radiusOrHalfW: 120, halfD: 120, heightM: 90, blocksMovement: true, blocksLineOfSight: true, destructible: false, maxHp: 9999 },
    ],
    hazards: [],
    portals: [],
  };

  const grid = new GundamNavGrid(megaSector);
  assert.equal(grid.cols, 100);
  assert.equal(grid.rows, 100);

  const t0 = performance.now();
  const field = grid.getOrBakeFlowField(1200, 1200);
  const elapsedMs = performance.now() - t0;

  assert.ok(field);
  assert.ok(grid.lastExpandedCells > 8000, `Expected >8000 walkable cells, got ${grid.lastExpandedCells}`);
  assert.ok(elapsedMs < 120, `3.2km mega-sector bake took too long: ${elapsedMs.toFixed(2)}ms`);

  const res = followFlowField(grid, -1200, -1200, 1200, 1200, 600);
  assert.equal(res.reached, true, 'Cross-map navigation on 3.2km sector must succeed around A Baoa Qu');
  assert.equal(res.hitBlocked, false);
});

test('gundamNavGrid.ts stays strictly headless (zero DOM/Three/React/Pixi imports)', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, 'gundamNavGrid.ts'), 'utf8');
  const forbidden = /(?:from|import\s*\()\s*['"](?:three|pixi\.js|react|react-dom)/;
  assert.equal(forbidden.test(src), false);
  assert.equal(/\b(?:window|document)\./.test(src), false);
});

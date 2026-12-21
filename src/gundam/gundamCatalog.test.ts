import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  GUNDAM_SCENARIOS,
  GUNDAM_STRUCTURES,
  GUNDAM_THEATERS,
  GUNDAM_TIMELINES,
  GUNDAM_TIMELINE_MAP,
  GUNDAM_UNITS,
  GUNDAM_WEAPONS,
  getScenariosForTimeline,
  getTimelinesInReleaseOrder,
  getUnitsForCamp,
  isPointInsideObstacleXZ,
  resolveGundamModelUrl,
  resolveScenarioZoneAt,
} from './gundamCatalog.ts';

test('Gundam timelines follow strict Japanese TV anime release order (1979 -> 2022)', () => {
  const ordered = getTimelinesInReleaseOrder();
  assert.equal(ordered.length, 11);

  const expectedOrder = ['uc', 'fc', 'ac', 'aw', 'cc', 'ce', 'ad', 'ag', 'rc', 'pd', 'as'];
  assert.deepEqual(
    ordered.map((t) => t.id),
    expectedOrder,
  );

  for (let i = 0; i < ordered.length; i += 1) {
    assert.equal(ordered[i]!.releaseOrder, i + 1);
    if (i > 0) {
      assert.ok(
        ordered[i]!.releaseYear > ordered[i - 1]!.releaseYear,
        `Expected ${ordered[i]!.id} (${ordered[i]!.releaseYear}) to follow ${ordered[i - 1]!.id} (${ordered[i - 1]!.releaseYear})`,
      );
    }
    assert.equal(GUNDAM_TIMELINE_MAP[ordered[i]!.id].code, ordered[i]!.code);
  }

  assert.equal(ordered[0]!.releaseYear, 1979);
  assert.equal(ordered[0]!.playableInChapterOne, true);
  assert.equal(ordered[10]!.releaseYear, 2022);
});

test('Gundam UC 1979 starter rosters & weapons are complete and referentially valid', () => {
  const campAUnits = getUnitsForCamp('uc', 'camp_a');
  const campBUnits = getUnitsForCamp('uc', 'camp_b');

  assert.ok(campAUnits.length >= 6, 'Earth Federation should have Pilot, Worker, Fighter, Grunt, Ace, Carrier');
  assert.ok(campBUnits.length >= 6, 'Zeon should have Pilot, Worker, Grunt, Heavy, Ace, Carrier');

  // Verify symmetric role coverage for RTS balance
  for (const requiredClass of ['pilot', 'worker', 'grunt_ms', 'ace_ms', 'carrier']) {
    assert.ok(
      campAUnits.some((u) => u.unitClass === requiredClass),
      `Camp A missing required class ${requiredClass}`,
    );
    assert.ok(
      campBUnits.some((u) => u.unitClass === requiredClass),
      `Camp B missing required class ${requiredClass}`,
    );
  }

  for (const unit of Object.values(GUNDAM_UNITS)) {
    assert.ok(unit.weapons.length >= 1, `${unit.id} must have at least 1 weapon`);
    for (const weaponId of unit.weapons) {
      assert.ok(GUNDAM_WEAPONS[weaponId], `${unit.id} references unknown weapon ${weaponId}`);
    }
    if (unit.secondaryWeaponId) {
      assert.ok(
        GUNDAM_WEAPONS[unit.secondaryWeaponId],
        `${unit.id} references unknown secondary weapon ${unit.secondaryWeaponId}`,
      );
    }
    if (unit.meleeWeaponId) {
      assert.ok(
        GUNDAM_WEAPONS[unit.meleeWeaponId],
        `${unit.id} references unknown melee weapon ${unit.meleeWeaponId}`,
      );
    }
    assert.ok(unit.maxHp > 0 && unit.radiusM > 0 && unit.heightM > 0);
    assert.ok(unit.cockpitEyeRatio > 0.3 && unit.cockpitEyeRatio < 1.0);
    assert.ok(unit.boostSpeedMps >= unit.moveSpeedMps);
    assert.ok(unit.cost.supply >= 1);
  }

  // All 7 StarCraft-style structures must exist
  assert.equal(Object.keys(GUNDAM_STRUCTURES).length, 7);
});

test('All 3 UC 1979 scenario maps pass strict bounds, clearance, portal, and balance checks', () => {
  const ucScenarios = getScenariosForTimeline('uc');
  assert.equal(ucScenarios.length, 3);
  assert.deepEqual(
    ucScenarios.map((s) => s.theaterId),
    ['oneill_colony', 'zero_g_space', 'earth_gravity'],
  );

  for (const scenario of GUNDAM_SCENARIOS) {
    const theater = GUNDAM_THEATERS[scenario.theaterId];
    assert.ok(theater, `Missing theater physics for ${scenario.theaterId}`);
    assert.ok(scenario.halfWidthM >= 300 && scenario.halfDepthM >= 180);
    assert.equal(scenario.navCellSizeM, 16, 'navCellSizeM aligns with 16m spatial hash grid');

    // Verify Rival Ace exists
    if (scenario.rivalAceUnitId) {
      assert.ok(GUNDAM_UNITS[scenario.rivalAceUnitId], `Unknown rival ace in ${scenario.id}`);
    }

    // Verify both spawns are in-bounds and clear of every solid obstacle
    for (const spawn of [scenario.campASpawn, scenario.campBSpawn]) {
      assert.ok(
        Math.abs(spawn.basePos.x) + 30 <= scenario.halfWidthM &&
          Math.abs(spawn.basePos.z) + 30 <= scenario.halfDepthM,
        `${scenario.id} ${spawn.camp} basePos too close to map border`,
      );
      assert.ok(
        Math.abs(spawn.rallyPos.x) + 20 <= scenario.halfWidthM &&
          Math.abs(spawn.rallyPos.z) + 20 <= scenario.halfDepthM,
        `${scenario.id} ${spawn.camp} rallyPos too close to map border`,
      );

      for (const obs of scenario.obstacles) {
        assert.equal(
          isPointInsideObstacleXZ(spawn.basePos.x, spawn.basePos.z, 28, obs),
          false,
          `${scenario.id} ${spawn.camp} base overlaps obstacle ${obs.id}`,
        );
        assert.equal(
          isPointInsideObstacleXZ(spawn.rallyPos.x, spawn.rallyPos.z, 12, obs),
          false,
          `${scenario.id} ${spawn.camp} rally overlaps obstacle ${obs.id}`,
        );
      }

      // Verify initial units exist & don't spawn inside obstacles
      for (const group of spawn.initialUnits) {
        const unit = GUNDAM_UNITS[group.unitId];
        assert.ok(unit, `${scenario.id} references unknown initial unit ${group.unitId}`);
        const ux = spawn.basePos.x + group.offsetX;
        const uz = spawn.basePos.z + group.offsetZ;
        assert.ok(
          Math.abs(ux) + unit.radiusM <= scenario.halfWidthM &&
            Math.abs(uz) + unit.radiusM <= scenario.halfDepthM,
          `${scenario.id} unit ${group.unitId} spawns out of bounds`,
        );
        for (const obs of scenario.obstacles) {
          assert.equal(
            isPointInsideObstacleXZ(ux, uz, unit.radiusM + 4, obs),
            false,
            `${scenario.id} initial unit ${group.unitId} overlaps obstacle ${obs.id}`,
          );
        }
      }
    }

    // Verify all resource nodes are in-bounds and clear of obstacles
    const seenIds = new Set<string>();
    for (const node of scenario.resourceNodes) {
      assert.equal(seenIds.has(node.id), false, `Duplicate resource id ${node.id}`);
      seenIds.add(node.id);
      assert.ok(
        Math.abs(node.x) + node.radiusM <= scenario.halfWidthM &&
          Math.abs(node.z) + node.radiusM <= scenario.halfDepthM,
        `${scenario.id} resource node ${node.id} out of bounds`,
      );
      for (const obs of scenario.obstacles) {
        assert.equal(
          isPointInsideObstacleXZ(node.x, node.z, node.radiusM + 4, obs),
          false,
          `${scenario.id} resource node ${node.id} overlaps obstacle ${obs.id}`,
        );
      }
      // Ensure rally points never sit on top of resource nodes
      for (const spawn of [scenario.campASpawn, scenario.campBSpawn]) {
        const rallyDist = Math.hypot(spawn.rallyPos.x - node.x, spawn.rallyPos.z - node.z);
        assert.ok(
          rallyDist > node.radiusM + 10,
          `${scenario.id} ${spawn.camp} rallyPos too close (${rallyDist.toFixed(1)}m) to node ${node.id}`,
        );
      }
    }

    // Verify fair symmetric starting distance to nearest Alloy & Fuel nodes
    const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
    for (const kind of ['alloy', 'fuel'] as const) {
      const nodes = scenario.resourceNodes.filter((n) => n.kind === kind);
      const nearestA = Math.min(
        ...nodes.map((n) => dist(scenario.campASpawn.basePos.x, scenario.campASpawn.basePos.z, n.x, n.z)),
      );
      const nearestB = Math.min(
        ...nodes.map((n) => dist(scenario.campBSpawn.basePos.x, scenario.campBSpawn.basePos.z, n.x, n.z)),
      );
      assert.ok(
        Math.abs(nearestA - nearestB) <= 1.0,
        `${scenario.id} unfair starting ${kind} distance: A=${nearestA.toFixed(1)}m vs B=${nearestB.toFixed(1)}m`,
      );
    }

    // Verify relays are in-bounds and clear of obstacles
    for (const relay of scenario.relays) {
      assert.ok(
        Math.abs(relay.x) + relay.captureRadiusM <= scenario.halfWidthM &&
          Math.abs(relay.z) + relay.captureRadiusM <= scenario.halfDepthM,
        `${scenario.id} relay ${relay.id} out of bounds`,
      );
      for (const obs of scenario.obstacles) {
        assert.equal(
          isPointInsideObstacleXZ(relay.x, relay.z, 8, obs),
          false,
          `${scenario.id} relay ${relay.id} center overlaps obstacle ${obs.id}`,
        );
      }
    }

    // Verify O'Neill Colony has explicit interior <-> exterior portals clear of solid walls
    if (scenario.theaterId === 'oneill_colony') {
      assert.ok(scenario.portals.length >= 2, 'O\'Neill colony must have multiple airlock breaches');
      assert.equal(theater.tracksColonyIntegrity, true);
      for (const portal of scenario.portals) {
        assert.notEqual(portal.fromZone, portal.toZone);
        for (const obs of scenario.obstacles) {
          assert.equal(
            isPointInsideObstacleXZ(portal.x, portal.z, 12, obs),
            false,
            `${scenario.id} portal ${portal.id} blocked by obstacle ${obs.id}`,
          );
        }
      }
    }
  }
});

test('Gundam M0.1 asset URL & scenario zone helpers stay safe and relative', () => {
  assert.equal(resolveGundamModelUrl('RX78_Head'), './assets/models/gundam/rx78_head.glb');
  assert.equal(resolveGundamModelUrl('../evil/mesh-01'), './assets/models/gundam/evilmesh-01.glb');
  assert.throws(() => resolveGundamModelUrl('///'));

  const side7 = getScenariosForTimeline('uc').find((s) => s.id === 'uc_side_7')!;
  assert.equal(resolveScenarioZoneAt(side7, -200, 0), 'colony_interior');
  assert.equal(resolveScenarioZoneAt(side7, 200, 0), 'colony_exterior');

  const loum = getScenariosForTimeline('uc').find((s) => s.id === 'uc_battle_of_loum')!;
  assert.equal(resolveScenarioZoneAt(loum, 0, 0), 'space');

  const odessa = getScenariosForTimeline('uc').find((s) => s.id === 'uc_operation_odessa')!;
  assert.equal(resolveScenarioZoneAt(odessa, 0, 0), 'ground');
});

test('Gundam M0.1 modules stay strictly headless (zero DOM/Three/React/Pixi imports)', () => {
  const forbidden = /(?:from|import\s*\()\s*['"](?:three|pixi\.js|react|react-dom)/;
  for (const file of ['gundamTypes.ts', 'gundamCatalog.ts']) {
    const src = fs.readFileSync(path.join(import.meta.dirname, file), 'utf8');
    assert.equal(forbidden.test(src), false, `${file} must not import renderer/UI libraries`);
    assert.equal(/\b(?:window|document)\./.test(src), false, `${file} must not reference DOM globals`);
  }
});

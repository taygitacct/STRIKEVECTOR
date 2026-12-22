/**
 * Headless Node verification for M2b RTS Selection, Formation & Radial Aim helpers (`gundamOrders.ts`).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeFormationOffsets,
  computeGroupCentroid,
  findArmyUnits,
  findIdleWorkers,
  findSameTypeUnits,
  isDoubleTap,
  resolveAimRayFocusTarget,
  resolveSmartRightClickOrder,
  resolveStructureRallyPoint,
} from './gundamOrders.ts';

test('computeFormationOffsets spaces squads symmetrically perpendicular to travel heading', () => {
  assert.deepEqual(computeFormationOffsets(0, 0), []);
  assert.deepEqual(computeFormationOffsets(1, 0), [{ dx: 0, dz: 0 }]);

  const slots = computeFormationOffsets(4, 0, 20);
  assert.equal(slots.length, 4);
  // Expect centroid near (0, 0) so squad centers neatly around clicked destination
  const avgX = slots.reduce((s, p) => s + p.dx, 0) / slots.length;
  const avgZ = slots.reduce((s, p) => s + p.dz, 0) / slots.length;
  assert.ok(Math.abs(avgX) < 1e-6);
  assert.ok(Math.abs(avgZ) < 1e-6);

  // Pairwise spacing prevents unit stacking
  for (let i = 0; i < slots.length; i += 1) {
    for (let j = i + 1; j < slots.length; j += 1) {
      const dist = Math.hypot(slots[i]!.dx - slots[j]!.dx, slots[i]!.dz - slots[j]!.dz);
      assert.ok(dist >= 16, `expected clean spacing >= 16m, got ${dist.toFixed(2)}`);
    }
  }
});

test('resolveSmartRightClickOrder follows RTS priority (rally, enemy, capturable, harvest, enemy struct, move/attack-move)', () => {
  const base = {
    playerCamp: 'camp_a' as const,
    selectedUnitCount: 2,
    hasSelectedWorker: true,
    selectedStructureId: null,
    units: [{ id: 10, camp: 'camp_b' as const, alive: true, x: 50, z: 0, radiusM: 6 }],
    capturables: [{ id: 'cap_gm', captured: false, x: 120, z: 0, captureRadiusM: 28 }],
    nodes: [{ id: 'n1', remaining: 500, x: -80, z: 0, radiusM: 12 }],
    structures: [{ id: 99, camp: 'camp_b' as const, alive: true, x: 200, z: 0, radiusM: 22 }],
  };

  // Enemy unit focus
  const dEnemy = resolveSmartRightClickOrder({ ...base, clickX: 54, clickZ: 2 });
  assert.equal(dEnemy?.kind, 'focus_unit');
  assert.equal(dEnemy?.targetUnitId, 10);

  // Neutral derelict MS capture
  const dCap = resolveSmartRightClickOrder({ ...base, clickX: 122, clickZ: 4 });
  assert.equal(dCap?.kind, 'capture_suit');
  assert.equal(dCap?.targetCapturableId, 'cap_gm');

  // Resource node harvest (when worker selected)
  const dNode = resolveSmartRightClickOrder({ ...base, clickX: -78, clickZ: 2 });
  assert.equal(dNode?.kind, 'harvest_node');
  assert.equal(dNode?.targetNodeId, 'n1');

  // Non-worker clicking resource node issues normal move instead
  const dNoWorker = resolveSmartRightClickOrder({ ...base, hasSelectedWorker: false, clickX: -78, clickZ: 2 });
  assert.equal(dNoWorker?.kind, 'move');

  // Enemy structure attack
  const dStruct = resolveSmartRightClickOrder({ ...base, clickX: 205, clickZ: 0 });
  assert.equal(dStruct?.kind, 'attack_structure');
  assert.equal(dStruct?.targetStructureId, 99);

  // Friendly production structure selected with no units sets rally point
  const dRally = resolveSmartRightClickOrder({
    ...base,
    selectedUnitCount: 0,
    selectedStructureId: 7,
    clickX: 10,
    clickZ: 30,
  });
  assert.equal(dRally?.kind, 'set_rally');
  assert.equal(dRally?.targetStructureId, 7);

  // Force attack-move overrides empty ground move
  const dAtk = resolveSmartRightClickOrder({ ...base, forceAttackMove: true, clickX: 0, clickZ: 120 });
  assert.equal(dAtk?.kind, 'attack_move');
});

test('resolveAimRayFocusTarget selects enemy aligned to cockpit reticle over closer off-axis target', () => {
  const picked = resolveAimRayFocusTarget(
    0,
    12,
    0,
    0,
    0,
    -1, // aiming straight along -Z
    'camp_a',
    [
      { id: 1, alive: true, camp: 'camp_b', x: 65, y: 0, z: -40, heightM: 18, radiusM: 5 }, // off-axis close
      { id: 2, alive: true, camp: 'camp_b', x: 2, y: 4, z: -180, heightM: 18, radiusM: 5 }, // dead-center
    ],
  );
  assert.ok(picked);
  assert.equal(picked.id, 2);

  // Target behind camera is ignored
  const none = resolveAimRayFocusTarget(
    0,
    12,
    0,
    0,
    0,
    -1,
    'camp_a',
    [{ id: 3, alive: true, camp: 'camp_b', x: 0, y: 4, z: 90, heightM: 18, radiusM: 5 }],
  );
  assert.equal(none, null);
});

test('selection helpers filter same-type, idle workers, army, centroid, rally bounds, and double-taps', () => {
  const roster = [
    { id: 1, defId: 'eff_ball', camp: 'camp_a' as const, alive: true, x: 0, z: 0, unitClass: 'worker' as const, orderKind: 'idle' },
    { id: 2, defId: 'eff_ball', camp: 'camp_a' as const, alive: true, x: 20, z: 0, unitClass: 'worker' as const, orderKind: 'harvest' },
    { id: 3, defId: 'eff_gm', camp: 'camp_a' as const, alive: true, x: 40, z: 20, unitClass: 'grunt_ms' as const, orderKind: 'move' },
    { id: 4, defId: 'zeon_zaku_ii', camp: 'camp_b' as const, alive: true, x: 50, z: 50, unitClass: 'grunt_ms' as const, orderKind: 'idle' },
  ];

  assert.deepEqual(findSameTypeUnits(roster, 'camp_a', 'eff_ball'), [1, 2]);
  assert.deepEqual(findIdleWorkers(roster, 'camp_a'), [1]);
  assert.deepEqual(findArmyUnits(roster, 'camp_a'), [3]);

  const byId = new Map(roster.map((u) => [u.id, u]));
  const c = computeGroupCentroid([1, 2], (id) => byId.get(id));
  assert.deepEqual(c, { x: 10, z: 0 });

  assert.deepEqual(resolveStructureRallyPoint(999, -999, 240, 200, 12), { x: 228, z: -188 });
  assert.equal(isDoubleTap(1000, 1250), true);
  assert.equal(isDoubleTap(1000, 1500), false);
});

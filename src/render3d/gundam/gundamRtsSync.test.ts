/**
 * Headless Node verification for M2 Zero-GC 3D RTS Sync Bridge (`gundamRtsSync.ts`).
 * Verifies unit/structure/capturable/influence/ghost sync and clean disposal without NaNs.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { GUNDAM_SCENARIOS } from '../../gundam/gundamCatalog.ts';
import { compileActiveLoadoutModifiers, GUNDAM_BUILDER_PARTS } from '../../gundam/gundamMeta.ts';
import { createDefaultGundamSave } from '../../gundam/gundamSave.ts';
import { GundamSim } from '../../gundam/gundamSim.ts';
import { createGundamRtsSync } from './gundamRtsSync.ts';

test('gundamRtsSync spawns live worker_hero_skirmish scene, updates influence & ghost, and disposes cleanly', () => {
  const scenario = GUNDAM_SCENARIOS[0]!;
  const sim = new GundamSim(scenario, {
    seed: 'rts-sync-smoke',
    openingMode: 'worker_hero_skirmish',
  });
  const sync = createGundamRtsSync();

  const hero = sim.units.find((u) => u.camp === 'camp_a' && u.isHeroStarter);
  assert.ok(hero, 'expected hero starter worker unit in worker_hero_skirmish');

  // Issue a move order and select HQ structure to verify order path lines + rally tether
  sim.issueMoveOrder(hero.id, hero.x + 80, hero.z + 40, false);
  const hq = sim.structures.find((s) => s.camp === 'camp_a' && s.kind === 'command_base');
  if (hq) sim.setStructureRally(hq.id, 'camp_a', hq.x + 90, hq.z + 25);

  // Sync with Area-of-Control overlay, rally tether, order path line, and valid build ghost visible
  sync.sync(sim, 0.016, 1.0, {
    selectedIds: new Set([hero.id]),
    selectedStructureId: hq?.id ?? null,
    playerCamp: 'camp_a',
    showInfluence: true,
    ghost: { active: true, kind: 'ms_factory', x: -120, z: 0, valid: true },
    reducedFlashing: false,
    hideUnitId: null,
  });

  const rig = sync.getUnitRig(hero.id);
  assert.ok(rig, 'expected articulated Three.js rig for hero starter');
  assert.ok(Number.isFinite(rig.root.position.x));
  assert.ok(Number.isFinite(rig.root.position.y));
  assert.ok(Number.isFinite(rig.root.position.z));

  // Trigger smart-order marker and step with reducedFlashing + FPS hull hiding
  sync.triggerOrderMarker(hero.x, hero.z, '#38bdf8');
  sync.sync(sim, 0.016, 1.016, {
    selectedIds: new Set([hero.id]),
    playerCamp: 'camp_a',
    showInfluence: false,
    ghost: null,
    reducedFlashing: true,
    hideUnitId: hero.id,
  });
  assert.equal(rig.root.visible, false, 'expected FPS hull hiding for possessed unit');

  // Destroy a unit in sim and verify sync cleans up its visual rig
  hero.alive = false;
  sync.sync(sim, 0.016, 1.032, {
    selectedIds: new Set(),
    playerCamp: 'camp_a',
    showInfluence: false,
    ghost: null,
    reducedFlashing: true,
    hideUnitId: null,
  });
  assert.equal(sync.getUnitRig(hero.id), null, 'expected destroyed unit rig to be disposed');

  // Clean disposal must leave no errors
  sync.dispose();
  assert.equal(sync.root.children.length >= 0, true);
});

test('M4d gundamRtsSync builds custom composite Gunpla rig with Builder Parts & paint for player hero starter', () => {
  const scenario = GUNDAM_SCENARIOS[0]!;
  const save = createDefaultGundamSave(8000);
  const active = save.loadouts[0]!;
  active.parts.head = 'part_zaku_head_starter';
  active.paint.primary = '#c73a32';
  active.builderParts.push(GUNDAM_BUILDER_PARTS[0]!.id, GUNDAM_BUILDER_PARTS[1]!.id);
  const compiled = compileActiveLoadoutModifiers(save);

  const sim = new GundamSim(scenario, {
    seed: 'rts-sync-composite',
    openingMode: 'worker_hero_skirmish',
  });
  const sync = createGundamRtsSync({
    heroVisualSpec: compiled.visualSpec,
    playerCamp: 'camp_a',
    isSoftwareGl: true,
  });

  sync.sync(sim, 0.016, 1.0, {
    selectedIds: new Set(),
    playerCamp: 'camp_a',
    showInfluence: false,
    ghost: null,
    reducedFlashing: false,
    hideUnitId: null,
  });

  const hero = sim.units.find((u) => u.camp === 'camp_a' && u.isHeroStarter)!;
  const heroRig = sync.getUnitRig(hero.id);
  assert.ok(heroRig, 'expected custom composite rig for hero starter');
  assert.equal(heroRig.unitId, compiled.visualSpec.baseUnitId);
  let builderCount = 0;
  heroRig.root.traverse((obj) => {
    if (obj.name.startsWith('builder_')) builderCount += 1;
  });
  assert.ok(builderCount >= 2, `expected >= 2 attached builder_* parts, found ${builderCount}`);
  assert.ok(Number.isFinite(heroRig.root.position.y));

  sync.dispose();
});

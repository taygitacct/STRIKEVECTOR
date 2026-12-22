/**
 * Unit tests for M2a RTS Macro Rules (`src/gundam/gundamRtsMacro.test.ts`).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GUNDAM_SCENARIO_MAP } from './gundamCatalog.ts';
import {
  evaluateStructurePlacement,
  getTechMultipliers,
  resolveRadialOrderFromOffset,
  resolveVeterancyRank,
} from './gundamRtsMacro.ts';
import { GundamSim } from './gundamSim.ts';

describe('gundamRtsMacro — M2a influence, upgrades, veterancy & worker-hero opening', () => {
  it('enforces faction Area of Control for free ground placement and snaps Extractors to nodes', () => {
    const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, { seed: 'inf-test' });
    sim.economy.camp_a.alloy = 1000;
    sim.economy.camp_a.fuel = 500;
    const hq = sim.structures.find((s) => s.camp === 'camp_a' && s.kind === 'command_base')!;
    const circles = sim.getCampInfluenceCircles('camp_a');

    // Inside HQ influence -> valid (on walkable clear ground)
    const nearCheck = evaluateStructurePlacement({
      kind: 'tech_armory',
      camp: 'camp_a',
      x: hq.x + 64,
      z: hq.z,
      halfWidthM: sim.scenario.halfWidthM,
      halfDepthM: sim.scenario.halfDepthM,
      alloy: sim.economy.camp_a.alloy,
      fuel: sim.economy.camp_a.fuel,
      isWalkable: (x, z) => sim.navGrid.isWorldWalkable(x, z),
      existingStructures: sim.structures,
      nodes: sim.nodes,
      influenceCircles: circles,
    });
    assert.equal(nearCheck.valid, true, `expected valid near HQ, got ${nearCheck.reason}`);

    // Far outside HQ influence -> rejected
    const farCheck = evaluateStructurePlacement({
      kind: 'ms_factory',
      camp: 'camp_a',
      x: 0,
      z: 0,
      halfWidthM: sim.scenario.halfWidthM,
      halfDepthM: sim.scenario.halfDepthM,
      alloy: sim.economy.camp_a.alloy,
      fuel: sim.economy.camp_a.fuel,
      isWalkable: () => true,
      existingStructures: sim.structures,
      nodes: sim.nodes,
      influenceCircles: circles,
    });
    assert.equal(farCheck.valid, false);
    assert.equal(farCheck.reason, 'outside_influence');

    // Place inside sim with enforceInfluence=true rejects out-of-control build
    assert.equal(sim.placeStructure('camp_a', 'ms_factory', 0, 0, undefined, true), null);

    // Capturing a Relay expands influence around it
    const relay = sim.relays[0]!;
    relay.owner = 'camp_a';
    assert.equal(sim.isInsideCampInfluence('camp_a', relay.x, relay.z), true);

    // Alloy Extractor snaps cleanly onto nearby unclaimed alloy node
    const alloyNode = sim.nodes.find((n) => n.kind === 'alloy' && n.claimedByStructureId === null)!;
    const extCheck = evaluateStructurePlacement({
      kind: 'resource_extractor',
      camp: 'camp_a',
      x: alloyNode.x + 12,
      z: alloyNode.z - 8,
      halfWidthM: sim.scenario.halfWidthM,
      halfDepthM: sim.scenario.halfDepthM,
      alloy: sim.economy.camp_a.alloy,
      fuel: sim.economy.camp_a.fuel,
      isWalkable: () => true,
      existingStructures: sim.structures,
      nodes: sim.nodes,
      influenceCircles: circles,
    });
    assert.equal(extCheck.valid, true);
    assert.equal(extCheck.snappedNodeId, alloyNode.id);
    assert.equal(extCheck.snappedX, alloyNode.x);
  });

  it('spawns worker_hero_skirmish with upgraded Ball/Zaku I hero and capturable frontline MS', () => {
    const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, {
      seed: 'worker-hero',
      openingMode: 'worker_hero_skirmish',
    });

    const campAUnits = sim.units.filter((u) => u.camp === 'camp_a');
    const campBUnits = sim.units.filter((u) => u.camp === 'camp_b');
    assert.equal(campAUnits.length, 3, 'camp_a should start with 2 workers + 1 hero worker');
    assert.equal(campBUnits.length, 3, 'camp_b should start with 2 workers + 1 hero worker');
    assert.ok(campAUnits.every((u) => u.defId === 'eff_ball'), 'camp_a opens on RB-79 Ball rigs');
    assert.ok(campBUnits.every((u) => u.defId === 'zeon_zaku_i'), 'camp_b opens on MS-05B Zaku I rigs');

    const heroA = campAUnits.find((u) => u.isHeroStarter)!;
    const regA = campAUnits.find((u) => !u.isHeroStarter)!;
    assert.ok(heroA.maxHp > regA.maxHp * 1.35, 'hero starter worker must have upgraded HP');
    assert.ok(sim.capturables.length >= 2, 'must spawn neutral capturable frontline Mobile Suits');

    // Move hero onto the derelict GM and verify capture + veterancy promotion
    const capGm = sim.capturables[0]!;
    heroA.x = capGm.x;
    heroA.z = capGm.z;
    for (let i = 0; i < 300; i += 1) sim.stepFixed(1 / 60);
    assert.equal(capGm.captured, true);
    const events = sim.drainEvents();
    assert.ok(events.some((e) => e.kind === 'suit_captured' && e.camp === 'camp_a'));
    assert.ok(events.some((e) => e.kind === 'unit_promoted' && e.rank === 'regular'));
    assert.equal(resolveVeterancyRank(1, 0), 'regular');
    assert.equal(resolveVeterancyRank(3, 0), 'veteran');
    assert.equal(resolveVeterancyRank(6, 0), 'ace');
  });

  it('researches 4-branch Tech Armory upgrades and applies live HP/EN/damage bonuses', () => {
    const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_operation_odessa!, {
      seed: 'tech-test',
      openingMode: 'worker_hero_skirmish',
    });
    sim.economy.camp_a.alloy = 1200;
    sim.economy.camp_a.fuel = 800;

    // Cannot research without a built Tech Armory
    assert.equal(sim.startTechResearch('camp_a', 'armor'), false);

    const hq = sim.structures.find((s) => s.camp === 'camp_a' && s.kind === 'command_base')!;
    const armory = sim.placeStructure('camp_a', 'tech_armory', hq.x + 60, hq.z, undefined, true);
    assert.ok(armory, 'armory should build inside HQ influence');
    // Finish armory
    for (let i = 0; i < 1600; i += 1) sim.stepFixed(1 / 60);
    assert.equal(armory.built, true);

    const hero = sim.units.find((u) => u.camp === 'camp_a' && u.isHeroStarter)!;
    const hpBefore = hero.maxHp;
    assert.equal(sim.startTechResearch('camp_a', 'armor'), true);
    for (let i = 0; i < 1000; i += 1) sim.stepFixed(1 / 60);

    assert.equal(sim.tech.camp_a.armorLv, 1);
    assert.ok(hero.maxHp > hpBefore, 'completed Armor upgrade must increase live unit maxHp');
    assert.ok(getTechMultipliers(sim.tech.camp_a).armorAdd === 4);
    assert.ok(sim.drainEvents().some((e) => e.kind === 'upgrade_complete' && e.branch === 'armor' && e.level === 1));
  });

  it('resolves Hold-Q radial order wheel pointer offsets accurately', () => {
    assert.equal(resolveRadialOrderFromOffset(0, 0), null);
    assert.equal(resolveRadialOrderFromOffset(0, -40), 'attack_move');
    assert.equal(resolveRadialOrderFromOffset(45, 0), 'rally_hero');
    assert.equal(resolveRadialOrderFromOffset(0, 40), 'hold');
    assert.equal(resolveRadialOrderFromOffset(-45, 0), 'focus_aim');
  });
});

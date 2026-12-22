import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { GUNDAM_SCENARIO_MAP } from './gundamCatalog.ts';
import {
  COLONY_STRAY_SHOT_PENALTY,
  EXTRACTOR_INCOME_PER_SEC,
  GundamSim,
  HEAT_MAX,
  MAX_SIM_EVENTS,
  RELAY_ALLOY_PER_SEC,
  RELAY_FUEL_PER_SEC,
  STAGGER_DAMAGE_MULTIPLIER,
  TURRET_RANGE_M,
  WORKER_HARVEST_AMOUNT,
} from './gundamSim.ts';

test('GundamSim is strictly deterministic for identical seeds and commands', () => {
  const runOnce = () => {
    const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, { seed: 'amuro-0079' });
    const gundam = sim.units.find((u) => u.defId === 'eff_rx78_2')!;
    const zaku = sim.units.find((u) => u.defId === 'zeon_zaku_ii')!;
    sim.issueFocusUnitOrder(gundam.id, zaku.id);
    sim.issueMoveOrder(zaku.id, 100, 0, true);
    for (let i = 0; i < 180; i += 1) sim.stepFixed(1 / 60);
    return {
      tick: sim.tickCount,
      gx: gundam.x,
      gz: gundam.z,
      ghp: gundam.hp,
      zx: zaku.x,
      zz: zaku.z,
      zhp: zaku.hp,
      alloyA: sim.economy.camp_a.alloy,
      killsA: sim.economy.camp_a.kills,
    };
  };

  assert.deepEqual(runOnce(), runOnce());
});

test('Earth gravity causes landing lag while Zero-G space drifts freely', () => {
  // Odessa (Earth gravity)
  const earth = new GundamSim(GUNDAM_SCENARIO_MAP.uc_operation_odessa!, {
    autoSpawnInitialArmies: false,
  });
  const gm = earth.spawnUnit('eff_gm', 'camp_a', 0, 0, 0, 28);
  gm.vy = -20; // hard descent
  for (let i = 0; i < 90; i += 1) earth.stepFixed(1 / 60);
  assert.equal(gm.grounded, true);
  assert.ok(gm.y === 0);

  // Measure immediate landing lag when hitting ground hard
  const gmDrop = earth.spawnUnit('eff_gm', 'camp_a', 40, 0, 0, 1);
  gmDrop.grounded = false;
  gmDrop.vy = -22;
  for (let i = 0; i < 4; i += 1) earth.stepFixed(1 / 60);
  assert.ok(gmDrop.landingLagTimer > 0, 'Hard Earth drop must trigger landing lag');

  // Loum (Zero-G space) — release thrusters and verify long drift
  const space = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const zakuSpace = space.spawnUnit('zeon_zaku_ii', 'camp_b', 0, 0, 0, 10);
  zakuSpace.targetBand = 'high';
  zakuSpace.vx = 40;
  zakuSpace.vy = 10;
  for (let i = 0; i < 30; i += 1) space.stepFixed(1 / 60);
  assert.ok(zakuSpace.vx > 12, `Zero-G should preserve momentum longer, got vx=${zakuSpace.vx}`);
  assert.ok(zakuSpace.y > 12, `Zero-G should float freely vertically, got y=${zakuSpace.y}`);

  // Compare to Earth horizontal drag
  const gmEarthDrag = earth.spawnUnit('eff_gm', 'camp_a', -40, 0, 0, 0);
  gmEarthDrag.vx = 40;
  for (let i = 0; i < 30; i += 1) earth.stepFixed(1 / 60);
  assert.ok(
    gmEarthDrag.vx < zakuSpace.vx * 0.5,
    'Earth drag must damp boost drift far faster than Zero-G',
  );
});

test('Directional shield blocks frontal shots, breaks with stagger, and melee bypasses it', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, 0, 0, 0); // facing +Z
  const hpBefore = gundam.hp;
  const shieldBefore = gundam.shieldHp;

  // Frontal shot from +Z (0, 80) -> absorbed by shield
  const dealtFront = sim.applyDamage(gundam, 120, 10, 0.5, null, 'camp_b', false, false, 0, 80);
  assert.equal(dealtFront, 0);
  assert.equal(gundam.hp, hpBefore);
  assert.equal(gundam.shieldHp, shieldBefore - 120);

  // Rear shot from -Z (0, -80) -> bypasses shield completely
  const dealtRear = sim.applyDamage(gundam, 100, 10, 0.5, null, 'camp_b', false, false, 0, -80);
  assert.ok(dealtRear > 0);
  assert.ok(gundam.hp < hpBefore);

  // Melee attack from the front -> bypasses projectile shield completely
  const hpBeforeMelee = gundam.hp;
  const shieldBeforeMelee = gundam.shieldHp;
  const zaku = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 0, 14, Math.PI, 0);
  const swung = sim.tryMeleeAttack(zaku, zaku.meleeSlot!);
  assert.equal(swung, true);
  assert.equal(gundam.shieldHp, shieldBeforeMelee, 'Melee must bypass projectile shield');
  assert.ok(gundam.hp < hpBeforeMelee, 'Melee must damage HP directly');

  // Shatter shield with massive frontal shot -> triggers shield_shatter + bonus stagger
  sim.applyDamage(gundam, 999, 0, 0.5, null, 'camp_b', false, false, 0, 80);
  assert.equal(gundam.shieldHp, 0);
  const events = sim.drainEvents();
  assert.ok(events.some((e) => e.kind === 'shield_shatter'));
});

test('Stagger break boosts follow-up damage by exactly 1.45x', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const normalTarget = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 0, 0, Math.PI, 0);
  const staggeredTarget = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 60, 0, Math.PI, 0);
  normalTarget.shieldHp = 0;
  staggeredTarget.shieldHp = 0;

  // Break stagger on staggeredTarget
  sim.applyDamage(staggeredTarget, 1, staggeredTarget.staggerMax, 0, null, 'camp_a', false, true);
  assert.ok(staggeredTarget.staggerTimer > 0, 'Target should be staggered');

  const dNormal = sim.applyDamage(normalTarget, 100, 0, 0.5, null, 'camp_a', false, true);
  const dStaggered = sim.applyDamage(staggeredTarget, 100, 0, 0.5, null, 'camp_a', false, true);
  assert.ok(
    Math.abs(dStaggered / dNormal - STAGGER_DAMAGE_MULTIPLIER) < 0.001,
    `Expected ${STAGGER_DAMAGE_MULTIPLIER}x stagger bonus, got ${dStaggered / dNormal}`,
  );
});

test('Swept hit detection catches fast 290 m/s Beam Rifle shots without tunneling', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, 0, Math.PI * 0.5, 0); // facing +X
  const zaku = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 110, 0, -Math.PI * 0.5, 0);
  zaku.shieldHp = 0;
  const hpBefore = zaku.hp;

  const fired = sim.tryFireRanged(gundam, gundam.weaponSlots[0]!);
  assert.equal(fired, true);
  // Advance with coarse 0.05s steps (~14.5m per step — bigger than Zaku diameter!)
  for (let i = 0; i < 20; i += 1) sim.stepFixed(0.05);
  assert.ok(zaku.hp < hpBefore, 'Fast beam rifle shot must never tunnel past Zaku II');
});

test('Weapon heat locks out on overheat until cooled and ballistic guns reload automatically', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, 0, 0, 0);
  const rifleSlot = gundam.weaponSlots[0]!;
  rifleSlot.heat = HEAT_MAX - 5;

  assert.equal(sim.tryFireRanged(gundam, rifleSlot), true);
  assert.equal(rifleSlot.overheated, true);
  rifleSlot.cooldownTimer = 0;
  assert.equal(sim.tryFireRanged(gundam, rifleSlot), false, 'Overheated weapon cannot fire');

  // Cool for 6 seconds -> unlocks
  for (let i = 0; i < 360; i += 1) sim.stepFixed(1 / 60);
  assert.equal(rifleSlot.overheated, false);
  assert.equal(sim.tryFireRanged(gundam, rifleSlot), true);

  // Ballistic reload test
  const zaku = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 120, 0, 0, 0);
  const mgSlot = zaku.weaponSlots[0]!;
  mgSlot.ammo = 1;
  assert.equal(sim.tryFireRanged(zaku, mgSlot), true);
  assert.equal(mgSlot.ammo, 0);
  assert.ok(mgSlot.reloadTimer > 0);
  for (let i = 0; i < 180; i += 1) sim.stepFixed(1 / 60);
  assert.ok(mgSlot.ammo > 0, 'Zaku MG must finish reloading automatically');
});

test('Side 7 stray beams damage Colony Integrity and destroying a building opens nav cells', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, {
    autoSpawnInitialArmies: false,
  });
  const startIntegrity = sim.colonyIntegrity;
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', -25, -64, Math.PI * 0.5, 0);
  assert.equal(sim.navGrid.isWorldWalkable(16, -64), false); // Factory Shed North

  // Pump heavy beam shots directly into Factory Shed North (destructible, 520 HP)
  for (let shot = 0; shot < 8; shot += 1) {
    gundam.en = gundam.maxEn;
    gundam.weaponSlots[0]!.cooldownTimer = 0;
    gundam.weaponSlots[0]!.heat = 0;
    gundam.weaponSlots[0]!.overheated = false;
    gundam.weaponSlots[0]!.ammo = 10;
    sim.tryFireRanged(gundam, gundam.weaponSlots[0]!);
    for (let t = 0; t < 20; t += 1) sim.stepFixed(1 / 60);
  }

  assert.ok(
    sim.colonyIntegrity <= startIntegrity - COLONY_STRAY_SHOT_PENALTY,
    'Colony stray impacts must reduce structural integrity',
  );
  assert.equal(sim.navGrid.isWorldWalkable(16, -64), true, 'Destroyed building must open nav grid');
});

test('Pilot eject transfers possession and FPS hero kills grant +35% Alloy salvage bonus', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, 0, 0, 0);
  gundam.possessedByPlayer = true;
  const zaku1 = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 40, 0, 0, 0);
  const zaku2 = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 80, 0, 0, 0);

  const alloyStart = sim.economy.camp_a.alloy;
  sim.applyDamage(zaku1, 9999, 0, 1, gundam.id, 'camp_a', true, true); // FPS hero kill
  const heroSalvage = sim.economy.camp_a.alloy - alloyStart;

  const alloyMid = sim.economy.camp_a.alloy;
  sim.applyDamage(zaku2, 9999, 0, 1, gundam.id, 'camp_a', false, true); // AI kill
  const aiSalvage = sim.economy.camp_a.alloy - alloyMid;

  assert.ok(heroSalvage > aiSalvage, `Hero salvage (${heroSalvage}) must beat AI salvage (${aiSalvage})`);
  assert.equal(sim.economy.camp_a.fpsHeroKills, 1);

  // Pilot eject
  const pilot = sim.ejectPilot(gundam.id);
  assert.ok(pilot);
  assert.equal(pilot.defId, 'eff_pilot');
  assert.equal(pilot.possessedByPlayer, true);
  assert.equal(gundam.possessedByPlayer, false);
});

test('SC2-style economy: worker harvest, extractor income, factory build, and unit queue', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, { seed: 'econ-test' });
  const worker = sim.units.find((u) => u.defId === 'eff_ball')!;
  const startAlloy = sim.economy.camp_a.alloy;
  const startFuel = sim.economy.camp_a.fuel;

  // Worker harvests West Alloy Vein
  assert.equal(sim.issueHarvestOrder(worker.id, 's7_a_alloy'), true);
  // Build Extractor on West Fuel Relay
  const extractor = sim.placeStructure('camp_a', 'resource_extractor', 0, 0, 's7_a_fuel');
  assert.ok(extractor);
  // Build MS Factory near base
  const factory = sim.placeStructure('camp_a', 'ms_factory', -235, 65);
  assert.ok(factory);

  // Simulate 32 seconds so both buildings finish, extractor generates fuel, and worker delivers alloy
  for (let i = 0; i < 32 * 60; i += 1) sim.stepFixed(1 / 60);

  assert.equal(extractor.built, true);
  assert.equal(factory.built, true);
  assert.ok(
    sim.economy.camp_a.fuel > startFuel - 30 + EXTRACTOR_INCOME_PER_SEC * 10,
    'Completed Extractor must generate passive Reactor Fuel',
  );
  assert.ok(
    sim.economy.camp_a.alloy >= startAlloy - 90 - 150 + WORKER_HARVEST_AMOUNT,
    'Worker must gather and deposit Alloy cargo at HQ',
  );

  // Queue a GM inside the completed MS Factory and run until spawned
  const beforeCount = sim.units.filter((u) => u.defId === 'eff_gm').length;
  assert.equal(sim.enqueueUnit('camp_a', factory.id, 'eff_gm'), true);
  for (let i = 0; i < 15 * 60; i += 1) sim.stepFixed(1 / 60);
  const afterCount = sim.units.filter((u) => u.defId === 'eff_gm').length;
  assert.equal(afterCount, beforeCount + 1, 'Queued GM should spawn after build time');
});

test('100-unit live combat simulation stays fast (< 4 ms/tick) and strictly headless', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
    seed: 'bench-100',
  });
  for (let i = 0; i < 50; i += 1) {
    sim.spawnUnit('eff_gm', 'camp_a', -160 + (i % 10) * 18, -80 + Math.floor(i / 10) * 32, Math.PI * 0.5);
    sim.spawnUnit('zeon_zaku_ii', 'camp_b', 40 + (i % 10) * 18, -80 + Math.floor(i / 10) * 32, -Math.PI * 0.5);
  }
  for (const u of sim.units) {
    sim.issueMoveOrder(u.id, u.camp === 'camp_a' ? 80 : -80, 0, true);
  }

  const ticks = 120;
  const t0 = performance.now();
  for (let i = 0; i < ticks; i += 1) sim.stepFixed(1 / 60);
  const avgMs = (performance.now() - t0) / ticks;
  assert.ok(avgMs < 4.0, `100-unit sim tick exceeded budget: ${avgMs.toFixed(3)}ms/tick`);

  const src = fs.readFileSync(path.join(import.meta.dirname, 'gundamSim.ts'), 'utf8');
  const forbidden = /(?:from|import\s*\()\s*['"](?:three|pixi\.js|react|react-dom)/;
  assert.equal(forbidden.test(src), false);
  assert.equal(/\b(?:window|document)\./.test(src), false);
});

test('Audit: defense turret auto-engages enemy MS within TURRET_RANGE_M with clear LOS', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  // Place along z = -200 to stay completely clear of Loum's central Solar Ray hazard lane
  const turret = sim.placeStructure('camp_a', 'defense_turret', 0, -200);
  assert.ok(turret);
  const zaku = sim.spawnUnit('zeon_zaku_ii', 'camp_b', TURRET_RANGE_M - 30, -200, -Math.PI * 0.5, 0);
  zaku.possessedByPlayer = true;
  zaku.shieldHp = 0;
  const startHp = zaku.hp;

  // Step until turret finishes building (14s) and fires multiple beam bolts
  for (let i = 0; i < 18 * 60; i += 1) sim.stepFixed(1 / 60);
  assert.equal(turret.built, true);
  assert.ok(zaku.hp < startHp, `Expected turret beam hits to damage Zaku (${zaku.hp} < ${startHp})`);
});

test('Audit: Zero-G altitude separation lets high-flying MS dodge low horizontal fire', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, -200, Math.PI * 0.5, 0); // low altitude
  const zakuHigh = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 80, -200, -Math.PI * 0.5, 36); // high band
  // Hold AI so only our explicit horizontal shots are tested
  gundam.possessedByPlayer = true;
  zakuHigh.possessedByPlayer = true;
  zakuHigh.targetBand = 'high';
  zakuHigh.shieldHp = 0;
  const startHp = zakuHigh.hp;

  assert.equal(sim.tryFireRanged(gundam, gundam.weaponSlots[0]!), true);
  for (let i = 0; i < 60; i += 1) sim.stepFixed(1 / 60);
  assert.equal(zakuHigh.hp, startHp, 'Horizontal shot at low altitude must pass beneath high-flying unit');

  // Matching altitude should hit
  gundam.y = 36;
  gundam.en = gundam.maxEn;
  gundam.weaponSlots[0]!.cooldownTimer = 0;
  assert.equal(sim.tryFireRanged(gundam, gundam.weaponSlots[0]!), true);
  for (let i = 0; i < 60; i += 1) sim.stepFixed(1 / 60);
  assert.ok(zakuHigh.hp < startHp, 'Matching-altitude shot must hit high-flying unit');
});

test('Audit: ejectPilot beside a solid Side 7 bulkhead snaps pilot to a walkable cell', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, {
    autoSpawnInitialArmies: false,
  });
  // Factory Shed North sits around x=16, z=-64 and is unwalkable
  assert.equal(sim.navGrid.isWorldWalkable(16, -64), false);
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 4, -64, 0, 0); // facing +Z, right eject points +X into wall
  const pilot = sim.ejectPilot(gundam.id);
  assert.ok(pilot);
  assert.equal(
    sim.navGrid.isWorldWalkable(pilot.x, pilot.z),
    true,
    `Ejected pilot must spawn on walkable ground, got (${pilot.x}, ${pilot.z})`,
  );
});

test('Audit: captured relays grant passive Alloy and Reactor Fuel trickle', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const relay = sim.relays[0]!;
  sim.spawnUnit('eff_rx78_2', 'camp_a', relay.x, relay.z, 0, 0);
  const startAlloy = sim.economy.camp_a.alloy;
  const startFuel = sim.economy.camp_a.fuel;

  // Capture (~4s) + hold (6s) = 10s
  for (let i = 0; i < 10 * 60; i += 1) sim.stepFixed(1 / 60);
  assert.equal(relay.owner, 'camp_a');
  assert.ok(
    sim.economy.camp_a.alloy >= startAlloy + RELAY_ALLOY_PER_SEC * 5,
    'Owned relay must generate passive Alloy income',
  );
  assert.ok(
    sim.economy.camp_a.fuel >= startFuel + RELAY_FUEL_PER_SEC * 5,
    'Owned relay must generate passive Reactor Fuel income',
  );
});

test('Audit: sim event buffer caps cleanly at MAX_SIM_EVENTS without draining', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const gundam = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, -200, Math.PI * 0.5, 0);
  for (let i = 0; i < MAX_SIM_EVENTS + 120; i += 1) {
    gundam.en = gundam.maxEn;
    const slot = gundam.weaponSlots[0]!;
    slot.cooldownTimer = 0;
    slot.heat = 0;
    slot.overheated = false;
    slot.ammo = 10;
    sim.tryFireRanged(gundam, slot);
  }
  const drained = sim.drainEvents();
  assert.equal(drained.length, MAX_SIM_EVENTS, `Expected event buffer capped at ${MAX_SIM_EVENTS}`);
});

test('Audit: dead-unit compaction keeps active array lean and spatialGrid accurate', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  // Keep a camp_b anchor alive far away so win condition doesn't end the sandbox mid-test
  const survivor = sim.spawnUnit('eff_rx78_2', 'camp_a', -100, -200, Math.PI * 0.5, 0);
  survivor.possessedByPlayer = true;
  const anchor = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 350, 260, -Math.PI * 0.5, 0);
  anchor.possessedByPlayer = true;

  for (let batch = 0; batch < 10; batch += 1) {
    for (let i = 0; i < 30; i += 1) {
      const zaku = sim.spawnUnit('zeon_zaku_ii', 'camp_b', 80 + i * 2, -200, -Math.PI * 0.5, 0);
      sim.applyDamage(zaku, 99999, 0, 1, survivor.id, 'camp_a', false, true);
    }
    sim.stepFixed(1 / 60);
  }
  assert.equal(sim.units.length, 2, 'Dead units must be compacted out of sim.units');
  assert.ok(sim.units.some((u) => u.id === survivor.id));
  assert.ok(sim.units.some((u) => u.id === anchor.id));

  // New units spawned past cumulative 300+ deaths must still be found by spatialGrid & take hits
  const lateTarget = sim.spawnUnit('zeon_zaku_ii', 'camp_b', -40, -200, -Math.PI * 0.5, 0);
  lateTarget.possessedByPlayer = true;
  lateTarget.shieldHp = 0;
  const startHp = lateTarget.hp;
  assert.equal(sim.tryFireRanged(survivor, survivor.weaponSlots[0]!), true);
  for (let i = 0; i < 40; i += 1) sim.stepFixed(1 / 60);
  assert.ok(lateTarget.hp < startHp, 'Late-spawned unit must remain indexed and hittable after compaction');
});

test('M3b: Loum broadside corridor stays non-lethal with hero safety floor and Odessa lowers radar clarity', () => {
  const loum = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const hero = loum.spawnUnit('eff_rx78_2', 'camp_a', 0, 0, 0, 0);
  hero.possessedByPlayer = true;
  hero.hp = hero.maxHp * 0.28;
  assert.equal(loum.broadsidePhase, 'calm');
  loum.elapsedSec = 15;
  assert.equal(loum.broadsidePhase, 'telegraph');
  loum.elapsedSec = 19;
  assert.equal(loum.broadsidePhase, 'sweep');
  for (let i = 0; i < 60 * 10; i += 1) {
    loum.elapsedSec = 18.5;
    loum.stepFixed(1 / 60);
  }
  assert.equal(hero.alive, true, 'Ambient corridor sweep must never wipe out a hero pilot');
  assert.ok(hero.hp >= hero.maxHp * 0.249, 'Hero HP must remain at or above 25% safety floor');

  const odessa = new GundamSim(GUNDAM_SCENARIO_MAP.uc_operation_odessa!, {
    autoSpawnInitialArmies: false,
  });
  assert.ok(odessa.getRadarMultiplierAt(0, 0) < 0.6, 'Odessa central valley must reduce radar clarity');
  assert.equal(odessa.getRadarMultiplierAt(-280, -100), 1, 'Base ridge stays clear of Minovsky fog');
});

test('Possessed pilot strafe moves strictly right (+moveRight) and left (-moveRight) relative to facing yaw', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
  });
  const hero = sim.spawnUnit('eff_rx78_2', 'camp_a', 0, 0, Math.PI, 0);
  hero.possessedByPlayer = true;

  // Facing -Z (camera aimYaw=0 -> sim yaw=PI): moveRight=+1 (D) must move +X
  sim.setPlayerInput(hero.id, {
    moveForward: 0,
    moveRight: 1,
    moveUp: 0,
    boost: false,
    yaw: Math.PI,
    pitch: 0,
    firePrimary: false,
    fireSecondary: false,
    fireMelee: false,
    weaponSlotIndex: 0,
  });
  for (let i = 0; i < 15; i += 1) sim.stepFixed(1 / 60);
  assert.ok(hero.x > 1.0, `Expected D strafe facing -Z to move +X, got x=${hero.x}`);
  assert.ok(Math.abs(hero.z) < 0.5, `Expected pure strafe with minimal Z drift, got z=${hero.z}`);

  // Facing +X (sim yaw=PI/2): moveRight=-1 (A) must move -Z (left of +X)
  const startZ = hero.z;
  sim.setPlayerInput(hero.id, {
    moveForward: 0,
    moveRight: -1,
    moveUp: 0,
    boost: false,
    yaw: Math.PI * 0.5,
    pitch: 0,
    firePrimary: false,
    fireSecondary: false,
    fireMelee: false,
    weaponSlotIndex: 0,
  });
  for (let i = 0; i < 20; i += 1) sim.stepFixed(1 / 60);
  assert.ok(hero.z < startZ - 1.0, `Expected A strafe facing +X to move -Z, got dz=${hero.z - startZ}`);
});

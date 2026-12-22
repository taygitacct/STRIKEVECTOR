import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GUNDAM_SCENARIOS } from './gundamCatalog.ts';
import {
  assignBridgeCrew,
  awardEquippedPartMastery,
  claimDispatch,
  compileActiveLoadoutModifiers,
  computeBridgeCrewBonuses,
  developUnit,
  enhancePartWithAlloy,
  evolvePartRarity,
  getDispatchProgress,
  GUNDAM_BUILDER_PARTS,
  GUNDAM_DISPATCH_MISSIONS,
  GUNDAM_EX_SKILLS,
  inheritPartTrait,
  isDevUnitDiscovered,
  recruitPilot,
  startDispatch,
  trainPartMastery,
  UC_DEV_TREE,
} from './gundamMeta.ts';
import {
  applySortieRewards,
  createDefaultGundamSave,
  loadGundamSave,
  saveGundamSave,
  type GundamStorageLike,
} from './gundamSave.ts';
import { GundamSim } from './gundamSim.ts';

function memStorage(): GundamStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

test('M4a Workshop supports Alloy Enhance, Evolve Rarity, Trait Inheritance, and EX/OP Mastery', () => {
  const save = createDefaultGundamSave(1000);
  save.credits = 2000;
  save.alloyBank = 600;

  const target = save.partsInventory.find((p) => p.instanceId === 'part_rx78_head_1')!;
  const donor = save.partsInventory.find((p) => p.instanceId === 'part_zaku_head_starter')!;
  assert.ok(target && donor);

  // Enhance with Alloy
  const enh = enhancePartWithAlloy(save, target.instanceId, 120, 1100);
  assert.equal(enh.ok, true);
  assert.ok(enh.levelsGained >= 1);
  assert.ok(target.level >= 2);

  // Evolve rare -> epic -> prototype
  target.level = 6;
  const ev1 = evolvePartRarity(save, target.instanceId, 1200);
  assert.equal(ev1.ok, true);
  assert.equal(ev1.newRarity, 'epic');
  const ev2 = evolvePartRarity(save, target.instanceId, 1300);
  assert.equal(ev2.ok, true);
  assert.equal(ev2.newRarity, 'prototype');

  // Inherit trait from donor (consumes donor, keeps target visual source)
  const inh = inheritPartTrait(save, target.instanceId, donor.instanceId, 0, null, 1400);
  assert.equal(inh.ok, true);
  assert.equal(target.sourceUnitId, 'eff_rx78_2');
  assert.equal(save.partsInventory.some((p) => p.instanceId === donor.instanceId), false);
  assert.ok(target.affixes.some((a) => a.id === 'armor_flat' && a.value === 2));

  // Master EX skill universally
  const tr = trainPartMastery(save, target.instanceId, 100, 150, 1500);
  assert.equal(tr.ok, true);
  assert.equal(tr.masteredNow, true);
  assert.ok(save.masteredExSkills.includes('ex_head_vulcans'));

  // Sortie mastery progression unlocks equipped backpack skill across runs
  const bp = save.partsInventory.find((p) => p.instanceId === 'part_rx78_backpack_1')!;
  bp.masteryXp = 80;
  const newly = awardEquippedPartMastery(save, true);
  assert.ok(newly.includes('ex_beam_saber_twin'));
  assert.ok(save.masteredExSkills.includes('ex_beam_saber_twin'));
});

test('M4a 6-slot Bridge Crew, recruitment, and seat uniqueness compute live fleet bonuses', () => {
  const save = createDefaultGundamSave(2000);
  save.credits = 500;
  const baseBonus = computeBridgeCrewBonuses(save);
  assert.equal(baseBonus.filledSeats, 4);
  assert.ok(baseBonus.fleetHpMult > 1);
  assert.ok(baseBonus.xpMult > 1);

  assert.equal(recruitPilot(save, 'kai_shiden', 2100).ok, true);
  assert.equal(recruitPilot(save, 'kai_shiden', 2200).ok, false);
  assert.equal(assignBridgeCrew(save, 'navigation', 'kai_shiden', 2300).ok, true);
  assert.equal(assignBridgeCrew(save, 'maintenance', 'char_aznable', 2400).ok, true);
  // Moving Char off maintenance to helm must vacate maintenance (no duplicate seats)
  assert.equal(assignBridgeCrew(save, 'helm', 'char_aznable', 2500).ok, true);
  assert.equal(save.bridgeCrew.maintenance, null);
  assert.equal(save.bridgeCrew.helm, 'char_aznable');

  const afterBonus = computeBridgeCrewBonuses(save);
  assert.ok(afterBonus.fleetSpeedMult > 1);
});

test('M4a UC Development Tree respects zero-spoiler discovery and unlocks units atomically', () => {
  const save = createDefaultGundamSave(3000);
  save.credits = 900;
  save.alloyBank = 500;
  save.totalVictories = 1;

  const goufNode = UC_DEV_TREE.find((n) => n.toUnitId === 'zeon_gouf')!;
  const musaiNode = UC_DEV_TREE.find((n) => n.toUnitId === 'zeon_musai')!;
  assert.ok(goufNode && musaiNode);
  assert.equal(isDevUnitDiscovered(save, 'zeon_gouf'), true);
  assert.equal(isDevUnitDiscovered(save, 'zeon_musai'), false);

  assert.equal(developUnit(save, musaiNode, 3100).ok, false);
  assert.equal(developUnit(save, goufNode, 3200).ok, true);
  assert.ok(save.unlockedUnits.includes('zeon_gouf'));
  assert.equal(isDevUnitDiscovered(save, 'zeon_musai'), true);
});

test('M4a Offline Patrol Dispatch computes Date.now deltas and claims rewards idempotently', () => {
  const save = createDefaultGundamSave(4000);
  const mission = GUNDAM_DISPATCH_MISSIONS[0]!;
  const startCredits = save.credits;
  const startAlloy = save.alloyBank;
  const startParts = save.partsInventory.length;

  const res = startDispatch(save, mission.id, 'eff_gm', 'amuro_ray', 10_000);
  assert.equal(res.ok, true);
  assert.ok(res.dispatch);

  // Cannot double-deploy same unit/pilot or claim early
  assert.equal(startDispatch(save, mission.id, 'eff_gm', 'char_aznable', 11_000).ok, false);
  assert.equal(claimDispatch(save, res.dispatch.dispatchId, 20_000).ok, false);

  const half = getDispatchProgress(res.dispatch, 10_000 + mission.durationMs / 2);
  assert.equal(half.ready, false);
  assert.ok(Math.abs(half.progress01 - 0.5) < 0.01);

  const claimAt = 10_000 + mission.durationMs + 5000;
  const claimed = claimDispatch(save, res.dispatch.dispatchId, claimAt);
  assert.equal(claimed.ok, true);
  assert.equal(save.credits, startCredits + mission.creditReward);
  assert.equal(save.alloyBank, startAlloy + mission.alloyReward);
  assert.equal(save.partsInventory.length, startParts + 1);

  // Double-claim blocked
  assert.equal(claimDispatch(save, res.dispatch.dispatchId, claimAt + 1000).ok, false);

  // Round-trips cleanly through save/load storage
  const storage = memStorage();
  saveGundamSave(save, storage);
  const reloaded = loadGundamSave(storage);
  assert.equal(reloaded.dispatches.length, 1);
  assert.equal(reloaded.dispatches[0]!.claimed, true);
});

test('M4a Loadout Modifier Compiler aggregates parts, Builder Parts, EX skills, and Bridge Crew', () => {
  const save = createDefaultGundamSave(5000);
  const active = save.loadouts[0]!;
  active.builderParts.push(GUNDAM_BUILDER_PARTS[0]!.id, GUNDAM_BUILDER_PARTS[1]!.id);
  save.masteredExSkills.push(GUNDAM_EX_SKILLS[1]!.id);
  active.equippedExSkillIds.push(GUNDAM_EX_SKILLS[1]!.id);
  // Swap head visually to Zaku II while keeping base RX-78-2
  active.parts.head = 'part_zaku_head_starter';
  active.paint.primary = '#c73a32';

  const mod = compileActiveLoadoutModifiers(save);
  assert.equal(mod.baseUnitId, 'eff_rx78_2');
  assert.equal(mod.visualSpec.socketSourceUnitIds.head, 'zeon_zaku_ii');
  assert.equal(mod.visualSpec.paint.primary, '#c73a32');
  assert.equal(mod.visualSpec.builderPartIds.length, 2);
  assert.ok(mod.hpBonusFlat > 350);
  assert.ok(mod.hpMult >= 1.14);
  assert.ok(mod.boostSpeedMult > 1.05);
  assert.ok(mod.powerScore > 400);
});

test('M4d Live Skirmish applies compiled Hangar loadout and Bridge Crew modifiers to GundamSim', () => {
  const scenario = GUNDAM_SCENARIOS[0]!;
  const baseSim = new GundamSim(scenario, {
    seed: 'm4d-base',
    openingMode: 'worker_hero_skirmish',
  });

  const save = createDefaultGundamSave(6000);
  save.credits = 2000;
  save.alloyBank = 500;
  assert.equal(recruitPilot(save, 'kai_shiden', 6010).ok, true);
  assert.equal(assignBridgeCrew(save, 'navigation', 'kai_shiden', 6020).ok, true);
  assert.equal(assignBridgeCrew(save, 'helm', 'char_aznable', 6030).ok, true);
  assert.equal(assignBridgeCrew(save, 'comms', 'bright_noa', 6040).ok, true);
  const active = save.loadouts[0]!;
  active.builderParts.push(GUNDAM_BUILDER_PARTS[0]!.id);
  const compiled = compileActiveLoadoutModifiers(save);

  const moddedSim = new GundamSim(scenario, {
    seed: 'm4d-base',
    openingMode: 'worker_hero_skirmish',
    loadoutModifiers: {
      camp: 'camp_a',
      hpBonusFlat: compiled.hpBonusFlat,
      hpMult: compiled.hpMult,
      armorBonusFlat: compiled.armorBonusFlat,
      enBonusFlat: compiled.enBonusFlat,
      enMult: compiled.enMult,
      beamDmgMult: compiled.beamDmgMult,
      boostSpeedMult: compiled.boostSpeedMult,
      staggerMult: compiled.staggerMult,
      fleetHpMult: compiled.crew.fleetHpMult,
      fleetArmorFlat: compiled.crew.fleetArmorFlat,
      fleetSpeedMult: compiled.crew.fleetSpeedMult,
      enRegenMult: compiled.crew.enRegenMult,
      radarMult: compiled.crew.radarMult,
    },
  });

  const baseHero = baseSim.units.find((u) => u.camp === 'camp_a' && u.isHeroStarter)!;
  const modHero = moddedSim.units.find((u) => u.camp === 'camp_a' && u.isHeroStarter)!;
  const baseWorker = baseSim.units.find((u) => u.camp === 'camp_a' && !u.isHeroStarter)!;
  const modWorker = moddedSim.units.find((u) => u.camp === 'camp_a' && !u.isHeroStarter)!;
  const baseEnemy = baseSim.units.find((u) => u.camp === 'camp_b' && u.isHeroStarter)!;
  const modEnemy = moddedSim.units.find((u) => u.camp === 'camp_b' && u.isHeroStarter)!;

  assert.ok(modHero.maxHp > baseHero.maxHp, 'hero maxHp should scale with Hangar loadout + crew');
  assert.ok(modHero.maxEn > baseHero.maxEn, 'hero maxEn should scale with Hangar loadout');
  assert.ok(modWorker.maxHp >= baseWorker.maxHp, 'allied fleet should gain Bridge Crew HP bonus');
  assert.equal(modEnemy.maxHp, baseEnemy.maxHp, 'enemy camp must not receive player loadout buffs');
  assert.ok(
    moddedSim.getRadarMultiplierAt(0, 0) > baseSim.getRadarMultiplierAt(0, 0),
    'comms crew should boost radar clarity multiplier',
  );
  // Step player input forward briefly to confirm boosted speed & EN regen run without NaNs
  moddedSim.setPlayerInput(modHero.id, {
    moveRight: 0,
    moveForward: 1,
    moveUp: 0,
    boost: true,
    yaw: modHero.yaw,
    pitch: 0,
    firePrimary: false,
    fireSecondary: false,
    fireMelee: false,
    weaponSlotIndex: 0,
  });
  moddedSim.stepFixed(1 / 60);
  assert.ok(Number.isFinite(modHero.x) && Number.isFinite(modHero.en));
});

test('M4d Post-sortie rewards honor activePilotId, pilotXpMult, and EX mastery unlocks', () => {
  const save = createDefaultGundamSave(7000);
  save.credits = 500;
  save.activePilotId = 'char_aznable';
  const bp = save.partsInventory.find((p) => p.instanceId === 'part_rx78_backpack_1')!;
  bp.masteryXp = 85;
  const startCharXp = save.pilots.char_aznable!.xp;
  const startCharLevel = save.pilots.char_aznable!.level;
  const crew = computeBridgeCrewBonuses(save);

  applySortieRewards(
    save,
    {
      scenarioId: GUNDAM_SCENARIOS[0]!.id,
      victory: true,
      elapsedSec: 120,
      parTimeSec: 240,
      colonyIntegrityPct: 95,
      kills: 8,
      fpsHeroKills: 4,
      salvageEarned: 250,
      pilotId: save.activePilotId,
      pilotXpMult: crew.xpMult,
    },
    7100,
  );
  const mastered = awardEquippedPartMastery(save, true);

  assert.equal(save.pilots.char_aznable!.sorties, 1);
  assert.ok(
    save.pilots.char_aznable!.level > startCharLevel || save.pilots.char_aznable!.xp > startCharXp,
    'activePilotId should receive sortie XP scaled by pilotXpMult',
  );
  assert.ok(mastered.includes('ex_beam_saber_twin'));
  assert.ok(save.masteredExSkills.includes('ex_beam_saber_twin'));
});

test('gundamMeta.ts stays strictly headless (zero DOM/Three/React/Pixi imports)', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, 'gundamMeta.ts'), 'utf8');
  const forbidden = /(?:from|import\s*\()\s*['"](?:three|pixi\.js|react|react-dom)/;
  assert.equal(forbidden.test(src), false);
  assert.equal(/\b(?:window|document)\./.test(src), false);
});

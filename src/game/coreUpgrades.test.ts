import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_FLOOR_DECALS,
  MUTATOR_DEFS,
  PERK_SYNERGIES,
  computeMutatorScoreBonusPct,
  computeMutatorScoreMult,
  createStagePropsForArena,
  findCandidateSynergy,
  getNewlyUnlockedSynergies,
  pushFloorDecal,
  type FloorDecal,
} from './coreUpgrades';
import { PERK_DATABASE } from './perks';

describe('Core Upgrades (Mutators, Synergies, Props & Decals)', () => {
  it('computes mutator score bonus multipliers accurately', () => {
    assert.equal(MUTATOR_DEFS.length, 5);
    assert.equal(computeMutatorScoreBonusPct([]), 0);
    assert.equal(computeMutatorScoreMult(['double_bosses', 'glass_cannon']), 1.85);
    assert.equal(computeMutatorScoreBonusPct(['no_heal', 'turbo']), 80);
  });

  it('references only real perk IDs in every synergy evolution', () => {
    const validIds = new Set(PERK_DATABASE.map((p) => p.id));
    for (const syn of PERK_SYNERGIES) {
      assert.ok(validIds.has(syn.perkA), `Unknown perkA ${syn.perkA} in ${syn.id}`);
      assert.ok(validIds.has(syn.perkB), `Unknown perkB ${syn.perkB} in ${syn.id}`);
    }
  });

  it('detects candidate and newly unlocked synergies without double-firing', () => {
    const owned = { tech_sonic_dash: 1 };
    const candidate = findCandidateSynergy(owned, 'tech_blade_beam', []);
    assert.equal(candidate?.id, 'afterimage_bolt');

    const ownedBoth = { tech_sonic_dash: 1, tech_blade_beam: 1 };
    const newly = getNewlyUnlockedSynergies(ownedBoth, 'tech_blade_beam', []);
    assert.equal(newly.length, 1);
    assert.equal(newly[0].id, 'afterimage_bolt');

    const repeat = getNewlyUnlockedSynergies(ownedBoth, 'tech_blade_beam', ['afterimage_bolt']);
    assert.equal(repeat.length, 0);
  });

  it('spawns 3 destructible props inside arena bounds and caps floor decal pool', () => {
    const props = createStagePropsForArena(1280, 560, 2, false);
    assert.equal(props.length, 3);
    for (const p of props) {
      assert.ok(p.x > 100 && p.x < 1180);
      assert.equal(p.broken, false);
      assert.ok(p.hp > 0);
    }

    const pool: FloorDecal[] = [];
    for (let i = 0; i < MAX_FLOOR_DECALS + 15; i += 1) {
      pushFloorDecal(pool, {
        x: i * 10,
        y: 560,
        radiusX: 16,
        radiusY: 4,
        color: 0x0f172a,
        alpha: 0.4,
        kind: 'scorch',
      });
    }
    assert.equal(pool.length, MAX_FLOOR_DECALS);
  });
});

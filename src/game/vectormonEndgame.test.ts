import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { VECTORMON_DEX, VECTORMON_MOVES } from './vectormonData';
import { createVectormonInstance } from './vectormonLogic';
import {
  decodeTeamExportCode,
  encodeTeamExportCode,
  generateBattleTowerEncounter,
  pickRandomizedWildSpecies,
} from './vectormonEndgame';

describe('Vectormon Endgame (Battle Tower, Randomizer, Team Export)', () => {
  it('picks deterministic wild species for the same randomizer seed and map/step', () => {
    const a = pickRandomizedWildSpecies(VECTORMON_DEX, 4242, 'route_1', 12);
    const b = pickRandomizedWildSpecies(VECTORMON_DEX, 4242, 'route_1', 12);
    const c = pickRandomizedWildSpecies(VECTORMON_DEX, 9999, 'route_1', 12);
    assert.equal(a.id, b.id);
    assert.ok(VECTORMON_DEX.some((sp) => sp.id === c.id));
  });

  it('generates escalating 3-mon Battle Tower encounters with shiny boss on floor 5', () => {
    const f1 = generateBattleTowerEncounter(1, VECTORMON_DEX);
    const f5 = generateBattleTowerEncounter(5, VECTORMON_DEX);
    assert.equal(f1.team.length, 3);
    assert.ok(f5.team[0].level > f1.team[0].level);
    assert.ok(f5.prizeMoney > f1.prizeMoney);
    assert.equal(f5.team[2].shiny, true);
  });

  it('round-trips a Vectormon party through SVTM1 export code', () => {
    const party = [
      createVectormonInstance(VECTORMON_DEX[0], 25, VECTORMON_MOVES, 'BLAZEY', true),
      createVectormonInstance(VECTORMON_DEX[1], 18, VECTORMON_MOVES),
    ];
    const code = encodeTeamExportCode(party);
    assert.ok(code.startsWith('SVTM1:'));
    const decoded = decodeTeamExportCode(code);
    assert.ok(decoded);
    assert.equal(decoded.length, 2);
    assert.equal(decoded[0].s, party[0].speciesId);
    assert.equal(decoded[0].sh, 1);
    assert.equal(decoded[1].l, 18);
    assert.equal(decodeTeamExportCode('BAD_CODE'), null);
  });
});

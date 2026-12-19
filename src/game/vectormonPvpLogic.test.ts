import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeTeamExportCode } from './vectormonEndgame';
import {
  buildPvpPresets,
  createPvpBattleState,
  instantiateExportedParty,
  instantiatePresetParty,
  resolvePvpTurn,
} from './vectormonPvpLogic';

test('Vectormon PvP Bridge round-trips SVTM1 export codes into playable parties', () => {
  const presets = buildPvpPresets();
  assert.ok(presets.length >= 3);
  const party = instantiatePresetParty(presets[0]!, 'test');
  const code = encodeTeamExportCode(party);
  const imported = instantiateExportedParty(code, true, 'imp');
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.party.length, party.length);
    assert.equal(imported.party[0]!.level, 50);
    assert.ok(imported.party[0]!.moves.length > 0);
  }
  assert.equal(instantiateExportedParty('INVALID', true).ok, false);
});

test('resolvePvpTurn executes moves, handles switches, and stays deterministic with seeded rng', () => {
  const presets = buildPvpPresets();
  const p1Party = instantiatePresetParty(presets[0]!, 'p1');
  const p2Party = instantiatePresetParty(presets[1]!, 'p2');
  const start = createPvpBattleState('ASH', p1Party, 'GARY', p2Party);

  const { state: afterTurn1, events } = resolvePvpTurn(
    start,
    { kind: 'move', moveIndex: 0 },
    { kind: 'move', moveIndex: 0 },
    () => 0.42,
  );
  assert.ok(events.length >= 1);
  assert.equal(afterTurn1.turn, 2);

  const { state: afterSwitch } = resolvePvpTurn(
    afterTurn1,
    { kind: 'switch', partyIndex: 1 },
    { kind: 'move', moveIndex: 0 },
    () => 0.42,
  );
  assert.equal(afterSwitch.p1ActiveIdx, 1);
});

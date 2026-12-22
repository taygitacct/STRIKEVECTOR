import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BOSS_CATALOG } from '../game/bossCatalog.ts';
import { VECTORMON_SPECIES_MAP } from '../game/vectormonData.ts';
import { hasBespokeSprite } from '../game/vectormonSprites.ts';
import { hasBespokeBossSprite } from './bespokeBossSprite.ts';

describe('bespokeBossSprite resolution', () => {
  it('resolves mr_checkbook cleanly via both species map and bespoke sprite registry', () => {
    assert.ok(VECTORMON_SPECIES_MAP.mr_checkbook, 'mr_checkbook should exist in VECTORMON_SPECIES_MAP');
    assert.equal(hasBespokeSprite('mr_checkbook'), true);
    assert.equal(hasBespokeBossSprite('mr_checkbook'), true);
  });

  it('returns false for empty, null, undefined, or unknown IDs', () => {
    assert.equal(hasBespokeBossSprite(''), false);
    assert.equal(hasBespokeBossSprite(null), false);
    assert.equal(hasBespokeBossSprite(undefined), false);
    assert.equal(hasBespokeBossSprite('nonexistent_boss_id_xyz'), false);
  });

  it('keeps every catalog boss with a bespoke Vectormon sprite resolvable by hasBespokeBossSprite', () => {
    const missingFromSpeciesMap: string[] = [];
    let resolvedCount = 0;

    for (const entry of BOSS_CATALOG) {
      if (hasBespokeSprite(entry.id)) {
        if (!hasBespokeBossSprite(entry.id)) {
          missingFromSpeciesMap.push(entry.id);
        } else {
          resolvedCount += 1;
        }
      }
    }

    assert.equal(
      missingFromSpeciesMap.length,
      0,
      `Bespoke sprites missing from VECTORMON_SPECIES_MAP: ${missingFromSpeciesMap.join(', ')}`,
    );
    assert.ok(resolvedCount >= 180, `Expected >=180 resolved bespoke catalog bosses, got ${resolvedCount}`);
  });
});

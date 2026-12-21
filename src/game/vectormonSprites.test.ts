import assert from 'node:assert/strict';
import test from 'node:test';
import { VECTORMON_DEX } from './vectormonData';
import { getBespokeSpriteCount, getBespokeSpriteIds } from './vectormonSprites';
import { BESPOKE_SPRITES_EXTRA } from './vectormonSpritesExtra';
import { BESPOKE_SPRITES_EXPANSION } from './vectormonSpritesExpansion';
import { BESPOKE_SPRITES_BATCH4 } from './vectormonSpritesBatch4';
import { BESPOKE_SPRITES_BATCH5 } from './vectormonSpritesBatch5';
import { BESPOKE_SPRITES_BATCH6 } from './vectormonSpritesBatch6';
import { BESPOKE_SPRITES_BATCH7 } from './vectormonSpritesBatch7';
import { BESPOKE_SPRITES_BATCH8 } from './vectormonSpritesBatch8';

test('bespoke Vectormon sprite registry reaches 167+ iconic 1:1 sprites', () => {
  const count = getBespokeSpriteCount();
  assert.ok(count >= 167, `expected >= 167 bespoke sprites, got ${count}`);
  const extraIds = Object.keys(BESPOKE_SPRITES_EXTRA);
  const expansionIds = Object.keys(BESPOKE_SPRITES_EXPANSION);
  const batch4Ids = Object.keys(BESPOKE_SPRITES_BATCH4);
  const batch5Ids = Object.keys(BESPOKE_SPRITES_BATCH5);
  const batch6Ids = Object.keys(BESPOKE_SPRITES_BATCH6);
  const batch7Ids = Object.keys(BESPOKE_SPRITES_BATCH7);
  const batch8Ids = Object.keys(BESPOKE_SPRITES_BATCH8);
  assert.equal(extraIds.length, 25);
  assert.equal(expansionIds.length, 25);
  assert.equal(batch4Ids.length, 25);
  assert.equal(batch5Ids.length, 25);
  assert.equal(batch6Ids.length, 25);
  assert.equal(batch7Ids.length, 5);
  assert.equal(batch8Ids.length, 10);
  const combined = [
    ...extraIds,
    ...expansionIds,
    ...batch4Ids,
    ...batch5Ids,
    ...batch6Ids,
    ...batch7Ids,
    ...batch8Ids,
  ];
  assert.equal(new Set(combined).size, combined.length, 'overlapping sprite IDs across expansion packs');
});

test('every bespoke sprite ID exists in VECTORMON_DEX with no dead keys', () => {
  const dexIds = new Set(VECTORMON_DEX.map((s) => s.id));
  const ids = getBespokeSpriteIds();
  assert.equal(new Set(ids).size, ids.length, 'duplicate bespoke sprite IDs found');
  const missing = ids.filter((id) => !dexIds.has(id));
  assert.deepEqual(missing, [], `bespoke sprite IDs missing from VECTORMON_DEX: ${missing.join(', ')}`);
});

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
import { BESPOKE_SPRITES_BATCH9 } from './vectormonSpritesBatch9';
import { BESPOKE_SPRITES_BATCH10 } from './vectormonSpritesBatch10';
import { BESPOKE_SPRITES_BATCH11 } from './vectormonSpritesBatch11';
import { BESPOKE_SPRITES_BATCH12 } from './vectormonSpritesBatch12';
import { BESPOKE_SPRITES_BATCH13 } from './vectormonSpritesBatch13';
import { BESPOKE_SPRITES_BATCH14 } from './vectormonSpritesBatch14';
import { BESPOKE_SPRITES_BATCH15 } from './vectormonSpritesBatch15';

test('bespoke Vectormon sprite registry reaches 213+ iconic 1:1 sprites', () => {
  const count = getBespokeSpriteCount();
  assert.ok(count >= 213, `expected >= 213 bespoke sprites, got ${count}`);
  const extraIds = Object.keys(BESPOKE_SPRITES_EXTRA);
  const expansionIds = Object.keys(BESPOKE_SPRITES_EXPANSION);
  const batch4Ids = Object.keys(BESPOKE_SPRITES_BATCH4);
  const batch5Ids = Object.keys(BESPOKE_SPRITES_BATCH5);
  const batch6Ids = Object.keys(BESPOKE_SPRITES_BATCH6);
  const batch7Ids = Object.keys(BESPOKE_SPRITES_BATCH7);
  const batch8Ids = Object.keys(BESPOKE_SPRITES_BATCH8);
  const batch9Ids = Object.keys(BESPOKE_SPRITES_BATCH9);
  const batch10Ids = Object.keys(BESPOKE_SPRITES_BATCH10);
  const batch11Ids = Object.keys(BESPOKE_SPRITES_BATCH11);
  const batch12Ids = Object.keys(BESPOKE_SPRITES_BATCH12);
  const batch13Ids = Object.keys(BESPOKE_SPRITES_BATCH13);
  const batch14Ids = Object.keys(BESPOKE_SPRITES_BATCH14);
  const batch15Ids = Object.keys(BESPOKE_SPRITES_BATCH15);
  assert.equal(extraIds.length, 25);
  assert.equal(expansionIds.length, 25);
  assert.equal(batch4Ids.length, 26);
  assert.equal(batch5Ids.length, 25);
  assert.equal(batch6Ids.length, 25);
  assert.equal(batch7Ids.length, 5);
  assert.equal(batch8Ids.length, 11);
  assert.equal(batch9Ids.length, 25);
  assert.equal(batch10Ids.length, 4);
  assert.equal(batch11Ids.length, 3);
  assert.equal(batch12Ids.length, 3);
  assert.equal(batch13Ids.length, 3);
  assert.equal(batch14Ids.length, 3);
  assert.equal(batch15Ids.length, 3);
  assert.ok(batch4Ids.includes('filian'), 'expected filian in BESPOKE_SPRITES_BATCH4');
  assert.ok(batch8Ids.includes('sodapoppin'), 'expected sodapoppin in BESPOKE_SPRITES_BATCH8');
  assert.ok(batch9Ids.includes('db_boss_piccolo_jr'), 'expected db_boss_piccolo_jr in BESPOKE_SPRITES_BATCH9');
  assert.ok(batch9Ids.includes('sg_boss_seven_force'), 'expected sg_boss_seven_force in BESPOKE_SPRITES_BATCH9');
  for (const id of ['pokimane', 'emiru', 'fuslie', 'dokibird']) {
    assert.ok(batch10Ids.includes(id), `expected ${id} in BESPOKE_SPRITES_BATCH10`);
  }
  for (const id of ['cp_boss_songbird', 'cp_boss_rogue', 'cp_boss_kiwi']) {
    assert.ok(batch11Ids.includes(id), `expected ${id} in BESPOKE_SPRITES_BATCH11`);
  }
  for (const id of ['kny_boss_shinobu', 'csm_boss_quanxi', 'bl_boss_unohana']) {
    assert.ok(batch12Ids.includes(id), `expected ${id} in BESPOKE_SPRITES_BATCH12`);
  }
  for (const id of ['arc_boss_ambessa', 'arc_boss_leblanc_echo', 'hd_boss_hecate']) {
    assert.ok(batch13Ids.includes(id), `expected ${id} in BESPOKE_SPRITES_BATCH13`);
  }
  for (const id of ['hh_boss_carmilla', 'hh_boss_rosie', 'hd_boss_eris']) {
    assert.ok(batch14Ids.includes(id), `expected ${id} in BESPOKE_SPRITES_BATCH14`);
  }
  for (const id of ['cp_boss_misty', 'csm_boss_falling', 'jjk_boss_uraume']) {
    assert.ok(batch15Ids.includes(id), `expected ${id} in BESPOKE_SPRITES_BATCH15`);
  }
  const combined = [
    ...extraIds,
    ...expansionIds,
    ...batch4Ids,
    ...batch5Ids,
    ...batch6Ids,
    ...batch7Ids,
    ...batch8Ids,
    ...batch9Ids,
    ...batch10Ids,
    ...batch11Ids,
    ...batch12Ids,
    ...batch13Ids,
    ...batch14Ids,
    ...batch15Ids,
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

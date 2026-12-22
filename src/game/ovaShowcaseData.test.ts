import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATOR_BOSSES } from './bosses.ts';
import { BOSS_CATALOG } from './bossCatalog.ts';
import {
  OVA_CREATOR_GIRLS,
  OVA_EDITIONS,
  OVA_SLOT_COUNT,
  getAllOvaCatalogSlots,
  getOvaDefaultSave,
  getOvaPortraitDropInPath,
  getOvaUnlockProgress,
  isOvaShowcaseUnlocked,
  mergeOvaSaves,
  resolveOvaViewMode,
  sanitizeOvaSave,
  toggleOvaFavorite,
} from './ovaShowcaseData.ts';

test('OVA Showcase roster maps cleanly onto 12 creator bosses + Rebecca (Edgerunners) and 7 editions (91 slots)', () => {
  assert.equal(OVA_CREATOR_GIRLS.length, 13);
  assert.equal(OVA_EDITIONS.length, 7);
  assert.equal(OVA_SLOT_COUNT, 91);

  const creatorIds = new Set(CREATOR_BOSSES.map((b) => b.id));
  const catalogIds = new Set(BOSS_CATALOG.map((b) => b.id));
  for (const girl of OVA_CREATOR_GIRLS) {
    assert.ok(catalogIds.has(girl.id), `Missing boss id in BOSS_CATALOG: ${girl.id}`);
    if (girl.category !== 'anime') {
      assert.ok(creatorIds.has(girl.id), `Missing creator boss id in CREATOR_BOSSES: ${girl.id}`);
    }
  }
  assert.ok(OVA_CREATOR_GIRLS.some((g) => g.id === 'cp_boss_rebecca'));

  const slots = getAllOvaCatalogSlots();
  assert.equal(slots.length, 91);
  assert.equal(new Set(slots.map((s) => s.key)).size, 91);
  assert.equal(
    getOvaPortraitDropInPath('filian', 'cyber_mage'),
    './assets/ova/filian/cyber_mage.png',
  );
  assert.deepEqual(
    OVA_EDITIONS.filter((e) => e.group === 'fantasy').map((e) => e.id),
    ['vampire', 'royalty', 'magical_girl', 'cyber_mage'],
  );
});

test('isOvaShowcaseUnlocked requires all non-secret bosses and ignores easter_egg entries', () => {
  const catalog = [
    { id: 'b1', kind: 'creator' },
    { id: 'b2', kind: 'dark_souls' },
    { id: 'sec_1', kind: 'easter_egg' },
  ] as const;
  const makeRec = () => ({
    kills: 1,
    modes: {},
    firstDefeatedAt: '2026-12-22T00:00:00.000Z',
    lastDefeatedAt: '2026-12-22T00:00:00.000Z',
  });

  assert.deepEqual(getOvaUnlockProgress({ defeated: {} }, catalog), {
    unlocked: false,
    defeatedCount: 0,
    totalCount: 2,
  });
  assert.equal(isOvaShowcaseUnlocked({ defeated: { b1: makeRec() } }, catalog), false);
  assert.equal(
    isOvaShowcaseUnlocked({ defeated: { b1: makeRec(), b2: makeRec() } }, catalog),
    true,
  );
  assert.equal(
    isOvaShowcaseUnlocked({ defeated: { b1: makeRec(), sec_1: makeRec() } }, catalog),
    false,
  );
});

test('resolveOvaViewMode gracefully falls back from 3d when no 3D model exists', () => {
  assert.equal(resolveOvaViewMode('3d', { has3DModel: true }), '3d');
  assert.equal(resolveOvaViewMode('3d', { has3DModel: false }), 'card');
  assert.equal(resolveOvaViewMode('sprite', { has3DModel: false }), 'sprite');
  assert.equal(resolveOvaViewMode('rig', { has3DModel: false }), 'rig');
});

test('OVA save sanitization, favorites toggle, and smart merge stay valid', () => {
  const corrupt = sanitizeOvaSave({
    favorites: ['filian:beach', 'filian:beach', 'bad:slot', 42],
    lastCharacterId: 'nonexistent',
    lastEditionId: 'unknown',
    preferredViewMode: 'hologram',
    vhsIntensity: 'extreme',
    showEditionBackdropBehindModels: 'yes',
    unlockBannerSeen: true,
  });
  assert.deepEqual(corrupt.favorites, ['filian:beach']);
  assert.equal(corrupt.lastCharacterId, 'ironmouse');
  assert.equal(corrupt.lastEditionId, 'beach');
  assert.equal(corrupt.preferredViewMode, 'card');
  assert.equal(corrupt.vhsIntensity, 'subtle');
  assert.equal(corrupt.showEditionBackdropBehindModels, true);
  assert.equal(corrupt.unlockBannerSeen, true);

  const toggledOn = toggleOvaFavorite(getOvaDefaultSave(), 'ironmouse:royalty');
  assert.deepEqual(toggledOn.favorites, ['ironmouse:royalty']);
  const toggledOff = toggleOvaFavorite(toggledOn, 'ironmouse:royalty');
  assert.deepEqual(toggledOff.favorites, []);

  const merged = mergeOvaSaves(toggledOn, corrupt);
  assert.deepEqual(merged.favorites.sort(), ['filian:beach', 'ironmouse:royalty']);
  assert.equal(merged.unlockBannerSeen, true);
});

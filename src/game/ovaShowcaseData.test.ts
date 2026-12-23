import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATOR_BOSSES } from './bosses.ts';
import { BOSS_CATALOG } from './bossCatalog.ts';
import { THEMED_UNIVERSES } from './themedUniverses.ts';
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

test('OVA Showcase roster maps cleanly onto 12 creator bosses + 34 anime/hero entries and 7 editions (322 slots)', () => {
  assert.equal(OVA_CREATOR_GIRLS.length, 46);
  assert.equal(OVA_EDITIONS.length, 7);
  assert.equal(OVA_SLOT_COUNT, 322);

  const creatorIds = new Set(CREATOR_BOSSES.map((b) => b.id));
  const catalogIds = new Set(BOSS_CATALOG.map((b) => b.id));
  const heroIds = new Set(
    Object.values(THEMED_UNIVERSES).flatMap((def) => def.heroes.map((h) => h.id)),
  );
  for (const girl of OVA_CREATOR_GIRLS) {
    if (girl.source === 'hero') {
      assert.ok(heroIds.has(girl.id), `Missing hero id in THEMED_UNIVERSES: ${girl.id}`);
    } else {
      assert.ok(catalogIds.has(girl.id), `Missing boss id in BOSS_CATALOG: ${girl.id}`);
    }
    if (girl.category !== 'anime') {
      assert.ok(creatorIds.has(girl.id), `Missing creator boss id in CREATOR_BOSSES: ${girl.id}`);
    }
  }
  for (const id of [
    'cp_boss_rebecca',
    'cp_boss_songbird',
    'cp_boss_rogue',
    'cp_boss_kiwi',
    'kny_boss_shinobu',
    'csm_boss_quanxi',
    'bl_boss_unohana',
    'arc_boss_ambessa',
    'arc_boss_leblanc_echo',
    'hd_boss_hecate',
    'hh_boss_carmilla',
    'hh_boss_rosie',
    'hd_boss_eris',
    'cp_boss_misty',
    'csm_boss_falling',
    'jjk_boss_uraume',
    'cp_boss_panam',
    'cp_boss_judy',
    'cp_boss_dorio',
    'csm_boss_makima',
    'csm_boss_reze_bomb',
    'arc_boss_jinx_boss',
    'arc_boss_sevika_boss',
    'hh_boss_velvette',
    'hh_boss_lute',
    'ds_friede',
    'dm_boss_khan_maykr',
    'hk_boss_mantis_lords',
    'op_boss_bigmom',
    'hk_boss_radiance',
    'kny_boss_gyutaro',
    'cp_lucy',
    'cp_v_female',
    'cp_talia',
  ]) {
    assert.ok(OVA_CREATOR_GIRLS.some((g) => g.id === id), `Missing anime entry in OVA_CREATOR_GIRLS: ${id}`);
  }

  const slots = getAllOvaCatalogSlots();
  assert.equal(slots.length, 322);
  assert.equal(new Set(slots.map((s) => s.key)).size, 322);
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

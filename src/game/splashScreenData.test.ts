import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS_CATALOG, type BossCompendiumState } from './bossCatalog';
import {
  SPLASH_FALLBACK_ACTORS,
  SPLASH_MAIN_TITLES,
  SPLASH_SCENES,
  SPLASH_TAGLINES,
  castSplashActors,
  createRandomSplashSession,
  createSplashSessionForScene,
  getOrCreateBootSplashSession,
  hasBootSplashCompleted,
  markBootSplashComplete,
  pickRandomSplashSelection,
  resetBootSplashSessionForTest,
  type SplashTaglineCategory,
} from './splashScreenData';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('SPLASH_MAIN_TITLES contains the exact 12 favorite acronyms', () => {
  assert.equal(SPLASH_MAIN_TITLES.length, 12);
  const acronyms = SPLASH_MAIN_TITLES.map((t) => t.acronym);
  assert.deepEqual(acronyms, [
    'W.T.F.',
    'O.M.G.',
    'F.M.L.',
    'S.L.O.P.',
    'J.A.N.K.',
    'S.T.F.U.',
    'G.T.F.O.',
    'T.M.G.',
    'B.O.S.S.',
    'N.S.F.W.',
    'R.P.G.',
    'C.A.O.S.',
  ]);
  for (const entry of SPLASH_MAIN_TITLES) {
    assert.ok(entry.expansion.trim().length > 0);
  }
});

test('SPLASH_TAGLINES includes all 42 entries across all 4 categories', () => {
  assert.equal(SPLASH_TAGLINES.length, 42);
  const expectedCounts: Record<SplashTaglineCategory, number> = {
    'Mildly Sarcastic / Dev Humor': 17,
    'Playfully Rude / Toilet Humor': 9,
    'Blue / Slightly Vulgar (Surprisingly Accurate)': 11,
    'Sneaky Backronyms for the Current Name': 5,
  };
  const actualCounts: Record<string, number> = {};
  for (const t of SPLASH_TAGLINES) {
    actualCounts[t.category] = (actualCounts[t.category] ?? 0) + 1;
    assert.ok(t.acronym.trim().length > 0);
    assert.ok(t.expansion.trim().length > 0);
  }
  assert.deepEqual(actualCounts, expectedCounts);
});

test('SPLASH_SCENES has 38 unique parody scenes including 5 HD 3D scenes', () => {
  assert.equal(SPLASH_SCENES.length, 38);
  const ids = new Set(SPLASH_SCENES.map((s) => s.id));
  assert.equal(ids.size, 38);
  const hdScenes = SPLASH_SCENES.filter((s) => Boolean(s.hd3dBossId));
  assert.equal(hdScenes.length, 5);
  assert.equal(new Set(hdScenes.map((s) => s.hd3dBossId)).size, 5);
  for (const scene of SPLASH_SCENES) {
    assert.ok(scene.durationSec >= 20 && scene.durationSec <= 30);
    assert.ok(scene.actorCount === 2 || scene.actorCount === 3);
    assert.match(scene.accentHex, /^#[0-9a-fA-F]{6}$/);
  }
});

test('pickRandomSplashSelection never repeats the main title acronym in the bottom tagline', () => {
  const rng = makeSeededRng(42);
  const seenScenes = new Set<string>();
  const seenTitles = new Set<string>();
  for (let i = 0; i < 800; i++) {
    const sel = pickRandomSplashSelection(rng);
    assert.notEqual(
      sel.bottomTagline.acronym,
      sel.mainTitle.acronym,
      `bottom tagline repeated main title ${sel.mainTitle.acronym}`,
    );
    seenScenes.add(sel.scene.id);
    seenTitles.add(sel.mainTitle.acronym);
  }
  assert.equal(seenScenes.size, SPLASH_SCENES.length);
  assert.equal(seenTitles.size, SPLASH_MAIN_TITLES.length);
});

test('castSplashActors enforces zero-spoiler policy on an empty compendium', () => {
  const empty: BossCompendiumState = {
    selectedAvatarBossId: null,
    defeated: {},
  };
  const vaultIds = new Set(BOSS_CATALOG.map((b) => b.id));
  const fallbackIds = new Set(SPLASH_FALLBACK_ACTORS.map((a) => a.id));

  const cast = castSplashActors(empty, 3, makeSeededRng(99));
  assert.equal(cast.length, 3);
  const castIds = new Set(cast.map((a) => a.id));
  assert.equal(castIds.size, 3);

  for (const actor of cast) {
    assert.ok(!vaultIds.has(actor.id), `leaked undefeated Vault boss ${actor.id}`);
    assert.ok(fallbackIds.has(actor.id), `unexpected non-fallback actor ${actor.id}`);
  }
});

test('castSplashActors includes unlocked Vault bosses when present', () => {
  const sampleBoss = BOSS_CATALOG[0]!;
  const unlocked: BossCompendiumState = {
    selectedAvatarBossId: null,
    defeated: {
      [sampleBoss.id]: {
        kills: 2,
        modes: { story: 2 },
        firstDefeatedAt: '2026-12-19T00:00:00.000Z',
        lastDefeatedAt: '2026-12-19T00:00:00.000Z',
      },
    },
  };
  const cast = castSplashActors(unlocked, 3, makeSeededRng(7));
  assert.equal(cast.length, 3);
  assert.ok(cast.some((a) => a.id === sampleBoss.id));
  assert.equal(new Set(cast.map((a) => a.id)).size, 3);
});

test('getOrCreateBootSplashSession locks a single selection and completion flag per page load', () => {
  resetBootSplashSessionForTest();
  assert.equal(hasBootSplashCompleted(), false);

  const empty: BossCompendiumState = {
    selectedAvatarBossId: null,
    defeated: {},
  };

  const first = getOrCreateBootSplashSession(() => empty, makeSeededRng(1));
  const second = getOrCreateBootSplashSession(() => empty, makeSeededRng(999999));
  assert.equal(second, first);
  assert.equal(second.selection.scene.id, first.selection.scene.id);
  assert.equal(second.selection.mainTitle.acronym, first.selection.mainTitle.acronym);

  markBootSplashComplete();
  assert.equal(hasBootSplashCompleted(), true);

  resetBootSplashSessionForTest();
  assert.equal(hasBootSplashCompleted(), false);
});

test('createSplashSessionForScene and createRandomSplashSession stay spoiler-free and preserve boot latch', () => {
  resetBootSplashSessionForTest();
  markBootSplashComplete();
  const empty: BossCompendiumState = {
    selectedAvatarBossId: null,
    defeated: {},
  };
  const vaultIds = new Set(BOSS_CATALOG.map((b) => b.id));

  const targeted = createSplashSessionForScene('hd_shrine_domain', () => empty, makeSeededRng(17));
  assert.equal(targeted.selection.scene.id, 'hd_shrine_domain');
  assert.equal(targeted.selection.scene.hd3dBossId, 'jjk_boss_sukuna');
  assert.notEqual(targeted.selection.bottomTagline.acronym, targeted.selection.mainTitle.acronym);
  assert.equal(targeted.actors.length, targeted.selection.scene.actorCount);
  assert.equal(targeted.startedAtMs, null);
  for (const actor of targeted.actors) {
    assert.ok(!vaultIds.has(actor.id), `replay leaked undefeated boss ${actor.id}`);
  }

  const randomSession = createRandomSplashSession(() => empty, makeSeededRng(33));
  assert.notEqual(
    randomSession.selection.bottomTagline.acronym,
    randomSession.selection.mainTitle.acronym,
  );
  assert.equal(randomSession.startedAtMs, null);
  assert.equal(hasBootSplashCompleted(), true);
  resetBootSplashSessionForTest();
});


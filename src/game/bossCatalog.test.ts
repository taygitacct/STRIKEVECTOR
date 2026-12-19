import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOSS_CATALOG,
  SECRET_AVATAR_ENTRIES,
  getBossAvatarShoutLines,
  pickRandomBossShoutLine,
  recordBossDefeat,
} from './bossCatalog';
import { setDemoModeActive } from './cpuAutoPlay';

test('every boss avatar in BOSS_CATALOG and SECRET_AVATAR_ENTRIES has expanded catchphrases', () => {
  const silentOrNonVerbal = new Set([
    'hr_boss_pompom',
    'db_boss_broly_dbs',
    'db_boss_kid_buu',
    'nin_boss_master_hand',
    'sg_boss_chaos_zero',
  ]);
  for (const entry of [...BOSS_CATALOG, ...SECRET_AVATAR_ENTRIES]) {
    const lines = getBossAvatarShoutLines(entry.id);
    const minExpected = silentOrNonVerbal.has(entry.id) ? 6 : 10;
    assert.ok(
      lines.length >= minExpected,
      `Expected at least ${minExpected} catchphrases for boss ${entry.id}, got ${lines.length}`,
    );
    const uniqueTexts = new Set<string>();
    for (const line of lines) {
      assert.ok(line.text.trim().length > 0, `Empty catchphrase text for ${entry.id}`);
      const lower = line.text.toLowerCase();
      assert.ok(!uniqueTexts.has(lower), `Duplicate catchphrase for ${entry.id}: ${line.text}`);
      uniqueTexts.add(lower);
      if (line.kind === 'quote') {
        assert.ok(line.text.startsWith('"') && line.text.endsWith('"'), `${entry.id}: quote must be quoted`);
        assert.equal(line.color, 0xfef08a);
        assert.equal(line.accentHex, '#fef08a');
      } else {
        assert.equal(line.color, entry.glowColor);
        assert.equal(line.accentHex, entry.accentHex);
      }
    }
  }
});

test('pickRandomBossShoutLine avoids immediate repeats when multiple lines exist', () => {
  const creatorLines = getBossAvatarShoutLines('ironmouse');
  assert.ok(creatorLines.length >= 10, `Expected >= 10 lines for ironmouse, got ${creatorLines.length}`);

  const first = pickRandomBossShoutLine('ironmouse', { rng: () => 0 });
  assert.ok(first);
  const second = pickRandomBossShoutLine('ironmouse', { lastText: first.text, rng: () => 0 });
  assert.ok(second);
  assert.notEqual(second.text, first.text);

  const preferredCallout = pickRandomBossShoutLine('ironmouse', { preferKind: 'callout', rng: () => 0 });
  assert.equal(preferredCallout?.kind, 'callout');
  assert.equal(preferredCallout?.text, 'OPERA SCREAM NOVA!');
});

test('unknown or null boss IDs return empty lines and null shout safely', () => {
  assert.deepEqual(getBossAvatarShoutLines(null), []);
  assert.deepEqual(getBossAvatarShoutLines('nonexistent_boss_xyz'), []);
  assert.equal(pickRandomBossShoutLine(undefined), null);
});

test('recordBossDefeat does not unlock or record kills while Demo Mode is active', () => {
  const prevLs = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  const mockLs = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  } as Storage;
  (globalThis as { localStorage?: Storage }).localStorage = mockLs;
  try {
    setDemoModeActive(true);
    const resDemo = recordBossDefeat('ironmouse', 'story');
    assert.equal(resDemo.newlyUnlocked, false);
    assert.equal(resDemo.state.defeated.ironmouse, undefined);
    assert.equal(store.size, 0, 'Demo Mode must not write to boss compendium storage');

    setDemoModeActive(false);
    const resLive = recordBossDefeat('ironmouse', 'story');
    assert.equal(resLive.newlyUnlocked, true);
    assert.equal(resLive.state.defeated.ironmouse?.kills, 1);
  } finally {
    setDemoModeActive(false);
    if (prevLs === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = prevLs;
    }
  }
});

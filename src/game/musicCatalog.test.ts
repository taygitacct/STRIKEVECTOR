import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_MUSIC_CATALOG,
  getFavoriteTrackEntries,
  pickRandomCatalogTrackFromPool,
  stepCatalogPool,
} from './musicCatalog.ts';

test('getFavoriteTrackEntries filters catalog entries in catalog order and ignores unknown IDs', () => {
  const first = ALL_MUSIC_CATALOG[0];
  const third = ALL_MUSIC_CATALOG[2];
  const favorites = getFavoriteTrackEntries([third.id, 'missing_track_id', first.id]);
  assert.equal(favorites.length, 2);
  assert.equal(favorites[0].id, first.id);
  assert.equal(favorites[1].id, third.id);
});

test('stepCatalogPool wraps forward and backward within a custom favorites pool', () => {
  const pool = [ALL_MUSIC_CATALOG[0], ALL_MUSIC_CATALOG[3], ALL_MUSIC_CATALOG[7]];
  const nextFromFirst = stepCatalogPool(pool, pool[0].theme, pool[0].trackIndex, 1);
  assert.equal(nextFromFirst.id, pool[1].id);

  const prevFromFirst = stepCatalogPool(pool, pool[0].theme, pool[0].trackIndex, -1);
  assert.equal(prevFromFirst.id, pool[2].id);

  // If current track is outside the pool, forward enters at start and backward enters at end
  const outside = ALL_MUSIC_CATALOG[5];
  assert.equal(stepCatalogPool(pool, outside.theme, outside.trackIndex, 1).id, pool[0].id);
  assert.equal(stepCatalogPool(pool, outside.theme, outside.trackIndex, -1).id, pool[2].id);
});

test('pickRandomCatalogTrackFromPool avoids repeating the active track when pool has multiple items', () => {
  const pool = [ALL_MUSIC_CATALOG[1], ALL_MUSIC_CATALOG[2]];
  for (let i = 0; i < 12; i++) {
    const picked = pickRandomCatalogTrackFromPool(pool, pool[0].theme, pool[0].trackIndex);
    assert.equal(picked.id, pool[1].id);
  }
  const single = [ALL_MUSIC_CATALOG[4]];
  assert.equal(
    pickRandomCatalogTrackFromPool(single, single[0].theme, single[0].trackIndex).id,
    single[0].id,
  );
});

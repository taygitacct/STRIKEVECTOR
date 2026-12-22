import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SHELF_MODE_IDS,
  MAX_SHELF_TILES,
  MODE_CATALOG,
  getCatalogModes,
  getModeCatalogEntry,
  recordShelfMode,
  sanitizeShelfModeIds,
  stepModeGalleryIndex,
  stepModeGalleryPage,
} from './modeCatalog.ts';

test('MODE_CATALOG exposes all 42 unique modes and gates secret OVA Showcase until unlocked', () => {
  assert.equal(MODE_CATALOG.length, 42);
  const ids = new Set(MODE_CATALOG.map((m) => m.id));
  assert.equal(ids.size, MODE_CATALOG.length);

  const count = (group: string) => MODE_CATALOG.filter((m) => m.group === group).length;
  assert.equal(count('core'), 6);
  assert.equal(count('special'), 6);
  assert.equal(count('arcade'), 11);
  assert.equal(count('themed'), 19);

  // Locked players never see secret all-bosses rewards
  assert.equal(getCatalogModes(false).length, 41);
  assert.equal(getCatalogModes(false).some((m) => m.id === 'ova_showcase'), false);
  assert.equal(getCatalogModes(true).length, 40);
  assert.equal(getCatalogModes(true).some((m) => m.id === 'online'), false);

  // Unlocked players see OVA Special Lookbook
  const unlocked = getCatalogModes(false, { includeAllBossesSecret: true });
  assert.equal(unlocked.length, 42);
  assert.equal(unlocked.some((m) => m.id === 'ova_showcase'), true);
});

test('every mode uses relative drop-in PNG slots and concise taglines', () => {
  for (const mode of MODE_CATALOG) {
    assert.equal(mode.portraitPath, `./assets/modes/${mode.id}.png`);
    assert.equal(mode.heroPath, `./assets/modes/${mode.id}-hero.png`);
    assert.ok(mode.tagline.length > 0 && mode.tagline.length <= 75, `${mode.id}: ${mode.tagline}`);
    assert.ok(mode.monogram.length >= 1 && mode.monogram.length <= 2);
  }
  assert.equal(getModeCatalogEntry('bongo_boss')?.launchKind, 'standalone');
  assert.equal(getModeCatalogEntry('latent_drift')?.launchKind, 'standalone');
  assert.equal(getModeCatalogEntry('latent_drift')?.accentHex, '#818cf8');
  assert.equal(getModeCatalogEntry('latent_drift')?.icon, 'waves');
  assert.equal(getModeCatalogEntry('gundam_command')?.launchKind, 'standalone');
  assert.equal(getModeCatalogEntry('gundam_command')?.accentHex, '#38bdf8');
  assert.equal(getModeCatalogEntry('gundam_command')?.icon, 'shield');
  assert.equal(getModeCatalogEntry('survival')?.hasCustomizeOptions, true);
  assert.equal(getModeCatalogEntry('nonexistent'), null);
});

test('shelf persistence sanitizes invalid IDs, deduplicates, and caps at MAX_SHELF_TILES', () => {
  const sanitized = sanitizeShelfModeIds(['bogus', 'rhythm', 'rhythm', 'online'], true);
  assert.equal(sanitized.length, MAX_SHELF_TILES);
  assert.equal(sanitized[0], 'rhythm');
  assert.equal(sanitized.includes('online'), false);
  assert.equal(new Set(sanitized).size, sanitized.length);

  const bumped = recordShelfMode(DEFAULT_SHELF_MODE_IDS, 'cyberpunk', false);
  assert.equal(bumped[0], 'cyberpunk');
  assert.equal(bumped.length, MAX_SHELF_TILES);
  assert.equal(new Set(bumped).size, MAX_SHELF_TILES);

  // Legacy 8-item saved shelf automatically gains gundam_command between south_park and vectormon
  const legacySaved = [
    'survival',
    'story',
    'roguelike',
    'dark_souls',
    'south_park',
    'vectormon',
    'mega_sonic',
    'rhythm',
  ];
  const migrated = sanitizeShelfModeIds(legacySaved, false);
  assert.equal(migrated.length, MAX_SHELF_TILES);
  assert.equal(migrated.indexOf('gundam_command'), migrated.indexOf('south_park') + 1);
  assert.equal(migrated.indexOf('vectormon'), migrated.indexOf('gundam_command') + 1);

  // Even after launching gundam_command or another mode, it stays anchored in its permanent slot
  const afterLaunchGundam = recordShelfMode(migrated, 'gundam_command', false);
  assert.equal(afterLaunchGundam.indexOf('gundam_command'), afterLaunchGundam.indexOf('south_park') + 1);
  assert.equal(afterLaunchGundam.indexOf('vectormon'), afterLaunchGundam.indexOf('gundam_command') + 1);
});

test('stepModeGalleryIndex advances across page boundaries and wraps seamlessly', () => {
  // 40 items, 4 cols, 8 per page (pages 1..5; page 5 has indices 32..39)
  assert.deepEqual(stepModeGalleryIndex(7, 40, 'right', 4, 8), { index: 8, page: 2 });
  assert.deepEqual(stepModeGalleryIndex(8, 40, 'left', 4, 8), { index: 7, page: 1 });
  assert.deepEqual(stepModeGalleryIndex(39, 40, 'right', 4, 8), { index: 0, page: 1 });
  assert.deepEqual(stepModeGalleryIndex(0, 40, 'left', 4, 8), { index: 39, page: 5 });

  // Vertical movement across rows & pages
  assert.deepEqual(stepModeGalleryIndex(4, 40, 'down', 4, 8), { index: 8, page: 2 });
  assert.deepEqual(stepModeGalleryIndex(8, 40, 'up', 4, 8), { index: 4, page: 1 });
  assert.deepEqual(stepModeGalleryIndex(3, 40, 'up', 4, 8), { index: 39, page: 5 });
  assert.deepEqual(stepModeGalleryIndex(36, 40, 'down', 4, 8), { index: 0, page: 1 });

  // Empty safety
  assert.deepEqual(stepModeGalleryIndex(0, 0, 'right', 4, 8), { index: 0, page: 1 });
});

test('stepModeGalleryPage flips pages with slot preservation and partial-page clamping', () => {
  assert.deepEqual(stepModeGalleryPage(2, 40, 1, 8), { index: 10, page: 2 });
  assert.deepEqual(stepModeGalleryPage(7, 40, -1, 8), { index: 39, page: 5 });
  assert.deepEqual(stepModeGalleryPage(34, 40, 1, 8), { index: 2, page: 1 });
  assert.deepEqual(stepModeGalleryPage(0, 0, 1, 8), { index: 0, page: 1 });
});

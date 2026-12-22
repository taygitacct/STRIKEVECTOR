import assert from 'node:assert/strict';
import test from 'node:test';
import {
  VS_STAGES,
  buildAllModesBossPool,
  buildAllModesMiniBossPool,
  buildAllModesMinionPool,
  classifySwarmArchetype,
} from './vampireSurvivorsData';
import { VS_WORLD_TILE, VS_WORLD_ZOOM, getStageLightingProfile } from './vsStageVisuals';

test('VS_WORLD_ZOOM widens battlefield area substantially over legacy 1.25x zoom', () => {
  assert.ok(VS_WORLD_ZOOM > 0.7 && VS_WORLD_ZOOM < 1.0, `expected wider zoom < 1.0, got ${VS_WORLD_ZOOM}`);
  assert.equal(VS_WORLD_TILE, 84);
  const legacyArea = (1440 / 1.25) * (810 / 1.25);
  const newArea = (1440 / VS_WORLD_ZOOM) * (810 / VS_WORLD_ZOOM);
  const ratio = newArea / legacyArea;
  assert.ok(ratio >= 1.75, `expected >= 75% more visible area, got ${ratio.toFixed(2)}x`);
});

test('all 8 stages expose consistent directional SE shadow lighting profiles and strict matte mode on South Park', () => {
  for (const stage of VS_STAGES) {
    const p = getStageLightingProfile(stage.id);
    assert.ok(p.shadowDx > 0 && p.shadowDy > 0, `expected SE shadow direction on ${stage.id}`);
    assert.ok(p.coreAlpha > 0 && p.coreAlpha <= 0.6, `unexpected coreAlpha on ${stage.id}`);
    if (stage.id === 'south_park_basin') {
      assert.equal(p.matteFlat, true, 'South Park stage must stay strictly matte');
      assert.equal(p.penumbraAlpha, 0, 'South Park flat shadow should omit gradient penumbra');
    } else {
      assert.equal(p.matteFlat, false, `${stage.id} should use soft gradient directional shadows`);
      assert.ok(p.penumbraAlpha > 0, `${stage.id} should have soft penumbra`);
    }
  }
});

test('enemy pools assign valid archetypes and link creator elites to bespoke catalogId', () => {
  const valid = new Set(['flyer', 'runner', 'brute', 'caster', 'cutout']);
  const minions = buildAllModesMinionPool();
  const miniBosses = buildAllModesMiniBossPool();
  const bosses = buildAllModesBossPool();

  for (const e of [...minions, ...miniBosses, ...bosses]) {
    const arch = e.archetype ?? classifySwarmArchetype(e);
    assert.ok(valid.has(arch), `invalid archetype ${arch} for ${e.id}`);
  }

  const spMinions = minions.filter((m) => m.id.startsWith('sp_min_'));
  assert.ok(spMinions.length > 0);
  assert.ok(spMinions.every((m) => m.archetype === 'cutout'));

  const creatorElitesWithCatalog = miniBosses.filter((m) => m.id.startsWith('cb_mb_') && Boolean(m.catalogId));
  assert.ok(creatorElitesWithCatalog.length >= 25, `expected >= 25 linked creator elites, got ${creatorElitesWithCatalog.length}`);
  assert.ok(creatorElitesWithCatalog.some((m) => m.catalogId === 'ironmouse'));
  assert.ok(creatorElitesWithCatalog.some((m) => m.catalogId === 'filian'));
  assert.ok(creatorElitesWithCatalog.some((m) => m.catalogId === 'pokimane'));

  // Refined VS-style proportions keep minions compact under wider camera zoom
  const maxMinionRadius = Math.max(...minions.map((m) => m.radius));
  assert.ok(maxMinionRadius <= 18, `expected compact minion radius <= 18, got ${maxMinionRadius}`);
});

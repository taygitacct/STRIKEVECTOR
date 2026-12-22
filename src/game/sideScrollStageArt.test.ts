import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMegaSonicStages,
  generateStageLayout,
  type MegaSonicStageDef,
} from './sideScrollLogic.ts';
import {
  buildStageSetDressing,
  isMattePaperStage,
  lightenColor,
  mixColor,
  resolveStageArtTheme,
  resolveStageArtVariant,
  shadeColor,
  type StageArtVariant,
} from './sideScrollStageArt.ts';

function pickStage(pred: (st: MegaSonicStageDef) => boolean): MegaSonicStageDef {
  const stages = buildMegaSonicStages();
  const found = stages.find(pred);
  assert.ok(found, 'Expected to find matching Mega & Sonic stage');
  return found;
}

test('resolveStageArtVariant maps iconic universes and motifs cleanly', () => {
  const southPark = pickStage((s) => s.boss.kind === 'south_park' || Boolean(s.boss.southParkSpec));
  const darkSouls = pickStage((s) => s.boss.kind === 'dark_souls');
  const greenHill = pickStage((s) => s.boss.themedUniverseId === 'sega_genesis' && s.motif === 'forest');
  const chemPlant = pickStage((s) => s.boss.themedUniverseId === 'sega_genesis' && s.motif === 'city');
  const cyber = pickStage(
    (s) => s.boss.themedUniverseId === 'cyberpunk' || s.boss.themedUniverseId === 'matrix' || s.motif === 'cyber',
  );

  assert.equal(resolveStageArtVariant(southPark), 'south_park');
  assert.equal(resolveStageArtVariant(darkSouls), 'gothic_cathedral');
  assert.equal(resolveStageArtVariant(greenHill), 'green_hill');
  assert.equal(resolveStageArtVariant(chemPlant), 'chemical_plant');
  assert.equal(resolveStageArtVariant(cyber), 'cyber_neon');
});

test('South Park stages enforce strict flat matte paper with zero glow and zero god-rays', () => {
  const spStages = buildMegaSonicStages().filter((s) => isMattePaperStage(s));
  assert.ok(spStages.length > 0, 'Expected at least one South Park stage');

  for (const st of spStages) {
    const theme = resolveStageArtTheme(st);
    assert.equal(theme.variant, 'south_park');
    assert.equal(theme.mattePaper, true);
    assert.equal(theme.enableGlow, false);
    assert.equal(theme.hasGodRays, false);
    assert.equal(theme.hasAurora, false);
    assert.equal(theme.outline, '#1a1a1a');
  }
});

test('All resolved stage art themes across the full catalog have valid hex palettes', () => {
  const stages = buildMegaSonicStages();
  const seen = new Set<StageArtVariant>();
  const hexRe = /^#[0-9a-f]{6}$/i;

  for (const st of stages) {
    const theme = resolveStageArtTheme(st);
    seen.add(theme.variant);
    assert.match(theme.skyTop, hexRe);
    assert.match(theme.skyMid, hexRe);
    assert.match(theme.skyBottom, hexRe);
    assert.match(theme.groundCap, hexRe);
    assert.match(theme.groundBody, hexRe);
    assert.match(theme.platTop, hexRe);
    assert.match(theme.platBody, hexRe);
    assert.ok(theme.displayLabel.length > 3);
  }

  assert.ok(seen.size >= 8, `Expected rich biome variety, got ${seen.size} variants`);
});

test('buildStageSetDressing is deterministic, dense, and keeps boss gate clear', () => {
  const stages = buildMegaSonicStages();
  const target = pickStage((s) => s.boss.id === 'sg_boss_eggman') ?? stages[0];
  const layout = generateStageLayout(target);

  const planA = buildStageSetDressing(target, layout);
  const planB = buildStageSetDressing(target, layout);
  assert.deepEqual(planA, planB);

  const midCount = planA.props.filter((p) => p.layer === 'mid').length;
  const nearCount = planA.props.filter((p) => p.layer === 'near').length;
  assert.ok(midCount >= 8, `Expected rich mid-ground dressing, got ${midCount}`);
  assert.ok(nearCount >= 12, `Expected rich ground-line props, got ${nearCount}`);
  assert.ok(planA.fgProps.length >= 4, 'Expected foreground framing silhouettes');

  // Ensure no near ground prop sits directly on top of the boss gate shutter
  const blockingGate = planA.props.filter(
    (p) => p.layer === 'near' && Math.abs(p.x - layout.gateX) < 30,
  );
  assert.equal(blockingGate.length, 0, 'Expected clear landing strip around boss gate');
});

test('Color utilities mix, shade, and lighten deterministically within valid RGB bounds', () => {
  assert.equal(mixColor('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(shadeColor('#ffffff', 0.5), '#808080');
  assert.equal(lightenColor('#808080', 4), '#ffffff');
});

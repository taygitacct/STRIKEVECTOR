import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FORGE_PRESETS,
  FORGE_SHARE_PREFIX,
  createDefaultForgeArena,
  decodeForgeShareCode,
  encodeForgeShareCode,
  forgeArenaToJsonStageSpec,
  sanitizeForgeArena,
} from './arenaForgeLogic';
import { parseJsonStageSpec } from './stageLoader';
import { buildSurvivalStage } from './stages';

test('Arena Forge default and preset arenas sanitize cleanly and convert to valid StageConfig', () => {
  const fallback = buildSurvivalStage();
  for (const makePreset of FORGE_PRESETS) {
    const arena = makePreset();
    const sanitized = sanitizeForgeArena(arena);
    assert.ok(sanitized);
    assert.equal(sanitized.name, arena.name);
    const jsonSpec = forgeArenaToJsonStageSpec(sanitized);
    const stageConfig = parseJsonStageSpec(jsonSpec, fallback);
    assert.ok(stageConfig);
    assert.equal(stageConfig.title, arena.name);
    assert.equal(stageConfig.architecture, arena.architecture);
    assert.equal(stageConfig.platforms.length, arena.platforms.length);
    assert.equal(stageConfig.hazards.length, arena.hazards.length);
    assert.equal(stageConfig.lightAnchors?.length, arena.lightAnchors.length);
  }
});

test('Arena Forge share code round-trips platforms, hazards, lights, boss, and spawns', () => {
  const arena = createDefaultForgeArena('Sky Citadel Trial');
  arena.architecture = 'cyberpunk';
  arena.accentHex = '#22d3ee';
  arena.bossId = 'cobalt_monarch';
  arena.minionCount = 4;
  arena.playerSpawn.x = 188;
  arena.bossSpawn.x = 1142;

  const code = encodeForgeShareCode(arena);
  assert.ok(code.startsWith(FORGE_SHARE_PREFIX));

  const decoded = decodeForgeShareCode(code);
  assert.ok(decoded);
  assert.equal(decoded.name, 'Sky Citadel Trial');
  assert.equal(decoded.architecture, 'cyberpunk');
  assert.equal(decoded.accentHex, '#22d3ee');
  assert.equal(decoded.bossId, 'cobalt_monarch');
  assert.equal(decoded.minionCount, 4);
  assert.equal(decoded.playerSpawn.x, 188);
  assert.equal(decoded.bossSpawn.x, 1142);
  assert.equal(decoded.platforms.length, arena.platforms.length);
  assert.equal(decoded.hazards.length, arena.hazards.length);
  assert.equal(decoded.lightAnchors.length, arena.lightAnchors.length);
});

test('Arena Forge rejects malformed share codes and accepts raw JSON imports', () => {
  assert.equal(decodeForgeShareCode(''), null);
  assert.equal(decodeForgeShareCode('GARBAGE_CODE'), null);
  assert.equal(decodeForgeShareCode('SVAF1:not-valid-base64!!!'), null);

  const arena = createDefaultForgeArena('Raw Json Test');
  const fromJson = decodeForgeShareCode(JSON.stringify(arena));
  assert.ok(fromJson);
  assert.equal(fromJson.name, 'Raw Json Test');
});

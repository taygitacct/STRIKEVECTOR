import assert from 'node:assert/strict';
import test from 'node:test';
import {
  VS_WEBGL_MAX_ENEMIES,
  VS_WEBGL_MAX_GEMS,
  computePoolUsage,
  loadVsRenderMode,
  parseHexTint,
  worldToVsScreen,
} from './vsRenderMode';

test('worldToVsScreen matches zoomed camera projection with screen shake', () => {
  const pos = worldToVsScreen(120, 80, 100, 100, 1280, 720, 1.25, 4, -2);
  assert.equal(pos.x, (120 - 100) * 1.25 + 640 + 4);
  assert.equal(pos.y, (80 - 100) * 1.25 + 360 - 2);
});

test('computePoolUsage caps enemy and gem sprite counts safely', () => {
  const usage = computePoolUsage(VS_WEBGL_MAX_ENEMIES + 250, VS_WEBGL_MAX_GEMS + 40);
  assert.equal(usage.activeEnemies, VS_WEBGL_MAX_ENEMIES);
  assert.equal(usage.overflowEnemies, 250);
  assert.equal(usage.activeGems, VS_WEBGL_MAX_GEMS);
  assert.equal(usage.overflowGems, 40);

  const clampedNeg = computePoolUsage(-5, -1);
  assert.equal(clampedNeg.activeEnemies, 0);
  assert.equal(clampedNeg.activeGems, 0);
});

test('parseHexTint parses 6-digit, 3-digit, and invalid strings cleanly', () => {
  assert.equal(parseHexTint('#ff0088'), 0xff0088);
  assert.equal(parseHexTint('#0af'), 0x00aaff);
  assert.equal(parseHexTint('not-hex', 0x123456), 0x123456);
  assert.equal(parseHexTint(undefined, 0x654321), 0x654321);
});

test('loadVsRenderMode defaults safely to webgl_pixi without localStorage', () => {
  assert.equal(loadVsRenderMode(), 'webgl_pixi');
});

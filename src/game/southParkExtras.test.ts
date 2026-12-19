import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SOUTH_PARK_STAGE_THEMES } from './southPark';
import {
  SOUTH_PARK_CANADIAN_DLC_THEMES,
  SOUTH_PARK_COMIC_BUBBLES,
  buildPaperCutoutProps,
  computeCardboardFlapOffset,
  pickSouthParkComicBubble,
} from './southParkExtras';

describe('South Park Paper-Cutout Extras & Canadian DLC Mini-Arc', () => {
  it('appends the Canadian DLC & Imaginationland stages onto SOUTH_PARK_STAGE_THEMES', () => {
    assert.ok(SOUTH_PARK_STAGE_THEMES.length >= 13);
    for (const dlc of SOUTH_PARK_CANADIAN_DLC_THEMES) {
      assert.ok(
        SOUTH_PARK_STAGE_THEMES.some((st) => st.id === dlc.id),
        `Missing DLC stage ${dlc.id}`,
      );
      assert.equal(dlc.hasSnow, true);
    }
  });

  it('picks matte comic speech bubbles without repeating the previous line', () => {
    const first = pickSouthParkComicBubble(0.1);
    assert.ok(SOUTH_PARK_COMIC_BUBBLES.includes(first));
    for (let i = 0; i < 6; i++) {
      const next = pickSouthParkComicBubble(i * 0.16, first, false);
      assert.notEqual(next, first);
    }
    const bossLine = pickSouthParkComicBubble(0.5, undefined, true);
    assert.ok(bossLine.length > 0);
  });

  it('computes cardboard-flap wobble only while hitstun or hit flash is active', () => {
    assert.equal(computeCardboardFlapOffset(0, 0, 1.0), 0);
    const active = computeCardboardFlapOffset(0.3, 0.12, 0.25);
    assert.ok(Math.abs(active) <= 5.5);
  });

  it('builds strictly flat scissors-cut stage props with Canadian maple banners in Canada stages', () => {
    const regular = buildPaperCutoutProps(1400, false);
    const canada = buildPaperCutoutProps(1400, true);
    assert.ok(regular.length >= 4);
    assert.ok(canada.some((p) => p.kind === 'maple_flag'));
    assert.ok(!regular.some((p) => p.kind === 'maple_flag'));
  });
});

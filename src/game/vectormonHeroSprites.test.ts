import assert from 'node:assert/strict';
import test from 'node:test';
import { THEMED_UNIVERSES } from './themedUniverses';
import { getBespokeSpriteIds } from './vectormonSprites';
import {
  drawBespokeHeroSprite,
  getBespokeHeroSpriteCount,
  getBespokeHeroSpriteIds,
} from './vectormonHeroSprites';
import { BESPOKE_HERO_SPRITES_BATCH21 } from './vectormonSpritesBatch21';

function createRecordingCtx() {
  let depth = 0;
  let maxDepth = 0;
  let minDepth = 0;
  const nanCalls: string[] = [];
  const ops: string[] = [];

  const checkArgs = (name: string, args: unknown[]) => {
    for (const a of args) {
      if (typeof a === 'number' && !Number.isFinite(a)) {
        nanCalls.push(`${name}(${args.map(String).join(', ')})`);
      }
    }
  };

  const proxy = new Proxy(
    {},
    {
      get(_target, prop: string) {
        if (prop === 'save') {
          return () => {
            depth += 1;
            if (depth > maxDepth) maxDepth = depth;
            ops.push('save');
          };
        }
        if (prop === 'restore') {
          return () => {
            depth -= 1;
            if (depth < minDepth) minDepth = depth;
            ops.push('restore');
          };
        }
        if (prop === 'createRadialGradient' || prop === 'createLinearGradient') {
          return (...args: unknown[]) => {
            checkArgs(prop, args);
            return { addColorStop: () => {} };
          };
        }
        return (...args: unknown[]) => {
          checkArgs(prop, args);
          ops.push(`${prop}:${args.filter((a) => typeof a === 'string').join('|')}`);
        };
      },
      set(_target, prop: string, value: unknown) {
        ops.push(`set:${prop}:${String(value)}`);
        return true;
      },
    },
  );

  return {
    ctx: proxy as unknown as CanvasRenderingContext2D,
    getDepth: () => depth,
    getMinDepth: () => minDepth,
    getMaxDepth: () => maxDepth,
    getNanCalls: () => nanCalls,
    signature: () => ops.join(';'),
  };
}

test('bespoke hero sprite registry contains Batch 21 (Set 11) with zero dead keys or boss overlap', () => {
  const batch21Ids = Object.keys(BESPOKE_HERO_SPRITES_BATCH21);
  assert.equal(batch21Ids.length, 3);
  assert.deepEqual(batch21Ids.sort(), ['cp_lucy', 'cp_talia', 'cp_v_female']);

  const heroIds = getBespokeHeroSpriteIds();
  assert.equal(getBespokeHeroSpriteCount(), heroIds.length);
  assert.equal(new Set(heroIds).size, heroIds.length, 'duplicate hero sprite IDs found');

  const universeHeroIds = new Set(
    Object.values(THEMED_UNIVERSES).flatMap((def) => def.heroes.map((h) => h.id)),
  );
  const missing = heroIds.filter((id) => !universeHeroIds.has(id));
  assert.deepEqual(missing, [], `hero sprite IDs missing from THEMED_UNIVERSES: ${missing.join(', ')}`);

  const bossIds = new Set(getBespokeSpriteIds());
  const overlap = heroIds.filter((id) => bossIds.has(id));
  assert.deepEqual(overlap, [], `hero sprite IDs collide with boss registry: ${overlap.join(', ')}`);
});

test('every Batch 21 hero sprite renders front/back and normal/shiny cleanly with zero NaN or save/restore leaks', () => {
  for (const heroId of getBespokeHeroSpriteIds()) {
    const frontNorm = createRecordingCtx();
    const backNorm = createRecordingCtx();
    const frontShiny = createRecordingCtx();
    const backShiny = createRecordingCtx();

    assert.equal(drawBespokeHeroSprite(frontNorm.ctx, { heroId, x: 180, y: 372, scale: 4, time: 0.4, isBack: false, shiny: false }), true);
    assert.equal(drawBespokeHeroSprite(backNorm.ctx, { heroId, x: 180, y: 372, scale: 4, time: 0.4, isBack: true, shiny: false }), true);
    assert.equal(drawBespokeHeroSprite(frontShiny.ctx, { heroId, x: 180, y: 372, scale: 4, time: 0.4, isBack: false, shiny: true }), true);
    assert.equal(drawBespokeHeroSprite(backShiny.ctx, { heroId, x: 180, y: 372, scale: 4, time: 0.4, isBack: true, shiny: true }), true);

    for (const [label, rec] of [
      ['frontNorm', frontNorm],
      ['backNorm', backNorm],
      ['frontShiny', frontShiny],
      ['backShiny', backShiny],
    ] as const) {
      assert.equal(rec.getDepth(), 0, `${heroId} (${label}) leaked save/restore depth: ${rec.getDepth()}`);
      assert.ok(rec.getMinDepth() >= 0, `${heroId} (${label}) over-restored below zero`);
      assert.deepEqual(rec.getNanCalls(), [], `${heroId} (${label}) emitted NaN canvas calls`);
    }

    assert.notEqual(frontNorm.signature(), backNorm.signature(), `${heroId} back view should differ from front view`);
    assert.notEqual(frontNorm.signature(), frontShiny.signature(), `${heroId} shiny variant should differ from normal`);
  }
});

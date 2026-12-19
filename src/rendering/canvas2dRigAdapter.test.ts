import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS_CATALOG } from '../game/bossCatalog';
import { createInitialRigState, updateRigAndDraw } from '../game/rig';
import {
  Canvas2DGraphicsAdapter,
  buildBossRigAppearance,
  buildPlayerRigAppearance,
  hexNumberToCss,
} from './canvas2dRigAdapter';

interface RecordedOp {
  op: string;
  args: unknown[];
}

function makeMockCtx() {
  const ops: RecordedOp[] = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    beginPath: () => ops.push({ op: 'beginPath', args: [] }),
    moveTo: (x: number, y: number) => ops.push({ op: 'moveTo', args: [x, y] }),
    lineTo: (x: number, y: number) => ops.push({ op: 'lineTo', args: [x, y] }),
    quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) =>
      ops.push({ op: 'quadraticCurveTo', args: [cpx, cpy, x, y] }),
    closePath: () => ops.push({ op: 'closePath', args: [] }),
    rect: (x: number, y: number, w: number, h: number) =>
      ops.push({ op: 'rect', args: [x, y, w, h] }),
    roundRect: (x: number, y: number, w: number, h: number, r: number) =>
      ops.push({ op: 'roundRect', args: [x, y, w, h, r] }),
    arc: (x: number, y: number, r: number, s: number, e: number, ac?: boolean) =>
      ops.push({ op: 'arc', args: [x, y, r, s, e, ac] }),
    ellipse: (x: number, y: number, rx: number, ry: number) =>
      ops.push({ op: 'ellipse', args: [x, y, rx, ry] }),
    fill: () => ops.push({ op: 'fill', args: [ctx.fillStyle, ctx.globalAlpha] }),
    stroke: () =>
      ops.push({
        op: 'stroke',
        args: [ctx.strokeStyle, ctx.lineWidth, ctx.lineCap, ctx.lineJoin, ctx.globalAlpha],
      }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops };
}

test('hexNumberToCss pads hex colors to 6 digits', () => {
  assert.equal(hexNumberToCss(0x00ff0a), '#00ff0a');
  assert.equal(hexNumberToCss(0x38bdf8), '#38bdf8');
  assert.equal(hexNumberToCss(0xffffff), '#ffffff');
});

test('Canvas2DGraphicsAdapter follows PixiJS v8 chained fill/stroke lifecycle', () => {
  const { ctx, ops } = makeMockCtx();
  const g = new Canvas2DGraphicsAdapter(ctx);

  // Chained fill + stroke share one path without beginPath in between
  g.circle(10, 20, 8).fill({ color: 0xff0000, alpha: 0.5 }).stroke({ width: 2, color: 0x000000 });
  const opsAfterFirst = ops.map((o) => o.op);
  assert.deepEqual(opsAfterFirst, ['moveTo', 'arc', 'fill', 'stroke']);

  // Next shape implicitly resets the path so it never bleeds into the previous shape
  g.rect(0, 0, 10, 10).fill({ color: 0x00ff00 });
  const opsAfterSecond = ops.map((o) => o.op);
  assert.deepEqual(opsAfterSecond, [
    'moveTo',
    'arc',
    'fill',
    'stroke',
    'beginPath',
    'rect',
    'fill',
  ]);
});

test('buildBossRigAppearance normalizes scale across South Park and Themed bosses', () => {
  const sp = BOSS_CATALOG.find((b) => Boolean(b.southParkSpec));
  assert.ok(sp, 'expected at least one South Park boss');
  const spApp = buildBossRigAppearance(sp, 2.0);
  const spEffective = spApp.scale * (sp.southParkSpec?.heightMult || 1);
  assert.ok(Math.abs(spEffective - 2.0) < 0.001);

  const themed = BOSS_CATALOG.find((b) => Boolean(b.universeSpec));
  assert.ok(themed, 'expected at least one themed universe boss');
  const themedApp = buildBossRigAppearance(themed, 2.0);
  const themedEffective = themedApp.scale * (themed.universeSpec?.scale || 1);
  assert.ok(Math.abs(themedEffective - 2.0) < 0.001);

  const ds = BOSS_CATALOG.find((b) => b.kind === 'dark_souls');
  assert.ok(ds, 'expected at least one Dark Souls boss');
  const dsApp = buildBossRigAppearance(ds, 1.5);
  assert.equal(dsApp.isDarkSouls, true);
  assert.equal(dsApp.scale, 1.5);
});

test('every boss in BOSS_CATALOG renders cleanly through updateRigAndDraw via adapter', () => {
  assert.ok(BOSS_CATALOG.length > 0, 'BOSS_CATALOG should not be empty');
  const { ctx } = makeMockCtx();
  const g = new Canvas2DGraphicsAdapter(ctx).asPixiGraphics();

  for (const entry of BOSS_CATALOG) {
    const app = buildBossRigAppearance(entry, 1.8);
    const rig = createInitialRigState(150, 320);
    assert.doesNotThrow(
      () => {
        updateRigAndDraw(
          g,
          g,
          rig,
          150,
          320,
          1,
          'idle',
          0.5,
          0,
          0,
          0.4,
          0.016,
          app,
          false,
          false,
          false,
        );
      },
      `failed to render boss ${entry.id} (${entry.name})`,
    );
  }

  // Also smoke-test the player striker rig used in Training Lab
  const pApp = buildPlayerRigAppearance(1.2);
  const pRig = createInitialRigState(200, 220);
  assert.doesNotThrow(() => {
    updateRigAndDraw(
      g,
      g,
      pRig,
      200,
      220,
      1,
      'heavy',
      0.4,
      0,
      0,
      0.6,
      0.016,
      pApp,
      false,
      false,
      false,
    );
  });
});

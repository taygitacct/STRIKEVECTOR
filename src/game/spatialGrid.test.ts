import assert from 'node:assert/strict';
import test from 'node:test';
import { SpatialHashGrid } from './spatialGrid';

test('SpatialHashGrid queries radius accurately across negative and positive cells', () => {
  const grid = new SpatialHashGrid<{ id: string; x: number; y: number }>(64);
  const items = [
    { id: 'near1', x: -10, y: 12 },
    { id: 'near2', x: 30, y: -20 },
    { id: 'edge', x: 100, y: 0 },
    { id: 'far', x: 900, y: -700 },
  ];
  grid.rebuild(items);

  const hits = grid.queryRadius(0, 0, 50).map((i) => i.id).sort();
  assert.deepEqual(hits, ['near1', 'near2']);
  assert.equal(grid.findNearest(95, 2, 40)?.id, 'edge');
  assert.equal(grid.findNearest(0, 0, 5), null);
});

test('SpatialHashGrid reuses buckets cleanly on rebuild with 1,200 entities', () => {
  const grid = new SpatialHashGrid<{ id: number; x: number; y: number }>(96);
  const batchA = Array.from({ length: 1200 }, (_, i) => ({
    id: i,
    x: ((i % 40) - 20) * 32,
    y: (Math.floor(i / 40) - 15) * 32,
  }));
  grid.rebuild(batchA);
  assert.ok(grid.getActiveBucketCount() > 10);

  const out: { id: number; x: number; y: number }[] = [];
  const near = grid.queryRadius(0, 0, 96, out);
  assert.ok(near.length > 0 && near.length < 100);

  grid.rebuild([{ id: 9999, x: 500, y: 500 }]);
  assert.equal(grid.queryRadius(0, 0, 96, out).length, 0);
  assert.equal(grid.getActiveBucketCount(), 1);
});

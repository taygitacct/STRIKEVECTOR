import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearSafeStorageCache,
  readCachedJson,
  removeCachedKey,
  writeCachedJson,
} from './safeStorage';

test('safeStorage caches reads, updates on write, and clears cleanly with mock localStorage', () => {
  const store = new Map<string, string>();
  const orig = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  });

  try {
    clearSafeStorageCache();
    assert.equal(readCachedJson('missing'), null);
    assert.equal(writeCachedJson('k1', { score: 42 }), true);

    const first = readCachedJson<{ score: number }>('k1');
    const second = readCachedJson<{ score: number }>('k1');
    assert.deepEqual(first, { score: 42 });
    assert.equal(first, second, 'identical raw JSON should return cached object reference');

    store.set('k1', JSON.stringify({ score: 99 }));
    assert.deepEqual(readCachedJson<{ score: number }>('k1'), { score: 99 });

    removeCachedKey('k1');
    assert.equal(readCachedJson('k1'), null);
  } finally {
    clearSafeStorageCache();
    if (orig) Object.defineProperty(globalThis, 'localStorage', orig);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

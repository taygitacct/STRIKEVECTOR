/**
 * Lightweight cached JSON localStorage wrapper.
 * Eliminates duplicate try/catch JSON parse boilerplate and avoids redundant
 * deserialization when the raw string value has not changed.
 */

const rawCache = new Map<string, string>();
const parsedCache = new Map<string, unknown>();

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof localStorage !== 'undefined') return localStorage;
    return null;
  } catch {
    return null;
  }
}

export function readCachedJson<T>(key: string): T | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      rawCache.delete(key);
      parsedCache.delete(key);
      return null;
    }
    if (rawCache.get(key) === raw && parsedCache.has(key)) {
      return parsedCache.get(key) as T;
    }
    const parsed = JSON.parse(raw) as T;
    rawCache.set(key, raw);
    parsedCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedJson(key: string, value: unknown): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const raw = JSON.stringify(value);
    storage.setItem(key, raw);
    rawCache.set(key, raw);
    parsedCache.set(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeCachedKey(key: string): void {
  const storage = getStorage();
  rawCache.delete(key);
  parsedCache.delete(key);
  try {
    storage?.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function clearSafeStorageCache(): void {
  rawCache.clear();
  parsedCache.clear();
}

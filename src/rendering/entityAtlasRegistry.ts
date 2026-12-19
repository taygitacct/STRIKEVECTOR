import {
  SyncedAnimatedSprite,
  normalizeEntityAssetPath,
  type SyncedAssetBundle,
} from './SyncedAnimatedSprite';
import {
  FLAGSHIP_ENTITY_ATLASES,
  getEntityAtlasSpec,
  matchFlagshipAtlasIdForBoss,
  summarizeFlagshipAtlases,
  type EntityAtlasCategory,
  type EntityAtlasSpec,
  type FlagshipAtlasSummary,
} from './entityAtlasManifest';

export {
  FLAGSHIP_ENTITY_ATLASES,
  getEntityAtlasSpec,
  matchFlagshipAtlasIdForBoss,
  summarizeFlagshipAtlases,
  type EntityAtlasCategory,
  type EntityAtlasSpec,
  type FlagshipAtlasSummary,
};

const bundleCache = new Map<string, SyncedAssetBundle | null>();
const inflightLoads = new Map<string, Promise<SyncedAssetBundle | null>>();

/**
 * Non-blocking cached loader for optional Tier 3/4 exported bundles.
 * Silently caches `null` when an atlas is not yet present on disk so the game
 * stays on Tier 1/2 procedural 2.5D vector rigs with zero console spam or stalls.
 */
export async function tryLoadEntityAtlas(id: string): Promise<SyncedAssetBundle | null> {
  const spec = getEntityAtlasSpec(id);
  if (!spec) return null;

  if (bundleCache.has(spec.id)) {
    return bundleCache.get(spec.id) ?? null;
  }

  const pending = inflightLoads.get(spec.id);
  if (pending) return pending;

  const normalized = normalizeEntityAssetPath(spec.assetPath);
  const promise = (async () => {
    try {
      // Lightweight HEAD probe avoids throwing PixiJS asset-loader warnings when files are absent
      const probe = await fetch(`${normalized}/diffuse.json`, { method: 'HEAD' });
      if (!probe.ok) {
        bundleCache.set(spec.id, null);
        return null;
      }
      const bundle = await SyncedAnimatedSprite.loadBundle(normalized, spec.id);
      bundleCache.set(spec.id, bundle);
      return bundle;
    } catch {
      bundleCache.set(spec.id, null);
      return null;
    } finally {
      inflightLoads.delete(spec.id);
    }
  })();

  inflightLoads.set(spec.id, promise);
  return promise;
}

export function getCachedEntityAtlas(id: string): SyncedAssetBundle | null {
  return bundleCache.get(id.trim().toLowerCase()) ?? null;
}

export function clearEntityAtlasCache(): void {
  bundleCache.clear();
  inflightLoads.clear();
}

export function getFlagshipAtlasSummary(): FlagshipAtlasSummary {
  const loadedState = new Map<string, boolean>();
  for (const [id, bundle] of bundleCache.entries()) {
    loadedState.set(id, Boolean(bundle));
  }
  return summarizeFlagshipAtlases(FLAGSHIP_ENTITY_ATLASES, loadedState);
}

export async function preloadFlagshipAtlasBatch(ids?: readonly string[]): Promise<number> {
  const targets = ids
    ? ids.map((id) => getEntityAtlasSpec(id)?.id).filter((x): x is string => Boolean(x))
    : FLAGSHIP_ENTITY_ATLASES.map((s) => s.id);
  const results = await Promise.all(targets.map((id) => tryLoadEntityAtlas(id)));
  return results.filter(Boolean).length;
}

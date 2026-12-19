import {
  SyncedAnimatedSprite,
  normalizeEntityAssetPath,
  type SyncedAssetBundle,
} from './SyncedAnimatedSprite';

export type EntityAtlasCategory = 'hero' | 'boss' | 'prop';

export interface EntityAtlasSpec {
  id: string;
  label: string;
  category: EntityAtlasCategory;
  /** Relative path under public/ so Vite/itch/Electron (`base=./`) resolve cleanly. */
  assetPath: string;
  /** Recommended export settings for tools/render_spritesheet_passes.py. */
  frameSize: number;
  directions: 1 | 2 | 4 | 8;
  defaultAnimation: string;
  /** Fallback to procedural 2.5D vector rigs when atlas files are not yet exported. */
  fallbackTier: 'vector25d';
}

/**
 * Selective Tier 3/4 Multi-Atlas Pilot Manifest.
 *
 * Non-flagship roster entries (all 323+ bosses/minions) remain on fast Tier 1/2
 * procedural 2.5D vector rigs so static web/itch/desktop builds stay lean.
 * Drop exported Blender bundles (`diffuse/normal/emissive .png + .json`) into
 * `public/assets/entities/<id>/` to upgrade any entry automatically at runtime.
 */
export const FLAGSHIP_ENTITY_ATLASES: readonly EntityAtlasSpec[] = [
  {
    id: 'player_hero',
    label: 'Core Striker Hero',
    category: 'hero',
    assetPath: './assets/entities/player_hero',
    frameSize: 256,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'ironmouse',
    label: 'Ironmouse',
    category: 'boss',
    assetPath: './assets/entities/ironmouse',
    frameSize: 256,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'vaelor',
    label: 'Vaelor',
    category: 'boss',
    assetPath: './assets/entities/vaelor',
    frameSize: 256,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'trogdor',
    label: 'Trogdor',
    category: 'boss',
    assetPath: './assets/entities/trogdor',
    frameSize: 320,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'adam_smasher',
    label: 'Adam Smasher',
    category: 'boss',
    assetPath: './assets/entities/adam_smasher',
    frameSize: 320,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'sukuna',
    label: 'Sukuna',
    category: 'boss',
    assetPath: './assets/entities/sukuna',
    frameSize: 256,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'cyberdemon',
    label: 'Cyberdemon',
    category: 'boss',
    assetPath: './assets/entities/cyberdemon',
    frameSize: 320,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'arena_brazier_kit',
    label: 'Arena Brazier & Lantern Kit',
    category: 'prop',
    assetPath: './assets/entities/arena_brazier_kit',
    frameSize: 128,
    directions: 1,
    defaultAnimation: 'default',
    fallbackTier: 'vector25d',
  },
  {
    id: 'arena_pillar_kit',
    label: 'Arena Pillar & Arch Kit',
    category: 'prop',
    assetPath: './assets/entities/arena_pillar_kit',
    frameSize: 256,
    directions: 1,
    defaultAnimation: 'default',
    fallbackTier: 'vector25d',
  },
] as const;

const bundleCache = new Map<string, SyncedAssetBundle | null>();
const inflightLoads = new Map<string, Promise<SyncedAssetBundle | null>>();

export function getEntityAtlasSpec(id: string): EntityAtlasSpec | undefined {
  const key = id.trim().toLowerCase();
  return FLAGSHIP_ENTITY_ATLASES.find((spec) => spec.id === key);
}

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

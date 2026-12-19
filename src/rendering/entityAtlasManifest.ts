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

export interface FlagshipAtlasSummary {
  total: number;
  bosses: number;
  heroes: number;
  props: number;
  cachedLoaded: number;
  cachedFallback: number;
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
    id: 'shoe0nhead',
    label: 'Shoe0nHead',
    category: 'boss',
    assetPath: './assets/entities/shoe0nhead',
    frameSize: 256,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'artorias',
    label: 'Artorias',
    category: 'boss',
    assetPath: './assets/entities/artorias',
    frameSize: 320,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'bowser',
    label: 'Bowser',
    category: 'boss',
    assetPath: './assets/entities/bowser',
    frameSize: 320,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'malakor_soul_of_cinder',
    label: 'Malakor, Soul of Cinder',
    category: 'boss',
    assetPath: './assets/entities/malakor_soul_of_cinder',
    frameSize: 320,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'master_hand',
    label: 'Master Hand',
    category: 'boss',
    assetPath: './assets/entities/master_hand',
    frameSize: 384,
    directions: 2,
    defaultAnimation: 'idle_dir0',
    fallbackTier: 'vector25d',
  },
  {
    id: 'chaos_zero',
    label: 'Chaos Zero',
    category: 'boss',
    assetPath: './assets/entities/chaos_zero',
    frameSize: 384,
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

export function getEntityAtlasSpec(id: string): EntityAtlasSpec | undefined {
  const key = id.trim().toLowerCase();
  return FLAGSHIP_ENTITY_ATLASES.find((spec) => spec.id === key);
}

export function matchFlagshipAtlasIdForBoss(bossId: string, bossName: string): string | null {
  const slug = bossId.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const nameSlug = bossName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
  for (const spec of FLAGSHIP_ENTITY_ATLASES) {
    if (spec.category !== 'boss') continue;
    if (slug === spec.id || slug.includes(spec.id) || nameSlug.includes(spec.id)) {
      return spec.id;
    }
    if (spec.id === 'malakor_soul_of_cinder' && (slug.includes('soul_of_cinder') || nameSlug.includes('soul_of_cinder'))) {
      return spec.id;
    }
  }
  return null;
}

export function summarizeFlagshipAtlases(
  specs: readonly EntityAtlasSpec[] = FLAGSHIP_ENTITY_ATLASES,
  loadedState?: ReadonlyMap<string, boolean>,
): FlagshipAtlasSummary {
  let bosses = 0;
  let heroes = 0;
  let props = 0;
  let cachedLoaded = 0;
  let cachedFallback = 0;
  for (const spec of specs) {
    if (spec.category === 'boss') bosses++;
    else if (spec.category === 'hero') heroes++;
    else props++;
    if (loadedState?.has(spec.id)) {
      if (loadedState.get(spec.id)) cachedLoaded++;
      else cachedFallback++;
    }
  }
  return {
    total: specs.length,
    bosses,
    heroes,
    props,
    cachedLoaded,
    cachedFallback,
  };
}

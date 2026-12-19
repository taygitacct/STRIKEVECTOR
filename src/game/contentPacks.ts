export interface PackBossSpec {
  id: string;
  name: string;
  title: string;
  accentHex: string;
  primaryColor: number;
  glowColor: number;
  catchphrase: string;
  taunt: string;
  musicBpm: number;
  vectormonElement: 'Blaze' | 'Volt' | 'Frost' | 'Shadow' | 'Steel' | 'Prism';
}

export interface ContentPackMetadata {
  id: string;
  name: string;
  version: string;
  author: string;
  universeTag: string;
  accentHex: string;
  weatherPreset: 'none' | 'rain' | 'ash' | 'snow' | 'embers';
}

export interface ContentPackSpec {
  meta: ContentPackMetadata;
  bosses: PackBossSpec[];
}

export interface PackValidationResult {
  valid: boolean;
  errors: string[];
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function validateContentPack(pack: ContentPackSpec): PackValidationResult {
  const errors: string[] = [];
  if (!pack.meta.id.trim() || !/^[a-z0-9_]+$/.test(pack.meta.id)) {
    errors.push(`Invalid pack id "${pack.meta.id}" (use lowercase letters, digits, underscores).`);
  }
  if (!pack.meta.name.trim()) {
    errors.push('Pack name must not be empty.');
  }
  if (!HEX_RE.test(pack.meta.accentHex)) {
    errors.push(`Invalid pack accentHex "${pack.meta.accentHex}".`);
  }
  if (!Array.isArray(pack.bosses) || pack.bosses.length === 0) {
    errors.push('Pack must define at least one boss.');
  }

  const seenBossIds = new Set<string>();
  for (const boss of pack.bosses) {
    if (!boss.id.trim() || !/^[a-z0-9_]+$/.test(boss.id)) {
      errors.push(`Invalid boss id "${boss.id}".`);
    } else if (seenBossIds.has(boss.id)) {
      errors.push(`Duplicate boss id "${boss.id}" inside pack "${pack.meta.id}".`);
    }
    seenBossIds.add(boss.id);

    if (!boss.name.trim()) errors.push(`Boss "${boss.id}" missing name.`);
    if (!boss.catchphrase.trim()) errors.push(`Boss "${boss.id}" missing catchphrase.`);
    if (!HEX_RE.test(boss.accentHex)) {
      errors.push(`Boss "${boss.id}" has invalid accentHex "${boss.accentHex}".`);
    }
    if (!Number.isFinite(boss.musicBpm) || boss.musicBpm < 50 || boss.musicBpm > 260) {
      errors.push(`Boss "${boss.id}" musicBpm ${boss.musicBpm} out of range (50..260).`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Reference plug-in pack blueprint demonstrating how future creator or fandom
 * expansions bundle metadata, bosses, catchphrases, BPM, weather, and element
 * affinity inside a single self-contained module.
 */
export const NEON_RONIN_BLUEPRINT_PACK: ContentPackSpec = {
  meta: {
    id: 'neon_ronin_blueprint',
    name: 'Neon Ronin Blueprint',
    version: '1.0.0',
    author: 'STRIKEVECTOR Core',
    universeTag: 'Cyber Shrine',
    accentHex: '#38bdf8',
    weatherPreset: 'rain',
  },
  bosses: [
    {
      id: 'kuro_shogun',
      name: 'Kuro Shogun',
      title: 'Shrine Blade of Sector 9',
      accentHex: '#38bdf8',
      primaryColor: 0x0f172a,
      glowColor: 0x38bdf8,
      catchphrase: 'Rain sharpens every edge.',
      taunt: 'Draw your vector.',
      musicBpm: 148,
      vectormonElement: 'Steel',
    },
    {
      id: 'ember_miko',
      name: 'Ember Miko',
      title: 'Lantern Keeper',
      accentHex: '#fb923c',
      primaryColor: 0x431407,
      glowColor: 0xfb923c,
      catchphrase: 'Cinders remember the oath.',
      taunt: 'Step into the ring.',
      musicBpm: 132,
      vectormonElement: 'Blaze',
    },
  ],
};

const packRegistry = new Map<string, ContentPackSpec>([
  [NEON_RONIN_BLUEPRINT_PACK.meta.id, NEON_RONIN_BLUEPRINT_PACK],
]);

export function registerContentPack(pack: ContentPackSpec): PackValidationResult {
  const result = validateContentPack(pack);
  if (!result.valid) return result;
  packRegistry.set(pack.meta.id, pack);
  return result;
}

export function getRegisteredContentPacks(): ContentPackSpec[] {
  return Array.from(packRegistry.values());
}

export function getContentPackById(id: string): ContentPackSpec | undefined {
  return packRegistry.get(id);
}

export function resolveContentPackBossIds(packId: string): string[] {
  const pack = packRegistry.get(packId);
  return pack ? pack.bosses.map((b) => b.id) : [];
}

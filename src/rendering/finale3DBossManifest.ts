export type Finale3DBossId = 'master_hand' | 'chaos_zero' | 'malakor_soul_of_cinder';

export const FINALE_3D_STANDARD_CLIPS = [
  'idle',
  'windup',
  'attack',
  'slam',
  'hitstun',
  'stagger',
] as const;

export type Finale3DClipName = (typeof FINALE_3D_STANDARD_CLIPS)[number];

/** Shared technical limits enforced by both docs/GLB-3D-MODEL-SPEC.md and scripts/check-3d-models.mjs. */
export const FINALE_3D_GLB_LIMITS = {
  maxFileSizeBytes: 3_500_000,
  targetTriangles: 12_000,
  maxTriangles: 28_000,
  maxDrawCalls: 12,
  maxMaterials: 8,
  maxTextureDimension: 1024,
  maxBones: 64,
  /** glTF 2.0 binary magic (`glTF` in little-endian). */
  gltfMagicHex: 0x46546c67,
  supportedVersion: 2,
} as const;

export interface Finale3DBossSpec {
  id: Finale3DBossId;
  label: string;
  /** Exact catalog/universe boss IDs that trigger this 3D showcase. */
  matchBossIds: readonly string[];
  /** Case-insensitive normalized name tokens for fallback matching. */
  matchNameTokens: readonly string[];
  /** Relative path under public/ so Vite, itch.io, and Electron (`base=./`) resolve cleanly. */
  modelPath: string;
  /** Target rendered height in world units before entity `scale` multiplier. */
  baseWorldHeight: number;
  /** Slight vertical lift so hovering bosses sit at the right visual center vs 2D hitbox. */
  yOffsetUnits: number;
  /** Primary & rim lighting accents used by both procedural rigs and `.glb` models. */
  keyColorHex: number;
  rimColorHex: number;
  emissiveHex: number;
  /** Suggested animation clip names (optional clips fall back gracefully to procedural motion). */
  requiredClips: readonly Finale3DClipName[];
  /** Recommended node names if authors want procedural secondary effects anchored. */
  anchorNodes: readonly string[];
  /** Per-boss triangle & file-size budgets. */
  maxTriangles: number;
  maxFileSizeBytes: number;
}

export const FINALE_3D_BOSS_SPECS: Readonly<Record<Finale3DBossId, Finale3DBossSpec>> = {
  master_hand: {
    id: 'master_hand',
    label: 'Master Hand',
    matchBossIds: ['nin_boss_master_hand', 'master_hand'],
    matchNameTokens: ['master_hand'],
    modelPath: './assets/models/master_hand.glb',
    baseWorldHeight: 112,
    yOffsetUnits: 26,
    keyColorHex: 0xf8fafc,
    rimColorHex: 0xc084fc,
    emissiveHex: 0xa855f7,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['PalmRoot', 'WristCuff', 'IndexTip', 'SigilRing'],
    maxTriangles: 18_000,
    maxFileSizeBytes: 2_500_000,
  },
  chaos_zero: {
    id: 'chaos_zero',
    label: 'Chaos Zero',
    matchBossIds: ['sg_boss_chaos_zero', 'chaos_zero'],
    matchNameTokens: ['chaos_zero'],
    modelPath: './assets/models/chaos_zero.glb',
    baseWorldHeight: 108,
    yOffsetUnits: 4,
    keyColorHex: 0xbae6fd,
    rimColorHex: 0x22d3ee,
    emissiveHex: 0x06b6d4,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['CoreBrain', 'TorsoGel', 'CrownCrest', 'AuraRing'],
    maxTriangles: 22_000,
    maxFileSizeBytes: 3_000_000,
  },
  malakor_soul_of_cinder: {
    id: 'malakor_soul_of_cinder',
    label: 'Malakor, Soul of Cinder',
    matchBossIds: ['ds_malakor', 'malakor_soul_of_cinder'],
    matchNameTokens: ['soul_of_cinder', 'malakor'],
    modelPath: './assets/models/malakor_soul_of_cinder.glb',
    baseWorldHeight: 116,
    yOffsetUnits: 0,
    keyColorHex: 0xfde68a,
    rimColorHex: 0xf97316,
    emissiveHex: 0xef4444,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['HelmCrown', 'ChestCore', 'CoiledSword', 'CapeRoot'],
    maxTriangles: 28_000,
    maxFileSizeBytes: 3_500_000,
  },
};

export const FINALE_3D_BOSS_LIST: readonly Finale3DBossSpec[] = Object.values(FINALE_3D_BOSS_SPECS);

function normalizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function matchFinale3DBossId(
  bossId: string | null | undefined,
  bossName: string | null | undefined,
): Finale3DBossId | null {
  const idSlug = bossId ? normalizeSlug(bossId) : '';
  const nameSlug = bossName ? normalizeSlug(bossName) : '';
  if (!idSlug && !nameSlug) return null;

  for (const spec of FINALE_3D_BOSS_LIST) {
    if (idSlug && spec.matchBossIds.some((candidate) => idSlug === candidate)) {
      return spec.id;
    }
    if (
      spec.matchNameTokens.some(
        (token) =>
          (idSlug && idSlug.includes(token)) || (nameSlug && nameSlug.includes(token)),
      )
    ) {
      return spec.id;
    }
  }
  return null;
}

export function getFinale3DBossSpec(id: Finale3DBossId): Finale3DBossSpec {
  return FINALE_3D_BOSS_SPECS[id];
}

export interface Finale3DEligibilityInput {
  bossId?: string | null;
  bossName?: string | null;
  isSouthPark: boolean;
  reducedFlashing: boolean;
  enabled?: boolean;
}

/**
 * Pure gating rule for the optional 3D finale boss overlay.
 * Keeps South Park matte paper aesthetics and Reduced Flashing accessibility
 * strictly on 2D procedural rigs.
 */
export function resolveActiveFinale3DBoss(
  input: Finale3DEligibilityInput,
): Finale3DBossId | null {
  if (input.enabled === false) return null;
  if (input.isSouthPark || input.reducedFlashing) return null;
  return matchFinale3DBossId(input.bossId, input.bossName);
}

/** Maps authoritative 2D FighterAction names onto standardized `.glb` clip names. */
export function mapActionToFinaleClip(
  action: string,
  opts: { isWindingUp?: boolean; isStaggered?: boolean; isHitstun?: boolean } = {},
): Finale3DClipName {
  if (opts.isStaggered) return 'stagger';
  if (opts.isHitstun || action === 'hitstun') return 'hitstun';
  if (opts.isWindingUp) return 'windup';
  if (action === 'slam' || action === 'bossSlam' || action === 'ground_pound') return 'slam';
  if (
    action === 'attack' ||
    action === 'attack1' ||
    action === 'attack2' ||
    action === 'heavy' ||
    action === 'slash' ||
    action === 'shoot' ||
    action === 'bossCombo' ||
    action === 'powerup'
  ) {
    return 'attack';
  }
  return 'idle';
}

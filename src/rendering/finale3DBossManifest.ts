export type Finale3DBossId =
  | 'master_hand'
  | 'chaos_zero'
  | 'malakor_soul_of_cinder'
  | 'ds_artorias'
  | 'bowser'
  | 'cyberdemon'
  | 'adam_smasher'
  | 'jjk_boss_sukuna'
  | 'hk_boss_hollow_knight'
  | 'sg_boss_metal_sonic'
  | 'db_boss_frieza'
  | 'sg_boss_eggman'
  | 'hd_boss_hades'
  | 'kny_boss_muzan'
  | 'jjk_boss_mahoraga'
  | 'bl_boss_ulquiorra'
  | 'jojo_boss_dio'
  | 'asmongold'
  | 'filian';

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
  ds_artorias: {
    id: 'ds_artorias',
    label: 'Knight Artorias',
    matchBossIds: ['ds_artorias', 'artorias'],
    matchNameTokens: ['artorias', 'abysswalker'],
    modelPath: './assets/models/ds_artorias.glb',
    baseWorldHeight: 114,
    yOffsetUnits: 0,
    keyColorHex: 0xbfdbfe,
    rimColorHex: 0x8b5cf6,
    emissiveHex: 0x6d28d9,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['HelmPlume', 'ChestCuirass', 'AbyssGreatsword', 'CapeRoot'],
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
  },
  bowser: {
    id: 'bowser',
    label: 'Bowser, King of the Koopas',
    matchBossIds: ['nin_boss_bowser', 'bowser'],
    matchNameTokens: ['bowser', 'king_koopa'],
    modelPath: './assets/models/bowser.glb',
    baseWorldHeight: 118,
    yOffsetUnits: 0,
    keyColorHex: 0xfef3c7,
    rimColorHex: 0xf97316,
    emissiveHex: 0xea580c,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['ShellRoot', 'HeadJaw', 'FlameCore', 'SpikedCollar'],
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
  },
  cyberdemon: {
    id: 'cyberdemon',
    label: 'Cyberdemon',
    matchBossIds: ['dm_boss_cyberdemon', 'cyberdemon'],
    matchNameTokens: ['cyberdemon'],
    modelPath: './assets/models/cyberdemon.glb',
    baseWorldHeight: 122,
    yOffsetUnits: 0,
    keyColorHex: 0xfecaca,
    rimColorHex: 0xef4444,
    emissiveHex: 0xf97316,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['HornCrown', 'ChestReactor', 'RocketCannon', 'CyberLeg'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  adam_smasher: {
    id: 'adam_smasher',
    label: 'Adam Smasher',
    matchBossIds: ['cp_boss_smasher', 'adam_smasher'],
    matchNameTokens: ['adam_smasher', 'smasher'],
    modelPath: './assets/models/adam_smasher.glb',
    baseWorldHeight: 116,
    yOffsetUnits: 0,
    keyColorHex: 0xe2e8f0,
    rimColorHex: 0xf43f5e,
    emissiveHex: 0xef4444,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['OpticHead', 'BallisticTorso', 'MissilePod', 'AutocannonArm'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  jjk_boss_sukuna: {
    id: 'jjk_boss_sukuna',
    label: 'Ryomen Sukuna',
    matchBossIds: ['jjk_boss_sukuna', 'sukuna'],
    matchNameTokens: ['sukuna', 'king_of_curses'],
    modelPath: './assets/models/jjk_boss_sukuna.glb',
    baseWorldHeight: 118,
    yOffsetUnits: 0,
    keyColorHex: 0xfecaca,
    rimColorHex: 0xef4444,
    emissiveHex: 0xdc2626,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['CursedTorso', 'HeadMask', 'ShrineRing', 'CleaveArc'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  hk_boss_hollow_knight: {
    id: 'hk_boss_hollow_knight',
    label: 'The Hollow Knight',
    matchBossIds: ['hk_boss_hollow_knight', 'hollow_knight'],
    matchNameTokens: ['hollow_knight'],
    modelPath: './assets/models/hk_boss_hollow_knight.glb',
    baseWorldHeight: 120,
    yOffsetUnits: 0,
    keyColorHex: 0xe2e8f0,
    rimColorHex: 0xf97316,
    emissiveHex: 0xea580c,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['CloakShell', 'VesselMask', 'InfectionCore', 'NailBlade'],
    maxTriangles: 22_000,
    maxFileSizeBytes: 2_800_000,
  },
  sg_boss_metal_sonic: {
    id: 'sg_boss_metal_sonic',
    label: 'Metal Sonic',
    matchBossIds: ['sg_boss_metal_sonic', 'metal_sonic'],
    matchNameTokens: ['metal_sonic'],
    modelPath: './assets/models/sg_boss_metal_sonic.glb',
    baseWorldHeight: 108,
    yOffsetUnits: 12,
    keyColorHex: 0xbfdbfe,
    rimColorHex: 0x38bdf8,
    emissiveHex: 0xf59e0b,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['JetCore', 'OpticVisor', 'OverdriveThruster'],
    maxTriangles: 22_000,
    maxFileSizeBytes: 2_800_000,
  },
  db_boss_frieza: {
    id: 'db_boss_frieza',
    label: 'Frieza (100% Final Form)',
    matchBossIds: ['db_boss_frieza', 'frieza'],
    matchNameTokens: ['frieza'],
    modelPath: './assets/models/db_boss_frieza.glb',
    baseWorldHeight: 112,
    yOffsetUnits: 10,
    keyColorHex: 0xf8fafc,
    rimColorHex: 0xd946ef,
    emissiveHex: 0xc026d3,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['BioArmorTorso', 'CranialDome', 'DeathBallOrb', 'TailRoot'],
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
  },
  sg_boss_eggman: {
    id: 'sg_boss_eggman',
    label: 'Dr. Ivo Eggman',
    matchBossIds: ['sg_boss_eggman', 'eggman'],
    matchNameTokens: ['eggman', 'robotnik'],
    modelPath: './assets/models/sg_boss_eggman.glb',
    baseWorldHeight: 116,
    yOffsetUnits: 14,
    keyColorHex: 0xfecaca,
    rimColorHex: 0xfacc15,
    emissiveHex: 0xf59e0b,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['EggMobileHull', 'EggmanPilot', 'LeftCannon', 'RightCannon'],
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
  },
  hd_boss_hades: {
    id: 'hd_boss_hades',
    label: 'Lord Hades',
    matchBossIds: ['hd_boss_hades', 'hades'],
    matchNameTokens: ['lord_hades', 'hades'],
    modelPath: './assets/models/hd_boss_hades.glb',
    baseWorldHeight: 122,
    yOffsetUnits: 0,
    keyColorHex: 0xfde68a,
    rimColorHex: 0xef4444,
    emissiveHex: 0xdc2626,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['SovereignTorso', 'LaurelCrown', 'BidentSpear'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  kny_boss_muzan: {
    id: 'kny_boss_muzan',
    label: 'Muzan Kibutsuji',
    matchBossIds: ['kny_boss_muzan', 'muzan'],
    matchNameTokens: ['muzan', 'kibutsuji'],
    modelPath: './assets/models/kny_boss_muzan.glb',
    baseWorldHeight: 116,
    yOffsetUnits: 0,
    keyColorHex: 0xfecaca,
    rimColorHex: 0xef4444,
    emissiveHex: 0xb91c1c,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['BloodTorso', 'PaleCrown', 'WhipCluster'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  jjk_boss_mahoraga: {
    id: 'jjk_boss_mahoraga',
    label: 'Mahoraga (Eight-Handled)',
    matchBossIds: ['jjk_boss_mahoraga', 'mahoraga'],
    matchNameTokens: ['mahoraga'],
    modelPath: './assets/models/jjk_boss_mahoraga.glb',
    baseWorldHeight: 124,
    yOffsetUnits: 0,
    keyColorHex: 0xf8fafc,
    rimColorHex: 0xfacc15,
    emissiveHex: 0xeab308,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['MahoragaTorso', 'DharmaWheel', 'SwordOfExtermination'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  bl_boss_ulquiorra: {
    id: 'bl_boss_ulquiorra',
    label: 'Ulquiorra Cifer (Segunda Etapa)',
    matchBossIds: ['bl_boss_ulquiorra', 'ulquiorra'],
    matchNameTokens: ['ulquiorra'],
    modelPath: './assets/models/bl_boss_ulquiorra.glb',
    baseWorldHeight: 120,
    yOffsetUnits: 12,
    keyColorHex: 0xe2e8f0,
    rimColorHex: 0x22c55e,
    emissiveHex: 0x10b981,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['UlquiorraTorso', 'LanzaDelRelampago', 'UlquiorraFloatPivot'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  jojo_boss_dio: {
    id: 'jojo_boss_dio',
    label: 'DIO (The World)',
    matchBossIds: ['jojo_boss_dio'],
    matchNameTokens: ['dio_the_world', 'za_warudo'],
    modelPath: './assets/models/jojo_boss_dio.glb',
    baseWorldHeight: 120,
    yOffsetUnits: 0,
    keyColorHex: 0xfef08a,
    rimColorHex: 0x10b981,
    emissiveHex: 0xeab308,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['DioForeground', 'TheWorldStand', 'TimeStopClockHalo'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  asmongold: {
    id: 'asmongold',
    label: 'Asmongold (One True Roach King)',
    matchBossIds: ['asmongold'],
    matchNameTokens: ['asmongold'],
    modelPath: './assets/models/asmongold.glb',
    baseWorldHeight: 118,
    yOffsetUnits: 0,
    keyColorHex: 0xfef3c7,
    rimColorHex: 0xf59e0b,
    emissiveHex: 0xd97706,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['AsmonTorso', 'AsmonHead', 'OTKCrown', 'AsmonGreatsword', 'DrPepperCan'],
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
  },
  filian: {
    id: 'filian',
    label: 'Filian (Backflip Chaos Imp)',
    matchBossIds: ['filian'],
    matchNameTokens: ['filian'],
    modelPath: './assets/models/filian.glb',
    baseWorldHeight: 108,
    yOffsetUnits: 0,
    keyColorHex: 0xf5f3ff,
    rimColorHex: 0xc084fc,
    emissiveHex: 0xa855f7,
    requiredClips: ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'],
    anchorNodes: ['FilianFlipRoot', 'FilianTorso', 'FilianHead', 'FilianTail', 'FruitSnackPouch'],
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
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

/** Maps authoritative 2D FighterAction names (plus legacy aliases) onto standardized `.glb` clip names. */
export function mapActionToFinaleClip(
  action: string,
  opts: { isWindingUp?: boolean; isStaggered?: boolean; isHitstun?: boolean } = {},
): Finale3DClipName {
  if (opts.isStaggered || action === 'staggered') return 'stagger';
  if (opts.isHitstun || action === 'hitstun') return 'hitstun';
  if (opts.isWindingUp || action === 'windup') return 'windup';
  if (action === 'airSlam' || action === 'slam' || action === 'bossSlam' || action === 'ground_pound') {
    return 'slam';
  }
  if (
    action === 'light1' ||
    action === 'light2' ||
    action === 'light3' ||
    action === 'heavy' ||
    action === 'special' ||
    action === 'riposte' ||
    action === 'powerup' ||
    action === 'attack' ||
    action === 'attack1' ||
    action === 'attack2' ||
    action === 'slash' ||
    action === 'shoot' ||
    action === 'bossCombo'
  ) {
    return 'attack';
  }
  return 'idle';
}

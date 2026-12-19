/**
 * Pure domain logic for Dark Souls Mode (Section 1.5):
 * - Interconnected Bonfire Checkpoints & Fog-Gate chapter links
 * - Recoverable "Vector Souls" Bloodstain persistence
 * - Boss Poise Break & Parry/Riposte damage multipliers
 * - Golden Co-op Phantom Summon profiles for boss encounters
 */

export const DS_BLOODSTAIN_STORAGE_KEY = 'strikevector_ds_bloodstain_v1';
export const DS_BONFIRES_STORAGE_KEY = 'strikevector_ds_bonfires_v1';

export const PARRY_RIPOSTE_WINDOW_SEC = 2.6;
export const RIPOSTE_DAMAGE_MULT = 2.6;
export const BOSS_POISE_STAGGER_SEC = 2.8;
export const PHANTOM_MAX_HP_RATIO = 0.9;
export const PHANTOM_DAMAGE_RATIO = 0.65;

export interface VectorSoulsBloodstain {
  floor: number;
  x: number;
  y: number;
  souls: number;
  chapterTitle: string;
  createdAt: number;
}

export type ChapterNodeKind = 'bonfire' | 'combat' | 'fog_gate';

export interface ChapterMapNode {
  floor: number;
  chapterIndex: number;
  kind: ChapterNodeKind;
  lit: boolean;
  current: boolean;
  cleared: boolean;
  hasBloodstain: boolean;
}

export interface PoiseHitResult {
  poiseCurrent: number;
  poiseMax: number;
  staggered: boolean;
  riposteReady: boolean;
}

export interface GoldenPhantomSpec {
  name: string;
  title: string;
  accentHex: number;
  hpRatio: number;
  damageRatio: number;
  estusCharges: number;
  summonLine: string;
  farewellLine: string;
}

export interface DarkSoulsHudMeta {
  floor: number;
  chapterIndex: number;
  chapterTitle: string;
  bonfireFloor: number;
  isBonfireFloor: boolean;
  isFogGateFloor: boolean;
  bonfireLitCount: number;
  vectorSouls: number;
  bloodstainFloor: number | null;
  bloodstainSouls: number;
  bloodstainHere: boolean;
  phantomAvailable: boolean;
  phantomActive: boolean;
  phantomName: string | null;
  phantomHpPct: number;
  bossPoisePct: number | null;
  bossPoiseBroken: boolean;
  riposteReady: boolean;
  nodes: ChapterMapNode[];
}

/** Floor index (1..30) -> 0-based chapter index (0..9). */
export function getChapterIndexForFloor(floor: number): number {
  const safe = Math.max(1, Math.min(30, Math.floor(floor)));
  return Math.floor((safe - 1) / 3);
}

/** Every chapter's opening floor (1, 4, 7, ..., 28) holds a linkable Bonfire. */
export function isBonfireFloor(floor: number): boolean {
  const safe = Math.max(1, Math.floor(floor));
  return (safe - 1) % 3 === 0;
}

/** Every chapter's final floor (3, 6, 9, ..., 30) is a Boss Fog Gate. */
export function isFogGateFloor(floor: number): boolean {
  const safe = Math.max(1, Math.floor(floor));
  return safe % 3 === 0;
}

/** Nearest chapter Bonfire checkpoint at or before the given floor. */
export function getBonfireCheckpointFloor(floor: number): number {
  const safe = Math.max(1, Math.min(30, Math.floor(floor)));
  return Math.floor((safe - 1) / 3) * 3 + 1;
}

/** Build the 3-node chapter trail plus previous/next chapter link indicators. */
export function buildChapterMapNodes(
  currentFloor: number,
  litBonfireFloors: readonly number[],
  bloodstainFloor: number | null = null,
): ChapterMapNode[] {
  const safeFloor = Math.max(1, Math.min(30, Math.floor(currentFloor)));
  const chapterIndex = getChapterIndexForFloor(safeFloor);
  const startFloor = chapterIndex * 3 + 1;
  const litSet = new Set(litBonfireFloors);
  const nodes: ChapterMapNode[] = [];

  for (let offset = 0; offset < 3; offset += 1) {
    const floor = startFloor + offset;
    const kind: ChapterNodeKind =
      offset === 0 ? 'bonfire' : offset === 2 ? 'fog_gate' : 'combat';
    nodes.push({
      floor,
      chapterIndex,
      kind,
      lit: kind === 'bonfire' ? litSet.has(floor) || floor <= safeFloor : floor < safeFloor,
      current: floor === safeFloor,
      cleared: floor < safeFloor,
      hasBloodstain: bloodstainFloor === floor,
    });
  }
  return nodes;
}

/** Compute poise threshold for enemies/bosses in Dark Souls mode. */
export function computeBossPoiseMax(isMajorBoss: boolean, chapterIndex: number): number {
  const ch = Math.max(0, Math.floor(chapterIndex));
  if (isMajorBoss) {
    return 110 + ch * 18;
  }
  return 55 + ch * 9;
}

/** Compute poise damage dealt by an attack move. */
export function computePoiseDamage(opts: {
  rawDamage: number;
  isHeavy: boolean;
  isAirSlam?: boolean;
  isRiposte?: boolean;
}): number {
  if (opts.isRiposte) return 0; // Riposte already exploits a broken stance
  const base = Math.max(6, Math.min(60, opts.rawDamage * 0.42));
  const mult = opts.isAirSlam ? 1.85 : opts.isHeavy ? 1.55 : 0.85;
  return Math.max(4, Math.round(base * mult));
}

/** Apply poise damage to a Dark Souls boss/mini-boss and detect poise-break stagger. */
export function applyBossPoiseHit(
  poiseCurrent: number,
  poiseMax: number,
  poiseDamage: number,
): PoiseHitResult {
  const safeMax = Math.max(1, poiseMax);
  const next = Math.max(0, poiseCurrent - Math.max(0, poiseDamage));
  if (next <= 0 && poiseCurrent > 0) {
    return {
      poiseCurrent: 0,
      poiseMax: safeMax,
      staggered: true,
      riposteReady: true,
    };
  }
  return {
    poiseCurrent: next,
    poiseMax: safeMax,
    staggered: false,
    riposteReady: false,
  };
}

/** Compute how many Vector Souls a fallen enemy awards. */
export function computeVectorSoulsReward(
  archetype: 'minion' | 'miniboss' | 'boss',
  floor: number,
): number {
  const safeFloor = Math.max(1, Math.floor(floor));
  if (archetype === 'boss') return 650 + safeFloor * 95;
  if (archetype === 'miniboss') return 260 + safeFloor * 42;
  return 75 + safeFloor * 14;
}

/** Determine whether a player hit qualifies as a Riposte critical. */
export function isRiposteWindowActive(
  enemyStaggerTimer: number,
  isMelee: boolean,
): boolean {
  return isMelee && enemyStaggerTimer > 0;
}

const PHANTOM_ROSTER: readonly Omit<GoldenPhantomSpec, 'hpRatio' | 'damageRatio'>[] = [
  {
    name: 'SOLAIRE OF VECTOR',
    title: 'Knight of Sunlight',
    accentHex: 0xfacc15,
    estusCharges: 2,
    summonLine: 'Praise the Vector! Jolly cooperation begins!',
    farewellLine: 'If only I could be so grossly incandescent...',
  },
  {
    name: 'SIEGMUND, IRON GUARD',
    title: 'Sunbro Bastion',
    accentHex: 0xfbbf24,
    estusCharges: 2,
    summonLine: 'Stand behind my shield, friend!',
    farewellLine: 'Another fog gate conquered! Hmm... a toast!',
  },
  {
    name: 'LYRA, EMBER BLADE',
    title: 'Dawnlight Phantom',
    accentHex: 0xfde047,
    estusCharges: 2,
    summonLine: 'Golden sign answered — strike when poise breaks!',
    farewellLine: 'Duty fulfilled. May the embers guide you.',
  },
];

export function buildGoldenPhantomProfile(
  floor: number,
  chapterIndex: number,
): GoldenPhantomSpec {
  const pick = PHANTOM_ROSTER[Math.abs(chapterIndex + floor) % PHANTOM_ROSTER.length]!;
  return {
    ...pick,
    hpRatio: PHANTOM_MAX_HP_RATIO,
    damageRatio: PHANTOM_DAMAGE_RATIO,
  };
}

export function canRecoverBloodstain(
  bloodstain: VectorSoulsBloodstain | null,
  currentFloor: number,
  playerX: number,
  playerY: number,
  radius = 68,
): boolean {
  if (!bloodstain || bloodstain.souls <= 0) return false;
  if (bloodstain.floor !== currentFloor) return false;
  const dx = playerX - bloodstain.x;
  const dy = playerY - bloodstain.y;
  return dx * dx + dy * dy <= radius * radius;
}

export function loadBloodstain(): VectorSoulsBloodstain | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(DS_BLOODSTAIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VectorSoulsBloodstain>;
    if (
      typeof parsed.floor !== 'number' ||
      typeof parsed.souls !== 'number' ||
      parsed.souls <= 0 ||
      typeof parsed.x !== 'number' ||
      typeof parsed.y !== 'number'
    ) {
      return null;
    }
    return {
      floor: Math.max(1, Math.min(30, Math.floor(parsed.floor))),
      x: parsed.x,
      y: parsed.y,
      souls: Math.round(parsed.souls),
      chapterTitle: typeof parsed.chapterTitle === 'string' ? parsed.chapterTitle : 'Abyss',
      createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveBloodstain(stain: VectorSoulsBloodstain | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (!stain || stain.souls <= 0) {
      localStorage.removeItem(DS_BLOODSTAIN_STORAGE_KEY);
      return;
    }
    localStorage.setItem(DS_BLOODSTAIN_STORAGE_KEY, JSON.stringify(stain));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLitBonfires(): number[] {
  try {
    if (typeof localStorage === 'undefined') return [1];
    const raw = localStorage.getItem(DS_BONFIRES_STORAGE_KEY);
    if (!raw) return [1];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [1];
    const floors = Array.from(
      new Set(
        parsed
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
          .map((v) => Math.max(1, Math.min(30, Math.floor(v)))),
      ),
    ).sort((a, b) => a - b);
    return floors.includes(1) ? floors : [1, ...floors];
  } catch {
    return [1];
  }
}

export function saveLitBonfires(floors: readonly number[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const unique = Array.from(new Set([1, ...floors])).sort((a, b) => a - b);
    localStorage.setItem(DS_BONFIRES_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota issues
  }
}

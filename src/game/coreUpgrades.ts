export type MutatorId =
  | 'double_bosses'
  | 'glass_cannon'
  | 'turbo'
  | 'no_heal'
  | 'mirror_match';

export interface MutatorDef {
  id: MutatorId;
  label: string;
  shortDesc: string;
  scoreBonusPct: number;
  accentHex: string;
}

export const MUTATOR_DEFS: MutatorDef[] = [
  {
    id: 'double_bosses',
    label: 'Double Bosses',
    shortDesc: 'Every boss wave spawns 2 bosses',
    scoreBonusPct: 45,
    accentHex: '#f43f5e',
  },
  {
    id: 'glass_cannon',
    label: 'Glass Cannon',
    shortDesc: '2x damage, 55% max HP',
    scoreBonusPct: 40,
    accentHex: '#f97316',
  },
  {
    id: 'turbo',
    label: 'Turbo',
    shortDesc: '30% faster combat & enemies',
    scoreBonusPct: 30,
    accentHex: '#eab308',
  },
  {
    id: 'no_heal',
    label: 'No Heal',
    shortDesc: 'Disables all HP recovery',
    scoreBonusPct: 50,
    accentHex: '#ef4444',
  },
  {
    id: 'mirror_match',
    label: 'Mirror Match',
    shortDesc: 'Spawns an extra elite rival each stage',
    scoreBonusPct: 25,
    accentHex: '#a855f7',
  },
];

export const MUTATORS_STORAGE_KEY = 'strikevector_mutators_v1';

export function loadActiveMutators(): MutatorId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(MUTATORS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set<string>(MUTATOR_DEFS.map((m) => m.id));
    return parsed.filter((x): x is MutatorId => typeof x === 'string' && valid.has(x));
  } catch {
    return [];
  }
}

export function saveActiveMutators(ids: MutatorId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(MUTATORS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function hasMutator(ids: readonly MutatorId[] | undefined, id: MutatorId): boolean {
  return Boolean(ids && ids.includes(id));
}

export function computeMutatorScoreBonusPct(ids: readonly MutatorId[] | undefined): number {
  if (!ids || ids.length === 0) return 0;
  let total = 0;
  for (const m of MUTATOR_DEFS) {
    if (ids.includes(m.id)) total += m.scoreBonusPct;
  }
  return total;
}

export function computeMutatorScoreMult(ids: readonly MutatorId[] | undefined): number {
  return 1 + computeMutatorScoreBonusPct(ids) / 100;
}

// --- Perk Draft Synergy Evolutions ---

export interface PerkSynergyDef {
  id: string;
  name: string;
  perkA: string;
  perkB: string;
  bonusLabel: string;
  accentHex: string;
  damagePctBonus?: number;
  critChanceBonus?: number;
  critDamageBonus?: number;
  maxHpBonus?: number;
  shieldBonus?: number;
  attackSpeedBonus?: number;
}

export const PERK_SYNERGIES: PerkSynergyDef[] = [
  {
    id: 'afterimage_bolt',
    name: 'Afterimage Bolt',
    perkA: 'tech_sonic_dash',
    perkB: 'tech_blade_beam',
    bonusLabel: '+22% DMG · +18% ATK SPD',
    accentHex: '#38bdf8',
    damagePctBonus: 0.22,
    attackSpeedBonus: 0.18,
  },
  {
    id: 'crimson_rend',
    name: 'Crimson Rend',
    perkA: 'relic_siphoning_edge',
    perkB: 'tome_executioner',
    bonusLabel: '+15% CRIT · +25% CRIT DMG',
    accentHex: '#f43f5e',
    critChanceBonus: 0.15,
    critDamageBonus: 0.25,
  },
  {
    id: 'tempest_arc',
    name: 'Tempest Arc',
    perkA: 'relic_overcrit_fork',
    perkB: 'tech_split_barrels',
    bonusLabel: '+18% DMG · +15% ATK SPD',
    accentHex: '#facc15',
    damagePctBonus: 0.18,
    attackSpeedBonus: 0.15,
  },
  {
    id: 'inferno_ricochet',
    name: 'Inferno Ricochet',
    perkA: 'relic_incendiary_rounds',
    perkB: 'relic_ricochet_barrels',
    bonusLabel: '+25% DMG',
    accentHex: '#f97316',
    damagePctBonus: 0.25,
  },
  {
    id: 'blood_aegis',
    name: 'Blood Aegis',
    perkA: 'relic_blood_siphon',
    perkB: 'tome_aegis',
    bonusLabel: '+40 SHIELD · +25 MAX HP',
    accentHex: '#c084fc',
    shieldBonus: 40,
    maxHpBonus: 25,
  },
  {
    id: 'phantom_nova',
    name: 'Phantom Nova',
    perkA: 'relic_parry_nova',
    perkB: 'tome_phantom',
    bonusLabel: '+35 MAX HP · +12% CRIT',
    accentHex: '#2dd4bf',
    maxHpBonus: 35,
    critChanceBonus: 0.12,
  },
];

/** Returns any synergy that picking `candidatePerkId` would complete given `ownedPerkIds`. */
export function findCandidateSynergy(
  ownedPerkIds: Record<string, number>,
  candidatePerkId: string,
  alreadyEvolved: readonly string[] = [],
): PerkSynergyDef | null {
  for (const syn of PERK_SYNERGIES) {
    if (alreadyEvolved.includes(syn.id)) continue;
    if (syn.perkA === candidatePerkId && (ownedPerkIds[syn.perkB] ?? 0) > 0) {
      return syn;
    }
    if (syn.perkB === candidatePerkId && (ownedPerkIds[syn.perkA] ?? 0) > 0) {
      return syn;
    }
  }
  return null;
}

/** Returns all newly completed synergies after adding `chosenPerkId`. */
export function getNewlyUnlockedSynergies(
  ownedPerkIds: Record<string, number>,
  chosenPerkId: string,
  alreadyEvolved: readonly string[],
): PerkSynergyDef[] {
  const out: PerkSynergyDef[] = [];
  for (const syn of PERK_SYNERGIES) {
    if (alreadyEvolved.includes(syn.id)) continue;
    if (syn.perkA !== chosenPerkId && syn.perkB !== chosenPerkId) continue;
    if ((ownedPerkIds[syn.perkA] ?? 0) > 0 && (ownedPerkIds[syn.perkB] ?? 0) > 0) {
      out.push(syn);
    }
  }
  return out;
}

// --- Destructible Stage Props & Persistent Floor Decals ---

export interface StageProp {
  id: number;
  kind: 'crate' | 'pillar';
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  flashTimer: number;
  color: number;
}

export interface FloorDecal {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  color: number;
  alpha: number;
  kind: 'scorch' | 'scuff' | 'debris';
}

export const MAX_FLOOR_DECALS = 48;

export function createStagePropsForArena(
  arenaWidth: number,
  floorY: number,
  stageIndex: number,
  isSouthPark: boolean,
): StageProp[] {
  const safeW = Math.max(800, arenaWidth);
  const fracs = [0.22, 0.5, 0.78];
  return fracs.map((frac, idx) => {
    const isPillar = (idx + stageIndex) % 2 === 1;
    const x = Math.round(safeW * frac + (((stageIndex * 37 + idx * 53) % 70) - 35));
    return {
      id: idx + 1 + stageIndex * 10,
      kind: isPillar ? 'pillar' : 'crate',
      x,
      y: floorY,
      w: isPillar ? 30 : 38,
      h: isPillar ? 68 : 38,
      hp: isPillar ? 65 : 35,
      maxHp: isPillar ? 65 : 35,
      broken: false,
      flashTimer: 0,
      color: isSouthPark
        ? isPillar
          ? 0x9ca3af
          : 0xb45309
        : isPillar
          ? 0x475569
          : 0x92400e,
    };
  });
}

export function pushFloorDecal(
  pool: FloorDecal[],
  decal: FloorDecal,
  maxItems = MAX_FLOOR_DECALS,
): void {
  pool.push(decal);
  if (pool.length > maxItems) {
    pool.splice(0, pool.length - maxItems);
  }
}

export type SiegeTurretKind = 'pulse' | 'arc' | 'mortar' | 'frost';

export interface SiegeTurretDef {
  kind: SiegeTurretKind;
  name: string;
  shortLabel: string;
  hotkey: string;
  baseCost: number;
  range: number;
  fireRate: number; // shots per second at Lv.1
  damage: number;
  color: string;
  splashRadius?: number;
  chainCount?: number;
  slowFactor?: number;
  description: string;
}

export const SIEGE_TURRET_DEFS: Readonly<Record<SiegeTurretKind, SiegeTurretDef>> = {
  pulse: {
    kind: 'pulse',
    name: 'Pulse Cannon',
    shortLabel: 'PULSE',
    hotkey: '1',
    baseCost: 40,
    range: 255,
    fireRate: 3.0,
    damage: 20,
    color: '#38bdf8',
    description: 'Rapid kinetic bolts that shred light raiders.',
  },
  arc: {
    kind: 'arc',
    name: 'Arc Tesla',
    shortLabel: 'ARC',
    hotkey: '2',
    baseCost: 65,
    range: 220,
    fireRate: 1.4,
    damage: 28,
    color: '#a855f7',
    chainCount: 4,
    description: 'Chain-lightning jumping across up to 4 enemies.',
  },
  mortar: {
    kind: 'mortar',
    name: 'Nova Mortar',
    shortLabel: 'MORTAR',
    hotkey: '3',
    baseCost: 85,
    range: 310,
    fireRate: 0.72,
    damage: 64,
    color: '#f97316',
    splashRadius: 96,
    description: 'Heavy explosive shells with wide splash blast.',
  },
  frost: {
    kind: 'frost',
    name: 'Stasis Pylon',
    shortLabel: 'FROST',
    hotkey: '4',
    baseCost: 55,
    range: 195,
    fireRate: 1.15,
    damage: 12,
    color: '#22d3ee',
    slowFactor: 0.45,
    description: 'Pulses cryo fields that slow enemies by up to 55%.',
  },
};

export const SIEGE_TURRET_LIST: readonly SiegeTurretDef[] = Object.values(SIEGE_TURRET_DEFS);

export interface SiegePadSlot {
  id: number;
  x: number;
  y: number;
  turret: {
    kind: SiegeTurretKind;
    level: 1 | 2 | 3;
    cooldown: number;
    angle: number;
    flashTimer: number;
  } | null;
}

export interface SiegeWaveTheme {
  label: string;
  enemyColor: string;
  bossColor: string;
  accentHex: string;
}

export const SIEGE_UNIVERSE_RAIDS: readonly SiegeWaveTheme[] = [
  { label: 'Cyberpunk Breach', enemyColor: '#facc15', bossColor: '#f43f5e', accentHex: '#22d3ee' },
  { label: 'Abyssal Hollows', enemyColor: '#94a3b8', bossColor: '#f97316', accentHex: '#ef4444' },
  { label: 'Hellgate Horde', enemyColor: '#fb7185', bossColor: '#dc2626', accentHex: '#f97316' },
  { label: 'JJK Cursed Surge', enemyColor: '#c084fc', bossColor: '#ec4899', accentHex: '#a855f7' },
  { label: 'Matrix Sentinel Net', enemyColor: '#4ade80', bossColor: '#22c55e', accentHex: '#10b981' },
  { label: 'Sega Badnik Armada', enemyColor: '#38bdf8', bossColor: '#fbbf24', accentHex: '#0ea5e9' },
  { label: 'Saiyan Strike Force', enemyColor: '#fde047', bossColor: '#fb923c', accentHex: '#eab308' },
  { label: 'Hades Underworld', enemyColor: '#f87171', bossColor: '#fde047', accentHex: '#ef4444' },
];

export const SIEGE_PAD_RADIUS = 152;
export const SIEGE_ARENA_RADIUS = 450;
export const SIEGE_CORE_RADIUS = 42;
export const SIEGE_OVERCHARGE_COST = 70;
export const SIEGE_MAX_TURRET_LEVEL = 3;

export interface SiegeRecords {
  bestWave: number;
  bestKills: number;
  bestScore: number;
  runsPlayed: number;
}

const STORAGE_KEY = 'strikevector_core_siege_v1';

export function createDefaultSiegePads(): SiegePadSlot[] {
  const pads: SiegePadSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    pads.push({
      id: i,
      x: Math.round(Math.cos(angle) * SIEGE_PAD_RADIUS),
      y: Math.round(Math.sin(angle) * SIEGE_PAD_RADIUS),
      turret: null,
    });
  }
  return pads;
}

export function computeTurretActionCost(
  pad: SiegePadSlot,
  buildKind: SiegeTurretKind,
): number {
  if (!pad.turret) return SIEGE_TURRET_DEFS[buildKind].baseCost;
  if (pad.turret.level >= SIEGE_MAX_TURRET_LEVEL) return Number.POSITIVE_INFINITY;
  const base = SIEGE_TURRET_DEFS[pad.turret.kind].baseCost;
  return Math.round(base * (pad.turret.level === 1 ? 0.9 : 1.45));
}

export function computeTurretStats(kind: SiegeTurretKind, level: 1 | 2 | 3) {
  const def = SIEGE_TURRET_DEFS[kind];
  const dmgMult = level === 1 ? 1 : level === 2 ? 1.55 : 2.25;
  const rateMult = level === 1 ? 1 : level === 2 ? 1.18 : 1.38;
  const rangeBonus = (level - 1) * 28;
  return {
    damage: Math.round(def.damage * dmgMult),
    fireRate: def.fireRate * rateMult,
    range: def.range + rangeBonus,
    chainCount: (def.chainCount ?? 0) + (level - 1),
    splashRadius: (def.splashRadius ?? 0) + (level - 1) * 18,
    slowFactor: def.slowFactor ? Math.max(0.32, def.slowFactor - (level - 1) * 0.06) : 1,
  };
}

export interface PlaceTurretResult {
  ok: boolean;
  action: 'built' | 'upgraded' | 'maxed' | 'insufficient_scrap';
  cost: number;
  remainingScrap: number;
}

export function applyTurretBuildOrUpgrade(
  pad: SiegePadSlot,
  buildKind: SiegeTurretKind,
  scrap: number,
): PlaceTurretResult {
  const cost = computeTurretActionCost(pad, buildKind);
  if (!Number.isFinite(cost)) {
    return { ok: false, action: 'maxed', cost: 0, remainingScrap: scrap };
  }
  if (scrap < cost) {
    return { ok: false, action: 'insufficient_scrap', cost, remainingScrap: scrap };
  }
  if (!pad.turret) {
    pad.turret = { kind: buildKind, level: 1, cooldown: 0.1, angle: 0, flashTimer: 0.25 };
    return { ok: true, action: 'built', cost, remainingScrap: scrap - cost };
  }
  pad.turret.level = (pad.turret.level + 1) as 1 | 2 | 3;
  pad.turret.flashTimer = 0.35;
  return { ok: true, action: 'upgraded', cost, remainingScrap: scrap - cost };
}

export function computeSiegeWavePlan(wave: number) {
  const safeWave = Math.max(1, Math.floor(wave));
  const theme = SIEGE_UNIVERSE_RAIDS[(safeWave - 1) % SIEGE_UNIVERSE_RAIDS.length];
  const hasBoss = safeWave % 3 === 0;
  const enemyCount = 7 + safeWave * 3;
  const spawnInterval = Math.max(0.32, 1.15 - safeWave * 0.065);
  const enemyHp = Math.round(34 + safeWave * 14 + Math.pow(safeWave, 1.25) * 4);
  const enemySpeed = Math.min(138, 56 + safeWave * 4.5);
  const bossHpMult = Math.min(8.5, 5.2 + safeWave * 0.35);
  const bossHp = Math.round(enemyHp * bossHpMult);
  return {
    wave: safeWave,
    theme,
    hasBoss,
    enemyCount,
    spawnInterval,
    enemyHp,
    enemySpeed,
    bossHp,
  };
}

export function triggerCoreOverchargeCheck(
  scrap: number,
  coreHp: number,
  coreMaxHp: number,
): { ok: boolean; remainingScrap: number; nextCoreHp: number; blastRadius: number; damage: number } {
  if (scrap < SIEGE_OVERCHARGE_COST) {
    return { ok: false, remainingScrap: scrap, nextCoreHp: coreHp, blastRadius: 0, damage: 0 };
  }
  const heal = Math.round(coreMaxHp * 0.16);
  return {
    ok: true,
    remainingScrap: scrap - SIEGE_OVERCHARGE_COST,
    nextCoreHp: Math.min(coreMaxHp, coreHp + heal),
    blastRadius: 340,
    damage: 145,
  };
}

export function loadSiegeRecords(): SiegeRecords {
  const fallback: SiegeRecords = { bestWave: 0, bestKills: 0, bestScore: 0, runsPlayed: 0 };
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<SiegeRecords>;
    return {
      bestWave: Math.max(0, Math.floor(Number(p.bestWave) || 0)),
      bestKills: Math.max(0, Math.floor(Number(p.bestKills) || 0)),
      bestScore: Math.max(0, Math.floor(Number(p.bestScore) || 0)),
      runsPlayed: Math.max(0, Math.floor(Number(p.runsPlayed) || 0)),
    };
  } catch {
    return fallback;
  }
}

export function saveSiegeRunRecord(wave: number, kills: number, score: number): SiegeRecords {
  const prev = loadSiegeRecords();
  const next: SiegeRecords = {
    bestWave: Math.max(prev.bestWave, Math.floor(wave)),
    bestKills: Math.max(prev.bestKills, Math.floor(kills)),
    bestScore: Math.max(prev.bestScore, Math.floor(score)),
    runsPlayed: prev.runsPlayed + 1,
  };
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private-mode errors
  }
  return next;
}

import type { VectormonInstance, VectormonSpecies } from './vectormonTypes';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeedString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic wild encounter randomizer across the full 324-mon Dex. */
export function pickRandomizedWildSpecies(
  dex: readonly VectormonSpecies[],
  seed: number,
  mapId: string,
  stepsTaken: number,
): VectormonSpecies {
  const rng = mulberry32((seed ^ hashSeedString(`${mapId}:${stepsTaken}`)) >>> 0);
  const idx = Math.floor(rng() * dex.length);
  return dex[idx] ?? dex[0];
}

export interface BattleTowerEncounter {
  floor: number;
  trainerName: string;
  prizeMoney: number;
  team: Array<{ speciesId: string; level: number; shiny: boolean }>;
}

const TOWER_TITLES = [
  'ACE TRAINER',
  'ELITE DUELIST',
  'VETERAN',
  'SHADE KEEPER',
  'ARENA MASTER',
  'TOWER TYCOON',
];

/** Generate an escalating 3-Vectormon Battle Tower gauntlet floor team. */
export function generateBattleTowerEncounter(
  floor: number,
  dex: readonly VectormonSpecies[],
  baseSeed = 2026,
): BattleTowerEncounter {
  const safeFloor = Math.max(1, Math.floor(floor));
  const rng = mulberry32((baseSeed + safeFloor * 7919) >>> 0);
  const level = Math.min(100, 18 + safeFloor * 4);
  const team: BattleTowerEncounter['team'] = [];
  for (let i = 0; i < 3; i += 1) {
    const sp = dex[Math.floor(rng() * dex.length)] ?? dex[0];
    team.push({
      speciesId: sp.id,
      level: Math.min(100, level + (i === 2 ? 2 : 0)),
      shiny: safeFloor % 5 === 0 && i === 2,
    });
  }
  const title = TOWER_TITLES[(safeFloor - 1) % TOWER_TITLES.length];
  return {
    floor: safeFloor,
    trainerName: `${title} F${safeFloor}`,
    prizeMoney: 450 + safeFloor * 220,
    team,
  };
}

export interface ExportedPartyMon {
  s: string;
  n: string;
  l: number;
  sh?: 1;
  m: string[];
}

const EXPORT_PREFIX = 'SVTM1:';

/** Encode a Vectormon party into a compact shareable PvP team code. */
export function encodeTeamExportCode(party: readonly VectormonInstance[]): string {
  const payload: ExportedPartyMon[] = party.slice(0, 6).map((mon) => ({
    s: mon.speciesId,
    n: mon.nickname.slice(0, 14),
    l: Math.max(1, Math.min(100, Math.round(mon.level))),
    ...(mon.shiny ? { sh: 1 as const } : {}),
    m: mon.moves.map((mv) => mv.moveId).slice(0, 4),
  }));
  const json = JSON.stringify(payload);
  const b64 =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(json)))
      : Buffer.from(json, 'utf8').toString('base64');
  return `${EXPORT_PREFIX}${b64}`;
}

/** Decode and validate a portable SVTM1 team code for local/online PvP import. */
export function decodeTeamExportCode(code: string): ExportedPartyMon[] | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith(EXPORT_PREFIX)) return null;
    const b64 = trimmed.slice(EXPORT_PREFIX.length);
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(b64)))
        : Buffer.from(b64, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed
      .slice(0, 6)
      .filter(
        (x): x is ExportedPartyMon =>
          Boolean(x) &&
          typeof x.s === 'string' &&
          typeof x.n === 'string' &&
          typeof x.l === 'number' &&
          Array.isArray(x.m),
      );
  } catch {
    return null;
  }
}

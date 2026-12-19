import {
  MENU_EASTER_EGG_IDS,
  type BossCompendiumState,
  type MenuEasterEggId,
} from '../game/bossCatalog';
import type { LocalRecords } from '../game/types';
import type { VectormonSaveData } from '../game/vectormonTypes';
import type { RhythmScoreMap } from './crossModeProfile';
import { sanitizeNickname } from './leaderboardLogic';

export const CLOUD_SAVE_SCHEMA_VERSION = 1;
export const MAX_BOSS_DEFEATED_IDS = 400;
export const MAX_EASTER_EGGS = 16;
export const MAX_RHYTHM_TRACKS = 120;
export const MAX_RECORDS_KEYS = 40;
export const MAX_VECTORMON_KEYS = 32;
export const MAX_VECTORMON_BOX = 120;
export const MAX_VS_KEYS = 20;
export const MAX_SETTINGS_KEYS = 16;
export const MAX_EXTRA_MODES_KEYS = 10;
export const MAX_CLIENT_TS_MS = 9999999999999;

export interface CompactBossCompendiumCloud {
  selectedAvatarBossId: string | null;
  defeatedIds: string[];
  defeatedKills: Record<string, number>;
  menuEasterEggs: string[];
}

export interface CloudSavePayload {
  uid: string;
  schemaVersion: number;
  callsign: string;
  clientUpdatedAtMs: number;
  records: Record<string, unknown>;
  bossCompendium: CompactBossCompendiumCloud;
  rhythmScores: RhythmScoreMap;
  vectormon: Record<string, unknown>;
  vampireSurvivors: Record<string, unknown>;
  settings: Record<string, unknown>;
  extraModes: Record<string, unknown>;
}

const VALID_EGG_SET = new Set<string>(MENU_EASTER_EGG_IDS);

export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function capRecordEntries<T extends Record<string, unknown>>(obj: T, maxKeys: number): T {
  const entries = Object.entries(obj).slice(0, maxKeys);
  return Object.fromEntries(entries) as T;
}

function safeInt(val: unknown, fallback = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.round(val));
}

function safeStringArray(val: unknown, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of val) {
    if (typeof item === 'string' && item.length > 0 && item.length <= 128 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

function unionStringArrays(a: unknown, b: unknown, maxLen: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of [a, b]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === 'string' && item.length > 0 && item.length <= 128 && !seen.has(item)) {
        seen.add(item);
        out.push(item);
        if (out.length >= maxLen) return out;
      }
    }
  }
  return out;
}

export function compactBossCompendium(state: BossCompendiumState): CompactBossCompendiumCloud {
  const defeatedIds: string[] = [];
  const defeatedKills: Record<string, number> = {};
  for (const [id, rec] of Object.entries(state.defeated ?? {})) {
    if (defeatedIds.length >= MAX_BOSS_DEFEATED_IDS) break;
    if (!id || id.length > 128) continue;
    defeatedIds.push(id);
    defeatedKills[id] = Math.max(1, safeInt(rec?.kills, 1));
  }
  const menuEasterEggs = safeStringArray(state.menuEasterEggs, MAX_EASTER_EGGS);
  const selectedAvatarBossId =
    typeof state.selectedAvatarBossId === 'string' && state.selectedAvatarBossId.length <= 128
      ? state.selectedAvatarBossId
      : null;

  return {
    selectedAvatarBossId,
    defeatedIds,
    defeatedKills,
    menuEasterEggs,
  };
}

export function mergeBossCompendium(
  local: BossCompendiumState,
  cloud: Partial<CompactBossCompendiumCloud> | null | undefined,
): BossCompendiumState {
  if (!cloud) return local;
  const nowIso = new Date().toISOString();
  const defeated: BossCompendiumState['defeated'] = { ...(local.defeated ?? {}) };

  const cloudIds = safeStringArray(cloud.defeatedIds, MAX_BOSS_DEFEATED_IDS);
  const cloudKills =
    cloud.defeatedKills && typeof cloud.defeatedKills === 'object'
      ? (cloud.defeatedKills as Record<string, unknown>)
      : {};

  for (const id of cloudIds) {
    const incomingKills = Math.max(1, safeInt(cloudKills[id], 1));
    const prev = defeated[id];
    if (prev) {
      defeated[id] = {
        ...prev,
        kills: Math.max(prev.kills, incomingKills),
      };
    } else {
      defeated[id] = {
        kills: incomingKills,
        modes: {},
        firstDefeatedAt: nowIso,
        lastDefeatedAt: nowIso,
      };
    }
  }

  const mergedEggs = unionStringArrays(
    local.menuEasterEggs,
    cloud.menuEasterEggs,
    MAX_EASTER_EGGS,
  ).filter((id): id is MenuEasterEggId => VALID_EGG_SET.has(id));

  return {
    selectedAvatarBossId: local.selectedAvatarBossId ?? cloud.selectedAvatarBossId ?? null,
    defeated,
    ...(mergedEggs.length > 0 ? { menuEasterEggs: mergedEggs } : {}),
  };
}

function mergeNumericRecordMap(
  localMap: Record<string, number> | undefined,
  cloudMap: unknown,
): Record<string, number> {
  const out: Record<string, number> = { ...(localMap ?? {}) };
  if (cloudMap && typeof cloudMap === 'object') {
    for (const [k, v] of Object.entries(cloudMap as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        out[k] = Math.max(out[k] ?? 0, v);
      }
    }
  }
  return out;
}

const MAX_NUMERIC_RECORD_FIELDS: (keyof LocalRecords)[] = [
  'survivalBestTime',
  'survivalBestKills',
  'survivalBestWave',
  'survivalBestScore',
  'storyBestStage',
  'storyBestKills',
  'storyBestScore',
  'roguelikeBestStage',
  'roguelikeBestLevel',
  'roguelikeBestScore',
  'darkSoulsBestFloor',
  'darkSoulsBestScore',
  'darkSoulsClears',
  'southParkBestStage',
  'southParkBestKills',
  'southParkBestScore',
  'vampireSurvivorsBestTime',
  'vampireSurvivorsBestKills',
  'vampireSurvivorsBestLevel',
  'megaSonicBestStage',
  'megaSonicBestLevel',
  'megaSonicBestScore',
  'megaSonicBestKills',
  'bestCombo',
  'lifetimeKills',
];

const MIN_POSITIVE_RECORD_FIELDS: (keyof LocalRecords)[] = [
  'megaSonicFastestClearSec',
  'megaSonicFastestRunSec',
];

export function mergeLocalRecords(
  local: LocalRecords,
  cloud: Record<string, unknown> | null | undefined,
): LocalRecords {
  if (!cloud || typeof cloud !== 'object') return local;
  const merged = { ...local } as Record<string, unknown>;

  for (const field of MAX_NUMERIC_RECORD_FIELDS) {
    const lv = typeof merged[field] === 'number' ? (merged[field] as number) : 0;
    const cv = typeof cloud[field] === 'number' && Number.isFinite(cloud[field]) ? (cloud[field] as number) : 0;
    if (lv > 0 || cv > 0 || field in local) {
      merged[field] = Math.max(lv, cv);
    }
  }

  for (const field of MIN_POSITIVE_RECORD_FIELDS) {
    const lv = typeof merged[field] === 'number' ? (merged[field] as number) : 0;
    const cv = typeof cloud[field] === 'number' && Number.isFinite(cloud[field]) ? (cloud[field] as number) : 0;
    if (lv > 0 && cv > 0) merged[field] = Math.min(lv, cv);
    else if (cv > 0) merged[field] = cv;
  }

  merged.themedBestStages = mergeNumericRecordMap(
    local.themedBestStages as Record<string, number> | undefined,
    cloud.themedBestStages,
  );
  merged.themedBestScores = mergeNumericRecordMap(
    local.themedBestScores as Record<string, number> | undefined,
    cloud.themedBestScores,
  );
  merged.themedBestKills = mergeNumericRecordMap(
    local.themedBestKills as Record<string, number> | undefined,
    cloud.themedBestKills,
  );

  if (cloud.themedHeroSelections && typeof cloud.themedHeroSelections === 'object') {
    merged.themedHeroSelections = {
      ...(cloud.themedHeroSelections as Record<string, string>),
      ...(local.themedHeroSelections ?? {}),
    };
  }

  return merged as unknown as LocalRecords;
}

function gradeRank(g: string): number {
  switch (g) {
    case 'S+':
      return 6;
    case 'S':
      return 5;
    case 'A':
      return 4;
    case 'B':
      return 3;
    case 'C':
      return 2;
    default:
      return 1;
  }
}

export function mergeRhythmScores(
  local: RhythmScoreMap,
  cloud: Record<string, unknown> | null | undefined,
): RhythmScoreMap {
  const out: RhythmScoreMap = {};
  const allKeys = new Set<string>([
    ...Object.keys(local ?? {}),
    ...Object.keys((cloud as Record<string, unknown>) ?? {}),
  ]);
  for (const trackId of allKeys) {
    if (Object.keys(out).length >= MAX_RHYTHM_TRACKS) break;
    const l = local?.[trackId];
    const cRaw = cloud?.[trackId];
    const c =
      cRaw && typeof cRaw === 'object'
        ? (cRaw as Partial<RhythmScoreMap[string]>)
        : undefined;
    if (!l && !c) continue;
    const lGrade = l?.bestGrade ?? 'D';
    const cGrade = typeof c?.bestGrade === 'string' ? c.bestGrade : 'D';
    out[trackId] = {
      bestScore: Math.max(safeInt(l?.bestScore), safeInt(c?.bestScore)),
      bestCombo: Math.max(safeInt(l?.bestCombo), safeInt(c?.bestCombo)),
      bestGrade: gradeRank(lGrade) >= gradeRank(cGrade) ? lGrade : cGrade,
      plays: Math.max(safeInt(l?.plays), safeInt(c?.plays)),
    };
  }
  return out;
}

export function compactVectormonSave(save: VectormonSaveData | null): Record<string, unknown> {
  if (!save || typeof save !== 'object' || save.version !== 1) return {};
  const cleaned = stripUndefinedDeep({
    ...save,
    party: Array.isArray(save.party) ? save.party.slice(0, 6) : [],
    box: Array.isArray(save.box) ? save.box.slice(0, MAX_VECTORMON_BOX) : [],
    badges: safeStringArray(save.badges, 32),
    visitedTowns: safeStringArray(save.visitedTowns, 64),
    visitedRoutes: safeStringArray(save.visitedRoutes, 80),
    pickedItems: safeStringArray(save.pickedItems, 200),
    seenDex: safeStringArray(save.seenDex, 300),
    caughtDex: safeStringArray(save.caughtDex, 300),
    defeatedTrainers: safeStringArray(save.defeatedTrainers, 200),
  }) as Record<string, unknown>;
  return capRecordEntries(cleaned, MAX_VECTORMON_KEYS);
}

function scoreVectormonSave(s: Record<string, unknown>): number {
  const badges = Array.isArray(s.badges) ? s.badges.length : 0;
  const caught = Array.isArray(s.caughtDex) ? s.caughtDex.length : 0;
  const battles = safeInt(s.battlesWon);
  const time = safeInt(s.playTimeSec);
  return badges * 10000 + caught * 250 + battles * 10 + Math.min(9999, time);
}

export function mergeVectormonSaves(
  local: VectormonSaveData | null,
  cloud: Record<string, unknown> | null | undefined,
): VectormonSaveData | null {
  const hasCloud = Boolean(cloud && typeof cloud === 'object' && cloud.version === 1 && cloud.mapId);
  if (!local && !hasCloud) return null;
  if (local && !hasCloud) return local;
  if (!local && hasCloud) return stripUndefinedDeep(cloud) as unknown as VectormonSaveData;

  const lObj = local as unknown as Record<string, unknown>;
  const cObj = cloud as Record<string, unknown>;
  const lScore = scoreVectormonSave(lObj);
  const cScore = scoreVectormonSave(cObj);
  const primary = cScore > lScore ? cObj : lObj;
  const secondary = cScore > lScore ? lObj : cObj;

  const mergedFlags: Record<string, boolean> = {
    ...((secondary.flags && typeof secondary.flags === 'object'
      ? (secondary.flags as Record<string, boolean>)
      : {})),
    ...((primary.flags && typeof primary.flags === 'object'
      ? (primary.flags as Record<string, boolean>)
      : {})),
  };

  return stripUndefinedDeep({
    ...primary,
    badges: unionStringArrays(primary.badges, secondary.badges, 32),
    visitedTowns: unionStringArrays(primary.visitedTowns, secondary.visitedTowns, 64),
    visitedRoutes: unionStringArrays(primary.visitedRoutes, secondary.visitedRoutes, 80),
    pickedItems: unionStringArrays(primary.pickedItems, secondary.pickedItems, 200),
    seenDex: unionStringArrays(primary.seenDex, secondary.seenDex, 300),
    caughtDex: unionStringArrays(primary.caughtDex, secondary.caughtDex, 300),
    defeatedTrainers: unionStringArrays(primary.defeatedTrainers, secondary.defeatedTrainers, 200),
    flags: mergedFlags,
    battlesWon: Math.max(safeInt(primary.battlesWon), safeInt(secondary.battlesWon)),
    battleTowerBest: Math.max(safeInt(primary.battleTowerBest), safeInt(secondary.battleTowerBest)),
    stepsTaken: Math.max(safeInt(primary.stepsTaken), safeInt(secondary.stepsTaken)),
    playTimeSec: Math.max(safeInt(primary.playTimeSec), safeInt(secondary.playTimeSec)),
    savedAt: new Date().toISOString(),
  }) as unknown as VectormonSaveData;
}

export function mergeVampireSurvivorsSave(
  local: Record<string, unknown> | null,
  cloud: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!local && !cloud) return {};
  if (local && !cloud) return capRecordEntries(stripUndefinedDeep(local), MAX_VS_KEYS);
  if (!local && cloud) return capRecordEntries(stripUndefinedDeep(cloud), MAX_VS_KEYS);
  const l = local!;
  const c = cloud!;
  const metaRanks: Record<string, number> = {};
  const lRanks = (l.metaRanks && typeof l.metaRanks === 'object' ? l.metaRanks : {}) as Record<string, unknown>;
  const cRanks = (c.metaRanks && typeof c.metaRanks === 'object' ? c.metaRanks : {}) as Record<string, unknown>;
  for (const k of new Set([...Object.keys(lRanks), ...Object.keys(cRanks)])) {
    metaRanks[k] = Math.max(safeInt(lRanks[k]), safeInt(cRanks[k]));
  }
  return capRecordEntries(
    stripUndefinedDeep({
      ...c,
      ...l,
      gold: Math.max(safeInt(l.gold), safeInt(c.gold)),
      bestSurvivalSeconds: Math.max(safeInt(l.bestSurvivalSeconds), safeInt(c.bestSurvivalSeconds)),
      bestKills: Math.max(safeInt(l.bestKills), safeInt(c.bestKills)),
      totalRuns: Math.max(safeInt(l.totalRuns), safeInt(c.totalRuns)),
      totalKills: Math.max(safeInt(l.totalKills), safeInt(c.totalKills)),
      victories: Math.max(safeInt(l.victories), safeInt(c.victories)),
      unlockedCharacterIds: unionStringArrays(l.unlockedCharacterIds, c.unlockedCharacterIds, 64),
      metaRanks,
    }),
    MAX_VS_KEYS,
  );
}

export function mergeExtraModes(
  local: Record<string, unknown>,
  cloud: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!cloud) return capRecordEntries(stripUndefinedDeep(local), MAX_EXTRA_MODES_KEYS);
  const out: Record<string, unknown> = { ...cloud, ...local };
  for (const key of ['bossPlay', 'vectorChess', 'brawl', 'coreSiege']) {
    const l = local[key];
    const c = cloud[key];
    if (l && typeof l === 'object' && c && typeof c === 'object') {
      const mergedSub: Record<string, unknown> = { ...(c as Record<string, unknown>) };
      for (const [subK, subV] of Object.entries(l as Record<string, unknown>)) {
        const cv = mergedSub[subK];
        if (typeof subV === 'number' && typeof cv === 'number') {
          mergedSub[subK] = Math.max(subV, cv);
        } else {
          mergedSub[subK] = subV;
        }
      }
      out[key] = mergedSub;
    }
  }
  return capRecordEntries(stripUndefinedDeep(out), MAX_EXTRA_MODES_KEYS);
}

export function sanitizeCloudSavePayload(raw: CloudSavePayload): CloudSavePayload {
  const cleanCallsign = sanitizeNickname(raw.callsign) ?? 'VectorFighter';
  const clampedMs = Math.max(0, Math.min(MAX_CLIENT_TS_MS, Math.round(raw.clientUpdatedAtMs || Date.now())));

  return {
    uid: raw.uid,
    schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
    callsign: cleanCallsign,
    clientUpdatedAtMs: clampedMs,
    records: capRecordEntries(stripUndefinedDeep(raw.records ?? {}), MAX_RECORDS_KEYS),
    bossCompendium: {
      selectedAvatarBossId:
        typeof raw.bossCompendium?.selectedAvatarBossId === 'string' &&
        raw.bossCompendium.selectedAvatarBossId.length <= 128
          ? raw.bossCompendium.selectedAvatarBossId
          : null,
      defeatedIds: safeStringArray(raw.bossCompendium?.defeatedIds, MAX_BOSS_DEFEATED_IDS),
      defeatedKills: capRecordEntries(
        stripUndefinedDeep(raw.bossCompendium?.defeatedKills ?? {}),
        MAX_BOSS_DEFEATED_IDS,
      ),
      menuEasterEggs: safeStringArray(raw.bossCompendium?.menuEasterEggs, MAX_EASTER_EGGS),
    },
    rhythmScores: capRecordEntries(stripUndefinedDeep(raw.rhythmScores ?? {}), MAX_RHYTHM_TRACKS),
    vectormon: capRecordEntries(stripUndefinedDeep(raw.vectormon ?? {}), MAX_VECTORMON_KEYS),
    vampireSurvivors: capRecordEntries(stripUndefinedDeep(raw.vampireSurvivors ?? {}), MAX_VS_KEYS),
    settings: capRecordEntries(stripUndefinedDeep(raw.settings ?? {}), MAX_SETTINGS_KEYS),
    extraModes: capRecordEntries(stripUndefinedDeep(raw.extraModes ?? {}), MAX_EXTRA_MODES_KEYS),
  };
}

export function mergeCloudSavePayloads(
  local: CloudSavePayload,
  cloud: CloudSavePayload,
  uid: string,
): CloudSavePayload {
  const localRecords = local.records as unknown as LocalRecords;
  const mergedRecords = mergeLocalRecords(localRecords, cloud.records);
  const localComp: BossCompendiumState = {
    selectedAvatarBossId: local.bossCompendium.selectedAvatarBossId,
    defeated: Object.fromEntries(
      local.bossCompendium.defeatedIds.map((id) => [
        id,
        {
          kills: Math.max(1, safeInt(local.bossCompendium.defeatedKills[id], 1)),
          modes: {},
          firstDefeatedAt: '',
          lastDefeatedAt: '',
        },
      ]),
    ),
    menuEasterEggs: local.bossCompendium.menuEasterEggs.filter((id): id is MenuEasterEggId =>
      VALID_EGG_SET.has(id),
    ),
  };
  const mergedComp = compactBossCompendium(mergeBossCompendium(localComp, cloud.bossCompendium));
  const mergedRhythm = mergeRhythmScores(local.rhythmScores, cloud.rhythmScores);
  const mergedVm = mergeVectormonSaves(
    local.vectormon && local.vectormon.version === 1
      ? (local.vectormon as unknown as VectormonSaveData)
      : null,
    cloud.vectormon,
  );
  const mergedVs = mergeVampireSurvivorsSave(local.vampireSurvivors, cloud.vampireSurvivors);
  const mergedExtra = mergeExtraModes(local.extraModes, cloud.extraModes);
  const settings =
    cloud.clientUpdatedAtMs > local.clientUpdatedAtMs
      ? { ...local.settings, ...cloud.settings }
      : { ...cloud.settings, ...local.settings };

  return sanitizeCloudSavePayload({
    uid,
    schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
    callsign: local.callsign || cloud.callsign,
    clientUpdatedAtMs: Math.max(local.clientUpdatedAtMs, cloud.clientUpdatedAtMs, Date.now()),
    records: mergedRecords as unknown as Record<string, unknown>,
    bossCompendium: mergedComp,
    rhythmScores: mergedRhythm,
    vectormon: compactVectormonSave(mergedVm),
    vampireSurvivors: mergedVs,
    settings,
    extraModes: mergedExtra,
  });
}

export function validateCloudSavePayload(
  payload: CloudSavePayload,
): { ok: true; data: CloudSavePayload } | { ok: false; error: string } {
  const data = sanitizeCloudSavePayload(payload);
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(data.uid)) {
    return { ok: false, error: 'Invalid player UID.' };
  }
  if (data.schemaVersion !== CLOUD_SAVE_SCHEMA_VERSION) {
    return { ok: false, error: 'Unsupported cloud save schema version.' };
  }
  if (!sanitizeNickname(data.callsign)) {
    return { ok: false, error: 'Invalid callsign for cloud save.' };
  }
  if (Object.keys(data.records).length > MAX_RECORDS_KEYS) {
    return { ok: false, error: 'Records payload exceeds allowed key bound.' };
  }
  if (data.bossCompendium.defeatedIds.length > MAX_BOSS_DEFEATED_IDS) {
    return { ok: false, error: 'Boss Vault unlock list exceeds allowed bound.' };
  }
  if (Object.keys(data.rhythmScores).length > MAX_RHYTHM_TRACKS) {
    return { ok: false, error: 'Rhythm score map exceeds allowed bound.' };
  }
  return { ok: true, data };
}

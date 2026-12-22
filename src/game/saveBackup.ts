import {
  mergeBossCompendium,
  mergeExtraModes,
  mergeLocalRecords,
  mergeRhythmScores,
  mergeVampireSurvivorsSave,
  mergeVectormonSaves,
  compactBossCompendium,
  type CompactBossCompendiumCloud,
} from '../lib/cloudSaveLogic.ts';
import type { BossCompendiumState } from './bossCatalog.ts';
import type { LocalRecords } from './types.ts';
import type { VectormonSaveData } from './vectormonTypes.ts';
import type { RhythmScoreMap } from '../lib/crossModeProfile.ts';

export const SAVE_BACKUP_PREFIX = 'SVBK1:';
export const SAVE_BACKUP_FORMAT = 'strikevector_backup';
export const SAVE_BACKUP_SCHEMA_VERSION = 1;
export const MAX_SAVE_BACKUP_BYTES = 4 * 1024 * 1024; // 4 MB safety bound

export type SaveBackupCategoryId = 'core' | 'vectormon' | 'arcade' | 'bongo' | 'prefs';
export type SaveImportMode = 'merge' | 'replace';

export interface SaveBackupCategoryDef {
  id: SaveBackupCategoryId;
  label: string;
  description: string;
  accentHex: string;
  keys: readonly string[];
}

/**
 * Canonical allowlisted STRIKEVECTOR localStorage keys grouped by player-facing category.
 * Internal sync metadata (`strikevector_cloud_save_meta_v1`) and cheat toggles are intentionally excluded.
 */
export const SAVE_BACKUP_CATEGORIES: readonly SaveBackupCategoryDef[] = [
  {
    id: 'core',
    label: 'Core Progress & Vault',
    description: 'Records, run history, Boss Vault unlocks, Daily & Weekly challenges, Dark Souls',
    accentHex: '#38bdf8',
    keys: [
      'strikevector_records_v1',
      'strikevector_local_runs_v1',
      'strikevector_boss_compendium_v1',
      'strikevector_callsign',
      'strikevector_daily_challenges_v1',
      'strikevector_weekly_seeds_v1',
      'strikevector_mutators_v1',
      'strikevector_ds_bonfires_v1',
      'strikevector_ds_bloodstain_v1',
    ],
  },
  {
    id: 'vectormon',
    label: 'Vectormon RPG',
    description: 'Campaign save, party, PC box, badges, VectorDex & PvP records',
    accentHex: '#facc15',
    keys: [
      'strikevector_vectormon_save_v1',
      'strikevector_vectormon_pvp_v1',
    ],
  },
  {
    id: 'arcade',
    label: 'Arcade & Side Modes',
    description: 'Vampire Survivors, Mega & Sonic, Rhythm Duel, Chess, Brawl, Siege, Forge, Latent Drift & G-COMMAND',
    accentHex: '#a78bfa',
    keys: [
      'strikevector_vampire_survivors_v1',
      'strikevector_ms_ghosts_v1',
      'strikevector_rhythm_scores_v1',
      'strikevector_vector_chess_v1',
      'strikevector_boss_play_v1',
      'strikevector_brawl_records_v1',
      'strikevector_core_siege_v1',
      'strikevector_draft_arena_v1',
      'strikevector_arena_forge_v1',
      'strikevector_latent_drift_v1',
      'strikevector_gundam_save_v1',
      'strikevector_ova_showcase_v1',
    ],
  },
  {
    id: 'bongo',
    label: 'Bongo Boss',
    description: 'Click count, milestones, and unlocked wardrobe cosmetics',
    accentHex: '#f472b6',
    keys: [
      'strikevector_bongo_boss_v1',
    ],
  },
  {
    id: 'prefs',
    label: 'Preferences & Controls',
    description: 'Display, graphics, edition, themes, MMTM, shelf order & key/gamepad bindings',
    accentHex: '#34d399',
    keys: [
      'strikevector_display_settings_v1',
      'strikevector_graphics_quality',
      'strikevector_render_edition_v1',
      'strikevector_hd2d_lut_v1',
      'strikevector_hd2d_tod_v1',
      'strikevector_vs_render_mode_v1',
      'strikevector_menu_theme_v1',
      'strikevector_mmtm_v1',
      'strikevector_home_shelf_v1',
      'strikevector_key_bindings_v1',
      'strikevector_gamepad_profiles_v1',
      'strikevector_cpu_autoplay_v1',
    ],
  },
];

export const ALL_BACKUP_CATEGORY_IDS: readonly SaveBackupCategoryId[] = SAVE_BACKUP_CATEGORIES.map(
  (c) => c.id,
);

const CATEGORY_BY_ID = new Map<SaveBackupCategoryId, SaveBackupCategoryDef>(
  SAVE_BACKUP_CATEGORIES.map((c) => [c.id, c]),
);

const KEY_TO_CATEGORY = new Map<string, SaveBackupCategoryId>();
for (const cat of SAVE_BACKUP_CATEGORIES) {
  for (const key of cat.keys) {
    KEY_TO_CATEGORY.set(key, cat.id);
  }
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveBackupEnvelope {
  format: typeof SAVE_BACKUP_FORMAT;
  version: typeof SAVE_BACKUP_SCHEMA_VERSION;
  createdAt: string;
  app: 'STRIKEVECTOR';
  categories: SaveBackupCategoryId[];
  entries: Record<string, string>;
  checksum: string;
}

export interface SaveCategoryStats {
  id: SaveBackupCategoryId;
  label: string;
  description: string;
  accentHex: string;
  presentKeys: number;
  totalKeys: number;
  bytes: number;
}

export interface SaveSnapshotSummary {
  totalPresentKeys: number;
  totalPossibleKeys: number;
  totalBytes: number;
  categories: SaveCategoryStats[];
}

export type ParseBackupResult =
  | {
      ok: true;
      envelope: SaveBackupEnvelope;
      categoryCounts: Record<SaveBackupCategoryId, number>;
      entryCount: number;
      bytes: number;
    }
  | {
      ok: false;
      error: string;
    };

export interface ApplyBackupResult {
  appliedKeys: number;
  mergedKeys: number;
  removedKeys: number;
  skippedKeys: number;
  categories: SaveBackupCategoryId[];
}

/** Deterministic UTF-8 byte length usable in both browser and Node environments. */
export function getUtf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

export function formatSaveBytes(bytes: number): string {
  const safe = Math.max(0, Math.round(bytes));
  if (safe < 1024) return `${safe} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/** Canonical FNV-1a 32-bit hex digest over sorted entry key/value pairs. */
export function computeEntriesChecksum(entries: Record<string, string>): string {
  const sortedKeys = Object.keys(entries).sort();
  const canonical = sortedKeys.map((k) => [k, entries[k]] as const);
  const payload = JSON.stringify(canonical);
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(code: string): string {
  const padded = code.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const b64 = padded + '='.repeat(padLen);
  let bytes: Uint8Array;
  if (typeof atob === 'function') {
    const binary = atob(b64);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
  } else {
    bytes = new Uint8Array(Buffer.from(b64, 'base64'));
  }
  return new TextDecoder().decode(bytes);
}

/** Summarizes current localStorage usage across all backup categories. */
export function inspectLocalSaveSnapshot(storage: StorageLike): SaveSnapshotSummary {
  let totalPresentKeys = 0;
  let totalPossibleKeys = 0;
  let totalBytes = 0;
  const categories: SaveCategoryStats[] = [];

  for (const cat of SAVE_BACKUP_CATEGORIES) {
    let presentKeys = 0;
    let bytes = 0;
    for (const key of cat.keys) {
      totalPossibleKeys++;
      const val = storage.getItem(key);
      if (val !== null) {
        presentKeys++;
        bytes += getUtf8ByteLength(val);
      }
    }
    totalPresentKeys += presentKeys;
    totalBytes += bytes;
    categories.push({
      id: cat.id,
      label: cat.label,
      description: cat.description,
      accentHex: cat.accentHex,
      presentKeys,
      totalKeys: cat.keys.length,
      bytes,
    });
  }

  return {
    totalPresentKeys,
    totalPossibleKeys,
    totalBytes,
    categories,
  };
}

/** Captures selected categories from storage into a validated, checksummed backup envelope. */
export function createSaveBackupEnvelope(
  storage: StorageLike,
  selectedCategories: readonly SaveBackupCategoryId[] = ALL_BACKUP_CATEGORY_IDS,
  createdAt = new Date().toISOString(),
): SaveBackupEnvelope {
  const uniqueCats = Array.from(
    new Set(selectedCategories.filter((id) => CATEGORY_BY_ID.has(id))),
  );
  const entries: Record<string, string> = {};

  for (const catId of uniqueCats) {
    const def = CATEGORY_BY_ID.get(catId);
    if (!def) continue;
    for (const key of def.keys) {
      const val = storage.getItem(key);
      if (val !== null) {
        entries[key] = val;
      }
    }
  }

  return {
    format: SAVE_BACKUP_FORMAT,
    version: SAVE_BACKUP_SCHEMA_VERSION,
    createdAt,
    app: 'STRIKEVECTOR',
    categories: uniqueCats,
    entries,
    checksum: computeEntriesChecksum(entries),
  };
}

export function serializeSaveBackupJson(envelope: SaveBackupEnvelope): string {
  return JSON.stringify(envelope, null, 2);
}

export function encodeSaveBackupCode(envelope: SaveBackupEnvelope): string {
  return `${SAVE_BACKUP_PREFIX}${toBase64Url(JSON.stringify(envelope))}`;
}

export function buildBackupFilename(isoTimestamp = new Date().toISOString()): string {
  const datePart = isoTimestamp.slice(0, 10).replace(/[^0-9-]/g, '') || 'backup';
  return `strikevector-backup-${datePart}.json`;
}

function emptyCategoryCounts(): Record<SaveBackupCategoryId, number> {
  return {
    core: 0,
    vectormon: 0,
    arcade: 0,
    bongo: 0,
    prefs: 0,
  };
}

/**
 * Parses and strictly validates either a pretty/minified JSON backup file
 * or a compact `SVBK1:` base64url backup string.
 */
export function parseSaveBackupInput(rawInput: string): ParseBackupResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Backup input is empty.' };
  }
  if (getUtf8ByteLength(trimmed) > MAX_SAVE_BACKUP_BYTES) {
    return { ok: false, error: 'Backup payload exceeds the 4 MB safety limit.' };
  }

  let jsonText = trimmed;
  if (trimmed.startsWith(SAVE_BACKUP_PREFIX)) {
    const encoded = trimmed.slice(SAVE_BACKUP_PREFIX.length).replace(/\s+/g, '');
    if (!encoded) {
      return { ok: false, error: 'Backup code is missing payload data.' };
    }
    try {
      jsonText = fromBase64Url(encoded);
    } catch {
      return { ok: false, error: 'Could not decode SVBK1 backup code.' };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON or SVBK1 code.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup envelope must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.format !== SAVE_BACKUP_FORMAT) {
    return { ok: false, error: 'Unrecognized backup format (expected strikevector_backup).' };
  }
  if (obj.version !== SAVE_BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup version (${String(obj.version ?? 'unknown')}).`,
    };
  }
  if (!obj.entries || typeof obj.entries !== 'object' || Array.isArray(obj.entries)) {
    return { ok: false, error: 'Backup envelope is missing entries data.' };
  }

  const cleanEntries: Record<string, string> = {};
  const categoryCounts = emptyCategoryCounts();
  let bytes = 0;

  for (const [key, val] of Object.entries(obj.entries as Record<string, unknown>)) {
    const catId = KEY_TO_CATEGORY.get(key);
    if (!catId) {
      return { ok: false, error: `Backup contains unrecognized key "${key}".` };
    }
    if (typeof val !== 'string') {
      return { ok: false, error: `Backup value for "${key}" must be a string.` };
    }
    cleanEntries[key] = val;
    categoryCounts[catId]++;
    bytes += getUtf8ByteLength(val);
  }

  const expectedChecksum = computeEntriesChecksum(cleanEntries);
  if (typeof obj.checksum !== 'string' || obj.checksum.toLowerCase() !== expectedChecksum) {
    return {
      ok: false,
      error: 'Backup checksum mismatch — file may be corrupted or modified.',
    };
  }

  const rawCats = Array.isArray(obj.categories)
    ? obj.categories.filter(
        (c): c is SaveBackupCategoryId =>
          typeof c === 'string' && CATEGORY_BY_ID.has(c as SaveBackupCategoryId),
      )
    : [];
  const presentCats = ALL_BACKUP_CATEGORY_IDS.filter((id) => categoryCounts[id] > 0);
  const categories = Array.from(new Set([...rawCats, ...presentCats]));
  const createdAt =
    typeof obj.createdAt === 'string' && obj.createdAt.length > 0 && obj.createdAt.length <= 64
      ? obj.createdAt
      : new Date().toISOString();

  const envelope: SaveBackupEnvelope = {
    format: SAVE_BACKUP_FORMAT,
    version: SAVE_BACKUP_SCHEMA_VERSION,
    createdAt,
    app: 'STRIKEVECTOR',
    categories,
    entries: cleanEntries,
    checksum: expectedChecksum,
  };

  return {
    ok: true,
    envelope,
    categoryCounts,
    entryCount: Object.keys(cleanEntries).length,
    bytes,
  };
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function smartMergeEntryValue(key: string, localRaw: string, incomingRaw: string): string {
  const localJson = safeParseJson<Record<string, unknown>>(localRaw);
  const incomingJson = safeParseJson<Record<string, unknown>>(incomingRaw);
  if (!localJson || !incomingJson) {
    return incomingRaw;
  }

  if (key === 'strikevector_records_v1') {
    const merged = mergeLocalRecords(localJson as unknown as LocalRecords, incomingJson);
    return JSON.stringify(merged);
  }

  if (key === 'strikevector_boss_compendium_v1') {
    const localComp = localJson as unknown as BossCompendiumState;
    const incomingComp = incomingJson as unknown as BossCompendiumState;
    const compactIncoming: CompactBossCompendiumCloud = compactBossCompendium(incomingComp);
    const merged = mergeBossCompendium(localComp, compactIncoming);
    return JSON.stringify(merged);
  }

  if (key === 'strikevector_rhythm_scores_v1') {
    const merged = mergeRhythmScores(localJson as unknown as RhythmScoreMap, incomingJson);
    return JSON.stringify(merged);
  }

  if (key === 'strikevector_vectormon_save_v1') {
    const merged = mergeVectormonSaves(
      localJson.version === 1 ? (localJson as unknown as VectormonSaveData) : null,
      incomingJson,
    );
    return merged ? JSON.stringify(merged) : incomingRaw;
  }

  if (key === 'strikevector_vampire_survivors_v1') {
    const merged = mergeVampireSurvivorsSave(localJson, incomingJson);
    return JSON.stringify(merged);
  }

  if (
    key === 'strikevector_boss_play_v1' ||
    key === 'strikevector_vector_chess_v1' ||
    key === 'strikevector_brawl_records_v1' ||
    key === 'strikevector_core_siege_v1'
  ) {
    const subKeyMap: Record<string, string> = {
      strikevector_boss_play_v1: 'bossPlay',
      strikevector_vector_chess_v1: 'vectorChess',
      strikevector_brawl_records_v1: 'brawl',
      strikevector_core_siege_v1: 'coreSiege',
    };
    const subKey = subKeyMap[key]!;
    const merged = mergeExtraModes({ [subKey]: localJson }, { [subKey]: incomingJson });
    return JSON.stringify(merged[subKey] ?? incomingJson);
  }

  if (key === 'strikevector_bongo_boss_v1') {
    const localClicks =
      typeof localJson.totalClicks === 'number' ? localJson.totalClicks : 0;
    const incomingClicks =
      typeof incomingJson.totalClicks === 'number' ? incomingJson.totalClicks : 0;
    const primary = incomingClicks >= localClicks ? incomingJson : localJson;
    const secondary = incomingClicks >= localClicks ? localJson : incomingJson;
    const mergedUnlocked = Array.from(
      new Set([
        ...(Array.isArray(secondary.unlockedCosmetics) ? secondary.unlockedCosmetics : []),
        ...(Array.isArray(primary.unlockedCosmetics) ? primary.unlockedCosmetics : []),
      ]),
    );
    return JSON.stringify({
      ...primary,
      totalClicks: Math.max(localClicks, incomingClicks),
      ...(mergedUnlocked.length > 0 ? { unlockedCosmetics: mergedUnlocked } : {}),
    });
  }

  if (key === 'strikevector_latent_drift_v1') {
    const num = (obj: Record<string, unknown>, k: string) =>
      typeof obj[k] === 'number' && Number.isFinite(obj[k]) ? (obj[k] as number) : 0;
    const axiomMap = new Map<string, Record<string, unknown>>();
    const ingest = (rawList: unknown) => {
      if (!Array.isArray(rawList)) return;
      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        const seedCode = typeof rec.seedCode === 'string' ? rec.seedCode : '';
        if (!seedCode) continue;
        const existing = axiomMap.get(seedCode);
        if (!existing) {
          axiomMap.set(seedCode, rec);
          continue;
        }
        const recScore = num(rec, 'score');
        const exScore = num(existing, 'score');
        const recVictory = Boolean(rec.victory);
        const exVictory = Boolean(existing.victory);
        if (recScore > exScore || (recScore === exScore && recVictory && !exVictory)) {
          axiomMap.set(seedCode, { ...rec, victory: recVictory || exVictory });
        } else if (recVictory && !exVictory) {
          axiomMap.set(seedCode, { ...existing, victory: true });
        }
      }
    };
    ingest(localJson.axioms);
    ingest(incomingJson.axioms);
    const mergedAxioms = Array.from(axiomMap.values())
      .sort((a, b) => num(b, 'score') - num(a, 'score'))
      .slice(0, 12);
    return JSON.stringify({
      bestScore: Math.max(num(localJson, 'bestScore'), num(incomingJson, 'bestScore')),
      bestMovement: Math.max(num(localJson, 'bestMovement'), num(incomingJson, 'bestMovement')),
      totalRuns: Math.max(num(localJson, 'totalRuns'), num(incomingJson, 'totalRuns')),
      totalClears: Math.max(num(localJson, 'totalClears'), num(incomingJson, 'totalClears')),
      totalPolygons: Math.max(num(localJson, 'totalPolygons'), num(incomingJson, 'totalPolygons')),
      totalHarmonics: Math.max(num(localJson, 'totalHarmonics'), num(incomingJson, 'totalHarmonics')),
      axioms: mergedAxioms,
    });
  }

  if (key === 'strikevector_ova_showcase_v1') {
    const unionStr = (a: unknown, b: unknown): string[] =>
      Array.from(
        new Set([
          ...(Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []),
          ...(Array.isArray(b) ? b.filter((x): x is string => typeof x === 'string') : []),
        ]),
      );
    return JSON.stringify({
      ...incomingJson,
      favorites: unionStr(localJson.favorites, incomingJson.favorites),
      unlockBannerSeen: Boolean(localJson.unlockBannerSeen || incomingJson.unlockBannerSeen),
    });
  }

  if (key === 'strikevector_gundam_save_v1') {
    const num = (obj: Record<string, unknown>, k: string) =>
      typeof obj[k] === 'number' && Number.isFinite(obj[k]) ? (obj[k] as number) : 0;
    const unionStr = (a: unknown, b: unknown): string[] =>
      Array.from(
        new Set([
          ...(Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []),
          ...(Array.isArray(b) ? b.filter((x): x is string => typeof x === 'string') : []),
        ]),
      );
    const localUpdated = num(localJson, 'updatedAtMs');
    const incomingUpdated = num(incomingJson, 'updatedAtMs');
    const primary = incomingUpdated >= localUpdated ? incomingJson : localJson;
    const secondary = incomingUpdated >= localUpdated ? localJson : incomingJson;

    const mergedGetGauges: Record<string, number> = {};
    for (const src of [secondary.getGauges, primary.getGauges]) {
      if (src && typeof src === 'object') {
        for (const [uid, val] of Object.entries(src as Record<string, unknown>)) {
          if (typeof val === 'number' && Number.isFinite(val)) {
            mergedGetGauges[uid] = Math.max(mergedGetGauges[uid] ?? 0, Math.min(100, Math.round(val)));
          }
        }
      }
    }

    const rankOrder: Record<string, number> = { C: 1, B: 2, A: 3, S: 4 };
    const mergedScenarios: Record<string, Record<string, unknown>> = {};
    for (const src of [secondary.completedScenarios, primary.completedScenarios]) {
      if (!src || typeof src !== 'object') continue;
      for (const [sid, rawRec] of Object.entries(src as Record<string, unknown>)) {
        if (!rawRec || typeof rawRec !== 'object') continue;
        const rec = rawRec as Record<string, unknown>;
        const ex = mergedScenarios[sid];
        if (!ex) {
          mergedScenarios[sid] = { ...rec };
          continue;
        }
        const exRank = typeof ex.bestRank === 'string' ? ex.bestRank : 'C';
        const recRank = typeof rec.bestRank === 'string' ? rec.bestRank : 'C';
        mergedScenarios[sid] = {
          ...ex,
          scenarioId: sid,
          bestRank: (rankOrder[recRank] ?? 1) > (rankOrder[exRank] ?? 1) ? recRank : exRank,
          bestTimeSec: Math.min(
            num(ex, 'bestTimeSec') || 99999,
            num(rec, 'bestTimeSec') || 99999,
          ),
          bestIntegrityPct: Math.max(num(ex, 'bestIntegrityPct'), num(rec, 'bestIntegrityPct')),
          highScore: Math.max(num(ex, 'highScore'), num(rec, 'highScore')),
          clears: Math.max(num(ex, 'clears'), num(rec, 'clears')),
        };
      }
    }

    const mergedPilots: Record<string, Record<string, unknown>> = {};
    for (const src of [secondary.pilots, primary.pilots]) {
      if (!src || typeof src !== 'object') continue;
      for (const [pid, rawPilot] of Object.entries(src as Record<string, unknown>)) {
        if (!rawPilot || typeof rawPilot !== 'object') continue;
        const p = rawPilot as Record<string, unknown>;
        const ex = mergedPilots[pid];
        if (!ex) {
          mergedPilots[pid] = { ...p };
          continue;
        }
        const pLv = num(p, 'level');
        const exLv = num(ex, 'level');
        const higher = pLv > exLv || (pLv === exLv && num(p, 'xp') >= num(ex, 'xp')) ? p : ex;
        mergedPilots[pid] = {
          ...higher,
          sorties: Math.max(num(ex, 'sorties'), num(p, 'sorties')),
          kills: Math.max(num(ex, 'kills'), num(p, 'kills')),
        };
      }
    }

    const partMap = new Map<string, Record<string, unknown>>();
    for (const rawList of [secondary.partsInventory, primary.partsInventory]) {
      if (!Array.isArray(rawList)) continue;
      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        if (typeof rec.instanceId === 'string') {
          partMap.set(rec.instanceId, rec);
        }
      }
    }

    const loadoutMap = new Map<string, Record<string, unknown>>();
    for (const rawList of [secondary.loadouts, primary.loadouts]) {
      if (!Array.isArray(rawList)) continue;
      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        if (typeof rec.loadoutId === 'string') {
          loadoutMap.set(rec.loadoutId, rec);
        }
      }
    }

    const dispatchMap = new Map<string, Record<string, unknown>>();
    for (const rawList of [secondary.dispatches, primary.dispatches]) {
      if (!Array.isArray(rawList)) continue;
      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        if (typeof rec.dispatchId !== 'string') continue;
        const ex = dispatchMap.get(rec.dispatchId);
        if (!ex) {
          dispatchMap.set(rec.dispatchId, { ...rec });
        } else {
          dispatchMap.set(rec.dispatchId, {
            ...ex,
            ...rec,
            claimed: Boolean(ex.claimed) || Boolean(rec.claimed),
          });
        }
      }
    }

    const mergedBridgeCrew =
      primary.bridgeCrew && typeof primary.bridgeCrew === 'object'
        ? primary.bridgeCrew
        : secondary.bridgeCrew;

    return JSON.stringify({
      ...primary,
      schemaVersion: 1,
      credits: Math.max(num(localJson, 'credits'), num(incomingJson, 'credits')),
      alloyBank: Math.max(num(localJson, 'alloyBank'), num(incomingJson, 'alloyBank')),
      totalVictories: Math.max(num(localJson, 'totalVictories'), num(incomingJson, 'totalVictories')),
      totalKills: Math.max(num(localJson, 'totalKills'), num(incomingJson, 'totalKills')),
      totalFpsHeroKills: Math.max(num(localJson, 'totalFpsHeroKills'), num(incomingJson, 'totalFpsHeroKills')),
      unlockedTimelines: unionStr(secondary.unlockedTimelines, primary.unlockedTimelines),
      unlockedUnits: unionStr(secondary.unlockedUnits, primary.unlockedUnits),
      masteredExSkills: unionStr(secondary.masteredExSkills, primary.masteredExSkills),
      ownedCartridges: unionStr(secondary.ownedCartridges, primary.ownedCartridges),
      getGauges: mergedGetGauges,
      completedScenarios: mergedScenarios,
      pilots: mergedPilots,
      partsInventory: Array.from(partMap.values()),
      loadouts: Array.from(loadoutMap.values()),
      ...(mergedBridgeCrew ? { bridgeCrew: mergedBridgeCrew } : {}),
      dispatches: Array.from(dispatchMap.values()),
      updatedAtMs: Math.max(localUpdated, incomingUpdated),
    });
  }

  return incomingRaw;
}

/**
 * Applies a validated backup envelope to storage for the selected categories.
 * In `merge` mode, progress-bearing saves are merged to preserve the best stats and unions.
 * In `replace` mode, existing keys in selected categories are replaced cleanly with the backup.
 */
export function applySaveBackupEnvelope(
  storage: StorageLike,
  envelope: SaveBackupEnvelope,
  mode: SaveImportMode,
  selectedCategories: readonly SaveBackupCategoryId[] = ALL_BACKUP_CATEGORY_IDS,
): ApplyBackupResult {
  const allowedCats = new Set(
    selectedCategories.filter((id) => CATEGORY_BY_ID.has(id)),
  );
  let appliedKeys = 0;
  let mergedKeys = 0;
  let removedKeys = 0;
  let skippedKeys = 0;

  if (mode === 'replace') {
    for (const catId of allowedCats) {
      const def = CATEGORY_BY_ID.get(catId);
      if (!def) continue;
      for (const key of def.keys) {
        if (Object.prototype.hasOwnProperty.call(envelope.entries, key)) {
          storage.setItem(key, envelope.entries[key]!);
          appliedKeys++;
        } else if (storage.getItem(key) !== null) {
          storage.removeItem(key);
          removedKeys++;
        }
      }
    }
    return {
      appliedKeys,
      mergedKeys,
      removedKeys,
      skippedKeys,
      categories: Array.from(allowedCats),
    };
  }

  // Merge mode: never wipe keys missing from the backup; smart-merge progress records.
  for (const [key, incomingRaw] of Object.entries(envelope.entries)) {
    const catId = KEY_TO_CATEGORY.get(key);
    if (!catId || !allowedCats.has(catId)) {
      skippedKeys++;
      continue;
    }
    const existingRaw = storage.getItem(key);
    if (existingRaw === null) {
      storage.setItem(key, incomingRaw);
      appliedKeys++;
    } else {
      const mergedVal = smartMergeEntryValue(key, existingRaw, incomingRaw);
      storage.setItem(key, mergedVal);
      appliedKeys++;
      if (mergedVal !== incomingRaw) {
        mergedKeys++;
      }
    }
  }

  return {
    appliedKeys,
    mergedKeys,
    removedKeys,
    skippedKeys,
    categories: Array.from(allowedCats),
  };
}

/** Removes all saved keys belonging to the selected backup categories. */
export function resetSaveCategories(
  storage: StorageLike,
  selectedCategories: readonly SaveBackupCategoryId[],
): number {
  let removed = 0;
  const uniqueCats = new Set(selectedCategories.filter((id) => CATEGORY_BY_ID.has(id)));
  for (const catId of uniqueCats) {
    const def = CATEGORY_BY_ID.get(catId);
    if (!def) continue;
    for (const key of def.keys) {
      if (storage.getItem(key) !== null) {
        storage.removeItem(key);
        removed++;
      }
    }
  }
  return removed;
}

import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { loadBossCompendium } from '../game/bossCatalog';
import { loadRecords } from '../game/storage';
import type { VectormonSaveData } from '../game/vectormonTypes';
import { loadVectormonSummary, RHYTHM_SCORES_KEY, type RhythmScoreMap } from './crossModeProfile';
import { auth, db, handleFirestoreError, isFirestoreConfigured, OperationType } from './firebase';
import {
  CLOUD_SAVE_SCHEMA_VERSION,
  compactBossCompendium,
  compactVectormonSave,
  mergeBossCompendium,
  mergeCloudSavePayloads,
  mergeLocalRecords,
  mergeRhythmScores,
  mergeVampireSurvivorsSave,
  mergeVectormonSaves,
  sanitizeCloudSavePayload,
  validateCloudSavePayload,
  type CloudSavePayload,
} from './cloudSaveLogic';
import { defaultNicknameFromUser } from './leaderboardLogic';

const VECTORMON_SAVE_KEY = 'strikevector_vectormon_save_v1';
const VS_SAVE_KEY = 'strikevector_vampire_survivors_v1';
const RECORDS_KEY = 'strikevector_records_v1';
const COMPENDIUM_KEY = 'strikevector_boss_compendium_v1';
const CLOUD_META_KEY = 'strikevector_cloud_save_meta_v1';

const SETTINGS_KEYS = [
  'graphicsQuality',
  'menuTheme',
  'displaySettings',
  'mmtm',
  'keyBindings',
  'gamepadProfiles',
  'mutators',
] as const;

const LOCAL_STORAGE_KEY_MAP: Record<(typeof SETTINGS_KEYS)[number], string> = {
  graphicsQuality: 'strikevector_graphics_quality',
  menuTheme: 'strikevector_menu_theme_v1',
  displaySettings: 'strikevector_display_settings_v1',
  mmtm: 'strikevector_mmtm_v1',
  keyBindings: 'strikevector_key_bindings_v1',
  gamepadProfiles: 'strikevector_gamepad_profiles_v1',
  mutators: 'strikevector_mutators_v1',
};

const EXTRA_MODE_KEY_MAP = {
  bossPlay: 'strikevector_boss_play_v1',
  vectorChess: 'strikevector_vector_chess_v1',
  brawl: 'strikevector_brawl_records_v1',
  coreSiege: 'strikevector_core_siege_v1',
} as const;

export interface CloudSaveMeta {
  lastSyncedAtIso: string;
  lastSyncedUid: string;
  bossCount: number;
  vmBadges: number;
  vmCaught: number;
}

export interface CloudSaveSyncResult {
  status: 'synced' | 'offline' | 'unauthenticated' | 'error';
  message: string;
  meta?: CloudSaveMeta;
  mergedPayload?: CloudSavePayload;
}

function readJsonStorage<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCloudSaveMeta(): CloudSaveMeta | null {
  return readJsonStorage<CloudSaveMeta>(CLOUD_META_KEY);
}

function saveCloudSaveMeta(meta: CloudSaveMeta): void {
  writeJsonStorage(CLOUD_META_KEY, meta);
}

export function buildLocalCloudSavePayload(uid: string, fallbackCallsign: string): CloudSavePayload {
  const records = loadRecords();
  const compendium = loadBossCompendium();
  const rhythmScores = readJsonStorage<RhythmScoreMap>(RHYTHM_SCORES_KEY) ?? {};
  const vectormonRaw = readJsonStorage<VectormonSaveData>(VECTORMON_SAVE_KEY);
  const vsRaw = readJsonStorage<Record<string, unknown>>(VS_SAVE_KEY) ?? {};
  const callsignRaw =
    (typeof window !== 'undefined' && window.localStorage?.getItem('strikevector_callsign')) ||
    fallbackCallsign;

  const settings: Record<string, unknown> = {
    muted: records.muted,
    reducedFlashing: records.reducedFlashing,
    difficulty: records.difficulty,
  };
  for (const key of SETTINGS_KEYS) {
    const lsKey = LOCAL_STORAGE_KEY_MAP[key];
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage?.getItem(lsKey) : null;
      if (!raw) continue;
      if (key === 'graphicsQuality') {
        settings[key] = raw;
      } else {
        settings[key] = JSON.parse(raw);
      }
    } catch {
      // skip corrupt setting entry
    }
  }

  const extraModes: Record<string, unknown> = {};
  for (const [key, lsKey] of Object.entries(EXTRA_MODE_KEY_MAP)) {
    const parsed = readJsonStorage<Record<string, unknown>>(lsKey);
    if (parsed && typeof parsed === 'object') {
      extraModes[key] = parsed;
    }
  }

  return sanitizeCloudSavePayload({
    uid,
    schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
    callsign: callsignRaw,
    clientUpdatedAtMs: Date.now(),
    records: records as unknown as Record<string, unknown>,
    bossCompendium: compactBossCompendium(compendium),
    rhythmScores,
    vectormon: compactVectormonSave(vectormonRaw),
    vampireSurvivors: vsRaw,
    settings,
    extraModes,
  });
}

export function applyCloudSaveToLocalStorage(merged: CloudSavePayload): void {
  const localRecords = loadRecords();
  const nextRecords = mergeLocalRecords(localRecords, merged.records);
  writeJsonStorage(RECORDS_KEY, nextRecords);

  const localComp = loadBossCompendium();
  const nextComp = mergeBossCompendium(localComp, merged.bossCompendium);
  writeJsonStorage(COMPENDIUM_KEY, nextComp);

  const localRhythm = readJsonStorage<RhythmScoreMap>(RHYTHM_SCORES_KEY) ?? {};
  writeJsonStorage(RHYTHM_SCORES_KEY, mergeRhythmScores(localRhythm, merged.rhythmScores));

  const localVm = readJsonStorage<VectormonSaveData>(VECTORMON_SAVE_KEY);
  const nextVm = mergeVectormonSaves(localVm, merged.vectormon);
  if (nextVm) {
    writeJsonStorage(VECTORMON_SAVE_KEY, nextVm);
  }

  const localVs = readJsonStorage<Record<string, unknown>>(VS_SAVE_KEY);
  const nextVs = mergeVampireSurvivorsSave(localVs, merged.vampireSurvivors);
  if (Object.keys(nextVs).length > 0) {
    writeJsonStorage(VS_SAVE_KEY, nextVs);
  }

  for (const key of SETTINGS_KEYS) {
    const val = merged.settings?.[key];
    if (val === undefined || val === null) continue;
    const lsKey = LOCAL_STORAGE_KEY_MAP[key];
    try {
      if (key === 'graphicsQuality' && typeof val === 'string') {
        window.localStorage.setItem(lsKey, val);
      } else {
        window.localStorage.setItem(lsKey, JSON.stringify(val));
      }
    } catch {
      // ignore storage errors
    }
  }

  for (const [key, lsKey] of Object.entries(EXTRA_MODE_KEY_MAP)) {
    const val = merged.extraModes?.[key];
    if (val && typeof val === 'object') {
      writeJsonStorage(lsKey, val);
    }
  }

  try {
    if (merged.callsign && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('strikevector_callsign', merged.callsign);
    }
  } catch {
    // ignore
  }
}

function docToCloudPayload(uid: string, data: Record<string, unknown>): CloudSavePayload {
  const updatedMs =
    typeof data.clientUpdatedAtMs === 'number'
      ? data.clientUpdatedAtMs
      : data.updatedAt instanceof Timestamp
        ? data.updatedAt.toMillis()
        : 0;

  return sanitizeCloudSavePayload({
    uid,
    schemaVersion: typeof data.schemaVersion === 'number' ? data.schemaVersion : 1,
    callsign: typeof data.callsign === 'string' ? data.callsign : 'VectorFighter',
    clientUpdatedAtMs: updatedMs,
    records: (data.records as Record<string, unknown>) ?? {},
    bossCompendium: (data.bossCompendium as CloudSavePayload['bossCompendium']) ?? {
      selectedAvatarBossId: null,
      defeatedIds: [],
      defeatedKills: {},
      menuEasterEggs: [],
    },
    rhythmScores: (data.rhythmScores as RhythmScoreMap) ?? {},
    vectormon: (data.vectormon as Record<string, unknown>) ?? {},
    vampireSurvivors: (data.vampireSurvivors as Record<string, unknown>) ?? {},
    settings: (data.settings as Record<string, unknown>) ?? {},
    extraModes: (data.extraModes as Record<string, unknown>) ?? {},
  });
}

/**
 * Bidirectional smart sync: pulls `/playerSaves/{uid}`, monotonically merges
 * unlocks/bests/Vectormon progress so nothing is ever lost, writes back to
 * localStorage and Firestore, and degrades cleanly when offline.
 */
export async function syncCloudSave(direction: 'merge' | 'pull' = 'merge'): Promise<CloudSaveSyncResult> {
  if (!isFirestoreConfigured()) {
    return {
      status: 'offline',
      message: 'Cloud saves unavailable — local device storage remains active.',
    };
  }

  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    return {
      status: 'unauthenticated',
      message: 'Sign in with Google to sync progress across devices.',
    };
  }

  const path = `playerSaves/${user.uid}`;
  const saveRef = doc(db, 'playerSaves', user.uid);
  const fallbackName = defaultNicknameFromUser(user.email, user.displayName);
  const localPayload = buildLocalCloudSavePayload(user.uid, fallbackName);

  let cloudSnap;
  try {
    cloudSnap = await getDoc(saveRef);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged structured FirestoreErrorInfo; return graceful offline fallback
      }
      return {
        status: 'offline',
        message: 'Cloud save rules are awaiting deployment on this Firebase project. Local progress is safe.',
      };
    }
    return {
      status: 'error',
      message: 'Could not reach cloud save right now. Local progress is untouched.',
    };
  }

  const cloudExists = cloudSnap.exists();
  const cloudPayload = cloudExists
    ? docToCloudPayload(user.uid, cloudSnap.data() as Record<string, unknown>)
    : null;

  if (direction === 'pull' && !cloudPayload) {
    return {
      status: 'offline',
      message: 'No cloud backup found yet — use Sync Now to upload this device.',
    };
  }

  const mergedRaw = cloudPayload
    ? mergeCloudSavePayloads(localPayload, cloudPayload, user.uid)
    : localPayload;
  const validated = validateCloudSavePayload(mergedRaw);
  if (!validated.ok) {
    return {
      status: 'error',
      message: validated.error,
    };
  }

  // Always apply merged progress locally so device stays up to date
  applyCloudSaveToLocalStorage(validated.data);

  if (direction === 'merge') {
    try {
      if (cloudExists) {
        await updateDoc(saveRef, {
          schemaVersion: validated.data.schemaVersion,
          callsign: validated.data.callsign,
          clientUpdatedAtMs: validated.data.clientUpdatedAtMs,
          records: validated.data.records,
          bossCompendium: validated.data.bossCompendium,
          rhythmScores: validated.data.rhythmScores,
          vectormon: validated.data.vectormon,
          vampireSurvivors: validated.data.vampireSurvivors,
          settings: validated.data.settings,
          extraModes: validated.data.extraModes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(saveRef, {
          ...validated.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      try {
        handleFirestoreError(error, cloudExists ? OperationType.UPDATE : OperationType.CREATE, path);
      } catch {
        // Logged structured FirestoreErrorInfo
      }
      return {
        status: 'offline',
        message: 'Merged cloud backup locally, but could not upload updates right now.',
        mergedPayload: validated.data,
      };
    }
  }

  const vmSummary = loadVectormonSummary();
  const meta: CloudSaveMeta = {
    lastSyncedAtIso: new Date().toISOString(),
    lastSyncedUid: user.uid,
    bossCount: validated.data.bossCompendium.defeatedIds.length,
    vmBadges: vmSummary.badges,
    vmCaught: vmSummary.caughtDex,
  };
  saveCloudSaveMeta(meta);

  return {
    status: 'synced',
    message:
      direction === 'pull'
        ? `Restored & merged backup (${meta.bossCount} bosses · ${meta.vmBadges} badges).`
        : `Cloud backup synced (${meta.bossCount} bosses · ${meta.vmBadges} badges).`,
    meta,
    mergedPayload: validated.data,
  };
}

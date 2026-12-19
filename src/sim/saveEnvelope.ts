/**
 * HD-2D Overhaul — Phase 6 Versioned Save Envelope, Checksums & Rollback-Safe Migrations
 * (`src/sim/saveEnvelope.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/10-save-migrations-checksums-and-fuzz-testing.md`.
 * Builds on `SaveEnvelope`, `createSaveEnvelope`, `validateSaveEnvelope`, and
 * `computeFnv1aChecksum` from `src/sim/contracts.ts`.
 */

import {
  computeFnv1aChecksum,
  createSaveEnvelope,
  validateSaveEnvelope,
  type SaveEnvelope,
  type SaveMigrationFn,
} from './contracts.ts';

/** Minimal key-value storage contract compatible with `localStorage` and in-memory test doubles. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Safe-deletion redirects for retired/renamed map IDs so players saved in a
 * removed map never soft-lock on load (Guide 10 §2).
 */
export const DEPRECATED_MAP_REDIRECTS: Readonly<Record<string, string>> = {
  old_beta_town: 'town_1',
  starter_town: 'town_1',
  test_arena: 'town_1',
  route_0: 'route_1',
};

/** Safe-deletion alias map for renamed items/equipment IDs. */
export const ITEM_ALIAS_TABLE: Readonly<Record<string, string>> = {
  old_potion: 'potion',
  hyper_ball: 'ultra_ball',
  basic_orb: 'vector_ball',
};

/**
 * Resolve a map ID through `DEPRECATED_MAP_REDIRECTS` and verify membership in
 * `validMapIds`, falling back cleanly to `fallbackMapId` if unknown.
 */
export function resolveSafeMapId(
  rawMapId: unknown,
  validMapIds: ReadonlySet<string> | Readonly<Record<string, unknown>>,
  fallbackMapId = 'town_1',
): string {
  const has = (id: string): boolean =>
    validMapIds instanceof Set ? validMapIds.has(id) : Object.prototype.hasOwnProperty.call(validMapIds, id);

  if (typeof rawMapId === 'string' && rawMapId.length > 0) {
    if (has(rawMapId)) return rawMapId;
    const redirected = DEPRECATED_MAP_REDIRECTS[rawMapId];
    if (redirected && has(redirected)) return redirected;
  }
  return fallbackMapId;
}

/** Resolve an item ID through `ITEM_ALIAS_TABLE`, preserving unknown IDs unless a catalog is given. */
export function resolveSafeItemId(
  rawItemId: string,
  catalogIds?: ReadonlySet<string>,
): string | null {
  const mapped = ITEM_ALIAS_TABLE[rawItemId] ?? rawItemId;
  if (!catalogIds) return mapped;
  return catalogIds.has(mapped) ? mapped : null;
}

export interface SavePipelineOptions<TData> {
  key: string;
  currentSchemaVersion: number;
  appVersion: string;
  /** Pure forward-only migration functions keyed by SOURCE version (`1` migrates `v1 -> v2`). */
  migrations?: Readonly<Record<number, SaveMigrationFn>>;
  /** Runtime validator/sanitizer invoked after checksum check & migrations. */
  validateAndSanitize: (payload: unknown) => TData;
  /** Optional adapter recognizing legacy unwrapped JSON saved prior to `SaveEnvelope`. */
  legacyAdapter?: (rawParsed: unknown) => { fromVersion: number; payload: unknown } | null;
  nowIso?: () => string;
}

export type SaveLoadStatus =
  | 'empty'
  | 'ok'
  | 'migrated'
  | 'recovered_backup'
  | 'future_version'
  | 'corrupt';

export interface SaveLoadResult<TData> {
  status: SaveLoadStatus;
  data: TData | null;
  schemaVersion?: number;
  warning?: string;
}

export interface SaveWriteResult {
  ok: boolean;
  checksum?: string;
  blockedByFutureVersion?: boolean;
  error?: string;
}

export function getBackupKey(key: string): string {
  return `${key}.bak`;
}

export function getTempKey(key: string): string {
  return `${key}.tmp`;
}

function isEnvelopeShape(value: unknown): value is SaveEnvelope<unknown> {
  if (!value || typeof value !== 'object') return false;
  return 'schemaVersion' in value && 'checksum' in value && 'payload' in value;
}

function runMigrationChain(
  startVersion: number,
  targetVersion: number,
  initialPayload: unknown,
  migrations: Readonly<Record<number, SaveMigrationFn>> = {},
): unknown {
  let current = initialPayload;
  for (let v = startVersion; v < targetVersion; v += 1) {
    const fn = migrations[v];
    if (fn) {
      current = fn(current);
    }
  }
  return current;
}

function writeAtomicEnvelope<TData>(
  storage: StorageLike,
  key: string,
  envelope: SaveEnvelope<TData>,
): boolean {
  const tmpKey = getTempKey(key);
  try {
    const serialized = JSON.stringify(envelope);
    storage.setItem(tmpKey, serialized);
    // Verify read-back integrity before promoting temp -> live key.
    const readBack = storage.getItem(tmpKey);
    if (readBack !== null && readBack !== serialized) {
      storage.removeItem(tmpKey);
      return false;
    }
    storage.setItem(key, serialized);
    storage.removeItem(tmpKey);
    return true;
  } catch {
    try {
      storage.removeItem(tmpKey);
    } catch {
      // ignore cleanup error
    }
    return false;
  }
}

function tryLoadBackup<TData>(
  storage: StorageLike,
  opts: SavePipelineOptions<TData>,
): { ok: true; data: TData; schemaVersion: number } | { ok: false } {
  let bakRaw: string | null = null;
  try {
    bakRaw = storage.getItem(getBackupKey(opts.key));
  } catch {
    return { ok: false };
  }
  if (!bakRaw) return { ok: false };

  let parsed: unknown;
  try {
    parsed = JSON.parse(bakRaw);
  } catch {
    return { ok: false };
  }

  try {
    if (isEnvelopeShape(parsed)) {
      const check = validateSaveEnvelope(parsed, opts.currentSchemaVersion);
      if (!check.ok) return { ok: false };
      const migrated = runMigrationChain(
        parsed.schemaVersion,
        opts.currentSchemaVersion,
        parsed.payload,
        opts.migrations,
      );
      const data = opts.validateAndSanitize(migrated);
      return { ok: true, data, schemaVersion: opts.currentSchemaVersion };
    }
    if (opts.legacyAdapter) {
      const legacy = opts.legacyAdapter(parsed);
      if (legacy) {
        const migrated = runMigrationChain(
          legacy.fromVersion,
          opts.currentSchemaVersion,
          legacy.payload,
          opts.migrations,
        );
        const data = opts.validateAndSanitize(migrated);
        return { ok: true, data, schemaVersion: opts.currentSchemaVersion };
      }
    }
  } catch {
    return { ok: false };
  }
  return { ok: false };
}

/**
 * Load, checksum-verify, migrate forward, and sanitize a persisted save record.
 * - Rejects `schemaVersion > currentSchemaVersion` without overwriting newer saves.
 * - Copies raw bytes to `${key}.bak` before any migration.
 * - Falls back automatically to `${key}.bak` on corrupt JSON or checksum mismatch.
 */
export function loadSaveWithEnvelope<TData>(
  storage: StorageLike | null | undefined,
  opts: SavePipelineOptions<TData>,
): SaveLoadResult<TData> {
  if (!storage) {
    return { status: 'empty', data: null };
  }

  const nowIso = opts.nowIso ?? (() => new Date().toISOString());
  let raw: string | null = null;
  try {
    raw = storage.getItem(opts.key);
  } catch {
    return { status: 'corrupt', data: null, warning: 'Unable to read storage key.' };
  }

  if (!raw) {
    // Check if an interrupted write left a valid backup snapshot behind.
    const backup = tryLoadBackup(storage, opts);
    if (backup.ok) {
      const env = createSaveEnvelope(
        backup.data,
        opts.currentSchemaVersion,
        opts.appVersion,
        nowIso(),
        'recovered_from_backup',
      );
      writeAtomicEnvelope(storage, opts.key, env);
      return {
        status: 'recovered_backup',
        data: backup.data,
        schemaVersion: backup.schemaVersion,
        warning: 'Primary save was missing; restored from backup snapshot.',
      };
    }
    return { status: 'empty', data: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const backup = tryLoadBackup(storage, opts);
    if (backup.ok) {
      return {
        status: 'recovered_backup',
        data: backup.data,
        schemaVersion: backup.schemaVersion,
        warning: 'Primary save JSON was corrupt; restored from backup snapshot.',
      };
    }
    return { status: 'corrupt', data: null, warning: 'Primary save JSON was corrupt and no valid backup existed.' };
  }

  // Case 1: Modern SaveEnvelope
  if (isEnvelopeShape(parsed)) {
    const validation = validateSaveEnvelope(parsed, opts.currentSchemaVersion);
    if (validation.status === 'future_version') {
      return {
        status: 'future_version',
        data: null,
        schemaVersion: parsed.schemaVersion,
        warning: validation.reason ?? 'Update required to load this newer save.',
      };
    }
    if (!validation.ok) {
      const backup = tryLoadBackup(storage, opts);
      if (backup.ok) {
        return {
          status: 'recovered_backup',
          data: backup.data,
          schemaVersion: backup.schemaVersion,
          warning: `${validation.reason ?? 'Checksum failed'}; restored from backup snapshot.`,
        };
      }
      return {
        status: 'corrupt',
        data: null,
        warning: validation.reason ?? 'Save validation failed and no valid backup existed.',
      };
    }

    // Forward-only migration chain (snapshot raw bytes to .bak first!)
    if (parsed.schemaVersion < opts.currentSchemaVersion) {
      try {
        storage.setItem(getBackupKey(opts.key), raw);
      } catch {
        // continue best-effort
      }
      try {
        const migratedPayload = runMigrationChain(
          parsed.schemaVersion,
          opts.currentSchemaVersion,
          parsed.payload,
          opts.migrations,
        );
        const sanitized = opts.validateAndSanitize(migratedPayload);
        const nextEnv = createSaveEnvelope(
          sanitized,
          opts.currentSchemaVersion,
          opts.appVersion,
          nowIso(),
          `pre_migration_v${parsed.schemaVersion}`,
        );
        writeAtomicEnvelope(storage, opts.key, nextEnv);
        return {
          status: 'migrated',
          data: sanitized,
          schemaVersion: opts.currentSchemaVersion,
        };
      } catch (err) {
        const backup = tryLoadBackup(storage, opts);
        if (backup.ok) {
          return {
            status: 'recovered_backup',
            data: backup.data,
            schemaVersion: backup.schemaVersion,
            warning: 'Migration failed; restored from backup snapshot.',
          };
        }
        return {
          status: 'corrupt',
          data: null,
          warning: err instanceof Error ? err.message : 'Migration failed.',
        };
      }
    }

    try {
      const sanitized = opts.validateAndSanitize(parsed.payload);
      return {
        status: 'ok',
        data: sanitized,
        schemaVersion: parsed.schemaVersion,
      };
    } catch (err) {
      const backup = tryLoadBackup(storage, opts);
      if (backup.ok) {
        return {
          status: 'recovered_backup',
          data: backup.data,
          schemaVersion: backup.schemaVersion,
          warning: 'Save payload failed sanitization; restored from backup snapshot.',
        };
      }
      return {
        status: 'corrupt',
        data: null,
        warning: err instanceof Error ? err.message : 'Invalid save payload.',
      };
    }
  }

  // Case 2: Legacy unwrapped raw save -> wrap & migrate into SaveEnvelope
  if (opts.legacyAdapter) {
    const legacy = opts.legacyAdapter(parsed);
    if (legacy) {
      try {
        storage.setItem(getBackupKey(opts.key), raw);
      } catch {
        // ignore backup error
      }
      try {
        const migratedPayload = runMigrationChain(
          legacy.fromVersion,
          opts.currentSchemaVersion,
          legacy.payload,
          opts.migrations,
        );
        const sanitized = opts.validateAndSanitize(migratedPayload);
        const nextEnv = createSaveEnvelope(
          sanitized,
          opts.currentSchemaVersion,
          opts.appVersion,
          nowIso(),
          `legacy_v${legacy.fromVersion}`,
        );
        writeAtomicEnvelope(storage, opts.key, nextEnv);
        return {
          status: 'migrated',
          data: sanitized,
          schemaVersion: opts.currentSchemaVersion,
        };
      } catch (err) {
        return {
          status: 'corrupt',
          data: null,
          warning: err instanceof Error ? err.message : 'Legacy save migration failed.',
        };
      }
    }
  }

  const backup = tryLoadBackup(storage, opts);
  if (backup.ok) {
    return {
      status: 'recovered_backup',
      data: backup.data,
      schemaVersion: backup.schemaVersion,
      warning: 'Unrecognized save format; restored from backup snapshot.',
    };
  }
  return { status: 'corrupt', data: null, warning: 'Unrecognized save format.' };
}

/**
 * Atomically persist `data` inside a checksummed `SaveEnvelope`, rolling the
 * previous valid save into `${key}.bak` and refusing to overwrite newer schemas.
 */
export function saveWithEnvelope<TData>(
  storage: StorageLike | null | undefined,
  opts: Pick<SavePipelineOptions<TData>, 'key' | 'currentSchemaVersion' | 'appVersion' | 'nowIso'>,
  data: TData,
): SaveWriteResult {
  if (!storage) {
    return { ok: false, error: 'Storage unavailable' };
  }

  // Never overwrite a newer schema save or clobber a good backup with corrupt bytes.
  try {
    const existingRaw = storage.getItem(opts.key);
    if (existingRaw) {
      let existingOk = false;
      try {
        const parsed = JSON.parse(existingRaw) as unknown;
        if (isEnvelopeShape(parsed)) {
          const check = validateSaveEnvelope(parsed, opts.currentSchemaVersion);
          if (check.status === 'future_version') {
            return {
              ok: false,
              blockedByFutureVersion: true,
              error: check.reason ?? 'Refusing to overwrite newer save schema.',
            };
          }
          existingOk = check.ok;
        } else {
          existingOk = Boolean(parsed && typeof parsed === 'object');
        }
      } catch {
        existingOk = false;
      }
      if (existingOk) {
        storage.setItem(getBackupKey(opts.key), existingRaw);
      }
    }
  } catch {
    // continue write attempt
  }

  const nowIso = opts.nowIso ?? (() => new Date().toISOString());
  const envelope = createSaveEnvelope(
    data,
    opts.currentSchemaVersion,
    opts.appVersion,
    nowIso(),
  );
  const wrote = writeAtomicEnvelope(storage, opts.key, envelope);
  if (!wrote) {
    return { ok: false, error: 'Atomic save write failed' };
  }
  return { ok: true, checksum: computeFnv1aChecksum(data) };
}

/** Remove live save, temp swap key, and rolling backup snapshot cleanly. */
export function clearSaveWithEnvelope(
  storage: StorageLike | null | undefined,
  key: string,
): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
    storage.removeItem(getTempKey(key));
    storage.removeItem(getBackupKey(key));
  } catch {
    // ignore storage errors
  }
}

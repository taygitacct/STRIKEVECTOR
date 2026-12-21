import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Download,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALL_BACKUP_CATEGORY_IDS,
  SAVE_BACKUP_CATEGORIES,
  applySaveBackupEnvelope,
  buildBackupFilename,
  createSaveBackupEnvelope,
  encodeSaveBackupCode,
  formatSaveBytes,
  inspectLocalSaveSnapshot,
  parseSaveBackupInput,
  resetSaveCategories,
  serializeSaveBackupJson,
  type SaveBackupCategoryId,
  type SaveBackupEnvelope,
  type SaveImportMode,
} from '../game/saveBackup';

interface SaveBackupHubProps {
  isSouthParkActive?: boolean;
  isReducedFlashing?: boolean;
}

interface PendingPreview {
  envelope: SaveBackupEnvelope;
  categoryCounts: Record<SaveBackupCategoryId, number>;
  entryCount: number;
  bytes: number;
  sourceLabel: string;
}

/**
 * Nintendo Switch–styled Data Management panel featuring a clean storage bar,
 * hairline-divided save category rows, JSON/SVBK1 export & import controls,
 * checksum-verified preview with Merge/Replace toggle, and two-step inline reset.
 */
export function SaveBackupHub({
  isSouthParkActive = false,
}: SaveBackupHubProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedCats, setSelectedCats] = useState<SaveBackupCategoryId[]>(
    () => [...ALL_BACKUP_CATEGORY_IDS],
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pending, setPending] = useState<PendingPreview | null>(null);
  const [importMode, setImportMode] = useState<SaveImportMode>('merge');
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
    suggestReload?: boolean;
  } | null>(null);

  const snapshot = useMemo(() => {
    void refreshTick;
    if (typeof window === 'undefined') {
      return {
        totalPresentKeys: 0,
        totalPossibleKeys: 0,
        totalBytes: 0,
        categories: SAVE_BACKUP_CATEGORIES.map((c) => ({
          id: c.id,
          label: c.label,
          description: c.description,
          accentHex: c.accentHex,
          presentKeys: 0,
          totalKeys: c.keys.length,
          bytes: 0,
        })),
      };
    }
    return inspectLocalSaveSnapshot(window.localStorage);
  }, [refreshTick]);

  const selectedSet = useMemo(() => new Set(selectedCats), [selectedCats]);
  const selectedPresentKeys = useMemo(
    () =>
      snapshot.categories
        .filter((c) => selectedSet.has(c.id))
        .reduce((sum, c) => sum + c.presentKeys, 0),
    [snapshot.categories, selectedSet],
  );

  const toggleCategory = (id: SaveBackupCategoryId) => {
    setConfirmReset(false);
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectAllCategories = () => {
    setConfirmReset(false);
    setSelectedCats([...ALL_BACKUP_CATEGORY_IDS]);
  };

  const selectNoCategories = () => {
    setConfirmReset(false);
    setSelectedCats([]);
  };

  const handleExportJson = () => {
    if (selectedCats.length === 0 || typeof window === 'undefined') return;
    const env = createSaveBackupEnvelope(window.localStorage, selectedCats);
    const json = serializeSaveBackupJson(env);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildBackupFilename(env.createdAt);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMessage({
      tone: 'success',
      text: `Exported ${Object.keys(env.entries).length} saved entries (${formatSaveBytes(json.length)}) to ${a.download}.`,
    });
  };

  const handleCopyCode = async () => {
    if (selectedCats.length === 0 || typeof window === 'undefined') return;
    const env = createSaveBackupEnvelope(window.localStorage, selectedCats);
    const code = encodeSaveBackupCode(env);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
      setStatusMessage({
        tone: 'success',
        text: `Copied SVBK1 backup code (${Object.keys(env.entries).length} entries · ${formatSaveBytes(code.length)}).`,
      });
    } catch {
      setPasteOpen(true);
      setPasteText(code);
      setStatusMessage({
        tone: 'success',
        text: 'Clipboard unavailable — your SVBK1 backup code is ready in the box below to copy manually.',
      });
    }
  };

  const handleValidateRawInput = (raw: string, sourceLabel: string) => {
    const parsed = parseSaveBackupInput(raw);
    if (!parsed.ok) {
      setPending(null);
      setStatusMessage({ tone: 'error', text: parsed.error });
      return;
    }
    setPending({
      envelope: parsed.envelope,
      categoryCounts: parsed.categoryCounts,
      entryCount: parsed.entryCount,
      bytes: parsed.bytes,
      sourceLabel,
    });
    setImportMode('merge');
    setConfirmReset(false);
    setStatusMessage(null);
    const presentIds = ALL_BACKUP_CATEGORY_IDS.filter((id) => parsed.categoryCounts[id] > 0);
    if (presentIds.length > 0) {
      setSelectedCats(presentIds);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleValidateRawInput(content, file.name);
    };
    reader.onerror = () => {
      setStatusMessage({ tone: 'error', text: 'Failed to read the selected backup file.' });
    };
    reader.readAsText(file);
  };

  const handleApplyBackup = () => {
    if (!pending || selectedCats.length === 0 || typeof window === 'undefined') return;
    const result = applySaveBackupEnvelope(
      window.localStorage,
      pending.envelope,
      importMode,
      selectedCats,
    );
    setPending(null);
    setPasteOpen(false);
    setPasteText('');
    setRefreshTick((t) => t + 1);
    const parts = [`Applied ${result.appliedKeys} key${result.appliedKeys === 1 ? '' : 's'}`];
    if (result.mergedKeys > 0) parts.push(`merged ${result.mergedKeys}`);
    if (result.removedKeys > 0) parts.push(`cleared ${result.removedKeys}`);
    setStatusMessage({
      tone: 'success',
      text: `${parts.join(' · ')}. Reload to refresh all active mode states.`,
      suggestReload: true,
    });
  };

  const handleConfirmReset = () => {
    if (selectedCats.length === 0 || typeof window === 'undefined') return;
    const removed = resetSaveCategories(window.localStorage, selectedCats);
    setConfirmReset(false);
    setPending(null);
    setRefreshTick((t) => t + 1);
    setStatusMessage({
      tone: 'success',
      text: `Cleared ${removed} saved entr${removed === 1 ? 'y' : 'ies'} across ${selectedCats.length} categor${selectedCats.length === 1 ? 'y' : 'ies'}. Reload to apply cleanly.`,
      suggestReload: true,
    });
  };

  const barSegments = useMemo(() => {
    if (snapshot.totalBytes <= 0) return [];
    let cursor = 0;
    return snapshot.categories
      .filter((c) => c.bytes > 0)
      .map((c) => {
        const pct = Math.max(1.8, (c.bytes / snapshot.totalBytes) * 100);
        const start = cursor;
        cursor = Math.min(100, cursor + pct);
        return {
          id: c.id,
          x: start,
          width: Math.max(0.5, cursor - start),
          color: isSouthParkActive ? '#cbd5e1' : c.accentHex,
        };
      });
  }, [snapshot, isSouthParkActive]);

  const formattedBackupDate = useMemo(() => {
    if (!pending) return '';
    const d = new Date(pending.envelope.createdAt);
    if (Number.isNaN(d.getTime())) return pending.envelope.createdAt;
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [pending]);

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.txt,application/json,text/plain"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Switch-style System Storage Capacity Bar */}
      <div className="space-y-2.5 border-b border-slate-800/80 pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-white">Local Save Storage</div>
            <div className="mt-0.5 font-mono-num text-xs text-slate-400">
              {snapshot.totalPresentKeys} of {snapshot.totalPossibleKeys} slots used ·{' '}
              <span className="text-slate-200 font-semibold">
                {formatSaveBytes(snapshot.totalBytes)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAllCategories}
              className="rounded-full border border-slate-700/90 bg-slate-900 px-3.5 py-1 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white cursor-pointer transition-colors"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={selectNoCategories}
              className="rounded-full border border-slate-800 bg-transparent px-3.5 py-1 text-xs font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200 cursor-pointer transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900"
          aria-hidden="true"
        >
          {barSegments.map((seg) => (
            <rect
              key={seg.id}
              x={seg.x}
              y={0}
              width={seg.width}
              height={6}
              fill={seg.color}
            />
          ))}
        </svg>
      </div>

      {/* Hairline-divided Save Category Rows (Switch Manage Software style) */}
      <div>
        <div className="mb-1 text-xs font-semibold text-slate-400">
          Included Categories ({selectedCats.length}/{snapshot.categories.length})
        </div>
        <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
          {snapshot.categories.map((cat) => {
            const isSelected = selectedSet.has(cat.id);
            const incomingCount = pending?.categoryCounts[cat.id] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleCategory(cat.id)}
                className={`group flex w-full items-center justify-between gap-4 rounded-lg px-2 py-3.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900/45 text-white hover:bg-slate-900/75'
                    : 'text-slate-400 hover:bg-slate-900/40 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? isSouthParkActive
                          ? 'border-slate-200 bg-slate-200 text-slate-950'
                          : 'border-sky-400 bg-sky-400 text-slate-950'
                        : 'border-slate-600 bg-transparent text-transparent group-hover:border-slate-400'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>

                  <svg viewBox="0 0 8 8" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
                    <circle
                      cx={4}
                      cy={4}
                      r={4}
                      fill={isSouthParkActive ? '#cbd5e1' : cat.accentHex}
                    />
                  </svg>

                  <div className="min-w-0">
                    <div className="text-sm font-semibold leading-tight truncate">
                      {cat.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400 truncate">
                      {cat.description}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right font-mono-num">
                  <div className="text-xs font-semibold text-slate-200">
                    {formatSaveBytes(cat.bytes)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {cat.presentKeys}/{cat.totalKeys}
                    {pending && incomingCount > 0 && (
                      <span className="ml-1.5 text-emerald-300">+{incomingCount}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Console Action Pills (Export / Copy / Import / Paste) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          disabled={selectedCats.length === 0 || selectedPresentKeys === 0}
          onClick={handleExportJson}
          className={`flex h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
            isSouthParkActive
              ? 'bg-slate-200 text-slate-950 hover:bg-white'
              : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
          }`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="truncate">Export .json</span>
        </button>

        <button
          type="button"
          disabled={selectedCats.length === 0 || selectedPresentKeys === 0}
          onClick={() => void handleCopyCode()}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900 px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          {copiedCode ? (
            <Check className="h-4 w-4 shrink-0 text-emerald-300" />
          ) : (
            <ClipboardCopy className="h-4 w-4 shrink-0 text-sky-300" />
          )}
          <span className="truncate">{copiedCode ? 'Copied!' : 'Copy Code'}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900 px-4 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
        >
          <Upload className="h-4 w-4 shrink-0 text-emerald-300" />
          <span className="truncate">Import File</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPasteOpen((prev) => !prev);
            setStatusMessage(null);
          }}
          className={`flex h-11 items-center justify-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors cursor-pointer ${
            pasteOpen
              ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
              : 'border-slate-700/90 bg-slate-900 text-slate-100 hover:border-slate-500 hover:bg-slate-800'
          }`}
        >
          <ClipboardPaste className="h-4 w-4 shrink-0" />
          <span className="truncate">Paste Code</span>
        </button>
      </div>

      {/* Collapsible SVBK1 / JSON Paste Drawer */}
      {pasteOpen && (
        <div className="rounded-2xl border border-slate-800 bg-[#0d1017] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Paste SVBK1 backup code or JSON
            </span>
            <button
              type="button"
              onClick={() => {
                setPasteOpen(false);
                setPasteText('');
              }}
              className="rounded-full px-3 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-slate-100 cursor-pointer"
            >
              Close
            </button>
          </div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="SVBK1:eyJmb3JtYXQiOi..."
            rows={3}
            className="w-full resize-none rounded-xl border border-slate-800 bg-[#07090d] px-3.5 py-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={() => handleValidateRawInput(pasteText, 'Pasted Backup')}
              className="h-9 rounded-full bg-emerald-400 px-5 text-xs font-bold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              Validate Backup
            </button>
          </div>
        </div>
      )}

      {/* Validated Import Preview */}
      {pending && (
        <div className="rounded-2xl border border-emerald-400/40 bg-emerald-950/20 p-4 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-emerald-100 truncate">
                  Verified Backup · {pending.sourceLabel}
                </div>
                <div className="font-mono-num text-[11px] text-emerald-200/75">
                  {pending.entryCount} entries · {formatSaveBytes(pending.bytes)} ·{' '}
                  {formattedBackupDate} · #{pending.envelope.checksum}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="rounded-full px-3 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-900 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-slate-700/90 bg-slate-950/80 p-1">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  importMode === 'merge'
                    ? 'bg-emerald-400/20 text-emerald-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Merge (Best of Both)
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  importMode === 'replace'
                    ? 'bg-amber-400/20 text-amber-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Replace Selected
              </button>
            </div>

            <button
              type="button"
              disabled={selectedCats.length === 0}
              onClick={handleApplyBackup}
              className={`h-9 rounded-full px-5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
                importMode === 'replace'
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
              }`}
            >
              {importMode === 'replace' ? 'Replace & Restore' : 'Merge & Restore'}
            </button>
          </div>

          {importMode === 'replace' && (
            <p className="text-xs text-amber-200/85">
              Replace overwrites the selected categories above with this snapshot and clears slots not present in the backup.
            </p>
          )}
        </div>
      )}

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs ${
            statusMessage.tone === 'error'
              ? 'border-rose-400/45 bg-rose-950/30 text-rose-100'
              : 'border-emerald-400/40 bg-emerald-950/25 text-emerald-100'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            {statusMessage.tone === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-emerald-300" />
            )}
            <span>{statusMessage.text}</span>
          </span>
          {statusMessage.suggestReload && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-400 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-300 cursor-pointer shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reload Now</span>
            </button>
          )}
        </div>
      )}

      {/* Switch-style Delete Save Data Row (Two-Step Inline Confirmation) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-200">
            Checksum-Verified Local Backups
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Internal sync metadata and cheat flags are excluded automatically.
          </div>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-rose-300">
              Clear {selectedPresentKeys} slot{selectedPresentKeys === 1 ? '' : 's'}?
            </span>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 rounded-full border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="h-9 rounded-full bg-rose-500 px-4 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
            >
              Delete Data
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={selectedCats.length === 0 || selectedPresentKeys === 0}
            onClick={() => setConfirmReset(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 text-xs font-semibold text-rose-200 hover:border-rose-400/70 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Selected</span>
          </button>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Download,
  Flame,
  Hammer,
  Layers,
  Play,
  Plus,
  Save,
  Share2,
  Square,
  Trash2,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  FORGE_ARCHITECTURES,
  FORGE_LIGHT_KINDS,
  FORGE_STARTER_BOSSES,
  createDefaultForgeArena,
  createForgeItemId,
  decodeForgeShareCode,
  encodeForgeShareCode,
  loadSavedForgeArenas,
  saveForgeArenas,
  type ForgeArenaDef,
  type ForgeHazard,
  type ForgeLightAnchor,
  type ForgePlatform,
} from '../game/arenaForgeLogic';
import {
  getUnlockedBossEntries,
  loadBossCompendium,
} from '../game/bossCatalog';
import { ALL_MUSIC_CATALOG } from '../game/musicCatalog';
import { ARENA_HEIGHT, ARENA_WIDTH, STAGE_THEMES } from '../game/stages';
import type { StageArchitectureKind, StageLightAnchorKind } from '../game/types';
import type { AudioEngine } from '../game/audio';

type SelectionRef =
  | { kind: 'platform'; id: string }
  | { kind: 'hazard'; id: string }
  | { kind: 'light'; id: string }
  | { kind: 'player_spawn' }
  | { kind: 'boss_spawn' }
  | null;

type DragState = {
  ref: NonNullable<SelectionRef>;
  mode: 'move' | 'resize';
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
};

interface ArenaForgeShellProps {
  audio: AudioEngine | null;
  reducedFlashing?: boolean;
  onPlayArena: (arena: ForgeArenaDef) => void;
  onClose: () => void;
}

function toHexCss(color: number): string {
  return `#${Math.max(0, Math.min(0xffffff, Math.floor(color))).toString(16).padStart(6, '0')}`;
}

function snap10(n: number): number {
  return Math.round(n / 10) * 10;
}

export function ArenaForgeShell({
  audio,
  reducedFlashing = false,
  onPlayArena,
  onClose,
}: ArenaForgeShellProps) {
  const [savedArenas, setSavedArenas] = useState<ForgeArenaDef[]>(() => loadSavedForgeArenas());
  const [arena, setArena] = useState<ForgeArenaDef>(() => {
    const list = loadSavedForgeArenas();
    return list[0] ? structuredClone(list[0]) : createDefaultForgeArena();
  });
  const [selection, setSelection] = useState<SelectionRef>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [snapGrid, setSnapGrid] = useState(true);
  const [bossQuery, setBossQuery] = useState('');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const unlockedBosses = useMemo(() => {
    const comp = loadBossCompendium();
    return getUnlockedBossEntries(comp).filter((e) => e.kind !== 'easter_egg');
  }, []);

  const bossOptions = useMemo(() => {
    const q = bossQuery.trim().toLowerCase();
    const starters = FORGE_STARTER_BOSSES.map((b) => ({
      id: b.id,
      name: b.name,
      sub: b.title,
      accentHex: b.accentHex,
    }));
    const vault = unlockedBosses.map((b) => ({
      id: b.id,
      name: b.name,
      sub: b.sourceLabel,
      accentHex: b.accentHex,
    }));
    return [...starters, ...vault].filter(
      (b) => !q || `${b.name} ${b.sub}`.toLowerCase().includes(q),
    );
  }, [bossQuery, unlockedBosses]);

  const activePalette = STAGE_THEMES[arena.themeIndex % STAGE_THEMES.length] ?? STAGE_THEMES[0];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => {
      setStatusMsg((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (previewPlaying && audio) {
        audio.setBossThemeOverride(null);
      }
    };
  }, [audio, previewPlaying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'Escape') {
        if (shareModalOpen) {
          setShareModalOpen(false);
        } else {
          onClose();
        }
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        if (selection.kind === 'platform') {
          setArena((prev) => ({
            ...prev,
            platforms: prev.platforms.filter((p) => p.id !== selection.id),
          }));
          setSelection(null);
        } else if (selection.kind === 'hazard') {
          setArena((prev) => ({
            ...prev,
            hazards: prev.hazards.filter((h) => h.id !== selection.id),
          }));
          setSelection(null);
        } else if (selection.kind === 'light') {
          setArena((prev) => ({
            ...prev,
            lightAnchors: prev.lightAnchors.filter((l) => l.id !== selection.id),
          }));
          setSelection(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, selection, shareModalOpen]);

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const inv = pt.matrixTransform(ctm.inverse());
    return { x: inv.x, y: inv.y };
  };

  const startDrag = (
    e: React.PointerEvent,
    ref: NonNullable<SelectionRef>,
    mode: 'move' | 'resize',
    origX: number,
    origY: number,
    origW = 0,
  ) => {
    e.stopPropagation();
    setSelection(ref);
    const pt = toSvgCoords(e.clientX, e.clientY);
    dragRef.current = { ref, mode, startX: pt.x, startY: pt.y, origX, origY, origW };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    const dx = pt.x - d.startX;
    const dy = pt.y - d.startY;
    const norm = (n: number) => (snapGrid ? snap10(n) : Math.round(n));

    setArena((prev) => {
      if (d.ref.kind === 'player_spawn') {
        return {
          ...prev,
          playerSpawn: {
            x: Math.max(60, Math.min(ARENA_WIDTH - 60, norm(d.origX + dx))),
            y: prev.floorY,
          },
        };
      }
      if (d.ref.kind === 'boss_spawn') {
        return {
          ...prev,
          bossSpawn: {
            x: Math.max(80, Math.min(ARENA_WIDTH - 80, norm(d.origX + dx))),
            y: prev.floorY,
          },
        };
      }
      if (d.ref.kind === 'platform') {
        const targetId = d.ref.id;
        return {
          ...prev,
          platforms: prev.platforms.map((p) => {
            if (p.id !== targetId) return p;
            if (d.mode === 'resize') {
              return { ...p, w: Math.max(64, Math.min(ARENA_WIDTH - p.x, norm(d.origW + dx))) };
            }
            return {
              ...p,
              x: Math.max(0, Math.min(ARENA_WIDTH - p.w, norm(d.origX + dx))),
              y: Math.max(120, Math.min(prev.floorY - 36, norm(d.origY + dy))),
            };
          }),
        };
      }
      if (d.ref.kind === 'hazard') {
        const targetId = d.ref.id;
        return {
          ...prev,
          hazards: prev.hazards.map((h) => {
            if (h.id !== targetId) return h;
            if (d.mode === 'resize') {
              return { ...h, w: Math.max(48, Math.min(420, norm(d.origW + dx))) };
            }
            return {
              ...h,
              x: Math.max(0, Math.min(ARENA_WIDTH - h.w, norm(d.origX + dx))),
              y: Math.max(140, Math.min(prev.floorY, norm(d.origY + dy))),
            };
          }),
        };
      }
      if (d.ref.kind === 'light') {
        const targetId = d.ref.id;
        return {
          ...prev,
          lightAnchors: prev.lightAnchors.map((l) =>
            l.id !== targetId
              ? l
              : {
                  ...l,
                  x: Math.max(24, Math.min(ARENA_WIDTH - 24, norm(d.origX + dx))),
                  y: Math.max(48, Math.min(prev.floorY + 8, norm(d.origY + dy))),
                },
          ),
        };
      }
      return prev;
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const addPlatform = () => {
    if (arena.platforms.length >= 14) {
      notify('Platform limit reached (14 max).');
      return;
    }
    const plat: ForgePlatform = {
      id: createForgeItemId('plat'),
      x: 560,
      y: 440,
      w: 240,
      h: 16,
      oneWay: true,
    };
    setArena((prev) => ({ ...prev, platforms: [...prev.platforms, plat] }));
    setSelection({ kind: 'platform', id: plat.id });
  };

  const addHazard = () => {
    if (arena.hazards.length >= 10) {
      notify('Hazard limit reached (10 max).');
      return;
    }
    const haz: ForgeHazard = {
      id: createForgeItemId('haz'),
      x: 610,
      y: arena.floorY,
      w: 140,
      interval: 4.5,
      damage: 14,
    };
    setArena((prev) => ({ ...prev, hazards: [...prev.hazards, haz] }));
    setSelection({ kind: 'hazard', id: haz.id });
  };

  const addLight = (kind: StageLightAnchorKind = 'brazier') => {
    if (arena.lightAnchors.length >= 14) {
      notify('Light anchor limit reached (14 max).');
      return;
    }
    const meta = FORGE_LIGHT_KINDS.find((k) => k.id === kind) ?? FORGE_LIGHT_KINDS[0];
    const light: ForgeLightAnchor = {
      id: createForgeItemId('lt'),
      x: 680,
      y: 320,
      kind,
      color: meta.defaultColor,
      radius: meta.defaultRadius,
      intensity: 0.85,
    };
    setArena((prev) => ({ ...prev, lightAnchors: [...prev.lightAnchors, light] }));
    setSelection({ kind: 'light', id: light.id });
  };

  const handleSave = () => {
    const stamped = { ...arena, updatedAt: Date.now() };
    const next = [stamped, ...savedArenas.filter((a) => a.id !== stamped.id)].slice(0, 24);
    setArena(stamped);
    setSavedArenas(next);
    saveForgeArenas(next);
    notify(`Saved "${stamped.name}"`);
  };

  const handleDeleteSaved = (id: string) => {
    const remaining = savedArenas.filter((a) => a.id !== id);
    const next = remaining.length > 0 ? remaining : [createDefaultForgeArena()];
    setSavedArenas(next);
    saveForgeArenas(next);
    if (arena.id === id) {
      setArena(structuredClone(next[0]));
      setSelection(null);
    }
    notify('Arena removed.');
  };

  const handleCopyShareCode = async () => {
    const code = encodeForgeShareCode(arena);
    try {
      await navigator.clipboard.writeText(code);
      notify('Share code copied to clipboard!');
    } catch {
      setImportText(code);
      setShareModalOpen(true);
    }
  };

  const handleImportCode = () => {
    const parsed = decodeForgeShareCode(importText);
    if (!parsed) {
      notify('Invalid share code or JSON spec.');
      return;
    }
    setArena(parsed);
    setSelection(null);
    setShareModalOpen(false);
    setImportText('');
    notify(`Imported "${parsed.name}"`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(arena, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${arena.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'forge-arena'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported JSON file.');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = decodeForgeShareCode(String(reader.result ?? ''));
      if (!parsed) {
        notify('Invalid Arena JSON file.');
        return;
      }
      setArena(parsed);
      setSelection(null);
      notify(`Loaded "${parsed.name}"`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePreviewMusic = () => {
    if (!audio) return;
    audio.unlock();
    if (previewPlaying) {
      setPreviewPlaying(false);
      audio.setAudioStemState('calm');
      return;
    }
    const found = ALL_MUSIC_CATALOG.find((t) => t.id === arena.musicCatalogId) ?? ALL_MUSIC_CATALOG[0];
    if (found) {
      audio.setAudioStemState('combat');
      if (found.theme === 'arcade') {
        audio.playArcadeTrackAtIndex(found.trackIndex);
      } else {
        audio.setMusicTheme(found.theme, 1, found.trackIndex, false);
      }
      setPreviewPlaying(true);
    }
  };

  const selectedPlatform = selection?.kind === 'platform'
    ? arena.platforms.find((p) => p.id === selection.id) ?? null
    : null;
  const selectedHazard = selection?.kind === 'hazard'
    ? arena.hazards.find((h) => h.id === selection.id) ?? null
    : null;
  const selectedLight = selection?.kind === 'light'
    ? arena.lightAnchors.find((l) => l.id === selection.id) ?? null
    : null;

  const selectedBossInfo =
    bossOptions.find((b) => b.id === arena.bossId) ?? FORGE_STARTER_BOSSES[0];

  const shareCodePreview = useMemo(
    () => (shareModalOpen ? encodeForgeShareCode(arena) : ''),
    [arena, shareModalOpen],
  );

  return (
    <div
      data-sv-menu-overlay="true"
      className={`fixed inset-0 z-40 flex flex-col bg-[#070a12] text-slate-100 select-none ${
        reducedFlashing ? 'sv-reduced-motion' : ''
      }`}
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 min-h-[48px] border-b border-slate-800/90 bg-[#070a12]/95 px-4 py-2 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 text-xs font-semibold text-slate-200 hover:border-amber-400/60 hover:text-amber-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Hammer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold tracking-wide text-white leading-none truncate">
                Arena Forge
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                Drag platforms, lights, hazards & spawns · Play live in WebGL2
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {statusMsg && (
            <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
              {statusMsg}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const fresh = createDefaultForgeArena(`Custom Arena ${savedArenas.length + 1}`);
              setArena(fresh);
              setSelection(null);
            }}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share / Import
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
            title="Export JSON"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
            title="Import JSON"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJsonFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              handleSave();
              onPlayArena(arena);
            }}
            className="flex h-9 items-center gap-2 rounded-lg border border-amber-300/70 bg-gradient-to-b from-amber-400 to-orange-500 px-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Play Arena
          </button>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar: Saved Arenas & Stage Settings */}
        <aside className="w-[270px] shrink-0 overflow-y-auto border-r border-slate-800/80 bg-slate-950/85 p-3.5 space-y-4">
          <section className="space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Arena Setup
            </h2>
            <input
              type="text"
              value={arena.name}
              maxLength={48}
              onChange={(e) => setArena((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Arena name"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <select
                value={arena.architecture}
                onChange={(e) => {
                  const id = e.target.value as StageArchitectureKind;
                  const meta = FORGE_ARCHITECTURES.find((a) => a.id === id);
                  setArena((prev) => ({
                    ...prev,
                    architecture: id,
                    themeIndex: meta?.themeIndex ?? prev.themeIndex,
                    accentHex: meta?.accentHex ?? prev.accentHex,
                  }));
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              >
                {FORGE_ARCHITECTURES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <input
                type="color"
                value={arena.accentHex}
                onChange={(e) => setArena((prev) => ({ ...prev, accentHex: e.target.value }))}
                aria-label="Accent color"
                className="h-8 w-10 cursor-pointer rounded border border-slate-700 bg-slate-900 p-0.5"
              />
            </div>
            <label className="flex items-center justify-between text-[11px] text-slate-300 pt-0.5">
              <span>Snap to 10px Grid</span>
              <input
                type="checkbox"
                checked={snapGrid}
                onChange={(e) => setSnapGrid(e.target.checked)}
                className="accent-amber-400"
              />
            </label>
          </section>

          <section className="space-y-2 border-t border-slate-800/80 pt-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Add Objects
            </h2>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={addPlatform}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-100 hover:border-sky-400/60 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-sky-400" />
                  Platform
                </span>
                <span className="text-[10px] text-slate-400">{arena.platforms.length}/14</span>
              </button>
              <button
                type="button"
                onClick={() => addLight('brazier')}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-100 hover:border-amber-400/60 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  Brazier / Light
                </span>
                <span className="text-[10px] text-slate-400">{arena.lightAnchors.length}/14</span>
              </button>
              <button
                type="button"
                onClick={addHazard}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-100 hover:border-rose-400/60 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-rose-400" />
                  Hazard Vent
                </span>
                <span className="text-[10px] text-slate-400">{arena.hazards.length}/10</span>
              </button>
            </div>
          </section>

          <section className="space-y-2 border-t border-slate-800/80 pt-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Encounter & Audio
            </h2>
            <input
              type="text"
              value={bossQuery}
              onChange={(e) => setBossQuery(e.target.value)}
              placeholder="Filter unlocked bosses..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-white"
            />
            <select
              value={arena.bossId}
              onChange={(e) => setArena((prev) => ({ ...prev, bossId: e.target.value }))}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
            >
              {bossOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} — {b.sub}
                </option>
              ))}
            </select>
            <label className="flex items-center justify-between text-[11px] text-slate-300">
              <span>Minions</span>
              <span className="font-mono text-amber-300">{arena.minionCount}</span>
            </label>
            <input
              type="range"
              min={0}
              max={8}
              value={arena.minionCount}
              onChange={(e) =>
                setArena((prev) => ({ ...prev, minionCount: Number(e.target.value) }))
              }
              className="w-full accent-amber-400"
            />
            <div className="flex items-center gap-1.5">
              <select
                value={arena.musicCatalogId}
                onChange={(e) =>
                  setArena((prev) => ({ ...prev, musicCatalogId: e.target.value }))
                }
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-slate-100"
              >
                <option value="">Default Mode Soundtrack</option>
                {ALL_MUSIC_CATALOG.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.bankLabel})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handlePreviewMusic}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-amber-300 hover:border-amber-400/60 cursor-pointer"
                title={previewPlaying ? 'Stop preview' : 'Preview track'}
              >
                {previewPlaying ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </section>

          <section className="space-y-2 border-t border-slate-800/80 pt-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Saved Arenas ({savedArenas.length})
            </h2>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {savedArenas.map((item) => {
                const isCur = item.id === arena.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-xs ${
                      isCur
                        ? 'border-amber-400/60 bg-amber-500/10 text-amber-100'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setArena(structuredClone(item));
                        setSelection(null);
                      }}
                      className="min-w-0 flex-1 truncate text-left font-medium cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item.id)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>

        {/* Center WYSIWYG Arena Canvas */}
        <main className="flex flex-1 flex-col items-center justify-center bg-[#06080d] p-4 min-w-0 overflow-hidden">
          <div className="relative w-full max-w-[1160px] aspect-[1360/760] overflow-hidden rounded-xl border border-slate-700/80 shadow-2xl">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onClick={() => setSelection(null)}
              className="h-full w-full touch-none"
            >
              <defs>
                <linearGradient id="forgeBgGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={toHexCss(activePalette.bgTop)} />
                  <stop offset="100%" stopColor={toHexCss(activePalette.bgBottom)} />
                </linearGradient>
                {arena.lightAnchors.map((l) => (
                  <radialGradient key={`grad_${l.id}`} id={`forgeLight_${l.id}`}>
                    <stop offset="0%" stopColor={l.color} stopOpacity={Math.min(0.65, l.intensity * 0.6)} />
                    <stop offset="55%" stopColor={l.color} stopOpacity={l.intensity * 0.16} />
                    <stop offset="100%" stopColor={l.color} stopOpacity="0" />
                  </radialGradient>
                ))}
              </defs>

              {/* Background Sky */}
              <rect x="0" y="0" width={ARENA_WIDTH} height={ARENA_HEIGHT} fill="url(#forgeBgGrad)" />

              {/* Subtle Blueprint Grid */}
              <g opacity="0.22">
                {Array.from({ length: 18 }, (_, i) => (
                  <line
                    key={`gx_${i}`}
                    x1={i * 80}
                    y1={0}
                    x2={i * 80}
                    y2={ARENA_HEIGHT}
                    stroke={toHexCss(activePalette.gridColor)}
                    strokeWidth="1"
                  />
                ))}
                {Array.from({ length: 10 }, (_, i) => (
                  <line
                    key={`gy_${i}`}
                    x1={0}
                    y1={i * 80}
                    x2={ARENA_WIDTH}
                    y2={i * 80}
                    stroke={toHexCss(activePalette.gridColor)}
                    strokeWidth="1"
                  />
                ))}
              </g>

              {/* Radiance Light Glows */}
              {arena.lightAnchors.map((l) => (
                <circle
                  key={`glow_${l.id}`}
                  cx={l.x}
                  cy={l.y}
                  r={l.radius * 2.1}
                  fill={`url(#forgeLight_${l.id})`}
                  pointerEvents="none"
                />
              ))}

              {/* Floor */}
              <rect
                x="0"
                y={arena.floorY}
                width={ARENA_WIDTH}
                height={ARENA_HEIGHT - arena.floorY}
                fill={toHexCss(activePalette.floorColor)}
              />
              <line
                x1="0"
                y1={arena.floorY}
                x2={ARENA_WIDTH}
                y2={arena.floorY}
                stroke={arena.accentHex}
                strokeWidth="3"
                opacity="0.85"
              />

              {/* Platforms */}
              {arena.platforms.map((p) => {
                const isSel = selection?.kind === 'platform' && selection.id === p.id;
                return (
                  <g key={p.id}>
                    <rect
                      x={p.x}
                      y={p.y}
                      width={p.w}
                      height={p.h}
                      rx="4"
                      fill={toHexCss(activePalette.platformFill)}
                      stroke={isSel ? '#facc15' : arena.accentHex}
                      strokeWidth={isSel ? 3.5 : 2}
                      className="cursor-move"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => startDrag(e, { kind: 'platform', id: p.id }, 'move', p.x, p.y, p.w)}
                    />
                    {/* Right-edge resize handle */}
                    <rect
                      x={p.x + p.w - 10}
                      y={p.y - 2}
                      width={12}
                      height={p.h + 4}
                      rx="3"
                      fill={isSel ? '#facc15' : '#cbd5e1'}
                      opacity={isSel ? 1 : 0.6}
                      className="cursor-ew-resize"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => startDrag(e, { kind: 'platform', id: p.id }, 'resize', p.x, p.y, p.w)}
                    />
                  </g>
                );
              })}

              {/* Hazards */}
              {arena.hazards.map((h) => {
                const isSel = selection?.kind === 'hazard' && selection.id === h.id;
                return (
                  <g key={h.id}>
                    <rect
                      x={h.x}
                      y={h.y - 12}
                      width={h.w}
                      height={16}
                      rx="3"
                      fill="#f43f5e"
                      opacity="0.82"
                      stroke={isSel ? '#facc15' : '#fda4af'}
                      strokeWidth={isSel ? 3 : 1.5}
                      className="cursor-move"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => startDrag(e, { kind: 'hazard', id: h.id }, 'move', h.x, h.y, h.w)}
                    />
                    <text
                      x={h.x + h.w / 2}
                      y={h.y - 18}
                      fill="#fda4af"
                      fontSize="12"
                      textAnchor="middle"
                      fontWeight="700"
                      pointerEvents="none"
                    >
                      HAZ {h.damage} DMG
                    </text>
                    <rect
                      x={h.x + h.w - 9}
                      y={h.y - 14}
                      width={10}
                      height={20}
                      rx="2"
                      fill={isSel ? '#facc15' : '#fecdd3'}
                      className="cursor-ew-resize"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => startDrag(e, { kind: 'hazard', id: h.id }, 'resize', h.x, h.y, h.w)}
                    />
                  </g>
                );
              })}

              {/* Light Anchors */}
              {arena.lightAnchors.map((l) => {
                const isSel = selection?.kind === 'light' && selection.id === l.id;
                return (
                  <g
                    key={l.id}
                    className="cursor-move"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => startDrag(e, { kind: 'light', id: l.id }, 'move', l.x, l.y)}
                  >
                    <circle
                      cx={l.x}
                      cy={l.y}
                      r={isSel ? 17 : 13}
                      fill={l.color}
                      stroke={isSel ? '#facc15' : '#ffffff'}
                      strokeWidth={isSel ? 3.5 : 1.5}
                    />
                    <text
                      x={l.x}
                      y={l.y - 20}
                      fill="#fef3c7"
                      fontSize="11"
                      fontWeight="700"
                      textAnchor="middle"
                      pointerEvents="none"
                    >
                      {l.kind.replace('_', ' ').toUpperCase()}
                    </text>
                  </g>
                );
              })}

              {/* Player Spawn */}
              <g
                className="cursor-move"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) =>
                  startDrag(e, { kind: 'player_spawn' }, 'move', arena.playerSpawn.x, arena.playerSpawn.y)
                }
              >
                <line
                  x1={arena.playerSpawn.x}
                  y1={arena.floorY - 62}
                  x2={arena.playerSpawn.x}
                  y2={arena.floorY}
                  stroke="#38bdf8"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle
                  cx={arena.playerSpawn.x}
                  cy={arena.floorY - 76}
                  r="14"
                  fill="#0ea5e9"
                  stroke={selection?.kind === 'player_spawn' ? '#facc15' : '#e0f2fe'}
                  strokeWidth="3"
                />
                <text
                  x={arena.playerSpawn.x}
                  y={arena.floorY - 98}
                  fill="#7dd3fc"
                  fontSize="13"
                  fontWeight="800"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  P1 SPAWN
                </text>
              </g>

              {/* Boss Spawn */}
              <g
                className="cursor-move"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) =>
                  startDrag(e, { kind: 'boss_spawn' }, 'move', arena.bossSpawn.x, arena.bossSpawn.y)
                }
              >
                <line
                  x1={arena.bossSpawn.x}
                  y1={arena.floorY - 82}
                  x2={arena.bossSpawn.x}
                  y2={arena.floorY}
                  stroke={selectedBossInfo?.accentHex ?? '#ef4444'}
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <circle
                  cx={arena.bossSpawn.x}
                  cy={arena.floorY - 98}
                  r="19"
                  fill="#7f1d1d"
                  stroke={selection?.kind === 'boss_spawn' ? '#facc15' : (selectedBossInfo?.accentHex ?? '#ef4444')}
                  strokeWidth="3.5"
                />
                <text
                  x={arena.bossSpawn.x}
                  y={arena.floorY - 125}
                  fill="#fecaca"
                  fontSize="13"
                  fontWeight="800"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  BOSS: {(selectedBossInfo?.name ?? 'OVERLORD').toUpperCase()}
                </text>
              </g>
            </svg>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
            <span>Drag objects directly on canvas</span>
            <span>·</span>
            <span>Drag right edge handles to resize platforms & hazards</span>
            <span>·</span>
            <span>Press Delete to remove selected object</span>
          </div>
        </main>

        {/* Right Inspector Panel */}
        <aside className="w-[240px] shrink-0 overflow-y-auto border-l border-slate-800/80 bg-slate-950/85 p-3.5 space-y-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Inspector
          </h2>
          {!selection && (
            <p className="text-xs text-slate-500 leading-relaxed">
              Click any platform, brazier/light, hazard, or spawn marker on the arena canvas to tweak its exact properties.
            </p>
          )}

          {selectedPlatform && (
            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-sky-300">Platform</div>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Width ({selectedPlatform.w}px)</span>
                <input
                  type="range"
                  min={64}
                  max={680}
                  value={selectedPlatform.w}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    setArena((prev) => ({
                      ...prev,
                      platforms: prev.platforms.map((p) =>
                        p.id === selectedPlatform.id ? { ...p, w } : p,
                      ),
                    }));
                  }}
                  className="w-full accent-sky-400"
                />
              </label>
              <label className="flex items-center justify-between text-[11px]">
                <span>One-Way Drop-Through</span>
                <input
                  type="checkbox"
                  checked={selectedPlatform.oneWay}
                  onChange={(e) => {
                    const oneWay = e.target.checked;
                    setArena((prev) => ({
                      ...prev,
                      platforms: prev.platforms.map((p) =>
                        p.id === selectedPlatform.id ? { ...p, oneWay } : p,
                      ),
                    }));
                  }}
                  className="accent-sky-400"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setArena((prev) => ({
                    ...prev,
                    platforms: prev.platforms.filter((p) => p.id !== selectedPlatform.id),
                  }));
                  setSelection(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Platform
              </button>
            </div>
          )}

          {selectedLight && (
            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-amber-300">Light Anchor</div>
              <select
                value={selectedLight.kind}
                onChange={(e) => {
                  const kind = e.target.value as StageLightAnchorKind;
                  const meta = FORGE_LIGHT_KINDS.find((k) => k.id === kind);
                  setArena((prev) => ({
                    ...prev,
                    lightAnchors: prev.lightAnchors.map((l) =>
                      l.id === selectedLight.id
                        ? { ...l, kind, color: meta?.defaultColor ?? l.color }
                        : l,
                    ),
                  }));
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs"
              >
                {FORGE_LIGHT_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center justify-between text-[11px]">
                <span>Glow Color</span>
                <input
                  type="color"
                  value={selectedLight.color}
                  onChange={(e) => {
                    const color = e.target.value;
                    setArena((prev) => ({
                      ...prev,
                      lightAnchors: prev.lightAnchors.map((l) =>
                        l.id === selectedLight.id ? { ...l, color } : l,
                      ),
                    }));
                  }}
                  className="h-6 w-10 rounded border border-slate-700 bg-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Radius ({selectedLight.radius}px)</span>
                <input
                  type="range"
                  min={28}
                  max={200}
                  value={selectedLight.radius}
                  onChange={(e) => {
                    const radius = Number(e.target.value);
                    setArena((prev) => ({
                      ...prev,
                      lightAnchors: prev.lightAnchors.map((l) =>
                        l.id === selectedLight.id ? { ...l, radius } : l,
                      ),
                    }));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">
                  Intensity ({selectedLight.intensity.toFixed(2)})
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.15}
                  step={0.05}
                  value={selectedLight.intensity}
                  onChange={(e) => {
                    const intensity = Number(e.target.value);
                    setArena((prev) => ({
                      ...prev,
                      lightAnchors: prev.lightAnchors.map((l) =>
                        l.id === selectedLight.id ? { ...l, intensity } : l,
                      ),
                    }));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setArena((prev) => ({
                    ...prev,
                    lightAnchors: prev.lightAnchors.filter((l) => l.id !== selectedLight.id),
                  }));
                  setSelection(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Light
              </button>
            </div>
          )}

          {selectedHazard && (
            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-rose-300">Hazard Vent</div>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Width ({selectedHazard.w}px)</span>
                <input
                  type="range"
                  min={48}
                  max={420}
                  value={selectedHazard.w}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    setArena((prev) => ({
                      ...prev,
                      hazards: prev.hazards.map((h) =>
                        h.id === selectedHazard.id ? { ...h, w } : h,
                      ),
                    }));
                  }}
                  className="w-full accent-rose-400"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Damage ({selectedHazard.damage})</span>
                <input
                  type="range"
                  min={4}
                  max={50}
                  value={selectedHazard.damage}
                  onChange={(e) => {
                    const damage = Number(e.target.value);
                    setArena((prev) => ({
                      ...prev,
                      hazards: prev.hazards.map((h) =>
                        h.id === selectedHazard.id ? { ...h, damage } : h,
                      ),
                    }));
                  }}
                  className="w-full accent-rose-400"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Interval ({selectedHazard.interval}s)</span>
                <input
                  type="range"
                  min={1.8}
                  max={12}
                  step={0.2}
                  value={selectedHazard.interval}
                  onChange={(e) => {
                    const interval = Number(e.target.value);
                    setArena((prev) => ({
                      ...prev,
                      hazards: prev.hazards.map((h) =>
                        h.id === selectedHazard.id ? { ...h, interval } : h,
                      ),
                    }));
                  }}
                  className="w-full accent-rose-400"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setArena((prev) => ({
                    ...prev,
                    hazards: prev.hazards.filter((h) => h.id !== selectedHazard.id),
                  }));
                  setSelection(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Hazard
              </button>
            </div>
          )}

          {selection?.kind === 'player_spawn' && (
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-sky-300">Player Spawn</div>
              <div className="text-slate-400 font-mono">X: {arena.playerSpawn.x}px</div>
              <p className="text-[11px] text-slate-500">
                Drag horizontally on the floor line to choose where the player enters.
              </p>
            </div>
          )}

          {selection?.kind === 'boss_spawn' && (
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-rose-300">Boss Spawn</div>
              <div className="text-slate-400 font-mono">X: {arena.bossSpawn.x}px</div>
              <p className="text-[11px] text-slate-500">
                Drag horizontally to stage the boss entrance position.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Share Code / Import Modal */}
      {shareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-950 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-white">Share or Import Arena</h3>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">
                Current Share Code (`SVAF1:`)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareCodePreview}
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-[11px] text-amber-200"
                />
                <button
                  type="button"
                  onClick={handleCopyShareCode}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 text-xs font-semibold text-amber-200 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <label className="text-xs font-semibold text-slate-300">
                Paste Share Code or JSON Spec
              </label>
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Paste SVAF1:... code or Arena Forge JSON"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2.5 font-mono text-[11px] text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShareModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleImportCode}
                  className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 cursor-pointer"
                >
                  Import Arena
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

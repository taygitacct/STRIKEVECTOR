import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Play, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  getCatalogModes,
  stepModeGalleryIndex,
  stepModeGalleryPage,
  type CatalogModeId,
  type ModeCatalogEntry,
  type ModeGalleryNavDirection,
  type ModeGroupId,
} from '../game/modeCatalog';
import { BOSS_PAGE_SIZE, paginateItems } from '../game/bossGalleryHelpers';
import { triggerGamepadRumble } from '../game/gamepadHaptics';
import { findActiveMenuPadIndex, type MinimalGamepadState } from '../lib/gamepadMenuNav';
import { BossPaginationBar } from './BossPaginationBar';
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import { ModeArtSlot } from './ModeArtSlot';
import type { UiSoundId } from '../game/audio';

interface ModeGalleryModalProps {
  open: boolean;
  focusedModeId: CatalogModeId;
  isStaticItch: boolean;
  allBossesUnlocked?: boolean;
  preferredPadIndex?: number | null;
  onFocusMode: (mode: ModeCatalogEntry) => void;
  onLaunchMode: (mode: ModeCatalogEntry) => void;
  onPreviewMode?: (mode: ModeCatalogEntry) => void;
  onUiSound?: (kind: UiSoundId) => void;
  onClose: () => void;
}

type ModeFilterTab = 'all' | ModeGroupId;

const STICK_DEADZONE = 0.45;
const TRIGGER_DEADZONE = 0.45;
const REPEAT_INITIAL_MS = 300;
const REPEAT_INTERVAL_MS = 120;

function isBtnDown(gp: Gamepad, idx: number): boolean {
  const btn = gp.buttons[idx];
  return Boolean(btn && (btn.pressed || btn.value >= TRIGGER_DEADZONE));
}

function readPadDir(gp: Gamepad): ModeGalleryNavDirection | null {
  if (isBtnDown(gp, 12)) return 'up';
  if (isBtnDown(gp, 13)) return 'down';
  if (isBtnDown(gp, 14)) return 'left';
  if (isBtnDown(gp, 15)) return 'right';

  const ax = gp.axes[0] ?? 0;
  const ay = gp.axes[1] ?? 0;
  const absX = Math.abs(ax);
  const absY = Math.abs(ay);
  if (absX < STICK_DEADZONE && absY < STICK_DEADZONE) return null;
  if (absX >= absY) return ax < 0 ? 'left' : 'right';
  return ay < 0 ? 'up' : 'down';
}

function detectGridColumns(el: HTMLElement | null): number {
  if (!el || typeof window === 'undefined') return 4;
  const raw = window.getComputedStyle(el).gridTemplateColumns;
  if (!raw || raw === 'none') return 1;
  const count = raw.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, count);
}

export function ModeGalleryModal({
  open,
  focusedModeId,
  isStaticItch,
  allBossesUnlocked = false,
  preferredPadIndex = null,
  onFocusMode,
  onLaunchMode,
  onPreviewMode,
  onUiSound,
  onClose,
}: ModeGalleryModalProps) {
  const [filter, setFilter] = useState<ModeFilterTab>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageAnim, setPageAnim] = useState<{ dir: 'next' | 'prev' | 'none'; key: number }>({
    dir: 'none',
    key: 0,
  });
  const [cursorIndex, setCursorIndex] = useState(0);
  const [navMode, setNavMode] = useState<'none' | 'keys' | 'pad'>('none');

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());

  const allModes = useMemo(
    () => getCatalogModes(isStaticItch, { includeAllBossesSecret: allBossesUnlocked }),
    [isStaticItch, allBossesUnlocked],
  );

  const counts = useMemo(
    () => ({
      all: allModes.length,
      arcade: allModes.filter((m) => m.group === 'arcade').length,
      special: allModes.filter((m) => m.group === 'special').length,
      themed: allModes.filter((m) => m.group === 'themed').length,
      core: allModes.filter((m) => m.group === 'core').length,
    }),
    [allModes],
  );

  const filteredModes = useMemo(() => {
    const clean = query.trim().toLowerCase();
    return allModes.filter((mode) => {
      if (filter !== 'all' && mode.group !== filter) return false;
      if (!clean) return true;
      return (
        mode.title.toLowerCase().includes(clean) ||
        mode.tagline.toLowerCase().includes(clean) ||
        mode.meta.toLowerCase().includes(clean) ||
        mode.groupLabel.toLowerCase().includes(clean)
      );
    });
  }, [allModes, filter, query]);

  const paginated = useMemo(
    () => paginateItems(filteredModes, page, BOSS_PAGE_SIZE),
    [filteredModes, page],
  );

  // When opening the gallery, jump directly to the currently selected Home mode's page & slot.
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      const idx = filteredModes.findIndex((m) => m.id === focusedModeId);
      const safeIdx = idx >= 0 ? idx : 0;
      setCursorIndex(safeIdx);
      setPage(Math.floor(safeIdx / BOSS_PAGE_SIZE) + 1);
      setPageAnim((prev) => ({ dir: 'none', key: prev.key + 1 }));
      setNavMode('none');
    }
    prevOpenRef.current = open;
  }, [open, filteredModes, focusedModeId]);

  // Keep cursor clamped whenever search/filter changes shrink the list.
  useEffect(() => {
    if (filteredModes.length === 0) {
      setCursorIndex(0);
      return;
    }
    if (cursorIndex >= filteredModes.length) {
      const last = filteredModes.length - 1;
      setCursorIndex(last);
      setPage(Math.floor(last / BOSS_PAGE_SIZE) + 1);
    }
  }, [filteredModes.length, cursorIndex]);

  // Preview the focused mode's soundtrack softly as the player lingers on a card.
  useEffect(() => {
    if (!open || !onPreviewMode) return;
    const mode = filteredModes[cursorIndex];
    if (!mode) return;
    onPreviewMode(mode);
  }, [open, cursorIndex, filteredModes, onPreviewMode]);

  // Ensure the active keyboard/gamepad card stays scrolled in view after turns.
  useEffect(() => {
    if (!open || navMode === 'none') return;
    const raf = window.requestAnimationFrame(() => {
      const cardEl = cardRefs.current.get(cursorIndex);
      cardEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, navMode, cursorIndex, page]);

  const applyCursorMove = useCallback(
    (dir: ModeGalleryNavDirection, source: 'keys' | 'pad', padIndex: number | null = null) => {
      if (filteredModes.length === 0) return;
      const cols = detectGridColumns(gridRef.current);
      const next = stepModeGalleryIndex(
        cursorIndex,
        filteredModes.length,
        dir,
        cols,
        BOSS_PAGE_SIZE,
      );
      setNavMode(source);
      setCursorIndex(next.index);
      const changedPage = next.page !== page;
      if (changedPage) {
        const slideDir: 'next' | 'prev' = dir === 'left' || dir === 'up' ? 'prev' : 'next';
        setPage(next.page);
        setPageAnim((prev) => ({ dir: slideDir, key: prev.key + 1 }));
        scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        onUiSound?.('page');
      } else if (next.index !== cursorIndex) {
        onUiSound?.('focus');
      }
      if (source === 'pad' && padIndex !== null) {
        triggerGamepadRumble('ui_tick', { padIndex, intensityScale: 0.5 });
      }
    },
    [filteredModes.length, cursorIndex, page, onUiSound],
  );

  const applyPageJump = useCallback(
    (delta: -1 | 1, source: 'keys' | 'pad', padIndex: number | null = null) => {
      if (filteredModes.length === 0) return;
      const next = stepModeGalleryPage(cursorIndex, filteredModes.length, delta, BOSS_PAGE_SIZE);
      setNavMode(source);
      setCursorIndex(next.index);
      if (next.page !== page) {
        setPage(next.page);
        setPageAnim((prev) => ({ dir: delta > 0 ? 'next' : 'prev', key: prev.key + 1 }));
        scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        onUiSound?.('page');
      }
      if (source === 'pad' && padIndex !== null) {
        triggerGamepadRumble('ui_tick', { padIndex, intensityScale: 0.65 });
      }
    },
    [filteredModes.length, cursorIndex, page, onUiSound],
  );

  const launchCurrentCursor = useCallback(
    (padIndex: number | null = null) => {
      const mode = filteredModes[cursorIndex];
      if (!mode) return;
      onUiSound?.('confirm');
      if (padIndex !== null) {
        triggerGamepadRumble('ui_tick', { padIndex, intensityScale: 0.9 });
      }
      onLaunchMode(mode);
      onClose();
    },
    [filteredModes, cursorIndex, onLaunchMode, onClose, onUiSound],
  );

  const previewCurrentCursor = useCallback(
    (padIndex: number | null = null) => {
      const mode = filteredModes[cursorIndex];
      if (!mode) return;
      onUiSound?.('confirm');
      if (padIndex !== null) {
        triggerGamepadRumble('ui_tick', { padIndex, intensityScale: 0.65 });
      }
      onFocusMode(mode);
      onClose();
    },
    [filteredModes, cursorIndex, onFocusMode, onClose, onUiSound],
  );

  // Latest callbacks ref so the RAF gamepad loop never restarts on cursor updates.
  const actionsRef = useRef({
    applyCursorMove,
    applyPageJump,
    launchCurrentCursor,
    previewCurrentCursor,
    onUiSound,
    onClose,
    preferredPadIndex,
  });
  actionsRef.current = {
    applyCursorMove,
    applyPageJump,
    launchCurrentCursor,
    previewCurrentCursor,
    onUiSound,
    onClose,
    preferredPadIndex,
  };

  // Switch/Arcade keyboard scrolling & activation
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onUiSound?.('back');
        onClose();
        return;
      }

      const target = e.target as HTMLElement | null;
      const inSearch = target === searchInputRef.current;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (inSearch && (e.key === 'ArrowDown' || e.key === 'Enter')) {
        e.preventDefault();
        e.stopPropagation();
        searchInputRef.current?.blur();
        setNavMode('keys');
        setCursorIndex((paginated.page - 1) * BOSS_PAGE_SIZE);
        return;
      }
      if (inEditable) return;

      const lower = e.key.toLowerCase();
      if (e.key === 'ArrowRight' || lower === 'd') {
        e.preventDefault();
        applyCursorMove('right', 'keys');
      } else if (e.key === 'ArrowLeft' || lower === 'a') {
        e.preventDefault();
        applyCursorMove('left', 'keys');
      } else if (e.key === 'ArrowDown' || lower === 's') {
        e.preventDefault();
        applyCursorMove('down', 'keys');
      } else if (e.key === 'ArrowUp' || lower === 'w') {
        e.preventDefault();
        applyCursorMove('up', 'keys');
      } else if (e.key === 'PageDown' || e.key === ']') {
        e.preventDefault();
        applyPageJump(1, 'keys');
      } else if (e.key === 'PageUp' || e.key === '[') {
        e.preventDefault();
        applyPageJump(-1, 'keys');
      } else if (lower === 'f') {
        e.preventDefault();
        previewCurrentCursor(null);
      } else if (e.key === 'Enter' || e.key === ' ') {
        // Let focused header/filter/pagination buttons keep their native click behavior.
        const active = document.activeElement as HTMLElement | null;
        if (active && active !== document.body && active.closest('[data-mode-gallery-chrome="true"]')) {
          return;
        }
        e.preventDefault();
        launchCurrentCursor(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    open,
    paginated.page,
    applyCursorMove,
    applyPageJump,
    launchCurrentCursor,
    previewCurrentCursor,
    onClose,
  ]);

  // Dedicated Gamepad Switch/Arcade poller with first-frame button hold guard
  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof navigator === 'undefined') return;

    let rafId = 0;
    let initialized = false;
    let lastPadIdx: number | null = null;
    let prevA = false;
    let prevB = false;
    let prevX = false;
    let prevLb = false;
    let prevRb = false;
    let heldDir: ModeGalleryNavDirection | null = null;
    let nextRepeatAt = 0;

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step);
      if (typeof navigator.getGamepads !== 'function') return;

      const rawPads = navigator.getGamepads();
      const summaries: MinimalGamepadState[] = [];
      for (let i = 0; i < Math.min(4, rawPads.length); i++) {
        const gp = rawPads[i];
        if (!gp || !gp.connected) continue;
        const anyBtn = gp.buttons.some((b) => b.pressed || b.value >= TRIGGER_DEADZONE);
        const anyAxis =
          Math.abs(gp.axes[0] ?? 0) > STICK_DEADZONE ||
          Math.abs(gp.axes[1] ?? 0) > STICK_DEADZONE;
        summaries.push({ index: gp.index, connected: true, anyActive: anyBtn || anyAxis });
      }

      const activeIdx = findActiveMenuPadIndex(summaries, actionsRef.current.preferredPadIndex);
      if (activeIdx === null) {
        lastPadIdx = null;
        initialized = false;
        heldDir = null;
        return;
      }

      const gp = rawPads[activeIdx];
      if (!gp || !gp.connected) return;

      const aDown = isBtnDown(gp, 0);
      const bDown = isBtnDown(gp, 1);
      const xDown = isBtnDown(gp, 2);
      const lbDown = isBtnDown(gp, 4);
      const rbDown = isBtnDown(gp, 5);
      const dir = readPadDir(gp);

      // Seed initial state on first frame / pad switch so opening via A never auto-launches a mode.
      if (!initialized || lastPadIdx !== activeIdx) {
        initialized = true;
        lastPadIdx = activeIdx;
        prevA = aDown;
        prevB = bDown;
        prevX = xDown;
        prevLb = lbDown;
        prevRb = rbDown;
        heldDir = dir;
        nextRepeatAt = now + REPEAT_INITIAL_MS;
        return;
      }

      const aPressed = aDown && !prevA;
      const bPressed = bDown && !prevB;
      const xPressed = xDown && !prevX;
      const lbPressed = lbDown && !prevLb;
      const rbPressed = rbDown && !prevRb;

      prevA = aDown;
      prevB = bDown;
      prevX = xDown;
      prevLb = lbDown;
      prevRb = rbDown;

      let dirTrigger: ModeGalleryNavDirection | null = null;
      if (dir !== heldDir) {
        heldDir = dir;
        if (dir !== null) {
          dirTrigger = dir;
          nextRepeatAt = now + REPEAT_INITIAL_MS;
        }
      } else if (dir !== null && now >= nextRepeatAt) {
        dirTrigger = dir;
        nextRepeatAt = now + REPEAT_INTERVAL_MS;
      }

      if (bPressed) {
        actionsRef.current.onUiSound?.('back');
        actionsRef.current.onClose();
        return;
      }
      if (lbPressed) {
        actionsRef.current.applyPageJump(-1, 'pad', activeIdx);
        return;
      }
      if (rbPressed) {
        actionsRef.current.applyPageJump(1, 'pad', activeIdx);
        return;
      }
      if (dirTrigger !== null) {
        actionsRef.current.applyCursorMove(dirTrigger, 'pad', activeIdx);
        return;
      }
      if (xPressed) {
        actionsRef.current.previewCurrentCursor(activeIdx);
        return;
      }
      if (aPressed) {
        actionsRef.current.launchCurrentCursor(activeIdx);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  if (!open) return null;

  const pageOffset = (paginated.page - 1) * BOSS_PAGE_SIZE;

  const handlePageChange = (nextPage: number) => {
    const slotOffset = cursorIndex % BOSS_PAGE_SIZE;
    const nextIdx = Math.min(
      Math.max(0, filteredModes.length - 1),
      (nextPage - 1) * BOSS_PAGE_SIZE + slotOffset,
    );
    if (nextPage !== page) {
      setPage(nextPage);
      setPageAnim((prev) => ({ dir: nextPage > page ? 'next' : 'prev', key: prev.key + 1 }));
      onUiSound?.('page');
    }
    setCursorIndex(nextIdx);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  const tabs: { id: ModeFilterTab; label: string; subtitle: string; count: number }[] = [
    { id: 'all', label: 'All Modes', subtitle: 'Full playable catalog', count: counts.all },
    { id: 'arcade', label: 'Arcade', subtitle: 'Side-scrollers & brawlers', count: counts.arcade },
    { id: 'special', label: 'Special', subtitle: 'Standalone & remix modes', count: counts.special },
    { id: 'themed', label: 'Universes', subtitle: 'Cross-world themed arenas', count: counts.themed },
    { id: 'core', label: 'Core', subtitle: 'Classic Stickfighter runs', count: counts.core },
  ];

  const legendGlyphs = (
    <div className="hidden lg:flex items-center gap-3.5 text-xs text-slate-400 shrink-0">
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
          A
        </span>
        <span>Open</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
          X
        </span>
        <span>Preview</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
          B
        </span>
        <span>Back</span>
      </span>
    </div>
  );

  const activeHighlightMode =
    filteredModes[cursorIndex] ??
    allModes.find((m) => m.id === focusedModeId) ??
    null;
  const isHighlightMatte = activeHighlightMode?.id === 'south_park';
  const activeAccentHex = isHighlightMatte
    ? '#cbd5e1'
    : (activeHighlightMode?.accentHex ?? DOCK_ACCENTS.modes.hex);
  const activeSecondaryHex = isHighlightMatte
    ? '#94a3b8'
    : deriveSecondaryAccent(activeAccentHex);
  const activeBaseHex = isHighlightMatte
    ? '#171f2b'
    : deriveAmbientBaseColor(activeAccentHex);
  const galleryAtmosphereStyle = {
    '--sv-hero-accent': activeAccentHex,
    '--sv-hero-accent-2': activeSecondaryHex,
    '--sv-hero-base': activeBaseHex,
  } as React.CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label="All Modes"
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#0b0d12]"
    >
      <div
        style={galleryAtmosphereStyle}
        className={`sv-screen-enter sv-home-atmosphere relative flex h-full w-full flex-col overflow-hidden text-slate-100 ${
          isHighlightMatte ? 'bg-[#171f2b]' : 'sv-gallery-wash'
        }`}
      >
        {/* Switch-style Top Bar */}
        <header
          data-mode-gallery-chrome="true"
          className="flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0 transition-[background-image] duration-500"
          style={
            isHighlightMatte
              ? undefined
              : {
                  backgroundImage: `linear-gradient(96deg, ${activeAccentHex}24 0%, ${activeAccentHex}0a 32%, rgba(13,16,23,0) 68%)`,
                }
          }
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-300"
              style={
                isHighlightMatte
                  ? {
                      borderColor: '#475569',
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      color: '#e2e8f0',
                    }
                  : {
                      borderColor: `${activeAccentHex}77`,
                      backgroundColor: `${activeAccentHex}22`,
                      color: activeAccentHex,
                    }
              }
            >
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                All Modes
              </h2>
              <p className="mt-1 text-xs text-slate-400 truncate font-mono-num">
                {counts.all} playable modes · Arrows browse · LB/RB page · Enter/A open · X/F preview
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onUiSound?.('back');
              onClose();
            }}
            aria-label="Close All Modes Gallery"
            title="Close (Esc / B)"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Main Split Pane */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left Category Rail */}
          <nav
            data-mode-gallery-chrome="true"
            aria-label="Mode Categories"
            className="flex md:w-56 lg:w-64 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
          >
            {tabs.map((tab) => {
              const isSelected = filter === tab.id;
              const tabAccent =
                tab.id === 'arcade'
                  ? '#818cf8'
                  : tab.id === 'special'
                    ? '#f472b6'
                    : tab.id === 'themed'
                      ? '#fbbf24'
                      : tab.id === 'core'
                        ? '#38bdf8'
                        : activeAccentHex;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (filter !== tab.id) onUiSound?.('tab');
                    setFilter(tab.id);
                    setPage(1);
                    setPageAnim((prev) => ({ dir: 'none', key: prev.key + 1 }));
                    setCursorIndex(0);
                  }}
                  style={
                    isSelected && !isHighlightMatte
                      ? {
                          backgroundImage: `linear-gradient(90deg, ${tabAccent}24 0%, rgba(15, 23, 42, 0.88) 72%)`,
                          borderColor: `${tabAccent}48`,
                        }
                      : undefined
                  }
                  className={`relative flex shrink-0 md:w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 md:py-3.5 text-left transition-[background-color,border-color,color] duration-300 cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'border-slate-700/80 bg-slate-900/90 text-white'
                      : 'border-transparent text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full transition-colors duration-300"
                      style={{ backgroundColor: tabAccent }}
                    />
                  )}
                  <span className="flex min-w-0 items-center gap-2 md:pl-1">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full transition-opacity duration-300"
                      style={{ backgroundColor: tabAccent, opacity: isSelected ? 1 : 0.6 }}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                        {tab.label}
                      </span>
                      <span className="hidden md:block mt-0.5 text-[11px] font-normal text-slate-400 truncate">
                        {tab.subtitle}
                      </span>
                    </span>
                  </span>
                  <span className="font-mono-num text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Content Pane: Search + Portrait Grid */}
          <main className="flex-1 flex flex-col min-w-0 min-h-0">
            <div
              data-mode-gallery-chrome="true"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 sm:px-7 py-3.5 shrink-0"
            >
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                    setPageAnim((prev) => ({ dir: 'none', key: prev.key + 1 }));
                    setCursorIndex(0);
                  }}
                  placeholder="Search modes or worlds..."
                  className="h-9 w-full rounded-full border border-slate-800 bg-[#0d1017] pl-9 pr-4 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                />
              </div>

              <span className="font-mono-num text-xs text-slate-400 tabular-nums shrink-0">
                {filteredModes.length} {filteredModes.length === 1 ? 'mode' : 'modes'}
              </span>
            </div>

            <div ref={scrollRef} className="flex flex-1 flex-col overflow-y-auto px-5 sm:px-8 py-5">
              <div className="mx-auto my-auto w-full max-w-[1360px]">
              {filteredModes.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  No modes match &ldquo;{query}&rdquo;. Clear search to view all {counts.all} modes.
                </div>
              ) : (
                <div
                  key={pageAnim.key}
                  ref={gridRef}
                  className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 ${
                    pageAnim.dir === 'next'
                      ? 'sv-page-enter-next'
                      : pageAnim.dir === 'prev'
                        ? 'sv-page-enter-prev'
                        : ''
                  }`}
                >
                  {paginated.items.map((mode, idx) => {
                    const globalIndex = pageOffset + idx;
                    const isFocused = mode.id === focusedModeId;
                    const isActive = globalIndex === cursorIndex;
                    const isCursor = isActive && navMode !== 'none';
                    const isCardMatte = mode.id === 'south_park';
                    const cardAccent = isCardMatte ? '#cbd5e1' : mode.accentHex;
                    return (
                      <article
                        key={mode.id}
                        ref={(el) => {
                          if (el) cardRefs.current.set(globalIndex, el);
                          else cardRefs.current.delete(globalIndex);
                        }}
                        onMouseEnter={() => {
                          if (cursorIndex !== globalIndex) {
                            onUiSound?.('focus');
                          }
                          setCursorIndex(globalIndex);
                          if (navMode !== 'none') setNavMode('none');
                        }}
                        style={
                          isActive
                            ? {
                                borderColor: cardAccent,
                                boxShadow: isCardMatte
                                  ? '0 14px 28px -14px rgba(0,0,0,0.8)'
                                  : `0 18px 34px -14px ${cardAccent}70, 0 0 0 1px ${cardAccent}45`,
                                backgroundColor: isCardMatte ? '#1b2433' : 'rgba(13, 16, 23, 0.88)',
                                backgroundImage: isCardMatte
                                  ? undefined
                                  : `linear-gradient(155deg, ${cardAccent}1a 0%, rgba(13, 16, 23, 0.9) 56%)`,
                              }
                            : isFocused
                              ? { borderColor: `${cardAccent}80` }
                              : undefined
                        }
                        className={`group flex flex-col rounded-xl border bg-[#0d1017]/82 backdrop-blur-xs p-3 transition-[transform,border-color,box-shadow,background-color] duration-300 ${
                          isActive
                            ? '-translate-y-1'
                            : isFocused
                              ? 'bg-slate-900/75'
                              : 'border-slate-800/85 hover:-translate-y-0.5 hover:border-slate-600'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onUiSound?.('confirm');
                            onFocusMode(mode);
                            onClose();
                          }}
                          title={`Select ${mode.title} on Home Screen`}
                          className="relative block w-full overflow-hidden rounded-lg border border-slate-800/90 bg-black text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 cursor-pointer"
                        >
                          <ModeArtSlot
                            mode={mode}
                            variant="portrait"
                            matte={isCardMatte}
                          />
                        </button>

                        <div className="mt-3 flex flex-1 flex-col">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                            <span
                              className="inline-block h-1.5 w-1.5 rounded-full shrink-0 transition-transform duration-200 group-hover:scale-125"
                              style={{ backgroundColor: cardAccent }}
                              aria-hidden="true"
                            />
                            <span
                              className="font-medium transition-colors duration-200"
                              style={{ color: isActive ? cardAccent : '#cbd5e1' }}
                            >
                              {mode.groupLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{mode.meta}</span>
                          </div>

                          <h3 className="mt-1 font-display text-lg sm:text-xl font-bold leading-tight text-white truncate">
                            {mode.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-400 line-clamp-2 min-h-[2rem]">
                            {mode.tagline}
                          </p>

                          <div className="mt-3.5 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                            <button
                              type="button"
                              onClick={() => {
                                onUiSound?.('confirm');
                                onLaunchMode(mode);
                                onClose();
                              }}
                              style={
                                isActive || isCursor
                                  ? {
                                      borderColor: `${cardAccent}aa`,
                                      backgroundColor: isCardMatte ? '#e2e8f028' : `${cardAccent}2c`,
                                      color: isCardMatte ? '#f8fafc' : '#ffffff',
                                    }
                                  : undefined
                              }
                              className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                                isActive || isCursor
                                  ? ''
                                  : 'border-slate-700/90 bg-slate-900/90 text-slate-200 hover:border-slate-500 hover:text-white'
                              }`}
                            >
                              {mode.hasCustomizeOptions ? (
                                <>
                                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                                  <span>Setup</span>
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                                  <span>Play</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUiSound?.('confirm');
                                onFocusMode(mode);
                                onClose();
                              }}
                              className={`flex h-9 items-center justify-center rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                isFocused
                                  ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                                  : 'border-slate-700/90 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                              }`}
                            >
                              {isFocused ? 'Selected' : 'Preview'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              </div>
            </div>
          </main>
        </div>

        {/* Switch-style Bottom Pagination & Legend Footer */}
        <div data-mode-gallery-chrome="true" className="shrink-0">
          <BossPaginationBar
            page={paginated.page}
            totalPages={paginated.totalPages}
            totalItems={paginated.totalItems}
            startIndex={paginated.startIndex}
            endIndex={paginated.endIndex}
            onPageChange={handlePageChange}
            tone="switch"
            itemLabel="modes"
            footerLeft={legendGlyphs}
          />
        </div>
      </div>
    </div>
  );
}

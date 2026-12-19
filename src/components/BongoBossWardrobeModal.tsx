import {
  Check,
  Lock,
  Minimize2,
  Palette,
  RotateCcw,
  Search,
  Settings2,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BONGO_BACKDROPS,
  BONGO_CLICK_MILESTONES,
  BONGO_DESKS,
  BONGO_EFFECTS,
  BONGO_HATS,
  BONGO_PROPS,
  BONGO_SOUND_PACKS,
  buildBongoBossRoster,
  countUnlockedBongoCosmetics,
  getBongoCosmeticProgress,
  getNextClickMilestone,
  isBongoCosmeticUnlocked,
  resolveBongoCatalogEntry,
  type BongoBossSettings,
  type BongoBossStats,
  type BongoCosmeticCategory,
  type BongoCosmeticDef,
  type BongoRarity,
  type BongoShoutFrequency,
} from '../game/bongoBossLogic';
import type { BossCompendiumState } from '../game/bossCatalog';
import { drawCosmeticCardPreview } from '../rendering/bongoCosmeticRenderer';
import { RigCache, drawRigToCanvas } from '../rendering/canvas2dRigAdapter';

type WardrobeTab = 'bosses' | 'cosmetics' | 'stats' | 'settings';
type CosmeticStatusFilter = 'all' | 'unlocked' | 'locked';

function CosmeticPreviewCanvas({ def }: { def: BongoCosmeticDef }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = 96;
    const h = 52;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCosmeticCardPreview(ctx, def, w, h);
  }, [def]);

  return (
    <canvas
      ref={ref}
      className="w-[96px] h-[52px] shrink-0 rounded-lg bg-slate-950/90 border border-slate-800 block"
    />
  );
}

interface BongoBossWardrobeModalProps {
  open: boolean;
  compendium: BossCompendiumState;
  settings: BongoBossSettings;
  stats: BongoBossStats;
  reducedFlashing?: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<BongoBossSettings>) => void;
  onResetStats: () => void;
  onMinimizeToTray?: () => void;
}

function MiniBossPortrait({ bossId, reducedFlashing }: { bossId: string; reducedFlashing: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const rigCacheRef = useRef<RigCache>(new RigCache());

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const entry = resolveBongoCatalogEntry(bossId);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = 76 * dpr;
    canvas.height = 76 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 76, 76);
    const entryScale = entry.creatorProfile?.scale ?? 1;
    const scale = 0.62 * (entryScale > 1.25 ? 0.92 : 1);
    const r = rigCacheRef.current.getBossRig('thumb_' + bossId, entry, 38, 66, 1, scale, reducedFlashing);
    drawRigToCanvas(ctx, {
      rig: r.rig,
      x: 38,
      y: 66,
      facing: 1,
      action: 'idle',
      time: 0.4,
      dt: 0.016,
      appearance: r.appearance,
      glowAlpha: entry.southParkSpec ? 0 : 0.28,
    });
  }, [bossId, reducedFlashing]);

  return <canvas ref={ref} className="w-[76px] h-[76px] shrink-0 block" />;
}

const RARITY_STYLES: Record<BongoCosmeticDef['rarity'], string> = {
  common: 'text-slate-300 border-slate-600/80',
  rare: 'text-sky-300 border-sky-500/70',
  epic: 'text-fuchsia-300 border-fuchsia-500/70',
  legendary: 'text-amber-300 border-amber-400/80',
};

export function BongoBossWardrobeModal({
  open,
  compendium,
  settings,
  stats,
  reducedFlashing = false,
  onClose,
  onUpdateSettings,
  onResetStats,
  onMinimizeToTray,
}: BongoBossWardrobeModalProps) {
  const [tab, setTab] = useState<WardrobeTab>('bosses');
  const [cosmeticCat, setCosmeticCat] = useState<BongoCosmeticCategory>('desk');
  const [cosmeticQuery, setCosmeticQuery] = useState('');
  const [cosmeticStatus, setCosmeticStatus] = useState<CosmeticStatusFilter>('all');
  const [cosmeticRarity, setCosmeticRarity] = useState<'all' | BongoRarity>('all');
  const [query, setQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const roster = useMemo(() => buildBongoBossRoster(compendium), [compendium]);
  const unlockedBossCount = useMemo(
    () => roster.filter((r) => r.unlocked && !r.isPrototype).length,
    [roster],
  );
  const cosmeticTotals = useMemo(
    () => countUnlockedBongoCosmetics(stats, unlockedBossCount),
    [stats, unlockedBossCount],
  );

  const filteredRoster = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roster.filter((item) => {
      if (!q) return true;
      if (!item.unlocked) return 'locked'.includes(q) || item.modeCategory.toLowerCase().includes(q);
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.modeCategory.toLowerCase().includes(q)
      );
    });
  }, [roster, query]);

  const activeCosmeticList: BongoCosmeticDef[] = useMemo(() => {
    switch (cosmeticCat) {
      case 'desk':
        return BONGO_DESKS;
      case 'prop':
        return BONGO_PROPS;
      case 'hat':
        return BONGO_HATS;
      case 'effect':
        return BONGO_EFFECTS;
    }
  }, [cosmeticCat]);

  const categoryCounts = useMemo(() => {
    const countCat = (arr: BongoCosmeticDef[]) => ({
      unlocked: arr.filter((d) => isBongoCosmeticUnlocked(d, stats, unlockedBossCount)).length,
      total: arr.length,
    });
    return {
      desk: countCat(BONGO_DESKS),
      prop: countCat(BONGO_PROPS),
      hat: countCat(BONGO_HATS),
      effect: countCat(BONGO_EFFECTS),
    };
  }, [stats, unlockedBossCount]);

  const filteredCosmetics = useMemo(() => {
    const cq = cosmeticQuery.trim().toLowerCase();
    return activeCosmeticList.filter((def) => {
      if (cosmeticRarity !== 'all' && def.rarity !== cosmeticRarity) return false;
      const unlocked = isBongoCosmeticUnlocked(def, stats, unlockedBossCount);
      if (cosmeticStatus === 'unlocked' && !unlocked) return false;
      if (cosmeticStatus === 'locked' && unlocked) return false;
      if (!cq) return true;
      return `${def.name} ${def.description} ${def.rarity} ${def.unlock.label}`.toLowerCase().includes(cq);
    });
  }, [activeCosmeticList, cosmeticQuery, cosmeticRarity, cosmeticStatus, stats, unlockedBossCount]);

  const equippedId =
    cosmeticCat === 'desk'
      ? settings.deskId
      : cosmeticCat === 'prop'
        ? settings.propId
        : cosmeticCat === 'hat'
          ? settings.hatId
          : settings.effectId;

  const handleEquip = (def: BongoCosmeticDef) => {
    if (!isBongoCosmeticUnlocked(def, stats, unlockedBossCount)) return;
    if (def.category === 'desk') onUpdateSettings({ deskId: def.id as BongoBossSettings['deskId'] });
    if (def.category === 'prop') onUpdateSettings({ propId: def.id as BongoBossSettings['propId'] });
    if (def.category === 'hat') onUpdateSettings({ hatId: def.id as BongoBossSettings['hatId'] });
    if (def.category === 'effect') onUpdateSettings({ effectId: def.id as BongoBossSettings['effectId'] });
  };

  if (!open) return null;

  const nextMilestone = getNextClickMilestone(stats.totalClicks);
  const milestoneRatio = Math.min(1, stats.totalClicks / nextMilestone);
  const isElectron = Boolean(window.strikevectorDesktop?.isElectron);

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[820px] max-h-[86vh] flex flex-col rounded-2xl border border-slate-700/90 bg-[#080d18]/98 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Header */}
        <header className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300 shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-wide uppercase truncate">
                Bongo Boss Wardrobe
              </h2>
              <p className="text-[11px] text-slate-400 font-mono-num">
                {stats.totalClicks.toLocaleString()} clicks · {unlockedBossCount + 1} bosses · {cosmeticTotals.unlocked}/{cosmeticTotals.total} cosmetics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onMinimizeToTray && (
              <button
                type="button"
                onClick={onMinimizeToTray}
                className="h-8 px-2.5 rounded-lg border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{isElectron ? 'Minimize to Tray' : 'Desktop Mode'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Wardrobe"
              className="h-8 w-8 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Primary Tabs */}
        <nav className="shrink-0 flex items-center gap-1.5 px-5 py-2.5 border-b border-slate-800/80 bg-slate-950/60 overflow-x-auto">
          {[
            { id: 'bosses' as WardrobeTab, label: 'Bosses', icon: Skull },
            { id: 'cosmetics' as WardrobeTab, label: 'Cosmetics', icon: Sparkles },
            { id: 'stats' as WardrobeTab, label: 'Milestones', icon: Trophy },
            { id: 'settings' as WardrobeTab, label: 'Settings', icon: Settings2 },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 px-3 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sky-500/20 border-sky-400/80 text-sky-100'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'bosses' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search unlocked bosses or modes..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-400 outline-none text-xs text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredRoster.slice(0, 72).map((slot) => {
                  const selected = settings.selectedBossId === slot.id;
                  if (!slot.unlocked) {
                    return (
                      <div
                        key={slot.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-800/90 bg-slate-950/60 opacity-65"
                      >
                        <div className="w-[76px] h-[76px] rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600 shrink-0">
                          <Lock className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-400">???</div>
                          <div className="text-[10px] text-slate-500 capitalize truncate">
                            {slot.subtitle}
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => onUpdateSettings({ selectedBossId: slot.id })}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-sky-500/15 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                          : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="w-[76px] h-[76px] rounded-lg bg-slate-950/80 border border-slate-800 overflow-hidden shrink-0">
                        <MiniBossPortrait bossId={slot.id} reducedFlashing={reducedFlashing} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-white truncate">{slot.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-400 capitalize truncate mt-0.5">
                          {slot.subtitle}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300/90 mt-1">
                          {slot.isPrototype ? 'Starter' : 'Unlocked'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {filteredRoster.length > 72 && (
                <p className="text-[11px] text-slate-400 text-center">
                  Showing 72 of {filteredRoster.length} Boss Vault entries. Use search to filter further.
                </p>
              )}
            </div>
          )}

          {tab === 'cosmetics' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'desk', label: 'Desks' },
                    { id: 'prop', label: 'Bongo Props' },
                    { id: 'hat', label: 'Headgear' },
                    { id: 'effect', label: 'Click FX' },
                  ] as const
                ).map((c) => {
                  const counts = categoryCounts[c.id];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCosmeticCat(c.id)}
                      className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                        cosmeticCat === c.id
                          ? 'bg-amber-500/20 border-amber-400/80 text-amber-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="font-mono-num text-[10px] opacity-80">
                        {counts.unlocked}/{counts.total}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={cosmeticQuery}
                    onChange={(e) => setCosmeticQuery(e.target.value)}
                    placeholder={`Search ${activeCosmeticList.length} items...`}
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-700 bg-slate-950/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="flex items-center gap-1">
                  {(['all', 'unlocked', 'locked'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCosmeticStatus(st)}
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer ${
                        cosmeticStatus === st
                          ? 'bg-sky-500/20 border-sky-400/80 text-sky-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <select
                  value={cosmeticRarity}
                  onChange={(e) => setCosmeticRarity(e.target.value as 'all' | BongoRarity)}
                  aria-label="Filter cosmetics by rarity"
                  className="h-8 px-2.5 rounded-lg border border-slate-700 bg-slate-900 text-xs text-slate-200 cursor-pointer"
                >
                  <option value="all">All Rarities</option>
                  <option value="common">Common</option>
                  <option value="rare">Rare</option>
                  <option value="epic">Epic</option>
                  <option value="legendary">Legendary</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCosmetics.map((def) => {
                  const unlocked = isBongoCosmeticUnlocked(def, stats, unlockedBossCount);
                  const progress = getBongoCosmeticProgress(def, stats, unlockedBossCount);
                  const equipped = equippedId === def.id;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => handleEquip(def)}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                        equipped
                          ? 'bg-sky-500/15 border-sky-400 cursor-pointer'
                          : unlocked
                            ? 'bg-slate-900/80 border-slate-800 hover:border-slate-600 cursor-pointer'
                            : 'bg-slate-950/60 border-slate-800/80 opacity-80 cursor-not-allowed'
                      }`}
                    >
                      <CosmeticPreviewCanvas def={def} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-black text-white truncate">{def.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider shrink-0 ${RARITY_STYLES[def.rarity]}`}
                          >
                            {def.rarity}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
                          {def.description}
                        </p>
                        <div className="mt-2">
                          {unlocked ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                              <Check className="w-3 h-3" />
                              {equipped ? 'Equipped' : 'Unlocked — Equip'}
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <Lock className="w-2.5 h-2.5" />
                                  {def.unlock.label}
                                </span>
                                <span>
                                  {Math.floor(progress.current).toLocaleString()}/{progress.target.toLocaleString()}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full bg-amber-400"
                                  style={{ width: `${Math.round(progress.ratio * 100)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {filteredCosmetics.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">
                  No cosmetics match your current filter.
                </p>
              )}
            </div>
          )}

          {tab === 'stats' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/75">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-sky-300">Next Milestone</span>
                  <span className="font-mono-num text-white">
                    {stats.totalClicks.toLocaleString()} / {nextMilestone.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all"
                    style={{ width: `${Math.round(milestoneRatio * 100)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { label: 'Total Clicks', val: stats.totalClicks.toLocaleString() },
                  { label: 'Best CPS', val: `${stats.bestCps.toFixed(1)}/s` },
                  { label: 'Highest Combo', val: `${stats.bestCombo}×` },
                  { label: 'Shouts Heard', val: stats.shoutsHeard.toLocaleString() },
                  { label: 'Unlocked Bosses', val: `${unlockedBossCount + 1}` },
                  { label: 'Cosmetics Earned', val: `${cosmeticTotals.unlocked}/${cosmeticTotals.total}` },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="p-3 rounded-xl border border-slate-800 bg-slate-900/65"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {card.label}
                    </div>
                    <div className="text-lg font-black font-mono-num text-white mt-0.5">
                      {card.val}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                  Click Milestones
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {BONGO_CLICK_MILESTONES.map((m) => {
                    const done = stats.totalClicks >= m;
                    return (
                      <span
                        key={m}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-num font-bold ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-500'
                        }`}
                      >
                        {m.toLocaleString()}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-4">
              {/* Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 block space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Opacity</span>
                    <span className="font-mono-num text-sky-300">{Math.round(settings.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1}
                    step={0.05}
                    value={settings.opacity}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      onUpdateSettings({ opacity: v });
                      void window.strikevectorDesktop?.setBongoPetOpacity?.(v);
                    }}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 block space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Pet Scale</span>
                    <span className="font-mono-num text-amber-300">{settings.scale.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.6}
                    step={0.05}
                    value={settings.scale}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      onUpdateSettings({ scale: v });
                      void window.strikevectorDesktop?.setBongoPetScale?.(v);
                    }}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 block space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Volume</span>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ muted: !settings.muted })}
                      className="inline-flex items-center gap-1 font-mono-num text-emerald-300 cursor-pointer"
                    >
                      {settings.muted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>{settings.muted ? 'MUTED' : `${Math.round(settings.volume * 100)}%`}</span>
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.volume}
                    onChange={(e) => onUpdateSettings({ volume: Number(e.target.value), muted: false })}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>

              {/* Sound Pack & Shout Frequency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2">
                  <div className="text-xs font-bold">Click Sound Pack</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BONGO_SOUND_PACKS.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => onUpdateSettings({ soundPack: sp.id })}
                        className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-semibold cursor-pointer ${
                          settings.soundPack === sp.id
                            ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2">
                  <div className="text-xs font-bold">Boss Shout Frequency</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'off', label: 'Off' },
                        { id: 'sometimes', label: 'Sometimes (22%)' },
                        { id: 'often', label: 'Often (48%)' },
                        { id: 'always', label: 'Every Click' },
                      ] as Array<{ id: BongoShoutFrequency; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ shoutFrequency: opt.id })}
                        className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-semibold cursor-pointer ${
                          settings.shoutFrequency === opt.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Display Toggles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { key: 'showCounter' as const, label: 'Click Counter' },
                  { key: 'showCps' as const, label: 'CPS Meter' },
                  { key: 'showVocalizations' as const, label: 'Shout Bubbles' },
                  { key: 'alwaysOnTop' as const, label: 'Always on Top' },
                ].map((tg) => (
                  <button
                    key={tg.key}
                    type="button"
                    onClick={() => {
                      const next = !settings[tg.key];
                      onUpdateSettings({ [tg.key]: next });
                      if (tg.key === 'alwaysOnTop') {
                        void window.strikevectorDesktop?.setBongoPetAlwaysOnTop?.(next);
                      }
                    }}
                    className={`px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                      settings[tg.key]
                        ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {tg.label}: {settings[tg.key] ? 'ON' : 'OFF'}
                  </button>
                ))}
              </div>

              {/* Web Companion Backdrop */}
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 space-y-2">
                <div className="text-xs font-bold">Desktop Preview Backdrop</div>
                <div className="flex flex-wrap gap-1.5">
                  {BONGO_BACKDROPS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onUpdateSettings({ backdropId: bg.id })}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        settings.backdropId === bg.id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset Stats (inline confirm — no window.confirm) */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <p className="text-[11px] text-slate-400">
                  Right-click directly on your Bongo Boss anytime to open the centered quick menu.
                </p>
                {confirmReset ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onResetStats();
                        setConfirmReset(false);
                      }}
                      className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="h-8 px-3 rounded-lg bg-slate-900 border border-slate-700 hover:border-rose-500/70 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Clicks</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import {
  ArrowRight,
  Calendar,
  Crown,
  EyeOff,
  Frame,
  Gamepad2,
  Globe,
  Hammer,
  Headphones,
  Layers,
  Monitor,
  Music,
  Music2,
  Palette,
  Play,
  Search,
  Shield,
  Shuffle,
  SkipForward,
  Skull,
  Smile,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';
import { useMemo, useState } from 'react';
import { NON_STANDARD_MODE_OPTIONS } from '../game/themedUniverses';
import type { ThemedUniverseId } from '../game/types';
import { GRAPHICS_QUALITY_PROFILES, type GraphicsQualityId } from '../rendering/graphicsQuality';
import type { RenderEditionId } from '../rendering/renderEdition';
import type { DisplaySettings } from '../game/displaySettings';
import { getResolutionOption } from '../game/displaySettings';
import type { MmtmSettings } from '../game/mmtm';

export type MenuHubSection = 'play' | 'modes' | 'vault' | 'settings';

export type SelectableModeId =
  | 'survival'
  | 'story'
  | 'roguelike'
  | 'coop'
  | 'pvp'
  | 'online'
  | 'dark_souls'
  | 'south_park'
  | 'vampire_survivors'
  | 'mega_sonic'
  | 'vectormon'
  | ThemedUniverseId;

const SPECIAL_MODE_IDS = new Set<string>([
  'vectormon',
  'mega_sonic',
  'vampire_survivors',
  'dark_souls',
  'south_park',
]);

interface CoreModeDef {
  id: 'survival' | 'story' | 'roguelike' | 'coop' | 'pvp' | 'online';
  label: string;
  hint: string;
}

const CORE_MODES: CoreModeDef[] = [
  { id: 'survival', label: 'Survival', hint: 'Endless waves' },
  { id: 'story', label: 'Story', hint: 'Solo campaign' },
  { id: 'roguelike', label: 'Roguelike', hint: 'Draft & scale' },
  { id: 'coop', label: 'Local Co-Op', hint: '2P shared' },
  { id: 'pvp', label: 'Local PvP', hint: '2P versus' },
  { id: 'online', label: 'Online', hint: 'Room code' },
];

function CoreModeIcon({ id, className }: { id: CoreModeDef['id']; className?: string }) {
  switch (id) {
    case 'survival':
      return <Swords className={className} />;
    case 'story':
      return <Play className={className} />;
    case 'roguelike':
      return <Sparkles className={className} />;
    case 'coop':
      return <Users className={className} />;
    case 'pvp':
      return <Gamepad2 className={className} />;
    case 'online':
      return <Globe className={className} />;
  }
}

interface CoreModeStripProps {
  activeMode: string;
  isNonStandardActive: boolean;
  activeNonStandardLabel: string | null;
  activeAccentHex: string;
  isStaticItch: boolean;
  onSelectCoreMode: (id: CoreModeDef['id']) => void;
  onOpenModesBrowser: () => void;
}

export function CoreModeStrip({
  activeMode,
  isNonStandardActive,
  activeNonStandardLabel,
  activeAccentHex,
  isStaticItch,
  onSelectCoreMode,
  onOpenModesBrowser,
}: CoreModeStripProps) {
  const visibleCore = isStaticItch ? CORE_MODES.filter((m) => m.id !== 'online') : CORE_MODES;

  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-2">
      <div
        className={`flex-1 grid grid-cols-2 sm:grid-cols-3 gap-1.5 ${
          isStaticItch ? 'lg:grid-cols-5' : 'lg:grid-cols-6'
        }`}
      >
        {visibleCore.map((mode) => {
          const active = !isNonStandardActive && activeMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectCoreMode(mode.id)}
              className={`group px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2.5 min-w-0 ${
                active
                  ? 'sv-tab-active'
                  : 'bg-slate-900/75 border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white'
              }`}
            >
              <CoreModeIcon
                id={mode.id}
                className={`w-4 h-4 shrink-0 ${active ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'}`}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold leading-tight whitespace-nowrap truncate">
                  {mode.label}
                </span>
                <span
                  className={`block text-[10px] leading-tight mt-0.5 whitespace-nowrap truncate ${
                    active ? 'opacity-85' : 'text-slate-400'
                  }`}
                >
                  {mode.hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onOpenModesBrowser}
        className={`lg:w-[228px] shrink-0 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
          isNonStandardActive
            ? 'bg-slate-800/95 text-white'
            : 'bg-slate-900/90 border-slate-700 hover:border-slate-500 text-slate-200'
        }`}
        style={isNonStandardActive ? { borderColor: activeAccentHex } : undefined}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Layers
            className="w-4 h-4 shrink-0"
            style={{ color: isNonStandardActive ? activeAccentHex : '#94a3b8' }}
          />
          <span className="min-w-0">
            <span className="block text-xs font-bold leading-tight whitespace-nowrap truncate">
              {isNonStandardActive && activeNonStandardLabel
                ? activeNonStandardLabel
                : 'Browse All Modes'}
            </span>
            <span className="block text-[10px] text-slate-400 leading-tight mt-0.5 whitespace-nowrap truncate">
              {isNonStandardActive
                ? 'Switch mode or world'
                : `${NON_STANDARD_MODE_OPTIONS.length + 6} extra modes`}
            </span>
          </span>
        </span>
        <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
      </button>
    </div>
  );
}

type ModeFilterId = 'all' | 'arcade' | 'special' | 'themed' | 'core';

interface ModesBrowserViewProps {
  activeMode: string;
  isStaticItch: boolean;
  onSelectPlayMode: (modeId: SelectableModeId) => void;
  onLaunchRhythm: () => void;
  onLaunchVectorChess: () => void;
  onLaunchBossPlay: () => void;
  onLaunchArenaForge: () => void;
  onLaunchVectorBrawl: () => void;
  onLaunchCoreSiege: () => void;
  onLaunchDraftArena: () => void;
  onLaunchVectormonPvp: () => void;
  onLaunchBongoBoss: () => void;
}

export function ModesBrowserView({
  activeMode,
  isStaticItch,
  onSelectPlayMode,
  onLaunchRhythm,
  onLaunchVectorChess,
  onLaunchBossPlay,
  onLaunchArenaForge,
  onLaunchVectorBrawl,
  onLaunchCoreSiege,
  onLaunchDraftArena,
  onLaunchVectormonPvp,
  onLaunchBongoBoss,
}: ModesBrowserViewProps) {
  const [filter, setFilter] = useState<ModeFilterId>('all');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const arcadeCards = useMemo(
    () =>
      [
        {
          id: 'rhythm',
          title: 'Rhythm Boss Duel',
          meta: '4-Lane Beat Sync · 324 Tracks',
          description: 'Hit boss melodies on Easy, Normal, or Hyper charts with S+ ranks and saved high scores.',
          accent: '#e879f9',
          icon: Music2,
          onLaunch: onLaunchRhythm,
        },
        {
          id: 'vector_chess',
          title: 'Vector Chess',
          meta: '3v3 / 5v5 Auto-Battler · 6 Traits',
          description: 'Draft from all 324 bosses, merge triples to 3-star, and build universe synergies through Round 10.',
          accent: '#fbbf24',
          icon: Crown,
          onLaunch: onLaunchVectorChess,
        },
        {
          id: 'boss_play',
          title: 'Be the Boss',
          meta: 'Raid Arena · Phase II Enrage',
          description: 'Play as defeated Vault bosses (or Vector Overlord) against escalating waves of hero fighters.',
          accent: '#fb7185',
          icon: Skull,
          onLaunch: onLaunchBossPlay,
        },
        {
          id: 'arena_forge',
          title: 'Arena Forge',
          meta: 'Custom Stage Editor · SVAF1 Share',
          description: 'Build arenas with platforms, hazards, lights, bosses, and tracks, then play or export share codes.',
          accent: '#f59e0b',
          icon: Hammer,
          onLaunch: onLaunchArenaForge,
        },
        {
          id: 'vector_brawl',
          title: 'Vector Brawl',
          meta: '1–4P Stock Fighter · Spikes',
          description: 'Smash-style percent knockback, ring-out blast zones, meteor spikes, 4 stages & local/CPU brawls.',
          accent: '#38bdf8',
          icon: Zap,
          onLaunch: onLaunchVectorBrawl,
        },
        {
          id: 'core_siege',
          title: 'Core Siege',
          meta: 'Survivors × Tower Defense',
          description: 'Defend the central Vector Core with hero combat and 4 upgradeable turret types against universe raids.',
          accent: '#22d3ee',
          icon: Shield,
          onLaunch: onLaunchCoreSiege,
        },
        {
          id: 'draft_arena',
          title: 'Draft Arena (Bo3)',
          meta: 'Ranked 1v1 / 2v2 · Ban & Pick',
          description: 'Ban 1 perk, draft 2 perks, and clash in a Best-of-3 arena with local 2P/CPU and saved Elo rating.',
          accent: '#60a5fa',
          icon: Swords,
          onLaunch: onLaunchDraftArena,
        },
        {
          id: 'vectormon_pvp',
          title: 'Vectormon PvP',
          meta: 'Link Battle · SVTM1 Import',
          description: 'Import your saved Vectormon party or SVTM1: share codes for hot-seat 2P or AI turn-based battles.',
          accent: '#34d399',
          icon: Users,
          onLaunch: onLaunchVectormonPvp,
        },
        {
          id: 'bongo_boss',
          title: 'Bongo Boss',
          meta: 'Desktop Pet Clicker · Tray Mode',
          description: 'Bongo Cat-style boss companion with click milestones, random shouts, earnable cosmetics, and transparent tray overlay.',
          accent: '#f472b6',
          icon: Smile,
          onLaunch: onLaunchBongoBoss,
        },
      ].filter((c) => !q || `${c.title} ${c.meta} ${c.description}`.toLowerCase().includes(q)),
    [
      onLaunchArenaForge,
      onLaunchBongoBoss,
      onLaunchBossPlay,
      onLaunchCoreSiege,
      onLaunchDraftArena,
      onLaunchRhythm,
      onLaunchVectorBrawl,
      onLaunchVectorChess,
      onLaunchVectormonPvp,
      q,
    ],
  );

  const specialModes = useMemo(
    () =>
      NON_STANDARD_MODE_OPTIONS.filter((o) => SPECIAL_MODE_IDS.has(o.id)).filter(
        (o) => !q || `${o.label} ${o.badge} ${o.tagline}`.toLowerCase().includes(q),
      ),
    [q],
  );

  const themedModes = useMemo(
    () =>
      NON_STANDARD_MODE_OPTIONS.filter((o) => !SPECIAL_MODE_IDS.has(o.id)).filter(
        (o) => !q || `${o.label} ${o.badge} ${o.tagline}`.toLowerCase().includes(q),
      ),
    [q],
  );

  const coreModes = useMemo(
    () =>
      (isStaticItch ? CORE_MODES.filter((m) => m.id !== 'online') : CORE_MODES).filter(
        (m) => !q || `${m.label} ${m.hint}`.toLowerCase().includes(q),
      ),
    [isStaticItch, q],
  );

  const showArcade = (filter === 'all' || filter === 'arcade') && arcadeCards.length > 0;
  const showSpecial = (filter === 'all' || filter === 'special') && specialModes.length > 0;
  const showThemed = (filter === 'all' || filter === 'themed') && themedModes.length > 0;
  const showCore = (filter === 'all' || filter === 'core') && coreModes.length > 0;
  const nothingFound = !showArcade && !showSpecial && !showThemed && !showCore;

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/90 border border-slate-800 rounded-lg">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'arcade', label: 'Arcade (8)' },
              { id: 'special', label: `Special (${NON_STANDARD_MODE_OPTIONS.filter((o) => SPECIAL_MODE_IDS.has(o.id)).length})` },
              { id: 'themed', label: `Universes (${NON_STANDARD_MODE_OPTIONS.filter((o) => !SPECIAL_MODE_IDS.has(o.id)).length})` },
              { id: 'core', label: `Core (${isStaticItch ? 5 : 6})` },
            ] as { id: ModeFilterId; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'sv-tab-active'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="relative sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modes or worlds..."
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-900/90 border border-slate-800 focus:border-sky-400/70 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
          />
        </label>
      </div>

      {/* Standalone Arcade Modes */}
      {showArcade && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-bold text-slate-100">Arcade Modes</h2>
            <span className="text-xs text-slate-400">Launch directly</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {arcadeCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onLaunch}
                  className="group text-left rounded-xl border border-slate-800 hover:border-slate-500 bg-slate-900/80 hover:bg-slate-800/85 p-4 transition-colors cursor-pointer flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" style={{ color: card.accent }} />
                      <span className="text-sm font-bold text-white truncate">{card.title}</span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="text-[11px] font-medium" style={{ color: card.accent }}>
                    {card.meta}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">{card.description}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Special Editions */}
      {showSpecial && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-bold text-slate-100">Special Editions</h2>
            <span className="text-xs text-slate-400">Full spin-off rulesets</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {specialModes.map((opt) => {
              const selected = activeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectPlayMode(opt.id)}
                  className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                    selected
                      ? 'bg-slate-800/95'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                  style={selected ? { borderColor: opt.accentHex } : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{opt.label}</span>
                    <span
                      className="text-[10px] font-semibold shrink-0 whitespace-nowrap"
                      style={{ color: opt.accentHex }}
                    >
                      {selected ? 'Selected' : 'Open'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{opt.badge}</p>
                  <p className="text-[11px] text-slate-300 line-clamp-2">{opt.tagline}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Core Stickfighter Modes */}
      {showCore && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-bold text-slate-100">Core Arena Modes</h2>
            <span className="text-xs text-slate-400">Standard fighters & loadouts</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {coreModes.map((mode) => {
              const selected = activeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onSelectPlayMode(mode.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'sv-tab-active'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600 text-slate-200'
                  }`}
                >
                  <CoreModeIcon id={mode.id} className="w-4 h-4 mb-1.5 opacity-90" />
                  <div className="text-xs font-bold whitespace-nowrap truncate">{mode.label}</div>
                  <div className={`text-[10px] whitespace-nowrap truncate ${selected ? 'opacity-85' : 'text-slate-400'}`}>
                    {mode.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 19 Themed Universes */}
      {showThemed && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-bold text-slate-100">Themed Universes</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {themedModes.length} worlds · unique mechanics & soundtracks
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {themedModes.map((opt) => {
              const selected = activeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectPlayMode(opt.id)}
                  className={`text-left rounded-lg border px-3.5 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2 min-w-0 ${
                    selected
                      ? 'bg-slate-800/95'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                  }`}
                  style={selected ? { borderColor: opt.accentHex } : undefined}
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-100 truncate">
                      {opt.label}
                    </span>
                    <span className="block text-[10px] text-slate-400 truncate mt-0.5">
                      {opt.badge}
                    </span>
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: opt.accentHex }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {nothingFound && (
        <div className="py-10 text-center text-xs text-slate-400">
          No modes matched &ldquo;{query}&rdquo;. Clear the search box to view the full catalog.
        </div>
      )}
    </div>
  );
}

interface VaultHubViewProps {
  unlockedBossCount: number;
  totalBossCount: number;
  dailyPoints: number;
  unclaimedDailyCount: number;
  pendingLeaderboardCount: number;
  isStaticItch: boolean;
  lifetimeKills: number;
  bestCombo: number;
  onOpenGallery: () => void;
  onOpenDaily: () => void;
  onOpenLeaderboards: () => void;
}

export function VaultHubView({
  unlockedBossCount,
  totalBossCount,
  dailyPoints,
  unclaimedDailyCount,
  pendingLeaderboardCount,
  isStaticItch,
  lifetimeKills,
  bestCombo,
  onOpenGallery,
  onOpenDaily,
  onOpenLeaderboards,
}: VaultHubViewProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={onOpenGallery}
          className="group text-left rounded-xl border border-slate-800 hover:border-amber-300/60 bg-slate-900/80 p-5 transition-colors cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <Frame className="w-5 h-5 text-amber-200" />
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-200" />
          </div>
          <h2 className="text-base font-bold text-white">Boss Gallery Museum</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Inspect defeated bosses, hear their theme music and catchphrases, test moves in the Training Lab, or launch Rhythm Duel and Be the Boss.
          </p>
          <div className="mt-auto pt-2 text-xs font-mono-num tabular-nums text-amber-200">
            {unlockedBossCount} / {totalBossCount} Bosses Unlocked
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenDaily}
          className="group text-left rounded-xl border border-slate-800 hover:border-emerald-300/60 bg-slate-900/80 p-5 transition-colors cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <Calendar className="w-5 h-5 text-emerald-300" />
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-300" />
          </div>
          <h2 className="text-base font-bold text-white">Daily Challenges</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Complete 4 daily objectives across modes, spin the 3-reel multiplier, and browse your 60-day history archive.
          </p>
          <div className="mt-auto pt-2 text-xs font-mono-num tabular-nums text-emerald-300">
            {dailyPoints.toLocaleString()} PTS
            {unclaimedDailyCount > 0 ? ` · ${unclaimedDailyCount} ready to claim` : ''}
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenLeaderboards}
          className="group text-left rounded-xl border border-slate-800 hover:border-sky-300/60 bg-slate-900/80 p-5 transition-colors cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <Trophy className="w-5 h-5 text-sky-300" />
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-300" />
          </div>
          <h2 className="text-base font-bold text-white">
            {isStaticItch ? 'Records & Trophies' : 'Leaderboards & Trophies'}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Track local bests across every mode, view your Mastery Level and 14 cross-mode trophies, and unlock perks like the Vectormon Shiny Charm.
          </p>
          <div className="mt-auto pt-2 text-xs font-mono-num tabular-nums text-sky-300">
            {!isStaticItch && pendingLeaderboardCount > 0
              ? `${pendingLeaderboardCount} pending sync`
              : 'View records & unlocks'}
          </div>
        </button>
      </div>

      <div className="border-t border-slate-800/80 pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 font-mono-num tabular-nums">
        <span>Lifetime Kills: <strong className="text-slate-200">{lifetimeKills.toLocaleString()}</strong></span>
        <span>Max Combo: <strong className="text-slate-200">{bestCombo}x</strong></span>
        <span>Vault Progress: <strong className="text-slate-200">{unlockedBossCount} / {totalBossCount}</strong></span>
      </div>
    </div>
  );
}

interface VisualsAudioHubProps {
  isReducedFlashing: boolean;
  graphicsQuality: GraphicsQualityId;
  renderEdition: RenderEditionId;
  isSouthParkActive?: boolean;
  displaySettings: DisplaySettings;
  mmtmSettings: MmtmSettings;
  musicLabel: string;
  musicTrackTitle: string | null;
  totalTrackCount: number;
  muted: boolean;
  themeModalOpen: boolean;
  displayModalOpen: boolean;
  jukeboxOpen: boolean;
  onToggleReducedFlashing: () => void;
  onCycleGraphicsQuality: () => void;
  onToggleRenderEdition: () => void;
  onOpenDisplayModal: () => void;
  onOpenThemeModal: () => void;
  onToggleMmtm: () => void;
  onToggleMmtmDynamic: () => void;
  onOpenMusicJukebox: () => void;
  onNextMusicTrack: () => void;
  onToggleMute: () => void;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  children?: React.ReactNode;
}

export function VisualsAudioHub({
  isReducedFlashing,
  graphicsQuality,
  renderEdition,
  isSouthParkActive = false,
  displaySettings,
  mmtmSettings,
  musicLabel,
  musicTrackTitle,
  totalTrackCount,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  themeModalOpen,
  displayModalOpen,
  jukeboxOpen,
  onToggleReducedFlashing,
  onCycleGraphicsQuality,
  onToggleRenderEdition,
  onOpenDisplayModal,
  onOpenThemeModal,
  onToggleMmtm,
  onToggleMmtmDynamic,
  onOpenMusicJukebox,
  onNextMusicTrack,
  onToggleMute,
  onChangeVolumes,
  children,
}: VisualsAudioHubProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Display & Visuals */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Display & Accessibility
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCycleGraphicsQuality}
              title={GRAPHICS_QUALITY_PROFILES[graphicsQuality].description}
              className="h-11 px-3 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-sky-400/60 text-xs font-semibold text-slate-100 flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="truncate">GFX: {GRAPHICS_QUALITY_PROFILES[graphicsQuality].shortLabel}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDisplayModal}
              className={`h-11 px-3 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                displayModalOpen
                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                  : 'bg-slate-900/90 border-slate-800 hover:border-sky-400/60 text-slate-100'
              }`}
            >
              <Monitor className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="truncate">
                {getResolutionOption(displaySettings.resolution).shortLabel} ·{' '}
                {displaySettings.borderless ? 'Borderless' : 'Framed'}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleReducedFlashing}
              className={`h-11 px-3 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                isReducedFlashing
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-100'
              }`}
            >
              <EyeOff className="w-4 h-4 shrink-0" />
              <span className="truncate">Flash: {isReducedFlashing ? 'Reduced' : 'Full'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenThemeModal}
              className={`h-11 px-3 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                themeModalOpen
                  ? 'sv-tab-active'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-100'
              }`}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span className="truncate">Menu Theme</span>
            </button>
            <button
              type="button"
              onClick={onToggleRenderEdition}
              title={
                isSouthParkActive
                  ? 'South Park mode is locked to Classic matte construction paper.'
                  : 'Switch global rendering edition between Classic and HD-2D.'
              }
              className={`col-span-2 h-11 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                !isSouthParkActive && renderEdition === 'hd2d'
                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                  : 'bg-slate-900/90 border-slate-800 hover:border-sky-400/60 text-slate-100'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                <span className="truncate">
                  Edition: {isSouthParkActive ? 'Classic (Paper Lock)' : renderEdition === 'hd2d' ? 'New (HD-2D)' : 'Classic'}
                </span>
              </span>
              <span className="text-[10px] font-mono-num uppercase tracking-wider opacity-75 shrink-0">
                {isSouthParkActive ? 'SP' : renderEdition === 'hd2d' ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </section>

        {/* Audio & Soundtrack */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Audio & Music ({totalTrackCount} Tracks)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenMusicJukebox}
              className={`h-11 px-3 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                jukeboxOpen
                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                  : 'bg-slate-900/90 border-slate-800 hover:border-sky-400/60 text-slate-100'
              }`}
            >
              <Music className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="truncate">{musicLabel}</span>
            </button>
            <button
              type="button"
              onClick={onNextMusicTrack}
              title={musicTrackTitle ? `Now Playing: ${musicTrackTitle}` : 'Skip track'}
              className="h-11 px-3 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-sky-400/60 text-xs font-semibold text-sky-200 flex items-center gap-2 cursor-pointer"
            >
              <SkipForward className="w-4 h-4 shrink-0" />
              <span className="truncate">{musicTrackTitle ?? 'Next Track'}</span>
            </button>
            <VolumeControlButton
              muted={muted}
              masterVolume={masterVolume}
              musicVolume={musicVolume}
              sfxVolume={sfxVolume}
              onToggleMute={onToggleMute}
              onChangeVolumes={onChangeVolumes}
              compact={false}
              label={muted ? 'Audio Muted' : 'Audio On'}
              className="h-11 w-full"
              buttonClassName="w-full bg-slate-900/90 border-slate-800 hover:border-slate-600 justify-between"
            />
            <button
              type="button"
              onClick={onOpenMusicJukebox}
              className="h-11 px-3 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-sky-400/60 text-xs font-semibold text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <Headphones className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="truncate">Browse {totalTrackCount} Tracks</span>
            </button>
          </div>
        </section>
      </div>

      {/* Dedicated MMTM Visuals Section (Separated from Game Modes!) */}
      <div className="border-t border-slate-800/90 pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">MMTM Visuals</h2>
            <p className="text-xs text-slate-400">
              Audio-reactive diffused backdrop overlays — separate from game modes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isReducedFlashing}
              onClick={onToggleMmtm}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                isReducedFlashing
                  ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                  : mmtmSettings.enabled
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-300 cursor-pointer'
              }`}
            >
              MMTM: {mmtmSettings.enabled && !isReducedFlashing ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              disabled={isReducedFlashing}
              onClick={onToggleMmtmDynamic}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                isReducedFlashing
                  ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                  : mmtmSettings.enabled && mmtmSettings.dynamicMode
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-200 cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-300 cursor-pointer'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Dynamic: {mmtmSettings.enabled && mmtmSettings.dynamicMode && !isReducedFlashing ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

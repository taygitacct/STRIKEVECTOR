import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { User } from 'firebase/auth';
import type { UiSoundId } from './game/audio';
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Crosshair,
  Crown,
  EyeOff,
  Flame,
  Frame,
  Gamepad2,
  Globe,
  Keyboard,
  Layers,
  LogIn,
  Monitor,
  MonitorPlay,
  Music,
  Music2,
  Palette,
  Pause,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Shield,
  Shuffle,
  SkipForward,
  Skull,
  Smile,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AboutEasterEggModal } from './components/AboutEasterEggModal';
import { TheCheatModal } from './components/TheCheatMenu';
import { ArcadeRewardOverlay } from './components/ArcadeRewardOverlay';
import { BossAvatarModal } from './components/BossAvatarModal';
import { BossStatsModal } from './components/BossStatsModal';
import { ControlsModal } from './components/ControlsModal';
import {
  CustomizeModal,
  CustomizeToggleRow,
  type CustomizeSectionDef,
  type CustomizeSectionId,
} from './components/CustomizeModal';
import { CpuAutoPlayToggle, useCpuAutoPlay } from './components/CpuAutoPlayToggle';
import { DisplaySettingsModal } from './components/DisplaySettingsModal';
import { HeroPreviewCanvas } from './components/HeroPreviewCanvas';
import { SouthParkBoyPortrait } from './components/SouthParkBoyPortrait';
import {
  DEMO_PLAYLIST,
  advanceDemoQueue,
  buildShuffledDemoOrder,
  formatDemoCountdown,
  setDemoModeActive,
} from './game/cpuAutoPlay';
import type { LeaderboardTabId } from './components/LeaderboardModal';
import { MenuSettingsModal } from './components/MenuSettingsModal';
import { ModeGalleryModal } from './components/ModeGalleryModal';
import { SwitchHomeMenu } from './components/SwitchHomeMenu';
import {
  getCatalogModes,
  getModeCatalogEntry,
  loadShelfModeIds,
  recordShelfMode,
  sanitizeShelfModeIds,
  saveShelfModeIds,
  type CatalogModeId,
  type ModeCatalogEntry,
} from './game/modeCatalog';
import {
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from './game/menuColorSystem';
import {
  isOvaShowcaseUnlocked,
  loadOvaSave,
  saveOvaSave,
} from './game/ovaShowcaseData';
import { MenuThemeModal } from './components/MenuThemeModal';
import { MmtmBackground } from './components/MmtmBackground';
import { MmtmControlsPanel } from './components/MmtmControlsPanel';
import { SplashScreenOverlay } from './components/SplashScreenOverlay';
import { ModeIntroOverlay } from './components/ModeIntroOverlay';
import {
  cycleModeIntroPreference,
  loadModeIntroPreference,
  resolveModeIntroPlan,
  saveModeIntroPreference,
  type ModeIntroPlan,
  type ModeIntroPreference,
} from './game/modeIntroLogic';
import { VolumeControlButton, type AudioVolumesPatch } from './components/VolumeControlButton';
import { loadBongoBossSave } from './game/bongoBossLogic';
import {
  type BootSplashSession,
  createRandomSplashSession,
  createSplashSessionForScene,
  hasBootSplashCompleted,
} from './game/splashScreenData';

const ArenaForgeShell = lazy(() =>
  import('./components/ArenaForgeShell').then((m) => ({ default: m.ArenaForgeShell })),
);
const BossGalleryModal = lazy(() =>
  import('./components/BossGalleryModal').then((m) => ({ default: m.BossGalleryModal })),
);
const BossPlayShell = lazy(() =>
  import('./components/BossPlayShell').then((m) => ({ default: m.BossPlayShell })),
);
const DailyChallengesModal = lazy(() =>
  import('./components/DailyChallengesModal').then((m) => ({ default: m.DailyChallengesModal })),
);
const LeaderboardModal = lazy(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal })),
);
const MusicJukeboxModal = lazy(() =>
  import('./components/MusicJukeboxModal').then((m) => ({ default: m.MusicJukeboxModal })),
);
const RhythmBossShell = lazy(() =>
  import('./components/RhythmBossShell').then((m) => ({ default: m.RhythmBossShell })),
);
const SideScrollShell = lazy(() =>
  import('./components/SideScrollShell').then((m) => ({ default: m.SideScrollShell })),
);
const VampireSurvivorsShell = lazy(() =>
  import('./components/VampireSurvivorsShell').then((m) => ({ default: m.VampireSurvivorsShell })),
);
const VectorBrawlShell = lazy(() =>
  import('./components/VectorBrawlShell').then((m) => ({ default: m.VectorBrawlShell })),
);
const CoreSiegeShell = lazy(() =>
  import('./components/CoreSiegeShell').then((m) => ({ default: m.CoreSiegeShell })),
);
const DraftArenaShell = lazy(() =>
  import('./components/DraftArenaShell').then((m) => ({ default: m.DraftArenaShell })),
);
const VectormonPvpShell = lazy(() =>
  import('./components/VectormonPvpShell').then((m) => ({ default: m.VectormonPvpShell })),
);
const BongoBossShell = lazy(() =>
  import('./components/BongoBossShell').then((m) => ({ default: m.BongoBossShell })),
);
const LatentDriftShell = lazy(() =>
  import('./components/LatentDriftShell').then((m) => ({ default: m.LatentDriftShell })),
);
const GundamCommandShell = lazy(() =>
  import('./components/GundamCommandShell').then((m) => ({ default: m.GundamCommandShell })),
);
const OvaShowcaseShell = lazy(() =>
  import('./components/OvaShowcaseShell').then((m) => ({ default: m.OvaShowcaseShell })),
);
const VectorChessShell = lazy(() =>
  import('./components/VectorChessShell').then((m) => ({ default: m.VectorChessShell })),
);
const VectormonShell = lazy(() =>
  import('./components/VectormonShell').then((m) => ({ default: m.VectormonShell })),
);
import {
  BOSS_CATALOG,
  getBossCatalogEntry,
  getRawBossCompendiumJson,
  getTotalBossKillCount,
  getUnlockedAvatarCount,
  getUnlockedBossCount,
  loadBossCompendium,
  recordMenuEasterEggFound,
  restoreBossCompendiumSnapshot,
  setSelectedBossAvatar,
  unlockAllCatalogBosses,
  type BossCompendiumState,
} from './game/bossCatalog';
import {
  DEFAULT_CHEAT_FLAGS,
  getActiveCheatCount,
  loadBossBackupJson,
  loadCheatState,
  saveBossBackupJson,
  saveCheatState,
  type CheatId,
  type PersistedCheatState,
} from './game/cheats';
import {
  MUTATOR_DEFS,
  computeMutatorScoreBonusPct,
  findCandidateSynergy,
  loadActiveMutators,
  saveActiveMutators,
  type MutatorId,
} from './game/coreUpgrades';
import { getBossGalleryPrimaryMode } from './game/bossPortraits';
import { FIGHTER_COLORS } from './game/colors';
import {
  applyDisplaySettings,
  getDesktopBridge,
  getResolutionOption,
  loadDisplaySettings,
  type DisplaySettings,
} from './game/displaySettings';
import {
  countCustomBindings,
  formatKeyCode,
  loadKeyBindings,
  resetKeyBindings,
  saveKeyBindings,
  type KeyBindGroup,
  type KeyBindings,
} from './game/keyBindings';
import { StickFighterEngine } from './game/engine';
import {
  formatInputSourceLabel,
  listConnectedGamepads,
  parseGamepadIndex,
  type ConnectedGamepadInfo,
  type InputSourceId,
} from './game/gamepad';
import {
  ALL_MUSIC_CATALOG,
  MUSIC_BANK_META,
  MUSIC_BANK_META_BY_ID,
  getFavoriteTrackEntries,
} from './game/musicCatalog';
import {
  DEFAULT_MMTM_SETTINGS,
  loadMmtmSettings,
  saveMmtmSettings,
  type MmtmMode,
  type MmtmSettings,
} from './game/mmtm';
import {
  hexToRgba,
  loadMenuTheme,
  saveMenuTheme,
  type MenuThemeConfig,
} from './game/menuTheme';
import {
  getUnclaimedDailyRewardCount,
  loadDailyChallengesState,
  type DailyChallengesState,
} from './game/dailyChallenges';
import { SOUTH_PARK_BOYS } from './game/southPark';
import { STAGE_THEMES } from './game/stages';
import {
  NON_STANDARD_MODE_OPTIONS,
  THEMED_UNIVERSES,
  getUniverseHero,
  isThemedUniverseMode,
} from './game/themedUniverses';
import { RARITY_COLORS } from './game/stats';
import {
  DIFFICULTY_CONFIGS,
  getDifficultyConfig,
  type DarkSoulsControlsConfig,
  type DifficultyId,
} from './game/difficulty';
import {
  getAmmoReadoutLabel,
  getAmmoReadoutState,
  isAmmoSystemSupportedMode,
} from './game/ammo';
import {
  clearSyncedLocalRuns,
  deleteLocalRun,
  loadLocalRuns,
  loadRecords,
  recordLocalRun,
  setAmmoSystemPreference,
  setDarkSoulsControlsPreference,
  setDifficultyPreference,
  setFighterColorsPreference,
  setIdleLoungePreference,
  setMegaSonicHeroPreference,
  setMusicBankLockedPreference,
  setMusicPreference,
  setMusicShufflePreference,
  setMusicTrackIndexPreference,
  toggleMusicFavorite,
  setAudioVolumesPreference,
  setMutedPreference,
  setPlayerInputsPreference,
  setPlayerWeaponsPreference,
  setReducedFlashingPreference,
  setSouthParkAutoLoadoutPreference,
  setSouthParkBoyPreference,
  setSouthParkWeaponsPreference,
  setThemedHeroPreference,
  updateLocalRunSyncState,
} from './game/storage';
import {
  GRAPHICS_QUALITY_PROFILES,
  cycleGraphicsQuality,
  loadGraphicsQuality,
  saveGraphicsQuality,
  type GraphicsQualityId,
} from './rendering/graphicsQuality';
import {
  loadRenderEdition,
  saveRenderEdition,
  toggleRenderEdition,
  type RenderEditionId,
} from './rendering/renderEdition';
import {
  MEGA_SONIC_HEROES,
  buildMegaSonicStages,
  formatSpeedrunTime,
} from './game/sideScrollLogic';
import type {
  FighterColorId,
  GameMode,
  GameState,
  HudSnapshot,
  IdleLoungeMinutes,
  IdleLoungeTarget,
  LocalRecords,
  LocalRunEntry,
  MegaSonicHeroId,
  MusicPreference,
  PlayerHudInfo,
  PlayerSlot,
  RunSummary,
  SouthParkBoyId,
  ThemedUniverseId,
} from './game/types';
import {
  SOUTH_PARK_BOY_SIGNATURE_LOADOUTS,
  SOUTH_PARK_MELEE_WEAPONS,
  SOUTH_PARK_RANGED_WEAPONS,
  getMeleeWeaponDef,
  getRangedWeaponDef,
  getSouthParkMeleeDef,
  getSouthParkRangedDef,
  MELEE_WEAPONS,
  RANGED_WEAPONS,
  type MeleeWeaponId,
  type RangedWeaponId,
  type SouthParkMeleeId,
  type SouthParkRangedId,
} from './game/weapons';
import {
  fetchProfile,
  fetchServerHealth,
  requestServerShutdown,
  submitRunToLeaderboard,
  type PlayerProfile,
} from './lib/api';
import { useGamepadMenuController } from './lib/gamepadMenuNav';
import { fetchPublicRooms, OnlineClient, type ConnectionStatus } from './lib/multiplayer';
import {
  onlineModeToGameMode,
  type OnlineMode,
  type OnlineRoomPublicState,
  type PublicRoomSummary,
} from './shared/multiplayer-types';

const IS_STATIC_ITCH = import.meta.env.VITE_ITCH_STATIC === 'true';

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatOnlineModeLabel(mode: OnlineMode): string {
  switch (mode) {
    case 'online_pvp':
      return 'Online PvP 1v1';
    case 'online_coop_roguelike':
      return 'Online Co-Op Roguelike';
    case 'online_coop_survival':
      return 'Online Co-Op Survival';
    case 'online_coop_story':
      return 'Online Co-Op Story';
  }
}

function shortInputLabel(source?: InputSourceId): string {
  if (!source) return '';
  if (source === 'keyboard_p1' || source === 'auto') return 'KB WASD';
  if (source === 'keyboard_p2') return 'KB Arrows';
  const idx = parseGamepadIndex(source);
  return idx !== null ? `Pad #${idx + 1}` : '';
}

type MenuTab =
  | 'survival'
  | 'story'
  | 'roguelike'
  | 'dark_souls'
  | 'south_park'
  | 'vampire_survivors'
  | 'mega_sonic'
  | 'vectormon'
  | ThemedUniverseId
  | 'coop'
  | 'pvp'
  | 'online'
  | 'mmtm';

function isLocalOnlyMode(mode: GameMode): boolean {
  return (
    mode === 'dark_souls' ||
    mode === 'south_park' ||
    mode === 'vampire_survivors' ||
    mode === 'mega_sonic' ||
    mode === 'vectormon' ||
    isThemedUniverseMode(mode)
  );
}

function getEffectiveMenuTheme(menuTab: MenuTab, baseTheme: MenuThemeConfig): MenuThemeConfig {
  if (menuTab === 'dark_souls') {
    return {
      ...baseTheme,
      panelBg: '#14090d',
      cardBg: '#1d0d13',
      insetBg: '#0c0508',
      borderColor: '#b91c1c',
      primaryAccent: '#ef4444',
      primaryButtonText: '#ffffff',
      secondaryAccent: '#f59e0b',
      activeTabBg: '#b91c1c',
      activeTabText: '#ffffff',
    };
  }
  if (menuTab === 'south_park') {
    return {
      ...baseTheme,
      panelBg: '#111b2d',
      cardBg: '#18263e',
      insetBg: '#0b1220',
      borderColor: '#38bdf8',
      primaryAccent: '#facc15',
      primaryButtonText: '#09090b',
      secondaryAccent: '#38bdf8',
      activeTabBg: '#38bdf8',
      activeTabText: '#09090b',
    };
  }
  if (menuTab === 'mega_sonic' || menuTab === 'vectormon') {
    return baseTheme;
  }
  if (isThemedUniverseMode(menuTab)) {
    const ms = THEMED_UNIVERSES[menuTab].menuStyle;
    return {
      ...baseTheme,
      panelBg: ms.panelBg,
      cardBg: '#0e1320',
      insetBg: '#080b13',
      borderColor: ms.borderColor,
      primaryAccent: ms.accentHex,
      primaryButtonText: '#09090b',
      secondaryAccent: ms.secondaryHex,
      activeTabBg: ms.accentHex,
      activeTabText: '#09090b',
    };
  }
  return baseTheme;
}

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  mode: 'survival',
  players: [
    {
      slot: 1,
      inputSource: 'keyboard_p1',
      colorHex: '#38bdf8',
      colorName: 'Neon Blue',
      meleeWeapon: 'sword',
      rangedWeapon: 'dual_handguns',
      hp: 100,
      maxHp: 100,
      shield: 0,
      maxShield: 0,
      energy: 35,
      maxEnergy: 100,
      baseDamage: 18,
      armorPct: 0,
      evasionPct: 0,
      critChancePct: 12,
      cursePct: 0,
      downed: false,
      pvpEliminated: false,
      bleedoutRemaining: 0,
      reviveProgress: 0,
      pvpWins: 0,
      lastPickupLabel: null,
      perkCount: 0,
    },
  ],
  combo: 0,
  comboTimerRatio: 0,
  maxCombo: 0,
  kills: 0,
  score: 0,
  scoreMultiplier: 1,
  jackpotMeter: 0,
  stageAccentHex: '#ef4444',
  stageBgHex: '#0b0d12',
  activeReward: null,
  elapsedSeconds: 0,
  waveOrStage: 1,
  stageTitle: 'Ash Ink Dojo',
  enemiesRemaining: 0,
  boss: null,
  pvpRound: 1,
  pvpRoundsToWin: 2,
  roundWinnerSlot: null,
  xp: 0,
  xpToNext: 60,
  level: 1,
  draftPrompt: null,
};

function PlayerVitalCard({
  player,
  isPvp,
  isRoguelike,
  isDarkSouls,
  isOnline,
  isMultiPlayer,
  compact,
  roundsToWin,
  reducedFlashing = false,
}: {
  player: PlayerHudInfo;
  isPvp: boolean;
  isRoguelike: boolean;
  isDarkSouls?: boolean;
  isOnline: boolean;
  isMultiPlayer: boolean;
  compact?: boolean;
  roundsToWin: number;
  reducedFlashing?: boolean;
}) {
  const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const shieldPct =
    player.maxShield > 0
      ? Math.max(0, Math.min(100, (player.shield / player.maxShield) * 100))
      : 0;
  const energyPct = Math.max(0, Math.min(100, (player.energy / Math.max(1, player.maxEnergy)) * 100));
  const staminaPct = Math.max(
    0,
    Math.min(100, ((player.stamina ?? 0) / Math.max(1, player.maxStamina ?? 100)) * 100),
  );
  const surgeReady = player.energy >= player.maxEnergy;
  const ammoMax = Math.max(1, player.maxAmmo ?? 100);
  const ammoVal = Math.max(0, player.ammo ?? 0);
  const ammoPct = Math.max(0, Math.min(100, (ammoVal / ammoMax) * 100));
  const ammoState = getAmmoReadoutState(ammoVal, ammoMax);
  const ammoLabel = getAmmoReadoutLabel(ammoState);
  const isPad = parseGamepadIndex(player.inputSource ?? 'keyboard_p1') !== null;
  const surgeKey = isPad ? 'RT' : !isOnline && player.inputSource === 'keyboard_p2' ? 'KP3' : 'L';
  const inputTag = isMultiPlayer && !isOnline ? shortInputLabel(player.inputSource) : '';

  return (
    <div
      className={`${
        compact
          ? 'w-72 md:w-[325px] p-3.5'
          : 'w-80 lg:w-[380px] xl:w-[408px] p-4'
      } sv-surface-glass bg-[#0e1118]/86 border border-slate-700/75 rounded-xl ${
        player.pvpEliminated ? 'opacity-55' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-2 gap-2">
        <span
          className={`${
            compact ? 'text-xs' : 'text-sm'
          } font-bold tracking-wide flex items-center gap-1.5 min-w-0 truncate`}
          style={{ color: player.bossAvatarAccentHex ?? player.colorHex }}
        >
          {player.southParkBoy && (
            <span
              className="rounded-md bg-[#171f2b] border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center"
              style={{
                width: compact ? 32 : 40,
                height: compact ? 32 : 40,
                borderColor: SOUTH_PARK_BOYS[player.southParkBoy].accentHex,
              }}
            >
              <SouthParkBoyPortrait
                boyId={player.southParkBoy}
                size={compact ? 32 : 40}
                framing="bust"
                expressionOverride={
                  player.pvpEliminated || player.downed ? 'dead' : undefined
                }
                reducedFlashing={reducedFlashing}
              />
            </span>
          )}
          <span className="shrink-0">P{player.slot}</span>
          <span className="text-slate-300 font-medium truncate">
            ·{' '}
            {player.bossAvatarName
              ? player.bossAvatarName
              : player.themedHeroName
                ? player.themedHeroName
                : player.southParkBoy
                  ? SOUTH_PARK_BOYS[player.southParkBoy].name
                  : player.nickname || inputTag || player.colorName}
          </span>
        </span>
        {player.pvpEliminated ? (
          <span className={`font-mono-num ${compact ? 'text-xs' : 'text-sm'} font-bold text-rose-400 shrink-0`}>
            KO
          </span>
        ) : player.downed ? (
          <span className={`font-mono-num ${compact ? 'text-xs' : 'text-sm'} font-bold text-rose-400 shrink-0`}>
            DOWN ({player.bleedoutRemaining}s)
          </span>
        ) : (
          <span className={`font-mono-num ${compact ? 'text-xs' : 'text-sm'} font-extrabold text-white shrink-0`}>
            {player.hp} / {player.maxHp} HP
          </span>
        )}
      </div>

      <div
        className={`${
          compact ? 'h-3' : 'h-4'
        } sv-bar-track w-full bg-slate-950/90 rounded-sm overflow-hidden border border-slate-800/90 relative`}
      >
        <div
          className="sv-bar-fill h-full transition-[width] duration-100 ease-out"
          style={{
            width: `${player.downed || player.pvpEliminated ? 0 : hpPct}%`,
            backgroundColor: hpPct > 30 ? player.colorHex : '#ef4444',
          }}
        />
      </div>

      {player.maxShield > 0 && (
        <div className="mt-1.5 flex items-center gap-2">
          <div className={`${compact ? 'h-1.5' : 'h-2'} sv-bar-track flex-1 bg-slate-950/90 rounded-sm overflow-hidden`}>
            <div
              className="sv-bar-fill h-full bg-sky-300 transition-[width] duration-100"
              style={{ width: `${shieldPct}%` }}
            />
          </div>
          <span className="font-mono-num text-xs font-semibold text-sky-300">
            SHD {player.shield}
          </span>
        </div>
      )}

      {player.downed && (
        <div className="mt-1.5 text-xs text-emerald-300 font-medium">
          {player.reviveProgress > 0
            ? `Reviving... ${Math.round(player.reviveProgress * 100)}%`
            : 'Stand nearby to revive'}
        </div>
      )}

      {isDarkSouls ? (
        <>
          <div className="flex items-baseline justify-between mt-2.5 mb-1">
            <span className={`${compact ? 'text-xs' : 'text-sm'} text-emerald-300/90 font-medium`}>
              Stamina
            </span>
            <span className="font-mono-num text-xs font-bold text-amber-300">
              {player.flaskCharges ?? 0}/{player.maxFlaskCharges ?? 3} Estus · {(player.souls ?? 0).toLocaleString()} Souls
            </span>
          </div>
          <div className="sv-bar-track h-2.5 w-full bg-slate-950/90 rounded-sm overflow-hidden border border-slate-800/90">
            <div
              className="sv-bar-fill h-full transition-[width] duration-75 ease-out bg-emerald-400"
              style={{ width: `${staminaPct}%` }}
            />
          </div>
        </>
      ) : (
        <>
          <div className="flex items-baseline justify-between mt-2.5 mb-1">
            <span className={`${compact ? 'text-xs' : 'text-sm'} text-slate-300 font-medium`}>
              {player.surgeLabel ?? (player.southParkBoy ? 'City Surge' : 'Vector Surge')}
            </span>
            <span
              className={`font-mono-num ${compact ? 'text-xs' : 'text-sm'} font-bold`}
              style={{ color: surgeReady ? player.colorHex : '#94a3b8' }}
            >
              {surgeReady
                ? `${player.southParkBoy ? 'ORDER READY' : 'READY'} [${surgeKey}]`
                : `${player.energy}%`}
            </span>
          </div>
          <div
            className={`${
              compact ? 'h-2' : 'h-2.5'
            } sv-bar-track w-full bg-slate-950/90 rounded-sm overflow-hidden border border-slate-800/90`}
          >
            <div
              className="sv-bar-fill h-full transition-[width] duration-100 ease-out"
              style={{
                width: `${energyPct}%`,
                backgroundColor: player.colorHex,
                opacity: surgeReady ? 1 : 0.78,
              }}
            />
          </div>
          {player.ammoEnabled && (
            <>
              <div className="flex items-baseline justify-between mt-2 mb-1">
                <span
                  className={`${compact ? 'text-[11px]' : 'text-xs'} font-bold tracking-wider uppercase ${
                    ammoState === 'empty'
                      ? 'text-rose-400'
                      : ammoState === 'low'
                        ? 'text-amber-300'
                        : 'text-amber-200/90'
                  }`}
                >
                  {ammoLabel}
                </span>
                <span
                  className={`font-mono-num ${compact ? 'text-[11px]' : 'text-xs'} font-bold ${
                    ammoState === 'empty' ? 'text-rose-400' : 'text-amber-200'
                  }`}
                >
                  {ammoVal} / {ammoMax}
                </span>
              </div>
              <div
                className={`${
                  compact ? 'h-1.5' : 'h-2'
                } sv-bar-track w-full bg-slate-950/90 rounded-sm overflow-hidden border border-slate-800/90`}
              >
                <div
                  className="sv-bar-fill h-full transition-[width] duration-75 ease-out"
                  style={{
                    width: `${ammoPct}%`,
                    backgroundColor: ammoState === 'empty' ? '#f43f5e' : '#f59e0b',
                  }}
                />
              </div>
            </>
          )}
          {player.signatureMechanicLabel && (
            <div
              className="mt-2 flex items-center justify-between gap-2 rounded-md border px-2 py-1 text-[10px] font-semibold"
              style={{
                borderColor: `${player.signatureMechanicHex ?? '#38bdf8'}55`,
                backgroundColor: `${player.signatureMechanicHex ?? '#38bdf8'}14`,
                color: player.signatureMechanicHex ?? '#bae6fd',
              }}
            >
              <span className="uppercase tracking-wider font-black shrink-0">
                {player.signatureMechanicLabel}
              </span>
              <span className="text-slate-300 truncate">{player.signatureMechanicHint}</span>
            </div>
          )}
        </>
      )}

      {isPvp ? (
        <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs md:text-sm text-slate-200">
          <span>Rounds</span>
          <div className="flex items-center gap-2 font-mono-num">
            {Array.from({ length: roundsToWin }).map((_, idx) => (
              <span
                key={idx}
                className="w-4 h-2.5 rounded-xs border border-slate-700"
                style={{
                  backgroundColor: idx < player.pvpWins ? player.colorHex : 'transparent',
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-x-2 ${
            compact ? 'text-xs' : 'text-sm'
          } text-slate-200 font-mono-num`}
        >
          <span>DMG {player.baseDamage}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>ARM {player.armorPct}%</span>
          {(isRoguelike || !compact) && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>CRIT {player.critChancePct}%</span>
            </>
          )}
          <span className={`w-full mt-1 ${compact ? 'text-[11px]' : 'text-xs'} text-sky-300/95 font-sans font-medium truncate`}>
            {player.isBroomOnly ? (
              <>
                Astral Broom · Umbrella Moveset · Broom Only
                {(player.transformTier ?? 0) > 1 && player.transformName
                  ? ` · ${player.transformName}`
                  : ''}
              </>
            ) : player.southParkBoy ? (
              <>
                {SOUTH_PARK_BOYS[player.southParkBoy].shortName} ·{' '}
                {getSouthParkMeleeDef(player.southParkMelee ?? 'sp_sword_truths').shortLabel} ·{' '}
                {getSouthParkRangedDef(player.southParkRanged ?? 'sp_boomstick').shortLabel}
              </>
            ) : player.themedHeroName ? (
              <>
                {player.themedHeroName} ·{' '}
                {getMeleeWeaponDef(player.meleeWeapon ?? 'sword').shortLabel} ·{' '}
                {getRangedWeaponDef(player.rangedWeapon ?? 'dual_handguns').shortLabel}
              </>
            ) : (
              <>
                {getMeleeWeaponDef(player.meleeWeapon).shortLabel} ·{' '}
                {isDarkSouls || !player.rangedWeapon
                  ? 'Ranged Locked'
                  : getRangedWeaponDef(player.rangedWeapon).shortLabel}
                {(player.transformTier ?? 0) > 1 && player.transformName
                  ? ` · ${player.transformName}`
                  : ''}
              </>
            )}
          </span>
          {player.lastPickupLabel && (
            <span className="w-full mt-0.5 text-xs md:text-sm text-amber-300 font-semibold truncate">
              + {player.lastPickupLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function ColorSwatchPicker({
  label,
  selected,
  disabledColor,
  disabledColors,
  compact,
  onSelect,
}: {
  label?: string;
  selected: FighterColorId;
  disabledColor?: FighterColorId;
  disabledColors?: FighterColorId[];
  compact?: boolean;
  onSelect: (id: FighterColorId) => void;
}) {
  return (
    <div>
      {label && (
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-xs font-semibold text-slate-200">{label}</span>
          <span className="text-xs text-slate-400">
            {FIGHTER_COLORS.find((c) => c.id === selected)?.name}
          </span>
        </div>
      )}
      <div className={`grid grid-cols-6 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {FIGHTER_COLORS.map((col) => {
          const isSelected = col.id === selected;
          const isTaken =
            disabledColor === col.id || Boolean(disabledColors?.includes(col.id));
          return (
            <button
              key={col.id}
              type="button"
              disabled={isTaken}
              onClick={() => onSelect(col.id)}
              title={isTaken ? `${col.name} (In Use)` : col.name}
              aria-label={`${label ?? 'Color'}: ${col.name}`}
              className={`${
                compact ? 'h-8' : 'h-10'
              } rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                isSelected
                  ? 'border-white bg-slate-800 scale-[1.03]'
                  : isTaken
                    ? 'border-slate-800 bg-slate-900/40 opacity-30 cursor-not-allowed'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
              }`}
            >
              <span
                className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} rounded-xs`}
                style={{
                  backgroundColor: col.hex,
                  boxShadow: isSelected ? `0 0 12px ${col.hex}` : 'none',
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const INPUT_OPTIONS: InputSourceId[] = [
  'keyboard_p1',
  'keyboard_p2',
  'gamepad:0',
  'gamepad:1',
  'gamepad:2',
  'gamepad:3',
];

function ControllerSlotSelector({
  slotIndex,
  value,
  colorHex,
  colorName,
  connectedPads,
  detectingSlot,
  onStartDetect,
  onCancelDetect,
  onChange,
  showKeyboardOptions = true,
  allowAuto = false,
}: {
  slotIndex: number;
  value: InputSourceId;
  colorHex: string;
  colorName: string;
  connectedPads: ConnectedGamepadInfo[];
  detectingSlot: number | null;
  onStartDetect: (slotIndex: number) => void;
  onCancelDetect: () => void;
  onChange: (source: InputSourceId) => void;
  showKeyboardOptions?: boolean;
  allowAuto?: boolean;
}) {
  const isDetecting = detectingSlot === slotIndex;
  const padIdx = parseGamepadIndex(value);
  const matchedPad = padIdx !== null ? connectedPads.find((p) => p.index === padIdx) : null;

  const options = INPUT_OPTIONS.filter((opt) => {
    if (!showKeyboardOptions && (opt === 'keyboard_p1' || opt === 'keyboard_p2')) return false;
    return true;
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="w-2.5 h-2.5 rounded-xs shrink-0"
          style={{ backgroundColor: colorHex }}
        />
        <span className="text-xs font-semibold text-white">P{slotIndex + 1}</span>
        <span className="text-xs text-slate-400 truncate">· {colorName}</span>
        {matchedPad && (
          <span
            className={`text-[11px] truncate ${
              matchedPad.isActiveNow ? 'text-emerald-400 font-semibold' : 'text-sky-400'
            }`}
          >
            · {matchedPad.displayName}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <select
          aria-label={`Player ${slotIndex + 1} Input Controller`}
          value={value}
          onChange={(e) => onChange(e.target.value as InputSourceId)}
          className="h-7 px-2 rounded bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs text-slate-200 cursor-pointer"
        >
          {allowAuto && <option value="auto">Keyboard + Pad #1</option>}
          {options.map((opt) => {
            const pIdx = parseGamepadIndex(opt);
            const pad = pIdx !== null ? connectedPads.find((g) => g.index === pIdx) : null;
            const suffix =
              pIdx !== null ? (pad ? ` · Connected` : ` · Ready`) : '';
            return (
              <option key={opt} value={opt}>
                {formatInputSourceLabel(opt)}
                {suffix}
              </option>
            );
          })}
        </select>

        {isDetecting ? (
          <button
            type="button"
            onClick={onCancelDetect}
            className="h-7 px-2.5 rounded bg-amber-500 text-slate-950 text-[11px] font-bold animate-pulse cursor-pointer whitespace-nowrap"
          >
            Press Any Button…
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartDetect(slotIndex)}
            title="Press any button on an XInput controller to assign it to this player"
            className="h-7 px-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Gamepad2 className="w-3 h-3 text-sky-400" />
            <span>Detect</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StickFighterEngine | null>(null);
  const mmtmCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [records, setRecords] = useState<LocalRecords>(() => loadRecords());
  const [localRuns, setLocalRuns] = useState<LocalRunEntry[]>(() => loadLocalRuns());
  const [dbAvailable, setDbAvailable] = useState<boolean>(false);
  const dbAvailableRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [draftCursor, setDraftCursor] = useState<0 | 1 | 2>(0);
  const draftCursorRef = useRef<0 | 1 | 2>(0);

  const [menuTab, setMenuTab] = useState<MenuTab>('survival');
  const [coopSubMode, setCoopSubMode] = useState<
    'coop_survival' | 'coop_story' | 'coop_roguelike'
  >('coop_roguelike');
  const [localPlayerCount, setLocalPlayerCount] = useState<2 | 3 | 4>(2);

  const [playerColors, setPlayerColors] = useState<
    [FighterColorId, FighterColorId, FighterColorId, FighterColorId]
  >(() => {
    const rec = loadRecords();
    const base = rec.playerColors;
    if (base && base.length >= 4) {
      return [base[0], base[1], base[2], base[3]];
    }
    const c1 = rec.p1Color;
    const c2 = rec.p2Color === c1 ? 'red' : rec.p2Color;
    const unused = FIGHTER_COLORS.map((c) => c.id).filter((id) => id !== c1 && id !== c2);
    return [c1, c2, unused[0] ?? 'green', unused[1] ?? 'yellow'];
  });

  const [playerInputs, setPlayerInputs] = useState<
    [InputSourceId, InputSourceId, InputSourceId, InputSourceId]
  >(() => {
    const rec = loadRecords();
    const saved = rec.playerInputs;
    if (saved && saved.length >= 4) {
      return [saved[0], saved[1], saved[2], saved[3]];
    }
    return ['keyboard_p1', 'keyboard_p2', 'gamepad:1', 'gamepad:2'];
  });

  const [playerMeleeWeapons, setPlayerMeleeWeapons] = useState<
    [MeleeWeaponId, MeleeWeaponId, MeleeWeaponId, MeleeWeaponId]
  >(() => {
    const rec = loadRecords();
    const saved = rec.playerMeleeWeapons;
    if (saved && saved.length >= 4) {
      return [saved[0], saved[1], saved[2], saved[3]];
    }
    return ['sword', 'staff', 'umbrella', 'dual_daggers'];
  });

  const [playerRangedWeapons, setPlayerRangedWeapons] = useState<
    [RangedWeaponId, RangedWeaponId, RangedWeaponId, RangedWeaponId]
  >(() => {
    const rec = loadRecords();
    const saved = rec.playerRangedWeapons;
    if (saved && saved.length >= 4) {
      return [saved[0], saved[1], saved[2], saved[3]];
    }
    return ['dual_handguns', 'machine_gun', 'fast_shotgun', 'dual_handguns'];
  });

  const [mmtmSettings, setMmtmSettings] = useState<MmtmSettings>(() => loadMmtmSettings());
  const [effectiveMmtmMode, setEffectiveMmtmMode] = useState<MmtmMode>(
    () => loadMmtmSettings().mode,
  );
  const [menuTheme, setMenuTheme] = useState<MenuThemeConfig>(() => loadMenuTheme());
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [displayModalOpen, setDisplayModalOpen] = useState(false);
  const [controlsModalOpen, setControlsModalOpen] = useState(false);
  const [controlsModalTab, setControlsModalTab] = useState<KeyBindGroup>('p1');
  const [capturingKeybind, setCapturingKeybind] = useState(false);
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(() => loadKeyBindings());
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() =>
    loadDisplaySettings(),
  );
  const [desktopSize, setDesktopSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.screen?.width || window.innerWidth : 1920,
    height: typeof window !== 'undefined' ? window.screen?.height || window.innerHeight : 1080,
  }));
  const [shutdownConfirmOpen, setShutdownConfirmOpen] = useState(false);
  const [shuttingDown, setShuttingDown] = useState(false);
  const [shutdownComplete, setShutdownComplete] = useState<{
    serverStopped: boolean;
    detail: string;
  } | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyId>(() => loadRecords().difficulty);
  const [darkSoulsControls, setDarkSoulsControls] = useState<DarkSoulsControlsConfig>(
    () => loadRecords().darkSoulsControls,
  );
  const [southParkBoy, setSouthParkBoy] = useState<SouthParkBoyId>(
    () => loadRecords().southParkBoy,
  );
  const [southParkMelee, setSouthParkMelee] = useState<SouthParkMeleeId>(
    () => loadRecords().southParkMelee,
  );
  const [southParkRanged, setSouthParkRanged] = useState<SouthParkRangedId>(
    () => loadRecords().southParkRanged,
  );
  const [southParkAutoLoadout, setSouthParkAutoLoadout] = useState<boolean>(
    () => loadRecords().southParkAutoLoadout,
  );
  const [ammoSystemEnabled, setAmmoSystemEnabled] = useState<boolean>(
    () => loadRecords().ammoSystemEnabled !== false,
  );
  const [musicPreference, setMusicPreferenceState] = useState<MusicPreference>(
    () => loadRecords().musicPreference,
  );
  const [musicTrackIndex, setMusicTrackIndex] = useState<number>(
    () => loadRecords().musicTrackIndex ?? 0,
  );
  const [musicShuffle, setMusicShuffle] = useState<boolean>(
    () => Boolean(loadRecords().musicShuffle),
  );
  const [musicBankLocked, setMusicBankLockedState] = useState<boolean>(
    () => Boolean(loadRecords().musicBankLocked),
  );
  const [musicFavoritesLocked, setMusicFavoritesLockedState] = useState<boolean>(
    () => Boolean(loadRecords().musicFavoritesLocked),
  );
  const [musicFavoriteIds, setMusicFavoriteIds] = useState<string[]>(
    () => loadRecords().musicFavoriteIds ?? [],
  );
  const [idleLoungeMinutes, setIdleLoungeMinutes] = useState<IdleLoungeMinutes>(
    () => loadRecords().idleLoungeMinutes ?? 0,
  );
  const [idleLoungeTarget, setIdleLoungeTarget] = useState<IdleLoungeTarget>(
    () => loadRecords().idleLoungeTarget ?? 'splash',
  );
  const [splashLoungeActive, setSplashLoungeActive] = useState(false);
  const [musicJukeboxOpen, setMusicJukeboxOpen] = useState(false);
  const [jukeboxInitialTab, setJukeboxInitialTab] = useState<'soundtracks' | 'splash'>('soundtracks');
  const [returnToJukeboxAfterSplash, setReturnToJukeboxAfterSplash] = useState(false);
  const [themedHeroSelections, setThemedHeroSelections] = useState<
    Partial<Record<ThemedUniverseId, string>>
  >(() => loadRecords().themedHeroSelections ?? {});
  const [megaSonicHero, setMegaSonicHero] = useState<MegaSonicHeroId>(
    () => loadRecords().megaSonicHero ?? 'mega',
  );
  const [megaSonicStartStage, setMegaSonicStartStage] = useState<number>(1);
  const [megaSonicActive, setMegaSonicActive] = useState<boolean>(false);
  const [vectormonActive, setVectormonActive] = useState<boolean>(false);
  const [rhythmActive, setRhythmActive] = useState<boolean>(false);
  const [rhythmInitialBossId, setRhythmInitialBossId] = useState<string | null>(null);
  const [vectorChessActive, setVectorChessActive] = useState<boolean>(false);
  const [bossPlayActive, setBossPlayActive] = useState<boolean>(false);
  const [bossPlayInitialId, setBossPlayInitialId] = useState<string | null>(null);
  const [arenaForgeActive, setArenaForgeActive] = useState<boolean>(false);
  const [vectorBrawlActive, setVectorBrawlActive] = useState<boolean>(false);
  const [coreSiegeActive, setCoreSiegeActive] = useState<boolean>(false);
  const [draftArenaActive, setDraftArenaActive] = useState<boolean>(false);
  const [vectormonPvpActive, setVectormonPvpActive] = useState<boolean>(false);
  const [bongoBossActive, setBongoBossActive] = useState<boolean>(false);
  const [latentDriftActive, setLatentDriftActive] = useState<boolean>(false);
  const [gundamCommandActive, setGundamCommandActive] = useState<boolean>(false);
  const [ovaShowcaseActive, setOvaShowcaseActive] = useState<boolean>(false);
  const [ovaUnlockToastOpen, setOvaUnlockToastOpen] = useState<boolean>(false);
  const [bongoWardrobeInitOpen, setBongoWardrobeInitOpen] = useState<boolean>(false);
  const [splashActive, setSplashActive] = useState<boolean>(() => {
    if (typeof window === 'undefined' || hasBootSplashCompleted()) return false;
    const params = new URLSearchParams(window.location.search);
    return !params.has('bongoPet') && params.get('autostart') !== '1';
  });
  const [splashReplaySession, setSplashReplaySession] = useState<BootSplashSession | null>(null);
  const [modeIntroPref, setModeIntroPref] = useState<ModeIntroPreference>(() =>
    loadModeIntroPreference(),
  );
  const [activeModeIntro, setActiveModeIntro] = useState<{
    plan: ModeIntroPlan;
    nonce: number;
  } | null>(null);
  const modeIntroNonceRef = useRef(0);
  const pendingIntroStartActionRef = useRef<(() => void) | null>(null);
  const [cpuAutoPlay, setCpuAutoPlay] = useCpuAutoPlay(false);
  const [demoActive, setDemoActive] = useState<boolean>(false);
  const [demoIndex, setDemoIndex] = useState<number>(0);
  const [demoSecondsLeft, setDemoSecondsLeft] = useState<number>(DEMO_PLAYLIST[0]!.durationSec);
  const demoArmedAtRef = useRef<number>(0);
  const demoOrderRef = useRef<number[]>([]);
  const demoCursorRef = useRef<number>(0);
  const [shelfModeIds, setShelfModeIds] = useState<CatalogModeId[]>(() =>
    loadShelfModeIds(IS_STATIC_ITCH),
  );
  const [focusedModeId, setFocusedModeId] = useState<CatalogModeId>(() => {
    const initial = loadShelfModeIds(IS_STATIC_ITCH)[0];
    return initial ?? 'survival';
  });
  const [modeGalleryOpen, setModeGalleryOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [customizeDrawerOpen, setCustomizeDrawerOpen] = useState(false);
  const [activeMutators, setActiveMutators] = useState<MutatorId[]>(() => loadActiveMutators());
  const toggleMutator = (id: MutatorId) => {
    setActiveMutators((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveActiveMutators(next);
      return next;
    });
  };
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [dailyState, setDailyState] = useState<DailyChallengesState>(
    () => loadDailyChallengesState(),
  );
  const [bossCompendium, setBossCompendium] = useState<BossCompendiumState>(
    () => loadBossCompendium(),
  );
  const allBossesUnlocked = useMemo(
    () => isOvaShowcaseUnlocked(bossCompendium, BOSS_CATALOG),
    [bossCompendium],
  );
  useEffect(() => {
    setShelfModeIds((prev) =>
      sanitizeShelfModeIds(prev, IS_STATIC_ITCH, undefined, {
        includeAllBossesSecret: allBossesUnlocked,
      }),
    );
    if (!allBossesUnlocked) return;
    const ovaSave = loadOvaSave();
    if (!ovaSave.unlockBannerSeen) {
      setOvaUnlockToastOpen(true);
    }
  }, [allBossesUnlocked]);
  const dismissOvaUnlockToast = useCallback(() => {
    setOvaUnlockToastOpen(false);
    const prev = loadOvaSave();
    if (!prev.unlockBannerSeen) {
      saveOvaSave({ ...prev, unlockBannerSeen: true });
    }
  }, []);
  const [bossAvatarModalOpen, setBossAvatarModalOpen] = useState(false);
  const [bossStatsModalOpen, setBossStatsModalOpen] = useState(false);
  const [bossGalleryModalOpen, setBossGalleryModalOpen] = useState(false);
  const [galleryPlayingBossId, setGalleryPlayingBossId] = useState<string | null>(null);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [cheatState, setCheatState] = useState<PersistedCheatState>(() => loadCheatState());
  const [theCheatModalOpen, setTheCheatModalOpen] = useState(false);
  const activeCheatCount = getActiveCheatCount(cheatState.flags);
  const handleUnlockTheCheat = () => {
    setCheatState((prev) => {
      if (prev.unlocked) return prev;
      const next: PersistedCheatState = { ...prev, unlocked: true };
      saveCheatState(next);
      return next;
    });
  };
  const handleToggleCheat = (id: CheatId) => {
    setCheatState((prev) => {
      const nextEnabled = !prev.flags[id];
      const nextFlags = { ...prev.flags, [id]: nextEnabled };
      const next: PersistedCheatState = { unlocked: true, flags: nextFlags };
      saveCheatState(next);
      if (id === 'unlockAllBosses') {
        if (nextEnabled) {
          if (loadBossBackupJson() === null) {
            saveBossBackupJson(getRawBossCompendiumJson() ?? '');
          }
          setBossCompendium(unlockAllCatalogBosses());
        } else {
          const backup = loadBossBackupJson();
          setBossCompendium(restoreBossCompendiumSnapshot(backup || null));
          saveBossBackupJson(null);
        }
      }
      engineRef.current?.setCheatFlags(nextFlags);
      return next;
    });
  };
  const handleDisableAllCheats = () => {
    setCheatState((prev) => {
      if (prev.flags.unlockAllBosses) {
        const backup = loadBossBackupJson();
        setBossCompendium(restoreBossCompendiumSnapshot(backup || null));
        saveBossBackupJson(null);
      }
      const nextFlags = { ...DEFAULT_CHEAT_FLAGS };
      const next: PersistedCheatState = { ...prev, flags: nextFlags };
      saveCheatState(next);
      engineRef.current?.setCheatFlags(nextFlags);
      return next;
    });
  };
  const handleDisableCheatMenu = () => {
    setTheCheatModalOpen(false);
    setCheatState((prev) => {
      if (prev.flags.unlockAllBosses) {
        const backup = loadBossBackupJson();
        setBossCompendium(restoreBossCompendiumSnapshot(backup || null));
        saveBossBackupJson(null);
      }
      const nextFlags = { ...DEFAULT_CHEAT_FLAGS };
      const next: PersistedCheatState = { unlocked: false, flags: nextFlags };
      saveCheatState(next);
      engineRef.current?.setCheatFlags(nextFlags);
      return next;
    });
  };
  useEffect(() => {
    engineRef.current?.setCheatFlags(cheatState.flags);
  }, [cheatState.flags]);
  const aboutClickRef = useRef<{ count: number; timer: number | null }>({
    count: 0,
    timer: null,
  });
  const handleTitleSecretClick = () => {
    const state = aboutClickRef.current;
    if (state.timer !== null) {
      window.clearTimeout(state.timer);
    }
    state.count += 1;
    if (state.count >= 7) {
      state.count = 0;
      state.timer = null;
      setBossCompendium(recordMenuEasterEggFound('about_title'));
      setAboutModalOpen(true);
      return;
    }
    state.timer = window.setTimeout(() => {
      aboutClickRef.current.count = 0;
      aboutClickRef.current.timer = null;
    }, 3500);
  };
  const [displayScore, setDisplayScore] = useState(0);
  const [scoreFlash, setScoreFlash] = useState(false);

  const [connectedPads, setConnectedPads] = useState<ConnectedGamepadInfo[]>(() =>
    listConnectedGamepads(),
  );
  const [detectingSlot, setDetectingSlot] = useState<number | null>(null);

  const [pvpRoundsToWin, setPvpRoundsToWin] = useState<2 | 3>(2);
  const [pvpThemeIndex, setPvpThemeIndex] = useState<number>(0);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const authUserRef = useRef<User | null>(null);
  authUserRef.current = authUser;
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardCategory, setLeaderboardCategory] =
    useState<LeaderboardTabId>('survival_time');
  const [submissionState, setSubmissionState] = useState<
    'idle' | 'submitting' | 'submitted' | 'error'
  >('idle');
  const [submissionMessage, setSubmissionMessage] = useState<string | null>(null);
  const [lastLocalRunId, setLastLocalRunId] = useState<string | null>(null);
  const [submittingRunId, setSubmittingRunId] = useState<string | null>(null);
  const [submittingAll, setSubmittingAll] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Online Multiplayer state
  const onlineClientRef = useRef<OnlineClient | null>(null);
  const activeOnlineMatchRef = useRef(false);
  const [onlineStatus, setOnlineStatus] = useState<ConnectionStatus>('disconnected');
  const [onlineClientId, setOnlineClientId] = useState<string | null>(null);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomPublicState | null>(null);
  const [onlineLatencyMs, setOnlineLatencyMs] = useState<number | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineMode, setOnlineMode] = useState<OnlineMode>('online_pvp');
  const [onlineIsPublic, setOnlineIsPublic] = useState(true);
  const [onlineNickname, setOnlineNickname] = useState(() => {
    try {
      return localStorage.getItem('strikevector_callsign') || 'VectorFighter';
    } catch {
      return 'VectorFighter';
    }
  });
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityId>(() =>
    loadGraphicsQuality(),
  );
  const [renderEdition, setRenderEdition] = useState<RenderEditionId>(() =>
    loadRenderEdition(),
  );
  const [copiedCode, setCopiedCode] = useState(false);

  const p1Color = playerColors[0];
  const p2Color = playerColors[1];

  useEffect(() => {
    draftCursorRef.current = draftCursor;
  }, [draftCursor]);

  useEffect(() => {
    setDraftCursor(0);
  }, [gameState, hud.draftPrompt?.playerSlot, hud.level]);

  useEffect(() => {
    dbAvailableRef.current = dbAvailable;
  }, [dbAvailable]);

  // Check backend database availability once on startup
  useEffect(() => {
    if (IS_STATIC_ITCH) {
      setDbAvailable(false);
      return;
    }
    fetchServerHealth().then((health) => {
      if (health) {
        setDbAvailable(health.databaseConfigured);
      } else {
        setDbAvailable(false);
      }
    });
  }, []);

  // Poll connected XInput controllers & listen for connect/disconnect while in Title Menu
  useEffect(() => {
    if (gameState !== 'TITLE_MENU') {
      setDetectingSlot(null);
      return;
    }

    let timer: ReturnType<typeof setInterval> | null = null;
    const stopTimer = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
    const ensureTimer = () => {
      if (timer === null) {
        timer = setInterval(refreshPads, detectingSlot !== null ? 70 : 280);
      }
    };

    const refreshPads = () => {
      const pads = listConnectedGamepads();
      setConnectedPads(pads);

      if (detectingSlot !== null) {
        ensureTimer();
        const active = pads.find((p) => p.isActiveNow);
        if (active) {
          const targetSource = `gamepad:${active.index}` as InputSourceId;
          setPlayerInputs((prev) => {
            const next: [InputSourceId, InputSourceId, InputSourceId, InputSourceId] = [
              ...prev,
            ] as [InputSourceId, InputSourceId, InputSourceId, InputSourceId];
            const existingIdx = next.findIndex((s, i) => i !== detectingSlot && s === targetSource);
            if (existingIdx !== -1) {
              next[existingIdx] = next[detectingSlot];
            }
            next[detectingSlot] = targetSource;
            setRecords(setPlayerInputsPreference(next));
            return next;
          });
          setDetectingSlot(null);
        }
      } else if (pads.length > 0) {
        ensureTimer();
      } else {
        stopTimer();
      }
    };

    refreshPads();
    window.addEventListener('gamepadconnected', refreshPads);
    window.addEventListener('gamepaddisconnected', refreshPads);
    return () => {
      stopTimer();
      window.removeEventListener('gamepadconnected', refreshPads);
      window.removeEventListener('gamepaddisconnected', refreshPads);
    };
  }, [gameState, detectingSlot]);

  // Sync P1 preferred controller for Online mode as well
  useEffect(() => {
    const p1Input = playerInputs[0];
    engineRef.current?.setOnlineInputSource(p1Input === 'keyboard_p1' ? 'auto' : p1Input);
  }, [playerInputs]);

  useEffect(() => {
    const bridge = getDesktopBridge();
    if (!bridge) return;
    let active = true;
    void bridge.getDisplaySettings?.().then((state) => {
      if (!active || !state) return;
      setDisplaySettings({ resolution: state.resolution, borderless: state.borderless });
      if (state.desktopWidth > 0 && state.desktopHeight > 0) {
        setDesktopSize({ width: state.desktopWidth, height: state.desktopHeight });
      }
    });
    const unsubscribe = bridge.onDisplaySettingsChanged?.((state) => {
      if (!state) return;
      setDisplaySettings({ resolution: state.resolution, borderless: state.borderless });
      if (state.desktopWidth > 0 && state.desktopHeight > 0) {
        setDesktopSize({ width: state.desktopWidth, height: state.desktopHeight });
      }
    });
    const unsubscribeBongo = bridge.onBongoOpenWardrobe?.(() => {
      setBongoWardrobeInitOpen(true);
      setBongoBossActive(true);
    });
    const unsubscribeBongoMenu = bridge.onBongoOpenMainMenu?.(() => {
      bongoReturnToMainRef.current();
    });
    return () => {
      active = false;
      unsubscribe?.();
      unsubscribeBongo?.();
      unsubscribeBongoMenu?.();
    };
  }, []);

  const handleLaunchBongoBoss = useCallback(() => {
    engineRef.current?.audio.unlock();
    const bridge = getDesktopBridge();
    if (bridge?.openBongoPet) {
      const saved = loadBongoBossSave().settings;
      setBongoWardrobeInitOpen(false);
      setBongoBossActive(false);
      void bridge.openBongoPet({
        opacity: saved.opacity,
        alwaysOnTop: saved.alwaysOnTop,
        scale: saved.scale,
        posX: saved.posX,
        posY: saved.posY,
      });
      return;
    }
    setBongoWardrobeInitOpen(false);
    setBongoBossActive(true);
  }, []);

  const handleUpdateDisplaySettings = useCallback((next: DisplaySettings) => {
    setDisplaySettings(next);
    void applyDisplaySettings(next).then((applied) => {
      setDisplaySettings(applied);
    });
  }, []);

  const handleUpdateKeyBindings = useCallback(
    (next: KeyBindings) => {
      const saved = saveKeyBindings(next);
      setKeyBindings(saved);
      const flaskCode = saved.p1_flask;
      if (flaskCode === 'KeyQ' || flaskCode === 'KeyR' || flaskCode === 'KeyU') {
        if (darkSoulsControls.flaskKey !== flaskCode) {
          const dsNext: DarkSoulsControlsConfig = { ...darkSoulsControls, flaskKey: flaskCode };
          setDarkSoulsControls(dsNext);
          setRecords(setDarkSoulsControlsPreference(dsNext));
          engineRef.current?.setDarkSoulsControls(dsNext);
        }
      }
    },
    [darkSoulsControls],
  );

  const handleResetKeyBindings = useCallback(() => {
    const reset = resetKeyBindings();
    setKeyBindings(reset);
    if (darkSoulsControls.flaskKey !== 'KeyQ') {
      const dsNext = { ...darkSoulsControls, flaskKey: 'KeyQ' as const };
      setDarkSoulsControls(dsNext);
      setRecords(setDarkSoulsControlsPreference(dsNext));
      engineRef.current?.setDarkSoulsControls(dsNext);
    }
  }, [darkSoulsControls]);

  const anyModalOpen =
    shutdownConfirmOpen ||
    aboutModalOpen ||
    theCheatModalOpen ||
    bossStatsModalOpen ||
    bossAvatarModalOpen ||
    bossGalleryModalOpen ||
    modeGalleryOpen ||
    settingsModalOpen ||
    customizeDrawerOpen ||
    leaderboardOpen ||
    dailyModalOpen ||
    displayModalOpen ||
    controlsModalOpen ||
    themeModalOpen ||
    musicJukeboxOpen ||
    Boolean(activeModeIntro);

  // Close topmost open modal on Escape (including synthetic Escape from controller Start/B)
  useEffect(() => {
    if (!anyModalOpen || capturingKeybind) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' && e.key !== 'Escape') return;
      if (shutdownConfirmOpen) {
        if (!shuttingDown) setShutdownConfirmOpen(false);
      } else if (theCheatModalOpen) {
        setTheCheatModalOpen(false);
      } else if (aboutModalOpen) {
        setAboutModalOpen(false);
      } else if (displayModalOpen) {
        setDisplayModalOpen(false);
      } else if (themeModalOpen) {
        setThemeModalOpen(false);
      } else if (controlsModalOpen) {
        setControlsModalOpen(false);
      } else if (bossStatsModalOpen) {
        setBossStatsModalOpen(false);
      } else if (bossAvatarModalOpen) {
        setBossAvatarModalOpen(false);
      } else if (leaderboardOpen) {
        setLeaderboardOpen(false);
      } else if (dailyModalOpen) {
        setDailyModalOpen(false);
      } else if (settingsModalOpen) {
        setSettingsModalOpen(false);
      } else if (customizeDrawerOpen) {
        setCustomizeDrawerOpen(false);
      }
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    anyModalOpen,
    capturingKeybind,
    shutdownConfirmOpen,
    shuttingDown,
    theCheatModalOpen,
    aboutModalOpen,
    bossStatsModalOpen,
    bossAvatarModalOpen,
    settingsModalOpen,
    customizeDrawerOpen,
    leaderboardOpen,
    dailyModalOpen,
    controlsModalOpen,
    displayModalOpen,
    themeModalOpen,
  ]);

  useGamepadMenuController({
    preferredPadIndex: parseGamepadIndex(playerInputs[0]),
    anyModalOpen,
    inMegaSonic: megaSonicActive || vectormonActive || rhythmActive,
    inVampireMode: gameState === 'TITLE_MENU' && menuTab === 'vampire_survivors',
    gameState,
    disableSpatialNav: modeGalleryOpen || (gameState === 'DRAFT_PICK' && !anyModalOpen),
    suspend:
      Boolean(shutdownComplete) ||
      splashActive ||
      Boolean(splashReplaySession) ||
      detectingSlot !== null ||
      capturingKeybind ||
      (vectormonActive && !anyModalOpen),
  });

  // Sync MMTM visual state & overlay opacity into Pixi middle layer (disabled when Reduced Flashing or South Park is active)
  useEffect(() => {
    const southParkActive =
      gameState === 'TITLE_MENU' ? menuTab === 'south_park' : hud.mode === 'south_park';
    const activeMode = mmtmSettings.dynamicMode ? effectiveMmtmMode : mmtmSettings.mode;
    engineRef.current?.setMmtmVisualState(
      mmtmSettings.enabled && !records.reducedFlashing && !southParkActive,
      activeMode,
      mmtmSettings.overlayOpacity,
    );
  }, [
    mmtmSettings.enabled,
    mmtmSettings.mode,
    mmtmSettings.dynamicMode,
    effectiveMmtmMode,
    mmtmSettings.overlayOpacity,
    records.reducedFlashing,
    gameState,
    menuTab,
    hud.mode,
  ]);

  // Animated rolling arcade score counter
  useEffect(() => {
    if (hud.score === 0) {
      setDisplayScore(0);
      setScoreFlash(false);
      return;
    }
    if (displayScore === hud.score) {
      const clearTimer = window.setTimeout(() => setScoreFlash(false), 240);
      return () => window.clearTimeout(clearTimer);
    }

    setScoreFlash(true);
    const timer = window.setInterval(() => {
      setDisplayScore((prev) => {
        if (prev >= hud.score) return hud.score;
        const diff = hud.score - prev;
        const step = Math.max(1, Math.ceil(diff * 0.28));
        return prev + step >= hud.score ? hud.score : prev + step;
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [hud.score, displayScore]);

  const submitQueuedRun = useCallback(async (runEntry: LocalRunEntry) => {
    if (!authUserRef.current) return null;
    const res = await submitRunToLeaderboard(runEntry);
    updateLocalRunSyncState(runEntry.id, true);
    setLocalRuns(loadLocalRuns());
    setProfile(res.profile);
    return res.profile;
  }, []);

  const handleSubmitRun = async (runSummary: RunSummary, localRunId?: string | null) => {
    if (
      runSummary.mode === 'pvp' ||
      isLocalOnlyMode(runSummary.mode) ||
      !authUserRef.current
    )
      return;
    setSubmissionState('submitting');
    setSubmissionMessage(null);
    try {
      const res = await submitRunToLeaderboard(runSummary);
      setProfile(res.profile);
      if (localRunId) {
        updateLocalRunSyncState(localRunId, true);
        setLocalRuns(loadLocalRuns());
      }
      setDbAvailable(true);
      setSubmissionState('submitted');
      setSubmissionMessage('Run verified and posted to global leaderboards.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to post run to global leaderboards.';
      if (localRunId) {
        updateLocalRunSyncState(localRunId, false, msg);
        setLocalRuns(loadLocalRuns());
      }
      setSubmissionState('error');
      setSubmissionMessage(
        `${msg} Saved locally — submit later from Leaderboards.`,
      );
    }
  };

  const handleSubmitLocalRun = async (runId: string) => {
    const entry = loadLocalRuns().find((r) => r.id === runId);
    if (!entry || entry.synced || !authUserRef.current) return;
    setSubmittingRunId(runId);
    setSyncError(null);
    try {
      await submitQueuedRun(entry);
      setDbAvailable(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit run.';
      updateLocalRunSyncState(runId, false, msg);
      setLocalRuns(loadLocalRuns());
      setSyncError(msg);
    } finally {
      setSubmittingRunId(null);
    }
  };

  const handleSubmitAllPending = async () => {
    if (!authUserRef.current) return;
    const pending = loadLocalRuns().filter(
      (r) => !r.synced && !isLocalOnlyMode(r.mode),
    );
    if (pending.length === 0) return;

    setSubmittingAll(true);
    setSyncError(null);
    try {
      for (const entry of pending) {
        try {
          await submitQueuedRun(entry);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Submission paused on server error.';
          updateLocalRunSyncState(entry.id, false, msg);
          setLocalRuns(loadLocalRuns());
          setSyncError(msg);
          break;
        }
      }
    } finally {
      setSubmittingAll(false);
    }
  };

  const handleDeleteLocalRun = (runId: string) => {
    setLocalRuns(deleteLocalRun(runId));
  };

  const handleClearSyncedRuns = () => {
    setLocalRuns(clearSyncedLocalRuns());
  };

  const refreshPublicRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const list = await fetchPublicRooms();
      setPublicRooms(list);
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (IS_STATIC_ITCH) {
      return;
    }
    let cancelled = false;
    let unsub: (() => void) | null = null;
    const bootTimer = window.setTimeout(() => {
      void Promise.all([import('firebase/auth'), import('./lib/firebase')])
        .then(([{ onAuthStateChanged }, { auth }]) => {
          if (cancelled) return;
          unsub = onAuthStateChanged(auth, async (user) => {
            authUserRef.current = user;
            setAuthUser(user);
            if (user) {
              try {
                const synced = await fetchProfile();
                setProfile(synced);
                setOnlineNickname((prev) =>
                  prev === 'VectorFighter' ? synced.nickname : prev,
                );
              } catch {
                setProfile(null);
              }
            } else {
              setProfile(null);
            }
          });
        })
        .catch(() => {
          // Offline or Firebase chunk unavailable
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
      unsub?.();
    };
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const initialRecords = loadRecords();
    const engine = new StickFighterEngine(
      host,
      {
        onHudUpdate: (snap) => setHud(snap),
        onStateChange: (st) => setGameState(st),
        onDraftGamepadNav: (action) => {
          if (action === 'left') {
            setDraftCursor((c) => ((c + 2) % 3) as 0 | 1 | 2);
          } else if (action === 'right') {
            setDraftCursor((c) => ((c + 1) % 3) as 0 | 1 | 2);
          } else if (action === 'confirm') {
            engineRef.current?.selectDraftChoice(draftCursorRef.current);
          }
        },
        onGameOver: (runSummary) => {
          setSummary(runSummary);
          setRecords(loadRecords());
          setDailyState(loadDailyChallengesState());
          setBossCompendium(loadBossCompendium());
          setSubmissionState('idle');
          setSubmissionMessage(null);
          setLastLocalRunId(null);

          if (runSummary.mode !== 'pvp') {
            const saved = recordLocalRun(runSummary);
            setLocalRuns(loadLocalRuns());
            setLastLocalRunId(saved?.id ?? null);

            if (runSummary.mode === 'dark_souls') {
              setSubmissionMessage(
                'Dark Souls Gauntlet tracked locally on this device.',
              );
            } else if (runSummary.mode === 'south_park') {
              setSubmissionMessage(
                'South Park Mode tracked locally on this device.',
              );
            } else if (isThemedUniverseMode(runSummary.mode)) {
              setSubmissionMessage(
                `${THEMED_UNIVERSES[runSummary.mode].name} tracked locally on this device.`,
              );
            } else if (IS_STATIC_ITCH) {
              setSubmissionMessage('Score saved locally on this device.');
            } else if (authUserRef.current && dbAvailableRef.current) {
              void handleSubmitRun(runSummary, saved?.id ?? null);
            } else if (!dbAvailableRef.current) {
              setSubmissionMessage(
                'Online leaderboard unavailable — score saved locally for later submission.',
              );
            } else {
              setSubmissionMessage(
                'Score saved locally on this device. Sign in anytime to submit queued runs.',
              );
            }
          }
        },
      },
      initialRecords.muted,
      initialRecords.p1Color,
      initialRecords.p2Color,
      {
        masterVolume: initialRecords.masterVolume,
        musicVolume: initialRecords.musicVolume,
        sfxVolume: initialRecords.sfxVolume,
      },
    );

    engineRef.current = engine;
    const initMmtm = loadMmtmSettings();
    engine.setDifficulty(initialRecords.difficulty);
    engine.setDarkSoulsControls(initialRecords.darkSoulsControls);
    engine.setMusicPreference(initialRecords.musicPreference);
    engine.setMusicTrackIndex(initialRecords.musicTrackIndex ?? 0);
    engine.setMusicBankLocked(Boolean(initialRecords.musicBankLocked));
    engine.setReducedFlashing(initialRecords.reducedFlashing);
    engine.setGraphicsQuality(loadGraphicsQuality());
    engine.setMmtmVisualState(
      initMmtm.enabled && !initialRecords.reducedFlashing,
      initMmtm.mode,
      initMmtm.overlayOpacity,
    );
    if (mmtmCanvasRef.current) {
      engine.setMmtmCanvas(mmtmCanvasRef.current);
    }
    void engine.init().catch((err) => {
      console.error('Failed to initialize graphics renderer:', err);
    });

    let onlineClient: OnlineClient | null = null;
    if (!IS_STATIC_ITCH) {
      onlineClient = new OnlineClient({
        onStatusChange: (status) => setOnlineStatus(status),
        onWelcome: (id) => setOnlineClientId(id),
        onRoomChange: (room) => {
          setOnlineRoom(room);
          setOnlineError(null);
        },
        onLatency: (ms) => setOnlineLatencyMs(ms),
        onError: (msg) => setOnlineError(msg),
        onMatchSnapshot: (snap) => {
          engineRef.current?.applyOnlineSnapshot(snap);
        },
        onMatchEvents: (events) => {
          engineRef.current?.applyOnlineEvents(events);
        },
      });
      onlineClientRef.current = onlineClient;
      onlineClient.connect();
    }

    return () => {
      onlineClient?.destroy();
      onlineClientRef.current = null;
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Transition engine into/out of online match playback when room status changes
  useEffect(() => {
    const engine = engineRef.current;
    const client = onlineClientRef.current;
    if (!engine || !client) return;

    if (onlineRoom?.status === 'IN_MATCH') {
      if (!activeOnlineMatchRef.current) {
        activeOnlineMatchRef.current = true;
        setSummary(null);
        setSubmissionState('idle');
        setSubmissionMessage(null);
        engine.startOnlineMatch(
          onlineModeToGameMode(onlineRoom.mode),
          onlineRoom.pvpThemeIndex,
          (payload) => client.sendInput(payload),
          (idx) => client.sendDraftPick(idx),
        );
      }
    } else if (activeOnlineMatchRef.current) {
      activeOnlineMatchRef.current = false;
      setSummary(null);
      engine.stopOnlineMatch();
    }
  }, [onlineRoom?.status, onlineRoom?.mode, onlineRoom?.pvpThemeIndex]);

  // Periodically refresh open public rooms while browsing Online tab
  useEffect(() => {
    if (menuTab !== 'online' || onlineRoom || gameState !== 'TITLE_MENU') return;
    void refreshPublicRooms();
    const timer = setInterval(() => {
      void refreshPublicRooms();
    }, 5000);
    return () => clearInterval(timer);
  }, [menuTab, onlineRoom, gameState, refreshPublicRooms]);

  useEffect(() => {
    setBossCompendium(loadBossCompendium());
  }, [hud.unlockedBossCount, gameState]);

  // Support deep link ?mode=mega_sonic|vampire_survivors|vectormon|gundam_command & ?autostart=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    if (modeParam === 'mega_sonic' || modeParam === 'vampire_survivors' || modeParam === 'vectormon') {
      setMenuTab(modeParam);
      setFocusedModeId(modeParam);
    }
    if (modeParam === 'gundam_command') {
      setFocusedModeId('gundam_command');
    }
    if (params.get('autostart') === '1' && modeParam === 'mega_sonic') {
      setMegaSonicActive(true);
    }
    if (params.get('autostart') === '1' && modeParam === 'vectormon') {
      setVectormonActive(true);
    }
    if (params.get('autostart') === '1' && modeParam === 'gundam_command') {
      setGundamCommandActive(true);
    }
  }, []);

  // Mirror outer game state onto body.dataset.state when SideScrollShell/Vectormon/Rhythm/VectorChess/BossPlay/ArenaForge/VectorBrawl isn't overriding it
  useEffect(() => {
    if (megaSonicActive || vectormonActive || rhythmActive || vectorChessActive || bossPlayActive || arenaForgeActive || vectorBrawlActive || coreSiegeActive || draftArenaActive || vectormonPvpActive || bongoBossActive || latentDriftActive || gundamCommandActive || ovaShowcaseActive) return;
    if (gameState === 'TITLE_MENU') {
      document.body.dataset.state = menuTab === 'vampire_survivors' ? 'playing' : 'title';
    } else if (gameState === 'PAUSED') {
      document.body.dataset.state = 'paused';
    } else if (gameState === 'GAME_OVER') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [gameState, menuTab, megaSonicActive, vectormonActive, rhythmActive, vectorChessActive, bossPlayActive, arenaForgeActive, vectorBrawlActive, coreSiegeActive, draftArenaActive, vectormonPvpActive, bongoBossActive, latentDriftActive, gundamCommandActive, ovaShowcaseActive]);

  useEffect(() => {
    if (gameState !== 'TITLE_MENU') return;
    const isLocalMulti = menuTab === 'coop' || menuTab === 'pvp';
    const isTwoOnline = menuTab === 'online';
    const previewCount = (isLocalMulti ? localPlayerCount : isTwoOnline ? 2 : 1) as PlayerSlot;
    const previewTheme =
      menuTab === 'pvp'
        ? pvpThemeIndex
        : menuTab === 'online'
          ? (onlineRoom?.pvpThemeIndex ?? (onlineMode === 'online_pvp' ? pvpThemeIndex : 0))
          : 0;
    const previewP1 = onlineRoom?.players[0]?.color ?? playerColors[0];
    const previewP2 = onlineRoom?.players[1]?.color ?? playerColors[1];
    const previewColors = isTwoOnline
      ? [previewP1, previewP2, playerColors[2], playerColors[3]]
      : [...playerColors];

    const activeThemedHeroId = isThemedUniverseMode(menuTab)
      ? getUniverseHero(menuTab, themedHeroSelections[menuTab]).id
      : undefined;
    const isBroomAvatarSelected =
      getBossCatalogEntry(bossCompendium.selectedAvatarBossId)?.weaponLock === 'broom_umbrella_only';
    const previewMelees: MeleeWeaponId[] = isBroomAvatarSelected
      ? ['umbrella', ...playerMeleeWeapons.slice(1)]
      : playerMeleeWeapons;

    engineRef.current?.setPreviewAppearance(
      previewP1,
      previewP2,
      isLocalMulti || isTwoOnline,
      previewTheme,
      previewColors,
      previewCount,
      previewMelees,
      playerRangedWeapons,
      menuTab === 'south_park' ? southParkBoy : undefined,
      menuTab === 'south_park' ? southParkMelee : undefined,
      menuTab === 'south_park' ? southParkRanged : undefined,
      bossCompendium.selectedAvatarBossId,
      isThemedUniverseMode(menuTab)
        ? { mode: menuTab, heroId: activeThemedHeroId }
        : null,
    );
    if (gameState !== 'TITLE_MENU') {
      engineRef.current?.setMenuMusicMode(menuTab);
    }
  }, [
    gameState,
    menuTab,
    localPlayerCount,
    playerColors,
    playerMeleeWeapons,
    playerRangedWeapons,
    pvpThemeIndex,
    southParkBoy,
    southParkMelee,
    southParkRanged,
    themedHeroSelections,
    bossCompendium.selectedAvatarBossId,
    musicPreference,
    onlineMode,
    onlineRoom,
  ]);

  const persistCallsign = (name: string) => {
    setOnlineNickname(name);
    try {
      localStorage.setItem('strikevector_callsign', name);
    } catch {
      // ignore storage errors
    }
  };

  const handleUpdateMmtm = (next: MmtmSettings) => {
    saveMmtmSettings(next);
    setMmtmSettings(next);
    if (!next.dynamicMode) {
      setEffectiveMmtmMode(next.mode);
    }
    engineRef.current?.setMmtmVisualState(
      next.enabled && !records.reducedFlashing,
      next.dynamicMode ? effectiveMmtmMode : next.mode,
      next.overlayOpacity,
    );
  };

  const handleToggleMmtm = () => {
    handleUpdateMmtm({ ...mmtmSettings, enabled: !mmtmSettings.enabled });
  };

  const handleToggleMmtmDynamic = () => {
    const nextDynamic = !mmtmSettings.dynamicMode;
    handleUpdateMmtm({
      ...mmtmSettings,
      dynamicMode: nextDynamic,
      enabled: nextDynamic ? true : mmtmSettings.enabled,
    });
  };

  const handleResetMmtm = () => {
    const next = { ...DEFAULT_MMTM_SETTINGS, enabled: mmtmSettings.enabled };
    saveMmtmSettings(next);
    setMmtmSettings(next);
    setEffectiveMmtmMode(next.mode);
    engineRef.current?.setMmtmVisualState(
      next.enabled && !records.reducedFlashing,
      next.mode,
      next.overlayOpacity,
    );
  };

  const handleToggleReducedFlashing = () => {
    const next = !records.reducedFlashing;
    const updated = setReducedFlashingPreference(next);
    setRecords(updated);
    engineRef.current?.setReducedFlashing(next);
    const activeMode = mmtmSettings.dynamicMode ? effectiveMmtmMode : mmtmSettings.mode;
    engineRef.current?.setMmtmVisualState(
      mmtmSettings.enabled && !next,
      activeMode,
      mmtmSettings.overlayOpacity,
    );
  };

  const handleCycleGraphicsQuality = () => {
    const next = cycleGraphicsQuality(graphicsQuality);
    saveGraphicsQuality(next);
    setGraphicsQuality(next);
    engineRef.current?.setGraphicsQuality(next);
  };

  const handleToggleRenderEdition = () => {
    const next = toggleRenderEdition(renderEdition);
    saveRenderEdition(next);
    setRenderEdition(next);
  };

  const handleCycleModeIntroPreference = () => {
    const next = cycleModeIntroPreference(modeIntroPref);
    saveModeIntroPreference(next);
    setModeIntroPref(next);
  };

  const getSelectionMetaForMode = (modeId: CatalogModeId): string[] => {
    const out: string[] = [];
    if (modeId === 'south_park') {
      const boyLabel =
        southParkBoy.charAt(0).toUpperCase() + southParkBoy.slice(1);
      out.push(boyLabel);
    } else if (isThemedUniverseMode(modeId)) {
      const hero = getUniverseHero(modeId, themedHeroSelections[modeId]);
      if (hero?.name) out.push(hero.name);
    }
    if (
      modeId === 'survival' ||
      modeId === 'story' ||
      modeId === 'roguelike' ||
      modeId === 'dark_souls' ||
      modeId === 'south_park' ||
      modeId === 'coop' ||
      isThemedUniverseMode(modeId)
    ) {
      out.push(difficulty.toUpperCase());
    }
    return out;
  };

  const triggerModeIntro = (
    modeId: CatalogModeId,
    options?: {
      selectionMeta?: string[];
      onBeginExit?: () => void;
      isRetry?: boolean;
      isDeepLink?: boolean;
    },
  ): boolean => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const plan = resolveModeIntroPlan({
      modeId,
      preference: modeIntroPref,
      isReducedFlashing,
      prefersReducedMotion,
      defeatedBossIds: bossCompendium.defeated,
      selectionMeta: options?.selectionMeta ?? getSelectionMetaForMode(modeId),
      isDemoMode: demoActive,
      isRetry: options?.isRetry,
      isDeepLink: options?.isDeepLink,
    });
    if (!plan.shouldPlay) {
      options?.onBeginExit?.();
      return false;
    }
    modeIntroNonceRef.current += 1;
    pendingIntroStartActionRef.current = options?.onBeginExit ?? null;
    setActiveModeIntro({ plan, nonce: modeIntroNonceRef.current });
    return true;
  };

  const handleSelectDifficulty = (id: DifficultyId) => {
    setDifficulty(id);
    setRecords(setDifficultyPreference(id));
    engineRef.current?.setDifficulty(id);
  };

  const handleUpdateDarkSoulsControls = (next: DarkSoulsControlsConfig) => {
    setDarkSoulsControls(next);
    setRecords(setDarkSoulsControlsPreference(next));
    engineRef.current?.setDarkSoulsControls(next);
    if (keyBindings.p1_flask !== next.flaskKey) {
      const saved = saveKeyBindings({ ...keyBindings, p1_flask: next.flaskKey });
      setKeyBindings(saved);
    }
  };

  const handleUpdateMenuTheme = (next: MenuThemeConfig) => {
    setMenuTheme(next);
    saveMenuTheme(next);
  };

  const handleSelectPlayerColor = (slotIndex: number, id: FighterColorId) => {
    setPlayerColors((prev) => {
      const next: [FighterColorId, FighterColorId, FighterColorId, FighterColorId] = [...prev] as [
        FighterColorId,
        FighterColorId,
        FighterColorId,
        FighterColorId,
      ];
      const existingOwner = next.findIndex((c, idx) => idx !== slotIndex && c === id);
      if (existingOwner !== -1) {
        next[existingOwner] = next[slotIndex];
      }
      next[slotIndex] = id;
      setRecords(setFighterColorsPreference(next[0], next[1], next));
      return next;
    });
  };

  const handleSelectPlayerInput = (slotIndex: number, source: InputSourceId) => {
    setPlayerInputs((prev) => {
      const next: [InputSourceId, InputSourceId, InputSourceId, InputSourceId] = [...prev] as [
        InputSourceId,
        InputSourceId,
        InputSourceId,
        InputSourceId,
      ];
      if (source !== 'auto') {
        const conflict = next.findIndex((s, i) => i !== slotIndex && s === source);
        if (conflict !== -1) {
          next[conflict] = next[slotIndex];
        }
      }
      next[slotIndex] = source;
      setRecords(setPlayerInputsPreference(next));
      return next;
    });
  };

  const handleSelectPlayerMelee = (slotIndex: number, weaponId: MeleeWeaponId) => {
    setPlayerMeleeWeapons((prev) => {
      const next: [MeleeWeaponId, MeleeWeaponId, MeleeWeaponId, MeleeWeaponId] = [...prev] as [
        MeleeWeaponId,
        MeleeWeaponId,
        MeleeWeaponId,
        MeleeWeaponId,
      ];
      next[slotIndex] = weaponId;
      setRecords(setPlayerWeaponsPreference(next, playerRangedWeapons));
      return next;
    });
  };

  const handleSelectPlayerRanged = (slotIndex: number, weaponId: RangedWeaponId) => {
    setPlayerRangedWeapons((prev) => {
      const next: [RangedWeaponId, RangedWeaponId, RangedWeaponId, RangedWeaponId] = [...prev] as [
        RangedWeaponId,
        RangedWeaponId,
        RangedWeaponId,
        RangedWeaponId,
      ];
      next[slotIndex] = weaponId;
      setRecords(setPlayerWeaponsPreference(playerMeleeWeapons, next));
      return next;
    });
  };

  const handleSelectSouthParkBoy = (boyId: SouthParkBoyId) => {
    setSouthParkBoy(boyId);
    let nextRecords = setSouthParkBoyPreference(boyId);
    if (southParkAutoLoadout) {
      const sig = SOUTH_PARK_BOY_SIGNATURE_LOADOUTS[boyId];
      setSouthParkMelee(sig.melee);
      setSouthParkRanged(sig.ranged);
      nextRecords = setSouthParkWeaponsPreference(sig.melee, sig.ranged);
    }
    setRecords(nextRecords);
  };

  const handleSelectSouthParkMelee = (weaponId: SouthParkMeleeId) => {
    setSouthParkMelee(weaponId);
    setRecords(setSouthParkWeaponsPreference(weaponId, southParkRanged));
  };

  const handleSelectSouthParkRanged = (weaponId: SouthParkRangedId) => {
    setSouthParkRanged(weaponId);
    setRecords(setSouthParkWeaponsPreference(southParkMelee, weaponId));
  };

  const handleToggleSouthParkAutoLoadout = () => {
    const next = !southParkAutoLoadout;
    setSouthParkAutoLoadout(next);
    let nextRecords = setSouthParkAutoLoadoutPreference(next);
    if (next) {
      const sig = SOUTH_PARK_BOY_SIGNATURE_LOADOUTS[southParkBoy];
      setSouthParkMelee(sig.melee);
      setSouthParkRanged(sig.ranged);
      nextRecords = setSouthParkWeaponsPreference(sig.melee, sig.ranged);
    }
    setRecords(nextRecords);
  };

  const handleToggleAmmoSystem = () => {
    const next = !ammoSystemEnabled;
    setAmmoSystemEnabled(next);
    setRecords(setAmmoSystemPreference(next));
    engineRef.current?.setAmmoSystemEnabled(next);
  };

  const handleSelectThemedHero = (universeId: ThemedUniverseId, heroId: string) => {
    setThemedHeroSelections((prev) => ({ ...prev, [universeId]: heroId }));
    setRecords(setThemedHeroPreference(universeId, heroId));
    const hero = getUniverseHero(universeId, heroId);
    if (hero.melee) {
      handleSelectPlayerMelee(0, hero.melee);
    }
    if (hero.ranged) {
      handleSelectPlayerRanged(0, hero.ranged);
    }
  };

  const handleSelectMegaSonicHero = (heroId: MegaSonicHeroId) => {
    setMegaSonicHero(heroId);
    setRecords(setMegaSonicHeroPreference(heroId));
  };

  const handleOpenMusicJukebox = () => {
    engineRef.current?.audio.unlock();
    setMusicJukeboxOpen(true);
  };

  const handleNextMusicTrack = () => {
    engineRef.current?.audio.unlock();
    const onMainMenu =
      gameState === 'TITLE_MENU' &&
      menuTab !== 'vampire_survivors' &&
      !megaSonicActive &&
      !vectormonActive &&
      !rhythmActive;
    if (onMainMenu) {
      engineRef.current?.skipCatalogTrack(1, true);
      return;
    }
    const usesArcadeMp3 =
      !isNonStandardMenuTab &&
      musicPreference === 'arcade' &&
      hud.mode !== 'dark_souls' &&
      hud.mode !== 'south_park' &&
      !isThemedUniverseMode(hud.mode);
    if (usesArcadeMp3 || vectormonActive || megaSonicActive || rhythmActive || menuTab === 'vampire_survivors') {
      engineRef.current?.nextMusicTrack();
      return;
    }
    const nextIdx = musicTrackIndex + 1;
    setMusicTrackIndex(nextIdx);
    setRecords(setMusicTrackIndexPreference(nextIdx));
    engineRef.current?.setMusicTrackIndex(nextIdx);
  };

  const handleStartSelectedMode = () => {
    if (menuTab === 'vampire_survivors') return;
    if (menuTab === 'mega_sonic') {
      engineRef.current?.audio.unlock();
      setMegaSonicActive(true);
      return;
    }
    if (menuTab === 'vectormon') {
      engineRef.current?.audio.unlock();
      setVectormonActive(true);
      return;
    }
    let mode: GameMode = 'survival';
    let themedHeroId: string | undefined;
    if (menuTab === 'story') mode = 'story';
    else if (menuTab === 'roguelike') mode = 'roguelike';
    else if (menuTab === 'dark_souls') mode = 'dark_souls';
    else if (menuTab === 'south_park') mode = 'south_park';
    else if (isThemedUniverseMode(menuTab)) {
      mode = menuTab;
      themedHeroId = getUniverseHero(menuTab, themedHeroSelections[menuTab]).id;
    } else if (menuTab === 'coop') mode = coopSubMode;
    else if (menuTab === 'pvp') mode = 'pvp';

    const isMulti = menuTab === 'coop' || menuTab === 'pvp';
    const playerCount = isMulti ? localPlayerCount : 1;
    const isBroomAvatarSelected =
      getBossCatalogEntry(bossCompendium.selectedAvatarBossId)?.weaponLock === 'broom_umbrella_only';
    const startMelees: MeleeWeaponId[] = isBroomAvatarSelected
      ? ['umbrella', ...playerMeleeWeapons.slice(1)]
      : [...playerMeleeWeapons];

    setSummary(null);
    setDisplayScore(0);
    engineRef.current?.startRun({
      mode,
      playerCount,
      p1Color: playerColors[0],
      p2Color: playerColors[1],
      playerColors: [...playerColors],
      playerInputs: [...playerInputs],
      playerMeleeWeapons: startMelees,
      playerRangedWeapons: [...playerRangedWeapons],
      pvpRoundsToWin,
      pvpThemeIndex,
      difficulty,
      darkSoulsControls,
      southParkBoy,
      southParkMelee,
      southParkRanged,
      themedUniverseHeroId: themedHeroId,
      bossAvatarId: bossCompendium.selectedAvatarBossId,
      musicPreference,
      musicTrackIndex,
      mutators: activeMutators,
      ammoEnabled: ammoSystemEnabled,
    });
  };

  const handleSelectBossAvatar = (bossId: string | null) => {
    const next = setSelectedBossAvatar(bossId);
    setBossCompendium(next);
  };

  const handleCreateOnlineRoom = () => {
    setOnlineError(null);
    engineRef.current?.audio.unlock();
    onlineClientRef.current?.createRoom({
      mode: onlineMode,
      nickname: onlineNickname.trim() || 'VectorFighter',
      color: p1Color,
      pvpRoundsToWin,
      pvpThemeIndex,
      isPublic: onlineIsPublic,
    });
  };

  const handleJoinOnlineRoom = (code: string) => {
    const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) {
      setOnlineError('Enter a 6-character room code to join.');
      return;
    }
    setOnlineError(null);
    engineRef.current?.audio.unlock();
    onlineClientRef.current?.joinRoom(
      clean,
      onlineNickname.trim() || 'VectorFighter',
      p1Color,
    );
  };

  const handleLeaveOnlineRoom = () => {
    onlineClientRef.current?.leaveRoom();
    setOnlineRoom(null);
    if (activeOnlineMatchRef.current) {
      activeOnlineMatchRef.current = false;
      setSummary(null);
      engineRef.current?.stopOnlineMatch();
    }
  };

  const handleCopyRoomCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handlePlayAgain = () => {
    if (isOnlineSession) {
      setSummary(null);
      onlineClientRef.current?.rematch();
      return;
    }
    setSummary(null);
    engineRef.current?.restartLastRun();
  };

  const playMenuUiSound = useCallback((kind: UiSoundId) => {
    const audio = engineRef.current?.audio;
    if (!audio) return;
    if (kind !== 'focus') {
      audio.unlock();
    }
    audio.playUiSound(kind);
  }, []);

  const getMenuAudioTelemetry = useCallback(
    () => engineRef.current?.audio.getAudioTelemetry() ?? null,
    [],
  );

  const handleToggleMusicShuffle = useCallback(() => {
    setMusicShuffle((prev) => {
      const next = !prev;
      setRecords(setMusicShufflePreference(next));
      return next;
    });
  }, []);

  const lockedMusicLabel = useMemo(() => {
    if (!musicBankLocked) return undefined;
    if (musicFavoritesLocked) return 'Favorites';
    if (musicPreference === 'all') return 'All Game Music';
    return MUSIC_BANK_META_BY_ID[musicPreference]?.shortLabel ?? musicPreference;
  }, [musicBankLocked, musicFavoritesLocked, musicPreference]);

  const handleToggleMusicFavorite = useCallback((trackId: string) => {
    const updated = toggleMusicFavorite(trackId);
    setRecords(updated);
    const nextFavs = updated.musicFavoriteIds ?? [];
    setMusicFavoriteIds(nextFavs);
    if (!updated.musicBankLocked && musicFavoritesLocked) {
      setMusicFavoritesLockedState(false);
      setMusicBankLockedState(false);
      engineRef.current?.setMusicBankLocked(false);
    }
  }, [musicFavoritesLocked]);

  const handleLockJukeboxScope = useCallback(
    (scope: MusicPreference | 'favorites') => {
      const engine = engineRef.current;
      if (scope === 'favorites') {
        const favs = getFavoriteTrackEntries(musicFavoriteIds);
        if (favs.length === 0) return;
        setMusicBankLockedState(true);
        setMusicFavoritesLockedState(true);
        setRecords(setMusicBankLockedPreference(true, true));
        engine?.setMusicBankLocked(true);
        engine?.audio.unlock();
        if (
          !favs.some(
            (entry) =>
              entry.theme === (hud.musicTheme ?? 'arcade') &&
              entry.trackIndex === (hud.musicTrackIndex ?? 0),
          )
        ) {
          engine?.selectCatalogTrack(favs[0].theme, favs[0].trackIndex);
        }
        return;
      }
      setMusicPreferenceState(scope);
      setRecords(setMusicPreference(scope));
      setMusicBankLockedState(true);
      setMusicFavoritesLockedState(false);
      setRecords(setMusicBankLockedPreference(true, false));
      engine?.setMusicBankLocked(true);
      engine?.audio.unlock();
      if (scope !== 'all' && (hud.musicTheme ?? 'arcade') !== scope) {
        engine?.selectCatalogTrack(scope, 0);
      }
    },
    [musicFavoriteIds, hud.musicTheme, hud.musicTrackIndex],
  );

  const handleShuffleJukeboxScope = useCallback(
    (scope: MusicPreference | 'favorites') => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.audio.unlock();
      if (scope === 'favorites') {
        const favs = getFavoriteTrackEntries(musicFavoriteIds);
        if (favs.length === 0) return;
        setMusicBankLockedState(true);
        setMusicFavoritesLockedState(true);
        setRecords(setMusicBankLockedPreference(true, true));
        engine.setMusicBankLocked(true);
        engine.skipCatalogPoolTrack(favs, 1, true);
        return;
      }
      setMusicPreferenceState(scope);
      setRecords(setMusicPreference(scope));
      setMusicBankLockedState(true);
      setMusicFavoritesLockedState(false);
      setRecords(setMusicBankLockedPreference(true, false));
      engine.setMusicBankLocked(true);
      engine.skipRandomCatalogTrack(scope === 'all', scope === 'all' ? undefined : scope);
    },
    [musicFavoriteIds],
  );

  const handleResetAutoMusicMode = useCallback(() => {
    setMusicBankLockedState(false);
    setMusicFavoritesLockedState(false);
    setRecords(setMusicBankLockedPreference(false, false));
    engineRef.current?.clearMenuJukeboxOverride(menuTab);
  }, [menuTab]);

  const modeMusicPreviewTimerRef = useRef<number | null>(null);
  const lastPreviewGameStateRef = useRef<GameState | null>(null);

  const cancelModeMusicPreview = useCallback(() => {
    if (modeMusicPreviewTimerRef.current !== null) {
      window.clearTimeout(modeMusicPreviewTimerRef.current);
      modeMusicPreviewTimerRef.current = null;
    }
  }, []);

  const scheduleModeMusicPreview = useCallback(
    (modeId: string, immediate = false) => {
      cancelModeMusicPreview();
      if (
        gameState !== 'TITLE_MENU' ||
        musicBankLocked ||
        records.muted ||
        demoActive ||
        splashLoungeActive ||
        Boolean(splashReplaySession) ||
        musicJukeboxOpen ||
        bossGalleryModalOpen
      ) {
        return;
      }
      if (immediate) {
        engineRef.current?.setMenuMusicMode(modeId);
        return;
      }
      modeMusicPreviewTimerRef.current = window.setTimeout(() => {
        modeMusicPreviewTimerRef.current = null;
        engineRef.current?.setMenuMusicMode(modeId);
      }, 550);
    },
    [
      cancelModeMusicPreview,
      gameState,
      musicBankLocked,
      records.muted,
      demoActive,
      splashLoungeActive,
      splashReplaySession,
      musicJukeboxOpen,
      bossGalleryModalOpen,
    ],
  );

  useEffect(() => {
    return () => cancelModeMusicPreview();
  }, [cancelModeMusicPreview]);

  useEffect(() => {
    if (gameState !== 'TITLE_MENU') {
      lastPreviewGameStateRef.current = gameState;
      cancelModeMusicPreview();
      return;
    }
    const enteringMenu = lastPreviewGameStateRef.current !== 'TITLE_MENU';
    lastPreviewGameStateRef.current = gameState;
    if (modeGalleryOpen) return;
    scheduleModeMusicPreview(focusedModeId, enteringMenu);
  }, [gameState, focusedModeId, modeGalleryOpen, scheduleModeMusicPreview, cancelModeMusicPreview]);

  const handlePreviewCatalogModeMusic = useCallback(
    (mode: ModeCatalogEntry) => {
      scheduleModeMusicPreview(mode.id, false);
    },
    [scheduleModeMusicPreview],
  );

  const handleStepMenuTrack = useCallback(
    (delta: -1 | 1) => {
      cancelModeMusicPreview();
      const engine = engineRef.current;
      if (!engine) return;
      engine.audio.unlock();
      const useRandom = delta === 1 && musicShuffle;
      if (musicBankLocked && musicFavoritesLocked) {
        const favs = getFavoriteTrackEntries(musicFavoriteIds);
        if (favs.length > 0) {
          engine.skipCatalogPoolTrack(favs, delta, useRandom);
          return;
        }
      }
      const cycleAll = !musicBankLocked || musicPreference === 'all';
      const preferredBank = !cycleAll ? musicPreference : undefined;
      if (useRandom) {
        engine.skipRandomCatalogTrack(cycleAll, preferredBank);
      } else {
        engine.skipCatalogTrack(delta, cycleAll, preferredBank);
      }
    },
    [
      cancelModeMusicPreview,
      musicShuffle,
      musicBankLocked,
      musicFavoritesLocked,
      musicFavoriteIds,
      musicPreference,
    ],
  );

  const handleToggleMute = () => {
    const nextMuted = !records.muted;
    const updated = setMutedPreference(nextMuted);
    setRecords(updated);
    engineRef.current?.setMuted(nextMuted);
    if (!nextMuted) {
      engineRef.current?.audio.unlock();
      engineRef.current?.audio.playUiToggle(true);
    }
  };

  const handleChangeAudioVolumes = (patch: AudioVolumesPatch) => {
    const updated = setAudioVolumesPreference(patch);
    setRecords(updated);
    engineRef.current?.setAudioVolumes(patch);
    if (patch.muted === false || (!updated.muted && (updated.masterVolume ?? 0.85) > 0)) {
      engineRef.current?.audio.unlock();
    }
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const handleReturnTitle = () => {
    if (isOnlineSession) {
      handleLeaveOnlineRoom();
      return;
    }
    setSummary(null);
    setSubmissionState('idle');
    setSubmissionMessage(null);
    setLastLocalRunId(null);
    setRecords(loadRecords());
    setDailyState(loadDailyChallengesState());
    engineRef.current?.returnToTitle();
  };

  // Sync global CPU Auto-Play state to the Core Arena engine whenever it changes.
  useEffect(() => {
    engineRef.current?.setCpuAutoPlay(demoActive || cpuAutoPlay);
  }, [cpuAutoPlay, demoActive, gameState]);

  const clearAllStandaloneModes = useCallback(() => {
    setMegaSonicActive(false);
    setVectormonActive(false);
    setRhythmActive(false);
    setRhythmInitialBossId(null);
    setVectorChessActive(false);
    setBossPlayActive(false);
    setBossPlayInitialId(null);
    setArenaForgeActive(false);
    setVectorBrawlActive(false);
    setCoreSiegeActive(false);
    setDraftArenaActive(false);
    setVectormonPvpActive(false);
    setBongoBossActive(false);
    setLatentDriftActive(false);
    setGundamCommandActive(false);
    setBongoWardrobeInitOpen(false);
  }, []);

  const bongoReturnToMainRef = useRef<() => void>(() => {});
  bongoReturnToMainRef.current = () => {
    clearAllStandaloneModes();
    setSummary(null);
    setMenuTab('survival');
    engineRef.current?.returnToTitle();
    engineRef.current?.clearBossThemePreview('survival');
  };

  const exitDemoMode = useCallback(() => {
    setDemoModeActive(false);
    setDemoActive(false);
    clearAllStandaloneModes();
    setSummary(null);
    setSubmissionState('idle');
    setSubmissionMessage(null);
    setMenuTab((prev) => (prev === 'vampire_survivors' ? 'survival' : prev));
    engineRef.current?.setCpuAutoPlay(cpuAutoPlay);
    engineRef.current?.returnToTitle();
    engineRef.current?.clearBossThemePreview('survival');
  }, [clearAllStandaloneModes, cpuAutoPlay]);

  const launchDemoSegment = useCallback(
    (idx: number) => {
      const seg = DEMO_PLAYLIST[idx] ?? DEMO_PLAYLIST[0]!;
      clearAllStandaloneModes();
      setSummary(null);
      setDisplayScore(0);
      setDemoIndex(idx);
      setDemoSecondsLeft(seg.durationSec);
      engineRef.current?.audio.unlock();
      engineRef.current?.setCpuAutoPlay(true);

      const startCoreDemo = (mode: GameMode) => {
        setMenuTab('survival');
        engineRef.current?.startRun({
          mode,
          playerCount: 1,
          p1Color: playerColors[0],
          p2Color: playerColors[1],
          playerColors: [...playerColors],
          playerInputs: [...playerInputs],
          playerMeleeWeapons: [...playerMeleeWeapons],
          playerRangedWeapons: [...playerRangedWeapons],
          pvpRoundsToWin,
          pvpThemeIndex,
          difficulty,
          darkSoulsControls,
          southParkBoy,
          southParkMelee,
          southParkRanged,
          themedUniverseHeroId: undefined,
          bossAvatarId: bossCompendium.selectedAvatarBossId,
          musicPreference,
          musicTrackIndex,
          mutators: [],
          ammoEnabled: ammoSystemEnabled,
        });
      };

      if (seg.id === 'core_survival') {
        startCoreDemo('survival');
      } else if (seg.id === 'core_dark_souls') {
        startCoreDemo('dark_souls');
      } else if (seg.id === 'core_south_park') {
        startCoreDemo('south_park');
      } else {
        engineRef.current?.returnToTitle();
        if (seg.id === 'vampire_survivors') {
          setMenuTab('vampire_survivors');
        } else if (seg.id === 'mega_sonic') {
          setMenuTab('survival');
          setMegaSonicHero(Math.random() < 0.5 ? 'mega' : 'sonic');
          setMegaSonicStartStage(1 + Math.floor(Math.random() * 2));
          setMegaSonicActive(true);
        } else if (seg.id === 'vector_brawl') {
          setMenuTab('survival');
          setVectorBrawlActive(true);
        } else if (seg.id === 'boss_play') {
          setMenuTab('survival');
          setBossPlayActive(true);
        } else if (seg.id === 'core_siege') {
          setMenuTab('survival');
          setCoreSiegeActive(true);
        } else if (seg.id === 'rhythm_boss') {
          setMenuTab('survival');
          setRhythmActive(true);
        } else if (seg.id === 'vector_chess') {
          setMenuTab('survival');
          setVectorChessActive(true);
        } else if (seg.id === 'draft_arena') {
          setMenuTab('survival');
          setDraftArenaActive(true);
        } else if (seg.id === 'vectormon_pvp') {
          setMenuTab('survival');
          setVectormonPvpActive(true);
        } else if (seg.id === 'vectormon') {
          setMenuTab('survival');
          setVectormonActive(true);
        } else if (seg.id === 'latent_drift') {
          setMenuTab('survival');
          setLatentDriftActive(true);
        } else if (seg.id === 'gundam_command') {
          setMenuTab('survival');
          setGundamCommandActive(true);
        }
      }
    },
    [
      bossCompendium.selectedAvatarBossId,
      clearAllStandaloneModes,
      darkSoulsControls,
      difficulty,
      musicPreference,
      musicTrackIndex,
      playerColors,
      playerInputs,
      playerMeleeWeapons,
      playerRangedWeapons,
      pvpRoundsToWin,
      pvpThemeIndex,
      southParkBoy,
      southParkMelee,
      southParkRanged,
    ],
  );

  const advanceNextDemoSegment = useCallback(() => {
    const next = advanceDemoQueue(
      demoOrderRef.current,
      demoCursorRef.current,
      DEMO_PLAYLIST.length,
    );
    demoOrderRef.current = next.order;
    demoCursorRef.current = next.cursor;
    launchDemoSegment(next.playlistIndex);
  }, [launchDemoSegment]);

  const startDemoMode = useCallback(() => {
    demoArmedAtRef.current = performance.now() + 450;
    const order = buildShuffledDemoOrder(DEMO_PLAYLIST.length);
    demoOrderRef.current = order;
    demoCursorRef.current = 0;
    setDemoModeActive(true);
    setDemoActive(true);
    launchDemoSegment(order[0] ?? 0);
  }, [launchDemoSegment]);

  useEffect(() => {
    setDemoModeActive(demoActive);
    return () => {
      setDemoModeActive(false);
    };
  }, [demoActive]);

  // Countdown & automatic random rotation across DEMO_PLAYLIST (60–120s per game mode).
  useEffect(() => {
    if (!demoActive) return;
    const id = window.setInterval(() => {
      setDemoSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [demoActive, demoIndex]);

  useEffect(() => {
    if (!demoActive || demoSecondsLeft > 0) return;
    advanceNextDemoSegment();
  }, [demoActive, demoSecondsLeft, advanceNextDemoSegment]);

  // Auto-advance Core Arena demo segment if the CPU finishes a run early.
  useEffect(() => {
    if (!demoActive) return;
    const seg = DEMO_PLAYLIST[demoIndex];
    const isCoreSeg =
      seg?.id === 'core_survival' ||
      seg?.id === 'core_dark_souls' ||
      seg?.id === 'core_south_park';
    if (!isCoreSeg) return;
    if (gameState !== 'GAME_OVER') return;
    const id = window.setTimeout(() => {
      advanceNextDemoSegment();
    }, 2200);
    return () => window.clearTimeout(id);
  }, [demoActive, demoIndex, gameState, advanceNextDemoSegment]);

  const createNextLoungeSplashSession = useCallback((excludeSceneId?: string | null) => {
    let session = createRandomSplashSession(loadBossCompendium);
    for (let i = 0; i < 6 && excludeSceneId && session.selection.scene.id === excludeSceneId; i++) {
      session = createRandomSplashSession(loadBossCompendium);
    }
    return session;
  }, []);

  const handleCycleIdleLoungeMinutes = useCallback(() => {
    const cycle: IdleLoungeMinutes[] = [0, 1, 2, 5];
    setIdleLoungeMinutes((prev) => {
      const next = cycle[(cycle.indexOf(prev) + 1) % cycle.length];
      setRecords(setIdleLoungePreference({ idleLoungeMinutes: next }));
      return next;
    });
  }, []);

  const handleToggleIdleLoungeTarget = useCallback(() => {
    setIdleLoungeTarget((prev) => {
      const next: IdleLoungeTarget = prev === 'splash' ? 'demo' : 'splash';
      setRecords(setIdleLoungePreference({ idleLoungeTarget: next }));
      return next;
    });
  }, []);

  // Optional Home inactivity timer launching Splash Lounge (38 scenes) or CPU Demo Mode.
  useEffect(() => {
    if (idleLoungeMinutes <= 0) return;
    const isIdleEligibleHome =
      !shutdownComplete &&
      !splashActive &&
      !splashReplaySession &&
      !activeModeIntro &&
      !demoActive &&
      gameState === 'TITLE_MENU' &&
      !anyModalOpen &&
      menuTab !== 'vampire_survivors' &&
      !megaSonicActive &&
      !vectormonActive &&
      !rhythmActive &&
      !vectorChessActive &&
      !bossPlayActive &&
      !arenaForgeActive &&
      !vectorBrawlActive &&
      !coreSiegeActive &&
      !draftArenaActive &&
      !vectormonPvpActive &&
      !bongoBossActive &&
      !latentDriftActive &&
      !gundamCommandActive &&
      !ovaShowcaseActive;
    if (!isIdleEligibleHome) return;

    const timeoutMs = idleLoungeMinutes * 60_000;
    let timerId = 0;
    const arm = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        if (idleLoungeTarget === 'demo') {
          startDemoMode();
        } else {
          setSplashLoungeActive(true);
          setSplashReplaySession(createNextLoungeSplashSession());
        }
      }, timeoutMs);
    };

    const onActivity = () => arm();
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));
    document.addEventListener('sv-gamepad-focus', onActivity);
    arm();

    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      document.removeEventListener('sv-gamepad-focus', onActivity);
    };
  }, [
    idleLoungeMinutes,
    idleLoungeTarget,
    shutdownComplete,
    splashActive,
    splashReplaySession,
    activeModeIntro,
    demoActive,
    gameState,
    anyModalOpen,
    menuTab,
    megaSonicActive,
    vectormonActive,
    rhythmActive,
    vectorChessActive,
    bossPlayActive,
    arenaForgeActive,
    vectorBrawlActive,
    coreSiegeActive,
    draftArenaActive,
    vectormonPvpActive,
    bongoBossActive,
    latentDriftActive,
    gundamCommandActive,
    ovaShowcaseActive,
    startDemoMode,
    createNextLoungeSplashSession,
  ]);

  // Instant exit back to main menu on ANY key press or gamepad interaction during Demo Mode.
  useEffect(() => {
    if (!demoActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (performance.now() < demoArmedAtRef.current) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      exitDemoMode();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });

    const baselineAxes = new Map<number, number[]>();
    const baselineBtns = new Map<number, boolean[]>();
    const initialPads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < initialPads.length; i += 1) {
      const gp = initialPads[i];
      if (!gp || !gp.connected) continue;
      baselineAxes.set(i, [...gp.axes]);
      baselineBtns.set(
        i,
        gp.buttons.map((b) => Boolean(b?.pressed)),
      );
    }

    let rafId = 0;
    const pollPads = () => {
      if (performance.now() >= demoArmedAtRef.current && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i += 1) {
          const gp = pads[i];
          if (!gp || !gp.connected) continue;
          const prevBtns = baselineBtns.get(i) ?? [];
          for (let b = 0; b < gp.buttons.length; b += 1) {
            const pressed = Boolean(gp.buttons[b]?.pressed);
            if (pressed && !prevBtns[b]) {
              exitDemoMode();
              return;
            }
            if (!pressed && prevBtns[b]) {
              prevBtns[b] = false;
            }
          }
          const prevAxes = baselineAxes.get(i) ?? [];
          for (let a = 0; a < gp.axes.length; a += 1) {
            const val = gp.axes[a] ?? 0;
            const base = prevAxes[a] ?? 0;
            if (Math.abs(val - base) > 0.62) {
              exitDemoMode();
              return;
            }
          }
        }
      }
      rafId = requestAnimationFrame(pollPads);
    };
    rafId = requestAnimationFrame(pollPads);

    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      cancelAnimationFrame(rafId);
    };
  }, [demoActive, exitDemoMode]);

  const categoryForMode = (mode?: GameMode): LeaderboardTabId => {
    if (mode === 'story' || mode === 'coop_story') return 'story_stage';
    if (mode === 'roguelike' || mode === 'coop_roguelike') return 'roguelike_stage';
    if (mode === 'dark_souls') return 'dark_souls';
    if (mode === 'south_park') return 'south_park';
    if (mode === 'mega_sonic') return 'mega_sonic';
    if (mode === 'vampire_survivors') return 'vampire_survivors';
    if (mode && isThemedUniverseMode(mode)) return 'themed';
    return 'overview';
  };

  const handleOpenLeaderboards = (category?: LeaderboardTabId) => {
    setLocalRuns(loadLocalRuns());
    setRecords(loadRecords());
    const targetCategory: LeaderboardTabId =
      category ??
      (menuTab === 'mega_sonic'
        ? 'mega_sonic'
        : menuTab === 'vampire_survivors'
          ? 'vampire_survivors'
          : menuTab === 'dark_souls'
            ? 'dark_souls'
            : menuTab === 'south_park'
              ? 'south_park'
              : isThemedUniverseMode(menuTab as GameMode)
                ? 'themed'
                : dbAvailable
                  ? menuTab === 'story'
                    ? 'story_stage'
                    : menuTab === 'roguelike'
                      ? 'roguelike_stage'
                      : menuTab === 'coop'
                        ? categoryForMode(coopSubMode)
                        : menuTab === 'online'
                          ? categoryForMode(onlineModeToGameMode(onlineMode))
                          : 'survival_time'
                  : 'overview');
    setLeaderboardCategory(targetCategory);
    setLeaderboardOpen(true);
  };

  const handleSignIn = async (
    submitAfterSummary?: RunSummary | null,
    localId?: string | null,
  ) => {
    setAuthBusy(true);
    try {
      const { auth, signInWithGoogle } = await import('./lib/firebase');
      const cred = await signInWithGoogle();
      authUserRef.current = cred.user ?? auth.currentUser;
      setAuthUser(authUserRef.current);
      const synced = await fetchProfile();
      setProfile(synced);
      if (
        submitAfterSummary &&
        submitAfterSummary.mode !== 'pvp' &&
        !isLocalOnlyMode(submitAfterSummary.mode)
      ) {
        await handleSubmitRun(submitAfterSummary, localId);
      }
    } catch {
      // Popup closed or cancelled by user
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      const { logOut } = await import('./lib/firebase');
      await logOut();
      authUserRef.current = null;
      setAuthUser(null);
      setProfile(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleConfirmShutdown = async () => {
    if (shuttingDown) return;
    setShuttingDown(true);
    setThemeModalOpen(false);
    setLeaderboardOpen(false);

    saveMenuTheme(menuTheme);
    saveMmtmSettings(mmtmSettings);

    if (onlineClientRef.current) {
      try {
        onlineClientRef.current.leaveRoom();
      } catch {
        // Ignore leave errors on shutdown
      }
      onlineClientRef.current.destroy();
      onlineClientRef.current = null;
    }
    setOnlineRoom(null);
    activeOnlineMatchRef.current = false;

    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }

    const result = await requestServerShutdown();
    setShutdownConfirmOpen(false);
    setShuttingDown(false);
    setShutdownComplete({
      serverStopped: result.serverStopped,
      detail: result.message,
    });
  };

  const isOnlineSession = onlineRoom?.status === 'IN_MATCH';
  const myOnlineMember = onlineRoom?.players.find((m) => m.clientId === onlineClientId) ?? null;
  const partnerOnlineMember =
    onlineRoom?.players.find((m) => m.clientId !== onlineClientId) ?? null;
  const isOnlineHost = Boolean(onlineRoom && onlineRoom.hostClientId === onlineClientId);

  const isMultiPlayerHud = hud.players.length > 1;
  const isCompactHud = hud.players.length >= 3;
  const isPvpHud = hud.mode === 'pvp';
  const isDarkSoulsHud = hud.mode === 'dark_souls';
  const isSouthParkHud = hud.mode === 'south_park';
  const isThemedUniverseHud = isThemedUniverseMode(hud.mode);
  const activeHudUniverse = isThemedUniverseMode(hud.mode) ? THEMED_UNIVERSES[hud.mode] : null;
  const isRoguelikeHud = hud.mode === 'roguelike' || hud.mode === 'coop_roguelike';
  const isReducedFlashing = records.reducedFlashing;
  const suppressMmtmForSouthPark =
    gameState === 'TITLE_MENU' ? menuTab === 'south_park' : isSouthParkHud;
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const pendingCount = localRuns.filter(
    (r) => !r.synced && !isLocalOnlyMode(r.mode),
  ).length;
  const unclaimedDailyCount = getUnclaimedDailyRewardCount(dailyState);
  const unlockedBossCount = Math.max(
    getUnlockedBossCount(bossCompendium),
    hud.unlockedBossCount ?? 0,
  );
  const unlockedAvatarCount = Math.max(unlockedBossCount, getUnlockedAvatarCount(bossCompendium));
  const totalBossKills = getTotalBossKillCount(bossCompendium);
  const selectedBossEntry = getBossCatalogEntry(bossCompendium.selectedAvatarBossId);
  const isBroomAvatarEquipped = selectedBossEntry?.weaponLock === 'broom_umbrella_only';
  const effectiveMenuTheme = getEffectiveMenuTheme(menuTab, menuTheme);
  const activeMenuUniverse = isThemedUniverseMode(menuTab) ? THEMED_UNIVERSES[menuTab] : null;
  const isNonStandardMenuTab =
    menuTab === 'dark_souls' ||
    menuTab === 'south_park' ||
    menuTab === 'vampire_survivors' ||
    menuTab === 'mega_sonic' ||
    menuTab === 'vectormon' ||
    isThemedUniverseMode(menuTab);
  const selectedThemedHero = activeMenuUniverse
    ? getUniverseHero(activeMenuUniverse.id, themedHeroSelections[activeMenuUniverse.id])
    : null;
  const effectiveMmtmSettings =
    isReducedFlashing || suppressMmtmForSouthPark
      ? { ...mmtmSettings, enabled: false }
      : mmtmSettings;
  const difficultyLabel = getDifficultyConfig(hud.difficulty ?? difficulty).label;
  const flaskKeyShort = formatKeyCode(keyBindings.p1_flask);
  const customKeybindCount = countCustomBindings(keyBindings);

  const isElectronApp = Boolean(getDesktopBridge());
  const useBrowserPresetFrame = !isElectronApp && displaySettings.resolution !== 'desktop';
  const presetOpt = getResolutionOption(displaySettings.resolution);

  return (
    <div
      className={`sv-ui-shell relative w-screen h-screen overflow-hidden bg-[#07090f] text-slate-100 ${
        suppressMmtmForSouthPark ? 'sv-paper-mode' : ''
      } ${isReducedFlashing ? 'sv-reduced-motion brightness-90 saturate-75' : ''} ${
        useBrowserPresetFrame ? 'flex items-center justify-center' : ''
      }`}
    >
      {!shutdownComplete && (
        <MmtmBackground
          settings={effectiveMmtmSettings}
          audio={engineRef.current?.audio ?? null}
          stageAccentHex={hud.stageAccentHex ?? '#38bdf8'}
          stageBgHex={hud.stageBgHex ?? '#0b0d12'}
          onCanvasReady={(canvas) => {
            mmtmCanvasRef.current = canvas;
            engineRef.current?.setMmtmCanvas(canvas);
          }}
          onEffectiveModeChange={setEffectiveMmtmMode}
        />
      )}

      <div
        ref={canvasHostRef}
        className={`relative z-10 ${
          useBrowserPresetFrame
            ? `max-w-full max-h-full aspect-video ${
                displaySettings.borderless
                  ? ''
                  : 'border-2 border-slate-600/80 rounded-lg shadow-2xl overflow-hidden'
              }`
            : 'w-full h-full'
        }`}
        style={
          useBrowserPresetFrame
            ? { width: `${presetOpt.width}px`, height: `${presetOpt.height}px` }
            : undefined
        }
      />

      {/* Active Gameplay HUD — Wide & Evenly Distributed Arcade Header */}
      {!shutdownComplete && gameState !== 'TITLE_MENU' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 md:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1.1fr_1.15fr] items-start gap-3.5 w-full">
            {/* Left Column: P1 & P3 Vital Cards */}
            <div className="flex flex-col gap-2">
              {hud.players[0] && (
                <PlayerVitalCard
                  player={hud.players[0]}
                  isPvp={isPvpHud}
                  isRoguelike={isRoguelikeHud}
                  isDarkSouls={isDarkSoulsHud}
                  isOnline={isOnlineSession}
                  isMultiPlayer={isMultiPlayerHud}
                  compact={isCompactHud}
                  roundsToWin={hud.pvpRoundsToWin}
                  reducedFlashing={isReducedFlashing}
                />
              )}
              {hud.players[2] && (
                <PlayerVitalCard
                  player={hud.players[2]}
                  isPvp={isPvpHud}
                  isRoguelike={isRoguelikeHud}
                  isDarkSouls={isDarkSoulsHud}
                  isOnline={isOnlineSession}
                  isMultiPlayer={isMultiPlayerHud}
                  compact={isCompactHud}
                  roundsToWin={hud.pvpRoundsToWin}
                  reducedFlashing={isReducedFlashing}
                />
              )}
            </div>

            {/* Center Wide Scoreboard & Stage Marquee */}
            <div className="flex flex-col items-center gap-2 w-full">
              <div
                className="sv-surface-glass w-full bg-[#0b0f18]/86 border rounded-xl px-4 py-2.5 transition-colors duration-150"
                style={{
                  borderColor: suppressMmtmForSouthPark
                    ? '#0f172a'
                    : scoreFlash && !isReducedFlashing
                      ? '#facc15'
                      : (hud.jackpotMeter ?? 0) >= 80 && !isReducedFlashing && !isDarkSoulsHud
                        ? '#f59e0b'
                        : 'rgba(100, 116, 139, 0.48)',
                  boxShadow:
                    suppressMmtmForSouthPark || isReducedFlashing
                      ? undefined
                      : scoreFlash
                        ? '0 0 28px rgba(250, 204, 21, 0.35)'
                        : undefined,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tracking-wide text-slate-300 border-b border-slate-800/90 pb-1.5">
                  <span className="text-white font-display text-sm tracking-wide">
                    {isPvpHud
                      ? `${isOnlineSession ? 'Online' : hud.players.length > 2 ? `${hud.players.length}P ` : 'Local'} PvP · Round ${hud.pvpRound} (First to ${hud.pvpRoundsToWin})`
                      : isDarkSoulsHud
                        ? `Dark Souls · Floor ${hud.waveOrStage}/${hud.darkSoulsMaxFloors ?? 30}`
                        : isSouthParkHud
                          ? `South Park · Episode ${hud.waveOrStage}`
                          : activeHudUniverse
                            ? `${activeHudUniverse.shortLabel} · Stage ${hud.waveOrStage}`
                            : isRoguelikeHud
                              ? `${isOnlineSession ? 'Online Co-Op ' : isMultiPlayerHud ? `${hud.players.length}P Co-Op ` : ''}Roguelike · Stage ${hud.waveOrStage}`
                              : hud.mode === 'survival' || hud.mode === 'coop_survival'
                                ? `${isOnlineSession ? 'Online Co-Op ' : isMultiPlayerHud ? `${hud.players.length}P Co-Op ` : ''}Survival · Wave ${hud.waveOrStage}`
                                : `${isOnlineSession ? 'Online Co-Op ' : isMultiPlayerHud ? `${hud.players.length}P Co-Op ` : ''}Story · Stage ${hud.waveOrStage}`}
                    {!isPvpHud && (
                      <span className="ml-2 text-xs font-sans font-semibold text-amber-300">
                        · {difficultyLabel}
                        {(hud.threatTier ?? 0) > 0 ? ` · Threat +${hud.threatTier}` : ''}
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="font-semibold"
                      style={{ color: hud.stageAccentHex ?? '#38bdf8' }}
                    >
                      {hud.stageTitle}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono-num text-sm text-sky-300 font-bold">
                      {formatTime(hud.elapsedSeconds)}
                    </span>
                    {isOnlineSession && onlineLatencyMs !== null && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="font-mono-num text-emerald-400">
                          {onlineLatencyMs}ms
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {!isPvpHud && (
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 items-center text-center">
                    <div className="sv-surface-inset bg-slate-950/75 border border-slate-800/85 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] uppercase tracking-widest text-slate-400 flex items-center justify-center gap-1.5">
                        <span>Score</span>
                        <span className="font-mono-num text-amber-300 font-bold">
                          x{(hud.scoreMultiplier ?? 1).toFixed(2)}
                        </span>
                      </div>
                      <div
                        className={`font-display text-2xl md:text-3xl font-black font-mono-num leading-tight transition-transform duration-100 ${
                          scoreFlash ? 'text-amber-300 scale-105' : 'text-white'
                        }`}
                      >
                        {displayScore.toLocaleString()}
                      </div>
                    </div>

                    <div className="sv-surface-inset bg-slate-950/75 border border-slate-800/85 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] uppercase tracking-widest text-slate-400">
                        Combo Chain
                      </div>
                      <div
                        className={`font-display text-2xl md:text-3xl font-black font-mono-num leading-tight ${
                          hud.combo >= 15
                            ? 'text-amber-300'
                            : hud.combo >= 5
                              ? 'text-sky-300'
                              : 'text-slate-200'
                        }`}
                      >
                        {hud.combo}x
                      </div>
                      <div className="sv-bar-track mt-1 h-1 w-full bg-slate-900 rounded-sm overflow-hidden">
                        <div
                          className="sv-bar-fill h-full bg-amber-400 transition-[width] duration-75"
                          style={{ width: `${hud.comboTimerRatio * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="sv-surface-inset bg-slate-950/75 border border-slate-800/85 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] uppercase tracking-widest text-slate-400">
                        Kills · Foes
                      </div>
                      <div className="font-display text-xl md:text-2xl font-black font-mono-num text-emerald-300 leading-tight">
                        {hud.kills}
                        <span className="text-slate-500 mx-1 text-base">/</span>
                        <span className="text-rose-300 text-lg">{hud.enemiesRemaining}</span>
                      </div>
                    </div>

                    {isDarkSoulsHud ? (
                      <div className="sv-surface-inset bg-slate-950/75 border border-slate-800/85 rounded-lg px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                          <span className="text-rose-300 font-bold">Estus</span>
                          <span className="font-mono-num text-amber-300 font-bold">
                            {hud.players[0]?.flaskCharges ?? 0}/{hud.players[0]?.maxFlaskCharges ?? 3}
                          </span>
                        </div>
                        <div className="font-display text-lg font-black font-mono-num text-amber-200 leading-tight mt-0.5">
                          {(hud.players[0]?.souls ?? 0).toLocaleString()} Souls
                        </div>
                      </div>
                    ) : (
                      <div className="sv-surface-inset bg-slate-950/75 border border-slate-800/85 rounded-lg px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                          <span
                            className={
                              (hud.jackpotMeter ?? 0) >= 80 && !isReducedFlashing
                                ? 'text-amber-300 font-bold animate-pulse'
                                : 'text-slate-400'
                            }
                          >
                            {(hud.jackpotMeter ?? 0) >= 80 ? 'Spin Ready!' : 'Jackpot'}
                          </span>
                          <span className="font-mono-num text-amber-300 font-bold">
                            {Math.round(hud.jackpotMeter ?? 0)}%
                          </span>
                        </div>
                        <div className="sv-bar-track mt-1.5 h-2.5 w-full bg-slate-900 rounded-sm overflow-hidden border border-slate-800">
                          <div
                            className="h-full transition-[width] duration-150"
                            style={{
                              width: `${Math.min(100, Math.max(0, hud.jackpotMeter ?? 0))}%`,
                              background: suppressMmtmForSouthPark
                                ? '#f59e0b'
                                : 'linear-gradient(90deg, #f59e0b 0%, #fde047 65%, #ffffff 100%)',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isRoguelikeHud && (
                  <div className="mt-2 pt-1.5 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-xs font-mono-num mb-1">
                      <span className="text-sky-300 font-bold">LEVEL {hud.level}</span>
                      <span className="text-slate-300">
                        {hud.xp} / {hud.xpToNext} XP
                      </span>
                    </div>
                    <div className="sv-bar-track h-2 w-full bg-slate-950/90 rounded-sm overflow-hidden">
                      <div
                        className="sv-bar-fill h-full bg-sky-400 transition-[width] duration-100"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {hud.boss && (
                <div
                  className="sv-surface-glass w-80 md:w-[460px] bg-[#0e1118]/92 border-2 rounded-lg px-4 py-2"
                  style={{
                    borderColor: suppressMmtmForSouthPark
                      ? '#0f172a'
                      : hud.boss.isShielded
                        ? '#38bdf8'
                        : (hud.boss.accentHex ?? '#f43f5e'),
                    boxShadow:
                      suppressMmtmForSouthPark || isReducedFlashing
                        ? undefined
                        : hud.boss.isShielded
                          ? '0 0 28px rgba(56, 189, 248, 0.35)'
                          : `0 0 22px ${(hud.boss.accentHex ?? '#f43f5e')}30`,
                  }}
                >
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-display text-base font-bold tracking-wide uppercase block truncate"
                          style={{ color: hud.boss.accentHex ?? '#fda4af' }}
                        >
                          {hud.boss.name}
                        </span>
                        {hud.boss.isShielded && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/70 text-[10px] font-bold uppercase tracking-wider text-sky-200 shrink-0">
                            <Shield className="w-3 h-3" />
                            <span>Shielded</span>
                          </span>
                        )}
                      </div>
                      {hud.boss.subtitle && (
                        <span className="text-[11px] text-slate-300 block truncate">
                          {hud.boss.subtitle}
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-xs font-bold text-slate-100 shrink-0">
                      {hud.boss.hp} / {hud.boss.maxHp}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className="h-full transition-[width] duration-75"
                      style={{
                        width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%`,
                        backgroundColor: hud.boss.accentHex ?? '#f43f5e',
                      }}
                    />
                  </div>
                  {hud.boss.isShielded && (hud.boss.shieldRatio ?? 0) > 0 && (
                    <div className="mt-1 h-1.5 w-full bg-slate-950 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-[width] duration-75"
                        style={{
                          width: `${Math.min(100, Math.max(0, (hud.boss.shieldRatio ?? 0) * 100))}%`,
                        }}
                      />
                    </div>
                  )}
                  {hud.darkSoulsMeta?.bossPoisePct !== null && hud.darkSoulsMeta?.bossPoisePct !== undefined && (
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold whitespace-nowrap ${hud.darkSoulsMeta.bossPoiseBroken ? 'text-amber-300' : 'text-amber-400/80'}`}>
                        {hud.darkSoulsMeta.bossPoiseBroken ? 'POISE BROKEN · RIPOSTE!' : `POISE ${hud.darkSoulsMeta.bossPoisePct}%`}
                      </span>
                      <div className="h-1 flex-1 bg-slate-950 rounded-sm overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-75 ${hud.darkSoulsMeta.bossPoiseBroken ? 'bg-amber-300' : 'bg-amber-500/85'}`}
                          style={{ width: `${Math.max(0, Math.min(100, hud.darkSoulsMeta.bossPoisePct))}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Dark Souls 1.5 Interconnected Bonfire Trail, Bloodstain & Golden Phantom Sign */}
              {hud.mode === 'dark_souls' && hud.darkSoulsMeta && (
                <div className="mt-1.5 pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-1 rounded-lg border border-amber-500/30 bg-[#0d1018]/85 text-[11px] font-mono text-amber-100">
                  <div className="flex items-center gap-1" title={`Bonfire Checkpoint: Floor ${hud.darkSoulsMeta.bonfireFloor}`}>
                    {hud.darkSoulsMeta.nodes.map((node) => (
                      <span
                        key={node.floor}
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                          node.current
                            ? 'border-amber-300 bg-amber-500/30 text-amber-200'
                            : node.hasBloodstain
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                              : node.cleared
                                ? 'border-slate-700 bg-slate-800/70 text-slate-400'
                                : 'border-slate-800 bg-slate-950/60 text-slate-500'
                        }`}
                      >
                        {node.kind === 'bonfire' ? '🔥' : node.kind === 'fog_gate' ? 'FOG' : '⚔'} F{node.floor}
                      </span>
                    ))}
                  </div>
                  <span className="text-amber-300 font-bold">
                    {hud.darkSoulsMeta.vectorSouls.toLocaleString()} Souls
                  </span>
                  {hud.darkSoulsMeta.bloodstainFloor !== null && (
                    <span className="text-emerald-300 font-bold">
                      {hud.darkSoulsMeta.bloodstainHere
                        ? `● Stain Here (${hud.darkSoulsMeta.bloodstainSouls.toLocaleString()})`
                        : `Stain F${hud.darkSoulsMeta.bloodstainFloor}`}
                    </span>
                  )}
                  {hud.darkSoulsMeta.phantomAvailable && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.summonGoldenPhantom()}
                      className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] cursor-pointer"
                    >
                      Summon Phantom
                    </button>
                  )}
                  {hud.darkSoulsMeta.phantomActive && (
                    <span className="text-yellow-300 font-bold">
                      ★ {hud.darkSoulsMeta.phantomName}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: P2/P4 Cards (or Enlarged Solo Peak Telemetry) + Quick Controls */}
            <div className="flex items-start justify-end gap-3">
              {isMultiPlayerHud && hud.players[1] ? (
                <div className="flex flex-col gap-2">
                  <PlayerVitalCard
                    player={hud.players[1]}
                    isPvp={isPvpHud}
                    isRoguelike={isRoguelikeHud}
                    isOnline={isOnlineSession}
                    isMultiPlayer={isMultiPlayerHud}
                    compact={isCompactHud}
                    roundsToWin={hud.pvpRoundsToWin}
                    reducedFlashing={isReducedFlashing}
                  />
                  {hud.players[3] && (
                    <PlayerVitalCard
                      player={hud.players[3]}
                      isPvp={isPvpHud}
                      isRoguelike={isRoguelikeHud}
                      isOnline={isOnlineSession}
                      isMultiPlayer={isMultiPlayerHud}
                      compact={isCompactHud}
                      roundsToWin={hud.pvpRoundsToWin}
                      reducedFlashing={isReducedFlashing}
                    />
                  )}
                </div>
              ) : (
                <div className="sv-surface-glass hidden sm:block w-64 md:w-[290px] bg-[#0e1118]/86 border border-slate-700/75 rounded-xl p-4 text-right">
                  <div className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                    Run Peak &amp; Telemetry
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-end gap-2.5 font-mono-num">
                    <span className="text-sm text-slate-300">Max Combo</span>
                    <span className="font-display text-3xl font-black text-amber-300 leading-none">
                      {hud.maxCombo}x
                    </span>
                  </div>
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-slate-200 font-mono-num">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-xs">DMG</span>
                      <span className="font-bold">{hud.players[0]?.baseDamage ?? 12}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-xs">ARM</span>
                      <span className="font-bold">{hud.players[0]?.armorPct ?? 0}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-xs">CRIT</span>
                      <span className="font-bold text-amber-300">{hud.players[0]?.critChancePct ?? 12}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-xs">PERKS</span>
                      <span className="font-bold text-sky-300">{hud.players[0]?.perkCount ?? 0}</span>
                    </div>
                  </div>
                  {hud.players[0] && (
                    <div className="mt-2 text-xs text-sky-300/95 font-medium truncate">
                      {hud.players[0].isBroomOnly ? (
                        <>Astral Broom · Umbrella Moveset · Broom Only</>
                      ) : hud.players[0].southParkBoy ? (
                        <>
                          {SOUTH_PARK_BOYS[hud.players[0].southParkBoy].shortName} ·{' '}
                          {getSouthParkMeleeDef(hud.players[0].southParkMelee ?? 'sp_sword_truths').shortLabel} ·{' '}
                          {getSouthParkRangedDef(hud.players[0].southParkRanged ?? 'sp_boomstick').shortLabel}
                        </>
                      ) : hud.players[0].themedHeroName ? (
                        <>
                          {hud.players[0].themedHeroName} ·{' '}
                          {getMeleeWeaponDef(hud.players[0].meleeWeapon).shortLabel} ·{' '}
                          {getRangedWeaponDef(hud.players[0].rangedWeapon ?? 'dual_handguns').shortLabel}
                        </>
                      ) : (
                        <>
                          {getMeleeWeaponDef(hud.players[0].meleeWeapon).shortLabel} ·{' '}
                          {isDarkSoulsHud || !hud.players[0].rangedWeapon
                            ? 'Ranged Locked'
                            : getRangedWeaponDef(hud.players[0].rangedWeapon).shortLabel}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="pointer-events-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  aria-label="Pause Game"
                  className="h-11 w-11 flex items-center justify-center rounded-xl bg-[#0e1118]/86 border border-slate-800 hover:border-slate-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  {gameState === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <VolumeControlButton
                  muted={records.muted}
                  masterVolume={records.masterVolume}
                  musicVolume={records.musicVolume}
                  sfxVolume={records.sfxVolume}
                  onToggleMute={handleToggleMute}
                  onChangeVolumes={handleChangeAudioVolumes}
                  compact
                  placement="left"
                  className="h-11"
                  buttonClassName="rounded-xl bg-[#0e1118]/86 border-slate-800 hover:border-slate-600"
                />
                <CpuAutoPlayToggle
                  enabled={demoActive || cpuAutoPlay}
                  onToggle={setCpuAutoPlay}
                  compact
                  disabled={demoActive}
                  label="CPU"
                  className="h-9 justify-center px-2"
                />
                {!isSouthParkHud && (
                  <>
                    <button
                      type="button"
                      disabled={isReducedFlashing}
                      onClick={handleToggleMmtm}
                      title={
                        isReducedFlashing
                          ? 'Disabled while Reduced Flashing is active'
                          : mmtmSettings.enabled
                            ? 'Disable MMTM Background'
                            : 'Enable MMTM Background'
                      }
                      aria-label={mmtmSettings.enabled ? 'Disable MMTM Background' : 'Enable MMTM Background'}
                      className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-colors ${
                        isReducedFlashing
                          ? 'bg-[#0e1118]/60 border-slate-800 text-slate-600 cursor-not-allowed'
                          : mmtmSettings.enabled
                            ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer'
                            : 'bg-[#0e1118]/86 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 cursor-pointer'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isReducedFlashing}
                      onClick={handleToggleMmtmDynamic}
                      title={
                        isReducedFlashing
                          ? 'Disabled while Reduced Flashing is active'
                          : mmtmSettings.enabled && mmtmSettings.dynamicMode
                            ? 'Dynamic MMTM Cycle Active (2.5m) — Click to disable'
                            : 'Enable Dynamic MMTM Cycle (rotates effects every 2.5m)'
                      }
                      aria-label="Toggle Dynamic MMTM Mode"
                      className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-colors ${
                        isReducedFlashing
                          ? 'bg-[#0e1118]/60 border-slate-800 text-slate-600 cursor-not-allowed'
                          : mmtmSettings.enabled && mmtmSettings.dynamicMode
                            ? 'bg-sky-500/20 border-sky-400/70 text-sky-300 hover:bg-sky-500/30 cursor-pointer'
                            : 'bg-[#0e1118]/86 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 cursor-pointer'
                      }`}
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            {isMultiPlayerHud && !isOnlineSession ? (
              <div className="bg-[#0e1118]/78 backdrop-blur-sm border border-slate-800/80 rounded-md px-4 py-1.5 text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                {hud.players.map((pl) => (
                  <span key={pl.slot}>
                    <strong style={{ color: pl.colorHex }}>P{pl.slot}:</strong>{' '}
                    {shortInputLabel(pl.inputSource)}
                  </span>
                ))}
                <span className="text-slate-700" aria-hidden="true">|</span>
                <span>
                  XInput: L-Stick Move · A Jump · X Light · Y Heavy · RB Shoot · B Dash · LB/LT Block ·{' '}
                  {hud.mode === 'south_park' ? 'RT City Surge' : 'RT Surge'}
                </span>
              </div>
            ) : isDarkSoulsHud ? (
              <div className="bg-[#0e1118]/85 backdrop-blur-sm border border-rose-900/60 rounded-md px-4 py-1.5 text-xs text-slate-300 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span className="text-rose-300 font-semibold">Dark Souls Controls</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Move: A/D or L-Stick</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Jump: W/Space/A</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Guard+Parry: S/LB</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>
                  {darkSoulsControls.dodgeStyle === 'backstep_and_roll'
                    ? 'Backstep/Roll: Shift/B'
                    : 'Jump Back: Shift/B'}
                </span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>
                  {darkSoulsControls.scheme === 'souls_shoulder'
                    ? 'Light: J/RB · Heavy+Riposte: K/RT'
                    : 'Light: J/X · Heavy+Riposte: K/Y'}
                </span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span className="text-amber-300 font-semibold">
                  Estus Flask: {flaskKeyShort}/{darkSoulsControls.scheme === 'souls_shoulder' ? 'X' : 'Y'}
                </span>
              </div>
            ) : (
              <div className="bg-[#0e1118]/78 backdrop-blur-sm border border-slate-800/80 rounded-md px-4 py-1.5 text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                {isOnlineSession && myOnlineMember && (
                  <>
                    <span className="font-semibold text-sky-300">
                      Controlling P{myOnlineMember.slot} ({myOnlineMember.nickname})
                    </span>
                    <span className="text-slate-700" aria-hidden="true">·</span>
                  </>
                )}
                <span>Move: A/D or L-Stick</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Jump: W/Space/A</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Block: S/LB/LT</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Dash: Shift/B</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Light: J/X</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Heavy: K/Y</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Shoot: F/U/KP4/RB</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>
                  {hud.players[0]?.surgeLabel
                    ? `${hud.players[0].surgeLabel}: L/RT`
                    : hud.mode === 'south_park'
                      ? 'City Surge: L/RT'
                      : 'Surge: L/RT'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen / Central Slot-Machine Celebration Overlay */}
      {!shutdownComplete && gameState !== 'TITLE_MENU' && (
        <ArcadeRewardOverlay
          reward={hud.activeReward ?? null}
          audio={engineRef.current?.audio ?? null}
          reducedFlashing={isReducedFlashing}
        />
      )}

      <Suspense
        fallback={
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060912] text-slate-200 gap-3">
            <div className="w-9 h-9 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
            <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
              Loading Mode…
            </span>
          </div>
        }
      >
      {/* Full Layout Swap for True 1:1 Vampire Survivors Mode */}
      {!shutdownComplete && gameState === 'TITLE_MENU' && menuTab === 'vampire_survivors' && (
        <VampireSurvivorsShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          musicTrackTitle={hud.musicTrackTitle}
          onNextTrack={handleNextMusicTrack}
          onBossCompendiumUpdated={() => setBossCompendium(loadBossCompendium())}
          onExitToStickfighter={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setRecords(loadRecords());
            setLocalRuns(loadLocalRuns());
            setBossCompendium(loadBossCompendium());
            setMenuTab('survival');
            engineRef.current?.setMenuMusicMode('survival');
          }}
        />
      )}

      {/* Full Side-Scroller Boss Rush Mode (Mega Man & Sonic) */}
      {!shutdownComplete && megaSonicActive && (
        <SideScrollShell
          demoMode={demoActive}
          heroId={megaSonicHero}
          difficulty={difficulty}
          startStage={megaSonicStartStage}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onBossCompendiumUpdated={() => setBossCompendium(loadBossCompendium())}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setMegaSonicActive(false);
            setRecords(loadRecords());
            setLocalRuns(loadLocalRuns());
            setBossCompendium(loadBossCompendium());
            engineRef.current?.setMenuMusicMode('mega_sonic');
          }}
        />
      )}

      {/* Full Handheld Color RPG Mode (Vectormon) */}
      {!shutdownComplete && vectormonActive && (
        <VectormonShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          graphicsQuality={graphicsQuality}
          reducedFlashing={isReducedFlashing}
          renderEdition={renderEdition}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setVectormonActive(false);
            setRecords(loadRecords());
            engineRef.current?.setMenuMusicMode('vectormon');
          }}
        />
      )}

      {/* Rhythm Boss Duel (4-Lane Beat-Synced Mode) */}
      {!shutdownComplete && rhythmActive && (
        <RhythmBossShell
          demoMode={demoActive}
          initialBossId={rhythmInitialBossId}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setRhythmActive(false);
            setRhythmInitialBossId(null);
            setRecords(loadRecords());
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}

      {/* Vector Chess (3v3 / 5v5 324-Boss Auto-Battler) */}
      {!shutdownComplete && vectorChessActive && (
        <VectorChessShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setVectorChessActive(false);
            setRecords(loadRecords());
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}

      {/* Boss Play Mode ("Be the Boss") */}
      {!shutdownComplete && bossPlayActive && (
        <BossPlayShell
          demoMode={demoActive}
          initialBossId={bossPlayInitialId}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setBossPlayActive(false);
            setBossPlayInitialId(null);
            setRecords(loadRecords());
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}

      {/* Arena Forge (Custom Stage Editor) */}
      {!shutdownComplete && arenaForgeActive && (
        <ArenaForgeShell
          audio={engineRef.current?.audio ?? null}
          reducedFlashing={isReducedFlashing}
          onPlayArena={(arena) => {
            setArenaForgeActive(false);
            engineRef.current?.audio.unlock();
            const isBroomAvatarSelected =
              Boolean(bossCompendium.selectedAvatarBossId) &&
              getBossCatalogEntry(bossCompendium.selectedAvatarBossId)?.weaponLock ===
                'broom_umbrella_only';
            const startMelees: MeleeWeaponId[] = isBroomAvatarSelected
              ? ['umbrella', ...playerMeleeWeapons.slice(1)]
              : [...playerMeleeWeapons];
            setSummary(null);
            setDisplayScore(0);
            engineRef.current?.startRun({
              mode: 'story',
              playerCount: 1,
              p1Color: playerColors[0],
              p2Color: playerColors[1],
              playerColors: [...playerColors],
              playerInputs: [...playerInputs],
              playerMeleeWeapons: startMelees,
              playerRangedWeapons: [...playerRangedWeapons],
              pvpRoundsToWin,
              pvpThemeIndex,
              difficulty,
              darkSoulsControls,
              southParkBoy,
              southParkMelee,
              southParkRanged,
              themedUniverseHeroId: undefined,
              bossAvatarId: bossCompendium.selectedAvatarBossId,
              musicPreference,
              musicTrackIndex,
              mutators: activeMutators,
              customArena: arena,
              ammoEnabled: ammoSystemEnabled,
            });
          }}
          onClose={() => {
            setArenaForgeActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}

      {/* Vector Brawl (1–4P Smash-Style Stock Fighter) */}
      {!shutdownComplete && vectorBrawlActive && (
        <VectorBrawlShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setVectorBrawlActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      {/* Core Siege (Survivors × Tower Defense Hybrid) */}
      {!shutdownComplete && coreSiegeActive && (
        <CoreSiegeShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setCoreSiegeActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      {/* Ranked 1v1 / 2v2 Draft Arena (Best of 3) */}
      {!shutdownComplete && draftArenaActive && (
        <DraftArenaShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExit={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setDraftArenaActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      {/* LATENT DRIFT: The Resonance Archive */}
      {!shutdownComplete && latentDriftActive && (
        <LatentDriftShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setLatentDriftActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      {/* Project G-COMMAND: Mobile Suit Command (3D-HD UC 1979 Sandbox) */}
      {!shutdownComplete && gundamCommandActive && (
        <GundamCommandShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onExitToMenu={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setGundamCommandActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      {/* Secret Reward: OVA Special Lookbook (unlocked after defeating all standard Boss Vault bosses) */}
      {!shutdownComplete && ovaShowcaseActive && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#0b0d14] text-sm text-slate-300">
              Loading OVA Special Lookbook…
            </div>
          }
        >
          <OvaShowcaseShell
            muted={records.muted}
            masterVolume={records.masterVolume}
            musicVolume={records.musicVolume}
            sfxVolume={records.sfxVolume}
            reducedFlashing={isReducedFlashing}
            onToggleMute={handleToggleMute}
            onChangeVolumes={handleChangeAudioVolumes}
            onExitToMenu={() => {
              setOvaShowcaseActive(false);
              engineRef.current?.clearBossThemePreview(menuTab);
            }}
          />
        </Suspense>
      )}
      {/* One-time unlock celebration banner when all standard bosses are defeated */}
      {!shutdownComplete && ovaUnlockToastOpen && gameState === 'TITLE_MENU' && !ovaShowcaseActive && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[110] flex max-w-sm items-center gap-4 rounded-xl border border-pink-400/50 bg-[#141824]/95 px-4 py-3 text-stone-100 shadow-2xl shadow-black/60 backdrop-blur-md"
        >
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium tracking-wide text-pink-300">
              Secret Mode Unlocked
            </div>
            <div className="mt-0.5 text-sm font-semibold">OVA Special Lookbook</div>
            <div className="text-xs text-slate-300">Added to Quick Launch.</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                dismissOvaUnlockToast();
                setOvaShowcaseActive(true);
              }}
              className="rounded-md bg-pink-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-pink-300"
            >
              Open
            </button>
            <button
              type="button"
              onClick={dismissOvaUnlockToast}
              className="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      {/* Vectormon PvP Bridge (Hot-Seat 2P / AI / SVTM1 Import) */}
      {!shutdownComplete && vectormonPvpActive && (
        <VectormonPvpShell
          demoMode={demoActive}
          audio={engineRef.current?.audio ?? null}
          muted={records.muted}
          masterVolume={records.masterVolume}
          musicVolume={records.musicVolume}
          sfxVolume={records.sfxVolume}
          reducedFlashing={isReducedFlashing}
          onToggleMute={handleToggleMute}
          onChangeVolumes={handleChangeAudioVolumes}
          onToggleReducedFlashing={handleToggleReducedFlashing}
          onNextTrack={handleNextMusicTrack}
          onExit={() => {
            if (demoActive) {
              exitDemoMode();
              return;
            }
            setVectormonPvpActive(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      {/* Bongo Boss Desktop Companion Clicker */}
      {!shutdownComplete && bongoBossActive && (
        <BongoBossShell
          reducedFlashing={isReducedFlashing}
          initialWardrobeOpen={bongoWardrobeInitOpen}
          globalMasterVolume={records.masterVolume}
          globalSfxVolume={records.sfxVolume}
          globalMuted={records.muted}
          onExit={() => {
            setBongoBossActive(false);
            setBongoWardrobeInitOpen(false);
            engineRef.current?.clearBossThemePreview(menuTab);
          }}
        />
      )}
      </Suspense>

      {/* Cold-launch splash screen with random favorite title, 4-category tagline, and parody scene */}
      {!shutdownComplete && splashActive && (
        <SplashScreenOverlay
          reducedFlashing={isReducedFlashing}
          onComplete={() => setSplashActive(false)}
        />
      )}

      {/* On-demand splash scene replay or continuous Splash Lounge idle mode */}
      {!shutdownComplete && !splashActive && splashReplaySession && (
        <SplashScreenOverlay
          key={splashReplaySession.selection.scene.id}
          reducedFlashing={isReducedFlashing}
          sessionOverride={splashReplaySession}
          loungeMode={splashLoungeActive}
          onUserDismiss={() => {
            if (splashLoungeActive) {
              setSplashLoungeActive(false);
              setSplashReplaySession(null);
              return;
            }
            setSplashReplaySession(null);
            if (returnToJukeboxAfterSplash) {
              setReturnToJukeboxAfterSplash(false);
              setJukeboxInitialTab('splash');
              setMusicJukeboxOpen(true);
            }
          }}
          onComplete={() => {
            if (splashLoungeActive) {
              setSplashReplaySession((prev) =>
                createNextLoungeSplashSession(prev?.selection.scene.id),
              );
              return;
            }
            setSplashReplaySession(null);
            if (returnToJukeboxAfterSplash) {
              setReturnToJukeboxAfterSplash(false);
              setJukeboxInitialTab('splash');
              setMusicJukeboxOpen(true);
            }
          }}
        />
      )}

      {/* Mode Drop-In Intro Splash (sits above pre-mounted mode menu at z-[115]) */}
      {!shutdownComplete && activeModeIntro && (
        <ModeIntroOverlay
          key={`${activeModeIntro.plan.modeId}-${activeModeIntro.nonce}`}
          plan={activeModeIntro.plan}
          onPlaySting={(profile, dur) =>
            engineRef.current?.audio.playModeIntroSting(profile, dur) ?? null
          }
          onBeginExit={() => {
            const pending = pendingIntroStartActionRef.current;
            pendingIntroStartActionRef.current = null;
            pending?.();
          }}
          onComplete={() => {
            const pending = pendingIntroStartActionRef.current;
            pendingIntroStartActionRef.current = null;
            pending?.();
            setActiveModeIntro(null);
          }}
        />
      )}

      {/* Arcade Demo Mode floating banner */}
      {demoActive && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2.5 rounded-full border border-emerald-400/50 bg-slate-950/88 px-3.5 py-1.5 text-[11px] font-bold text-slate-100 shadow-xl">
          <span className={`h-2 w-2 rounded-full bg-emerald-400 shrink-0 ${isReducedFlashing ? '' : 'animate-pulse'}`} />
          <span className="uppercase tracking-wider text-emerald-300">Demo</span>
          <span className="text-white">{DEMO_PLAYLIST[demoIndex]?.label}</span>
          <span className="font-mono text-amber-300 tabular-nums">
            {formatDemoCountdown(demoSecondsLeft)}
          </span>
          <span className="hidden sm:inline text-slate-400 font-medium">
            · Any key or button to exit
          </span>
          <button
            type="button"
            onClick={exitDemoMode}
            className="pointer-events-auto ml-1 rounded-full border border-slate-600 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-100 cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}

      {/* Title Screen — Nintendo Switch Home Shelf + Fullscreen Hero + Circular Icon Dock */}
      {!shutdownComplete && gameState === 'TITLE_MENU' && menuTab !== 'vampire_survivors' && !megaSonicActive && !vectormonActive && !rhythmActive && !vectorChessActive && !bossPlayActive && !arenaForgeActive && !vectorBrawlActive && !coreSiegeActive && !draftArenaActive && !vectormonPvpActive && !bongoBossActive && !latentDriftActive && !gundamCommandActive && !ovaShowcaseActive && (() => {
        const allCatalogModes = getCatalogModes(IS_STATIC_ITCH, {
          includeAllBossesSecret: allBossesUnlocked,
        });
        const focusedMode =
          getModeCatalogEntry(focusedModeId) ??
          getModeCatalogEntry(menuTab) ??
          allCatalogModes[0]!;
        const shelfModes = shelfModeIds
          .map((id) => getModeCatalogEntry(id))
          .filter((m): m is ModeCatalogEntry => Boolean(m))
          .filter((m) => m.secretUnlockGate !== 'all_bosses' || allBossesUnlocked);
        const multiplayerModes = (['online', 'coop', 'pvp'] as const)
          .map((id) => getModeCatalogEntry(id))
          .filter((m): m is ModeCatalogEntry => Boolean(m))
          .filter((m) => !(IS_STATIC_ITCH && m.id === 'online'));

        const recordRecent = (modeId: CatalogModeId) => {
          setShelfModeIds((prev) => {
            const next = recordShelfMode(prev, modeId, IS_STATIC_ITCH, undefined, {
              includeAllBossesSecret: allBossesUnlocked,
            });
            saveShelfModeIds(next);
            return next;
          });
        };

        const handleFocusCatalogMode = (mode: ModeCatalogEntry) => {
          setFocusedModeId(mode.id);
          if (mode.launchKind === 'inline') {
            setMenuTab(mode.id as typeof menuTab);
          }
        };

        const handleLaunchCatalogMode = (mode: ModeCatalogEntry) => {
          setFocusedModeId(mode.id);
          recordRecent(mode.id);
          setModeGalleryOpen(false);
          engineRef.current?.audio.unlock();
          switch (mode.id) {
            case 'rhythm':
              setRhythmInitialBossId(null);
              setRhythmActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'vector_chess':
              setVectorChessActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'boss_play':
              setBossPlayInitialId(null);
              setBossPlayActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'arena_forge':
              setArenaForgeActive(true);
              return;
            case 'vector_brawl':
              setVectorBrawlActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'core_siege':
              setCoreSiegeActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'draft_arena':
              setDraftArenaActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'vectormon_pvp':
              setVectormonPvpActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'bongo_boss':
              handleLaunchBongoBoss();
              return;
            case 'latent_drift':
              setLatentDriftActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'gundam_command':
              setGundamCommandActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'ova_showcase':
              dismissOvaUnlockToast();
              setOvaShowcaseActive(true);
              triggerModeIntro(mode.id);
              return;
            case 'vampire_survivors':
              setMenuTab('vampire_survivors');
              triggerModeIntro(mode.id);
              return;
            case 'online':
              setMenuTab('online');
              setCustomizeDrawerOpen(true);
              return;
            default: {
              const nextInline = mode.id as typeof menuTab;
              setMenuTab(nextInline);
              setCustomizeDrawerOpen(false);
              if (nextInline === 'mega_sonic') {
                setMegaSonicActive(true);
                triggerModeIntro(mode.id);
              } else if (nextInline === 'vectormon') {
                setVectormonActive(true);
                triggerModeIntro(mode.id);
              } else {
                triggerModeIntro(mode.id, {
                  onBeginExit: () => handleStartSelectedMode(),
                });
              }
              return;
            }
          }
        };

        const handleOpenCatalogModeConfig = (
          mode: ModeCatalogEntry,
          options?: { recordRecent?: boolean },
        ) => {
          setFocusedModeId(mode.id);
          setModeGalleryOpen(false);
          engineRef.current?.audio.unlock();
          if (mode.hasCustomizeOptions) {
            if (options?.recordRecent !== false) {
              recordRecent(mode.id);
            }
            setMenuTab(mode.id as typeof menuTab);
            setCustomizeDrawerOpen(true);
            return;
          }
          handleLaunchCatalogMode(mode);
        };

        return (
          <>
            <SwitchHomeMenu
              focusedMode={focusedMode}
              shelfModes={shelfModes}
              multiplayerModes={multiplayerModes}
              totalModeCount={allCatalogModes.length}
              isSouthParkActive={menuTab === 'south_park'}
              isReducedFlashing={isReducedFlashing}
              mmtmEnabled={mmtmSettings.enabled}
              isStaticItch={IS_STATIC_ITCH}
              isDesktopApp={isElectronApp}
              muted={records.muted}
              masterVolume={records.masterVolume}
              musicVolume={records.musicVolume}
              sfxVolume={records.sfxVolume}
              authNickname={authUser && profile ? profile.nickname : null}
              authBusy={authBusy}
              unclaimedDailyCount={unclaimedDailyCount}
              activeMutatorCount={activeMutators.length}
              customKeybindCount={customKeybindCount}
              cheatUnlocked={cheatState.unlocked}
              activeCheatCount={activeCheatCount}
              shortcutsDisabled={anyModalOpen}
              onTitleSecretClick={handleTitleSecretClick}
              onStartDemoMode={startDemoMode}
              onToggleMute={handleToggleMute}
              onChangeVolumes={handleChangeAudioVolumes}
              onSignIn={() => void handleSignIn()}
              onOpenAccount={() => handleOpenLeaderboards()}
              onRequestShutdown={() => setShutdownConfirmOpen(true)}
              onFocusMode={handleFocusCatalogMode}
              onOpenModeConfig={handleOpenCatalogModeConfig}
              onLaunchMode={handleLaunchCatalogMode}
              onOpenCustomize={() => {
                if (focusedMode.launchKind === 'inline') {
                  setMenuTab(focusedMode.id as typeof menuTab);
                }
                setCustomizeDrawerOpen(true);
              }}
              onOpenModeGallery={() => setModeGalleryOpen(true)}
              onOpenBossGallery={() => {
                engineRef.current?.audio.unlock();
                setBossGalleryModalOpen(true);
              }}
              onOpenJukebox={() => {
                setJukeboxInitialTab('soundtracks');
                setMusicJukeboxOpen(true);
              }}
              onOpenDaily={() => {
                setDailyState(loadDailyChallengesState());
                setDailyModalOpen(true);
              }}
              onOpenLeaderboards={() => handleOpenLeaderboards()}
              onLaunchBongoBoss={handleLaunchBongoBoss}
              onOpenControls={() => {
                setControlsModalTab(menuTab === 'vectormon' ? 'vectormon' : 'p1');
                setControlsModalOpen(true);
              }}
              onOpenSettings={() => setSettingsModalOpen(true)}
              onOpenTheCheat={() => setTheCheatModalOpen(true)}
              onUiSound={playMenuUiSound}
              nowPlayingTitle={hud.musicTrackTitle ?? 'Arcade · Game Music 001'}
              musicShuffle={musicShuffle}
              isBankLocked={musicBankLocked}
              lockedMusicLabel={lockedMusicLabel}
              getAudioTelemetry={getMenuAudioTelemetry}
              onStepTrack={handleStepMenuTrack}
              onToggleShuffle={handleToggleMusicShuffle}
            />

            <ModeGalleryModal
              open={modeGalleryOpen}
              focusedModeId={focusedMode.id}
              isStaticItch={IS_STATIC_ITCH}
              allBossesUnlocked={allBossesUnlocked}
              preferredPadIndex={parseGamepadIndex(playerInputs[0])}
              onFocusMode={handleFocusCatalogMode}
              onLaunchMode={handleOpenCatalogModeConfig}
              onPreviewMode={handlePreviewCatalogModeMusic}
              onUiSound={playMenuUiSound}
              onClose={() => setModeGalleryOpen(false)}
            />

            <MenuSettingsModal
              open={settingsModalOpen}
              isReducedFlashing={isReducedFlashing}
              graphicsQuality={graphicsQuality}
              renderEdition={renderEdition}
              modeIntroPreference={modeIntroPref}
              isSouthParkActive={menuTab === 'south_park'}
              displaySettings={displaySettings}
              mmtmSettings={mmtmSettings}
              musicTrackTitle={hud.musicTrackTitle ?? null}
              muted={records.muted}
              masterVolume={records.masterVolume}
              musicVolume={records.musicVolume}
              sfxVolume={records.sfxVolume}
              themeModalOpen={themeModalOpen}
              displayModalOpen={displayModalOpen}
              onToggleReducedFlashing={handleToggleReducedFlashing}
              onCycleGraphicsQuality={handleCycleGraphicsQuality}
              onToggleRenderEdition={handleToggleRenderEdition}
              onCycleModeIntroPreference={handleCycleModeIntroPreference}
              onOpenDisplayModal={() => setDisplayModalOpen(true)}
              onOpenThemeModal={() => setThemeModalOpen(true)}
              onToggleMmtm={handleToggleMmtm}
              onToggleMmtmDynamic={handleToggleMmtmDynamic}
              onNextMusicTrack={handleNextMusicTrack}
              onToggleMute={handleToggleMute}
              onChangeVolumes={handleChangeAudioVolumes}
              idleLoungeMinutes={idleLoungeMinutes}
              idleLoungeTarget={idleLoungeTarget}
              onCycleIdleLoungeMinutes={handleCycleIdleLoungeMinutes}
              onToggleIdleLoungeTarget={handleToggleIdleLoungeTarget}
              onClose={() => setSettingsModalOpen(false)}
            >
              <MmtmControlsPanel
                settings={mmtmSettings}
                stageAccentHex={hud.stageAccentHex ?? '#38bdf8'}
                onChange={handleUpdateMmtm}
                onReset={handleResetMmtm}
              />
            </MenuSettingsModal>

            {/* Split-Pane Switch-Glass Customize Modal */}
            {customizeDrawerOpen && menuTab !== 'mmtm' && (() => {
              const effectiveCustomizeMode: GameMode =
                menuTab === 'survival' ||
                menuTab === 'story' ||
                menuTab === 'roguelike' ||
                menuTab === 'dark_souls' ||
                menuTab === 'south_park' ||
                menuTab === 'mega_sonic' ||
                menuTab === 'vectormon' ||
                isThemedUniverseMode(menuTab)
                  ? menuTab
                  : menuTab === 'coop'
                    ? coopSubMode
                    : 'pvp';

              const showAmmoToggle = isAmmoSystemSupportedMode(effectiveCustomizeMode);

              const customizeSections: CustomizeSectionDef[] =
                menuTab === 'online'
                  ? [
                      {
                        id: 'lobby',
                        label: 'Online Lobby',
                        subtitle: 'Room codes, host settings & 2P matchmaking',
                        icon: 'wifi',
                      },
                    ]
                  : [
                      {
                        id: 'loadout',
                        label: 'Loadout & Hero',
                        subtitle:
                          menuTab === 'coop' || menuTab === 'pvp'
                            ? 'Per-player colors and weapon loadouts'
                            : 'Character, colors, weapons & Boss Vault',
                        icon: 'swords',
                      },
                      {
                        id: 'rules',
                        label: 'Match Rules',
                        subtitle: 'Difficulty, ammo, format, mutators & records',
                        icon: 'sliders',
                      },
                      ...(menuTab !== 'vectormon'
                        ? [
                            {
                              id: 'controls' as const,
                              label: 'Controllers',
                              subtitle: 'Keyboard splits & XInput gamepads',
                              icon: 'gamepad' as const,
                            },
                          ]
                        : []),
                    ];

              const customizeAccentHex =
                activeMenuUniverse?.menuStyle.accentHex ??
                (menuTab === 'dark_souls'
                  ? '#fb7185'
                  : menuTab === 'south_park'
                    ? '#f59e0b'
                    : menuTab === 'mega_sonic'
                      ? MEGA_SONIC_HEROES[megaSonicHero].accentColor
                      : effectiveMenuTheme.primaryAccent || '#38bdf8');

              const customizePanelStyle = {
                backgroundColor: hexToRgba(
                  effectiveMenuTheme.panelBg,
                  Math.min(0.97, effectiveMenuTheme.panelOpacity + 0.08),
                ),
                borderColor: effectiveMenuTheme.borderColor,
                '--sv-panel-bg': effectiveMenuTheme.panelBg,
                '--sv-card-bg': effectiveMenuTheme.cardBg,
                '--sv-inset-bg': effectiveMenuTheme.insetBg,
                '--sv-border': effectiveMenuTheme.borderColor,
                '--sv-heading': effectiveMenuTheme.headingColor,
                '--sv-body': effectiveMenuTheme.bodyTextColor,
                '--sv-muted': effectiveMenuTheme.mutedTextColor,
                '--sv-accent': effectiveMenuTheme.primaryAccent,
                '--sv-cta-text': effectiveMenuTheme.primaryButtonText,
                '--sv-secondary': effectiveMenuTheme.secondaryAccent,
                '--sv-tab-active-bg': effectiveMenuTheme.activeTabBg,
                '--sv-tab-active-text': effectiveMenuTheme.activeTabText,
                '--sv-control-bg': effectiveMenuTheme.controlBg,
                '--sv-control-text': effectiveMenuTheme.controlText,
              } as CSSProperties;

              const launchLabel =
                menuTab === 'survival'
                  ? 'Start Survival'
                  : menuTab === 'story'
                    ? 'Start Story Stages'
                    : menuTab === 'roguelike'
                      ? 'Start Roguelike Run'
                      : menuTab === 'dark_souls'
                        ? 'Enter the Abyss'
                        : menuTab === 'south_park'
                          ? `Enter South Park (${SOUTH_PARK_BOYS[southParkBoy].shortName})`
                          : menuTab === 'mega_sonic'
                            ? `Start ${MEGA_SONIC_HEROES[megaSonicHero].name} (Act ${megaSonicStartStage})`
                            : menuTab === 'vectormon'
                              ? 'Launch Vectormon'
                              : activeMenuUniverse
                                ? `Enter ${activeMenuUniverse.shortLabel}`
                                : menuTab === 'coop'
                                  ? coopSubMode === 'coop_roguelike'
                                    ? `Start ${localPlayerCount}P Roguelike`
                                    : coopSubMode === 'coop_survival'
                                      ? `Start ${localPlayerCount}P Survival`
                                      : `Start ${localPlayerCount}P Story`
                                  : menuTab === 'pvp'
                                    ? localPlayerCount === 2
                                      ? 'Start PvP Match'
                                      : `Start ${localPlayerCount}P Brawl`
                                    : undefined;

              const renderCustomizeSection = (sectionId: CustomizeSectionId) => {
                if (sectionId === 'lobby' && menuTab === 'online') {
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                      {onlineRoom ? (
                        <>
                          <div className="md:col-span-5 space-y-4">
                            <div className="bg-slate-900/65 border border-slate-800 rounded-xl p-4">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="text-xs font-medium text-slate-400">
                                    Online Room Code
                                  </span>
                                  <div className="font-mono-num text-3xl font-extrabold tracking-widest text-sky-400 mt-0.5">
                                    {onlineRoom.code}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyRoomCode(onlineRoom.code)}
                                  className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  {copiedCode ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <p className="mt-2 text-xs text-slate-400">
                                {onlineRoom.isPublic ? 'Public Lobby' : 'Private Invite'} ·{' '}
                                {formatOnlineModeLabel(onlineRoom.mode)}
                                {onlineLatencyMs !== null ? ` · ${onlineLatencyMs}ms` : ''}
                              </p>
                            </div>

                            {isOnlineHost ? (
                              <div className="space-y-3">
                                <div>
                                  <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                                    Online Mode
                                  </span>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {(
                                      [
                                        { id: 'online_pvp', label: 'PvP 1v1' },
                                        { id: 'online_coop_roguelike', label: 'Co-Op Roguelike' },
                                        { id: 'online_coop_survival', label: 'Co-Op Survival' },
                                        { id: 'online_coop_story', label: 'Co-Op Story' },
                                      ] as { id: OnlineMode; label: string }[]
                                    ).map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          onlineClientRef.current?.updateLobby({ mode: opt.id })
                                        }
                                        className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                          onlineRoom.mode === opt.id
                                            ? 'bg-slate-800 border-sky-500/70 text-white'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {onlineRoom.mode === 'online_pvp' && (
                                  <div className="space-y-2.5">
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onlineClientRef.current?.updateLobby({ pvpRoundsToWin: 2 })
                                        }
                                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                          onlineRoom.pvpRoundsToWin === 2
                                            ? 'bg-slate-800 border-sky-500/70 text-white'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                        }`}
                                      >
                                        Best of 3
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onlineClientRef.current?.updateLobby({ pvpRoundsToWin: 3 })
                                        }
                                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                          onlineRoom.pvpRoundsToWin === 3
                                            ? 'bg-slate-800 border-sky-500/70 text-white'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                        }`}
                                      >
                                        Best of 5
                                      </button>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {STAGE_THEMES.map((theme, idx) => (
                                        <button
                                          key={theme.name}
                                          type="button"
                                          onClick={() =>
                                            onlineClientRef.current?.updateLobby({ pvpThemeIndex: idx })
                                          }
                                          className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                            onlineRoom.pvpThemeIndex === idx
                                              ? 'bg-slate-800 border-white/60 text-white'
                                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                          }`}
                                        >
                                          {theme.name}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 space-y-1">
                                <div className="font-semibold text-white">
                                  {formatOnlineModeLabel(onlineRoom.mode)}
                                </div>
                                {onlineRoom.mode === 'online_pvp' && (
                                  <div className="text-slate-400">
                                    First to {onlineRoom.pvpRoundsToWin} ·{' '}
                                    {STAGE_THEMES[onlineRoom.pvpThemeIndex]?.name}
                                  </div>
                                )}
                                <div className="text-slate-400">
                                  Host controls arena settings and match start.
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="md:col-span-7 bg-slate-900/65 border border-slate-800 rounded-xl p-5 space-y-4">
                            <div className="space-y-2">
                              <span className="text-xs font-semibold text-slate-300 block">
                                Fighters ({onlineRoom.players.length}/2)
                              </span>
                              {[1, 2].map((slotNum) => {
                                const member = onlineRoom.players.find((m) => m.slot === slotNum);
                                const colorObj = member
                                  ? FIGHTER_COLORS.find((c) => c.id === member.color)
                                  : null;
                                return (
                                  <div
                                    key={slotNum}
                                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-950/75 border border-slate-800"
                                  >
                                    {member ? (
                                      <>
                                        <div className="flex items-center gap-2.5">
                                          <span
                                            className="w-3.5 h-3.5 rounded-xs shrink-0"
                                            style={{ backgroundColor: colorObj?.hex ?? '#38bdf8' }}
                                          />
                                          <span className="text-sm font-semibold text-white">
                                            {member.nickname}
                                          </span>
                                          <span className="text-xs text-slate-400">
                                            · P{member.slot} ({colorObj?.name})
                                          </span>
                                        </div>
                                        <span
                                          className={`text-xs font-semibold whitespace-nowrap ${
                                            member.isHost
                                              ? 'text-amber-300'
                                              : member.ready
                                                ? 'text-emerald-400'
                                                : 'text-slate-400'
                                          }`}
                                        >
                                          {member.isHost
                                            ? 'Host'
                                            : member.ready
                                              ? 'Ready'
                                              : 'Not Ready'}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-xs text-slate-500">
                                        Slot 2 · Waiting for another player to join...
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {myOnlineMember && (
                              <ColorSwatchPicker
                                label="Your Neon Color"
                                selected={myOnlineMember.color}
                                disabledColor={partnerOnlineMember?.color}
                                onSelect={(col) =>
                                  onlineClientRef.current?.updateLobby({ color: col })
                                }
                              />
                            )}

                            {onlineError && (
                              <p className="text-xs text-rose-400 font-medium">{onlineError}</p>
                            )}

                            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                              {isOnlineHost ? (
                                <button
                                  type="button"
                                  disabled={
                                    onlineRoom.players.length < 2 ||
                                    !partnerOnlineMember?.ready
                                  }
                                  onClick={() => onlineClientRef.current?.startMatch()}
                                  className="flex-1 py-3 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  {onlineRoom.players.length < 2
                                    ? 'Waiting for Player 2...'
                                    : !partnerOnlineMember?.ready
                                      ? 'Waiting for Partner Ready...'
                                      : 'Start Online Match'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onlineClientRef.current?.updateLobby({
                                      ready: !myOnlineMember?.ready,
                                    })
                                  }
                                  className={`flex-1 py-3 px-4 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                                    myOnlineMember?.ready
                                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                  }`}
                                >
                                  {myOnlineMember?.ready ? 'Ready (Click to Cancel)' : 'Ready Up'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={handleLeaveOnlineRoom}
                                className="py-3 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Leave Room
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="md:col-span-5 space-y-4">
                            <div>
                              <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
                                <Globe className="w-5 h-5 text-sky-400" />
                                <span>Online Arena Lobby (2P)</span>
                              </h4>
                              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                                Host a 2-player room or join with a 6-character code for 60Hz server-authoritative PvP or Co-Op across devices.
                              </p>
                            </div>

                            <div>
                              <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                                Host Format
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                {(
                                  [
                                    { id: 'online_pvp', label: 'PvP 1v1' },
                                    { id: 'online_coop_roguelike', label: 'Co-Op Roguelike' },
                                    { id: 'online_coop_survival', label: 'Co-Op Survival' },
                                    { id: 'online_coop_story', label: 'Co-Op Story' },
                                  ] as { id: OnlineMode; label: string }[]
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setOnlineMode(opt.id)}
                                    className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                      onlineMode === opt.id
                                        ? 'bg-slate-800 border-sky-500/70 text-white'
                                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {onlineMode === 'online_pvp' && (
                              <div className="space-y-2.5">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setPvpRoundsToWin(2)}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                      pvpRoundsToWin === 2
                                        ? 'bg-slate-800 border-sky-500/70 text-white'
                                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                    }`}
                                  >
                                    Best of 3
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPvpRoundsToWin(3)}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                      pvpRoundsToWin === 3
                                        ? 'bg-slate-800 border-sky-500/70 text-white'
                                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                    }`}
                                  >
                                    Best of 5
                                  </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {STAGE_THEMES.map((theme, idx) => (
                                    <button
                                      key={theme.name}
                                      type="button"
                                      onClick={() => setPvpThemeIndex(idx)}
                                      className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                        pvpThemeIndex === idx
                                          ? 'bg-slate-800 border-white/60 text-white'
                                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                      }`}
                                    >
                                      {theme.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div>
                              <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                                Room Visibility
                              </span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setOnlineIsPublic(true)}
                                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                    onlineIsPublic
                                      ? 'bg-slate-800 border-sky-500/70 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Public Room
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOnlineIsPublic(false)}
                                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                    !onlineIsPublic
                                      ? 'bg-slate-800 border-sky-500/70 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Private Code
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="md:col-span-7 bg-slate-900/65 border border-slate-800 rounded-xl p-5 space-y-4">
                            <div>
                              <label
                                htmlFor="online-callsign"
                                className="text-xs font-semibold text-slate-200 block mb-1.5"
                              >
                                Callsign
                              </label>
                              <input
                                id="online-callsign"
                                type="text"
                                maxLength={20}
                                value={onlineNickname}
                                onChange={(e) => persistCallsign(e.target.value)}
                                placeholder="VectorFighter"
                                className="w-full h-10 px-3 rounded-lg bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                              />
                            </div>

                            <ColorSwatchPicker
                              label="Fighter Neon Color"
                              selected={p1Color}
                              onSelect={(id) => handleSelectPlayerColor(0, id)}
                            />

                            <div className="pt-2 border-t border-slate-800/80">
                              <ControllerSlotSelector
                                slotIndex={0}
                                value={playerInputs[0]}
                                colorHex={FIGHTER_COLORS.find((c) => c.id === p1Color)?.hex ?? '#38bdf8'}
                                colorName={FIGHTER_COLORS.find((c) => c.id === p1Color)?.name ?? 'Neon Blue'}
                                connectedPads={connectedPads}
                                detectingSlot={detectingSlot}
                                onStartDetect={setDetectingSlot}
                                onCancelDetect={() => setDetectingSlot(null)}
                                onChange={(src) => handleSelectPlayerInput(0, src)}
                                showKeyboardOptions={true}
                                allowAuto={true}
                              />
                            </div>

                            <button
                              type="button"
                              disabled={onlineStatus !== 'connected'}
                              onClick={handleCreateOnlineRoom}
                              className="w-full py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {onlineStatus === 'connected'
                                ? 'Create Online Room'
                                : 'Connecting to Server...'}
                            </button>

                            <div className="pt-3 border-t border-slate-800/90 space-y-3">
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  maxLength={8}
                                  value={joinCodeInput}
                                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleJoinOnlineRoom(joinCodeInput);
                                  }}
                                  placeholder="Room Code (e.g. X7K9MP)"
                                  className="flex-1 h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none text-xs font-mono-num tracking-widest uppercase text-white"
                                />
                                <button
                                  type="button"
                                  disabled={onlineStatus !== 'connected'}
                                  onClick={() => handleJoinOnlineRoom(joinCodeInput)}
                                  className="h-9 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Join Code
                                </button>
                              </div>

                              {onlineError && (
                                <p className="text-xs text-rose-400 font-medium">{onlineError}</p>
                              )}

                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Open Public Rooms</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void refreshPublicRooms()}
                                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  >
                                    <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                                    <span>Refresh</span>
                                  </button>
                                </div>

                                <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                                  {publicRooms.length === 0 ? (
                                    <div className="py-3 px-3 rounded-lg bg-slate-950/50 border border-slate-800/80 text-xs text-slate-500">
                                      No open public rooms yet — create one or join with a code.
                                    </div>
                                  ) : (
                                    publicRooms.map((r) => (
                                      <div
                                        key={r.code}
                                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/75 border border-slate-800 text-xs"
                                      >
                                        <div className="truncate">
                                          <span className="font-mono-num font-bold text-sky-400 mr-2">
                                            {r.code}
                                          </span>
                                          <span className="font-medium text-white">
                                            {r.hostNickname}
                                          </span>
                                          <span className="text-slate-400 ml-2">
                                            · {formatOnlineModeLabel(r.mode)}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          disabled={onlineStatus !== 'connected'}
                                          onClick={() => handleJoinOnlineRoom(r.code)}
                                          className="ml-2 py-1 px-2.5 rounded-md bg-sky-500/20 border border-sky-500/50 hover:bg-sky-500 hover:text-slate-950 text-sky-300 font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                        >
                                          Join
                                        </button>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                }

                if (sectionId === 'loadout') {
                  if (menuTab === 'coop' || menuTab === 'pvp') {
                    return (
                      <div className="space-y-4">
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Pick each fighter&apos;s neon color and starting melee and ranged loadout. Controller and keyboard assignments live in the Controllers section.
                        </p>
                        <div className="space-y-3">
                          {Array.from({ length: localPlayerCount }).map((_, idx) => {
                            const colorId = playerColors[idx];
                            const colorObj =
                              FIGHTER_COLORS.find((c) => c.id === colorId) ?? FIGHTER_COLORS[0];
                            const otherUsedColors = playerColors
                              .slice(0, localPlayerCount)
                              .filter((__, cIdx) => cIdx !== idx);
                            return (
                              <div
                                key={idx}
                                className="rounded-xl border border-slate-800/90 bg-slate-900/55 p-4 space-y-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className="h-3 w-3 rounded-xs shrink-0"
                                      style={{ backgroundColor: colorObj.hex }}
                                    />
                                    <span className="font-display text-base font-bold text-white">
                                      Player {idx + 1}
                                    </span>
                                    <span className="text-xs text-slate-400 truncate">
                                      · {colorObj.name}
                                    </span>
                                  </div>
                                  <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                                    {formatInputSourceLabel(playerInputs[idx])}
                                  </span>
                                </div>

                                <ColorSwatchPicker
                                  selected={colorId}
                                  disabledColors={otherUsedColors}
                                  compact={true}
                                  onSelect={(id) => handleSelectPlayerColor(idx, id)}
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                  <div className="relative">
                                    <select
                                      aria-label={`Player ${idx + 1} Melee Weapon`}
                                      value={playerMeleeWeapons[idx]}
                                      onChange={(e) =>
                                        handleSelectPlayerMelee(idx, e.target.value as MeleeWeaponId)
                                      }
                                      className="w-full h-9 pl-3 pr-8 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-100 appearance-none cursor-pointer"
                                    >
                                      {MELEE_WEAPONS.map((w) => (
                                        <option key={w.id} value={w.id} className="bg-slate-950 text-slate-100">
                                          Melee: {w.shortLabel}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                                  </div>
                                  <div className="relative">
                                    <select
                                      aria-label={`Player ${idx + 1} Ranged Weapon`}
                                      value={playerRangedWeapons[idx]}
                                      onChange={(e) =>
                                        handleSelectPlayerRanged(idx, e.target.value as RangedWeaponId)
                                      }
                                      className="w-full h-9 pl-3 pr-8 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-100 appearance-none cursor-pointer"
                                    >
                                      {RANGED_WEAPONS.map((w) => (
                                        <option key={w.id} value={w.id} className="bg-slate-950 text-slate-100">
                                          Gun: {w.shortLabel}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-5">
                      {menuTab === 'mega_sonic' ? (
                        <div className="space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              Basic Player Select (Signature Gear Only)
                            </span>
                            <span className="text-[11px] font-medium text-sky-300">
                              {MEGA_SONIC_HEROES[megaSonicHero].subtitle}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {(['mega', 'sonic'] as MegaSonicHeroId[]).map((heroId) => {
                              const hero = MEGA_SONIC_HEROES[heroId];
                              const selected = megaSonicHero === heroId;
                              return (
                                <button
                                  key={heroId}
                                  type="button"
                                  onClick={() => handleSelectMegaSonicHero(heroId)}
                                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                                    selected
                                      ? 'bg-slate-800/95 text-white shadow-lg'
                                      : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-slate-600'
                                  }`}
                                  style={{
                                    borderColor: selected ? hero.accentColor : undefined,
                                  }}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="shrink-0 w-14 h-14 rounded-lg bg-slate-900/90 border border-slate-700/70 flex items-center justify-center overflow-hidden">
                                      <HeroPreviewCanvas
                                        heroId={heroId}
                                        size={54}
                                        pose={selected ? (heroId === 'sonic' ? 'peel_out' : 'victory') : 'idle'}
                                        weaponLevel={selected ? 4 : 1}
                                        reducedFlashing={isReducedFlashing}
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-display text-sm font-bold truncate">
                                          {hero.name}
                                        </span>
                                        <span className="text-[11px] font-mono-num text-amber-300 shrink-0">
                                          {hero.baseHp} HP
                                        </span>
                                      </div>
                                      <div className="text-[11px] font-semibold text-sky-300">
                                        {hero.weaponTitle}
                                      </div>
                                      <p className="text-[11px] text-slate-400 leading-snug">
                                        {hero.weaponSummary}
                                      </p>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          <div className="border-t border-slate-800/80 pt-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Hold <strong className="text-sky-300">Jump</strong> to fly/hover · Slimes drop upgrades &amp; Bosses always drop multi-upgrades.
                            </span>
                            <span className="font-mono-num text-amber-300 font-semibold shrink-0 whitespace-nowrap">
                              Lv.1–8 Auto-Gear
                            </span>
                          </div>
                        </div>
                      ) : menuTab === 'south_park' ? (
                        <div className="space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              Choose Your Kid (Construction-Paper Fighter)
                            </span>
                            <span className="text-[11px] text-amber-300 font-medium">
                              {SOUTH_PARK_BOYS[southParkBoy].tagline}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {(['stan', 'kyle', 'cartman', 'kenny'] as SouthParkBoyId[]).map((boyId) => {
                              const boy = SOUTH_PARK_BOYS[boyId];
                              const selected = southParkBoy === boyId;
                              return (
                                <button
                                  key={boyId}
                                  type="button"
                                  onClick={() => handleSelectSouthParkBoy(boyId)}
                                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                                    selected
                                      ? 'bg-[#202b3c] text-white'
                                      : 'bg-[#171f2b] border-slate-700/80 text-slate-300 hover:border-slate-500'
                                  }`}
                                  style={{
                                    borderColor: selected ? boy.accentHex : undefined,
                                  }}
                                >
                                  <div
                                    className="w-[62px] h-[62px] rounded-lg bg-[#121924] border overflow-hidden shrink-0 flex items-center justify-center"
                                    style={{
                                      borderColor: selected ? boy.accentHex : 'rgba(51,65,85,0.75)',
                                    }}
                                  >
                                    <SouthParkBoyPortrait
                                      boyId={boyId}
                                      size={60}
                                      framing="full"
                                      showWeapon={selected}
                                      expressionOverride={selected ? 'determined' : undefined}
                                      reducedFlashing={isReducedFlashing}
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-display text-sm font-bold truncate">
                                        {boy.shortName}
                                      </span>
                                      <span className="text-[10px] font-mono-num text-slate-400 shrink-0 whitespace-nowrap">
                                        {boyId === 'cartman'
                                          ? '+35 HP · +14% DMG'
                                          : boyId === 'kenny'
                                            ? '+18% SPD · +18% CRIT'
                                            : boyId === 'kyle'
                                              ? '+10% DMG · Balanced'
                                              : '+5% Balanced'}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-400 truncate">
                                      &ldquo;{boy.quote}&rdquo;
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : activeMenuUniverse && selectedThemedHero ? (
                        <div className="space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              {activeMenuUniverse.menuStyle.heroSectionTitle}
                            </span>
                            <span
                              className="text-[11px] font-medium truncate"
                              style={{ color: activeMenuUniverse.menuStyle.accentHex }}
                            >
                              {selectedThemedHero.seriesTag}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                            {activeMenuUniverse.heroes.map((hero) => {
                              const selected = selectedThemedHero.id === hero.id;
                              const statTags: string[] = [];
                              if (hero.hpBonus) statTags.push(`+${hero.hpBonus} HP`);
                              if (hero.dmgMult && hero.dmgMult > 1) {
                                statTags.push(`+${Math.round((hero.dmgMult - 1) * 100)}% DMG`);
                              }
                              if (hero.speedMult && hero.speedMult > 1) {
                                statTags.push(`+${Math.round((hero.speedMult - 1) * 100)}% SPD`);
                              }
                              if (hero.critBonus) {
                                statTags.push(`+${Math.round(hero.critBonus * 100)}% CRIT`);
                              }
                              return (
                                <button
                                  key={hero.id}
                                  type="button"
                                  onClick={() => handleSelectThemedHero(activeMenuUniverse.id, hero.id)}
                                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-slate-800/95 text-white shadow-lg'
                                      : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-slate-600'
                                  }`}
                                  style={{
                                    borderColor: selected ? hero.accentHex : undefined,
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className="w-3 h-3 rounded-xs border border-black/60 shrink-0"
                                        style={{ backgroundColor: hero.accentHex }}
                                      />
                                      <span className="font-display text-sm font-bold truncate">
                                        {hero.name}
                                      </span>
                                    </div>
                                    {statTags.length > 0 && (
                                      <span className="text-[10px] font-mono-num text-slate-400 shrink-0 whitespace-nowrap">
                                        {statTags[0]}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1 text-[11px] text-slate-400 truncate">
                                    &ldquo;{hero.quote}&rdquo;
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : menuTab === 'vectormon' ? (
                        <div className="space-y-3 rounded-xl border border-amber-400/35 bg-slate-950/75 p-4">
                          <div className="text-xs font-semibold text-amber-300">
                            Prof. Mon&apos;s Starter Vector Balls
                          </div>
                          <div className="grid grid-cols-3 gap-2.5 text-xs">
                            <div className="rounded-lg border border-rose-500/40 bg-rose-950/25 p-2.5 text-center">
                              <div className="font-bold text-rose-300">BOWSER</div>
                              <div className="text-[10px] text-slate-400">Blaze</div>
                            </div>
                            <div className="rounded-lg border border-amber-400/40 bg-amber-950/25 p-2.5 text-center">
                              <div className="font-bold text-amber-300">METAL SONIC</div>
                              <div className="text-[10px] text-slate-400">Volt</div>
                            </div>
                            <div className="rounded-lg border border-sky-400/40 bg-sky-950/25 p-2.5 text-center">
                              <div className="font-bold text-sky-300">HOLLOW K.</div>
                              <div className="text-[10px] text-slate-400">Frost</div>
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-400 leading-relaxed">
                            10 themed towns · 9 wild routes · Vectormon-Centers &amp; Marts · Auto-save in browser · Wide &amp; Classic handheld shells.
                          </div>
                        </div>
                      ) : (
                        <ColorSwatchPicker
                          label="Fighter Neon Color"
                          selected={p1Color}
                          onSelect={(id) => handleSelectPlayerColor(0, id)}
                        />
                      )}

                      {unlockedAvatarCount > 0 && menuTab !== 'mega_sonic' && menuTab !== 'vectormon' && (
                        <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                              <Crown className="w-3.5 h-3.5 text-amber-300" />
                              Boss Vault Unlocked
                            </span>
                            <span className="text-[11px] font-mono-num text-slate-400 whitespace-nowrap">
                              {unlockedBossCount} / {BOSS_CATALOG.length} Bosses
                              {unlockedAvatarCount > unlockedBossCount
                                ? ` + ${unlockedAvatarCount - unlockedBossCount} Secret`
                                : ''}{' '}
                              · {totalBossKills} Kills
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setBossAvatarModalOpen(true)}
                              className="px-3.5 py-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-amber-500/45 hover:border-amber-400 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                                  <Crown className="w-3.5 h-3.5 shrink-0" />
                                  Boss Avatar
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {selectedBossEntry ? `Equipped: ${selectedBossEntry.name}` : 'Default Fighter Model'}
                                </div>
                              </div>
                              <span
                                className="w-2.5 h-6 rounded-xs shrink-0 border border-black/40"
                                style={{
                                  backgroundColor: selectedBossEntry ? selectedBossEntry.accentHex : '#38bdf8',
                                }}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                engineRef.current?.audio.unlock();
                                setBossGalleryModalOpen(true);
                              }}
                              className="px-3.5 py-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-stone-500/50 hover:border-amber-200/70 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-stone-100 flex items-center gap-1.5">
                                  <Frame className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                                  Gallery
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {unlockedBossCount} Exhibited Portraits
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => setBossStatsModalOpen(true)}
                              className="px-3.5 py-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-emerald-500/45 hover:border-emerald-400 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                                  <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                                  Boss Kill Stats
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {unlockedBossCount} / {BOSS_CATALOG.length} Defeated
                                </div>
                              </div>
                            </button>
                          </div>
                        </div>
                      )}

                      {menuTab === 'mega_sonic' || menuTab === 'vectormon' ? null : isBroomAvatarEquipped ? (
                        <div className="border-t border-slate-800/80 pt-4">
                          <div className="rounded-xl bg-amber-950/25 border border-amber-400/45 px-4 py-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                Astral Broom (Locked Loadout)
                              </span>
                              <span className="text-[11px] font-semibold text-sky-300 whitespace-nowrap">
                                Broom Only · No Firearms
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              Astral Architect fights exclusively with the Astral Broom using the full Storm Parasol (Umbrella) moveset.
                            </p>
                            <div className="text-[11px] text-slate-400 bg-slate-950/75 border border-slate-800/80 rounded-lg px-3 py-2 space-y-0.5">
                              {getMeleeWeaponDef('umbrella').comboSummary.map((line) => (
                                <div key={line} className="truncate">
                                  {line}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : menuTab === 'south_park' ? (
                        <>
                          <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-amber-200">
                                South Park Episode Melee
                              </span>
                              <button
                                type="button"
                                onClick={handleToggleSouthParkAutoLoadout}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                  southParkAutoLoadout
                                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                                    : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                {southParkAutoLoadout ? 'Signature per Boy: ON' : 'Mix & Match: ON'}
                              </button>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-[11px] font-medium text-sky-300">
                                {getSouthParkMeleeDef(southParkMelee).name}
                              </span>
                              <span className="text-[11px] text-slate-400 truncate">
                                {getSouthParkMeleeDef(southParkMelee).episodeRef}
                              </span>
                            </div>
                            <div className="relative">
                              <select
                                aria-label="South Park Episode Melee Weapon"
                                value={southParkMelee}
                                onChange={(e) => handleSelectSouthParkMelee(e.target.value as SouthParkMeleeId)}
                                className="w-full h-10 pl-3 pr-8 rounded-lg bg-slate-950 border border-slate-700 hover:border-amber-400/70 text-xs font-semibold text-white appearance-none cursor-pointer transition-colors"
                              >
                                {SOUTH_PARK_MELEE_WEAPONS.map((w) => {
                                  const isBoysSignature =
                                    SOUTH_PARK_BOY_SIGNATURE_LOADOUTS[southParkBoy].melee === w.id;
                                  return (
                                    <option key={w.id} value={w.id} className="bg-slate-950 text-slate-100">
                                      {w.name}
                                      {isBoysSignature ? ` (${SOUTH_PARK_BOYS[southParkBoy].shortName} Signature)` : ''}
                                    </option>
                                  );
                                })}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
                            </div>
                            <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-2 space-y-0.5">
                              {getSouthParkMeleeDef(southParkMelee).comboSummary.map((line) => (
                                <div key={line} className="truncate">
                                  {line}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-xs font-semibold text-amber-200">
                                South Park Ranged (F / KP4 / RB)
                              </span>
                              <span className="text-[11px] text-slate-400 truncate">
                                {getSouthParkRangedDef(southParkRanged).episodeRef}
                              </span>
                            </div>
                            <div className="relative">
                              <select
                                aria-label="South Park Ranged Weapon"
                                value={southParkRanged}
                                onChange={(e) => handleSelectSouthParkRanged(e.target.value as SouthParkRangedId)}
                                className="w-full h-10 pl-3 pr-8 rounded-lg bg-slate-950 border border-slate-700 hover:border-sky-400/70 text-xs font-semibold text-white appearance-none cursor-pointer transition-colors"
                              >
                                {SOUTH_PARK_RANGED_WEAPONS.map((w) => {
                                  const isBoysSignature =
                                    SOUTH_PARK_BOY_SIGNATURE_LOADOUTS[southParkBoy].ranged === w.id;
                                  return (
                                    <option key={w.id} value={w.id} className="bg-slate-950 text-slate-100">
                                      {w.name}
                                      {isBoysSignature ? ` (${SOUTH_PARK_BOYS[southParkBoy].shortName} Signature)` : ''}
                                    </option>
                                  );
                                })}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                              {getSouthParkRangedDef(southParkRanged).tagline}
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-200">
                                Melee Weapon ({MELEE_WEAPONS.length} Styles)
                              </span>
                              <span className="text-[11px] text-sky-300 truncate">
                                {getMeleeWeaponDef(playerMeleeWeapons[0]).shortLabel}
                              </span>
                            </div>
                            <div className="relative">
                              <select
                                aria-label="Select Melee Weapon"
                                value={playerMeleeWeapons[0]}
                                onChange={(e) =>
                                  handleSelectPlayerMelee(0, e.target.value as MeleeWeaponId)
                                }
                                className="w-full h-10 pl-3 pr-8 rounded-lg bg-slate-950 border border-slate-700 hover:border-sky-400/70 text-xs font-semibold text-white appearance-none cursor-pointer transition-colors"
                              >
                                {MELEE_WEAPONS.map((w) => (
                                  <option key={w.id} value={w.id} className="bg-slate-950 text-slate-100">
                                    {w.name} — {w.tagline}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
                            </div>
                            <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-2 space-y-0.5">
                              {getMeleeWeaponDef(playerMeleeWeapons[0]).comboSummary.map((line) => (
                                <div key={line} className="truncate">
                                  {line}
                                </div>
                              ))}
                            </div>
                          </div>

                          {menuTab === 'dark_souls' ? (
                            <div className="border-t border-slate-800/80 pt-4">
                              <div className="rounded-xl bg-rose-950/35 border border-rose-500/40 px-4 py-3 flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-rose-200 flex items-center gap-1.5">
                                  <Shield className="w-4 h-4 text-rose-400 shrink-0" />
                                  <span>Ranged Firearms Disabled in Dark Souls Mode</span>
                                </span>
                                <span className="text-[11px] text-rose-300/90 whitespace-nowrap shrink-0">
                                  Melee · Parry · Riposte
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-xs font-semibold text-slate-200">
                                  Ranged Weapon ({RANGED_WEAPONS.length} Firearms · F / KP4 / RB)
                                </span>
                                <span className="text-[11px] text-amber-300 truncate">
                                  {getRangedWeaponDef(playerRangedWeapons[0]).shortLabel}
                                </span>
                              </div>
                              <div className="relative">
                                <select
                                  aria-label="Select Ranged Weapon"
                                  value={playerRangedWeapons[0]}
                                  onChange={(e) =>
                                    handleSelectPlayerRanged(0, e.target.value as RangedWeaponId)
                                  }
                                  className="w-full h-10 pl-3 pr-8 rounded-lg bg-slate-950 border border-slate-700 hover:border-amber-400/70 text-xs font-semibold text-white appearance-none cursor-pointer transition-colors"
                                >
                                  {RANGED_WEAPONS.map((w) => (
                                    <option key={w.id} value={w.id} className="bg-slate-950 text-slate-100">
                                      {w.name} — {w.tagline}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">
                                {getRangedWeaponDef(playerRangedWeapons[0]).tagline}
                              </p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                }

                if (sectionId === 'rules') {
                  return (
                    <div className="space-y-5">
                      {/* Mode Overview + Best Records */}
                      <div className="border-b border-slate-800/80 pb-4 space-y-2">
                        <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
                          {menuTab === 'dark_souls' && <Flame className="w-5 h-5 text-rose-400 shrink-0" />}
                          <span>
                            {menuTab === 'survival' && 'Survival Mode'}
                            {menuTab === 'story' && 'Story Endless Stages'}
                            {menuTab === 'roguelike' && 'Roguelike Ascent'}
                            {menuTab === 'dark_souls' && 'Dark Souls Gauntlet (10 Bosses)'}
                            {menuTab === 'south_park' && 'South Park Mode'}
                            {menuTab === 'mega_sonic' && 'Mega & Sonic Boss Rush'}
                            {menuTab === 'vectormon' && 'Vectormon · Full-Color Handheld RPG'}
                            {activeMenuUniverse && activeMenuUniverse.menuStyle.titleText}
                            {menuTab === 'coop' && `Local ${localPlayerCount}-Player Co-Op`}
                            {menuTab === 'pvp' &&
                              (localPlayerCount === 2
                                ? 'Local 1v1 PvP'
                                : `Local ${localPlayerCount}P Free-For-All`)}
                          </span>
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {menuTab === 'survival' &&
                            'Endless escalating waves in the Vector Colosseum. Collect stat cores and battle creator stage bosses every 5th wave.'}
                          {menuTab === 'story' &&
                            'Battle larger escalating waves across themed arenas with floor hazards and creator-inspired stage bosses every 3rd stage.'}
                          {menuTab === 'roguelike' &&
                            'Gather XP orbs to level up and draft Tomes, Relics, Techniques, and Cursed Perks. Unlock 10 glowing Vector Transformations as your power surges.'}
                          {menuTab === 'dark_souls' &&
                            'A brutal stick-fighter Souls gauntlet across 30 Diablo-style gothic floors organized into 10 Abyssal Chapters. Each chapter pits you against realm minions, a mini-boss (Floors 2, 5, 8...), and an iconic Abyssal Boss (Floors 3, 6, 9...30) leading to Lord Malakor.'}
                          {menuTab === 'south_park' &&
                            'Play as Stan, Kyle, Cartman, or Kenny in construction-paper style across 10 Colorado, Purgatory Plane & 200-Compound stages. Battle 58 named townsfolk & students, 24 Celebrity Mini-Bosses every stage, plus 42 Bosses (Townsfolk, Faculty, Monsters & Celebrities) every 2 stages!'}
                          {menuTab === 'mega_sonic' &&
                            `Side-scrolling platformer & boss-rush speedrun across all ${BOSS_CATALOG.length} themed Boss Stages! Choose Mega Striker (upgrading Arm Buster) or Sonic Dasher (bounce-stomp Power Spin-Shoes), hold Jump to hover/fly, defeat bouncing Slimes for drops, awaken 10 DBZ Ascension forms, and chase S+ stage splits.`}
                          {menuTab === 'vectormon' &&
                            `Classic Red/Blue-style RPG inside a full-color virtual handheld! Wake up in your bedroom, greet Mom downstairs, visit Prof. Mon’s Lab for your Blaze/Volt/Frost boss starter, battle Rival Kai, heal & shop at Vectormon-Centers, catch all ${BOSS_CATALOG.length} wild boss Vectormon across 9 routes, and conquer 10 themed Gyms for Badges!`}
                          {activeMenuUniverse && activeMenuUniverse.menuStyle.description}
                          {menuTab === 'coop' &&
                            'Fight side-by-side locally using keyboard splits and XInput controllers with shared zoom, individual drafts, and ally revives.'}
                          {menuTab === 'pvp' &&
                            (localPlayerCount === 2
                              ? 'Head-to-head local duel with keyboard or XInput gamepads. Land launchers, slams, and parries to win.'
                              : `Free-for-all local arena brawl for ${localPlayerCount} players. Last standing fighter wins each round.`)}
                        </p>

                        {(menuTab === 'survival' ||
                          menuTab === 'story' ||
                          menuTab === 'roguelike' ||
                          menuTab === 'dark_souls' ||
                          menuTab === 'south_park' ||
                          menuTab === 'mega_sonic' ||
                          isThemedUniverseMode(menuTab)) && (
                          <div className="pt-1 text-xs text-slate-400 font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            {menuTab === 'survival' && (
                              <>
                                <span>Best Wave: {records.survivalBestWave}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Time: {formatTime(records.survivalBestTime)}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Kills: {records.survivalBestKills}</span>
                              </>
                            )}
                            {menuTab === 'story' && (
                              <>
                                <span>Highest Stage: {records.storyBestStage}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Kills: {records.storyBestKills}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Score: {records.storyBestScore.toLocaleString()}</span>
                              </>
                            )}
                            {menuTab === 'roguelike' && (
                              <>
                                <span>Best Stage: {records.roguelikeBestStage}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Level: {records.roguelikeBestLevel}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Score: {records.roguelikeBestScore.toLocaleString()}</span>
                              </>
                            )}
                            {menuTab === 'dark_souls' && (
                              <>
                                <span>Best Floor: {records.darkSoulsBestFloor} / 30</span>
                                <span aria-hidden="true">·</span>
                                <span>Clears: {records.darkSoulsClears}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Score: {records.darkSoulsBestScore.toLocaleString()}</span>
                              </>
                            )}
                            {menuTab === 'south_park' && (
                              <>
                                <span>Best Episode: {records.southParkBestStage}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Kills: {records.southParkBestKills}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Score: {records.southParkBestScore.toLocaleString()}</span>
                              </>
                            )}
                            {menuTab === 'mega_sonic' && (
                              <>
                                <span>Best Act: {records.megaSonicBestStage ?? 0} / {BOSS_CATALOG.length}</span>
                                <span aria-hidden="true">·</span>
                                <span>Highest Level: Lv.{records.megaSonicBestLevel ?? 0}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Score: {(records.megaSonicBestScore ?? 0).toLocaleString()}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  Fastest Split:{' '}
                                  {(records.megaSonicFastestClearSec ?? 0) > 0
                                    ? formatSpeedrunTime(records.megaSonicFastestClearSec ?? 0)
                                    : '--'}
                                </span>
                              </>
                            )}
                            {activeMenuUniverse && (
                              <>
                                <span>Best Stage: {records.themedBestStages?.[activeMenuUniverse.id] ?? 0}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Kills: {records.themedBestKills?.[activeMenuUniverse.id] ?? 0}</span>
                                <span aria-hidden="true">·</span>
                                <span>Best Score: {(records.themedBestScores?.[activeMenuUniverse.id] ?? 0).toLocaleString()}</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Ranged Ammo System Toggle (All Stickfighter arena modes except Dark Souls & PvP) */}
                      {showAmmoToggle && (
                        <CustomizeToggleRow
                          title="Ranged Ammo System"
                          description="All ranged weapons consume 20 ammo/sec equally while firing. Start scarce (40/100); minions, mini-bosses & bosses drop ammo crates."
                          valueLabel={ammoSystemEnabled ? 'On · Scarce' : 'Off · Unlimited'}
                          active={ammoSystemEnabled}
                          accentTone="amber"
                          icon={<Crosshair className="h-5 w-5" />}
                          onClick={handleToggleAmmoSystem}
                        />
                      )}

                      {menuTab !== 'pvp' && (
                        <div className="space-y-2 border-b border-slate-800/80 pb-5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              Difficulty Tier
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {getDifficultyConfig(difficulty).tagline}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {DIFFICULTY_CONFIGS.map((cfg) => {
                              const selected = difficulty === cfg.id;
                              return (
                                <button
                                  key={cfg.id}
                                  type="button"
                                  onClick={() => handleSelectDifficulty(cfg.id)}
                                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                    selected
                                      ? 'bg-slate-800 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                  style={{
                                    borderColor: selected ? cfg.accentHex : undefined,
                                    color: selected ? cfg.accentHex : undefined,
                                  }}
                                >
                                  {cfg.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Every 5 &amp; 8 stages alternating: enemies gain +5% HP &amp; +7% DMG (no speed bump).
                          </p>
                        </div>
                      )}

                      {(menuTab === 'coop' || menuTab === 'pvp') && (
                        <div className="space-y-2 border-b border-slate-800/80 pb-5">
                          <span className="text-xs font-semibold text-slate-200 block">
                            Local Players (2P Keyboard + XInput Gamepads for 3–4P)
                          </span>
                          <div className="grid grid-cols-3 gap-2">
                            {([2, 3, 4] as const).map((cnt) => (
                              <button
                                key={cnt}
                                type="button"
                                onClick={() => setLocalPlayerCount(cnt)}
                                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                  localPlayerCount === cnt
                                    ? 'bg-slate-800 border-sky-500/70 text-white'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {cnt} Players
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {menuTab === 'coop' && (
                        <div className="space-y-2 border-b border-slate-800/80 pb-5">
                          <span className="text-xs font-semibold text-slate-200 block">
                            Co-Op Format
                          </span>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setCoopSubMode('coop_roguelike')}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                coopSubMode === 'coop_roguelike'
                                  ? 'bg-slate-800 border-sky-500/70 text-white'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Roguelike
                            </button>
                            <button
                              type="button"
                              onClick={() => setCoopSubMode('coop_survival')}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                coopSubMode === 'coop_survival'
                                  ? 'bg-slate-800 border-sky-500/70 text-white'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Survival
                            </button>
                            <button
                              type="button"
                              onClick={() => setCoopSubMode('coop_story')}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                coopSubMode === 'coop_story'
                                  ? 'bg-slate-800 border-sky-500/70 text-white'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Story
                            </button>
                          </div>
                        </div>
                      )}

                      {menuTab === 'pvp' && (
                        <div className="space-y-4 border-b border-slate-800/80 pb-5">
                          <div className="space-y-2">
                            <span className="text-xs font-semibold text-slate-200 block">
                              Match Length
                            </span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setPvpRoundsToWin(2)}
                                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                  pvpRoundsToWin === 2
                                    ? 'bg-slate-800 border-sky-500/70 text-white'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                First to 2
                              </button>
                              <button
                                type="button"
                                onClick={() => setPvpRoundsToWin(3)}
                                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                  pvpRoundsToWin === 3
                                    ? 'bg-slate-800 border-sky-500/70 text-white'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                First to 3
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <span className="text-xs font-semibold text-slate-200 block">
                              Arena Theme
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {STAGE_THEMES.map((theme, idx) => (
                                <button
                                  key={theme.name}
                                  type="button"
                                  onClick={() => setPvpThemeIndex(idx)}
                                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                    pvpThemeIndex === idx
                                      ? 'bg-slate-800 border-white/60 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {theme.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {menuTab === 'mega_sonic' && (records.megaSonicBestStage ?? 1) > 1 && (
                        <div className="space-y-2 border-b border-slate-800/80 pb-5">
                          <div className="flex items-baseline justify-between gap-2">
                            <label
                              htmlFor="mega-sonic-start-stage"
                              className="text-xs font-semibold text-slate-200"
                            >
                              Starting Boss Stage
                            </label>
                            <span className="text-[11px] text-sky-300 font-mono-num whitespace-nowrap">
                              Unlocked Acts 1–{Math.min(BOSS_CATALOG.length, records.megaSonicBestStage ?? 1)}
                            </span>
                          </div>
                          <select
                            id="mega-sonic-start-stage"
                            value={megaSonicStartStage}
                            onChange={(e) => setMegaSonicStartStage(Number(e.target.value))}
                            className="w-full h-10 px-3 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
                          >
                            {buildMegaSonicStages()
                              .slice(0, Math.min(BOSS_CATALOG.length, records.megaSonicBestStage ?? 1))
                              .map((st) => (
                                <option key={st.stageNumber} value={st.stageNumber}>
                                  Act {st.stageNumber} · {st.boss.name}
                                </option>
                              ))}
                          </select>
                        </div>
                      )}

                      {menuTab === 'dark_souls' && (
                        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              Dark Souls Custom Controls
                            </span>
                            <span className="text-[11px] text-amber-300 whitespace-nowrap">
                              Dash = Jump Back
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-[11px] text-slate-400 block mb-1.5">
                                Gamepad / Attack Scheme
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDarkSoulsControls({
                                      ...darkSoulsControls,
                                      scheme: 'souls_shoulder',
                                    })
                                  }
                                  className={`py-2 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                    darkSoulsControls.scheme === 'souls_shoulder'
                                      ? 'bg-slate-800 border-rose-400/70 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Souls RB/RT
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDarkSoulsControls({
                                      ...darkSoulsControls,
                                      scheme: 'classic_backstep',
                                    })
                                  }
                                  className={`py-2 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                    darkSoulsControls.scheme === 'classic_backstep'
                                      ? 'bg-slate-800 border-rose-400/70 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Classic X/Y
                                </button>
                              </div>
                            </div>

                            <div>
                              <span className="text-[11px] text-slate-400 block mb-1.5">
                                Evade Input (Shift / B)
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDarkSoulsControls({
                                      ...darkSoulsControls,
                                      dodgeStyle: 'jump_back_only',
                                    })
                                  }
                                  className={`py-2 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                    darkSoulsControls.dodgeStyle === 'jump_back_only'
                                      ? 'bg-slate-800 border-rose-400/70 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Jump Back Only
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDarkSoulsControls({
                                      ...darkSoulsControls,
                                      dodgeStyle: 'backstep_and_roll',
                                    })
                                  }
                                  className={`py-2 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                    darkSoulsControls.dodgeStyle === 'backstep_and_roll'
                                      ? 'bg-slate-800 border-rose-400/70 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Backstep + Roll
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-400">Estus Key:</span>
                              {(
                                [
                                  { id: 'KeyQ', label: 'Q' },
                                  { id: 'KeyR', label: 'R' },
                                  { id: 'KeyU', label: 'U' },
                                ] as const
                              ).map((k) => (
                                <button
                                  key={k.id}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDarkSoulsControls({
                                      ...darkSoulsControls,
                                      flaskKey: k.id,
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded-lg border font-mono-num font-bold cursor-pointer ${
                                    darkSoulsControls.flaskKey === k.id
                                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {k.label}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateDarkSoulsControls({
                                  ...darkSoulsControls,
                                  autoFaceEnemy: !darkSoulsControls.autoFaceEnemy,
                                })
                              }
                              className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer whitespace-nowrap ${
                                darkSoulsControls.autoFaceEnemy
                                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Auto-Face Lock: {darkSoulsControls.autoFaceEnemy ? 'ON' : 'OFF'}
                            </button>
                          </div>
                        </div>
                      )}

                      {(menuTab === 'survival' || menuTab === 'story' || menuTab === 'roguelike' || menuTab === 'coop') && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-200">Ascension Mutators</span>
                            <span className="font-mono-num text-amber-300">
                              {activeMutators.length > 0
                                ? `+${computeMutatorScoreBonusPct(activeMutators)}% Score`
                                : 'Optional Heat'}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {MUTATOR_DEFS.map((m) => {
                              const on = activeMutators.includes(m.id);
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => toggleMutator(m.id)}
                                  title={`${m.shortDesc} (+${m.scoreBonusPct}% score)`}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                                    on
                                      ? 'text-white'
                                      : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-slate-200'
                                  }`}
                                  style={
                                    on
                                      ? {
                                          backgroundColor: `${m.accentHex}28`,
                                          borderColor: m.accentHex,
                                          color: '#f8fafc',
                                        }
                                      : undefined
                                  }
                                >
                                  {m.label} +{m.scoreBonusPct}%
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                // sectionId === 'controls'
                if (menuTab === 'coop' || menuTab === 'pvp') {
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80 text-xs">
                        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                          <Gamepad2 className="w-4 h-4 text-sky-400" />
                          <span>
                            XInput Gamepads Active:{' '}
                            <strong className="font-mono-num text-white">
                              {connectedPads.length}
                            </strong>
                          </span>
                        </span>
                        <span className="text-slate-400">
                          Press any controller button to wake it, or click Detect
                        </span>
                      </div>

                      <div className="space-y-3">
                        {Array.from({ length: localPlayerCount }).map((_, idx) => {
                          const colorId = playerColors[idx];
                          const colorObj =
                            FIGHTER_COLORS.find((c) => c.id === colorId) ?? FIGHTER_COLORS[0];
                          return (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl bg-slate-900/55 border border-slate-800/90"
                            >
                              <ControllerSlotSelector
                                slotIndex={idx}
                                value={playerInputs[idx]}
                                colorHex={colorObj.hex}
                                colorName={colorObj.name}
                                connectedPads={connectedPads}
                                detectingSlot={detectingSlot}
                                onStartDetect={setDetectingSlot}
                                onCancelDetect={() => setDetectingSlot(null)}
                                onChange={(src) => handleSelectPlayerInput(idx, src)}
                                showKeyboardOptions={true}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80 text-xs">
                      <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                        <Gamepad2 className="w-4 h-4 text-sky-400" />
                        <span>
                          XInput Gamepads Active:{' '}
                          <strong className="font-mono-num text-white">
                            {connectedPads.length}
                          </strong>
                        </span>
                      </span>
                      <span className="text-slate-400">
                        Press any controller button to wake it, or click Detect
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/55 border border-slate-800/90">
                      <ControllerSlotSelector
                        slotIndex={0}
                        value={playerInputs[0]}
                        colorHex={
                          menuTab === 'mega_sonic'
                            ? MEGA_SONIC_HEROES[megaSonicHero].primaryColor
                            : selectedBossEntry
                              ? selectedBossEntry.accentHex
                              : selectedThemedHero
                                ? selectedThemedHero.accentHex
                                : menuTab === 'south_park'
                                  ? SOUTH_PARK_BOYS[southParkBoy].accentHex
                                  : (FIGHTER_COLORS.find((c) => c.id === p1Color)?.hex ?? '#38bdf8')
                        }
                        colorName={
                          menuTab === 'mega_sonic'
                            ? MEGA_SONIC_HEROES[megaSonicHero].name
                            : selectedBossEntry
                              ? selectedBossEntry.name
                              : selectedThemedHero
                                ? selectedThemedHero.name
                                : menuTab === 'south_park'
                                  ? SOUTH_PARK_BOYS[southParkBoy].name
                                  : (FIGHTER_COLORS.find((c) => c.id === p1Color)?.name ?? 'Neon Blue')
                        }
                        connectedPads={connectedPads}
                        detectingSlot={detectingSlot}
                        onStartDetect={setDetectingSlot}
                        onCancelDetect={() => setDetectingSlot(null)}
                        onChange={(src) => handleSelectPlayerInput(0, src)}
                        showKeyboardOptions={true}
                        allowAuto={true}
                      />
                    </div>
                  </div>
                );
              };

              return (
                <CustomizeModal
                  open={true}
                  modeKey={menuTab}
                  mode={focusedMode}
                  title={`Customize · ${focusedMode.title}`}
                  subtitle={focusedMode.meta}
                  accentHex={customizeAccentHex}
                  isSouthParkActive={menuTab === 'south_park'}
                  sections={customizeSections}
                  panelStyle={customizePanelStyle}
                  primaryCtaLabel={menuTab === 'online' ? undefined : launchLabel}
                  primaryCtaSecondaryStyle={menuTab === 'dark_souls'}
                  onPrimaryCta={() => {
                    setCustomizeDrawerOpen(false);
                    if (menuTab === 'mega_sonic') {
                      setMegaSonicActive(true);
                      triggerModeIntro('mega_sonic');
                    } else if (menuTab === 'vectormon') {
                      setVectormonActive(true);
                      triggerModeIntro('vectormon');
                    } else {
                      triggerModeIntro(focusedMode.id, {
                        onBeginExit: () => handleStartSelectedMode(),
                      });
                    }
                  }}
                  onUiSound={playMenuUiSound}
                  nowPlayingTitle={hud.musicTrackTitle ?? 'Arcade · Game Music 001'}
                  muted={records.muted}
                  musicShuffle={musicShuffle}
                  isBankLocked={musicBankLocked}
                  lockedMusicLabel={lockedMusicLabel}
                  isReducedFlashing={isReducedFlashing}
                  getAudioTelemetry={getMenuAudioTelemetry}
                  onStepTrack={handleStepMenuTrack}
                  onToggleShuffle={handleToggleMusicShuffle}
                  onOpenJukebox={() => {
                    setJukeboxInitialTab('soundtracks');
                    setMusicJukeboxOpen(true);
                  }}
                  onClose={() => setCustomizeDrawerOpen(false)}
                  renderSection={renderCustomizeSection}
                />
              );
            })()}
          </>
        );
      })()}

      {/* Roguelike Level-Up Draft Modal (or Waiting for Online Partner) */}
      {gameState === 'DRAFT_PICK' && !hud.draftPrompt && hud.draftWaitingSlot && (() => {
        const isSp = menuTab === 'south_park';
        const modeAccent = isSp ? '#e2e8f0' : (getModeCatalogEntry(menuTab)?.accentHex ?? '#a78bfa');
        return (
          <div
            className={`fixed inset-0 z-30 flex items-center justify-center p-6 ${
              isSp ? 'bg-[#0b0f17]/82' : 'bg-[#050812]/68 backdrop-blur-sm'
            }`}
          >
            <div
              style={
                isSp
                  ? { backgroundColor: '#171f2b', borderColor: '#0f172a', boxShadow: '4px 4px 0 rgba(15,23,42,0.5)' }
                  : {
                      '--sv-hero-accent': modeAccent,
                      '--sv-hero-accent-2': deriveSecondaryAccent(modeAccent),
                      '--sv-hero-base': deriveAmbientBaseColor(modeAccent),
                      borderColor: `${modeAccent}55`,
                      boxShadow: `0 26px 64px -20px rgba(0,0,0,0.92), 0 0 42px -22px ${modeAccent}66`,
                    } as React.CSSProperties
              }
              className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-md overflow-hidden border rounded-2xl text-center ${
                isSp ? 'bg-[#171f2b]' : 'sv-gallery-wash'
              }`}
            >
              {!isSp && (
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${modeAccent} 50%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}
              <div className="p-6">
                <p
                  className="text-[11px] font-mono-num font-bold tracking-[0.2em] uppercase"
                  style={{ color: modeAccent }}
                >
                  Level {hud.level} Upgrade
                </p>
                <h2 className="font-display text-3xl font-extrabold text-white mt-1">
                  Player {hud.draftWaitingSlot} Selecting Upgrade
                </h2>
                <p className="mt-2 text-xs text-slate-300">
                  Combat resumes once your partner picks a Tome, Relic, or Technique.
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {gameState === 'DRAFT_PICK' && hud.draftPrompt && (() => {
        const isSp = menuTab === 'south_park';
        const modeAccent = isSp ? '#e2e8f0' : (getModeCatalogEntry(menuTab)?.accentHex ?? '#a78bfa');
        const focusedOpt = hud.draftPrompt.options[draftCursor] ?? hud.draftPrompt.options[0];
        const focusedSynergy = focusedOpt
          ? findCandidateSynergy(
              hud.draftPrompt.ownedPerks ?? {},
              focusedOpt.perk.id,
              hud.draftPrompt.evolvedSynergies ?? [],
            )
          : null;
        const draftAccent = isSp
          ? '#e2e8f0'
          : focusedSynergy
            ? '#facc15'
            : focusedOpt
              ? RARITY_COLORS[focusedOpt.rarity]
              : modeAccent;
        return (
          <div
            className={`fixed inset-0 z-30 flex items-center justify-center p-4 md:p-6 ${
              isSp ? 'bg-[#0b0f17]/82' : 'bg-[#050812]/72 backdrop-blur-sm'
            }`}
          >
            <div
              style={
                isSp
                  ? { backgroundColor: '#171f2b', borderColor: '#0f172a', boxShadow: '4px 4px 0 rgba(15,23,42,0.5)' }
                  : {
                      '--sv-hero-accent': modeAccent,
                      '--sv-hero-accent-2': draftAccent,
                      '--sv-hero-base': deriveAmbientBaseColor(modeAccent),
                      borderColor: `${draftAccent}58`,
                      boxShadow: `0 26px 64px -20px rgba(0,0,0,0.92), 0 0 44px -22px ${modeAccent}66`,
                    } as React.CSSProperties
              }
              className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-3xl overflow-hidden border rounded-2xl transition-[border-color,box-shadow] duration-300 ${
                isSp ? 'bg-[#171f2b]' : 'sv-gallery-wash'
              }`}
            >
              {!isSp && (
                <div
                  className="h-0.5 w-full transition-colors duration-300"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${draftAccent} 50%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}
              <div className="p-5 sm:p-6 md:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800/80 pb-4">
                  <div>
                    <p
                      className="text-[11px] font-mono-num font-bold tracking-[0.18em] uppercase"
                      style={{ color: isSp ? '#fb923c' : hud.draftPrompt.playerColorHex }}
                    >
                      Player {hud.draftPrompt.playerSlot} ({hud.draftPrompt.playerColorName}) · Level {hud.draftPrompt.level}
                    </p>
                    <h2 className="font-display text-3xl font-extrabold tracking-tight text-white mt-0.5">
                      Choose an Upgrade
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-300 font-mono-num px-2.5 py-1 rounded-full border border-slate-700/80 bg-slate-950/60">
                    1–3 · ←/→ + A
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {hud.draftPrompt.options.map((opt, idx) => {
                    const rarityCol = RARITY_COLORS[opt.rarity];
                    const isFocused = draftCursor === idx;
                    const readySynergy = findCandidateSynergy(
                      hud.draftPrompt?.ownedPerks ?? {},
                      opt.perk.id,
                      hud.draftPrompt?.evolvedSynergies ?? [],
                    );
                    const cardAccent = readySynergy ? '#facc15' : rarityCol;
                    return (
                      <button
                        key={opt.perk.id}
                        type="button"
                        data-gamepad-focus={isFocused ? 'true' : undefined}
                        onMouseEnter={() => setDraftCursor(idx as 0 | 1 | 2)}
                        onClick={() => engineRef.current?.selectDraftChoice(idx)}
                        className="sv-surface-card sv-btn-bevel text-left border rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-[transform,border-color,box-shadow,background-color] duration-200 hover:-translate-y-1"
                        style={{
                          borderColor: isFocused ? cardAccent : `${cardAccent}66`,
                          backgroundColor: isFocused
                            ? 'rgba(13, 18, 30, 0.92)'
                            : 'rgba(9, 13, 24, 0.82)',
                          backgroundImage: `linear-gradient(155deg, ${cardAccent}${isFocused ? '28' : '16'} 0%, rgba(9, 13, 24, 0.9) 62%)`,
                          boxShadow: readySynergy
                            ? '0 0 24px rgba(250, 204, 21, 0.24)'
                            : undefined,
                        }}
                      >
                        <div>
                          {readySynergy && (
                            <div className="mb-2 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
                              Synergy Ready: {readySynergy.name} ({readySynergy.bonusLabel})
                            </div>
                          )}
                          <div className="flex items-center justify-between text-[10px] font-mono-num font-bold uppercase tracking-wider mb-2.5">
                            <span className="inline-flex items-center gap-1.5" style={{ color: rarityCol }}>
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: rarityCol }}
                                aria-hidden="true"
                              />
                              {opt.rarity}
                            </span>
                            <span className="text-slate-400">
                              {opt.perk.category} · Lv.{opt.nextLevel}
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-bold text-white leading-tight">
                            {opt.perk.name}
                          </h3>
                          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                            {opt.formattedDescription}
                          </p>
                        </div>
                        <div className="mt-4 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono-num">
                          <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 px-1.5 text-[10px] font-bold text-slate-200">
                            {idx + 1}
                          </span>
                          <span className="font-bold" style={{ color: cardAccent }}>
                            Equip
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-slate-800/75 pt-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      ←/→
                    </span>
                    <span>Browse</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      A
                    </span>
                    <span>Equip</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      1–3
                    </span>
                    <span>Quick Pick</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Stage Clear Banner */}
      {gameState === 'STAGE_CLEAR' && !hud.activeReward && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="sv-surface-glass sv-panel-enter bg-[#0e1118]/92 border border-emerald-500/55 rounded-2xl px-8 py-5 text-center">
            <p className="text-xs font-semibold tracking-wider text-emerald-400">
              {isDarkSoulsHud
                ? `Abyss Floor ${hud.waveOrStage} / ${hud.darkSoulsMaxFloors ?? 30} Complete`
                : isSouthParkHud
                  ? `Episode ${hud.waveOrStage} Complete`
                  : `Stage ${hud.waveOrStage} Complete`}
            </p>
            <h2 className="font-display text-4xl font-extrabold text-white mt-0.5">
              {hud.stageTitle} Cleared
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {isDarkSoulsHud
                ? `Descending to Floor ${hud.waveOrStage + 1} · Stamina & Vitality Steadied`
                : isSouthParkHud
                  ? `Next Up: Episode ${hud.waveOrStage + 1} · +20% Vitality Restored`
                  : `Advancing to Stage ${hud.waveOrStage + 1} · +20% Vitality Restored`}
            </p>
          </div>
        </div>
      )}

      {/* PvP Round Over Banner */}
      {gameState === 'ROUND_OVER' && hud.roundWinnerSlot && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="sv-surface-glass sv-panel-enter bg-[#0e1118]/92 border border-slate-700/85 rounded-2xl px-8 py-5 text-center">
            <p className="text-xs font-semibold tracking-wider text-slate-400">
              Round {hud.pvpRound} Knockout
            </p>
            <h2
              className="font-display text-4xl font-extrabold mt-0.5"
              style={{ color: hud.players[hud.roundWinnerSlot - 1]?.colorHex ?? '#ffffff' }}
            >
              Player {hud.roundWinnerSlot} Wins Round
            </h2>
            <p className="text-xs text-slate-300 mt-1 font-mono-num">
              {hud.players.map((pl) => `P${pl.slot}: ${pl.pvpWins}`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {gameState === 'PAUSED' && (
        <div
          data-sv-menu-overlay="true"
          className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-black/65 backdrop-blur-sm"
        >
          <div className="sv-surface-glass sv-panel-enter w-full max-w-sm bg-[#0e1118]/95 border border-slate-700/80 rounded-2xl p-6 text-center">
            <h2 className="font-display text-3xl font-bold text-white">
              {isOnlineSession ? 'Online Match Menu' : 'Game Paused'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {isPvpHud
                ? `${isOnlineSession ? 'Online' : 'Local'} PvP · Round ${hud.pvpRound}`
                : isDarkSoulsHud
                  ? `Dark Souls · Floor ${hud.waveOrStage}/${hud.darkSoulsMaxFloors ?? 30} (${difficultyLabel})`
                  : isSouthParkHud
                    ? `South Park · Episode ${hud.waveOrStage} (${difficultyLabel})`
                    : activeHudUniverse
                      ? `${activeHudUniverse.shortLabel} · Stage ${hud.waveOrStage} (${difficultyLabel})`
                      : isRoguelikeHud
                        ? `Roguelike · Stage ${hud.waveOrStage} (Lv.${hud.level})`
                        : hud.mode === 'survival' || hud.mode === 'coop_survival'
                          ? `Survival · Wave ${hud.waveOrStage}`
                          : `Story · Stage ${hud.waveOrStage}`}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="sv-btn-bevel w-full py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                {isOnlineSession ? 'Resume View' : 'Resume Fight'}
              </button>
              <button
                type="button"
                onClick={() => setDisplayModalOpen(true)}
                className="sv-btn-bevel w-full py-2 px-4 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400/70 text-slate-200 font-medium text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>
                  Display: {getResolutionOption(displaySettings.resolution).shortLabel} ·{' '}
                  {displaySettings.borderless ? 'Borderless' : 'Framed'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setControlsModalTab('p1');
                  setControlsModalOpen(true);
                }}
                className="sv-btn-bevel w-full py-2 px-4 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400/70 text-slate-200 font-medium text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>
                  Controls &amp; F-Keys
                  {customKeybindCount > 0 ? ` (${customKeybindCount} Custom)` : ''}
                </span>
              </button>
              {!isSouthParkHud && (
                <button
                  type="button"
                  disabled={isReducedFlashing}
                  onClick={handleToggleMmtm}
                  className="w-full py-2 px-4 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-400/70 disabled:opacity-50 disabled:cursor-not-allowed text-slate-200 font-medium text-xs transition-colors cursor-pointer"
                >
                  {isReducedFlashing
                    ? 'MMTM Background: Disabled (Reduced Flashing)'
                    : `MMTM Background: ${mmtmSettings.enabled ? 'ON' : 'OFF'}`}
                </button>
              )}
              {isOnlineSession ? (
                <>
                  {isOnlineHost && (
                    <button
                      type="button"
                      onClick={() => onlineClientRef.current?.returnLobby()}
                      className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
                    >
                      Return Both to Lobby
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLeaveOnlineRoom}
                    className="w-full py-2.5 px-4 rounded-lg bg-transparent border border-slate-700 hover:border-slate-500 text-slate-300 font-medium text-sm transition-colors cursor-pointer"
                  >
                    Leave Room
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
                  >
                    Restart Match
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnTitle}
                    className="w-full py-2.5 px-4 rounded-lg bg-transparent border border-slate-700 hover:border-slate-500 text-slate-300 font-medium text-sm transition-colors cursor-pointer"
                  >
                    Main Menu
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Match Summary Modal */}
      {gameState === 'GAME_OVER' && summary && (
        <div
          data-sv-menu-overlay="true"
          className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm"
        >
          <div className="sv-surface-glass sv-panel-enter w-full max-w-lg bg-[#0e1118]/95 border border-slate-700/80 rounded-2xl p-6 md:p-8">
            {summary.mode === 'pvp' && summary.pvpWinnerSlot ? (
              <>
                <div className="border-b border-slate-800 pb-4">
                  <p className="text-xs font-medium text-slate-400">
                    Local {summary.playerCount && summary.playerCount > 2 ? `${summary.playerCount}P Free-For-All` : 'PvP'} · {summary.stageTitle}
                  </p>
                  <h2
                    className="font-display text-4xl font-extrabold mt-0.5"
                    style={{
                      color: hud.players[summary.pvpWinnerSlot - 1]?.colorHex ?? '#38bdf8',
                    }}
                  >
                    Player {summary.pvpWinnerSlot} Wins Match
                  </h2>
                </div>

                {summary.pvpStandings && summary.pvpStandings.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-5 border-b border-slate-800 font-mono-num">
                    {summary.pvpStandings.map((st) => (
                      <div key={st.slot}>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: st.colorHex }}
                          />
                          <span>P{st.slot} ({st.colorName})</span>
                        </div>
                        <div className="text-2xl font-bold text-white mt-0.5">
                          {st.wins} {st.wins === 1 ? 'Win' : 'Wins'}
                        </div>
                      </div>
                    ))}
                    <div>
                      <div className="text-xs text-slate-400">Match Time</div>
                      <div className="text-2xl font-bold text-sky-400 mt-0.5">
                        {formatTime(summary.elapsedSeconds)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4 py-5 border-b border-slate-800 font-mono-num">
                    <div>
                      <div className="text-xs text-slate-400">P1 ({summary.p1ColorName})</div>
                      <div className="text-2xl font-bold text-white mt-0.5">
                        {summary.pvpWins?.[0] ?? 0} Wins
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">P2 ({summary.p2ColorName})</div>
                      <div className="text-2xl font-bold text-white mt-0.5">
                        {summary.pvpWins?.[1] ?? 0} Wins
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Match Time</div>
                      <div className="text-2xl font-bold text-sky-400 mt-0.5">
                        {formatTime(summary.elapsedSeconds)}
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : summary.mode === 'dark_souls' ? (
              <>
                <div className="border-b border-slate-800 pb-4">
                  <p className="text-xs font-medium text-rose-400">
                    Dark Souls Gauntlet · {getDifficultyConfig(summary.difficulty ?? difficulty).label} · Floor {summary.waveOrStage}/30 ({summary.stageTitle})
                  </p>
                  <h2
                    className={`font-display text-4xl font-extrabold mt-0.5 ${
                      summary.victory ? 'text-amber-300' : 'text-rose-400'
                    }`}
                  >
                    {summary.victory ? 'ABYSS CONQUERED' : 'YOU DIED'}
                  </h2>
                  {summary.victory ? (
                    <div className="mt-3 rounded-lg bg-amber-950/30 border border-amber-500/40 px-3.5 py-2.5 text-xs text-amber-100 leading-relaxed">
                      <strong className="text-amber-300 block mb-0.5">
                        Lord Malakor Vanquished — 30/30 Floors Cleared
                      </strong>
                      The First Abyssal Gauntlet is broken. More Bosses, Deeper Realms &amp; Chapters Coming Soon!
                    </div>
                  ) : (
                    (summary.isNewBestScore || summary.isNewBestProgress) && (
                      <p className="mt-1.5 text-xs font-semibold text-amber-400">
                        New Personal Abyss Record Achieved
                      </p>
                    )
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-800 font-mono-num">
                  <div>
                    <div className="text-xs text-slate-400">Floor Reached</div>
                    <div className="text-xl font-bold text-white mt-0.5">
                      {summary.waveOrStage} / 30
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Souls Claimed</div>
                    <div className="text-xl font-bold text-amber-300 mt-0.5">
                      {(summary.soulsCollected ?? 0).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Final Score</div>
                    <div className="text-xl font-bold text-white mt-0.5">
                      {summary.score.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Time</div>
                    <div className="text-xl font-bold text-sky-400 mt-0.5">
                      {formatTime(summary.elapsedSeconds)}
                    </div>
                  </div>
                </div>

                <div className="py-4 text-xs text-slate-400 font-mono-num flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>End Build:</span>
                  <span className="text-slate-200">{summary.finalMaxHp} Max HP</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">{summary.finalDamage} DMG</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">{summary.flasksUsed ?? 0} Flasks Used</span>
                  {(summary.transformTier ?? 0) > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300">Mode {summary.transformTier}</span>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="border-b border-slate-800 pb-4">
                  <p className="text-xs font-medium text-rose-400">
                    {summary.mode === 'south_park'
                      ? `South Park · Episode ${summary.waveOrStage} (${summary.stageTitle})${
                          summary.southParkBoy
                            ? ` · ${SOUTH_PARK_BOYS[summary.southParkBoy].shortName}`
                            : ''
                        }`
                      : isThemedUniverseMode(summary.mode)
                        ? `${THEMED_UNIVERSES[summary.mode].shortLabel} · Stage ${summary.waveOrStage} (${summary.stageTitle})`
                        : summary.mode === 'roguelike' || summary.mode === 'coop_roguelike'
                          ? `${summary.mode === 'coop_roguelike' ? `${summary.playerCount ?? 2}P Co-Op ` : ''}Roguelike · Stage ${summary.waveOrStage} (Lv.${summary.finalLevel ?? 1})`
                          : summary.mode === 'survival' || summary.mode === 'coop_survival'
                            ? `${summary.mode === 'coop_survival' ? `${summary.playerCount ?? 2}P Co-Op ` : ''}Survival · Wave ${summary.waveOrStage}`
                            : `${summary.mode === 'coop_story' ? `${summary.playerCount ?? 2}P Co-Op ` : ''}Story · Stage ${summary.waveOrStage} (${summary.stageTitle})`}
                    {summary.difficulty ? ` · ${getDifficultyConfig(summary.difficulty).label}` : ''}
                  </p>
                  <h2 className="font-display text-4xl font-extrabold text-white mt-0.5">
                    {summary.mode === 'south_park' && summary.southParkBoy === 'kenny'
                      ? 'OMG! They Killed Kenny!'
                      : summary.mode === 'south_park'
                        ? 'Respect My Authoritah!'
                        : isThemedUniverseMode(summary.mode)
                          ? `${THEMED_UNIVERSES[summary.mode].shortLabel} Run Complete`
                          : 'Fighter Down'}
                  </h2>
                  {(summary.isNewBestScore || summary.isNewBestProgress) && (
                    <p className="mt-1.5 text-xs font-semibold text-amber-400">
                      New Personal Record Achieved
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-800 font-mono-num">
                  <div>
                    <div className="text-xs text-slate-400">Final Score</div>
                    <div className="text-xl font-bold text-white mt-0.5">
                      {summary.score.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Enemies Defeated</div>
                    <div className="text-xl font-bold text-white mt-0.5">{summary.kills}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Max Combo</div>
                    <div className="text-xl font-bold text-amber-400 mt-0.5">{summary.maxCombo}x</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Time Survived</div>
                    <div className="text-xl font-bold text-sky-400 mt-0.5">
                      {formatTime(summary.elapsedSeconds)}
                    </div>
                  </div>
                </div>

                <div className="py-4 text-xs text-slate-400 font-mono-num flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>End Build:</span>
                  <span className="text-slate-200">{summary.finalMaxHp} Max HP</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">{summary.finalDamage} DMG</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">{summary.finalArmorPct}% Armor</span>
                  {summary.mode !== 'south_park' && (summary.transformTier ?? 0) > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300">Mode {summary.transformTier}</span>
                    </>
                  )}
                </div>
              </>
            )}

            {isLocalOnlyMode(summary.mode) ? (
              <div className="mt-2 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">
                  Tracked locally on this device.
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenLeaderboards('survival_time')}
                  className="py-1.5 px-3 rounded-md bg-slate-900 border border-slate-700 hover:border-amber-400/70 text-amber-300 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Records</span>
                </button>
              </div>
            ) : summary.mode !== 'pvp' && (
              <div className="mt-2 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={
                    submissionState === 'submitted'
                      ? 'text-emerald-400 font-medium'
                      : submissionState === 'error'
                        ? 'text-rose-400'
                        : 'text-slate-400'
                  }
                >
                  {submissionState === 'submitting'
                    ? 'Verifying & posting run to global leaderboard...'
                    : submissionMessage ||
                      (authUser
                        ? 'Ready to post run.'
                        : 'Saved locally on this device. Sign in anytime to post.')}
                </span>

                <div className="flex items-center gap-2">
                  {!authUser && dbAvailable && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleSignIn(summary, lastLocalRunId)}
                      className="py-1.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {authBusy ? 'Signing In...' : 'Sign In & Post'}
                    </button>
                  )}
                  {authUser && submissionState === 'error' && (
                    <button
                      type="button"
                      onClick={() => void handleSubmitRun(summary, lastLocalRunId)}
                      className="py-1.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Retry Post
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenLeaderboards(categoryForMode(summary.mode))}
                    className="py-1.5 px-3 rounded-md bg-slate-900 border border-slate-700 hover:border-amber-400/70 text-amber-300 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Rankings</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              {isOnlineSession ? (
                <>
                  {isOnlineHost ? (
                    <>
                      <button
                        type="button"
                        onClick={handlePlayAgain}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Rematch</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onlineClientRef.current?.returnLobby()}
                        className="py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Room Lobby
                      </button>
                    </>
                  ) : (
                    <div className="flex-1 py-2.5 px-4 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs flex items-center justify-center">
                      Waiting for host to rematch or return to lobby...
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleLeaveOnlineRoom}
                    className="py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Leave Room
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnTitle}
                    className="py-2.5 px-5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Main Menu
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
      {leaderboardOpen && (
      <LeaderboardModal
        open={leaderboardOpen}
        initialCategory={leaderboardCategory}
        isSignedIn={Boolean(authUser)}
        profile={profile}
        authBusy={authBusy}
        dbAvailable={dbAvailable}
        localRuns={localRuns}
        localRecords={records}
        submittingRunId={submittingRunId}
        submittingAll={submittingAll}
        syncError={syncError}
        onClose={() => setLeaderboardOpen(false)}
        onSignIn={() =>
          void handleSignIn(gameState === 'GAME_OVER' ? summary : null, lastLocalRunId)
        }
        onSignOut={() => void handleSignOut()}
        onProfileUpdated={(updated) => setProfile(updated)}
        onSubmitLocalRun={(runId) => void handleSubmitLocalRun(runId)}
        onSubmitAllPending={() => void handleSubmitAllPending()}
        onDeleteLocalRun={handleDeleteLocalRun}
        onClearSyncedRuns={handleClearSyncedRuns}
        onDbStatusDetected={(available) => setDbAvailable(available)}
        onCloudSyncComplete={() => {
          setRecords(loadRecords());
          setBossCompendium(loadBossCompendium());
        }}
      />
      )}
      </Suspense>

      <MenuThemeModal
        open={!shutdownComplete && themeModalOpen && gameState === 'TITLE_MENU'}
        theme={menuTheme}
        onChange={handleUpdateMenuTheme}
        onClose={() => setThemeModalOpen(false)}
      />

      <DisplaySettingsModal
        open={!shutdownComplete && displayModalOpen}
        settings={displaySettings}
        desktopSize={desktopSize}
        onChange={handleUpdateDisplaySettings}
        onClose={() => setDisplayModalOpen(false)}
      />

      <ControlsModal
        open={!shutdownComplete && controlsModalOpen}
        initialTab={controlsModalTab}
        bindings={keyBindings}
        onChange={handleUpdateKeyBindings}
        onResetAll={handleResetKeyBindings}
        onCapturingChange={setCapturingKeybind}
        onClose={() => {
          setCapturingKeybind(false);
          setControlsModalOpen(false);
        }}
      />

      {!shutdownComplete && musicJukeboxOpen && gameState === 'TITLE_MENU' && (
      <Suspense fallback={null}>
      <MusicJukeboxModal
        open={true}
        initialTab={jukeboxInitialTab}
        muted={records.muted}
        selectedBank={musicPreference}
        isBankLocked={musicBankLocked}
        isFavoritesLocked={musicFavoritesLocked}
        favoriteIds={musicFavoriteIds}
        shuffle={musicShuffle}
        activeTheme={hud.musicTheme ?? 'arcade'}
        activeTrackIndex={hud.musicTrackIndex ?? 0}
        nowPlayingTitle={hud.musicTrackTitle ?? 'Arcade · Game Music 001'}
        onSelectTrack={(entry, lockScope) => {
          engineRef.current?.audio.unlock();
          if (lockScope === 'favorites') {
            setMusicBankLockedState(true);
            setMusicFavoritesLockedState(true);
            setRecords(setMusicBankLockedPreference(true, true));
            engineRef.current?.setMusicBankLocked(true);
          } else {
            setMusicPreferenceState(lockScope);
            setRecords(setMusicPreference(lockScope));
            setMusicBankLockedState(true);
            setMusicFavoritesLockedState(false);
            setRecords(setMusicBankLockedPreference(true, false));
            engineRef.current?.setMusicBankLocked(true);
          }
          setMusicTrackIndex(entry.trackIndex);
          setRecords(setMusicTrackIndexPreference(entry.trackIndex));
          engineRef.current?.selectCatalogTrack(entry.theme, entry.trackIndex);
        }}
        onLockScope={handleLockJukeboxScope}
        onShuffleScope={handleShuffleJukeboxScope}
        onToggleShuffle={handleToggleMusicShuffle}
        onToggleFavorite={handleToggleMusicFavorite}
        onStepTrack={handleStepMenuTrack}
        onToggleMute={handleToggleMute}
        onResetAutoMode={handleResetAutoMusicMode}
        onReplaySplashScene={(sceneId) => {
          setJukeboxInitialTab('splash');
          setReturnToJukeboxAfterSplash(true);
          setMusicJukeboxOpen(false);
          const session =
            sceneId === 'random'
              ? createRandomSplashSession(loadBossCompendium)
              : createSplashSessionForScene(sceneId, loadBossCompendium);
          setSplashReplaySession(session);
        }}
        onUiSound={playMenuUiSound}
        onClose={() => setMusicJukeboxOpen(false)}
      />
      </Suspense>
      )}

      {!shutdownComplete && dailyModalOpen && gameState === 'TITLE_MENU' && (
      <Suspense fallback={null}>
      <DailyChallengesModal
        open={true}
        audio={engineRef.current?.audio ?? null}
        reducedFlashing={isReducedFlashing}
        onClose={() => {
          setDailyModalOpen(false);
          setDailyState(loadDailyChallengesState());
        }}
        onStateUpdated={setDailyState}
        onLaunchSeededRun={(spec) => {
          engineRef.current?.audio.unlock();
          if (spec.mode === 'vampire_survivors') {
            setMenuTab('vampire_survivors');
            return;
          }
          if (spec.mode === 'mega_sonic') {
            setMenuTab('mega_sonic');
            setMegaSonicActive(true);
            return;
          }
          setMenuTab('roguelike');
          engineRef.current?.startRun({
            mode: 'roguelike',
            difficulty,
            p1Color,
            p2Color,
            playerCount: 1,
            pvpRoundsToWin,
            pvpThemeIndex,
            seedNumber: spec.seedNumber,
            seedCode: spec.seedCode,
            mutators: activeMutators,
            ammoEnabled: ammoSystemEnabled,
          });
        }}
      />
      </Suspense>
      )}

      <BossAvatarModal
        open={!shutdownComplete && bossAvatarModalOpen && gameState === 'TITLE_MENU'}
        compendium={bossCompendium}
        onSelectBoss={handleSelectBossAvatar}
        onClose={() => setBossAvatarModalOpen(false)}
      />

      <BossStatsModal
        open={!shutdownComplete && bossStatsModalOpen && gameState === 'TITLE_MENU'}
        compendium={bossCompendium}
        onClose={() => setBossStatsModalOpen(false)}
      />

      {!shutdownComplete && bossGalleryModalOpen && gameState === 'TITLE_MENU' && (
      <Suspense fallback={null}>
      <BossGalleryModal
        open={true}
        muted={records.muted}
        masterVolume={records.masterVolume}
        musicVolume={records.musicVolume}
        sfxVolume={records.sfxVolume}
        reducedFlashing={isReducedFlashing}
        preferredPadIndex={parseGamepadIndex(playerInputs[0])}
        compendium={bossCompendium}
        playingBossId={galleryPlayingBossId}
        nowPlayingTitle={hud.musicTrackTitle ?? 'Boss Theme'}
        onPlayBossTheme={(entry) => {
          engineRef.current?.audio.unlock();
          const primaryMode = getBossGalleryPrimaryMode(entry);
          engineRef.current?.previewBossTheme(entry.id, primaryMode, entry.name);
          setGalleryPlayingBossId(entry.id);
        }}
        onStopBossTheme={() => {
          setGalleryPlayingBossId(null);
          engineRef.current?.clearBossThemePreview(menuTab);
        }}
        onPlayShoutChime={(entry) => {
          engineRef.current?.audio.unlock();
          if (entry) {
            engineRef.current?.audio.playVoiceSignature(entry.name, getBossGalleryPrimaryMode(entry));
          } else {
            engineRef.current?.audio.playSlotTick();
          }
        }}
        onPlayTransformSfx={(tier) => {
          engineRef.current?.audio.unlock();
          engineRef.current?.audio.playTransformationAwaken(tier);
        }}
        onToggleMute={handleToggleMute}
        onChangeVolumes={handleChangeAudioVolumes}
        onToggleReducedFlashing={handleToggleReducedFlashing}
        onNextTrack={handleNextMusicTrack}
        onLaunchRhythmDuel={(bossId) => {
          setBossGalleryModalOpen(false);
          setGalleryPlayingBossId(null);
          engineRef.current?.clearBossThemePreview(menuTab);
          engineRef.current?.audio.unlock();
          setRhythmInitialBossId(bossId);
          setRhythmActive(true);
        }}
        onLaunchBossPlay={(bossId) => {
          setBossGalleryModalOpen(false);
          setGalleryPlayingBossId(null);
          engineRef.current?.clearBossThemePreview(menuTab);
          engineRef.current?.audio.unlock();
          setBossPlayInitialId(bossId);
          setBossPlayActive(true);
        }}
        onClose={() => {
          setBossGalleryModalOpen(false);
          if (galleryPlayingBossId) {
            setGalleryPlayingBossId(null);
            engineRef.current?.clearBossThemePreview(menuTab);
          }
        }}
      />
      </Suspense>
      )}

      <AboutEasterEggModal
        open={!shutdownComplete && aboutModalOpen && gameState === 'TITLE_MENU'}
        audio={engineRef.current?.audio ?? null}
        reducedFlashing={isReducedFlashing}
        theCheatUnlocked={cheatState.unlocked}
        onUnlockTheCheat={handleUnlockTheCheat}
        onClose={() => setAboutModalOpen(false)}
      />

      <TheCheatModal
        open={!shutdownComplete && theCheatModalOpen && gameState === 'TITLE_MENU'}
        flags={cheatState.flags}
        totalBossCount={BOSS_CATALOG.filter((e) => e.kind !== 'easter_egg').length}
        reducedFlashing={isReducedFlashing}
        onToggleCheat={handleToggleCheat}
        onDisableAll={handleDisableAllCheats}
        onDisableMenu={handleDisableCheatMenu}
        onDismissFx={(reason) => engineRef.current?.triggerCheatDismissFx(reason)}
        onClose={() => setTheCheatModalOpen(false)}
      />

      {!shutdownComplete && shutdownConfirmOpen && gameState === 'TITLE_MENU' && (
        <div
          data-sv-menu-overlay="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div className="sv-surface-glass sv-panel-enter w-full max-w-md rounded-2xl bg-[#0e1118]/95 border border-slate-700/85 p-6 text-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-white leading-tight">
                  Shut Down STRIKEVECTOR?
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Clean exit &amp; resource teardown
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              This will save your settings, disconnect active rooms, stop the audio and WebGL2 engine, and cleanly shut down the local server process.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={shuttingDown}
                onClick={() => setShutdownConfirmOpen(false)}
                className="h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={shuttingDown}
                onClick={() => void handleConfirmShutdown()}
                className="h-10 px-4 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Power className="w-4 h-4" />
                <span>{shuttingDown ? 'Shutting Down...' : 'Confirm Shutdown'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {shutdownComplete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#07090f]">
          <div className="sv-surface-glass sv-panel-enter w-full max-w-md rounded-2xl bg-[#0e1118]/95 border border-slate-700/85 p-7 text-center">
            <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Power className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white mt-4">
              STRIKEVECTOR Shut Down
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              {shutdownComplete.detail}
            </p>
            <div className="mt-4 rounded-lg bg-slate-950/80 border border-slate-800 p-3 text-left text-xs text-slate-400 space-y-1">
              <div>• Preferences &amp; local records saved</div>
              <div>• WebGL2 renderer, audio engine &amp; sockets closed</div>
              <div>
                •{' '}
                {shutdownComplete.serverStopped
                  ? 'Local host server exited cleanly (port 3000 released)'
                  : 'Remote host kept running; local client session stopped'}
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-4">
              You can safely close this browser window or tab now.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.close()}
                className="h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
              >
                Close Tab
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="h-10 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

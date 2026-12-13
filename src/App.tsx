import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Check,
  Copy,
  Globe,
  LogIn,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LeaderboardModal } from './components/LeaderboardModal';
import { FIGHTER_COLORS } from './game/colors';
import { StickFighterEngine } from './game/engine';
import { STAGE_THEMES } from './game/stages';
import { RARITY_COLORS } from './game/stats';
import { loadRecords, setFighterColorsPreference, setMutedPreference } from './game/storage';
import type {
  FighterColorId,
  GameMode,
  GameState,
  HudSnapshot,
  LocalRecords,
  PlayerHudInfo,
  RunSummary,
} from './game/types';
import {
  fetchProfile,
  submitRunToLeaderboard,
  type LeaderboardCategory,
  type PlayerProfile,
} from './lib/api';
import { auth, logOut, signInWithGoogle } from './lib/firebase';
import { fetchPublicRooms, OnlineClient, type ConnectionStatus } from './lib/multiplayer';
import {
  onlineModeToGameMode,
  type OnlineMode,
  type OnlineRoomPublicState,
  type PublicRoomSummary,
} from './shared/multiplayer-types';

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

type MenuTab = 'survival' | 'story' | 'roguelike' | 'coop' | 'pvp' | 'online';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  mode: 'survival',
  players: [
    {
      slot: 1,
      colorHex: '#38bdf8',
      colorName: 'Neon Blue',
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
  isOnline,
  roundsToWin,
}: {
  player: PlayerHudInfo;
  isPvp: boolean;
  isRoguelike: boolean;
  isOnline: boolean;
  roundsToWin: number;
}) {
  const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const shieldPct =
    player.maxShield > 0
      ? Math.max(0, Math.min(100, (player.shield / player.maxShield) * 100))
      : 0;
  const energyPct = Math.max(0, Math.min(100, (player.energy / Math.max(1, player.maxEnergy)) * 100));
  const surgeReady = player.energy >= player.maxEnergy;
  const surgeKey = !isOnline && player.slot === 2 ? 'KP3' : 'L';

  return (
    <div className="w-60 md:w-72 bg-[#0e1118]/82 backdrop-blur-sm border border-slate-800/90 rounded-lg p-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold tracking-wide flex items-center gap-1.5 truncate" style={{ color: player.colorHex }}>
          <span>P{player.slot}</span>
          <span className="text-slate-400 font-normal truncate">
            · {player.nickname || player.colorName}
          </span>
        </span>
        {player.downed ? (
          <span className="font-mono-num text-xs font-bold text-rose-400">
            DOWNED ({player.bleedoutRemaining}s)
          </span>
        ) : (
          <span className="font-mono-num text-xs font-bold text-slate-100">
            {player.hp} / {player.maxHp} HP
          </span>
        )}
      </div>

      <div className="h-2.5 w-full bg-slate-900 rounded-sm overflow-hidden border border-slate-800 relative">
        <div
          className="h-full transition-[width] duration-100 ease-out"
          style={{
            width: `${player.downed ? 0 : hpPct}%`,
            backgroundColor: hpPct > 30 ? player.colorHex : '#ef4444',
          }}
        />
      </div>

      {player.maxShield > 0 && (
        <div className="mt-1 flex items-center gap-2">
          <div className="h-1 flex-1 bg-slate-900 rounded-sm overflow-hidden">
            <div
              className="h-full bg-sky-300 transition-[width] duration-100"
              style={{ width: `${shieldPct}%` }}
            />
          </div>
          <span className="font-mono-num text-[11px] text-sky-300">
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

      <div className="flex items-baseline justify-between mt-2 mb-1">
        <span className="text-xs text-slate-400">Vector Surge</span>
        <span
          className="font-mono-num text-xs font-bold"
          style={{ color: surgeReady ? player.colorHex : '#94a3b8' }}
        >
          {surgeReady ? `READY [${surgeKey}]` : `${player.energy}%`}
        </span>
      </div>
      <div className="h-1.5 w-full bg-slate-900 rounded-sm overflow-hidden border border-slate-800">
        <div
          className="h-full transition-[width] duration-100 ease-out"
          style={{
            width: `${energyPct}%`,
            backgroundColor: player.colorHex,
            opacity: surgeReady ? 1 : 0.72,
          }}
        />
      </div>

      {isPvp ? (
        <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
          <span>Rounds Won</span>
          <div className="flex items-center gap-1.5 font-mono-num">
            {Array.from({ length: roundsToWin }).map((_, idx) => (
              <span
                key={idx}
                className="w-3.5 h-2 rounded-xs border border-slate-700"
                style={{
                  backgroundColor: idx < player.pvpWins ? player.colorHex : 'transparent',
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-x-2 text-xs text-slate-300 font-mono-num">
          <span>DMG {player.baseDamage}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>ARM {player.armorPct}%</span>
          {isRoguelike && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>CRIT {player.critChancePct}%</span>
            </>
          )}
          {player.lastPickupLabel && (
            <span className="w-full mt-1 text-amber-300 font-semibold truncate">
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
  onSelect,
}: {
  label: string;
  selected: FighterColorId;
  disabledColor?: FighterColorId;
  onSelect: (id: FighterColorId) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-xs font-semibold text-slate-200">{label}</span>
        <span className="text-xs text-slate-400">
          {FIGHTER_COLORS.find((c) => c.id === selected)?.name}
        </span>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {FIGHTER_COLORS.map((col) => {
          const isSelected = col.id === selected;
          const isTaken = disabledColor === col.id;
          return (
            <button
              key={col.id}
              type="button"
              disabled={isTaken}
              onClick={() => onSelect(col.id)}
              title={isTaken ? `${col.name} (In Use)` : col.name}
              aria-label={`${label}: ${col.name}`}
              className={`h-10 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                isSelected
                  ? 'border-white bg-slate-800 scale-[1.03]'
                  : isTaken
                    ? 'border-slate-800 bg-slate-900/40 opacity-30 cursor-not-allowed'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
              }`}
            >
              <span
                className="w-4 h-4 rounded-xs"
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

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StickFighterEngine | null>(null);

  const [records, setRecords] = useState<LocalRecords>(() => loadRecords());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const [menuTab, setMenuTab] = useState<MenuTab>('survival');
  const [coopSubMode, setCoopSubMode] = useState<
    'coop_survival' | 'coop_story' | 'coop_roguelike'
  >('coop_roguelike');
  const [p1Color, setP1Color] = useState<FighterColorId>(() => loadRecords().p1Color);
  const [p2Color, setP2Color] = useState<FighterColorId>(() => {
    const rec = loadRecords();
    return rec.p2Color === rec.p1Color ? 'red' : rec.p2Color;
  });
  const [pvpRoundsToWin, setPvpRoundsToWin] = useState<2 | 3>(2);
  const [pvpThemeIndex, setPvpThemeIndex] = useState<number>(0);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardCategory, setLeaderboardCategory] =
    useState<LeaderboardCategory>('survival_time');
  const [submissionState, setSubmissionState] = useState<
    'idle' | 'submitting' | 'submitted' | 'error'
  >('idle');
  const [submissionMessage, setSubmissionMessage] = useState<string | null>(null);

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
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSubmitRun = async (runSummary: RunSummary) => {
    if (runSummary.mode === 'pvp' || !auth.currentUser) return;
    setSubmissionState('submitting');
    setSubmissionMessage(null);
    try {
      const res = await submitRunToLeaderboard(runSummary);
      setProfile(res.profile);
      setSubmissionState('submitted');
      setSubmissionMessage('Run verified and posted to global leaderboards.');
    } catch (err) {
      setSubmissionState('error');
      setSubmissionMessage(
        err instanceof Error ? err.message : 'Unable to post run to global leaderboards.',
      );
    }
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
    const unsub = onAuthStateChanged(auth, async (user) => {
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
    return () => unsub();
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
        onGameOver: (runSummary) => {
          setSummary(runSummary);
          setRecords(loadRecords());
          setSubmissionState('idle');
          setSubmissionMessage(null);
          if (runSummary.mode !== 'pvp' && auth.currentUser) {
            void handleSubmitRun(runSummary);
          }
        },
      },
      initialRecords.muted,
      initialRecords.p1Color,
      initialRecords.p2Color,
    );

    engineRef.current = engine;
    void engine.init().catch((err) => {
      console.error('Failed to initialize graphics renderer:', err);
    });

    const onlineClient = new OnlineClient({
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

    return () => {
      onlineClient.destroy();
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
    if (gameState !== 'TITLE_MENU') return;
    const isTwoPlayer = menuTab === 'coop' || menuTab === 'pvp' || menuTab === 'online';
    const previewTheme =
      menuTab === 'pvp'
        ? pvpThemeIndex
        : menuTab === 'online'
          ? (onlineRoom?.pvpThemeIndex ?? (onlineMode === 'online_pvp' ? pvpThemeIndex : 0))
          : 0;
    const previewP1 = onlineRoom?.players[0]?.color ?? p1Color;
    const previewP2 = onlineRoom?.players[1]?.color ?? p2Color;
    engineRef.current?.setPreviewAppearance(previewP1, previewP2, isTwoPlayer, previewTheme);
  }, [gameState, menuTab, p1Color, p2Color, pvpThemeIndex, onlineMode, onlineRoom]);

  const persistCallsign = (name: string) => {
    setOnlineNickname(name);
    try {
      localStorage.setItem('strikevector_callsign', name);
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectP1Color = (id: FighterColorId) => {
    let nextP2 = p2Color;
    if (nextP2 === id) {
      nextP2 = FIGHTER_COLORS.find((c) => c.id !== id)?.id ?? 'red';
      setP2Color(nextP2);
    }
    setP1Color(id);
    setRecords(setFighterColorsPreference(id, nextP2));
  };

  const handleSelectP2Color = (id: FighterColorId) => {
    if (id === p1Color) return;
    setP2Color(id);
    setRecords(setFighterColorsPreference(p1Color, id));
  };

  const handleStartSelectedMode = () => {
    let mode: GameMode = 'survival';
    if (menuTab === 'story') mode = 'story';
    else if (menuTab === 'roguelike') mode = 'roguelike';
    else if (menuTab === 'coop') mode = coopSubMode;
    else if (menuTab === 'pvp') mode = 'pvp';

    setSummary(null);
    engineRef.current?.startRun({
      mode,
      p1Color,
      p2Color,
      pvpRoundsToWin,
      pvpThemeIndex,
    });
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

  const handleToggleMute = () => {
    const nextMuted = !records.muted;
    const updated = setMutedPreference(nextMuted);
    setRecords(updated);
    engineRef.current?.setMuted(nextMuted);
    if (!nextMuted) {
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
    setRecords(loadRecords());
    engineRef.current?.returnToTitle();
  };

  const categoryForMode = (mode?: GameMode): LeaderboardCategory => {
    if (mode === 'story' || mode === 'coop_story') return 'story_stage';
    if (mode === 'roguelike' || mode === 'coop_roguelike') return 'roguelike_stage';
    return 'survival_time';
  };

  const handleOpenLeaderboards = (category?: LeaderboardCategory) => {
    const targetCategory =
      category ??
      (menuTab === 'story'
        ? 'story_stage'
        : menuTab === 'roguelike'
          ? 'roguelike_stage'
          : menuTab === 'coop'
            ? categoryForMode(coopSubMode)
            : menuTab === 'online'
              ? categoryForMode(onlineModeToGameMode(onlineMode))
              : 'survival_time');
    setLeaderboardCategory(targetCategory);
    setLeaderboardOpen(true);
  };

  const handleSignIn = async (submitAfterSummary?: RunSummary | null) => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      const synced = await fetchProfile();
      setProfile(synced);
      if (submitAfterSummary && submitAfterSummary.mode !== 'pvp') {
        await handleSubmitRun(submitAfterSummary);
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
      await logOut();
      setProfile(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const isOnlineSession = onlineRoom?.status === 'IN_MATCH';
  const myOnlineMember = onlineRoom?.players.find((m) => m.clientId === onlineClientId) ?? null;
  const partnerOnlineMember =
    onlineRoom?.players.find((m) => m.clientId !== onlineClientId) ?? null;
  const isOnlineHost = Boolean(onlineRoom && onlineRoom.hostClientId === onlineClientId);

  const isTwoPlayerHud = hud.players.length > 1;
  const isPvpHud = hud.mode === 'pvp';
  const isRoguelikeHud = hud.mode === 'roguelike' || hud.mode === 'coop_roguelike';
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b0d12] text-slate-100">
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Active Gameplay HUD */}
      {gameState !== 'TITLE_MENU' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 md:p-6">
          <div className="flex items-start justify-between gap-4">
            {hud.players[0] && (
              <PlayerVitalCard
                player={hud.players[0]}
                isPvp={isPvpHud}
                isRoguelike={isRoguelikeHud}
                isOnline={isOnlineSession}
                roundsToWin={hud.pvpRoundsToWin}
              />
            )}

            <div className="flex flex-col items-center gap-2">
              <div className="bg-[#0e1118]/82 backdrop-blur-sm border border-slate-800/90 rounded-lg px-4 py-2 text-center min-w-[260px]">
                <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-slate-300">
                  <span className="font-semibold text-slate-100">
                    {isPvpHud
                      ? `${isOnlineSession ? 'Online' : 'Local'} PvP · Round ${hud.pvpRound} (First to ${hud.pvpRoundsToWin})`
                      : isRoguelikeHud
                        ? `${isOnlineSession ? 'Online Co-Op ' : isTwoPlayerHud ? 'Co-Op ' : ''}Roguelike · Stage ${hud.waveOrStage}`
                        : hud.mode === 'survival' || hud.mode === 'coop_survival'
                          ? `${isOnlineSession ? 'Online Co-Op ' : isTwoPlayerHud ? 'Co-Op ' : ''}Survival · Wave ${hud.waveOrStage}`
                          : `${isOnlineSession ? 'Online Co-Op ' : isTwoPlayerHud ? 'Co-Op ' : ''}Story · Stage ${hud.waveOrStage}`}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">/</span>
                  <span>{hud.stageTitle}</span>
                  <span className="text-slate-600" aria-hidden="true">/</span>
                  <span className="font-mono-num text-sky-400 font-bold">
                    {formatTime(hud.elapsedSeconds)}
                  </span>
                  {isOnlineSession && onlineLatencyMs !== null && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">/</span>
                      <span className="font-mono-num text-emerald-400">
                        {onlineLatencyMs}ms
                      </span>
                    </>
                  )}
                </div>
                {!isPvpHud && (
                  <div className="mt-1 flex items-center justify-center gap-3 text-xs text-slate-400 font-mono-num">
                    <span>Foes: {hud.enemiesRemaining}</span>
                    <span className="text-slate-700" aria-hidden="true">·</span>
                    <span>Kills: {hud.kills}</span>
                    <span className="text-slate-700" aria-hidden="true">·</span>
                    <span>Score: {hud.score.toLocaleString()}</span>
                  </div>
                )}
                {isRoguelikeHud && (
                  <div className="mt-2 pt-1.5 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
                      <span className="text-sky-400 font-bold">LEVEL {hud.level}</span>
                      <span className="text-slate-400">
                        {hud.xp} / {hud.xpToNext} XP
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-900 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-[width] duration-100"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {hud.boss && (
                <div className="w-72 md:w-96 bg-[#0e1118]/88 backdrop-blur-sm border border-rose-900/70 rounded-lg px-3.5 py-2">
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="font-display text-sm font-bold tracking-wide text-rose-300">
                      {hud.boss.name}
                    </span>
                    <span className="font-mono-num text-xs text-rose-200">
                      {hud.boss.hp} / {hud.boss.maxHp}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-75"
                      style={{
                        width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2.5">
              {isTwoPlayerHud && hud.players[1] ? (
                <PlayerVitalCard
                  player={hud.players[1]}
                  isPvp={isPvpHud}
                  isRoguelike={isRoguelikeHud}
                  isOnline={isOnlineSession}
                  roundsToWin={hud.pvpRoundsToWin}
                />
              ) : (
                <div className="bg-[#0e1118]/82 backdrop-blur-sm border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-right min-w-[136px]">
                  <div className="flex items-center justify-end gap-3 text-xs text-slate-400">
                    <span>Kills</span>
                    <span className="font-mono-num text-base font-bold text-slate-100">{hud.kills}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-2">
                    <span className="text-xs text-slate-400">Combo</span>
                    <span
                      className={`font-display text-2xl font-extrabold leading-none font-mono-num ${
                        hud.combo >= 10
                          ? 'text-amber-400'
                          : hud.combo >= 4
                            ? 'text-sky-400'
                            : 'text-slate-300'
                      }`}
                    >
                      {hud.combo}x
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${hud.comboTimerRatio * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pointer-events-auto flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  aria-label="Pause Game"
                  className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#0e1118]/85 border border-slate-800 hover:border-slate-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  {gameState === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={records.muted ? 'Unmute Audio' : 'Mute Audio'}
                  className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#0e1118]/85 border border-slate-800 hover:border-slate-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  {records.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            {isTwoPlayerHud && !isOnlineSession ? (
              <div className="bg-[#0e1118]/78 backdrop-blur-sm border border-slate-800/80 rounded-md px-4 py-1.5 text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                <span>
                  <strong className="text-slate-200">P1:</strong> WASD · Space Jump · L-Shift Dash · J Light · K Heavy/Slam · L Surge
                </span>
                <span className="text-slate-700" aria-hidden="true">|</span>
                <span>
                  <strong className="text-slate-200">P2:</strong> Arrows Move/Jump/Block · Numpad 0/R-Shift Dash · Numpad 1/2/3 Attacks
                </span>
              </div>
            ) : (
              <div className="bg-[#0e1118]/78 backdrop-blur-sm border border-slate-800/80 rounded-md px-4 py-1.5 text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                {isOnlineSession && myOnlineMember && (
                  <>
                    <span className="font-semibold text-sky-300">
                      Controlling P{myOnlineMember.slot} ({myOnlineMember.nickname})
                    </span>
                    <span className="text-slate-700" aria-hidden="true">·</span>
                  </>
                )}
                <span>Move: A/D or Arrows</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Jump: W/Space</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Block/Parry: S</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Dash: Shift</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Light: J / Z / Click</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Launcher / Slam: K / X / R-Click</span>
                <span className="text-slate-700" aria-hidden="true">·</span>
                <span>Surge: L / C</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Title Screen & Character Select */}
      {gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 flex items-center justify-center p-4 md:p-6 bg-gradient-to-t from-[#0b0d12]/88 via-[#0b0d12]/55 to-[#0b0d12]/35">
          <div className="w-full max-w-4xl bg-[#0e1118]/92 backdrop-blur-md border border-slate-800 rounded-xl p-6 md:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 pb-5">
              <div>
                <p className="text-xs font-medium text-sky-400 tracking-wide">
                  WebGL2 Procedural Vector Stick Fighter
                  <span className="text-slate-500 mx-1.5" aria-hidden="true">·</span>
                  <span className="text-slate-300">Created by Gemini</span>
                </p>
                <h1 className="font-display text-5xl md:text-6xl font-extrabold tracking-tight text-white mt-0.5 leading-none">
                  STRIKEVECTOR
                </h1>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenLeaderboards()}
                  className="h-10 px-3.5 flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400/70 text-xs font-semibold text-amber-300 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Leaderboards</span>
                </button>
                {authUser && profile ? (
                  <button
                    type="button"
                    onClick={() => handleOpenLeaderboards()}
                    className="h-10 px-3.5 flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400/70 text-xs font-semibold text-sky-300 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                  >
                    <span>{profile.nickname}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleSignIn()}
                    className="h-10 px-3.5 flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{authBusy ? 'Signing In...' : 'Sign In'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={records.muted ? 'Unmute Audio' : 'Mute Audio'}
                  className="h-10 px-3.5 flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                >
                  {records.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{records.muted ? 'Muted' : 'Audio On'}</span>
                </button>
              </div>
            </div>

            {/* Mode Selector Segmented Tabs */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-lg">
              {(
                [
                  { id: 'survival', label: 'Survival (1P)' },
                  { id: 'story', label: 'Story (1P)' },
                  { id: 'roguelike', label: 'Roguelike (1P)' },
                  { id: 'coop', label: 'Local Co-Op (2P)' },
                  { id: 'pvp', label: 'Local PvP (1v1)' },
                  { id: 'online', label: 'Online (2P)' },
                ] as { id: MenuTab; label: string }[]
              ).map((tab) => {
                const active = menuTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMenuTab(tab.id)}
                    className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-white border border-slate-700'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {menuTab === 'online' ? (
              <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {onlineRoom ? (
                  <>
                    <div className="md:col-span-5 space-y-4">
                      <div className="bg-slate-900/65 border border-slate-800 rounded-lg p-4">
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
                            className="h-9 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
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
                                  className={`py-2 px-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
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
                                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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
                                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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
                                    className={`py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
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
                        <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-3.5 text-xs text-slate-300 space-y-1">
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

                    <div className="md:col-span-7 bg-slate-900/65 border border-slate-800 rounded-lg p-5 space-y-4">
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
                              className="flex items-center justify-between px-3.5 py-2.5 rounded-md bg-slate-950/75 border border-slate-800"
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
                                    className={`text-xs font-semibold ${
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
                        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                          <Globe className="w-5 h-5 text-sky-400" />
                          <span>Online Arena Lobby</span>
                        </h2>
                        <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                          Host a room or join with a 6-character code for 60Hz server-authoritative PvP or Co-Op across devices.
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
                              className={`py-2 px-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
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
                              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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
                              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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
                                className={`py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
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
                            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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
                            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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

                    <div className="md:col-span-7 bg-slate-900/65 border border-slate-800 rounded-lg p-5 space-y-4">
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
                          className="w-full h-10 px-3 rounded-md bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                        />
                      </div>

                      <ColorSwatchPicker
                        label="Fighter Neon Color"
                        selected={p1Color}
                        onSelect={handleSelectP1Color}
                      />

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
                            className="flex-1 h-9 px-3 rounded-md bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none text-xs font-mono-num tracking-widest uppercase text-white"
                          />
                          <button
                            type="button"
                            disabled={onlineStatus !== 'connected'}
                            onClick={() => handleJoinOnlineRoom(joinCodeInput)}
                            className="h-9 px-4 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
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
                              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                              <span>Refresh</span>
                            </button>
                          </div>

                          <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                            {publicRooms.length === 0 ? (
                              <div className="py-3 px-3 rounded-md bg-slate-950/50 border border-slate-800/80 text-xs text-slate-500">
                                No open public rooms yet — create one or join with a code.
                              </div>
                            ) : (
                              publicRooms.map((r) => (
                                <div
                                  key={r.code}
                                  className="flex items-center justify-between px-3 py-2 rounded-md bg-slate-950/75 border border-slate-800 text-xs"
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
                                    className="ml-2 py-1 px-2.5 rounded bg-sky-500/20 border border-sky-500/50 hover:bg-sky-500 hover:text-slate-950 text-sky-300 font-semibold transition-colors cursor-pointer shrink-0"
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
            ) : (
              <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-5 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {menuTab === 'survival' && 'Survival Mode'}
                      {menuTab === 'story' && 'Story Endless Stages'}
                      {menuTab === 'roguelike' && 'Roguelike Ascent'}
                      {menuTab === 'coop' && 'Local 2-Player Co-Op'}
                      {menuTab === 'pvp' && 'Local 1v1 PvP'}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                      {menuTab === 'survival' &&
                        'Endless escalating waves in the Vector Colosseum. Collect stat cores and battle mini-bosses every 5th wave.'}
                      {menuTab === 'story' &&
                        'Battle across shifting themed arenas with elevated platforms, floor hazards, and armored bosses every 3rd stage.'}
                      {menuTab === 'roguelike' &&
                        'Gather XP orbs to level up and draft Tomes, Relics, Techniques, and Cursed Perks. Stack energy slashes, chain lightning, and overcrit multipliers.'}
                      {menuTab === 'coop' &&
                        'Share one keyboard to fight side-by-side with shared-screen zoom, individual Perk Drafts in Roguelike, and partner revives.'}
                      {menuTab === 'pvp' &&
                        'Head-to-head local duel on one keyboard. Land launchers, air slams, and frame-accurate parries to win the match.'}
                    </p>

                    {menuTab === 'coop' && (
                      <div className="mt-4">
                        <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                          Co-Op Format
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCoopSubMode('coop_roguelike')}
                            className={`py-2 px-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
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
                            className={`py-2 px-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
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
                            className={`py-2 px-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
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
                      <div className="mt-4 space-y-3">
                        <div>
                          <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                            Match Length
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPvpRoundsToWin(2)}
                              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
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
                              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                                pvpRoundsToWin === 3
                                  ? 'bg-slate-800 border-sky-500/70 text-white'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Best of 5
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                            Arena Theme
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {STAGE_THEMES.map((theme, idx) => (
                              <button
                                key={theme.name}
                                type="button"
                                onClick={() => setPvpThemeIndex(idx)}
                                className={`py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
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

                    {(menuTab === 'survival' || menuTab === 'story' || menuTab === 'roguelike') && (
                      <div className="mt-4 text-xs text-slate-400 font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-1">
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
                      </div>
                    )}
                  </div>
                </div>

                <div className="md:col-span-7 bg-slate-900/65 border border-slate-800 rounded-lg p-5 space-y-4">
                  <ColorSwatchPicker
                    label={menuTab === 'coop' || menuTab === 'pvp' ? 'Player 1 Neon Color' : 'Fighter Neon Color'}
                    selected={p1Color}
                    onSelect={handleSelectP1Color}
                  />

                  {(menuTab === 'coop' || menuTab === 'pvp') && (
                    <div className="pt-3 border-t border-slate-800/90">
                      <ColorSwatchPicker
                        label="Player 2 Neon Color"
                        selected={p2Color}
                        disabledColor={p1Color}
                        onSelect={handleSelectP2Color}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleStartSelectedMode}
                    className="w-full py-3 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {menuTab === 'survival' && 'Start Survival'}
                    {menuTab === 'story' && 'Start Story Stages'}
                    {menuTab === 'roguelike' && 'Start Roguelike Run'}
                    {menuTab === 'coop' &&
                      (coopSubMode === 'coop_roguelike'
                        ? 'Start Co-Op Roguelike'
                        : coopSubMode === 'coop_survival'
                          ? 'Start Co-Op Survival'
                          : 'Start Co-Op Story')}
                    {menuTab === 'pvp' && 'Start PvP Match'}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-800/90 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-400">
              {menuTab === 'coop' || menuTab === 'pvp' ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>
                    <strong className="text-slate-200">P1:</strong> WASD · Space · L-Shift Dash · J/K/L Attacks
                  </span>
                  <span>
                    <strong className="text-slate-200">P2:</strong> Arrows Move/Jump/Block · Numpad 0 Dash · Numpad 1/2/3 Attacks
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                  <span className="text-slate-200 font-medium">Controls:</span>
                  <span>A/D Move</span>
                  <span>W/Space Jump</span>
                  <span>Shift Dash</span>
                  <span>S Block/Parry</span>
                  <span>J/Z Light</span>
                  <span>K/X Launcher/Slam</span>
                  <span>L/C Surge</span>
                </div>
              )}
              <div className="font-mono-num text-slate-300 shrink-0">
                Lifetime Kills: {records.lifetimeKills.toLocaleString()} · Max Combo: {records.bestCombo}x
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Roguelike Level-Up Draft Modal (or Waiting for Online Partner) */}
      {gameState === 'DRAFT_PICK' && !hud.draftPrompt && hud.draftWaitingSlot && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#0e1118] border border-slate-800 rounded-xl p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold text-sky-400">
              Level {hud.level} Upgrade
            </p>
            <h2 className="font-display text-3xl font-extrabold text-white mt-1">
              Player {hud.draftWaitingSlot} Selecting Upgrade
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Combat resumes once your partner picks a Tome, Relic, or Technique.
            </p>
          </div>
        </div>
      )}

      {gameState === 'DRAFT_PICK' && hud.draftPrompt && (
        <div className="absolute inset-0 flex items-center justify-center p-4 md:p-6 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-[#0e1118] border border-slate-800 rounded-xl p-6 md:p-7 shadow-2xl">
            <div className="flex items-baseline justify-between border-b border-slate-800 pb-4">
              <div>
                <p
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: hud.draftPrompt.playerColorHex }}
                >
                  Player {hud.draftPrompt.playerSlot} ({hud.draftPrompt.playerColorName}) · Level {hud.draftPrompt.level}
                </p>
                <h2 className="font-display text-3xl font-extrabold text-white mt-0.5">
                  Choose an Upgrade
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono-num">
                Press 1, 2, or 3 (or click)
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {hud.draftPrompt.options.map((opt, idx) => {
                const rarityCol = RARITY_COLORS[opt.rarity];
                return (
                  <button
                    key={opt.perk.id}
                    type="button"
                    onClick={() => engineRef.current?.selectDraftChoice(idx)}
                    className="text-left bg-slate-900/85 hover:bg-slate-800/90 border rounded-lg p-4 flex flex-col justify-between transition-all cursor-pointer"
                    style={{ borderColor: rarityCol }}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider mb-2">
                        <span style={{ color: rarityCol }}>{opt.rarity}</span>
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
                    <div className="mt-4 pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs font-mono-num">
                      <span className="text-slate-400">[{idx + 1}] Select</span>
                      <span style={{ color: rarityCol }}>Equip</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stage Clear Banner */}
      {gameState === 'STAGE_CLEAR' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="bg-[#0e1118]/90 backdrop-blur-md border border-emerald-500/50 rounded-xl px-8 py-5 text-center shadow-2xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-400">
              Stage {hud.waveOrStage} Complete
            </p>
            <h2 className="font-display text-4xl font-extrabold text-white mt-0.5">
              {hud.stageTitle} Cleared
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Advancing to Stage {hud.waveOrStage + 1} · +20% Vitality Restored
            </p>
          </div>
        </div>
      )}

      {/* PvP Round Over Banner */}
      {gameState === 'ROUND_OVER' && hud.roundWinnerSlot && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="bg-[#0e1118]/90 backdrop-blur-md border border-slate-700 rounded-xl px-8 py-5 text-center shadow-2xl">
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
              Score: {hud.players[0]?.pvpWins ?? 0} - {hud.players[1]?.pvpWins ?? 0}
            </p>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {gameState === 'PAUSED' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#0e1118] border border-slate-800 rounded-xl p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white">
              {isOnlineSession ? 'Online Match Menu' : 'Game Paused'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {isPvpHud
                ? `${isOnlineSession ? 'Online' : 'Local'} PvP · Round ${hud.pvpRound}`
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
                className="w-full py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                {isOnlineSession ? 'Resume View' : 'Resume Fight'}
              </button>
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
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#0e1118] border border-slate-800 rounded-xl p-6 md:p-8 shadow-2xl">
            {summary.mode === 'pvp' && summary.pvpWinnerSlot ? (
              <>
                <div className="border-b border-slate-800 pb-4">
                  <p className="text-xs font-medium text-slate-400">
                    Local PvP · {summary.stageTitle}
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
              </>
            ) : (
              <>
                <div className="border-b border-slate-800 pb-4">
                  <p className="text-xs font-medium text-rose-400">
                    {summary.mode === 'roguelike' || summary.mode === 'coop_roguelike'
                      ? `${summary.mode === 'coop_roguelike' ? 'Co-Op ' : ''}Roguelike · Stage ${summary.waveOrStage} (Lv.${summary.finalLevel ?? 1})`
                      : summary.mode === 'survival' || summary.mode === 'coop_survival'
                        ? `${summary.mode === 'coop_survival' ? 'Co-Op ' : ''}Survival · Wave ${summary.waveOrStage}`
                        : `${summary.mode === 'coop_story' ? 'Co-Op ' : ''}Story · Stage ${summary.waveOrStage} (${summary.stageTitle})`}
                  </p>
                  <h2 className="font-display text-4xl font-extrabold text-white mt-0.5">
                    Fighter Down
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
                </div>
              </>
            )}

            {summary.mode !== 'pvp' && (
              <div className="mt-2 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                {authUser ? (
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
                      : submissionMessage || 'Ready to post run.'}
                  </span>
                ) : (
                  <span className="text-slate-400">
                    Sign in to post verified runs to global leaderboards.
                  </span>
                )}

                <div className="flex items-center gap-2">
                  {!authUser && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleSignIn(summary)}
                      className="py-1.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {authBusy ? 'Signing In...' : 'Sign In & Post'}
                    </button>
                  )}
                  {authUser && submissionState === 'error' && (
                    <button
                      type="button"
                      onClick={() => void handleSubmitRun(summary)}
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

      <LeaderboardModal
        open={leaderboardOpen}
        initialCategory={leaderboardCategory}
        isSignedIn={Boolean(authUser)}
        profile={profile}
        authBusy={authBusy}
        onClose={() => setLeaderboardOpen(false)}
        onSignIn={() => void handleSignIn(gameState === 'GAME_OVER' ? summary : null)}
        onSignOut={() => void handleSignOut()}
        onProfileUpdated={(updated) => setProfile(updated)}
      />
    </div>
  );
}

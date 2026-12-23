import {
  ArrowLeft,
  Coins,
  Crown,
  FastForward,
  Heart,
  HelpCircle,
  Lock,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine } from '../game/audio';
import { getBossCatalogEntry } from '../game/bossCatalog';
import { getBossThemeTrack } from '../game/musicTracks';
import type { FighterAction } from '../game/types';
import { RigCache, drawRigToCanvas } from '../rendering/canvas2dRigAdapter';
import {
  BENCH_SLOTS,
  BOARD_COLS,
  BOARD_ROWS,
  CHESS_TRAITS,
  PLAYER_COLS,
  TARGET_VICTORY_ROUND,
  computeActiveSynergies,
  computeRoundIncome,
  createBattleState,
  generateEnemyWave,
  getChessUnitDef,
  getCreatorBonusGold,
  getTeamCap,
  getUnitSellValue,
  loadVectorChessRecords,
  mergeTriples,
  rollShopOffers,
  saveVectorChessRecords,
  stepBattle,
  type BattleState,
  type BattleUnit,
  type ChessRole,
  type ChessRosterUnit,
  type ChessShopOffer,
  type VectorChessMode,
  type VectorChessRecords,
} from '../game/vectorChessLogic';

import { CpuAutoPlayToggle, useCpuAutoPlay } from './CpuAutoPlayToggle';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
  runScaledSubsteps,
} from '../game/modeShellChrome';
import { buildModeGlassPanelStyle, getModeGlassVars } from '../game/menuColorSystem';

const VC_ACCENT_HEX = '#fbbf24';
const VC_SECONDARY_HEX = '#f59e0b';

interface VectorChessShellProps {
  audio: AudioEngine | null;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onNextTrack?: () => void;
  onExitToMenu: () => void;
  demoMode?: boolean;
}

type ChessPhase = 'prep' | 'battle' | 'round_end' | 'game_over' | 'victory';

interface RoundReport {
  outcome: 'victory' | 'defeat' | 'draw';
  hpDelta: number;
  income: ReturnType<typeof computeRoundIncome>;
  mvpName: string;
  mvpDamage: number;
}

const ROLE_ICON_LABEL: Record<ChessRole, string> = {
  vanguard: 'SHD',
  striker: 'BLD',
  ranger: 'RNG',
  mystic: 'ARC',
};

const COST_BORDER: Record<1 | 2 | 3 | 4, string> = {
  1: 'border-slate-500/70',
  2: 'border-emerald-400/70',
  3: 'border-sky-400/75',
  4: 'border-amber-400/85',
};

const COST_BG: Record<1 | 2 | 3 | 4, string> = {
  1: 'bg-slate-800/85',
  2: 'bg-emerald-950/60',
  3: 'bg-sky-950/60',
  4: 'bg-amber-950/55',
};

function makeUid(): string {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function colorToHex(c: number): string {
  return `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
}

function findFreeBenchSlot(roster: ChessRosterUnit[]): number {
  for (let i = 0; i < BENCH_SLOTS; i++) {
    if (!roster.some((u) => u.benchSlot === i)) return i;
  }
  return -1;
}

function findFreeBoardTile(roster: ChessRosterUnit[]): { col: number; row: number } | null {
  const preferredCols = [2, 1, 0];
  const preferredRows = [1, 2, 0, 3];
  for (const col of preferredCols) {
    for (const row of preferredRows) {
      if (!roster.some((u) => u.col === col && u.row === row)) {
        return { col, row };
      }
    }
  }
  return null;
}

function createStarterRoster(mode: VectorChessMode): {
  roster: ChessRosterUnit[];
  shop: ChessShopOffer[];
  enemyWave: ChessRosterUnit[];
} {
  const starterShop = rollShopOffers(1, Math.random, 'init');
  const tile = { col: 2, row: 1 };
  const starterBossId = starterShop[0]?.bossId ?? 'shoeonhead';
  const roster: ChessRosterUnit[] = [
    {
      uid: makeUid(),
      bossId: starterBossId,
      star: 1,
      col: tile.col,
      row: tile.row,
      benchSlot: -1,
    },
  ];
  const enemyWave = generateEnemyWave(1, mode);
  return { roster, shop: starterShop, enemyWave };
}

function drawRoleGlyph(ctx: CanvasRenderingContext2D, role: ChessRole, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (role === 'vanguard') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.85, y - r * 0.45);
    ctx.lineTo(x + r * 0.65, y + r * 0.45);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.65, y + r * 0.45);
    ctx.lineTo(x - r * 0.85, y - r * 0.45);
    ctx.closePath();
    ctx.stroke();
  } else if (role === 'striker') {
    ctx.moveTo(x - r * 0.75, y + r * 0.75);
    ctx.lineTo(x + r * 0.75, y - r * 0.75);
    ctx.moveTo(x - r * 0.15, y - r * 0.55);
    ctx.lineTo(x + r * 0.55, y + r * 0.15);
    ctx.stroke();
  } else if (role === 'ranger') {
    ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      const ox = Math.cos(a) * r;
      const oy = Math.sin(a) * r;
      const ix = Math.cos(a + Math.PI / 4) * (r * 0.35);
      const iy = Math.sin(a + Math.PI / 4) * (r * 0.35);
      if (i === 0) ctx.moveTo(x + ox, y + oy);
      else ctx.lineTo(x + ox, y + oy);
      ctx.lineTo(x + ix, y + iy);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function VectorChessShell({
  audio,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  onNextTrack,
  onExitToMenu,
  demoMode = false,
}: VectorChessShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const exitConfirmRef = useRef(false);
  exitConfirmRef.current = exitConfirmOpen;
  const reducedFlashingRef = useRef(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;
  const [mode, setMode] = useState<VectorChessMode>('3v3');
  const [phase, setPhase] = useState<ChessPhase>('prep');
  const [round, setRound] = useState(1);
  const [endless, setEndless] = useState(false);
  const [playerHp, setPlayerHp] = useState(100);
  const [gold, setGold] = useState(10);
  const [streak, setStreak] = useState(0);
  const [shopLocked, setShopLocked] = useState(false);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [mergeBanner, setMergeBanner] = useState<string | null>(null);
  const [roundReport, setRoundReport] = useState<RoundReport | null>(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [records, setRecords] = useState<VectorChessRecords>(() => loadVectorChessRecords());

  const initialPack = useMemo(() => createStarterRoster('3v3'), []);
  const [roster, setRoster] = useState<ChessRosterUnit[]>(initialPack.roster);
  const [shop, setShop] = useState<ChessShopOffer[]>(initialPack.shop);
  const [enemyWave, setEnemyWave] = useState<ChessRosterUnit[]>(initialPack.enemyWave);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const rigCacheRef = useRef<RigCache>(new RigCache());
  const sizeRef = useRef<{ w: number; h: number }>({ w: 960, h: 460 });
  const boardMetricsRef = useRef<{ ox: number; oy: number; cellW: number; cellH: number }>({
    ox: 40,
    oy: 24,
    cellW: 140,
    cellH: 100,
  });

  const battleRef = useRef<BattleState | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const chessClock = useGameClockControl({
    modeId: 'vector_chess',
    paused,
    isRunActive: phase === 'prep' || phase === 'battle' || phase === 'round_end',
    demoMode,
    onAutoPause: () => setPaused(true),
  });
  const speedRef = chessClock.speedRef;
  const phaseRef = useRef<ChessPhase>(phase);
  phaseRef.current = phase;
  const rosterRef = useRef(roster);
  rosterRef.current = roster;
  const enemyRef = useRef(enemyWave);
  enemyRef.current = enemyWave;
  const selectedUidRef = useRef(selectedUid);
  selectedUidRef.current = selectedUid;
  const lastSpecialSfxMsRef = useRef(0);
  const lastCritSfxMsRef = useRef(0);
  const lastHitSfxMsRef = useRef(0);

  const showHowToPlayRef = useRef(showHowToPlay);
  showHowToPlayRef.current = showHowToPlay;

  // Duck SFX slightly during Vector Chess so music stays front-and-center, and restore on exit
  useEffect(() => {
    audioRef.current?.setSfxDuck(0.38);
    return () => {
      audioRef.current?.setSfxDuck(1.0);
      audioRef.current?.setBossThemeOverride(null);
      applyBodyGameState('title');
    };
  }, []);

  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused,
        isGameOver: phase === 'game_over' || phase === 'victory',
        isRunActive: phase === 'prep' || phase === 'battle' || phase === 'round_end',
      }),
    );
  }, [phase, paused]);

  const teamCap = getTeamCap(mode);
  const boardUnits = useMemo(() => roster.filter((u) => u.col >= 0 && u.row >= 0), [roster]);
  const benchUnits = useMemo(() => roster.filter((u) => u.benchSlot >= 0), [roster]);
  const playerSynergies = useMemo(() => computeActiveSynergies(boardUnits), [boardUnits]);
  const enemySynergies = useMemo(() => computeActiveSynergies(enemyWave), [enemyWave]);
  const selectedUnit = useMemo(() => roster.find((u) => u.uid === selectedUid) ?? null, [roster, selectedUid]);

  const showMergeToast = useCallback((text: string) => {
    setMergeBanner(text);
    window.setTimeout(() => {
      setMergeBanner((curr) => (curr === text ? null : curr));
    }, 2400);
  }, []);

  const resetRun = useCallback((nextMode: VectorChessMode = mode) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    battleRef.current = null;
    const fresh = createStarterRoster(nextMode);
    setMode(nextMode);
    setPhase('prep');
    setRound(1);
    setEndless(false);
    setPlayerHp(100);
    setGold(10);
    setStreak(0);
    setShopLocked(false);
    setSelectedUid(null);
    setRoundReport(null);
    setRoster(fresh.roster);
    setShop(fresh.shop);
    setEnemyWave(fresh.enemyWave);
    setMergeBanner(null);
    audioRef.current?.setBossThemeOverride(null);
  }, [mode]);

  // Capture-phase Escape shortcut using unified peeling hierarchy
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        const hasNested = showHowToPlayRef.current || Boolean(selectedUidRef.current);
        const action = resolveModeEscapeAction({
          hasNestedOverlay: hasNested,
          exitConfirmOpen: exitConfirmRef.current,
          paused: pausedRef.current,
          isRunActive: phaseRef.current === 'prep' || phaseRef.current === 'battle' || phaseRef.current === 'round_end',
          demoMode,
        });
        if (action === 'close_nested') {
          if (showHowToPlayRef.current) setShowHowToPlay(false);
          else if (selectedUidRef.current) setSelectedUid(null);
        } else if (action === 'cancel_exit_confirm') {
          setExitConfirmOpen(false);
        } else if (action === 'pause') {
          setPaused(true);
        } else if (action === 'resume') {
          setPaused(false);
        } else {
          onExitToMenu();
        }
      } else if (
        e.code === 'KeyD' &&
        phaseRef.current === 'prep' &&
        !showHowToPlayRef.current &&
        !pausedRef.current
      ) {
        // Quick reroll hotkey
        const el = document.getElementById('vc-reroll-btn');
        if (el) el.click();
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [onExitToMenu, demoMode]);

  // Canvas resize observer
  useEffect(() => {
    const wrap = canvasWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const updateSize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(360, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w, h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const padX = Math.max(18, Math.floor(w * 0.04));
      const padY = Math.max(16, Math.floor(h * 0.05));
      const cellW = (w - padX * 2) / BOARD_COLS;
      const cellH = (h - padY * 2) / BOARD_ROWS;
      boardMetricsRef.current = { ox: padX, oy: padY, cellW, cellH };
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const drawUnitToken = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      radius: number,
      opts: {
        name: string;
        accentHex: string;
        primaryColor: number;
        role: ChessRole;
        star: 1 | 2 | 3;
        team: 'player' | 'enemy';
        hpRatio: number;
        bossId: string;
        rigKey: string;
        shieldRatio: number;
        manaRatio: number;
        hitFlash: number;
        specialFlash: number;
        faintProgress: number;
        selected: boolean;
        attacking?: boolean;
        timeSec: number;
        dt: number;
      },
    ) => {
      const alpha = Math.max(0, 1 - opts.faintProgress);
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const starMul = opts.star === 3 ? 1.18 : opts.star === 2 ? 1.09 : 1;
      const scale = starMul * (1 - opts.faintProgress * 0.35);
      const r = radius * scale;

      const entry = getBossCatalogEntry(opts.bossId);
      const isPaperCutout = Boolean(entry?.southParkSpec);

      // Ground contact shadow + team base ring
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.72, r * 0.92, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = opts.selected
        ? '#fde047'
        : opts.specialFlash > 0
          ? '#fde047'
          : opts.team === 'player'
            ? '#38bdf8'
            : '#fb7185';
      ctx.lineWidth = opts.selected || opts.specialFlash > 0 ? 3.2 : opts.star === 3 ? 2.8 : 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.7, r * 0.88, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (entry) {
        // Real in-game boss rig standing inside the tactical tile
        const feetY = cy + r * 0.68;
        const facing: 1 | -1 = opts.team === 'player' ? 1 : -1;
        const targetRigScale = Math.max(0.62, Math.min(1.18, (radius / 32) * 0.84 * starMul));
        const cached = rigCacheRef.current.getBossRig(
          opts.rigKey,
          entry,
          cx,
          feetY,
          facing,
          targetRigScale,
          false,
        );
        const action: FighterAction =
          opts.specialFlash > 0
            ? 'special'
            : opts.hitFlash > 0
              ? 'hitstun'
              : opts.attacking
                ? 'light1'
                : 'idle';
        drawRigToCanvas(ctx, {
          rig: cached.rig,
          x: cx,
          y: feetY,
          facing,
          action,
          actionProgress: opts.attacking || opts.specialFlash > 0 ? 0.5 : 0,
          runPhase: 0,
          vy: 0,
          time: opts.timeSec,
          dt: opts.dt,
          appearance: cached.appearance,
          flashWhite: opts.hitFlash > 0 && !reducedFlashingRef.current,
          glowAlpha: isPaperCutout ? 0 : reducedFlashingRef.current ? 0.08 : 0.28,
        });
      } else {
        // Safe fallback monogram token if a custom boss ID is missing
        const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.12, cx, cy, r);
        const showFlash = opts.hitFlash > 0 && !reducedFlashingRef.current;
        const baseHex = showFlash ? '#ffffff' : colorToHex(opts.primaryColor);
        grad.addColorStop(0, showFlash ? '#fef9c3' : opts.accentHex);
        grad.addColorStop(0.68, baseHex);
        grad.addColorStop(1, '#090d16');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = opts.team === 'player' ? '#38bdf8' : '#fb7185';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        const initials = opts.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() ?? '')
          .join('');
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.max(12, Math.round(r * 0.45))}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials || 'B', cx, cy);
      }

      // Role glyph badge top-right
      drawRoleGlyph(ctx, opts.role, cx + r * 0.72, cy - r * 0.62, Math.max(7, r * 0.23), '#f8fafc');

      // Star badges above head
      const starsText = '★'.repeat(opts.star);
      ctx.font = `800 ${Math.max(10, Math.round(r * 0.32))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = opts.star === 3 ? '#fde047' : opts.star === 2 ? '#e2e8f0' : '#fbbf24';
      ctx.fillText(starsText, cx, cy - r - 12);

      // HP + Shield + Mana bars below base ring
      const bw = Math.max(46, r * 2.05);
      const bx = cx - bw / 2;
      const by = cy + r * 0.86;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 10);
      ctx.fillStyle = opts.team === 'player' ? '#22c55e' : '#ef4444';
      ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, opts.hpRatio)), 5);
      if (opts.shieldRatio > 0) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(bx, by, bw * Math.min(1, opts.shieldRatio), 2.5);
      }
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx, by + 6, bw * Math.max(0, Math.min(1, opts.manaRatio)), 2.5);

      // Name label
      ctx.font = `700 ${Math.max(9, Math.round(radius * 0.28))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
      const shortName = opts.name.length > 13 ? `${opts.name.slice(0, 12)}…` : opts.name;
      ctx.fillText(shortName, cx, by + 16);

      ctx.restore();
    },
    [],
  );

  // Finish battle round handler
  const resolveBattleOutcome = useCallback(
    (battle: BattleState) => {
      const outcome = battle.outcome === 'ongoing' ? 'draw' : battle.outcome;
      const currentRound = round;
      const currentRoster = rosterRef.current;
      const currentBoard = currentRoster.filter((u) => u.col >= 0 && u.row >= 0);
      const activeSyn = computeActiveSynergies(currentBoard);
      const creatorBonus = getCreatorBonusGold(activeSyn);

      let mvpName = 'Squad';
      let mvpDamage = 0;
      for (const u of battle.units) {
        if (u.team === 'player' && u.totalDamageDealt > mvpDamage) {
          mvpDamage = u.totalDamageDealt;
          mvpName = u.name;
        }
      }

      const enemySurvivors = battle.units.filter((u) => u.team === 'enemy' && u.alive).length;
      const won = outcome === 'victory';
      const hpDelta = won ? 0 : -(6 + currentRound * 2 + enemySurvivors * 4);
      const nextHp = Math.max(0, playerHp + hpDelta);
      const nextStreak = won ? Math.max(1, streak + 1) : streak <= 0 ? streak - 1 : -1;
      const income = computeRoundIncome(won, Math.abs(nextStreak), gold, creatorBonus);

      setPlayerHp(nextHp);
      setStreak(nextStreak);
      setGold((g) => g + income.total);
      setRoundReport({ outcome, hpDelta, income, mvpName, mvpDamage });

      const updatedRecords: VectorChessRecords = {
        bestRound: Math.max(records.bestRound, currentRound),
        bestStreak: Math.max(records.bestStreak, nextStreak > 0 ? nextStreak : 0),
        wins3v3: records.wins3v3 + (won && mode === '3v3' && currentRound === TARGET_VICTORY_ROUND ? 1 : 0),
        wins5v5: records.wins5v5 + (won && mode === '5v5' && currentRound === TARGET_VICTORY_ROUND ? 1 : 0),
        totalClashes: records.totalClashes + 1,
      };
      setRecords(updatedRecords);
      saveVectorChessRecords(updatedRecords);

      if (won) {
        if (!mutedRef.current) audioRef.current?.playStageClear();
      } else if (!mutedRef.current) {
        audioRef.current?.playImpact(true, false);
      }

      if (nextHp <= 0) {
        setPhase('game_over');
      } else if (won && currentRound >= TARGET_VICTORY_ROUND && !endless) {
        setPhase('victory');
      } else {
        setPhase('round_end');
      }
    },
    [endless, gold, mode, playerHp, records, round, streak],
  );

  // Main render + battle RAF loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frame = (now: number) => {
      const dtRaw = lastFrameRef.current ? (now - lastFrameRef.current) / 1000 : 1 / 60;
      lastFrameRef.current = now;
      const dt = Math.min(0.05, Math.max(0.001, dtRaw));

      const battle = battleRef.current;
      if (!pausedRef.current && phaseRef.current === 'battle' && battle && battle.outcome === 'ongoing') {
        let totalSpecials = 0;
        let totalCrits = 0;
        let totalHits = 0;
        runScaledSubsteps(dt, speedRef.current, 0.025, (slice) => {
          if (battle.outcome !== 'ongoing') return;
          const ev = stepBattle(battle, slice);
          totalSpecials += ev.specials;
          totalCrits += ev.crits;
          totalHits += ev.hits;
        });
        if (!mutedRef.current) {
          if (totalSpecials > 0 && now - lastSpecialSfxMsRef.current >= 220) {
            lastSpecialSfxMsRef.current = now;
            audioRef.current?.playSpecial();
          } else if (totalCrits > 0 && now - lastCritSfxMsRef.current >= 140) {
            lastCritSfxMsRef.current = now;
            audioRef.current?.playImpact(true, true);
          } else if (
            totalHits > 0 &&
            now - lastHitSfxMsRef.current >= 180 &&
            Math.random() < 0.45
          ) {
            lastHitSfxMsRef.current = now;
            audioRef.current?.playImpact(false, false);
          }
        }
        if (battle.outcome !== 'ongoing') {
          resolveBattleOutcome(battle);
        }
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { w, h } = sizeRef.current;
      const { ox, oy, cellW, cellH } = boardMetricsRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep arena backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#07111e');
      bgGrad.addColorStop(0.5, '#0b1424');
      bgGrad.addColorStop(1, '#190b17');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Draw 6x4 tactical chess tiles
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          const tx = ox + c * cellW;
          const ty = oy + r * cellH;
          const isPlayerSide = c < PLAYER_COLS;
          const isAlt = (r + c) % 2 === 0;
          ctx.fillStyle = isPlayerSide
            ? isAlt
              ? 'rgba(14, 46, 74, 0.72)'
              : 'rgba(10, 32, 54, 0.72)'
            : isAlt
              ? 'rgba(66, 20, 38, 0.72)'
              : 'rgba(46, 14, 28, 0.72)';
          ctx.fillRect(tx + 2, ty + 2, cellW - 4, cellH - 4);
          ctx.strokeStyle = isPlayerSide ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 113, 133, 0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx + 2, ty + 2, cellW - 4, cellH - 4);

          if (phaseRef.current === 'prep' && isPlayerSide && selectedUidRef.current) {
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(tx + 5, ty + 5, cellW - 10, cellH - 10);
            ctx.setLineDash([]);
          }
        }
      }

      // Glowing center frontline divider
      const midX = ox + PLAYER_COLS * cellW;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX, oy);
      ctx.lineTo(midX, oy + BOARD_ROWS * cellH);
      ctx.stroke();

      const tokenRadius = Math.min(cellW, cellH) * 0.27;
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);

      if (battle && phaseRef.current !== 'prep') {
        // Synergy link arcs between living allied units sharing an active trait
        for (const u of battle.units) {
          if (!u.alive || u.team !== 'player') continue;
          for (const ally of battle.units) {
            if (!ally.alive || ally.team !== 'player' || ally.uid <= u.uid) continue;
            const shared = u.traits.find(
              (tr) => ally.traits.includes(tr) && battle.playerSynergies.some((s) => s.trait.id === tr && s.tier > 0),
            );
            if (!shared) continue;
            ctx.save();
            ctx.strokeStyle = CHESS_TRAITS[shared].color;
            ctx.globalAlpha = 0.14 + pulse * 0.08;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ox + u.x * cellW, oy + u.y * cellH);
            ctx.lineTo(ox + ally.x * cellW, oy + ally.y * cellH);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Shockwave rings
        for (const sw of battle.shockwaves) {
          const t = Math.min(1, sw.age / sw.ttl);
          ctx.save();
          ctx.strokeStyle = sw.color;
          ctx.globalAlpha = (1 - t) * 0.85;
          ctx.lineWidth = 3.5 * (1 - t) + 1;
          ctx.beginPath();
          ctx.arc(ox + sw.x * cellW, oy + sw.y * cellH, sw.radius * Math.min(cellW, cellH), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Units sorted by Y
        const sorted = [...battle.units].sort((a: BattleUnit, b: BattleUnit) => a.y - b.y);
        for (const u of sorted) {
          const lungeAmt = u.lungeTimer > 0 ? Math.sin((u.lungeTimer / 0.18) * Math.PI) : 0;
          const cx = ox + (u.x + u.lungeDx * lungeAmt) * cellW;
          const cy = oy + (u.y + u.lungeDy * lungeAmt) * cellH;
          drawUnitToken(ctx, cx, cy, tokenRadius, {
            bossId: u.bossId,
            rigKey: `battle:${u.uid}`,
            name: u.name,
            accentHex: u.accentHex,
            primaryColor: u.primaryColor,
            role: u.role,
            star: u.star,
            team: u.team,
            hpRatio: u.hp / Math.max(1, u.maxHp),
            shieldRatio: u.shield / Math.max(1, u.maxHp),
            manaRatio: u.mana / Math.max(1, u.maxMana),
            hitFlash: u.hitFlash,
            specialFlash: u.specialFlash,
            faintProgress: u.faintProgress,
            selected: false,
            attacking: u.lungeTimer > 0,
            timeSec: now * 0.001,
            dt,
          });
        }

        // Projectiles
        for (const p of battle.projectiles) {
          const px = ox + p.x * cellW;
          const py = oy + p.y * cellH;
          ctx.save();
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = p.isSpecial ? 14 : 8;
          ctx.beginPath();
          ctx.arc(px, py, p.isSpecial ? 8 : 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Damage/Crit/Special popups
        for (const pop of battle.popups) {
          const t = Math.min(1, pop.age / pop.ttl);
          ctx.save();
          ctx.globalAlpha = 1 - t * t;
          ctx.font = `900 ${pop.big ? 16 : 12}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#020617';
          ctx.fillText(pop.text, ox + pop.x * cellW + 1, oy + pop.y * cellH + 1);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, ox + pop.x * cellW, oy + pop.y * cellH);
          ctx.restore();
        }
      } else {
        // Prep formation view
        const pBoard = rosterRef.current.filter((u) => u.col >= 0 && u.row >= 0);
        const pSyn = computeActiveSynergies(pBoard);
        for (const u of pBoard) {
          const defA = getChessUnitDef(u.bossId);
          if (!defA) continue;
          for (const other of pBoard) {
            if (other.uid <= u.uid) continue;
            const defB = getChessUnitDef(other.bossId);
            if (!defB) continue;
            const shared = defA.traits.find(
              (tr) => defB.traits.includes(tr) && pSyn.some((s) => s.trait.id === tr && s.tier > 0),
            );
            if (!shared) continue;
            ctx.save();
            ctx.strokeStyle = CHESS_TRAITS[shared].color;
            ctx.globalAlpha = 0.22 + pulse * 0.14;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(ox + (u.col + 0.5) * cellW, oy + (u.row + 0.5) * cellH);
            ctx.lineTo(ox + (other.col + 0.5) * cellW, oy + (other.row + 0.5) * cellH);
            ctx.stroke();
            ctx.restore();
          }
        }

        for (const u of pBoard) {
          const def = getChessUnitDef(u.bossId);
          if (!def) continue;
          drawUnitToken(ctx, ox + (u.col + 0.5) * cellW, oy + (u.row + 0.5) * cellH, tokenRadius, {
            bossId: u.bossId,
            rigKey: `prep_p:${u.uid}`,
            name: def.name,
            accentHex: def.accentHex,
            primaryColor: def.primaryColor,
            role: def.role,
            star: u.star,
            team: 'player',
            hpRatio: 1,
            shieldRatio: 0,
            manaRatio: 0.2,
            hitFlash: 0,
            specialFlash: 0,
            faintProgress: 0,
            selected: selectedUidRef.current === u.uid,
            timeSec: now * 0.001,
            dt,
          });
        }

        for (const u of enemyRef.current) {
          const def = getChessUnitDef(u.bossId);
          if (!def) continue;
          drawUnitToken(ctx, ox + (u.col + 0.5) * cellW, oy + (u.row + 0.5) * cellH, tokenRadius, {
            bossId: u.bossId,
            rigKey: `prep_e:${u.uid}`,
            name: def.name,
            accentHex: def.accentHex,
            primaryColor: def.primaryColor,
            role: def.role,
            star: u.star,
            team: 'enemy',
            hpRatio: 1,
            shieldRatio: 0,
            manaRatio: 0.2,
            hitFlash: 0,
            specialFlash: 0,
            faintProgress: 0,
            selected: false,
            timeSec: now * 0.001,
            dt,
          });
        }

        // Subtle side labels
        ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
        ctx.fillText('YOUR FORMATION (CLICK TO PLACE / SWAP)', ox + 8, oy + 14);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(253, 164, 175, 0.72)';
        ctx.fillText('INCOMING BOSS SQUAD', ox + BOARD_COLS * cellW - 8, oy + 14);
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    lastFrameRef.current = 0;
    rafRef.current = requestAnimationFrame(frame);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [drawUnitToken, resolveBattleOutcome]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'prep') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { ox, oy, cellW, cellH } = boardMetricsRef.current;
    const col = Math.floor((x - ox) / cellW);
    const row = Math.floor((y - oy) / cellH);
    if (col < 0 || col >= PLAYER_COLS || row < 0 || row >= BOARD_ROWS) {
      setSelectedUid(null);
      return;
    }

    const occupant = roster.find((u) => u.col === col && u.row === row);
    if (!selectedUid) {
      if (occupant) setSelectedUid(occupant.uid);
      return;
    }
    const sel = roster.find((u) => u.uid === selectedUid);
    if (!sel) {
      setSelectedUid(null);
      return;
    }
    if (occupant && occupant.uid === sel.uid) {
      setSelectedUid(null);
      return;
    }

    const isSelOnBoard = sel.col >= 0 && sel.row >= 0;
    if (!occupant && !isSelOnBoard && boardUnits.length >= teamCap) {
      showMergeToast(`Squad cap reached (${boardUnits.length}/${teamCap}) — swap or sell a unit!`);
      return;
    }

    setRoster((prev) =>
      prev.map((u) => {
        if (u.uid === sel.uid) {
          return { ...u, col, row, benchSlot: -1 };
        }
        if (occupant && u.uid === occupant.uid) {
          return {
            ...u,
            col: sel.col,
            row: sel.row,
            benchSlot: sel.benchSlot,
          };
        }
        return u;
      }),
    );
    setSelectedUid(null);
    if (!muted) audioRef.current?.playPickup('xp');
  };

  const handleBenchClick = (slotIndex: number) => {
    if (phase !== 'prep') return;
    const occupant = roster.find((u) => u.benchSlot === slotIndex);
    if (!selectedUid) {
      if (occupant) setSelectedUid(occupant.uid);
      return;
    }
    const sel = roster.find((u) => u.uid === selectedUid);
    if (!sel || (occupant && occupant.uid === sel.uid)) {
      setSelectedUid(null);
      return;
    }
    setRoster((prev) =>
      prev.map((u) => {
        if (u.uid === sel.uid) return { ...u, col: -1, row: -1, benchSlot: slotIndex };
        if (occupant && u.uid === occupant.uid) {
          return { ...u, col: sel.col, row: sel.row, benchSlot: sel.benchSlot };
        }
        return u;
      }),
    );
    setSelectedUid(null);
    if (!muted) audioRef.current?.playPickup('xp');
  };

  const handleBuyOffer = (offer: ChessShopOffer) => {
    if (phase !== 'prep' || offer.sold) return;
    const def = getChessUnitDef(offer.bossId);
    if (!def) return;
    if (gold < def.cost) {
      showMergeToast(`Need ${def.cost}g to draft ${def.name}`);
      return;
    }

    // Allow purchase if it immediately triggers a 3-of-a-kind merge even with full bench
    const ownedStar1 = roster.filter((u) => u.bossId === offer.bossId && u.star === 1).length;
    const freeBench = findFreeBenchSlot(roster);
    const canAutoDeploy = boardUnits.length < teamCap ? findFreeBoardTile(roster) : null;
    if (ownedStar1 < 2 && freeBench === -1 && !canAutoDeploy) {
      showMergeToast('Bench & board are full — sell or merge first!');
      return;
    }

    const newUnit: ChessRosterUnit = {
      uid: makeUid(),
      bossId: offer.bossId,
      star: 1,
      col: canAutoDeploy ? canAutoDeploy.col : -1,
      row: canAutoDeploy ? canAutoDeploy.row : -1,
      benchSlot: canAutoDeploy ? -1 : Math.max(0, freeBench),
    };

    const merged = mergeTriples([...roster, newUnit]);
    setGold((g) => g - def.cost);
    setRoster(merged.roster);
    setShop((prev) => prev.map((o) => (o.offerId === offer.offerId ? { ...o, sold: true } : o)));
    if (!muted) {
      audioRef.current?.unlock();
    }
    if (merged.merges.length > 0) {
      const m = merged.merges[merged.merges.length - 1];
      const mDef = getChessUnitDef(m.bossId);
      showMergeToast(`MERGE! ${mDef?.name ?? 'Boss'} upgraded to ★${m.newStar}!`);
      if (!muted) audioRef.current?.playLevelUp();
    } else if (!muted) {
      audioRef.current?.playPickup('heal');
    }
  };

  const handleReroll = () => {
    if (phase !== 'prep') return;
    if (gold < 2) {
      showMergeToast('Need 2g to reroll shop');
      return;
    }
    setGold((g) => g - 2);
    setShopLocked(false);
    setShop(rollShopOffers(round, Math.random, `rr_${Date.now()}`));
    if (!muted) audioRef.current?.playWhoosh(1.15, 0.25);
  };

  const handleSellSelected = () => {
    if (phase !== 'prep' || !selectedUnit) return;
    const value = getUnitSellValue(selectedUnit.bossId, selectedUnit.star);
    setRoster((prev) => prev.filter((u) => u.uid !== selectedUnit.uid));
    setGold((g) => g + value);
    setSelectedUid(null);
    if (!muted) audioRef.current?.playPickup('xp');
  };

  const handleAutoFill = () => {
    if (phase !== 'prep') return;
    setRoster((prev) => {
      const next = prev.map((u) => ({ ...u }));
      let onBoard = next.filter((u) => u.col >= 0 && u.row >= 0).length;
      const benched = next
        .filter((u) => u.benchSlot >= 0)
        .sort((a, b) => b.star - a.star || (getChessUnitDef(b.bossId)?.cost ?? 1) - (getChessUnitDef(a.bossId)?.cost ?? 1));
      for (const u of benched) {
        if (onBoard >= teamCap) break;
        const tile = findFreeBoardTile(next);
        if (!tile) break;
        u.col = tile.col;
        u.row = tile.row;
        u.benchSlot = -1;
        onBoard++;
      }
      return next;
    });
    if (!muted) audioRef.current?.playWhoosh(1.0, 0.2);
  };

  const handleStartClash = () => {
    if (phase !== 'prep') return;
    if (boardUnits.length === 0) {
      showMergeToast('Deploy at least 1 boss to clash!');
      return;
    }
    setSelectedUid(null);
    battleRef.current = createBattleState(boardUnits, enemyWave, round, Date.now() & 0xfffff);
    setPhase('battle');
    const leadBoss = enemyWave[0]?.bossId ?? boardUnits[0]?.bossId;
    if (audioRef.current) {
      audioRef.current.unlock();
      if (leadBoss) {
        const leadDef = getChessUnitDef(leadBoss);
        audioRef.current.setBossThemeOverride(
          getBossThemeTrack(leadBoss, 'story', leadDef?.name),
        );
      }
    }
    if (!muted) audioRef.current?.playWaveTransition(true);
  };

  const handleNextRound = (enterEndless = false) => {
    if (enterEndless) setEndless(true);
    const nextRound = round + 1;
    battleRef.current = null;
    setRound(nextRound);
    setEnemyWave(generateEnemyWave(nextRound, mode));
    if (!shopLocked) {
      setShop(rollShopOffers(nextRound, Math.random, `r${nextRound}`));
    } else {
      setShopLocked(false);
    }
    setRoundReport(null);
    setPhase('prep');
  };

  const ownedCopyCount = useCallback(
    (bossId: string) => roster.filter((u) => u.bossId === bossId && u.star === 1).length,
    [roster],
  );

  // CPU Auto-Play loop: buy affordable units, auto-fill squad, clash, and advance rounds.
  useEffect(() => {
    if (!cpuEnabled) return;
    if (phase === 'prep') {
      const id = window.setTimeout(() => {
        const affordableOffer = shop.find((o) => {
          if (o.sold) return false;
          const def = getChessUnitDef(o.bossId);
          if (!def || gold < def.cost) return false;
          const copies = roster.filter((u) => u.bossId === o.bossId && u.star === 1).length;
          const hasBoardSpace = boardUnits.length < teamCap;
          const hasBenchSpace = findFreeBenchSlot(roster) !== -1;
          return copies >= 2 || hasBoardSpace || (hasBenchSpace && copies >= 1);
        });
        if (affordableOffer) {
          handleBuyOffer(affordableOffer);
          return;
        }
        if (boardUnits.length < teamCap && benchUnits.length > 0) {
          handleAutoFill();
          return;
        }
        if (boardUnits.length > 0) {
          handleStartClash();
        }
      }, 650);
      return () => window.clearTimeout(id);
    }
    if (phase === 'round_end') {
      const id = window.setTimeout(() => handleNextRound(false), 1700);
      return () => window.clearTimeout(id);
    }
    if (phase === 'victory') {
      const id = window.setTimeout(() => handleNextRound(true), 2200);
      return () => window.clearTimeout(id);
    }
    if (phase === 'game_over') {
      const id = window.setTimeout(() => resetRun(mode), 2200);
      return () => window.clearTimeout(id);
    }
  });

  return (
    <div
      data-sv-menu-overlay="true"
      style={getModeGlassVars(VC_ACCENT_HEX, { secondaryHex: VC_SECONDARY_HEX }) as React.CSSProperties}
      className="sv-home-atmosphere fixed inset-0 z-30 flex flex-col bg-[#060a14] text-slate-100 select-none overflow-hidden"
    >
      <ModeShellHeader
        modeTitle="Vector Chess"
        phaseLabel={`R${round}${!endless && round <= TARGET_VICTORY_ROUND ? `/${TARGET_VICTORY_ROUND}` : ' ∞'} · HP ${playerHp} · ${gold}g`}
        demoMode={demoMode}
        paused={paused}
        canPause={true}
        onExit={() => {
          const runActive = phase === 'prep' || phase === 'battle' || phase === 'round_end';
          if (runActive && !demoMode) {
            setPaused(true);
            setExitConfirmOpen(true);
            return;
          }
          onExitToMenu();
        }}
        onTogglePause={() => setPaused((p) => !p)}
        speedValue={chessClock.speed}
        speedSupport={chessClock.speedSupport}
        onSpeedClick={chessClock.cycleSpeed}
        cpuAutoPlay={cpuEnabled}
        onToggleCpuAutoPlay={setCpuEnabled}
        cpuDisabled={demoMode}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        onOpenHelp={() => setShowHowToPlay(true)}
        helpLabel="How to Play Vector Chess"
        accentHex={VC_ACCENT_HEX}
        extraCenterSlot={
          <div className="flex rounded-lg border border-slate-700/90 overflow-hidden text-[11px] font-bold">
            {(['3v3', '5v5'] as VectorChessMode[]).map((m) => (
              <button
                key={m}
                type="button"
                disabled={phase === 'battle'}
                onClick={() => resetRun(m)}
                className={`px-2 py-1 cursor-pointer transition-colors disabled:opacity-50 ${
                  mode === m
                    ? 'bg-sky-500/25 text-sky-200'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        }
      />

      {/* Main Middle Layout: Synergies Sidebar + Tactical Canvas */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Left Synergy Rail */}
        <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#080d18]/90 p-3 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto">
          <div className="hidden lg:flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-slate-800/70">
            <span>Squad Traits</span>
            <span className={boardUnits.length === teamCap ? 'text-emerald-300' : 'text-amber-300'}>
              {boardUnits.length}/{teamCap}
            </span>
          </div>
          {playerSynergies.map((syn) => {
            const active = syn.tier > 0;
            return (
              <div
                key={syn.trait.id}
                className={`min-w-[145px] lg:min-w-0 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  syn.tier === 2
                    ? 'bg-amber-950/35 border-amber-400/70'
                    : syn.tier === 1
                      ? 'bg-slate-800/80 border-sky-400/55'
                      : 'bg-slate-900/50 border-slate-800/80 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: syn.trait.color }}
                    />
                    <span className="text-[11px] font-bold truncate text-slate-100">
                      {syn.trait.label}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-200 shrink-0">
                    {syn.count}/{syn.tier === 2 ? syn.trait.thresholds[1] : syn.trait.thresholds[active ? 1 : 0]}
                  </span>
                </div>
                <div className="text-[10px] text-slate-300/90 mt-0.5 leading-snug">
                  {syn.tier === 2
                    ? syn.trait.bonuses[1]
                    : syn.tier === 1
                      ? syn.trait.bonuses[0]
                      : `(${syn.trait.thresholds[0]}) ${syn.trait.bonuses[0]}`}
                </div>
              </div>
            );
          })}
          {streak !== 0 && (
            <div className="hidden lg:block mt-auto pt-2 border-t border-slate-800/70 text-[11px] text-slate-300">
              <span className={streak > 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                {streak > 0 ? `🔥 ${streak} Win Streak` : `⚡ ${Math.abs(streak)} Loss Streak`}
              </span>
            </div>
          )}
        </aside>

        {/* Live Tactical Arena Canvas */}
        <div ref={canvasWrapRef} className="relative flex-1 min-h-[260px] bg-[#060a14]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className={`block w-full h-full touch-none select-none ${phase === 'prep' ? 'cursor-pointer' : 'cursor-default'}`}
          />

          {/* Merge / Warning Toast */}
          {mergeBanner && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-amber-500/90 text-slate-950 font-black text-xs tracking-wide shadow-lg flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{mergeBanner}</span>
            </div>
          )}

          {/* Enemy active trait chips top-right */}
          <div className="pointer-events-none absolute bottom-2 right-3 flex flex-wrap gap-1 justify-end max-w-[45%]">
            {enemySynergies
              .filter((s) => s.tier > 0)
              .map((s) => (
                <span
                  key={s.trait.id}
                  className="px-2 py-0.5 rounded bg-rose-950/85 border border-rose-500/50 text-[10px] font-bold text-rose-100"
                >
                  FOE {s.trait.shortLabel} {s.count}
                </span>
              ))}
          </div>

          {/* Round End / Victory / Game Over Modal Overlay */}
          {(phase === 'round_end' || phase === 'victory' || phase === 'game_over') && roundReport && (
            <div className="absolute inset-0 bg-[#050811]/72 backdrop-blur-sm flex items-center justify-center p-4">
              <div
                style={buildModeGlassPanelStyle(phase === 'game_over' ? '#fb7185' : VC_ACCENT_HEX, {
                  secondaryHex: phase === 'game_over' ? '#f43f5e' : VC_SECONDARY_HEX,
                }) as React.CSSProperties}
                className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-md rounded-2xl border overflow-hidden text-center"
              >
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${phase === 'game_over' ? '#fb7185' : VC_ACCENT_HEX} 50%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
                <div className="p-5">
                <div
                  className={`text-2xl font-black tracking-wide uppercase ${
                    phase === 'game_over'
                      ? 'text-rose-400'
                      : phase === 'victory'
                        ? 'text-amber-300'
                        : roundReport.outcome === 'victory'
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                  }`}
                >
                  {phase === 'game_over'
                    ? 'Squad Defeated'
                    : phase === 'victory'
                      ? 'Grandmaster Champion!'
                      : roundReport.outcome === 'victory'
                        ? `Round ${round} Cleared!`
                        : `Round ${round} Lost`}
                </div>
                <div className="mt-2 text-xs text-slate-300">
                  MVP: <span className="font-bold text-amber-200">{roundReport.mvpName}</span> (
                  {roundReport.mvpDamage.toLocaleString()} DMG)
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-mono bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-left">
                  <span className="text-slate-400">Base + Win</span>
                  <span className="text-right text-amber-200">
                    +{roundReport.income.base + roundReport.income.winBonus}g
                  </span>
                  <span className="text-slate-400">Streak Bonus</span>
                  <span className="text-right text-amber-200">+{roundReport.income.streakBonus}g</span>
                  <span className="text-slate-400">Interest</span>
                  <span className="text-right text-amber-200">+{roundReport.income.interest}g</span>
                  <span className="text-slate-400">Creator Dividend</span>
                  <span className="text-right text-orange-300">+{roundReport.income.creatorBonus}g</span>
                  <span className="text-slate-200 font-bold border-t border-slate-700 pt-1">
                    Total Earned
                  </span>
                  <span className="text-right text-amber-300 font-bold border-t border-slate-700 pt-1">
                    +{roundReport.income.total}g
                  </span>
                  {roundReport.hpDelta < 0 && (
                    <>
                      <span className="text-rose-300">HP Lost</span>
                      <span className="text-right text-rose-400 font-bold">{roundReport.hpDelta}</span>
                    </>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-center gap-2">
                  {phase === 'game_over' && (
                    <button
                      type="button"
                      onClick={() => resetRun(mode)}
                      className="h-10 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wide cursor-pointer"
                    >
                      Play Again
                    </button>
                  )}
                  {phase === 'victory' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleNextRound(true)}
                        className="h-10 px-4 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-white text-xs font-black uppercase cursor-pointer"
                      >
                        Endless Mode ∞
                      </button>
                      <button
                        type="button"
                        onClick={() => resetRun(mode)}
                        className="h-10 px-4 rounded-xl bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold cursor-pointer"
                      >
                        New Run
                      </button>
                    </>
                  )}
                  {phase === 'round_end' && (
                    <button
                      type="button"
                      onClick={() => handleNextRound(false)}
                      className="h-10 px-6 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black uppercase tracking-wide cursor-pointer"
                    >
                      Next Round →
                    </button>
                  )}
                </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Dock: Bench + 5-Card Boss Shop + Controls */}
      <footer
        style={{
          ...getModeGlassVars(VC_ACCENT_HEX, { secondaryHex: VC_SECONDARY_HEX }),
          borderColor: `${VC_ACCENT_HEX}38`,
        } as React.CSSProperties}
        className="sv-surface-glass border-t px-3 py-2.5 shrink-0 flex flex-col gap-2 backdrop-blur-md"
      >
        {/* Bench & Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Bench
            </span>
            {Array.from({ length: BENCH_SLOTS }).map((_, slotIdx) => {
              const unit = benchUnits.find((u) => u.benchSlot === slotIdx);
              const def = unit ? getChessUnitDef(unit.bossId) : null;
              const isSelected = unit?.uid === selectedUid;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  disabled={phase !== 'prep'}
                  onClick={() => handleBenchClick(slotIdx)}
                  className={`h-11 min-w-[92px] max-w-[110px] px-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-60 ${
                    isSelected
                      ? 'bg-sky-900/70 border-sky-400'
                      : unit && def
                        ? `${COST_BG[def.cost]} ${COST_BORDER[def.cost]}`
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {unit && def ? (
                    <>
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                        <span className="truncate text-slate-100">{def.name}</span>
                        <span className="text-amber-300 shrink-0">{'★'.repeat(unit.star)}</span>
                      </div>
                      <div className="text-[9px] text-slate-300/80 font-mono">
                        {ROLE_ICON_LABEL[def.role]} · {def.traits.map((t) => CHESS_TRAITS[t].shortLabel).join('/')}
                      </div>
                    </>
                  ) : (
                    <span className="text-[10px] text-slate-600 font-mono">Slot {slotIdx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {selectedUnit && phase === 'prep' && (
              <button
                type="button"
                onClick={handleSellSelected}
                className="h-9 px-3 rounded-lg bg-rose-950/75 border border-rose-500/70 hover:bg-rose-900/80 text-rose-100 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sell +{getUnitSellValue(selectedUnit.bossId, selectedUnit.star)}g</span>
              </button>
            )}
            <button
              type="button"
              disabled={phase !== 'prep'}
              onClick={handleAutoFill}
              className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400/70 text-slate-200 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <Wand2 className="w-3.5 h-3.5 text-sky-300" />
              <span>Auto-Fill</span>
            </button>
            <button
              type="button"
              disabled={phase !== 'prep'}
              onClick={() => setShopLocked((l) => !l)}
              className={`h-9 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-45 ${
                shopLocked
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
              title="Keep current shop next round"
            >
              {shopLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
            <button
              id="vc-reroll-btn"
              type="button"
              disabled={phase !== 'prep' || gold < 2}
              onClick={handleReroll}
              className="h-9 px-3 rounded-lg bg-slate-900 border border-amber-500/50 hover:border-amber-400 text-amber-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reroll 2g</span>
            </button>
            <button
              type="button"
              disabled={phase !== 'prep'}
              onClick={handleStartClash}
              className="h-9 px-5 rounded-lg bg-gradient-to-r from-sky-500 to-fuchsia-500 hover:from-sky-400 hover:to-fuchsia-400 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-45"
            >
              <Swords className="w-4 h-4" />
              <span>Clash!</span>
            </button>
          </div>
        </div>

        {/* 5-Card Boss Shop */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {shop.map((offer) => {
            const def = getChessUnitDef(offer.bossId);
            if (!def) return null;
            const copies = ownedCopyCount(offer.bossId);
            const mergeHint = copies >= 2 ? 'MERGE ★2!' : copies === 1 ? 'PAIR' : null;
            const canAfford = gold >= def.cost && !offer.sold && phase === 'prep';
            return (
              <button
                key={offer.offerId}
                type="button"
                disabled={!canAfford}
                onClick={() => handleBuyOffer(offer)}
                className={`relative rounded-xl border px-2.5 py-2 text-left transition-transform cursor-pointer disabled:cursor-not-allowed ${
                  offer.sold
                    ? 'bg-slate-950/60 border-slate-800/50 opacity-35'
                    : `${COST_BG[def.cost]} ${COST_BORDER[def.cost]} hover:-translate-y-0.5`
                }`}
              >
                {mergeHint && !offer.sold && (
                  <span
                    className={`absolute -top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      copies >= 2 ? 'bg-amber-400 text-slate-950' : 'bg-sky-500/90 text-slate-950'
                    }`}
                  >
                    {mergeHint}
                  </span>
                )}
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black text-slate-50 truncate">{def.name}</span>
                  <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
                    {offer.sold ? 'SOLD' : `${def.cost}g`}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-slate-950/70 text-[9px] font-mono text-slate-200">
                    {ROLE_ICON_LABEL[def.role]}
                  </span>
                  {def.traits.map((tr) => (
                    <span
                      key={tr}
                      className="px-1.5 py-0.5 rounded text-[9px] font-bold text-slate-950"
                      style={{ backgroundColor: CHESS_TRAITS[tr].color }}
                    >
                      {CHESS_TRAITS[tr].shortLabel}
                    </span>
                  ))}
                </div>
                <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-slate-300/85">
                  <span>HP {def.baseHp}</span>
                  <span>ATK {def.baseAtk}</span>
                </div>
              </button>
            );
          })}
        </div>
      </footer>

      {/* How to Play Guide Modal */}
      {showHowToPlay && (
        <div
          data-sv-menu-overlay="true"
          data-gamepad-autofocus="true"
          className="fixed inset-0 z-50 bg-[#04070f]/78 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowHowToPlay(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="vc-howto-title"
            style={buildModeGlassPanelStyle(VC_ACCENT_HEX, { secondaryHex: VC_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="h-0.5 w-full shrink-0"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${VC_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-700/60 bg-slate-950/50 shrink-0">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-300" />
                <h2 id="vc-howto-title" className="text-sm font-black uppercase tracking-wider text-slate-100">
                  How to Play — Vector Chess
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close How to Play"
                onClick={() => setShowHowToPlay(false)}
                className="h-8 w-8 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-slate-200 leading-relaxed">
              {/* Game Loop */}
              <section>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-sky-300 mb-2">
                  The Core Game Loop
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="font-bold text-amber-200 mb-0.5">1. Draft from the Shop</div>
                    <p className="text-slate-300">
                      Spend gold on the 5 boss cards at the bottom. Higher rounds unlock stronger 3g and 4g bosses from all 324 STRIKEVECTOR bosses.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="font-bold text-sky-200 mb-0.5">2. Deploy & Position</div>
                    <p className="text-slate-300">
                      Click a boss on the board or bench, then click any blue tile (left 3 columns) to place or swap. Use <span className="font-semibold text-white">Auto-Fill</span> to quickly deploy up to your 3v3 or 5v5 cap.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="font-bold text-fuchsia-200 mb-0.5">3. Clash Automatically</div>
                    <p className="text-slate-300">
                      Hit <span className="font-semibold text-white">CLASH!</span> to start the round. Units move, attack, charge Mana, and fire signature specials on their own. Toggle <span className="font-semibold text-white">1× / 2×</span> speed anytime.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="font-bold text-emerald-200 mb-0.5">4. Earn, Scale & Win</div>
                    <p className="text-slate-300">
                      Keep your HP above 0 and beat <span className="font-semibold text-white">Round 10</span> to claim Grandmaster Victory — then push further in <span className="font-semibold text-white">Endless Mode ∞</span>!
                    </p>
                  </div>
                </div>
              </section>

              {/* Star Merging & Economy */}
              <section className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3">
                  <h3 className="text-[11px] font-black uppercase tracking-wider text-amber-300 mb-1.5">
                    ★ Star Merging (Upgrades)
                  </h3>
                  <p className="text-slate-300">
                    Collecting <span className="font-bold text-white">3 identical bosses</span> automatically merges them into a stronger <span className="text-amber-300 font-bold">★2</span> unit (massive HP & ATK boost). Three ★2 copies merge into a giant <span className="text-amber-300 font-bold">★3</span> boss! Watch for <span className="px-1 rounded bg-sky-500/30 text-sky-200 font-bold text-[10px]">PAIR</span> and <span className="px-1 rounded bg-amber-400/90 text-slate-950 font-bold text-[10px]">MERGE ★2!</span> badges in the shop.
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3">
                  <h3 className="text-[11px] font-black uppercase tracking-wider text-emerald-300 mb-1.5">
                    Gold & Economy Tips
                  </h3>
                  <ul className="space-y-1 text-slate-300">
                    <li>• <span className="text-white font-semibold">Base Income:</span> +5g every round (+1g for winning).</li>
                    <li>• <span className="text-white font-semibold">Interest:</span> +1g per 10g saved (up to +4g).</li>
                    <li>• <span className="text-white font-semibold">Streaks:</span> Win or lose streaks pay +1g to +3g.</li>
                    <li>• <span className="text-white font-semibold">Lock & Reroll:</span> Reroll for 2g (<kbd className="px-1 rounded bg-slate-800 border border-slate-600 text-[10px]">D</kbd>) or lock the shop to hold cards for next round.</li>
                  </ul>
                </div>
              </section>

              {/* Synergy Traits */}
              <section>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-fuchsia-300 mb-2">
                  Synergy Traits (2 / 4 Unique Bosses)
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {Object.values(CHESS_TRAITS).map((trait) => (
                    <div
                      key={trait.id}
                      className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 flex items-start gap-2"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                        style={{ backgroundColor: trait.color }}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-100 text-[11px]">
                          {trait.label}{' '}
                          <span className="text-slate-400 font-mono font-normal">({trait.shortLabel})</span>
                        </div>
                        <div className="text-[10px] text-slate-300">
                          <span className="text-sky-300 font-mono">({trait.thresholds[0]})</span> {trait.bonuses[0]}
                        </div>
                        <div className="text-[10px] text-amber-200/90">
                          <span className="text-amber-300 font-mono">({trait.thresholds[1]})</span> {trait.bonuses[1]}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Roles & Shortcuts */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-300">
                <div>
                  <span className="font-bold text-slate-100">Roles: </span>
                  <span className="font-mono text-sky-200">SHD</span> Vanguard (front tank) ·{' '}
                  <span className="font-mono text-rose-200">BLD</span> Striker (melee DPS) ·{' '}
                  <span className="font-mono text-emerald-200">RNG</span> Ranger (backline) ·{' '}
                  <span className="font-mono text-fuchsia-200">ARC</span> Mystic (AoE special)
                </div>
                <div className="shrink-0 font-mono text-[10px] text-slate-400">
                  <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">D</kbd> Reroll ·{' '}
                  <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">Esc</kbd> Close / Menu
                </div>
              </section>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 bg-[#080d1a] flex items-center justify-between shrink-0">
              <span className="text-[11px] text-slate-400">
                Tip: Put <span className="text-slate-200 font-semibold">SHD</span> tanks in column 3 (frontline) and <span className="text-slate-200 font-semibold">RNG / ARC</span> in column 1!
              </span>
              <button
                type="button"
                data-gamepad-initial="true"
                onClick={() => setShowHowToPlay(false)}
                className="sv-btn-bevel h-9 px-5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black uppercase tracking-wide cursor-pointer"
              >
                Got It!
              </button>
            </div>
          </div>
        </div>
      )}

      <ModePauseOverlay
        open={paused}
        modeTitle="Vector Chess"
        accentHex={VC_ACCENT_HEX}
        phaseLabel={`Round ${round} · HP ${playerHp} · ${gold}g · Best R${records.bestRound}`}
        isRunActive={phase === 'prep' || phase === 'battle' || phase === 'round_end'}
        pauseReason={chessClock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => setPaused(false)}
        onRestart={() => {
          setPaused(false);
          resetRun(mode);
        }}
        restartLabel="Restart Run"
        onExit={() => {
          setPaused(false);
          setExitConfirmOpen(false);
          onExitToMenu();
        }}
        speedValue={chessClock.speed}
        speedSupport={chessClock.speedSupport}
        onChangeSpeed={chessClock.setSpeed}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        onNextTrack={onNextTrack}
        reducedFlashing={reducedFlashing}
        onToggleReducedFlashing={onToggleReducedFlashing}
      />
    </div>
  );
}

import { ArrowLeft, Music2, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine } from '../game/audio';
import { BOSS_CATALOG } from '../game/bossCatalog';
import { getBossThemeTrack } from '../game/musicTracks';
import type { FighterAction } from '../game/types';
import { RigCache, drawRigToCanvas } from '../rendering/canvas2dRigAdapter';
import {
  LANE_COLORS,
  LANE_KEYS_LABEL,
  TIMING_WINDOWS,
  buildRhythmChartFromTrack,
  computeRhythmGrade,
  getFeaturedRhythmBosses,
  judgeTimingOffset,
  scoreForJudgment,
  type RhythmChart,
  type RhythmDifficulty,
  type RhythmGrade,
  type RhythmJudgment,
  type RhythmLane,
} from '../game/rhythmLogic';
import { loadRhythmScores, saveRhythmScore } from '../lib/crossModeProfile';
import { CpuAutoPlayToggle, useCpuAutoPlay } from './CpuAutoPlayToggle';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';
import { buildModeGlassPanelStyle, getModeGlassVars } from '../game/menuColorSystem';

const RB_ACCENT_HEX = '#e879f9';
const RB_SECONDARY_HEX = '#a855f7';

interface RhythmBossShellProps {
  initialBossId?: string | null;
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

type Phase = 'select' | 'playing' | 'results';

interface RunStats {
  score: number;
  combo: number;
  maxCombo: number;
  perfects: number;
  greats: number;
  goods: number;
  misses: number;
  playerHp: number;
  maxPlayerHp: number;
  grade: RhythmGrade;
}

const KEY_TO_LANE: Record<string, RhythmLane> = {
  d: 0,
  arrowleft: 0,
  f: 1,
  arrowdown: 1,
  j: 2,
  arrowup: 2,
  k: 3,
  arrowright: 3,
};

export function RhythmBossShell({
  initialBossId,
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
}: RhythmBossShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const pausedAtRef = useRef<number | null>(null);
  const exitConfirmRef = useRef(false);
  const reducedFlashingRef = useRef(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;
  exitConfirmRef.current = exitConfirmOpen;
  const cpuEnabledRef = useRef<boolean>(cpuEnabled);
  cpuEnabledRef.current = cpuEnabled;
  const presets = useMemo(() => getFeaturedRhythmBosses(), []);
  const [phase, setPhase] = useState<Phase>('select');
  const [difficulty, setDifficulty] = useState<RhythmDifficulty>('normal');
  const [selectedBossId, setSelectedBossId] = useState<string>(
    () => initialBossId ?? presets[0]?.boss.id ?? 'shoeonhead',
  );
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Creators' | 'Anime' | 'Dark Souls' | 'Gaming'>('All');
  const [scoresMap, setScoresMap] = useState(() => loadRhythmScores());
  const [stats, setStats] = useState<RunStats>({
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    greats: 0,
    goods: 0,
    misses: 0,
    playerHp: 100,
    maxPlayerHp: 100,
    grade: 'C',
  });
  const [lastJudgment, setLastJudgment] = useState<{ label: RhythmJudgment; id: number } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [laneFlash, setLaneFlash] = useState<[number, number, number, number]>([0, 0, 0, 0]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 1080, h: 580 });
  const hitBurstsRef = useRef<
    Array<{ lane: RhythmLane; color: string; age: number; maxAge: number; label: RhythmJudgment }>
  >([]);
  const chartRef = useRef<RhythmChart | null>(null);
  const startTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const statsRef = useRef<RunStats>(stats);
  const laneFlashRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const judgmentSeqRef = useRef(0);
  const rigCacheRef = useRef<RigCache>(new RigCache());
  const duelAnimRef = useRef({
    bossHit: 0,
    bossFlash: 0,
    bossTaunt: 0,
    playerSwing: 0,
    playerHit: 0,
  });

  const selectedEntry = useMemo(() => {
    const foundPreset = presets.find((p) => p.boss.id === selectedBossId);
    if (foundPreset) return foundPreset;
    const anyBoss = BOSS_CATALOG.find((b) => b.id === selectedBossId);
    if (anyBoss) {
      const tr = getBossThemeTrack(anyBoss.id, anyBoss.modes[0] ?? 'story', anyBoss.name);
      if (tr) return { boss: anyBoss, track: tr, category: 'Gaming' as const };
    }
    return presets[0];
  }, [presets, selectedBossId]);
  const selectedEntryRef = useRef(selectedEntry);
  selectedEntryRef.current = selectedEntry;

  const stopMusic = useCallback(() => {
    audio?.setBossThemeOverride(null);
    audio?.unlockMenuMusic();
  }, [audio]);

  const togglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      if (next) {
        pausedAtRef.current = performance.now();
      } else if (pausedAtRef.current !== null) {
        startTimeRef.current += performance.now() - pausedAtRef.current;
        pausedAtRef.current = null;
      }
      return next;
    });
  }, []);

  const clock = useGameClockControl({
    modeId: 'rhythm_boss',
    locked: true,
    paused,
    isRunActive: phase === 'playing',
    demoMode,
    onAutoPause: () => {
      if (!pausedRef.current) {
        pausedAtRef.current = performance.now();
        setPaused(true);
      }
    },
  });

  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused,
        isGameOver: phase === 'results',
        isRunActive: phase === 'playing',
      }),
    );
  }, [phase, paused]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      stopMusic();
      applyBodyGameState('title');
    };
  }, [stopMusic]);

  const finishSong = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopMusic();
    const cur = statsRef.current;
    const grade = computeRhythmGrade(cur.perfects, cur.greats, cur.goods, cur.misses);
    const finalStats = { ...cur, grade };
    statsRef.current = finalStats;
    setStats(finalStats);
    const chart = chartRef.current;
    if (chart) {
      setScoresMap(saveRhythmScore(chart.trackId, finalStats.score, finalStats.maxCombo, grade));
    }
    setPhase('results');
  }, [stopMusic]);

  const triggerLane = useCallback((lane: RhythmLane) => {
    const chart = chartRef.current;
    if (!chart) return;
    laneFlashRef.current[lane] = 1;
    setLaneFlash([...laneFlashRef.current] as [number, number, number, number]);

    const nowSec = (performance.now() - startTimeRef.current) / 1000;
    let bestIdx = -1;
    let bestDiff = 99;
    for (let i = 0; i < chart.notes.length; i += 1) {
      const n = chart.notes[i];
      if (n.hit || n.missed || n.lane !== lane) continue;
      const diff = Math.abs(n.timeSec - nowSec);
      if (diff <= TIMING_WINDOWS.GOOD && diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) return;

    const note = chart.notes[bestIdx];
    const j = judgeTimingOffset(bestDiff);
    if (!j) return;

    note.hit = true;
    const cur = statsRef.current;
    const nextCombo = cur.combo + 1;
    const gained = scoreForJudgment(j, cur.combo);
    const next: RunStats = {
      ...cur,
      score: cur.score + gained,
      combo: nextCombo,
      maxCombo: Math.max(cur.maxCombo, nextCombo),
      perfects: cur.perfects + (j === 'PERFECT' ? 1 : 0),
      greats: cur.greats + (j === 'GREAT' ? 1 : 0),
      goods: cur.goods + (j === 'GOOD' ? 1 : 0),
      playerHp: Math.min(cur.maxPlayerHp, cur.playerHp + (j === 'PERFECT' ? 2 : 0)),
    };
    statsRef.current = next;
    setStats(next);
    judgmentSeqRef.current += 1;
    setLastJudgment({ label: j, id: judgmentSeqRef.current });
    hitBurstsRef.current.push({
      lane,
      color: j === 'PERFECT' ? '#fde047' : LANE_COLORS[lane],
      age: 0,
      maxAge: 0.34,
      label: j,
    });
    if (hitBurstsRef.current.length > 24) {
      hitBurstsRef.current.splice(0, hitBurstsRef.current.length - 24);
    }
    duelAnimRef.current.bossHit = j === 'PERFECT' ? 0.24 : 0.16;
    duelAnimRef.current.bossFlash = j === 'PERFECT' ? 0.12 : 0.06;
    duelAnimRef.current.playerSwing = 0.2;
    audio?.playImpact(j === 'PERFECT', j === 'PERFECT');
  }, [audio]);

  const startDuelWithEntry = useCallback(
    (entry: (typeof presets)[number] | undefined) => {
      if (!entry) return;
      const chart = buildRhythmChartFromTrack(entry.boss, entry.track, difficulty, 2);
      chartRef.current = chart;
      const initStats: RunStats = {
        score: 0,
        combo: 0,
        maxCombo: 0,
        perfects: 0,
        greats: 0,
        goods: 0,
        misses: 0,
        playerHp: 100,
        maxPlayerHp: 100,
        grade: 'C',
      };
      statsRef.current = initStats;
      setStats(initStats);
      setLastJudgment(null);
      setElapsedSec(0);
      laneFlashRef.current = [0, 0, 0, 0];
      hitBurstsRef.current = [];
      startTimeRef.current = performance.now();
      pausedAtRef.current = null;
      setPaused(false);
      setExitConfirmOpen(false);
      setSelectedBossId(entry.boss.id);
      setPhase('playing');

      audio?.unlock();
      audio?.unlockMenuMusic();
      audio?.setBossThemeOverride(entry.track);
    },
    [difficulty, audio],
  );

  const startDuel = useCallback(() => {
    startDuelWithEntry(selectedEntry);
  }, [selectedEntry, startDuelWithEntry]);

  const demoStartedRef = useRef(false);
  useEffect(() => {
    if (!demoMode || demoStartedRef.current || presets.length === 0) return;
    demoStartedRef.current = true;
    const pick = presets[Math.floor(Math.random() * presets.length)] ?? presets[0];
    startDuelWithEntry(pick);
  }, [demoMode, presets, startDuelWithEntry]);

  useEffect(() => {
    if (!demoMode || phase !== 'results' || presets.length === 0) return;
    const id = window.setTimeout(() => {
      const pick = presets[Math.floor(Math.random() * presets.length)] ?? presets[0];
      startDuelWithEntry(pick);
    }, 1800);
    return () => window.clearTimeout(id);
  }, [demoMode, phase, presets, startDuelWithEntry]);

  // Keyboard listener for 4-lane play & unified Escape peeling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        const action = resolveModeEscapeAction({
          hasNestedOverlay: false,
          exitConfirmOpen: exitConfirmRef.current,
          paused: pausedRef.current,
          isRunActive: phase === 'playing',
          demoMode,
        });
        if (action === 'cancel_exit_confirm') {
          setExitConfirmOpen(false);
        } else if (action === 'pause' || action === 'resume') {
          togglePause();
        } else {
          stopMusic();
          if (phase === 'playing' || phase === 'results') {
            setPaused(false);
            setPhase('select');
          } else {
            onExitToMenu();
          }
        }
        return;
      }
      if (phase !== 'playing' || pausedRef.current) return;
      const lane = KEY_TO_LANE[e.key.toLowerCase()];
      if (lane !== undefined) {
        e.preventDefault();
        triggerLane(lane);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, demoMode, togglePause, triggerLane, stopMusic, onExitToMenu]);

  // Main imperative Canvas loop for full-viewport, DPR-sharp 60fps 4-lane highway
  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    const chart = chartRef.current;
    if (!canvas || !wrap || !chart) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncSize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(360, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvasSizeRef.current = { w, h };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);

    const approachSec = difficulty === 'easy' ? 1.55 : difficulty === 'normal' ? 1.25 : 0.98;
    let lastFrameSec = 0;

    const tick = () => {
      if (pausedRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const nowSec = (performance.now() - startTimeRef.current) / 1000;
      const dt = Math.max(0.001, Math.min(0.06, nowSec - lastFrameSec));
      lastFrameSec = nowSec;
      setElapsedSec(nowSec);

      // CPU Auto-Play: hit notes right on the beat window.
      if (cpuEnabledRef.current) {
        for (const n of chart.notes) {
          if (!n.hit && !n.missed && Math.abs(n.timeSec - nowSec) <= 0.042) {
            triggerLane(n.lane);
          }
        }
      }

      // Mark missed notes passing strike window
      let missedNow = false;
      for (const n of chart.notes) {
        if (!n.hit && !n.missed && nowSec - n.timeSec > TIMING_WINDOWS.GOOD) {
          n.missed = true;
          missedNow = true;
          const cur = statsRef.current;
          const next: RunStats = {
            ...cur,
            combo: 0,
            misses: cur.misses + 1,
            playerHp: Math.max(0, cur.playerHp - 6),
          };
          statsRef.current = next;
          setStats(next);
          judgmentSeqRef.current += 1;
          setLastJudgment({ label: 'MISS', id: judgmentSeqRef.current });
          duelAnimRef.current.bossTaunt = 0.36;
          duelAnimRef.current.playerHit = 0.22;
        }
      }
      if (missedNow && statsRef.current.playerHp <= 0) {
        finishSong();
        return;
      }
      if (nowSec >= chart.durationSec) {
        finishSong();
        return;
      }

      // Decay lane flashes & hit bursts
      let laneEnergySum = 0;
      for (let i = 0; i < 4; i += 1) {
        laneFlashRef.current[i] = Math.max(0, laneFlashRef.current[i] - dt * 4.8);
        laneEnergySum += laneFlashRef.current[i];
      }
      const bursts = hitBurstsRef.current;
      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        bursts[i].age += dt;
        if (bursts[i].age >= bursts[i].maxAge) bursts.splice(i, 1);
      }
      const da = duelAnimRef.current;
      da.bossHit = Math.max(0, da.bossHit - dt);
      da.bossFlash = Math.max(0, da.bossFlash - dt);
      da.bossTaunt = Math.max(0, da.bossTaunt - dt);
      da.playerSwing = Math.max(0, da.playerSwing - dt);
      da.playerHit = Math.max(0, da.playerHit - dt);

      const { w: W, h: H } = canvasSizeRef.current;
      const trackW = Math.min(Math.max(360, W * 0.54), 760);
      const laneW = trackW / 4;
      const trackX = (W - trackW) / 2;
      const strikeY = H - Math.max(58, Math.min(92, H * 0.13));

      // Background with beat-reactive stage lighting!
      const beatFrac = (nowSec * (chart.bpm / 60)) % 1;
      const pulse = Math.pow(1 - beatFrac, 3);
      ctx.fillStyle = '#060a14';
      ctx.fillRect(0, 0, W, H);

      const topGlow = ctx.createRadialGradient(
        W / 2,
        H * 0.16,
        20,
        W / 2,
        H * 0.16,
        Math.max(W, H) * 0.52 + pulse * 90,
      );
      topGlow.addColorStop(0, `${chart.accentHex}${Math.round(38 + pulse * 44).toString(16).padStart(2, '0')}`);
      topGlow.addColorStop(0.5, `${chart.accentHex}12`);
      topGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, H);

      // Flanking beat-reactive equalizer wings (fill wide screen sides with stage energy!)
      const sideMargin = Math.max(0, trackX - 24);
      if (sideMargin > 48) {
        const barCount = Math.min(18, Math.max(8, Math.floor(sideMargin / 18)));
        const barGap = sideMargin / barCount;
        const barW = Math.max(5, barGap * 0.6);
        for (let i = 0; i < barCount; i += 1) {
          const phaseOffset = i * 0.45 + nowSec * 5.2;
          const distFade = 1 - i / barCount;
          const amp =
            (0.18 + 0.52 * pulse + laneEnergySum * 0.08) *
            (0.5 + 0.5 * Math.abs(Math.sin(phaseOffset))) *
            (0.45 + 0.55 * distFade);
          const barH = Math.max(10, Math.min(H * 0.72, amp * H * 0.68));
          const by = H / 2 - barH / 2;
          const alphaHex = Math.round(42 + distFade * 70)
            .toString(16)
            .padStart(2, '0');
          ctx.fillStyle = i % 2 === 0 ? `${chart.accentHex}${alphaHex}` : `${LANE_COLORS[i % 4]}${alphaHex}`;
          // Left wing (closest to track = tallest)
          const lx = trackX - 18 - (i + 1) * barGap;
          ctx.fillRect(lx, by, barW, barH);
          // Right wing
          const rx = trackX + trackW + 18 + i * barGap;
          ctx.fillRect(rx, by, barW, barH);
        }
      }

      // Live In-Game Boss (left wing) & Striker (right wing) reacting to the beat!
      const liveEntry = selectedEntryRef.current;
      if (sideMargin > 120 && liveEntry?.boss) {
        const duelFloorY = Math.min(H - 54, H * 0.78);
        const rigScale = Math.max(1.15, Math.min(1.85, sideMargin / 138));
        const beatHop = pulse * 7;

        // Left: Boss Rig facing right toward highway
        const bossX = trackX * 0.5;
        const isBossPaper = Boolean(liveEntry.boss.southParkSpec);
        const bossCached = rigCacheRef.current.getBossRig(
          'rhythm_boss',
          liveEntry.boss,
          bossX,
          duelFloorY,
          1,
          rigScale,
          false,
        );
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(bossX, duelFloorY + 4, 42 * (rigScale / 1.4), 9, 0, 0, Math.PI * 2);
        ctx.fill();
        const bossAction: FighterAction =
          da.bossHit > 0
            ? 'hitstun'
            : da.bossTaunt > 0
              ? 'heavy'
              : 'idle';
        drawRigToCanvas(ctx, {
          rig: bossCached.rig,
          x: bossX,
          y: duelFloorY - beatHop,
          facing: 1,
          action: bossAction,
          actionProgress: da.bossTaunt > 0 ? 0.5 : 0,
          runPhase: 0,
          vy: 0,
          time: nowSec,
          dt,
          appearance: bossCached.appearance,
          flashWhite: da.bossFlash > 0 && !reducedFlashingRef.current,
          glowAlpha: isBossPaper ? 0 : reducedFlashingRef.current ? 0.08 : 0.34 + pulse * 0.14,
        });
        ctx.restore();

        // Right: Striker Rig facing left toward boss
        const playerX = trackX + trackW + (W - (trackX + trackW)) * 0.5;
        const playerCached = rigCacheRef.current.getHeroRig(
          'rhythm_player',
          'rhythm_player',
          playerX,
          duelFloorY,
          -1,
          Math.max(1.05, rigScale * 0.88),
          0x0ea5e9,
          0x38bdf8,
          'player',
        );
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(playerX, duelFloorY + 4, 34 * (rigScale / 1.4), 8, 0, 0, Math.PI * 2);
        ctx.fill();
        const playerAction: FighterAction =
          da.playerHit > 0
            ? 'hitstun'
            : da.playerSwing > 0
              ? 'light1'
              : 'idle';
        drawRigToCanvas(ctx, {
          rig: playerCached.rig,
          x: playerX,
          y: duelFloorY - beatHop * 0.8,
          facing: -1,
          action: playerAction,
          actionProgress: da.playerSwing > 0 ? 0.45 : 0,
          runPhase: 0,
          vy: 0,
          time: nowSec + 0.3,
          dt,
          appearance: playerCached.appearance,
          flashWhite: da.playerHit > 0 && !reducedFlashingRef.current,
          glowAlpha: reducedFlashingRef.current ? 0.08 : 0.3 + pulse * 0.1,
        });
        ctx.restore();
      }

      // Highway bed with subtle vertical gradient
      const bedGrad = ctx.createLinearGradient(0, 0, 0, H);
      bedGrad.addColorStop(0, 'rgba(10, 15, 28, 0.88)');
      bedGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.94)');
      bedGrad.addColorStop(1, 'rgba(20, 30, 52, 0.98)');
      ctx.fillStyle = bedGrad;
      ctx.fillRect(trackX, 0, trackW, H);

      // Boss watermark title at top of highway
      ctx.save();
      ctx.font = `900 ${Math.max(14, Math.min(26, Math.round(trackW * 0.04)))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255,255,255,${0.08 + pulse * 0.07})`;
      ctx.fillText(chart.bossName.toUpperCase(), W / 2, Math.max(36, H * 0.08));
      ctx.font = `600 ${Math.max(10, Math.min(13, Math.round(trackW * 0.02)))}px ui-monospace, monospace`;
      ctx.fillStyle = `rgba(203,213,225,${0.18 + pulse * 0.08})`;
      ctx.fillText(`${chart.bpm} BPM · ${chart.title}`, W / 2, Math.max(54, H * 0.08 + 20));
      ctx.restore();

      // Horizontal beat measure bars
      const beatSec = 60 / chart.bpm;
      const firstBeat = Math.floor(nowSec / beatSec);
      for (let b = firstBeat; b <= firstBeat + 8; b += 1) {
        const bt = b * beatSec - nowSec;
        if (bt < -0.2 || bt > approachSec) continue;
        const by = strikeY - (bt / approachSec) * (strikeY + 28);
        ctx.fillStyle = b % 4 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(148,163,184,0.12)';
        ctx.fillRect(trackX, by, trackW, b % 4 === 0 ? 2.5 : 1);
      }

      // Vertical lane dividers + active flash + receptor pads + key glyphs
      const padH = Math.max(26, Math.min(38, laneW * 0.24));
      for (let lane = 0; lane < 4; lane += 1) {
        const lx = trackX + lane * laneW;
        if (laneFlashRef.current[lane] > 0.02) {
          const laneGrad = ctx.createLinearGradient(0, strikeY, 0, 0);
          const a = Math.round(laneFlashRef.current[lane] * (reducedFlashingRef.current ? 32 : 92))
            .toString(16)
            .padStart(2, '0');
          laneGrad.addColorStop(0, `${LANE_COLORS[lane]}${a}`);
          laneGrad.addColorStop(1, `${LANE_COLORS[lane]}00`);
          ctx.fillStyle = laneGrad;
          ctx.fillRect(lx, 0, laneW, H);
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, H);
        ctx.stroke();

        // Strike receptor pad
        const activeFlash = laneFlashRef.current[lane] > 0.16;
        ctx.fillStyle = activeFlash ? LANE_COLORS[lane] : 'rgba(30,41,59,0.92)';
        ctx.strokeStyle = LANE_COLORS[lane];
        ctx.lineWidth = activeFlash ? 3.5 : 2.5;
        ctx.fillRect(lx + 10, strikeY - padH / 2, laneW - 20, padH);
        ctx.strokeRect(lx + 10, strikeY - padH / 2, laneW - 20, padH);

        // Key glyph inside receptor
        ctx.save();
        ctx.font = `800 ${Math.max(11, Math.min(15, Math.round(laneW * 0.1)))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = activeFlash ? '#0b1120' : 'rgba(226,232,240,0.65)';
        ctx.fillText(LANE_KEYS_LABEL[lane], lx + laneW / 2, strikeY);
        ctx.restore();
      }

      // Outer glowing neon highway rails
      ctx.save();
      ctx.strokeStyle = chart.accentHex;
      ctx.lineWidth = 3 + pulse * 1.5;
      ctx.shadowColor = chart.accentHex;
      ctx.shadowBlur = 12 + pulse * 10;
      ctx.beginPath();
      ctx.moveTo(trackX, 0);
      ctx.lineTo(trackX, H);
      ctx.moveTo(trackX + trackW, 0);
      ctx.lineTo(trackX + trackW, H);
      ctx.stroke();
      ctx.restore();

      // Strike horizon line
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + pulse * 0.25})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(trackX, strikeY);
      ctx.lineTo(trackX + trackW, strikeY);
      ctx.stroke();

      // Falling glowing notes scaled to lane size
      const noteH = Math.max(20, Math.min(28, laneW * 0.19));
      for (const n of chart.notes) {
        if (n.hit || n.missed) continue;
        const dtNote = n.timeSec - nowSec;
        if (dtNote > approachSec || dtNote < -0.2) continue;
        const ny = strikeY - (dtNote / approachSec) * (strikeY + 28);
        const nx = trackX + n.lane * laneW + 12;
        const nw = laneW - 24;
        const col = LANE_COLORS[n.lane];

        ctx.save();
        ctx.shadowColor = n.isAccent ? '#fde047' : col;
        ctx.shadowBlur = n.isAccent ? 14 : 9;
        ctx.fillStyle = col;
        ctx.fillRect(nx, ny - noteH / 2, nw, noteH);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillRect(nx + 5, ny - noteH * 0.24, nw - 10, Math.max(4, noteH * 0.2));
        if (n.isAccent) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(nx - 2, ny - noteH / 2 - 2, nw + 4, noteH + 4);
        }
        ctx.restore();
      }

      // Hit burst shockwave rings on receptors
      for (const b of bursts) {
        const t = b.age / b.maxAge;
        const cx = trackX + (b.lane + 0.5) * laneW;
        const radius = 22 + t * (laneW * 0.62);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = Math.max(1.5, (1 - t) * 6);
        ctx.beginPath();
        ctx.arc(cx, strikeY, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, difficulty, finishSong, triggerLane]);

  const filteredPresets =
    categoryFilter === 'All'
      ? presets
      : presets.filter((p) => p.category === categoryFilter);

  const chart = chartRef.current;
  const totalNotes = chart?.notes.length ?? 1;
  const bossHpPct = Math.max(
    0,
    Math.round(100 - ((stats.perfects + stats.greats + stats.goods) / Math.max(1, totalNotes)) * 100),
  );
  const progressPct = chart ? Math.min(100, Math.round((elapsedSec / chart.durationSec) * 100)) : 0;

  return (
    <div
      style={getModeGlassVars(RB_ACCENT_HEX, { secondaryHex: RB_SECONDARY_HEX }) as React.CSSProperties}
      className="sv-home-atmosphere fixed inset-0 z-50 flex flex-col bg-[#060913] text-slate-100 select-none"
    >
      <ModeShellHeader
        modeTitle="Rhythm Boss Duel"
        phaseLabel={
          phase === 'playing'
            ? `${selectedEntry.boss.name} · ${difficulty.toUpperCase()}`
            : phase === 'results'
              ? 'Results'
              : 'Track Select'
        }
        demoMode={demoMode}
        paused={paused}
        canPause={phase === 'playing'}
        onExit={() => {
          if (phase === 'playing' && !demoMode) {
            if (!paused) togglePause();
            setExitConfirmOpen(true);
            return;
          }
          stopMusic();
          onExitToMenu();
        }}
        onTogglePause={togglePause}
        speedValue={1}
        speedSupport={clock.speedSupport}
        cpuAutoPlay={cpuEnabled}
        onToggleCpuAutoPlay={setCpuEnabled}
        cpuDisabled={demoMode}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="rhythm_boss"
        accentHex={RB_ACCENT_HEX}
      />

      {phase === 'select' && (
        <div
          data-sv-menu-overlay="true"
          className="flex-1 overflow-y-auto p-5 max-w-5xl mx-auto w-full space-y-5"
        >
          <div
            style={buildModeGlassPanelStyle(RB_ACCENT_HEX, { secondaryHex: RB_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${RB_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] uppercase tracking-widest text-fuchsia-300 font-bold">
                Selected Duel
              </div>
              <div className="text-2xl font-black text-white">
                {selectedEntry?.boss.name ?? 'BOSS'} — {selectedEntry?.track.title ?? 'Theme'}
              </div>
              <div className="text-xs text-slate-300">
                {selectedEntry?.track.bpm ?? 120} BPM · Controls: <span className="font-mono text-sky-300">D F J K</span> or <span className="font-mono text-sky-300">← ↓ ↑ →</span> or click lanes
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {(['easy', 'normal', 'hyper'] as RhythmDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`sv-btn-bevel px-3 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer border ${
                    difficulty === diff
                      ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-300/80'
                      : 'bg-slate-950/60 text-slate-300 border-slate-700/70 hover:text-white'
                  }`}
                >
                  {diff}
                </button>
              ))}
              <button
                type="button"
                onClick={startDuel}
                className="sv-btn-bevel inline-flex items-center gap-2 rounded-xl border border-fuchsia-300/70 bg-gradient-to-r from-fuchsia-500 to-purple-600 px-5 py-2.5 text-sm font-black uppercase text-white shadow-lg hover:brightness-110 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Duel</span>
              </button>
            </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', 'Creators', 'Anime', 'Dark Souls', 'Gaming'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`sv-btn-bevel px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer backdrop-blur-sm ${
                  categoryFilter === cat
                    ? 'bg-fuchsia-500/20 text-fuchsia-100 border-fuchsia-400/70'
                    : 'bg-slate-950/55 text-slate-400 border-slate-700/60 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredPresets.map(({ boss, track, category }) => {
              const key = `${boss.id}:${track.id}`;
              const best = scoresMap[key];
              const active = boss.id === selectedBossId;
              return (
                <button
                  key={boss.id}
                  type="button"
                  onClick={() => setSelectedBossId(boss.id)}
                  className={`sv-surface-glass text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-1.5 backdrop-blur-md hover:-translate-y-0.5 ${
                    active
                      ? 'border-fuchsia-400 ring-1 ring-fuchsia-400/50'
                      : 'border-slate-700/65 hover:border-fuchsia-400/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm truncate">{boss.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300">
                      {track.bpm} BPM
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">{track.title}</div>
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-purple-300/90 font-semibold">{category}</span>
                    {best ? (
                      <span className="text-amber-300 font-mono font-bold">
                        Best {best.bestGrade} · {best.bestScore.toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-slate-500">Unplayed</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <div className="flex-1 flex flex-col items-center justify-between px-3 py-2 sm:px-5 sm:py-2.5 gap-2 overflow-hidden min-h-0">
          <div className="w-full max-w-[1440px] shrink-0 grid grid-cols-3 gap-4 items-center">
            <div>
              <div className="text-[11px] uppercase font-mono text-rose-300 font-bold">
                BOSS: {chart?.bossName} ({bossHpPct}%)
              </div>
              <div className="h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl sm:text-3xl font-black font-mono text-white leading-none">
                {stats.score.toLocaleString()}
              </div>
              <div className="text-xs font-bold text-amber-300 mt-0.5">
                {stats.combo} COMBO · {progressPct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase font-mono text-emerald-300 text-right font-bold">
                GUARD HP ({stats.playerHp}%)
              </div>
              <div className="h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-150"
                  style={{ width: `${stats.playerHp}%` }}
                />
              </div>
            </div>
          </div>

          <div
            ref={canvasWrapRef}
            className="relative flex-1 w-full max-w-[1440px] min-h-[360px] rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden bg-[#060a14]"
          >
            <canvas ref={canvasRef} className="block w-full h-full touch-none select-none" />
            {lastJudgment && (
              <div
                key={lastJudgment.id}
                className={`pointer-events-none absolute top-[28%] left-1/2 -translate-x-1/2 text-4xl sm:text-5xl font-black tracking-widest drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] ${
                  lastJudgment.label === 'PERFECT'
                    ? 'text-amber-300'
                    : lastJudgment.label === 'GREAT'
                    ? 'text-sky-300'
                    : lastJudgment.label === 'GOOD'
                    ? 'text-emerald-300'
                    : 'text-rose-400'
                }`}
              >
                {lastJudgment.label}
              </div>
            )}
          </div>

          {/* Click / Touch Lane Pads */}
          <div className="w-full max-w-[760px] shrink-0 grid grid-cols-4 gap-2 sm:gap-2.5 pb-[env(safe-area-inset-bottom)]">
            {([0, 1, 2, 3] as RhythmLane[]).map((lane) => (
              <button
                key={lane}
                type="button"
                onPointerDown={() => triggerLane(lane)}
                className="min-h-[52px] sm:min-h-[44px] rounded-xl border-2 py-3 sm:py-2.5 text-xs sm:text-sm font-black font-mono text-white cursor-pointer active:scale-95 transition-transform touch-manipulation"
                style={{
                  borderColor: LANE_COLORS[lane],
                  backgroundColor: laneFlash[lane] > 0.2 ? `${LANE_COLORS[lane]}66` : '#0f172a',
                }}
              >
                {LANE_KEYS_LABEL[lane]}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'results' && (
        <div className="flex-1 flex items-center justify-center p-6">
          <div
            style={buildModeGlassPanelStyle(RB_ACCENT_HEX, { secondaryHex: RB_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter max-w-md w-full rounded-2xl border overflow-hidden text-center"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${RB_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-fuchsia-300">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Duel Complete</span>
            </div>
            <div>
              <div className="text-6xl font-black text-amber-300 drop-shadow">{stats.grade}</div>
              <div className="text-lg font-bold text-white mt-1">
                {stats.score.toLocaleString()} pts
              </div>
              <div className="text-xs text-slate-400">
                {chart?.bossName} · {chart?.title} ({difficulty.toUpperCase()})
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="sv-surface-inset rounded-lg p-2 border border-slate-800">
                <span className="text-amber-300">PERFECT:</span> {stats.perfects}
              </div>
              <div className="sv-surface-inset rounded-lg p-2 border border-slate-800">
                <span className="text-sky-300">GREAT:</span> {stats.greats}
              </div>
              <div className="sv-surface-inset rounded-lg p-2 border border-slate-800">
                <span className="text-emerald-300">GOOD:</span> {stats.goods}
              </div>
              <div className="sv-surface-inset rounded-lg p-2 border border-slate-800">
                <span className="text-rose-400">MISS:</span> {stats.misses}
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Max Combo: {stats.maxCombo}</span>
            </div>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={startDuel}
                className="sv-btn-bevel inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-300/70 bg-fuchsia-500 hover:bg-fuchsia-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('select')}
                className="sv-btn-bevel rounded-xl border border-slate-700 bg-slate-900/85 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-100 cursor-pointer"
              >
                Pick Track
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      <ModePauseOverlay
        open={paused}
        modeTitle="Rhythm Boss Duel"
        accentHex={RB_ACCENT_HEX}
        phaseLabel={`${selectedEntry.boss.name} · ${difficulty.toUpperCase()}`}
        isRunActive={phase === 'playing'}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={togglePause}
        onRestart={startDuel}
        restartLabel="Restart Track"
        onExit={() => {
          stopMusic();
          setPaused(false);
          setExitConfirmOpen(false);
          onExitToMenu();
        }}
        speedValue={1}
        speedSupport={clock.speedSupport}
        availableSpeeds={clock.allowedSpeeds}
        onChangeSpeed={clock.setSpeed}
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

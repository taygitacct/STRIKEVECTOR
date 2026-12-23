import {
  Crown,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine } from '../game/audio';
import { getPlayableBossRoster, type PlayableBossSpec } from '../game/bossPlayLogic';
import { renderBrawlScene } from '../game/brawlRender';
import { FIGHTER_COLORS } from '../game/colors';
import { getActiveGamepadProfile, loadGamepadProfiles } from '../lib/gamepadProfiles';
import { FixedTimestepAccumulator } from '../sim/simClock';
import { useCpuAutoPlay } from './CpuAutoPlayToggle';
import type { AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';
import { buildModeGlassPanelStyle, getModeGlassVars } from '../game/menuColorSystem';

const VB_ACCENT_HEX = '#38bdf8';
const VB_SECONDARY_HEX = '#0ea5e9';
import {
  BRAWL_INPUT_BUFFER_SEC,
  createBrawlBufferedQueue,
  decayBrawlBufferedQueue,
  hasActiveDomDialog,
  isEditableKeyboardTarget,
  resetBrawlBufferedQueue,
  type BrawlBufferedQueue,
} from '../game/inputBuffer';
import {
  BRAWL_ARCHETYPE_LIST,
  BRAWL_ARCHETYPES,
  BRAWL_HEIGHT,
  BRAWL_STAGES,
  BRAWL_WIDTH,
  EMPTY_BRAWL_INPUT,
  createBrawlState,
  createDefaultBrawlConfig,
  loadBrawlRecords,
  saveBrawlRecords,
  stepBrawlState,
  type BrawlArchetypeId,
  type BrawlCpuLevel,
  type BrawlInputFrame,
  type BrawlMatchConfig,
  type BrawlRecords,
  type BrawlSlotKind,
  type BrawlStageId,
  type BrawlState,
} from '../game/brawlLogic';

interface VectorBrawlShellProps {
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

type ShellPhase = 'setup' | 'playing' | 'results';

interface HudFighterSnap {
  slot: number;
  label: string;
  archetype: BrawlArchetypeId;
  bossSkinId: string | null;
  bossName: string | null;
  hex: string;
  percent: number;
  stocks: number;
  eliminated: boolean;
  kos: number;
  spikes: number;
  damageDealt: number;
  propsBroken: number;
  overcharge: boolean;
  shieldBroken: boolean;
  isCpu: boolean;
}

function percentColor(pct: number): string {
  if (pct >= 140) return '#fb7185';
  if (pct >= 95) return '#fb923c';
  if (pct >= 55) return '#fde047';
  return '#f8fafc';
}

export function VectorBrawlShell({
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
}: VectorBrawlShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [config, setConfig] = useState<BrawlMatchConfig>(() => createDefaultBrawlConfig());
  const [phase, setPhase] = useState<ShellPhase>('setup');
  const [records, setRecords] = useState<BrawlRecords>(() => loadBrawlRecords());
  const [hudFighters, setHudFighters] = useState<HudFighterSnap[]>([]);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [winnerSlot, setWinnerSlot] = useState<number | null>(null);
  const [calmShake, setCalmShake] = useState<boolean>(false);
  const reducedFlashingRef = useRef(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;

  const bossRoster = useMemo<PlayableBossSpec[]>(() => getPlayableBossRoster(), [phase]);
  const bossSkinMap = useMemo<Map<string, PlayableBossSpec>>(
    () => new Map(bossRoster.map((b) => [b.id, b])),
    [bossRoster],
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });
  const simRef = useRef<BrawlState | null>(null);
  const simClockRef = useRef<FixedTimestepAccumulator>(
    new FixedTimestepAccumulator({ fixedDt: 1 / 60, maxFrameDt: 0.12, maxStepsPerFrame: 8 }),
  );
  const keysRef = useRef<Set<string>>(new Set());
  const queuedRef = useRef<Record<number, BrawlBufferedQueue>>({
    0: createBrawlBufferedQueue(),
    1: createBrawlBufferedQueue(),
  });
  const prevPadBtnsRef = useRef<Record<number, Record<number, boolean>>>({});
  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const calmShakeRef = useRef(calmShake);
  calmShakeRef.current = calmShake;
  const bossSkinMapRef = useRef(bossSkinMap);
  bossSkinMapRef.current = bossSkinMap;
  const phaseRef = useRef<ShellPhase>(phase);
  phaseRef.current = phase;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const exitConfirmRef = useRef(exitConfirmOpen);
  exitConfirmRef.current = exitConfirmOpen;
  const savedMatchRef = useRef(false);

  const clock = useGameClockControl({
    modeId: 'vector_brawl',
    paused,
    isRunActive: phase === 'playing',
    demoMode,
    onAutoPause: () => {
      keysRef.current.clear();
      simClockRef.current.reset();
      setPaused(true);
    },
  });

  const activeCount = useMemo(
    () => config.slots.filter((s) => s.kind !== 'off').length,
    [config.slots],
  );

  const buildHudSnap = useCallback((st: BrawlState): HudFighterSnap[] => {
    const map = bossSkinMapRef.current;
    return st.fighters.map((f) => {
      const bossSpec = f.bossSkinId ? (map.get(f.bossSkinId) ?? null) : null;
      return {
        slot: f.slot,
        label: f.label,
        archetype: f.archetype,
        bossSkinId: f.bossSkinId,
        bossName: bossSpec?.name ?? null,
        hex: bossSpec?.accentHex ?? f.hex,
        percent: f.percent,
        stocks: f.stocks,
        eliminated: f.eliminated,
        kos: f.kos,
        spikes: f.spikes,
        damageDealt: f.damageDealt,
        propsBroken: f.propsBroken,
        overcharge: f.overchargeTimer > 0,
        shieldBroken: f.shieldBreakTimer > 0,
        isCpu: f.isCpu,
      };
    });
  }, []);

  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused: phase === 'playing' && paused,
        isGameOver: phase === 'results',
        isRunActive: phase === 'playing',
      }),
    );
    return () => {
      applyBodyGameState('title');
    };
  }, [phase, paused]);

  useEffect(() => {
    if (!audio) return;
    if (phase === 'setup') audio.setAudioStemState('calm');
    else if (phase === 'playing') audio.setAudioStemState('combat');
    else audio.setAudioStemState('victory');
  }, [audio, phase]);

  // Restore neutral music stem and clear boss theme override on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.setBossThemeOverride(null);
      audioRef.current?.setAudioStemState('calm');
    };
  }, []);

  const startMatch = useCallback(
    (overrideCfg?: BrawlMatchConfig) => {
      const targetCfg = overrideCfg ?? config;
      if (targetCfg.slots.filter((s) => s.kind !== 'off').length < 2) return;
      savedMatchRef.current = false;
      setPaused(false);
      setExitConfirmOpen(false);
      const st = createBrawlState(targetCfg);
      simRef.current = st;
      simClockRef.current.reset();
      resetBrawlBufferedQueue(queuedRef.current[0]!);
      resetBrawlBufferedQueue(queuedRef.current[1]!);
      setWinnerSlot(null);
      setTimeRemaining(st.timeRemaining);
      setHudFighters(buildHudSnap(st));
      audioRef.current?.unlock();
      setPhase('playing');
    },
    [config, buildHudSnap],
  );

  const buildDemoConfig = useCallback((): BrawlMatchConfig => {
    const base = createDefaultBrawlConfig();
    const stage = BRAWL_STAGES[Math.floor(Math.random() * BRAWL_STAGES.length)] ?? BRAWL_STAGES[0];
    const skins = bossRoster;
    const pickSkin = (idx: number) =>
      skins.length > 0 ? (skins[idx % skins.length]?.id ?? null) : null;
    const archetypes: BrawlArchetypeId[] = ['striker', 'vanguard', 'cipher', 'nova'];
    const nextSlots = base.slots.map((s, idx) => ({
      ...s,
      kind: 'cpu' as BrawlSlotKind,
      cpuLevel: 'hard' as BrawlCpuLevel,
      archetype: archetypes[(idx + Math.floor(Math.random() * archetypes.length)) % archetypes.length],
      bossSkinId: idx % 2 === 0 ? pickSkin(idx + Math.floor(Math.random() * Math.max(1, skins.length))) : s.bossSkinId,
    })) as BrawlMatchConfig['slots'];
    return {
      ...base,
      stageId: stage.id as BrawlStageId,
      stocks: 3,
      timeLimitSeconds: 0,
      slots: nextSlots,
    };
  }, [bossRoster]);

  const handleToggleCpuAutoPlay = useCallback(
    (next: boolean) => {
      setCpuEnabled(next);
      setConfig((prev) => {
        const nextSlots = [...prev.slots] as BrawlMatchConfig['slots'];
        nextSlots[0] = {
          ...nextSlots[0],
          kind: next ? 'cpu' : 'human',
          cpuLevel: next ? 'hard' : nextSlots[0].cpuLevel,
        };
        return { ...prev, slots: nextSlots };
      });
      const st = simRef.current;
      if (st) {
        const p1 = st.fighters.find((f) => f.slot === 0);
        if (p1) {
          p1.isCpu = next;
          p1.cpuLevel = 'hard';
        }
      }
    },
    [setCpuEnabled],
  );

  // Sync P1 CPU state if global toggle is already enabled on mount or demo mode starts.
  useEffect(() => {
    if (demoMode) return;
    if (!cpuEnabled) return;
    setConfig((prev) => {
      if (prev.slots[0].kind === 'cpu') return prev;
      const nextSlots = [...prev.slots] as BrawlMatchConfig['slots'];
      nextSlots[0] = { ...nextSlots[0], kind: 'cpu', cpuLevel: 'hard' };
      return { ...prev, slots: nextSlots };
    });
  }, [cpuEnabled, demoMode]);

  const demoLaunchedRef = useRef(false);
  useEffect(() => {
    if (!demoMode || demoLaunchedRef.current) return;
    demoLaunchedRef.current = true;
    const cfg = buildDemoConfig();
    setConfig(cfg);
    startMatch(cfg);
  }, [demoMode, buildDemoConfig, startMatch]);

  useEffect(() => {
    if (!demoMode || phase !== 'results') return;
    const id = window.setTimeout(() => {
      const cfg = buildDemoConfig();
      setConfig(cfg);
      startMatch(cfg);
    }, 1800);
    return () => window.clearTimeout(id);
  }, [demoMode, phase, buildDemoConfig, startMatch]);

  // Keyboard listeners (capture-phase with editable/dialog guards & visibilitychange clearing).
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Escape') {
        if (hasActiveDomDialog()) return;
        e.preventDefault();
        if (phaseRef.current === 'playing') {
          const action = resolveModeEscapeAction({
            hasNestedOverlay: false,
            exitConfirmOpen: exitConfirmRef.current,
            paused: pausedRef.current,
            isRunActive: true,
            demoMode,
          });
          if (action === 'cancel_exit_confirm') setExitConfirmOpen(false);
          else if (action === 'resume') setPaused(false);
          else if (action === 'pause') setPaused(true);
          else onExitToMenu();
        } else {
          onExitToMenu();
        }
        return;
      }
      if (phaseRef.current !== 'playing' || pausedRef.current || hasActiveDomDialog()) return;
      const gameKeys = new Set([
        'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyR', 'ShiftLeft', 'Space',
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyL', 'Comma', 'Period', 'Slash', 'Semicolon', 'ShiftRight',
      ]);
      if (gameKeys.has(e.code)) e.preventDefault();
      if (!e.repeat) {
        const q0 = queuedRef.current[0]!;
        const q1 = queuedRef.current[1]!;
        if (e.code === 'KeyW' || e.code === 'Space') q0.jump = BRAWL_INPUT_BUFFER_SEC.jump;
        if (e.code === 'KeyF') q0.light = BRAWL_INPUT_BUFFER_SEC.light;
        if (e.code === 'KeyG') q0.heavy = BRAWL_INPUT_BUFFER_SEC.heavy;
        if (e.code === 'KeyH') q0.special = BRAWL_INPUT_BUFFER_SEC.special;
        if (e.code === 'KeyR' || e.code === 'ShiftLeft') q0.dodge = BRAWL_INPUT_BUFFER_SEC.dodge;

        if (e.code === 'ArrowUp') q1.jump = BRAWL_INPUT_BUFFER_SEC.jump;
        if (e.code === 'KeyJ' || e.code === 'Comma') q1.light = BRAWL_INPUT_BUFFER_SEC.light;
        if (e.code === 'KeyK' || e.code === 'Period') q1.heavy = BRAWL_INPUT_BUFFER_SEC.heavy;
        if (e.code === 'KeyL' || e.code === 'Slash') q1.special = BRAWL_INPUT_BUFFER_SEC.special;
        if (e.code === 'Semicolon' || e.code === 'ShiftRight') q1.dodge = BRAWL_INPUT_BUFFER_SEC.dodge;
      }
      keysRef.current.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const clearHeldKeys = () => {
      keysRef.current.clear();
    };
    const onVisibilityChange = () => {
      if (document.hidden) clearHeldKeys();
    };
    window.addEventListener('keydown', onDown, { capture: true });
    window.addEventListener('keyup', onUp, { capture: true });
    window.addEventListener('blur', clearHeldKeys);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onDown, { capture: true });
      window.removeEventListener('keyup', onUp, { capture: true });
      window.removeEventListener('blur', clearHeldKeys);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [demoMode, onExitToMenu]);

  // Responsive canvas observer.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const resize = () => {
      const rect = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      sizeRef.current = { w, h };
      const c = canvasRef.current;
      if (c) {
        c.width = Math.floor(w * dpr);
        c.height = Math.floor(h * dpr);
        const ctx = c.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [phase]);

  // Simulation + Canvas loop.
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let cancelled = false;
    let lastTs = performance.now();
    let hudTick = 0;
    const activePad = getActiveGamepadProfile(loadGamepadProfiles());

    const readInputs = (): Partial<Record<number, BrawlInputFrame>> => {
      const keys = keysRef.current;
      const out: Partial<Record<number, BrawlInputFrame>> = {};

      const q0 = queuedRef.current[0]!;
      const q1 = queuedRef.current[1]!;

      // Keyboard P1.
      out[0] = {
        moveX: (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
        moveY: (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0),
        jumpPressed: q0.jump > 0,
        lightPressed: q0.light > 0,
        heavyPressed: q0.heavy > 0,
        specialPressed: q0.special > 0,
        shieldHeld: keys.has('ShiftLeft') || keys.has('KeyR'),
        dodgePressed: q0.dodge > 0,
      };
      // Keyboard P2.
      out[1] = {
        moveX: (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0),
        moveY: (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0),
        jumpPressed: q1.jump > 0,
        lightPressed: q1.light > 0,
        heavyPressed: q1.heavy > 0,
        specialPressed: q1.special > 0,
        shieldHeld: keys.has('ShiftRight') || keys.has('Semicolon'),
        dodgePressed: q1.dodge > 0,
      };

      // Gamepad API overlay for slots 0–3 (honors saved controller profile).
      const dz = activePad.deadzone;
      const bm = activePad.buttons;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < Math.min(4, pads.length); i++) {
        const gp = pads[i];
        if (!gp || !gp.connected) continue;
        const prev = prevPadBtnsRef.current[i] ?? {};
        const pressed = (idx: number) => Boolean(gp.buttons[idx]?.pressed && !prev[idx]);
        const held = (idx: number) => Boolean(gp.buttons[idx]?.pressed);
        const axX = Math.abs(gp.axes[0] ?? 0) > dz ? gp.axes[0] : 0;
        const axY = Math.abs(gp.axes[1] ?? 0) > dz ? gp.axes[1] : 0;
        const dpX = (held(15) ? 1 : 0) - (held(14) ? 1 : 0);
        const dpY = (held(13) ? 1 : 0) - (held(12) ? 1 : 0);

        const base = out[i] ?? { ...EMPTY_BRAWL_INPUT };
        out[i] = {
          moveX: Math.abs(dpX) > 0 ? dpX : Math.abs(axX) > 0 ? axX : base.moveX,
          moveY: Math.abs(dpY) > 0 ? dpY : Math.abs(axY) > 0 ? axY : base.moveY,
          jumpPressed: base.jumpPressed || pressed(bm.jump) || pressed(12),
          lightPressed: base.lightPressed || pressed(bm.light),
          heavyPressed: base.heavyPressed || pressed(bm.heavy),
          specialPressed: base.specialPressed || pressed(bm.special),
          shieldHeld: base.shieldHeld || held(bm.block) || held(bm.dash) || held(6) || held(7),
          dodgePressed: base.dodgePressed || pressed(bm.dash) || pressed(bm.block),
        };
        const snap: Record<number, boolean> = {};
        for (let b = 0; b < gp.buttons.length; b++) snap[b] = Boolean(gp.buttons[b]?.pressed);
        prevPadBtnsRef.current[i] = snap;
      }

      return out;
    };

    const frame = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const st = simRef.current;
      const canvas = canvasRef.current;
      if (st && canvas) {
        const clockObj = simClockRef.current;
        const a = audioRef.current;
        if (!pausedRef.current) {
          const steps = clockObj.step(rawDt * clock.speedRef.current);

          for (let stepIdx = 0; stepIdx < steps; stepIdx++) {
            const frozen = st.hitstopTimer > 0 || st.phase !== 'playing';
            const snaps = [0, 1].map((slot) => {
              const f = st.fighters.find((ft) => ft.slot === slot);
              return f
                ? {
                    grounded: f.grounded,
                    coyote: f.coyoteTimer,
                    airJumps: f.airJumpsLeft,
                    hadAttack: Boolean(f.attack),
                    dodgeTimer: f.dodgeTimer,
                    respawnTimer: f.respawnPlatformTimer,
                    locked: f.hitstunTimer > 0 || f.dodgeTimer > 0 || f.shieldBreakTimer > 0 || Boolean(f.attack),
                  }
                : null;
            });
            const frameInputs = readInputs();
            stepBrawlState(st, frameInputs, clockObj.fixedDt);

            for (const slot of [0, 1] as const) {
              const q = queuedRef.current[slot]!;
              const prev = snaps[slot];
              const f = st.fighters.find((ft) => ft.slot === slot);
              if (f && prev && !frozen) {
                const droppedRespawn = prev.respawnTimer > 0 && f.respawnPlatformTimer <= 0;
                if (
                  droppedRespawn ||
                  ((prev.grounded || prev.coyote > 0) && !f.grounded && f.vy < 0) ||
                  f.airJumpsLeft < prev.airJumps
                ) {
                  q.jump = 0;
                }
                if (f.dodgeTimer > prev.dodgeTimer) {
                  q.dodge = 0;
                }
                if (droppedRespawn || (!prev.hadAttack && f.attack)) {
                  const kind = f.attack?.kind;
                  if (kind && kind.startsWith('special')) q.special = 0;
                  else if (kind && (kind.startsWith('heavy') || kind.startsWith('smash'))) q.heavy = 0;
                  else if (kind) q.light = 0;
                  else if (droppedRespawn) {
                    q.light = 0;
                    q.heavy = 0;
                    q.special = 0;
                  }
                }
              }
              decayBrawlBufferedQueue(q, clockObj.fixedDt, Boolean(prev?.locked), frozen);
            }

            if (a && !mutedRef.current && st.events.length > 0) {
              for (const ev of st.events) {
                if (ev === 'hit') a.playImpact(false, false);
                else if (ev === 'heavy_hit') a.playImpact(true, false);
                else if (ev === 'spike') a.playImpact(true, true);
                else if (ev === 'jump') a.playJump(false);
                else if (ev === 'double_jump') a.playJump(true);
                else if (ev === 'dodge') a.playDash();
                else if (ev === 'special') a.playSpecial();
                else if (ev === 'shield_block') a.playShieldDeflect();
                else if (ev === 'shield_break') a.playParry();
                else if (ev === 'prop_hit') a.playImpact(false, false);
                else if (ev === 'prop_break') a.playImpact(true, false);
                else if (ev === 'barrel_explode') a.playImpact(true, true);
                else if (ev === 'pickup_collect') a.playPickup('dmg');
                else if (ev === 'ko') a.playWaveTransition(true);
                else if (ev === 'go') a.playWaveTransition(false);
                else if (ev === 'finish') a.playSymphonicVictory();
              }
            }
          }

          // Dynamic tension stem when any fighter is on final stock at high percent.
          if (a && st.phase === 'playing') {
            const tense = st.fighters.some((f) => !f.eliminated && f.stocks === 1 && f.percent >= 80);
            a.setAudioStemState(tense ? 'tension' : 'combat');
          }

          // Save match records once finished.
          if (st.phase === 'finished' && !savedMatchRef.current) {
            savedMatchRef.current = true;
            const p1 = st.fighters.find((f) => f.slot === 0);
            const prevRec = loadBrawlRecords();
            const nextRec: BrawlRecords = {
              matchesPlayed: prevRec.matchesPlayed + 1,
              p1Wins: prevRec.p1Wins + (st.winnerSlot === 0 ? 1 : 0),
              totalKos: prevRec.totalKos + (p1?.kos ?? 0),
              totalSpikes: prevRec.totalSpikes + (p1?.spikes ?? 0),
              highestDamageDealt: Math.max(prevRec.highestDamageDealt, p1?.damageDealt ?? 0),
            };
            saveBrawlRecords(nextRec);
            setRecords(nextRec);
            setWinnerSlot(st.winnerSlot);
            setHudFighters(buildHudSnap(st));
            setTimeout(() => {
              if (phaseRef.current === 'playing') setPhase('results');
            }, 1250);
          }

          // Throttled HUD sync.
          hudTick += rawDt;
          if (hudTick >= 0.06) {
            hudTick = 0;
            setTimeRemaining(st.timeRemaining);
            setHudFighters(buildHudSnap(st));
          }
        }

        // Render scaled 1920x1080 Smash arena with parallax, props, destructibles, articulated animations & boss skins.
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const { w, h } = sizeRef.current;
          renderBrawlScene(ctx, st, w, h, calmShakeRef.current || reducedFlashingRef.current, bossSkinMapRef.current);
        }
      }
      if (!cancelled) rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [phase, buildHudSnap]);

  const updateSlot = (slotIdx: 0 | 1 | 2 | 3, patch: Partial<BrawlMatchConfig['slots'][number]>) => {
    setConfig((prev) => {
      const nextSlots = [...prev.slots] as BrawlMatchConfig['slots'];
      nextSlots[slotIdx] = { ...nextSlots[slotIdx], ...patch };
      if (nextSlots.filter((s) => s.kind !== 'off').length < 2) return prev;
      return { ...prev, slots: nextSlots };
    });
  };

  const winnerFighter = hudFighters.find((f) => f.slot === winnerSlot);

  return (
    <div
      style={getModeGlassVars(VB_ACCENT_HEX, { secondaryHex: VB_SECONDARY_HEX }) as React.CSSProperties}
      className="sv-home-atmosphere fixed inset-0 z-40 flex flex-col bg-[#060912] text-slate-100 select-none overflow-hidden"
    >
      {/* Shared Switch-Glass Top Bar */}
      <ModeShellHeader
        modeTitle="Vector Brawl"
        phaseLabel={
          phase === 'playing' && timeRemaining > 0
            ? `${Math.floor(timeRemaining / 60)}:${String(Math.ceil(timeRemaining % 60)).padStart(2, '0')}`
            : phase === 'setup'
              ? `${activeCount}P Stock Fighter`
              : 'Results'
        }
        exitLabel={phase === 'playing' ? 'Setup' : 'Menu'}
        demoMode={demoMode}
        paused={paused}
        canPause={phase === 'playing'}
        onExit={() => {
          if (phase === 'playing' && !demoMode) {
            setPaused(true);
            setExitConfirmOpen(true);
            return;
          }
          setPaused(false);
          if (phase === 'playing' && !demoMode) setPhase('setup');
          else onExitToMenu();
        }}
        onTogglePause={() => {
          setExitConfirmOpen(false);
          setPaused((v) => !v);
        }}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onSpeedClick={clock.cycleSpeed}
        cpuAutoPlay={demoMode ? true : config.slots[0].kind === 'cpu'}
        onToggleCpuAutoPlay={handleToggleCpuAutoPlay}
        cpuDisabled={demoMode}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="vector_brawl"
        accentHex={VB_ACCENT_HEX}
        extraRightSlot={
          <button
            type="button"
            onClick={() => setCalmShake((v) => !v)}
            className={`hidden sm:inline-flex h-9 items-center rounded-lg border px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              calmShake || reducedFlashing
                ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                : 'border-slate-700/90 hover:border-slate-500 bg-slate-900/90 text-slate-300'
            }`}
            title={reducedFlashing ? 'Camera shake suppressed by Reduced Flashing' : 'Toggle camera shake intensity'}
          >
            {calmShake || reducedFlashing ? 'Shake Off' : 'Shake On'}
          </button>
        }
      />

      {/* Setup Screen */}
      {phase === 'setup' && (
        <div data-sv-menu-overlay="true" className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-6xl mx-auto space-y-5">
            {/* Records + Match Rules */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div
                style={buildModeGlassPanelStyle(VB_ACCENT_HEX, { secondaryHex: VB_SECONDARY_HEX, borderAlpha: '42' }) as React.CSSProperties}
                className="sv-surface-glass sv-gallery-wash sv-panel-enter lg:col-span-2 rounded-2xl border overflow-hidden"
              >
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${VB_ACCENT_HEX} 50%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
                <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" /> Select Stage
                  </h2>
                  <span className="text-[11px] text-slate-300">{activeCount} Fighters Ready</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {BRAWL_STAGES.map((st) => {
                    const active = config.stageId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, stageId: st.id as BrawlStageId }))}
                        className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-sky-500/15 border-sky-400 ring-1 ring-sky-400/40'
                            : 'bg-slate-950/60 border-slate-700/60 hover:border-sky-400/45'
                        }`}
                      >
                        <svg viewBox={`0 0 ${BRAWL_WIDTH} ${BRAWL_HEIGHT}`} className="w-full aspect-video rounded-md mb-2 bg-slate-950">
                          <rect width={BRAWL_WIDTH} height={BRAWL_HEIGHT} fill={st.skyBottom} />
                          {st.decor
                            .filter((d) => d.kind === 'ring_gate')
                            .map((d, idx) => (
                              <circle
                                key={`dg-${idx}`}
                                cx={d.x}
                                cy={d.y}
                                r={d.w * 0.5}
                                fill="none"
                                stroke={d.tint ?? st.accentHex}
                                strokeWidth="14"
                                opacity="0.28"
                              />
                            ))}
                          {st.platforms.map((pl, idx) => (
                            <rect
                              key={idx}
                              x={pl.x}
                              y={pl.y}
                              width={pl.w}
                              height={pl.solid ? pl.h + 32 : pl.h + 10}
                              fill={pl.solid ? st.accentHex : '#e2e8f0'}
                              rx="8"
                            />
                          ))}
                          {st.destructibles.map((pr, idx) => (
                            <rect
                              key={`pr-${idx}`}
                              x={pr.x}
                              y={pr.y}
                              width={pr.w}
                              height={pr.h}
                              fill={
                                pr.kind === 'barrel'
                                  ? '#fb923c'
                                  : pr.kind === 'crystal'
                                    ? '#e879f9'
                                    : '#34d399'
                              }
                              opacity="0.85"
                              rx="4"
                            />
                          ))}
                        </svg>
                        <div className="text-xs font-bold text-slate-100 truncate">{st.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{st.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
                </div>
              </div>

              <div
                style={buildModeGlassPanelStyle(VB_ACCENT_HEX, { secondaryHex: VB_SECONDARY_HEX, borderAlpha: '42' }) as React.CSSProperties}
                className="sv-surface-glass sv-gallery-wash sv-panel-enter rounded-2xl border p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" /> Match Rules
                  </h2>
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400">Stocks</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 3, 5].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, stocks: cnt }))}
                          className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                            config.stocks === cnt
                              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          {cnt} {cnt === 1 ? 'Stock' : 'Stocks'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400">Time Limit</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { v: 0, l: 'Unlimited' },
                        { v: 120, l: '2 Min' },
                        { v: 180, l: '3 Min' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, timeLimitSeconds: opt.v }))}
                          className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                            config.timeLimitSeconds === opt.v
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Wins</div>
                    <div className="text-sm font-black text-sky-300">{records.p1Wins}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">KOs</div>
                    <div className="text-sm font-black text-amber-300">{records.totalKos}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Spikes</div>
                    <div className="text-sm font-black text-rose-300">{records.totalSpikes}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Fighter Slots */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {config.slots.map((slot) => {
                const colorOpt = FIGHTER_COLORS.find((c) => c.id === slot.colorId) ?? FIGHTER_COLORS[0];
                const arch = BRAWL_ARCHETYPES[slot.archetype];
                const disabled = slot.kind === 'off';
                return (
                  <div
                    key={slot.slot}
                    className={`sv-surface-glass rounded-2xl border p-4 space-y-3 transition-opacity backdrop-blur-md ${
                      disabled
                        ? 'border-slate-800/60 opacity-55'
                        : 'border-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black tracking-wide" style={{ color: colorOpt.hex }}>
                        {slot.kind === 'human' ? `PLAYER ${slot.slot + 1}` : slot.kind === 'cpu' ? `CPU ${slot.slot + 1}` : `SLOT ${slot.slot + 1}`}
                      </span>
                      <div className="flex gap-1">
                        {(['human', 'cpu', 'off'] as BrawlSlotKind[]).map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => updateSlot(slot.slot, { kind: k })}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                              slot.kind === k
                                ? 'bg-slate-100 text-slate-950'
                                : 'bg-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {k === 'human' ? 'P' : k}
                          </button>
                        ))}
                      </div>
                    </div>

                    {!disabled && (
                      <>
                        <div className="grid grid-cols-2 gap-1">
                          {BRAWL_ARCHETYPE_LIST.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => updateSlot(slot.slot, { archetype: a.id })}
                              className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                slot.archetype === a.id
                                  ? 'border-sky-400 bg-sky-500/20 text-white'
                                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              {a.name}
                            </button>
                          ))}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-snug min-h-[30px]">
                          <strong className="text-slate-200">{arch.role}:</strong> {arch.summary}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex gap-1.5">
                            {FIGHTER_COLORS.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => updateSlot(slot.slot, { colorId: c.id })}
                                className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                                  slot.colorId === c.id ? 'border-white scale-110' : 'border-transparent opacity-70 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: c.hex }}
                                title={c.name}
                              />
                            ))}
                          </div>
                          {slot.kind === 'cpu' && (
                            <select
                              value={slot.cpuLevel}
                              onChange={(e) => updateSlot(slot.slot, { cpuLevel: e.target.value as BrawlCpuLevel })}
                              className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300"
                            >
                              <option value="easy">Easy</option>
                              <option value="normal">Normal</option>
                              <option value="hard">Hard</option>
                            </select>
                          )}
                        </div>

                        {/* Boss Skin Selector (zero-spoiler: prototype + unlocked bosses only) */}
                        <div className="pt-2 border-t border-slate-800/80 space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span className="flex items-center gap-1">
                              <Crown className="w-3 h-3 text-amber-400" /> Boss Skin
                            </span>
                            <span className="text-slate-500">{bossRoster.length} unlocked</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40"
                              style={{
                                backgroundColor:
                                  (slot.bossSkinId && bossSkinMap.get(slot.bossSkinId)?.accentHex) || colorOpt.hex,
                              }}
                            />
                            <select
                              value={slot.bossSkinId ?? ''}
                              onChange={(e) =>
                                updateSlot(slot.slot, {
                                  bossSkinId: e.target.value ? e.target.value : null,
                                })
                              }
                              className="w-full bg-slate-900 border border-slate-700 hover:border-amber-400/60 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-100 cursor-pointer"
                            >
                              <option value="">Default ({arch.name})</option>
                              {bossRoster.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.name}{b.isPrototype ? ' (Proto)' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Big Launch CTA */}
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => startMatch()}
                className="px-10 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-base uppercase tracking-wider flex items-center gap-2.5 shadow-lg shadow-sky-500/25 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Start Brawl ({activeCount}P)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Arena */}
      {phase === 'playing' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div ref={wrapRef} className="flex-1 min-h-0 relative bg-[#060912]">
            <canvas ref={canvasRef} className="w-full h-full block touch-none select-none" />
          </div>

          {/* Smash-style Bottom Percent HUD */}
          <div className="shrink-0 px-4 py-2.5 border-t border-slate-800/90 bg-slate-950/95">
            <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3">
              {hudFighters.map((f) => (
                <div
                  key={f.slot}
                  className={`rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2 transition-opacity ${
                    f.eliminated ? 'opacity-35 border-slate-800 bg-slate-900/50' : 'border-slate-700 bg-slate-900/85'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black tracking-wide truncate flex items-center gap-1" style={{ color: f.hex }}>
                        {f.bossSkinId && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                        {f.label}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase truncate">
                        {f.bossName ?? BRAWL_ARCHETYPES[f.archetype].name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {Array.from({ length: Math.min(9, f.stocks) }).map((_, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: f.hex }}
                        />
                      ))}
                      {f.overcharge && <Zap className="w-3.5 h-3.5 text-amber-300 ml-1" />}
                      {f.shieldBroken && <Shield className="w-3 h-3 text-rose-400 ml-1" />}
                    </div>
                  </div>
                  <div
                    className="text-2xl font-black tabular-nums tracking-tight"
                    style={{ color: percentColor(f.percent) }}
                  >
                    {f.percent}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results Screen */}
      {phase === 'results' && (
        <div className="flex-1 flex items-center justify-center p-4">
          <div
            style={buildModeGlassPanelStyle(VB_ACCENT_HEX, { secondaryHex: VB_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-2xl rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${VB_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-6 space-y-5">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-widest">
                <Crown className="w-4 h-4" /> Match Complete
              </div>
              <h2
                className="text-3xl font-black uppercase tracking-tight"
                style={{ color: winnerFighter?.hex ?? '#facc15' }}
              >
                {winnerFighter ? `${winnerFighter.label} Wins!` : 'Draw!'}
              </h2>
            </div>

            <div className="space-y-2">
              {[...hudFighters]
                .sort((a, b) => b.stocks - a.stocks || b.kos - a.kos || b.damageDealt - a.damageDealt)
                .map((f, idx) => (
                  <div
                    key={f.slot}
                    className={`rounded-xl border px-4 py-2.5 flex items-center justify-between ${
                      idx === 0 ? 'border-amber-400/70 bg-amber-500/10' : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-black text-slate-400 w-5">#{idx + 1}</span>
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: f.hex }} />
                      <div>
                        <div className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                          {f.bossSkinId && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                          {f.label}{' '}
                          <span className="text-xs font-normal text-slate-400">
                            · {f.bossName ?? BRAWL_ARCHETYPES[f.archetype].name}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      <span className="text-slate-300"><Swords className="w-3 h-3 inline mr-1 text-sky-400" />{f.kos} KOs</span>
                      <span className="text-amber-300"><Trophy className="w-3 h-3 inline mr-1" />{f.spikes} Spikes</span>
                      <span className="text-emerald-300">{f.propsBroken} Props</span>
                      <span className="text-rose-300 font-bold">{f.damageDealt}% DMG</span>
                    </div>
                  </div>
                ))}
            </div>

            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => startMatch()}
                className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Rematch
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 bg-slate-900 text-slate-100 font-bold text-sm cursor-pointer"
              >
                Stage & Roster
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="px-5 py-2.5 rounded-xl border border-slate-800 hover:border-slate-600 bg-slate-950 text-slate-300 font-bold text-sm cursor-pointer"
              >
                Main Menu
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      <ModePauseOverlay
        open={phase === 'playing' && paused}
        modeTitle="Vector Brawl"
        accentHex={VB_ACCENT_HEX}
        phaseLabel={`${activeCount}P Stock Fighter`}
        isRunActive={phase === 'playing'}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitLabel="Setup"
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => {
          setExitConfirmOpen(false);
          simClockRef.current.reset();
          setPaused(false);
        }}
        onRestart={() => startMatch()}
        restartLabel="Rematch"
        onExit={() => {
          setPaused(false);
          setExitConfirmOpen(false);
          if (demoMode) onExitToMenu();
          else setPhase('setup');
        }}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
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

import {
  Crown,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine } from '../game/audio';
import { BOSS_CATALOG, getBossCatalogEntry } from '../game/bossCatalog';
import { getBossThemeTrack } from '../game/musicTracks';
import { computeCardboardFlapOffset } from '../game/southParkExtras';
import type { FighterAction } from '../game/types';
import { RigCache, drawRigToCanvas } from '../rendering/canvas2dRigAdapter';
import {
  createBossPlayState,
  getPlayableBossRoster,
  loadBossPlayRecords,
  resolvePlayableBossById,
  saveBossPlayRecords,
  stepBossPlay,
  type BossPlayInput,
  type BossPlayRecords,
  type BossPlayState,
  type PlayableBossSpec,
} from '../game/bossPlayLogic';

import { useCpuAutoPlay } from './CpuAutoPlayToggle';
import type { AudioVolumesPatch } from './VolumeControlButton';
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

const BP_ACCENT_HEX = '#fb7185';
const BP_SECONDARY_HEX = '#f97316';
import {
  BOSS_PLAY_BUFFER_SEC,
  createBossPlayBufferedQueue,
  decayBossPlayBufferedQueue,
  isEditableKeyboardTarget,
  resetBossPlayBufferedQueue,
  type BossPlayBufferedQueue,
} from '../game/inputBuffer';

interface BossPlayShellProps {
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

type ShellPhase = 'select' | 'playing' | 'game_over';

interface HudSnap {
  hp: number;
  maxHp: number;
  rage: number;
  phase2Active: boolean;
  wave: number;
  kills: number;
  score: number;
  combo: number;
  heroesLeft: number;
  specialCd: number;
  dashCd: number;
}

const STYLE_LABELS: Record<PlayableBossSpec['specialStyle'], string> = {
  sonic_nova: 'Sonic Nova',
  blitz_slash: 'Blitz Slash',
  tidal_wave: 'Tidal Wave',
  greatsword_quake: 'Quake Slam',
  heist_burst: 'Scatter Burst',
  laser_sweep: 'Hyper Beam',
  goober_bombs: 'Bomb Barrage',
  abyss_hellfire: 'Hellfire Pillars',
};

function colorToHex(c: number): string {
  return `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function BossPlayShell({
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
}: BossPlayShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const reducedFlashingRef = useRef(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;
  const roster = useMemo(() => getPlayableBossRoster(), []);
  const unlockedCount = Math.max(0, roster.length - 1);
  const [selectedBossId, setSelectedBossId] = useState<string>(
    () => initialBossId ?? roster[0]?.id ?? 'vector_overlord_proto',
  );
  const [phase, setPhase] = useState<ShellPhase>(() => (initialBossId ? 'playing' : 'select'));
  const [records, setRecords] = useState<BossPlayRecords>(() => loadBossPlayRecords());
  const [hud, setHud] = useState<HudSnap>({
    hp: 900,
    maxHp: 900,
    rage: 35,
    phase2Active: false,
    wave: 1,
    kills: 0,
    score: 0,
    combo: 0,
    heroesLeft: 3,
    specialCd: 0,
    dashCd: 0,
  });

  const activeBoss = useMemo(() => resolvePlayableBossById(selectedBossId), [selectedBossId]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const rigCacheRef = useRef<RigCache>(new RigCache());
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1120, h: 600 });
  const simRef = useRef<BossPlayState | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const queuedRef = useRef<BossPlayBufferedQueue>(createBossPlayBufferedQueue());
  const lastRejectClickRef = useRef<number>(0);

  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const phaseRef = useRef<ShellPhase>(phase);
  phaseRef.current = phase;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const exitConfirmRef = useRef(exitConfirmOpen);
  exitConfirmRef.current = exitConfirmOpen;
  const recordsRef = useRef<BossPlayRecords>(records);
  recordsRef.current = records;
  const cpuEnabledRef = useRef<boolean>(cpuEnabled);
  cpuEnabledRef.current = cpuEnabled;
  const cpuTimerRef = useRef<number>(0);

  const clock = useGameClockControl({
    modeId: 'boss_play',
    paused,
    isRunActive: phase === 'playing',
    demoMode,
    onAutoPause: () => {
      keysRef.current.clear();
      setPaused(true);
    },
  });

  const startRun = useCallback((boss: PlayableBossSpec) => {
    const { w, h } = sizeRef.current;
    simRef.current = createBossPlayState(boss, w, h);
    resetBossPlayBufferedQueue(queuedRef.current);
    setPaused(false);
    setExitConfirmOpen(false);
    setSelectedBossId(boss.id);
    setPhase('playing');
    setHud({
      hp: boss.maxHp,
      maxHp: boss.maxHp,
      rage: 35,
      phase2Active: false,
      wave: 1,
      kills: 0,
      score: 0,
      combo: 0,
      heroesLeft: simRef.current.heroes.length,
      specialCd: 0,
      dashCd: 0,
    });
    if (audioRef.current) {
      audioRef.current.setBossThemeOverride(
        getBossThemeTrack(boss.isPrototype ? undefined : boss.id, boss.modeCategory, boss.name),
      );
      if (!mutedRef.current) audioRef.current.playWaveTransition(true);
    }
  }, []);

  // Auto-start if launched straight from Boss Vault or Demo Mode
  const demoStartedRef = useRef(false);
  useEffect(() => {
    if (initialBossId) {
      startRun(resolvePlayableBossById(initialBossId));
      return;
    }
    if (demoMode && !demoStartedRef.current && roster.length > 0) {
      demoStartedRef.current = true;
      const pick = roster[Math.floor(Math.random() * roster.length)] ?? roster[0];
      startRun(pick);
    }
  }, [initialBossId, demoMode, roster, startRun]);

  // Auto-restart in Demo Mode after defeat
  useEffect(() => {
    if (!demoMode || phase !== 'game_over' || roster.length === 0) return;
    const id = window.setTimeout(() => {
      const pick = roster[Math.floor(Math.random() * roster.length)] ?? roster[0];
      startRun(pick);
    }, 1800);
    return () => window.clearTimeout(id);
  }, [demoMode, phase, roster, startRun]);

  // Mirror simulation state onto body dataset for state parity
  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused: phase === 'playing' && paused,
        isGameOver: phase === 'game_over',
        isRunActive: phase === 'playing',
      }),
    );
  }, [phase, paused]);

  // Restore neutral music stem and clear boss theme override on unmount
  useEffect(() => {
    return () => {
      applyBodyGameState('title');
      audioRef.current?.setBossThemeOverride(null);
      audioRef.current?.setAudioStemState('calm');
    };
  }, []);

  // Capture-phase keyboard controls
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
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
        } else if (phaseRef.current === 'game_over') {
          audioRef.current?.setBossThemeOverride(null);
          setPaused(false);
          setPhase('select');
        } else {
          onExitToMenu();
        }
        return;
      }
      if (phaseRef.current !== 'playing' || pausedRef.current) return;
      if (isEditableKeyboardTarget(e.target)) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyW', 'KeyA', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      const isRepeat = e.repeat;
      keysRef.current.add(e.code);
      if (!isRepeat) {
        const simNow = simRef.current;
        const canTickReject = () => {
          const now = performance.now();
          if (mutedRef.current || now - lastRejectClickRef.current < 240) return false;
          lastRejectClickRef.current = now;
          return true;
        };
        if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
          queuedRef.current.jump = BOSS_PLAY_BUFFER_SEC.jump;
        }
        if (e.code === 'KeyZ' || e.code === 'KeyJ') {
          queuedRef.current.primary = BOSS_PLAY_BUFFER_SEC.primary;
        }
        if (e.code === 'KeyX' || e.code === 'KeyK') {
          queuedRef.current.special = BOSS_PLAY_BUFFER_SEC.special;
          if (simNow && simNow.specialCd > BOSS_PLAY_BUFFER_SEC.special + 0.08 && canTickReject()) {
            audioRef.current?.playDryFireClick();
          }
        }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
          queuedRef.current.dash = BOSS_PLAY_BUFFER_SEC.dash;
          if (simNow && simNow.dashCd > BOSS_PLAY_BUFFER_SEC.dash + 0.08 && canTickReject()) {
            audioRef.current?.playDryFireClick();
          }
        }
        if (e.code === 'KeyE' || e.code === 'KeyU') {
          queuedRef.current.phase2 = BOSS_PLAY_BUFFER_SEC.phase2;
          if (simNow && (simNow.rage < 100 || simNow.phase2Timer > 0) && canTickReject()) {
            audioRef.current?.playDryFireClick();
          }
        }
      }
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

  // Resize observer
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const update = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(480, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w, h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      if (simRef.current) {
        simRef.current.arenaW = w;
        simRef.current.arenaH = h;
        simRef.current.groundY = Math.round(h * 0.8);
        simRef.current.y = Math.min(simRef.current.y, simRef.current.groundY);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [phase]);

  // Main 60fps simulation + Canvas renderer
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'game_over') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = 0;
    let hudAccum = 0;

    const frame = (now: number) => {
      const dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 1 / 60;
      lastNow = now;
      const sim = simRef.current;
      if (!sim) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      if (phaseRef.current === 'playing' && !sim.gameOver && !pausedRef.current) {
        const keys = keysRef.current;
        const q = queuedRef.current;
        const heldPrimary = keys.has('KeyZ') || keys.has('KeyJ');
        const readPlayerInput = (): BossPlayInput => ({
          left: keys.has('KeyA') || keys.has('ArrowLeft'),
          right: keys.has('KeyD') || keys.has('ArrowRight'),
          jumpPressed: q.jump > 0,
          primaryPressed: q.primary > 0 || heldPrimary,
          specialPressed: q.special > 0,
          dashPressed: q.dash > 0,
          phase2Pressed: q.phase2 > 0,
        });
        let cpuInput: BossPlayInput | null = null;

        if (cpuEnabledRef.current) {
          cpuTimerRef.current += dt;
          let nearest: (typeof sim.heroes)[number] | null = null;
          let bestDist = Number.POSITIVE_INFINITY;
          for (const hr of sim.heroes) {
            const d = Math.abs(hr.x - sim.x);
            if (d < bestDist) {
              bestDist = d;
              nearest = hr;
            }
          }
          const dx = nearest ? nearest.x - sim.x : 0;
          const absDx = Math.abs(dx);
          const nearCount = sim.heroes.filter((h) => Math.abs(h.x - sim.x) < 170).length;
          cpuInput = {
            left: nearest ? dx < -48 : Math.sin(cpuTimerRef.current * 0.9) < -0.3,
            right: nearest ? dx > 48 : Math.sin(cpuTimerRef.current * 0.9) > 0.3,
            jumpPressed: Boolean(sim.grounded && ((absDx > 210 && Math.random() < dt * 0.9) || (nearCount >= 3 && Math.random() < dt * 1.1))),
            primaryPressed: Boolean(nearest && absDx < 138),
            specialPressed: Boolean(sim.specialCd <= 0 && nearest && absDx < 270),
            dashPressed: Boolean(sim.dashCd <= 0 && ((nearest && absDx > 250) || nearCount >= 3)),
            phase2Pressed: Boolean(sim.rage >= 100 && sim.phase2Timer <= 0),
          };
        }

        let ev: ReturnType<typeof stepBossPlay> | null = null;
        const speedScale = clock.speedRef.current;
        const scaledTotal = runScaledSubsteps(dt, speedScale, 0.025, (slice) => {
          if (sim.gameOver) return;
          const wasHitstop = sim.hitstop > 0;
          const wasGrounded = sim.grounded;
          const primaryReadyBefore = sim.primaryCd <= 0;
          const specialReadyBefore = sim.specialCd <= 0;
          const stepInput = cpuInput ?? readPlayerInput();
          const stepEv = stepBossPlay(sim, stepInput, slice);

          if (!cpuInput) {
            if (!wasHitstop) {
              if (stepInput.jumpPressed && wasGrounded && !sim.grounded) {
                q.jump = 0;
              }
              if (stepInput.primaryPressed && primaryReadyBefore && sim.primaryCd > 0) {
                q.primary = 0;
              }
              if (stepInput.specialPressed && specialReadyBefore && sim.specialCd > 0) {
                q.special = 0;
              }
              if (stepEv.dashed) {
                q.dash = 0;
              }
              if (stepEv.phase2Triggered) {
                q.phase2 = 0;
              }
            }
            decayBossPlayBufferedQueue(q, slice, wasHitstop);
          }

          if (!ev) {
            ev = stepEv;
          } else {
            ev = {
              phase2Triggered: ev.phase2Triggered || stepEv.phase2Triggered,
              specialUsed: ev.specialUsed || stepEv.specialUsed,
              dashed: ev.dashed || stepEv.dashed,
              heroKills: ev.heroKills + stepEv.heroKills,
              heroHits: ev.heroHits + stepEv.heroHits,
              playerHit: ev.playerHit || stepEv.playerHit,
              waveCleared: ev.waveCleared || stepEv.waveCleared,
            };
          }
          if (cpuInput) {
            cpuInput = {
              ...cpuInput,
              jumpPressed: false,
              specialPressed: false,
              dashPressed: false,
              phase2Pressed: false,
            };
          }
        });
        if (!mutedRef.current && ev) {
          const hitEv: ReturnType<typeof stepBossPlay> = ev;
          if (hitEv.phase2Triggered) audioRef.current?.playLevelUp();
          else if (hitEv.specialUsed) audioRef.current?.playSpecial();
          else if (hitEv.dashed) audioRef.current?.playDash();
          else if (hitEv.heroKills > 0) audioRef.current?.playImpact(true, true);
          else if (hitEv.heroHits > 0) audioRef.current?.playImpact(false, false);
          else if (hitEv.playerHit) audioRef.current?.playImpact(true, false);
          if (hitEv.waveCleared) audioRef.current?.playStageClear();
        }
        void scaledTotal;

        if (sim.gameOver) {
          const prev = recordsRef.current;
          const next: BossPlayRecords = {
            bestWave: Math.max(prev.bestWave, sim.wave),
            bestKills: Math.max(prev.bestKills, sim.kills),
            bestScore: Math.max(prev.bestScore, sim.score),
            totalRuns: prev.totalRuns + 1,
            perBossBestWave: {
              ...prev.perBossBestWave,
              [sim.boss.id]: Math.max(prev.perBossBestWave[sim.boss.id] ?? 0, sim.wave),
            },
          };
          setRecords(next);
          saveBossPlayRecords(next);
          setPhase('game_over');
        }

        hudAccum += dt;
        if (hudAccum >= 0.065 || sim.gameOver) {
          hudAccum = 0;
          setHud({
            hp: Math.round(sim.hp),
            maxHp: sim.maxHp,
            rage: Math.round(sim.rage),
            phase2Active: sim.phase2Timer > 0,
            wave: sim.wave,
            kills: sim.kills,
            score: sim.score,
            combo: sim.combo,
            heroesLeft: sim.heroes.length,
            specialCd: sim.specialCd,
            dashCd: sim.dashCd,
          });
        }
      }

      // Render arena
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { w, h } = sizeRef.current;
      const shakeX = !reducedFlashingRef.current && sim.shake > 0.2 ? (Math.random() - 0.5) * sim.shake * 1.4 : 0;
      const shakeY = !reducedFlashingRef.current && sim.shake > 0.2 ? (Math.random() - 0.5) * sim.shake * 1.2 : 0;
      ctx.setTransform(dpr, 0, 0, dpr, shakeX * dpr, shakeY * dpr);

      // Sky & biome gradient tinted by boss
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, sim.phase2Timer > 0 ? '#2b0917' : '#090e1c');
      sky.addColorStop(0.68, colorToHex(sim.boss.primaryColor));
      sky.addColorStop(1, '#070a12');
      ctx.fillStyle = sky;
      ctx.fillRect(-20, -20, w + 40, h + 40);

      // Ambient parallax pillars
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let i = 0; i < 6; i++) {
        const px = ((i * 230) - sim.x * 0.08 + w * 2) % (w + 180) - 90;
        ctx.fillRect(px, h * 0.14, 52, sim.groundY - h * 0.14);
      }

      // Arena floor + horizon line
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, sim.groundY, w, h - sim.groundY);
      ctx.strokeStyle = sim.phase2Timer > 0 ? '#f43f5e' : sim.boss.accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, sim.groundY);
      ctx.lineTo(w, sim.groundY);
      ctx.stroke();

      // Subtle floor perspective grid
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, sim.groundY);
        ctx.lineTo(w * 0.5 + (x - w * 0.5) * 1.45, h);
        ctx.stroke();
      }

      // Shockwaves
      for (const sw of sim.shockwaves) {
        const t = Math.min(1, sw.age / sw.ttl);
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.lineWidth = 6 * (1 - t) + 1.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Essence orbs
      for (const o of sim.orbs) {
        ctx.save();
        ctx.fillStyle = '#4ade80';
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw heroes (smaller challenger stickfighters)
      for (const hr of sim.heroes) {
        ctx.save();
        const s = hr.scale;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(hr.x, sim.groundY + 3, 18 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        const heroPrimary =
          hr.archetype === 'champion'
            ? 0xf59e0b
            : hr.archetype === 'knight'
              ? 0x3b82f6
              : 0xef4444;
        const heroGlow =
          hr.archetype === 'champion'
            ? 0xfde047
            : hr.archetype === 'knight'
              ? 0x93c5fd
              : 0xfca5a5;
        const heroRig = rigCacheRef.current.getHeroRig(
          `hero:${hr.id}`,
          `hero_${hr.archetype}`,
          hr.x,
          hr.y,
          hr.facing,
          Math.max(0.75, s * 0.92),
          heroPrimary,
          heroGlow,
          hr.archetype === 'champion' ? 'boss' : 'player',
        );
        const heroAction: FighterAction =
          hr.hitFlash > 0 ? 'hitstun' : Math.abs(hr.vx) > 22 ? 'run' : 'idle';
        drawRigToCanvas(ctx, {
          rig: heroRig.rig,
          x: hr.x,
          y: hr.y,
          facing: hr.facing,
          action: heroAction,
          runPhase: now * 0.012 + hr.id,
          vy: 0,
          time: now * 0.001 + hr.id * 0.13,
          dt,
          appearance: heroRig.appearance,
          flashWhite: hr.hitFlash > 0 && !reducedFlashingRef.current,
          glowAlpha: reducedFlashingRef.current ? 0.08 : hr.archetype === 'champion' ? 0.3 : 0.18,
        });

        // Archetype badge (shield for knight, crown for champion)
        if (hr.archetype === 'knight') {
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hr.x + hr.facing * 20 * s, hr.y - 46 * s);
          ctx.lineTo(hr.x + hr.facing * 20 * s, hr.y - 22 * s);
          ctx.stroke();
        } else if (hr.archetype === 'champion') {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(hr.x, hr.y - 78 * s, 7, 0, Math.PI * 2);
          ctx.stroke();
        }

        // HP bar
        const bw = 34 * s;
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(hr.x - bw / 2, hr.y - 84 * s, bw, 5);
        ctx.fillStyle = hr.archetype === 'champion' ? '#f59e0b' : '#ef4444';
        ctx.fillRect(hr.x - bw / 2, hr.y - 84 * s, bw * Math.max(0, hr.hp / hr.maxHp), 5);
        ctx.restore();
      }

      // Draw Playable Boss Rig (real in-game boss asset!)
      ctx.save();
      const bs = sim.boss.scale * (sim.phase2Timer > 0 ? 1.24 : 1.15);
      const bossEntry = getBossCatalogEntry(sim.boss.id);
      const isBossPaper = Boolean(bossEntry?.southParkSpec);
      const flapX = isBossPaper
        ? computeCardboardFlapOffset(sim.hitFlash > 0 ? 0.18 : 0, sim.hitFlash, now * 0.001)
        : 0;
      const bx = sim.x + flapX;
      const by = sim.y;

      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(bx, sim.groundY + 5, 32 * bs, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Phase II / Boss Aura (matte ring only for South Park)
      if (sim.phase2Timer > 0 || sim.dashTimer > 0) {
        const auraR = (46 + Math.sin(now * 0.02) * 5) * bs;
        ctx.strokeStyle = sim.phase2Timer > 0 ? '#f43f5e' : sim.boss.accentHex;
        ctx.lineWidth = 4;
        ctx.globalAlpha = isBossPaper ? 0.35 : 0.55;
        ctx.beginPath();
        ctx.arc(bx, by - 46 * bs, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const bossRig = bossEntry
        ? rigCacheRef.current.getBossRig(
            'player_boss',
            bossEntry,
            bx,
            by,
            sim.facing,
            Math.max(1.22, Math.min(1.62, bs * 1.18)),
            false,
          )
        : rigCacheRef.current.getHeroRig(
            'player_boss_proto',
            'player_boss_proto',
            bx,
            by,
            sim.facing,
            Math.max(1.28, bs * 1.18),
            sim.boss.primaryColor,
            sim.boss.glowColor,
            'boss',
          );

      const bossAction: FighterAction =
        sim.hitFlash > 0
          ? 'hitstun'
          : sim.primaryAnim > 0
            ? 'heavy'
            : sim.dashTimer > 0
              ? 'dash'
              : !sim.grounded
                ? sim.vy < 0
                  ? 'jump'
                  : 'fall'
                : Math.abs(sim.vx) > 25
                  ? 'run'
                  : 'idle';

      drawRigToCanvas(ctx, {
        rig: bossRig.rig,
        x: bx,
        y: by,
        facing: sim.facing,
        action: bossAction,
        actionProgress: sim.primaryAnim > 0 ? 1 - sim.primaryAnim / 0.2 : 0.5,
        runPhase: now * 0.014,
        vy: sim.vy,
        time: now * 0.001,
        dt,
        appearance: bossRig.appearance,
        flashWhite: sim.hitFlash > 0 && !reducedFlashingRef.current,
        isWindup: sim.phase2Timer > 0,
        glowAlpha: isBossPaper ? 0 : reducedFlashingRef.current ? 0.1 : sim.phase2Timer > 0 ? 0.52 : 0.36,
      });

      // Primary cleave slash arc
      if (sim.primaryAnim > 0) {
        ctx.strokeStyle = sim.phase2Timer > 0 ? '#fb7185' : sim.boss.accentHex;
        ctx.lineWidth = 10 * (sim.primaryAnim / 0.2);
        ctx.beginPath();
        const startA = sim.facing > 0 ? -Math.PI * 0.65 : Math.PI * 0.35;
        const endA = sim.facing > 0 ? Math.PI * 0.38 : Math.PI * 1.45;
        ctx.arc(bx + sim.facing * 22, by - 40 * bs, 98, startA, endA);
        ctx.stroke();
      }
      ctx.restore();

      // Projectiles
      for (const p of sim.projectiles) {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating damage numbers
      for (const pop of sim.popups) {
        const t = Math.min(1, pop.age / pop.ttl);
        ctx.save();
        ctx.globalAlpha = 1 - t * t;
        ctx.font = `900 ${pop.big ? 20 : 14}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // Boss callout banner
      if (sim.calloutTimer > 0 && sim.calloutText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sim.calloutTimer * 1.4);
        ctx.font = '900 18px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = sim.phase2Timer > 0 ? '#fda4af' : '#fde047';
        ctx.fillText(sim.calloutText, w * 0.5, 58);
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  return (
    <div
      data-sv-menu-overlay="true"
      style={getModeGlassVars(BP_ACCENT_HEX, { secondaryHex: BP_SECONDARY_HEX }) as React.CSSProperties}
      className="sv-home-atmosphere fixed inset-0 z-30 flex flex-col bg-[#060913] text-slate-100 select-none overflow-hidden"
    >
      {/* Shared Switch-Glass Top Bar */}
      <ModeShellHeader
        modeTitle="Be the Boss"
        phaseLabel={
          phase === 'select'
            ? `${unlockedCount} / ${BOSS_CATALOG.length} Unlocked`
            : `${activeBoss.name} · Wave ${hud.wave}`
        }
        exitLabel={phase === 'select' ? 'Menu' : 'Boss Picker'}
        demoMode={demoMode}
        paused={paused}
        canPause={phase === 'playing'}
        onExit={() => {
          if (phase === 'playing' && !demoMode) {
            setPaused(true);
            setExitConfirmOpen(true);
            return;
          }
          audioRef.current?.setBossThemeOverride(null);
          setPaused(false);
          if (phase === 'select' || demoMode) onExitToMenu();
          else setPhase('select');
        }}
        onTogglePause={() => {
          setExitConfirmOpen(false);
          setPaused((v) => !v);
        }}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onSpeedClick={clock.cycleSpeed}
        cpuAutoPlay={cpuEnabled}
        onToggleCpuAutoPlay={setCpuEnabled}
        cpuDisabled={demoMode}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="boss_play"
        accentHex={BP_ACCENT_HEX}
        extraCenterSlot={
          phase !== 'select' ? (
            <div className="flex items-center gap-2 font-mono-num text-[11px] text-slate-300">
              <span>KO <strong className="text-rose-300">{hud.kills}</strong></span>
              <span className="text-slate-600">·</span>
              <span>Score <strong className="text-sky-300">{hud.score.toLocaleString()}</strong></span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-200">Best W{records.bestWave}</span>
            </div>
          ) : (
            <span className="font-mono-num text-[11px] text-amber-200">Best W{records.bestWave}</span>
          )
        }
      />

      {/* Boss Selection Screen */}
      {phase === 'select' && (
        <div className="flex-1 overflow-y-auto p-5 max-w-5xl w-full mx-auto space-y-5">
          <div
            style={buildModeGlassPanelStyle(BP_ACCENT_HEX, { secondaryHex: BP_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${BP_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <h2 className="text-lg font-black uppercase tracking-wide text-slate-50">
                Become the Raid Boss
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Pick any defeated Vault boss (or the free Vector Overlord prototype) and crush escalating waves of heroes using their real special pattern, theme song, and Phase II Enrage!
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-amber-200 bg-slate-950/65 border border-slate-700/70 px-3 py-1.5 rounded-xl">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>{Math.max(0, BOSS_CATALOG.length - unlockedCount)} Vault Bosses Locked</span>
            </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {roster.map((boss) => {
              const bestW = records.perBossBestWave[boss.id] ?? 0;
              return (
                <button
                  key={boss.id}
                  type="button"
                  onClick={() => startRun(boss)}
                  className="sv-surface-glass text-left rounded-2xl border border-slate-700/70 hover:border-rose-400/80 hover:-translate-y-0.5 p-4 transition-all cursor-pointer flex flex-col gap-2 backdrop-blur-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: boss.accentHex }}
                      />
                      <span className="font-black text-sm text-slate-50 truncate">{boss.name}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700 text-[10px] font-mono text-amber-200 shrink-0">
                      {STYLE_LABELS[boss.specialStyle]}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{boss.subtitle}</div>
                  <div className="text-[11px] text-rose-200/90 font-semibold italic truncate">
                    &ldquo;{boss.specialCallout}&rdquo;
                  </div>
                  <div className="mt-auto pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-300">
                    <span>HP {boss.maxHp} · DMG {boss.primaryDamage}/{boss.specialDamage}</span>
                    <span className="text-emerald-300 flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" />
                      {bestW > 0 ? `BEST W${bestW}` : 'PLAY'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Arena Canvas */}
      {phase !== 'select' && (
        <>
          <div ref={wrapRef} className="relative flex-1 min-h-[300px] bg-[#060913]">
            <canvas
              ref={canvasRef}
              onMouseDown={(e) => {
                if (phase !== 'playing') return;
                if (e.button === 2) queuedRef.current.special = BOSS_PLAY_BUFFER_SEC.special;
                else queuedRef.current.primary = BOSS_PLAY_BUFFER_SEC.primary;
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="block w-full h-full cursor-crosshair touch-none select-none"
            />

            {/* Boss Vital Bar overlay */}
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-[min(520px,90%)] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider drop-shadow">
                <span className={hud.phase2Active ? 'text-rose-300' : 'text-slate-100'}>
                  {activeBoss.name} {hud.phase2Active ? '· PHASE II ENRAGED' : ''}
                </span>
                <span className="font-mono text-slate-200">
                  {hud.hp} / {hud.maxHp}
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-950/90 border border-slate-700 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.phase2Active
                      ? 'bg-gradient-to-r from-rose-600 to-amber-400'
                      : 'bg-gradient-to-r from-rose-500 to-rose-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%` }}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-amber-300 font-bold">RAGE</span>
                <div className="flex-1 h-2 rounded-full bg-slate-950/90 border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${hud.rage >= 100 ? 'bg-amber-300' : 'bg-amber-500/80'}`}
                    style={{ width: `${Math.min(100, hud.rage)}%` }}
                  />
                </div>
                {hud.combo >= 2 && (
                  <span className="text-[11px] font-black text-amber-300">{hud.combo} HIT!</span>
                )}
              </div>
            </div>

            {/* Game Over Overlay */}
            {phase === 'game_over' && (
              <div className="absolute inset-0 bg-[#04060d]/72 backdrop-blur-sm flex items-center justify-center p-4">
                <div
                  style={buildModeGlassPanelStyle(BP_ACCENT_HEX, { secondaryHex: BP_SECONDARY_HEX }) as React.CSSProperties}
                  className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-sm rounded-2xl border text-center overflow-hidden"
                >
                  <div
                    className="h-0.5 w-full"
                    style={{
                      backgroundImage: `linear-gradient(90deg, transparent 0%, ${BP_ACCENT_HEX} 50%, transparent 100%)`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="p-6">
                  <Crown className="w-8 h-8 text-rose-400 mx-auto mb-2" />
                  <h2 className="text-2xl font-black uppercase text-rose-300">Boss Fallen</h2>
                  <p className="text-xs text-slate-300 mt-1">{activeBoss.name}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-mono bg-slate-950/65 border border-slate-700/60 rounded-xl p-3">
                    <div>
                      <div className="text-slate-400 text-[10px]">WAVE</div>
                      <div className="font-bold text-amber-300 text-base">{hud.wave}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">KOs</div>
                      <div className="font-bold text-rose-300 text-base">{hud.kills}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">SCORE</div>
                      <div className="font-bold text-sky-300 text-base">{hud.score}</div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => startRun(activeBoss)}
                      className="sv-btn-bevel h-10 px-5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioRef.current?.setBossThemeOverride(null);
                        setPhase('select');
                      }}
                      className="sv-btn-bevel h-10 px-4 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 cursor-pointer"
                    >
                      Switch Boss
                    </button>
                  </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Bar */}
          <footer className="border-t border-slate-800 bg-[#080d1a] px-3 sm:px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shrink-0 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 text-slate-400 font-mono">
              <span className="hidden sm:inline">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">A/D</kbd> Move ·{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">Space</kbd> Jump ·{' '}
              </span>
              <span>{hud.heroesLeft} Heroes Left</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => { queuedRef.current.primary = BOSS_PLAY_BUFFER_SEC.primary; }}
                className="min-h-[40px] sm:min-h-[32px] px-3 rounded-lg bg-slate-900 border border-slate-600 hover:border-slate-400 font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation"
              >
                <Swords className="w-3.5 h-3.5 text-slate-200" />
                <span>Cleave (Z/J)</span>
              </button>
              <button
                type="button"
                onClick={() => { queuedRef.current.special = BOSS_PLAY_BUFFER_SEC.special; }}
                className={`min-h-[40px] sm:min-h-[32px] px-3 rounded-lg border font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation ${
                  hud.specialCd <= 0
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{STYLE_LABELS[activeBoss.specialStyle]} (X/K)</span>
              </button>
              <button
                type="button"
                onClick={() => { queuedRef.current.dash = BOSS_PLAY_BUFFER_SEC.dash; }}
                className={`min-h-[40px] sm:min-h-[32px] px-3 rounded-lg border font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation ${
                  hud.dashCd <= 0
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Dash (Shift)</span>
              </button>
              <button
                type="button"
                onClick={() => { queuedRef.current.phase2 = BOSS_PLAY_BUFFER_SEC.phase2; }}
                className={`min-h-[40px] sm:min-h-[32px] px-3 rounded-lg border font-black uppercase flex items-center gap-1.5 cursor-pointer touch-manipulation ${
                  hud.rage >= 100 && !hud.phase2Active
                    ? 'bg-rose-500 border-rose-300 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                {hud.rage >= 100 ? <Flame className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                <span>Phase II (E)</span>
              </button>
            </div>
          </footer>
        </>
      )}

      <ModePauseOverlay
        open={phase === 'playing' && paused}
        modeTitle="Be the Boss"
        accentHex={BP_ACCENT_HEX}
        phaseLabel={`${activeBoss.name} · Wave ${hud.wave}`}
        isRunActive={phase === 'playing'}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitLabel="Boss Picker"
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => {
          setExitConfirmOpen(false);
          setPaused(false);
        }}
        onRestart={() => startRun(activeBoss)}
        onExit={() => {
          setPaused(false);
          setExitConfirmOpen(false);
          audioRef.current?.setBossThemeOverride(null);
          if (demoMode) onExitToMenu();
          else setPhase('select');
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

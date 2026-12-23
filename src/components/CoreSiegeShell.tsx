import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import {
  SIEGE_ARENA_RADIUS,
  SIEGE_CORE_RADIUS,
  SIEGE_OVERCHARGE_COST,
  SIEGE_TURRET_DEFS,
  SIEGE_TURRET_LIST,
  applyTurretBuildOrUpgrade,
  computeSiegeWavePlan,
  computeTurretActionCost,
  computeTurretStats,
  createDefaultSiegePads,
  loadSiegeRecords,
  saveSiegeRunRecord,
  triggerCoreOverchargeCheck,
  type SiegePadSlot,
  type SiegeRecords,
  type SiegeTurretKind,
} from '../game/coreSiegeLogic';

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

const CS_ACCENT_HEX = '#22d3ee';
const CS_SECONDARY_HEX = '#0ea5e9';

interface CoreSiegeShellProps {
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

interface SiegeEnemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  color: string;
  isBoss: boolean;
  slowTimer: number;
  hitFlash: number;
  scrapValue: number;
  damageToCore: number;
}

interface SiegeBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  radius: number;
  life: number;
  splashRadius: number;
  fromHero?: boolean;
}

interface SiegeScrap {
  x: number;
  y: number;
  value: number;
  life: number;
}

interface SiegeArcFx {
  pts: Array<{ x: number; y: number }>;
  color: string;
  life: number;
}

interface SiegeRingFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  duration: number;
}

interface SiegeFloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface SiegeHudState {
  phase: 'lobby' | 'playing' | 'gameover';
  wave: number;
  waveTheme: string;
  waveAccent: string;
  coreHp: number;
  coreMaxHp: number;
  scrap: number;
  kills: number;
  score: number;
  selectedTurret: SiegeTurretKind;
  enemiesRemaining: number;
  turretsBuilt: number;
  records: SiegeRecords;
  nearestPadPrompt: string | null;
}

const CORE_MAX_HP = 250;

export function CoreSiegeShell({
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
}: CoreSiegeShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const exitConfirmRef = useRef(exitConfirmOpen);
  exitConfirmRef.current = exitConfirmOpen;
  const reducedFlashingRef = useRef(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;
  const cpuEnabledRef = useRef<boolean>(cpuEnabled);
  cpuEnabledRef.current = cpuEnabled;
  const cpuBuildCooldownRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;

  const [hud, setHud] = useState<SiegeHudState>(() => ({
    phase: 'lobby',
    wave: 1,
    waveTheme: computeSiegeWavePlan(1).theme.label,
    waveAccent: computeSiegeWavePlan(1).theme.accentHex,
    coreHp: CORE_MAX_HP,
    coreMaxHp: CORE_MAX_HP,
    scrap: 120,
    kills: 0,
    score: 0,
    selectedTurret: 'pulse',
    enemiesRemaining: 0,
    turretsBuilt: 0,
    records: loadSiegeRecords(),
    nearestPadPrompt: null,
  }));

  const stateRef = useRef({
    phase: 'lobby' as 'lobby' | 'playing' | 'gameover',
    wave: 1,
    waveBannerTimer: 0,
    waveBreakTimer: 0,
    enemiesToSpawn: 0,
    spawnTimer: 0,
    bossPending: false,
    coreHp: CORE_MAX_HP,
    coreHitFlash: 0,
    scrap: 120,
    kills: 0,
    score: 0,
    selectedTurret: 'pulse' as SiegeTurretKind,
    heroX: 0,
    heroY: 96,
    heroFacing: 0,
    heroFireCd: 0,
    heroDashCd: 0,
    heroDashTimer: 0,
    heroDashVx: 0,
    heroDashVy: 0,
    pads: createDefaultSiegePads() as SiegePadSlot[],
    enemies: [] as SiegeEnemy[],
    bolts: [] as SiegeBolt[],
    scraps: [] as SiegeScrap[],
    arcs: [] as SiegeArcFx[],
    rings: [] as SiegeRingFx[],
    texts: [] as SiegeFloatingText[],
    nextId: 1,
    keys: new Set<string>(),
    hoveredPadId: -1,
    worldScale: 1,
    viewW: 1280,
    viewH: 720,
    hudTimer: 0,
    elapsed: 0,
    shake: 0,
    records: loadSiegeRecords(),
  });

  const clock = useGameClockControl({
    modeId: 'core_siege',
    paused,
    isRunActive: hud.phase === 'playing',
    demoMode,
    onAutoPause: () => {
      stateRef.current.keys.clear();
      setPaused(true);
    },
  });
  const siegeSpeedRef = clock.speedRef;

  const pushHud = useCallback((force?: boolean) => {
    const s = stateRef.current;
    if (!force && s.hudTimer > 0) return;
    s.hudTimer = 0.08;
    const plan = computeSiegeWavePlan(s.wave);
    let nearestPadPrompt: string | null = null;
    if (s.phase === 'playing') {
      let bestPad: SiegePadSlot | null = null;
      let bestDist = 72;
      for (const pad of s.pads) {
        const d = Math.hypot(s.heroX - pad.x, s.heroY - pad.y);
        if (d < bestDist) {
          bestDist = d;
          bestPad = pad;
        }
      }
      if (bestPad) {
        const cost = computeTurretActionCost(bestPad, s.selectedTurret);
        if (!Number.isFinite(cost)) {
          nearestPadPrompt = `PAD ${bestPad.id + 1}: MAX LV.3`;
        } else if (!bestPad.turret) {
          nearestPadPrompt = `[E] Build ${SIEGE_TURRET_DEFS[s.selectedTurret].name} (${cost})`;
        } else {
          nearestPadPrompt = `[E] Upgrade ${SIEGE_TURRET_DEFS[bestPad.turret.kind].shortLabel} → Lv.${bestPad.turret.level + 1} (${cost})`;
        }
      }
    }
    setHud({
      phase: s.phase,
      wave: s.wave,
      waveTheme: plan.theme.label,
      waveAccent: plan.theme.accentHex,
      coreHp: Math.max(0, Math.ceil(s.coreHp)),
      coreMaxHp: CORE_MAX_HP,
      scrap: s.scrap,
      kills: s.kills,
      score: s.score,
      selectedTurret: s.selectedTurret,
      enemiesRemaining: s.enemies.length + s.enemiesToSpawn + (s.bossPending ? 1 : 0),
      turretsBuilt: s.pads.filter((p) => Boolean(p.turret)).length,
      records: s.records,
      nearestPadPrompt,
    });
  }, []);

  const startWave = useCallback((wave: number) => {
    const s = stateRef.current;
    const plan = computeSiegeWavePlan(wave);
    s.wave = wave;
    s.enemiesToSpawn = plan.enemyCount;
    s.spawnTimer = 0.4;
    s.bossPending = plan.hasBoss;
    s.waveBannerTimer = 2.6;
    s.texts.push({
      x: 0,
      y: -86,
      text: plan.hasBoss ? `WAVE ${wave}: ${plan.theme.label.toUpperCase()} (BOSS!)` : `WAVE ${wave}: ${plan.theme.label.toUpperCase()}`,
      color: plan.theme.accentHex,
      life: 2.2,
    });
    audioRef.current?.setAudioStemState(plan.hasBoss ? 'tension' : 'combat');
  }, []);

  const startRun = useCallback(() => {
    const s = stateRef.current;
    s.phase = 'playing';
    setPaused(false);
    setExitConfirmOpen(false);
    s.coreHp = CORE_MAX_HP;
    s.coreHitFlash = 0;
    s.scrap = 120;
    s.kills = 0;
    s.score = 0;
    s.heroX = 0;
    s.heroY = 96;
    s.heroFireCd = 0;
    s.heroDashCd = 0;
    s.heroDashTimer = 0;
    s.pads = createDefaultSiegePads();
    s.enemies = [];
    s.bolts = [];
    s.scraps = [];
    s.arcs = [];
    s.rings = [];
    s.texts = [];
    s.waveBreakTimer = 0;
    s.shake = 0;
    audioRef.current?.unlock();
    startWave(1);
    pushHud(true);
  }, [pushHud, startWave]);

  const tryInteractPad = useCallback(
    (pad: SiegePadSlot) => {
      const s = stateRef.current;
      if (s.phase !== 'playing') return;
      const result = applyTurretBuildOrUpgrade(pad, s.selectedTurret, s.scrap);
      if (!result.ok) {
        s.texts.push({
          x: pad.x,
          y: pad.y - 28,
          text: result.action === 'maxed' ? 'MAXED!' : `NEED ${result.cost}`,
          color: '#fb7185',
          life: 0.9,
        });
        return;
      }
      s.scrap = result.remainingScrap;
      s.rings.push({
        x: pad.x,
        y: pad.y,
        radius: 12,
        maxRadius: 68,
        color: SIEGE_TURRET_DEFS[pad.turret!.kind].color,
        life: 0.45,
        duration: 0.45,
      });
      s.texts.push({
        x: pad.x,
        y: pad.y - 30,
        text: result.action === 'built' ? 'DEPLOYED!' : `LV.${pad.turret!.level}!`,
        color: SIEGE_TURRET_DEFS[pad.turret!.kind].color,
        life: 1.0,
      });
      audioRef.current?.playPickup('xp');
      pushHud(true);
    },
    [pushHud],
  );

  const tryOvercharge = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'playing') return;
    const oc = triggerCoreOverchargeCheck(s.scrap, s.coreHp, CORE_MAX_HP);
    if (!oc.ok) {
      s.texts.push({
        x: 0,
        y: -58,
        text: `NEED ${SIEGE_OVERCHARGE_COST} SCRAP`,
        color: '#fb7185',
        life: 0.9,
      });
      return;
    }
    s.scrap = oc.remainingScrap;
    s.coreHp = oc.nextCoreHp;
    s.shake = 12;
    s.rings.push({
      x: 0,
      y: 0,
      radius: 26,
      maxRadius: oc.blastRadius,
      color: '#38bdf8',
      life: 0.62,
      duration: 0.62,
    });
    for (const e of s.enemies) {
      const dist = Math.hypot(e.x, e.y);
      if (dist <= oc.blastRadius) {
        e.hp -= oc.damage;
        e.hitFlash = 0.2;
        const nx = dist > 1 ? e.x / dist : 1;
        const ny = dist > 1 ? e.y / dist : 0;
        e.x += nx * 85;
        e.y += ny * 85;
      }
    }
    s.texts.push({
      x: 0,
      y: -66,
      text: 'CORE OVERCHARGE!',
      color: '#7dd3fc',
      life: 1.35,
    });
    audioRef.current?.playStageClear();
    pushHud(true);
  }, [pushHud]);

  const selectTurretKind = useCallback(
    (kind: SiegeTurretKind) => {
      stateRef.current.selectedTurret = kind;
      pushHud(true);
    },
    [pushHud],
  );

  // Sync lobby audio stem & body dataset state
  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused: hud.phase === 'playing' && paused,
        isGameOver: hud.phase === 'gameover',
        isRunActive: hud.phase === 'playing',
      }),
    );
  }, [hud.phase, paused]);

  useEffect(() => {
    audioRef.current?.setBossThemeOverride(null);
    audioRef.current?.setAudioStemState('calm');
    return () => {
      applyBodyGameState('title');
      audioRef.current?.setAudioStemState('calm');
    };
  }, []);

  // Auto-start & auto-restart in Demo Mode
  const demoStartedRef = useRef(false);
  useEffect(() => {
    if (!demoMode || demoStartedRef.current) return;
    demoStartedRef.current = true;
    startRun();
  }, [demoMode, startRun]);

  useEffect(() => {
    if (!demoMode || hud.phase !== 'gameover') return;
    const id = window.setTimeout(() => startRun(), 1800);
    return () => window.clearTimeout(id);
  }, [demoMode, hud.phase, startRun]);

  // Keyboard & game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, canvas.clientWidth || window.innerWidth);
      const h = Math.max(240, canvas.clientHeight || window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = stateRef.current;
      s.viewW = w;
      s.viewH = h;
      s.worldScale = Math.min(w, h) / (SIEGE_ARENA_RADIUS * 2.15);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const s = stateRef.current;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      s.keys.add(code);
      if (code === 'Escape') {
        e.preventDefault();
        if (s.phase === 'playing') {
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
      if (s.phase !== 'playing' || pausedRef.current) return;
      if (code === 'Digit1') selectTurretKind('pulse');
      else if (code === 'Digit2') selectTurretKind('arc');
      else if (code === 'Digit3') selectTurretKind('mortar');
      else if (code === 'Digit4') selectTurretKind('frost');
      else if (code === 'KeyE') {
        let best: SiegePadSlot | null = null;
        let bestDist = 78;
        for (const pad of s.pads) {
          const d = Math.hypot(s.heroX - pad.x, s.heroY - pad.y);
          if (d < bestDist) {
            bestDist = d;
            best = pad;
          }
        }
        if (best) tryInteractPad(best);
      } else if (code === 'KeyR') {
        tryOvercharge();
      } else if (code === 'Space' && s.heroDashCd <= 0) {
        let mx = 0;
        let my = 0;
        if (s.keys.has('KeyA') || s.keys.has('ArrowLeft')) mx -= 1;
        if (s.keys.has('KeyD') || s.keys.has('ArrowRight')) mx += 1;
        if (s.keys.has('KeyW') || s.keys.has('ArrowUp')) my -= 1;
        if (s.keys.has('KeyS') || s.keys.has('ArrowDown')) my += 1;
        const len = Math.hypot(mx, my);
        const ang = len > 0.1 ? Math.atan2(my, mx) : s.heroFacing;
        s.heroDashVx = Math.cos(ang) * 620;
        s.heroDashVy = Math.sin(ang) * 620;
        s.heroDashTimer = 0.16;
        s.heroDashCd = 1.1;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => stateRef.current.keys.delete(e.code);

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const s = stateRef.current;
      return {
        x: (clientX - rect.left - s.viewW * 0.5) / s.worldScale,
        y: (clientY - rect.top - s.viewH * 0.5) / s.worldScale,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = screenToWorld(e.clientX, e.clientY);
      const s = stateRef.current;
      let hit = -1;
      for (const pad of s.pads) {
        if (Math.hypot(p.x - pad.x, p.y - pad.y) <= 34) {
          hit = pad.id;
          break;
        }
      }
      s.hoveredPadId = hit;
    };

    const onPointerDown = (e: PointerEvent) => {
      const p = screenToWorld(e.clientX, e.clientY);
      const s = stateRef.current;
      if (s.phase !== 'playing' || pausedRef.current) return;
      for (const pad of s.pads) {
        if (Math.hypot(p.x - pad.x, p.y - pad.y) <= 38) {
          tryInteractPad(pad);
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const s = stateRef.current;
      const isPaused = pausedRef.current && s.phase === 'playing';
      const stepSim = (dt: number) => {
        s.elapsed += dt;
        s.hudTimer = Math.max(0, s.hudTimer - dt);
        s.shake = Math.max(0, s.shake - dt * 28);
        s.coreHitFlash = Math.max(0, s.coreHitFlash - dt * 3);

      if (s.phase === 'playing') {
        // 1. Hero movement & dash
        let mx = 0;
        let my = 0;
        if (cpuEnabledRef.current) {
          cpuBuildCooldownRef.current = Math.max(0, cpuBuildCooldownRef.current - dt);
          if (s.coreHp < CORE_MAX_HP * 0.55 && s.scrap >= SIEGE_OVERCHARGE_COST) {
            tryOvercharge();
          }
          // Pick an affordable pad to build or upgrade.
          const preferredKinds: SiegeTurretKind[] = ['pulse', 'arc', 'frost', 'mortar'];
          let targetPad: SiegePadSlot | null = null;
          let targetScore = Number.POSITIVE_INFINITY;
          for (const pad of s.pads) {
            const desiredKind = pad.turret ? pad.turret.kind : preferredKinds[pad.id % preferredKinds.length];
            const cost = computeTurretActionCost(pad, desiredKind);
            if (!Number.isFinite(cost) || s.scrap < cost) continue;
            const prio = (pad.turret ? 1000 + pad.turret.level * 400 : 0) + Math.hypot(pad.x - s.heroX, pad.y - s.heroY);
            if (prio < targetScore) {
              targetScore = prio;
              targetPad = pad;
            }
          }
          let tx = 0;
          let ty = 0;
          let hasTarget = false;
          if (targetPad) {
            tx = targetPad.x;
            ty = targetPad.y;
            hasTarget = true;
            if (Math.hypot(tx - s.heroX, ty - s.heroY) < 56 && cpuBuildCooldownRef.current <= 0) {
              if (!targetPad.turret) {
                s.selectedTurret = preferredKinds[targetPad.id % preferredKinds.length];
              }
              tryInteractPad(targetPad);
              cpuBuildCooldownRef.current = 0.55;
            }
          } else if (s.scraps.length > 0) {
            let bestSc = s.scraps[0];
            let bestD = Math.hypot(bestSc.x - s.heroX, bestSc.y - s.heroY);
            for (const sc of s.scraps) {
              const d = Math.hypot(sc.x - s.heroX, sc.y - s.heroY);
              if (d < bestD) {
                bestD = d;
                bestSc = sc;
              }
            }
            tx = bestSc.x;
            ty = bestSc.y;
            hasTarget = true;
          } else if (s.enemies.length > 0) {
            let threat = s.enemies[0];
            let bestCoreD = Math.hypot(threat.x, threat.y);
            for (const e of s.enemies) {
              const cd = Math.hypot(e.x, e.y);
              if (cd < bestCoreD) {
                bestCoreD = cd;
                threat = e;
              }
            }
            const ang = Math.atan2(threat.y, threat.x);
            const standOff = Math.max(105, Math.min(200, Math.hypot(threat.x, threat.y) - 65));
            tx = Math.cos(ang) * standOff;
            ty = Math.sin(ang) * standOff;
            hasTarget = true;
          } else {
            tx = Math.cos(s.elapsed * 0.7) * 125;
            ty = Math.sin(s.elapsed * 0.7) * 125;
            hasTarget = true;
          }
          if (hasTarget) {
            const dx = tx - s.heroX;
            const dy = ty - s.heroY;
            const dist = Math.hypot(dx, dy);
            if (dist > 14) {
              mx = dx / dist;
              my = dy / dist;
              if (dist > 175 && s.heroDashCd <= 0) {
                s.heroDashVx = mx * 620;
                s.heroDashVy = my * 620;
                s.heroDashTimer = 0.16;
                s.heroDashCd = 1.1;
              }
            }
          }
        } else {
          if (s.keys.has('KeyA') || s.keys.has('ArrowLeft')) mx -= 1;
          if (s.keys.has('KeyD') || s.keys.has('ArrowRight')) mx += 1;
          if (s.keys.has('KeyW') || s.keys.has('ArrowUp')) my -= 1;
          if (s.keys.has('KeyS') || s.keys.has('ArrowDown')) my += 1;
        }
        s.heroDashCd = Math.max(0, s.heroDashCd - dt);
        if (s.heroDashTimer > 0) {
          s.heroDashTimer -= dt;
          s.heroX += s.heroDashVx * dt;
          s.heroY += s.heroDashVy * dt;
        } else if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my);
          s.heroX += (mx / len) * 235 * dt;
          s.heroY += (my / len) * 235 * dt;
          s.heroFacing = Math.atan2(my, mx);
        }
        const hDist = Math.hypot(s.heroX, s.heroY);
        if (hDist > SIEGE_ARENA_RADIUS - 28) {
          s.heroX = (s.heroX / hDist) * (SIEGE_ARENA_RADIUS - 28);
          s.heroY = (s.heroY / hDist) * (SIEGE_ARENA_RADIUS - 28);
        }

        // 2. Hero auto-fire at closest enemy
        s.heroFireCd -= dt;
        if (s.heroFireCd <= 0 && s.enemies.length > 0) {
          let best: SiegeEnemy | null = null;
          let bestD = 360;
          for (const e of s.enemies) {
            const d = Math.hypot(e.x - s.heroX, e.y - s.heroY);
            if (d < bestD) {
              bestD = d;
              best = e;
            }
          }
          if (best) {
            const ang = Math.atan2(best.y - s.heroY, best.x - s.heroX);
            s.heroFacing = ang;
            s.bolts.push({
              x: s.heroX,
              y: s.heroY,
              vx: Math.cos(ang) * 580,
              vy: Math.sin(ang) * 580,
              damage: 24 + s.wave * 2,
              color: '#38bdf8',
              radius: 5,
              life: 0.9,
              splashRadius: 0,
              fromHero: true,
            });
            s.heroFireCd = 0.22;
          }
        }

        // 3. Wave spawning
        const plan = computeSiegeWavePlan(s.wave);
        if (s.enemiesToSpawn > 0 || s.bossPending) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const ang = Math.random() * Math.PI * 2;
            const spawnR = SIEGE_ARENA_RADIUS + 18;
            if (s.bossPending && s.enemiesToSpawn <= Math.ceil(plan.enemyCount * 0.5)) {
              s.bossPending = false;
              s.enemies.push({
                id: s.nextId++,
                x: Math.cos(ang) * spawnR,
                y: Math.sin(ang) * spawnR,
                vx: 0,
                vy: 0,
                hp: plan.bossHp,
                maxHp: plan.bossHp,
                speed: Math.max(38, plan.enemySpeed * 0.62),
                radius: 26,
                color: plan.theme.bossColor,
                isBoss: true,
                slowTimer: 0,
                hitFlash: 0,
                scrapValue: 55,
                damageToCore: 38,
              });
            } else if (s.enemiesToSpawn > 0) {
              s.enemiesToSpawn -= 1;
              s.enemies.push({
                id: s.nextId++,
                x: Math.cos(ang) * spawnR,
                y: Math.sin(ang) * spawnR,
                vx: 0,
                vy: 0,
                hp: plan.enemyHp,
                maxHp: plan.enemyHp,
                speed: plan.enemySpeed * (0.9 + Math.random() * 0.22),
                radius: 13,
                color: plan.theme.enemyColor,
                isBoss: false,
                slowTimer: 0,
                hitFlash: 0,
                scrapValue: 11,
                damageToCore: 14,
              });
            }
            s.spawnTimer = plan.spawnInterval;
          }
        } else if (s.enemies.length === 0) {
          if (s.waveBreakTimer <= 0) {
            s.waveBreakTimer = 2.0;
            const waveBonus = 30 + s.wave * 8;
            s.scrap += waveBonus;
            s.score += 120 * s.wave;
            s.texts.push({
              x: 0,
              y: -74,
              text: `WAVE CLEAR! +${waveBonus} SCRAP`,
              color: '#4ade80',
              life: 1.6,
            });
            audioRef.current?.playPickup('maxhp');
          } else {
            s.waveBreakTimer -= dt;
            if (s.waveBreakTimer <= 0) {
              startWave(s.wave + 1);
            }
          }
        }

        // 4. Turret AI
        for (const pad of s.pads) {
          const t = pad.turret;
          if (!t) continue;
          t.flashTimer = Math.max(0, t.flashTimer - dt);
          t.cooldown -= dt;
          if (t.cooldown > 0 || s.enemies.length === 0) continue;
          const st = computeTurretStats(t.kind, t.level);
          const def = SIEGE_TURRET_DEFS[t.kind];

          let target: SiegeEnemy | null = null;
          let bestCoreDist = Number.POSITIVE_INFINITY;
          for (const e of s.enemies) {
            if (Math.hypot(e.x - pad.x, e.y - pad.y) <= st.range) {
              const cd = Math.hypot(e.x, e.y);
              if (cd < bestCoreDist) {
                bestCoreDist = cd;
                target = e;
              }
            }
          }
          if (!target) continue;

          t.angle = Math.atan2(target.y - pad.y, target.x - pad.x);
          t.cooldown = 1 / st.fireRate;
          t.flashTimer = 0.14;

          if (t.kind === 'arc') {
            const pts: Array<{ x: number; y: number }> = [{ x: pad.x, y: pad.y }];
            const hitSet = new Set<number>();
            let cur: SiegeEnemy | null = target;
            for (let c = 0; c < st.chainCount && cur; c++) {
              hitSet.add(cur.id);
              pts.push({ x: cur.x, y: cur.y });
              cur.hp -= st.damage;
              cur.hitFlash = 0.12;
              let next: SiegeEnemy | null = null;
              let nextDist = 140;
              for (const cand of s.enemies) {
                if (hitSet.has(cand.id)) continue;
                const d = Math.hypot(cand.x - cur.x, cand.y - cur.y);
                if (d < nextDist) {
                  nextDist = d;
                  next = cand;
                }
              }
              cur = next;
            }
            s.arcs.push({ pts, color: def.color, life: 0.16 });
          } else if (t.kind === 'frost') {
            s.rings.push({
              x: pad.x,
              y: pad.y,
              radius: 16,
              maxRadius: st.range,
              color: def.color,
              life: 0.42,
              duration: 0.42,
            });
            for (const e of s.enemies) {
              if (Math.hypot(e.x - pad.x, e.y - pad.y) <= st.range) {
                e.hp -= st.damage;
                e.slowTimer = Math.max(e.slowTimer, 2.2);
                e.hitFlash = 0.1;
              }
            }
          } else {
            s.bolts.push({
              x: pad.x,
              y: pad.y,
              vx: Math.cos(t.angle) * (t.kind === 'mortar' ? 340 : 520),
              vy: Math.sin(t.angle) * (t.kind === 'mortar' ? 340 : 520),
              damage: st.damage,
              color: def.color,
              radius: t.kind === 'mortar' ? 8 : 5,
              life: t.kind === 'mortar' ? 1.1 : 0.72,
              splashRadius: st.splashRadius,
            });
          }
        }

        // 5. Bolts
        for (let i = s.bolts.length - 1; i >= 0; i--) {
          const b = s.bolts[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;
          let hit = false;
          for (const e of s.enemies) {
            if (Math.hypot(e.x - b.x, e.y - b.y) <= e.radius + b.radius) {
              hit = true;
              if (b.splashRadius > 0) {
                s.rings.push({
                  x: b.x,
                  y: b.y,
                  radius: 10,
                  maxRadius: b.splashRadius,
                  color: b.color,
                  life: 0.35,
                  duration: 0.35,
                });
                for (const other of s.enemies) {
                  if (Math.hypot(other.x - b.x, other.y - b.y) <= b.splashRadius) {
                    other.hp -= b.damage;
                    other.hitFlash = 0.12;
                  }
                }
              } else {
                e.hp -= b.damage;
                e.hitFlash = 0.12;
              }
              break;
            }
          }
          if (hit || b.life <= 0) s.bolts.splice(i, 1);
        }

        // 6. Enemies move toward Core & die -> drop Scrap
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];
          e.hitFlash = Math.max(0, e.hitFlash - dt);
          e.slowTimer = Math.max(0, e.slowTimer - dt);
          if (e.hp <= 0) {
            s.kills += 1;
            s.score += e.isBoss ? 300 : 25;
            s.scraps.push({ x: e.x, y: e.y, value: e.scrapValue, life: 14 });
            s.rings.push({
              x: e.x,
              y: e.y,
              radius: 6,
              maxRadius: e.isBoss ? 68 : 28,
              color: e.color,
              life: 0.28,
              duration: 0.28,
            });
            s.enemies.splice(i, 1);
            continue;
          }
          const d = Math.hypot(e.x, e.y);
          const spd = e.speed * (e.slowTimer > 0 ? 0.45 : 1);
          if (d > SIEGE_CORE_RADIUS + e.radius) {
            e.x -= (e.x / d) * spd * dt;
            e.y -= (e.y / d) * spd * dt;
          } else {
            s.coreHp -= e.damageToCore;
            s.coreHitFlash = 1;
            s.shake = 10;
            audioRef.current?.playImpact(true, false);
            if (e.isBoss) {
              e.x *= 1.9;
              e.y *= 1.9;
            } else {
              s.enemies.splice(i, 1);
            }
            if (s.coreHp <= 0) {
              s.coreHp = 0;
              s.phase = 'gameover';
              s.records = saveSiegeRunRecord(s.wave, s.kills, s.score);
              audioRef.current?.setAudioStemState('calm');
              pushHud(true);
            } else if (s.coreHp < CORE_MAX_HP * 0.35) {
              audioRef.current?.setAudioStemState('tension');
            }
          }
        }

        // 7. Magnetic scrap collection
        for (let i = s.scraps.length - 1; i >= 0; i--) {
          const sc = s.scraps[i];
          sc.life -= dt;
          const d = Math.hypot(s.heroX - sc.x, s.heroY - sc.y);
          if (d < 155) {
            const pull = 390 + (155 - d) * 2.1;
            sc.x += ((s.heroX - sc.x) / Math.max(1, d)) * pull * dt;
            sc.y += ((s.heroY - sc.y) / Math.max(1, d)) * pull * dt;
          }
          if (d < 24) {
            s.scrap += sc.value;
            s.scraps.splice(i, 1);
          } else if (sc.life <= 0) {
            s.scraps.splice(i, 1);
          }
        }
      }

      // FX fade
      for (let i = s.arcs.length - 1; i >= 0; i--) {
        s.arcs[i].life -= dt;
        if (s.arcs[i].life <= 0) s.arcs.splice(i, 1);
      }
      for (let i = s.rings.length - 1; i >= 0; i--) {
        const r = s.rings[i];
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.duration);
        r.radius = 10 + (r.maxRadius - 10) * (1 - Math.pow(1 - p, 3));
        if (r.life <= 0) s.rings.splice(i, 1);
      }
      for (let i = s.texts.length - 1; i >= 0; i--) {
        s.texts[i].life -= dt;
        s.texts[i].y -= 28 * dt;
        if (s.texts[i].life <= 0) s.texts.splice(i, 1);
      }
      };

      if (!isPaused) {
        runScaledSubsteps(rawDt, siegeSpeedRef.current, 0.025, stepSim);
      }

      // RENDER
      ctx.fillStyle = '#07090f';
      ctx.fillRect(0, 0, s.viewW, s.viewH);

      ctx.save();
      const sx = !reducedFlashingRef.current && s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
      const sy = !reducedFlashingRef.current && s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
      ctx.translate(s.viewW * 0.5 + sx, s.viewH * 0.5 + sy);
      ctx.scale(s.worldScale, s.worldScale);

      // Arena perimeter & subtle concentric rings
      for (const r of [152, 290, SIEGE_ARENA_RADIUS]) {
        ctx.strokeStyle = r === SIEGE_ARENA_RADIUS ? 'rgba(56, 189, 248, 0.35)' : 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = r === SIEGE_ARENA_RADIUS ? 2.5 : 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Radial spoke guides
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (const pad of s.pads) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo((pad.x / 152) * SIEGE_ARENA_RADIUS, (pad.y / 152) * SIEGE_ARENA_RADIUS);
        ctx.stroke();
      }

      // Expanding rings
      for (const r of s.rings) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.life / r.duration);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Turret build pads & turrets
      for (const pad of s.pads) {
        const hovered = s.hoveredPadId === pad.id;
        const near = Math.hypot(s.heroX - pad.x, s.heroY - pad.y) < 72;
        ctx.save();
        ctx.translate(pad.x, pad.y);
        if ((hovered || near) && pad.turret) {
          const st = computeTurretStats(pad.turret.kind, pad.turret.level);
          ctx.strokeStyle = SIEGE_TURRET_DEFS[pad.turret.kind].color;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, st.range, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = hovered || near ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = pad.turret
          ? SIEGE_TURRET_DEFS[pad.turret.kind].color
          : hovered || near
            ? '#38bdf8'
            : '#334155';
        ctx.lineWidth = hovered || near ? 3 : 2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = Math.cos(a) * 26;
          const py = Math.sin(a) * 26;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (pad.turret) {
          const def = SIEGE_TURRET_DEFS[pad.turret.kind];
          ctx.rotate(pad.turret.angle);
          ctx.fillStyle = pad.turret.flashTimer > 0
            ? (reducedFlashingRef.current ? '#fde68a' : '#ffffff')
            : def.color;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(0, -4, 18, 8);
          ctx.rotate(-pad.turret.angle);
          for (let lv = 0; lv < pad.turret.level; lv++) {
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(-8 + lv * 8, 17, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = '#64748b';
          ctx.font = '800 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('+', 0, 4);
        }
        ctx.restore();
      }

      // Central Vector Core
      const coreRatio = Math.max(0, s.coreHp / CORE_MAX_HP);
      const coreColor = s.coreHitFlash > 0 ? '#ef4444' : coreRatio > 0.35 ? '#38bdf8' : '#f43f5e';
      ctx.save();
      const pulse = 1 + Math.sin(s.elapsed * 3.8) * 0.06;
      ctx.fillStyle = coreColor;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, SIEGE_CORE_RADIUS * 1.48 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, SIEGE_CORE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(0, -20 * pulse);
      ctx.lineTo(16 * pulse, 0);
      ctx.lineTo(0, 20 * pulse);
      ctx.lineTo(-16 * pulse, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Scrap pickups
      for (const sc of s.scraps) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Enemies
      for (const e of s.enemies) {
        ctx.save();
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.slowTimer > 0 ? '#67e8f9' : e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fill();
        if (e.isBoss || e.hp < e.maxHp) {
          const bw = e.isBoss ? 52 : 24;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(e.x - bw * 0.5, e.y - e.radius - 9, bw, 4);
          ctx.fillStyle = e.isBoss ? '#f43f5e' : '#4ade80';
          ctx.fillRect(e.x - bw * 0.5, e.y - e.radius - 9, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
        ctx.restore();
      }

      // Chain lightning arcs
      for (const arc of s.arcs) {
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = Math.max(0, arc.life / 0.16);
        ctx.beginPath();
        arc.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();
      }

      // Bolts
      for (const b of s.bolts) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hero avatar
      ctx.save();
      ctx.translate(s.heroX, s.heroY);
      ctx.rotate(s.heroFacing);
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Floating text
      ctx.textAlign = 'center';
      for (const ft of s.texts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life);
        ctx.font = '800 13px system-ui, sans-serif';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
      pushHud();
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [demoMode, onExitToMenu, pushHud, selectTurretKind, startWave, tryInteractPad, tryOvercharge]);

  return (
    <div
      style={getModeGlassVars(CS_ACCENT_HEX, { secondaryHex: CS_SECONDARY_HEX }) as React.CSSProperties}
      className="sv-home-atmosphere fixed inset-0 z-40 flex flex-col bg-[#07090f] text-slate-100 select-none overflow-hidden font-sans"
    >
      <ModeShellHeader
        modeTitle="Core Siege"
        phaseLabel={
          hud.phase === 'lobby'
            ? 'Lobby'
            : `Wave ${hud.wave} · Core ${hud.coreHp}/${hud.coreMaxHp}`
        }
        demoMode={demoMode}
        paused={paused}
        canPause={hud.phase === 'playing'}
        onExit={() => {
          if (hud.phase === 'playing' && !demoMode) {
            setPaused(true);
            setExitConfirmOpen(true);
            return;
          }
          onExitToMenu();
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
        helpModeId="core_siege"
        accentHex={CS_ACCENT_HEX}
        extraCenterSlot={
          hud.phase === 'playing' ? (
            <div className="flex items-center gap-2 font-mono-num tabular-nums text-[11px] text-slate-300">
              <span className="text-amber-300 font-semibold">SCRAP {hud.scrap}</span>
              <span className="text-slate-600">·</span>
              <span className="text-rose-300 font-semibold">HOSTILES {hud.enemiesRemaining}</span>
              <span className="text-slate-600">·</span>
              <span>KO {hud.kills}</span>
            </div>
          ) : undefined
        }
      />

      <div className="relative flex-1 min-h-0 overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair touch-none select-none" />

      {/* Bottom Turret Bar */}
      {hud.phase === 'playing' && (
        <div className="absolute bottom-3 pb-[env(safe-area-inset-bottom)] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[96vw]">
          {hud.nearestPadPrompt && (
            <div className="px-3 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/70 text-[11px] font-black text-cyan-200 tracking-wide">
              {hud.nearestPadPrompt}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-950/90 border border-slate-700/90">
            {SIEGE_TURRET_LIST.map((t) => {
              const selected = hud.selectedTurret === t.kind;
              return (
                <button
                  key={t.kind}
                  type="button"
                  onClick={() => selectTurretKind(t.kind)}
                  className={`min-h-[44px] px-3 py-1.5 rounded border text-left transition-colors cursor-pointer touch-manipulation ${
                    selected
                      ? 'bg-slate-800 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-[11px] font-black tracking-wide flex items-center gap-1.5">
                    <span className="text-slate-400 font-mono-num">[{t.hotkey}]</span>
                    <span style={{ color: t.color }}>{t.shortLabel}</span>
                  </div>
                  <div className="text-[10px] font-mono-num text-amber-300">{t.baseCost} Scrap</div>
                </button>
              );
            })}
            <button
              type="button"
              onClick={tryOvercharge}
              disabled={hud.scrap < SIEGE_OVERCHARGE_COST}
              className="min-h-[44px] px-3 py-1.5 rounded border border-sky-400/70 bg-sky-500/15 hover:bg-sky-500/30 disabled:opacity-40 text-left cursor-pointer touch-manipulation"
            >
              <div className="text-[11px] font-black text-sky-200 flex items-center gap-1">
                <Zap className="w-3 h-3" />
                [R] OVERCHARGE
              </div>
              <div className="text-[10px] font-mono-num text-amber-300">{SIEGE_OVERCHARGE_COST} Scrap</div>
            </button>
          </div>
          <div className="hidden sm:block text-[10px] text-slate-400">
            WASD/Arrows Move · Space Dash · Click Pad or [E] Build/Upgrade · [1–4] Turret · [R] Overcharge
          </div>
        </div>
      )}

      {/* Lobby Overlay */}
      {hud.phase === 'lobby' && (
        <div
          data-sv-menu-overlay="true"
          className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#07090f]/74 backdrop-blur-sm"
        >
          <div
            style={buildModeGlassPanelStyle(CS_ACCENT_HEX, { secondaryHex: CS_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-xl rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${CS_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-black tracking-widest text-cyan-300 uppercase mb-1">
              <Flame className="w-4 h-4" />
              Survivors × Tower Defense Hybrid
            </div>
            <h1 className="font-display text-4xl font-black tracking-tight text-white">CORE SIEGE</h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Defend the central Vector Core against escalating universe raids. Dash through waves,
              collect scrap, and click or walk onto the 6 hex pads to deploy & upgrade Pulse, Arc
              Tesla, Nova Mortar, and Stasis Pylon turrets.
            </p>
            <div className="grid grid-cols-3 gap-2.5 my-5 font-mono-num">
              <div className="p-3 rounded-xl bg-slate-950/65 border border-slate-700/60">
                <div className="text-[10px] text-slate-400 uppercase font-sans">Best Wave</div>
                <div className="text-xl font-black text-cyan-300">{hud.records.bestWave}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/65 border border-slate-700/60">
                <div className="text-[10px] text-slate-400 uppercase font-sans">Best Kills</div>
                <div className="text-xl font-black text-rose-300">{hud.records.bestKills}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/65 border border-slate-700/60">
                <div className="text-[10px] text-slate-400 uppercase font-sans">Best Score</div>
                <div className="text-xl font-black text-amber-300">{hud.records.bestScore}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={startRun}
              className="sv-btn-bevel w-full h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Deploy & Defend Core
            </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {hud.phase === 'gameover' && (
        <div
          data-sv-menu-overlay="true"
          className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#07090f]/78 backdrop-blur-sm"
        >
          <div
            style={buildModeGlassPanelStyle('#fb7185', { secondaryHex: CS_ACCENT_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-md rounded-2xl border text-center overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: 'linear-gradient(90deg, transparent 0%, #fb7185 50%, transparent 100%)',
              }}
              aria-hidden="true"
            />
            <div className="p-6">
            <div className="text-xs font-black tracking-widest text-rose-400 uppercase">Core Breached</div>
            <h2 className="font-display text-3xl font-black text-white mt-1">SIEGE ENDED</h2>
            <div className="grid grid-cols-3 gap-2 my-5 font-mono-num">
              <div className="p-2.5 rounded-xl bg-slate-950/65 border border-slate-700/60">
                <div className="text-[10px] text-slate-400 uppercase font-sans">Wave</div>
                <div className="text-lg font-black text-cyan-300">{hud.wave}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/65 border border-slate-700/60">
                <div className="text-[10px] text-slate-400 uppercase font-sans">Kills</div>
                <div className="text-lg font-black text-rose-300">{hud.kills}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/65 border border-slate-700/60">
                <div className="text-[10px] text-slate-400 uppercase font-sans">Score</div>
                <div className="text-lg font-black text-amber-300">{hud.score}</div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startRun}
                className="sv-btn-bevel flex-1 h-11 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Retry
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="sv-btn-bevel h-11 px-4 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-200 cursor-pointer"
              >
                Menu
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
      </div>

      <ModePauseOverlay
        open={hud.phase === 'playing' && paused}
        modeTitle="Core Siege"
        accentHex={CS_ACCENT_HEX}
        phaseLabel={`Wave ${hud.wave} · ${hud.waveTheme}`}
        isRunActive={hud.phase === 'playing'}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => {
          setExitConfirmOpen(false);
          setPaused(false);
        }}
        onRestart={startRun}
        onExit={() => {
          setPaused(false);
          setExitConfirmOpen(false);
          onExitToMenu();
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

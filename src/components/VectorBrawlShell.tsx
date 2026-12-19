import {
  ArrowLeft,
  Crown,
  Gamepad2,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine } from '../game/audio';
import { FIGHTER_COLORS } from '../game/colors';
import { getActiveGamepadProfile, loadGamepadProfiles } from '../lib/gamepadProfiles';
import {
  BRAWL_ARCHETYPE_LIST,
  BRAWL_ARCHETYPES,
  BRAWL_ATTACKS,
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
  type BrawlFighter,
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
  onToggleMute: () => void;
  onExitToMenu: () => void;
}

type ShellPhase = 'setup' | 'playing' | 'results';

interface HudFighterSnap {
  slot: number;
  label: string;
  archetype: BrawlArchetypeId;
  hex: string;
  percent: number;
  stocks: number;
  eliminated: boolean;
  kos: number;
  spikes: number;
  damageDealt: number;
  shieldBroken: boolean;
  isCpu: boolean;
}

function percentColor(pct: number): string {
  if (pct >= 140) return '#fb7185';
  if (pct >= 95) return '#fb923c';
  if (pct >= 55) return '#fde047';
  return '#f8fafc';
}

function drawFighter(ctx: CanvasRenderingContext2D, f: BrawlFighter, time: number): void {
  if (f.eliminated) return;
  const blink = f.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;

  ctx.save();
  ctx.translate(f.x, f.y);

  // Angel drop-in respawn platform.
  if (f.respawnPlatformTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.shadowColor = f.hex;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-28, 2);
    ctx.lineTo(28, 2);
    ctx.lineTo(18, 12);
    ctx.lineTo(-18, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Player overhead chevron badge.
  ctx.save();
  ctx.translate(0, -84);
  ctx.fillStyle = f.hex;
  ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.label, 0, -6);
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(6, -2);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Shield bubble.
  if (f.shielding && f.shieldHp > 0) {
    const r = 20 + (f.shieldHp / 100) * 26;
    ctx.save();
    ctx.globalAlpha = 0.25 + (f.shieldHp / 100) * 0.22;
    ctx.fillStyle = f.hex;
    ctx.beginPath();
    ctx.arc(0, -32, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = f.hex;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Tumble pivot around torso center.
  ctx.save();
  if (f.hitstunTimer > 0) {
    ctx.translate(0, -32);
    ctx.rotate(f.tumbleAngle);
    ctx.translate(0, 32);
  }
  ctx.scale(f.facing, 1);

  if (blink) ctx.globalAlpha = 0.48;
  if (f.dodgeTimer > 0) ctx.globalAlpha = 0.35;

  const isMoving = f.grounded && Math.abs(f.vx) > 35;
  const runCycle = isMoving ? Math.sin(f.animTime * 16) : 0;
  const idleBob = f.grounded ? Math.sin(f.animTime * 4) * 1.8 : 0;
  const bodyStroke = f.flashTimer > 0 ? '#ffffff' : f.hex;
  const coreFill = f.flashTimer > 0 ? '#ffffff' : '#f8fafc';
  const lineW = f.archetype === 'vanguard' ? 7 : f.archetype === 'cipher' ? 4.5 : 5.5;
  const scaleMod = f.archetype === 'vanguard' ? 1.1 : f.archetype === 'cipher' ? 0.94 : 1.0;
  ctx.scale(scaleMod, scaleMod);

  ctx.strokeStyle = bodyStroke;
  ctx.fillStyle = coreFill;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = f.hex;
  ctx.shadowBlur = f.flashTimer > 0 ? 22 : f.percent >= 120 ? 16 : 10;

  // Cape / scarf accent for Cipher and Nova.
  if (f.archetype === 'cipher' || f.archetype === 'nova') {
    ctx.save();
    ctx.strokeStyle = f.hex;
    ctx.globalAlpha *= 0.85;
    ctx.lineWidth = f.archetype === 'cipher' ? 4 : 5;
    ctx.beginPath();
    ctx.moveTo(-2, -46 + idleBob);
    ctx.quadraticCurveTo(
      -20,
      -42 + Math.sin(f.animTime * 11) * 7,
      -34,
      -28 + Math.cos(f.animTime * 9) * 8,
    );
    ctx.stroke();
    ctx.restore();
  }

  // Legs.
  ctx.lineWidth = lineW;
  const legSpread = f.grounded ? runCycle * 15 : 10;
  ctx.beginPath();
  ctx.moveTo(0, -24 + idleBob);
  ctx.lineTo(-legSpread, -2);
  ctx.moveTo(0, -24 + idleBob);
  ctx.lineTo(legSpread, -2);
  ctx.stroke();

  // Torso.
  ctx.beginPath();
  ctx.moveTo(0, -24 + idleBob);
  ctx.lineTo(0, -48 + idleBob);
  ctx.stroke();

  // Arms.
  let handX = 16;
  let handY = -36 + idleBob;
  if (f.attack) {
    const spec = BRAWL_ATTACKS[f.attack.kind];
    const progress = f.attack.timer / Math.max(0.01, spec.startup + spec.active + spec.recovery);
    if (f.attack.kind === 'smash_side' || f.attack.kind === 'jab') {
      handX = 24 + Math.sin(Math.min(1, progress * 2) * Math.PI) * 18;
      handY = -35;
    } else if (f.attack.kind === 'smash_up' || f.attack.kind === 'special_up') {
      handX = 10;
      handY = -74;
    } else if (f.attack.kind === 'spike_down') {
      handX = 10;
      handY = 2;
    } else if (f.attack.kind === 'special_neutral') {
      handX = 26;
      handY = -38;
    }
  }
  ctx.beginPath();
  ctx.moveTo(0, -44 + idleBob);
  ctx.lineTo(-13 - runCycle * 6, -30 + idleBob);
  ctx.moveTo(0, -44 + idleBob);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Head.
  ctx.beginPath();
  ctx.arc(0, -58 + idleBob, f.archetype === 'vanguard' ? 11.5 : 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();

  // Archetype crest / visor.
  ctx.fillStyle = f.hex;
  if (f.archetype === 'vanguard') {
    ctx.fillRect(-13, -52 + idleBob, 26, 6);
  } else if (f.archetype === 'nova') {
    ctx.beginPath();
    ctx.ellipse(0, -72 + idleBob, 11, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillRect(1, -61 + idleBob, 9, 4);
  }

  // Active melee swoosh arc.
  if (f.attack) {
    const spec = BRAWL_ATTACKS[f.attack.kind];
    if (f.attack.timer >= spec.startup && f.attack.timer <= spec.startup + spec.active && spec.reachX > 0) {
      ctx.save();
      ctx.strokeStyle = spec.isSpike ? '#fde047' : f.hex;
      ctx.shadowColor = spec.isSpike ? '#facc15' : f.hex;
      ctx.shadowBlur = 18;
      ctx.lineWidth = spec.kind === 'jab' ? 5 : 9;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      if (spec.kind === 'smash_up' || spec.kind === 'special_up') {
        ctx.arc(6, -54, 42, -Math.PI * 0.95, -Math.PI * 0.05);
      } else if (spec.kind === 'spike_down') {
        ctx.arc(4, -6, 36, Math.PI * 0.1, Math.PI * 0.9);
      } else {
        ctx.arc(16, -34, spec.reachX * 0.6, -Math.PI * 0.45, Math.PI * 0.45);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();

  // Dizzy stars when Shield Broken.
  if (f.shieldBreakTimer > 0) {
    for (let i = 0; i < 3; i++) {
      const a = time * 5.2 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 18, -76 + Math.sin(a) * 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function VectorBrawlShell({
  audio,
  muted,
  onToggleMute,
  onExitToMenu,
}: VectorBrawlShellProps) {
  const [config, setConfig] = useState<BrawlMatchConfig>(() => createDefaultBrawlConfig());
  const [phase, setPhase] = useState<ShellPhase>('setup');
  const [records, setRecords] = useState<BrawlRecords>(() => loadBrawlRecords());
  const [hudFighters, setHudFighters] = useState<HudFighterSnap[]>([]);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [winnerSlot, setWinnerSlot] = useState<number | null>(null);
  const [showControls, setShowControls] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });
  const simRef = useRef<BrawlState | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const queuedRef = useRef<Record<number, Partial<Record<'jump' | 'light' | 'heavy' | 'special' | 'dodge', boolean>>>>({
    0: {},
    1: {},
  });
  const prevPadBtnsRef = useRef<Record<number, Record<number, boolean>>>({});
  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const phaseRef = useRef<ShellPhase>(phase);
  phaseRef.current = phase;
  const savedMatchRef = useRef(false);

  const activeCount = useMemo(
    () => config.slots.filter((s) => s.kind !== 'off').length,
    [config.slots],
  );

  useEffect(() => {
    document.body.dataset.state = phase === 'playing' ? 'playing' : 'title';
    return () => {
      document.body.dataset.state = 'title';
    };
  }, [phase]);

  useEffect(() => {
    if (!audio) return;
    if (phase === 'setup') audio.setAudioStemState('calm');
    else if (phase === 'playing') audio.setAudioStemState('combat');
    else audio.setAudioStemState('victory');
  }, [audio, phase]);

  const startMatch = useCallback(
    (overrideCfg?: BrawlMatchConfig) => {
      const targetCfg = overrideCfg ?? config;
      if (targetCfg.slots.filter((s) => s.kind !== 'off').length < 2) return;
      savedMatchRef.current = false;
      const st = createBrawlState(targetCfg);
      simRef.current = st;
      queuedRef.current = { 0: {}, 1: {} };
      setWinnerSlot(null);
      setTimeRemaining(st.timeRemaining);
      setHudFighters(
        st.fighters.map((f) => ({
          slot: f.slot,
          label: f.label,
          archetype: f.archetype,
          hex: f.hex,
          percent: f.percent,
          stocks: f.stocks,
          eliminated: f.eliminated,
          kos: f.kos,
          spikes: f.spikes,
          damageDealt: f.damageDealt,
          shieldBroken: false,
          isCpu: f.isCpu,
        })),
      );
      audioRef.current?.unlock();
      setPhase('playing');
    },
    [config],
  );

  // Keyboard listeners.
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (phaseRef.current === 'playing') {
          setPhase('setup');
        } else {
          onExitToMenu();
        }
        return;
      }
      if (phaseRef.current !== 'playing') return;
      const gameKeys = new Set([
        'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyR', 'ShiftLeft', 'Space',
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyL', 'Comma', 'Period', 'Slash', 'Semicolon', 'ShiftRight',
      ]);
      if (gameKeys.has(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'KeyW' || e.code === 'Space') queuedRef.current[0].jump = true;
        if (e.code === 'KeyF') queuedRef.current[0].light = true;
        if (e.code === 'KeyG') queuedRef.current[0].heavy = true;
        if (e.code === 'KeyH') queuedRef.current[0].special = true;
        if (e.code === 'KeyR' || e.code === 'ShiftLeft') queuedRef.current[0].dodge = true;

        if (e.code === 'ArrowUp') queuedRef.current[1].jump = true;
        if (e.code === 'KeyJ' || e.code === 'Comma') queuedRef.current[1].light = true;
        if (e.code === 'KeyK' || e.code === 'Period') queuedRef.current[1].heavy = true;
        if (e.code === 'KeyL' || e.code === 'Slash') queuedRef.current[1].special = true;
        if (e.code === 'Semicolon' || e.code === 'ShiftRight') queuedRef.current[1].dodge = true;
      }
      keysRef.current.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [onExitToMenu]);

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
    let lastTs = performance.now();
    let hudTick = 0;

    const readInputs = (): Partial<Record<number, BrawlInputFrame>> => {
      const keys = keysRef.current;
      const out: Partial<Record<number, BrawlInputFrame>> = {};

      // Keyboard P1.
      out[0] = {
        moveX: (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
        moveY: (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0),
        jumpPressed: Boolean(queuedRef.current[0].jump),
        lightPressed: Boolean(queuedRef.current[0].light),
        heavyPressed: Boolean(queuedRef.current[0].heavy),
        specialPressed: Boolean(queuedRef.current[0].special),
        shieldHeld: keys.has('ShiftLeft') || keys.has('KeyR'),
        dodgePressed: Boolean(queuedRef.current[0].dodge),
      };
      // Keyboard P2.
      out[1] = {
        moveX: (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0),
        moveY: (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0),
        jumpPressed: Boolean(queuedRef.current[1].jump),
        lightPressed: Boolean(queuedRef.current[1].light),
        heavyPressed: Boolean(queuedRef.current[1].heavy),
        specialPressed: Boolean(queuedRef.current[1].special),
        shieldHeld: keys.has('ShiftRight') || keys.has('Semicolon'),
        dodgePressed: Boolean(queuedRef.current[1].dodge),
      };
      queuedRef.current[0] = {};
      queuedRef.current[1] = {};

      // Gamepad API overlay for slots 0–3 (honors saved controller profile).
      const activePad = getActiveGamepadProfile(loadGamepadProfiles());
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
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const st = simRef.current;
      const canvas = canvasRef.current;
      if (st && canvas) {
        stepBrawlState(st, readInputs(), dt);

        // Audio cues.
        const a = audioRef.current;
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
            else if (ev === 'ko') a.playWaveTransition(true);
            else if (ev === 'go') a.playWaveTransition(false);
            else if (ev === 'finish') a.playSymphonicVictory();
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
          setHudFighters(
            st.fighters.map((f) => ({
              slot: f.slot,
              label: f.label,
              archetype: f.archetype,
              hex: f.hex,
              percent: f.percent,
              stocks: f.stocks,
              eliminated: f.eliminated,
              kos: f.kos,
              spikes: f.spikes,
              damageDealt: f.damageDealt,
              shieldBroken: f.shieldBreakTimer > 0,
              isCpu: f.isCpu,
            })),
          );
          setTimeout(() => {
            if (phaseRef.current === 'playing') setPhase('results');
          }, 1250);
        }

        // Throttled HUD sync.
        hudTick += dt;
        if (hudTick >= 0.06) {
          hudTick = 0;
          setTimeRemaining(st.timeRemaining);
          setHudFighters(
            st.fighters.map((f) => ({
              slot: f.slot,
              label: f.label,
              archetype: f.archetype,
              hex: f.hex,
              percent: f.percent,
              stocks: f.stocks,
              eliminated: f.eliminated,
              kos: f.kos,
              spikes: f.spikes,
              damageDealt: f.damageDealt,
              shieldBroken: f.shieldBreakTimer > 0,
              isCpu: f.isCpu,
            })),
          );
        }

        // Render!
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const { w, h } = sizeRef.current;
          // Backdrop sky.
          const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
          bgGrad.addColorStop(0, st.stage.skyTop);
          bgGrad.addColorStop(1, st.stage.skyBottom);
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          // Fit 1280×720 virtual stage cleanly inside viewport.
          const scale = Math.min(w / BRAWL_WIDTH, h / BRAWL_HEIGHT);
          const offX = (w - BRAWL_WIDTH * scale) * 0.5;
          const offY = (h - BRAWL_HEIGHT * scale) * 0.5;
          const sx = st.shakeAmp > 0 ? (Math.random() - 0.5) * st.shakeAmp * 2 : 0;
          const sy = st.shakeAmp > 0 ? (Math.random() - 0.5) * st.shakeAmp * 2 : 0;

          ctx.save();
          ctx.translate(offX + sx, offY + sy);
          ctx.scale(scale, scale);

          // Background grid.
          ctx.strokeStyle = st.stage.gridColor;
          ctx.lineWidth = 1;
          for (let gx = 0; gx <= BRAWL_WIDTH; gx += 80) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, BRAWL_HEIGHT);
            ctx.stroke();
          }
          for (let gy = 0; gy <= BRAWL_HEIGHT; gy += 80) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(BRAWL_WIDTH, gy);
            ctx.stroke();
          }

          // Subtle blast-zone corner danger frame.
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.22)';
          ctx.setLineDash([12, 10]);
          ctx.lineWidth = 2;
          ctx.strokeRect(18, 18, BRAWL_WIDTH - 36, BRAWL_HEIGHT - 36);
          ctx.setLineDash([]);

          // Stage platforms.
          for (const p of st.stage.platforms) {
            ctx.save();
            if (p.solid) {
              const pg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
              pg.addColorStop(0, '#1e293b');
              pg.addColorStop(1, '#090d16');
              ctx.fillStyle = pg;
              ctx.fillRect(p.x, p.y, p.w, p.h);
              // Underside pillar silhouette.
              ctx.fillStyle = 'rgba(9, 13, 22, 0.65)';
              ctx.beginPath();
              ctx.moveTo(p.x + 28, p.y + p.h);
              ctx.lineTo(p.x + p.w - 28, p.y + p.h);
              ctx.lineTo(p.x + p.w - 90, p.y + p.h + 190);
              ctx.lineTo(p.x + 90, p.y + p.h + 190);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = st.stage.accentHex;
              ctx.lineWidth = 3;
              ctx.shadowColor = st.stage.accentHex;
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x + p.w, p.y);
              ctx.stroke();
            } else {
              ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
              ctx.fillRect(p.x, p.y, p.w, p.h);
              ctx.strokeStyle = st.stage.accentHex;
              ctx.lineWidth = 2.5;
              ctx.shadowColor = st.stage.accentHex;
              ctx.shadowBlur = 10;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x + p.w, p.y);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Blast-zone ring-out plasma beams.
          for (const b of st.blasts) {
            const t = b.life / b.maxLife;
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            ctx.globalAlpha = t * 0.85;
            const bg = ctx.createLinearGradient(0, 0, 520, 0);
            bg.addColorStop(0, '#ffffff');
            bg.addColorStop(0.25, b.color);
            bg.addColorStop(1, 'transparent');
            ctx.fillStyle = bg;
            const bw = 20 + t * 88;
            ctx.fillRect(0, -bw * 0.5, 520, bw);
            ctx.restore();
          }

          // Fighters.
          for (const f of st.fighters) drawFighter(ctx, f, st.elapsed);

          // Projectiles.
          for (const proj of st.projectiles) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = proj.hex;
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = proj.hex;
            ctx.lineWidth = 3.5;
            ctx.stroke();
            ctx.restore();
          }

          // Particles.
          for (const pt of st.particles) {
            const alpha = Math.max(0, pt.life / pt.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            if (pt.ring) {
              ctx.strokeStyle = pt.color;
              ctx.lineWidth = 4 * alpha;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Giant callout banners.
          const topBanner = st.banners[st.banners.length - 1];
          if (topBanner) {
            const t = topBanner.life / topBanner.maxLife;
            ctx.save();
            ctx.translate(BRAWL_WIDTH * 0.5, 195);
            const pop = 1 + Math.max(0, (t - 0.72) * 1.1);
            ctx.scale(pop, pop);
            ctx.globalAlpha = Math.min(1, t * 2.1);
            ctx.textAlign = 'center';
            ctx.font = '900 84px ui-sans-serif, system-ui, sans-serif';
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 14;
            ctx.strokeText(topBanner.text, 0, 0);
            ctx.fillStyle = topBanner.color;
            ctx.shadowColor = topBanner.color;
            ctx.shadowBlur = 22;
            ctx.fillText(topBanner.text, 0, 0);
            if (topBanner.sub) {
              ctx.shadowBlur = 8;
              ctx.font = '800 22px ui-sans-serif, system-ui, sans-serif';
              ctx.fillStyle = '#f8fafc';
              ctx.fillText(topBanner.sub, 0, 34);
            }
            ctx.restore();
          }

          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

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
    <div className="fixed inset-0 z-40 flex flex-col bg-[#060912] text-slate-100 select-none overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 shrink-0 px-4 border-b border-slate-800/90 bg-slate-950/90 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={phase === 'playing' ? () => setPhase('setup') : onExitToMenu}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 bg-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {phase === 'playing' ? 'Setup' : 'Menu'}
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-black tracking-wide uppercase flex items-center gap-2">
              <Zap className="w-4 h-4 text-sky-400" />
              Vector Brawl
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              1–4P Stock Fighter · Percent Knockback · Ring-Outs & Spikes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {phase === 'playing' && timeRemaining > 0 && (
            <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-amber-300">
              {Math.floor(timeRemaining / 60)}:{String(Math.ceil(timeRemaining % 60)).padStart(2, '0')}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-sky-500/70 bg-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-sky-400" />
            Controls
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg border border-slate-700 hover:border-slate-500 bg-slate-900 cursor-pointer"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
          </button>
        </div>
      </header>

      {/* Controls popover */}
      {showControls && (
        <div className="fixed top-16 right-4 z-50 w-80 rounded-xl border border-slate-700 bg-slate-950/95 p-4 text-xs space-y-2 shadow-2xl">
          <div className="font-bold text-slate-100 flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4 text-sky-400" /> Controls (Keyboard & P1–P4 Gamepad)
          </div>
          <div className="space-y-1 text-slate-300">
            <div><strong className="text-sky-300">P1:</strong> WASD move · W/Space jump · F light · G smash/spike · H special (W+H recovery) · Shift/R shield/air-dodge</div>
            <div><strong className="text-rose-300">P2:</strong> Arrows move · Up jump · J light · K smash/spike · L special (Up+L recovery) · RShift/; shield/air-dodge</div>
            <div><strong className="text-amber-300">Gamepad (1–4P):</strong> Stick/D-pad · A jump · X light · B smash · Y special · LB/RB/LT/RT shield & air-dodge</div>
          </div>
          <p className="text-[11px] text-slate-400">Tip: Press <strong>Down + Smash</strong> in mid-air for a meteor <strong>SPIKE!</strong></p>
        </div>
      )}

      {/* Setup Screen */}
      {phase === 'setup' && (
        <div data-sv-menu-overlay="true" className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-6xl mx-auto space-y-5">
            {/* Records + Match Rules */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" /> Select Stage
                  </h2>
                  <span className="text-[11px] text-slate-400">{activeCount} Fighters Ready</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {BRAWL_STAGES.map((st) => {
                    const active = config.stageId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, stageId: st.id as BrawlStageId }))}
                        className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-800/95 border-sky-400'
                            : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <svg viewBox="0 0 1280 720" className="w-full aspect-video rounded-md mb-2 bg-slate-950">
                          <rect width="1280" height="720" fill={st.skyBottom} />
                          {st.platforms.map((pl, idx) => (
                            <rect
                              key={idx}
                              x={pl.x}
                              y={pl.y}
                              width={pl.w}
                              height={pl.solid ? pl.h + 24 : pl.h + 6}
                              fill={pl.solid ? st.accentHex : '#e2e8f0'}
                              rx="6"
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

              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 flex flex-col justify-between gap-3">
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
                    className={`rounded-2xl border p-4 space-y-3 transition-opacity ${
                      disabled
                        ? 'border-slate-800/70 bg-slate-950/45 opacity-60'
                        : 'border-slate-700 bg-slate-950/85'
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
                      <span className="text-xs font-black tracking-wide" style={{ color: f.hex }}>
                        {f.label}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase">{BRAWL_ARCHETYPES[f.archetype].name}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {Array.from({ length: Math.min(9, f.stocks) }).map((_, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: f.hex }}
                        />
                      ))}
                      {f.shieldBroken && <Shield className="w-3 h-3 text-amber-300 ml-1" />}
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
        <div className="flex-1 flex items-center justify-center p-4 bg-gradient-to-b from-slate-950 to-[#060912]">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-950/95 p-6 space-y-5 shadow-2xl">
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
                        <div className="text-sm font-bold text-slate-100">
                          {f.label} <span className="text-xs font-normal text-slate-400">· {BRAWL_ARCHETYPES[f.archetype].name}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      <span className="text-slate-300"><Swords className="w-3 h-3 inline mr-1 text-sky-400" />{f.kos} KOs</span>
                      <span className="text-amber-300"><Trophy className="w-3 h-3 inline mr-1" />{f.spikes} Spikes</span>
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
      )}
    </div>
  );
}

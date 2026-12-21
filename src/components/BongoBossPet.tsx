import {
  Eye,
  EyeOff,
  Home,
  Menu,
  Palette,
  Pin,
  PinOff,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BONGO_DESKS,
  BONGO_DESK_MAP,
  BONGO_EFFECTS,
  BONGO_EFFECT_MAP,
  BONGO_HATS,
  BONGO_HAT_MAP,
  BONGO_PROPS,
  BONGO_PROP_MAP,
  BONGO_PROTOTYPE_SHOUTS,
  type BongoBossSettings,
  type BongoBossStats,
  type BongoEffectId,
  type BongoSoundPackId,
  pickRandomBongoAction,
  resolveBongoCatalogEntry,
} from '../game/bongoBossLogic';
import { pickRandomBossShoutLine } from '../game/bossCatalog';
import type { FighterAction } from '../game/types';
import { resolveScaledSfxGain } from '../game/audioDynamic';
import {
  type BongoPetParticle,
  drawBongoDesk,
  drawBongoHat,
  drawBongoParticle,
  drawBongoProp,
} from '../rendering/bongoCosmeticRenderer';
import { RigCache, drawRigToCanvas } from '../rendering/canvas2dRigAdapter';

interface BongoBossPetProps {
  settings: BongoBossSettings;
  stats: BongoBossStats;
  cps: number;
  combo: number;
  reducedFlashing?: boolean;
  electronOverlay?: boolean;
  milestoneToast?: string | null;
  globalMasterVolume?: number;
  globalSfxVolume?: number;
  globalMuted?: boolean;
  onRegisterClick: (triggeredShout: boolean, count?: number) => boolean;
  onUpdateSettings: (patch: Partial<BongoBossSettings>) => void;
  onOpenWardrobe: () => void;
  onRestoreMainWindow: () => void;
  onResetPosition?: () => void;
  onClosePet?: () => void;
  triggerClickSeq?: number;
}

function formatBongoCount(n: number): string {
  return Math.max(0, Math.floor(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function colorNumToHex(num: number): string {
  return `#${(num & 0xffffff).toString(16).padStart(6, '0')}`;
}

function playBongoSfx(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  pack: BongoSoundPackId,
  volume: number,
  muted: boolean,
  hand: 'left' | 'right',
): void {
  if (muted || volume <= 0.005 || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ac = ctxRef.current;
    if (ac.state === 'suspended') {
      void ac.resume().catch(() => undefined);
    }
    const now = ac.currentTime;
    const gain = ac.createGain();
    gain.connect(ac.destination);

    if (pack === 'bongo') {
      const osc = ac.createOscillator();
      osc.type = 'triangle';
      const base = hand === 'left' ? 195 : 275;
      osc.frequency.setValueAtTime(base * 1.4, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.095);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume * 0.34, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (pack === 'mechanical') {
      const osc = ac.createOscillator();
      osc.type = 'square';
      const f = hand === 'left' ? 1180 : 1420;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume * 0.14, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.045);
      return;
    }

    if (pack === 'arcade_pop') {
      const osc = ac.createOscillator();
      osc.type = 'sine';
      const f = hand === 'left' ? 420 : 540;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.85, now + 0.055);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume * 0.22, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    // retro_blip
    const osc = ac.createOscillator();
    osc.type = 'square';
    const f = hand === 'left' ? 523.25 : 659.25;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.setValueAtTime(f * 1.25, now + 0.024);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume * 0.12, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // Ignore audio context errors gracefully
  }
}

/** Draw chunky Bongo Cat-style foreground paw slapping down onto the tilted desk/prop. */
function drawSlapPaw(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  anchorX: number,
  anchorY: number,
  slapAmt: number,
  breathe: number,
  fillHex: string,
  outlineHex: string,
  accentHex: string,
  isPaper: boolean,
): void {
  const dir = side === 'left' ? -1 : 1;
  // Raised playful idle -> snappy downward slap on impact
  const targetOffsetY = -12 + breathe * 1.8 + slapAmt * 19;
  const targetOffsetX = dir * (6 - slapAmt * 4);
  const angle = dir * (-0.42 + slapAmt * 0.56);

  ctx.save();
  ctx.translate(anchorX + targetOffsetX, anchorY + targetOffsetY);
  ctx.rotate(angle);

  // Subtle paw drop shadow onto desk when raised/striking
  if (!isPaper) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 12 - slapAmt * 6, 12 + slapAmt * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stubby upper arm/paw silhouette matching Bongo Cat
  ctx.fillStyle = fillHex;
  ctx.strokeStyle = outlineHex;
  ctx.lineWidth = isPaper ? 2.8 : 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.quadraticCurveTo(-13, 10, -8, 15);
  ctx.quadraticCurveTo(0, 19, 8, 15);
  ctx.quadraticCurveTo(13, 10, 10, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute tiny toe beans / knuckle accents on slap impact
  ctx.fillStyle = isPaper ? '#1c1917' : accentHex;
  ctx.globalAlpha = 0.55 + slapAmt * 0.35;
  ctx.beginPath();
  ctx.arc(-4.5, 9.5, 1.8, 0, Math.PI * 2);
  ctx.arc(0, 11.2, 2.0, 0, Math.PI * 2);
  ctx.arc(4.5, 9.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Impact speed lines when slapping down
  if (slapAmt > 0.45) {
    ctx.strokeStyle = isPaper ? '#1c1917' : '#ffffff';
    ctx.globalAlpha = (slapAmt - 0.4) * 0.9;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dir * 12, 11);
    ctx.lineTo(dir * 18, 8);
    ctx.moveTo(dir * 11, 16);
    ctx.lineTo(dir * 18, 16);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function BongoBossPet({
  settings,
  stats,
  reducedFlashing = false,
  electronOverlay = false,
  milestoneToast = null,
  globalMasterVolume = 1,
  globalSfxVolume = 1,
  globalMuted = false,
  onRegisterClick,
  onUpdateSettings,
  onOpenWardrobe,
  onRestoreMainWindow,
  onResetPosition,
  onClosePet,
  triggerClickSeq = 0,
}: BongoBossPetProps) {
  const entry = useMemo(
    () => resolveBongoCatalogEntry(settings.selectedBossId),
    [settings.selectedBossId],
  );
  const deskDef = BONGO_DESK_MAP.get(settings.deskId) ?? BONGO_DESKS[0]!;
  const isPaper = Boolean(entry.southParkSpec) || Boolean(deskDef.visual.matte);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rigCacheRef = useRef<RigCache>(new RigCache());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const particlesRef = useRef<BongoPetParticle[]>([]);

  const animRef = useRef<{
    action: FighterAction;
    actionTimer: number;
    leftSlap: number;
    rightSlap: number;
    hand: 'left' | 'right';
    bounce: number;
    tilt: number;
    lastShout: string;
    time: number;
  }>({
    action: 'idle',
    actionTimer: 0,
    leftSlap: 0,
    rightSlap: 0,
    hand: 'left',
    bounce: 0,
    tilt: 0,
    lastShout: '',
    time: 0,
  });

  const [shoutBubble, setShoutBubble] = useState<{ text: string; color: string; id: number } | null>(
    null,
  );
  const shoutSeqRef = useRef(0);
  const shoutTimerRef = useRef<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [recentlyActive, setRecentlyActive] = useState(true);
  const activityTimerRef = useRef<number | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const entryRef = useRef(entry);
  entryRef.current = entry;
  const reducedRef = useRef(reducedFlashing);
  reducedRef.current = reducedFlashing;
  const globalAudioRef = useRef({
    masterVolume: globalMasterVolume,
    sfxVolume: globalSfxVolume,
    muted: globalMuted,
  });
  globalAudioRef.current = {
    masterVolume: globalMasterVolume,
    sfxVolume: globalSfxVolume,
    muted: globalMuted,
  };

  // Dragging state — works smoothly in BOTH Electron (OS window position IPC) and Web (fixed CSS)
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startScreenX: number;
    startScreenY: number;
    origX: number;
    origY: number;
    electronStartWinX: number | null;
    electronStartWinY: number | null;
    electronFetchingPos: boolean;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startScreenX: 0,
    startScreenY: 0,
    origX: 0,
    origY: 0,
    electronStartWinX: null,
    electronStartWinY: null,
    electronFetchingPos: false,
  });

  const [localPos, setLocalPos] = useState<{ x: number; y: number } | null>(() =>
    settings.posX !== null && settings.posY !== null && !electronOverlay
      ? { x: settings.posX, y: settings.posY }
      : null,
  );

  useEffect(() => {
    if (settings.posX === null && settings.posY === null) {
      setLocalPos(null);
    }
  }, [settings.posX, settings.posY]);

  const pulseHudActivity = useCallback(() => {
    setRecentlyActive(true);
    if (activityTimerRef.current !== null) window.clearTimeout(activityTimerRef.current);
    activityTimerRef.current = window.setTimeout(() => {
      setRecentlyActive(false);
    }, 2200);
  }, []);

  // Fade initial HUD out cleanly after ~2.4s so idle pet is pure floating Bongo Boss
  useEffect(() => {
    activityTimerRef.current = window.setTimeout(() => {
      setRecentlyActive(false);
    }, 2400);
    return () => {
      if (activityTimerRef.current !== null) window.clearTimeout(activityTimerRef.current);
    };
  }, []);

  const spawnEffectParticles = useCallback((effectId: BongoEffectId, hand: 'left' | 'right') => {
    if (reducedRef.current || effectId === 'none') return;
    const def = BONGO_EFFECT_MAP.get(effectId) ?? BONGO_EFFECTS[1]!;
    const v = def.visual;
    const kind = v.effectShape ?? 'spark';
    if (kind === 'none') return;

    const x = hand === 'left' ? 84 : 148;
    const y = 122;
    const list = particlesRef.current;
    const palette = v.accentPalette;

    if (kind === 'ring' || kind === 'ripple') {
      list.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0.36,
        maxLife: 0.36,
        size: kind === 'ripple' ? 10 : 12,
        color: v.primaryHex,
        secondaryColor: v.secondaryHex,
        kind,
        rot: 0,
        vrot: 0,
        glow: Boolean(v.glow),
      });
      return;
    }

    const floatUp =
      kind === 'heart' || kind === 'ember' || kind === 'bubble' || kind === 'note' || kind === 'skull';
    const driftDown = kind === 'snow' || kind === 'petal' || kind === 'leaf';
    const count =
      kind === 'heart' || kind === 'skull' || kind === 'slash'
        ? 4
        : kind === 'confetti' || kind === 'spark'
          ? 7
          : 6;

    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const spd =
        kind === 'comet'
          ? 145 + Math.random() * 120
          : driftDown
            ? 38 + Math.random() * 44
            : 58 + Math.random() * 115;
      const color = palette
        ? palette[i % palette.length]!
        : i % 2 === 0
          ? v.primaryHex
          : v.secondaryHex;
      list.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd * (floatUp ? 0.5 : 1),
        vy: Math.sin(ang) * spd - (floatUp ? 40 : driftDown ? 12 : 28),
        life: 0.4 + Math.random() * 0.32,
        maxLife: 0.72,
        size:
          kind === 'heart' || kind === 'skull'
            ? 7.5
            : kind === 'lightning' || kind === 'slash'
              ? 6
              : kind === 'bubble'
                ? 4.2 + Math.random() * 3
                : 3.0 + Math.random() * 2.4,
        color,
        secondaryColor: v.secondaryHex,
        kind,
        glyph: v.glyphs ? v.glyphs[Math.floor(Math.random() * v.glyphs.length)] : undefined,
        rot: (Math.random() - 0.5) * (kind === 'slash' ? 1.4 : 0.8),
        vrot:
          (Math.random() - 0.5) *
          (kind === 'confetti' || kind === 'star' || kind === 'leaf' || kind === 'petal' ? 6 : 1.5),
        glow: Boolean(v.glow && !v.matte),
      });
    }
    if (list.length > 72) {
      list.splice(0, list.length - 72);
    }
  }, []);

  const performClick = useCallback((count = 1) => {
    const s = settingsRef.current;
    const e = entryRef.current;
    const a = animRef.current;
    const hand: 'left' | 'right' = a.hand === 'left' ? 'right' : 'left';
    a.hand = hand;
    a.leftSlap = hand === 'left' ? 1 : a.leftSlap * 0.35;
    a.rightSlap = hand === 'right' ? 1 : a.rightSlap * 0.35;
    a.bounce = 1;
    a.tilt = hand === 'left' ? -1 : 1;
    a.action = pickRandomBongoAction(a.action);
    a.actionTimer = 0.38;

    pulseHudActivity();
    const gAudio = globalAudioRef.current;
    const effectiveMuted = gAudio.muted || s.muted;
    const effectiveVolume = resolveScaledSfxGain({
      masterVolume: gAudio.masterVolume,
      sfxVolume: gAudio.sfxVolume,
      localVolume: s.volume,
      muted: effectiveMuted,
    });
    playBongoSfx(audioCtxRef, s.soundPack, effectiveVolume, effectiveMuted, hand);
    spawnEffectParticles(s.effectId, hand);

    // Choose shout line if enabled
    let shoutedText: string | null = null;
    let shoutColor = e.accentHex || '#38bdf8';
    const shouldCheckShout = s.showVocalizations && s.shoutFrequency !== 'off';
    const wantRandomShout =
      s.shoutFrequency === 'always' ||
      (s.shoutFrequency === 'often' && Math.random() < 0.42) ||
      (s.shoutFrequency === 'sometimes' && Math.random() < 0.2);

    const isMilestone = onRegisterClick(Boolean(shouldCheckShout && wantRandomShout), count);
    if (shouldCheckShout && (wantRandomShout || isMilestone)) {
      if (e.id === 'vector_overlord_proto') {
        const pool = BONGO_PROTOTYPE_SHOUTS.filter((t) => t !== a.lastShout);
        shoutedText = pool[Math.floor(Math.random() * pool.length)] ?? BONGO_PROTOTYPE_SHOUTS[0]!;
        shoutColor = isMilestone ? '#facc15' : '#38bdf8';
      } else {
        const picked = pickRandomBossShoutLine(e.id, { lastText: a.lastShout });
        const fallbackShout =
          e.creatorProfile?.specialCallout ||
          e.southParkSpec?.taunt ||
          e.universeSpec?.taunt ||
          'BAM!';
        shoutedText = picked?.text ?? fallbackShout;
        shoutColor = isMilestone ? '#facc15' : picked?.accentHex ?? e.accentHex ?? '#38bdf8';
      }
      a.lastShout = shoutedText;
      shoutSeqRef.current += 1;
      setShoutBubble({ text: shoutedText, color: shoutColor, id: shoutSeqRef.current });
      if (shoutTimerRef.current !== null) window.clearTimeout(shoutTimerRef.current);
      shoutTimerRef.current = window.setTimeout(() => setShoutBubble(null), isMilestone ? 2100 : 1300);
    }
  }, [onRegisterClick, pulseHudActivity, spawnEffectParticles]);

  // External global mouse/keyboard tap trigger (batched delta preserves fast typing/clicking counts)
  const prevSeqRef = useRef(triggerClickSeq);
  useEffect(() => {
    if (triggerClickSeq !== prevSeqRef.current) {
      const delta = Math.max(1, triggerClickSeq - prevSeqRef.current);
      prevSeqRef.current = triggerClickSeq;
      performClick(delta);
    }
  }, [triggerClickSeq, performClick]);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (shoutTimerRef.current !== null) window.clearTimeout(shoutTimerRef.current);
    };
  }, []);

  // Close context menu when clicking outside or hitting Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onOutside = () => setMenuOpen(false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('pointerdown', onOutside);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('pointerdown', onOutside);
    };
  }, [menuOpen]);

  // Main 60 FPS transparent Canvas renderer — bold Bongo Cat close-up proportions
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 232;
    const H = 176;
    let rafId = 0;
    let lastNow = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const s = settingsRef.current;
      const e = entryRef.current;
      const a = animRef.current;
      a.time += dt;
      a.leftSlap = Math.max(0, a.leftSlap - dt * 7.2);
      a.rightSlap = Math.max(0, a.rightSlap - dt * 7.2);
      a.bounce = Math.max(0, a.bounce - dt * 6.4);
      a.tilt *= Math.pow(0.04, dt);
      if (a.actionTimer > 0) {
        a.actionTimer -= dt;
        if (a.actionTimer <= 0) {
          a.action = 'idle';
        }
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const deskY = 122;
      const deskTilt = 7;
      const paper = Boolean(e.southParkSpec) || s.deskId === 'paper_cardboard';
      const breathe = reducedRef.current ? 0 : Math.sin(a.time * 2.8) * 1.4;

      // 1. Bold close-up Boss Rig seated right behind the tilted desk line
      ctx.save();
      ctx.beginPath();
      // Clip cleanly along the top edge of the tilted desk slab
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, deskY + deskTilt * 0.55 + 10);
      ctx.lineTo(0, deskY - deskTilt * 0.45 + 10);
      ctx.closePath();
      ctx.clip();

      const entryScale = e.creatorProfile?.scale ?? 1;
      const rigScale = 1.52 * (entryScale > 1.25 ? 0.9 : 1.0);
      const rigFootY = deskY + 35 * rigScale;
      const rigEntry = rigCacheRef.current.getBossRig(
        'bongo_main',
        e,
        W / 2,
        rigFootY,
        1,
        rigScale,
        reducedRef.current,
      );
      const squashY = a.bounce * 6 + breathe;
      ctx.translate(W / 2, deskY + 12);
      ctx.rotate(a.tilt * 0.055);
      ctx.scale(1 + a.bounce * 0.05, 1 - a.bounce * 0.045);
      ctx.translate(-W / 2, -(deskY + 12));

      drawRigToCanvas(ctx, {
        rig: rigEntry.rig,
        x: W / 2,
        y: rigFootY + squashY,
        facing: a.hand === 'left' ? -1 : 1,
        action: a.action,
        actionProgress: a.action === 'idle' ? 0 : Math.max(0, Math.min(1, 1 - a.actionTimer / 0.38)),
        runPhase: a.time * 2,
        vy: 0,
        time: a.time,
        dt,
        appearance: rigEntry.appearance,
        glowAlpha: paper ? 0 : 0.3,
      });

      // Cosmetic Headgear anchored tightly on top of the close-up boss head
      const hatDef = BONGO_HAT_MAP.get(s.hatId) ?? BONGO_HATS[0]!;
      drawBongoHat(
        ctx,
        hatDef,
        W / 2,
        deskY - 42 * rigScale + squashY,
        a.bounce,
        a.time,
        paper,
        reducedRef.current,
      );
      ctx.restore();

      // 2. Compact tilted Bongo Cat desk slab
      const deskDefCur = BONGO_DESK_MAP.get(s.deskId) ?? BONGO_DESKS[0]!;
      const propDef = BONGO_PROP_MAP.get(s.propId) ?? BONGO_PROPS[0]!;
      drawBongoDesk(ctx, deskDefCur, W, deskY, a.time, paper, reducedRef.current);

      // 3. Prop resting naturally on the tilted desk surface
      ctx.save();
      ctx.translate(W / 2, deskY + 4);
      ctx.rotate(0.032);
      ctx.scale(1.06, 1.04);
      drawBongoProp(ctx, propDef, 0, -4, a.leftSlap, a.rightSlap, a.time, paper, reducedRef.current);
      ctx.restore();

      // 4. Expressive foreground slapping paws anchored to desk rim (just like Bongo Cat)
      const pawFill = colorNumToHex(e.primaryColor ?? 0x38bdf8);
      const pawOutline = paper ? '#1c1917' : '#0f172a';
      const pawAccent = e.accentHex || '#f8fafc';
      drawSlapPaw(
        ctx,
        'left',
        W / 2 - 44,
        deskY - 2,
        a.leftSlap,
        breathe,
        pawFill,
        pawOutline,
        pawAccent,
        paper,
      );
      drawSlapPaw(
        ctx,
        'right',
        W / 2 + 44,
        deskY + 3,
        a.rightSlap,
        -breathe,
        pawFill,
        pawOutline,
        pawAccent,
        paper,
      );

      // 5. Crisp click particles
      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i]!;
        p.life -= dt;
        if (p.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        if (p.kind !== 'ring' && p.kind !== 'ripple') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          const floatUp =
            p.kind === 'heart' ||
            p.kind === 'ember' ||
            p.kind === 'bubble' ||
            p.kind === 'note' ||
            p.kind === 'skull';
          const driftDown = p.kind === 'snow' || p.kind === 'petal' || p.kind === 'leaf';
          p.vy += floatUp ? -46 * dt : driftDown ? 42 * dt : 240 * dt;
        }
        drawBongoParticle(ctx, p);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Dragging across desktop (Electron IPC) OR viewport (Web) — NO top drag handle needed!
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    setMenuOpen(false);
    pulseHudActivity();

    const d = dragRef.current;
    d.active = true;
    d.moved = false;
    d.startClientX = e.clientX;
    d.startClientY = e.clientY;
    d.startScreenX = e.screenX;
    d.startScreenY = e.screenY;

    if (electronOverlay) {
      d.electronStartWinX = null;
      d.electronStartWinY = null;
      d.electronFetchingPos = true;
      void window.strikevectorDesktop?.getBongoPetPosition?.().then((pos) => {
        if (pos && dragRef.current.active) {
          dragRef.current.electronStartWinX = pos.x;
          dragRef.current.electronStartWinY = pos.y;
        }
        dragRef.current.electronFetchingPos = false;
      });
    } else {
      const curRect = e.currentTarget.getBoundingClientRect();
      d.origX = localPos?.x ?? curRect.left;
      d.origY = localPos?.y ?? curRect.top;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = electronOverlay ? e.screenX - d.startScreenX : e.clientX - d.startClientX;
    const dy = electronOverlay ? e.screenY - d.startScreenY : e.clientY - d.startClientY;

    if (!d.moved && Math.hypot(dx, dy) > 5) {
      d.moved = true;
    }
    if (!d.moved) return;

    if (electronOverlay) {
      if (d.electronStartWinX !== null && d.electronStartWinY !== null) {
        void window.strikevectorDesktop?.setBongoPetPosition?.(
          d.electronStartWinX + dx,
          d.electronStartWinY + dy,
        );
      }
    } else {
      const nextX = Math.max(8, Math.min(window.innerWidth - 236, d.origX + dx));
      const nextY = Math.max(8, Math.min(window.innerHeight - 208, d.origY + dy));
      setLocalPos({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    if (d.moved) {
      if (electronOverlay) {
        if (d.electronStartWinX !== null && d.electronStartWinY !== null) {
          const finalX = Math.round(d.electronStartWinX + (e.screenX - d.startScreenX));
          const finalY = Math.round(d.electronStartWinY + (e.screenY - d.startScreenY));
          onUpdateSettings({ posX: finalX, posY: finalY });
        }
      } else if (localPos) {
        onUpdateSettings({ posX: Math.round(localPos.x), posY: Math.round(localPos.y) });
      }
    } else {
      performClick();
    }
  };

  const openContextMenu = useCallback(() => {
    pulseHudActivity();
    if (electronOverlay && window.strikevectorDesktop?.showBongoContextMenu) {
      setMenuOpen(false);
      void window.strikevectorDesktop.showBongoContextMenu({
        bossName: entry.name,
        totalClicks: stats.totalClicks,
        muted: settings.muted,
        showVocalizations: settings.showVocalizations,
        alwaysOnTop: settings.alwaysOnTop,
        scale: settings.scale,
      });
      return;
    }
    setMenuOpen((prev) => !prev);
  }, [
    electronOverlay,
    entry.name,
    pulseHudActivity,
    settings.alwaysOnTop,
    settings.muted,
    settings.scale,
    settings.showVocalizations,
    stats.totalClicks,
  ]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu();
  };

  const showCounterHud = settings.showCounter && (hovered || recentlyActive || menuOpen);
  const showHoverButtons = hovered || menuOpen;

  const containerStyle: React.CSSProperties = electronOverlay
    ? {
        opacity: settings.opacity,
        transform: `scale(${settings.scale})`,
        transformOrigin: 'center center',
      }
    : {
        opacity: settings.opacity,
        transform: `scale(${settings.scale})`,
        transformOrigin: 'bottom right',
        position: 'fixed',
        ...(localPos
          ? { left: `${localPos.x}px`, top: `${localPos.y}px` }
          : { right: '22px', bottom: '18px' }),
      };

  return (
    <div
      data-bongo-pet-root="true"
      style={containerStyle}
      onMouseEnter={() => {
        setHovered(true);
        pulseHudActivity();
      }}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onContextMenu={handleContextMenu}
      className="relative select-none flex flex-col items-center touch-none cursor-grab active:cursor-grabbing z-50"
    >
      {/* Subtle milestone unlock toast — kept safely inside window bounds above the boss head */}
      {milestoneToast && (
        <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 z-40 max-w-[216px] text-center leading-tight rounded-md border border-amber-400/80 bg-slate-950/92 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow-lg whitespace-normal break-words">
          {milestoneToast}
        </div>
      )}

      {/* Authentic compact "Meow Meow"-style speech bubble above-left of head */}
      {shoutBubble && settings.showVocalizations && (
        <div
          key={shoutBubble.id}
          className={`pointer-events-none absolute ${
            milestoneToast ? 'top-9' : 'top-0.5'
          } left-1 z-30 max-w-[168px] px-2.5 py-1 text-[11px] font-bold leading-tight whitespace-normal break-words ${
            isPaper
              ? 'bg-[#fef9c3] text-stone-900 border-[2.5px] border-stone-900 rounded-md'
              : 'bg-white text-slate-900 border border-slate-900/15 rounded-lg shadow-[0_4px_14px_rgba(0,0,0,0.35)]'
          }`}
        >
          <span>{shoutBubble.text}</span>
          <span
            className={`absolute right-4 -bottom-1 w-2.5 h-2.5 rotate-45 ${
              isPaper
                ? 'bg-[#fef9c3] border-r-[2.5px] border-b-[2.5px] border-stone-900'
                : 'bg-white border-r border-b border-slate-900/15'
            }`}
          />
        </div>
      )}

      {/* Tightly cropped transparent Boss + Tilted Desk + Prop + Slapping Paws Canvas */}
      <canvas ref={canvasRef} className="w-[232px] h-[176px] block pointer-events-none" />

      {/* Bongo Cat-style floating micro-counter & hover-only icon buttons */}
      <div
        className={`-mt-4 flex items-center gap-1.5 transition-opacity duration-250 ${
          showCounterHud || showHoverButtons ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {settings.showCounter && (
          <div
            className={`px-2.5 py-0.5 font-mono-num text-[12px] font-extrabold tracking-tight leading-tight ${
              isPaper
                ? 'bg-[#fef3c7] border-[2.5px] border-stone-900 text-stone-900 rounded'
                : 'bg-white/95 text-slate-900 border border-slate-900/12 rounded-[5px] shadow-[0_3px_10px_rgba(0,0,0,0.35)]'
            }`}
          >
            {formatBongoCount(stats.totalClicks)}
          </div>
        )}

        <div
          className={`flex items-center gap-1 transition-opacity duration-200 ${
            showHoverButtons ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openContextMenu();
            }}
            title="Quick Menu"
            aria-label="Open Bongo Boss quick menu"
            className={`h-[22px] w-[22px] flex items-center justify-center rounded-[5px] cursor-pointer transition-transform active:scale-95 ${
              isPaper
                ? 'bg-[#fef3c7] border-[2px] border-stone-900 text-stone-900'
                : 'bg-white/95 hover:bg-white text-slate-900 border border-slate-900/12 shadow-[0_3px_10px_rgba(0,0,0,0.35)]'
            }`}
          >
            <Menu className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
              onOpenWardrobe();
            }}
            title="Wardrobe & Bosses"
            aria-label="Open Boss & Cosmetics Wardrobe"
            className={`h-[22px] w-[22px] flex items-center justify-center rounded-[5px] cursor-pointer transition-transform active:scale-95 ${
              isPaper
                ? 'bg-[#fef3c7] border-[2px] border-stone-900 text-stone-900'
                : 'bg-white/95 hover:bg-white text-amber-600 border border-slate-900/12 shadow-[0_3px_10px_rgba(0,0,0,0.35)]'
            }`}
          >
            <Palette className="w-3 h-3" />
          </button>

          {!electronOverlay && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRestoreMainWindow();
              }}
              title="Close Bongo Boss"
              aria-label="Return to Main Menu"
              className={`h-[22px] w-[22px] flex items-center justify-center rounded-[5px] cursor-pointer transition-transform active:scale-95 ${
                isPaper
                  ? 'bg-[#fef3c7] border-[2px] border-stone-900 text-stone-900'
                  : 'bg-white/95 hover:bg-white text-rose-600 border border-slate-900/12 shadow-[0_3px_10px_rgba(0,0,0,0.35)]'
              }`}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Right-Click / Hamburger Context Menu (Web + Fallback) */}
      {menuOpen && (
        <div
          data-sv-menu-overlay="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 w-[216px] max-h-[calc(100vh-36px)] overflow-y-auto rounded-xl border border-slate-600/90 bg-slate-950/96 p-1.5 text-[11px] text-slate-100 shadow-[0_14px_40px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between px-2 py-1 border-b border-slate-800 mb-1">
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-sky-300 truncate">
                {entry.name}
              </div>
              <div className="text-[9px] text-slate-400 font-mono-num">
                {formatBongoCount(stats.totalClicks)} clicks
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onRestoreMainWindow();
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-sky-500/20 text-sky-200 font-semibold cursor-pointer text-left"
          >
            <Home className="w-3 h-3" />
            <span>Back to Main Menu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenWardrobe();
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold cursor-pointer text-left"
          >
            <Palette className="w-3 h-3 text-amber-300" />
            <span>Wardrobe & Bosses</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer text-left"
          >
            {settings.muted ? (
              <VolumeX className="w-3 h-3 text-rose-300" />
            ) : (
              <Volume2 className="w-3 h-3 text-emerald-300" />
            )}
            <span>{settings.muted ? 'Unmute Clicks' : 'Mute Clicks'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showVocalizations: !settings.showVocalizations })}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer text-left"
          >
            {settings.showVocalizations ? (
              <Eye className="w-3 h-3 text-sky-300" />
            ) : (
              <EyeOff className="w-3 h-3 text-slate-500" />
            )}
            <span>{settings.showVocalizations ? 'Hide Bubbles' : 'Show Bubbles'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !settings.alwaysOnTop;
              onUpdateSettings({ alwaysOnTop: next });
              void window.strikevectorDesktop?.setBongoPetAlwaysOnTop?.(next);
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer text-left"
          >
            {settings.alwaysOnTop ? (
              <Pin className="w-3 h-3 text-emerald-300" />
            ) : (
              <PinOff className="w-3 h-3 text-slate-500" />
            )}
            <span>{settings.alwaysOnTop ? 'Always on Top' : 'Not Pinned'}</span>
          </button>

          {/* Compact Size Row */}
          <div className="px-2 py-1 border-t border-slate-800 mt-1 flex items-center justify-between gap-1">
            <span className="text-[9px] font-bold uppercase text-slate-400">Size</span>
            <div className="flex gap-1">
              {[
                { label: 'S', val: 0.8 },
                { label: 'M', val: 1.0 },
                { label: 'L', val: 1.3 },
              ].map((sz) => {
                const active = Math.abs(settings.scale - sz.val) < 0.08;
                return (
                  <button
                    key={sz.val}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ scale: sz.val });
                      void window.strikevectorDesktop?.setBongoPetScale?.(sz.val);
                    }}
                    className={`w-6 py-0.5 rounded text-[9px] font-mono-num font-bold border cursor-pointer ${
                      active
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {sz.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1 pt-1 mt-1 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setLocalPos(null);
                onUpdateSettings({ posX: null, posY: null });
                onResetPosition?.();
                void window.strikevectorDesktop?.resetBongoPetPosition?.();
              }}
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
            {electronOverlay && onClosePet && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onClosePet();
                }}
                className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-rose-950/70 hover:bg-rose-900/70 border border-rose-700/70 text-rose-200 text-[10px] font-semibold cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
                <span>Hide</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

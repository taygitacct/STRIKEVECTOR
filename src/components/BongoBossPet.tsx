import {
  Eye,
  EyeOff,
  Maximize2,
  Move,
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
  onRegisterClick: (triggeredShout: boolean) => boolean;
  onUpdateSettings: (patch: Partial<BongoBossSettings>) => void;
  onOpenWardrobe: () => void;
  onRestoreMainWindow: () => void;
  onResetPosition?: () => void;
  onClosePet?: () => void;
  triggerClickSeq?: number;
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
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      gain.gain.linearRampToValueAtTime(volume * 0.38, now + 0.006);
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
      gain.gain.linearRampToValueAtTime(volume * 0.16, now + 0.002);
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
      gain.gain.linearRampToValueAtTime(volume * 0.25, now + 0.004);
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
    gain.gain.linearRampToValueAtTime(volume * 0.13, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // Ignore audio context errors gracefully
  }
}



export function BongoBossPet({
  settings,
  stats,
  cps,
  combo,
  reducedFlashing = false,
  electronOverlay = false,
  milestoneToast = null,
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
    lastShout: string;
    time: number;
  }>({
    action: 'idle',
    actionTimer: 0,
    leftSlap: 0,
    rightSlap: 0,
    hand: 'left',
    bounce: 0,
    lastShout: '',
    time: 0,
  });

  const [shoutBubble, setShoutBubble] = useState<{ text: string; color: string; id: number } | null>(
    null,
  );
  const shoutSeqRef = useRef(0);
  const shoutTimerRef = useRef<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const entryRef = useRef(entry);
  entryRef.current = entry;
  const reducedRef = useRef(reducedFlashing);
  reducedRef.current = reducedFlashing;

  // Dragging state (Web mode moves inside viewport; Electron uses OS drag handle)
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const [localPos, setLocalPos] = useState<{ x: number; y: number } | null>(() =>
    settings.posX !== null && settings.posY !== null
      ? { x: settings.posX, y: settings.posY }
      : null,
  );

  useEffect(() => {
    if (settings.posX === null && settings.posY === null) {
      setLocalPos(null);
    }
  }, [settings.posX, settings.posY]);

  const spawnEffectParticles = useCallback((effectId: BongoEffectId, hand: 'left' | 'right') => {
    if (reducedRef.current || effectId === 'none') return;
    const def = BONGO_EFFECT_MAP.get(effectId) ?? BONGO_EFFECTS[1]!;
    const v = def.visual;
    const kind = v.effectShape ?? 'spark';
    if (kind === 'none') return;

    const x = hand === 'left' ? 114 : 186;
    const y = 176;
    const list = particlesRef.current;
    const palette = v.accentPalette;

    if (kind === 'ring' || kind === 'ripple') {
      list.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0.38,
        maxLife: 0.38,
        size: kind === 'ripple' ? 12 : 14,
        color: v.primaryHex,
        secondaryColor: v.secondaryHex,
        kind,
        rot: 0,
        vrot: 0,
        glow: Boolean(v.glow),
      });
      return;
    }

    const floatUp = kind === 'heart' || kind === 'ember' || kind === 'bubble' || kind === 'note' || kind === 'skull';
    const driftDown = kind === 'snow' || kind === 'petal' || kind === 'leaf';
    const count = kind === 'heart' || kind === 'skull' || kind === 'slash' ? 4 : kind === 'confetti' || kind === 'spark' ? 9 : 7;

    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const spd = kind === 'comet' ? 170 + Math.random() * 140 : driftDown ? 45 + Math.random() * 55 : 70 + Math.random() * 145;
      const color = palette ? palette[i % palette.length]! : i % 2 === 0 ? v.primaryHex : v.secondaryHex;
      list.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd * (floatUp ? 0.5 : 1),
        vy: Math.sin(ang) * spd - (floatUp ? 45 : driftDown ? 15 : 35),
        life: 0.45 + Math.random() * 0.38,
        maxLife: 0.83,
        size:
          kind === 'heart' || kind === 'skull'
            ? 8.5
            : kind === 'lightning' || kind === 'slash'
              ? 7
              : kind === 'bubble'
                ? 5 + Math.random() * 3.5
                : 3.4 + Math.random() * 2.8,
        color,
        secondaryColor: v.secondaryHex,
        kind,
        glyph: v.glyphs ? v.glyphs[Math.floor(Math.random() * v.glyphs.length)] : undefined,
        rot: (Math.random() - 0.5) * (kind === 'slash' ? 1.4 : 0.8),
        vrot: (Math.random() - 0.5) * (kind === 'confetti' || kind === 'star' || kind === 'leaf' || kind === 'petal' ? 6 : 1.5),
        glow: Boolean(v.glow && !v.matte),
      });
    }
    if (list.length > 90) {
      list.splice(0, list.length - 90);
    }
  }, []);

  const performClick = useCallback(() => {
    const s = settingsRef.current;
    const e = entryRef.current;
    const a = animRef.current;
    const hand: 'left' | 'right' = a.hand === 'left' ? 'right' : 'left';
    a.hand = hand;
    a.leftSlap = hand === 'left' ? 1 : a.leftSlap * 0.5;
    a.rightSlap = hand === 'right' ? 1 : a.rightSlap * 0.5;
    a.bounce = 1;
    a.action = pickRandomBongoAction(a.action);
    a.actionTimer = 0.46;

    playBongoSfx(audioCtxRef, s.soundPack, s.volume, s.muted, hand);
    spawnEffectParticles(s.effectId, hand);

    // Choose shout line if enabled
    let shoutedText: string | null = null;
    let shoutColor = e.accentHex || '#38bdf8';
    const shouldCheckShout = s.showVocalizations && s.shoutFrequency !== 'off';
    const wantRandomShout =
      s.shoutFrequency === 'always' ||
      (s.shoutFrequency === 'often' && Math.random() < 0.46) ||
      (s.shoutFrequency === 'sometimes' && Math.random() < 0.22);

    const isMilestone = onRegisterClick(Boolean(shouldCheckShout && wantRandomShout));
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
      shoutTimerRef.current = window.setTimeout(() => setShoutBubble(null), isMilestone ? 2300 : 1450);
    }
  }, [onRegisterClick, spawnEffectParticles]);

  // External keyboard tap trigger (from BongoBossShell)
  const prevSeqRef = useRef(triggerClickSeq);
  useEffect(() => {
    if (triggerClickSeq !== prevSeqRef.current) {
      prevSeqRef.current = triggerClickSeq;
      performClick();
    }
  }, [triggerClickSeq, performClick]);

  // Cleanup timers on unmount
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

  // Main 60 FPS transparent Canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 300;
    const H = 240;
    let rafId = 0;
    let lastNow = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const s = settingsRef.current;
      const e = entryRef.current;
      const a = animRef.current;
      a.time += dt;
      a.leftSlap = Math.max(0, a.leftSlap - dt * 5.8);
      a.rightSlap = Math.max(0, a.rightSlap - dt * 5.8);
      a.bounce = Math.max(0, a.bounce - dt * 5.2);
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

      const deskY = 178;
      const paper = Boolean(e.southParkSpec) || s.deskId === 'paper_cardboard';

      // Soft contact shadow directly under desk
      if (!paper) {
        const sg = ctx.createRadialGradient(W / 2, deskY + 46, 12, W / 2, deskY + 46, 122);
        sg.addColorStop(0, 'rgba(0,0,0,0.48)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(W / 2, deskY + 46, 126, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Live Boss Rig standing behind desk (clipped cleanly above desk edge)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, deskY + 12);
      ctx.clip();
      const entryScale = e.creatorProfile?.scale ?? 1;
      const rigScale = 1.06 * (entryScale > 1.25 ? 0.94 : 1.0);
      const rigEntry = rigCacheRef.current.getBossRig(
        'bongo_main',
        e,
        W / 2,
        deskY + 16,
        1,
        rigScale,
        reducedRef.current,
      );
      const squashY = a.bounce * 8;
      drawRigToCanvas(ctx, {
        rig: rigEntry.rig,
        x: W / 2,
        y: deskY + 18 + squashY,
        facing: a.hand === 'left' ? -1 : 1,
        action: a.action,
        actionProgress: a.action === 'idle' ? 0 : Math.max(0, Math.min(1, 1 - a.actionTimer / 0.46)),
        runPhase: a.time * 2,
        vy: 0,
        time: a.time,
        dt,
        appearance: rigEntry.appearance,
        glowAlpha: paper ? 0 : 0.34,
      });

      // Cosmetic Headgear anchored smoothly near boss head
      const hatDef = BONGO_HAT_MAP.get(s.hatId) ?? BONGO_HATS[0]!;
      const deskDefCur = BONGO_DESK_MAP.get(s.deskId) ?? BONGO_DESKS[0]!;
      const propDef = BONGO_PROP_MAP.get(s.propId) ?? BONGO_PROPS[0]!;
      drawBongoHat(ctx, hatDef, W / 2, deskY - 78 * rigScale + squashY, a.bounce, a.time, paper, reducedRef.current);
      ctx.restore();

      // 2. Desk pad & Bongo Prop
      drawBongoDesk(ctx, deskDefCur, W, deskY, a.time, paper, reducedRef.current);
      drawBongoProp(ctx, propDef, W / 2, deskY, a.leftSlap, a.rightSlap, a.time, paper, reducedRef.current);

      // 3. Click particles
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
          const floatUp = p.kind === 'heart' || p.kind === 'ember' || p.kind === 'bubble' || p.kind === 'note' || p.kind === 'skull';
          const driftDown = p.kind === 'snow' || p.kind === 'petal' || p.kind === 'leaf';
          p.vy += floatUp ? -50 * dt : driftDown ? 45 * dt : 260 * dt;
        }
        drawBongoParticle(ctx, p);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Pointer drag handlers for Web floating companion
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || electronOverlay) return;
    if ((e.target as HTMLElement).closest('button')) return;
    setMenuOpen(false);
    const parent = (e.currentTarget.parentElement as HTMLElement | null)?.getBoundingClientRect();
    const curRect = e.currentTarget.getBoundingClientRect();
    const origX = localPos?.x ?? (parent ? curRect.left - parent.left : 0);
    const origY = localPos?.y ?? (parent ? curRect.top - parent.top : 0);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX,
      origY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || electronOverlay) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
    }
    if (d.moved) {
      const nextX = Math.max(8, Math.min(window.innerWidth - 220, d.origX + dx));
      const nextY = Math.max(56, Math.min(window.innerHeight - 200, d.origY + dy));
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
    if (d.moved && localPos) {
      onUpdateSettings({ posX: Math.round(localPos.x), posY: Math.round(localPos.y) });
    } else {
      performClick();
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen((prev) => !prev);
  };

  const containerStyle: React.CSSProperties = electronOverlay
    ? {
        opacity: settings.opacity,
        transform: `scale(${settings.scale})`,
        transformOrigin: 'center center',
      }
    : {
        opacity: settings.opacity,
        transform: `scale(${settings.scale})`,
        transformOrigin: 'center center',
        ...(localPos ? { position: 'fixed', left: `${localPos.x}px`, top: `${localPos.y}px` } : {}),
      };



  return (
    <div
      style={containerStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={(e) => {
        if (electronOverlay && !(e.target as HTMLElement).closest('button')) {
          performClick();
        }
      }}
      onContextMenu={handleContextMenu}
      className={`relative select-none flex flex-col items-center touch-none ${
        electronOverlay ? '' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Electron Frameless Drag Handle */}
      {electronOverlay && (
        <div
          title="Drag Bongo Boss across desktop"
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
          className="mb-1 px-2.5 py-0.5 rounded-full bg-slate-950/75 border border-slate-700/80 text-[10px] font-bold text-slate-300 flex items-center gap-1 cursor-move"
        >
          <Move className="w-2.5 h-2.5 text-sky-300" />
          <span>{entry.name}</span>
        </div>
      )}

      {/* Vocalization Speech Bubble popping near Boss Head */}
      {shoutBubble && settings.showVocalizations && (
        <div
          key={shoutBubble.id}
          className={`pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-30 max-w-[260px] px-3 py-1.5 text-center text-[11px] font-extrabold tracking-wide leading-tight shadow-xl whitespace-normal break-words ${
            isPaper
              ? 'bg-[#fef9c3] text-stone-900 border-[3px] border-stone-900 rounded-md'
              : 'bg-slate-950/95 text-white border rounded-xl backdrop-blur-sm'
          }`}
          style={
            isPaper
              ? undefined
              : { borderColor: shoutBubble.color, boxShadow: `0 0 18px ${shoutBubble.color}44` }
          }
        >
          <span>{shoutBubble.text}</span>
          <span
            className={`absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 ${
              isPaper
                ? 'bg-[#fef9c3] border-r-[3px] border-b-[3px] border-stone-900'
                : 'bg-slate-950 border-r border-b'
            }`}
            style={isPaper ? undefined : { borderColor: shoutBubble.color }}
          />
        </div>
      )}

      {/* Milestone / Cosmetic Unlock Toast */}
      {milestoneToast && (
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-lg border border-amber-400/80 bg-amber-950/95 px-3 py-1 text-[11px] font-black text-amber-200 shadow-xl">
          {milestoneToast}
        </div>
      )}

      {/* Live Transparent Boss + Desk + Prop + Effects Canvas */}
      <canvas
        ref={canvasRef}
        className="w-[300px] h-[240px] block pointer-events-none"
      />

      {/* Fancy Click Counter Pill */}
      {settings.showCounter && (
        <div
          className={`-mt-2 flex items-center gap-2.5 px-4 py-1.5 shadow-xl ${
            isPaper
              ? 'bg-[#fef3c7] border-[3px] border-stone-900 text-stone-900 rounded-lg'
              : 'bg-slate-950/92 border border-sky-400/55 text-slate-100 rounded-full backdrop-blur-md shadow-[0_6px_22px_rgba(2,6,23,0.65)]'
          }`}
        >
          <span
            className={`font-mono-num text-base font-black tracking-tight ${
              isPaper ? 'text-stone-900' : 'text-white'
            }`}
          >
            {stats.totalClicks.toLocaleString()}
          </span>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider ${
              isPaper ? 'text-stone-700' : 'text-sky-300'
            }`}
          >
            Clicks
          </span>
          {settings.showCps && (
            <>
              <span className={`h-3.5 w-px ${isPaper ? 'bg-stone-900/35' : 'bg-slate-700'}`} />
              <span className={`font-mono-num text-[11px] font-bold ${isPaper ? 'text-amber-800' : 'text-emerald-300'}`}>
                {cps.toFixed(1)} CPS
              </span>
            </>
          )}
          {combo >= 5 && (
            <span className="rounded px-1.5 py-0.5 text-[10px] font-black bg-amber-500/25 border border-amber-400/70 text-amber-200 font-mono-num">
              {combo}×
            </span>
          )}
        </div>
      )}

      {/* Right-Click Context Menu Centered on the Boss Model */}
      {menuOpen && (
        <div
          data-sv-menu-overlay="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-[118px] left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[240px] rounded-xl border border-slate-600/90 bg-slate-950/96 p-2 text-xs text-slate-100 shadow-[0_18px_50px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-800 mb-1.5">
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-sky-300 truncate">
                {entry.name}
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num">
                {stats.totalClicks.toLocaleString()} total clicks
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onRestoreMainWindow();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-sky-500/20 text-sky-200 font-semibold cursor-pointer text-left"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{electronOverlay ? 'Bring Back Main Window' : 'Return to Main Menu'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenWardrobe();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold cursor-pointer text-left"
          >
            <Palette className="w-3.5 h-3.5 text-amber-300" />
            <span>Boss & Cosmetics Wardrobe</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer text-left"
          >
            {settings.muted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-300" />}
            <span>{settings.muted ? 'Unmute Click Audio' : 'Mute Click Audio'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showVocalizations: !settings.showVocalizations })}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer text-left"
          >
            {settings.showVocalizations ? <Eye className="w-3.5 h-3.5 text-sky-300" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
            <span>{settings.showVocalizations ? 'Hide Shouts' : 'Show Shouts'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !settings.alwaysOnTop;
              onUpdateSettings({ alwaysOnTop: next });
              void window.strikevectorDesktop?.setBongoPetAlwaysOnTop?.(next);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer text-left"
          >
            {settings.alwaysOnTop ? <Pin className="w-3.5 h-3.5 text-emerald-300" /> : <PinOff className="w-3.5 h-3.5 text-slate-500" />}
            <span>{settings.alwaysOnTop ? 'Always on Top: On' : 'Always on Top: Off'}</span>
          </button>

          {/* Quick Opacity */}
          <div className="px-2.5 py-1.5 border-t border-slate-800 mt-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Opacity
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[0.45, 0.65, 0.85, 1.0].map((op) => {
                const active = Math.abs(settings.opacity - op) < 0.06;
                return (
                  <button
                    key={op}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ opacity: op });
                      void window.strikevectorDesktop?.setBongoPetOpacity?.(op);
                    }}
                    className={`py-1 rounded text-[10px] font-mono-num font-bold border cursor-pointer ${
                      active
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {Math.round(op * 100)}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Scale */}
          <div className="px-2.5 py-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Size
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { label: '0.8×', val: 0.8 },
                { label: '1.0×', val: 1.0 },
                { label: '1.3×', val: 1.3 },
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
                    className={`py-1 rounded text-[10px] font-mono-num font-bold border cursor-pointer ${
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

          <div className="flex items-center gap-1 pt-1.5 mt-1 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setLocalPos(null);
                onUpdateSettings({ posX: null, posY: null });
                onResetPosition?.();
                void window.strikevectorDesktop?.resetBongoPetPosition?.();
              }}
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Center</span>
            </button>
            {electronOverlay && onClosePet && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onClosePet();
                }}
                className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/70 border border-rose-700/70 text-rose-200 text-[11px] font-semibold cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Hide</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

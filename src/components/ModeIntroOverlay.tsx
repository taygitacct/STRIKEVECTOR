import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Hammer,
  Layers,
  Music,
  Play,
  Shield,
  Skull,
  Smile,
  Sparkles,
  Swords,
  Users,
  Waves,
  Zap,
  Compass,
} from 'lucide-react';
import type { ModeIntroAudioProfile, ModeIntroPlan } from '../game/modeIntroLogic';
import { getModeCatalogEntry, type ModeIconKey } from '../game/modeCatalog';
import { deriveAmbientBaseColor, deriveSecondaryAccent } from '../game/menuColorSystem';
import type { MegaSonicIntroDiorama } from '../rendering/MegaSonicIntroDiorama';
import type { VectormonSpecies } from '../game/vectormonTypes';

interface FallbackSpriteModule {
  drawVectormonSpriteV2: (
    ctx: CanvasRenderingContext2D,
    sp: VectormonSpecies,
    cx: number,
    cy: number,
    scale: number,
    isBack: boolean,
    shiny: boolean,
    time?: number,
  ) => void;
  speciesMap: Readonly<Record<string, VectormonSpecies | undefined>>;
}

export interface ModeIntroStingController {
  stop: () => void;
  pause: () => void;
  resume: () => void;
}

interface ModeIntroOverlayProps {
  plan: ModeIntroPlan;
  onPlaySting?: (profile: ModeIntroAudioProfile, durationSec: number) => ModeIntroStingController | null;
  /** Called right as the exit dissolve begins so inline runs can mount cleanly underneath. */
  onBeginExit?: () => void;
  onComplete: () => void;
}

const SKIP_FADE_SEC = 0.2;
const NATURAL_FADE_SEC = 0.45;
const INPUT_ARM_DELAY_MS = 280;

function renderModeIcon(icon: ModeIconKey, className: string) {
  switch (icon) {
    case 'swords':
      return <Swords className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'smile':
      return <Smile className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'hammer':
      return <Hammer className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'waves':
      return <Waves className={className} />;
    case 'layers':
    default:
      return <Layers className={className} />;
  }
}

/** Draws the authentic bespoke sprites fallback if WebGL2 fails or loses context. */
function drawMegaSonic2DFallback(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  duration: number,
  reducedMotion: boolean,
  bosses: ModeIntroPlan['bosses'],
  spriteMod: FallbackSpriteModule | null,
): void {
  const norm = Math.min(1, elapsed / Math.max(2, duration));
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040a18');
  bg.addColorStop(0.55, '#07142b');
  bg.addColorStop(1, '#091b38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle cobalt perspective floor grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  const horizonY = h * 0.68;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * w * 0.04, horizonY);
    ctx.lineTo(w * 0.5 + i * w * 0.18, h);
    ctx.stroke();
  }
  for (let r = 0; r < 6; r++) {
    const ry = horizonY + Math.pow(r / 5, 1.8) * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
    ctx.stroke();
  }

  // Sweeping golden ring arcs
  const ringCount = 9;
  for (let i = 0; i < ringCount; i++) {
    const speed = reducedMotion ? 0.06 : 0.34;
    const rx = (((i / ringCount) + elapsed * speed) % 1.2 - 0.1) * w;
    const ry = h * (0.28 + (i % 3) * 0.14) + (reducedMotion ? 0 : Math.sin(elapsed * 2 + i) * 14);
    const radius = 16 + (i % 3) * 8;
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(rx, ry, radius * 0.55, radius, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Three grounded boss silhouettes (left: Eggman, center: Chaos Zero, right: Metal Sonic)
  const slots: Array<{ x: number; y: number; r: number; color: string; idx: number }> = [
    { x: w * 0.25, y: h * 0.54, r: Math.min(w, h) * 0.11, color: '#f59e0b', idx: 0 },
    { x: w * 0.5, y: h * 0.48, r: Math.min(w, h) * 0.14, color: '#22d3ee', idx: 1 },
    { x: w * 0.75, y: h * 0.54, r: Math.min(w, h) * 0.115, color: '#38bdf8', idx: 2 },
  ];
  for (const s of slots) {
    const unlocked = bosses[s.idx]?.isUnlocked ?? false;
    const enter = reducedMotion ? 1 : Math.min(1, Math.max(0, (norm - s.idx * 0.08) * 3.8));
    const bob = reducedMotion ? 0 : Math.sin(elapsed * 2.1 + s.idx) * 8;
    ctx.save();
    ctx.globalAlpha = enter;
    // Contact shadow
    ctx.fillStyle = 'rgba(2, 6, 18, 0.6)';
    ctx.beginPath();
    ctx.ellipse(s.x, h * 0.72, s.r * 0.85, s.r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rim halo
    const grad = ctx.createRadialGradient(s.x, s.y + bob, s.r * 0.2, s.x, s.y + bob, s.r * 1.45);
    grad.addColorStop(0, unlocked ? `${s.color}44` : `${s.color}28`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, s.r * 1.45, 0, Math.PI * 2);
    ctx.fill();
    // Authentic bespoke game sprite (or clean silhouette mask if locked)
    const bossSlot = bosses[s.idx];
    const sp = bossSlot ? spriteMod?.speciesMap[bossSlot.catalogId] : undefined;
    if (sp && spriteMod) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (!unlocked) {
        ctx.filter = 'brightness(0) saturate(0) drop-shadow(0 0 8px ' + s.color + ')';
      } else {
        ctx.filter = 'drop-shadow(0 12px 24px rgba(0, 0, 0, 0.65))';
      }
      const spriteScale = Math.max(2.6, Math.min(5.2, Math.min(w, h) / 170));
      spriteMod.drawVectormonSpriteV2(
        ctx,
        sp,
        s.x,
        s.y + bob,
        spriteScale * (s.idx === 1 ? 1.08 : 1.0),
        false,
        false,
        reducedMotion ? 0 : elapsed,
      );
      ctx.restore();
    }
    ctx.restore();
  }
}

export function ModeIntroOverlay({
  plan,
  onPlaySting,
  onBeginExit,
  onComplete,
}: ModeIntroOverlayProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const actShutterRef = useRef<HTMLDivElement | null>(null);
  const threeHostRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackSpriteModRef = useRef<FallbackSpriteModule | null>(null);
  const dioramaRef = useRef<MegaSonicIntroDiorama | null>(null);
  const stingRef = useRef<ModeIntroStingController | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onBeginExitRef = useRef(onBeginExit);
  const onPlayStingRef = useRef(onPlaySting);
  onCompleteRef.current = onComplete;
  onBeginExitRef.current = onBeginExit;
  onPlayStingRef.current = onPlaySting;

  const [use2DFallback, setUse2DFallback] = useState(false);
  const [pausedByBlur, setPausedByBlur] = useState(false);
  const [showActBeat, setShowActBeat] = useState(plan.kind === 'hd3d_mega_sonic');

  const doneRef = useRef(false);
  const exitStartedRef = useRef(false);
  const skipStartRef = useRef<number | null>(null);
  const skipTimerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const pausedRef = useRef(false);
  const mountedAtRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0);

  const finishIntro = useCallback(() => {
    if (skipTimerRef.current !== null) {
      window.clearTimeout(skipTimerRef.current);
      skipTimerRef.current = null;
    }
    if (doneRef.current) return;
    doneRef.current = true;
    stingRef.current?.stop();
    stingRef.current = null;
    dioramaRef.current?.dispose();
    dioramaRef.current = null;
    if (!exitStartedRef.current) {
      exitStartedRef.current = true;
      onBeginExitRef.current?.();
    }
    onCompleteRef.current();
  }, []);

  const triggerSkip = useCallback(() => {
    if (doneRef.current) return;
    if (skipStartRef.current === null) {
      skipStartRef.current = elapsedRef.current;
      stingRef.current?.stop();
      stingRef.current = null;
      if (!exitStartedRef.current) {
        exitStartedRef.current = true;
        onBeginExitRef.current?.();
      }
      skipTimerRef.current = window.setTimeout(() => {
        finishIntro();
      }, Math.round(SKIP_FADE_SEC * 1000) + 60);
    } else {
      finishIntro();
    }
  }, [finishIntro]);

  // Launch procedural audio sting once on mount
  useEffect(() => {
    if (!plan.shouldPlay) return;
    stingRef.current = onPlayStingRef.current?.(plan.audioProfile, plan.durationSec) ?? null;
    return () => {
      stingRef.current?.stop();
      stingRef.current = null;
    };
  }, [plan.audioProfile, plan.durationSec, plan.shouldPlay]);

  // Capture-phase key & pointer gating so inputs never leak into the mode menu on frame 1
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (performance.now() - mountedAtRef.current >= 100) {
        triggerSkip();
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (performance.now() - mountedAtRef.current >= 120) {
        triggerSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [triggerSkip]);

  // Tab blur / visibility pause & resume
  useEffect(() => {
    const setPausedState = (paused: boolean) => {
      if (pausedRef.current === paused || doneRef.current) return;
      pausedRef.current = paused;
      setPausedByBlur(paused);
      dioramaRef.current?.setPaused(paused);
      if (paused) stingRef.current?.pause();
      else stingRef.current?.resume();
    };
    const onVisibility = () => setPausedState(document.hidden);
    const onBlur = () => {
      if (!document.hasFocus()) setPausedState(true);
    };
    const onFocus = () => {
      if (!document.hidden) setPausedState(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Lazy-load authentic bespoke sprites only when the 2D fallback activates
  useEffect(() => {
    if (plan.kind !== 'hd3d_mega_sonic' || !use2DFallback || fallbackSpriteModRef.current) return;
    let cancelled = false;
    void Promise.all([
      import('../game/vectormonSprites'),
      import('../game/vectormonData'),
    ])
      .then(([spritesMod, dataMod]) => {
        if (cancelled) return;
        fallbackSpriteModRef.current = {
          drawVectormonSpriteV2: spritesMod.drawVectormonSpriteV2,
          speciesMap: dataMod.VECTORMON_SPECIES_MAP,
        };
      })
      .catch((err) => {
        console.error('[ModeIntroOverlay] Failed to load bespoke fallback sprites:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [plan.kind, use2DFallback]);

  // Lazy-load the Three.js HD 3D diorama strictly for Mega & Sonic Boss Rush
  useEffect(() => {
    if (plan.kind !== 'hd3d_mega_sonic' || use2DFallback) return;
    const host = threeHostRef.current;
    if (!host) return;
    let cancelled = false;

    void import('../rendering/MegaSonicIntroDiorama')
      .then(({ MegaSonicIntroDiorama: DioramaCtor }) => {
        if (cancelled || doneRef.current || !threeHostRef.current) return;
        try {
          const instance = new DioramaCtor(threeHostRef.current, {
            bosses: plan.bosses,
            durationSec: plan.durationSec,
            reducedMotion: plan.reducedMotion,
            onFallbackTo2D: () => {
              if (!cancelled && !doneRef.current) setUse2DFallback(true);
            },
          });
          instance.setElapsed(elapsedRef.current);
          instance.setPaused(pausedRef.current);
          dioramaRef.current = instance;
        } catch (err) {
          console.error('[ModeIntroOverlay] Failed to initialize Mega & Sonic 3D diorama:', err);
          setUse2DFallback(true);
        }
      })
      .catch((err) => {
        console.error('[ModeIntroOverlay] Failed to load Mega & Sonic 3D diorama module:', err);
        if (!cancelled) setUse2DFallback(true);
      });

    return () => {
      cancelled = true;
      dioramaRef.current?.dispose();
      dioramaRef.current = null;
    };
  }, [plan.bosses, plan.durationSec, plan.kind, plan.reducedMotion, use2DFallback]);

  // Unified timeline driver (progress hairline, fade/dissolve, gamepad skip, 2D fallback canvas)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let prevPadButtons = new Set<string>();
    const duration = Math.max(2.0, plan.durationSec);
    let actHidden = false;

    const step = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Poll gamepad buttons for skip (armed after delay so launch press does not instant-skip)
      if (
        now - mountedAtRef.current >= INPUT_ARM_DELAY_MS &&
        typeof navigator !== 'undefined' &&
        navigator.getGamepads
      ) {
        const pads = navigator.getGamepads();
        const currentPressed = new Set<string>();
        let fresh = false;
        for (let p = 0; p < pads.length; p++) {
          const pad = pads[p];
          if (!pad) continue;
          for (let b = 0; b < pad.buttons.length; b++) {
            if (pad.buttons[b]?.pressed) {
              const id = `${p}:${b}`;
              currentPressed.add(id);
              if (!prevPadButtons.has(id)) fresh = true;
            }
          }
        }
        prevPadButtons = currentPressed;
        if (fresh) triggerSkip();
      }

      if (!pausedRef.current) {
        elapsedRef.current += dt;
      }
      const elapsed = elapsedRef.current;

      // Progress hairline width
      if (progressRef.current) {
        const pct = Math.min(100, (elapsed / duration) * 100);
        progressRef.current.style.width = `${pct.toFixed(2)}%`;
      }

      // Subtle floating ACT 1 kicker fade (never covers the 3D trio with an opaque curtain)
      if (plan.kind === 'hd3d_mega_sonic' && !actHidden && elapsed > Math.min(2.2, duration * 0.45)) {
        actHidden = true;
        setShowActBeat(false);
      }
      if (actShutterRef.current) {
        const fadeOutStart = Math.min(1.4, duration * 0.28);
        const fadeOutSpan = 0.65;
        const opacity = elapsed < fadeOutStart ? 1 : Math.max(0, 1 - (elapsed - fadeOutStart) / fadeOutSpan);
        actShutterRef.current.style.opacity = opacity.toFixed(3);
      }

      // Optional Canvas 2D authentic bespoke sprite fallback if WebGL2 fails
      if (plan.kind === 'hd3d_mega_sonic' && use2DFallback && fallbackCanvasRef.current) {
        const canvas = fallbackCanvasRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawMegaSonic2DFallback(
            ctx,
            w,
            h,
            elapsed,
            duration,
            plan.reducedMotion,
            plan.bosses,
            fallbackSpriteModRef.current,
          );
        }
      }

      // Crossfade dissolve timing
      let opacity = 1;
      if (skipStartRef.current !== null) {
        const skipElapsed = elapsed - skipStartRef.current;
        opacity = Math.max(0, 1 - skipElapsed / SKIP_FADE_SEC);
        if (skipElapsed >= SKIP_FADE_SEC) {
          finishIntro();
          return;
        }
      } else if (elapsed >= duration - NATURAL_FADE_SEC) {
        if (!exitStartedRef.current) {
          exitStartedRef.current = true;
          onBeginExitRef.current?.();
        }
        const outT = (elapsed - (duration - NATURAL_FADE_SEC)) / NATURAL_FADE_SEC;
        opacity = Math.max(0, 1 - Math.min(1, outT));
        if (elapsed >= duration) {
          finishIntro();
          return;
        }
      }

      if (rootRef.current) {
        rootRef.current.style.opacity = opacity.toFixed(3);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
        skipTimerRef.current = null;
      }
    };
  }, [finishIntro, plan.bosses, plan.durationSec, plan.kind, plan.reducedMotion, triggerSkip, use2DFallback]);

  const entry = getModeCatalogEntry(plan.modeId);
  const accentHex = plan.mattePaper ? '#cbd5e1' : plan.accentHex;
  const secondaryAccent = plan.mattePaper ? '#94a3b8' : deriveSecondaryAccent(accentHex);
  const ambientBase = plan.mattePaper ? '#171f2b' : deriveAmbientBaseColor(accentHex);

  if (plan.kind === 'hd3d_mega_sonic') {
    return (
      <div
        ref={rootRef}
        role="presentation"
        data-mode-intro="hd3d_mega_sonic"
        className="fixed inset-0 z-[115] overflow-hidden bg-[#060f20] select-none cursor-pointer"
        style={{ transition: 'none' }}
      >
        {/* Dedicated isolated WebGL2 mount div — zero backdrop-filter over WebGL */}
        {!use2DFallback ? (
          <div ref={threeHostRef} className="absolute inset-0 h-full w-full" />
        ) : (
          <canvas ref={fallbackCanvasRef} className="absolute inset-0 h-full w-full" />
        )}

        {/* Subtle floating ACT 1 beat (non-blocking — keeps the 3D trio visible immediately) */}
        {!plan.reducedMotion && showActBeat && (
          <div
            ref={actShutterRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-10 sm:top-12 flex items-center justify-center"
          >
            <div className="font-display text-lg sm:text-2xl font-extrabold tracking-[0.34em] text-sky-300/90 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
              Act 1
            </div>
          </div>
        )}

        {/* Measured lower gradient scrim keeping the center 3D trio 100% unobstructed */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
          style={{
            background:
              'linear-gradient(to top, rgba(4, 9, 20, 0.94) 0%, rgba(4, 9, 20, 0.58) 54%, rgba(4, 9, 20, 0) 100%)',
          }}
        />

        {/* Boss Trio Nameplates (Zero-Spoiler: shows ??? until defeated in Boss Vault) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[154px] sm:bottom-[170px] px-6 sm:px-12">
          <div className="mx-auto grid max-w-5xl grid-cols-3 gap-4 text-center">
            {plan.bosses.map((boss) => (
              <div key={boss.bossId} className="min-w-0">
                <div
                  className="mx-auto mb-1.5 h-[2px] w-10"
                  style={{ backgroundColor: boss.isUnlocked ? boss.accentHex : 'rgba(148,163,184,0.4)' }}
                />
                <div
                  className={`font-display text-sm sm:text-lg font-extrabold tracking-wide truncate ${
                    boss.isUnlocked ? 'text-white' : 'text-slate-400'
                  }`}
                >
                  {boss.displayName}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Lower-left unobstructed title lockup & unboxed metadata */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-10 sm:px-12 sm:pb-12">
          <div className="mx-auto flex max-w-6xl items-end justify-between gap-6">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold uppercase tracking-[0.24em] text-sky-300">
                {plan.kicker}
              </div>
              <h1 className="mt-1 font-display text-4xl sm:text-6xl font-extrabold leading-none tracking-tight text-white">
                {plan.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-300 font-mono-num tabular-nums">
                {plan.metaItems.map((item, idx) => (
                  <span key={`${item}-${idx}`} className="inline-flex items-center gap-2">
                    {idx > 0 && <span aria-hidden="true" className="text-slate-500">·</span>}
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="shrink-0 text-right text-xs font-medium text-slate-400 whitespace-nowrap">
              {pausedByBlur ? 'Paused — click to skip' : 'Press any key to skip'}
            </div>
          </div>
        </div>

        {/* Bottom timed progress hairline */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-slate-800/70">
          <div
            ref={progressRef}
            className="h-full bg-sky-400"
            style={{ width: '0%' }}
          />
        </div>
      </div>
    );
  }

  // Sleek Placeholder Card for all other eligible modes (strict South Park matte paper override)
  return (
    <div
      ref={rootRef}
      role="presentation"
      data-mode-intro="placeholder_card"
      className={`fixed inset-0 z-[115] flex flex-col justify-between overflow-hidden select-none cursor-pointer ${
        plan.mattePaper ? 'bg-[#171f2b]' : 'bg-[#090d16]'
      }`}
      style={
        plan.mattePaper
          ? { transition: 'none' }
          : ({
              '--sv-hero-accent': accentHex,
              '--sv-hero-accent-2': secondaryAccent,
              '--sv-hero-base': ambientBase,
              backgroundImage: `radial-gradient(circle at 72% 28%, ${accentHex}24 0%, transparent 48%), radial-gradient(circle at 22% 76%, ${secondaryAccent}1e 0%, transparent 52%), linear-gradient(160deg, ${ambientBase} 0%, #070b14 100%)`,
              transition: 'none',
            } as React.CSSProperties)
      }
    >
      {/* Top quiet header kicker */}
      <div className="flex items-center justify-between px-8 pt-8 sm:px-14 sm:pt-10">
        <span
          className="font-mono-num text-xs font-bold uppercase tracking-[0.26em]"
          style={{ color: plan.mattePaper ? '#e2e8f0' : accentHex }}
        >
          {plan.kicker}
        </span>
        <span className="font-mono-num text-xs text-slate-400">
          {pausedByBlur ? 'Paused' : 'Launching'}
        </span>
      </div>

      {/* Centered crest, display title & unboxed selection summary */}
      <div
        className={`mx-auto flex max-w-3xl flex-col items-center px-8 text-center ${
          plan.mattePaper
            ? 'rounded-sm border-4 border-[#e2e8f0] bg-[#1e293b] px-10 py-10'
            : ''
        }`}
      >
        <div
          className={`flex h-20 w-20 items-center justify-center ${
            plan.mattePaper
              ? 'border-2 border-[#e2e8f0] bg-[#171f2b] text-[#f8fafc] rounded-sm'
              : 'rounded-2xl border bg-slate-950/75 text-white'
          }`}
          style={
            plan.mattePaper
              ? undefined
              : {
                  borderColor: `${accentHex}66`,
                  color: accentHex,
                }
          }
        >
          {renderModeIcon(entry?.icon ?? 'sparkles', 'h-10 w-10')}
        </div>

        <h1 className="mt-6 font-display text-5xl sm:text-7xl font-extrabold leading-[1.02] tracking-tight text-white">
          {plan.title}
        </h1>

        <p className="mt-4 max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
          {plan.tagline}
        </p>

        {plan.metaItems.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm font-medium text-slate-300 font-mono-num tabular-nums">
            {plan.metaItems.map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-2.5">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-slate-500">
                    ·
                  </span>
                )}
                <span>{item}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer skip cue */}
      <div className="flex items-center justify-between px-8 pb-8 sm:px-14 sm:pb-10">
        <span className="font-mono-num text-xs uppercase tracking-[0.2em] text-slate-500">
          STRIKEVECTOR
        </span>
        <span className="text-xs font-medium text-slate-400">
          {pausedByBlur ? 'Paused — click to skip' : 'Press any key to skip'}
        </span>
      </div>

      {/* Timed progress hairline */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-slate-800/80">
        <div
          ref={progressRef}
          className="h-full"
          style={{
            width: '0%',
            backgroundColor: accentHex,
          }}
        />
      </div>
    </div>
  );
}

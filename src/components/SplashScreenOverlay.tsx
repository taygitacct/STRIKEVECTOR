import { useCallback, useEffect, useRef } from 'react';
import { loadBossCompendium } from '../game/bossCatalog';
import {
  type BootSplashSession,
  getOrCreateBootSplashSession,
  hasBootSplashCompleted,
  markBootSplashComplete,
} from '../game/splashScreenData';
import type { Finale3DBossLayer } from '../rendering/Finale3DBossLayer';
import { RigCache } from '../rendering/canvas2dRigAdapter';
import { renderSplashScene } from '../rendering/splashSceneRenderer';

interface SplashScreenOverlayProps {
  reducedFlashing: boolean;
  sessionOverride?: BootSplashSession | null;
  loungeMode?: boolean;
  onUserDismiss?: () => void;
  onComplete: () => void;
}

const FADE_IN_SEC = 0.45;
const FADE_OUT_SEC = 0.5;
const SKIP_FADE_SEC = 0.2;
const GAMEPAD_ARM_DELAY_MS = 350;

export function SplashScreenOverlay({
  reducedFlashing,
  sessionOverride = null,
  loungeMode = false,
  onUserDismiss,
  onComplete,
}: SplashScreenOverlayProps) {
  const isReplay = Boolean(sessionOverride);
  const sessionRef = useRef<BootSplashSession>(
    sessionOverride ?? getOrCreateBootSplashSession(loadBossCompendium),
  );
  if (sessionOverride && sessionRef.current !== sessionOverride) {
    sessionRef.current = sessionOverride;
  }
  const { selection, actors } = sessionRef.current;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hdHostRef = useRef<HTMLDivElement | null>(null);
  const hdLayerRef = useRef<Finale3DBossLayer | null>(null);
  const rigCacheRef = useRef<RigCache | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onUserDismissRef = useRef(onUserDismiss);
  const dismissedByUserRef = useRef(false);
  const isReplayRef = useRef(isReplay);
  isReplayRef.current = isReplay;
  const doneRef = useRef(isReplay ? false : hasBootSplashCompleted());
  const skipStartRef = useRef<number | null>(null);
  const skipTimerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const mountedAtRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onUserDismissRef.current = onUserDismiss;
  }, [onUserDismiss]);

  useEffect(() => {
    if (sessionOverride) {
      doneRef.current = false;
      dismissedByUserRef.current = false;
      skipStartRef.current = null;
      elapsedRef.current = 0;
      mountedAtRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
    }
  }, [sessionOverride]);

  const finishSplash = useCallback(() => {
    if (skipTimerRef.current !== null) {
      window.clearTimeout(skipTimerRef.current);
      skipTimerRef.current = null;
    }
    if (doneRef.current) return;
    doneRef.current = true;
    if (!isReplayRef.current) {
      markBootSplashComplete();
    }
    if (dismissedByUserRef.current && onUserDismissRef.current) {
      onUserDismissRef.current();
    } else {
      onCompleteRef.current();
    }
  }, []);

  const triggerSkip = useCallback(() => {
    if (doneRef.current) return;
    dismissedByUserRef.current = true;
    if (skipStartRef.current === null) {
      skipStartRef.current = elapsedRef.current;
      // Fallback ensures first click/key/gamepad press still exits if rAF stalls or throws
      skipTimerRef.current = window.setTimeout(() => {
        finishSplash();
      }, Math.round(SKIP_FADE_SEC * 1000) + 80);
    } else {
      finishSplash();
    }
  }, [finishSplash]);

  useEffect(() => {
    return () => {
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
        skipTimerRef.current = null;
      }
      rigCacheRef.current?.clear();
    };
  }, []);

  // Capture-phase keydown skip so pressed key never triggers Main Menu hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      triggerSkip();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [triggerSkip]);

  // Lazily load the real Three.js HD 3D PBR overlay only for the 5 HD splash scenes
  useEffect(() => {
    const hdBossId = selection.scene.hd3dBossId;
    const host = hdHostRef.current;
    if (!hdBossId || !host) return;
    let cancelled = false;
    void import('../rendering/Finale3DBossLayer')
      .then(({ Finale3DBossLayer: LayerCtor }) => {
        if (cancelled || doneRef.current || !hdHostRef.current) return;
        let layer: Finale3DBossLayer | null = null;
        try {
          layer = new LayerCtor(hdHostRef.current);
          layer.ensureBoss(hdBossId);
          hdLayerRef.current = layer;
        } catch {
          // Dispose partial WebGL state and fall back cleanly to the atmospheric 2D backdrop
          layer?.dispose();
          hdLayerRef.current = null;
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      hdLayerRef.current?.dispose();
      hdLayerRef.current = null;
    };
  }, [selection.scene.hd3dBossId]);

  useEffect(() => {
    if (!isReplayRef.current && hasBootSplashCompleted()) {
      onCompleteRef.current();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      finishSplash();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finishSplash();
      return;
    }

    if (!rigCacheRef.current) rigCacheRef.current = new RigCache();

    const session = sessionRef.current;
    const nowInit = performance.now();
    const duration = selection.scene.durationSec;
    if (session.startedAtMs === null) {
      session.startedAtMs = nowInit;
      elapsedRef.current = 0;
    } else {
      // Resume seamlessly if this component ever remounts mid-flight
      elapsedRef.current = Math.max(0, Math.min(duration, (nowInit - session.startedAtMs) / 1000));
    }

    let rafId = 0;
    let lastTs = nowInit;
    let prevPadButtons = new Set<string>();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const step = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsedRef.current += dt;
      const elapsed = elapsedRef.current;

      // Poll gamepad buttons for skip (armed after 350ms to ignore held launch inputs)
      if (now - mountedAtRef.current >= GAMEPAD_ARM_DELAY_MS && typeof navigator !== 'undefined' && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const currentPressed = new Set<string>();
        let freshlyPressed = false;
        for (let p = 0; p < pads.length; p++) {
          const pad = pads[p];
          if (!pad) continue;
          for (let b = 0; b < pad.buttons.length; b++) {
            if (pad.buttons[b]?.pressed) {
              const id = `${p}:${b}`;
              currentPressed.add(id);
              if (!prevPadButtons.has(id)) freshlyPressed = true;
            }
          }
        }
        prevPadButtons = currentPressed;
        if (freshlyPressed) triggerSkip();
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      try {
        renderSplashScene(ctx, {
          width: w,
          height: h,
          scene: selection.scene,
          actors,
          elapsed,
          dt,
          reducedFlashing,
          rigCache: rigCacheRef.current!,
        });
      } catch (err) {
        console.warn('Splash scene render failed; skipping to menu.', err);
        finishSplash();
        return;
      }

      const hdBossId = selection.scene.hd3dBossId;
      if (hdBossId && hdLayerRef.current) {
        const normT = Math.min(1, elapsed / duration);
        const phase = (elapsed * 0.55) % 4;
        const action =
          phase < 1.2 ? 'idle' : phase < 2.0 ? 'windup' : phase < 3.0 ? 'heavy' : 'airSlam';
        try {
          hdLayerRef.current.syncAndRender(dt, {
            bossId: hdBossId,
            screenX: w * 0.62 + Math.sin(elapsed * 0.65) * Math.min(48, w * 0.04),
            screenY:
              hdBossId === 'master_hand' || hdBossId === 'sg_boss_metal_sonic'
                ? h * 0.62 + Math.sin(elapsed * 1.4) * 18
                : h * 0.78,
            worldScale: Math.max(1.35, Math.min(2.65, Math.min(w, h) / 310)),
            facing: -1,
            action,
            isWindingUp: action === 'windup',
            isHitstun: false,
            isStaggered: false,
            hitFlash: false,
            // Trigger the real Phase II enrage ring + pillar once past 45% (disabled in Reduced Flashing)
            hpRatio: !reducedFlashing && normT > 0.45 ? 0.35 : 0.9,
            viewportWidth: w,
            viewportHeight: h,
          });
        } catch {
          // Drop failed 3D overlay and keep the atmospheric 2D backdrop running smoothly
          hdLayerRef.current?.dispose();
          hdLayerRef.current = null;
        }
      }

      const pct = Math.min(1, elapsed / duration);
      if (progressRef.current) {
        progressRef.current.style.width = `${(pct * 100).toFixed(2)}%`;
      }

      if (skipStartRef.current !== null) {
        const skipElapsed = elapsed - skipStartRef.current;
        const fadeOut = Math.max(0, 1 - skipElapsed / SKIP_FADE_SEC);
        if (rootRef.current) rootRef.current.style.opacity = String(fadeOut);
        if (skipElapsed >= SKIP_FADE_SEC) {
          finishSplash();
          return;
        }
      } else if (elapsed >= duration) {
        finishSplash();
        return;
      } else if (elapsed < FADE_IN_SEC) {
        if (rootRef.current) {
          rootRef.current.style.opacity = String(Math.min(1, elapsed / FADE_IN_SEC));
        }
      } else if (elapsed > duration - FADE_OUT_SEC) {
        if (rootRef.current) {
          rootRef.current.style.opacity = String(Math.max(0, (duration - elapsed) / FADE_OUT_SEC));
        }
      } else if (rootRef.current) {
        rootRef.current.style.opacity = '1';
      }

      rafId = requestAnimationFrame(step);
    };

    const remainingMs = Math.max(0, (duration - elapsedRef.current) * 1000);
    const maxDurationTimer = window.setTimeout(() => {
      finishSplash();
    }, remainingMs + 2500);

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(maxDurationTimer);
      window.removeEventListener('resize', resize);
    };
  }, [actors, finishSplash, reducedFlashing, selection.scene, triggerSkip]);

  return (
    <div
      ref={rootRef}
      data-sv-splash-screen="true"
      onClick={triggerSkip}
      style={{ opacity: 0 }}
      className="fixed inset-0 z-[120] overflow-hidden bg-[#03050a] cursor-pointer select-none transition-none"
      role="dialog"
      aria-label="Opening splash screen"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Transparent Three.js HD 3D PBR boss layer (mounted only for the 5 HD scenes) */}
      {selection.scene.hd3dBossId && (
        <div
          ref={hdHostRef}
          className="pointer-events-none fixed inset-0 overflow-hidden"
        />
      )}

      {/* Front & center main title from the 12 favorites */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center px-6 -translate-y-6">
        <div
          className="rounded-3xl px-8 py-5 text-center backdrop-blur-[2px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(3,5,10,0.68) 0%, rgba(3,5,10,0.28) 58%, rgba(3,5,10,0) 100%)',
          }}
        >
          <h1
            className="font-black tracking-[0.14em] text-white leading-none drop-shadow-[0_6px_28px_rgba(0,0,0,0.88)]"
            style={{
              fontSize: 'clamp(3.25rem, 11vw, 7.5rem)',
              textShadow: reducedFlashing
                ? '0 4px 20px rgba(0,0,0,0.9)'
                : `0 0 36px ${selection.scene.accentHex}88, 0 6px 26px rgba(0,0,0,0.95)`,
            }}
          >
            {selection.mainTitle.acronym}
          </h1>
          <p
            className="mt-2.5 font-extrabold uppercase tracking-[0.22em] text-slate-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
            style={{ fontSize: 'clamp(0.8rem, 2vw, 1.35rem)' }}
          >
            {selection.mainTitle.expansion}
          </p>
        </div>
      </div>

      {/* Bottom center random tagline across all 4 categories + skip hint */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex flex-col items-center justify-end pb-4 px-4 text-center">
        <p className="text-[11px] sm:text-xs font-bold tracking-[0.08em] text-slate-200/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          <span style={{ color: selection.scene.accentHex }}>
            {selection.bottomTagline.acronym}
          </span>
          <span className="mx-1.5 text-slate-500">—</span>
          <span className="italic text-slate-300">
            {selection.bottomTagline.expansion}
          </span>
        </p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400/80">
          {selection.scene.homageLabel} ·{' '}
          {loungeMode
            ? 'Splash Lounge · Press any key or click to return'
            : 'Press any key or click to skip'}
        </p>
      </div>

      {/* Bottom edge progress hairline */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[2px] bg-white/10">
        <div
          ref={progressRef}
          className="h-full origin-left"
          style={{
            width: '0%',
            backgroundColor: selection.scene.accentHex,
          }}
        />
      </div>
    </div>
  );
}

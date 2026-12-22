import { useEffect, useRef } from 'react';
import { drawBespokeHero, type HeroAnimState } from '../game/sideScrollHeroSprites';
import { MEGA_SONIC_HEROES } from '../game/sideScrollLogic';
import type { MegaSonicHeroId } from '../game/types';

interface HeroPreviewCanvasProps {
  heroId: MegaSonicHeroId;
  size?: number;
  pose?: HeroAnimState;
  weaponLevel?: number;
  transformTier?: number;
  mattePaper?: boolean;
  reducedFlashing?: boolean;
  className?: string;
}

/**
 * Self-contained live animated Canvas 2D preview of Mega Striker or Sonic Dasher.
 * Reuses the exact bespoke gameplay rig so menus, Customize cards, and pause screens
 * display flagship animated character art.
 */
export function HeroPreviewCanvas({
  heroId,
  size = 64,
  pose = 'idle',
  weaponLevel = 1,
  transformTier = 1,
  mattePaper = false,
  reducedFlashing = false,
  className = '',
}: HeroPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const hero = MEGA_SONIC_HEROES[heroId];
    let rafId = 0;
    let startMs = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - startMs) * 0.001;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const scale = size / 70;
      const runSpeed = pose === 'peel_out' ? 440 : pose === 'run' ? 220 : 0;

      drawBespokeHero(ctx, {
        hero,
        x: size * 0.5,
        y: size * 0.87,
        vx: runSpeed,
        vy: 0,
        facing: 1,
        grounded: true,
        isFlying: pose === 'hover',
        onGrindRail: pose === 'grind',
        isSkidding: pose === 'skid',
        walkCycle: t * (pose === 'peel_out' ? 20 : 12),
        squashX: 1,
        squashY: 1,
        leanAngle: 0,
        time: reducedFlashing ? 0.4 : t,
        invulnTimer: 0,
        hurtFlashTimer: pose === 'hurt' ? 0.1 : 0,
        chargeTimer: heroId === 'mega' && pose === 'idle' ? (Math.sin(t * 1.8) > 0.35 ? 0.5 : 0) : 0,
        spinDashTimer: pose === 'spin_dash' ? 0.2 : 0,
        speedBoostTimer: pose === 'peel_out' ? 1 : 0,
        recoilTimer: 0,
        weaponLevel,
        transformTier,
        transformBeamTimer: 0,
        ringBank: 0,
        activeStolenColor: null,
        bossDefeated: pose === 'victory',
        mattePaper,
        reducedFlashing,
        scale,
        showShadow: true,
        poseOverride: pose,
      });

      if (!reducedFlashing) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(startMs);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [heroId, size, pose, weaponLevel, transformTier, mattePaper, reducedFlashing]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

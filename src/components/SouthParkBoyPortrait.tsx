import { useEffect, useRef } from 'react';
import { SOUTH_PARK_BOYS } from '../game/southPark';
import {
  drawSouthParkBoyCutout,
  getCardstockGrainPattern,
  type BoyEyeState,
  type BoyMouthState,
} from '../game/southParkBoysRig';
import type { FighterAction, SouthParkBoyId } from '../game/types';
import { SOUTH_PARK_BOY_SIGNATURE_LOADOUTS, type SouthParkMeleeId } from '../game/weapons';

interface SouthParkBoyPortraitProps {
  boyId: SouthParkBoyId;
  size?: number;
  action?: FighterAction;
  showWeapon?: boolean;
  southParkMelee?: SouthParkMeleeId;
  facing?: 1 | -1;
  expressionOverride?: BoyEyeState;
  mouthOverride?: BoyMouthState;
  reducedFlashing?: boolean;
  /** Render close-up bust (HUD badge) vs full standing figure (select cards). */
  framing?: 'full' | 'bust';
  className?: string;
}

/**
 * Self-contained live animated Canvas 2D portrait of Stan, Kyle, Cartman, or Kenny.
 * Reuses the exact shared borderless construction-paper rig and silhouette-clipped
 * 256×256 cardstock fiber grain pattern used in-game (zero glow, zero external bitmaps).
 */
export function SouthParkBoyPortrait({
  boyId,
  size = 64,
  action = 'idle',
  showWeapon = false,
  southParkMelee,
  facing = 1,
  expressionOverride,
  mouthOverride,
  reducedFlashing = false,
  framing = 'full',
  className = '',
}: SouthParkBoyPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxW = Math.round(size * dpr);
    const pxH = Math.round(size * dpr);
    canvas.width = pxW;
    canvas.height = pxH;

    let scratch = scratchRef.current;
    if (!scratch) {
      scratch = document.createElement('canvas');
      scratchRef.current = scratch;
    }
    scratch.width = pxW;
    scratch.height = pxH;
    const sCtx = scratch.getContext('2d');
    if (!sCtx) return;

    const boy = SOUTH_PARK_BOYS[boyId];
    const sigMelee = southParkMelee ?? SOUTH_PARK_BOY_SIGNATURE_LOADOUTS[boyId].melee;
    let rafId = 0;
    const startMs = performance.now();

    const scale = framing === 'bust' ? size / 62 : size / 106;
    const drawX = size * 0.5;
    const drawY = framing === 'bust' ? size * 1.54 : size * 0.94;

    const drawFrame = (now: number) => {
      const t = reducedFlashing ? 0.5 : (now - startMs) * 0.001;

      sCtx.setTransform(1, 0, 0, 1, 0, 0);
      sCtx.clearRect(0, 0, pxW, pxH);
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Minimal adapter matching the PixiJS Graphics calls made by drawSouthParkBoyCutout
      let hasPainted = false;
      const prepare = () => {
        if (hasPainted) {
          sCtx.beginPath();
          hasPainted = false;
        }
      };
      const adapter: Record<string, unknown> = {
        beginPath() {
          sCtx.beginPath();
          hasPainted = false;
          return adapter;
        },
        moveTo(x: number, y: number) {
          prepare();
          sCtx.moveTo(x, y);
          return adapter;
        },
        lineTo(x: number, y: number) {
          sCtx.lineTo(x, y);
          return adapter;
        },
        quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
          sCtx.quadraticCurveTo(cpx, cpy, x, y);
          return adapter;
        },
        circle(x: number, y: number, r: number) {
          if (r > 0) {
            prepare();
            sCtx.moveTo(x + r, y);
            sCtx.arc(x, y, r, 0, Math.PI * 2);
          }
          return adapter;
        },
        ellipse(x: number, y: number, rx: number, ry: number) {
          if (rx > 0 && ry > 0) {
            prepare();
            sCtx.moveTo(x + rx, y);
            sCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
          }
          return adapter;
        },
        rect(x: number, y: number, w: number, h: number) {
          prepare();
          sCtx.rect(x, y, w, h);
          return adapter;
        },
        roundRect(x: number, y: number, w: number, h: number, r = 0) {
          prepare();
          const cr = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
          sCtx.roundRect(x, y, w, h, cr);
          return adapter;
        },
        poly(pts: number[], close = true) {
          if (pts.length >= 4) {
            prepare();
            sCtx.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length - 1; i += 2) {
              sCtx.lineTo(pts[i], pts[i + 1]);
            }
            if (close) sCtx.closePath();
          }
          return adapter;
        },
        arc(x: number, y: number, r: number, a0: number, a1: number, ccw = false) {
          if (r > 0) {
            if (hasPainted) {
              sCtx.beginPath();
              hasPainted = false;
            }
            sCtx.arc(x, y, r, a0, a1, ccw);
          }
          return adapter;
        },
        fill(style?: { color?: number; alpha?: number }) {
          const prev = sCtx.globalAlpha;
          sCtx.globalAlpha = prev * (style?.alpha ?? 1);
          sCtx.fillStyle = '#' + ((style?.color ?? 0xffffff) & 0xffffff).toString(16).padStart(6, '0');
          sCtx.fill();
          sCtx.globalAlpha = prev;
          hasPainted = true;
          return adapter;
        },
        stroke(style?: { color?: number; alpha?: number; width?: number; cap?: CanvasLineCap; join?: CanvasLineJoin }) {
          const prev = sCtx.globalAlpha;
          sCtx.globalAlpha = prev * (style?.alpha ?? 1);
          sCtx.strokeStyle = '#' + ((style?.color ?? 0) & 0xffffff).toString(16).padStart(6, '0');
          sCtx.lineWidth = style?.width ?? 1;
          sCtx.lineCap = style?.cap ?? 'butt';
          sCtx.lineJoin = style?.join ?? 'miter';
          sCtx.stroke();
          sCtx.globalAlpha = prev;
          hasPainted = true;
          return adapter;
        },
      };

      sCtx.beginPath();
      drawSouthParkBoyCutout(adapter as never, {
        boyId,
        x: drawX,
        y: drawY,
        facing,
        scale,
        action,
        actionProgress: action === 'idle' ? 0 : (t * 2) % 1,
        runPhase: action === 'run' ? t * 11 : 0,
        time: t,
        sp: boy,
        flashWhite: false,
        isBlocking: action === 'block',
        isWindup: action === 'windup',
        isPlayer: showWeapon,
        reducedFlashing,
        southParkMelee: showWeapon ? sigMelee : undefined,
        expressionOverride,
        mouthOverride,
      });

      // Composite subtle cardstock fiber grain strictly inside cutout silhouette
      const pat = getCardstockGrainPattern(sCtx);
      if (pat) {
        sCtx.save();
        sCtx.setTransform(1, 0, 0, 1, 0, 0);
        sCtx.globalCompositeOperation = 'source-atop';
        sCtx.globalAlpha = 0.14;
        sCtx.fillStyle = pat;
        sCtx.fillRect(0, 0, pxW, pxH);
        sCtx.restore();
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pxW, pxH);
      ctx.drawImage(scratch!, 0, 0);

      if (!reducedFlashing) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(startMs);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [boyId, size, action, showWeapon, southParkMelee, facing, expressionOverride, mouthOverride, reducedFlashing, framing]);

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

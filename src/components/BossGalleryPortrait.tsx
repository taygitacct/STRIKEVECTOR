import { useEffect, useMemo, useRef, useState } from 'react';
import type { BossCatalogEntry } from '../game/bossCatalog';
import { getBossPortraitPainting } from '../game/bossPortraits';
import {
  computePoseFrameState,
  type GalleryPoseId,
} from '../game/bossGalleryHelpers';
import {
  buildBossRigAppearance,
  createSettledRig,
  drawRigToCanvas,
} from '../rendering/canvas2dRigAdapter';
import {
  drawBespokeBossSprite,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';

interface BossGalleryPortraitProps {
  entry: BossCatalogEntry;
  className?: string;
  /** Subtle live breathing animation & higher resolution for enlarged inspection view */
  enlarged?: boolean;
  /** Renders the bespoke pixel sprite, procedural in-game rig, or commissioned oil painting */
  displayMode?: 'asset' | 'sprite' | 'painting';
  /** Active combat pose shown by the live in-game rig (defaults to 'idle') */
  pose?: GalleryPoseId;
  /** Optional back-view toggle when displayMode="sprite" */
  spriteBack?: boolean;
  /** Optional shiny-palette toggle when displayMode="sprite" */
  spriteShiny?: boolean;
  /** Exposes the rendered canvas or oil-painting image element for trading-card PNG export */
  onMediaRef?: (el: HTMLCanvasElement | HTMLImageElement | null) => void;
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexFromInt(num: number): string {
  return '#' + (num & 0xffffff).toString(16).padStart(6, '0');
}

function mixDark(hex: string, factor: number, alpha = 1): string {
  const clean = hex.replace('#', '');
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.length === 6
        ? clean
        : '334155';
  const n = Number.parseInt(normalized, 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type BackdropMotif =
  | 'cathedral'
  | 'mountain'
  | 'citadel'
  | 'cyber'
  | 'shrine'
  | 'ocean'
  | 'grid'
  | 'volcano'
  | 'sunburst'
  | 'aurora';

function pickMotif(entry: BossCatalogEntry, seed: number): BackdropMotif {
  const mode = entry.themedUniverseId;
  if (entry.kind === 'dark_souls') return 'cathedral';
  if (entry.kind === 'south_park') return 'mountain';
  if (mode === 'cyberpunk') return 'cyber';
  if (mode === 'matrix') return 'grid';
  if (mode === 'doom' || mode === 'hades' || mode === 'hazbin_hotel') return 'volcano';
  if (mode === 'jujutsu_kaisen' || mode === 'demon_slayer' || mode === 'bleach') return 'shrine';
  if (mode === 'one_piece') return 'ocean';
  if (mode === 'dragon_ball' || mode === 'jojo') return 'sunburst';
  if (mode === 'sega_genesis' || mode === 'nintendo' || mode === 'playstation' || mode === 'xbox') return 'citadel';
  if (mode === 'hollow_knight' || mode === 'arcane' || mode === 'chainsaw_man') return 'aurora';
  if (mode === 'homestar') return 'volcano';
  const list: BackdropMotif[] = ['cathedral', 'citadel', 'sunburst', 'aurora'];
  return list[seed % list.length];
}

function drawFrameBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  entry: BossCatalogEntry,
  seed: number,
  isPaperCutout: boolean,
): void {
  const primaryHex = hexFromInt(entry.primaryColor);
  const glowHex = entry.accentHex || hexFromInt(entry.glowColor);
  const motif = pickMotif(entry, seed);

  // Matte archival backdrop (warmer construction-paper sky for South Park, chiaroscuro for others)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isPaperCutout) {
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(0.58, '#2b3648');
    bgGrad.addColorStop(1, '#1f262e');
  } else {
    bgGrad.addColorStop(0, '#0a0a0f');
    bgGrad.addColorStop(0.52, mixDark(primaryHex, 0.24));
    bgGrad.addColorStop(1, '#08080c');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft overhead museum spotlight (skip intense glow on matte paper cutouts)
  const spot = ctx.createRadialGradient(w * 0.5, h * 0.24, 10, w * 0.5, h * 0.42, w * 0.85);
  spot.addColorStop(0, isPaperCutout ? 'rgba(241,245,249,0.14)' : mixDark(glowHex, 1, 0.18));
  spot.addColorStop(0.55, isPaperCutout ? 'rgba(148,163,184,0.05)' : mixDark(primaryHex, 0.35, 0.25));
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // Subtle universe architectural motif
  ctx.save();
  ctx.strokeStyle = glowHex;
  ctx.fillStyle = glowHex;
  if (motif === 'cathedral') {
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(55, h);
    ctx.lineTo(55, 165);
    ctx.quadraticCurveTo(150, 42, 245, 165);
    ctx.lineTo(245, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(150, 114, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(150, 80);
    ctx.lineTo(150, 148);
    ctx.moveTo(116, 114);
    ctx.lineTo(184, 114);
    ctx.stroke();
  } else if (motif === 'mountain') {
    // Crisp matte snowy peaks echoing South Park town backdrop
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = '#181e29';
    ctx.beginPath();
    ctx.moveTo(-10, 326);
    ctx.lineTo(82, 128);
    ctx.lineTo(175, 326);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(118, 336);
    ctx.lineTo(216, 114);
    ctx.lineTo(315, 336);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(82, 128);
    ctx.lineTo(56, 184);
    ctx.lineTo(82, 172);
    ctx.lineTo(106, 186);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(216, 114);
    ctx.lineTo(188, 174);
    ctx.lineTo(216, 162);
    ctx.lineTo(242, 176);
    ctx.closePath();
    ctx.fill();
    // Matte snowy ground plane
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#252e3a';
    ctx.fillRect(0, 316, w, h - 316);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 316, w, 2);
  } else if (motif === 'shrine') {
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.arc(150, 124, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(42, 102, 216, 12);
    ctx.fillRect(66, 128, 168, 8);
    ctx.fillRect(78, 114, 12, h);
    ctx.fillRect(210, 114, 12, h);
  } else if (motif === 'cyber') {
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(14, 118, 38, h);
    ctx.fillRect(60, 74, 42, h);
    ctx.fillRect(198, 66, 44, h);
    ctx.fillRect(248, 132, 38, h);
    ctx.globalAlpha = 0.13;
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i += 1) {
      const yy = 248 + i * 30;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    }
  } else if (motif === 'grid') {
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 60; y < h; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (motif === 'volcano') {
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#0d0808';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(86, 182);
    ctx.lineTo(150, 240);
    ctx.lineTo(222, 168);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = glowHex;
    ctx.beginPath();
    ctx.moveTo(120, h);
    ctx.quadraticCurveTo(150, 286, 180, h);
    ctx.fill();
  } else if (motif === 'ocean') {
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.arc(150, 146, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.84;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(0, 294);
    ctx.quadraticCurveTo(75, 278, 150, 294);
    ctx.quadraticCurveTo(225, 310, w, 294);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 12; i += 1) {
      const ang = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(150, 152);
      ctx.lineTo(150 + Math.cos(ang) * 200, 152 + Math.sin(ang) * 200);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(150, 152, 74, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Floor horizon & pedestal ground shadow under boss feet
  if (!isPaperCutout) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, 322, w, h - 322);
    ctx.fillStyle = mixDark(glowHex, 1, 0.2);
    ctx.fillRect(28, 322, w - 56, 1.5);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, 330, 62, 11, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFrameChrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  entry: BossCatalogEntry,
  isPaperCutout: boolean,
): void {
  const glowHex = entry.accentHex || hexFromInt(entry.glowColor);
  // Subtle dark museum vignette around corners
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.34, w * 0.5, h * 0.5, h * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, isPaperCutout ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Inner archival pinstripe border
  ctx.strokeStyle = isPaperCutout ? 'rgba(203,213,225,0.22)' : mixDark(glowHex, 1, 0.22);
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 8.5, w - 17, h - 17);
}

/**
 * Displays the actual in-game boss asset rendered via `src/game/rig.ts` inside
 * a framed museum plate (`3:4` aspect). Optionally switches to the commissioned
 * oil painting when `displayMode="painting"` is selected in the detail view.
 */
export function BossGalleryPortrait({
  entry,
  className = '',
  enlarged = false,
  displayMode = 'asset',
  pose = 'idle',
  spriteBack = false,
  spriteShiny = false,
  onMediaRef,
}: BossGalleryPortraitProps) {
  const painting = getBossPortraitPainting(entry.id);
  const [imgFailed, setImgFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const poseRef = useRef<GalleryPoseId>(pose);
  const poseElapsedRef = useRef(0);

  useEffect(() => {
    if (poseRef.current !== pose) {
      poseRef.current = pose;
      poseElapsedRef.current = 0;
    }
  }, [pose]);

  const seed = useMemo(() => hashSeed(entry.id + ':' + entry.name), [entry.id, entry.name]);
  const showPainting = displayMode === 'painting' && Boolean(painting) && !imgFailed;
  const showSprite = displayMode === 'sprite' && hasBespokeBossSprite(entry.id);

  useEffect(() => {
    if (!onMediaRef) return;
    onMediaRef(showPainting ? imgRef.current : canvasRef.current);
    return () => onMediaRef(null);
  }, [onMediaRef, showPainting, entry.id]);

  useEffect(() => {
    if (showPainting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 300;
    const H = 400;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pixelScale = enlarged ? Math.max(1.5, dpr) : Math.max(1, Math.min(1.5, dpr));
    const targetW = Math.round(W * pixelScale);
    const targetH = Math.round(H * pixelScale);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    const isPaperCutout = Boolean(entry.southParkSpec);
    const rigScale = enlarged ? 2.48 : 2.32;
    const appearance = buildBossRigAppearance(entry, rigScale, false);
    const feetX = W * 0.5;
    const feetY = 328;
    const startPhase = (seed % 1000) / 160;
    const rig = createSettledRig(feetX, feetY, 1, appearance, 'idle', startPhase);

    const renderFrame = (timeSec: number, poseTimeSec: number, dt: number) => {
      const frame = computePoseFrameState(poseRef.current, poseTimeSec);
      const glowBase = isPaperCutout ? 0 : Math.max(0.08, Math.min(0.82, 0.34 + frame.glowBoost));
      ctx.save();
      ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawFrameBackdrop(ctx, W, H, entry, seed, isPaperCutout);
      if (showSprite) {
        drawBespokeBossSprite(ctx, {
          bossId: entry.id,
          x: feetX,
          y: 316,
          facing: 1,
          scale: 1,
          rawSpriteScale: enlarged ? 3.55 : 3.25,
          time: timeSec,
          isBack: spriteBack,
          shiny: spriteShiny,
          isPaperCutout,
          staticPose: true,
        });
      } else {
        drawRigToCanvas(ctx, {
          rig,
          x: feetX,
          y: feetY,
          facing: 1,
          action: frame.action,
          actionProgress: frame.actionProgress,
          runPhase: frame.runPhase,
          vy: 0,
          time: timeSec,
          dt,
          appearance,
          isWindup: frame.isWindup,
          glowAlpha: glowBase,
          preferRig: true,
        });
      }
      drawFrameChrome(ctx, W, H, entry, isPaperCutout);
      ctx.restore();
    };

    // Draw initial crisp frame immediately
    renderFrame(startPhase, poseElapsedRef.current, 0.016);

    // Only animate the single enlarged detail exhibit to keep gallery wall at 60fps
    if (!enlarged) return;

    let raf = 0;
    let lastMs = performance.now();
    let elapsed = startPhase;
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;
      poseElapsedRef.current += dt;
      renderFrame(elapsed, poseElapsedRef.current, dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [entry, seed, enlarged, showPainting, showSprite, spriteBack, spriteShiny]);

  if (showPainting && painting) {
    return (
      <div className={`relative aspect-[3/4] w-full overflow-hidden bg-stone-950 ${className}`}>
        <img
          ref={imgRef}
          src={painting.src}
          alt={`Commissioned museum oil portrait of ${entry.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          crossOrigin="anonymous"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-amber-100/10"
        />
      </div>
    );
  }

  return (
    <div className={`relative aspect-[3/4] w-full overflow-hidden bg-stone-950 ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`In-game boss asset of ${entry.name}`}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}

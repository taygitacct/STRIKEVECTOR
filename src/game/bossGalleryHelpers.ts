import type { FighterAction } from './types.ts';

export type GalleryPoseId = 'idle' | 'attack' | 'windup' | 'powerup' | 'staggered';

export type GalleryRepresentationId = 'asset' | 'sprite' | 'painting' | '3d';

export interface GalleryPoseDef {
  id: GalleryPoseId;
  label: string;
  action: FighterAction;
  isWindup: boolean;
  cycleDuration: number;
  description: string;
}

export const GALLERY_POSES: readonly GalleryPoseDef[] = [
  {
    id: 'idle',
    label: 'Idle',
    action: 'idle',
    isWindup: false,
    cycleDuration: 2.4,
    description: 'Neutral breathing combat stance',
  },
  {
    id: 'attack',
    label: 'Attack',
    action: 'light1',
    isWindup: false,
    cycleDuration: 1.35,
    description: 'Cycling combo strikes (light, follow-up, heavy)',
  },
  {
    id: 'windup',
    label: 'Windup',
    action: 'windup',
    isWindup: true,
    cycleDuration: 1.1,
    description: 'Telegraphed attack anticipation frame',
  },
  {
    id: 'powerup',
    label: 'Powerup',
    action: 'powerup',
    isWindup: false,
    cycleDuration: 1.4,
    description: 'Enraged surge and charging stance',
  },
  {
    id: 'staggered',
    label: 'Staggered',
    action: 'staggered',
    isWindup: false,
    cycleDuration: 1.5,
    description: 'Poise-broken recoil and recovery pose',
  },
] as const;

export const GALLERY_POSE_BY_ID: Record<GalleryPoseId, GalleryPoseDef> = {
  idle: GALLERY_POSES[0],
  attack: GALLERY_POSES[1],
  windup: GALLERY_POSES[2],
  powerup: GALLERY_POSES[3],
  staggered: GALLERY_POSES[4],
};

export interface GalleryPoseFrameState {
  action: FighterAction;
  actionProgress: number;
  isWindup: boolean;
  runPhase: number;
  glowBoost: number;
}

const ATTACK_SEQUENCE: readonly FighterAction[] = ['light1', 'light2', 'heavy'];

/**
 * Pure pose frame driver shared by BossGalleryPortrait so live animation
 * and static snapshots remain deterministic and smooth across all 5 poses.
 */
export function computePoseFrameState(
  poseId: GalleryPoseId,
  elapsedSec: number,
): GalleryPoseFrameState {
  const safeTime = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const pose = GALLERY_POSE_BY_ID[poseId] ?? GALLERY_POSES[0];
  const cycle = pose.cycleDuration;
  const localT = safeTime % cycle;
  const norm = localT / cycle;

  if (poseId === 'attack') {
    const stepIndex = Math.floor(safeTime / cycle) % ATTACK_SEQUENCE.length;
    const action = ATTACK_SEQUENCE[stepIndex];
    // Crisp hold-and-follow-through curve so strike silhouettes read clearly
    const progress = norm < 0.72 ? norm / 0.72 : 1;
    return {
      action,
      actionProgress: Math.min(1, Math.max(0, progress)),
      isWindup: false,
      runPhase: safeTime * 2.2,
      glowBoost: 0.14,
    };
  }

  if (poseId === 'windup') {
    return {
      action: 'windup',
      actionProgress: 0.35 + Math.sin(norm * Math.PI * 2) * 0.15,
      isWindup: true,
      runPhase: 0,
      glowBoost: 0.22,
    };
  }

  if (poseId === 'powerup') {
    return {
      action: 'powerup',
      actionProgress: 0.5 + Math.sin(norm * Math.PI * 2) * 0.22,
      isWindup: false,
      runPhase: 0,
      glowBoost: 0.36 + Math.sin(norm * Math.PI * 2) * 0.1,
    };
  }

  if (poseId === 'staggered') {
    return {
      action: 'staggered',
      actionProgress: 0.45 + Math.sin(norm * Math.PI * 2) * 0.18,
      isWindup: false,
      runPhase: 0,
      glowBoost: -0.08,
    };
  }

  return {
    action: 'idle',
    actionProgress: 0.5,
    isWindup: false,
    runPhase: 0,
    glowBoost: 0,
  };
}

/** Maps a Boss Gallery rig pose onto the matching Finale 3D animation clip. */
export function mapGalleryPoseTo3DClip(
  poseId: GalleryPoseId,
): 'idle' | 'windup' | 'attack' | 'slam' | 'stagger' {
  switch (poseId) {
    case 'attack':
      return 'attack';
    case 'windup':
      return 'windup';
    case 'powerup':
      return 'slam';
    case 'staggered':
      return 'stagger';
    case 'idle':
    default:
      return 'idle';
  }
}

export interface GalleryComparePair {
  id: string;
  label: string;
  left: GalleryRepresentationId;
  right: GalleryRepresentationId;
}

export function getGalleryRepLabel(rep: GalleryRepresentationId): string {
  switch (rep) {
    case 'sprite':
      return 'Bespoke Sprite';
    case 'painting':
      return 'Oil Painting';
    case '3d':
      return '3D / .GLB';
    case 'asset':
    default:
      return 'In-Game Rig';
  }
}

/** Returns valid side-by-side comparison pairs for a boss exhibit. */
export function getGalleryComparePairs(
  hasPainting: boolean,
  has3D: boolean,
  hasSprite = false,
): GalleryComparePair[] {
  const pairs: GalleryComparePair[] = [];
  if (hasSprite) {
    pairs.push({
      id: 'sprite-asset',
      label: 'Sprite vs Rig',
      left: 'sprite',
      right: 'asset',
    });
  }
  if (hasSprite && hasPainting) {
    pairs.push({
      id: 'sprite-painting',
      label: 'Sprite vs Oil',
      left: 'sprite',
      right: 'painting',
    });
  }
  if (hasSprite && has3D) {
    pairs.push({
      id: 'sprite-3d',
      label: 'Sprite vs 3D',
      left: 'sprite',
      right: '3d',
    });
  }
  if (hasPainting) {
    pairs.push({
      id: 'asset-painting',
      label: 'Rig vs Oil',
      left: 'asset',
      right: 'painting',
    });
  }
  if (has3D) {
    pairs.push({
      id: 'asset-3d',
      label: 'Rig vs 3D',
      left: 'asset',
      right: '3d',
    });
  }
  if (hasPainting && has3D) {
    pairs.push({
      id: 'painting-3d',
      label: 'Oil vs 3D',
      left: 'painting',
      right: '3d',
    });
  }
  return pairs;
}

export const BOSS_PAGE_SIZE = 8;

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
  /** 1-based index of the first item on the current page (0 when empty). */
  startIndex: number;
  /** 1-based index of the last item on the current page (0 when empty). */
  endIndex: number;
}

/** Slices a list into bounded pages (default 8 items per page) with safe clamping. */
export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize = BOSS_PAGE_SIZE,
): PaginatedResult<T> {
  const safePageSize = Math.max(
    1,
    Math.floor(Number.isFinite(pageSize) ? pageSize : BOSS_PAGE_SIZE),
  );
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safeRequested = Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1;
  const page = Math.min(totalPages, Math.max(1, safeRequested));
  const offset = (page - 1) * safePageSize;
  const sliced = items.slice(offset, offset + safePageSize);
  return {
    items: sliced,
    page,
    totalPages,
    totalItems,
    startIndex: totalItems === 0 ? 0 : offset + 1,
    endIndex: totalItems === 0 ? 0 : offset + sliced.length,
  };
}

/** Returns compact clickable page numbers with ellipses when totalPages > 7. */
export function buildPaginationTokens(
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis'> {
  const safeTotal = Math.max(1, Math.floor(Number.isFinite(totalPages) ? totalPages : 1));
  const safeCurrent = Math.min(
    safeTotal,
    Math.max(1, Math.floor(Number.isFinite(currentPage) ? currentPage : 1)),
  );
  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }
  const tokens: Array<number | 'ellipsis'> = [1];
  const windowStart = Math.max(2, safeCurrent - 1);
  const windowEnd = Math.min(safeTotal - 1, safeCurrent + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis');
  } else {
    for (let p = 2; p < windowStart; p += 1) tokens.push(p);
  }

  for (let p = windowStart; p <= windowEnd; p += 1) {
    tokens.push(p);
  }

  if (windowEnd < safeTotal - 1) {
    tokens.push('ellipsis');
  } else {
    for (let p = windowEnd + 1; p < safeTotal; p += 1) tokens.push(p);
  }

  tokens.push(safeTotal);
  return tokens;
}

/** Produces a filesystem-safe download name for exported Boss Gallery cards. */
export function sanitizeExportFilename(rawName: string): string {
  const cleaned = rawName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `strikevector-card-${cleaned || 'boss'}.png`;
}

/** Greedy word-wrapper for Canvas 2D quote boxes on exported trading cards. */
export function wrapCardLines(
  text: string,
  maxCharsPerLine: number,
  maxLines = 3,
): string[] {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized || maxCharsPerLine <= 0 || maxLines <= 0) return [];
  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = [word, ...words.slice(i + 1)].join(' ');
        lines.push(
          rest.length > maxCharsPerLine
            ? `${rest.slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd()}…`
            : rest,
        );
        return lines;
      }
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export interface TradingCardExportInput {
  name: string;
  subtitle: string;
  accessionNumber: string;
  sourceLabel: string;
  mediumLabel: string;
  accentHex: string;
  isPaperCutout: boolean;
  killsLabel: string;
  themeTitle?: string | null;
  quote?: string | null;
  poseLabel?: string | null;
  /** Optional canvas element (live rig portrait) or image element (oil painting). */
  artworkSource?: HTMLCanvasElement | HTMLImageElement | null;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignTop = false,
): void {
  const sw =
    source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const sh =
    source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  if (!sw || !sh) return;

  const srcAspect = sw / sh;
  const dstAspect = dw / dh;
  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (srcAspect > dstAspect) {
    cropW = sh * dstAspect;
    sx = (sw - cropW) * 0.5;
  } else if (srcAspect < dstAspect) {
    cropH = sw / dstAspect;
    sy = alignTop ? 0 : (sh - cropH) * 0.5;
  }
  ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

/**
 * Renders a crisp 750×1050 museum trading card snapshot to PNG and triggers
 * a browser download. Keeps South Park cards strictly matte construction paper.
 */
export function exportBossTradingCardPng(input: TradingCardExportInput): boolean {
  if (typeof document === 'undefined') return false;

  const W = 750;
  const H = 1050;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const accent = input.isPaperCutout ? '#cbd5e1' : input.accentHex || '#f5d08a';

  // Outer card background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (input.isPaperCutout) {
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(0.5, '#18202c');
    bg.addColorStop(1, '#111827');
  } else {
    bg.addColorStop(0, '#181512');
    bg.addColorStop(0.45, '#0e0e13');
    bg.addColorStop(1, '#09090d');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle brass / paper border frame
  ctx.strokeStyle = input.isPaperCutout ? '#94a3b8' : accent;
  ctx.globalAlpha = input.isPaperCutout ? 0.55 : 0.65;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.globalAlpha = 1;

  // Top Header: Accession & Source
  ctx.fillStyle = input.isPaperCutout ? '#cbd5e1' : '#f3d8a0';
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(input.accessionNumber, 48, 46);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8a29e';
  ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(input.sourceLabel.toUpperCase(), W - 48, 48);

  // Boss Title & Subtitle
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fafaf9';
  ctx.font = '800 46px "Barlow Condensed", "Plus Jakarta Sans", system-ui, sans-serif';
  const maxTitleW = W - 96;
  ctx.fillText(input.name, 48, 76, maxTitleW);

  ctx.fillStyle = '#a8a29e';
  ctx.font = '500 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(input.subtitle, 48, 128, maxTitleW);

  // Artwork Window (3:4-ish framed plate)
  const artX = 48;
  const artY = 166;
  const artW = W - 96;
  const artH = 590;

  ctx.fillStyle = '#050507';
  ctx.fillRect(artX - 6, artY - 6, artW + 12, artH + 12);
  ctx.strokeStyle = input.isPaperCutout ? '#64748b' : 'rgba(245, 208, 138, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(artX - 6, artY - 6, artW + 12, artH + 12);

  if (input.artworkSource) {
    try {
      drawCoverImage(
        ctx,
        input.artworkSource,
        artX,
        artY,
        artW,
        artH,
        input.artworkSource instanceof HTMLImageElement,
      );
    } catch {
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(artX, artY, artW, artH);
    }
  } else {
    ctx.fillStyle = '#141418';
    ctx.fillRect(artX, artY, artW, artH);
    ctx.fillStyle = '#57534e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "Barlow Condensed", system-ui, sans-serif';
    ctx.fillText(input.name.toUpperCase(), artX + artW / 2, artY + artH / 2);
    ctx.textBaseline = 'top';
  }

  // Medium / Pose ribbon pinned neatly bottom-right of the artwork frame
  const badgeText = input.poseLabel
    ? `${input.mediumLabel} · ${input.poseLabel.toUpperCase()}`
    : input.mediumLabel.toUpperCase();
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  const badgeW = Math.min(artW - 24, ctx.measureText(badgeText).width + 24);
  ctx.fillStyle = 'rgba(10, 10, 14, 0.84)';
  ctx.fillRect(artX + artW - badgeW - 12, artY + artH - 36, badgeW, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(artX + artW - badgeW - 12, artY + artH - 36, badgeW, 24);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = input.isPaperCutout ? '#e2e8f0' : '#f3d8a0';
  ctx.fillText(badgeText, artX + artW - 24, artY + artH - 24);
  ctx.textBaseline = 'top';

  // Quote Plaque
  const quoteBoxY = 776;
  ctx.fillStyle = 'rgba(24, 24, 27, 0.72)';
  ctx.fillRect(48, quoteBoxY, W - 96, 108);
  ctx.fillStyle = input.isPaperCutout ? '#94a3b8' : accent;
  ctx.fillRect(48, quoteBoxY, 4, 108);

  const rawQuote = input.quote?.trim();
  const quoteLines = rawQuote
    ? wrapCardLines(`“${rawQuote}”`, 52, 3)
    : ['Exhibited in the STRIKEVECTOR Boss Vault archive.'];
  ctx.textAlign = 'left';
  ctx.fillStyle = rawQuote ? '#f5f5f4' : '#a8a29e';
  ctx.font = 'italic 21px "Plus Jakarta Sans", system-ui, sans-serif';
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, 68, quoteBoxY + 18 + idx * 28, W - 134);
  });

  // Bottom Stats Ledger
  const statsY = 906;
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, statsY);
  ctx.lineTo(W - 48, statsY);
  ctx.stroke();

  const cells: Array<{ label: string; value: string }> = [
    { label: 'DEFEATS RECORDED', value: input.killsLabel },
    { label: 'THEME SCORE', value: input.themeTitle || 'Boss Theme OST' },
    { label: 'COLLECTION', value: input.sourceLabel },
  ];
  const colW = (W - 96) / 3;
  cells.forEach((cell, idx) => {
    const cx = 48 + idx * colW;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#78716c';
    ctx.font = '700 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(cell.label, cx, statsY + 16);
    ctx.fillStyle = '#fafaf9';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(cell.value, cx, statsY + 36, colW - 18);
  });

  // Footer Watermark
  ctx.textAlign = 'center';
  ctx.fillStyle = '#57534e';
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('STRIKEVECTOR  ·  BOSS VAULT ARCHIVE', W * 0.5, H - 52);

  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = sanitizeExportFilename(input.name);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

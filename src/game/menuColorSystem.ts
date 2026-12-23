/**
 * Canonical color-coding tokens for the Switch-inspired home dock and modal headers,
 * plus pure HSL harmony helpers driving smooth dual-tone Quick Launch color shifts.
 */

export type DockDestinationId =
  | 'modes'
  | 'gallery'
  | 'music'
  | 'daily'
  | 'records'
  | 'bongo'
  | 'controls'
  | 'settings';

export interface DockAccentSpec {
  id: DockDestinationId;
  hex: string;
  secondaryHex: string;
  /** Resting & hover classes for circular Dock buttons (dark theme). */
  dockRingClass: string;
  dockIconClass: string;
  dockLabelHoverClass: string;
  /** Header icon badge & subtle atmospheric wash classes for the matching modal. */
  modalBadgeClass: string;
  modalHeaderStyle: { backgroundImage: string };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [56, 189, 248];
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 1);
  const ll = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c * 0.5;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Derives an analogous secondary glow hue rotated +46° from the primary mode accent
 * so every Quick Launch card produces a rich two-tone atmospheric wash.
 */
export function deriveSecondaryAccent(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToHex(h + 46, clamp(s * 0.92, 0.45, 0.92), clamp(l * 0.96, 0.46, 0.68));
}

/**
 * Computes a very deep tinted charcoal base surface from the focused mode's hue
 * so the full home screen shifts atmosphere harmoniously without hurting legibility.
 */
export function deriveAmbientBaseColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const [h, s] = rgbToHsl(r, g, b);
  return hslToHex(h, clamp(s * 0.34, 0.14, 0.3), 0.068);
}

/**
 * Produces the Switch-glass dual-tone CSS custom properties (`--sv-hero-*`)
 * for an in-game mode overlay, collapsing strictly to flat matte `#171f2b`
 * when South Park matte mode is active.
 */
export function getModeGlassVars(
  accentHex: string,
  options?: { secondaryHex?: string; baseHex?: string; isMatte?: boolean },
): Record<string, string> {
  if (options?.isMatte) {
    return {
      '--sv-hero-accent': '#e2e8f0',
      '--sv-hero-accent-2': '#94a3b8',
      '--sv-hero-base': '#171f2b',
    };
  }
  return {
    '--sv-hero-accent': accentHex,
    '--sv-hero-accent-2': options?.secondaryHex ?? deriveSecondaryAccent(accentHex),
    '--sv-hero-base': options?.baseHex ?? deriveAmbientBaseColor(accentHex),
  };
}

/**
 * Combines Switch-glass CSS custom properties with matching hairline border
 * and soft ambient elevation shadow (suppressed cleanly in matte mode).
 */
export function buildModeGlassPanelStyle(
  accentHex: string,
  options?: { secondaryHex?: string; baseHex?: string; isMatte?: boolean; borderAlpha?: string },
): Record<string, string> {
  if (options?.isMatte) {
    return {
      ...getModeGlassVars(accentHex, { isMatte: true }),
      backgroundColor: '#171f2b',
      borderColor: '#0f172a',
      boxShadow: '4px 4px 0 rgba(15, 23, 42, 0.5)',
    };
  }
  const alpha = options?.borderAlpha ?? '58';
  return {
    ...getModeGlassVars(accentHex, options),
    borderColor: `${accentHex}${alpha}`,
    boxShadow: `0 26px 64px -20px rgba(0, 0, 0, 0.92), 0 0 42px -22px ${accentHex}66`,
  };
}

function makeHeaderWash(hex: string): { backgroundImage: string } {
  return {
    backgroundImage: `linear-gradient(96deg, ${hex}20 0%, ${hex}0a 28%, rgba(13, 16, 23, 0) 64%)`,
  };
}

export const DOCK_ACCENTS: Record<DockDestinationId, DockAccentSpec> = {
  modes: {
    id: 'modes',
    hex: '#38bdf8',
    secondaryHex: '#6366f1',
    dockRingClass:
      'border-sky-400/40 bg-sky-950/55 shadow-[0_0_16px_-6px_rgba(56,189,248,0.45)] group-hover:border-sky-300/90 group-hover:bg-sky-900/65 group-hover:shadow-[0_0_24px_-4px_rgba(56,189,248,0.7)]',
    dockIconClass: 'text-sky-300 group-hover:text-sky-200',
    dockLabelHoverClass: 'group-hover:text-sky-200',
    modalBadgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-300',
    modalHeaderStyle: makeHeaderWash('#38bdf8'),
  },
  gallery: {
    id: 'gallery',
    hex: '#fbbf24',
    secondaryHex: '#f59e0b',
    dockRingClass:
      'border-amber-400/40 bg-amber-950/50 shadow-[0_0_16px_-6px_rgba(251,191,36,0.45)] group-hover:border-amber-300/90 group-hover:bg-amber-900/60 group-hover:shadow-[0_0_24px_-4px_rgba(251,191,36,0.7)]',
    dockIconClass: 'text-amber-300 group-hover:text-amber-200',
    dockLabelHoverClass: 'group-hover:text-amber-200',
    modalBadgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
    modalHeaderStyle: makeHeaderWash('#fbbf24'),
  },
  music: {
    id: 'music',
    hex: '#c084fc',
    secondaryHex: '#f472b6',
    dockRingClass:
      'border-purple-400/40 bg-purple-950/55 shadow-[0_0_16px_-6px_rgba(192,132,252,0.48)] group-hover:border-purple-300/90 group-hover:bg-purple-900/65 group-hover:shadow-[0_0_24px_-4px_rgba(192,132,252,0.72)]',
    dockIconClass: 'text-purple-300 group-hover:text-purple-200',
    dockLabelHoverClass: 'group-hover:text-purple-200',
    modalBadgeClass: 'border-purple-400/45 bg-purple-500/15 text-purple-300',
    modalHeaderStyle: makeHeaderWash('#c084fc'),
  },
  daily: {
    id: 'daily',
    hex: '#34d399',
    secondaryHex: '#22d3ee',
    dockRingClass:
      'border-emerald-400/40 bg-emerald-950/50 shadow-[0_0_16px_-6px_rgba(52,211,153,0.45)] group-hover:border-emerald-300/90 group-hover:bg-emerald-900/60 group-hover:shadow-[0_0_24px_-4px_rgba(52,211,153,0.7)]',
    dockIconClass: 'text-emerald-300 group-hover:text-emerald-200',
    dockLabelHoverClass: 'group-hover:text-emerald-200',
    modalBadgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
    modalHeaderStyle: makeHeaderWash('#34d399'),
  },
  records: {
    id: 'records',
    hex: '#fb923c',
    secondaryHex: '#fbbf24',
    dockRingClass:
      'border-orange-400/40 bg-orange-950/50 shadow-[0_0_16px_-6px_rgba(251,146,60,0.45)] group-hover:border-orange-300/90 group-hover:bg-orange-900/60 group-hover:shadow-[0_0_24px_-4px_rgba(251,146,60,0.7)]',
    dockIconClass: 'text-orange-300 group-hover:text-orange-200',
    dockLabelHoverClass: 'group-hover:text-orange-200',
    modalBadgeClass: 'border-orange-400/45 bg-orange-500/15 text-orange-300',
    modalHeaderStyle: makeHeaderWash('#fb923c'),
  },
  bongo: {
    id: 'bongo',
    hex: '#f472b6',
    secondaryHex: '#e879f9',
    dockRingClass:
      'border-pink-400/40 bg-pink-950/50 shadow-[0_0_16px_-6px_rgba(244,114,182,0.45)] group-hover:border-pink-300/90 group-hover:bg-pink-900/60 group-hover:shadow-[0_0_24px_-4px_rgba(244,114,182,0.7)]',
    dockIconClass: 'text-pink-300 group-hover:text-pink-200',
    dockLabelHoverClass: 'group-hover:text-pink-200',
    modalBadgeClass: 'border-pink-400/45 bg-pink-500/15 text-pink-300',
    modalHeaderStyle: makeHeaderWash('#f472b6'),
  },
  controls: {
    id: 'controls',
    hex: '#22d3ee',
    secondaryHex: '#38bdf8',
    dockRingClass:
      'border-cyan-400/40 bg-cyan-950/50 shadow-[0_0_16px_-6px_rgba(34,211,238,0.45)] group-hover:border-cyan-300/90 group-hover:bg-cyan-900/60 group-hover:shadow-[0_0_24px_-4px_rgba(34,211,238,0.7)]',
    dockIconClass: 'text-cyan-300 group-hover:text-cyan-200',
    dockLabelHoverClass: 'group-hover:text-cyan-200',
    modalBadgeClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300',
    modalHeaderStyle: makeHeaderWash('#22d3ee'),
  },
  settings: {
    id: 'settings',
    hex: '#818cf8',
    secondaryHex: '#a78bfa',
    dockRingClass:
      'border-indigo-400/40 bg-indigo-950/55 shadow-[0_0_16px_-6px_rgba(129,140,248,0.48)] group-hover:border-indigo-300/90 group-hover:bg-indigo-900/65 group-hover:shadow-[0_0_24px_-4px_rgba(129,140,248,0.72)]',
    dockIconClass: 'text-indigo-300 group-hover:text-indigo-200',
    dockLabelHoverClass: 'group-hover:text-indigo-200',
    modalBadgeClass: 'border-indigo-400/45 bg-indigo-500/15 text-indigo-300',
    modalHeaderStyle: makeHeaderWash('#818cf8'),
  },
};

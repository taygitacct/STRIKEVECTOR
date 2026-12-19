import type { StagePalette } from './types';

export interface SouthParkDlcStageDef {
  id: string;
  title: string;
  hasSnow: boolean;
  palette: StagePalette;
}

/**
 * Canadian DLC / Imaginationland mini-campaign stages appended to
 * SOUTH_PARK_STAGE_THEMES. Strictly matte construction-paper palettes.
 */
export const SOUTH_PARK_CANADIAN_DLC_THEMES: SouthParkDlcStageDef[] = [
  {
    id: 'canada_border',
    title: 'Canadian Border Gate (Snow)',
    hasSnow: true,
    palette: {
      name: 'Canadian Border',
      bgTop: 0x1e3a5f,
      bgBottom: 0xbfdbfe,
      gridColor: 0x93c5fd,
      pillarColor: 0xb91c1c,
      floorColor: 0xf8fafc,
      platformFill: 0xdc2626,
      platformStroke: 0x111827,
      accent: 0xef4444,
      hazardColor: 0xdc2626,
    },
  },
  {
    id: 'scotts_igloo',
    title: "Scott's Igloo Fortress (Blizzard)",
    hasSnow: true,
    palette: {
      name: 'Igloo Fortress',
      bgTop: 0x334155,
      bgBottom: 0xcbd5e1,
      gridColor: 0x94a3b8,
      pillarColor: 0x475569,
      floorColor: 0xe2e8f0,
      platformFill: 0x991b1b,
      platformStroke: 0x111827,
      accent: 0xf8fafc,
      hazardColor: 0xef4444,
    },
  },
  {
    id: 'imagination_citadel',
    title: 'Imaginationland Citadel (Snow)',
    hasSnow: true,
    palette: {
      name: 'Imagination Citadel',
      bgTop: 0x4c1d95,
      bgBottom: 0xfbcfe8,
      gridColor: 0xc084fc,
      pillarColor: 0xd97706,
      floorColor: 0xfef3c7,
      platformFill: 0x7e22ce,
      platformStroke: 0x111827,
      accent: 0xfacc15,
      hazardColor: 0xe11d48,
    },
  },
];

export const SOUTH_PARK_COMIC_BUBBLES: string[] = [
  'POW! WHACK!',
  'RESPECT MY AUTHORITAH!',
  'BLAME CANADA!',
  'KICK THE BABY!',
  'OH MY GOD!',
  'SCREW YOU GUYS!',
  "M'KAY!",
  'TREE FIDDY!',
  'NOT COOL!',
  "I'M NOT YOUR BUDDY, GUY!",
  'TIMMY!!',
  'OH HAMBURGERS!',
];

export function pickSouthParkComicBubble(
  rngValue: number,
  lastBubble?: string,
  isBoss = false,
): string {
  const pool = isBoss
    ? ['OH MY GOD!', 'RESPECT MY AUTHORITAH!', 'BLAME CANADA!', "I'M NOT YOUR BUDDY, GUY!", 'POW! WHACK!']
    : SOUTH_PARK_COMIC_BUBBLES;
  const filtered = lastBubble ? pool.filter((line) => line !== lastBubble) : pool;
  const active = filtered.length > 0 ? filtered : pool;
  const safeRng = Math.max(0, Math.min(0.9999, rngValue));
  return active[Math.floor(safeRng * active.length)];
}

/**
 * Deterministic cardboard-flap horizontal wobble offset when a South Park
 * paper cutout is struck (zero glow, crisp puppet recoil).
 */
export function computeCardboardFlapOffset(
  hitstunTimer: number,
  flashWhiteTimer: number,
  timeSec: number,
): number {
  const strength = Math.max(hitstunTimer * 1.4, flashWhiteTimer * 4.5);
  if (strength <= 0.01) return 0;
  const clamped = Math.min(1, strength);
  return Math.sin(timeSec * 52) * clamped * 5.5;
}

export type PaperCutoutKind = 'pine' | 'sign' | 'bench' | 'maple_flag';

export interface PaperCutoutProp {
  x: number;
  kind: PaperCutoutKind;
  w: number;
  h: number;
  color: number;
}

/**
 * Generates strictly flat matte scissors-cut cardboard props along the stage
 * background for South Park Mode (zero glow, dashed cut tab look).
 */
export function buildPaperCutoutProps(
  stageWidth: number,
  isCanadaTheme: boolean,
): PaperCutoutProp[] {
  const count = Math.max(4, Math.min(9, Math.floor(stageWidth / 220)));
  const props: PaperCutoutProp[] = [];
  const kinds: PaperCutoutKind[] = isCanadaTheme
    ? ['pine', 'maple_flag', 'sign', 'pine']
    : ['pine', 'bench', 'sign', 'pine'];
  for (let i = 0; i < count; i++) {
    const kind = kinds[i % kinds.length];
    const x = Math.round(140 + (i / Math.max(1, count - 1)) * Math.max(400, stageWidth - 280));
    const color =
      kind === 'pine'
        ? 0x166534
        : kind === 'maple_flag'
          ? 0xdc2626
          : kind === 'sign'
            ? 0xd97706
            : 0x78350f;
    const w = kind === 'bench' ? 56 : kind === 'pine' ? 42 : 34;
    const h = kind === 'pine' ? 76 : kind === 'maple_flag' ? 68 : kind === 'sign' ? 52 : 26;
    props.push({ x, kind, w, h, color });
  }
  return props;
}

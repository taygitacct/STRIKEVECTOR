import type {
  MegaSonicStageDef,
  PlatformSegment,
  StageLayout,
} from './sideScrollLogic';

export type StageArtVariant =
  | 'south_park'
  | 'green_hill'
  | 'chemical_plant'
  | 'kingdom_wilds'
  | 'kingdom_city'
  | 'cyber_neon'
  | 'gothic_cathedral'
  | 'cosmic_wasteland'
  | 'snow_village'
  | 'tournament_arena'
  | 'metro_town'
  | 'emerald_wilds';

export type StageWeatherKind =
  | 'none'
  | 'snow'
  | 'embers'
  | 'petals'
  | 'rain'
  | 'digital'
  | 'fireflies'
  | 'stars'
  | 'steam';

export interface StageArtTheme {
  variant: StageArtVariant;
  displayLabel: string;
  mattePaper: boolean;
  enableGlow: boolean;
  hasStars: boolean;
  hasAurora: boolean;
  hasClouds: boolean;
  hasGodRays: boolean;
  weatherKind: StageWeatherKind;
  weatherDensity: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  farRidge: string;
  midRidge: string;
  foliageDark: string;
  foliageMid: string;
  foliageLit: string;
  wallPrimary: string;
  wallSecondary: string;
  roofA: string;
  roofB: string;
  roofTrim: string;
  windowLit: string;
  groundCap: string;
  groundCapLit: string;
  groundBody: string;
  groundBodyAlt: string;
  groundTrim: string;
  platTop: string;
  platBody: string;
  platShade: string;
  accent: string;
  secondary: string;
  outline: string;
  fogTint: string;
}

export type StagePropKind =
  | 'house'
  | 'stall'
  | 'windmill'
  | 'tower'
  | 'lamp'
  | 'lantern_post'
  | 'deciduous_tree'
  | 'pine_tree'
  | 'palm_tree'
  | 'mushroom_giant'
  | 'totem'
  | 'ruin_pillar'
  | 'arch_monument'
  | 'brazier'
  | 'fence_run'
  | 'signpost'
  | 'shrub'
  | 'flowers'
  | 'hydrant'
  | 'bench'
  | 'snowman'
  | 'bus_stop'
  | 'school_bus'
  | 'banner'
  | 'power_pole'
  | 'rock'
  | 'waterfall'
  | 'shrine'
  | 'chemical_tank'
  | 'steam_vent'
  | 'fg_grass'
  | 'fg_girder'
  | 'fg_pine'
  | 'fg_pillar';

export interface StageSetProp {
  kind: StagePropKind;
  layer: 'mid' | 'near' | 'fg';
  x: number;
  w: number;
  h: number;
  seed: number;
  tint: string;
  roofTint?: string;
}

export interface StageSetDressingPlan {
  variant: StageArtVariant;
  stageNumber: number;
  stageWidth: number;
  gateX: number;
  arenaLeft: number;
  arenaRight: number;
  props: StageSetProp[];
  fgProps: StageSetProp[];
}

// ---------------------------------------------------------------------------
// Deterministic Hash & Color Helpers (pure, Node-safe)
// ---------------------------------------------------------------------------

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length !== 6) return [15, 23, 42];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  return `#${clampByte(r).toString(16).padStart(2, '0')}${clampByte(g).toString(16).padStart(2, '0')}${clampByte(b).toString(16).padStart(2, '0')}`;
}

export function mixColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const k = Math.max(0, Math.min(1, t));
  return toHex(ar + (br - ar) * k, ag + (bg - ag) * k, ab + (bb - ab) * k);
}

export function shadeColor(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r * factor, g * factor, b * factor);
}

export function lightenColor(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r * factor, g * factor, b * factor);
}

function hashInt(n: number): number {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function rand01(seed: number): number {
  return (hashInt(seed) & 0xffffff) / 0x1000000;
}

export function isMattePaperStage(stage: MegaSonicStageDef): boolean {
  return stage.boss.kind === 'south_park' || Boolean(stage.boss.southParkSpec);
}

// ---------------------------------------------------------------------------
// 12 Universe- & Biome-Tailored Theme Definitions
// ---------------------------------------------------------------------------

export function resolveStageArtVariant(stage: MegaSonicStageDef): StageArtVariant {
  if (isMattePaperStage(stage)) return 'south_park';
  const uni = stage.boss.themedUniverseId;
  if (stage.boss.kind === 'dark_souls' || stage.motif === 'gothic') return 'gothic_cathedral';
  if (uni === 'sega_genesis') {
    return stage.motif === 'forest' ? 'green_hill' : 'chemical_plant';
  }
  if (uni === 'nintendo') {
    return stage.motif === 'forest' ? 'kingdom_wilds' : 'kingdom_city';
  }
  if (uni === 'cyberpunk' || uni === 'matrix' || stage.motif === 'cyber') {
    return 'cyber_neon';
  }
  if (stage.motif === 'cosmic') return 'cosmic_wasteland';
  if (stage.motif === 'snow') return 'snow_village';
  if (stage.motif === 'arena') return 'tournament_arena';
  if (stage.motif === 'city') return 'metro_town';
  return 'emerald_wilds';
}

export function resolveStageArtTheme(stage: MegaSonicStageDef): StageArtTheme {
  const variant = resolveStageArtVariant(stage);
  const accent = stage.accentHex || '#38bdf8';
  const secondary = stage.secondaryHex || '#facc15';

  switch (variant) {
    case 'south_park':
      return {
        variant,
        displayLabel: 'South Park Paper Town',
        mattePaper: true,
        enableGlow: false,
        hasStars: false,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: false,
        weatherKind: 'snow',
        weatherDensity: 22,
        skyTop: '#4c99d4',
        skyMid: '#7cbbe8',
        skyBottom: '#bfe1f5',
        farRidge: '#5c5368',
        midRidge: '#2c6c46',
        foliageDark: '#1f5333',
        foliageMid: '#2d7549',
        foliageLit: '#3a8c59',
        wallPrimary: '#d8c29d',
        wallSecondary: '#c48f65',
        roofA: '#7a4d34',
        roofB: '#4f5d6b',
        roofTrim: '#eae4d8',
        windowLit: '#f2de8b',
        groundCap: '#f0f4f7',
        groundCapLit: '#fafcfd',
        groundBody: '#8a603e',
        groundBodyAlt: '#704d31',
        groundTrim: '#dce6ee',
        platTop: '#eef3f7',
        platBody: '#9c6e46',
        platShade: '#69462a',
        accent: '#d9534f',
        secondary: '#e8b948',
        outline: '#1a1a1a',
        fogTint: 'rgba(191, 225, 245, 0)',
      };

    case 'green_hill':
      return {
        variant,
        displayLabel: 'Emerald Hill Wilds',
        mattePaper: false,
        enableGlow: true,
        hasStars: false,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: true,
        weatherKind: 'petals',
        weatherDensity: 18,
        skyTop: '#0369a1',
        skyMid: '#0ea5e9',
        skyBottom: '#bae6fd',
        farRidge: '#0284c7',
        midRidge: '#0f766e',
        foliageDark: '#14532d',
        foliageMid: '#16a34a',
        foliageLit: '#4ade80',
        wallPrimary: '#efe3c6',
        wallSecondary: '#d8c59d',
        roofA: '#b45309',
        roofB: '#0284c7',
        roofTrim: '#fef3c7',
        windowLit: '#fde047',
        groundCap: '#22c55e',
        groundCapLit: '#86efac',
        groundBody: '#92400e',
        groundBodyAlt: '#b45309',
        groundTrim: '#15803d',
        platTop: '#22c55e',
        platBody: '#7c3f1c',
        platShade: '#4a240e',
        accent: '#facc15',
        secondary: '#38bdf8',
        outline: '#0d1b12',
        fogTint: 'rgba(186, 230, 253, 0.14)',
      };

    case 'chemical_plant':
      return {
        variant,
        displayLabel: 'Industrial Plant Sector',
        mattePaper: false,
        enableGlow: true,
        hasStars: true,
        hasAurora: false,
        hasClouds: false,
        hasGodRays: false,
        weatherKind: 'steam',
        weatherDensity: 20,
        skyTop: '#0f0c29',
        skyMid: '#1d1b4b',
        skyBottom: '#312e81',
        farRidge: '#1e1b4b',
        midRidge: '#172554',
        foliageDark: '#0f766e',
        foliageMid: '#14b8a6',
        foliageLit: '#5eead4',
        wallPrimary: '#334155',
        wallSecondary: '#1e293b',
        roofA: '#475569',
        roofB: '#0f172a',
        roofTrim: '#facc15',
        windowLit: '#e879f9',
        groundCap: '#38bdf8',
        groundCapLit: '#bae6fd',
        groundBody: '#1e293b',
        groundBodyAlt: '#0f172a',
        groundTrim: '#e879f9',
        platTop: '#facc15',
        platBody: '#334155',
        platShade: '#0f172a',
        accent,
        secondary: '#e879f9',
        outline: '#020617',
        fogTint: 'rgba(192, 38, 211, 0.08)',
      };

    case 'kingdom_wilds':
      return {
        variant,
        displayLabel: 'Kingdom Village & Wilds',
        mattePaper: false,
        enableGlow: true,
        hasStars: false,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: true,
        weatherKind: 'petals',
        weatherDensity: 18,
        skyTop: '#0c4a6e',
        skyMid: '#38bdf8',
        skyBottom: '#e0f2fe',
        farRidge: '#2563eb',
        midRidge: '#15803d',
        foliageDark: '#166534',
        foliageMid: '#22c55e',
        foliageLit: '#86efac',
        wallPrimary: '#f1e7d2',
        wallSecondary: '#dfd0b4',
        roofA: '#dc2626',
        roofB: '#2563eb',
        roofTrim: '#fef08a',
        windowLit: '#fde047',
        groundCap: '#22c55e',
        groundCapLit: '#bbf7d0',
        groundBody: '#92400e',
        groundBodyAlt: '#78350f',
        groundTrim: '#15803d',
        platTop: '#4ade80',
        platBody: '#9a6439',
        platShade: '#5c381c',
        accent: '#facc15',
        secondary: '#ef4444',
        outline: '#0f172a',
        fogTint: 'rgba(224, 242, 254, 0.14)',
      };

    case 'kingdom_city':
      return {
        variant,
        displayLabel: 'Grand Citadel Town',
        mattePaper: false,
        enableGlow: true,
        hasStars: false,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: true,
        weatherKind: 'fireflies',
        weatherDensity: 14,
        skyTop: '#1e3a8a',
        skyMid: '#3b82f6',
        skyBottom: '#fde68a',
        farRidge: '#1e40af',
        midRidge: '#334155',
        foliageDark: '#14532d',
        foliageMid: '#15803d',
        foliageLit: '#4ade80',
        wallPrimary: '#ebe3d5',
        wallSecondary: '#d1c7b7',
        roofA: '#2563eb',
        roofB: '#b91c1c',
        roofTrim: '#facc15',
        windowLit: '#fef08a',
        groundCap: '#cbd5e1',
        groundCapLit: '#f1f5f9',
        groundBody: '#475569',
        groundBodyAlt: '#334155',
        groundTrim: '#facc15',
        platTop: '#e2e8f0',
        platBody: '#64748b',
        platShade: '#334155',
        accent: '#facc15',
        secondary: '#38bdf8',
        outline: '#0f172a',
        fogTint: 'rgba(254, 240, 138, 0.1)',
      };

    case 'cyber_neon':
      return {
        variant,
        displayLabel: 'Neon Overpass District',
        mattePaper: false,
        enableGlow: true,
        hasStars: true,
        hasAurora: false,
        hasClouds: false,
        hasGodRays: false,
        weatherKind: stage.boss.themedUniverseId === 'matrix' ? 'digital' : 'rain',
        weatherDensity: 34,
        skyTop: '#050816',
        skyMid: '#0f172a',
        skyBottom: mixColor('#0f172a', accent, 0.28),
        farRidge: '#0b1224',
        midRidge: '#111c36',
        foliageDark: '#065f46',
        foliageMid: '#10b981',
        foliageLit: '#6ee7b7',
        wallPrimary: '#1e293b',
        wallSecondary: '#172033',
        roofA: '#0f172a',
        roofB: '#334155',
        roofTrim: accent,
        windowLit: secondary,
        groundCap: accent,
        groundCapLit: lightenColor(accent, 1.3),
        groundBody: '#0f172a',
        groundBodyAlt: '#1e293b',
        groundTrim: secondary,
        platTop: accent,
        platBody: '#1e293b',
        platShade: '#090e1c',
        accent,
        secondary,
        outline: '#020617',
        fogTint: 'rgba(14, 165, 233, 0.08)',
      };

    case 'gothic_cathedral':
      return {
        variant,
        displayLabel: 'Ashen Cathedral Ruins',
        mattePaper: false,
        enableGlow: true,
        hasStars: true,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: true,
        weatherKind: 'embers',
        weatherDensity: 26,
        skyTop: '#0c060d',
        skyMid: '#24101d',
        skyBottom: '#4a1d28',
        farRidge: '#190b15',
        midRidge: '#261320',
        foliageDark: '#1c1917',
        foliageMid: '#292524',
        foliageLit: '#57534e',
        wallPrimary: '#3f3840',
        wallSecondary: '#2d272e',
        roofA: '#1c1820',
        roofB: '#3b242c',
        roofTrim: '#b45309',
        windowLit: '#fb923c',
        groundCap: '#57534e',
        groundCapLit: '#a8a29e',
        groundBody: '#1f1b20',
        groundBodyAlt: '#2e272e',
        groundTrim: '#f97316',
        platTop: '#78716c',
        platBody: '#2d272e',
        platShade: '#141115',
        accent: '#f97316',
        secondary: '#fbbf24',
        outline: '#09060a',
        fogTint: 'rgba(234, 88, 12, 0.08)',
      };

    case 'cosmic_wasteland':
      return {
        variant,
        displayLabel: 'Starfall Basin',
        mattePaper: false,
        enableGlow: true,
        hasStars: true,
        hasAurora: true,
        hasClouds: false,
        hasGodRays: false,
        weatherKind: 'stars',
        weatherDensity: 24,
        skyTop: '#050819',
        skyMid: '#1e1b4b',
        skyBottom: mixColor('#312e81', accent, 0.3),
        farRidge: '#1e1b4b',
        midRidge: '#312e81',
        foliageDark: '#3730a3',
        foliageMid: '#4f46e5',
        foliageLit: '#818cf8',
        wallPrimary: '#3b3766',
        wallSecondary: '#27244a',
        roofA: '#4c1d95',
        roofB: '#1e3a8a',
        roofTrim: '#facc15',
        windowLit: '#7dd3fc',
        groundCap: accent,
        groundCapLit: lightenColor(accent, 1.35),
        groundBody: '#1e1b38',
        groundBodyAlt: '#2b2554',
        groundTrim: secondary,
        platTop: secondary,
        platBody: '#2e2956',
        platShade: '#15122b',
        accent,
        secondary,
        outline: '#070514',
        fogTint: 'rgba(139, 92, 246, 0.09)',
      };

    case 'snow_village':
      return {
        variant,
        displayLabel: 'Frostpine Village',
        mattePaper: false,
        enableGlow: true,
        hasStars: true,
        hasAurora: true,
        hasClouds: true,
        hasGodRays: false,
        weatherKind: 'snow',
        weatherDensity: 34,
        skyTop: '#08203e',
        skyMid: '#0f4c75',
        skyBottom: '#bae6fd',
        farRidge: '#1e3a5f',
        midRidge: '#0f3d56',
        foliageDark: '#0f3d3e',
        foliageMid: '#115e59',
        foliageLit: '#2dd4bf',
        wallPrimary: '#92613b',
        wallSecondary: '#6e472a',
        roofA: '#1e3a5f',
        roofB: '#7f1d1d',
        roofTrim: '#f8fafc',
        windowLit: '#fde047',
        groundCap: '#f8fafc',
        groundCapLit: '#ffffff',
        groundBody: '#334e68',
        groundBodyAlt: '#243b53',
        groundTrim: '#7dd3fc',
        platTop: '#f1f5f9',
        platBody: '#486581',
        platShade: '#1f2f40',
        accent: '#7dd3fc',
        secondary: '#fde047',
        outline: '#0b1929',
        fogTint: 'rgba(186, 230, 253, 0.14)',
      };

    case 'tournament_arena':
      return {
        variant,
        displayLabel: 'Grand Coliseum Grounds',
        mattePaper: false,
        enableGlow: true,
        hasStars: false,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: true,
        weatherKind: 'petals',
        weatherDensity: 20,
        skyTop: '#1e293b',
        skyMid: '#475569',
        skyBottom: '#fdba74',
        farRidge: '#334155',
        midRidge: '#4b3b36',
        foliageDark: '#14532d',
        foliageMid: '#15803d',
        foliageLit: '#4ade80',
        wallPrimary: '#e5dcc5',
        wallSecondary: '#c7b897',
        roofA: '#b91c1c',
        roofB: '#1d4ed8',
        roofTrim: '#facc15',
        windowLit: '#fef08a',
        groundCap: '#eab308',
        groundCapLit: '#fef08a',
        groundBody: '#44403c',
        groundBodyAlt: '#57534e',
        groundTrim: '#dc2626',
        platTop: '#f59e0b',
        platBody: '#57534e',
        platShade: '#292524',
        accent: '#facc15',
        secondary: '#ef4444',
        outline: '#1c1917',
        fogTint: 'rgba(253, 186, 116, 0.12)',
      };

    case 'metro_town':
      return {
        variant,
        displayLabel: 'Harbor Metro Town',
        mattePaper: false,
        enableGlow: true,
        hasStars: true,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: false,
        weatherKind: 'fireflies',
        weatherDensity: 14,
        skyTop: '#0b1936',
        skyMid: '#1e3a6e',
        skyBottom: mixColor('#3b5998', accent, 0.25),
        farRidge: '#13254a',
        midRidge: '#1b2e52',
        foliageDark: '#14532d',
        foliageMid: '#16a34a',
        foliageLit: '#4ade80',
        wallPrimary: '#dfd7c8',
        wallSecondary: '#c4a890',
        roofA: '#1d4ed8',
        roofB: '#991b1b',
        roofTrim: '#fde68a',
        windowLit: '#fde047',
        groundCap: '#94a3b8',
        groundCapLit: '#e2e8f0',
        groundBody: '#334155',
        groundBodyAlt: '#1e293b',
        groundTrim: accent,
        platTop: '#cbd5e1',
        platBody: '#475569',
        platShade: '#1e293b',
        accent,
        secondary,
        outline: '#0b1220',
        fogTint: 'rgba(56, 189, 248, 0.08)',
      };

    case 'emerald_wilds':
    default:
      return {
        variant: 'emerald_wilds',
        displayLabel: 'Whispering Valley Wilds',
        mattePaper: false,
        enableGlow: true,
        hasStars: false,
        hasAurora: false,
        hasClouds: true,
        hasGodRays: true,
        weatherKind: 'fireflies',
        weatherDensity: 18,
        skyTop: '#0f4c5c',
        skyMid: '#1d7874',
        skyBottom: '#b8e0d2',
        farRidge: '#1b4965',
        midRidge: '#14532d',
        foliageDark: '#14532d',
        foliageMid: '#15803d',
        foliageLit: '#4ade80',
        wallPrimary: '#e8dec8',
        wallSecondary: '#d1bfa0',
        roofA: '#2563eb',
        roofB: '#b45309',
        roofTrim: '#fef3c7',
        windowLit: '#fef08a',
        groundCap: '#22c55e',
        groundCapLit: '#86efac',
        groundBody: '#6b4226',
        groundBodyAlt: '#523018',
        groundTrim: '#15803d',
        platTop: '#4ade80',
        platBody: '#7c4d2b',
        platShade: '#4a2b16',
        accent,
        secondary,
        outline: '#0c1c12',
        fogTint: 'rgba(184, 224, 210, 0.14)',
      };
  }
}

// ---------------------------------------------------------------------------
// Deterministic Seeded Set-Dressing Plan (cached per stage/width)
// ---------------------------------------------------------------------------

const planCache = new Map<string, StageSetDressingPlan>();

export function buildStageSetDressing(
  stage: MegaSonicStageDef,
  layout: StageLayout,
): StageSetDressingPlan {
  const variant = resolveStageArtVariant(stage);
  const key = `${stage.stageNumber}:${variant}:${layout.stageWidth}:${layout.gateX}:${layout.arenaLeft}:${layout.arenaRight}`;
  const cached = planCache.get(key);
  if (cached) return cached;

  const theme = resolveStageArtTheme(stage);
  const props: StageSetProp[] = [];
  const fgProps: StageSetProp[] = [];
  const baseSeed = stage.stageNumber * 7919 + Math.round(layout.stageWidth);
  const inArena = (x: number, pad = 32): boolean =>
    x >= layout.arenaLeft - pad && x <= layout.arenaRight + pad;
  const nearGate = (x: number, pad = 74): boolean => Math.abs(x - layout.gateX) < pad;

  // 1. Mid-ground architectural / town / wilds village clusters (drawn behind near props)
  let mx = 80;
  let mIdx = 0;
  while (mx < layout.stageWidth - 90) {
    const s = baseSeed + mIdx * 131;
    const r = rand01(s);
    if (!inArena(mx, 50) && !nearGate(mx, 55)) {
      if (variant === 'south_park') {
        if (mIdx % 3 === 0) {
          props.push({
            kind: 'house',
            layer: 'mid',
            x: mx,
            w: 118 + Math.round(r * 24),
            h: 88 + Math.round(rand01(s + 3) * 18),
            seed: s,
            tint: ['#d8c29d', '#c78c62', '#8aa5b8', '#a8c29b', '#c7a4a4'][mIdx % 5],
            roofTint: ['#7a4d34', '#4f5d6b', '#6e3d35'][mIdx % 3],
          });
        } else if (mIdx % 3 === 1) {
          props.push({
            kind: 'pine_tree',
            layer: 'mid',
            x: mx + 20,
            w: 58 + Math.round(r * 22),
            h: 108 + Math.round(rand01(s + 5) * 40),
            seed: s,
            tint: theme.foliageMid,
          });
        } else if (mIdx === 2) {
          props.push({
            kind: 'school_bus',
            layer: 'mid',
            x: mx,
            w: 146,
            h: 58,
            seed: s,
            tint: '#e0b138',
          });
        } else {
          props.push({
            kind: 'house',
            layer: 'mid',
            x: mx,
            w: 104 + Math.round(r * 20),
            h: 80 + Math.round(rand01(s + 7) * 14),
            seed: s,
            tint: ['#c9a97c', '#9eb5a8', '#b8969e'][mIdx % 3],
            roofTint: '#5d473a',
          });
        }
      } else if (variant === 'green_hill') {
        if (mIdx % 4 === 1) {
          props.push({
            kind: 'waterfall',
            layer: 'mid',
            x: mx,
            w: 74 + Math.round(r * 24),
            h: 220,
            seed: s,
            tint: '#38bdf8',
          });
        } else if (mIdx % 4 === 2) {
          props.push({
            kind: 'totem',
            layer: 'mid',
            x: mx + 12,
            w: 44,
            h: 122 + Math.round(r * 34),
            seed: s,
            tint: '#b45309',
          });
        } else {
          props.push({
            kind: 'palm_tree',
            layer: 'mid',
            x: mx + 26,
            w: 74,
            h: 132 + Math.round(r * 48),
            seed: s,
            tint: '#16a34a',
          });
        }
      } else if (variant === 'chemical_plant') {
        if (mIdx % 2 === 0) {
          props.push({
            kind: 'chemical_tank',
            layer: 'mid',
            x: mx,
            w: 72 + Math.round(r * 18),
            h: 128 + Math.round(rand01(s + 4) * 52),
            seed: s,
            tint: mIdx % 4 === 0 ? '#e879f9' : '#38bdf8',
          });
        } else {
          props.push({
            kind: 'tower',
            layer: 'mid',
            x: mx,
            w: 58,
            h: 148 + Math.round(r * 40),
            seed: s,
            tint: theme.wallPrimary,
          });
        }
      } else if (variant === 'kingdom_wilds' || variant === 'emerald_wilds') {
        if (mIdx % 5 === 0) {
          props.push({
            kind: 'house',
            layer: 'mid',
            x: mx,
            w: 112 + Math.round(r * 28),
            h: 84 + Math.round(rand01(s + 3) * 20),
            seed: s,
            tint: theme.wallPrimary,
            roofTint: mIdx % 2 === 0 ? theme.roofA : theme.roofB,
          });
        } else if (mIdx % 5 === 3) {
          props.push({
            kind: variant === 'kingdom_wilds' ? 'mushroom_giant' : 'windmill',
            layer: 'mid',
            x: mx,
            w: 88,
            h: 138 + Math.round(r * 24),
            seed: s,
            tint: variant === 'kingdom_wilds' ? '#ef4444' : theme.wallPrimary,
            roofTint: theme.roofA,
          });
        } else {
          props.push({
            kind: r > 0.45 ? 'deciduous_tree' : 'pine_tree',
            layer: 'mid',
            x: mx + 12,
            w: 76 + Math.round(r * 20),
            h: 114 + Math.round(rand01(s + 9) * 38),
            seed: s,
            tint: theme.foliageMid,
          });
        }
      } else if (variant === 'kingdom_city' || variant === 'metro_town' || variant === 'snow_village') {
        if (mIdx % 3 === 0) {
          props.push({
            kind: 'house',
            layer: 'mid',
            x: mx,
            w: 110 + Math.round(r * 34),
            h: 92 + Math.round(rand01(s + 5) * 28),
            seed: s,
            tint: mIdx % 2 === 0 ? theme.wallPrimary : theme.wallSecondary,
            roofTint: mIdx % 6 === 0 ? theme.roofB : theme.roofA,
          });
        } else if (mIdx % 3 === 1) {
          props.push({
            kind: 'stall',
            layer: 'mid',
            x: mx,
            w: 92,
            h: 64,
            seed: s,
            tint: theme.roofA,
            roofTint: theme.roofTrim,
          });
        } else {
          props.push({
            kind: variant === 'snow_village' ? 'pine_tree' : 'tower',
            layer: 'mid',
            x: mx + 8,
            w: variant === 'snow_village' ? 68 : 74,
            h: variant === 'snow_village' ? 124 + Math.round(r * 38) : 142 + Math.round(r * 36),
            seed: s,
            tint: variant === 'snow_village' ? theme.foliageMid : theme.wallPrimary,
            roofTint: theme.roofA,
          });
        }
      } else if (variant === 'cyber_neon') {
        if (mIdx % 3 === 0) {
          props.push({
            kind: 'stall',
            layer: 'mid',
            x: mx,
            w: 102,
            h: 68,
            seed: s,
            tint: theme.accent,
            roofTint: theme.secondary,
          });
        } else if (mIdx % 3 === 1) {
          props.push({
            kind: 'power_pole',
            layer: 'mid',
            x: mx + 24,
            w: 44,
            h: 158,
            seed: s,
            tint: '#334155',
          });
        } else {
          props.push({
            kind: 'arch_monument',
            layer: 'mid',
            x: mx,
            w: 118,
            h: 136,
            seed: s,
            tint: theme.accent,
          });
        }
      } else if (variant === 'gothic_cathedral') {
        if (mIdx % 3 === 0) {
          props.push({
            kind: 'arch_monument',
            layer: 'mid',
            x: mx,
            w: 108,
            h: 152 + Math.round(r * 24),
            seed: s,
            tint: theme.wallPrimary,
          });
        } else if (mIdx % 3 === 1) {
          props.push({
            kind: 'ruin_pillar',
            layer: 'mid',
            x: mx + 18,
            w: 36,
            h: 92 + Math.round(r * 64),
            seed: s,
            tint: theme.wallPrimary,
          });
        } else {
          props.push({
            kind: 'tower',
            layer: 'mid',
            x: mx,
            w: 66,
            h: 162 + Math.round(r * 34),
            seed: s,
            tint: theme.wallSecondary,
            roofTint: theme.roofA,
          });
        }
      } else if (variant === 'cosmic_wasteland') {
        if (mIdx % 2 === 0) {
          props.push({
            kind: 'arch_monument',
            layer: 'mid',
            x: mx,
            w: 96,
            h: 138 + Math.round(r * 36),
            seed: s,
            tint: theme.accent,
          });
        } else {
          props.push({
            kind: 'ruin_pillar',
            layer: 'mid',
            x: mx + 16,
            w: 40,
            h: 104 + Math.round(r * 54),
            seed: s,
            tint: theme.wallPrimary,
          });
        }
      } else if (variant === 'tournament_arena') {
        if (mIdx % 3 === 0) {
          props.push({
            kind: 'shrine',
            layer: 'mid',
            x: mx,
            w: 112,
            h: 116,
            seed: s,
            tint: theme.roofA,
            roofTint: theme.roofTrim,
          });
        } else {
          props.push({
            kind: 'banner',
            layer: 'mid',
            x: mx + 26,
            w: 36,
            h: 128,
            seed: s,
            tint: mIdx % 2 === 0 ? theme.accent : theme.secondary,
          });
        }
      }
    }
    mx += 175 + Math.round(rand01(s + 17) * 95);
    mIdx += 1;
  }

  // Monumental symmetrical Boss Arena framing pillars (strictly behind boss plane)
  props.push(
    {
      kind: variant === 'gothic_cathedral' ? 'brazier' : variant === 'south_park' ? 'pine_tree' : 'banner',
      layer: 'mid',
      x: layout.arenaLeft + 54,
      w: variant === 'south_park' ? 56 : 42,
      h: variant === 'south_park' ? 116 : 138,
      seed: baseSeed + 901,
      tint: theme.accent,
    },
    {
      kind: variant === 'gothic_cathedral' ? 'brazier' : variant === 'south_park' ? 'pine_tree' : 'banner',
      layer: 'mid',
      x: layout.arenaRight - 96,
      w: variant === 'south_park' ? 56 : 42,
      h: variant === 'south_park' ? 116 : 138,
      seed: baseSeed + 902,
      tint: theme.accent,
    },
  );
  if (variant === 'gothic_cathedral' || variant === 'tournament_arena' || variant === 'kingdom_city' || variant === 'cosmic_wasteland') {
    props.push({
      kind: 'arch_monument',
      layer: 'mid',
      x: (layout.arenaLeft + layout.arenaRight) * 0.5 - 92,
      w: 184,
      h: 210,
      seed: baseSeed + 999,
      tint: theme.variant === 'gothic_cathedral' ? theme.wallPrimary : theme.accent,
    });
  }

  // 2. Ground-line near props (lamps, fences, benches, bushes, wildflowers, signs, snowmen, vents)
  let nx = 44;
  let nIdx = 0;
  while (nx < layout.stageWidth - 50) {
    const s = baseSeed + 4000 + nIdx * 89;
    const r = rand01(s);
    if (!nearGate(nx, 44)) {
      if (inArena(nx, -20)) {
        // Light framing inside boss arena so action stays crystal clear
        if (nIdx % 3 === 0) {
          props.push({
            kind: variant === 'gothic_cathedral' ? 'brazier' : 'flowers',
            layer: 'near',
            x: nx,
            w: 30,
            h: variant === 'gothic_cathedral' ? 48 : 16,
            seed: s,
            tint: theme.accent,
          });
        }
      } else if (variant === 'south_park') {
        const pick: StagePropKind[] = ['bus_stop', 'snowman', 'fence_run', 'signpost', 'shrub', 'lamp'];
        const kind = nIdx === 0 ? 'bus_stop' : pick[(nIdx + Math.floor(r * 5)) % pick.length];
        props.push({
          kind,
          layer: 'near',
          x: nx,
          w: kind === 'fence_run' ? 88 : kind === 'bus_stop' ? 48 : 34,
          h: kind === 'lamp' ? 84 : kind === 'bus_stop' ? 68 : kind === 'snowman' ? 46 : 30,
          seed: s,
          tint: kind === 'lamp' ? '#4a5568' : '#7b5438',
        });
      } else if (variant === 'gothic_cathedral') {
        const pick: StagePropKind[] = ['brazier', 'fence_run', 'ruin_pillar', 'rock', 'lantern_post'];
        const kind = pick[Math.floor(r * pick.length)];
        props.push({
          kind,
          layer: 'near',
          x: nx,
          w: kind === 'fence_run' ? 92 : 30,
          h: kind === 'lantern_post' ? 88 : kind === 'brazier' ? 52 : kind === 'ruin_pillar' ? 56 : 28,
          seed: s,
          tint: theme.accent,
        });
      } else if (variant === 'cyber_neon' || variant === 'chemical_plant') {
        const pick: StagePropKind[] = ['lamp', 'steam_vent', 'hydrant', 'bench', 'fence_run', 'signpost'];
        const kind = pick[Math.floor(r * pick.length)];
        props.push({
          kind,
          layer: 'near',
          x: nx,
          w: kind === 'fence_run' ? 84 : kind === 'bench' ? 54 : 28,
          h: kind === 'lamp' ? 94 : kind === 'signpost' ? 58 : 26,
          seed: s,
          tint: kind === 'lamp' ? theme.accent : theme.secondary,
        });
      } else if (variant === 'snow_village') {
        const pick: StagePropKind[] = ['lantern_post', 'snowman', 'fence_run', 'bench', 'signpost', 'rock'];
        const kind = pick[Math.floor(r * pick.length)];
        props.push({
          kind,
          layer: 'near',
          x: nx,
          w: kind === 'fence_run' ? 86 : kind === 'bench' ? 52 : 34,
          h: kind === 'lantern_post' ? 86 : kind === 'snowman' ? 48 : 32,
          seed: s,
          tint: theme.secondary,
        });
      } else if (variant === 'metro_town' || variant === 'kingdom_city') {
        const pick: StagePropKind[] = ['lamp', 'bench', 'hydrant', 'shrub', 'flowers', 'signpost', 'fence_run'];
        const kind = pick[Math.floor(r * pick.length)];
        props.push({
          kind,
          layer: 'near',
          x: nx,
          w: kind === 'fence_run' ? 86 : kind === 'bench' ? 56 : 34,
          h: kind === 'lamp' ? 92 : kind === 'signpost' ? 52 : 26,
          seed: s,
          tint: theme.accent,
        });
      } else {
        // green_hill, kingdom_wilds, emerald_wilds, cosmic_wasteland, tournament_arena
        const pick: StagePropKind[] = ['flowers', 'shrub', 'fence_run', 'signpost', 'lamp', 'rock', 'lantern_post'];
        const kind = pick[Math.floor(r * pick.length)];
        props.push({
          kind,
          layer: 'near',
          x: nx,
          w: kind === 'fence_run' ? 88 : kind === 'shrub' ? 44 : 32,
          h: kind === 'lamp' || kind === 'lantern_post' ? 86 : kind === 'signpost' ? 50 : 24,
          seed: s,
          tint: theme.accent,
        });
      }
    }
    nx += 108 + Math.round(rand01(s + 19) * 68);
    nIdx += 1;
  }

  // 3. Sparse foreground framing silhouettes (1.18x parallax, very low edge height)
  const fgKind: StagePropKind =
    variant === 'cyber_neon' || variant === 'chemical_plant'
      ? 'fg_girder'
      : variant === 'snow_village' || variant === 'south_park'
        ? 'fg_pine'
        : variant === 'gothic_cathedral' || variant === 'tournament_arena' || variant === 'cosmic_wasteland'
          ? 'fg_pillar'
          : 'fg_grass';

  let fx = 120;
  let fIdx = 0;
  while (fx < layout.stageWidth * 1.2) {
    const s = baseSeed + 9000 + fIdx * 173;
    fgProps.push({
      kind: fgKind,
      layer: 'fg',
      x: fx,
      w: fgKind === 'fg_grass' ? 110 : 54,
      h: fgKind === 'fg_grass' ? 38 : fgKind === 'fg_girder' ? 92 : 112,
      seed: s,
      tint: theme.outline,
    });
    fx += 340 + Math.round(rand01(s + 7) * 240);
    fIdx += 1;
  }

  const plan: StageSetDressingPlan = {
    variant,
    stageNumber: stage.stageNumber,
    stageWidth: layout.stageWidth,
    gateX: layout.gateX,
    arenaLeft: layout.arenaLeft,
    arenaRight: layout.arenaRight,
    props,
    fgProps,
  };
  if (planCache.size > 24) planCache.clear();
  planCache.set(key, plan);
  return plan;
}

// ---------------------------------------------------------------------------
// Cached Offscreen Ground Tile Strip (Browser Only, Graceful Fallback)
// ---------------------------------------------------------------------------

const groundTileCache = new Map<string, HTMLCanvasElement>();

function getGroundTileCanvas(theme: StageArtTheme): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${theme.variant}:${theme.groundCap}:${theme.groundBody}:${theme.accent}:${theme.mattePaper}`;
  const hit = groundTileCache.get(key);
  if (hit) return hit;

  const tileW = 128;
  const tileH = 192;
  const c = document.createElement('canvas');
  c.width = tileW;
  c.height = tileH;
  const g = c.getContext('2d');
  if (!g) return null;

  drawGroundTilePattern(g, theme, tileW, tileH);
  if (groundTileCache.size > 20) groundTileCache.clear();
  groundTileCache.set(key, c);
  return c;
}

function drawGroundTilePattern(
  g: CanvasRenderingContext2D,
  theme: StageArtTheme,
  tileW: number,
  tileH: number,
): void {
  // Base earth/masonry/steel fill
  g.fillStyle = theme.groundBody;
  g.fillRect(0, 0, tileW, tileH);

  if (theme.variant === 'green_hill') {
    // Classic Sega checkered terracotta cliff strata!
    const sz = 32;
    for (let y = 16; y < tileH; y += sz) {
      for (let x = 0; x < tileW; x += sz) {
        const alt = (Math.floor(x / sz) + Math.floor((y - 16) / sz)) % 2 === 0;
        g.fillStyle = alt ? theme.groundBody : theme.groundBodyAlt;
        g.fillRect(x, y, sz, sz);
        g.fillStyle = 'rgba(0,0,0,0.12)';
        g.fillRect(x, y + sz - 2, sz, 2);
        g.fillRect(x + sz - 2, y, 2, sz);
        g.fillStyle = 'rgba(255,235,190,0.1)';
        g.fillRect(x, y, sz, 2);
      }
    }
    // Lush scalloped emerald turf cap
    g.fillStyle = theme.groundTrim;
    g.fillRect(0, 14, tileW, 8);
    g.fillStyle = theme.groundCap;
    g.fillRect(0, 0, tileW, 15);
    g.fillStyle = theme.groundCapLit;
    g.fillRect(0, 0, tileW, 4);
    for (let x = 0; x < tileW; x += 16) {
      g.fillStyle = theme.groundCap;
      g.beginPath();
      g.arc(x + 8, 15, 8, 0, Math.PI);
      g.fill();
    }
    // Little daisy dots along turf
    g.fillStyle = '#fef08a';
    g.fillRect(18, 4, 4, 4);
    g.fillRect(86, 6, 3, 3);
    g.fillStyle = '#ffffff';
    g.fillRect(54, 5, 3, 3);
  } else if (theme.mattePaper) {
    // Strict South Park flat matte construction-paper strata
    g.fillStyle = theme.groundBody;
    g.fillRect(0, 0, tileW, tileH);
    g.fillStyle = theme.groundBodyAlt;
    g.fillRect(0, 42, tileW, 34);
    g.fillRect(0, 108, tileW, 48);
    // Flat matte cutout speckles
    g.fillStyle = shadeColor(theme.groundBodyAlt, 0.85);
    g.fillRect(14, 24, 18, 6);
    g.fillRect(72, 30, 14, 5);
    g.fillRect(38, 86, 22, 7);
    g.fillRect(94, 128, 16, 6);
    // Flat white snowbank edge with crisp ink line
    g.fillStyle = theme.groundCap;
    g.fillRect(0, 0, tileW, 18);
    g.fillStyle = theme.groundTrim;
    g.fillRect(0, 14, tileW, 5);
    g.fillStyle = theme.outline;
    g.fillRect(0, 0, tileW, 2);
    g.fillRect(0, 18, tileW, 2);
  } else if (theme.variant === 'cyber_neon' || theme.variant === 'chemical_plant') {
    // Brushed steel deck panels + hazard stripe + recessed bolts
    g.fillStyle = theme.groundBody;
    g.fillRect(0, 0, tileW, tileH);
    for (let x = 0; x < tileW; x += 64) {
      g.fillStyle = theme.groundBodyAlt;
      g.fillRect(x + 3, 24, 58, 56);
      g.fillRect(x + 3, 90, 58, 70);
      g.strokeStyle = 'rgba(148,163,184,0.18)';
      g.lineWidth = 1;
      g.strokeRect(x + 3.5, 24.5, 57, 55);
      // Corner rivets
      g.fillStyle = 'rgba(203,213,225,0.35)';
      g.fillRect(x + 7, 28, 3, 3);
      g.fillRect(x + 54, 28, 3, 3);
      g.fillRect(x + 7, 73, 3, 3);
      g.fillRect(x + 54, 73, 3, 3);
    }
    // Hazard diagonal stripe ribbon
    g.fillStyle = '#090e1a';
    g.fillRect(0, 6, tileW, 13);
    g.fillStyle = theme.groundTrim;
    for (let x = -16; x < tileW + 16; x += 24) {
      g.beginPath();
      g.moveTo(x, 19);
      g.lineTo(x + 10, 6);
      g.lineTo(x + 18, 6);
      g.lineTo(x + 8, 19);
      g.closePath();
      g.fill();
    }
    g.fillStyle = theme.groundCap;
    g.fillRect(0, 0, tileW, 5);
    g.fillStyle = theme.groundCapLit;
    g.fillRect(0, 0, tileW, 2);
  } else if (
    theme.variant === 'gothic_cathedral' ||
    theme.variant === 'kingdom_city' ||
    theme.variant === 'metro_town' ||
    theme.variant === 'tournament_arena'
  ) {
    // Chiseled cobblestone / flagstone masonry
    g.fillStyle = theme.groundBody;
    g.fillRect(0, 0, tileW, tileH);
    const rowH = 24;
    for (let y = 16; y < tileH; y += rowH) {
      const off = (Math.floor((y - 16) / rowH) % 2) * 16;
      for (let x = -off; x < tileW; x += 32) {
        g.fillStyle = ((x + y) & 32) === 0 ? theme.groundBodyAlt : lightenColor(theme.groundBody, 1.1);
        g.fillRect(x + 2, y + 2, 29, rowH - 3);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x + 2, y + 2, 29, 2);
        g.fillStyle = 'rgba(0,0,0,0.32)';
        g.fillRect(x + 2, y + rowH - 3, 29, 2);
      }
    }
    // Beveled stone curb cap
    g.fillStyle = theme.groundCap;
    g.fillRect(0, 0, tileW, 14);
    g.fillStyle = theme.groundCapLit;
    g.fillRect(0, 0, tileW, 3);
    g.fillStyle = theme.groundTrim;
    g.fillRect(0, 13, tileW, 3);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, 16, tileW, 4);
  } else if (theme.variant === 'snow_village') {
    // Frozen ice-stone strata + thick glistening snow drift cap
    for (let y = 18; y < tileH; y += 36) {
      g.fillStyle = y % 72 === 18 ? theme.groundBody : theme.groundBodyAlt;
      g.fillRect(0, y, tileW, 36);
      g.fillStyle = 'rgba(186,230,253,0.12)';
      g.fillRect(10, y + 6, 44, 4);
      g.fillRect(72, y + 18, 36, 3);
    }
    g.fillStyle = theme.groundTrim;
    g.fillRect(0, 12, tileW, 8);
    g.fillStyle = theme.groundCap;
    g.fillRect(0, 0, tileW, 14);
    g.fillStyle = theme.groundCapLit;
    g.fillRect(0, 0, tileW, 4);
    for (let x = 0; x < tileW; x += 32) {
      g.fillStyle = theme.groundCap;
      g.beginPath();
      g.arc(x + 16, 13, 11, 0, Math.PI);
      g.fill();
    }
  } else {
    // Woodland earth (kingdom_wilds, emerald_wilds, cosmic_wasteland)
    g.fillStyle = theme.groundBody;
    g.fillRect(0, 0, tileW, tileH);
    for (let y = 18; y < tileH; y += 28) {
      g.fillStyle = y % 56 === 18 ? theme.groundBodyAlt : shadeColor(theme.groundBody, 0.88);
      g.fillRect(0, y, tileW, 20);
      // Embedded pebbles / strata flecks
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(((y * 7) % 92) + 6, y + 6, 14, 5);
      g.fillRect(((y * 13) % 86) + 18, y + 13, 10, 4);
    }
    // Overhanging lush grass/crystal cap
    g.fillStyle = theme.groundTrim;
    g.fillRect(0, 11, tileW, 7);
    g.fillStyle = theme.groundCap;
    g.fillRect(0, 0, tileW, 12);
    g.fillStyle = theme.groundCapLit;
    g.fillRect(0, 0, tileW, 3);
    for (let x = 0; x < tileW; x += 16) {
      g.fillStyle = theme.groundCap;
      g.beginPath();
      g.moveTo(x, 12);
      g.lineTo(x + 8, 19 + ((x / 16) % 2) * 3);
      g.lineTo(x + 16, 12);
      g.closePath();
      g.fill();
    }
  }
}

// ---------------------------------------------------------------------------
// Multi-Layer Parallax Sky, Landmarks & Mid-Town/Wilds Backdrop
// ---------------------------------------------------------------------------

export function drawStageBackdrop(
  ctx: CanvasRenderingContext2D,
  stage: MegaSonicStageDef,
  theme: StageArtTheme,
  camX: number,
  w: number,
  h: number,
  time: number,
  reducedFlashing: boolean,
): void {
  const calm = reducedFlashing;
  const matte = theme.mattePaper;

  // 1. Sky field (flat stepped bands for South Park paper matte!)
  if (matte) {
    ctx.fillStyle = theme.skyTop;
    ctx.fillRect(0, 0, w, h * 0.32);
    ctx.fillStyle = theme.skyMid;
    ctx.fillRect(0, h * 0.32, w, h * 0.34);
    ctx.fillStyle = theme.skyBottom;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.52, theme.skyMid);
    sky.addColorStop(0.86, theme.skyBottom);
    sky.addColorStop(1, shadeColor(theme.groundBody, 0.55));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Twinkling stars
  if (theme.hasStars && !matte) {
    for (let i = 0; i < 64; i++) {
      const sx = ((((i * 197.3) % 1) * w - camX * 0.03) % w + w) % w;
      const sy = ((i * 79.1) % 1) * h * 0.64;
      const tw = calm ? 0.55 : 0.35 + 0.65 * Math.abs(Math.sin(time * (1.1 + (i % 5) * 0.3) + i));
      ctx.fillStyle = i % 9 === 0 ? '#fde68a' : '#f8fafc';
      ctx.globalAlpha = tw * 0.78;
      const sz = i % 7 === 0 ? 2.4 : 1.4;
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  // 3. Shimmering Aurora ribbons (cosmic / snow)
  if (theme.hasAurora && !matte) {
    ctx.save();
    ctx.globalCompositeOperation = calm ? 'source-over' : 'lighter';
    for (let b = 0; b < 2; b++) {
      const baseY = h * (0.19 + b * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= w; x += 48) {
        const wave = Math.sin(x * 0.006 + time * (calm ? 0.25 : 0.7) + b * 2.1 + camX * 0.001) * 24;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(w, baseY + 58);
      ctx.lineTo(0, baseY + 58);
      ctx.closePath();
      ctx.fillStyle = b === 0 ? 'rgba(45, 212, 191, 0.12)' : 'rgba(129, 140, 248, 0.1)';
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Iconic Celestial Landmark (Sun, Blood-Moon Eclipse, Ringed Planet, or Death Egg!)
  const celX = w * 0.72 - ((camX * 0.015) % (w * 0.28));
  const celY = h * 0.21;
  if (theme.variant === 'green_hill') {
    // Distant Death Egg satellite silhouette high in the sky
    drawDeathEgg(ctx, w * 0.76 - camX * 0.01, h * 0.19, 34);
    drawSunDisc(ctx, w * 0.22, h * 0.16, 28, '#fef08a', '#fbbf24', matte);
  } else if (theme.variant === 'cosmic_wasteland') {
    drawRingedPlanet(ctx, celX, celY, 54, theme.accent, theme.secondary);
  } else if (theme.variant === 'gothic_cathedral') {
    // Blood-orange eclipse moon
    ctx.save();
    if (!matte && !calm) {
      const g = ctx.createRadialGradient(celX, celY, 20, celX, celY, 128);
      g.addColorStop(0, 'rgba(249,115,22,0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(celX, celY, 128, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(celX, celY, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#190b15';
    ctx.beginPath();
    ctx.arc(celX + 8, celY - 3, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (theme.variant === 'snow_village' || theme.variant === 'metro_town' || theme.variant === 'chemical_plant') {
    drawSunDisc(ctx, celX, celY, 26, '#f8fafc', '#bae6fd', matte);
  } else if (theme.variant !== 'cyber_neon') {
    drawSunDisc(ctx, celX, celY, 32, matte ? '#f4e89a' : '#fef9c3', matte ? '#e5c95c' : '#facc15', matte);
  }

  // 5. Layered drifting clouds
  if (theme.hasClouds) {
    const cloudCount = matte ? 4 : 6;
    for (let i = 0; i < cloudCount; i++) {
      const speed = matte ? 0 : 7 + (i % 3) * 4;
      const cw = 96 + (i % 3) * 44;
      const cx = (((i * 250 + time * speed - camX * 0.05) % (w + cw * 2)) + (w + cw * 2)) % (w + cw * 2) - cw;
      const cy = h * (0.12 + (i % 3) * 0.085);
      drawCloud(ctx, cx, cy, cw, matte, theme.variant === 'gothic_cathedral');
    }
  }

  // 6. Soft diagonal volumetric sunbeams / cathedral shafts (off on South Park & calm mode dampened)
  if (theme.hasGodRays && !matte) {
    ctx.save();
    ctx.globalCompositeOperation = calm ? 'source-over' : 'lighter';
    ctx.globalAlpha = calm ? 0.035 : 0.075;
    ctx.fillStyle = theme.variant === 'gothic_cathedral' ? '#fb923c' : '#fef9c3';
    for (let b = 0; b < 3; b++) {
      const bx = (((b * 390 + 80 - camX * 0.06) % (w + 260)) + (w + 260)) % (w + 260) - 130;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 68, 0);
      ctx.lineTo(bx + 210, h);
      ctx.lineTo(bx + 96, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Far Parallax Layer (0.10x): Mountain Ranges / Skylines / Cathedrals / Colorado Peaks
  drawFarParallax(ctx, theme, camX, w, h, time, calm);

  // 8. Mid Parallax Layer (0.24x): Rich Towns, Castle Towers, Monorails, Pine Groves, Checkered Hills
  drawMidParallax(ctx, theme, camX, w, h, time, calm);

  // 9. Atmospheric horizon fog wash (never on South Park matte paper!)
  if (!matte && theme.fogTint !== 'rgba(191, 225, 245, 0)') {
    const haze = ctx.createLinearGradient(0, h * 0.56, 0, h * 0.94);
    haze.addColorStop(0, 'rgba(0,0,0,0)');
    haze.addColorStop(1, theme.fogTint);
    ctx.fillStyle = haze;
    ctx.fillRect(0, h * 0.56, w, h * 0.4);
  }
}

function drawSunDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  core: string,
  halo: string,
  matte: boolean,
): void {
  ctx.save();
  if (!matte) {
    const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.8);
    g.addColorStop(0, `${halo}55`);
    g.addColorStop(0.5, `${halo}18`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (matte) {
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDeathEgg(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(x + 4, y + 4, r * 0.88, -0.3, Math.PI * 1.1);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - r, y + 2);
  ctx.lineTo(x + r, y + 2);
  ctx.stroke();
  // Iconic mustache eye crest
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 14, y - 10, 10, 6);
  ctx.fillRect(x + 4, y - 10, 10, 6);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x - 10, y - 9, 4, 4);
  ctx.fillRect(x + 6, y - 9, 4, 4);
  ctx.restore();
}

function drawRingedPlanet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  accent: string,
  secondary: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  // Back ring half
  ctx.strokeStyle = `${secondary}77`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.1, r * 0.48, -0.22, Math.PI, Math.PI * 2);
  ctx.stroke();
  // Planet sphere
  const pg = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.2, 0, 0, r);
  pg.addColorStop(0, lightenColor(accent, 1.25));
  pg.addColorStop(0.65, shadeColor(accent, 0.55));
  pg.addColorStop(1, '#09071a');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // Front ring half
  ctx.strokeStyle = `${secondary}aa`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.1, r * 0.48, -0.22, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  matte: boolean,
  dark: boolean,
): void {
  ctx.save();
  if (matte) {
    ctx.fillStyle = '#f2f5f7';
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w * 0.3, y, 16, Math.PI, 0);
    ctx.arc(x + w * 0.58, y - 4, 20, Math.PI, 0);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.fillStyle = dark ? 'rgba(68, 40, 56, 0.5)' : 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 18, 9);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w * 0.28, y + 2, w * 0.16, 0, Math.PI * 2);
  ctx.arc(x + w * 0.52, y - 4, w * 0.2, 0, Math.PI * 2);
  ctx.arc(x + w * 0.74, y + 3, w * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark ? 'rgba(251, 146, 60, 0.15)' : 'rgba(255,255,255,0.45)';
  ctx.fillRect(x + w * 0.2, y - 10, w * 0.45, 4);
  ctx.restore();
}

function drawFarParallax(
  ctx: CanvasRenderingContext2D,
  theme: StageArtTheme,
  camX: number,
  w: number,
  h: number,
  time: number,
  calm: boolean,
): void {
  const baseY = h * 0.88;
  const step = theme.variant === 'south_park' ? 190 : 156;
  const off = -((camX * 0.1) % step);

  ctx.save();
  for (let x = off - step; x < w + step; x += step) {
    const idx = Math.round((x - off + camX * 0.1) / step);
    const s = hashInt(idx * 73 + theme.variant.length * 41);
    const bh = 110 + (s % 135);

    if (theme.variant === 'south_park') {
      // Iconic construction-paper Colorado peaks with flat white jagged snowcaps!
      ctx.fillStyle = theme.farRidge;
      ctx.beginPath();
      ctx.moveTo(x - 32, baseY);
      ctx.lineTo(x + step * 0.5, baseY - bh - 55);
      ctx.lineTo(x + step + 32, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Flat white zigzag snowcap
      const tipY = baseY - bh - 55;
      const capY = tipY + 46 + (s % 18);
      ctx.fillStyle = '#edf2f5';
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, tipY);
      ctx.lineTo(x + step * 0.5 - 38, capY);
      ctx.lineTo(x + step * 0.5 - 14, capY - 8);
      ctx.lineTo(x + step * 0.5 + 4, capY + 8);
      ctx.lineTo(x + step * 0.5 + 22, capY - 6);
      ctx.lineTo(x + step * 0.5 + 40, capY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (
      theme.variant === 'cyber_neon' ||
      theme.variant === 'metro_town' ||
      theme.variant === 'chemical_plant'
    ) {
      // Layered metropolis skyline with beacon antennae
      const bw = 72 + (s % 52);
      ctx.fillStyle = theme.farRidge;
      ctx.fillRect(x, baseY - bh - 20, bw, bh + 120);
      if (s % 2 === 0) {
        ctx.fillRect(x + bw * 0.35, baseY - bh - 46, bw * 0.3, 28);
        ctx.fillStyle = calm ? theme.accent : Math.sin(time * 2.5 + idx) > 0 ? '#ef4444' : theme.accent;
        ctx.fillRect(x + bw * 0.5 - 2, baseY - bh - 64, 4, 18);
      }
      ctx.fillStyle = `${theme.windowLit}2e`;
      for (let wy = baseY - bh; wy < baseY - 12; wy += 16) {
        for (let wx = x + 10; wx < x + bw - 12; wx += 14) {
          if ((wx + wy + s) % 3 !== 0) ctx.fillRect(wx, wy, 7, 4);
        }
      }
    } else if (theme.variant === 'gothic_cathedral') {
      // Towering Gothic cathedral belfries & spires
      ctx.fillStyle = theme.farRidge;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + 12, baseY - bh * 0.72);
      ctx.lineTo(x + 42, baseY - bh * 0.72);
      ctx.lineTo(x + 58, baseY - bh - 48);
      ctx.lineTo(x + 74, baseY - bh * 0.72);
      ctx.lineTo(x + 114, baseY - bh * 0.65);
      ctx.lineTo(x + 126, baseY);
      ctx.closePath();
      ctx.fill();
      // Lit lancet spire window
      ctx.fillStyle = `${theme.windowLit}4a`;
      ctx.fillRect(x + 52, baseY - bh * 0.78, 12, 30);
    } else if (theme.variant === 'green_hill') {
      // Rolling checkered emerald mesas
      ctx.fillStyle = theme.farRidge;
      ctx.beginPath();
      ctx.roundRect(x - 10, baseY - bh * 0.9, step - 14, bh + 80, [48, 48, 0, 0]);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x - 10, baseY - bh * 0.9, step - 14, 14);
    } else {
      // Classic layered alpine/kingdom mountain peaks with snow/sun ridges
      ctx.fillStyle = theme.farRidge;
      ctx.beginPath();
      ctx.moveTo(x - 28, baseY);
      ctx.lineTo(x + step * 0.48, baseY - bh - 34);
      ctx.lineTo(x + step + 28, baseY);
      ctx.closePath();
      ctx.fill();
      // Sunlit left facet highlight
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(x + step * 0.48, baseY - bh - 34);
      ctx.lineTo(x + step * 0.48 - 18, baseY);
      ctx.lineTo(x - 28, baseY);
      ctx.closePath();
      ctx.fill();
      if (theme.variant === 'snow_village') {
        ctx.fillStyle = 'rgba(241,245,249,0.75)';
        ctx.beginPath();
        ctx.moveTo(x + step * 0.48, baseY - bh - 34);
        ctx.lineTo(x + step * 0.48 - 30, baseY - bh + 6);
        ctx.lineTo(x + step * 0.48 + 30, baseY - bh + 10);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawMidParallax(
  ctx: CanvasRenderingContext2D,
  theme: StageArtTheme,
  camX: number,
  w: number,
  h: number,
  time: number,
  calm: boolean,
): void {
  const baseY = h * 0.9;
  const matte = theme.mattePaper;

  // Animated elevated monorail overpass on cyber_neon & chemical_plant
  if (theme.variant === 'cyber_neon' || theme.variant === 'chemical_plant') {
    const railY = h * 0.56;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, railY, w, 12);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, railY + 2, w, 2);
    const pOff = -((camX * 0.24) % 240);
    ctx.fillStyle = '#1e293b';
    for (let px = pOff; px < w + 240; px += 240) {
      ctx.fillRect(px, railY + 12, 16, baseY - railY);
    }
    // Gliding neon commuter train
    const trainSpeed = calm ? 40 : 128;
    const trainX = ((time * trainSpeed) % (w + 480)) - 280;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(trainX, railY - 18, 210, 18);
    ctx.fillStyle = theme.secondary;
    ctx.fillRect(trainX, railY - 4, 210, 3);
    ctx.fillStyle = '#fef08a';
    for (let wx = trainX + 12; wx < trainX + 195; wx += 22) {
      ctx.fillRect(wx, railY - 14, 14, 6);
    }
  }

  // Stepped coliseum amphitheater stands for Tournament Arena
  if (theme.variant === 'tournament_arena') {
    ctx.fillStyle = theme.midRidge;
    ctx.fillRect(0, h * 0.62, w, h * 0.34);
    for (let tier = 0; tier < 4; tier++) {
      const ty = h * (0.64 + tier * 0.055);
      ctx.fillStyle = tier % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, ty, w, 14);
      // Tiny cheering spectator silhouettes
      const off = -((camX * 0.22 + tier * 17) % 18);
      ctx.fillStyle = tier % 2 === 0 ? '#78716c' : '#57534e';
      for (let cx = off; cx < w + 18; cx += 18) {
        const bounce = calm ? 0 : Math.abs(Math.sin(time * 4 + cx * 0.1 + tier)) * 3;
        ctx.fillRect(cx, ty - 7 - bounce, 7, 7);
      }
    }
  }

  const step = theme.variant === 'green_hill' ? 148 : 132;
  const off = -((camX * 0.24) % step);
  ctx.save();
  for (let x = off - step; x < w + step; x += step) {
    const idx = Math.round((x - off + camX * 0.24) / step);
    const s = hashInt(idx * 59 + 911);
    const bh = 68 + (s % 74);

    if (theme.variant === 'green_hill') {
      // Iconic checkered floating hill arches & palm silhouettes
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.roundRect(x, baseY - bh - 18, 92, bh + 90, [28, 28, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.fillRect(x, baseY - bh - 18, 92, 16);
      if (idx % 3 === 0) {
        // Distant golden loop silhouette!
        ctx.strokeStyle = 'rgba(250,204,21,0.34)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(x + 48, baseY - bh - 34, 34, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (theme.variant === 'south_park') {
      // Mid-ground paper-cutout pine forests
      ctx.fillStyle = theme.midRidge;
      const py = baseY - bh - 26;
      ctx.beginPath();
      ctx.moveTo(x + 46, py);
      ctx.lineTo(x + 92, baseY + 12);
      ctx.lineTo(x, baseY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(x + 39, baseY - 12, 14, 24);
    } else if (
      theme.variant === 'kingdom_wilds' ||
      theme.variant === 'emerald_wilds' ||
      theme.variant === 'snow_village'
    ) {
      // Rolling wooded ridges + cozy distant cottage gables + castle spires
      ctx.fillStyle = theme.midRidge;
      ctx.beginPath();
      ctx.ellipse(x + 66, baseY, 84, bh * 0.85, 0, Math.PI, 0);
      ctx.fill();
      if (idx % 4 === 1) {
        // Distant village cottage silhouette with warm lit window
        const cx = x + 36;
        const cy = baseY - bh * 0.72;
        ctx.fillStyle = theme.wallPrimary;
        ctx.fillRect(cx, cy, 42, 34);
        ctx.fillStyle = theme.roofA;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy);
        ctx.lineTo(cx + 21, cy - 18);
        ctx.lineTo(cx + 47, cy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = theme.windowLit;
        ctx.fillRect(cx + 15, cy + 12, 12, 10);
      } else {
        // Layered conifer ridge silhouette
        ctx.fillStyle = theme.foliageDark;
        ctx.beginPath();
        ctx.moveTo(x + 58, baseY - bh - 26);
        ctx.lineTo(x + 96, baseY + 12);
        ctx.lineTo(x + 20, baseY + 12);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme.variant === 'cyber_neon' || theme.variant === 'metro_town') {
      const bw = 88;
      ctx.fillStyle = theme.midRidge;
      ctx.fillRect(x + 4, baseY - bh - 24, bw, bh + 120);
      // Glowing rooftop neon signs / billboards
      const signCol = s % 2 === 0 ? theme.accent : theme.secondary;
      if (theme.variant === 'cyber_neon' && idx % 2 === 0) {
        ctx.fillStyle = signCol;
        ctx.globalAlpha = calm ? 0.55 : 0.65 + 0.25 * Math.sin(time * 3 + idx);
        ctx.fillRect(x + 14, baseY - bh - 12, 68, 12);
        ctx.globalAlpha = 1;
      }
      // Window grid
      ctx.fillStyle = `${theme.windowLit}42`;
      for (let wy = baseY - bh + 8; wy < baseY - 12; wy += 14) {
        if ((wy + s) % 3 !== 0) ctx.fillRect(x + 16, wy, 56, 4);
      }
    } else if (theme.variant === 'gothic_cathedral') {
      // Mid-ground ruined buttresses & glowing rose window
      ctx.fillStyle = theme.midRidge;
      ctx.fillRect(x + 12, baseY - bh - 20, 68, bh + 120);
      if (idx % 2 === 0) {
        ctx.fillStyle = '#09060a';
        ctx.beginPath();
        ctx.arc(x + 46, baseY - bh + 14, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `${theme.windowLit}88`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 28, baseY - bh + 14);
        ctx.lineTo(x + 64, baseY - bh + 14);
        ctx.moveTo(x + 46, baseY - bh - 4);
        ctx.lineTo(x + 46, baseY - bh + 32);
        ctx.stroke();
      }
    } else if (theme.variant === 'cosmic_wasteland') {
      // Floating monolith islands
      const fy = baseY - bh - 34 + (calm ? 0 : Math.sin(time * 1.1 + idx) * 6);
      ctx.fillStyle = theme.midRidge;
      ctx.beginPath();
      ctx.moveTo(x + 8, fy);
      ctx.lineTo(x + 92, fy);
      ctx.lineTo(x + 68, fy + 38);
      ctx.lineTo(x + 30, fy + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.fillRect(x + 8, fy, 84, 4);
    } else {
      ctx.fillStyle = matte ? theme.midRidge : theme.midRidge;
      ctx.fillRect(x + 8, baseY - bh - 12, 86, bh + 110);
      ctx.fillStyle = theme.roofA;
      ctx.beginPath();
      ctx.moveTo(x, baseY - bh - 12);
      ctx.lineTo(x + 51, baseY - bh - 36);
      ctx.lineTo(x + 102, baseY - bh - 12);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// World-Space Ground Set Dressing Props (Vectormon-Level Craft)
// ---------------------------------------------------------------------------

export function drawStageSetProps(
  ctx: CanvasRenderingContext2D,
  plan: StageSetDressingPlan,
  theme: StageArtTheme,
  floorY: number,
  camX: number,
  viewW: number,
  time: number,
  reducedFlashing: boolean,
  layer: 'mid' | 'near',
): void {
  const minX = camX - 240;
  const maxX = camX + viewW + 240;
  for (const p of plan.props) {
    if (p.layer !== layer) continue;
    if (p.x + p.w < minX || p.x > maxX) continue;
    drawSingleSetProp(ctx, p, theme, floorY, time, reducedFlashing);
  }
}

export function drawStageForegroundProps(
  ctx: CanvasRenderingContext2D,
  plan: StageSetDressingPlan,
  theme: StageArtTheme,
  floorY: number,
  camX: number,
  viewW: number,
  time: number,
): void {
  const fgCam = camX * 1.18;
  const minX = fgCam - 180;
  const maxX = fgCam + viewW + 180;
  ctx.save();
  ctx.translate(-camX * 0.18, 0);
  ctx.globalAlpha = theme.mattePaper ? 0.55 : 0.34;
  for (const p of plan.fgProps) {
    if (p.x + p.w < minX || p.x > maxX) continue;
    if (p.kind === 'fg_grass') {
      ctx.fillStyle = theme.foliageDark;
      for (let i = 0; i < 6; i++) {
        const gx = p.x + i * 18;
        const sway = Math.sin(time * 2.2 + i + p.seed) * 3;
        ctx.beginPath();
        ctx.moveTo(gx, floorY + 26);
        ctx.lineTo(gx + 8 + sway, floorY - 6 - (i % 3) * 5);
        ctx.lineTo(gx + 16, floorY + 26);
        ctx.closePath();
        ctx.fill();
      }
    } else if (p.kind === 'fg_girder') {
      const fh = Math.round(p.h * 0.65);
      ctx.fillStyle = '#020617';
      ctx.fillRect(p.x, floorY - fh, 20, fh + 40);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(p.x + 2, floorY - fh, 3, fh + 40);
    } else if (p.kind === 'fg_pine') {
      const fh = Math.round(p.h * 0.62);
      ctx.fillStyle = theme.foliageDark;
      ctx.beginPath();
      ctx.moveTo(p.x + 27, floorY - fh);
      ctx.lineTo(p.x + 54, floorY + 36);
      ctx.lineTo(p.x, floorY + 36);
      ctx.closePath();
      ctx.fill();
    } else {
      const fh = Math.round(p.h * 0.65);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(p.x, floorY - fh, 30, fh + 40);
    }
  }
  ctx.restore();
}

function drawSingleSetProp(
  ctx: CanvasRenderingContext2D,
  p: StageSetProp,
  theme: StageArtTheme,
  floorY: number,
  time: number,
  calm: boolean,
): void {
  const x = p.x;
  const y = floorY;
  const matte = theme.mattePaper;
  const anchorX = x + p.w * 0.5;
  const propScale = p.layer === 'mid' ? 0.78 : 0.72;

  ctx.save();
  ctx.translate(anchorX, y);
  ctx.scale(propScale, propScale);
  ctx.translate(-anchorX, -y);
  switch (p.kind) {
    case 'house': {
      const bodyTop = y - p.h;
      const wallH = Math.round(p.h * 0.64);
      const roofH = p.h - wallH;
      const wallY = y - wallH;

      // Ground contact shadow
      if (!matte) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
        ctx.fillRect(x - 6, y - 4, p.w + 12, 8);
      }

      // Chimney + animated smoke puffs (Vectormon signature charm!)
      const chX = x + p.w - 28;
      ctx.fillStyle = matte ? '#6c4239' : '#7f1d1d';
      ctx.fillRect(chX, bodyTop - 6, 14, roofH + 10);
      ctx.fillStyle = theme.roofTrim;
      ctx.fillRect(chX - 2, bodyTop - 8, 18, 4);
      if (matte) {
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(chX, bodyTop - 6, 14, roofH + 10);
      }
      if (!calm) {
        for (let i = 0; i < 3; i++) {
          const sp = (time * 0.45 + i * 0.33 + (p.seed % 7) * 0.1) % 1;
          ctx.fillStyle = matte ? '#e2e8f0' : 'rgba(241,245,249,0.52)';
          ctx.globalAlpha = matte ? (1 - sp) * 0.65 : (1 - sp) * 0.48;
          ctx.beginPath();
          ctx.arc(chX + 7 + sp * 18, bodyTop - 14 - sp * 32, 4 + sp * 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Masonry / clapboard facade
      ctx.fillStyle = p.tint;
      ctx.fillRect(x, wallY, p.w, wallH);
      ctx.fillStyle = matte ? shadeColor(p.tint, 0.88) : 'rgba(0,0,0,0.09)';
      for (let ly = wallY + 10; ly < y - 6; ly += 10) {
        ctx.fillRect(x, ly, p.w, 2);
      }
      // Stone plinth foundation
      ctx.fillStyle = matte ? '#64696f' : '#475569';
      ctx.fillRect(x, y - 9, p.w, 9);

      // Arched wooden doorway + brass knob
      const dx = x + Math.round(p.w * 0.5 - 10);
      ctx.fillStyle = matte ? '#523420' : '#78350f';
      ctx.fillRect(dx, y - 32, 20, 32);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(dx + 14, y - 16, 3, 3);
      if (matte) {
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(dx, y - 32, 20, 32);
      }

      // Warm lit paned windows + sills + flower boxes
      const winPositions = [x + 14, x + p.w - 36];
      for (const wx of winPositions) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx - 2, wallY + 14, 24, 22);
        ctx.fillStyle = theme.windowLit;
        ctx.fillRect(wx, wallY + 16, 20, 18);
        if (!matte) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(wx + 2, wallY + 18, 6, 4);
        }
        // Mullions
        ctx.fillStyle = matte ? theme.outline : '#78350f';
        ctx.fillRect(wx + 9, wallY + 16, 2, 18);
        ctx.fillRect(wx, wallY + 24, 20, 2);
        // Flower box on non-snow homes
        if (theme.variant !== 'snow_village' && !matte) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(wx - 2, wallY + 34, 24, 5);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(wx, wallY + 31, 20, 4);
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(wx + 3, wallY + 29, 4, 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(wx + 13, wallY + 29, 4, 4);
        }
      }

      // Pitched shingle roof + eave overhang + snow cap on cold biomes
      const roofCol = p.roofTint ?? theme.roofA;
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(x - 10, wallY + 2);
      ctx.lineTo(x + p.w * 0.5, bodyTop);
      ctx.lineTo(x + p.w + 10, wallY + 2);
      ctx.closePath();
      ctx.fill();
      if (theme.variant === 'snow_village' || matte) {
        ctx.fillStyle = matte ? '#eef3f7' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(x - 10, wallY + 2);
        ctx.lineTo(x + p.w * 0.5, bodyTop);
        ctx.lineTo(x + p.w + 10, wallY + 2);
        ctx.lineTo(x + p.w + 2, wallY + 7);
        ctx.lineTo(x + p.w * 0.5, bodyTop + 10);
        ctx.lineTo(x - 2, wallY + 7);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = theme.roofTrim;
      ctx.fillRect(x - 8, wallY, p.w + 16, 4);
      if (matte) {
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, wallY, p.w, wallH);
        ctx.beginPath();
        ctx.moveTo(x - 10, wallY + 2);
        ctx.lineTo(x + p.w * 0.5, bodyTop);
        ctx.lineTo(x + p.w + 10, wallY + 2);
        ctx.closePath();
        ctx.stroke();
      }
      break;
    }

    case 'stall': {
      // Market / ramen stall with striped awning & hanging lanterns
      const top = y - p.h;
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 6, top + 14, 6, p.h - 14);
      ctx.fillRect(x + p.w - 12, top + 14, 6, p.h - 14);
      // Interior warm stall backdrop
      ctx.fillStyle = theme.variant === 'cyber_neon' ? '#0f172a' : '#291508';
      ctx.fillRect(x + 12, top + 18, p.w - 24, p.h - 18);
      // Counter
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 8, y - 22, p.w - 16, 22);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x + 8, y - 24, p.w - 16, 4);
      // Striped awning
      const stripes = 6;
      const sw = p.w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? p.tint : p.roofTint ?? '#f8fafc';
        ctx.fillRect(x + i * sw, top, sw + 1, 18);
      }
      // Hanging warm glowing lanterns
      for (let i = 0; i < 3; i++) {
        const lx = x + 22 + i * ((p.w - 44) / 2);
        ctx.fillStyle = theme.variant === 'cyber_neon' ? theme.secondary : '#fde047';
        ctx.beginPath();
        ctx.ellipse(lx, top + 28, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'windmill': {
      const top = y - p.h;
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.moveTo(x + 14, y);
      ctx.lineTo(x + 28, top + 24);
      ctx.lineTo(x + p.w - 28, top + 24);
      ctx.lineTo(x + p.w - 14, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.roofTint ?? theme.roofA;
      ctx.beginPath();
      ctx.moveTo(x + 22, top + 24);
      ctx.lineTo(x + p.w * 0.5, top);
      ctx.lineTo(x + p.w - 22, top + 24);
      ctx.closePath();
      ctx.fill();
      // Rotating timber sails
      const hx = x + p.w * 0.5;
      const hy = top + 34;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(time * (calm ? 0.25 : 0.75) + p.seed);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-2, 0, 4, 48);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(2, 10, 14, 34);
      }
      ctx.restore();
      break;
    }

    case 'tower': {
      const top = y - p.h;
      ctx.fillStyle = p.tint;
      ctx.fillRect(x, top + 30, p.w, p.h - 30);
      ctx.fillStyle = shadeColor(p.tint, 0.76);
      ctx.fillRect(x + p.w * 0.65, top + 30, p.w * 0.35, p.h - 30);
      ctx.fillStyle = p.roofTint ?? theme.roofA;
      ctx.beginPath();
      ctx.moveTo(x - 6, top + 32);
      ctx.lineTo(x + p.w * 0.5, top);
      ctx.lineTo(x + p.w + 6, top + 32);
      ctx.closePath();
      ctx.fill();
      // Lit lancet windows
      ctx.fillStyle = theme.windowLit;
      ctx.fillRect(x + p.w * 0.5 - 6, top + 48, 12, 22);
      ctx.fillRect(x + p.w * 0.5 - 6, top + 84, 12, 18);
      break;
    }

    case 'deciduous_tree': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(cx - 8, y - p.h * 0.44, 16, p.h * 0.44);
      ctx.fillStyle = '#783f1d';
      ctx.fillRect(cx - 5, y - p.h * 0.44, 5, p.h * 0.44);
      // 3-tier lush Vectormon-style foliage puffs
      ctx.fillStyle = theme.foliageDark;
      ctx.beginPath();
      ctx.arc(cx, y - p.h * 0.62, p.w * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.foliageMid;
      ctx.beginPath();
      ctx.arc(cx - 12, y - p.h * 0.66, p.w * 0.32, 0, Math.PI * 2);
      ctx.arc(cx + 14, y - p.h * 0.64, p.w * 0.3, 0, Math.PI * 2);
      ctx.arc(cx, y - p.h * 0.78, p.w * 0.31, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.foliageLit;
      ctx.beginPath();
      ctx.arc(cx - 8, y - p.h * 0.8, p.w * 0.17, 0, Math.PI * 2);
      ctx.arc(cx + 8, y - p.h * 0.69, p.w * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pine_tree': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(cx - 6, y - 24, 12, 24);
      const tiers = 3;
      for (let t = 0; t < tiers; t++) {
        const ty = y - 20 - t * (p.h * 0.25);
        const tw = (p.w * 0.54) * (1 - t * 0.22);
        const th = p.h * 0.36;
        ctx.fillStyle = t === 0 ? theme.foliageDark : theme.foliageMid;
        ctx.beginPath();
        ctx.moveTo(cx, ty - th);
        ctx.lineTo(cx + tw, ty);
        ctx.lineTo(cx - tw, ty);
        ctx.closePath();
        ctx.fill();
        if (theme.variant === 'snow_village' || matte) {
          ctx.fillStyle = matte ? '#f0f4f7' : '#ffffff';
          ctx.beginPath();
          ctx.moveTo(cx, ty - th);
          ctx.lineTo(cx + tw * 0.52, ty - th * 0.5);
          ctx.lineTo(cx - tw * 0.52, ty - th * 0.5);
          ctx.closePath();
          ctx.fill();
        }
        if (matte) {
          ctx.strokeStyle = theme.outline;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx, ty - th);
          ctx.lineTo(cx + tw, ty);
          ctx.lineTo(cx - tw, ty);
          ctx.closePath();
          ctx.stroke();
        }
      }
      break;
    }

    case 'palm_tree': {
      // Curved checkered Green Hill palm trunk + swaying fronds + coconuts
      const bend = (p.seed % 2 === 0 ? 1 : -1) * 18;
      const topX = x + p.w * 0.5 + bend;
      const topY = y - p.h;
      const segs = 7;
      for (let i = 0; i < segs; i++) {
        const t = i / segs;
        const sx = x + p.w * 0.5 + bend * t * t;
        const sy = y - p.h * t;
        ctx.fillStyle = i % 2 === 0 ? '#78350f' : '#a16207';
        ctx.fillRect(sx - 7, sy - p.h / segs, 14, p.h / segs + 2);
      }
      const sway = calm ? 0 : Math.sin(time * 1.8 + p.seed) * 0.08;
      ctx.save();
      ctx.translate(topX, topY);
      for (let f = -2; f <= 2; f++) {
        const ang = f * 0.52 + sway;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = f === 0 ? '#4ade80' : '#16a34a';
        ctx.beginPath();
        ctx.ellipse(26, 4, 28, 7, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(-5, 6, 5, 0, Math.PI * 2);
      ctx.arc(5, 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'mushroom_giant': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 12, y - p.h * 0.55, 24, p.h * 0.55);
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.ellipse(cx, y - p.h * 0.55, p.w * 0.48, p.h * 0.28, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 16, y - p.h * 0.67, 8, 0, Math.PI * 2);
      ctx.arc(cx + 12, y - p.h * 0.72, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'totem': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 14, y - p.h, 28, p.h);
      const colors = ['#facc15', '#ef4444', '#38bdf8', '#22c55e'];
      for (let i = 0; i < 4; i++) {
        const ty = y - 28 - i * 26;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(cx - 12, ty, 24, 18);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 8, ty + 6, 5, 4);
        ctx.fillRect(cx + 3, ty + 6, 5, 4);
      }
      break;
    }

    case 'waterfall': {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.55)';
      ctx.fillRect(x, y - p.h, p.w, p.h);
      const fallOff = calm ? 0 : (time * 90) % 28;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
      for (let sy = y - p.h + fallOff; sy < y; sy += 28) {
        ctx.fillRect(x + 10, sy, 8, 16);
        ctx.fillRect(x + p.w * 0.55, sy - 10, 10, 18);
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(x + p.w * 0.5, y - 2, p.w * 0.65, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'chemical_tank': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y - p.h, p.w, 14);
      ctx.fillRect(x, y - 16, p.w, 16);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(x + 8, y - p.h + 14, p.w - 16, p.h - 30);
      const level = (p.h - 38) * (0.55 + 0.1 * (calm ? 0 : Math.sin(time * 2 + p.seed)));
      ctx.fillStyle = p.tint;
      ctx.fillRect(x + 10, y - 18 - level, p.w - 20, level);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x + 14, y - p.h + 18, 6, p.h - 38);
      break;
    }

    case 'arch_monument': {
      ctx.fillStyle = p.tint;
      ctx.fillRect(x, y - p.h, 22, p.h);
      ctx.fillRect(x + p.w - 22, y - p.h, 22, p.h);
      ctx.fillRect(x - 10, y - p.h, p.w + 20, 22);
      ctx.fillStyle = theme.secondary;
      ctx.fillRect(x + 18, y - p.h + 6, p.w - 36, 6);
      break;
    }

    case 'shrine': {
      // Grand Torii / pagoda entrance
      ctx.fillStyle = p.tint;
      ctx.fillRect(x + 12, y - p.h + 24, 14, p.h - 24);
      ctx.fillRect(x + p.w - 26, y - p.h + 24, 14, p.h - 24);
      ctx.fillRect(x, y - p.h + 22, p.w, 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 8, y - p.h + 8, p.w + 16, 12);
      ctx.fillStyle = p.roofTint ?? '#facc15';
      ctx.fillRect(x + p.w * 0.5 - 10, y - p.h + 24, 20, 20);
      break;
    }

    case 'ruin_pillar': {
      ctx.fillStyle = p.tint;
      ctx.fillRect(x, y - p.h, p.w, p.h);
      ctx.fillStyle = shadeColor(p.tint, 0.72);
      ctx.fillRect(x + p.w * 0.6, y - p.h, p.w * 0.4, p.h);
      ctx.fillStyle = lightenColor(p.tint, 1.2);
      ctx.fillRect(x - 4, y - 10, p.w + 8, 10);
      break;
    }

    case 'power_pole': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 4, y - p.h, 8, p.h);
      ctx.fillRect(x, y - p.h + 18, p.w, 6);
      ctx.fillRect(x + 4, y - p.h + 38, p.w - 8, 5);
      // Catenary cable draping rightward
      ctx.strokeStyle = 'rgba(15,23,42,0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + p.w, y - p.h + 20);
      ctx.quadraticCurveTo(x + p.w + 90, y - p.h + 52, x + p.w + 190, y - p.h + 20);
      ctx.stroke();
      break;
    }

    case 'banner': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 3, y - p.h, 6, p.h);
      const wave = calm ? 0 : Math.sin(time * 3.4 + p.seed) * 5;
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.moveTo(cx + 3, y - p.h + 8);
      ctx.lineTo(cx + 34, y - p.h + 14 + wave);
      ctx.lineTo(cx + 26, y - p.h + 44 + wave * 0.6);
      ctx.lineTo(cx + 34, y - p.h + 72 + wave);
      ctx.lineTo(cx + 3, y - p.h + 68);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'school_bus': {
      // Iconic matte South Park yellow school bus silhouette!
      ctx.fillStyle = p.tint;
      ctx.fillRect(x, y - p.h, p.w, p.h - 10);
      ctx.fillStyle = '#2d3748';
      for (let wx = x + 12; wx < x + p.w - 28; wx += 22) {
        ctx.fillRect(wx, y - p.h + 10, 16, 14);
      }
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(x + 28, y - 10, 11, 0, Math.PI * 2);
      ctx.arc(x + p.w - 30, y - 10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y - p.h, p.w, p.h - 10);
      break;
    }

    case 'bus_stop': {
      ctx.fillStyle = '#4a5568';
      ctx.fillRect(x + 20, y - p.h, 5, p.h);
      ctx.fillStyle = '#2b6cb0';
      ctx.beginPath();
      ctx.roundRect(x + 8, y - p.h, 28, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#f7fafc';
      ctx.fillRect(x + 13, y - p.h + 6, 18, 4);
      ctx.fillRect(x + 16, y - p.h + 13, 12, 3);
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 8, y - p.h, 28, 22);
      break;
    }

    case 'lamp':
    case 'lantern_post': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 5, y - 8, 10, 8);
      ctx.fillRect(cx - 2.5, y - p.h, 5, p.h - 8);
      const bulbCol = theme.variant === 'cyber_neon' ? theme.accent : '#fef08a';
      if (theme.enableGlow && !matte) {
        const g = ctx.createRadialGradient(cx, y - p.h + 8, 2, cx, y - p.h + 8, calm ? 30 : 42);
        g.addColorStop(0, `${bulbCol}66`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, y - p.h + 8, calm ? 30 : 42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 7, y - p.h - 2, 14, 14);
      ctx.fillStyle = bulbCol;
      ctx.fillRect(cx - 5, y - p.h + 1, 10, 9);
      break;
    }

    case 'brazier': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(cx - 8, y - 16, 16, 16);
      ctx.beginPath();
      ctx.moveTo(cx - 16, y - 34);
      ctx.lineTo(cx + 16, y - 34);
      ctx.lineTo(cx + 10, y - 16);
      ctx.lineTo(cx - 10, y - 16);
      ctx.closePath();
      ctx.fill();
      const flk = calm ? 0 : Math.sin(time * 9 + p.seed) * 4;
      if (theme.enableGlow) {
        const g = ctx.createRadialGradient(cx, y - 42, 2, cx, y - 42, 46);
        g.addColorStop(0, 'rgba(251,146,60,0.45)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, y - 42, 46, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(cx - 10, y - 34);
      ctx.lineTo(cx, y - 56 - flk);
      ctx.lineTo(cx + 10, y - 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(cx - 5, y - 34);
      ctx.lineTo(cx, y - 46 - flk * 0.5);
      ctx.lineTo(cx + 5, y - 34);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'snowman': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(cx, y - 12, 13, 0, Math.PI * 2);
      ctx.arc(cx, y - 28, 10, 0, Math.PI * 2);
      ctx.arc(cx, y - 41, 7, 0, Math.PI * 2);
      ctx.fill();
      if (matte) {
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx - 8, y - 35, 16, 4);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx + 1, y - 42, 7, 3);
      break;
    }

    case 'fence_run': {
      ctx.fillStyle = matte ? '#6b472d' : '#78350f';
      ctx.fillRect(x, y - 19, p.w, 4);
      ctx.fillRect(x, y - 9, p.w, 4);
      for (let fx = x + 4; fx < x + p.w; fx += 22) {
        ctx.fillStyle = matte ? '#825739' : '#92400e';
        ctx.fillRect(fx, y - 26, 6, 26);
        if (matte) {
          ctx.strokeStyle = theme.outline;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(fx, y - 26, 6, 26);
        }
      }
      break;
    }

    case 'signpost': {
      const cx = x + p.w * 0.5;
      ctx.fillStyle = '#451a03';
      ctx.fillRect(cx - 3, y - p.h, 6, p.h);
      ctx.fillStyle = matte ? '#a1744e' : '#b45309';
      ctx.fillRect(cx - 16, y - p.h + 4, 32, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 11, y - p.h + 9, 22, 2);
      ctx.fillRect(cx - 11, y - p.h + 14, 15, 2);
      break;
    }

    case 'bench': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 6, y - 12, 4, 12);
      ctx.fillRect(x + p.w - 10, y - 12, 4, 12);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x, y - 15, p.w, 6);
      ctx.fillRect(x, y - 24, p.w, 5);
      break;
    }

    case 'hydrant': {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 8, y - 20, 12, 20);
      ctx.fillRect(x + 5, y - 14, 18, 5);
      ctx.beginPath();
      ctx.arc(x + 14, y - 20, 6, Math.PI, 0);
      ctx.fill();
      break;
    }

    case 'shrub': {
      ctx.fillStyle = theme.foliageDark;
      ctx.beginPath();
      ctx.arc(x + 14, y - 10, 12, 0, Math.PI * 2);
      ctx.arc(x + 28, y - 10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.foliageMid;
      ctx.beginPath();
      ctx.arc(x + 21, y - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'flowers': {
      const cols = ['#fb7185', '#fde047', '#f472b6', '#ffffff', '#60a5fa'];
      for (let i = 0; i < 4; i++) {
        const fx = x + i * 9;
        ctx.fillStyle = theme.foliageMid;
        ctx.fillRect(fx + 2, y - 10, 2, 10);
        ctx.fillStyle = cols[(p.seed + i) % cols.length];
        ctx.beginPath();
        ctx.arc(fx + 3, y - 12, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'steam_vent': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 4, y - 12, 20, 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 2, y - 15, 24, 4);
      if (!calm) {
        for (let i = 0; i < 2; i++) {
          const sp = (time * 0.9 + i * 0.5 + (p.seed % 5) * 0.2) % 1;
          ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
          ctx.globalAlpha = (1 - sp) * 0.5;
          ctx.beginPath();
          ctx.arc(x + 14 + Math.sin(time * 2 + i) * 5, y - 18 - sp * 42, 5 + sp * 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      break;
    }

    case 'rock':
    default: {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 6, y - 18);
      ctx.lineTo(x + 22, y - 22);
      ctx.lineTo(x + 34, y - 10);
      ctx.lineTo(x + 36, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(x + 6, y - 18);
      ctx.lineTo(x + 22, y - 22);
      ctx.lineTo(x + 16, y - 10);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Textured Ground Deck, Architectural Platforms & Support Struts
// ---------------------------------------------------------------------------

export function drawStageGround(
  ctx: CanvasRenderingContext2D,
  theme: StageArtTheme,
  floorY: number,
  stageWidth: number,
  camX: number,
  viewW: number,
): void {
  const startX = Math.max(0, Math.floor((camX - 128) / 128) * 128);
  const endX = Math.min(stageWidth + 128, camX + viewW + 192);
  const tileCanvas = getGroundTileCanvas(theme);

  if (tileCanvas) {
    for (let tx = startX; tx < endX; tx += 128) {
      ctx.drawImage(tileCanvas, tx, floorY);
    }
  } else {
    ctx.fillStyle = theme.groundBody;
    ctx.fillRect(startX, floorY, endX - startX, 240);
    ctx.fillStyle = theme.groundCap;
    ctx.fillRect(startX, floorY, endX - startX, 14);
  }

  // Fill deep below tile stamp height
  ctx.fillStyle = shadeColor(theme.groundBody, 0.72);
  ctx.fillRect(startX, floorY + 190, endX - startX, 180);

  // Crisp subtle edge accent on non-matte stages
  if (theme.enableGlow) {
    ctx.save();
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(startX, floorY, endX - startX, 3);
    ctx.restore();
  }
}

export function drawStagePlatform(
  ctx: CanvasRenderingContext2D,
  plat: PlatformSegment,
  theme: StageArtTheme,
  floorY: number,
): void {
  const matte = theme.mattePaper;
  const x = plat.x;
  const y = plat.y;
  const w = plat.w;
  const h = plat.h;

  // Support pillars / diagonal steel truss when close enough to ground
  const dropH = floorY - (y + h);
  if (dropH > 8 && dropH < 210) {
    const pillarCol = matte ? '#6c5a4b' : shadeColor(theme.platShade, 0.85);
    ctx.fillStyle = pillarCol;
    ctx.fillRect(x + 12, y + h, 10, dropH);
    ctx.fillRect(x + w - 22, y + h, 10, dropH);
    if (w >= 240) {
      ctx.fillRect(x + w * 0.5 - 5, y + h, 10, dropH);
    }
    if (!matte && (theme.variant === 'cyber_neon' || theme.variant === 'chemical_plant')) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 22, y + h);
      ctx.lineTo(x + 22 + Math.min(34, dropH), y + h + Math.min(34, dropH));
      ctx.moveTo(x + w - 22, y + h);
      ctx.lineTo(x + w - 22 - Math.min(34, dropH), y + h + Math.min(34, dropH));
      ctx.stroke();
    }
  } else if (dropH >= 210) {
    // Decorative floating underside bracket/taper
    ctx.fillStyle = theme.platShade;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h);
    ctx.lineTo(x + w - 8, y + h);
    ctx.lineTo(x + w - 22, y + h + 12);
    ctx.lineTo(x + 22, y + h + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Main body
  ctx.fillStyle = theme.platBody;
  ctx.fillRect(x, y, w, h);

  // Subtle vertical masonry / steel seams
  ctx.fillStyle = matte ? shadeColor(theme.platBody, 0.86) : 'rgba(0,0,0,0.22)';
  for (let sx = x + 32; sx < x + w - 8; sx += 32) {
    ctx.fillRect(sx, y + 6, 2, h - 6);
  }

  // Underside shadow fascia
  ctx.fillStyle = theme.platShade;
  ctx.fillRect(x, y + h - 6, w, 6);

  // Biome-specific top cap
  ctx.fillStyle = theme.platTop;
  ctx.fillRect(x - 2, y, w + 4, 6);
  if (!matte) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x - 2, y, w + 4, 2);
  }

  // Hanging icicles on Frostpine Village platforms!
  if (theme.variant === 'snow_village') {
    ctx.fillStyle = '#bae6fd';
    for (let ix = x + 14; ix < x + w - 14; ix += 26) {
      const ih = 8 + ((ix * 7) % 10);
      ctx.beginPath();
      ctx.moveTo(ix - 4, y + h);
      ctx.lineTo(ix, y + h + ih);
      ctx.lineTo(ix + 4, y + h);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (matte) {
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
}

// ---------------------------------------------------------------------------
// Atmospheric Biome Weather Overlay (Calm & Matte Safe)
// ---------------------------------------------------------------------------

export function drawStageWeather(
  ctx: CanvasRenderingContext2D,
  theme: StageArtTheme,
  camX: number,
  w: number,
  h: number,
  time: number,
  reducedFlashing: boolean,
): void {
  if (theme.weatherKind === 'none') return;
  const calm = reducedFlashing;
  const count = calm ? Math.max(8, Math.floor(theme.weatherDensity * 0.5)) : theme.weatherDensity;
  const speedScale = calm ? 0.45 : 1;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 97.3;
    if (theme.weatherKind === 'rain') {
      const rx = (((seed * 5.7 - camX * 0.35 - time * 140 * speedScale) % w) + w) % w;
      const ry = (((seed * 3.9 + time * 420 * speedScale) % h) + h) % h;
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = calm ? 0.14 : 0.24;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 18);
      ctx.stroke();
    } else if (theme.weatherKind === 'digital') {
      const dx = (((seed * 6.3 - camX * 0.28) % w) + w) % w;
      const dy = (((seed * 4.1 + time * 150 * speedScale) % h) + h) % h;
      ctx.fillStyle = '#4ade80';
      ctx.globalAlpha = calm ? 0.18 : 0.32;
      ctx.fillRect(dx, dy, 2.2, 12);
    } else if (theme.weatherKind === 'snow') {
      const sx = (((seed * 4.3 - camX * 0.2 + Math.sin(time * 1.3 + i) * 18) % w) + w) % w;
      const sy = (((seed * 3.7 + time * 46 * speedScale) % h) + h) % h;
      ctx.fillStyle = theme.mattePaper ? '#f8fafc' : '#e0f2fe';
      ctx.globalAlpha = theme.mattePaper ? 0.65 : 0.55;
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.weatherKind === 'embers') {
      const ex = (((seed * 5.1 - camX * 0.25 + Math.sin(time * 2 + i) * 14) % w) + w) % w;
      const ey = (((seed * 3.3 - time * 58 * speedScale) % h) + h) % h;
      ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
      ctx.globalAlpha = calm ? 0.35 : 0.45 + 0.3 * Math.sin(time * 3 + i);
      ctx.fillRect(ex, ey, 3, 3);
    } else if (theme.weatherKind === 'petals') {
      const px = (((seed * 5.9 - camX * 0.24 + time * 24 * speedScale) % w) + w) % w;
      const py = (((seed * 4.3 + time * 34 * speedScale + Math.sin(time * 1.8 + i) * 12) % h) + h) % h;
      ctx.fillStyle = i % 2 === 0 ? '#fda4af' : '#fef08a';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(px, py, 3.6, 2, time * 1.5 + i, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.weatherKind === 'steam') {
      const tx = (((seed * 6.7 - camX * 0.22 + time * 14 * speedScale) % w) + w) % w;
      const ty = (((seed * 4.7 - time * 26 * speedScale) % h) + h) % h;
      ctx.fillStyle = i % 3 === 0 ? '#e879f9' : '#cbd5e1';
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.arc(tx, ty, 8 + (i % 4) * 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // fireflies / stars
      const fx = (((seed * 5.2 - camX * 0.2 + Math.sin(time * 1.1 + i) * 20) % w) + w) % w;
      const fy = (((seed * 3.8 + Math.cos(time * 0.9 + i) * 16) % h) + h) % h;
      ctx.fillStyle = theme.weatherKind === 'stars' ? theme.accent : '#fef08a';
      ctx.globalAlpha = calm ? 0.32 : 0.25 + 0.55 * Math.max(0, Math.sin(time * 2.8 + i));
      ctx.fillRect(fx, fy, 2.5, 2.5);
    }
  }
  ctx.restore();
}

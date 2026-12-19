import type {
  HazardDef,
  PlatformDef,
  StageArchitectureKind,
  StageConfig,
  StageLightAnchor,
  StageLightAnchorKind,
} from './types';

export interface JsonStageSpec {
  name: string;
  stageNumber?: number;
  themeIndex?: number;
  arenaWidth?: number;
  arenaHeight?: number;
  floorY?: number;
  architecture?: StageArchitectureKind;
  platforms?: Array<{ x: number; y: number; w: number; h: number; oneWay?: boolean }>;
  hazards?: Array<{ x: number; y: number; w: number; interval: number; damage: number }>;
  lightAnchors?: Array<{
    x: number;
    y: number;
    color: string | number;
    radius?: number;
    intensity?: number;
    kind: StageLightAnchorKind;
    phase?: number;
  }>;
  palette?: Partial<{
    name: string;
    bgTop: string | number;
    bgBottom: string | number;
    gridColor: string | number;
    pillarColor: string | number;
    floorColor: string | number;
    platformFill: string | number;
    platformStroke: string | number;
    hazardColor: string | number;
    accent: string | number;
  }>;
}

const VALID_ARCH = new Set<StageArchitectureKind>([
  'dojo',
  'foundry',
  'spire',
  'citadel',
  'sanctum',
  'souls',
  'cyberpunk',
  'matrix',
  'dragon_ball',
  'south_park',
  'arena',
]);

const VALID_ANCHOR_KINDS = new Set<StageLightAnchorKind>([
  'lantern',
  'brazier',
  'neon_sign',
  'coil',
  'ember_vent',
  'sky_flare',
]);

function parseHexColor(val: string | number | undefined, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(0, Math.min(0xffffff, Math.floor(val)));
  }
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/^#|^0x/i, '');
    if (/^[0-9a-f]{6}$/i.test(cleaned)) {
      return Number.parseInt(cleaned, 16);
    }
  }
  return fallback;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(min, Math.min(max, val))
    : fallback;
}

/**
 * Safely parse and validate a data-driven JSON arena spec into a runtime StageConfig.
 * Returns null if the JSON is malformed so callers always fall back to built-in stages.
 */
export function parseJsonStageSpec(raw: unknown, fallbackStage: StageConfig): StageConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const spec = raw as Partial<JsonStageSpec>;
  const name = typeof spec.name === 'string' && spec.name.trim() ? spec.name.trim().slice(0, 64) : null;
  if (!name) return null;

  const arenaWidth = clampNum(spec.arenaWidth, 800, 2400, fallbackStage.arenaWidth);
  const arenaHeight = clampNum(spec.arenaHeight, 500, 1200, fallbackStage.arenaHeight);
  const floorY = clampNum(spec.floorY, 320, arenaHeight - 40, fallbackStage.floorY);

  const platforms: PlatformDef[] = Array.isArray(spec.platforms)
    ? spec.platforms
        .slice(0, 16)
        .map((p) => ({
          x: clampNum(p?.x, -200, arenaWidth, 100),
          y: clampNum(p?.y, 80, floorY - 24, floorY - 140),
          w: clampNum(p?.w, 48, arenaWidth, 240),
          h: clampNum(p?.h, 10, 64, 16),
          oneWay: typeof p?.oneWay === 'boolean' ? p.oneWay : true,
        }))
    : fallbackStage.platforms;

  const hazards: HazardDef[] = Array.isArray(spec.hazards)
    ? spec.hazards
        .slice(0, 12)
        .map((h) => ({
          x: clampNum(h?.x, 0, arenaWidth, 200),
          y: clampNum(h?.y, 80, floorY, floorY),
          w: clampNum(h?.w, 24, 480, 96),
          interval: clampNum(h?.interval, 1.5, 16, 4.5),
          damage: clampNum(h?.damage, 1, 80, 14),
        }))
    : fallbackStage.hazards;

  const lightAnchors: StageLightAnchor[] | undefined = Array.isArray(spec.lightAnchors)
    ? spec.lightAnchors
        .slice(0, 16)
        .filter((a): a is NonNullable<typeof a> => Boolean(a && VALID_ANCHOR_KINDS.has(a.kind)))
        .map((a, idx) => ({
          x: clampNum(a.x, -200, arenaWidth + 200, 200),
          y: clampNum(a.y, 0, floorY + 20, floorY - 140),
          color: parseHexColor(a.color, fallbackStage.palette.accent),
          radius: clampNum(a.radius, 12, 220, 48),
          intensity: clampNum(a.intensity, 0.1, 1.2, 0.7),
          kind: a.kind,
          phase: clampNum(a.phase, 0, Math.PI * 2, idx * 0.9),
        }))
    : undefined;

  const p = spec.palette ?? {};
  const fb = fallbackStage.palette;

  return {
    ...fallbackStage,
    title: name,
    stageNumber: Math.floor(clampNum(spec.stageNumber, 1, 999, fallbackStage.stageNumber)),
    themeIndex: Math.floor(clampNum(spec.themeIndex, 0, 20, fallbackStage.themeIndex)),
    arenaWidth,
    arenaHeight,
    floorY,
    platforms,
    hazards,
    architecture:
      spec.architecture && VALID_ARCH.has(spec.architecture)
        ? spec.architecture
        : fallbackStage.architecture,
    lightAnchors,
    palette: {
      name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 48) : fb.name,
      bgTop: parseHexColor(p.bgTop, fb.bgTop),
      bgBottom: parseHexColor(p.bgBottom, fb.bgBottom),
      gridColor: parseHexColor(p.gridColor, fb.gridColor),
      pillarColor: parseHexColor(p.pillarColor, fb.pillarColor),
      floorColor: parseHexColor(p.floorColor, fb.floorColor),
      platformFill: parseHexColor(p.platformFill, fb.platformFill),
      platformStroke: parseHexColor(p.platformStroke, fb.platformStroke),
      hazardColor: parseHexColor(p.hazardColor, fb.hazardColor),
      accent: parseHexColor(p.accent, fb.accent),
    },
  };
}

/** Fetch and validate a relative JSON stage file (`./assets/stages/<name>.json`). */
export async function loadJsonStage(
  relativeUrl: string,
  fallbackStage: StageConfig,
): Promise<StageConfig | null> {
  try {
    const safeUrl = relativeUrl.startsWith('./') || relativeUrl.startsWith('/')
      ? relativeUrl
      : `./${relativeUrl}`;
    const res = await fetch(safeUrl);
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return parseJsonStageSpec(data, fallbackStage);
  } catch {
    return null;
  }
}

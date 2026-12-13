import type { HazardDef, PlatformDef, StageConfig, StagePalette } from './types';

export const STAGE_THEMES: StagePalette[] = [
  {
    name: 'Ash Ink Dojo',
    bgTop: 0x0e1015,
    bgBottom: 0x171a22,
    gridColor: 0x252a36,
    pillarColor: 0x1b1f29,
    floorColor: 0x1e222d,
    platformFill: 0x262b38,
    platformStroke: 0x94a3b8,
    accent: 0xef4444,
    hazardColor: 0xf97316,
  },
  {
    name: 'Dusk Foundry',
    bgTop: 0x131015,
    bgBottom: 0x1f1918,
    gridColor: 0x2d2422,
    pillarColor: 0x231b1a,
    floorColor: 0x241d1c,
    platformFill: 0x312725,
    platformStroke: 0xf59e0b,
    accent: 0xf59e0b,
    hazardColor: 0xff4500,
  },
  {
    name: 'Storm Spire',
    bgTop: 0x09111c,
    bgBottom: 0x112033,
    gridColor: 0x1c314a,
    pillarColor: 0x142438,
    floorColor: 0x152538,
    platformFill: 0x1b3048,
    platformStroke: 0x38bdf8,
    accent: 0x38bdf8,
    hazardColor: 0x22d3ee,
  },
  {
    name: 'Crimson Citadel',
    bgTop: 0x140b10,
    bgBottom: 0x221019,
    gridColor: 0x361926,
    pillarColor: 0x26121b,
    floorColor: 0x26131c,
    platformFill: 0x351a27,
    platformStroke: 0xf43f5e,
    accent: 0xf43f5e,
    hazardColor: 0xfb7185,
  },
  {
    name: 'Void Sanctum',
    bgTop: 0x0b0e17,
    bgBottom: 0x131a29,
    gridColor: 0x1e293d,
    pillarColor: 0x161f30,
    floorColor: 0x172030,
    platformFill: 0x1e2c40,
    platformStroke: 0x10b981,
    accent: 0x10b981,
    hazardColor: 0x34d399,
  },
];

export const ARENA_WIDTH = 1360;
export const ARENA_HEIGHT = 760;
export const FLOOR_Y = 636;

export function buildSurvivalStage(): StageConfig {
  const palette = STAGE_THEMES[0];
  const platforms: PlatformDef[] = [
    { x: 180, y: 498, w: 260, h: 14, oneWay: true },
    { x: 920, y: 498, w: 260, h: 14, oneWay: true },
    { x: 520, y: 392, w: 320, h: 14, oneWay: true },
  ];

  return {
    stageNumber: 1,
    themeIndex: 0,
    title: 'Colosseum Vector',
    palette,
    arenaWidth: ARENA_WIDTH,
    arenaHeight: ARENA_HEIGHT,
    floorY: FLOOR_Y,
    platforms,
    hazards: [],
    enemyCount: 0,
    hasBoss: false,
  };
}

export function buildStoryStage(stageNumber: number): StageConfig {
  const themeIndex = (stageNumber - 1) % STAGE_THEMES.length;
  const palette = STAGE_THEMES[themeIndex];
  const layoutVariant = (stageNumber - 1) % 4;

  let platforms: PlatformDef[] = [];
  let hazards: HazardDef[] = [];

  if (layoutVariant === 0) {
    // Classic dojo twin flanks + high center beam
    platforms = [
      { x: 170, y: 500, w: 250, h: 14, oneWay: true },
      { x: 940, y: 500, w: 250, h: 14, oneWay: true },
      { x: 530, y: 388, w: 300, h: 14, oneWay: true },
    ];
  } else if (layoutVariant === 1) {
    // Stepped foundry gantries + edge thermal vents
    platforms = [
      { x: 120, y: 515, w: 220, h: 14, oneWay: true },
      { x: 420, y: 430, w: 220, h: 14, oneWay: true },
      { x: 720, y: 430, w: 220, h: 14, oneWay: true },
      { x: 1020, y: 515, w: 220, h: 14, oneWay: true },
    ];
    hazards = [
      { x: 260, y: FLOOR_Y, w: 120, damage: 12, interval: 4.5 },
      { x: 980, y: FLOOR_Y, w: 120, damage: 12, interval: 4.5 },
    ];
  } else if (layoutVariant === 2) {
    // Spire ascending center tower + outer perches
    platforms = [
      { x: 470, y: 515, w: 420, h: 14, oneWay: true },
      { x: 140, y: 410, w: 240, h: 14, oneWay: true },
      { x: 980, y: 410, w: 240, h: 14, oneWay: true },
      { x: 560, y: 305, w: 240, h: 14, oneWay: true },
    ];
  } else {
    // Citadel dual battlements + center floor vent
    platforms = [
      { x: 190, y: 465, w: 310, h: 14, oneWay: true },
      { x: 860, y: 465, w: 310, h: 14, oneWay: true },
      { x: 550, y: 355, w: 260, h: 14, oneWay: true },
    ];
    hazards = [
      { x: 590, y: FLOOR_Y, w: 180, damage: 14, interval: 4.0 },
    ];
  }

  const hasBoss = stageNumber % 3 === 0;
  const enemyCount = hasBoss
    ? 4 + Math.min(8, Math.floor(stageNumber * 0.9))
    : 5 + Math.min(14, Math.floor(stageNumber * 1.4));

  const cycle = Math.floor((stageNumber - 1) / STAGE_THEMES.length) + 1;
  const title = cycle > 1 ? `${palette.name} II${'I'.repeat(Math.min(3, cycle - 2))}` : palette.name;

  return {
    stageNumber,
    themeIndex,
    title,
    palette,
    arenaWidth: ARENA_WIDTH,
    arenaHeight: ARENA_HEIGHT,
    floorY: FLOOR_Y,
    platforms,
    hazards,
    enemyCount,
    hasBoss,
  };
}

export function buildPvpStage(themeIndex: number): StageConfig {
  const safeIdx = ((themeIndex % STAGE_THEMES.length) + STAGE_THEMES.length) % STAGE_THEMES.length;
  const palette = STAGE_THEMES[safeIdx];
  const platforms: PlatformDef[] = [
    { x: 180, y: 500, w: 250, h: 14, oneWay: true },
    { x: 930, y: 500, w: 250, h: 14, oneWay: true },
    { x: 530, y: 392, w: 300, h: 14, oneWay: true },
  ];

  return {
    stageNumber: 1,
    themeIndex: safeIdx,
    title: palette.name,
    palette,
    arenaWidth: ARENA_WIDTH,
    arenaHeight: ARENA_HEIGHT,
    floorY: FLOOR_Y,
    platforms,
    hazards: [],
    enemyCount: 0,
    hasBoss: false,
  };
}


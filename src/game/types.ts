import type { DraftOption } from './perks';

export type GameMode =
  | 'survival'
  | 'story'
  | 'roguelike'
  | 'coop_survival'
  | 'coop_story'
  | 'coop_roguelike'
  | 'pvp';

export type FighterColorId = 'cyan' | 'red' | 'green' | 'yellow' | 'violet' | 'orange';

export interface FighterColorOption {
  id: FighterColorId;
  name: string;
  hex: string;
  primaryHex: number;
  neonHex: number;
  softHex: number;
}

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'DRAFT_PICK'
  | 'STAGE_CLEAR'
  | 'ROUND_OVER'
  | 'GAME_OVER';

export type EnemyArchetype = 'rusher' | 'brute' | 'striker' | 'boss';

export type PickupType = 'heal' | 'maxhp' | 'dmg' | 'armor' | 'xp';

export type FighterAction =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'dash'
  | 'block'
  | 'light1'
  | 'light2'
  | 'light3'
  | 'heavy'
  | 'airSlam'
  | 'special'
  | 'hitstun'
  | 'windup'
  | 'downed';

export interface RunModifiers {
  damageFlat: number;
  damageMult: number;
  maxHpFlat: number;
  armorPct: number;
  armorFlat: number;
  moveSpeedMult: number;
  critChance: number;
  lifestealOnKill: number;
}

export interface MoveSpec {
  id: FighterAction;
  label: string;
  startup: number;
  active: number;
  recovery: number;
  damageMult: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  rangeX: number;
  rangeY: number;
  offsetX: number;
  offsetY: number;
  lungeVx: number;
  launches?: boolean;
  isArea?: boolean;
  energyGain: number;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  damage: number;
  interval: number;
}

export interface StagePalette {
  name: string;
  bgTop: number;
  bgBottom: number;
  gridColor: number;
  pillarColor: number;
  floorColor: number;
  platformFill: number;
  platformStroke: number;
  accent: number;
  hazardColor: number;
}

export interface StageConfig {
  stageNumber: number;
  themeIndex: number;
  title: string;
  palette: StagePalette;
  arenaWidth: number;
  arenaHeight: number;
  floorY: number;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  enemyCount: number;
  hasBoss: boolean;
}

export interface BossHudInfo {
  name: string;
  hp: number;
  maxHp: number;
}

export interface PlayerHudInfo {
  slot: 1 | 2;
  nickname?: string;
  colorHex: string;
  colorName: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  baseDamage: number;
  armorPct: number;
  evasionPct: number;
  critChancePct: number;
  cursePct: number;
  downed: boolean;
  bleedoutRemaining: number;
  reviveProgress: number;
  pvpWins: number;
  lastPickupLabel: string | null;
  perkCount: number;
}

export interface DraftPromptState {
  playerSlot: 1 | 2;
  playerColorHex: string;
  playerColorName: string;
  level: number;
  options: DraftOption[];
}

export interface RunOptions {
  mode: GameMode;
  p1Color: FighterColorId;
  p2Color: FighterColorId;
  pvpRoundsToWin: number;
  pvpThemeIndex: number;
}

export interface HudSnapshot {
  gameState: GameState;
  mode: GameMode;
  players: PlayerHudInfo[];
  combo: number;
  comboTimerRatio: number;
  maxCombo: number;
  kills: number;
  score: number;
  elapsedSeconds: number;
  waveOrStage: number;
  stageTitle: string;
  enemiesRemaining: number;
  boss: BossHudInfo | null;
  pvpRound: number;
  pvpRoundsToWin: number;
  roundWinnerSlot: 1 | 2 | null;
  xp: number;
  xpToNext: number;
  level: number;
  draftPrompt: DraftPromptState | null;
  draftWaitingSlot?: 1 | 2 | null;
}

export interface RunSummary {
  mode: GameMode;
  kills: number;
  score: number;
  maxCombo: number;
  elapsedSeconds: number;
  waveOrStage: number;
  stageTitle: string;
  finalDamage: number;
  finalMaxHp: number;
  finalArmorPct: number;
  finalLevel?: number;
  isNewBestScore: boolean;
  isNewBestProgress: boolean;
  pvpWinnerSlot?: 1 | 2;
  pvpWins?: [number, number];
  p1ColorName?: string;
  p2ColorName?: string;
}

export interface LocalRecords {
  survivalBestTime: number;
  survivalBestKills: number;
  survivalBestWave: number;
  survivalBestScore: number;
  storyBestStage: number;
  storyBestKills: number;
  storyBestScore: number;
  roguelikeBestStage: number;
  roguelikeBestLevel: number;
  roguelikeBestScore: number;
  bestCombo: number;
  lifetimeKills: number;
  muted: boolean;
  p1Color: FighterColorId;
  p2Color: FighterColorId;
}

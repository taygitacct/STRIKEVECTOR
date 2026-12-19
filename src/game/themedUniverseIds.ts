import type { ThemedUniverseId } from './types';

export const THEMED_UNIVERSE_IDS: readonly ThemedUniverseId[] = [
  'homestar',
  'dragon_ball',
  'matrix',
  'playstation',
  'nintendo',
  'xbox',
  'cyberpunk',
  'one_piece',
  'sega_genesis',
  'jujutsu_kaisen',
  'demon_slayer',
  'chainsaw_man',
  'hazbin_hotel',
  'hades',
  'hollow_knight',
  'jojo',
  'bleach',
  'arcane',
  'doom',
] as const;

const THEMED_UNIVERSE_ID_SET = new Set<string>(THEMED_UNIVERSE_IDS);

export function isThemedUniverseMode(mode: string): mode is ThemedUniverseId {
  return THEMED_UNIVERSE_ID_SET.has(mode);
}

/**
 * Project G-COMMAND (Mobile Suit Command) — Versioned Save & Gunpla Schema (M0.4)
 * (`src/gundam/gundamSave.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Storage Key: `strikevector_gundam_save_v1`
 * Includes:
 * - Versioned envelope (`schemaVersion: 1`) with corrupt-data recovery & migration hook
 * - Release-order campaign timeline unlocks (`uc` starter, ready for `fc -> as`)
 * - Scenario records & S/A/B/C rank grading
 * - Pilot roster progression (Level, XP, Sorties, Kills)
 * - Gundam Breaker 4-inspired modular Gunpla parts, EX mastery, paint loadout,
 *   and deterministic Part Synthesis (`synthesizeParts`)
 */

import { GUNDAM_SCENARIOS, GUNDAM_TIMELINES, GUNDAM_UNITS } from './gundamCatalog.ts';
import type {
  GundamFactionPalette,
  GundamSocketSlot,
  GundamTimelineId,
} from './gundamTypes.ts';

export const GUNDAM_SAVE_STORAGE_KEY = 'strikevector_gundam_save_v1';
export const GUNDAM_SAVE_SCHEMA_VERSION = 1;
export const GUNPLA_PART_MAX_LEVEL = 50;
export const GET_GAUGE_MAX = 100;
export const GET_GAUGE_PER_HERO_KILL = 25;
export const GET_GAUGE_VICTORY_BONUS = 20;

/** Featured unlockable suit linked to each UC 1979 theater's GET Gauge. */
export const SCENARIO_FEATURED_GET_UNIT: Readonly<Record<string, string>> = {
  uc_side_7: 'zeon_char_zaku',
  uc_battle_of_loum: 'eff_white_base',
  uc_operation_odessa: 'zeon_gouf',
};

export type GundamScenarioRank = 'S' | 'A' | 'B' | 'C';

export type GundamPartRarity = 'common' | 'rare' | 'epic' | 'prototype';

export interface GundamPartAffix {
  readonly id: 'hp_pct' | 'armor_flat' | 'en_pct' | 'beam_dmg_pct' | 'boost_speed_pct' | 'stagger_pct';
  readonly value: number;
}

export type GundamBridgeSeat =
  | 'captain'
  | 'helm'
  | 'comms'
  | 'navigation'
  | 'maintenance'
  | 'guest';

export const ALL_BRIDGE_SEATS: readonly GundamBridgeSeat[] = [
  'captain',
  'helm',
  'comms',
  'navigation',
  'maintenance',
  'guest',
];

export interface GundamDispatchRecord {
  readonly dispatchId: string;
  readonly missionId: string;
  readonly unitId: string;
  readonly pilotId: string;
  readonly startedAtMs: number;
  readonly durationMs: number;
  claimed: boolean;
}

export interface GundamPartInstance {
  readonly instanceId: string;
  readonly partId: string;
  readonly sourceUnitId: string;
  readonly slot: GundamSocketSlot;
  rarity: GundamPartRarity;
  level: number;
  xp: number;
  readonly affixes: GundamPartAffix[];
  readonly exSkillId: string | null;
  customPaintHex: string | null;
  masteryXp: number;
  mastered: boolean;
}

export interface GundamGunplaLoadout {
  readonly loadoutId: string;
  name: string;
  baseUnitId: string;
  parts: Record<GundamSocketSlot, string | null>;
  builderParts: string[];
  equippedExSkillIds: string[];
  equippedCartridges: string[];
  paint: {
    primary: string;
    secondary: string;
    accent: string;
    visor: string;
  };
  updatedAtMs: number;
}

export interface GundamPilotRecord {
  readonly pilotId: string;
  readonly name: string;
  readonly timelineId: GundamTimelineId;
  level: number;
  xp: number;
  sorties: number;
  kills: number;
}

export interface GundamScenarioRecord {
  readonly scenarioId: string;
  bestRank: GundamScenarioRank;
  bestTimeSec: number;
  bestIntegrityPct: number;
  highScore: number;
  clears: number;
}

export interface GundamSaveDataV1 {
  schemaVersion: 1;
  credits: number;
  alloyBank: number;
  totalVictories: number;
  totalKills: number;
  totalFpsHeroKills: number;
  unlockedTimelines: GundamTimelineId[];
  unlockedUnits: string[];
  getGauges: Record<string, number>;
  completedScenarios: Record<string, GundamScenarioRecord>;
  pilots: Record<string, GundamPilotRecord>;
  partsInventory: GundamPartInstance[];
  loadouts: GundamGunplaLoadout[];
  activeLoadoutId: string;
  activePilotId: string;
  masteredExSkills: string[];
  ownedCartridges: string[];
  bridgeCrew: Record<GundamBridgeSeat, string | null>;
  dispatches: GundamDispatchRecord[];
  updatedAtMs: number;
}

export interface GundamStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface GundamScenarioSummaryInput {
  readonly scenarioId: string;
  readonly victory: boolean;
  readonly elapsedSec: number;
  readonly parTimeSec: number;
  readonly colonyIntegrityPct: number;
  readonly kills: number;
  readonly fpsHeroKills: number;
  readonly salvageEarned: number;
  readonly pilotId?: string;
  readonly pilotXpMult?: number;
  readonly featuredUnitId?: string;
  readonly getPointsEarned?: number;
}

export interface GundamSortieRewardSummary {
  readonly rank: GundamScenarioRank;
  readonly featuredUnitId: string | null;
  readonly getPrev: number;
  readonly getNext: number;
  readonly unlockedUnitNow: string | null;
  readonly lootPart: GundamPartInstance | null;
}

export interface GundamPartStats {
  readonly hpBonus: number;
  readonly armorBonus: number;
  readonly enBonus: number;
  readonly powerScore: number;
}

export interface GundamSynthesisResult {
  readonly ok: boolean;
  readonly reason?: string;
  readonly gpCost: number;
  readonly xpGained: number;
  readonly levelsGained: number;
  readonly rarityUpgraded: boolean;
}

const VALID_TIMELINE_IDS = new Set<string>(GUNDAM_TIMELINES.map((t) => t.id));
const VALID_SCENARIO_IDS = new Set<string>(GUNDAM_SCENARIOS.map((s) => s.id));
const VALID_UNIT_IDS = new Set<string>(Object.keys(GUNDAM_UNITS));

const ALL_SLOTS: readonly GundamSocketSlot[] = [
  'head',
  'torso',
  'left_arm',
  'right_arm',
  'legs',
  'backpack',
  'left_weapon',
  'right_weapon',
  'shield',
];

const RARITY_ORDER: readonly GundamPartRarity[] = ['common', 'rare', 'epic', 'prototype'];
const RARITY_BASE_MULT: Readonly<Record<GundamPartRarity, number>> = {
  common: 1.0,
  rare: 1.22,
  epic: 1.5,
  prototype: 1.85,
};
const RARITY_XP_WORTH: Readonly<Record<GundamPartRarity, number>> = {
  common: 60,
  rare: 135,
  epic: 280,
  prototype: 520,
};
const RANK_ORDER: Readonly<Record<GundamScenarioRank, number>> = {
  C: 1,
  B: 2,
  A: 3,
  S: 4,
};

function xpRequiredForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 45;
}

function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val);
}

function clampFinite(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function getDefaultStorage(): GundamStorageLike | null {
  try {
    const ls = (globalThis as { localStorage?: GundamStorageLike }).localStorage;
    if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') {
      return ls;
    }
  } catch {
    return null;
  }
  return null;
}

/** Build the default starter UC 1979 save profile & RX-78-2 Gunpla loadout. */
export function createDefaultGundamSave(nowMs = Date.now()): GundamSaveDataV1 {
  const rx78 = GUNDAM_UNITS.eff_rx78_2!;
  const starterParts: GundamPartInstance[] = [
    {
      instanceId: 'part_rx78_head_1',
      partId: rx78.sockets.head,
      sourceUnitId: 'eff_rx78_2',
      slot: 'head',
      rarity: 'rare',
      level: 1,
      xp: 0,
      affixes: [{ id: 'stagger_pct', value: 4 }],
      exSkillId: 'ex_head_vulcans',
      customPaintHex: null,
      masteryXp: 40,
      mastered: false,
    },
    {
      instanceId: 'part_rx78_torso_1',
      partId: rx78.sockets.torso,
      sourceUnitId: 'eff_rx78_2',
      slot: 'torso',
      rarity: 'rare',
      level: 1,
      xp: 0,
      affixes: [{ id: 'hp_pct', value: 5 }],
      exSkillId: 'ex_core_block',
      customPaintHex: null,
      masteryXp: 25,
      mastered: false,
    },
    {
      instanceId: 'part_rx78_arm_l_1',
      partId: rx78.sockets.leftArm,
      sourceUnitId: 'eff_rx78_2',
      slot: 'left_arm',
      rarity: 'common',
      level: 1,
      xp: 0,
      affixes: [{ id: 'armor_flat', value: 2 }],
      exSkillId: null,
      customPaintHex: null,
      masteryXp: 0,
      mastered: false,
    },
    {
      instanceId: 'part_rx78_arm_r_1',
      partId: rx78.sockets.rightArm,
      sourceUnitId: 'eff_rx78_2',
      slot: 'right_arm',
      rarity: 'common',
      level: 1,
      xp: 0,
      affixes: [{ id: 'beam_dmg_pct', value: 4 }],
      exSkillId: null,
      customPaintHex: null,
      masteryXp: 0,
      mastered: false,
    },
    {
      instanceId: 'part_rx78_legs_1',
      partId: rx78.sockets.legs,
      sourceUnitId: 'eff_rx78_2',
      slot: 'legs',
      rarity: 'common',
      level: 1,
      xp: 0,
      affixes: [{ id: 'boost_speed_pct', value: 3 }],
      exSkillId: null,
      customPaintHex: null,
      masteryXp: 0,
      mastered: false,
    },
    {
      instanceId: 'part_rx78_backpack_1',
      partId: rx78.sockets.backpack,
      sourceUnitId: 'eff_rx78_2',
      slot: 'backpack',
      rarity: 'rare',
      level: 1,
      xp: 0,
      affixes: [{ id: 'en_pct', value: 6 }],
      exSkillId: 'ex_beam_saber_twin',
      customPaintHex: null,
      masteryXp: 20,
      mastered: false,
    },
    {
      instanceId: 'part_zaku_head_starter',
      partId: 'zaku2_head',
      sourceUnitId: 'zeon_zaku_ii',
      slot: 'head',
      rarity: 'common',
      level: 1,
      xp: 0,
      affixes: [{ id: 'armor_flat', value: 2 }],
      exSkillId: 'ex_head_vulcans',
      customPaintHex: null,
      masteryXp: 0,
      mastered: false,
    },
    {
      instanceId: 'part_zaku_backpack_starter',
      partId: 'zaku2_backpack',
      sourceUnitId: 'zeon_zaku_ii',
      slot: 'backpack',
      rarity: 'common',
      level: 1,
      xp: 0,
      affixes: [{ id: 'boost_speed_pct', value: 4 }],
      exSkillId: 'ex_char_overdrive',
      customPaintHex: null,
      masteryXp: 0,
      mastered: false,
    },
  ];

  const starterLoadout: GundamGunplaLoadout = {
    loadoutId: 'loadout_rx78_starter',
    name: 'RX-78-2 Standard',
    baseUnitId: 'eff_rx78_2',
    parts: {
      head: 'part_rx78_head_1',
      torso: 'part_rx78_torso_1',
      left_arm: 'part_rx78_arm_l_1',
      right_arm: 'part_rx78_arm_r_1',
      legs: 'part_rx78_legs_1',
      backpack: 'part_rx78_backpack_1',
      left_weapon: null,
      right_weapon: null,
      shield: null,
    },
    builderParts: [],
    equippedExSkillIds: [],
    equippedCartridges: ['cart_coolant_loop'],
    paint: {
      primary: rx78.palette.primary,
      secondary: rx78.palette.secondary,
      accent: rx78.palette.accent,
      visor: rx78.palette.visor,
    },
    updatedAtMs: nowMs,
  };

  return {
    schemaVersion: 1,
    credits: 500,
    alloyBank: 0,
    totalVictories: 0,
    totalKills: 0,
    totalFpsHeroKills: 0,
    unlockedTimelines: ['uc'],
    unlockedUnits: ['eff_ball', 'eff_core_fighter', 'eff_gm', 'eff_rx78_2', 'zeon_zaku_i', 'zeon_zaku_ii'],
    getGauges: {},
    completedScenarios: {},
    pilots: {
      amuro_ray: {
        pilotId: 'amuro_ray',
        name: 'Amuro Ray',
        timelineId: 'uc',
        level: 1,
        xp: 0,
        sorties: 0,
        kills: 0,
      },
      char_aznable: {
        pilotId: 'char_aznable',
        name: 'Char Aznable',
        timelineId: 'uc',
        level: 1,
        xp: 0,
        sorties: 0,
        kills: 0,
      },
      bright_noa: {
        pilotId: 'bright_noa',
        name: 'Bright Noa',
        timelineId: 'uc',
        level: 1,
        xp: 0,
        sorties: 0,
        kills: 0,
      },
      mirai_yashima: {
        pilotId: 'mirai_yashima',
        name: 'Mirai Yashima',
        timelineId: 'uc',
        level: 1,
        xp: 0,
        sorties: 0,
        kills: 0,
      },
      sayla_mass: {
        pilotId: 'sayla_mass',
        name: 'Sayla Mass',
        timelineId: 'uc',
        level: 1,
        xp: 0,
        sorties: 0,
        kills: 0,
      },
      fraw_bow: {
        pilotId: 'fraw_bow',
        name: 'Fraw Bow',
        timelineId: 'uc',
        level: 1,
        xp: 0,
        sorties: 0,
        kills: 0,
      },
    },
    partsInventory: starterParts,
    loadouts: [starterLoadout],
    activeLoadoutId: starterLoadout.loadoutId,
    activePilotId: 'amuro_ray',
    masteredExSkills: [],
    ownedCartridges: ['cart_coolant_loop', 'cart_stagger_core'],
    bridgeCrew: {
      captain: 'bright_noa',
      helm: 'mirai_yashima',
      comms: 'sayla_mass',
      navigation: null,
      maintenance: null,
      guest: 'fraw_bow',
    },
    dispatches: [],
    updatedAtMs: nowMs,
  };
}

/** Future-proof migration entry point (handles unknown/legacy raw objects safely). */
export function migrateGundamSave(raw: unknown, nowMs = Date.now()): GundamSaveDataV1 {
  if (!raw || typeof raw !== 'object') {
    return createDefaultGundamSave(nowMs);
  }
  const obj = raw as Record<string, unknown>;
  // Currently only v1 exists; sanitize strictly whether version matches or is absent.
  if (typeof obj.schemaVersion === 'number' && obj.schemaVersion > GUNDAM_SAVE_SCHEMA_VERSION) {
    // Unknown future schema — preserve safe fallback rather than crashing or wiping blindly.
    return sanitizeGundamSave(obj, nowMs);
  }
  return sanitizeGundamSave(obj, nowMs);
}

/** Strictly sanitize untrusted parsed save data into a valid `GundamSaveDataV1`. */
export function sanitizeGundamSave(raw: unknown, nowMs = Date.now()): GundamSaveDataV1 {
  const fallback = createDefaultGundamSave(nowMs);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const unlockedTimelines: GundamTimelineId[] = ['uc'];
  if (Array.isArray(obj.unlockedTimelines)) {
    for (const item of obj.unlockedTimelines) {
      if (typeof item === 'string' && VALID_TIMELINE_IDS.has(item)) {
        const tid = item as GundamTimelineId;
        if (!unlockedTimelines.includes(tid)) unlockedTimelines.push(tid);
      }
    }
  }

  const unlockedUnits: string[] = [];
  if (Array.isArray(obj.unlockedUnits)) {
    for (const item of obj.unlockedUnits) {
      if (typeof item === 'string' && VALID_UNIT_IDS.has(item) && !unlockedUnits.includes(item)) {
        unlockedUnits.push(item);
      }
    }
  }
  if (unlockedUnits.length === 0) unlockedUnits.push(...fallback.unlockedUnits);

  const getGauges: Record<string, number> = {};
  if (obj.getGauges && typeof obj.getGauges === 'object') {
    for (const [key, val] of Object.entries(obj.getGauges as Record<string, unknown>)) {
      if (!VALID_UNIT_IDS.has(key)) continue;
      getGauges[key] = Math.round(clampFinite(val, 0, 0, GET_GAUGE_MAX));
    }
  }

  const completedScenarios: Record<string, GundamScenarioRecord> = {};
  if (obj.completedScenarios && typeof obj.completedScenarios === 'object') {
    for (const [key, val] of Object.entries(obj.completedScenarios as Record<string, unknown>)) {
      if (!VALID_SCENARIO_IDS.has(key) || !val || typeof val !== 'object') continue;
      const rec = val as Record<string, unknown>;
      const rankRaw = rec.bestRank;
      const bestRank: GundamScenarioRank =
        rankRaw === 'S' || rankRaw === 'A' || rankRaw === 'B' || rankRaw === 'C' ? rankRaw : 'C';
      completedScenarios[key] = {
        scenarioId: key,
        bestRank,
        bestTimeSec: clampFinite(rec.bestTimeSec, 999, 1, 99999),
        bestIntegrityPct: clampFinite(rec.bestIntegrityPct, 0, 0, 100),
        highScore: Math.round(clampFinite(rec.highScore, 0, 0, 999_999_999)),
        clears: Math.round(clampFinite(rec.clears, 0, 0, 999_999)),
      };
    }
  }

  const pilots: Record<string, GundamPilotRecord> = { ...fallback.pilots };
  if (obj.pilots && typeof obj.pilots === 'object') {
    for (const [key, val] of Object.entries(obj.pilots as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const p = val as Record<string, unknown>;
      if (typeof p.name !== 'string' || typeof p.timelineId !== 'string' || !VALID_TIMELINE_IDS.has(p.timelineId)) {
        continue;
      }
      pilots[key] = {
        pilotId: key,
        name: p.name.slice(0, 48),
        timelineId: p.timelineId as GundamTimelineId,
        level: Math.round(clampFinite(p.level, 1, 1, 99)),
        xp: Math.round(clampFinite(p.xp, 0, 0, 999_999)),
        sorties: Math.round(clampFinite(p.sorties, 0, 0, 999_999)),
        kills: Math.round(clampFinite(p.kills, 0, 0, 999_999)),
      };
    }
  }

  const partsInventory: GundamPartInstance[] = [];
  const validPartIds = new Set<string>();
  if (Array.isArray(obj.partsInventory)) {
    for (const rawPart of obj.partsInventory) {
      if (!rawPart || typeof rawPart !== 'object') continue;
      const p = rawPart as Record<string, unknown>;
      if (
        typeof p.instanceId !== 'string' ||
        typeof p.partId !== 'string' ||
        typeof p.sourceUnitId !== 'string' ||
        !VALID_UNIT_IDS.has(p.sourceUnitId) ||
        typeof p.slot !== 'string' ||
        !ALL_SLOTS.includes(p.slot as GundamSocketSlot) ||
        validPartIds.has(p.instanceId)
      ) {
        continue;
      }
      const rarity: GundamPartRarity = RARITY_ORDER.includes(p.rarity as GundamPartRarity)
        ? (p.rarity as GundamPartRarity)
        : 'common';
      const affixes: GundamPartAffix[] = [];
      if (Array.isArray(p.affixes)) {
        for (const a of p.affixes) {
          if (!a || typeof a !== 'object') continue;
          const af = a as Record<string, unknown>;
          if (
            af.id === 'hp_pct' ||
            af.id === 'armor_flat' ||
            af.id === 'en_pct' ||
            af.id === 'beam_dmg_pct' ||
            af.id === 'boost_speed_pct' ||
            af.id === 'stagger_pct'
          ) {
            affixes.push({ id: af.id, value: clampFinite(af.value, 0, 0, 100) });
          }
        }
      }
      validPartIds.add(p.instanceId);
      partsInventory.push({
        instanceId: p.instanceId,
        partId: p.partId,
        sourceUnitId: p.sourceUnitId,
        slot: p.slot as GundamSocketSlot,
        rarity,
        level: Math.round(clampFinite(p.level, 1, 1, GUNPLA_PART_MAX_LEVEL)),
        xp: Math.round(clampFinite(p.xp, 0, 0, 999_999)),
        affixes,
        exSkillId: typeof p.exSkillId === 'string' ? p.exSkillId : null,
        customPaintHex: isValidHexColor(p.customPaintHex) ? p.customPaintHex : null,
        masteryXp: Math.round(clampFinite(p.masteryXp, 0, 0, 100)),
        mastered: Boolean(p.mastered) || (typeof p.masteryXp === 'number' && p.masteryXp >= 100),
      });
    }
  }
  if (partsInventory.length === 0) {
    partsInventory.push(...fallback.partsInventory);
    for (const p of fallback.partsInventory) validPartIds.add(p.instanceId);
  }

  const loadouts: GundamGunplaLoadout[] = [];
  if (Array.isArray(obj.loadouts)) {
    for (const rawLoadout of obj.loadouts) {
      if (!rawLoadout || typeof rawLoadout !== 'object') continue;
      const l = rawLoadout as Record<string, unknown>;
      if (
        typeof l.loadoutId !== 'string' ||
        typeof l.baseUnitId !== 'string' ||
        !VALID_UNIT_IDS.has(l.baseUnitId)
      ) {
        continue;
      }
      const basePalette: GundamFactionPalette = GUNDAM_UNITS[l.baseUnitId]!.palette;
      const paintObj = (l.paint && typeof l.paint === 'object' ? l.paint : {}) as Record<string, unknown>;
      const rawParts = (l.parts && typeof l.parts === 'object' ? l.parts : {}) as Record<string, unknown>;
      const parts: Record<GundamSocketSlot, string | null> = {
        head: null,
        torso: null,
        left_arm: null,
        right_arm: null,
        legs: null,
        backpack: null,
        left_weapon: null,
        right_weapon: null,
        shield: null,
      };
      for (const slot of ALL_SLOTS) {
        const pid = rawParts[slot];
        parts[slot] = typeof pid === 'string' && validPartIds.has(pid) ? pid : null;
      }
      const builderParts = Array.isArray(l.builderParts)
        ? Array.from(new Set(l.builderParts.filter((b): b is string => typeof b === 'string'))).slice(0, 4)
        : [];
      const equippedExSkillIds = Array.isArray(l.equippedExSkillIds)
        ? Array.from(new Set(l.equippedExSkillIds.filter((s): s is string => typeof s === 'string'))).slice(0, 2)
        : [];
      const equippedCartridges = Array.isArray(l.equippedCartridges)
        ? Array.from(new Set(l.equippedCartridges.filter((c): c is string => typeof c === 'string'))).slice(0, 3)
        : [];
      loadouts.push({
        loadoutId: l.loadoutId,
        name: typeof l.name === 'string' ? l.name.slice(0, 40) : 'Custom Unit',
        baseUnitId: l.baseUnitId,
        parts,
        builderParts,
        equippedExSkillIds,
        equippedCartridges,
        paint: {
          primary: isValidHexColor(paintObj.primary) ? paintObj.primary : basePalette.primary,
          secondary: isValidHexColor(paintObj.secondary) ? paintObj.secondary : basePalette.secondary,
          accent: isValidHexColor(paintObj.accent) ? paintObj.accent : basePalette.accent,
          visor: isValidHexColor(paintObj.visor) ? paintObj.visor : basePalette.visor,
        },
        updatedAtMs: Math.round(clampFinite(l.updatedAtMs, nowMs, 0, Number.MAX_SAFE_INTEGER)),
      });
    }
  }
  if (loadouts.length === 0) loadouts.push(...fallback.loadouts);

  const activeLoadoutId =
    typeof obj.activeLoadoutId === 'string' && loadouts.some((l) => l.loadoutId === obj.activeLoadoutId)
      ? obj.activeLoadoutId
      : loadouts[0]!.loadoutId;

  const activePilotId =
    typeof obj.activePilotId === 'string' && pilots[obj.activePilotId]
      ? obj.activePilotId
      : 'amuro_ray';

  const masteredExSkills = Array.isArray(obj.masteredExSkills)
    ? Array.from(new Set(obj.masteredExSkills.filter((s): s is string => typeof s === 'string')))
    : [];
  for (const p of partsInventory) {
    if (p.mastered && p.exSkillId && !masteredExSkills.includes(p.exSkillId)) {
      masteredExSkills.push(p.exSkillId);
    }
  }

  const ownedCartridges = Array.isArray(obj.ownedCartridges)
    ? Array.from(new Set(obj.ownedCartridges.filter((c): c is string => typeof c === 'string')))
    : [...fallback.ownedCartridges];

  const bridgeCrew: Record<GundamBridgeSeat, string | null> = { ...fallback.bridgeCrew };
  if (obj.bridgeCrew && typeof obj.bridgeCrew === 'object') {
    const rawCrew = obj.bridgeCrew as Record<string, unknown>;
    const usedPilots = new Set<string>();
    for (const seat of ALL_BRIDGE_SEATS) {
      const assigned = rawCrew[seat];
      if (assigned === null) {
        bridgeCrew[seat] = null;
      } else if (typeof assigned === 'string' && pilots[assigned] && !usedPilots.has(assigned)) {
        bridgeCrew[seat] = assigned;
        usedPilots.add(assigned);
      } else {
        bridgeCrew[seat] = null;
      }
    }
  }

  const dispatches: GundamDispatchRecord[] = [];
  const seenDispatchIds = new Set<string>();
  if (Array.isArray(obj.dispatches)) {
    for (const rawD of obj.dispatches) {
      if (!rawD || typeof rawD !== 'object') continue;
      const d = rawD as Record<string, unknown>;
      if (
        typeof d.dispatchId !== 'string' ||
        typeof d.missionId !== 'string' ||
        typeof d.unitId !== 'string' ||
        typeof d.pilotId !== 'string' ||
        !VALID_UNIT_IDS.has(d.unitId) ||
        seenDispatchIds.has(d.dispatchId)
      ) {
        continue;
      }
      seenDispatchIds.add(d.dispatchId);
      dispatches.push({
        dispatchId: d.dispatchId,
        missionId: d.missionId,
        unitId: d.unitId,
        pilotId: d.pilotId,
        startedAtMs: Math.round(clampFinite(d.startedAtMs, nowMs, 0, Number.MAX_SAFE_INTEGER)),
        durationMs: Math.round(clampFinite(d.durationMs, 60_000, 1000, 7 * 24 * 3_600_000)),
        claimed: Boolean(d.claimed),
      });
    }
  }

  return {
    schemaVersion: 1,
    credits: Math.round(clampFinite(obj.credits, fallback.credits, 0, 999_999_999)),
    alloyBank: Math.round(clampFinite(obj.alloyBank, 0, 0, 999_999_999)),
    totalVictories: Math.round(clampFinite(obj.totalVictories, 0, 0, 999_999)),
    totalKills: Math.round(clampFinite(obj.totalKills, 0, 0, 999_999_999)),
    totalFpsHeroKills: Math.round(clampFinite(obj.totalFpsHeroKills, 0, 0, 999_999_999)),
    unlockedTimelines,
    unlockedUnits,
    getGauges,
    completedScenarios,
    pilots,
    partsInventory,
    loadouts,
    activeLoadoutId,
    activePilotId,
    masteredExSkills,
    ownedCartridges,
    bridgeCrew,
    dispatches,
    updatedAtMs: Math.round(clampFinite(obj.updatedAtMs, nowMs, 0, Number.MAX_SAFE_INTEGER)),
  };
}

/** Load save from storage (or safe default on missing / corrupt JSON). */
export function loadGundamSave(storage: GundamStorageLike | null = getDefaultStorage()): GundamSaveDataV1 {
  if (!storage) return createDefaultGundamSave();
  try {
    const raw = storage.getItem(GUNDAM_SAVE_STORAGE_KEY);
    if (!raw) return createDefaultGundamSave();
    return migrateGundamSave(JSON.parse(raw));
  } catch {
    return createDefaultGundamSave();
  }
}

/** Persist save safely to storage (returns false if storage is unavailable or quota-full). */
export function saveGundamSave(
  save: GundamSaveDataV1,
  storage: GundamStorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const payload = JSON.stringify({ ...save, schemaVersion: GUNDAM_SAVE_SCHEMA_VERSION });
    storage.setItem(GUNDAM_SAVE_STORAGE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

/** Grade a completed mission using par time and O'Neill Colony integrity. */
export function computeScenarioRank(
  elapsedSec: number,
  parTimeSec: number,
  colonyIntegrityPct: number,
): GundamScenarioRank {
  const safePar = Math.max(1, parTimeSec);
  const timeRatio = elapsedSec / safePar;
  if (timeRatio <= 1.0 && colonyIntegrityPct >= 85) return 'S';
  if (timeRatio <= 1.35 && colonyIntegrityPct >= 65) return 'A';
  if (timeRatio <= 1.8 && colonyIntegrityPct >= 40) return 'B';
  return 'C';
}

/** Apply mission outcome, GP/alloy payout, rank PB, and pilot XP to a save object. */
export function recordScenarioResult(
  save: GundamSaveDataV1,
  summary: GundamScenarioSummaryInput,
  nowMs = Date.now(),
): GundamScenarioRank {
  const rank = computeScenarioRank(
    summary.elapsedSec,
    summary.parTimeSec,
    summary.colonyIntegrityPct,
  );
  const baseScore = summary.victory ? 1000 : 250;
  const score = Math.round(
    baseScore +
      summary.kills * 120 +
      summary.fpsHeroKills * 180 +
      summary.colonyIntegrityPct * 8 +
      (summary.victory ? Math.max(0, summary.parTimeSec - summary.elapsedSec) * 4 : 0),
  );

  save.totalKills += Math.max(0, Math.round(summary.kills));
  save.totalFpsHeroKills += Math.max(0, Math.round(summary.fpsHeroKills));
  save.alloyBank += Math.max(0, Math.round(summary.salvageEarned));
  save.credits += summary.victory ? 250 + Math.round(score * 0.25) : 75;
  save.updatedAtMs = nowMs;

  if (summary.victory) {
    save.totalVictories += 1;
    const prev = save.completedScenarios[summary.scenarioId];
    if (!prev) {
      save.completedScenarios[summary.scenarioId] = {
        scenarioId: summary.scenarioId,
        bestRank: rank,
        bestTimeSec: Math.max(1, summary.elapsedSec),
        bestIntegrityPct: Math.max(0, Math.min(100, summary.colonyIntegrityPct)),
        highScore: score,
        clears: 1,
      };
    } else {
      prev.clears += 1;
      if (RANK_ORDER[rank] > RANK_ORDER[prev.bestRank]) prev.bestRank = rank;
      if (summary.elapsedSec < prev.bestTimeSec) prev.bestTimeSec = Math.max(1, summary.elapsedSec);
      if (summary.colonyIntegrityPct > prev.bestIntegrityPct) {
        prev.bestIntegrityPct = Math.max(0, Math.min(100, summary.colonyIntegrityPct));
      }
      if (score > prev.highScore) prev.highScore = score;
    }
  }

  if (summary.pilotId && save.pilots[summary.pilotId]) {
    const pilot = save.pilots[summary.pilotId]!;
    pilot.sorties += 1;
    pilot.kills += Math.max(0, Math.round(summary.kills));
    const baseXp = summary.victory ? 140 : 45;
    const xpMult =
      typeof summary.pilotXpMult === 'number' && Number.isFinite(summary.pilotXpMult)
        ? Math.max(0.5, summary.pilotXpMult)
        : 1;
    pilot.xp += Math.round(baseXp * xpMult);
    while (pilot.level < 99 && pilot.xp >= xpRequiredForLevel(pilot.level)) {
      pilot.xp -= xpRequiredForLevel(pilot.level);
      pilot.level += 1;
    }
  }

  return rank;
}

/** Read current 0..100 GET Gauge progress for a suit (returns 100 if already unlocked). */
export function getGetGaugeProgress(save: GundamSaveDataV1, unitId: string): number {
  if (save.unlockedUnits.includes(unitId)) return GET_GAUGE_MAX;
  return Math.max(0, Math.min(GET_GAUGE_MAX, Math.round(save.getGauges[unitId] ?? 0)));
}

/** Increment GET Gauge toward permanently unlocking `unitId` in `save.unlockedUnits`. */
export function awardGetGauge(
  save: GundamSaveDataV1,
  unitId: string,
  delta: number,
): { prev: number; next: number; unlockedNow: boolean } {
  if (!VALID_UNIT_IDS.has(unitId)) return { prev: 0, next: 0, unlockedNow: false };
  const alreadyUnlocked = save.unlockedUnits.includes(unitId);
  const prev = alreadyUnlocked ? GET_GAUGE_MAX : Math.max(0, Math.min(GET_GAUGE_MAX, Math.round(save.getGauges[unitId] ?? 0)));
  if (alreadyUnlocked) {
    save.getGauges[unitId] = GET_GAUGE_MAX;
    return { prev, next: GET_GAUGE_MAX, unlockedNow: false };
  }
  const safeDelta = Math.max(0, Math.round(Number.isFinite(delta) ? delta : 0));
  const next = Math.min(GET_GAUGE_MAX, prev + safeDelta);
  save.getGauges[unitId] = next;
  let unlockedNow = false;
  if (next >= GET_GAUGE_MAX) {
    save.unlockedUnits.push(unitId);
    unlockedNow = true;
  }
  return { prev, next, unlockedNow };
}

/** Deterministic rarity-scaled modular Gunpla part drop for completed sorties. */
export function rollSortieLootPart(
  scenarioId: string,
  rank: GundamScenarioRank,
  victory: boolean,
  seedMs: number,
): GundamPartInstance | null {
  if (!victory) return null;
  const sourceUnitId = SCENARIO_FEATURED_GET_UNIT[scenarioId] ?? 'zeon_zaku_ii';
  const unitDef = GUNDAM_UNITS[sourceUnitId] ?? GUNDAM_UNITS.zeon_zaku_ii!;
  const bodySlots: readonly ('head' | 'torso' | 'left_arm' | 'right_arm' | 'legs' | 'backpack')[] = [
    'head',
    'torso',
    'left_arm',
    'right_arm',
    'legs',
    'backpack',
  ];
  const slot = bodySlots[Math.abs(Math.floor(seedMs)) % bodySlots.length]!;
  const socketKeyMap: Record<
    (typeof bodySlots)[number],
    'head' | 'torso' | 'leftArm' | 'rightArm' | 'legs' | 'backpack'
  > = {
    head: 'head',
    torso: 'torso',
    left_arm: 'leftArm',
    right_arm: 'rightArm',
    legs: 'legs',
    backpack: 'backpack',
  };
  const partId = unitDef.sockets[socketKeyMap[slot]] ?? `${sourceUnitId}_${slot}`;
  const rarity: GundamPartRarity =
    rank === 'S' ? 'epic' : rank === 'A' ? 'rare' : 'common';
  const affixId: GundamPartAffix['id'] =
    slot === 'legs' ? 'boost_speed_pct' : slot === 'backpack' ? 'en_pct' : slot === 'head' ? 'stagger_pct' : 'hp_pct';
  const affixVal = rarity === 'epic' ? 7 : rarity === 'rare' ? 5 : 3;
  const exPool: readonly string[] = ['ex_head_vulcans', 'ex_core_block', 'ex_beam_saber_twin', 'ex_char_overdrive', 'ex_gouf_heat_shock', 'ex_hyper_bazooka'];
  const exSkillId =
    sourceUnitId === 'zeon_char_zaku' && slot === 'backpack'
      ? 'ex_char_overdrive'
      : sourceUnitId === 'zeon_gouf' && (slot === 'right_arm' || slot === 'left_arm')
        ? 'ex_gouf_heat_shock'
        : rank === 'S'
          ? exPool[Math.abs(Math.floor(seedMs / 7)) % exPool.length]!
          : null;
  return {
    instanceId: `loot_${sourceUnitId}_${slot}_${Math.abs(Math.floor(seedMs))}`,
    partId,
    sourceUnitId: unitDef.id,
    slot,
    rarity,
    level: rank === 'S' ? 3 : rank === 'A' ? 2 : 1,
    xp: 0,
    affixes: [{ id: affixId, value: affixVal }],
    exSkillId,
    customPaintHex: null,
    masteryXp: 0,
    mastered: false,
  };
}

/** Atomically record sortie outcome, pilot XP, GET Gauge delta, unlock, and loot drop. */
export function applySortieRewards(
  save: GundamSaveDataV1,
  summary: GundamScenarioSummaryInput,
  nowMs = Date.now(),
): GundamSortieRewardSummary {
  const rank = recordScenarioResult(save, summary, nowMs);
  const featuredUnitId = summary.featuredUnitId ?? SCENARIO_FEATURED_GET_UNIT[summary.scenarioId] ?? null;
  let getPrev = 0;
  let getNext = 0;
  let unlockedUnitNow: string | null = null;
  if (featuredUnitId) {
    const computedDelta =
      summary.getPointsEarned ??
      summary.fpsHeroKills * GET_GAUGE_PER_HERO_KILL + (summary.victory ? GET_GAUGE_VICTORY_BONUS : 10);
    const res = awardGetGauge(save, featuredUnitId, computedDelta);
    getPrev = res.prev;
    getNext = res.next;
    if (res.unlockedNow) unlockedUnitNow = featuredUnitId;
  }

  let lootPart: GundamPartInstance | null = null;
  if (summary.victory && save.partsInventory.length < 180) {
    lootPart = rollSortieLootPart(summary.scenarioId, rank, true, nowMs);
    if (lootPart) save.partsInventory.push(lootPart);
  }
  save.updatedAtMs = nowMs;
  return {
    rank,
    featuredUnitId,
    getPrev,
    getNext,
    unlockedUnitNow,
    lootPart,
  };
}

/** Derive stat bonuses and Gunpla Power Score for a single modular part. */
export function computePartStats(part: GundamPartInstance): GundamPartStats {
  const mult = RARITY_BASE_MULT[part.rarity] * (1 + (part.level - 1) * 0.08);
  const hpBonus = Math.round(65 * mult);
  const armorBonus = Math.round(3 * mult * 10) / 10;
  const enBonus = Math.round(8 * mult);
  const powerScore = Math.round(hpBonus * 0.7 + armorBonus * 18 + enBonus * 4 + part.affixes.length * 15);
  return { hpBonus, armorBonus, enBonus, powerScore };
}

/**
 * Gundam Breaker 4-style Part Synthesis:
 * Merges matching-slot fodder parts into `targetInstanceId` for GP, granting XP,
 * levels (up to `GUNPLA_PART_MAX_LEVEL`), and upgrading rarity when fed higher-tier fodder.
 */
export function synthesizeParts(
  save: GundamSaveDataV1,
  targetInstanceId: string,
  materialInstanceIds: readonly string[],
): GundamSynthesisResult {
  const target = save.partsInventory.find((p) => p.instanceId === targetInstanceId);
  if (!target) {
    return { ok: false, reason: 'Target part not found', gpCost: 0, xpGained: 0, levelsGained: 0, rarityUpgraded: false };
  }
  if (materialInstanceIds.length === 0) {
    return { ok: false, reason: 'No material parts selected', gpCost: 0, xpGained: 0, levelsGained: 0, rarityUpgraded: false };
  }

  const uniqueMaterials = Array.from(new Set(materialInstanceIds));
  if (uniqueMaterials.includes(targetInstanceId)) {
    return { ok: false, reason: 'Cannot consume target part into itself', gpCost: 0, xpGained: 0, levelsGained: 0, rarityUpgraded: false };
  }

  const materials: GundamPartInstance[] = [];
  for (const id of uniqueMaterials) {
    const found = save.partsInventory.find((p) => p.instanceId === id);
    if (!found) {
      return { ok: false, reason: `Material part missing: ${id}`, gpCost: 0, xpGained: 0, levelsGained: 0, rarityUpgraded: false };
    }
    if (found.slot !== target.slot) {
      return { ok: false, reason: `Slot mismatch: ${found.slot} != ${target.slot}`, gpCost: 0, xpGained: 0, levelsGained: 0, rarityUpgraded: false };
    }
    materials.push(found);
  }

  const gpCost = materials.length * 65;
  if (save.credits < gpCost) {
    return { ok: false, reason: 'Insufficient GP credits', gpCost, xpGained: 0, levelsGained: 0, rarityUpgraded: false };
  }

  let xpGained = 0;
  let highestRarityIdx = RARITY_ORDER.indexOf(target.rarity);
  const consumedIds = new Set<string>();
  for (const mat of materials) {
    xpGained += RARITY_XP_WORTH[mat.rarity] + (mat.level - 1) * 25;
    const matRarityIdx = RARITY_ORDER.indexOf(mat.rarity);
    if (matRarityIdx > highestRarityIdx) highestRarityIdx = matRarityIdx;
    consumedIds.add(mat.instanceId);
  }

  const startLevel = target.level;
  const rarityUpgraded = highestRarityIdx > RARITY_ORDER.indexOf(target.rarity);
  if (rarityUpgraded) {
    target.rarity = RARITY_ORDER[highestRarityIdx]!;
  }

  target.xp += xpGained;
  while (target.level < GUNPLA_PART_MAX_LEVEL && target.xp >= xpRequiredForLevel(target.level)) {
    target.xp -= xpRequiredForLevel(target.level);
    target.level += 1;
  }
  if (target.level >= GUNPLA_PART_MAX_LEVEL) target.xp = 0;

  save.credits -= gpCost;
  save.partsInventory = save.partsInventory.filter((p) => !consumedIds.has(p.instanceId));

  // Un-equip consumed materials from any saved loadout
  for (const loadout of save.loadouts) {
    for (const slot of ALL_SLOTS) {
      const equipped = loadout.parts[slot];
      if (equipped && consumedIds.has(equipped)) {
        loadout.parts[slot] = null;
      }
    }
  }
  save.updatedAtMs = Date.now();

  return {
    ok: true,
    gpCost,
    xpGained,
    levelsGained: target.level - startLevel,
    rarityUpgraded,
  };
}

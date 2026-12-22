/**
 * Project G-COMMAND (Mobile Suit Command) — M4a Breaker Workshop & Fleet Meta Core
 * (`src/gundam/gundamMeta.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Provides deterministic rules & catalogs for:
 * - 8 Builder Parts (up to 4 equippable visual/stat attachments per Gunpla)
 * - 6 EX/OP Skills with 0–100 Mastery unlocking cross-suit universal equip
 * - Full Breaker Workshop: Enhance (Alloy), Inherit Trait, Evolve Rarity, Master EX/OP
 * - 6-slot Warship Bridge Crew (Captain, Helm, Comms, Navigation, Maintenance, Guest)
 * - UC 1979 Development Tree (zero-spoiler `???` silhouette discovery)
 * - Offline Patrol Dispatch (`Date.now()` delta timers + idempotent reward claim)
 * - Loadout Modifier Compiler (`compileActiveLoadoutModifiers`) for live `GundamSim`
 */

import { GUNDAM_UNITS } from './gundamCatalog.ts';
import {
  ALL_BRIDGE_SEATS,
  computePartStats,
  GUNPLA_PART_MAX_LEVEL,
  rollSortieLootPart,
  type GundamBridgeSeat,
  type GundamDispatchRecord,
  type GundamGunplaLoadout,
  type GundamPartAffix,
  type GundamPartInstance,
  type GundamPartRarity,
  type GundamSaveDataV1,
} from './gundamSave.ts';
import type { GundamFactionPalette, GundamSocketSlot } from './gundamTypes.ts';

export const MAX_BUILDER_PARTS = 4;
export const MAX_EQUIPPED_EX_SKILLS = 2;
export const MAX_EQUIPPED_CARTRIDGES = 3;
export const EX_MASTERY_MAX = 100;
export const WARSHIP_LINK_BASE_COOLDOWN_SEC = 32;

export const RARITY_TIER_LABELS: Readonly<Record<GundamPartRarity, string>> = {
  common: '1★ Common',
  rare: '2★ Rare',
  epic: '3★ Epic',
  prototype: '4★ Prototype',
};

export const RARITY_TRAIT_SLOTS: Readonly<Record<GundamPartRarity, number>> = {
  common: 1,
  rare: 2,
  epic: 3,
  prototype: 4,
};

export const AFFIX_LABELS: Readonly<Record<GundamPartAffix['id'], string>> = {
  hp_pct: 'Max HP',
  armor_flat: 'Armor',
  en_pct: 'Max EN',
  beam_dmg_pct: 'Weapon Damage',
  boost_speed_pct: 'Boost Speed',
  stagger_pct: 'Stagger Break',
};

const RARITY_SEQ: readonly GundamPartRarity[] = ['common', 'rare', 'epic', 'prototype'];

export function formatAffix(affix: GundamPartAffix): string {
  const label = AFFIX_LABELS[affix.id];
  return affix.id === 'armor_flat'
    ? `+${affix.value} ${label}`
    : `+${affix.value}% ${label}`;
}

export function xpForPartLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 45;
}

// ── 1. Builder Parts (4-slot visual + stat accessories) ──────────────────────

export type GundamBuilderMount =
  | 'backpack'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'waist';

export type GundamBuilderVisualKind =
  | 'wing_binder'
  | 'missile_pod'
  | 'radome'
  | 'fuel_tanks'
  | 'vulcan_pod'
  | 'stabilizer_fins'
  | 'shield_rack'
  | 'vfin_crest';

export interface GundamBuilderPartDef {
  readonly id: string;
  readonly name: string;
  readonly mount: GundamBuilderMount;
  readonly visualKind: GundamBuilderVisualKind;
  readonly shortDesc: string;
  readonly creditCost: number;
  readonly hpBonus: number;
  readonly armorBonus: number;
  readonly enBonus: number;
  readonly boostSpeedPct: number;
  readonly dmgPct: number;
  readonly colorHex: string;
}

export const GUNDAM_BUILDER_PARTS: readonly GundamBuilderPartDef[] = [
  {
    id: 'bp_wing_binder',
    name: 'Vernier Wing Binders',
    mount: 'backpack',
    visualKind: 'wing_binder',
    shortDesc: 'Twin high-G thrust fins',
    creditCost: 0,
    hpBonus: 20,
    armorBonus: 0,
    enBonus: 18,
    boostSpeedPct: 6,
    dmgPct: 0,
    colorHex: '#dbe4f0',
  },
  {
    id: 'bp_shoulder_missile',
    name: '6-Tube Missile Pod',
    mount: 'right_shoulder',
    visualKind: 'missile_pod',
    shortDesc: 'Heavy salvo shoulder rack',
    creditCost: 140,
    hpBonus: 15,
    armorBonus: 1,
    enBonus: 0,
    boostSpeedPct: 0,
    dmgPct: 6,
    colorHex: '#d95b43',
  },
  {
    id: 'bp_radome_dish',
    name: 'Recon Radome Dish',
    mount: 'left_shoulder',
    visualKind: 'radome',
    shortDesc: 'Minovsky sensor relay',
    creditCost: 120,
    hpBonus: 10,
    armorBonus: 1,
    enBonus: 14,
    boostSpeedPct: 0,
    dmgPct: 3,
    colorHex: '#38bdf8',
  },
  {
    id: 'bp_fuel_tank_twin',
    name: 'Propellant Tanks',
    mount: 'backpack',
    visualKind: 'fuel_tanks',
    shortDesc: 'Twin drop-tank canisters',
    creditCost: 0,
    hpBonus: 35,
    armorBonus: 0,
    enBonus: 26,
    boostSpeedPct: 4,
    dmgPct: 0,
    colorHex: '#cbd5e1',
  },
  {
    id: 'bp_vulcan_pod',
    name: 'Auxiliary Vulcan Pod',
    mount: 'left_shoulder',
    visualKind: 'vulcan_pod',
    shortDesc: 'Rapid suppression turret',
    creditCost: 160,
    hpBonus: 10,
    armorBonus: 1.5,
    enBonus: 0,
    boostSpeedPct: 0,
    dmgPct: 5,
    colorHex: '#475569',
  },
  {
    id: 'bp_stabilizer_fins',
    name: 'Aero Stabilizer Fins',
    mount: 'waist',
    visualKind: 'stabilizer_fins',
    shortDesc: 'Sharp pitch-control skirts',
    creditCost: 130,
    hpBonus: 25,
    armorBonus: 2,
    enBonus: 8,
    boostSpeedPct: 5,
    dmgPct: 0,
    colorHex: '#facc15',
  },
  {
    id: 'bp_shield_rack',
    name: 'Extra Armor Rack',
    mount: 'right_shoulder',
    visualKind: 'shield_rack',
    shortDesc: 'Reactive side plate',
    creditCost: 150,
    hpBonus: 75,
    armorBonus: 3.5,
    enBonus: 0,
    boostSpeedPct: 0,
    dmgPct: 0,
    colorHex: '#64748b',
  },
  {
    id: 'bp_vfin_crest',
    name: 'Commander Crest Fin',
    mount: 'waist',
    visualKind: 'vfin_crest',
    shortDesc: 'Enhanced ace telemetry',
    creditCost: 180,
    hpBonus: 30,
    armorBonus: 1,
    enBonus: 16,
    boostSpeedPct: 3,
    dmgPct: 4,
    colorHex: '#f59e0b',
  },
];

export const BUILDER_PART_MAP: Readonly<Record<string, GundamBuilderPartDef>> =
  Object.fromEntries(GUNDAM_BUILDER_PARTS.map((b) => [b.id, b]));

// ── 2. EX/OP Skills & Mastery ────────────────────────────────────────────────

export interface GundamExSkillDef {
  readonly id: string;
  readonly name: string;
  readonly kind: 'EX' | 'OP';
  readonly shortDesc: string;
  readonly activeDesc: string;
  readonly cooldownSec: number;
  readonly enCost: number;
  readonly hpPct: number;
  readonly armorFlat: number;
  readonly enPct: number;
  readonly dmgPct: number;
  readonly boostSpeedPct: number;
  readonly staggerPct: number;
}

export const GUNDAM_EX_SKILLS: readonly GundamExSkillDef[] = [
  {
    id: 'ex_head_vulcans',
    name: '60mm Head Vulcans',
    kind: 'OP',
    shortDesc: 'Steady suppression stagger pressure',
    activeDesc: 'Rapid burst hitting up to 4 foes (130m) + stagger',
    cooldownSec: 7,
    enCost: 12,
    hpPct: 0,
    armorFlat: 1,
    enPct: 0,
    dmgPct: 4,
    boostSpeedPct: 0,
    staggerPct: 10,
  },
  {
    id: 'ex_core_block',
    name: 'Core Block Reinforcement',
    kind: 'EX',
    shortDesc: 'Reinforced torso survivability',
    activeDesc: 'Restore 22% HP, 40% Shield & clear stagger',
    cooldownSec: 14,
    enCost: 16,
    hpPct: 14,
    armorFlat: 4,
    enPct: 5,
    dmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 0,
  },
  {
    id: 'ex_beam_saber_twin',
    name: 'Twin Beam Saber Surge',
    kind: 'EX',
    shortDesc: 'High-output close/beam power',
    activeDesc: 'Wide 46m shield-piercing slash + lunge',
    cooldownSec: 12,
    enCost: 18,
    hpPct: 0,
    armorFlat: 0,
    enPct: 8,
    dmgPct: 12,
    boostSpeedPct: 4,
    staggerPct: 6,
  },
  {
    id: 'ex_char_overdrive',
    name: 'Red Comet Overdrive',
    kind: 'EX',
    shortDesc: 'Three-times thrust response',
    activeDesc: '+55% EN, cool weapons & 6s +35% SPD / +25% DMG',
    cooldownSec: 16,
    enCost: 10,
    hpPct: 0,
    armorFlat: 0,
    enPct: 12,
    dmgPct: 6,
    boostSpeedPct: 18,
    staggerPct: 0,
  },
  {
    id: 'ex_gouf_heat_shock',
    name: 'Heat Rod Arc Discharge',
    kind: 'OP',
    shortDesc: 'Heavy stagger-breaking surge',
    activeDesc: '68m shock pulse dealing heavy stagger break',
    cooldownSec: 11,
    enCost: 16,
    hpPct: 4,
    armorFlat: 2,
    enPct: 0,
    dmgPct: 7,
    boostSpeedPct: 0,
    staggerPct: 18,
  },
  {
    id: 'ex_hyper_bazooka',
    name: 'Hyper Bazooka Barrage',
    kind: 'EX',
    shortDesc: 'Explosive armor-cracking payload',
    activeDesc: 'Long-range 190m AoE salvo hitting units & bases',
    cooldownSec: 15,
    enCost: 22,
    hpPct: 0,
    armorFlat: 1,
    enPct: 0,
    dmgPct: 15,
    boostSpeedPct: 0,
    staggerPct: 14,
  },
];

export const EX_SKILL_MAP: Readonly<Record<string, GundamExSkillDef>> =
  Object.fromEntries(GUNDAM_EX_SKILLS.map((s) => [s.id, s]));

// ── 2b. Ability Cartridges (Tactical Combat Chips) ───────────────────────────

export interface GundamCartridgeDef {
  readonly id: string;
  readonly name: string;
  readonly shortDesc: string;
  readonly creditCost: number;
  readonly alloyCost: number;
  readonly hpPct: number;
  readonly armorFlat: number;
  readonly enPct: number;
  readonly beamDmgPct: number;
  readonly boostSpeedPct: number;
  readonly staggerPct: number;
  readonly heatCoolPct: number;
  readonly enRegenPct: number;
  readonly hpRegenPerSec: number;
  readonly salvageBonusPct: number;
  readonly radarBonusPct: number;
  readonly exCooldownMult: number;
  readonly warshipLinkPowerPct: number;
  readonly warshipLinkCooldownMult: number;
}

export const GUNDAM_CARTRIDGES: readonly GundamCartridgeDef[] = [
  {
    id: 'cart_coolant_loop',
    name: 'Coolant Loop',
    shortDesc: '+28% weapon heat cooling',
    creditCost: 80,
    alloyCost: 40,
    hpPct: 0,
    armorFlat: 0,
    enPct: 0,
    beamDmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 0,
    heatCoolPct: 28,
    enRegenPct: 0,
    hpRegenPerSec: 0,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 1,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_capacitor_bank',
    name: 'Capacitor Bank',
    shortDesc: '+22% EN regen · +8% Max EN',
    creditCost: 90,
    alloyCost: 50,
    hpPct: 0,
    armorFlat: 0,
    enPct: 8,
    beamDmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 0,
    heatCoolPct: 0,
    enRegenPct: 22,
    hpRegenPerSec: 0,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 1,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_stagger_core',
    name: 'Impact Stabilizer',
    shortDesc: '+20% stagger break · +3 armor',
    creditCost: 110,
    alloyCost: 60,
    hpPct: 0,
    armorFlat: 3,
    enPct: 0,
    beamDmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 20,
    heatCoolPct: 0,
    enRegenPct: 0,
    hpRegenPerSec: 0,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 1,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_repair_nanites',
    name: 'Field Repair Nanites',
    shortDesc: 'Restore +6 hero HP / sec',
    creditCost: 120,
    alloyCost: 70,
    hpPct: 0,
    armorFlat: 0,
    enPct: 0,
    beamDmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 0,
    heatCoolPct: 0,
    enRegenPct: 0,
    hpRegenPerSec: 6,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 1,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_salvage_scanner',
    name: 'Salvage Scanner',
    shortDesc: '+25% salvage · +12% radar',
    creditCost: 100,
    alloyCost: 50,
    hpPct: 0,
    armorFlat: 0,
    enPct: 0,
    beamDmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 0,
    heatCoolPct: 0,
    enRegenPct: 0,
    hpRegenPerSec: 0,
    salvageBonusPct: 25,
    radarBonusPct: 12,
    exCooldownMult: 1,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_overclock_bus',
    name: 'Overclock Bus',
    shortDesc: '-20% EX CD · +6% weapon DMG',
    creditCost: 150,
    alloyCost: 85,
    hpPct: 0,
    armorFlat: 0,
    enPct: 0,
    beamDmgPct: 6,
    boostSpeedPct: 0,
    staggerPct: 0,
    heatCoolPct: 0,
    enRegenPct: 0,
    hpRegenPerSec: 0,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 0.8,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_thruster_trim',
    name: 'Thruster Trim',
    shortDesc: '+12% boost SPD · +10% EN regen',
    creditCost: 95,
    alloyCost: 50,
    hpPct: 0,
    armorFlat: 0,
    enPct: 0,
    beamDmgPct: 0,
    boostSpeedPct: 12,
    staggerPct: 0,
    heatCoolPct: 0,
    enRegenPct: 10,
    hpRegenPerSec: 0,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 1,
    warshipLinkPowerPct: 0,
    warshipLinkCooldownMult: 1,
  },
  {
    id: 'cart_warship_uplink',
    name: 'Warship Uplink',
    shortDesc: '+30% Link power · -22% Link CD',
    creditCost: 160,
    alloyCost: 90,
    hpPct: 0,
    armorFlat: 0,
    enPct: 0,
    beamDmgPct: 0,
    boostSpeedPct: 0,
    staggerPct: 0,
    heatCoolPct: 0,
    enRegenPct: 0,
    hpRegenPerSec: 0,
    salvageBonusPct: 0,
    radarBonusPct: 0,
    exCooldownMult: 1,
    warshipLinkPowerPct: 30,
    warshipLinkCooldownMult: 0.78,
  },
];

export const CARTRIDGE_MAP: Readonly<Record<string, GundamCartridgeDef>> =
  Object.fromEntries(GUNDAM_CARTRIDGES.map((c) => [c.id, c]));

export function craftCartridge(
  save: GundamSaveDataV1,
  cartridgeId: string,
  nowMs = Date.now(),
): WorkshopResult {
  const def = CARTRIDGE_MAP[cartridgeId];
  if (!def) return { ok: false, reason: 'Unknown cartridge' };
  if (save.ownedCartridges.includes(cartridgeId)) {
    return { ok: false, reason: 'Cartridge already crafted' };
  }
  if (save.credits < def.creditCost) {
    return { ok: false, reason: `Need ${def.creditCost} GP` };
  }
  if (save.alloyBank < def.alloyCost) {
    return { ok: false, reason: `Need ${def.alloyCost} Alloy` };
  }
  save.credits -= def.creditCost;
  save.alloyBank -= def.alloyCost;
  save.ownedCartridges.push(cartridgeId);
  save.updatedAtMs = nowMs;
  return { ok: true };
}

// ── 3. Workshop Transactions (Enhance / Inherit / Evolve / Mastery) ──────────

export interface WorkshopResult {
  readonly ok: boolean;
  readonly reason?: string;
}

export function enhancePartWithAlloy(
  save: GundamSaveDataV1,
  instanceId: string,
  alloyAmount = 60,
  nowMs = Date.now(),
): WorkshopResult & { xpGained: number; levelsGained: number } {
  const part = save.partsInventory.find((p) => p.instanceId === instanceId);
  if (!part) return { ok: false, reason: 'Part not found', xpGained: 0, levelsGained: 0 };
  if (part.level >= GUNPLA_PART_MAX_LEVEL) {
    return { ok: false, reason: 'Part is already max level', xpGained: 0, levelsGained: 0 };
  }
  const cost = Math.max(20, Math.round(alloyAmount));
  if (save.alloyBank < cost) {
    return { ok: false, reason: `Need ${cost} Alloy`, xpGained: 0, levelsGained: 0 };
  }
  const xpGained = Math.round(cost * 2.2);
  const startLv = part.level;
  part.xp += xpGained;
  while (part.level < GUNPLA_PART_MAX_LEVEL && part.xp >= xpForPartLevel(part.level)) {
    part.xp -= xpForPartLevel(part.level);
    part.level += 1;
  }
  if (part.level >= GUNPLA_PART_MAX_LEVEL) part.xp = 0;
  save.alloyBank -= cost;
  save.updatedAtMs = nowMs;
  return { ok: true, xpGained, levelsGained: part.level - startLv };
}

export function getEvolveRequirement(rarity: GundamPartRarity): {
  nextRarity: GundamPartRarity | null;
  minLevel: number;
  creditCost: number;
  alloyCost: number;
} {
  if (rarity === 'common') {
    return { nextRarity: 'rare', minLevel: 1, creditCost: 140, alloyCost: 50 };
  }
  if (rarity === 'rare') {
    return { nextRarity: 'epic', minLevel: 3, creditCost: 280, alloyCost: 110 };
  }
  if (rarity === 'epic') {
    return { nextRarity: 'prototype', minLevel: 6, creditCost: 520, alloyCost: 200 };
  }
  return { nextRarity: null, minLevel: 99, creditCost: 0, alloyCost: 0 };
}

export function evolvePartRarity(
  save: GundamSaveDataV1,
  instanceId: string,
  nowMs = Date.now(),
): WorkshopResult & { newRarity?: GundamPartRarity } {
  const part = save.partsInventory.find((p) => p.instanceId === instanceId);
  if (!part) return { ok: false, reason: 'Part not found' };
  const req = getEvolveRequirement(part.rarity);
  if (!req.nextRarity) return { ok: false, reason: 'Already at max Prototype tier' };
  if (part.level < req.minLevel) {
    return { ok: false, reason: `Requires Lv.${req.minLevel}` };
  }
  if (save.credits < req.creditCost || save.alloyBank < req.alloyCost) {
    return { ok: false, reason: `Need ${req.creditCost} GP and ${req.alloyCost} Alloy` };
  }
  save.credits -= req.creditCost;
  save.alloyBank -= req.alloyCost;
  part.rarity = req.nextRarity;
  // Bonus affix roll on evolution if slot open
  if (part.affixes.length < RARITY_TRAIT_SLOTS[part.rarity]) {
    const fallbackPool: readonly GundamPartAffix[] = [
      { id: 'hp_pct', value: 5 },
      { id: 'en_pct', value: 6 },
      { id: 'beam_dmg_pct', value: 5 },
      { id: 'stagger_pct', value: 6 },
    ];
    const next = fallbackPool.find((f) => !part.affixes.some((a) => a.id === f.id));
    if (next) part.affixes.push({ ...next });
  }
  save.updatedAtMs = nowMs;
  return { ok: true, newRarity: part.rarity };
}

export function inheritPartTrait(
  save: GundamSaveDataV1,
  targetInstanceId: string,
  donorInstanceId: string,
  donorAffixIdx = 0,
  replaceTargetIdx: number | null = null,
  nowMs = Date.now(),
): WorkshopResult & { gpCost: number } {
  const gpCost = 100;
  if (targetInstanceId === donorInstanceId) {
    return { ok: false, reason: 'Cannot inherit from the same part', gpCost: 0 };
  }
  const target = save.partsInventory.find((p) => p.instanceId === targetInstanceId);
  const donor = save.partsInventory.find((p) => p.instanceId === donorInstanceId);
  if (!target || !donor) return { ok: false, reason: 'Part missing', gpCost: 0 };
  const affix = donor.affixes[donorAffixIdx];
  if (!affix) return { ok: false, reason: 'Donor has no trait to inherit', gpCost: 0 };
  if (save.credits < gpCost) return { ok: false, reason: `Need ${gpCost} GP`, gpCost };

  const maxSlots = RARITY_TRAIT_SLOTS[target.rarity];
  if (target.affixes.length >= maxSlots && replaceTargetIdx === null) {
    // Replace weakest/last slot cleanly when full
    target.affixes[target.affixes.length - 1] = { ...affix };
  } else if (replaceTargetIdx !== null && replaceTargetIdx >= 0 && replaceTargetIdx < target.affixes.length) {
    target.affixes[replaceTargetIdx] = { ...affix };
  } else {
    target.affixes.push({ ...affix });
  }

  save.credits -= gpCost;
  save.partsInventory = save.partsInventory.filter((p) => p.instanceId !== donorInstanceId);
  for (const l of save.loadouts) {
    for (const slot of Object.keys(l.parts) as GundamSocketSlot[]) {
      if (l.parts[slot] === donorInstanceId) l.parts[slot] = null;
    }
  }
  save.updatedAtMs = nowMs;
  return { ok: true, gpCost };
}

export function trainPartMastery(
  save: GundamSaveDataV1,
  instanceId: string,
  deltaXp: number,
  gpCost = 0,
  nowMs = Date.now(),
): WorkshopResult & { masteredNow: boolean } {
  const part = save.partsInventory.find((p) => p.instanceId === instanceId);
  if (!part) return { ok: false, reason: 'Part not found', masteredNow: false };
  if (!part.exSkillId) return { ok: false, reason: 'Part carries no EX/OP skill', masteredNow: false };
  if (part.mastered) return { ok: false, reason: 'Skill already mastered', masteredNow: false };
  if (gpCost > 0 && save.credits < gpCost) {
    return { ok: false, reason: `Need ${gpCost} GP`, masteredNow: false };
  }
  save.credits -= gpCost;
  part.masteryXp = Math.min(EX_MASTERY_MAX, Math.round(part.masteryXp + Math.max(1, deltaXp)));
  let masteredNow = false;
  if (part.masteryXp >= EX_MASTERY_MAX) {
    part.mastered = true;
    masteredNow = true;
    if (!save.masteredExSkills.includes(part.exSkillId)) {
      save.masteredExSkills.push(part.exSkillId);
    }
  }
  save.updatedAtMs = nowMs;
  return { ok: true, masteredNow };
}

/** Grants mastery XP to every equipped EX/OP part after completing a sortie. */
export function awardEquippedPartMastery(
  save: GundamSaveDataV1,
  victory: boolean,
): string[] {
  const active = save.loadouts.find((l) => l.loadoutId === save.activeLoadoutId);
  if (!active) return [];
  const gain = victory ? 35 : 15;
  const newlyMastered: string[] = [];
  for (const pid of Object.values(active.parts)) {
    if (!pid) continue;
    const part = save.partsInventory.find((p) => p.instanceId === pid);
    if (!part || !part.exSkillId || part.mastered) continue;
    part.masteryXp = Math.min(EX_MASTERY_MAX, part.masteryXp + gain);
    if (part.masteryXp >= EX_MASTERY_MAX) {
      part.mastered = true;
      if (!save.masteredExSkills.includes(part.exSkillId)) {
        save.masteredExSkills.push(part.exSkillId);
        newlyMastered.push(part.exSkillId);
      }
    }
  }
  return newlyMastered;
}

export function getRarityIndex(rarity: GundamPartRarity): number {
  return RARITY_SEQ.indexOf(rarity);
}

// ── 4. 6-Slot Warship Bridge Crew ────────────────────────────────────────────

export interface GundamBridgeSeatDef {
  readonly seat: GundamBridgeSeat;
  readonly label: string;
  readonly bonusLabel: string;
}

export const GUNDAM_BRIDGE_SEATS: readonly GundamBridgeSeatDef[] = [
  { seat: 'captain', label: 'Captain', bonusLabel: 'Fleet Max HP' },
  { seat: 'helm', label: 'Helm', bonusLabel: 'Evasion & Armor' },
  { seat: 'comms', label: 'Comms', bonusLabel: 'Radar Range' },
  { seat: 'navigation', label: 'Navigation', bonusLabel: 'Fleet Speed' },
  { seat: 'maintenance', label: 'Maintenance', bonusLabel: 'EN Regen' },
  { seat: 'guest', label: 'Guest', bonusLabel: 'Pilot XP Bonus' },
];

export interface GundamRecruitablePilotDef {
  readonly pilotId: string;
  readonly name: string;
  readonly roleHint: string;
  readonly creditCost: number;
}

export const GUNDAM_RECRUITABLE_PILOTS: readonly GundamRecruitablePilotDef[] = [
  { pilotId: 'kai_shiden', name: 'Kai Shiden', roleHint: 'Mid-range marksman', creditCost: 150 },
  { pilotId: 'hayato_kobayashi', name: 'Hayato Kobayashi', roleHint: 'Artillery support', creditCost: 150 },
  { pilotId: 'ryu_jose', name: 'Ryu Jose', roleHint: 'Steadfast defender', creditCost: 180 },
  { pilotId: 'ramba_ral', name: 'Ramba Ral', roleHint: 'Veteran Zeon ace', creditCost: 300 },
];

export function recruitPilot(
  save: GundamSaveDataV1,
  pilotId: string,
  nowMs = Date.now(),
): WorkshopResult {
  if (save.pilots[pilotId]) return { ok: false, reason: 'Already recruited' };
  const def = GUNDAM_RECRUITABLE_PILOTS.find((p) => p.pilotId === pilotId);
  if (!def) return { ok: false, reason: 'Unknown pilot' };
  if (save.credits < def.creditCost) {
    return { ok: false, reason: `Need ${def.creditCost} GP` };
  }
  save.credits -= def.creditCost;
  save.pilots[pilotId] = {
    pilotId: def.pilotId,
    name: def.name,
    timelineId: 'uc',
    level: 1,
    xp: 0,
    sorties: 0,
    kills: 0,
  };
  save.updatedAtMs = nowMs;
  return { ok: true };
}

export function assignBridgeCrew(
  save: GundamSaveDataV1,
  seat: GundamBridgeSeat,
  pilotId: string | null,
  nowMs = Date.now(),
): WorkshopResult {
  if (pilotId !== null && !save.pilots[pilotId]) {
    return { ok: false, reason: 'Pilot not in roster' };
  }
  if (pilotId !== null) {
    for (const s of ALL_BRIDGE_SEATS) {
      if (s !== seat && save.bridgeCrew[s] === pilotId) {
        save.bridgeCrew[s] = null;
      }
    }
  }
  save.bridgeCrew[seat] = pilotId;
  save.updatedAtMs = nowMs;
  return { ok: true };
}

export interface GundamBridgeCrewBonuses {
  readonly fleetHpMult: number;
  readonly fleetArmorFlat: number;
  readonly radarMult: number;
  readonly fleetSpeedMult: number;
  readonly enRegenMult: number;
  readonly xpMult: number;
  readonly filledSeats: number;
}

export function computeBridgeCrewBonuses(save: GundamSaveDataV1): GundamBridgeCrewBonuses {
  const lv = (seat: GundamBridgeSeat): number => {
    const pid = save.bridgeCrew[seat];
    if (!pid) return 0;
    return Math.max(1, save.pilots[pid]?.level ?? 1);
  };
  const cap = lv('captain');
  const helm = lv('helm');
  const comms = lv('comms');
  const nav = lv('navigation');
  const maint = lv('maintenance');
  const guest = lv('guest');
  const filledSeats = ALL_BRIDGE_SEATS.filter((s) => save.bridgeCrew[s] !== null).length;

  return {
    fleetHpMult: 1 + (cap > 0 ? 0.04 + (cap - 1) * 0.015 : 0),
    fleetArmorFlat: helm > 0 ? Math.min(10, 1 + Math.floor((helm - 1) * 0.6)) : 0,
    radarMult: 1 + (comms > 0 ? 0.08 + (comms - 1) * 0.025 : 0),
    fleetSpeedMult: 1 + (nav > 0 ? 0.05 + (nav - 1) * 0.015 : 0),
    enRegenMult: 1 + (maint > 0 ? 0.1 + (maint - 1) * 0.025 : 0),
    xpMult: 1 + (guest > 0 ? 0.15 + (guest - 1) * 0.04 : 0),
    filledSeats,
  };
}

// ── 5. UC 1979 Development Tree (Zero-Spoiler Vault) ─────────────────────────

export interface GundamDevTreeNode {
  readonly fromUnitId: string;
  readonly toUnitId: string;
  readonly creditCost: number;
  readonly alloyCost: number;
  readonly requiredVictories: number;
  readonly branchLabel: string;
}

export const UC_DEV_TREE: readonly GundamDevTreeNode[] = [
  { fromUnitId: 'eff_ball', toUnitId: 'eff_gm', creditCost: 120, alloyCost: 60, requiredVictories: 0, branchLabel: 'EFF Mass-Prod' },
  { fromUnitId: 'eff_gm', toUnitId: 'eff_rx78_2', creditCost: 260, alloyCost: 120, requiredVictories: 1, branchLabel: 'EFF Prototype' },
  { fromUnitId: 'eff_core_fighter', toUnitId: 'eff_rx78_2', creditCost: 220, alloyCost: 100, requiredVictories: 1, branchLabel: 'Core Block' },
  { fromUnitId: 'eff_rx78_2', toUnitId: 'eff_white_base', creditCost: 480, alloyCost: 240, requiredVictories: 2, branchLabel: 'Flagship' },
  { fromUnitId: 'zeon_zaku_i', toUnitId: 'zeon_zaku_ii', creditCost: 110, alloyCost: 50, requiredVictories: 0, branchLabel: 'Zeon Line' },
  { fromUnitId: 'zeon_zaku_ii', toUnitId: 'zeon_gouf', creditCost: 240, alloyCost: 110, requiredVictories: 1, branchLabel: 'Ground Ace' },
  { fromUnitId: 'zeon_zaku_ii', toUnitId: 'zeon_char_zaku', creditCost: 300, alloyCost: 140, requiredVictories: 1, branchLabel: 'Commander' },
  { fromUnitId: 'zeon_gouf', toUnitId: 'zeon_musai', creditCost: 460, alloyCost: 220, requiredVictories: 2, branchLabel: 'Cruiser' },
];

export function isDevUnitDiscovered(save: GundamSaveDataV1, unitId: string): boolean {
  if (save.unlockedUnits.includes(unitId)) return true;
  if ((save.getGauges[unitId] ?? 0) > 0) return true;
  return UC_DEV_TREE.some(
    (n) => n.toUnitId === unitId && save.unlockedUnits.includes(n.fromUnitId),
  );
}

export function developUnit(
  save: GundamSaveDataV1,
  node: GundamDevTreeNode,
  nowMs = Date.now(),
): WorkshopResult {
  if (save.unlockedUnits.includes(node.toUnitId)) {
    return { ok: false, reason: 'Already unlocked' };
  }
  if (!save.unlockedUnits.includes(node.fromUnitId)) {
    return { ok: false, reason: `Unlock ${GUNDAM_UNITS[node.fromUnitId]?.modelCode ?? node.fromUnitId} first` };
  }
  if (save.totalVictories < node.requiredVictories) {
    return { ok: false, reason: `Requires ${node.requiredVictories} victories` };
  }
  if (save.credits < node.creditCost || save.alloyBank < node.alloyCost) {
    return { ok: false, reason: `Need ${node.creditCost} GP and ${node.alloyCost} Alloy` };
  }
  save.credits -= node.creditCost;
  save.alloyBank -= node.alloyCost;
  save.unlockedUnits.push(node.toUnitId);
  save.getGauges[node.toUnitId] = 100;
  save.updatedAtMs = nowMs;
  return { ok: true };
}

// ── 6. Offline Patrol Dispatch (`Date.now()` delta timers) ───────────────────

export interface GundamDispatchMissionDef {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly durationMs: number;
  readonly creditReward: number;
  readonly alloyReward: number;
  readonly pilotXpReward: number;
  readonly scenarioLootId: string;
  readonly lootRank: 'B' | 'A' | 'S';
}

export const GUNDAM_DISPATCH_MISSIONS: readonly GundamDispatchMissionDef[] = [
  {
    id: 'dispatch_side7_sweep',
    title: 'Side 7 Debris Sweep',
    subtitle: 'Short colony perimeter recovery patrol',
    durationMs: 15 * 60_000,
    creditReward: 140,
    alloyReward: 85,
    pilotXpReward: 65,
    scenarioLootId: 'uc_side_7',
    lootRank: 'B',
  },
  {
    id: 'dispatch_loum_escort',
    title: 'Loum Freighter Escort',
    subtitle: 'Zero-G convoy guard through asteroid shoals',
    durationMs: 45 * 60_000,
    creditReward: 310,
    alloyReward: 190,
    pilotXpReward: 145,
    scenarioLootId: 'uc_battle_of_loum',
    lootRank: 'A',
  },
  {
    id: 'dispatch_odessa_salvage',
    title: 'Odessa Salvage Run',
    subtitle: 'Deep gravity-well extraction for rare frames',
    durationMs: 2 * 60 * 60_000,
    creditReward: 620,
    alloyReward: 380,
    pilotXpReward: 290,
    scenarioLootId: 'uc_operation_odessa',
    lootRank: 'S',
  },
];

export const DISPATCH_MISSION_MAP: Readonly<Record<string, GundamDispatchMissionDef>> =
  Object.fromEntries(GUNDAM_DISPATCH_MISSIONS.map((m) => [m.id, m]));

export function isUnitOnDispatch(save: GundamSaveDataV1, unitId: string): boolean {
  return save.dispatches.some((d) => !d.claimed && d.unitId === unitId);
}

export function isPilotOnDispatch(save: GundamSaveDataV1, pilotId: string): boolean {
  return save.dispatches.some((d) => !d.claimed && d.pilotId === pilotId);
}

export function getDispatchProgress(
  dispatch: GundamDispatchRecord,
  nowMs = Date.now(),
): { progress01: number; remainingMs: number; ready: boolean } {
  const elapsed = Math.max(0, nowMs - dispatch.startedAtMs);
  const progress01 = Math.min(1, elapsed / Math.max(1, dispatch.durationMs));
  const remainingMs = Math.max(0, dispatch.durationMs - elapsed);
  return { progress01, remainingMs, ready: elapsed >= dispatch.durationMs };
}

export function startDispatch(
  save: GundamSaveDataV1,
  missionId: string,
  unitId: string,
  pilotId: string,
  nowMs = Date.now(),
): WorkshopResult & { dispatch?: GundamDispatchRecord } {
  const mission = DISPATCH_MISSION_MAP[missionId];
  if (!mission) return { ok: false, reason: 'Unknown patrol route' };
  if (!save.unlockedUnits.includes(unitId)) return { ok: false, reason: 'Unit not unlocked' };
  if (!save.pilots[pilotId]) return { ok: false, reason: 'Pilot not in roster' };
  if (isUnitOnDispatch(save, unitId)) return { ok: false, reason: 'Unit already on patrol' };
  if (isPilotOnDispatch(save, pilotId)) return { ok: false, reason: 'Pilot already on patrol' };
  if (save.dispatches.filter((d) => !d.claimed).length >= 3) {
    return { ok: false, reason: 'Maximum 3 active patrols' };
  }
  const dispatch: GundamDispatchRecord = {
    dispatchId: `dsp_${missionId}_${nowMs}`,
    missionId,
    unitId,
    pilotId,
    startedAtMs: nowMs,
    durationMs: mission.durationMs,
    claimed: false,
  };
  save.dispatches.push(dispatch);
  save.updatedAtMs = nowMs;
  return { ok: true, dispatch };
}

export function claimDispatch(
  save: GundamSaveDataV1,
  dispatchId: string,
  nowMs = Date.now(),
): WorkshopResult & {
  credits: number;
  alloy: number;
  lootPart: GundamPartInstance | null;
} {
  const dsp = save.dispatches.find((d) => d.dispatchId === dispatchId);
  if (!dsp) return { ok: false, reason: 'Dispatch not found', credits: 0, alloy: 0, lootPart: null };
  if (dsp.claimed) return { ok: false, reason: 'Already claimed', credits: 0, alloy: 0, lootPart: null };
  const prog = getDispatchProgress(dsp, nowMs);
  if (!prog.ready) return { ok: false, reason: 'Patrol still underway', credits: 0, alloy: 0, lootPart: null };
  const mission = DISPATCH_MISSION_MAP[dsp.missionId];
  if (!mission) return { ok: false, reason: 'Mission missing', credits: 0, alloy: 0, lootPart: null };

  dsp.claimed = true;
  const crewBonus = computeBridgeCrewBonuses(save);
  save.credits += mission.creditReward;
  save.alloyBank += mission.alloyReward;
  const pilot = save.pilots[dsp.pilotId];
  if (pilot) {
    pilot.sorties += 1;
    pilot.xp += Math.round(mission.pilotXpReward * crewBonus.xpMult);
    while (pilot.level < 99 && pilot.xp >= 100 + Math.max(0, pilot.level - 1) * 45) {
      pilot.xp -= 100 + Math.max(0, pilot.level - 1) * 45;
      pilot.level += 1;
    }
  }
  const lootPart =
    save.partsInventory.length < 180
      ? rollSortieLootPart(mission.scenarioLootId, mission.lootRank, true, nowMs)
      : null;
  if (lootPart) save.partsInventory.push(lootPart);
  save.updatedAtMs = nowMs;
  return {
    ok: true,
    credits: mission.creditReward,
    alloy: mission.alloyReward,
    lootPart,
  };
}

// ── 7. Loadout Modifier Compiler & Visual Spec Projection ────────────────────

export interface GundamLoadoutVisualSpec {
  readonly baseUnitId: string;
  readonly socketSourceUnitIds: Partial<Record<GundamSocketSlot, string>>;
  readonly paint: GundamFactionPalette;
  readonly builderPartIds: readonly string[];
}

export interface GundamCompiledLoadoutModifiers {
  readonly loadoutId: string;
  readonly loadoutName: string;
  readonly baseUnitId: string;
  readonly activePilotId: string;
  readonly powerScore: number;
  readonly hpBonusFlat: number;
  readonly hpMult: number;
  readonly armorBonusFlat: number;
  readonly enBonusFlat: number;
  readonly enMult: number;
  readonly beamDmgMult: number;
  readonly boostSpeedMult: number;
  readonly staggerMult: number;
  readonly heatCoolMult: number;
  readonly heroEnRegenMult: number;
  readonly heroHpRegenPerSec: number;
  readonly salvageMult: number;
  readonly exCooldownMult: number;
  readonly warshipLinkPowerMult: number;
  readonly warshipLinkCooldownMult: number;
  readonly equippedExSkillIds: readonly string[];
  readonly equippedCartridges: readonly string[];
  readonly crew: GundamBridgeCrewBonuses;
  readonly visualSpec: GundamLoadoutVisualSpec;
}

export function getActiveLoadout(save: GundamSaveDataV1): GundamGunplaLoadout {
  return (
    save.loadouts.find((l) => l.loadoutId === save.activeLoadoutId) ??
    save.loadouts[0]!
  );
}

/**
 * Compiles the active Gunpla loadout + Builder Parts + Mastered EX/OP skills +
 * 6-slot Bridge Crew multipliers into a pure flat modifier object for `GundamSim`
 * and the 3D Hangar / Skirmish composite rig factory.
 */
export function compileActiveLoadoutModifiers(
  save: GundamSaveDataV1,
): GundamCompiledLoadoutModifiers {
  const loadout = getActiveLoadout(save);
  const partMap = new Map(save.partsInventory.map((p) => [p.instanceId, p]));
  const socketSourceUnitIds: Partial<Record<GundamSocketSlot, string>> = {};

  let hpBonusFlat = 0;
  let armorBonusFlat = 0;
  let enBonusFlat = 0;
  let hpPct = 0;
  let enPct = 0;
  let dmgPct = 0;
  let boostPct = 0;
  let staggerPct = 0;
  let powerScore = 0;

  for (const [slot, instanceId] of Object.entries(loadout.parts) as [
    GundamSocketSlot,
    string | null,
  ][]) {
    if (!instanceId) continue;
    const part = partMap.get(instanceId);
    if (!part) continue;
    socketSourceUnitIds[slot] = part.sourceUnitId;
    const st = computePartStats(part);
    hpBonusFlat += st.hpBonus;
    armorBonusFlat += st.armorBonus;
    enBonusFlat += st.enBonus;
    powerScore += st.powerScore;
    for (const af of part.affixes) {
      if (af.id === 'hp_pct') hpPct += af.value;
      else if (af.id === 'armor_flat') armorBonusFlat += af.value;
      else if (af.id === 'en_pct') enPct += af.value;
      else if (af.id === 'beam_dmg_pct') dmgPct += af.value;
      else if (af.id === 'boost_speed_pct') boostPct += af.value;
      else if (af.id === 'stagger_pct') staggerPct += af.value;
    }
  }

  const builderPartIds = loadout.builderParts.slice(0, MAX_BUILDER_PARTS);
  for (const bpId of builderPartIds) {
    const bp = BUILDER_PART_MAP[bpId];
    if (!bp) continue;
    hpBonusFlat += bp.hpBonus;
    armorBonusFlat += bp.armorBonus;
    enBonusFlat += bp.enBonus;
    boostPct += bp.boostSpeedPct;
    dmgPct += bp.dmgPct;
    powerScore += Math.round(bp.hpBonus * 0.6 + bp.armorBonus * 14 + bp.enBonus * 3 + (bp.boostSpeedPct + bp.dmgPct) * 8);
  }

  const equippedExSkillIds: string[] = [];
  for (const exId of loadout.equippedExSkillIds.slice(0, MAX_EQUIPPED_EX_SKILLS)) {
    if (!save.masteredExSkills.includes(exId)) continue;
    const ex = EX_SKILL_MAP[exId];
    if (!ex) continue;
    equippedExSkillIds.push(exId);
    hpPct += ex.hpPct;
    armorBonusFlat += ex.armorFlat;
    enPct += ex.enPct;
    dmgPct += ex.dmgPct;
    boostPct += ex.boostSpeedPct;
    staggerPct += ex.staggerPct;
    powerScore += 85;
  }

  let heatCoolPct = 0;
  let enRegenPct = 0;
  let heroHpRegenPerSec = 0;
  let salvageBonusPct = 0;
  let radarBonusPct = 0;
  let exCooldownMult = 1;
  let warshipLinkPowerPct = 0;
  let warshipLinkCooldownMult = 1;
  const equippedCartridges: string[] = [];

  for (const cid of loadout.equippedCartridges.slice(0, MAX_EQUIPPED_CARTRIDGES)) {
    if (!save.ownedCartridges.includes(cid)) continue;
    const cart = CARTRIDGE_MAP[cid];
    if (!cart) continue;
    equippedCartridges.push(cid);
    hpPct += cart.hpPct;
    armorBonusFlat += cart.armorFlat;
    enPct += cart.enPct;
    dmgPct += cart.beamDmgPct;
    boostPct += cart.boostSpeedPct;
    staggerPct += cart.staggerPct;
    heatCoolPct += cart.heatCoolPct;
    enRegenPct += cart.enRegenPct;
    heroHpRegenPerSec += cart.hpRegenPerSec;
    salvageBonusPct += cart.salvageBonusPct;
    radarBonusPct += cart.radarBonusPct;
    exCooldownMult *= cart.exCooldownMult;
    warshipLinkPowerPct += cart.warshipLinkPowerPct;
    warshipLinkCooldownMult *= cart.warshipLinkCooldownMult;
    powerScore += 55;
  }

  const baseCrew = computeBridgeCrewBonuses(save);
  const crew: GundamBridgeCrewBonuses =
    radarBonusPct > 0
      ? { ...baseCrew, radarMult: Math.min(1.4, baseCrew.radarMult * (1 + radarBonusPct / 100)) }
      : baseCrew;

  return {
    loadoutId: loadout.loadoutId,
    loadoutName: loadout.name,
    baseUnitId: loadout.baseUnitId,
    activePilotId: save.activePilotId,
    powerScore,
    hpBonusFlat: Math.round(hpBonusFlat),
    hpMult: 1 + hpPct / 100,
    armorBonusFlat: Math.round(armorBonusFlat * 10) / 10,
    enBonusFlat: Math.round(enBonusFlat),
    enMult: 1 + enPct / 100,
    beamDmgMult: 1 + dmgPct / 100,
    boostSpeedMult: 1 + boostPct / 100,
    staggerMult: 1 + staggerPct / 100,
    heatCoolMult: 1 + heatCoolPct / 100,
    heroEnRegenMult: 1 + enRegenPct / 100,
    heroHpRegenPerSec,
    salvageMult: 1 + salvageBonusPct / 100,
    exCooldownMult,
    warshipLinkPowerMult: 1 + warshipLinkPowerPct / 100,
    warshipLinkCooldownMult,
    equippedExSkillIds,
    equippedCartridges,
    crew,
    visualSpec: {
      baseUnitId: loadout.baseUnitId,
      socketSourceUnitIds,
      paint: { ...loadout.paint },
      builderPartIds,
    },
  };
}

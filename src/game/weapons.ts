import type { MoveSpec, SouthParkBoyId } from './types';

export type MeleeWeaponId = 'sword' | 'staff' | 'umbrella' | 'dual_daggers' | 'unarmed';
export type RangedWeaponId = 'dual_handguns' | 'machine_gun' | 'fast_shotgun';

export type SouthParkMeleeId =
  | 'sp_sword_truths'
  | 'sp_elf_staff'
  | 'sp_nightstick'
  | 'sp_ninja_sai';

export type SouthParkRangedId =
  | 'sp_boomstick'
  | 'sp_ike_cannon'
  | 'sp_cheesy_poofs'
  | 'sp_shurikens';

export interface MeleeWeaponDef {
  id: MeleeWeaponId;
  name: string;
  shortLabel: string;
  tagline: string;
  comboSummary: [string, string, string];
  moveOverrides: Record<'light1' | 'light2' | 'light3', Partial<MoveSpec>>;
}

export interface RangedWeaponDef {
  id: RangedWeaponId;
  name: string;
  shortLabel: string;
  tagline: string;
  fireCooldown: number;
  damageRatio: number;
  projectileSpeed: number;
  projectilesPerShot: number;
  spreadRadians: number;
  knockbackX: number;
  radius: number;
  life: number;
  autoFire: boolean;
  akimboAlternating?: boolean;
}

export const MELEE_WEAPONS: MeleeWeaponDef[] = [
  {
    id: 'sword',
    name: 'Katana Blade',
    shortLabel: 'Sword',
    tagline: 'Balanced blade combos ending in a directional piercing crescent wave',
    comboSummary: [
      '1: Wide Cleave · Sweeping front arc',
      '2: Iai Dash Cut · High-velocity piercing dash slash',
      '3: Crescent Horizon · Fires a blade wave piercing all foes ahead',
    ],
    moveOverrides: {
      light1: {
        label: 'Iai Cleave',
        damageMult: 0.95,
        rangeX: 94,
        rangeY: 70,
        offsetX: 52,
        lungeVx: 155,
      },
      light2: {
        label: 'Flash Thrust',
        damageMult: 1.18,
        rangeX: 108,
        rangeY: 64,
        offsetX: 60,
        lungeVx: 360,
      },
      light3: {
        label: 'Crescent Horizon',
        damageMult: 1.55,
        rangeX: 112,
        rangeY: 82,
        offsetX: 60,
        knockbackX: 460,
        knockbackY: -220,
        lungeVx: 240,
      },
    },
  },
  {
    id: 'staff',
    name: 'Kinetic Bo Staff',
    shortLabel: 'Staff',
    tagline: 'Extended reach, pole-vault juggle lift, and 360° whirlwind shockwave',
    comboSummary: [
      '1: Long Poke · Extended forward reach & strong pushback',
      '2: Vault Sweep · Vaults upward & launches enemies airborne',
      '3: Cyclone Whirlwind · Hits all around + fires piercing ki lance',
    ],
    moveOverrides: {
      light1: {
        label: 'Staff Thrust',
        damageMult: 0.88,
        rangeX: 122,
        rangeY: 56,
        offsetX: 66,
        knockbackX: 250,
        lungeVx: 140,
      },
      light2: {
        label: 'Sky Vault',
        damageMult: 1.08,
        rangeX: 104,
        rangeY: 86,
        offsetX: 46,
        knockbackX: 150,
        knockbackY: -440,
        launches: true,
        lungeVx: 170,
      },
      light3: {
        label: '360° Whirlwind',
        damageMult: 1.48,
        rangeX: 158,
        rangeY: 96,
        offsetX: 0,
        isArea: true,
        knockbackX: 500,
        knockbackY: -260,
        lungeVx: 60,
      },
    },
  },
  {
    id: 'umbrella',
    name: 'Storm Parasol',
    shortLabel: 'Umbrella',
    tagline: 'Deflects incoming projectiles, glides mid-air, and fans piercing needles',
    comboSummary: [
      '1: Canopy Bash · Destroys & deflects incoming enemy bolts',
      '2: Gale Lift · Launches upward & grants brief canopy air glide',
      '3: Blossom Vortex · Wide spin + fans 3 piercing parasol needles',
    ],
    moveOverrides: {
      light1: {
        label: 'Canopy Snap',
        damageMult: 0.86,
        rangeX: 88,
        rangeY: 78,
        offsetX: 44,
        knockbackX: 210,
        lungeVx: 120,
      },
      light2: {
        label: 'Gale Canopy',
        damageMult: 1.05,
        rangeX: 94,
        rangeY: 92,
        offsetX: 42,
        knockbackX: 180,
        knockbackY: -360,
        launches: true,
        lungeVx: 145,
      },
      light3: {
        label: 'Blossom Spin',
        damageMult: 1.38,
        rangeX: 132,
        rangeY: 84,
        offsetX: 0,
        isArea: true,
        knockbackX: 420,
        knockbackY: -230,
        lungeVx: 180,
      },
    },
  },
  {
    id: 'dual_daggers',
    name: 'Twin Vector Daggers',
    shortLabel: 'Dual Daggers',
    tagline: 'Ultra-fast twin hits, blinking backstab bleed, and piercing kunai barrage',
    comboSummary: [
      '1: Twin Cross · Strikes twice rapidly with high crit pace',
      '2: Shadow Flicker · Fast blink-lunge inflicting Bleed DoT',
      '3: Viper Flurry · Rapid multi-slash + piercing directional kunai',
    ],
    moveOverrides: {
      light1: {
        label: 'Twin Cross',
        startup: 0.036,
        active: 0.085,
        recovery: 0.095,
        damageMult: 0.62,
        rangeX: 74,
        rangeY: 56,
        offsetX: 40,
        knockbackX: 95,
        knockbackY: -60,
        lungeVx: 195,
        hitstop: 0.024,
      },
      light2: {
        label: 'Shadow Flicker',
        startup: 0.045,
        active: 0.095,
        recovery: 0.11,
        damageMult: 1.02,
        rangeX: 86,
        rangeY: 60,
        offsetX: 46,
        knockbackX: 165,
        knockbackY: -120,
        lungeVx: 420,
        hitstop: 0.036,
      },
      light3: {
        label: 'Viper Flurry',
        startup: 0.06,
        active: 0.12,
        recovery: 0.15,
        damageMult: 1.42,
        rangeX: 92,
        rangeY: 68,
        offsetX: 48,
        knockbackX: 390,
        knockbackY: -220,
        lungeVx: 280,
        hitstop: 0.056,
      },
    },
  },
  {
    id: 'unarmed',
    name: 'Vector Fists',
    shortLabel: 'Fists',
    tagline: 'Classic kinetic martial arts combo with crisp punch/roundhouse flow',
    comboSummary: [
      '1: Kinetic Jab · Fast crisp strike',
      '2: Power Cross · Forward lunge follow-up',
      '3: Sky Roundhouse · Heavy knockback finisher',
    ],
    moveOverrides: {
      light1: {},
      light2: {},
      light3: {},
    },
  },
];

export const RANGED_WEAPONS: RangedWeaponDef[] = [
  {
    id: 'dual_handguns',
    name: 'Dual Vector Pistols',
    shortLabel: 'Dual Handguns',
    tagline: 'High-precision alternating akimbo bursts with strong crit & stagger',
    fireCooldown: 0.18,
    damageRatio: 0.85,
    projectileSpeed: 980,
    projectilesPerShot: 2,
    spreadRadians: 0.05,
    knockbackX: 145,
    radius: 6.5,
    life: 1.25,
    autoFire: true,
    akimboAlternating: true,
  },
  {
    id: 'machine_gun',
    name: 'Pulse Submachine Gun',
    shortLabel: 'Machine Gun',
    tagline: 'Blistering full-auto stream that shreds shields and racks up combos fast',
    fireCooldown: 0.078,
    damageRatio: 0.44,
    projectileSpeed: 1080,
    projectilesPerShot: 1,
    spreadRadians: 0.08,
    knockbackX: 65,
    radius: 5,
    life: 1.15,
    autoFire: true,
  },
  {
    id: 'fast_shotgun',
    name: 'Scatter Vector Shotgun',
    shortLabel: 'Fast Shotgun',
    tagline: 'Rapid-pump 6-pellet spread blast that annihilates packs up close',
    fireCooldown: 0.34,
    damageRatio: 0.48,
    projectileSpeed: 900,
    projectilesPerShot: 6,
    spreadRadians: 0.34,
    knockbackX: 240,
    radius: 5.5,
    life: 0.56,
    autoFire: true,
  },
];

export function getMeleeWeaponDef(id?: MeleeWeaponId): MeleeWeaponDef {
  return MELEE_WEAPONS.find((w) => w.id === id) ?? MELEE_WEAPONS[0];
}

export function getRangedWeaponDef(id?: RangedWeaponId): RangedWeaponDef {
  return RANGED_WEAPONS.find((w) => w.id === id) ?? RANGED_WEAPONS[0];
}

export function resolvePlayerMove(baseMove: MoveSpec, weaponId?: MeleeWeaponId): MoveSpec {
  if (!weaponId || weaponId === 'unarmed') return baseMove;
  if (baseMove.id !== 'light1' && baseMove.id !== 'light2' && baseMove.id !== 'light3') {
    return baseMove;
  }
  const def = getMeleeWeaponDef(weaponId);
  const override = def.moveOverrides[baseMove.id];
  if (!override) return baseMove;
  return {
    ...baseMove,
    ...override,
  };
}

export interface SouthParkMeleeDef {
  id: SouthParkMeleeId;
  boyId: SouthParkBoyId;
  name: string;
  shortLabel: string;
  episodeRef: string;
  tagline: string;
  baseType: MeleeWeaponId;
  accentHex: string;
  comboSummary: [string, string, string];
  moveOverrides: Record<'light1' | 'light2' | 'light3', Partial<MoveSpec>>;
}

export interface SouthParkRangedDef {
  id: SouthParkRangedId;
  boyId: SouthParkBoyId;
  name: string;
  shortLabel: string;
  episodeRef: string;
  tagline: string;
  accentHex: string;
  projectileKind: 'pellet' | 'sp_ike' | 'sp_poof' | 'sp_shuriken';
  callout?: string;
  fireCooldown: number;
  damageRatio: number;
  projectileSpeed: number;
  projectilesPerShot: number;
  spreadRadians: number;
  knockbackX: number;
  radius: number;
  life: number;
  akimboAlternating?: boolean;
}

export const SOUTH_PARK_BOY_SIGNATURE_LOADOUTS: Record<
  SouthParkBoyId,
  { melee: SouthParkMeleeId; ranged: SouthParkRangedId }
> = {
  stan: { melee: 'sp_sword_truths', ranged: 'sp_boomstick' },
  kyle: { melee: 'sp_elf_staff', ranged: 'sp_ike_cannon' },
  cartman: { melee: 'sp_nightstick', ranged: 'sp_cheesy_poofs' },
  kenny: { melee: 'sp_ninja_sai', ranged: 'sp_shurikens' },
};

export const SOUTH_PARK_MELEE_WEAPONS: SouthParkMeleeDef[] = [
  {
    id: 'sp_sword_truths',
    boyId: 'stan',
    name: 'Sword of a Thousand Truths',
    shortLabel: 'Truths Sword',
    episodeRef: 'S10E8 · Make Love, Not Warcraft',
    tagline: 'USB-forged pixel broadsword that launches a piercing mana wave on finisher',
    baseType: 'sword',
    accentHex: '#38bdf8',
    comboSummary: [
      '1: Warcraft Cleave · Sweeping pixel-blade slash',
      '2: Foreshadow Dash · Quick piercing forward cut',
      '3: Mana Burn Wave · Fires a piercing Sword-of-Truths beam',
    ],
    moveOverrides: {
      light1: { label: 'Warcraft Cleave', damageMult: 0.98, rangeX: 98, rangeY: 72, offsetX: 54, lungeVx: 160 },
      light2: { label: 'Foreshadow Dash', damageMult: 1.2, rangeX: 112, rangeY: 66, offsetX: 60, lungeVx: 360 },
      light3: { label: 'Mana Burn Wave', damageMult: 1.6, rangeX: 118, rangeY: 86, offsetX: 62, knockbackX: 470, knockbackY: -230, lungeVx: 245 },
    },
  },
  {
    id: 'sp_elf_staff',
    boyId: 'kyle',
    name: 'High Jew Elf King’s Staff',
    shortLabel: 'Elf King Staff',
    episodeRef: 'S17E7–9 · Black Friday Trilogy',
    tagline: 'Gilded Kupa-rival war staff with huge reach, vault juggle, and emerald cyclone',
    baseType: 'staff',
    accentHex: '#22c55e',
    comboSummary: [
      '1: Elf Pole Thrust · Extra-long defensive pushback',
      '2: Zaron Air Vault · Vaults upward & juggles enemies',
      '3: 360° Emerald Cyclone · Hits all around + launches ki lance',
    ],
    moveOverrides: {
      light1: { label: 'Elf Pole Thrust', damageMult: 0.92, rangeX: 126, rangeY: 58, offsetX: 68, knockbackX: 255, lungeVx: 145 },
      light2: { label: 'Zaron Air Vault', damageMult: 1.12, rangeX: 106, rangeY: 88, offsetX: 48, knockbackX: 155, knockbackY: -450, launches: true, lungeVx: 175 },
      light3: { label: 'Emerald Cyclone', damageMult: 1.52, rangeX: 162, rangeY: 98, offsetX: 0, isArea: true, knockbackX: 510, knockbackY: -265, lungeVx: 65 },
    },
  },
  {
    id: 'sp_nightstick',
    boyId: 'cartman',
    name: 'Authoritah! Police Nightstick',
    shortLabel: 'Authoritah Baton',
    episodeRef: 'S2E4 · Chickenlover',
    tagline: 'Heavy Park County police baton smashing heads with massive knockback & stagger',
    baseType: 'umbrella',
    accentHex: '#ef4444',
    comboSummary: [
      '1: Respect This! · Heavy baton whack with strong stagger',
      '2: Big-Wheel Uppercut · Launches troublemakers skyward',
      '3: Authoritah! Slam · Shockwave spin + triple badge shock',
    ],
    moveOverrides: {
      light1: { label: 'Respect This!', damageMult: 1.04, rangeX: 94, rangeY: 78, offsetX: 48, knockbackX: 260, lungeVx: 130 },
      light2: { label: 'Big-Wheel Upper', damageMult: 1.24, rangeX: 98, rangeY: 90, offsetX: 46, knockbackX: 220, knockbackY: -390, launches: true, lungeVx: 155 },
      light3: { label: 'Authoritah! Slam', damageMult: 1.66, rangeX: 140, rangeY: 88, offsetX: 0, isArea: true, knockbackX: 530, knockbackY: -250, lungeVx: 170 },
    },
  },
  {
    id: 'sp_ninja_sai',
    boyId: 'kenny',
    name: 'Mysterion’s Nocturnal Sai',
    shortLabel: 'Ninja Sai',
    episodeRef: 'S8E1 · Good Times with Weapons',
    tagline: 'Anime ninja twin-prongs with rapid double hits, bleed cuts, and twin kunai',
    baseType: 'dual_daggers',
    accentHex: '#f97316',
    comboSummary: [
      '1: Let’s Fighting Cut · Blistering twin sai cross-strike',
      '2: Shadow Blink · High-speed lunge inflicting Bleed',
      '3: Mysterion Flurry · Rapid slashes + piercing twin kunai',
    ],
    moveOverrides: {
      light1: { label: 'Fighting Cut', startup: 0.034, active: 0.085, recovery: 0.09, damageMult: 0.65, rangeX: 78, rangeY: 58, offsetX: 42, knockbackX: 100, knockbackY: -60, lungeVx: 205, hitstop: 0.024 },
      light2: { label: 'Shadow Blink', startup: 0.044, active: 0.095, recovery: 0.105, damageMult: 1.06, rangeX: 90, rangeY: 62, offsetX: 48, knockbackX: 175, knockbackY: -125, lungeVx: 430, hitstop: 0.036 },
      light3: { label: 'Mysterion Flurry', startup: 0.056, active: 0.12, recovery: 0.14, damageMult: 1.48, rangeX: 96, rangeY: 70, offsetX: 50, knockbackX: 400, knockbackY: -225, lungeVx: 285, hitstop: 0.056 },
    },
  },
];

export const SOUTH_PARK_RANGED_WEAPONS: SouthParkRangedDef[] = [
  {
    id: 'sp_boomstick',
    boyId: 'stan',
    name: 'Jimbo’s "Coming Right For Us!" Boomstick',
    shortLabel: 'Jimbo Boomstick',
    episodeRef: 'S1E3 · Volcano',
    tagline: '6-pellet Colorado hunting shotgun that shreds crowds up close',
    accentHex: '#38bdf8',
    projectileKind: 'pellet',
    callout: "IT'S COMING RIGHT FOR US!",
    fireCooldown: 0.34,
    damageRatio: 0.5,
    projectileSpeed: 920,
    projectilesPerShot: 6,
    spreadRadians: 0.33,
    knockbackX: 245,
    radius: 6,
    life: 0.58,
  },
  {
    id: 'sp_ike_cannon',
    boyId: 'kyle',
    name: '"Kick the Baby!" Ike Cannon',
    shortLabel: 'Ike Cannon',
    episodeRef: 'S1E1 · Cartman Gets an Anal Probe',
    tagline: 'Punts spinning baby Ike across the arena for heavy impact & big stagger',
    accentHex: '#22c55e',
    projectileKind: 'sp_ike',
    callout: "DON'T KICK THE BABY!",
    fireCooldown: 0.38,
    damageRatio: 1.65,
    projectileSpeed: 760,
    projectilesPerShot: 1,
    spreadRadians: 0.03,
    knockbackX: 340,
    radius: 13,
    life: 1.35,
  },
  {
    id: 'sp_cheesy_poofs',
    boyId: 'cartman',
    name: 'Cheesy Poofs Mega-Blaster',
    shortLabel: 'Cheesy Poofs',
    episodeRef: 'S2–S5 · Weight Gain 4000 / Chef Aid',
    tagline: 'Full-auto crunchy orange Cheesy Poof stream that stacks combos insanely fast',
    accentHex: '#f59e0b',
    projectileKind: 'sp_poof',
    fireCooldown: 0.082,
    damageRatio: 0.46,
    projectileSpeed: 1040,
    projectilesPerShot: 1,
    spreadRadians: 0.085,
    knockbackX: 70,
    radius: 7,
    life: 1.15,
  },
  {
    id: 'sp_shurikens',
    boyId: 'kenny',
    name: 'Anime Ninja Shuriken Barrage',
    shortLabel: 'Ninja Shurikens',
    episodeRef: 'S8E1 · Good Times with Weapons',
    tagline: 'Twin high-velocity throwing stars — crisp crit accuracy & fast fire cadence',
    accentHex: '#f97316',
    projectileKind: 'sp_shuriken',
    fireCooldown: 0.19,
    damageRatio: 0.86,
    projectileSpeed: 1020,
    projectilesPerShot: 2,
    spreadRadians: 0.06,
    knockbackX: 150,
    radius: 8,
    life: 1.25,
    akimboAlternating: true,
  },
];

export function getSouthParkMeleeDef(id?: SouthParkMeleeId): SouthParkMeleeDef {
  return SOUTH_PARK_MELEE_WEAPONS.find((w) => w.id === id) ?? SOUTH_PARK_MELEE_WEAPONS[0];
}

export function getSouthParkRangedDef(id?: SouthParkRangedId): SouthParkRangedDef {
  return SOUTH_PARK_RANGED_WEAPONS.find((w) => w.id === id) ?? SOUTH_PARK_RANGED_WEAPONS[0];
}

export function resolveSouthParkPlayerMove(
  baseMove: MoveSpec,
  weaponId?: SouthParkMeleeId,
): MoveSpec {
  if (baseMove.id !== 'light1' && baseMove.id !== 'light2' && baseMove.id !== 'light3') {
    return baseMove;
  }
  const def = getSouthParkMeleeDef(weaponId);
  const override = def.moveOverrides[baseMove.id];
  if (!override) return baseMove;
  return {
    ...baseMove,
    ...override,
  };
}

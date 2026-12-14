import type { MoveSpec } from './types';

export type MeleeWeaponId = 'sword' | 'staff' | 'umbrella' | 'dual_daggers' | 'unarmed';
export type RangedWeaponId = 'dual_handguns' | 'machine_gun' | 'fast_shotgun';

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

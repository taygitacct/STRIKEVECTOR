export type BongoCosmeticCategory = 'desk' | 'prop' | 'hat' | 'effect';
export type BongoRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type BongoDeskPattern =
  | 'glass'
  | 'wood'
  | 'paper'
  | 'carbon'
  | 'neon_grid'
  | 'obsidian'
  | 'marble'
  | 'circuit'
  | 'lava'
  | 'ice'
  | 'brick'
  | 'sakura'
  | 'starfield'
  | 'matrix'
  | 'gold_leaf'
  | 'checker'
  | 'stripe'
  | 'honeycomb'
  | 'waves'
  | 'hazard'
  | 'velvet'
  | 'pixel'
  | 'plasma'
  | 'blueprint';

export type BongoPropShape =
  | 'bongos'
  | 'keyboard'
  | 'arcade_stick'
  | 'turntable'
  | 'drum_kit'
  | 'orb'
  | 'piano'
  | 'synth'
  | 'controller'
  | 'handheld'
  | 'launchpad'
  | 'anvil'
  | 'cauldron'
  | 'coffee_cup'
  | 'sushi_tray'
  | 'pizza_box'
  | 'treasure_chest'
  | 'spellbook'
  | 'typewriter'
  | 'katana_stand'
  | 'shield_rack'
  | 'mixer'
  | 'dice_tray'
  | 'hourglass'
  | 'gong';

export type BongoHatShape =
  | 'none'
  | 'crown'
  | 'party'
  | 'wizard'
  | 'visor'
  | 'halo'
  | 'horns'
  | 'beanie'
  | 'cap'
  | 'cowboy'
  | 'top_hat'
  | 'samurai'
  | 'viking'
  | 'headphones'
  | 'cat_ears'
  | 'bunny_ears'
  | 'beret'
  | 'chef'
  | 'pirate'
  | 'helmet'
  | 'fedora'
  | 'leaf'
  | 'antenna'
  | 'tiara'
  | 'bandana'
  | 'ninja'
  | 'ghost_sheet'
  | 'flame_crown'
  | 'sunglasses'
  | 'fox_mask';

export type BongoEffectShape =
  | 'none'
  | 'spark'
  | 'ring'
  | 'heart'
  | 'bit'
  | 'ember'
  | 'star'
  | 'petal'
  | 'snow'
  | 'lightning'
  | 'bubble'
  | 'note'
  | 'confetti'
  | 'coin'
  | 'skull'
  | 'leaf'
  | 'slash'
  | 'prism'
  | 'rune'
  | 'pixel'
  | 'ripple'
  | 'comet'
  | 'diamond';

export interface BongoUnlockRule {
  kind: 'default' | 'total_clicks' | 'best_cps' | 'best_combo' | 'unlocked_bosses';
  threshold: number;
  label: string;
}

export interface BongoCosmeticVisual {
  primaryHex: string;
  secondaryHex: string;
  edgeHex: string;
  deskPattern?: BongoDeskPattern;
  propShape?: BongoPropShape;
  hatShape?: BongoHatShape;
  effectShape?: BongoEffectShape;
  matte?: boolean;
  animated?: boolean;
  glow?: boolean;
  glyphs?: string[];
  accentPalette?: string[];
}

export interface BongoCosmeticDef<T extends string = string> {
  id: T;
  category: BongoCosmeticCategory;
  name: string;
  description: string;
  accentHex: string;
  rarity: BongoRarity;
  unlock: BongoUnlockRule;
  visual: BongoCosmeticVisual;
}

function fmtNum(n: number): string {
  return n.toLocaleString('en-US');
}

function makeUnlock(
  kind: BongoUnlockRule['kind'],
  threshold: number,
): BongoUnlockRule {
  if (kind === 'default') return { kind, threshold: 0, label: 'Starter' };
  if (kind === 'total_clicks') return { kind, threshold, label: `${fmtNum(threshold)} Clicks` };
  if (kind === 'best_cps') return { kind, threshold, label: `${threshold} CPS Burst` };
  if (kind === 'best_combo') return { kind, threshold, label: `${fmtNum(threshold)} Combo` };
  return { kind, threshold, label: `${threshold} Vault Bosses` };
}

/**
 * Click milestones scaled for heavy daily clickers (50,000+ clicks/day -> 1,000,000+ scope).
 */
export const BONGO_CLICK_MILESTONES: readonly number[] = [
  10,
  25,
  50,
  100,
  200,
  250,
  500,
  750,
  1000,
  1500,
  2500,
  5000,
  7500,
  10000,
  15000,
  20000,
  25000,
  35000,
  50000,
  75000,
  100000,
  150000,
  200000,
  250000,
  350000,
  500000,
  750000,
  1000000,
];

interface RawDesk {
  id: string;
  name: string;
  description: string;
  rarity: BongoRarity;
  unlock: [BongoUnlockRule['kind'], number];
  pattern: BongoDeskPattern;
  p: string;
  s: string;
  e: string;
  matte?: boolean;
  animated?: boolean;
  glow?: boolean;
}

const RAW_DESKS: RawDesk[] = [
  // Original 6 (preserved IDs)
  { id: 'arcade_glass', name: 'Arcade Glass', description: 'Clean beveled slate deck with subtle rim highlights.', rarity: 'common', unlock: ['default', 0], pattern: 'glass', p: '#1e293b', s: '#090d18', e: '#38bdf8' },
  { id: 'classic_wood', name: 'Studio Walnut', description: 'Warm matte desk inspired by cozy late-night clicker setups.', rarity: 'common', unlock: ['total_clicks', 25], pattern: 'wood', p: '#92400e', s: '#451a03', e: '#292524' },
  { id: 'paper_cardboard', name: 'Construction Cardboard', description: 'Flat matte scissors-cut desk pad — South Park approved.', rarity: 'common', unlock: ['total_clicks', 75], pattern: 'paper', p: '#b45309', s: '#d97706', e: '#1c1917', matte: true },
  { id: 'carbon_fiber', name: 'Carbon Tactical', description: 'Woven dark matte surface with subtle angled sheen.', rarity: 'rare', unlock: ['total_clicks', 250], pattern: 'carbon', p: '#111827', s: '#1f2937', e: '#94a3b8' },
  { id: 'neon_grid', name: 'Outrun Grid', description: 'Perspective vector horizon desk for high-CPS sessions.', rarity: 'epic', unlock: ['best_cps', 6], pattern: 'neon_grid', p: '#2e1065', s: '#09090b', e: '#e879f9', animated: true, glow: true },
  { id: 'obsidian_slate', name: 'Obsidian Crown', description: 'Gilded dark slab reserved for veteran click champions.', rarity: 'legendary', unlock: ['total_clicks', 1000], pattern: 'obsidian', p: '#1e293b', s: '#020617', e: '#facc15', glow: true },

  // Expanded 46 unique desks (total 52)
  { id: 'oak_morning', name: 'Honey Oak', description: 'Sunlit natural oak grain for relaxed daytime clicking.', rarity: 'common', unlock: ['total_clicks', 150], pattern: 'wood', p: '#c28840', s: '#855825', e: '#5c3b16' },
  { id: 'cherry_desk', name: 'Sakura Cherrywood', description: 'Rich reddish lacquered timber with warm sheen.', rarity: 'common', unlock: ['total_clicks', 350], pattern: 'wood', p: '#7f1d1d', s: '#450a0a', e: '#fda4af' },
  { id: 'birch_nordic', name: 'Nordic Birch', description: 'Pale minimalist studio slab with crisp charcoal edge.', rarity: 'common', unlock: ['total_clicks', 500], pattern: 'wood', p: '#e5d5bc', s: '#c7b293', e: '#64748b', matte: true },
  { id: 'paper_snowbank', name: 'Colorado Snowbank', description: 'Flat construction-paper winter ridge straight from Main Street.', rarity: 'common', unlock: ['total_clicks', 750], pattern: 'paper', p: '#e2e8f0', s: '#cbd5e1', e: '#0f172a', matte: true },
  { id: 'paper_chalkboard', name: 'Classroom Slate', description: 'Matte green paper chalkboard bordered by wooden tray.', rarity: 'common', unlock: ['total_clicks', 1250], pattern: 'paper', p: '#166534', s: '#14532d', e: '#1c1917', matte: true },
  { id: 'paper_locker', name: 'School Bus Yellow', description: 'Scissors-cut matte amber metal panel with black trim.', rarity: 'common', unlock: ['total_clicks', 1750], pattern: 'paper', p: '#eab308', s: '#ca8a04', e: '#1c1917', matte: true },
  { id: 'blueprint_cyan', name: 'Architect Blueprint', description: 'Technical drafting mat etched with crisp white rulings.', rarity: 'common', unlock: ['total_clicks', 2000], pattern: 'blueprint', p: '#1e3a8a', s: '#172554', e: '#93c5fd' },
  { id: 'checker_diner', name: 'Retro Diner Tile', description: 'Classic 1950s black-and-cream checkerboard counter.', rarity: 'common', unlock: ['total_clicks', 2500], pattern: 'checker', p: '#f8fafc', s: '#1e293b', e: '#ef4444' },
  { id: 'checker_chess', name: 'Grandmaster Board', description: 'Tournament walnut-and-ivory inlaid chess deck.', rarity: 'rare', unlock: ['total_clicks', 3000], pattern: 'checker', p: '#fef3c7', s: '#78350f', e: '#d97706' },
  { id: 'stripe_racing', name: 'Apex Racing Stripe', description: 'Pit-lane matte slate cut by bold twin cyan stripes.', rarity: 'common', unlock: ['total_clicks', 3500], pattern: 'stripe', p: '#0f172a', s: '#06b6d4', e: '#22d3ee' },
  { id: 'stripe_hazard', name: 'Megablock Hazard', description: 'Industrial yellow-black caution apron from Sector 7.', rarity: 'rare', unlock: ['total_clicks', 4000], pattern: 'hazard', p: '#facc15', s: '#18181b', e: '#fde047' },
  { id: 'brick_crypt', name: 'Undead Crypt Stone', description: 'Weathered dungeon flagstones sealed in ash.', rarity: 'rare', unlock: ['total_clicks', 5000], pattern: 'brick', p: '#3f3f46', s: '#27272a', e: '#a1a1aa' },
  { id: 'brick_castle', name: '8-Bit Castle Wall', description: 'Classic brick battlements rendered in crisp dark stone.', rarity: 'common', unlock: ['total_clicks', 6000], pattern: 'brick', p: '#9a3412', s: '#431407', e: '#fb923c' },
  { id: 'marble_ivory', name: 'Gallery Marble', description: 'Polished white museum plinth with soft gold veins.', rarity: 'rare', unlock: ['total_clicks', 7500], pattern: 'marble', p: '#f1f5f9', s: '#cbd5e1', e: '#d97706' },
  { id: 'marble_jade', name: 'Imperial Jade', description: 'Cool green translucent stone etched with brass trim.', rarity: 'rare', unlock: ['total_clicks', 9000], pattern: 'marble', p: '#065f46', s: '#064e3b', e: '#6ee7b7' },
  { id: 'marble_rose', name: 'Rose Quartz Altar', description: 'Blush veined stone slab with soft crystalline glow.', rarity: 'rare', unlock: ['total_clicks', 10000], pattern: 'marble', p: '#831843', s: '#500724', e: '#f9a8d4' },
  { id: 'ice_boreal', name: 'Irithyll Frost', description: 'Glacial translucent slab with razor frost facets.', rarity: 'rare', unlock: ['total_clicks', 12000], pattern: 'ice', p: '#0c4a6e', s: '#082f49', e: '#bae6fd', glow: true },
  { id: 'ice_arctic', name: 'Sub-Zero Glacier', description: 'Bright frosted ice shelf glittering under northern lights.', rarity: 'rare', unlock: ['best_cps', 8], pattern: 'ice', p: '#38bdf8', s: '#0284c7', e: '#e0f2fe' },
  { id: 'circuit_emerald', name: 'PCB Motherboard', description: 'Trace-routed emerald circuit deck with copper solder pads.', rarity: 'rare', unlock: ['total_clicks', 15000], pattern: 'circuit', p: '#064e3b', s: '#022c22', e: '#34d399', animated: true },
  { id: 'circuit_cobalt', name: 'Mainframe Core', description: 'High-density cobalt processor slab with pulsing buses.', rarity: 'epic', unlock: ['total_clicks', 20000], pattern: 'circuit', p: '#1e3a8a', s: '#0f172a', e: '#38bdf8', animated: true, glow: true },
  { id: 'circuit_crimson', name: 'Blackwall Interface', description: 'Dangerous crimson-wired cyberdeck straight past the wall.', rarity: 'epic', unlock: ['best_combo', 120], pattern: 'circuit', p: '#450a0a', s: '#111827', e: '#f43f5e', animated: true, glow: true },
  { id: 'sakura_shrine', name: 'Sakura Shrine Mat', description: 'Dusk lacquered wood dusted with drifting cherry petals.', rarity: 'rare', unlock: ['total_clicks', 18000], pattern: 'sakura', p: '#4a1d34', s: '#2a0f1d', e: '#f9a8d4', animated: true },
  { id: 'sakura_spring', name: 'Kyoto Tea Table', description: 'Soft pale rose mat accented with falling spring blossoms.', rarity: 'rare', unlock: ['unlocked_bosses', 8], pattern: 'sakura', p: '#881337', s: '#4c0519', e: '#fbcfe8', animated: true },
  { id: 'waves_ocean', name: 'Grand Line Wave', description: 'Stylized cresting sea currents along deep navy timber.', rarity: 'rare', unlock: ['total_clicks', 22000], pattern: 'waves', p: '#0f172a', s: '#0369a1', e: '#7dd3fc', animated: true },
  { id: 'waves_teal', name: 'Cyber Lagoon', description: 'Bioluminescent teal ripples gliding beneath the drums.', rarity: 'epic', unlock: ['best_cps', 10], pattern: 'waves', p: '#134e4a', s: '#042f2e', e: '#2dd4bf', animated: true, glow: true },
  { id: 'honeycomb_gold', name: 'Valkyrie Hex', description: 'Interlocking gilded hexagons reflecting sharp amber glints.', rarity: 'rare', unlock: ['total_clicks', 25000], pattern: 'honeycomb', p: '#292524', s: '#78350f', e: '#fbbf24' },
  { id: 'honeycomb_cyber', name: 'Nano Shield Mesh', description: 'Electric cyan hexagonal barrier woven into dark alloy.', rarity: 'epic', unlock: ['total_clicks', 30000], pattern: 'honeycomb', p: '#0f172a', s: '#083344', e: '#22d3ee', glow: true },
  { id: 'velvet_royal', name: 'Casino Velvet', description: 'Plush crimson felt rail framed by polished brass molding.', rarity: 'rare', unlock: ['total_clicks', 35000], pattern: 'velvet', p: '#7f1d1d', s: '#450a0a', e: '#facc15' },
  { id: 'velvet_gothic', name: 'Cathedral Velvet', description: 'Deep plum sanctuary cloth stitched with silver filigree.', rarity: 'epic', unlock: ['unlocked_bosses', 15], pattern: 'velvet', p: '#3b0764', s: '#1e1b4b', e: '#cbd5e1' },
  { id: 'pixel_grass', name: 'Handheld Meadow', description: 'Chunky retro-pixel turf with subtle pixel highlight dots.', rarity: 'common', unlock: ['total_clicks', 40000], pattern: 'pixel', p: '#15803d', s: '#14532d', e: '#4ade80' },
  { id: 'pixel_desert', name: 'Dune Cartridge', description: 'Sun-bleached amber pixel sand from an 8-bit classic.', rarity: 'rare', unlock: ['total_clicks', 45000], pattern: 'pixel', p: '#d97706', s: '#92400e', e: '#fde68a' },
  { id: 'neon_vapor', name: 'Miami Vapor Grid', description: 'Hot-magenta and cyan perspective grid over twilight indigo.', rarity: 'epic', unlock: ['total_clicks', 50000], pattern: 'neon_grid', p: '#312e81', s: '#831843', e: '#22d3ee', animated: true, glow: true },
  { id: 'neon_amber', name: 'Vectra Horizon', description: 'Warm amber wireframe deck evoking vector arcade monitors.', rarity: 'epic', unlock: ['best_cps', 12], pattern: 'neon_grid', p: '#451a03', s: '#09090b', e: '#f59e0b', animated: true, glow: true },
  { id: 'lava_magma', name: 'Kiln of Cinders', description: 'Cracked basalt crust glowing with churning molten veins.', rarity: 'epic', unlock: ['total_clicks', 60000], pattern: 'lava', p: '#292524', s: '#b91c1c', e: '#fb923c', animated: true, glow: true },
  { id: 'lava_hellfire', name: 'DOOM Crucible', description: 'Demonic obsidian plating scorched by bright orange fissures.', rarity: 'epic', unlock: ['total_clicks', 75000], pattern: 'lava', p: '#1c1917', s: '#dc2626', e: '#facc15', animated: true, glow: true },
  { id: 'starfield_deep', name: 'Astral Observatory', description: 'Midnight void speckled with softly twinkling vector stars.', rarity: 'epic', unlock: ['total_clicks', 100000], pattern: 'starfield', p: '#0f172a', s: '#020617', e: '#c4b5fd', animated: true, glow: true },
  { id: 'starfield_nebula', name: 'Cosmic Pantheon', description: 'Magenta-indigo star cloud drifting behind the drum line.', rarity: 'legendary', unlock: ['total_clicks', 150000], pattern: 'starfield', p: '#3b0764', s: '#090514', e: '#f0abfc', animated: true, glow: true },
  { id: 'matrix_code', name: 'Zion Terminal', description: 'Cascading emerald glyph columns over matte black glass.', rarity: 'epic', unlock: ['total_clicks', 125000], pattern: 'matrix', p: '#022c22', s: '#020617', e: '#10b981', animated: true, glow: true },
  { id: 'matrix_gold', name: 'Overclock Stream', description: 'Amber telemetry rain ticking down on every high-speed burst.', rarity: 'legendary', unlock: ['total_clicks', 200000], pattern: 'matrix', p: '#271403', s: '#090704', e: '#fbbf24', animated: true, glow: true },
  { id: 'plasma_violet', name: 'Cursed Domain', description: 'Swirling violet-and-crimson energy planes inside the deck.', rarity: 'epic', unlock: ['best_combo', 300], pattern: 'plasma', p: '#4c1d95', s: '#be123c', e: '#e879f9', animated: true, glow: true },
  { id: 'plasma_aurora', name: 'Aurora Borealis', description: 'Shifting emerald and cyan light ribbons beneath the glass.', rarity: 'legendary', unlock: ['total_clicks', 250000], pattern: 'plasma', p: '#0f766e', s: '#1d4ed8', e: '#5eead4', animated: true, glow: true },
  { id: 'gold_leaf_baroque', name: 'Museum Plinth', description: 'Hammered museum gold frame over deep onyx lacquer.', rarity: 'legendary', unlock: ['total_clicks', 350000], pattern: 'gold_leaf', p: '#a16207', s: '#422006', e: '#fef08a', glow: true },
  { id: 'gold_leaf_monarch', name: 'Half-Million Throne', description: 'Solid brushed gold desk awarded to 500k click legends.', rarity: 'legendary', unlock: ['total_clicks', 500000], pattern: 'gold_leaf', p: '#ca8a04', s: '#713f12', e: '#fef9c3', animated: true, glow: true },
  { id: 'obsidian_eclipse', name: 'Eclipse Monolith', description: 'Pitch void ringed by a razor blazing solar corona.', rarity: 'legendary', unlock: ['total_clicks', 750000], pattern: 'obsidian', p: '#09090b', s: '#000000', e: '#f97316', animated: true, glow: true },
  { id: 'obsidian_million', name: 'Millionaire Apex', description: 'Prismatic diamond-trimmed obsidian desk for 1,000,000 clicks.', rarity: 'legendary', unlock: ['total_clicks', 1000000], pattern: 'plasma', p: '#020617', s: '#0ea5e9', e: '#fde047', animated: true, glow: true },
  { id: 'carbon_stealth', name: 'Vault Master Carbon', description: 'Stealth weave reserved for dedicated Boss Vault hunters.', rarity: 'legendary', unlock: ['unlocked_bosses', 35], pattern: 'carbon', p: '#020617', s: '#18181b', e: '#f43f5e', glow: true },
];

interface RawProp {
  id: string;
  name: string;
  description: string;
  rarity: BongoRarity;
  unlock: [BongoUnlockRule['kind'], number];
  shape: BongoPropShape;
  p: string;
  s: string;
  e: string;
  matte?: boolean;
  animated?: boolean;
  glow?: boolean;
}

const RAW_PROPS: RawProp[] = [
  // Original 6 (preserved IDs)
  { id: 'twin_bongos', name: 'Twin Bongos', description: 'The iconic left/right hand-slapped desktop drums.', rarity: 'common', unlock: ['default', 0], shape: 'bongos', p: '#b45309', s: '#fde68a', e: '#f59e0b' },
  { id: 'rgb_keyboard', name: '60% Tactile Board', description: 'Glow-lit mechanical keys that dip beneath every tap.', rarity: 'common', unlock: ['total_clicks', 50], shape: 'keyboard', p: '#0f172a', s: '#22d3ee', e: '#38bdf8', animated: true },
  { id: 'arcade_stick', name: 'Fight Stick', description: 'Classic 6-button arcade deck with snapping actuator.', rarity: 'rare', unlock: ['total_clicks', 150], shape: 'arcade_stick', p: '#1e293b', s: '#f43f5e', e: '#fb7185' },
  { id: 'dj_turntable', name: 'DJ Turntable', description: 'Dual vinyl platters that scratch on alternating slaps.', rarity: 'rare', unlock: ['best_combo', 25], shape: 'turntable', p: '#0f172a', s: '#a78bfa', e: '#c084fc', animated: true },
  { id: 'drum_kit', name: 'Stage Snare Kit', description: 'Snare, tom, and brass cymbal popping on big clicks.', rarity: 'epic', unlock: ['total_clicks', 500], shape: 'drum_kit', p: '#f8fafc', s: '#dc2626', e: '#f97316' },
  { id: 'crystal_orb', name: 'Sovereign Orb', description: 'Arcane energy sphere pulsing with each click milestone.', rarity: 'legendary', unlock: ['unlocked_bosses', 5], shape: 'orb', p: '#38bdf8', s: '#e0f2fe', e: '#0284c7', animated: true, glow: true },

  // Expanded 46 unique props (total 52)
  { id: 'bongos_paper', name: 'Cardboard Bongos', description: 'Scissors-cut construction paper drums.', rarity: 'common', unlock: ['total_clicks', 80], shape: 'bongos', p: '#92400e', s: '#fef3c7', e: '#1c1917', matte: true },
  { id: 'bongos_jade', name: 'Jade War Drums', description: 'Carved emerald skins with bronze rims.', rarity: 'rare', unlock: ['total_clicks', 1000], shape: 'bongos', p: '#065f46', s: '#a7f3d0', e: '#34d399' },
  { id: 'bongos_gold', name: 'Golden Bongos', description: 'Mirror-polished championship drums for relentless tappers.', rarity: 'legendary', unlock: ['total_clicks', 100000], shape: 'bongos', p: '#ca8a04', s: '#fef9c3', e: '#facc15', glow: true },
  { id: 'bongos_magma', name: 'Cinder Bongos', description: 'Volcanic drums radiating ember flashes on hit.', rarity: 'epic', unlock: ['total_clicks', 25000], shape: 'bongos', p: '#7f1d1d', s: '#fdba74', e: '#f97316', glow: true },
  { id: 'keyboard_pastel', name: 'Pastel Keycaps', description: 'Soft mint-and-pink creamy custom mechanical board.', rarity: 'common', unlock: ['total_clicks', 300], shape: 'keyboard', p: '#e2e8f0', s: '#f472b6', e: '#38bdf8', matte: true },
  { id: 'keyboard_noir', name: 'Stealth Carbon Deck', description: 'Silent matte black board with crisp white legends.', rarity: 'rare', unlock: ['total_clicks', 2500], shape: 'keyboard', p: '#09090b', s: '#e2e8f0', e: '#64748b' },
  { id: 'keyboard_amber', name: 'Terminal Amber', description: 'Retro monochrome phosphor keys glowing warmly.', rarity: 'rare', unlock: ['total_clicks', 6000], shape: 'keyboard', p: '#1c1917', s: '#f59e0b', e: '#fbbf24' },
  { id: 'keyboard_matrix', name: 'Codebreaker Deck', description: 'Acid-green rapid-trigger switchboard.', rarity: 'epic', unlock: ['total_clicks', 50000], shape: 'keyboard', p: '#022c22', s: '#34d399', e: '#10b981', animated: true, glow: true },
  { id: 'piano_grand', name: 'Mini Grand Piano', description: 'Ebony-and-ivory keys dipping beneath alternating paws.', rarity: 'common', unlock: ['total_clicks', 400], shape: 'piano', p: '#09090b', s: '#f8fafc', e: '#cbd5e1' },
  { id: 'piano_neon', name: 'Laser Keytar Deck', description: 'Glowing magenta ivory strip built for boss duels.', rarity: 'rare', unlock: ['total_clicks', 4500], shape: 'piano', p: '#312e81', s: '#f0abfc', e: '#e879f9', glow: true },
  { id: 'synth_analog', name: 'Analog Synth', description: 'Retro knobs, glowing LED meter, and tactile mini keys.', rarity: 'rare', unlock: ['total_clicks', 1500], shape: 'synth', p: '#1e293b', s: '#fb923c', e: '#facc15', animated: true },
  { id: 'synth_vapor', name: 'Outrun Synthwave', description: 'Twin-oscillator neon deck pulsing on every tap.', rarity: 'epic', unlock: ['total_clicks', 18000], shape: 'synth', p: '#3b0764', s: '#22d3ee', e: '#f472b6', animated: true, glow: true },
  { id: 'stick_classic', name: 'Cabinet Joystick', description: 'Red-ball Japanese stick with bright candy buttons.', rarity: 'common', unlock: ['total_clicks', 750], shape: 'arcade_stick', p: '#0f172a', s: '#ef4444', e: '#38bdf8' },
  { id: 'stick_gold', name: 'Evo Champion Stick', description: 'Gilded tournament hitbox case for frame-perfect clicks.', rarity: 'legendary', unlock: ['total_clicks', 200000], shape: 'arcade_stick', p: '#422006', s: '#facc15', e: '#fef08a', glow: true },
  { id: 'turntable_gold', name: 'Platinum Scratchers', description: 'Chrome dual-decks spinning gold records.', rarity: 'epic', unlock: ['best_combo', 150], shape: 'turntable', p: '#18181b', s: '#facc15', e: '#fde047', animated: true, glow: true },
  { id: 'turntable_crimson', name: 'Afterdark Vinyl', description: 'Ruby club platters with pulsing strobe center labels.', rarity: 'rare', unlock: ['total_clicks', 9000], shape: 'turntable', p: '#1f1018', s: '#fb7185', e: '#e11d48', animated: true },
  { id: 'drum_rock', name: 'Stadium Rock Kit', description: 'Triple-shell crimson kit with bright brass crash.', rarity: 'rare', unlock: ['total_clicks', 3500], shape: 'drum_kit', p: '#b91c1c', s: '#fef3c7', e: '#facc15' },
  { id: 'drum_cyber', name: 'Holo Percussion', description: 'Wireframe electric pads flashing cyan on each strike.', rarity: 'epic', unlock: ['best_cps', 10], shape: 'drum_kit', p: '#083344', s: '#22d3ee', e: '#38bdf8', glow: true },
  { id: 'orb_plasma', name: 'Spirit Sphere', description: 'Charging violet-white plasma orb cracking with taps.', rarity: 'epic', unlock: ['total_clicks', 12000], shape: 'orb', p: '#c084fc', s: '#faf5ff', e: '#7e22ce', animated: true, glow: true },
  { id: 'orb_solar', name: 'First Flame Orb', description: 'Miniature blazing sun bobbing above a bronze cradle.', rarity: 'legendary', unlock: ['total_clicks', 150000], shape: 'orb', p: '#f97316', s: '#fef08a', e: '#dc2626', animated: true, glow: true },
  { id: 'orb_void', name: 'Hollow Abyss Core', description: 'Dark matter core ringed with crisp silver eclipse arcs.', rarity: 'legendary', unlock: ['unlocked_bosses', 25], shape: 'orb', p: '#09090b', s: '#e2e8f0', e: '#6366f1', animated: true, glow: true },
  { id: 'controller_retro', name: '8-Bit Gamepad', description: 'Classic grey rectangle pad with D-pad and red buttons.', rarity: 'common', unlock: ['total_clicks', 200], shape: 'controller', p: '#cbd5e1', s: '#ef4444', e: '#1e293b' },
  { id: 'controller_pro', name: 'Pro Arena Pad', description: 'Midnight ergonomic pad with glowing amber thumbsticks.', rarity: 'rare', unlock: ['total_clicks', 5000], shape: 'controller', p: '#0f172a', s: '#38bdf8', e: '#f59e0b' },
  { id: 'handheld_berry', name: 'Berry Handheld', description: 'Nostalgic Vectormon color deck resting flat on the mat.', rarity: 'common', unlock: ['total_clicks', 900], shape: 'handheld', p: '#be185d', s: '#4ade80', e: '#1e293b' },
  { id: 'handheld_teal', name: 'Teal Handheld', description: 'Sea-teal portable RPG screen glowing with tiny pixels.', rarity: 'rare', unlock: ['total_clicks', 7500], shape: 'handheld', p: '#0f766e', s: '#fde047', e: '#0f172a' },
  { id: 'launchpad_rgb', name: 'Beat Launchpad', description: '4×4 glowing pad matrix lighting up random beats.', rarity: 'rare', unlock: ['total_clicks', 2000], shape: 'launchpad', p: '#111827', s: '#e879f9', e: '#22d3ee', animated: true, glow: true },
  { id: 'launchpad_solar', name: 'Solar Sequencer', description: 'Warm amber-to-crimson step grid pulsing on combos.', rarity: 'epic', unlock: ['total_clicks', 30000], shape: 'launchpad', p: '#1c1917', s: '#fb923c', e: '#facc15', animated: true, glow: true },
  { id: 'coffee_espresso', name: 'Late-Night Mug', description: 'Steaming ceramic mug that splashes foam on high CPS.', rarity: 'common', unlock: ['total_clicks', 120], shape: 'coffee_cup', p: '#f8fafc', s: '#78350f', e: '#38bdf8', animated: true },
  { id: 'coffee_matcha', name: 'Matcha Latte', description: 'Cozy sage mug drifting soft green steam wisps.', rarity: 'rare', unlock: ['total_clicks', 3000], shape: 'coffee_cup', p: '#dcfce7', s: '#166534', e: '#4ade80', animated: true },
  { id: 'sushi_platter', name: 'Sushi Tray', description: 'Cedar bento board loaded with bouncing nigiri bites.', rarity: 'rare', unlock: ['total_clicks', 4000], shape: 'sushi_tray', p: '#92400e', s: '#fb7185', e: '#f8fafc' },
  { id: 'pizza_arcade', name: 'Pepperoni Box', description: 'Warm cardboard arcade pizza box popping crisp slices.', rarity: 'common', unlock: ['total_clicks', 600], shape: 'pizza_box', p: '#d97706', s: '#ef4444', e: '#fde047', matte: true },
  { id: 'chest_mimic', name: 'Treasure Chest', description: 'Banded wooden loot chest bouncing gold coins per click.', rarity: 'rare', unlock: ['total_clicks', 8000], shape: 'treasure_chest', p: '#78350f', s: '#facc15', e: '#fbbf24' },
  { id: 'chest_relic', name: 'Relic Vault Chest', description: 'Ornate azure chest overflowing with luminous shards.', rarity: 'epic', unlock: ['total_clicks', 40000], shape: 'treasure_chest', p: '#1e3a8a', s: '#38bdf8', e: '#e0f2fe', glow: true },
  { id: 'spellbook_arcane', name: 'Arcane Grimoire', description: 'Leather tome flipping glowing rune pages on every slap.', rarity: 'rare', unlock: ['total_clicks', 10000], shape: 'spellbook', p: '#581c87', s: '#fef3c7', e: '#c084fc', glow: true },
  { id: 'spellbook_cinder', name: 'Pyromancy Tome', description: 'Charred iron-bound codex radiating warm flame pages.', rarity: 'epic', unlock: ['total_clicks', 65000], shape: 'spellbook', p: '#7f1d1d', s: '#fed7aa', e: '#f97316', glow: true },
  { id: 'anvil_smith', name: 'Forgemaster Anvil', description: 'Heavy forged iron anvil ringing sparks under every click.', rarity: 'rare', unlock: ['total_clicks', 15000], shape: 'anvil', p: '#334155', s: '#94a3b8', e: '#fb923c' },
  { id: 'anvil_mythic', name: 'Solar Anvil', description: 'Golden runic anvil built for marathon 50k+ sessions.', rarity: 'legendary', unlock: ['total_clicks', 250000], shape: 'anvil', p: '#b45309', s: '#fef08a', e: '#facc15', glow: true },
  { id: 'cauldron_brew', name: 'Witch Cauldron', description: 'Bubbling cast-iron pot popping neon emerald brew.', rarity: 'rare', unlock: ['total_clicks', 20000], shape: 'cauldron', p: '#18181b', s: '#22c55e', e: '#86efac', animated: true, glow: true },
  { id: 'cauldron_void', name: 'Starlight Brew', description: 'Cosmic bubbling pot swirling violet astral vapor.', rarity: 'epic', unlock: ['total_clicks', 75000], shape: 'cauldron', p: '#1e1b4b', s: '#c084fc', e: '#e879f9', animated: true, glow: true },
  { id: 'typewriter_noir', name: 'Noir Typewriter', description: 'Vintage brass-key machine clacking ink pages upright.', rarity: 'rare', unlock: ['total_clicks', 14000], shape: 'typewriter', p: '#292524', s: '#f8fafc', e: '#d97706' },
  { id: 'katana_rack', name: 'Twin Katana Stand', description: 'Lacquered stand cradling gleaming spirit-forged blades.', rarity: 'epic', unlock: ['total_clicks', 35000], shape: 'katana_stand', p: '#1c1917', s: '#e2e8f0', e: '#38bdf8' },
  { id: 'katana_crimson', name: 'Demonblade Rack', description: 'Crimson-wrapped blades humming softly on every strike.', rarity: 'legendary', unlock: ['total_clicks', 350000], shape: 'katana_stand', p: '#450a0a', s: '#fda4af', e: '#ef4444', glow: true },
  { id: 'shield_knight', name: 'Sunbro Shield Rack', description: 'Polished kite shield and iron buckler braced on deck.', rarity: 'rare', unlock: ['unlocked_bosses', 12], shape: 'shield_rack', p: '#475569', s: '#facc15', e: '#e2e8f0' },
  { id: 'mixer_studio', name: 'Broadcast Mixer', description: 'Sliding faders & dancing VU meter bars for streamers.', rarity: 'epic', unlock: ['total_clicks', 45000], shape: 'mixer', p: '#0f172a', s: '#22c55e', e: '#38bdf8', animated: true },
  { id: 'dice_tray_d20', name: 'Crit Dice Tray', description: 'Felt hexagonal tray bouncing glowing polyhedral dice.', rarity: 'rare', unlock: ['best_combo', 60], shape: 'dice_tray', p: '#581c87', s: '#facc15', e: '#e879f9' },
  { id: 'hourglass_gold', name: 'Chrono Hourglass', description: 'Gilded sand timer flipping grains with rapid clicks.', rarity: 'epic', unlock: ['total_clicks', 500000], shape: 'hourglass', p: '#ca8a04', s: '#fde68a', e: '#f59e0b', animated: true, glow: true },
  { id: 'gong_temple', name: 'Millionaire Gong', description: 'Colossal ceremonial brass gong booming on 1M clicks.', rarity: 'legendary', unlock: ['total_clicks', 1000000], shape: 'gong', p: '#eab308', s: '#fef08a', e: '#78350f', animated: true, glow: true },
];

interface RawHat {
  id: string;
  name: string;
  description: string;
  rarity: BongoRarity;
  unlock: [BongoUnlockRule['kind'], number];
  shape: BongoHatShape;
  p: string;
  s: string;
  e: string;
  matte?: boolean;
  animated?: boolean;
  glow?: boolean;
}

const RAW_HATS: RawHat[] = [
  // Original 6 (preserved IDs)
  { id: 'none', name: 'No Headgear', description: 'Keep the boss silhouette clean and unaltered.', rarity: 'common', unlock: ['default', 0], shape: 'none', p: '#94a3b8', s: '#94a3b8', e: '#94a3b8' },
  { id: 'party_hat', name: 'Arcade Party Cone', description: 'Striped festive cone with a bouncing pom-pom.', rarity: 'common', unlock: ['total_clicks', 40], shape: 'party', p: '#ec4899', s: '#fde047', e: '#831843' },
  { id: 'cyber_visor', name: 'Cyber Visor', description: 'Night-city optic strip hugging the boss brow.', rarity: 'rare', unlock: ['total_clicks', 200], shape: 'visor', p: '#22d3ee', s: '#e0f2fe', e: '#083344', glow: true },
  { id: 'wizard_hat', name: 'Pixel Mage Hat', description: 'Crooked pointed brim stitched with tiny gold stars.', rarity: 'rare', unlock: ['best_cps', 7], shape: 'wizard', p: '#5b21b6', s: '#fde047', e: '#1e1b4b' },
  { id: 'halo_ring', name: 'Ascended Halo', description: 'Hovering golden ring that tilts with every slap.', rarity: 'epic', unlock: ['best_combo', 60], shape: 'halo', p: '#fde047', s: '#fef9c3', e: '#ca8a04', animated: true, glow: true },
  { id: 'click_crown', name: 'Monarch Crown', description: 'Jeweled gold crown forged for dedicated clickers.', rarity: 'legendary', unlock: ['total_clicks', 1500], shape: 'crown', p: '#facc15', s: '#ef4444', e: '#713f12', glow: true },

  // Expanded 46 unique hats (total 52)
  { id: 'party_cyan', name: 'Neon Party Cone', description: 'Electric cyan birthday cone topped by magenta fluff.', rarity: 'common', unlock: ['total_clicks', 100], shape: 'party', p: '#06b6d4', s: '#f472b6', e: '#083344' },
  { id: 'party_gold', name: 'Jubilee Cone', description: 'Shimmering gold milestone cone celebrating big runs.', rarity: 'rare', unlock: ['total_clicks', 10000], shape: 'party', p: '#eab308', s: '#ffffff', e: '#713f12', glow: true },
  { id: 'beanie_cyan', name: 'Winter Knit Beanie', description: 'Cozy ribbed cyan beanie with fluffy white pom.', rarity: 'common', unlock: ['total_clicks', 120], shape: 'beanie', p: '#0ea5e9', s: '#f8fafc', e: '#0c4a6e', matte: true },
  { id: 'beanie_crimson', name: 'Mountain Red Beanie', description: 'Warm matte red wool hat inspired by snowy bus stops.', rarity: 'common', unlock: ['total_clicks', 300], shape: 'beanie', p: '#dc2626', s: '#fef08a', e: '#450a0a', matte: true },
  { id: 'beanie_green', name: 'Pine Ushanka Knit', description: 'Bright forest-green flat knit cap with ear-flaps.', rarity: 'common', unlock: ['total_clicks', 600], shape: 'beanie', p: '#16a34a', s: '#15803d', e: '#052e16', matte: true },
  { id: 'beanie_orange', name: 'Hooded Parka', description: 'Classic cozy orange matte winter hood trim.', rarity: 'common', unlock: ['total_clicks', 900], shape: 'beanie', p: '#f97316', s: '#7c2d12', e: '#1c1917', matte: true },
  { id: 'cap_arcade', name: 'Retro Snapback', description: 'Bright arcade cap with crisp contrasting brim.', rarity: 'common', unlock: ['total_clicks', 250], shape: 'cap', p: '#ef4444', s: '#f8fafc', e: '#7f1d1d' },
  { id: 'cap_trainer', name: 'Champion Cap', description: 'Classic trainer hat built for Vectormon journeys.', rarity: 'rare', unlock: ['total_clicks', 2000], shape: 'cap', p: '#e11d48', s: '#f8fafc', e: '#1e293b' },
  { id: 'cap_shadow', name: 'Stealth Cap', description: 'All-black visor cap for low-key focus sessions.', rarity: 'common', unlock: ['total_clicks', 1200], shape: 'cap', p: '#1e293b', s: '#38bdf8', e: '#020617' },
  { id: 'cat_ears_pink', name: 'Neko Pink Ears', description: 'Pointed boss cat ears honoring the Bongo Cat legacy.', rarity: 'common', unlock: ['total_clicks', 60], shape: 'cat_ears', p: '#1e293b', s: '#f472b6', e: '#090d16' },
  { id: 'cat_ears_white', name: 'Bongo Classic Ears', description: 'Pure white perked cat ears with soft blush insides.', rarity: 'common', unlock: ['total_clicks', 180], shape: 'cat_ears', p: '#f8fafc', s: '#fda4af', e: '#94a3b8' },
  { id: 'cat_ears_gold', name: 'Lucky Calico Ears', description: 'Gilded feline ears shimmering with every tap.', rarity: 'epic', unlock: ['total_clicks', 35000], shape: 'cat_ears', p: '#facc15', s: '#fef9c3', e: '#78350f', glow: true },
  { id: 'bunny_ears_cream', name: 'Bunny Ears', description: 'Tall floppy ears bobbing playfully on big clicks.', rarity: 'rare', unlock: ['total_clicks', 750], shape: 'bunny_ears', p: '#f8fafc', s: '#fbcfe8', e: '#94a3b8' },
  { id: 'bunny_ears_cyber', name: 'Cyber Bunny Ears', description: 'Glowing neon holo-ears synced to high CPS.', rarity: 'epic', unlock: ['total_clicks', 15000], shape: 'bunny_ears', p: '#0f172a', s: '#22d3ee', e: '#e879f9', glow: true },
  { id: 'headphones_studio', name: 'Studio Cans', description: 'Padded over-ear headphones built for marathon jams.', rarity: 'common', unlock: ['total_clicks', 500], shape: 'headphones', p: '#334155', s: '#38bdf8', e: '#090d16' },
  { id: 'headphones_vtuber', name: 'Streaming Headset', description: 'Pastel neon headset with glowing side LED rings.', rarity: 'rare', unlock: ['total_clicks', 3500], shape: 'headphones', p: '#e879f9', s: '#22d3ee', e: '#3b0764', glow: true },
  { id: 'headphones_gold', name: 'Golden Producer', description: 'Brass-anodized audiophile cans for 100k legends.', rarity: 'legendary', unlock: ['total_clicks', 100000], shape: 'headphones', p: '#eab308', s: '#fef08a', e: '#422006', glow: true },
  { id: 'visor_crimson', name: 'Terminator Optic', description: 'Piercing scarlet HUD visor sweeping across the brow.', rarity: 'rare', unlock: ['total_clicks', 4000], shape: 'visor', p: '#ef4444', s: '#fecaca', e: '#450a0a', glow: true },
  { id: 'visor_amber', name: 'Tactical Gold Visor', description: 'Amber augmented reality strip for frame data.', rarity: 'epic', unlock: ['best_cps', 9], shape: 'visor', p: '#f59e0b', s: '#fef08a', e: '#451a03', glow: true },
  { id: 'sunglasses_cool', name: 'Deal With It Shades', description: 'Sharp pixel-styled dark shades resting over the eyes.', rarity: 'common', unlock: ['total_clicks', 350], shape: 'sunglasses', p: '#09090b', s: '#f8fafc', e: '#334155' },
  { id: 'sunglasses_aviator', name: 'Sunset Aviators', description: 'Warm reflective shades from an endless synth summer.', rarity: 'rare', unlock: ['total_clicks', 6000], shape: 'sunglasses', p: '#f97316', s: '#f472b6', e: '#facc15', glow: true },
  { id: 'horns_demon', name: 'Abyssal Horns', description: 'Curved obsidian demon horns glowing faintly crimson.', rarity: 'rare', unlock: ['total_clicks', 2500], shape: 'horns', p: '#18181b', s: '#ef4444', e: '#7f1d1d' },
  { id: 'horns_void', name: 'Hollow Horns', description: 'Pale porcelain twin horns curving high into the air.', rarity: 'epic', unlock: ['unlocked_bosses', 10], shape: 'horns', p: '#f1f5f9', s: '#94a3b8', e: '#0f172a' },
  { id: 'horns_gold', name: 'Dragon Sovereign', description: 'Swept golden antlers radiating raw boss authority.', rarity: 'legendary', unlock: ['total_clicks', 250000], shape: 'horns', p: '#facc15', s: '#fef08a', e: '#78350f', glow: true },
  { id: 'cowboy_classic', name: 'Outlaw Stetson', description: 'Wide-brimmed dusty leather hat with silver band.', rarity: 'common', unlock: ['total_clicks', 1600], shape: 'cowboy', p: '#92400e', s: '#e2e8f0', e: '#451a03' },
  { id: 'cowboy_neon', name: 'Space Cowboy', description: 'Holographic magenta brim from across the frontier.', rarity: 'epic', unlock: ['total_clicks', 22000], shape: 'cowboy', p: '#4c1d95', s: '#22d3ee', e: '#e879f9', glow: true },
  { id: 'top_hat_noir', name: 'Gentleman Top Hat', description: 'Tall satin top hat belted with a crimson silk ribbon.', rarity: 'rare', unlock: ['total_clicks', 5000], shape: 'top_hat', p: '#09090b', s: '#dc2626', e: '#334155' },
  { id: 'top_hat_gold', name: 'Showtime Stovepipe', description: 'Gilded ringmaster hat flashing stage prestige.', rarity: 'epic', unlock: ['total_clicks', 50000], shape: 'top_hat', p: '#ca8a04', s: '#fef9c3', e: '#422006', glow: true },
  { id: 'samurai_kabuto', name: 'Shogun Kabuto', description: 'Lacquered samurai helm crested by a golden crescent.', rarity: 'epic', unlock: ['total_clicks', 18000], shape: 'samurai', p: '#18181b', s: '#facc15', e: '#991b1b' },
  { id: 'samurai_crimson', name: 'Red Sun Kabuto', description: 'Scarlet-plated warlord helm forged for epic combos.', rarity: 'legendary', unlock: ['best_combo', 250], shape: 'samurai', p: '#991b1b', s: '#fef08a', e: '#450a0a', glow: true },
  { id: 'viking_iron', name: 'Valhalla Helm', description: 'Riveted iron cap flanked by ivory curving horns.', rarity: 'rare', unlock: ['total_clicks', 8500], shape: 'viking', p: '#64748b', s: '#f1f5f9', e: '#1e293b' },
  { id: 'beret_artist', name: 'Gallery Beret', description: 'Tilted crimson painter beret straight from the museum.', rarity: 'common', unlock: ['total_clicks', 1400], shape: 'beret', p: '#be123c', s: '#fda4af', e: '#4c0519' },
  { id: 'chef_toque', name: 'Kitchen Toque', description: 'Puffy white chef hat for cooking high-CPS combos.', rarity: 'common', unlock: ['total_clicks', 2200], shape: 'chef', p: '#f8fafc', s: '#e2e8f0', e: '#64748b' },
  { id: 'pirate_tricorn', name: 'Captain Tricorn', description: 'Weathered corsair hat stamped with gold trim.', rarity: 'rare', unlock: ['total_clicks', 7000], shape: 'pirate', p: '#1c1917', s: '#facc15', e: '#78350f' },
  { id: 'helmet_knight', name: 'Abyssal Greathelm', description: 'Visored steel helm bearing a faint narrow slit.', rarity: 'rare', unlock: ['unlocked_bosses', 6], shape: 'helmet', p: '#64748b', s: '#facc15', e: '#1e293b' },
  { id: 'helmet_doom', name: 'Slayer Helmet', description: 'Olive armored visor built for relentless clicking.', rarity: 'epic', unlock: ['total_clicks', 40000], shape: 'helmet', p: '#3f6212', s: '#f97316', e: '#1a2e05', glow: true },
  { id: 'fedora_noir', name: 'Matrix Fedora', description: 'Sharp angled brim with subtle emerald satin band.', rarity: 'rare', unlock: ['total_clicks', 12000], shape: 'fedora', p: '#18181b', s: '#10b981', e: '#09090b' },
  { id: 'leaf_sprout', name: 'Sprout Leaf', description: 'Cheerful little green sprout wiggling atop every tap.', rarity: 'common', unlock: ['total_clicks', 80], shape: 'leaf', p: '#4ade80', s: '#16a34a', e: '#14532d' },
  { id: 'antenna_ufo', name: 'Signal Antenna', description: 'Bobbing retro alien dish blinking softly overhead.', rarity: 'rare', unlock: ['total_clicks', 3000], shape: 'antenna', p: '#94a3b8', s: '#38bdf8', e: '#0284c7', animated: true, glow: true },
  { id: 'tiara_star', name: 'Starlight Tiara', description: 'Silver crescent tiara inlaid with a luminous sapphire.', rarity: 'rare', unlock: ['total_clicks', 9500], shape: 'tiara', p: '#e2e8f0', s: '#38bdf8', e: '#475569', glow: true },
  { id: 'bandana_dojo', name: 'Fighter Headband', description: 'Crisp crimson ribbon trailing beside the boss head.', rarity: 'common', unlock: ['total_clicks', 1100], shape: 'bandana', p: '#ef4444', s: '#fecaca', e: '#7f1d1d', animated: true },
  { id: 'ninja_crest', name: 'Shinobi Forehead', description: 'Steel-plated dark headband marked with a sharp glyph.', rarity: 'rare', unlock: ['total_clicks', 14000], shape: 'ninja', p: '#1e293b', s: '#cbd5e1', e: '#020617' },
  { id: 'fox_mask_kitsune', name: 'Kitsune Side-Mask', description: 'Festive white shrine fox mask painted with scarlet lines.', rarity: 'epic', unlock: ['total_clicks', 60000], shape: 'fox_mask', p: '#f8fafc', s: '#ef4444', e: '#1c1917' },
  { id: 'halo_crimson', name: 'Eclipse Halo', description: 'Hovering crimson ring blazing overhead on enrage taps.', rarity: 'epic', unlock: ['total_clicks', 75000], shape: 'halo', p: '#f43f5e', s: '#fecdd3', e: '#881337', animated: true, glow: true },
  { id: 'flame_crown_ember', name: 'Cinderflame Crown', description: 'Living crown of roaring orange-gold flames.', rarity: 'legendary', unlock: ['total_clicks', 500000], shape: 'flame_crown', p: '#f97316', s: '#fef08a', e: '#b91c1c', animated: true, glow: true },
  { id: 'crown_million', name: 'Apex Million Crown', description: 'Diamond-spired prismatic crown awarded at 1,000,000 clicks.', rarity: 'legendary', unlock: ['total_clicks', 1000000], shape: 'crown', p: '#e0f2fe', s: '#38bdf8', e: '#facc15', animated: true, glow: true },
];

interface RawEffect {
  id: string;
  name: string;
  description: string;
  rarity: BongoRarity;
  unlock: [BongoUnlockRule['kind'], number];
  shape: BongoEffectShape;
  p: string;
  s: string;
  e: string;
  matte?: boolean;
  glow?: boolean;
  glyphs?: string[];
  palette?: string[];
}

const RAW_EFFECTS: RawEffect[] = [
  // Original 6 (preserved IDs)
  { id: 'none', name: 'Clean Impact', description: 'Pure rig bounce and prop slap without extra particles.', rarity: 'common', unlock: ['default', 0], shape: 'none', p: '#94a3b8', s: '#94a3b8', e: '#94a3b8' },
  { id: 'gold_sparks', name: 'Gold Sparks', description: 'Crisp bouncing spark flecks on every tap.', rarity: 'common', unlock: ['default', 0], shape: 'spark', p: '#fbbf24', s: '#fef08a', e: '#d97706' },
  { id: 'shockwave_ring', name: 'Pulse Ring', description: 'Expanding crisp concentric ring from the impact hand.', rarity: 'rare', unlock: ['total_clicks', 100], shape: 'ring', p: '#38bdf8', s: '#e0f2fe', e: '#0284c7', glow: true },
  { id: 'heart_pop', name: 'Chatter Hearts', description: 'Floating mini hearts drifting up near the boss head.', rarity: 'rare', unlock: ['best_combo', 20], shape: 'heart', p: '#fb7185', s: '#fecdd3', e: '#e11d48' },
  { id: 'matrix_bits', name: 'Digital Bits', description: 'Tiny green code glyphs cascading off each click.', rarity: 'epic', unlock: ['total_clicks', 600], shape: 'bit', p: '#34d399', s: '#a7f3d0', e: '#059669', glyphs: ['0', '1', '7', 'F', 'A'] },
  { id: 'ember_trail', name: 'Abyss Embers', description: 'Rising molten sparks and glow-lit ash flecks.', rarity: 'legendary', unlock: ['unlocked_bosses', 10], shape: 'ember', p: '#f97316', s: '#fde047', e: '#b91c1c', glow: true },

  // Expanded 46 unique click effects (total 52)
  { id: 'spark_cyan', name: 'Plasma Sparks', description: 'High-voltage cyan spark jets bursting outward.', rarity: 'common', unlock: ['total_clicks', 50], shape: 'spark', p: '#22d3ee', s: '#e0f2fe', e: '#0891b2' },
  { id: 'spark_violet', name: 'Cursed Sparks', description: 'Sharp violet energy flecks flashing off the hands.', rarity: 'common', unlock: ['total_clicks', 250], shape: 'spark', p: '#c084fc', s: '#f5d0fe', e: '#7e22ce' },
  { id: 'spark_crimson', name: 'Redline Sparks', description: 'Aggressive crimson welding sparks for fierce combos.', rarity: 'rare', unlock: ['total_clicks', 1500], shape: 'spark', p: '#ef4444', s: '#fca5a5', e: '#991b1b' },
  { id: 'spark_paper', name: 'Paper Scraps', description: 'Flat matte construction-paper confetti cutouts.', rarity: 'common', unlock: ['total_clicks', 150], shape: 'confetti', p: '#facc15', s: '#ef4444', e: '#1c1917', matte: true, palette: ['#ef4444', '#facc15', '#3b82f6', '#22c55e'] },
  { id: 'ring_magenta', name: 'Synthwave Ring', description: 'Double magenta echo wave radiating on each slap.', rarity: 'rare', unlock: ['total_clicks', 500], shape: 'ring', p: '#e879f9', s: '#f5d0fe', e: '#a21caf', glow: true },
  { id: 'ring_gold', name: 'Solar Halo Burst', description: 'Radiant gold shockwave expanding across the desk.', rarity: 'epic', unlock: ['total_clicks', 12000], shape: 'ring', p: '#facc15', s: '#fef9c3', e: '#ca8a04', glow: true },
  { id: 'ring_emerald', name: 'Radar Ping', description: 'Crisp sonar ping pulse expanding smoothly from impact.', rarity: 'rare', unlock: ['total_clicks', 3000], shape: 'ripple', p: '#10b981', s: '#a7f3d0', e: '#047857' },
  { id: 'ripple_water', name: 'Pool Ripples', description: 'Cool blue water rings gliding across the surface.', rarity: 'common', unlock: ['total_clicks', 750], shape: 'ripple', p: '#38bdf8', s: '#bae6fd', e: '#0369a1' },
  { id: 'heart_gold', name: 'Golden Hearts', description: 'Shimmering golden hearts celebrating favorite bosses.', rarity: 'epic', unlock: ['total_clicks', 25000], shape: 'heart', p: '#facc15', s: '#fef08a', e: '#ca8a04', glow: true },
  { id: 'heart_neon', name: 'Neon Love', description: 'Electric magenta hearts floating into the air.', rarity: 'rare', unlock: ['total_clicks', 4000], shape: 'heart', p: '#f472b6', s: '#fbcfe8', e: '#be185d', glow: true },
  { id: 'star_gold', name: 'Supernova Stars', description: 'Classic 5-point cartoon stars tumbling on clicks.', rarity: 'common', unlock: ['total_clicks', 200], shape: 'star', p: '#fde047', s: '#ffffff', e: '#d97706' },
  { id: 'star_cyan', name: 'Astral Stars', description: 'Sparkling ice-blue starlight twinkling upwards.', rarity: 'rare', unlock: ['total_clicks', 2000], shape: 'star', p: '#38bdf8', s: '#e0f2fe', e: '#0284c7', glow: true },
  { id: 'star_rainbow', name: 'Prism Stars', description: 'Multicolor star burst echoing arcade clears.', rarity: 'epic', unlock: ['total_clicks', 35000], shape: 'star', p: '#f472b6', s: '#fde047', e: '#38bdf8', palette: ['#f472b6', '#fde047', '#38bdf8', '#4ade80', '#c084fc'], glow: true },
  { id: 'petal_sakura', name: 'Sakura Petals', description: 'Soft drifting pink cherry blossom petals.', rarity: 'common', unlock: ['total_clicks', 400], shape: 'petal', p: '#f9a8d4', s: '#fce7f3', e: '#ec4899' },
  { id: 'petal_crimson', name: 'Maple Drift', description: 'Warm autumn crimson leaves swirling from the drums.', rarity: 'rare', unlock: ['total_clicks', 5000], shape: 'petal', p: '#ef4444', s: '#fb923c', e: '#991b1b' },
  { id: 'snow_gentle', name: 'Winter Flurries', description: 'Gentle crisp snowflakes drifting downward on taps.', rarity: 'common', unlock: ['total_clicks', 300], shape: 'snow', p: '#f8fafc', s: '#bae6fd', e: '#64748b' },
  { id: 'snow_frost', name: 'Blizzard Shards', description: 'Glittering pale ice crystals swirling fast.', rarity: 'rare', unlock: ['total_clicks', 8000], shape: 'snow', p: '#7dd3fc', s: '#ffffff', e: '#0284c7', glow: true },
  { id: 'lightning_blue', name: 'Arc Lightning', description: 'Jagged blue lightning bolts crackling on impact.', rarity: 'rare', unlock: ['best_cps', 8], shape: 'lightning', p: '#38bdf8', s: '#ffffff', e: '#2563eb', glow: true },
  { id: 'lightning_gold', name: 'Ki Lightning', description: 'High-energy golden lightning bolts crackling at high CPS.', rarity: 'epic', unlock: ['best_cps', 12], shape: 'lightning', p: '#facc15', s: '#fef9c3', e: '#f59e0b', glow: true },
  { id: 'lightning_purple', name: 'Stormbreaker', description: 'Violet crackling discharge leaping across the desk.', rarity: 'epic', unlock: ['total_clicks', 45000], shape: 'lightning', p: '#c084fc', s: '#faf5ff', e: '#7e22ce', glow: true },
  { id: 'bubble_soap', name: 'Soap Bubbles', description: 'Iridescent translucent bubbles floating up gently.', rarity: 'common', unlock: ['total_clicks', 900], shape: 'bubble', p: '#bae6fd', s: '#ffffff', e: '#38bdf8' },
  { id: 'bubble_slime', name: 'Acid Bubbles', description: 'Fizzy neon-green slime bubbles popping upward.', rarity: 'rare', unlock: ['total_clicks', 6500], shape: 'bubble', p: '#4ade80', s: '#dcfce7', e: '#15803d' },
  { id: 'note_classic', name: 'Music Notes', description: 'Bouncing eighth notes dancing off every drum hit.', rarity: 'common', unlock: ['total_clicks', 350], shape: 'note', p: '#a78bfa', s: '#f5d0fe', e: '#5b21b6' },
  { id: 'note_neon', name: 'Rhythm Beats', description: 'Vibrant magenta & cyan notes popping to your tempo.', rarity: 'rare', unlock: ['total_clicks', 7500], shape: 'note', p: '#e879f9', s: '#22d3ee', e: '#86198f', palette: ['#e879f9', '#22d3ee', '#facc15', '#4ade80'], glow: true },
  { id: 'confetti_party', name: 'Festival Confetti', description: 'Tumbling celebration ribbons erupting every click.', rarity: 'common', unlock: ['total_clicks', 1000], shape: 'confetti', p: '#f472b6', s: '#facc15', e: '#38bdf8', palette: ['#f472b6', '#facc15', '#38bdf8', '#4ade80', '#fb923c'] },
  { id: 'confetti_royal', name: 'Championship Gold', description: 'Metallic gold and white victory streamers.', rarity: 'epic', unlock: ['total_clicks', 50000], shape: 'confetti', p: '#facc15', s: '#fef9c3', e: '#ffffff', palette: ['#facc15', '#fde047', '#fef9c3', '#e2e8f0'], glow: true },
  { id: 'coin_arcade', name: 'Arcade Coins', description: 'Spinning golden tokens ejecting upward on every tap.', rarity: 'common', unlock: ['total_clicks', 1200], shape: 'coin', p: '#facc15', s: '#fef08a', e: '#a16207' },
  { id: 'coin_ring', name: 'Chaos Rings', description: 'Gleaming hollow golden rings scattering fast.', rarity: 'rare', unlock: ['total_clicks', 10000], shape: 'coin', p: '#fde047', s: '#fef9c3', e: '#ca8a04', glow: true },
  { id: 'skull_mini', name: 'Bone Rattlers', description: 'Cheeky miniature skulls popping from boss slams.', rarity: 'rare', unlock: ['unlocked_bosses', 8], shape: 'skull', p: '#f1f5f9', s: '#94a3b8', e: '#0f172a' },
  { id: 'skull_ember', name: 'Cursed Skulls', description: 'Glowing crimson spirit skulls rising rapidly.', rarity: 'epic', unlock: ['total_clicks', 60000], shape: 'skull', p: '#fda4af', s: '#ef4444', e: '#450a0a', glow: true },
  { id: 'leaf_forest', name: 'Forest Leaves', description: 'Crisp emerald wind leaves tumbling sideways.', rarity: 'common', unlock: ['total_clicks', 1800], shape: 'leaf', p: '#4ade80', s: '#22c55e', e: '#14532d' },
  { id: 'leaf_gold', name: 'Gilded Leaves', description: 'Autumn gold foliage drifting off majestic clicks.', rarity: 'rare', unlock: ['total_clicks', 16000], shape: 'leaf', p: '#fbbf24', s: '#fde047', e: '#92400e' },
  { id: 'slash_blade', name: 'Katana Slashes', description: 'Razor white diagonal slash arcs slicing impact points.', rarity: 'rare', unlock: ['best_combo', 50], shape: 'slash', p: '#e0f2fe', s: '#38bdf8', e: '#0284c7', glow: true },
  { id: 'slash_crimson', name: 'Malevolent Cleave', description: 'Sharp crimson-and-black cross-slashes slicing outward.', rarity: 'epic', unlock: ['total_clicks', 75000], shape: 'slash', p: '#ef4444', s: '#fecaca', e: '#18181b', glow: true },
  { id: 'prism_shards', name: 'Crystal Prisms', description: 'Faceted rainbow crystal shards refracting on click.', rarity: 'epic', unlock: ['total_clicks', 20000], shape: 'prism', p: '#38bdf8', s: '#f0abfc', e: '#fde047', palette: ['#38bdf8', '#f0abfc', '#fde047', '#4ade80'], glow: true },
  { id: 'rune_arcane', name: 'Arcane Runes', description: 'Mystic floating glyphs etched in glowing violet light.', rarity: 'epic', unlock: ['total_clicks', 30000], shape: 'rune', p: '#c084fc', s: '#f5d0fe', e: '#581c87', glyphs: ['ᛟ', 'ᚨ', 'ᚱ', 'ᛉ', 'ᚦ', '✦'], glow: true },
  { id: 'rune_solar', name: 'Elder Glyphs', description: 'Blazing amber ancient runes circling above the hands.', rarity: 'legendary', unlock: ['total_clicks', 150000], shape: 'rune', p: '#facc15', s: '#fef08a', e: '#92400e', glyphs: ['☼', '◈', 'ᛊ', 'ᛏ', 'ᛃ', '✧'], glow: true },
  { id: 'pixel_8bit', name: '8-Bit Squares', description: 'Chunky retro arcade pixels bursting symmetrically.', rarity: 'common', unlock: ['total_clicks', 2500], shape: 'pixel', p: '#38bdf8', s: '#f472b6', e: '#090d16', palette: ['#38bdf8', '#f472b6', '#facc15', '#4ade80'] },
  { id: 'pixel_fire', name: 'Bit-Blaze', description: 'Blocky retro fire voxels popping off every beat.', rarity: 'rare', unlock: ['total_clicks', 14000], shape: 'pixel', p: '#f97316', s: '#facc15', e: '#dc2626', palette: ['#f97316', '#facc15', '#ef4444', '#fef08a'] },
  { id: 'bit_hex', name: 'Hex Telemetry', description: 'Amber hex bytes flashing past on frantic clicks.', rarity: 'rare', unlock: ['total_clicks', 18000], shape: 'bit', p: '#f59e0b', s: '#fef08a', e: '#78350f', glyphs: ['F', 'E', 'C', '9', 'A', '0'] },
  { id: 'bit_cyber', name: 'Glitch Shards', description: 'Cyan-and-magenta cyber fragments tearing upward.', rarity: 'epic', unlock: ['total_clicks', 100000], shape: 'bit', p: '#22d3ee', s: '#f472b6', e: '#083344', glyphs: ['#', '%', 'X', '!', '0', '1'], palette: ['#22d3ee', '#f472b6', '#f8fafc'], glow: true },
  { id: 'comet_blue', name: 'Meteor Streaks', description: 'Fast streaking blue comets trailing sparkling tails.', rarity: 'epic', unlock: ['total_clicks', 125000], shape: 'comet', p: '#38bdf8', s: '#e0f2fe', e: '#1d4ed8', glow: true },
  { id: 'comet_gold', name: 'Falling Stars', description: 'Luminous golden comets arcing across the boss rig.', rarity: 'legendary', unlock: ['total_clicks', 250000], shape: 'comet', p: '#facc15', s: '#fef9c3', e: '#d97706', glow: true },
  { id: 'diamond_ice', name: 'Diamond Facets', description: 'Sparkling crisp diamond lozenges rising cleanly.', rarity: 'legendary', unlock: ['total_clicks', 350000], shape: 'diamond', p: '#bae6fd', s: '#ffffff', e: '#0ea5e9', glow: true },
  { id: 'ember_blue', name: 'Soulfire Embers', description: 'Spectral azure embers rising calmly from the desk.', rarity: 'legendary', unlock: ['total_clicks', 500000], shape: 'ember', p: '#38bdf8', s: '#e0f2fe', e: '#1e3a8a', glow: true },
  { id: 'diamond_million', name: 'Millionaire Nova', description: 'Prismatic diamond nova awarded at 1,000,000 clicks.', rarity: 'legendary', unlock: ['total_clicks', 1000000], shape: 'diamond', p: '#facc15', s: '#f472b6', e: '#38bdf8', palette: ['#facc15', '#f472b6', '#38bdf8', '#4ade80', '#ffffff'], glow: true },
];

export const BONGO_DESKS: BongoCosmeticDef[] = RAW_DESKS.map((d) => ({
  id: d.id,
  category: 'desk',
  name: d.name,
  description: d.description,
  accentHex: d.e,
  rarity: d.rarity,
  unlock: makeUnlock(d.unlock[0], d.unlock[1]),
  visual: {
    primaryHex: d.p,
    secondaryHex: d.s,
    edgeHex: d.e,
    deskPattern: d.pattern,
    matte: d.matte,
    animated: d.animated,
    glow: d.glow,
  },
}));

export const BONGO_PROPS: BongoCosmeticDef[] = RAW_PROPS.map((p) => ({
  id: p.id,
  category: 'prop',
  name: p.name,
  description: p.description,
  accentHex: p.e,
  rarity: p.rarity,
  unlock: makeUnlock(p.unlock[0], p.unlock[1]),
  visual: {
    primaryHex: p.p,
    secondaryHex: p.s,
    edgeHex: p.e,
    propShape: p.shape,
    matte: p.matte,
    animated: p.animated,
    glow: p.glow,
  },
}));

export const BONGO_HATS: BongoCosmeticDef[] = RAW_HATS.map((h) => ({
  id: h.id,
  category: 'hat',
  name: h.name,
  description: h.description,
  accentHex: h.p,
  rarity: h.rarity,
  unlock: makeUnlock(h.unlock[0], h.unlock[1]),
  visual: {
    primaryHex: h.p,
    secondaryHex: h.s,
    edgeHex: h.e,
    hatShape: h.shape,
    matte: h.matte,
    animated: h.animated,
    glow: h.glow,
  },
}));

export const BONGO_EFFECTS: BongoCosmeticDef[] = RAW_EFFECTS.map((ef) => ({
  id: ef.id,
  category: 'effect',
  name: ef.name,
  description: ef.description,
  accentHex: ef.p,
  rarity: ef.rarity,
  unlock: makeUnlock(ef.unlock[0], ef.unlock[1]),
  visual: {
    primaryHex: ef.p,
    secondaryHex: ef.s,
    edgeHex: ef.e,
    effectShape: ef.shape,
    matte: ef.matte,
    glow: ef.glow,
    glyphs: ef.glyphs,
    accentPalette: ef.palette,
  },
}));

export const BONGO_DESK_MAP = new Map<string, BongoCosmeticDef>(BONGO_DESKS.map((d) => [d.id, d]));
export const BONGO_PROP_MAP = new Map<string, BongoCosmeticDef>(BONGO_PROPS.map((p) => [p.id, p]));
export const BONGO_HAT_MAP = new Map<string, BongoCosmeticDef>(BONGO_HATS.map((h) => [h.id, h]));
export const BONGO_EFFECT_MAP = new Map<string, BongoCosmeticDef>(BONGO_EFFECTS.map((e) => [e.id, e]));

export const ALL_BONGO_COSMETICS: BongoCosmeticDef[] = [
  ...BONGO_DESKS,
  ...BONGO_PROPS,
  ...BONGO_HATS,
  ...BONGO_EFFECTS,
];

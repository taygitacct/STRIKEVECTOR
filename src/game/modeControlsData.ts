/**
 * Concise, data-driven quick-help & controls definitions for every standalone
 * mode shell and Boss Training Lab (TODO #10 — Phase 4).
 *
 * Intentionally free of React/DOM imports so completeness is unit-testable in Node.
 */
import type { ModeSpeedId } from './modeShellChrome';

export interface ModeControlRow {
  /** Short action verb (e.g. "Move", "Jump", "Build"). */
  action: string;
  /** Compact input hint (1 line max, e.g. "WASD / Arrows"). */
  binding: string;
}

export interface ModeControlsGuide {
  id: ModeSpeedId;
  title: string;
  /** Single crisp sentence summarizing the mode objective. */
  goal: string;
  /** Keyboard / mouse bindings. */
  keyboard: readonly ModeControlRow[];
  /** Optional gamepad / touch summary line. */
  gamepad?: string;
  /** Optional concise tip (1 line). */
  tip?: string;
}

export const MODE_CONTROLS_GUIDES: Readonly<Record<ModeSpeedId, ModeControlsGuide>> = {
  vampire_survivors: {
    id: 'vampire_survivors',
    title: 'Vampire Survivors',
    goal: 'Survive endless swarms, level up auto-weapons, and claim Stage Relics.',
    keyboard: [
      { action: 'Move', binding: 'WASD / Arrows' },
      { action: 'Pause / Radar', binding: 'Esc' },
      { action: 'Level-Up Pick', binding: '1–4 / Click' },
      { action: 'Speed Toggle', binding: 'Header Gauge (0.5×–2×)' },
    ],
    gamepad: 'Left Stick / D-pad move · A confirm card · Start pause',
    tip: 'Pair matching weapons & passives, then open Boss Chests to evolve.',
  },
  mega_sonic: {
    id: 'mega_sonic',
    title: 'Mega & Sonic Boss Rush',
    goal: 'Clear side-scrolling boss acts, steal master weapons, and chase PB splits.',
    keyboard: [
      { action: 'Move / Aim', binding: 'WASD / Arrows' },
      { action: 'Jump / Hover', binding: 'Space (hold mid-air to fly)' },
      { action: 'Attack / Charge', binding: 'Z / J / Click' },
      { action: 'Stolen Weapons', binding: 'Q / E cycle · R wheel' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'Stick / D-pad move · A jump · X fire · LB/RB cycle · Start pause',
    tip: 'Collecting rings builds a shield that absorbs a hit and boosts speed.',
  },
  vectormon: {
    id: 'vectormon',
    title: 'Vectormon RPG',
    goal: 'Explore 10 towns, catch from all 324 bosses, and beat the Champion.',
    keyboard: [
      { action: 'Walk', binding: 'WASD / Arrows' },
      { action: 'Interact / Confirm', binding: 'Z / Enter / Space' },
      { action: 'Back / Cancel', binding: 'X / Backspace' },
      { action: 'Start Menu / Map', binding: 'Enter / M' },
      { action: 'Pause Overlay', binding: 'Esc' },
    ],
    gamepad: 'D-pad / Stick walk · A confirm · B cancel · Start pause',
    tip: 'Set a golden waypoint inside MAP for a shortest-path route arrow.',
  },
  vectormon_pvp: {
    id: 'vectormon_pvp',
    title: 'Vectormon PvP',
    goal: 'Outsmart your rival team in turn-based element-matchup battles.',
    keyboard: [
      { action: 'Choose Move / Switch', binding: 'Click / 1–4' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'D-pad / Stick highlight · A select · Start pause',
    tip: 'Exploit type effectiveness and save switches to counter bad matchups.',
  },
  vector_chess: {
    id: 'vector_chess',
    title: 'Vector Chess',
    goal: 'Draft, merge ★1→★3 units, and stack synergy traits across auto-battles.',
    keyboard: [
      { action: 'Drag / Place Units', binding: 'Click & Drag' },
      { action: 'Buy / Reroll / Lock', binding: 'Shop Buttons' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'Pointer / touch recommended · Start pause',
    tip: 'Collect 3 copies of the same boss to auto-merge into a stronger star tier.',
  },
  boss_play: {
    id: 'boss_play',
    title: 'Be the Boss',
    goal: 'Play as an unlocked boss and wipe out escalating waves of hero squads.',
    keyboard: [
      { action: 'Move', binding: 'A/D or ←/→' },
      { action: 'Jump', binding: 'W / ↑ / Space' },
      { action: 'Primary Attack', binding: 'Z / J' },
      { action: 'Signature Special', binding: 'X / K' },
      { action: 'Dash / Phase II', binding: 'Shift / C · E / U' },
    ],
    gamepad: 'Stick move · A jump · X attack · B special · Y Phase II · Start pause',
    tip: 'Gather Essence orbs to fuel your signature special and Phase II Enrage.',
  },
  vector_brawl: {
    id: 'vector_brawl',
    title: 'Vector Brawl',
    goal: 'Build opponent damage percent and knock them past the blast zones.',
    keyboard: [
      { action: 'P1 Move / Jump', binding: 'WASD · W / Space' },
      { action: 'P1 Light / Smash / Spec', binding: 'F / G / H (W+H recover)' },
      { action: 'P1 Shield / Air-Dodge', binding: 'Shift / R' },
      { action: 'P2 Move & Attacks', binding: 'Arrows · J / K / L · RShift / ;' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'Stick/D-pad · A jump · X light · B smash · Y special · LB/RB/LT/RT shield',
    tip: 'Press Down + Smash in mid-air to trigger a downward meteor SPIKE.',
  },
  core_siege: {
    id: 'core_siege',
    title: 'Core Siege',
    goal: 'Place and upgrade turrets around the Core to repel incoming waves.',
    keyboard: [
      { action: 'Select Pad / Build', binding: 'Click Pad' },
      { action: 'Quick Turret Select', binding: '1–4' },
      { action: 'Upgrade / Sell', binding: 'Inspector Buttons' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'Pointer / touch recommended · Start pause',
    tip: 'Mix slow/beam coverage with splash turrets before heavy boss waves.',
  },
  draft_arena: {
    id: 'draft_arena',
    title: 'Draft Arena',
    goal: 'Draft fighters and perks into a lean squad, then win the arena duel.',
    keyboard: [
      { action: 'Pick Card / Start', binding: 'Click / 1–3' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'D-pad / Stick select · A confirm · Start pause',
    tip: 'Prioritize synergies between your lead fighter and passive perks.',
  },
  rhythm_boss: {
    id: 'rhythm_boss',
    title: 'Rhythm Boss Duel',
    goal: 'Hit incoming notes on beat across 4 lanes to defeat the featured boss.',
    keyboard: [
      { action: 'Lanes 1–4', binding: 'D / F / J / K' },
      { action: 'Alt Lane Keys', binding: '← / ↓ / ↑ / →' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'D-pad / face buttons or tap lane pads · Start pause',
    tip: 'Speed stays locked at 1× to keep visuals synced tightly to the track BPM.',
  },
  training_lab: {
    id: 'training_lab',
    title: 'Boss Training Lab',
    goal: 'Test weapons, forms, and boss timings in Sandbox, Parry, or Dodge drills.',
    keyboard: [
      { action: 'Move / Jump', binding: 'A/D or ←/→ · Space' },
      { action: 'Parry / Dodge', binding: 'F (Parry) · Shift (Dodge)' },
      { action: 'Attack / Special', binding: 'Click / J / K' },
      { action: 'Freeze / Step Frame', binding: 'Lab Controls Bar' },
      { action: 'Pause', binding: 'Esc' },
    ],
    gamepad: 'Stick move · A jump · X attack · LB/RB parry/dodge · Start pause',
    tip: 'Drop speed to 0.5× to study boss windup silhouettes and parry windows.',
  },
  latent_drift: {
    id: 'latent_drift',
    title: 'LATENT DRIFT',
    goal: 'Glide the zero-floor Embedding Arena, break habits for Perplexity Crits, ride rare branches, and feint the Cathedral Mandala boss.',
    keyboard: [
      { action: '360° Glide', binding: 'WASD / Arrow Keys' },
      { action: 'Resonance Brake', binding: 'Space (hold)' },
      { action: 'Strike / Collapse', binding: 'J / Z / Left Click' },
      { action: 'Pulse / Parry', binding: 'K / F / Right Click' },
      { action: 'Thread / Branch Dash', binding: 'Shift / C' },
      { action: 'Temperature Dial', binding: 'Q (cooler) · E (hotter) · Wheel' },
      { action: 'Pause / Relic Pick', binding: 'Esc · 1–3' },
    ],
    gamepad: 'Stick glide · X strike · Y parry · B/RT dash · LB/RB temp · Start pause',
    tip: 'Dash through winding-up ghost branches for a BRANCH RIDE, or cross quadrants to morph constructs and break habits.',
  },
  gundam_command: {
    id: 'gundam_command',
    title: 'Mobile Suit Command',
    goal: 'Command your faction in live RTS skirmishes, capture derelict Mobile Suits, expand your Area of Control, and drop into Cockpit FPS or 3rd-Person at any time.',
    keyboard: [
      { action: 'Pan RTS / Move Unit', binding: 'WASD / Arrow Keys' },
      { action: 'Select / Same-Type', binding: 'Drag Box · Double-Click Unit' },
      { action: 'Smart Orders / Atk-Move', binding: 'Right-Click · Shift+A + Click' },
      { action: 'Control Groups / Army', binding: 'Ctrl+1–4 · 1–4 (×2 center) · F1/F2' },
      { action: 'Cockpit & Chase Dive', binding: 'Tab / V · F5 / Y' },
      { action: 'Fire / Melee / Eject', binding: 'LMB Fire · F / J Melee · E Eject' },
      { action: 'Cockpit Squad Orders', binding: 'Hold Q Wheel · 1–4 Hotkeys' },
      { action: 'Pause / Dock / Cancel', binding: 'P pause · H dock · Esc cancel' },
    ],
    gamepad: 'Right stick steers cockpit/chase aim · Esc exits lock or cancels placement',
    tip: 'Click alert pings or the bottom-left Radar to jump across the sector; right-click the Radar to issue formation moves.',
  },
  ova_showcase: {
    id: 'ova_showcase',
    title: 'OVA Special Lookbook',
    goal: 'Browse 12 creator girls across 7 late-90s anime OVA editions and swap between portrait cards, sprites, live 2D rigs, and 3D models.',
    keyboard: [
      { action: 'Previous / Next Girl', binding: 'Left / Right Arrows' },
      { action: 'Cycle Edition', binding: 'Up / Down Arrows' },
      { action: 'Switch View Mode', binding: '1 Card · 2 Sprite · 3 Rig · 4 3D' },
      { action: 'Favorite / Zoom', binding: 'F Favorite · Z Inspect' },
      { action: 'Slideshow / Back', binding: 'Space Play/Pause · Esc Exit' },
    ],
    gamepad: 'D-pad browse girls & editions · LB/RB editions · LT/RT view mode · A inspect · B back',
    tip: 'Drop 3:4 PNG plates into ./assets/ova/<id>/<edition>.png to upgrade any placeholder card automatically.',
  },
};

export function getModeControlsGuide(modeId: ModeSpeedId): ModeControlsGuide {
  return MODE_CONTROLS_GUIDES[modeId];
}

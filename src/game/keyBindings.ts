export type KeyBindGroup = 'p1' | 'p2' | 'function' | 'vectormon';

export type KeyActionId =
  | 'p1_left'
  | 'p1_right'
  | 'p1_jump'
  | 'p1_block'
  | 'p1_dash'
  | 'p1_light'
  | 'p1_heavy'
  | 'p1_special'
  | 'p1_shoot'
  | 'p1_flask'
  | 'p2_left'
  | 'p2_right'
  | 'p2_jump'
  | 'p2_block'
  | 'p2_dash'
  | 'p2_light'
  | 'p2_heavy'
  | 'p2_special'
  | 'p2_shoot'
  | 'pause'
  | 'debug_albedo'
  | 'debug_normal'
  | 'debug_emissive'
  | 'debug_sdf'
  | 'debug_gi'
  | 'vm_confirm'
  | 'vm_back'
  | 'vm_map'
  | 'vm_menu';

export interface KeyActionMeta {
  id: KeyActionId;
  group: KeyBindGroup;
  label: string;
  description: string;
  defaultCode: string;
  /** Optional secondary keys kept active when not reassigned as another action's primary key. */
  defaultAlts?: readonly string[];
  /** Optional gamepad reference label shown alongside the keyboard key. */
  gamepadHint?: string;
}

export type KeyBindings = Record<KeyActionId, string>;

export const KEY_BINDINGS_STORAGE_KEY = 'strikevector_key_bindings_v1';

export const KEY_ACTION_META: readonly KeyActionMeta[] = [
  // Player 1 / Solo / Online / Dark Souls / Side-Scroll / Survivors
  {
    id: 'p1_left',
    group: 'p1',
    label: 'Move Left',
    description: 'Run or strafe left.',
    defaultCode: 'KeyA',
    gamepadHint: 'L-Stick ←',
  },
  {
    id: 'p1_right',
    group: 'p1',
    label: 'Move Right',
    description: 'Run or strafe right.',
    defaultCode: 'KeyD',
    gamepadHint: 'L-Stick →',
  },
  {
    id: 'p1_jump',
    group: 'p1',
    label: 'Jump / Move Up',
    description: 'Jump, double-jump, hold to hover (Mega/Sonic), or move up (Survivors).',
    defaultCode: 'KeyW',
    defaultAlts: ['Space'],
    gamepadHint: 'A',
  },
  {
    id: 'p1_block',
    group: 'p1',
    label: 'Block / Parry / Down',
    description: 'Guard and time parry windows, drop down, or move down (Survivors).',
    defaultCode: 'KeyS',
    gamepadHint: 'LB / D-Down',
  },
  {
    id: 'p1_dash',
    group: 'p1',
    label: 'Dash / Dodge',
    description: 'Quick vector dash, roll/backstep (Dark Souls), or speed burst.',
    defaultCode: 'ShiftLeft',
    defaultAlts: ['ShiftRight'],
    gamepadHint: 'B',
  },
  {
    id: 'p1_light',
    group: 'p1',
    label: 'Light Attack / Buster',
    description: 'Fast melee strike, Mega Buster (hold to charge), or Sonic Spin-Homing.',
    defaultCode: 'KeyJ',
    defaultAlts: ['KeyZ'],
    gamepadHint: 'X (RB Souls)',
  },
  {
    id: 'p1_heavy',
    group: 'p1',
    label: 'Heavy Attack',
    description: 'High-impact combo finisher that shatters enemy guard.',
    defaultCode: 'KeyK',
    defaultAlts: ['KeyX'],
    gamepadHint: 'Y (RT Souls)',
  },
  {
    id: 'p1_special',
    group: 'p1',
    label: 'Surge / Special',
    description: 'Trigger Vector Surge or universe signature super attack.',
    defaultCode: 'KeyL',
    defaultAlts: ['KeyC', 'KeyE'],
    gamepadHint: 'RT',
  },
  {
    id: 'p1_shoot',
    group: 'p1',
    label: 'Shoot / Ranged',
    description: 'Fire equipped sidearm or rapid ranged weapon.',
    defaultCode: 'KeyF',
    defaultAlts: ['KeyU'],
    gamepadHint: 'RB',
  },
  {
    id: 'p1_flask',
    group: 'p1',
    label: 'Estus Flask',
    description: 'Drink Estus Flask to restore health in Dark Souls mode.',
    defaultCode: 'KeyQ',
    gamepadHint: 'X / Y',
  },

  // Player 2 (Local Co-op / PvP) — Arrows also act as Solo secondary movement
  {
    id: 'p2_left',
    group: 'p2',
    label: 'Move Left',
    description: 'Local P2 move left (also mirrors P1 movement in Solo).',
    defaultCode: 'ArrowLeft',
  },
  {
    id: 'p2_right',
    group: 'p2',
    label: 'Move Right',
    description: 'Local P2 move right (also mirrors P1 movement in Solo).',
    defaultCode: 'ArrowRight',
  },
  {
    id: 'p2_jump',
    group: 'p2',
    label: 'Jump / Move Up',
    description: 'Local P2 jump (also mirrors P1 jump/up in Solo).',
    defaultCode: 'ArrowUp',
  },
  {
    id: 'p2_block',
    group: 'p2',
    label: 'Block / Parry / Down',
    description: 'Local P2 block/parry (also mirrors P1 down in Solo).',
    defaultCode: 'ArrowDown',
  },
  {
    id: 'p2_dash',
    group: 'p2',
    label: 'Dash / Dodge',
    description: 'Local P2 quick dash or dodge.',
    defaultCode: 'Numpad0',
    defaultAlts: ['ShiftRight', 'NumpadDecimal'],
  },
  {
    id: 'p2_light',
    group: 'p2',
    label: 'Light Attack',
    description: 'Local P2 fast melee combo strike.',
    defaultCode: 'Numpad1',
    defaultAlts: ['NumpadEnd'],
  },
  {
    id: 'p2_heavy',
    group: 'p2',
    label: 'Heavy Attack',
    description: 'Local P2 heavy guard-break attack.',
    defaultCode: 'Numpad2',
    defaultAlts: ['NumpadArrowDown'],
  },
  {
    id: 'p2_special',
    group: 'p2',
    label: 'Surge / Special',
    description: 'Local P2 Vector Surge or signature super.',
    defaultCode: 'Numpad3',
    defaultAlts: ['NumpadPageDown'],
  },
  {
    id: 'p2_shoot',
    group: 'p2',
    label: 'Shoot / Ranged',
    description: 'Local P2 ranged fire (also usable in Solo).',
    defaultCode: 'Numpad4',
    defaultAlts: ['NumpadAdd', 'Slash'],
  },

  // System & Rendering Function Keys
  {
    id: 'pause',
    group: 'function',
    label: 'Pause / Menu',
    description: 'Toggle pause overlay during combat (Escape always works too).',
    defaultCode: 'KeyP',
    gamepadHint: 'Start',
  },
  {
    id: 'debug_albedo',
    group: 'function',
    label: 'Albedo Buffer View',
    description: 'Inspect raw flat unlit base color channel without lighting or bloom.',
    defaultCode: 'F1',
  },
  {
    id: 'debug_normal',
    group: 'function',
    label: 'Normal Buffer View',
    description: 'Inspect screen-space RGB surface normal vectors for rim & bevel lighting.',
    defaultCode: 'F2',
  },
  {
    id: 'debug_emissive',
    group: 'function',
    label: 'Emissive & Occluder View',
    description: 'Inspect glowing light emitters alongside black solid shadow occluders.',
    defaultCode: 'F3',
  },
  {
    id: 'debug_sdf',
    group: 'function',
    label: 'Euclidean SDF View',
    description: 'Inspect half-res Jump Flood signed distance field used for GI raymarching.',
    defaultCode: 'F4',
  },
  {
    id: 'debug_gi',
    group: 'function',
    label: 'Radiance Cascades GI View',
    description: 'Inspect tone-mapped global illumination irradiance buffer.',
    defaultCode: 'F5',
  },

  // Vectormon Handheld RPG
  {
    id: 'vm_confirm',
    group: 'vectormon',
    label: 'A Button (Confirm)',
    description: 'Interact, advance dialogue, and confirm battle commands.',
    defaultCode: 'KeyZ',
    defaultAlts: ['Enter', 'Space'],
    gamepadHint: 'A',
  },
  {
    id: 'vm_back',
    group: 'vectormon',
    label: 'B Button (Back)',
    description: 'Cancel selections, close submenus, or run from wild fights.',
    defaultCode: 'KeyX',
    defaultAlts: ['Backspace'],
    gamepadHint: 'B',
  },
  {
    id: 'vm_map',
    group: 'vectormon',
    label: 'World Map',
    description: 'Toggle the Vectormon region map and waypoint routing.',
    defaultCode: 'KeyM',
    gamepadHint: 'Select',
  },
  {
    id: 'vm_menu',
    group: 'vectormon',
    label: 'Start Menu',
    description: 'Open party, VectorDex, bag, and save options (Escape always works too).',
    defaultCode: 'Tab',
    gamepadHint: 'Start',
  },
];

export const DEFAULT_KEY_BINDINGS: KeyBindings = KEY_ACTION_META.reduce((acc, meta) => {
  acc[meta.id] = meta.defaultCode;
  return acc;
}, {} as KeyBindings);

export const SYSTEM_SHORTCUT_REFERENCE: readonly {
  keys: string;
  label: string;
  description: string;
}[] = [
  {
    keys: 'F11 / Alt+Enter',
    label: 'Borderless Desktop Fullscreen',
    description: 'Desktop app shortcut to toggle between borderless native fullscreen and windowed mode.',
  },
  {
    keys: 'Esc',
    label: 'Universal Back / Pause',
    description: 'Always pauses combat or closes the topmost open menu modal.',
  },
  {
    keys: '1 / 2 / 3 / 4',
    label: 'Draft & Level-Up Quick-Pick',
    description: 'Select upgrade cards during Roguelike and Vampire Survivors level-up drafts.',
  },
  {
    keys: 'Mouse L / R',
    label: 'Solo Light / Heavy Attack',
    description: 'Click inside the arena in solo play for quick Light (Left) and Heavy (Right) strikes.',
  },
];

const KEY_META_MAP: Record<KeyActionId, KeyActionMeta> = KEY_ACTION_META.reduce(
  (acc, meta) => {
    acc[meta.id] = meta;
    return acc;
  },
  {} as Record<KeyActionId, KeyActionMeta>,
);

/** Human-readable short cap label for a KeyboardEvent.code value. */
export function formatKeyCode(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad')) {
    const rest = code.slice(6);
    if (rest === 'ArrowDown') return 'Num ↓';
    if (rest === 'ArrowUp') return 'Num ↑';
    if (rest === 'ArrowLeft') return 'Num ←';
    if (rest === 'ArrowRight') return 'Num →';
    if (rest === 'Decimal') return 'Num .';
    if (rest === 'Add') return 'Num +';
    if (rest === 'Subtract') return 'Num -';
    if (rest === 'Multiply') return 'Num *';
    if (rest === 'Divide') return 'Num /';
    if (rest === 'Enter') return 'Num Enter';
    if (rest === 'End') return 'Num End';
    if (rest === 'PageDown') return 'Num PgDn';
    if (rest === 'PageUp') return 'Num PgUp';
    if (rest === 'Home') return 'Num Home';
    if (rest === 'Insert') return 'Num Ins';
    return `Num ${rest}`;
  }
  switch (code) {
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'ShiftLeft':
      return 'L-Shift';
    case 'ShiftRight':
      return 'R-Shift';
    case 'ControlLeft':
      return 'L-Ctrl';
    case 'ControlRight':
      return 'R-Ctrl';
    case 'AltLeft':
      return 'L-Alt';
    case 'AltRight':
      return 'R-Alt';
    case 'Space':
      return 'Space';
    case 'Escape':
      return 'Esc';
    case 'Backspace':
      return 'Bksp';
    case 'Enter':
      return 'Enter';
    case 'Tab':
      return 'Tab';
    case 'Slash':
      return '/';
    case 'Backslash':
      return '\\';
    case 'Period':
      return '.';
    case 'Comma':
      return ',';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Minus':
      return '-';
    case 'Equal':
      return '=';
    case 'Backquote':
      return '`';
    case 'CapsLock':
      return 'Caps';
    case 'PageUp':
      return 'PgUp';
    case 'PageDown':
      return 'PgDn';
    case 'Delete':
      return 'Del';
    case 'Insert':
      return 'Ins';
    default:
      return code;
  }
}

function sanitizeBindings(raw: unknown): KeyBindings {
  const next: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  if (!raw || typeof raw !== 'object') return next;
  const record = raw as Record<string, unknown>;
  for (const meta of KEY_ACTION_META) {
    const val = record[meta.id];
    if (typeof val === 'string' && val.length > 0 && val.length <= 24) {
      next[meta.id] = val;
    }
  }
  return next;
}

type KeyBindListener = (bindings: KeyBindings) => void;
const listeners = new Set<KeyBindListener>();
let cachedBindings: KeyBindings | null = null;

export function loadKeyBindings(): KeyBindings {
  if (cachedBindings) return { ...cachedBindings };
  if (typeof window === 'undefined') {
    return { ...DEFAULT_KEY_BINDINGS };
  }
  try {
    const raw = window.localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (!raw) {
      cachedBindings = { ...DEFAULT_KEY_BINDINGS };
      return { ...cachedBindings };
    }
    cachedBindings = sanitizeBindings(JSON.parse(raw));
    return { ...cachedBindings };
  } catch {
    cachedBindings = { ...DEFAULT_KEY_BINDINGS };
    return { ...cachedBindings };
  }
}

export function saveKeyBindings(bindings: KeyBindings): KeyBindings {
  const clean = sanitizeBindings(bindings);
  cachedBindings = clean;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota/privacy failures.
    }
  }
  for (const listener of listeners) {
    listener({ ...clean });
  }
  return { ...clean };
}

export function resetKeyBindings(): KeyBindings {
  return saveKeyBindings({ ...DEFAULT_KEY_BINDINGS });
}

export function subscribeKeyBindings(listener: KeyBindListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Assign `newCode` to `actionId`. If another action in the same group already uses
 * `newCode` as its primary binding, swap the two keys so nothing gets silently duplicated.
 */
export function reassignKeyBinding(
  current: KeyBindings,
  actionId: KeyActionId,
  newCode: string,
): { next: KeyBindings; swappedWith: KeyActionMeta | null } {
  const targetMeta = KEY_META_MAP[actionId];
  const prevCode = current[actionId];
  const next: KeyBindings = { ...current, [actionId]: newCode };
  let swappedWith: KeyActionMeta | null = null;

  if (prevCode !== newCode) {
    for (const meta of KEY_ACTION_META) {
      if (meta.id === actionId) continue;
      const sameConflictScope =
        meta.group === targetMeta.group ||
        targetMeta.group === 'function' ||
        meta.group === 'function';
      if (sameConflictScope && next[meta.id] === newCode) {
        next[meta.id] = prevCode;
        swappedWith = meta;
        break;
      }
    }
  }

  return { next, swappedWith };
}

/**
 * Check whether `code` matches `actionId`, honoring the user's primary binding
 * plus default secondary aliases as long as those aliases aren't claimed as
 * another action's primary binding inside the same scope.
 */
export function matchesKeyAction(
  code: string,
  actionId: KeyActionId,
  bindings: KeyBindings,
  options?: { includeAlts?: boolean },
): boolean {
  if (bindings[actionId] === code) return true;
  if (options?.includeAlts === false) return false;
  const meta = KEY_META_MAP[actionId];
  const alts = meta.defaultAlts;
  if (!alts || !alts.includes(code)) return false;

  // Don't let an old default alias trigger if the player explicitly bound that key elsewhere in the same scope.
  for (const other of KEY_ACTION_META) {
    if (other.id === actionId) continue;
    const sameScope =
      other.group === meta.group || other.group === 'function' || meta.group === 'function';
    if (sameScope && bindings[other.id] === code) return false;
  }
  return true;
}

export function isKeySetDown(
  keysDown: ReadonlySet<string>,
  actionId: KeyActionId,
  bindings: KeyBindings,
  options?: { includeAlts?: boolean },
): boolean {
  for (const code of keysDown) {
    if (matchesKeyAction(code, actionId, bindings, options)) return true;
  }
  return false;
}

export function countCustomBindings(bindings: KeyBindings): number {
  let count = 0;
  for (const meta of KEY_ACTION_META) {
    if (bindings[meta.id] !== meta.defaultCode) count += 1;
  }
  return count;
}

export function isScrollPreventedKey(code: string, bindings: KeyBindings): boolean {
  if (
    code === 'Space' ||
    code === 'ArrowUp' ||
    code === 'ArrowDown' ||
    code === 'ArrowLeft' ||
    code === 'ArrowRight'
  ) {
    return true;
  }
  return (
    code === bindings.debug_albedo ||
    code === bindings.debug_normal ||
    code === bindings.debug_emissive ||
    code === bindings.debug_sdf ||
    code === bindings.debug_gi
  );
}

/** Codes that are reserved for OS/window controls or cannot safely be bound to gameplay actions. */
export function isReservedBindCode(code: string): boolean {
  return (
    code === 'MetaLeft' ||
    code === 'MetaRight' ||
    code === 'OSLeft' ||
    code === 'OSRight' ||
    code === 'F11' ||
    code === 'F12' ||
    code === 'PrintScreen' ||
    code === 'ScrollLock' ||
    code === 'Pause'
  );
}

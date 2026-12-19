export type GamepadRemapAction =
  | 'jump'
  | 'light'
  | 'heavy'
  | 'special'
  | 'dash'
  | 'block';

export type GamepadButtonMap = Record<GamepadRemapAction, number>;

export interface GamepadProfile {
  id: string;
  name: string;
  controllerPattern: string;
  deadzone: number;
  buttons: GamepadButtonMap;
}

export const GAMEPAD_PROFILES_STORAGE_KEY = 'strikevector_gamepad_profiles_v1';

export const GAMEPAD_ACTION_LABELS: Record<GamepadRemapAction, string> = {
  jump: 'Jump',
  light: 'Light Attack',
  heavy: 'Heavy / Smash',
  special: 'Special / Recovery',
  dash: 'Dash / Air-Dodge',
  block: 'Block / Shield',
};

export const GAMEPAD_BUTTON_LABELS: Record<number, string> = {
  0: 'A / Cross',
  1: 'B / Circle',
  2: 'X / Square',
  3: 'Y / Triangle',
  4: 'LB / L1',
  5: 'RB / R1',
  6: 'LT / L2',
  7: 'RT / R2',
  8: 'Select / Share',
  9: 'Start / Options',
  10: 'L3',
  11: 'R3',
};

export const DEFAULT_GAMEPAD_PROFILES: GamepadProfile[] = [
  {
    id: 'standard',
    name: 'Standard (Xbox / DualSense)',
    controllerPattern: 'default',
    deadzone: 0.22,
    buttons: { jump: 0, light: 2, heavy: 1, special: 3, dash: 5, block: 4 },
  },
  {
    id: 'brawler',
    name: 'Brawler (Triggers Dash/Shield)',
    controllerPattern: 'brawler',
    deadzone: 0.18,
    buttons: { jump: 0, light: 2, heavy: 3, special: 1, dash: 7, block: 6 },
  },
  {
    id: 'tactical',
    name: 'Tactical (Bumpers Attack)',
    controllerPattern: 'tactical',
    deadzone: 0.2,
    buttons: { jump: 0, light: 5, heavy: 7, special: 2, dash: 1, block: 4 },
  },
];

export interface SavedGamepadProfileState {
  activeProfileId: string;
  profiles: GamepadProfile[];
}

export function createDefaultGamepadProfileState(): SavedGamepadProfileState {
  return {
    activeProfileId: 'standard',
    profiles: DEFAULT_GAMEPAD_PROFILES.map((p) => ({ ...p, buttons: { ...p.buttons } })),
  };
}

export function sanitizeGamepadProfile(raw: unknown): GamepadProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<GamepadProfile>;
  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  if (typeof r.name !== 'string' || !r.name.trim()) return null;
  const base = DEFAULT_GAMEPAD_PROFILES[0].buttons;
  const b = (r.buttons ?? {}) as Partial<GamepadButtonMap>;
  const clampBtn = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 15 ? Math.floor(v) : fallback;
  return {
    id: r.id.slice(0, 48),
    name: r.name.slice(0, 48),
    controllerPattern: typeof r.controllerPattern === 'string' ? r.controllerPattern.slice(0, 48) : 'custom',
    deadzone:
      typeof r.deadzone === 'number' && Number.isFinite(r.deadzone)
        ? Math.max(0.05, Math.min(0.45, Number(r.deadzone.toFixed(2))))
        : 0.22,
    buttons: {
      jump: clampBtn(b.jump, base.jump),
      light: clampBtn(b.light, base.light),
      heavy: clampBtn(b.heavy, base.heavy),
      special: clampBtn(b.special, base.special),
      dash: clampBtn(b.dash, base.dash),
      block: clampBtn(b.block, base.block),
    },
  };
}

export function loadGamepadProfiles(): SavedGamepadProfileState {
  const fallback = createDefaultGamepadProfileState();
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(GAMEPAD_PROFILES_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedGamepadProfileState>;
    const valid = Array.isArray(parsed.profiles)
      ? parsed.profiles.map(sanitizeGamepadProfile).filter((p): p is GamepadProfile => p !== null)
      : [];
    const profiles = valid.length > 0 ? valid : fallback.profiles;
    const activeProfileId =
      typeof parsed.activeProfileId === 'string' && profiles.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : profiles[0].id;
    return { activeProfileId, profiles };
  } catch {
    return fallback;
  }
}

export function saveGamepadProfiles(state: SavedGamepadProfileState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(GAMEPAD_PROFILES_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getActiveGamepadProfile(state: SavedGamepadProfileState): GamepadProfile {
  return state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? DEFAULT_GAMEPAD_PROFILES[0];
}

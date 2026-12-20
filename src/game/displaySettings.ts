export type DisplayResolutionId = 'desktop' | '480p' | '720p' | '1080p' | '1440p' | '2560p';

export interface DisplayResolutionOption {
  id: DisplayResolutionId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  description: string;
}

export interface DisplaySettings {
  resolution: DisplayResolutionId;
  borderless: boolean;
}

export interface DesktopDisplayState extends DisplaySettings {
  desktopWidth: number;
  desktopHeight: number;
}

export interface StrikevectorDesktopBridge {
  isElectron: boolean;
  platform: string;
  versions: {
    electron: string;
    chrome: string;
    node: string;
  };
  getDisplaySettings?: () => Promise<DesktopDisplayState>;
  applyDisplaySettings?: (next: DisplaySettings) => Promise<DesktopDisplayState>;
  onDisplaySettingsChanged?: (listener: (state: DesktopDisplayState) => void) => () => void;
  openBongoPet?: (opts?: {
    opacity?: number;
    alwaysOnTop?: boolean;
    scale?: number;
    posX?: number | null;
    posY?: number | null;
  }) => Promise<boolean>;
  closeBongoPet?: () => Promise<boolean>;
  restoreMainFromBongo?: (target?: boolean | 'menu') => Promise<boolean>;
  showBongoContextMenu?: (state: {
    bossName: string;
    totalClicks: number;
    muted: boolean;
    showVocalizations: boolean;
    alwaysOnTop: boolean;
    scale: number;
  }) => Promise<boolean>;
  setBongoPetOpacity?: (opacity: number) => Promise<boolean>;
  setBongoPetAlwaysOnTop?: (alwaysOnTop: boolean) => Promise<boolean>;
  setBongoPetClickThrough?: (ignore: boolean) => Promise<boolean>;
  setBongoPetScale?: (scale: number) => Promise<boolean>;
  getBongoPetPosition?: () => Promise<{ x: number; y: number } | null>;
  setBongoPetPosition?: (x: number, y: number) => Promise<boolean>;
  resetBongoPetPosition?: () => Promise<boolean>;
  onBongoOpenWardrobe?: (listener: () => void) => () => void;
  onBongoOpenMainMenu?: (listener: () => void) => () => void;
  onBongoGlobalInput?: (listener: (payload: { kind: 'mouse' | 'key' }) => void) => () => void;
  onBongoSettingsUpdated?: (listener: (patch: Record<string, unknown>) => void) => () => void;
}

declare global {
  interface Window {
    strikevectorDesktop?: StrikevectorDesktopBridge;
  }
}

export const DISPLAY_SETTINGS_KEY = 'strikevector_display_settings_v1';

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  resolution: 'desktop',
  borderless: true,
};

export const DISPLAY_RESOLUTION_OPTIONS: DisplayResolutionOption[] = [
  {
    id: 'desktop',
    label: 'Native (Desktop)',
    shortLabel: 'Native',
    width: 0,
    height: 0,
    description: 'Matches your primary monitor resolution automatically',
  },
  {
    id: '480p',
    label: '480p (854 × 480)',
    shortLabel: '480p',
    width: 854,
    height: 480,
    description: 'Compact retro SD window',
  },
  {
    id: '720p',
    label: '720p (1280 × 720)',
    shortLabel: '720p',
    width: 1280,
    height: 720,
    description: 'Crisp HD arcade window',
  },
  {
    id: '1080p',
    label: '1080p (1920 × 1080)',
    shortLabel: '1080p',
    width: 1920,
    height: 1080,
    description: 'Standard Full HD display resolution',
  },
  {
    id: '1440p',
    label: '1440p (2560 × 1440)',
    shortLabel: '1440p',
    width: 2560,
    height: 1440,
    description: 'Sharp QHD high-resolution display',
  },
  {
    id: '2560p',
    label: '2560p (4552 × 2560)',
    shortLabel: '2560p',
    width: 4552,
    height: 2560,
    description: 'Ultra-high 2560p vertical resolution',
  },
];

const VALID_IDS = new Set<DisplayResolutionId>(DISPLAY_RESOLUTION_OPTIONS.map((o) => o.id));

export function getResolutionOption(id: DisplayResolutionId): DisplayResolutionOption {
  return (
    DISPLAY_RESOLUTION_OPTIONS.find((opt) => opt.id === id) ?? DISPLAY_RESOLUTION_OPTIONS[0]
  );
}

export function getDesktopBridge(): StrikevectorDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return window.strikevectorDesktop?.isElectron ? window.strikevectorDesktop : null;
}

export function loadDisplaySettings(): DisplaySettings {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_DISPLAY_SETTINGS };
    const raw = localStorage.getItem(DISPLAY_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_DISPLAY_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    const resolution =
      typeof parsed.resolution === 'string' && VALID_IDS.has(parsed.resolution as DisplayResolutionId)
        ? (parsed.resolution as DisplayResolutionId)
        : DEFAULT_DISPLAY_SETTINGS.resolution;
    const borderless =
      typeof parsed.borderless === 'boolean'
        ? parsed.borderless
        : DEFAULT_DISPLAY_SETTINGS.borderless;
    return { resolution, borderless };
  } catch {
    return { ...DEFAULT_DISPLAY_SETTINGS };
  }
}

export function saveDisplaySettings(next: DisplaySettings): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function applyDisplaySettings(next: DisplaySettings): Promise<DisplaySettings> {
  saveDisplaySettings(next);
  const bridge = getDesktopBridge();
  if (bridge?.applyDisplaySettings) {
    try {
      const applied = await bridge.applyDisplaySettings(next);
      const clean: DisplaySettings = {
        resolution: VALID_IDS.has(applied.resolution) ? applied.resolution : next.resolution,
        borderless: typeof applied.borderless === 'boolean' ? applied.borderless : next.borderless,
      };
      saveDisplaySettings(clean);
      return clean;
    } catch {
      return next;
    }
  }
  return next;
}

export async function toggleBrowserFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return false;
    }
    await document.documentElement.requestFullscreen();
    return true;
  } catch {
    return Boolean(document.fullscreenElement);
  }
}

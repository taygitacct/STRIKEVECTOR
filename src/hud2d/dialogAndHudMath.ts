/**
 * HD-2D Overhaul — Phase 5 Crisp Pixel UI, Dialog Typewriter, Focus Graph & Accessibility Math
 * (`src/hud2d/dialogAndHudMath.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `pixi.js`,
 * `three`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/09-crisp-pixel-ui-dialog-and-accessibility.md`.
 */

export type TextSpeedId = 'slow' | 'normal' | 'fast' | 'instant';
export type InputDeviceKind = 'keyboard' | 'gamepad' | 'pointer';
export type FocusDirection = 'up' | 'down' | 'left' | 'right';
export type RarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type StatusEffectId = 'PSN' | 'BRN' | 'SHD';

export const TEXT_SPEED_CPS: Readonly<Record<TextSpeedId, number>> = {
  slow: 30,
  normal: 55,
  fast: 110,
  instant: 1_000_000,
};

/**
 * Compute integer virtual pixel scale (`1..4`) from viewport CSS height so
 * crisp pixel HUD borders and glyphs never blur across `720p`, `1080p`, `1440p`, or mobile.
 */
export function computeVirtualUiScale(viewportHeight: number): number {
  const h = Number.isFinite(viewportHeight) ? viewportHeight : 720;
  if (h < 540) return 1;
  if (h < 900) return 2;
  if (h < 1350) return 3;
  return 4;
}

export interface RichCharSpan {
  readonly ch: string;
  readonly color?: string;
  readonly shake?: boolean;
}

/**
 * Parse inline dialog tokens (`{color:#hex}...{/color}`, `{shake}...{/shake}`)
 * into plain text plus per-character style spans.
 */
export function parseRichTokens(input: string): {
  plainText: string;
  spans: RichCharSpan[];
} {
  const spans: RichCharSpan[] = [];
  const colorStack: string[] = [];
  let shakeDepth = 0;
  let plainText = '';

  const tokenRe = /\{(\/?)(color(?::(#[0-9a-fA-F]{3,8}))?|shake)\}/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  const pushText = (chunk: string) => {
    const activeColor = colorStack.length > 0 ? colorStack[colorStack.length - 1] : undefined;
    const isShake = shakeDepth > 0;
    for (let i = 0; i < chunk.length; i += 1) {
      const ch = chunk[i]!;
      plainText += ch;
      spans.push({
        ch,
        color: activeColor,
        shake: isShake ? true : undefined,
      });
    }
  };

  while ((match = tokenRe.exec(input)) !== null) {
    if (match.index > cursor) {
      pushText(input.slice(cursor, match.index));
    }
    const isClosing = match[1] === '/';
    const tag = match[2] ?? '';
    const hex = match[3];
    if (tag.startsWith('color')) {
      if (isClosing) {
        if (colorStack.length > 0) colorStack.pop();
      } else if (hex) {
        colorStack.push(hex);
      }
    } else if (tag === 'shake') {
      shakeDepth = isClosing ? Math.max(0, shakeDepth - 1) : shakeDepth + 1;
    }
    cursor = tokenRe.lastIndex;
  }
  if (cursor < input.length) {
    pushText(input.slice(cursor));
  }

  return { plainText, spans };
}

/**
 * Word-wrap-first layout helper so lines NEVER jump or reflow mid-reveal during typewriter playback.
 */
export function wrapTextToWidth(plainText: string, maxChars: number): string[] {
  const limit = Math.max(1, Math.floor(maxChars));
  const paragraphs = plainText.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter((w) => w.length > 0);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      if (current.length === 0) {
        if (word.length <= limit) {
          current = word;
        } else {
          // Hard-split single words longer than the line budget
          let idx = 0;
          while (idx < word.length) {
            lines.push(word.slice(idx, idx + limit));
            idx += limit;
          }
          current = '';
        }
      } else if (current.length + 1 + word.length <= limit) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        if (word.length <= limit) {
          current = word;
        } else {
          let idx = 0;
          while (idx < word.length) {
            lines.push(word.slice(idx, idx + limit));
            idx += limit;
          }
          current = '';
        }
      }
    }
    if (current.length > 0) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export interface TypewriterState {
  readonly wrappedLines: readonly string[];
  readonly visibleChars: number;
  readonly totalChars: number;
  readonly isComplete: boolean;
  readonly pageIndex: number;
  readonly totalPages: number;
}

/**
 * Pre-wrapped typewriter controller with punctuation pauses and confirm-to-reveal-then-advance flow.
 */
export class TypewriterController {
  private pages: string[][] = [['']];
  private pageIndex = 0;
  private fullText = '';
  private visibleChars = 0;
  private accumMs = 0;
  private pauseMs = 0;
  private speed: TextSpeedId;
  private advanced = false;

  constructor(speed: TextSpeedId = 'normal') {
    this.speed = speed;
  }

  public setSpeed(speed: TextSpeedId): void {
    this.speed = speed;
  }

  public load(rawText: string, maxCharsPerLine = 38, maxLinesPerPage = 3): void {
    const parsed = parseRichTokens(rawText);
    const allLines = wrapTextToWidth(parsed.plainText, maxCharsPerLine);
    const perPage = Math.max(1, Math.floor(maxLinesPerPage));
    this.pages = [];
    for (let i = 0; i < allLines.length; i += perPage) {
      this.pages.push(allLines.slice(i, i + perPage));
    }
    if (this.pages.length === 0) this.pages.push(['']);
    this.pageIndex = 0;
    this.advanced = false;
    this.activateCurrentPage();
  }

  private activateCurrentPage(): void {
    const lines = this.pages[this.pageIndex] ?? [''];
    this.fullText = lines.join('\n');
    this.accumMs = 0;
    this.pauseMs = 0;
    this.visibleChars = this.speed === 'instant' ? this.fullText.length : 0;
  }

  public step(dtMs: number): TypewriterState {
    if (this.visibleChars >= this.fullText.length) {
      return this.getState();
    }
    if (this.speed === 'instant') {
      this.visibleChars = this.fullText.length;
      return this.getState();
    }

    const msPerChar = 1000 / TEXT_SPEED_CPS[this.speed];
    let remaining = Math.max(0, Number.isFinite(dtMs) ? dtMs : 0);

    while (remaining > 0 && this.visibleChars < this.fullText.length) {
      if (this.pauseMs > 0) {
        const consumed = Math.min(remaining, this.pauseMs);
        this.pauseMs -= consumed;
        remaining -= consumed;
        continue;
      }
      const need = Math.max(0, msPerChar - this.accumMs);
      if (remaining < need) {
        this.accumMs += remaining;
        remaining = 0;
        break;
      }
      remaining -= need;
      this.accumMs = 0;
      this.visibleChars += 1;
      this.pauseMs = this.computePunctuationPauseMs(this.visibleChars - 1);
    }

    return this.getState();
  }

  private computePunctuationPauseMs(charIdx: number): number {
    const ch = this.fullText[charIdx];
    if (!ch) return 0;
    if (ch === ',' || ch === ';') return 90;
    if (ch === '.') {
      // Detect ellipsis "..." — pause 260ms at the end of the run
      const isEllipsisEnd =
        charIdx >= 2 &&
        this.fullText[charIdx - 1] === '.' &&
        this.fullText[charIdx - 2] === '.' &&
        this.fullText[charIdx + 1] !== '.';
      if (isEllipsisEnd) return 260;
      const insideEllipsis =
        this.fullText[charIdx + 1] === '.' ||
        (charIdx > 0 && this.fullText[charIdx - 1] === '.');
      return insideEllipsis ? 0 : 180;
    }
    if (ch === '!' || ch === '?') return 180;
    return 0;
  }

  /**
   * Confirm button flow: finishes revealing the current page if mid-typing,
   * otherwise advances to the next page (returning `'page'` or `'done'`).
   */
  public confirm(): 'revealed' | 'page' | 'done' {
    if (this.visibleChars < this.fullText.length) {
      this.visibleChars = this.fullText.length;
      this.pauseMs = 0;
      return 'revealed';
    }
    if (this.pageIndex + 1 < this.pages.length) {
      this.pageIndex += 1;
      this.activateCurrentPage();
      return 'page';
    }
    this.advanced = true;
    return 'done';
  }

  public isFinished(): boolean {
    return this.advanced;
  }

  /** Visible line strings matching the exact pre-wrapped geometry. */
  public getVisibleLines(): string[] {
    const lines = this.pages[this.pageIndex] ?? [''];
    let budget = this.visibleChars;
    const out: string[] = [];
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i]!;
      if (budget <= 0) {
        out.push('');
      } else if (budget >= line.length) {
        out.push(line);
        budget -= line.length + 1; // +1 for newline
      } else {
        out.push(line.slice(0, budget));
        budget = 0;
      }
    }
    return out;
  }

  public getState(): TypewriterState {
    return {
      wrappedLines: this.pages[this.pageIndex] ?? [''],
      visibleChars: this.visibleChars,
      totalChars: this.fullText.length,
      isComplete: this.visibleChars >= this.fullText.length,
      pageIndex: this.pageIndex,
      totalPages: this.pages.length,
    };
  }
}

export interface FocusNode {
  readonly id: string;
  readonly up?: string;
  readonly down?: string;
  readonly left?: string;
  readonly right?: string;
}

export interface FocusInputConfig {
  deadzone: number;
  initialRepeatDelayMs: number;
  repeatIntervalMs: number;
  modalConfirmLockMs: number;
}

export const DEFAULT_FOCUS_INPUT_CONFIG: Readonly<FocusInputConfig> = {
  deadzone: 0.25,
  initialRepeatDelayMs: 320,
  repeatIntervalMs: 85,
  modalConfirmLockMs: 180,
};

/**
 * Explicit spatial focus-graph controller with analog deadzone (`0.25`),
 * repeat cadence (`320 ms` hold / `85 ms` repeat), modal confirm lock (`180 ms`),
 * and live input-device glyph tracking.
 */
export class FocusGraphController {
  public readonly config: FocusInputConfig;
  private nodes = new Map<string, FocusNode>();
  private activeId: string | null = null;
  private lastDevice: InputDeviceKind = 'keyboard';
  private heldDir: FocusDirection | null = null;
  private holdElapsedMs = 0;
  private nextRepeatMs = 0;
  private modalLockRemainingMs = 0;

  constructor(config: Partial<FocusInputConfig> = {}) {
    this.config = { ...DEFAULT_FOCUS_INPUT_CONFIG, ...config };
  }

  public setGraph(nodes: readonly FocusNode[], initialFocusId?: string): void {
    this.nodes.clear();
    for (const node of nodes) {
      this.nodes.set(node.id, node);
    }
    if (initialFocusId && this.nodes.has(initialFocusId)) {
      this.activeId = initialFocusId;
    } else {
      this.activeId = nodes[0]?.id ?? null;
    }
    this.heldDir = null;
    this.holdElapsedMs = 0;
  }

  /** Lock modal confirm button for `150–220 ms` (default `180 ms`) on open to prevent accidental skips. */
  public openModal(lockMs = this.config.modalConfirmLockMs): void {
    this.modalLockRemainingMs = Math.max(0, lockMs);
  }

  public getActiveId(): string | null {
    return this.activeId;
  }

  public getInputDevice(): InputDeviceKind {
    return this.lastDevice;
  }

  public setPointerFocus(id: string): boolean {
    if (!this.nodes.has(id)) return false;
    this.lastDevice = 'pointer';
    this.activeId = id;
    return true;
  }

  public move(dir: FocusDirection, device: InputDeviceKind = 'keyboard'): string | null {
    this.lastDevice = device;
    if (!this.activeId) return null;
    const node = this.nodes.get(this.activeId);
    const nextId = node?.[dir];
    if (nextId && this.nodes.has(nextId)) {
      this.activeId = nextId;
    }
    return this.activeId;
  }

  /**
   * Poll directional analog/D-pad vector with deadzone + hold repeat cadence.
   * Returns the newly focused node ID whenever a step fires.
   */
  public stepAnalog(
    axisX: number,
    axisY: number,
    dtMs: number,
    device: InputDeviceKind = 'gamepad',
  ): string | null {
    const safeDt = Math.max(0, Number.isFinite(dtMs) ? dtMs : 0);
    if (this.modalLockRemainingMs > 0) {
      this.modalLockRemainingMs = Math.max(0, this.modalLockRemainingMs - safeDt);
    }

    const absX = Math.abs(axisX);
    const absY = Math.abs(axisY);
    const dz = this.config.deadzone;
    let dir: FocusDirection | null = null;
    if (absX >= dz || absY >= dz) {
      if (absX >= absY) {
        dir = axisX > 0 ? 'right' : 'left';
      } else {
        dir = axisY > 0 ? 'down' : 'up';
      }
    }

    if (dir === null) {
      this.heldDir = null;
      this.holdElapsedMs = 0;
      this.nextRepeatMs = 0;
      return null;
    }

    if (dir !== this.heldDir) {
      this.heldDir = dir;
      this.holdElapsedMs = 0;
      this.nextRepeatMs = this.config.initialRepeatDelayMs;
      return this.move(dir, device);
    }

    this.holdElapsedMs += safeDt;
    if (this.holdElapsedMs >= this.nextRepeatMs) {
      this.nextRepeatMs += this.config.repeatIntervalMs;
      return this.move(dir, device);
    }
    return null;
  }

  /** Tick modal confirm lockout timer when not calling `stepAnalog`. */
  public tickModalLock(dtMs: number): void {
    if (this.modalLockRemainingMs > 0) {
      this.modalLockRemainingMs = Math.max(0, this.modalLockRemainingMs - Math.max(0, dtMs));
    }
  }

  public canConfirm(): boolean {
    return this.modalLockRemainingMs <= 0;
  }
}

export interface AccessibilityBadge {
  readonly label: string;
  readonly glyph: string;
  readonly shape: 'circle' | 'diamond' | 'triangle' | 'hexagon' | 'star' | 'pill';
  readonly bgHex: string;
  readonly fgHex: string;
}

/** Colorblind-safe rarity badges pairing color + shape + glyph (WCAG >= 4.5:1 contrast). */
export const RARITY_BADGES: Readonly<Record<RarityId, AccessibilityBadge>> = {
  common: { label: 'Common', glyph: '●', shape: 'circle', bgHex: '#334155', fgHex: '#f8fafc' },
  uncommon: { label: 'Uncommon', glyph: '◆', shape: 'diamond', bgHex: '#14532d', fgHex: '#f0fdf4' },
  rare: { label: 'Rare', glyph: '▲', shape: 'triangle', bgHex: '#1e3a8a', fgHex: '#eff6ff' },
  epic: { label: 'Epic', glyph: '⬢', shape: 'hexagon', bgHex: '#581c87', fgHex: '#faf5ff' },
  legendary: { label: 'Legendary', glyph: '★', shape: 'star', bgHex: '#78350f', fgHex: '#fef3c7' },
};

/** Colorblind-safe status chips pairing color + 3-letter glyph + shape motif. */
export const STATUS_BADGES: Readonly<Record<StatusEffectId, AccessibilityBadge>> = {
  PSN: { label: 'Poison', glyph: 'PSN', shape: 'circle', bgHex: '#581c87', fgHex: '#f3e8ff' },
  BRN: { label: 'Burn', glyph: 'BRN', shape: 'triangle', bgHex: '#7c2d12', fgHex: '#ffedd5' },
  SHD: { label: 'Shield', glyph: 'SHD', shape: 'hexagon', bgHex: '#1e3a5f', fgHex: '#e0f2fe' },
};

function hexToLinearChannel(c255: number): number {
  const s = c255 / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
    : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.2126 * hexToLinearChannel(r) + 0.7152 * hexToLinearChannel(g) + 0.0722 * hexToLinearChannel(b);
}

/** WCAG 2.1 contrast ratio (`[1..21]`) — body UI labels target `>= 4.5`. */
export function computeContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

import { Filter } from 'pixi.js';
import { RGBSplitFilter, ShockwaveFilter } from 'pixi-filters';

/**
 * Phase 6A Combat Juice Filter Controller (`pixi-filters` v6.x).
 *
 * Drives brief expanding shockwaves and crisp RGB chromatic hit splits on heavy
 * impacts, transformations, and boss phase breaks. Automatically suppressed in
 * South Park Mode and under Reduced Flashing accessibility mode.
 */
export class CombatJuice {
  private readonly shockwave: ShockwaveFilter;
  private readonly rgbSplit: RGBSplitFilter;

  private shockActive = false;
  private shockTime = 0;
  private shockDuration = 0.42;
  private shockWorldX = 680;
  private shockWorldY = 360;

  private rgbTimer = 0;
  private rgbDuration = 0.14;
  private rgbPeak = 0;

  private readonly activeList: Filter[] = [];

  constructor() {
    this.shockwave = new ShockwaveFilter({
      center: { x: 640, y: 360 },
      amplitude: 16,
      wavelength: 110,
      brightness: 1.06,
      radius: 460,
      speed: 820,
      time: 0,
    });
    this.rgbSplit = new RGBSplitFilter({
      red: { x: 0, y: 0 },
      green: { x: 0, y: 0 },
      blue: { x: 0, y: 0 },
    });
  }

  public triggerShockwave(worldX: number, worldY: number, amplitude = 14): void {
    this.shockWorldX = worldX;
    this.shockWorldY = worldY;
    this.shockTime = 0;
    this.shockDuration = 0.4;
    this.shockwave.amplitude = Math.max(6, Math.min(26, amplitude));
    this.shockActive = true;
  }

  public triggerChromaticHit(intensity = 4.5, duration = 0.12): void {
    this.rgbPeak = Math.max(this.rgbPeak, Math.min(8, intensity));
    this.rgbDuration = Math.max(0.06, duration);
    this.rgbTimer = this.rgbDuration;
  }

  public update(dt: number): void {
    if (this.shockActive) {
      this.shockTime += dt;
      if (this.shockTime >= this.shockDuration) {
        this.shockActive = false;
        this.shockTime = 0;
      } else {
        this.shockwave.time = this.shockTime;
      }
    }

    if (this.rgbTimer > 0) {
      this.rgbTimer = Math.max(0, this.rgbTimer - dt);
      const t = this.rgbTimer / Math.max(0.001, this.rgbDuration);
      const offset = this.rgbPeak * t * t;
      this.rgbSplit.red = { x: offset, y: 0 };
      this.rgbSplit.green = { x: 0, y: 0 };
      this.rgbSplit.blue = { x: -offset, y: 0 };
      if (this.rgbTimer <= 0) {
        this.rgbPeak = 0;
      }
    }
  }

  /**
   * Append active juice filters directly to `baseFilters` with zero per-frame allocation.
   * Strictly no-ops in South Park Mode or when Reduced Flashing is enabled.
   */
  public collectFilters(
    baseFilter: Filter | null,
    worldToScreen: (wx: number, wy: number) => { x: number; y: number },
    isSouthPark: boolean,
    reducedFlashing: boolean,
  ): Filter[] | null {
    this.activeList.length = 0;
    if (baseFilter) {
      this.activeList.push(baseFilter);
    }

    if (!isSouthPark && !reducedFlashing) {
      if (this.shockActive) {
        const pt = worldToScreen(this.shockWorldX, this.shockWorldY);
        this.shockwave.center = pt;
        this.activeList.push(this.shockwave);
      }
      if (this.rgbTimer > 0) {
        this.activeList.push(this.rgbSplit);
      }
    }

    return this.activeList.length > 0 ? this.activeList : null;
  }

  public destroy(): void {
    this.shockwave.destroy();
    this.rgbSplit.destroy();
  }
}

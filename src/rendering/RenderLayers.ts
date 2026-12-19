import { Container, Graphics, Text } from 'pixi.js';

export type RenderDebugView = 'composite' | 'albedo' | 'normal' | 'emissive' | 'sdf' | 'gi';

/** Neutral tangent-space flat normal RGB(128, 128, 255) -> (0.5, 0.5, 1.0) */
export const NEUTRAL_NORMAL_HEX = 0x8080ff;

/**
 * Three-channel render-layer manager (Albedo / Normal / Emissive+Occluder).
 *
 * Keeps gameplay simulation decoupled from rendering so Phase 2 (maps/parallax),
 * Phase 3 (JFA/SDF), Phase 4 (Radiance Cascades GI), and Phase 5 (Blender atlases)
 * can plug directly into these synchronized containers.
 */
export class RenderLayers {
  /** Primary color/albedo world container (stages, platforms, fighters, pickups). */
  public readonly albedoContainer: Container;

  /** Screen/tangent-space normal container (flat neutral 0x8080ff background). */
  public readonly normalContainer = new Container();
  public readonly normalBackdrop = new Graphics();
  public readonly normalStaticGraphics = new Graphics();
  public readonly normalDynamicGraphics = new Graphics();

  /** Emissive + solid occluder container (RGB=0,A=1 blocks rays; bright RGB emits light). */
  public readonly emissiveOccluderContainer = new Container();
  public readonly emissiveDebugBackdrop = new Graphics();
  public readonly occluderStaticGraphics = new Graphics();
  public readonly occluderDynamicGraphics = new Graphics();
  public readonly emissiveStaticGraphics = new Graphics();
  public readonly emissiveDynamicGraphics = new Graphics();

  /**
   * Dedicated layer mounted above the albedo/GI boundary so damage numbers and
   * self-lit additive post-FX never get darkened by lightComposite.frag.
   */
  public readonly postEffectsContainer = new Container();

  /** Screen-space overlay label shown ONLY when F1/F2/F3 debug buffer view is active. */
  public readonly debugBadge: Text;

  private debugView: RenderDebugView = 'composite';
  private debugKeyLabels: Record<Exclude<RenderDebugView, 'composite'>, string> = {
    albedo: 'F1',
    normal: 'F2',
    emissive: 'F3',
    sdf: 'F4',
    gi: 'F5',
  };
  private backdropW = 0;
  private backdropH = 0;

  constructor(albedoContainer: Container) {
    this.albedoContainer = albedoContainer;

    this.normalContainer.label = 'normalContainer';
    this.normalContainer.visible = false;
    this.normalContainer.addChild(
      this.normalBackdrop,
      this.normalStaticGraphics,
      this.normalDynamicGraphics,
    );

    this.emissiveOccluderContainer.label = 'emissiveOccluderContainer';
    this.emissiveOccluderContainer.visible = false;
    this.emissiveDebugBackdrop.visible = false;
    this.emissiveOccluderContainer.addChild(
      this.emissiveDebugBackdrop,
      this.occluderStaticGraphics,
      this.occluderDynamicGraphics,
      this.emissiveStaticGraphics,
      this.emissiveDynamicGraphics,
    );

    this.postEffectsContainer.label = 'postEffectsContainer';

    this.debugBadge = new Text({
      text: '',
      style: {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 13,
        fontWeight: '700',
        fill: 0xf8fafc,
        stroke: { color: 0x05070c, width: 4 },
      },
    });
    this.debugBadge.anchor.set(0.5, 1);
    this.debugBadge.position.set(640, 680);
    this.debugBadge.visible = false;
  }

  /** Keep the F1/F2/F3 badge anchored cleanly at bottom-center above any viewport edge. */
  public layoutDebugBadge(viewportWidth: number, viewportHeight: number): void {
    this.debugBadge.position.set(viewportWidth * 0.5, Math.max(28, viewportHeight - 18));
  }

  /** Update the key names shown inside the bottom-center debug overlay badge. */
  public setDebugKeyLabels(labels: Record<Exclude<RenderDebugView, 'composite'>, string>): void {
    this.debugKeyLabels = { ...labels };
    if (this.debugView !== 'composite') {
      this.refreshVisibility();
    }
  }

  public getDebugView(): RenderDebugView {
    return this.debugView;
  }

  /**
   * Toggle F1 (Albedo), F2 (Normal), or F3 (Emissive+Occluder).
   * Pressing the currently active debug hotkey returns to 'composite'.
   */
  public toggleDebugView(view: Exclude<RenderDebugView, 'composite'>): RenderDebugView {
    this.debugView = this.debugView === view ? 'composite' : view;
    this.refreshVisibility();
    return this.debugView;
  }

  public setDebugView(view: RenderDebugView): void {
    this.debugView = view;
    this.refreshVisibility();
  }

  public clearStaticBuffers(): void {
    this.normalStaticGraphics.clear();
    this.occluderStaticGraphics.clear();
    this.emissiveStaticGraphics.clear();
  }

  public clearDynamicBuffers(): void {
    this.normalDynamicGraphics.clear();
    this.occluderDynamicGraphics.clear();
    this.emissiveDynamicGraphics.clear();
  }

  /** Keep normal & emissive/occluder transforms pixel-locked to worldContainer camera/shake/zoom. */
  public syncTransformFrom(source: Container): void {
    const { x, y } = source.position;
    const { x: sx, y: sy } = source.scale;
    const { x: px, y: py } = source.pivot;
    const rot = source.rotation;

    this.normalContainer.position.set(x, y);
    this.normalContainer.scale.set(sx, sy);
    this.normalContainer.pivot.set(px, py);
    this.normalContainer.rotation = rot;

    this.emissiveOccluderContainer.position.set(x, y);
    this.emissiveOccluderContainer.scale.set(sx, sy);
    this.emissiveOccluderContainer.pivot.set(px, py);
    this.emissiveOccluderContainer.rotation = rot;

    this.postEffectsContainer.position.set(x, y);
    this.postEffectsContainer.scale.set(sx, sy);
    this.postEffectsContainer.pivot.set(px, py);
    this.postEffectsContainer.rotation = rot;
  }

  /** Redraw neutral normal fill & emissive debug checkerboard backdrop on resize/init. */
  public ensureDebugBackdrops(arenaWidth: number, arenaHeight: number): void {
    const padX = 1400;
    const padY = 800;
    const totalW = arenaWidth + padX * 2;
    const totalH = arenaHeight + padY * 2;
    if (totalW === this.backdropW && totalH === this.backdropH) return;
    this.backdropW = totalW;
    this.backdropH = totalH;

    this.normalBackdrop.clear();
    this.normalBackdrop.rect(-padX, -padY, totalW, totalH).fill({ color: NEUTRAL_NORMAL_HEX });

    // Subtle dark-slate checker grid so pure black solid occluders (RGB=0) stay readable in F3 view
    this.emissiveDebugBackdrop.clear();
    this.emissiveDebugBackdrop.rect(-padX, -padY, totalW, totalH).fill({ color: 0x161c28 });
    const tile = 48;
    for (let y = -padY; y < arenaHeight + padY; y += tile) {
      for (let x = -padX; x < arenaWidth + padX; x += tile) {
        if (((Math.floor(x / tile) + Math.floor(y / tile)) & 1) === 0) {
          this.emissiveDebugBackdrop.rect(x, y, tile, tile).fill({ color: 0x1e2636 });
        }
      }
    }
  }

  /**
   * Synchronize layer visibility based on active debug view.
   * Returns flags letting the engine hide non-albedo overlays (MMTM, additive FX, rain) cleanly.
   */
  public applyToScene(
    backdropContainer: Container,
    mmtmSprite: Container,
    foregroundRain: Container,
    additiveLayers: Container[],
    sdfDebugSprite?: Container | null,
    giDebugSprite?: Container | null,
  ): void {
    const view = this.debugView;
    const isComposite = view === 'composite';
    const isAlbedo = view === 'albedo';
    const isNormal = view === 'normal';
    const isEmissive = view === 'emissive';
    const isSdf = view === 'sdf';
    const isGi = view === 'gi';

    this.albedoContainer.visible = isComposite || isAlbedo;
    backdropContainer.visible = isComposite || isAlbedo;
    mmtmSprite.visible = isComposite ? mmtmSprite.visible : false;
    foregroundRain.visible = isComposite;
    this.postEffectsContainer.visible = isComposite;

    for (const layer of additiveLayers) {
      layer.visible = isComposite;
    }

    this.normalContainer.visible = isNormal;
    this.emissiveOccluderContainer.visible = isEmissive;
    this.emissiveDebugBackdrop.visible = isEmissive;
    if (sdfDebugSprite) {
      sdfDebugSprite.visible = isSdf;
    }
    if (giDebugSprite) {
      giDebugSprite.visible = isGi;
    }

    this.refreshVisibility();
  }

  private refreshVisibility(): void {
    const view = this.debugView;
    if (view === 'composite') {
      this.debugBadge.visible = false;
      this.debugBadge.text = '';
      return;
    }
    this.debugBadge.visible = true;
    if (view === 'albedo') {
      const k = this.debugKeyLabels.albedo;
      this.debugBadge.text = `[${k}] ALBEDO BUFFER  —  press ${k} to return`;
      this.debugBadge.style.fill = 0xf8fafc;
    } else if (view === 'normal') {
      const k = this.debugKeyLabels.normal;
      this.debugBadge.text = `[${k}] NORMAL BUFFER  —  press ${k} to return`;
      this.debugBadge.style.fill = 0xc4b5fd;
    } else if (view === 'emissive') {
      const k = this.debugKeyLabels.emissive;
      this.debugBadge.text = `[${k}] EMISSIVE / OCCLUDER BUFFER  —  press ${k} to return`;
      this.debugBadge.style.fill = 0x67e8f9;
    } else if (view === 'sdf') {
      const k = this.debugKeyLabels.sdf;
      this.debugBadge.text = `[${k}] EUCLIDEAN SDF (HALF-RES JFA)  —  press ${k} to return`;
      this.debugBadge.style.fill = 0x7dd3fc;
    } else {
      const k = this.debugKeyLabels.gi;
      this.debugBadge.text = `[${k}] RADIANCE CASCADES GI IRRADIANCE  —  press ${k} to return`;
      this.debugBadge.style.fill = 0xfde047;
    }
  }

  public destroy(): void {
    this.normalContainer.destroy({ children: true });
    this.emissiveOccluderContainer.destroy({ children: true });
    this.postEffectsContainer.destroy({ children: true });
    this.debugBadge.destroy();
  }
}

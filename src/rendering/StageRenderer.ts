import { Container, Graphics } from 'pixi.js';
import type {
  StageArchitectureKind,
  StageConfig,
  StageLightAnchor,
} from '../game/types';
import {
  NORMAL_BOT_RIGHT,
  NORMAL_FLAT,
  NORMAL_TOP_LEFT,
  mixHex,
  shadeHex,
} from './vector25d';

export interface StageRenderTargets {
  platformGraphics: Graphics;
  normalStaticGraphics: Graphics;
  occluderStaticGraphics: Graphics;
  emissiveStaticGraphics: Graphics;
}

/** Resolve deterministic biome architecture kind for any core, Souls, South Park, or Themed stage. */
export function resolveStageArchitecture(stage: StageConfig): StageArchitectureKind {
  if (stage.architecture) return stage.architecture;
  if (stage.isSouthPark) return 'south_park';
  if (stage.isDarkSouls) return 'souls';
  if (stage.themedUniverseId === 'cyberpunk') return 'cyberpunk';
  if (stage.themedUniverseId === 'matrix') return 'matrix';
  if (stage.themedUniverseId === 'dragon_ball') return 'dragon_ball';
  if (
    stage.themedUniverseId === 'hollow_knight' ||
    stage.themedUniverseId === 'hades' ||
    stage.themedUniverseId === 'doom' ||
    stage.themedUniverseId === 'hazbin_hotel'
  ) {
    return 'souls';
  }
  if (stage.themedUniverseId) return 'arena';

  const idx = Math.abs(stage.themeIndex) % 5;
  switch (idx) {
    case 0:
      return 'dojo';
    case 1:
      return 'foundry';
    case 2:
      return 'spire';
    case 3:
      return 'citadel';
    default:
      return 'sanctum';
  }
}

/** Generate biome-appropriate dynamic lighting anchors (strictly empty in South Park mode). */
export function buildStageLightAnchors(stage: StageConfig): StageLightAnchor[] {
  if (stage.lightAnchors) return stage.lightAnchors;
  if (stage.isSouthPark) return [];

  const arch = resolveStageArchitecture(stage);
  const pal = stage.palette;
  const floorY = stage.floorY;
  const pillarXs = [150, 440, 920, 1210];
  const anchors: StageLightAnchor[] = [];

  if (arch === 'souls') {
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 126,
        color: i % 2 === 0 ? 0xf97316 : 0xfbbf24,
        radius: 44,
        intensity: 0.72,
        kind: 'brazier',
        phase: i * 1.4,
      });
    }
    if (stage.isBonfireFloor) {
      anchors.push({
        x: stage.arenaWidth * 0.5,
        y: floorY - 26,
        color: 0xfb923c,
        radius: 82,
        intensity: 0.92,
        kind: 'brazier',
        phase: 0.2,
      });
    }
  } else if (arch === 'cyberpunk') {
    const signCols = [pal.accent, 0x22d3ee, 0xf43f5e, pal.platformStroke];
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 190 - (i % 2) * 36,
        color: signCols[i % signCols.length],
        radius: 58,
        intensity: 0.85,
        kind: 'neon_sign',
        phase: i * 0.9,
      });
    }
  } else if (arch === 'foundry') {
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 18,
        color: 0xff6b00,
        radius: 50,
        intensity: 0.72,
        kind: 'ember_vent',
        phase: i * 1.7,
      });
    }
  } else if (arch === 'spire') {
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 220,
        color: pal.accent,
        radius: 54,
        intensity: 0.78,
        kind: 'coil',
        phase: i * 1.2,
      });
    }
  } else if (arch === 'dojo' || arch === 'citadel' || arch === 'sanctum') {
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 156,
        color: arch === 'dojo' ? mixHex(pal.accent, 0xfbbf24, 0.35) : pal.accent,
        radius: 42,
        intensity: 0.65,
        kind: 'lantern',
        phase: i * 1.1,
      });
    }
  } else if (arch === 'dragon_ball') {
    anchors.push({
      x: stage.arenaWidth * 0.5,
      y: 120,
      color: mixHex(pal.accent, 0xfef08a, 0.4),
      radius: 110,
      intensity: 0.55,
      kind: 'sky_flare',
      phase: 0,
    });
  } else if (arch === 'matrix') {
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 170,
        color: 0x22c55e,
        radius: 46,
        intensity: 0.62,
        kind: 'neon_sign',
        phase: i * 1.3,
      });
    }
  } else {
    for (let i = 0; i < pillarXs.length; i++) {
      anchors.push({
        x: pillarXs[i],
        y: floorY - 148,
        color: pal.accent,
        radius: 44,
        intensity: 0.6,
        kind: 'lantern',
        phase: i * 1.0,
      });
    }
  }

  return anchors;
}

/**
 * Phase 2 Multi-Plane Parallax & 2.5D Architectural Stage Renderer.
 *
 * Renders three depth-separated parallax planes (far / mid / near) plus upgraded
 * architectural platform slabs, fluted pillars, and biome-specific lighting anchors
 * synchronized across Albedo, Normal, and Emissive/Occluder channels.
 */
export class StageRenderer {
  public readonly farPlane = new Container();
  public readonly midPlane = new Container();
  public readonly nearPlane = new Container();

  private readonly farGraphics = new Graphics();
  private readonly midGraphics = new Graphics();
  private readonly nearGraphics = new Graphics();

  private activeAnchors: StageLightAnchor[] = [];
  private activeArch: StageArchitectureKind = 'dojo';

  constructor() {
    this.farPlane.label = 'parallaxFarPlane';
    this.midPlane.label = 'parallaxMidPlane';
    this.nearPlane.label = 'parallaxNearPlane';

    this.farPlane.addChild(this.farGraphics);
    this.midPlane.addChild(this.midGraphics);
    this.nearPlane.addChild(this.nearGraphics);
  }

  public getActiveAnchors(): readonly StageLightAnchor[] {
    return this.activeAnchors;
  }

  /** Apply gentle depth-stratified parallax shift reacting to camera pan/shake. */
  public updateParallax(camOffsetX: number, camOffsetY: number): void {
    // Shift opposite camera pan in small tasteful ratios so arenas feel deep without vertigo
    this.farPlane.position.set(-camOffsetX * 0.86, -camOffsetY * 0.82);
    this.midPlane.position.set(-camOffsetX * 0.56, -camOffsetY * 0.52);
    this.nearPlane.position.set(-camOffsetX * 0.24, -camOffsetY * 0.22);
  }

  /** Rebuild parallax depth planes, architectural slabs, pillars, and static three-channel maps. */
  public rebuildStage(
    stage: StageConfig,
    targets: StageRenderTargets,
    reducedFlashing: boolean,
  ): void {
    const pal = stage.palette;
    const arch = resolveStageArchitecture(stage);
    this.activeArch = arch;
    this.activeAnchors = buildStageLightAnchors(stage);

    const w = stage.arenaWidth;
    const h = stage.arenaHeight;
    const floorY = stage.floorY;
    const isSp = arch === 'south_park' || Boolean(stage.isSouthPark);
    const accentScale = reducedFlashing ? 0.45 : 1;

    this.farGraphics.clear();
    this.midGraphics.clear();
    this.nearGraphics.clear();

    // -------------------------------------------------------------------------
    // 1. FAR PLANE: Multi-stop horizon sky bands + celestial orb + distant ridges
    // -------------------------------------------------------------------------
    const far = this.farGraphics;
    const skySteps = 5;
    for (let i = 0; i < skySteps; i++) {
      const t = i / (skySteps - 1);
      const bandColor = mixHex(pal.bgTop, pal.bgBottom, t);
      const y0 = -340 + i * ((floorY + 380) / skySteps);
      const bandH = (floorY + 380) / skySteps + 4;
      far.rect(-420, y0, w + 840, bandH).fill({ color: bandColor, alpha: 1 });
    }

    if (!isSp) {
      // Soft atmospheric horizon glow band
      far.rect(-420, floorY - 210, w + 840, 210).fill({
        color: mixHex(pal.bgBottom, pal.accent, 0.14),
        alpha: reducedFlashing ? 0.18 : 0.34,
      });

      // Celestial disc / sun / storm eclipse / moon
      const orbX = arch === 'citadel' ? w * 0.5 : arch === 'spire' ? w * 0.78 : w * 0.24;
      const orbY = arch === 'dragon_ball' ? 140 : 170;
      const orbR = arch === 'dragon_ball' ? 96 : arch === 'souls' ? 78 : 66;
      far.circle(orbX, orbY, orbR * 1.65).fill({
        color: pal.accent,
        alpha: (reducedFlashing ? 0.04 : 0.08),
      });
      far.circle(orbX, orbY, orbR).fill({
        color: mixHex(pal.bgBottom, pal.accent, arch === 'souls' ? 0.48 : 0.28),
        alpha: reducedFlashing ? 0.32 : 0.55,
      });
      far.beginPath().arc(orbX, orbY, orbR, -Math.PI * 0.85, -Math.PI * 0.15);
      far.stroke({
        width: 2.5,
        color: mixHex(pal.accent, 0xffffff, 0.45),
        alpha: reducedFlashing ? 0.2 : 0.42,
        cap: 'round',
      });
    }

    // Distant biome silhouette skyline / mountains
    const farSilColor = shadeHex(pal.pillarColor, isSp ? 1.0 : 0.76);
    if (isSp) {
      // Crisp layered construction-paper background ridge
      far.poly([
        -260, floorY, -80, 310, 180, floorY, 390, 260, 680, floorY,
        920, 290, 1180, floorY, 1380, 270, w + 320, floorY,
      ]).fill({ color: 0x334155, alpha: 0.5 });
    } else if (arch === 'cyberpunk') {
      const towers = [
        [40, 280, 90], [160, 190, 74], [270, 240, 110], [430, 150, 95],
        [580, 210, 120], [740, 170, 88], [890, 230, 108], [1040, 160, 92],
        [1180, 220, 116], [1310, 260, 80],
      ];
      for (const [tx, ty, tw] of towers) {
        far.rect(tx, ty, tw, floorY - ty).fill({ color: farSilColor, alpha: 0.85 });
        // Distant tiny window bars
        far.rect(tx + tw * 0.22, ty + 18, tw * 0.56, 3).fill({
          color: pal.accent,
          alpha: 0.22 * accentScale,
        });
      }
    } else if (arch === 'souls' || arch === 'citadel') {
      // Distant gothic cathedral spires & arches
      const spires = [110, 310, 560, 810, 1060, 1250];
      for (let i = 0; i < spires.length; i++) {
        const sx = spires[i];
        const peakY = i % 2 === 0 ? 150 : 225;
        far.poly([sx - 56, floorY, sx - 26, peakY + 80, sx, peakY, sx + 26, peakY + 80, sx + 56, floorY])
          .fill({ color: farSilColor, alpha: 0.82 });
      }
    } else {
      // Layered mountain ridges / sanctuary peaks
      far.poly([
        -280, floorY, -100, 360, 120, 440, 340, 290, 580, 420,
        780, 300, 1020, 410, 1240, 280, 1460, 390, w + 320, floorY,
      ]).fill({ color: farSilColor, alpha: 0.78 });
    }

    // -------------------------------------------------------------------------
    // 2. MID PLANE: Colonnade arches, girders, banners, or cut-paper hills
    // -------------------------------------------------------------------------
    const mid = this.midGraphics;
    const midColor = shadeHex(pal.pillarColor, isSp ? 1.0 : 0.92);
    if (isSp) {
      // Matte construction-paper mid hills with subtle offset paper drop-shadow
      mid.ellipse(260, floorY + 8, 380, 118).fill({ color: 0x0f172a, alpha: 0.2 });
      mid.ellipse(254, floorY + 2, 380, 118).fill({ color: 0x1e293b, alpha: 0.36 });
      mid.ellipse(1080, floorY + 10, 410, 126).fill({ color: 0x0f172a, alpha: 0.2 });
      mid.ellipse(1074, floorY + 4, 410, 126).fill({ color: 0x1e293b, alpha: 0.36 });
    } else {
      // Mid-depth arched colonnade / bridge girders
      const span = 220;
      for (let x = -60; x < w + 120; x += span) {
        mid.rect(x, 120, 18, floorY - 120).fill({ color: midColor, alpha: 0.48 });
        mid.rect(x, 120, span + 18, 16).fill({ color: midColor, alpha: 0.42 });
        if (arch === 'souls' || arch === 'citadel' || arch === 'sanctum') {
          mid.beginPath().arc(x + span * 0.5 + 9, 238, span * 0.42, Math.PI, 0);
          mid.stroke({ width: 10, color: midColor, alpha: 0.44 });
        } else if (arch === 'foundry' || arch === 'cyberpunk') {
          // Cross truss braces
          mid.moveTo(x + 18, 136).lineTo(x + span, 220);
          mid.moveTo(x + span, 136).lineTo(x + 18, 220);
          mid.stroke({ width: 2.5, color: pal.gridColor, alpha: 0.32 });
        }
      }

      // Hanging cloth banners on Dojo / Citadel / Souls / Arena biomes
      if (arch === 'dojo' || arch === 'citadel' || arch === 'souls' || arch === 'arena') {
        const bannerXs = [295, 680, 1065];
        for (const bx of bannerXs) {
          mid.rect(bx - 16, 136, 32, 92).fill({ color: shadeHex(pal.accent, 0.34), alpha: 0.6 });
          mid.poly([bx - 16, 228, bx, 250, bx + 16, 228]).fill({ color: shadeHex(pal.accent, 0.34), alpha: 0.6 });
          mid.moveTo(bx - 16, 136).lineTo(bx + 16, 136).stroke({ width: 3, color: pal.platformStroke, alpha: 0.5 });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 3. NEAR PLANE: Fluted architectural framing pillars + biome fixture props
    // -------------------------------------------------------------------------
    const near = this.nearGraphics;
    const pillarXs = [150, 440, 920, 1210];
    if (!isSp) {
      for (const px of pillarXs) {
        const pw = arch === 'souls' ? 58 : 48;
        const pTop = arch === 'souls' ? 16 : 36;
        const pH = floorY - pTop;

        // Pillar shaft shadowed base + key-lit left edge + vertical flute seams
        near.rect(px - pw * 0.5, pTop, pw, pH).fill({ color: shadeHex(pal.pillarColor, 0.78), alpha: 0.86 });
        near.rect(px - pw * 0.5, pTop, pw * 0.34, pH).fill({ color: mixHex(pal.pillarColor, pal.platformStroke, 0.14), alpha: 0.65 });
        near.rect(px - 6, pTop + 12, 3, pH - 24).fill({ color: shadeHex(pal.pillarColor, 0.45), alpha: 0.6 });
        near.rect(px + 6, pTop + 12, 3, pH - 24).fill({ color: shadeHex(pal.pillarColor, 0.45), alpha: 0.6 });

        // Pillar capital & plinth base
        near.roundRect(px - pw * 0.66, pTop - 8, pw * 1.32, 18, 3)
          .fill({ color: pal.platformFill, alpha: 0.92 })
          .stroke({ width: 1.5, color: pal.gridColor, alpha: 0.8 });
        near.roundRect(px - pw * 0.68, floorY - 18, pw * 1.36, 18, 3)
          .fill({ color: pal.platformFill, alpha: 0.94 })
          .stroke({ width: 1.5, color: pal.platformStroke, alpha: 0.55 });

        // Crisp side framing borders
        near.moveTo(px - pw * 0.5, pTop + 10).lineTo(px - pw * 0.5, floorY - 18);
        near.stroke({ width: 1.5, color: mixHex(pal.platformStroke, pal.gridColor, 0.55), alpha: 0.7 });
        near.moveTo(px + pw * 0.5, pTop + 10).lineTo(px + pw * 0.5, floorY - 18);
        near.stroke({ width: 1.5, color: shadeHex(pal.gridColor, 0.65), alpha: 0.75 });
      }

      // Draw static biome prop housings at each lighting anchor
      for (const anchor of this.activeAnchors) {
        if (anchor.kind === 'lantern') {
          near.roundRect(anchor.x - 10, anchor.y - 16, 20, 32, 4)
            .fill({ color: shadeHex(anchor.color, 0.42), alpha: 0.9 })
            .stroke({ width: 1.8, color: 0x090b10, alpha: 0.9 });
          near.rect(anchor.x - 6, anchor.y - 10, 12, 20).fill({
            color: mixHex(anchor.color, 0xffffff, 0.45),
            alpha: 0.85 * accentScale,
          });
        } else if (anchor.kind === 'brazier') {
          near.poly([
            anchor.x - 18, anchor.y,
            anchor.x + 18, anchor.y,
            anchor.x + 11, anchor.y + 14,
            anchor.x - 11, anchor.y + 14,
          ]).fill({ color: 0x1e293b, alpha: 0.96 }).stroke({ width: 1.5, color: 0x090b10 });
          near.ellipse(anchor.x, anchor.y - 2, 13, 5).fill({
            color: anchor.color,
            alpha: 0.9 * accentScale,
          });
        } else if (anchor.kind === 'neon_sign') {
          near.roundRect(anchor.x - 20, anchor.y - 10, 40, 20, 3)
            .fill({ color: 0x0b0f19, alpha: 0.92 })
            .stroke({ width: 2.2, color: anchor.color, alpha: 0.9 * accentScale });
          near.rect(anchor.x - 12, anchor.y - 3, 24, 6).fill({
            color: mixHex(anchor.color, 0xffffff, 0.35),
            alpha: 0.85 * accentScale,
          });
        } else if (anchor.kind === 'coil') {
          near.rect(anchor.x - 8, anchor.y - 24, 16, 48).fill({ color: 0x1e293b, alpha: 0.92 });
          near.circle(anchor.x, anchor.y - 24, 10).fill({
            color: mixHex(anchor.color, 0xffffff, 0.35),
            alpha: 0.88 * accentScale,
          });
        } else if (anchor.kind === 'ember_vent') {
          near.rect(anchor.x - 24, anchor.y + 10, 48, 8).fill({
            color: 0x1c1917,
            alpha: 0.95,
          });
          near.rect(anchor.x - 18, anchor.y + 11, 36, 4).fill({
            color: anchor.color,
            alpha: 0.85 * accentScale,
          });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 4. THREE-CHANNEL ARCHITECTURAL FLOOR & PLATFORM SLABS
    // -------------------------------------------------------------------------
    const pg = targets.platformGraphics;
    const nStatic = targets.normalStaticGraphics;
    const oStatic = targets.occluderStaticGraphics;
    const eStatic = targets.emissiveStaticGraphics;

    pg.clear();
    nStatic.clear();
    oStatic.clear();
    eStatic.clear();

    // Main floor slab with architectural bevel fascia, panel seams, and accent strip
    const floorShadow = shadeHex(pal.floorColor, 0.56);
    const floorHighlight = mixHex(pal.floorColor, pal.platformStroke, 0.25);

    pg.rect(-1200, floorY, w + 2400, 1200).fill({ color: floorShadow });
    pg.rect(-1200, floorY, w + 2400, 26).fill({ color: pal.floorColor });
    pg.rect(-1200, floorY, w + 2400, 6).fill({ color: floorHighlight });
    // Architectural masonry/panel floor tile seams
    for (let tx = -240; tx < w + 280; tx += 96) {
      pg.moveTo(tx, floorY + 2).lineTo(tx, floorY + 28);
      pg.stroke({ width: 1.5, color: shadeHex(pal.floorColor, 0.42), alpha: 0.65 });
      if (!isSp) {
        pg.rect(tx + 38, floorY + 12, 20, 3).fill({
          color: pal.accent,
          alpha: 0.34 * accentScale,
        });
        eStatic.rect(tx + 38, floorY + 12, 20, 3).fill({
          color: pal.accent,
          alpha: 0.42 * accentScale,
        });
      }
    }
    pg.moveTo(-1200, floorY).lineTo(w + 1200, floorY);
    pg.stroke({ width: 2.5, color: pal.platformStroke, alpha: 0.94 });

    // Floor normal & solid occluder channels
    oStatic.rect(-1200, floorY, w + 2400, 1200).fill({ color: 0x000000, alpha: 1 });
    nStatic.rect(-1200, floorY, w + 2400, 1200).fill({ color: NORMAL_FLAT, alpha: 1 });
    nStatic.rect(-1200, floorY, w + 2400, 7).fill({ color: NORMAL_TOP_LEFT, alpha: 1 });
    nStatic.rect(-1200, floorY + 24, w + 2400, 5).fill({ color: NORMAL_BOT_RIGHT, alpha: 1 });

    // Upgraded architectural platform slabs
    for (const plat of stage.platforms) {
      const slabH = Math.max(plat.h + 4, 18);
      const slabDark = shadeHex(pal.platformFill, 0.56);
      const slabMid = pal.platformFill;

      // Cast underside shadow
      pg.roundRect(plat.x + 2, plat.y + slabH, plat.w - 4, 7, 3).fill({
        color: 0x02040a,
        alpha: isSp ? 0.24 : 0.44,
      });

      // Vertical end-cap support brackets / hanging chains
      if (!isSp) {
        const bracketXs = [plat.x + 22, plat.x + plat.w - 22];
        for (const bx of bracketXs) {
          pg.rect(bx - 3, plat.y + slabH, 6, 18).fill({ color: slabDark, alpha: 0.92 });
          pg.poly([bx - 3, plat.y + slabH + 14, bx + (bx < plat.x + plat.w * 0.5 ? 18 : -18), plat.y + slabH, bx + 3, plat.y + slabH]).fill({
            color: slabDark,
            alpha: 0.72,
          });
        }
      }

      // Outer beveled slab body
      pg.roundRect(plat.x, plat.y, plat.w, slabH, 4)
        .fill({ color: slabDark })
        .stroke({ width: 1.5, color: 0x070a10, alpha: 0.9 });

      // Upper lit structural deck
      pg.roundRect(plat.x + 2, plat.y + 1, plat.w - 4, slabH * 0.56, 3).fill({ color: slabMid });

      // Panel seams & rivets along fascia
      const segs = Math.max(2, Math.floor(plat.w / 68));
      for (let si = 1; si < segs; si++) {
        const sx = plat.x + (plat.w * si) / segs;
        pg.moveTo(sx, plat.y + 3).lineTo(sx, plat.y + slabH - 2);
        pg.stroke({ width: 1.2, color: 0x070a10, alpha: 0.5 });
      }
      pg.circle(plat.x + 9, plat.y + slabH * 0.56, 1.8).fill({ color: pal.platformStroke, alpha: 0.55 });
      pg.circle(plat.x + plat.w - 9, plat.y + slabH * 0.56, 1.8).fill({ color: pal.platformStroke, alpha: 0.55 });

      // Underside recessed glow trim strip (non-South Park only)
      if (!isSp) {
        pg.rect(plat.x + 16, plat.y + slabH - 4, Math.max(12, plat.w - 32), 2.5).fill({
          color: pal.accent,
          alpha: 0.62 * accentScale,
        });
        eStatic.rect(plat.x + 16, plat.y + slabH - 4, Math.max(12, plat.w - 32), 3).fill({
          color: pal.accent,
          alpha: 0.78 * accentScale,
        });
      }

      // Crisp top specular contact lip
      pg.moveTo(plat.x + 2, plat.y + 0.5).lineTo(plat.x + plat.w - 2, plat.y + 0.5);
      pg.stroke({ width: 2.6, color: pal.platformStroke, alpha: 0.96, cap: 'round' });

      // Three-channel occluder & normal slab mirrors
      oStatic.roundRect(plat.x, plat.y, plat.w, slabH, 4).fill({ color: 0x000000, alpha: 1 });
      nStatic.roundRect(plat.x, plat.y, plat.w, slabH, 4).fill({ color: NORMAL_FLAT, alpha: 1 });
      nStatic.rect(plat.x + 2, plat.y, plat.w - 4, 5).fill({ color: NORMAL_TOP_LEFT, alpha: 1 });
      nStatic.rect(plat.x + 2, plat.y + slabH - 4, plat.w - 4, 4).fill({ color: NORMAL_BOT_RIGHT, alpha: 1 });
      nStatic.rect(plat.x, plat.y + 2, 4, slabH - 4).fill({ color: NORMAL_TOP_LEFT, alpha: 1 });
      nStatic.rect(plat.x + plat.w - 4, plat.y + 2, 4, slabH - 4).fill({ color: NORMAL_BOT_RIGHT, alpha: 1 });
    }
  }

  /** Render subtle flickering dynamic biome lighting into additive glow & GI emissive layers. */
  public renderDynamicAnchors(
    glowG: Graphics,
    emissiveG: Graphics,
    worldTime: number,
    reducedFlashing: boolean,
    isSouthPark: boolean,
  ): void {
    if (isSouthPark || this.activeAnchors.length === 0) return;
    const scale = reducedFlashing ? 0.35 : 1;
    const ox = this.nearPlane.x;
    const oy = this.nearPlane.y;

    for (const anchor of this.activeAnchors) {
      const freq = anchor.kind === 'brazier' || anchor.kind === 'ember_vent' ? 7.5 : 3.2;
      const flicker = 0.86 + Math.sin(worldTime * freq + anchor.phase) * 0.14;
      const r = anchor.radius * flicker;
      const a = anchor.intensity * scale * flicker;
      const ax = anchor.x + ox;
      const ay = anchor.y + oy;

      glowG.circle(ax, ay, r).fill({ color: anchor.color, alpha: a * 0.2 });
      emissiveG.circle(ax, ay, Math.max(8, r * 0.36)).fill({
        color: mixHex(anchor.color, 0xffffff, 0.22),
        alpha: Math.min(1, a * 0.78),
      });

      if (anchor.kind === 'brazier' && !reducedFlashing) {
        const flameH = 14 + Math.sin(worldTime * 12 + anchor.phase) * 4;
        glowG.poly([
          ax - 8, ay - 2,
          ax + Math.sin(worldTime * 10 + anchor.phase) * 3, ay - flameH,
          ax + 8, ay - 2,
        ]).fill({ color: 0xfef08a, alpha: 0.55 });
      }
    }
  }

  public getArchitecture(): StageArchitectureKind {
    return this.activeArch;
  }

  public destroy(): void {
    this.farPlane.destroy({ children: true });
    this.midPlane.destroy({ children: true });
    this.nearPlane.destroy({ children: true });
  }
}

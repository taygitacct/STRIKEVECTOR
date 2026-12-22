import { Application, CanvasSource, Container, Sprite, Texture } from 'pixi.js';
import type { VsSwarmArchetype } from '../game/vampireSurvivorsData';
import {
  VS_WEBGL_MAX_ENEMIES,
  VS_WEBGL_MAX_GEMS,
  parseHexTint,
} from '../game/vsRenderMode';

export interface VsHordeEnemyDraw {
  x: number;
  y: number;
  radius: number;
  color: string;
  archetype?: VsSwarmArchetype;
  facing?: number;
  translucent?: boolean;
  isBoss: boolean;
  isMiniBoss: boolean;
  hitFlash: boolean;
  frozen: boolean;
  hop: number;
  squashX: number;
  squashY: number;
}

export interface VsHordeGemDraw {
  x: number;
  y: number;
  color: string;
  scale: number;
  bob: number;
}

export interface VsHordeFrameState {
  viewW: number;
  viewH: number;
  zoom: number;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  mattePaper: boolean;
  enemies: readonly VsHordeEnemyDraw[];
  gems: readonly VsHordeGemDraw[];
}

function makeTextureFromDrawer(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, size);
  const source = new CanvasSource({ resource: c });
  return new Texture({ source });
}

function drawAnimeSlimeBell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  translucent: boolean,
  wideBrute = false,
): void {
  // Inner floating core & suspended jelly bubbles visible through translucent body
  if (translucent) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.beginPath();
    ctx.arc(cx, baseY - ry * 0.44, rx * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(cx - rx * 0.08, baseY - ry * 0.52, rx * 0.12, 0, Math.PI * 2);
    ctx.arc(cx + rx * 0.34, baseY - ry * 0.68, rx * 0.09, 0, Math.PI * 2);
    ctx.arc(cx - rx * 0.42, baseY - ry * 0.26, rx * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Plump teardrop-bell jelly dome
  ctx.save();
  ctx.fillStyle = translucent ? 'rgba(255, 255, 255, 0.7)' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - rx, baseY);
  if (wideBrute) {
    ctx.bezierCurveTo(cx - rx * 1.12, baseY - ry * 1.05, cx - rx * 0.62, baseY - ry * 1.24, cx, baseY - ry * 1.24);
    ctx.bezierCurveTo(cx + rx * 0.62, baseY - ry * 1.24, cx + rx * 1.12, baseY - ry * 1.05, cx + rx, baseY);
  } else {
    ctx.bezierCurveTo(cx - rx * 1.06, baseY - ry * 0.82, cx - rx * 0.62, baseY - ry * 1.34, cx, baseY - ry * 1.34);
    ctx.bezierCurveTo(cx + rx * 0.62, baseY - ry * 1.34, cx + rx * 1.06, baseY - ry * 0.82, cx + rx, baseY);
  }
  ctx.quadraticCurveTo(cx, baseY + ry * 0.34, cx - rx, baseY);
  ctx.closePath();
  ctx.fill();

  // Internal glossy bottom bounce rim (classic translucent anime jelly look!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - ry * 0.02, rx * 0.72, ry * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer cel outline
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Double glossy specular sheen bubble
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.36, baseY - ry * 0.8, rx * 0.22, ry * 0.13, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - rx * 0.1, baseY - ry * 1.04, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAnimeSlimeFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  eyeY: number,
  spread: number,
  style: 'cute' | 'imp' | 'fierce' | 'mystic' | 'king',
): void {
  if (style === 'cute' || style === 'imp' || style === 'mystic') {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.62)';
    ctx.beginPath();
    ctx.ellipse(cx - spread - 4, eyeY + 5, 3.6, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + spread + 4, eyeY + 5, 3.6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big glossy anime eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(cx - spread, eyeY, 3.4, 4.4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + spread, eyeY, 3.4, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = style === 'king' ? '#fde047' : style === 'mystic' ? '#f0abfc' : '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - spread + 1.1, eyeY - 1.6, 1.4, 0, Math.PI * 2);
  ctx.arc(cx + spread + 1.1, eyeY - 1.6, 1.4, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'fierce' || style === 'king') {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - spread - 4.5, eyeY - 6);
    ctx.lineTo(cx - spread + 3.5, eyeY - 2.5);
    ctx.moveTo(cx + spread + 4.5, eyeY - 6);
    ctx.lineTo(cx + spread - 3.5, eyeY - 2.5);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (style === 'imp' || style === 'king') {
    ctx.moveTo(cx - 5, eyeY + 6.5);
    ctx.quadraticCurveTo(cx, eyeY + 9.5, cx + 5, eyeY + 6);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + 1.8, eyeY + 6.2, 2.5, 3);
  } else {
    ctx.arc(cx - 2.4, eyeY + 5.8, 2.4, 0.1, Math.PI - 0.1);
    ctx.arc(cx + 2.4, eyeY + 5.8, 2.4, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }
}

/**
 * PixiJS v8 WebGL2 GPU Horde Layer for Vampire Survivors.
 * Renders expressive anime-style bouncy slimes (with translucent jelly cores & bubbles)
 * plus a dedicated soft directional shadow pass at 60 FPS with zero-alloc Sprite pools.
 */
export class VsWebGLHordeLayer {
  private app: Application | null = null;
  private worldContainer: Container | null = null;
  private shadowContainer: Container | null = null;
  private gemContainer: Container | null = null;
  private enemyContainer: Container | null = null;
  private shadowPool: Sprite[] = [];
  private enemyPool: Sprite[] = [];
  private gemPool: Sprite[] = [];
  private shadowTex: Texture | null = null;
  private flatShadowTex: Texture | null = null;
  private runnerTex: Texture | null = null;
  private runnerJellyTex: Texture | null = null;
  private flyerTex: Texture | null = null;
  private bruteTex: Texture | null = null;
  private casterTex: Texture | null = null;
  private cutoutTex: Texture | null = null;
  private miniBossTex: Texture | null = null;
  private bossTex: Texture | null = null;
  private gemTex: Texture | null = null;
  private ready = false;
  private destroyed = false;

  public async init(canvas: HTMLCanvasElement, width: number, height: number): Promise<boolean> {
    if (this.destroyed) return false;
    try {
      const app = new Application();
      await app.init({
        canvas,
        width: Math.max(1, width),
        height: Math.max(1, height),
        backgroundAlpha: 0,
        antialias: false,
        powerPreference: 'high-performance',
        resolution: Math.min(2, window.devicePixelRatio || 1),
        autoDensity: true,
        autoStart: false,
      });

      if (this.destroyed) {
        app.destroy(false, { children: true, texture: true });
        return false;
      }

      // Soft feathered directional shadow stamp (SE cast angle matches stage props)
      this.shadowTex = makeTextureFromDrawer(64, (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.42);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
        grad.addColorStop(0, 'rgba(3, 10, 6, 0.46)');
        grad.addColorStop(0.55, 'rgba(3, 10, 6, 0.22)');
        grad.addColorStop(1, 'rgba(3, 10, 6, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Strict matte construction-paper flat shadow stamp for South Park stage
      this.flatShadowTex = makeTextureFromDrawer(64, (ctx, s) => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(s / 2, s / 2, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // 1. Classic Bouncy Anime Slime (opaque-glossy)
      this.runnerTex = makeTextureFromDrawer(72, (ctx, s) => {
        drawAnimeSlimeBell(ctx, s / 2, s / 2 + 16, 23, 25, false, false);
        drawAnimeSlimeFace(ctx, s / 2 + 2, s / 2 + 2, 7.5, 'cute');
      });

      // 1b. Translucent Bubble Jelly Slime (shows glowing core + rising internal bubbles!)
      this.runnerJellyTex = makeTextureFromDrawer(72, (ctx, s) => {
        drawAnimeSlimeBell(ctx, s / 2, s / 2 + 16, 23, 25, true, false);
        drawAnimeSlimeFace(ctx, s / 2 + 2, s / 2 + 2, 7.5, 'cute');
      });

      // 2. Winged Imp / Bat-Slime (translucent droplet w/ scalloped bat wings & fang grin)
      this.flyerTex = makeTextureFromDrawer(80, (ctx, s) => {
        const cx = s / 2;
        const baseY = s / 2 + 16;
        // Bat wings drawn behind body
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.8;
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(cx + side * 12, baseY - 14);
          ctx.quadraticCurveTo(cx + side * 30, baseY - 36, cx + side * 36, baseY - 16);
          ctx.quadraticCurveTo(cx + side * 26, baseY - 12, cx + side * 26, baseY - 4);
          ctx.quadraticCurveTo(cx + side * 18, baseY - 8, cx + side * 12, baseY - 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        drawAnimeSlimeBell(ctx, cx, baseY, 20, 23, true, false);
        drawAnimeSlimeFace(ctx, cx + 2, baseY - 12, 6.5, 'imp');
      });

      // 3. Crystal-Spiked Heavy Tank Slime
      this.bruteTex = makeTextureFromDrawer(80, (ctx, s) => {
        const cx = s / 2;
        const baseY = s / 2 + 18;
        // Dorsal crystal spikes
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.8;
        for (const sx of [-14, 0, 14]) {
          const topY = sx === 0 ? baseY - 45 : baseY - 38;
          ctx.beginPath();
          ctx.moveTo(cx + sx - 7, baseY - 22);
          ctx.lineTo(cx + sx, topY);
          ctx.lineTo(cx + sx + 7, baseY - 22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        drawAnimeSlimeBell(ctx, cx, baseY, 27, 25, false, true);
        drawAnimeSlimeFace(ctx, cx + 2, baseY - 12, 8.8, 'fierce');
      });

      // 4. Translucent Wizard-Hat Wisp Slime
      this.casterTex = makeTextureFromDrawer(80, (ctx, s) => {
        const cx = s / 2;
        const baseY = s / 2 + 20;
        drawAnimeSlimeBell(ctx, cx, baseY, 21, 24, true, false);
        drawAnimeSlimeFace(ctx, cx + 2, baseY - 12, 6.8, 'mystic');
        // Crooked Wizard Hat + Gold Band
        ctx.fillStyle = '#312e81';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 29, 22, 6, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 14, baseY - 29);
        ctx.lineTo(cx - 6, baseY - 52);
        ctx.lineTo(cx + 13, baseY - 29);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 11, baseY - 33, 22, 4);
      });

      // 5. Matte Construction-Paper Cutout (South Park stage)
      this.cutoutTex = makeTextureFromDrawer(64, (ctx, s) => {
        const cx = s / 2;
        const baseY = s / 2 + 16;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx - 20, baseY);
        ctx.quadraticCurveTo(cx - 20, baseY - 32, cx, baseY - 32);
        ctx.quadraticCurveTo(cx + 20, baseY - 32, cx + 20, baseY);
        ctx.quadraticCurveTo(cx, baseY + 8, cx - 20, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx - 6, baseY - 14, 3, 0, Math.PI * 2);
        ctx.arc(cx + 6, baseY - 14, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Horned Arch-Slime Champion (fallback non-bespoke Mini-Boss)
      this.miniBossTex = makeTextureFromDrawer(84, (ctx, s) => {
        const cx = s / 2;
        const baseY = s / 2 + 20;
        ctx.fillStyle = '#fde68a';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(cx + side * 12, baseY - 26);
          ctx.lineTo(cx + side * 26, baseY - 46);
          ctx.lineTo(cx + side * 4, baseY - 30);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        drawAnimeSlimeBell(ctx, cx, baseY, 27, 29, true, true);
        drawAnimeSlimeFace(ctx, cx + 2, baseY - 14, 9, 'fierce');
      });

      // Ornate Crowned King Slime (fallback non-bespoke Boss)
      this.bossTex = makeTextureFromDrawer(96, (ctx, s) => {
        const cx = s / 2;
        const baseY = s / 2 + 26;
        drawAnimeSlimeBell(ctx, cx, baseY, 32, 33, true, false);
        drawAnimeSlimeFace(ctx, cx + 2, baseY - 16, 11, 'king');
        // Royal Gold Crown + Ruby Gem
        const cy = baseY - 42;
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 8);
        ctx.lineTo(cx - 20, cy - 12);
        ctx.lineTo(cx - 8, cy - 1);
        ctx.lineTo(cx, cy - 19);
        ctx.lineTo(cx + 8, cy - 1);
        ctx.lineTo(cx + 20, cy - 12);
        ctx.lineTo(cx + 18, cy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx, cy + 1, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });

      this.gemTex = makeTextureFromDrawer(32, (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx, cy + 11);
        ctx.lineTo(cx - 8, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 3, cy - 2);
        ctx.lineTo(cx - 3, cy - 2);
        ctx.closePath();
        ctx.fill();
      });

      const world = new Container();
      const shadows = new Container();
      const gems = new Container();
      const enemies = new Container();
      world.addChild(shadows);
      world.addChild(gems);
      world.addChild(enemies);
      app.stage.addChild(world);

      // Pre-allocate zero-GC sprite pools
      for (let i = 0; i < VS_WEBGL_MAX_GEMS; i += 1) {
        const sp = new Sprite(this.gemTex);
        sp.anchor.set(0.5);
        sp.visible = false;
        gems.addChild(sp);
        this.gemPool.push(sp);
      }
      for (let i = 0; i < VS_WEBGL_MAX_ENEMIES; i += 1) {
        const sh = new Sprite(this.shadowTex);
        sh.anchor.set(0.5);
        sh.visible = false;
        shadows.addChild(sh);
        this.shadowPool.push(sh);

        const sp = new Sprite(this.runnerTex);
        sp.anchor.set(0.5);
        sp.visible = false;
        enemies.addChild(sp);
        this.enemyPool.push(sp);
      }

      this.app = app;
      this.worldContainer = world;
      this.shadowContainer = shadows;
      this.gemContainer = gems;
      this.enemyContainer = enemies;
      this.ready = true;
      return true;
    } catch {
      this.ready = false;
      return false;
    }
  }

  public isReady(): boolean {
    return this.ready && !this.destroyed;
  }

  public resize(width: number, height: number): void {
    if (!this.app || this.destroyed) return;
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.app.screen.width !== w || this.app.screen.height !== h) {
      this.app.renderer.resize(w, h);
    }
  }

  private getEnemyTexture(e: VsHordeEnemyDraw, mattePaper: boolean): Texture | null {
    if (e.isBoss) return this.bossTex;
    if (e.isMiniBoss) return this.miniBossTex;
    if (mattePaper || e.archetype === 'cutout') return this.cutoutTex;
    if (e.archetype === 'flyer') return this.flyerTex;
    if (e.archetype === 'brute') return this.bruteTex;
    if (e.archetype === 'caster') return this.casterTex;
    return e.translucent ? this.runnerJellyTex : this.runnerTex;
  }

  public syncAndRender(frame: VsHordeFrameState): void {
    if (!this.app || !this.worldContainer || !this.ready || this.destroyed) return;

    this.resize(frame.viewW, frame.viewH);
    this.worldContainer.position.set(
      frame.viewW * 0.5 + frame.shakeX,
      frame.viewH * 0.5 + frame.shakeY,
    );
    this.worldContainer.scale.set(frame.zoom, frame.zoom);
    this.worldContainer.pivot.set(frame.camX, frame.camY);

    // Sync Gems
    const gLen = Math.min(frame.gems.length, this.gemPool.length);
    for (let i = 0; i < gLen; i += 1) {
      const g = frame.gems[i]!;
      const sp = this.gemPool[i]!;
      sp.visible = true;
      sp.position.set(g.x, g.y + g.bob);
      sp.scale.set(g.scale);
      sp.tint = parseHexTint(g.color, 0x38bdf8);
    }
    for (let i = gLen; i < this.gemPool.length; i += 1) {
      if (!this.gemPool[i]!.visible) break;
      this.gemPool[i]!.visible = false;
    }

    // Sync Soft Directional Shadows + Anime Slime Sprites
    const shadowTex = frame.mattePaper ? this.flatShadowTex : this.shadowTex;
    const eLen = Math.min(frame.enemies.length, this.enemyPool.length);
    for (let i = 0; i < eLen; i += 1) {
      const e = frame.enemies[i]!;
      const sp = this.enemyPool[i]!;
      const sh = this.shadowPool[i]!;

      const desiredTex = this.getEnemyTexture(e, frame.mattePaper);
      if (desiredTex && sp.texture !== desiredTex) sp.texture = desiredTex;
      if (shadowTex && sh.texture !== shadowTex) sh.texture = shadowTex;

      const baseScale = e.radius / (e.isBoss ? 25 : e.isMiniBoss ? 21 : e.archetype === 'brute' ? 21 : 18);
      const faceDir = (e.facing ?? 1) >= 0 ? 1 : -1;
      const isJelly = Boolean(e.translucent) && !frame.mattePaper && !e.hitFlash;

      sh.visible = true;
      const hopShrink = Math.max(0.68, 1 - e.hop * 0.028);
      sh.position.set(e.x + 4, e.y + e.radius * 0.56);
      sh.scale.set((e.radius / 20) * hopShrink, (e.radius / 22) * hopShrink);
      sh.alpha = isJelly ? 0.72 : 1;

      sp.visible = true;
      sp.position.set(e.x, e.y - e.hop);
      sp.scale.set(baseScale * e.squashX * faceDir, baseScale * e.squashY);
      sp.alpha = isJelly ? 0.84 : 1;
      if (e.hitFlash) {
        sp.tint = 0xffffff;
      } else if (e.frozen) {
        sp.tint = 0xbae6fd;
      } else {
        sp.tint = parseHexTint(e.color, frame.mattePaper ? 0x94a3b8 : 0x38bdf8);
      }
    }
    for (let i = eLen; i < this.enemyPool.length; i += 1) {
      if (!this.enemyPool[i]!.visible) break;
      this.enemyPool[i]!.visible = false;
      this.shadowPool[i]!.visible = false;
    }

    this.app.renderer.render({ container: this.app.stage });
  }

  public destroy(): void {
    this.destroyed = true;
    this.ready = false;
    this.shadowPool = [];
    this.enemyPool = [];
    this.gemPool = [];
    if (this.app) {
      this.app.destroy(false, { children: true, texture: false });
      this.app = null;
    }
    const textures = [
      this.shadowTex,
      this.flatShadowTex,
      this.runnerTex,
      this.runnerJellyTex,
      this.flyerTex,
      this.bruteTex,
      this.casterTex,
      this.cutoutTex,
      this.miniBossTex,
      this.bossTex,
      this.gemTex,
    ];
    for (const tex of textures) tex?.destroy(true);
    this.shadowTex = null;
    this.flatShadowTex = null;
    this.runnerTex = null;
    this.runnerJellyTex = null;
    this.flyerTex = null;
    this.bruteTex = null;
    this.casterTex = null;
    this.cutoutTex = null;
    this.miniBossTex = null;
    this.bossTex = null;
    this.gemTex = null;
    this.worldContainer = null;
    this.shadowContainer = null;
    this.gemContainer = null;
    this.enemyContainer = null;
  }
}

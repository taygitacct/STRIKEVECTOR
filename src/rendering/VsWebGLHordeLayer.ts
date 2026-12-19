import { Application, CanvasSource, Container, Sprite, Texture } from 'pixi.js';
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

/**
 * PixiJS v8 WebGL2 GPU Horde Layer for Vampire Survivors (Section 1.4).
 * Uses pre-baked procedural slime/gem textures and zero-alloc Sprite pools
 * to render 1,000+ simultaneous enemies & XP gems smoothly at 60 FPS.
 */
export class VsWebGLHordeLayer {
  private app: Application | null = null;
  private worldContainer: Container | null = null;
  private gemContainer: Container | null = null;
  private enemyContainer: Container | null = null;
  private enemyPool: Sprite[] = [];
  private gemPool: Sprite[] = [];
  private slimeTex: Texture | null = null;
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

      // Bake reusable grayscale-tinted textures once on GPU
      this.slimeTex = makeTextureFromDrawer(64, (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2 + 4;
        // Drop shadow baked lightly inside sprite
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 16, 20, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Body
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy + 10);
        ctx.quadraticCurveTo(cx - 22, cy - 22, cx, cy - 24);
        ctx.quadraticCurveTo(cx + 22, cy - 22, cx + 22, cy + 10);
        ctx.quadraticCurveTo(cx, cy + 20, cx - 22, cy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        // Specular highlight & cute fierce eyes
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(cx - 8, cy - 11, 6, 4, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 10, cy - 2, 5, 7);
        ctx.fillRect(cx + 5, cy - 2, 5, 7);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx - 9, cy - 1, 2, 3);
        ctx.fillRect(cx + 6, cy - 1, 2, 3);
      });

      this.miniBossTex = makeTextureFromDrawer(72, (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2 + 6;
        // Horns
        ctx.fillStyle = '#fde68a';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 14);
        ctx.lineTo(cx - 26, cy - 30);
        ctx.lineTo(cx - 8, cy - 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 18, cy - 14);
        ctx.lineTo(cx + 26, cy - 30);
        ctx.lineTo(cx + 8, cy - 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Body
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 2, 24, 21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 11, cy - 6, 6, 7);
        ctx.fillRect(cx + 5, cy - 6, 6, 7);
      });

      this.bossTex = makeTextureFromDrawer(84, (ctx, s) => {
        const cx = s / 2;
        const cy = s / 2 + 8;
        // Crown
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 22);
        ctx.lineTo(cx - 20, cy - 38);
        ctx.lineTo(cx - 8, cy - 28);
        ctx.lineTo(cx, cy - 42);
        ctx.lineTo(cx + 8, cy - 28);
        ctx.lineTo(cx + 20, cy - 38);
        ctx.lineTo(cx + 18, cy - 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Armored Slime Body
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 2, 29, 25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glowing menacing eyes
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy - 8);
        ctx.lineTo(cx - 4, cy - 3);
        ctx.lineTo(cx - 14, cy);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 15, cy - 8);
        ctx.lineTo(cx + 4, cy - 3);
        ctx.lineTo(cx + 14, cy);
        ctx.closePath();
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
      const gems = new Container();
      const enemies = new Container();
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
        const sp = new Sprite(this.slimeTex);
        sp.anchor.set(0.5);
        sp.visible = false;
        enemies.addChild(sp);
        this.enemyPool.push(sp);
      }

      this.app = app;
      this.worldContainer = world;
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

    // Sync Enemies
    const eLen = Math.min(frame.enemies.length, this.enemyPool.length);
    for (let i = 0; i < eLen; i += 1) {
      const e = frame.enemies[i]!;
      const sp = this.enemyPool[i]!;
      const desiredTex = e.isBoss ? this.bossTex : e.isMiniBoss ? this.miniBossTex : this.slimeTex;
      if (desiredTex && sp.texture !== desiredTex) sp.texture = desiredTex;
      sp.visible = true;
      sp.position.set(e.x, e.y - e.hop);
      const baseScale = e.radius / (e.isBoss ? 25 : e.isMiniBoss ? 21 : 19);
      sp.scale.set(baseScale * e.squashX, baseScale * e.squashY);
      if (e.hitFlash) {
        sp.tint = 0xffffff;
      } else if (e.frozen) {
        sp.tint = 0x7dd3fc;
      } else {
        sp.tint = parseHexTint(e.color, frame.mattePaper ? 0x94a3b8 : 0xf43f5e);
      }
    }
    for (let i = eLen; i < this.enemyPool.length; i += 1) {
      if (!this.enemyPool[i]!.visible) break;
      this.enemyPool[i]!.visible = false;
    }

    this.app.renderer.render({ container: this.app.stage });
  }

  public destroy(): void {
    this.destroyed = true;
    this.ready = false;
    this.enemyPool = [];
    this.gemPool = [];
    if (this.app) {
      this.app.destroy(false, { children: true, texture: false });
      this.app = null;
    }
    this.slimeTex?.destroy(true);
    this.miniBossTex?.destroy(true);
    this.bossTex?.destroy(true);
    this.gemTex?.destroy(true);
    this.slimeTex = null;
    this.miniBossTex = null;
    this.bossTex = null;
    this.gemTex = null;
    this.worldContainer = null;
    this.gemContainer = null;
    this.enemyContainer = null;
  }
}

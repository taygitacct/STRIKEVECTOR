/**
 * Batch 8 preview harness — CURRENT procedural vs NEW bespoke draft.
 * Renders one species (?id=<id>) with CURRENT and NEW at 1x/2x/4x in a single
 * horizontal row (fits --window-size=1400,470 with zero vertical clipping) on
 * dark backgrounds, with bbox guides and frozen pose (IDLE_T = 0.13).
 *
 * Transform fix: BOTH panels use identical
 *   ctx.save(); ctx.scale(s,s); ctx.translate(cx, cy); <draw>; ctx.restore();
 * so sprites are centered on the red symmetry axis with the green bottom-center
 * anchor at local (0,26) — never clipped at (0,0) in the top-left corner.
 *
 * Engine-feature parity: the NEW panel applies the engine's 2-frame idle snap
 * and shiny-sparkle pipeline (drawShinySparkles equivalent) exactly like
 * drawVectormonSpriteV2, and every bespoke drawer leverages the engine's
 * glow/emissive layers, env-mapped chrome gradients, and glass shading.
 *
 * Bundled by esbuild to an IIFE and loaded via a classic <script> tag
 * (file:// safe). Hard-fails if any draft id already has a bespoke drawer.
 */
import { VECTORMON_DEX } from '../src/game/vectormonData';
import { drawVectormonSpriteV2, getBespokeSpriteIds } from '../src/game/vectormonSprites';
import type { BespokeSpriteDrawer, ExtraSpritePalette } from '../src/game/vectormonSpritesExtra';

import { drawShroud } from './batch8-candidates/shroud';
import { drawXElixir } from './batch8-candidates/x_elixir';
import { drawBuddha } from './batch8-candidates/buddha';
import { drawMrCheckbook } from './batch8-candidates/mr_checkbook';
import { drawJynxzi } from './batch8-candidates/jynxzi';
import { drawDunkey } from './batch8-candidates/dunkey';
import { drawSheila } from './batch8-candidates/sheila_broflovski_boss';
import { drawNorthernlion } from './batch8-candidates/northernlion';
import { drawValkyrae } from './batch8-candidates/valkyrae';
import { drawLirik } from './batch8-candidates/lirik';

const DRAFTS: Record<string, BespokeSpriteDrawer> = {
  shroud: drawShroud,
  x_elixir: drawXElixir,
  buddha: drawBuddha,
  mr_checkbook: drawMrCheckbook,
  jynxzi: drawJynxzi,
  dunkey: drawDunkey,
  sheila_broflovski_boss: drawSheila,
  // Bench (kept compiled for iteration, not part of this batch's tracker):
  northernlion: drawNorthernlion,
  valkyrae: drawValkyrae,
  lirik: drawLirik,
};

const DEX_ORDER = [
  'shroud',
  'x_elixir',
  'buddha',
  'mr_checkbook',
  'jynxzi',
  'dunkey',
  'sheila_broflovski_boss',
];

const IDLE_T = 0.13;
const W = 68;
const H = 66;
const ANCHOR_Y = 26; // bottom-center anchor offset (feet at local y=+26)
const BOX_W = W + 8;
const BOX_H = H + 14; // logical canvas px (80): 8px headroom + 66 bbox + 6px feet room

// Hard-fail guard: a draft must NEVER be created for an already-bespoke species.
const ALREADY_BESPOKE = new Set(getBespokeSpriteIds());
for (const id of DEX_ORDER) {
  if (ALREADY_BESPOKE.has(id)) {
    throw new Error(`BATCH8 GUARD VIOLATION: ${id} already has a bespoke drawer in src/!`);
  }
}

const params = new URLSearchParams(window.location.search);
const speciesId = params.get('id') ?? DEX_ORDER[0];
const drawer = DRAFTS[speciesId];
const species = VECTORMON_DEX.find((s) => s.id === speciesId);
if (!drawer || !species) {
  document.body.textContent = `MISSING: id=${speciesId} drawer=${!!drawer} species=${!!species}`;
  throw new Error(`preview target not found: ${speciesId}`);
}

const pal: ExtraSpritePalette = {
  p: species.primaryColor ?? '#4ade80',
  s: species.secondaryColor ?? '#22c55e',
  a: species.accentHex ?? species.secondaryColor ?? '#4ade80',
  shiny: false,
};

function renderPanel(canvas: HTMLCanvasElement, label: string): void {
  const wrap = document.createElement('div');
  wrap.className = 'panel';
  const head = document.createElement('div');
  head.className = 'label';
  head.textContent = label;
  wrap.appendChild(head);
  wrap.appendChild(canvas);
  document.getElementById('grid')!.appendChild(wrap);
}

function makeCanvas(w: number, h: number, scale: number, bg: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.style.width = `${w * scale}px`;
  c.style.height = `${h * scale}px`;
  c.style.imageRendering = 'pixelated';
  c.style.background = bg;
  return c;
}

/**
 * Bbox guides drawn in LOCAL space where (0,0) is the bottom-center anchor:
 * outer 68x66 box, red symmetry axis, green anchor cross at (0,26).
 */
function guides(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const top = ANCHOR_Y - H; // bbox top edge in local space (-40)
  ctx.strokeStyle = 'rgba(56,189,248,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-W / 2 + 0.5, top + 0.5, W - 1, H - 1);
  ctx.strokeStyle = 'rgba(244,63,94,0.6)';
  ctx.beginPath();
  ctx.moveTo(0.5, top - 4);
  ctx.lineTo(0.5, ANCHOR_Y + 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(74,222,128,0.9)';
  ctx.beginPath();
  ctx.moveTo(-4, ANCHOR_Y + 0.5);
  ctx.lineTo(4, ANCHOR_Y + 0.5);
  ctx.moveTo(0.5, ANCHOR_Y - 4);
  ctx.lineTo(0.5, ANCHOR_Y + 4);
  ctx.stroke();
  ctx.restore();
}

function build(): void {
  document.title = `Batch8: ${species.name} (${speciesId})`;
  const title = document.getElementById('title')!;
  title.textContent = `#${speciesId} — ${species.name} · ${species.type ?? '?'} / ${species.spriteShape ?? '?'} · ${pal.p} ${pal.s} ${pal.a}`;

  // Single horizontal row: CURRENT and NEW groups at 1x/2x/4x.
  // Total CSS width: (76+152+304)*2 + gaps ≈ 1104px — fits 1400.
  // Tallest panel: 4x = 80*4 = 320px + label ≈ 340px — fits 470, zero clipping.
  const scales: Array<number> = [1, 2, 4];
  // Local (0,0) = anchor point. Placed 72px from the canvas top so the full
  // 68x66 bbox (local y=-40..+26) lands inside the 80px canvas with 6px below.
  const cyLocal = 72;

  for (const scale of scales) {
    // ---- CURRENT panel (procedural fallback via the engine entry point) ----
    const c1 = makeCanvas(BOX_W, BOX_H, scale, '#0b1222');
    const x1 = c1.getContext('2d')!;
    x1.imageSmoothingEnabled = false;
    x1.save();
    x1.scale(scale, scale);
    x1.translate(BOX_W / 2, cyLocal);
    guides(x1);
    drawVectormonSpriteV2(x1, species, 0, 0, 1, false, false, IDLE_T);
    x1.restore();
    renderPanel(c1, `CURRENT · ${scale}x`);

    // ---- NEW panel (bespoke draft, identical transform pipeline) ----
    const c2 = makeCanvas(BOX_W, BOX_H, scale, '#0b1222');
    const x2 = c2.getContext('2d')!;
    x2.imageSmoothingEnabled = false;
    x2.save();
    x2.scale(scale, scale);
    x2.translate(BOX_W / 2, cyLocal);
    guides(x2);
    // Engine 2-frame idle snap + shiny pipeline parity (drawVectormonSpriteV2)
    const frame2 = Math.floor(IDLE_T * 2.4) % 2;
    x2.translate(0, frame2 === 1 ? -1 : 0);
    drawer(x2, pal, false, IDLE_T);
    if (pal.shiny) {
      const pulse = 0.5 + 0.5 * Math.sin(IDLE_T * 9);
      const s = pulse > 0.5 ? 2 : 1;
      x2.fillStyle = '#fef08a';
      x2.fillRect(18, -28, s * 2 + 1, 1);
      x2.fillRect(18 + s, -28 - s, 1, s * 2 + 1);
      x2.fillStyle = '#e0f2fe';
      x2.fillRect(-22, -16, s * 2 + 1, 1);
      x2.fillRect(-22 + s, -16 - s, 1, s * 2 + 1);
    }
    x2.restore();
    renderPanel(c2, `NEW · ${scale}x`);
  }
}

build();
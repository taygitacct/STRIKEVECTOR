// Promote .preview/batch8-candidates/* into src/game/vectormonSpritesBatch8.ts
// following the exact helper + export conventions of src/game/vectormonSpritesBatch7.ts.
import fs from 'node:fs';

const dir = '.preview/batch8-candidates';
const files = [
  'buddha',
  'dunkey',
  'jynxzi',
  'lirik',
  'mr_checkbook',
  'northernlion',
  'sheila_broflovski_boss',
  'shroud',
  'valkyrae',
  'x_elixir',
];

// ---- Extract shared helpers from _shared.ts (strip header, imports, type re-export,
// and convert `export function` -> `function` to match Batch 7's private-helper style).
let shared = fs.readFileSync(`${dir}/_shared.ts`, 'utf8');
shared = shared.replace(/^\/\*\*[\s\S]*?\*\/\n/, ''); // header docblock
shared = shared.replace(/^import .*$/m, ''); // src import
shared = shared.replace(/^export type .*$/m, ''); // type re-export
shared = shared.replace(/^export function/gm, 'function');
shared = shared.replace(/\/\*\* Shiny-aware sparkle burst[\s\S]*$/, ''); // drop shinySparkles (engine-level concern, unused by drawers)
// Drop any helper no drawer uses? Keep all remaining (metalBox/glassBox/organicBox/energyPoly/stroke are used).
const helperBlock = shared.trim();

// ---- Read each drawer file, strip its header docblock + _shared import,
// and convert `export const drawX: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {`
// into Batch 7's `function drawX(ctx, pal, isBack, t): void {` signature.
const bodies = [];
for (const f of files) {
  let src = fs.readFileSync(`${dir}/${f}.ts`, 'utf8');
  src = src.replace(/^\/\*\*[\s\S]*?\*\/\n/, ''); // header docblock
  src = src.replace(/^import type .*$/m, ''); // type import
  src = src.replace(/^import \{.*\} from '\.\/_shared';$/m, ''); // helper import
  src = src.replace(
    /^export const (\w+): BespokeSpriteDrawer = \(ctx[^)]*\) => \{/m,
    (_, name) => `// ---- ${name} ----\nfunction ${name}(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {`,
  );
  if (!src.includes('function ')) throw new Error(`drawer transform failed for ${f}`);
  bodies.push(src.trim());
}

const out = [
  `/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack VII (Batch 8: +10 Species)
 * Promoted from the reviewed .preview/batch8-candidates/ drafts:
 * Buddha (jade mecha bodhisattva), VideoGameDunkey (big-O boss gremlin),
 * Jynxzi (rainbow rage streamer mech), Mr. Checkbook (cyan/blue panther
 * arcade knight with magenta lightning crest), Sheila Broflovski (winged
 * desert matriarch boss), X-Elixir (arcane glass elixir golem), Lirik
 * (cursed lich-king), Shroud (chrome sniper mech), Valkyrae (cozy V-tuber
 * arcana), and Northernlion (bearded cozy scholar).
 * Each design preserves the 68x66 bounding box, bottom-center (0,26) anchor,
 * and 1x-silhouette readability invariants shared with all bespoke sprites.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

${helperBlock}

${bodies.join('\n\n')}

export const BESPOKE_SPRITES_BATCH8: Record<string, BespokeSpriteDrawer> = {
${files.map((f) => {
  const fn = bodies.find((b) => b.includes(`function draw`)) ? null : null;
  return '';
}).join('')}${files
    .map((f) => {
      const body = bodies[files.indexOf(f)];
      const m = body.match(/function (draw\w+)\(/);
      return `  ${f}: ${m[1]},`;
    })
    .join('\n')}
};
`,
];

fs.writeFileSync('src/game/vectormonSpritesBatch8.ts', out.join(''));
console.log('wrote src/game/vectormonSpritesBatch8.ts');
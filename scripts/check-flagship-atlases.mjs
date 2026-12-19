import fs from 'node:fs';
import path from 'node:path';

const FLAGSHIP_IDS = [
  'player_hero',
  'ironmouse',
  'vaelor',
  'trogdor',
  'adam_smasher',
  'sukuna',
  'cyberdemon',
  'shoe0nhead',
  'artorias',
  'bowser',
  'malakor_soul_of_cinder',
  'master_hand',
  'chaos_zero',
  'arena_brazier_kit',
  'arena_pillar_kit',
];

const root = path.resolve(process.cwd(), 'public', 'assets', 'entities');
let baked = 0;
let fallback = 0;
let errors = 0;

console.log('STRIKEVECTOR Flagship Tier 3/4 Atlas Audit');
console.log('-------------------------------------------');

for (const id of FLAGSHIP_IDS) {
  const dir = path.join(root, id);
  const diffuseJson = path.join(dir, 'diffuse.json');
  const normalJson = path.join(dir, 'normal.json');
  const emissiveJson = path.join(dir, 'emissive.json');

  if (!fs.existsSync(diffuseJson)) {
    fallback++;
    console.log(`[FALLBACK] ${id.padEnd(24)} -> Tier 1/2 procedural 2.5D rig`);
    continue;
  }

  try {
    const d = JSON.parse(fs.readFileSync(diffuseJson, 'utf8'));
    const hasFrames = d && typeof d.frames === 'object' && Object.keys(d.frames).length > 0;
    const hasNormal = fs.existsSync(normalJson);
    const hasEmissive = fs.existsSync(emissiveJson);
    if (!hasFrames) {
      errors++;
      console.log(`[INVALID]  ${id.padEnd(24)} -> diffuse.json has no frames`);
      continue;
    }
    baked++;
    console.log(
      `[BAKED]    ${id.padEnd(24)} -> diffuse${hasNormal ? '+normal' : ''}${hasEmissive ? '+emissive' : ''}`,
    );
  } catch (err) {
    errors++;
    console.log(`[ERROR]    ${id.padEnd(24)} -> ${err instanceof Error ? err.message : String(err)}`);
  }
}

console.log('-------------------------------------------');
console.log(`Baked: ${baked} | Procedural Fallback: ${fallback} | Invalid: ${errors}`);
if (errors > 0) process.exit(1);

// Batch 8 screenshot capture: headless Edge per species id.
// Usage: node .preview/capture-batch8.mjs <id> [id2 ...]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const root = process.cwd();
const html = join(root, '.preview', 'vectormon-sprite-preview.html').replace(/\\/g, '/');
const outDir = join(root, '.preview', 'shots', 'batch8');
mkdirSync(outDir, { recursive: true });
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

for (const id of process.argv.slice(2)) {
  const out = join(outDir, `${id}.png`);
  const userData = join(tmpdir(), `edge-tmp-b8-${id}`);
  if (existsSync(userData)) rmSync(userData, { recursive: true, force: true });
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    `--user-data-dir=${userData}`,
    '--window-size=1400,470',
    '--virtual-time-budget=5000',
    `--screenshot=${out}`,
    `file:///${html}?id=${id}`,
  ];
  try {
    execFileSync(edge, args, { stdio: 'ignore', timeout: 30000 });
    const ok = existsSync(out);
    console.log(`${id}: ${ok ? 'OK' : 'MISSING'} ${ok ? '' : '— no png written'}`);
  } catch (e) {
    console.log(`${id}: FAILED ${e.message}`);
  } finally {
    rmSync(userData, { recursive: true, force: true });
  }
}
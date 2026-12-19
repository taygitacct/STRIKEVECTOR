import fs from 'node:fs';
import path from 'node:path';

const assetsDir = path.resolve(process.cwd(), 'dist', 'assets');
if (!fs.existsSync(assetsDir)) {
  console.error('dist/assets not found — run npm run build first.');
  process.exit(1);
}

const files = fs
  .readdirSync(assetsDir)
  .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
  .map((f) => ({
    name: f,
    bytes: fs.statSync(path.join(assetsDir, f)).size,
  }))
  .sort((a, b) => b.bytes - a.bytes);

const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
const fmtKb = (b) => `${(b / 1024).toFixed(1)} KB`;

console.log('STRIKEVECTOR Bundle Size Report');
console.log('--------------------------------');
for (const f of files.slice(0, 12)) {
  console.log(`${fmtKb(f.bytes).padStart(10)}  ${f.name}`);
}
console.log('--------------------------------');
console.log(`${fmtKb(totalBytes).padStart(10)}  TOTAL (${files.length} JS/CSS chunks)`);

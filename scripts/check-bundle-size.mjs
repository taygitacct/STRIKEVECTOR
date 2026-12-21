import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const distDir = path.resolve(process.cwd(), 'dist');
const assetsDir = path.join(distDir, 'assets');
const indexHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(assetsDir)) {
  console.error('dist/assets not found — run npm run build first.');
  process.exit(1);
}

const eagerSet = new Set();
if (fs.existsSync(indexHtmlPath)) {
  const html = fs.readFileSync(indexHtmlPath, 'utf8');
  const matches = html.matchAll(/(?:src|href)="\/?(?:\.\/)?assets\/([^"]+\.(?:js|css))"/g);
  for (const m of matches) {
    eagerSet.add(m[1]);
  }
}

const allChunks = fs
  .readdirSync(assetsDir)
  .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
  .map((f) => {
    const buf = fs.readFileSync(path.join(assetsDir, f));
    return {
      name: f,
      bytes: buf.length,
      gzipBytes: zlib.gzipSync(buf).length,
      eager: eagerSet.has(f),
    };
  })
  .sort((a, b) => b.bytes - a.bytes);

const eagerChunks = allChunks.filter((f) => f.eager);
const lazyChunks = allChunks.filter((f) => !f.eager);

const sum = (list, key) => list.reduce((acc, item) => acc + item[key], 0);
const fmtKb = (b) => `${(b / 1024).toFixed(1)} KB`;
const printRow = (f) => {
  const tag = f.eager ? 'eager' : 'lazy ';
  console.log(
    `${fmtKb(f.bytes).padStart(10)}  ${fmtKb(f.gzipBytes).padStart(9)} gz  [${tag}]  ${f.name}`,
  );
};

console.log('STRIKEVECTOR Bundle Size Report');
console.log('------------------------------------------------------------------------');
for (const f of allChunks.slice(0, 14)) {
  printRow(f);
}
console.log('------------------------------------------------------------------------');
const eagerRaw = sum(eagerChunks, 'bytes');
const eagerGz = sum(eagerChunks, 'gzipBytes');
const lazyRaw = sum(lazyChunks, 'bytes');
const lazyGz = sum(lazyChunks, 'gzipBytes');
console.log(
  `${fmtKb(eagerRaw).padStart(10)}  ${fmtKb(eagerGz).padStart(9)} gz  EAGER COLD-BOOT (${eagerChunks.length} chunks)`,
);
console.log(
  `${fmtKb(lazyRaw).padStart(10)}  ${fmtKb(lazyGz).padStart(9)} gz  LAZY ON-DEMAND  (${lazyChunks.length} chunks)`,
);
console.log(
  `${fmtKb(eagerRaw + lazyRaw).padStart(10)}  ${fmtKb(eagerGz + lazyGz).padStart(9)} gz  TOTAL           (${allChunks.length} JS/CSS chunks)`,
);

const portraitDir = path.join(distDir, 'src', 'assets', 'images');
if (fs.existsSync(portraitDir)) {
  const portraits = fs
    .readdirSync(portraitDir)
    .filter((f) => f.startsWith('boss_portrait_') && /\.(jpg|jpeg|png|webp)$/i.test(f))
    .map((f) => fs.statSync(path.join(portraitDir, f)).size);
  if (portraits.length > 0) {
    const portraitTotal = portraits.reduce((a, b) => a + b, 0);
    console.log(
      `${fmtKb(portraitTotal).padStart(10)}                GALLERY PORTRAITS (${portraits.length} on-demand images)`,
    );
  }
}

const EAGER_GZIP_WARN_BYTES = 1200 * 1024;
if (eagerGz > EAGER_GZIP_WARN_BYTES) {
  console.warn(
    `[WARN] Eager cold-boot gzip payload (${fmtKb(eagerGz)}) exceeds ${fmtKb(EAGER_GZIP_WARN_BYTES)} soft budget.`,
  );
}

#!/usr/bin/env python3
"""
Zero-config live viewport for STRIKEVECTOR bespoke sprite candidate .ts files.
Usage:
    python preview_sprites.py
    python preview_sprites.py .preview/batch8-candidates
"""
import http.server
import os
import re
import socketserver
import subprocess
import sys
import tempfile
import webbrowser
from pathlib import Path

PORT = 4173
DEFAULT_DIR = ".preview/batch8-candidates"


def detect_exported_drawer(ts_path: Path) -> str | None:
    """Find the first exported function or const drawer name in a .ts file."""
    text = ts_path.read_text(encoding="utf-8", errors="ignore")
    m = re.search(r"export\s+(?:function|const)\s+([A-Za-z0-9_]+)", text)
    if m:
        return m.group(1)
    if re.search(r"export\s+default\b", text):
        return "__default__"
    return None


def build_bundle(target_dir: Path, out_js: Path) -> tuple[bool, str, int]:
    ts_files = sorted(
        f for f in target_dir.glob("*.ts") if not f.name.startswith("_")
    )
    if not ts_files:
        return False, f"No .ts files found in {target_dir}", 0

    imports = []
    entries = []
    for i, f in enumerate(ts_files):
        sym = detect_exported_drawer(f)
        if not sym:
            continue
        rel = os.path.relpath(f, out_js.parent).replace("\\", "/")
        if not rel.startswith("."):
            rel = "./" + rel
        alias = f"sprite_{i}"
        if sym == "__default__":
            imports.append(f'import {alias} from "{rel}";')
        else:
            imports.append(f'import {{ {sym} as {alias} }} from "{rel}";')
        entries.append(
            f'  {{ id: "{f.stem}", file: "{f.name}", fn: {alias} }}'
        )

    entry_ts = out_js.parent / "_viewport_entry.ts"
    entry_code = "\n".join(imports) + "\n\n" + (
        "const SPRITES = [\n"
        + ",\n".join(entries)
        + "\n];\n"
        + "window.__SPRITES__ = SPRITES;\n"
    )
    entry_ts.write_text(entry_code, encoding="utf-8")

    # Prefer local esbuild, fallback to npx esbuild
    local_esbuild = Path("node_modules/.bin/esbuild.cmd")
    if not local_esbuild.exists():
        local_esbuild = Path("node_modules/.bin/esbuild")
    cmd = (
        [str(local_esbuild)]
        if local_esbuild.exists()
        else ["npx", "--no-install", "esbuild"]
    )
    cmd += [
        str(entry_ts),
        "--bundle",
        "--format=iife",
        "--target=es2020",
        f"--outfile={out_js}",
        "--log-level=warning",
    ]

    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if res.returncode != 0:
            return False, res.stderr or res.stdout or "esbuild failed", len(entries)
    except FileNotFoundError:
        return False, "Could not find esbuild. Run `npm install` or make sure Node/npx is on PATH.", len(entries)

    return True, "", len(entries)


HTML_TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>STRIKEVECTOR Sprite Viewport</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    background: #0a0f1a; color: #e2e8f0;
  }
  header {
    position: sticky; top: 0; z-index: 10;
    display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
    padding: 10px 16px; background: #111827; border-bottom: 1px solid #1f2937;
  }
  header h1 { font-size: 14px; margin: 0 8px 0 0; color: #34d399; letter-spacing: 0.05em; }
  button, select {
    background: #1f2937; color: #e2e8f0; border: 1px solid #374151;
    padding: 4px 10px; border-radius: 6px; font-family: inherit; font-size: 12px; cursor: pointer;
  }
  button:hover { background: #374151; }
  button.active { background: #10b981; color: #062118; border-color: #34d399; font-weight: bold; }
  label { font-size: 12px; color: #94a3b8; display: flex; align-items: center; gap: 6px; }
  .grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 14px; padding: 16px;
  }
  .card {
    background: #0f172a; border: 1px solid #1e293b; border-radius: 10px;
    padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .card-head {
    display: flex; justify-content: space-between; align-items: baseline; font-size: 12px;
  }
  .card-head strong { color: #f8fafc; font-size: 13px; }
  .card-head span { color: #64748b; }
  .stage {
    background: #090e1a; border: 1px solid #1e293b; border-radius: 6px;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
    min-height: 220px;
  }
  canvas { image-rendering: pixelated; }
</style>
</head>
<body>
<header>
  <h1>STRIKEVECTOR VIEWPORT</h1>
  <div id="zooms">
    <button data-z="1">1×</button>
    <button data-z="2">2×</button>
    <button data-z="3" class="active">3×</button>
    <button data-z="4">4×</button>
    <button data-z="6">6×</button>
  </div>
  <button id="playBtn">Pause</button>
  <label>t: <input id="tSlider" type="range" min="0" max="6.28" step="0.01" value="0.13" /> <span id="tVal">0.13</span></label>
  <label><input id="guides" type="checkbox" checked /> Guides</label>
  <button id="reloadBtn">Reload (R)</button>
  <span id="meta" style="font-size:12px;color:#64748b;margin-left:auto;"></span>
</header>
<div id="app" class="grid"></div>
<script src="/bundle.js"></script>
<script>
const app = document.getElementById('app');
const meta = document.getElementById('meta');
const sprites = window.__SPRITES__ || [];
meta.textContent = `${sprites.length} sprites loaded`;

let zoom = 3;
let playing = true;
let t = 0.13;
let showGuides = true;

// Default neutral palette passed to drawers expecting (ctx, t, pal)
const DEFAULT_PAL = {
  primary: '#34d399', secondary: '#10b981', accent: '#facc15',
  primaryColor: '#34d399', secondaryColor: '#10b981', accentHex: '#facc15',
  body: '#34d399', dark: '#064e3b', light: '#a7f3d0', outline: '#0d111b', shiny: false
};

const cards = sprites.map(s => {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<div class="card-head"><strong>${s.id}</strong><span>${s.file}</span></div><div class="stage"></div>`;
  const cv = document.createElement('canvas');
  card.querySelector('.stage').appendChild(cv);
  app.appendChild(card);
  return { ...s, cv, ctx: cv.getContext('2d') };
});

function drawAll() {
  const baseW = 72, baseH = 72;
  for (const c of cards) {
    const w = baseW * zoom, h = baseH * zoom;
    if (c.cv.width !== w || c.cv.height !== h) {
      c.cv.width = w; c.cv.height = h;
    }
    const ctx = c.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(baseW / 2, baseH / 2 + 12);

    if (showGuides) {
      ctx.strokeStyle = 'rgba(244,63,94,0.35)';
      ctx.lineWidth = 1 / zoom;
      ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, 20); ctx.stroke();
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.strokeRect(-34, -40, 68, 66);
    }

    try {
      c.fn(ctx, DEFAULT_PAL, false, t);
    } catch (e) {
      ctx.restore();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#f87171';
      ctx.font = '11px monospace';
      ctx.fillText(String(e.message || e).slice(0, 32), 6, 16);
      ctx.restore();
      continue;
    }
    ctx.restore();
  }
}

document.querySelectorAll('#zooms button').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#zooms button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    zoom = Number(btn.dataset.z);
    drawAll();
  };
});

document.getElementById('playBtn').onclick = (e) => {
  playing = !playing;
  e.target.textContent = playing ? 'Pause' : 'Play';
};
const tSlider = document.getElementById('tSlider');
const tVal = document.getElementById('tVal');
tSlider.oninput = () => {
  playing = false;
  document.getElementById('playBtn').textContent = 'Play';
  t = Number(tSlider.value);
  tVal.textContent = t.toFixed(2);
  drawAll();
};
document.getElementById('guides').onchange = (e) => { showGuides = e.target.checked; drawAll(); };
document.getElementById('reloadBtn').onclick = async () => { await fetch('/rebuild'); location.reload(); };
window.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'r') document.getElementById('reloadBtn').click(); });

let last = performance.now();
function loop(now) {
  if (playing) {
    t = (t + (now - last) / 1000) % 6.283;
    tSlider.value = t.toFixed(2);
    tVal.textContent = t.toFixed(2);
  }
  last = now;
  drawAll();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>
"""


def main():
    target_dir = Path(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_DIR).resolve()
    if not target_dir.exists():
        print(f"Folder not found: {target_dir}")
        sys.exit(1)

    tmp_dir = Path(tempfile.mkdtemp(prefix="sv_viewport_"))
    bundle_js = tmp_dir / "bundle.js"

    ok, err, count = build_bundle(target_dir, bundle_js)
    if not ok:
        print("Build error:", err)
        sys.exit(1)
    print(f"Bundled {count} sprites from {target_dir}")

    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

        def do_GET(self):
            if self.path == "/rebuild":
                ok, err, _ = build_bundle(target_dir, bundle_js)
                self.send_response(200 if ok else 500)
                self.end_headers()
                self.wfile.write((err or "ok").encode("utf-8"))
                return
            if self.path.startswith("/bundle.js"):
                self.send_response(200)
                self.send_header("Content-Type", "application/javascript")
                self.end_headers()
                self.wfile.write(bundle_js.read_bytes())
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(HTML_TEMPLATE.encode("utf-8"))

    with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
        url = f"http://127.0.0.1:{PORT}/"
        print(f"Viewport running at {url}  (Press Ctrl+C to stop)")
        webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
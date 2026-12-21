#!/usr/bin/env python3
"""
Clean, stateless batch loop for generating bespoke Vectormon sprites via Strata.
Runs completely independently of VS Code so you can inspect progress live in
preview_sprites.py without interrupting the model.

Interactive keys (press anytime in this terminal window):
    s = Show status (completed batches, files written, elapsed time)
    p = Toggle pause AFTER the current batch finishes
    q = Graceful stop AFTER the current batch finishes
    x = Abort immediately
"""
import json
import msvcrt
import re
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

# ─── Config ───────────────────────────────────────────────────────────────────
STRATA_URL = "http://127.0.0.1:8080/v1/chat/completions"
API_KEY = "sk-strata-r2mcwDDIW41iA-PCOA8WeaYlTe0xlLIb"
MODEL = "qwen4-35b-a3b-ud-q4_k_m"
OUT_DIR = Path(".preview/batch8-candidates")
TOTAL_BATCHES = 4       # 4 batches × 3 sprites = 12 sprites max
SPRITES_PER_BATCH = 3
TEMPERATURE = 0.7
MAX_TOKENS = 42000
TIMEOUT_SEC = 600

BT = "`" * 3

# Optional: list of specific species IDs to generate (in order).
# Leave empty [] to let the model pick remaining procedural-only species.
QUEUE_IDS: list[str] = []

# Shared state controlled by keyboard listener
stop_after_current = threading.Event()
abort_now = threading.Event()
paused = threading.Event()
state_lock = threading.Lock()
status = {
    "batch": 0,
    "state": "idle",
    "saved": [],
    "started_at": time.time(),
    "batch_started_at": time.time(),
}


def load_context_snippets() -> str:
    """Read _shared.ts and brief signatures from recent batches for API accuracy."""
    parts = []
    shared = OUT_DIR / "_shared.ts"
    if shared.exists():
        text = shared.read_text(encoding="utf-8", errors="ignore")[:4500]
        parts.append(f"### {shared}\n{BT}ts\n{text}\n{BT}")
    for ref in ("src/game/vectormonSpritesBatch6.ts", "src/game/vectormonSpritesBatch7.ts"):
        p = Path(ref)
        if p.exists():
            text = p.read_text(encoding="utf-8", errors="ignore")[:3000]
            parts.append(f"### {ref} (excerpt)\n{BT}ts\n{text}\n{BT}")
    return "\n\n".join(parts)


def existing_ids() -> set[str]:
    if not OUT_DIR.exists():
        return set()
    return {f.stem for f in OUT_DIR.glob("*.ts") if not f.name.startswith("_")}


def build_prompt(batch_num: int, already_done: set[str], target_ids: list[str]) -> str:
    context = load_context_snippets()
    target_line = (
        f"Generate drawers for these EXACT {len(target_ids)} IDs: {', '.join(target_ids)}."
        if target_ids
        else f"Pick {SPRITES_PER_BATCH} NEW procedural-only species IDs NOT already in: {', '.join(sorted(already_done)) or '(none)'}."
    )
    return (
        f"Create EXACTLY {SPRITES_PER_BATCH} high-quality bespoke Vectormon sprite `.ts` files.\n"
        f"Batch {batch_num} of {TOTAL_BATCHES}.\n\n"
        f"{target_line}\n\n"
        "STRICT QUALITY & FORMAT RULES:\n"
        "- Output ONLY fenced code blocks, one per file, in this EXACT format so the script can save them automatically:\n"
        f"{BT}ts filename=<id>.ts\n"
        "...full TypeScript drawer code...\n"
        f"{BT}\n"
        "- Match the exact signature: `export const draw<PascalName>: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => { ... }`\n"
        "- Import types/helpers from `./_shared` (`groundShadow`, `glow`, `metalBox`, `vbox`, `ell`, `poly`, `px`, `adj`, `mix`).\n"
        "- NO generic boxy humanoids with flat props slapped on. Every sprite needs a unique silhouette, tapered/layered geometry, clear 1× readability, crisp `#0d111b` outlines, env-mapped metallic/specular shading, emissive highlights, and smooth phase animation (`t`).\n"
        "- Bbox `68×66`, bottom-center anchor `(0,26)`, full `pal.shiny` and `isBack` support.\n"
        "- Do NOT write any prose explanations outside the code blocks.\n\n"
        f"REFERENCE ENGINE CONTEXT:\n{context}\n"
    )


def call_strata(prompt: str) -> str:
    """Stateless single-turn request — 0% leftover context every batch."""
    payload = {
        "model": MODEL,
        "messages": [
            {
                "role": "system",
                "content": "You are an expert pixel/voxel canvas sprite engineer for STRIKEVECTOR. Output only clean TypeScript code blocks using the exact filename=<id>.ts header requested.",
            },
            {"role": "user", "content": prompt},
        ],
        "temperature": TEMPERATURE,
        "max_tokens": MAX_TOKENS,
        "stream": False,
    }
    headers = {"Content-Type": "application/json"}
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"

    req = urllib.request.Request(
        STRATA_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT_SEC) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data["choices"][0]["message"]["content"]


def save_code_blocks(response_text: str) -> list[str]:
    """Extract fenced ts filename=<id>.ts blocks and write them to OUT_DIR."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pattern = re.compile(
        BT + r"(?:ts|typescript)\s+filename=([a-zA-Z0-9_\-]+\.ts)\s*\n(.*?)" + BT,
        re.DOTALL,
    )
    saved = []
    for fname, code in pattern.findall(response_text):
        fname = Path(fname).name
        if fname.startswith("_"):
            continue
        out_path = OUT_DIR / fname
        out_path.write_text(code.strip() + "\n", encoding="utf-8")
        saved.append(fname)
    return saved


def print_status():
    with state_lock:
        elapsed = int(time.time() - status["started_at"])
        b_elapsed = int(time.time() - status["batch_started_at"])
        print(
            f"\n[STATUS] Batch {status['batch']}/{TOTAL_BATCHES} | "
            f"State: {status['state']} | "
            f"Current batch: {b_elapsed}s | Total: {elapsed}s | "
            f"Saved ({len(status['saved'])}): {', '.join(status['saved'][-10:]) or 'none'}"
        )
        if paused.is_set():
            print("         (Paused flag ON — will pause after current batch finishes)")
        if stop_after_current.is_set():
            print("         (Graceful stop ON — will exit after current batch finishes)")


def keyboard_listener():
    """Non-blocking Windows console key reader (s / p / q / x)."""
    while not abort_now.is_set():
        if msvcrt.kbhit():
            ch = msvcrt.getwch().lower()
            if ch == "s":
                print_status()
            elif ch == "p":
                if paused.is_set():
                    paused.clear()
                    print("\n[CONTROL] Resumed.")
                else:
                    paused.set()
                    print("\n[CONTROL] Will PAUSE after current batch finishes (press p again to resume).")
            elif ch == "q":
                stop_after_current.set()
                print("\n[CONTROL] Graceful stop armed — will exit after current batch finishes.")
            elif ch == "x":
                abort_now.set()
                print("\n[CONTROL] Immediate abort requested.")
                break
        time.sleep(0.1)


def main():
    print(f"=== STRIKEVECTOR Sprite Batch Loop ({TOTAL_BATCHES}×{SPRITES_PER_BATCH}) ===")
    print(f"Endpoint: {STRATA_URL} | Model: {MODEL}")
    print(f"Output:   {OUT_DIR.resolve()}")
    print("Keys: [s] status  [p] pause/resume after batch  [q] quit after batch  [x] abort now\n")

    t_keys = threading.Thread(target=keyboard_listener, daemon=True)
    t_keys.start()

    for b in range(1, TOTAL_BATCHES + 1):
        if abort_now.is_set() or stop_after_current.is_set():
            break

        while paused.is_set() and not abort_now.is_set() and not stop_after_current.is_set():
            with state_lock:
                status["state"] = "paused"
            time.sleep(0.25)

        if abort_now.is_set() or stop_after_current.is_set():
            break

        start_idx = (b - 1) * SPRITES_PER_BATCH
        target_ids = QUEUE_IDS[start_idx : start_idx + SPRITES_PER_BATCH] if QUEUE_IDS else []
        already = existing_ids()

        with state_lock:
            status["batch"] = b
            status["state"] = "generating"
            status["batch_started_at"] = time.time()

        print(f"[Batch {b}/{TOTAL_BATCHES}] Sending fresh 0%-context request to Strata...")
        prompt = build_prompt(b, already, target_ids)

        try:
            reply = call_strata(prompt)
        except urllib.error.URLError as e:
            print(f"[Batch {b}] Connection/HTTP error: {e}")
            break
        except Exception as e:
            print(f"[Batch {b}] Error: {e}")
            break

        if abort_now.is_set():
            print(f"[Batch {b}] Aborted before writing files.")
            break

        saved = save_code_blocks(reply)
        with state_lock:
            status["saved"].extend(saved)
            status["state"] = "saved"

        print(f"[Batch {b}/{TOTAL_BATCHES}] Saved {len(saved)} file(s): {', '.join(saved) or '(none matched format!)'}")
        print("            -> Press R in preview_sprites.py to inspect them live.")

    abort_now.set()
    print_status()
    print("=== Loop finished ===")


if __name__ == "__main__":
    main()
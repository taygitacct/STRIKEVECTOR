# STRIKEVECTOR — `.glb` 3D Boss Model Specification & Drop-In Rules

> Applies to the selective 3D finale boss overlay (`src/rendering/Finale3DBossLayer.ts` and `src/rendering/finale3DBossManifest.ts`).  
> Non-finale roster entries remain on procedural 2D/2.5D vector rigs (or optional Blender-baked Tier 3/4 sprite atlases) so web, itch.io, and desktop bundles stay fast and small.

---

## 1. Where Models Live & Auto-Upgrade Behavior

Drop exported binary glTF 2.0 files into:

```text
public/assets/models/<id>.glb
```

Currently registered showcase slots:

| Boss | File Path | Catalog IDs | Max Triangles | Max File Size |
| :--- | :--- | :--- | :---: | :---: |
| **Master Hand** | `public/assets/models/master_hand.glb` | `nin_boss_master_hand`, `master_hand` | `18,000` | `2.5 MB` |
| **Chaos Zero** | `public/assets/models/chaos_zero.glb` | `sg_boss_chaos_zero`, `chaos_zero` | `22,000` | `3.0 MB` |
| **Malakor, Soul of Cinder** | `public/assets/models/malakor_soul_of_cinder.glb` | `ds_malakor`, `malakor_soul_of_cinder` | `28,000` | `3.5 MB` |
| **Knight Artorias** | `public/assets/models/ds_artorias.glb` | `ds_artorias`, `artorias` | `24,000` | `3.0 MB` |
| **Bowser, King of the Koopas** | `public/assets/models/bowser.glb` | `nin_boss_bowser`, `bowser` | `24,000` | `3.0 MB` |
| **Cyberdemon** | `public/assets/models/cyberdemon.glb` | `dm_boss_cyberdemon`, `cyberdemon` | `26,000` | `3.2 MB` |
| **Adam Smasher** | `public/assets/models/adam_smasher.glb` | `cp_boss_smasher`, `adam_smasher` | `26,000` | `3.2 MB` |

**Zero-404 Runtime Contract:**
- Every boss already ships with a multi-part procedural Three.js 3D rig (`src/rendering/finale3DBossModels.ts`).
- When a finale encounter begins, `Finale3DBossLayer` issues a quiet `HEAD` probe against `./assets/models/<id>.glb` (relative path so `base=./` works identically on Web, itch.io, and Electron `file://` builds).
- If the file is present, it is loaded with `GLTFLoader`, auto-normalized to bottom-center `(0, 0, 0)`, scaled to `baseWorldHeight`, wired to `THREE.AnimationMixer`, and swapped in seamlessly.
- If the file is absent or invalid, the procedural 3D rig stays active with zero console errors or stalls.

---

## 2. Coordinate System, Orientation & Scale

| Rule | Requirement |
| :--- | :--- |
| **Format** | Single self-contained binary **glTF 2.0 (`.glb`)** — no external `.bin` or image files. |
| **Up Axis** | `+Y` up (Blender's glTF exporter handles Blender `+Z` up conversion automatically when `+Y Up` is checked). |
| **Front Facing** | Model faces `+Z` in rest pose. The runtime rotates yaw slightly toward `+X` / `-X` based on the boss's 2D `facing` value (`±1`). |
| **Pivot / Origin** | **Bottom-center `(0, 0, 0)`** — feet / lowest geometry resting on `Y = 0`, centered horizontally on `X = 0, Z = 0`. *(The runtime also re-centers bounding boxes defensively, but authoring at bottom-center keeps bone/VFX offsets accurate.)* |
| **Scale** | Apply Scale (`Ctrl+A → Scale`) before export so root transform is `(1, 1, 1)`. Ideal authored height is `2.5–3.2` meters (units). |
| **Hitbox Ownership** | **2D physics in `src/game/engine.ts` are always authoritative.** The 3D `.glb` is strictly a visual mirror synced to `worldToScreen(boss.x, boss.y)`. Do not embed gameplay colliders in the `.glb`. |

---

## 3. Hard Performance & Packaging Budgets

These caps match `FINALE_3D_GLB_LIMITS` in `src/rendering/finale3DBossManifest.ts` and are enforced by `node scripts/check-3d-models.mjs`:

| Budget | Target | Hard Max | Why |
| :--- | :---: | :---: | :--- |
| **Triangles** | `≤ 12,000` | `18k–28k` (per boss table) | Maintains 60+ FPS alongside PixiJS v8 Radiance Cascades GI |
| **File Size** | `≤ 1.8 MB` | `2.5–3.5 MB` (per boss table) | Keeps itch.io / PWA / desktop downloads snappy |
| **Materials / Primitives** | `≤ 4` | `8` materials / `12` draw calls | Minimizes WebGL2 shader/state switches per frame |
| **Textures** | `512×512`–`1024×1024` | `1024×1024` | Use packed ORM (`AO`/`Roughness`/`Metalness`) to save VRAM |
| **Bones / Joints** | `≤ 36` | `64` | Avoids uniform buffer limits on integrated GPUs & Electron VMs |
| **Compression** | **Uncompressed or Meshopt** | **No Draco / KTX2 CDN decoders** | App must stay 100% offline-capable on itch.io, Electron `file://`, and PWA without external WASM fetches |

---

## 4. Materials & PBR Conventions

- Use **glTF 2.0 Metallic-Roughness (`Principled BSDF`)** only. Custom Blender shader nodes, Geometry Nodes modifiers, and procedural noise **must be baked to textures or flat PBR factors** before export.
- **Color space:**
  - Base Color (`map`) and Emissive (`emissiveMap`) → **sRGB** (embedded PNG or WebP).
  - Normal (`normalMap`, OpenGL `+Y`), Roughness, Metalness, AO → **Linear / Non-Color**.
- **Contrast:** Keep adjacent armor/skin/cloth materials separated by at least `0.25` roughness or clear metalness contrast so the runtime `RoomEnvironment` PBR lighting pops.
- **Transparency:** Avoid `KHR_materials_transmission` (triggers an expensive extra WebGL render pass). For aquatic/crystal bosses like *Chaos Zero*, use standard alpha blending (`alphaMode: BLEND`) with `depthWrite: false` on the outer shell only, keeping opaque inner cores cleanly sorted.
- **Emissive accents:** Bake runes, visors, molten seams, and energy cores into the emissive channel. Remember that South Park mode and **Reduced Flashing** bypass the 3D overlay entirely, so emissive highlights are safe for the default high-impact showcase.

---

## 5. Standardized Animation Clips & Anchor Nodes

Name glTF animation clips **lowercase** so `Finale3DBossLayer` maps them automatically from 2D fighter states:

| Clip Name | Triggered By | Loop Behavior |
| :--- | :--- | :--- |
| `idle` | Standing, floating, moving, fallback | Looping |
| `windup` | `windupTimer > 0` / `windup` telegraph | Play once / hold |
| `attack` | `light1`, `light2`, `light3`, `heavy`, `special`, `riposte`, `powerup` (+ legacy `attack`, `attack1`, `attack2`, `slash`, `shoot`, `bossCombo`) | Play once |
| `slam` | `airSlam` (+ legacy `slam`, `bossSlam`, `ground_pound`) | Play once |
| `hitstun` | `hitstunTimer > 0` / `hitstun` | Play once |
| `stagger` | `staggerTimer > 0` / `staggered` poise break | Looping / sway |

*Missing clips degrade gracefully to `idle` rather than crashing.*

### Recommended Anchor Node Names

Keeping these empty/bone names lets future VFX attach cleanly:
- **`master_hand`:** `PalmRoot`, `WristCuff`, `IndexTip`, `SigilRing`
- **`chaos_zero`:** `CoreBrain`, `TorsoGel`, `CrownCrest`, `AuraRing`
- **`malakor_soul_of_cinder`:** `HelmCrown`, `ChestCore`, `CoiledSword`, `CapeRoot`
- **`ds_artorias`:** `HelmPlume`, `ChestCuirass`, `AbyssGreatsword`, `CapeRoot`
- **`bowser`:** `ShellRoot`, `HeadJaw`, `FlameCore`, `SpikedCollar`
- **`cyberdemon`:** `HornCrown`, `ChestReactor`, `RocketCannon`, `CyberLeg`
- **`adam_smasher`:** `OpticHead`, `BallisticTorso`, `MissilePod`, `AutocannonArm`

*Tip: You can drag and drop any local `.glb` file directly into the **Boss Gallery → 3D / .GLB Model** viewer to preview it under STRIKEVECTOR's exact `RoomEnvironment` PBR lighting and check triangle/draw-call/material/bone/size budgets before committing.*

---

## 6. Blender Export Checklist

1. Apply all transforms (`Ctrl+A → All Transforms`), ensure `Y = 0` at bottom-center.
2. Triangulate or verify clean quad topology; remove hidden interior faces and unused vertex colors.
3. Pack textures as embedded PNG/WebP (`≤ 1024×1024`), maximum 100% power-of-two dimensions (`512`, `1024`).
4. In Blender: **File → Export → glTF 2.0 (`.glb`)**:
   - Format: **glTF Binary (`.glb`)**
   - Include: **Selected Objects** (mesh + armature only; exclude cameras/lights!)
   - Transform: **+Y Up** checked
   - Data → Mesh: **Apply Modifiers**, **UVs**, **Normals**, **Tangents** (if normal-mapped)
   - Data → Material: **Export**
   - Data → Compression: **Unchecked** (no Draco!)
   - Animation: **Animation** checked, **Group by NLA Track** (named `idle`, `windup`, `attack`, `slam`, `hitstun`, `stagger`), **Always Sample Animations** enabled at `30 fps`.
5. Run the automated validator before committing:

```bash
node scripts/check-3d-models.mjs
```

Fix any `[INVALID]` or `[ERROR]` lines before shipping.

---

## 7. Adding a New 3D Set-Piece Boss

1. Add the boss ID and budgets to `FINALE_3D_BOSS_SPECS` in `src/rendering/finale3DBossManifest.ts`.
2. Add a matching procedural composite builder in `src/rendering/finale3DBossModels.ts` (8–12+ sculpted parts, varied PBR roughness/metalness) so the game works immediately with zero external asset dependency.
3. Add the unit test assertions in `src/rendering/finale3DBossManifest.test.ts`.
4. Optionally drop `public/assets/models/<id>.glb` and verify with `node scripts/check-3d-models.mjs`.

*Keep 3D overlays strictly reserved for 2–4 colossal set-piece encounters so bundle size, GPU memory, and WebGL context pressure remain low.*

---

## 8. Desktop Packaging Assessment: Stay on Electron or Migrate?

**Verdict: Stay on Electron for now — do not migrate yet.**

Adding Three.js for 2–3 finale bosses does **not** require leaving Electron:

| Option | Pros | Cons for STRIKEVECTOR |
| :--- | :--- | :--- |
| **Electron 45 (Current — Recommended)** | Ships a pinned Chromium WebGL2 engine so PixiJS v8 Radiance Cascades + Three.js render identically on every Windows/Linux/macOS GPU; working borderless/resolution IPC (`electron/main.cjs`), single-instance lock, `package:exe` & `package:win` already built and hardened. | Larger installer (`~85–110 MB`) and higher idle RAM (`~150–250 MB`). |
| **Tauri v2** | Tiny installer (`~8–15 MB`), lower idle RAM, Rust backend. | Relies on OS WebView (**WebView2 / WebKitGTK / WKWebView**): shader edge cases differ per OS (especially macOS WKWebView and Linux WebKitGTK WebGL2 performance/transparency stacking), plus requires installing a Rust toolchain and rewriting `electron/main.cjs` + `preload.cjs` IPC & packaging scripts. |
| **Neutralino / Web+PWA** | Very small bundle / zero installer (we already ship `public/manifest.webmanifest` + `public/sw.js`). | Same OS WebView fragmentation as Tauri, weaker controller/display-resolution control. |

**When to revisit Tauri v2:** Only if installer size (`~100 MB` vs `~12 MB`) or Steam Deck / low-RAM idle footprint becomes a concrete shipping blocker *after* the game's core content and `.glb` models are locked — and even then, keep the exact same Vite `base=./` build output so a Tauri shell can wrap `dist/` without touching game code.

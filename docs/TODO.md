# STRIKEVECTOR — TODO & Next Upgrades Backlog

> Living backlog created **2026-12-19** after completing the original master plan.
> Completed planning & upgrade logs have been archived to [`docs/completed/`](./completed/):
> - `docs/completed/ACTION-PLAN.md` *(Priority Top 3, Sections 1.1–1.7, 2.1–2.7, 3.1–3.8)*
> - `docs/completed/current-upgrade.md`
> - `docs/completed/upgrades-changelog.md`
> - `docs/completed/visual-lighting-spec/` *(completed PixiJS v8 lighting, GI, and three-channel asset specs)*

---

## Status Legend
- `[x]` Complete & verified
- `[~]` In progress
- `[ ]` Proposed / ready to pick up
- `[!]` Deferred / waiting on external setup (e.g. hosting)

---

## 1. Interactive Training Lab Upgrades
**Status:** `[x]` Complete · **Impact:** High · **Effort:** Medium
**Files:** `src/components/BossTrainingLab.tsx`, `src/game/trainingLabLogic.ts`, `src/game/trainingLabLogic.test.ts`, `src/components/BossGalleryModal.tsx`, `src/App.tsx`, `src/rendering/Finale3DBossViewer.tsx`
- [x] **Real Boss AI / Attack Practice:** Added *Sandbox*, *Parry Practice* (`F`), and *Dodge Timing* (`Shift`) modes with telegraphed boss `windup` rings, archetype-scaled movesets (`buildLabBossMoveset`), `PERFECT PARRY!` / `PERFECT DODGE!` evaluation (`evaluateLabDefenseTiming`), boss stagger, and parry/dodge/streak counters.
- [x] **Customizable Player Loadout:** Added live selectors for **Fighter Skin** (Default Striker, all 4 matte South Park Boys, and lead heroes across all 19 Themed Universes), **Melee Weapon** (10), **Ranged Weapon** (8), and **Transformation Tier I–X** (auto-disabled on South Park skins) with an **SFX** button to audition every tier's new anime transformation sound.
- [x] **3D Boss Toggle:** Added a `2D Rig / 3D .GLB` toggle for the 7 flagship 3D bosses inside the lab viewport synced live to the boss's `idle`/`windup`/`attack`/`slam`/`hitstun`/`stagger` action state.
- *Notes:* Pure timing, loadout tuning, and 3D clip mapping rules covered by `src/game/trainingLabLogic.test.ts`.

---

## 2. Unified In-Game Boss Rigs Across All Modes
**Status:** `[x]` Complete · **Impact:** Very High · **Effort:** Medium
**Shared Adapter:** `src/rendering/canvas2dRigAdapter.ts` (`RigCache` + `drawRigToCanvas`, rendering all 324+ Creator, Dark Souls, matte South Park paper cutout, and Themed Universe bosses directly via `src/game/rig.ts`)
- [x] **Vector Chess** (`src/components/VectorChessShell.tsx`) — Replaced generic circle tokens on both prep and battle boards with live animated in-game boss rigs reacting with `light1`, `special`, `hitstun`, star scaling, caller `globalAlpha` fade-out on defeat, and fallback monogram safety.
- [x] **Be the Boss** (`src/components/BossPlayShell.tsx`) — Replaced placeholder boss and hero shapes with real playable Vault boss rigs and distinct Scout/Knight/Champion rigs, including Phase II enrage scaling, white hit flash, and South Park cardboard flap knockback wobble.
- [x] **Draft Arena** (`src/components/DraftArenaShell.tsx`) — Replaced abstract stick fighters in the Bo3 combat canvas with live animated Blue/Red Striker rigs (`run`/`dash`/`jump`/`fall`/`light1`/`hitstun`) respecting `reducedFlashing`.
- [x] **Rhythm Boss Duel** (`src/components/RhythmBossShell.tsx`) — Added flanking beat-reactive live boss rig (left wing) and Striker rig (right wing) reacting to `PERFECT`/`GREAT`/`GOOD` hits (`hitstun` + white flash) and `MISS` (`heavy` boss taunt) without restarting the song timer (`selectedEntryRef`).
- *Notes:* Zero additive glow on South Park cutouts (strict matte paper rule). `drawRigToCanvas` now preserves caller `ctx.globalAlpha` when compositing HiDPI scratch layers.

---

## 3. Boss Gallery Polish
**Status:** `[x]` Complete · **Impact:** Medium · **Effort:** Low–Medium
**Files:** `src/components/BossGalleryModal.tsx`, `src/components/BossGalleryPortrait.tsx`, `src/rendering/Finale3DBossViewer.tsx`, `src/game/bossGalleryHelpers.ts`, `src/game/bossGalleryHelpers.test.ts`
- [x] **Pose / Action Picker:** Added action buttons (`Idle`, `Attack`, `Windup`, `Powerup`, `Staggered`) inside the enlarged picture frame driving live rig poses (`computePoseFrameState`) and synced 3D clip playback (`mapGalleryPoseTo3DClip`) while keeping South Park cutouts strictly matte.
- [x] **Side-by-Side Comparison:** Added a `Compare` view for bosses with multiple representations (`Rig vs Oil`, `Rig vs 3D`, `Oil vs 3D` for 3-way flagship exhibits like *Adam Smasher* and *Cyberdemon*) paired with compact frameless 3D turntables.
- [x] **Trading Card Snapshot Export:** Added one-click `Export Card` download rendering a framed `750×1050` PNG card (accession number, boss portrait/oil art, pose badge, catchphrase quote, defeats, theme score, and matte styling for South Park) with offscreen rig fallback.
- *Notes:* Pure helpers and filename/wrapping rules covered by `src/game/bossGalleryHelpers.test.ts`.

---

## 4. 3D & `.GLB` Flagship Pipeline Expansion
**Status:** `[~]` In Progress (Code Complete; custom `.glb` assets optional) · **Impact:** High · **Effort:** Medium–High
**Files:** `src/rendering/finale3DBossManifest.ts`, `src/rendering/finale3DBossModelsExtra.ts`, `src/rendering/finale3DBossModelsFinale.ts`, `src/rendering/finale3DBossModelsBatch2.ts`, `src/rendering/Finale3DBossLayer.ts`, `scripts/check-3d-models.mjs`
- [x] Expanded the 3D flagship roster from **7 → 10 → 14** bosses with multi-part procedural PBR rigs: *Frieza (100% Final Form)*, *Dr. Ivo Eggman*, *Lord Hades*, and *Muzan Kibutsuji* joining *Ryomen Sukuna*, *The Hollow Knight*, *Metal Sonic*, *Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, and *Adam Smasher*.
- [x] Added zero-GC **3D Phase II enrage shockwave ring, vertical energy pillar burst, and decaying camera shake** hooks inside `Finale3DBossLayer.ts` (auto-firing when crossing 50% HP and on `slam` impacts, plus public `triggerEnrageVfx()`).
- [ ] Drop custom Blender `.glb` exports into `public/assets/models/<id>.glb` and validate with `npm run check:models` + live drag-and-drop preview inside **Boss Gallery → 3D / .GLB**.
- *Notes:* See `docs/GLB-3D-MODEL-SPEC.md` for clip triggers, triangle budgets, and anchor node naming.

---

## 5. Expand Bespoke Vectormon 1:1 Pixel Sprites
**Status:** `[x]` Complete (`127` sprites — `197` remaining in `VECTORMON_DEX`!) · **Impact:** Medium · **Effort:** Medium
**Files:** `src/game/vectormonSprites.ts`, `src/game/vectormonSpritesExtra.ts`, `src/game/vectormonSpritesExpansion.ts`, `src/game/vectormonSpritesBatch4.ts`, `src/game/vectormonSpritesBatch5.ts`, `src/game/vectormonSprites.test.ts`
- [x] Expanded **52 → 77** (Batch 3) across Hazbin Hotel, Xbox/PlayStation/Nintendo, Hollow Knight, Hades, JJK, Demon Slayer, Chainsaw Man, Bleach, JoJo, DOOM, One Piece, and South Park.
- [x] Expanded **77 → 102** (Batch 4, 100-sprite milestone!) with 25 more fan-favorite Creators, VTubers, Dark Souls bosses, and matte-paper South Park legends.
- [x] Expanded **102 → 127** (Batch 5) across Dragon Ball Super/GT, One Piece, PlayStation/Xbox legends, The Matrix, Cyberpunk 2077, and Streets of Rage.
- *Notes:* `vectormonSprites.test.ts` enforces `>= 127`, pack sizes of `25` each, zero cross-pack overlap, and zero dead keys against `VECTORMON_DEX`.

---

## 6. Playtest & Game-Feel Polish Pass
**Status:** `[x]` Complete · **Impact:** High · **Effort:** Medium
**Files:** `src/game/gamepadHaptics.ts`, `src/game/gamepadHaptics.test.ts`, `src/lib/gamepadMenuNav.ts`, `src/game/engine.ts`, `src/components/BossTrainingLab.tsx`, `src/components/CoreSiegeShell.tsx`, `src/components/BossPlayShell.tsx`, `src/components/RhythmBossShell.tsx`, `src/components/DraftArenaShell.tsx`, `src/components/VectorBrawlShell.tsx`, `src/components/VectorChessShell.tsx`, `src/components/VectormonShell.tsx`, `src/components/VectormonPvpShell.tsx`, `src/game/coreSiegeLogic.ts`, `src/game/vectorChessLogic.ts`, `src/game/draftArenaLogic.ts`
- [x] **Mobile / Touch Controls:** Added `touch-none select-none` across 9 interactive canvases, enlarged touch tap targets (`min-h-[40–52px]`, `touch-manipulation`), and added safe-area bottom padding (`env(safe-area-inset-bottom)`) on `CoreSiegeShell`, `BossPlayShell`, `RhythmBossShell`, and `BossTrainingLab`.
- [x] **Gamepad Menu Navigation & Rumble:** Added pure `gamepadHaptics.ts` (`RUMBLE_PRESETS`, throttling, `reducedMotion` guard), subtle rumble hooks on **parries / crits / overcrits** in `engine.ts`, **parries / dodges / crits / awaken** in `BossTrainingLab`, and soft `ui_tick` pulses inside `gamepadMenuNav.ts`. Enabled spatial D-pad overlays (`data-sv-menu-overlay="true"`) on `CoreSiegeShell` lobby/gameover, `RhythmBossShell` song select, and `VectorBrawlShell` setup (joining existing Gallery, Training Lab, Arena Forge, and Vector Chess overlays).
- [x] **Per-Mode Balance & Difficulty Tuning:** Capped late-game **Core Siege** boss HP multiplier at `8.5×` (preventing runaway Wave 12+ HP sponges), smoothed **Vector Chess** 3v3 Round 2 wave count (`2` units through Round 2), and added optional seeded RNG variety to **Draft Arena** AI ban/pick decisions (`DraftArenaShell` passes `Math.random`).

---

## External / Deferred Items
- `[!]` **Section 3.4 — Deploy `firestore.rules`:** Intentionally deferred until hosting is ready (documented in `docs/completed/ACTION-PLAN.md`).

---

## Work Log
### 2026-12-19 — Archived Completed Docs & Started Option 2
- Moved `current-upgrade.md`, `upgrades-changelog.md`, and `docs/ACTION-PLAN.md` into `docs/completed/`.
- Created `docs/IDEAS.md` with structured notations and status tracking.
- Completed **Option 2** (*Unified In-Game Boss Rigs Across All Modes*): added `RigCache`, optional hero overrides, and `globalAlpha` preservation to `src/rendering/canvas2dRigAdapter.ts`, and wired live rigs into `VectorChessShell.tsx`, `BossPlayShell.tsx`, `DraftArenaShell.tsx`, and `RhythmBossShell.tsx`.
- Verified: `15/15` unit tests passing (`canvas2dRigAdapter`, `vectorChessLogic`, `bossPlayLogic`, `draftArenaLogic`), `compile_applet` build OK, `lint_applet` (`tsc --noEmit`) 0 errors, and dev server returning HTTP `200`.

### 2026-12-19 — Completed Option 3: Boss Gallery Polish
- Added pure helpers and unit tests in `src/game/bossGalleryHelpers.ts` & `src/game/bossGalleryHelpers.test.ts` (`computePoseFrameState`, `mapGalleryPoseTo3DClip`, `getGalleryComparePairs`, `sanitizeExportFilename`, `wrapCardLines`, and `exportBossTradingCardPng`).
- Updated `src/components/BossGalleryPortrait.tsx` with live `pose` animation support (`Idle`, `Attack` combo cycle, `Windup`, `Powerup`, `Staggered`) respecting South Park zero-glow rules and exposing canvas/image refs via `onMediaRef`.
- Added optional `compact` (3:4 frameless turntable) and `externalClip` sync props to `src/rendering/Finale3DBossViewer.tsx`.
- Wired **Pose / Action Picker**, **Side-by-Side Compare** (`Rig vs Oil`, `Rig vs 3D`, `Oil vs 3D`), and one-click **Export Card** (`750×1050` PNG trading card download with offscreen rig fallback) into `src/components/BossGalleryModal.tsx`.
- Synced `CHANGELOG.md`, `AGENTS.md`, and `README.md`.
- Verified: `13/13` targeted tests passing (`bossGalleryHelpers`, `canvas2dRigAdapter`, `finale3DBossManifest`), `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

### 2026-12-19 — Anime DBZ Transformation Audio & Option 1: Interactive Training Lab Upgrades
- **Anime DBZ Transformation Audio:** Created `src/game/transformAudioProfile.ts` (+ `transformAudioProfile.test.ts`) and upgraded `AudioEngine.playTransformationAwaken(tier)` in `src/game/audio.ts` with 6 layered synthesis components: LFO-fluttering bandpass aura noise roar, dual detuned rising ki swell, optional Kaioken jet-scream whistle, explosive sub-bass + noise ignition shatter, stereo bio-electric lightning arcs (`SSJ1–3`/`God`/`UI`/`Omni`), harmonic chord beds, and crystalline bell chimes for *Ultra Instinct* / *Prism God* / *Omni Ascendant*.
- Completed **Option 1** (*Interactive Training Lab Upgrades*): added `src/game/trainingLabLogic.ts` (+ `trainingLabLogic.test.ts`) and upgraded `src/components/BossTrainingLab.tsx` with *Sandbox / Parry Practice / Dodge Timing* boss attack AI, telegraphed `windup` rings, full player loadout pickers (Core/South Park/19 Themed hero skins, 10 melee, 8 ranged, Transformation Tiers I–X + **SFX** audition button), and a synced `2D Rig / 3D .GLB` toggle for the 7 flagship 3D bosses.
- Wired `onPlayTransformSfx` through `src/components/BossGalleryModal.tsx` and `src/App.tsx`; synced `CHANGELOG.md`, `AGENTS.md`, and `README.md`.
- Verified: `17/17` targeted tests passing (`transformAudioProfile`, `trainingLabLogic`, `audioDynamic`, `bossGalleryHelpers`), `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

### 2026-12-19 — Completed Option 5: Bespoke Vectormon 1:1 Pixel Sprite Expansion (Batch 3)
- Created `src/game/vectormonSpritesExpansion.ts` adding **25** new hand-crafted 1:1 pixel sprites (`52 → 77` total bespoke sprites): *Adam* & *Vox* (Hazbin Hotel), *Tartarus*, *Atriox* & *General RAAM* (Xbox), *Zeus* & *Father Gascoigne* (PlayStation), *The Radiance* & *Grimm* (Hollow Knight), *Chronos* (Hades), *Mahito* & *Jogo* (Jujutsu Kaisen), *Kokushibo* & *Akaza* (Demon Slayer), *Makima* & *Katana Man* (Chainsaw Man), *Yhwach* (Bleach), *Yoshikage Kira* (JoJo), *Marauder* & *Icon of Sin* (DOOM), *King Dedede* & *King K. Rool* (Nintendo), *Buggy* (One Piece), and matte paper *ManBearPig* & *Professor Chaos* (South Park).
- Registered `BESPOKE_SPRITES_EXPANSION` in `src/game/vectormonSprites.ts` and updated `src/game/vectormonSprites.test.ts` to enforce `>= 77`, pack sizes of `25` each, zero key overlap, and zero dead keys against `VECTORMON_DEX`.
- Synced `CHANGELOG.md`, `AGENTS.md`, and `README.md`.
- Verified: `11/11` targeted tests passing (`vectormonSprites`, `vectormonLogic`, `vectormonEndgame`), exact count `77`, `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

### 2026-12-19 — Option 4 (3D Flagship Expansion & Phase II VFX) + Option 5 Batch 4 (102 Sprites)
- **Option 4 — 3D Pipeline (`7 → 10` Flagship Bosses & Phase II VFX):** Created `src/rendering/finale3DBossModelsFinale.ts` with multi-part procedural PBR rigs for *Ryomen Sukuna* (4-arm cursed aura + Malevolent Shrine ring + Cleave arc), *The Hollow Knight* (porcelain horned mask + flaring Phase II Infection core + Nailblade), and *Metal Sonic* (cobalt-chrome chassis + amber optic visor + overdrive jet thruster). Updated `finale3DBossManifest.ts`, `finale3DBossModels.ts`, `scripts/check-3d-models.mjs`, and `finale3DBossManifest.test.ts`.
- **Phase II Enrage 3D VFX & Camera Shake:** Upgraded `src/rendering/Finale3DBossLayer.ts` with zero-GC pre-allocated additive **Phase II shockwave ring** + **vertical energy pillar burst** + decaying **3D camera shake** (`triggerEnrageVfx()`, auto-triggered when crossing 50% HP and on `slam` impacts), cleanly disposed on unmount.
- **Option 5 — Vectormon Batch 4 (`77 → 102` Bespoke 1:1 Sprites):** Created `src/game/vectormonSpritesBatch4.ts` adding 25 new sprites (*Asmongold*, *CaseOh*, *IShowSpark*, *Moist-Blade*, *Kai Cenat*, *Ninja Hyper*, *Jacksepticeye*, *Jerma985*, *Dr. Disrespect*, *Mori Calliope*, *Gawr Gura*, *CDawgVA*, *Archdeacon Royce*, *Abyss Watchers*, *Pontiff Sulyvahn*, *Sister Friede*, and matte-paper *Mecha-Streisand*, *Cthulhu*, *Satan*, *Crab Emperor*, *Darth Chef*, *Santa Claus*, *Jesus*, *PC Principal*, *Bat Dad*). Updated `vectormonSprites.ts` and `vectormonSprites.test.ts`.
- Synced `CHANGELOG.md`, `AGENTS.md`, and `README.md`.
- Verified: `20/20` targeted tests passing (`finale3DBossManifest`, `bossGalleryHelpers`, `trainingLabLogic`, `vectormonLogic`, `vectormonSprites`), `check-3d-models.mjs` `10` slots OK (`0` invalid), exact bespoke count `102`, `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

### 2026-12-19 — Vectormon Fine-Detail Map Texture & Overworld Polish Pass
- **Map Textures & Environmental Storytelling (`src/game/vectormonWorldArt.ts`):** Added grass clovers/pebbles, auto-tiled **rounded cobblestone path corners**, crystalline snow sparkle glints, calm water **lily pads & sun glints**, animated **lava bubble pops**, bridge **corner bollards & water cast shadows**, drifting **home chimney smoke puffs**, outdoor window **flower planter boxes**, glossy ceramic **V-Center floor sheen**, slow **drifting outdoor cloud shadows**, dusk/night **fireflies**, sakura sway (Town 8), and battle backdrop **far atmospheric mountain ridges, ground grass tufts, & diagonal sunbeams**.
- **Living Overworld & Bug Fix (`src/game/vectormonEngine.ts`):** Fixed a real bug where `rustleParticles` only ticked inside the battle block (now animates live in the overworld!). Added alternating fading **sand/snow boot footprints**, cobblestone **stride dust puffs**, grounded soft shadows beneath NPCs, beveled riveted roof plaques (`drawSignLabel`), drifting title sparkles, and a blinking `PRESS A / ENTER TO BEGIN` prompt.
- Synced `CHANGELOG.md`.
- Verified: `13/13` Vectormon tests passing (`vectormonSprites`, `vectormonLogic`, `vectormonEndgame`, `vectormonPvpLogic`), `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

### 2026-12-19 — Completed Option 6: Playtest & Game-Feel Polish Pass
- **Gamepad Haptics & Menu Nav:** Created `src/game/gamepadHaptics.ts` (+ `gamepadHaptics.test.ts`) with 7 tuned `dual-rumble` presets (`ui_tick`, `dodge`, `heavy`, `crit`, `overcrit`, `parry`, `enrage`), per-pad throttling, and `reducedMotion` suppression. Wired rumble into `engine.ts` (PvE/PvP crits, overcrits, parries), `BossTrainingLab.tsx` (perfect parry, perfect dodge, crit, transform awaken), and `gamepadMenuNav.ts` (`ui_tick` on spatial focus changes and `A` confirms). Added `data-sv-menu-overlay="true"` to `CoreSiegeShell` lobby/gameover, `RhythmBossShell` song select, and `VectorBrawlShell` setup so D-pad/focus rings cover every menu shell.
- **Mobile / Touch Ergonomics:** Swept interactive canvases (`CoreSiegeShell`, `BossPlayShell`, `RhythmBossShell`, `DraftArenaShell`, `VectorBrawlShell`, `VectorChessShell`, `VectormonShell`, `VectormonPvpShell`, `BossTrainingLab`) for `touch-none select-none`, enlarged thumb-friendly action buttons (`min-h-[40–52px]`, `touch-manipulation`), and added `env(safe-area-inset-bottom)` padding.
- **Cross-Mode Balance Tuning:** Capped **Core Siege** late-game boss HP multiplier at `8.5×` (`coreSiegeLogic.ts`), smoothed **Vector Chess** 3v3 Round 2 pacing to `2` enemy units (`vectorChessLogic.ts`), and added optional RNG variety to **Draft Arena** AI ban/pick logic (`draftArenaLogic.ts` + `DraftArenaShell.tsx`).
- Verified: Targeted unit tests passing, `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

### 2026-12-19 — PixiJS v8 Warning Audit/Fixes + Option 4 Batch 2 (14 3D Bosses) + Option 5 Batch 5 (127 Sprites)
- **PixiJS v8 Hygiene & Lifecycle Fixes (`MeshRopeTrails.ts`, `VsWebGLHordeLayer.ts`, `LightingPipeline.ts`, `engine.ts`):**
  - Replaced `Texture.from(canvas)` in `MeshRopeTrails.ts` with uncached `CanvasSource` textures and matched each texture's height to its `MeshRope` width (`18`/`16`/`10`/`9`) so `MeshRope._render()` stops overwriting width and rebuilding geometry every frame.
  - Updated `VsWebGLHordeLayer.ts` to call `renderer.render({ container: this.app.stage })` and destroy `app` before destroying pooled textures.
  - Updated `LightingPipeline.resize()` to rebind all shader and sprite texture sources before destroying previous `RenderTexture`s.
  - Updated `engine.ts` to detach `mmtmSprite.texture = Texture.EMPTY` before `mmtmTexture.destroy(true)`, clear filters (`worldContainer`, `bloomFxContainer`, `glowBlurContainer`) before destroying pipeline/app resources, and use `mmtmSprite.filters = null` instead of `[]`.
- **Option 4 — 3D Flagship Expansion (`10 → 14`):** Added `src/rendering/finale3DBossModelsBatch2.ts` with multi-part procedural PBR rigs for *Frieza (100% Final Form)*, *Dr. Ivo Eggman*, *Lord Hades*, and *Muzan Kibutsuji*. Registered in `finale3DBossManifest.ts`, `finale3DBossModels.ts`, `scripts/check-3d-models.mjs`, and `finale3DBossManifest.test.ts`.
- **Option 5 — Vectormon Batch 5 (`102 → 127` Bespoke 1:1 Sprites):** Created `src/game/vectormonSpritesBatch5.ts` adding 25 new sprites across Dragon Ball Super/GT (*Beerus*, *Golden Frieza*, *Hit*, *Jiren*, *Fused Zamasu*, *Omega Shenron*), One Piece (*Blackbeard*, *Big Mom*, *Akainu*, *Katakuri*, *Enel*, *Crocodile*, *Arlong*, *Rob Lucci*), PlayStation/Xbox (*Sweet Tooth*, *Dr. Nefarious*, *Clockwerk*, *Fulgore*, *Jack of Blades*), The Matrix (*Agent Smith*, *The Twins*), Cyberpunk 2077 (*Panam*, *Judy*, *Jackie Welles*), and Streets of Rage (*Mr. X*).
- Verified: `26/26` tests passing, `check-3d-models.mjs` `14` slots OK (`0` invalid), `compile_applet` build OK, and `lint_applet` (`tsc --noEmit`) 0 errors.

- Renamed `docs/IDEAS.md` → `docs/TODO.md` (2026-12-19).
- Moved `docs/visual-lighting-spec/` → `docs/completed/visual-lighting-spec/` and updated doc links in `AGENTS.md` and `GEMINI-HYDROGEN.md` (2026-12-19).

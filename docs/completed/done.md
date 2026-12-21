# STRIKEVECTOR — Completed Tasks Archive

> Migrated from `docs/TODO.md` on **2026-12-19**.
> Deeper historical plans and specs live alongside this file in `docs/completed/`:
> - `ACTION-PLAN.md` *(Priority Top 3, Sections 1.1–1.7, 2.1–2.7, 3.1–3.8)*
> - `current-upgrade.md`
> - `upgrades-changelog.md`
> - `HD2D-OVERHAUL-TRACKER.md`
> - `vectormon-upgrade.md` & `vmon-upgradelog.md`
> - `visual-lighting-spec/` *(completed PixiJS v8 lighting, GI, and three-channel asset specs)*

---

## Completed Milestones

### 1. Interactive Training Lab Upgrades
**Status:** `[x]` Complete · **Impact:** High · **Effort:** Medium  
**Files:** `src/components/BossTrainingLab.tsx`, `src/game/trainingLabLogic.ts`, `src/game/trainingLabLogic.test.ts`, `src/components/BossGalleryModal.tsx`, `src/App.tsx`, `src/rendering/Finale3DBossViewer.tsx`
- [x] **Real Boss AI / Attack Practice:** Added *Sandbox*, *Parry Practice* (`F`), and *Dodge Timing* (`Shift`) modes with telegraphed boss `windup` rings, archetype-scaled movesets (`buildLabBossMoveset`), `PERFECT PARRY!` / `PERFECT DODGE!` evaluation (`evaluateLabDefenseTiming`), boss stagger, and parry/dodge/streak counters.
- [x] **Customizable Player Loadout:** Added live selectors for **Fighter Skin** (Default Striker, all 4 matte South Park Boys, and lead heroes across all 19 Themed Universes), **Melee Weapon** (10), **Ranged Weapon** (8), and **Transformation Tier I–X** (auto-disabled on South Park skins) with an **SFX** button to audition every tier's new anime transformation sound.
- [x] **3D Boss Toggle:** Added a `2D Rig / 3D .GLB` toggle for flagship 3D bosses inside the lab viewport synced live to the boss's `idle`/`windup`/`attack`/`slam`/`hitstun`/`stagger` action state.
- *Verified:* Pure timing, loadout tuning, and 3D clip mapping rules covered by `src/game/trainingLabLogic.test.ts`.

### 2. Unified In-Game Boss Rigs Across All Modes
**Status:** `[x]` Complete · **Impact:** Very High · **Effort:** Medium  
**Shared Adapter:** `src/rendering/canvas2dRigAdapter.ts` (`RigCache` + `drawRigToCanvas`, rendering all 324+ Creator, Dark Souls, matte South Park paper cutout, and Themed Universe bosses directly via `src/game/rig.ts`)
- [x] **Vector Chess** (`src/components/VectorChessShell.tsx`) — Live animated in-game boss rigs on prep & battle boards reacting with `light1`, `special`, `hitstun`, star scaling, caller `globalAlpha` fade-out on defeat, and fallback monogram safety.
- [x] **Be the Boss** (`src/components/BossPlayShell.tsx`) — Real playable Vault boss rigs and distinct Scout/Knight/Champion rigs, including Phase II enrage scaling, white hit flash, and South Park cardboard flap knockback wobble.
- [x] **Draft Arena** (`src/components/DraftArenaShell.tsx`) — Live animated Blue/Red Striker rigs (`run`/`dash`/`jump`/`fall`/`light1`/`hitstun`) respecting `reducedFlashing`.
- [x] **Rhythm Boss Duel** (`src/components/RhythmBossShell.tsx`) — Beat-reactive flanking boss rig (left wing) and Striker rig (right wing) reacting to `PERFECT`/`GREAT`/`GOOD` hits and `MISS` taunts without restarting the song timer (`selectedEntryRef`).
- *Notes:* Zero additive glow on South Park cutouts (strict matte paper rule). `drawRigToCanvas` preserves caller `ctx.globalAlpha` when compositing HiDPI scratch layers.

### 3. Boss Gallery Polish
**Status:** `[x]` Complete · **Impact:** Medium · **Effort:** Low–Medium  
**Files:** `src/components/BossGalleryModal.tsx`, `src/components/BossGalleryPortrait.tsx`, `src/rendering/Finale3DBossViewer.tsx`, `src/game/bossGalleryHelpers.ts`, `src/game/bossGalleryHelpers.test.ts`
- [x] **Pose / Action Picker:** Action buttons (`Idle`, `Attack`, `Windup`, `Powerup`, `Staggered`) inside the enlarged picture frame driving live rig poses (`computePoseFrameState`) and synced 3D clip playback (`mapGalleryPoseTo3DClip`) while keeping South Park cutouts strictly matte.
- [x] **Side-by-Side Comparison:** `Compare` view for bosses with multiple representations (`Rig vs Oil`, `Rig vs 3D`, `Oil vs 3D`) paired with compact frameless 3D turntables.
- [x] **Trading Card Snapshot Export:** One-click `Export Card` download rendering a framed `750×1050` PNG card with accession number, portrait/oil art, pose badge, catchphrase quote, defeats, theme score, and matte styling for South Park.

### 4. 3D Flagship Pipeline Expansion (7 → 14 Bosses + Phase II VFX)
**Status:** `[x]` Procedural rigs complete (`14/14`; optional `.glb` asset drop-in tracked in `docs/TODO.md`)  
**Files:** `src/rendering/finale3DBossManifest.ts`, `src/rendering/finale3DBossModelsExtra.ts`, `src/rendering/finale3DBossModelsFinale.ts`, `src/rendering/finale3DBossModelsBatch2.ts`, `src/rendering/Finale3DBossLayer.ts`, `scripts/check-3d-models.mjs`
- [x] Expanded 3D flagship roster **7 → 10 → 14** (*Frieza 100%*, *Dr. Ivo Eggman*, *Lord Hades*, *Muzan Kibutsuji*, *Ryomen Sukuna*, *The Hollow Knight*, *Metal Sonic*, *Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, *Adam Smasher*).
- [x] Added zero-GC pre-allocated **3D Phase II enrage shockwave ring, vertical energy pillar burst, and decaying camera shake** hooks inside `Finale3DBossLayer.ts` (`triggerEnrageVfx()`).

### 5. Bespoke Vectormon 1:1 Pixel Sprites (Batches 1–9 → 193 Sprites)
**Status:** `[x]` Complete (`193 / 324` — further expansion tracked in `docs/TODO.md`)  
**Files:** `src/game/vectormonSprites.ts`, `src/game/vectormonSpritesExtra.ts`, `src/game/vectormonSpritesExpansion.ts`, `src/game/vectormonSpritesBatch4.ts`, `src/game/vectormonSpritesBatch5.ts`, `src/game/vectormonSpritesBatch6.ts`, `src/game/vectormonSpritesBatch7.ts`, `src/game/vectormonSpritesBatch8.ts`, `src/game/vectormonSpritesBatch9.ts`, `src/game/vectormonSprites.test.ts`
- [x] Base registry (`27` flagship sprites) + `BESPOKE_SPRITES_EXTRA` (`+25` → `52`).
- [x] Batch 3 (`vectormonSpritesExpansion.ts`): `52 → 77` across Hazbin Hotel, Xbox/PlayStation/Nintendo, Hollow Knight, Hades, JJK, Demon Slayer, Chainsaw Man, Bleach, JoJo, DOOM, One Piece, and South Park.
- [x] Batch 4 (`vectormonSpritesBatch4.ts`): `77 → 102` (100-sprite milestone!) across Creators, VTubers, Dark Souls bosses, and matte-paper South Park legends.
- [x] Batch 5 (`vectormonSpritesBatch5.ts`): `102 → 127` across Dragon Ball Super/GT, One Piece, PlayStation/Xbox legends, The Matrix, Cyberpunk 2077, and Streets of Rage.
- [x] Batch 6 (`vectormonSpritesBatch6.ts`): `127 → 152` across Jujutsu Kaisen (*Mahoraga*, *Toji*, *Kenjaku*), Demon Slayer (*Yoriichi*, *Doma*, *Gyutaro*), Chainsaw Man (*Darkness Devil*, *Reze Bomb*, *Hero of Hell*), JoJo (*Diavolo*, *Pucci*, *Ultimate Kars*), Bleach (*Ulquiorra*, *Grimmjow*, *Yamamoto*), Hollow Knight (*Sisters of Battle*, *Soul Tyrant*, *Lost Kin*), Hades (*Cerberus*, *Lernie*, *Theseus*), Arcane (*Silco*, *Warwick*), and DOOM (*Davoth*, *Khan Maykr*).
- [x] Batch 7 (`vectormonSpritesBatch7.ts`): `152 → 157` — a mixed focus pack upgrading 5 standout procedural species to bespoke drawers: *Kashimo* (Thunder God, Jujutsu Kaisen — lightning hair, hollow eyes, scarred chest, flanking cyan arcs), *Neff* (Altered Beast werewolf, Sega Genesis — hunched digitigrade body, spiked pauldron, green furnace eyes, purple soul-fire), *White Defender* (Silksong — squat carapace dome, gold band, twin horns, rounded dung fists), *Weather Report* (JoJo Stone Ocean — cloud hair, floating cross-legged coat pose, twin domed water pillars), and *Dorio* (Cyberpunk: Edgerunners — oversized chrome gorilla arms, open red jacket, cropped undercut mohawk).
- [x] Batch 8 (`vectormonSpritesBatch8.ts`): `157 → 168` — 11 creator/boss sprites (*Buddha*, *VideoGameDunkey*, *Jynxzi*, *Lirik*, *Mr. Checkbook*, *Northernlion*, *Sheila Broflovski*, *Shroud*, redesigned *Sodapoppin* matching `soda_beanie` + Feral Druid claws, *Valkyrae*, and *X-Elixir*) featuring `metalBox` env-mapped chrome, `glassBox` refraction, `organicBox` shading, and `energyPoly` emissive cores.
- [x] Batch 9 (`vectormonSpritesBatch9.ts`): `168 → 193` (ALL **25 / 25** upgraded across Passes 1–5/5 at ~185 lines/sprite avg, surpassing Batch 7 `96` and Batch 8 `176` avg — Dragon Ball, Hellaverse, Sega Genesis, The Matrix, PlayStation, Xbox, Homestar Runner, and Chainsaw Man).

### 6. Playtest & Game-Feel Polish Pass
**Status:** `[x]` Complete · **Impact:** High · **Effort:** Medium  
**Files:** `src/game/gamepadHaptics.ts`, `src/game/gamepadHaptics.test.ts`, `src/lib/gamepadMenuNav.ts`, `src/game/engine.ts`, `src/components/BossTrainingLab.tsx`, `src/components/CoreSiegeShell.tsx`, `src/components/BossPlayShell.tsx`, `src/components/RhythmBossShell.tsx`, `src/components/DraftArenaShell.tsx`, `src/components/VectorBrawlShell.tsx`, `src/components/VectorChessShell.tsx`, `src/components/VectormonShell.tsx`, `src/components/VectormonPvpShell.tsx`
- [x] **Mobile / Touch Controls:** Added `touch-none select-none` across 9 interactive canvases, enlarged touch targets (`min-h-[40–52px]`, `touch-manipulation`), and safe-area bottom padding (`env(safe-area-inset-bottom)`).
- [x] **Gamepad Menu Navigation & Rumble:** Added `gamepadHaptics.ts` (7 presets, throttling, `reducedMotion` guard), rumble hooks in `engine.ts`, `BossTrainingLab.tsx`, and `gamepadMenuNav.ts`, plus `data-sv-menu-overlay="true"` on `CoreSiegeShell`, `RhythmBossShell`, and `VectorBrawlShell`.
- [x] **Per-Mode Balance & Difficulty Tuning:** Capped late-game **Core Siege** boss HP multiplier at `8.5×`, smoothed **Vector Chess** 3v3 Round 2 wave count to `2`, and added optional RNG variety to **Draft Arena** AI bans/picks.

### 7. Vectormon Live HD-2D Overhaul (Milestones A–D)
**Status:** `[x]` Complete (Archived plan & log: `docs/completed/vectormon-upgrade.md`, `docs/completed/vmon-upgradelog.md`)  
**Files:** `src/sim/vectormonMapAdapter.ts`, `src/sim/routeProgressionAudit.ts`, `src/render3d/proceduralPixelAtlas.ts`, `src/render3d/TileChunkBuilder.ts`, `src/render3d/vectormonSpriteAtlasCache.ts`, `src/render3d/Hd2dWeatherLayer.ts`, `src/render3d/DualPassRenderer.ts`, `src/render3d/VectormonHd2dViewport.tsx`, `src/components/VectormonShell.tsx`, `src/render3d/vectormonHd2dAdapter.test.ts`
- [x] Single-engine live bridge (`VectormonEngine`) driving both Classic 2D and HD-2D inline with zero save/export breakage.
- [x] Centered world-space warp alignment verified across all `42` maps (`119` warps, `42` reachable, `0` issues).
- [x] Parametric 3D buildings, cutaway interiors, composite furniture props, and Bayer dither roof/canopy occlusion.
- [x] LRU-cached bespoke sprite billboards (`NearestFilter`, `SRGBColorSpace`, 1px extruded gutters), hopping shiny lead companion, and South Park matte guards.
- [x] Pooled `InstancedMesh` 3D weather + boot footprints + tall-grass rustles (`Hd2dWeatherLayer.ts`) respecting Reduced Flashing and South Park matte paper.
- [x] Shared WebGL2 flagship 3D battle bosses (`14/14` specs) with Phase II enrage VFX and zero-spoiler VectorDex (`???`).

### 8. PixiJS v8 Hygiene, Audio Polish, Splash Lazy-Load Fix & Bongo Boss Overhaul
**Status:** `[x]` Complete  
- [x] **PixiJS v8 Warning Audit & Lifecycle Fixes:** `MeshRopeTrails.ts` (`CanvasSource` + matching heights), `VsWebGLHordeLayer.ts` (destroy ordering), `LightingPipeline.ts` (rebind before destroy), `engine.ts` (`Texture.EMPTY` detach + `filters = null`).
- [x] **Audio Bug Hunt:** Softened/de-echoed `playStageClear()` chime & peaky SFX, added refined `VolumeControlButton` popover, and fixed music continuity in Rhythm Duel and Vector Chess.
- [x] **Splash Screen Lazy-Load Fix:** Fixed `vite.config.ts`, `SplashScreenOverlay.tsx`, and SPA `text/html` HEAD rejection inside `Finale3DBossLayer.ts`.
- [x] **Bongo Boss Desktop Pet Overhaul & Bug Fixes:** Frameless auto-minimize-to-tray pet matching Bongo Cat proportions, OS-wide Windows `GetAsyncKeyState` passive mouse/keyboard slap watcher in `electron/main.cjs`, window-wide browser clicks/keys + batched count increments in `BongoBossShell.tsx` / `BongoBossPet.tsx`, lowered unclipped unlock toast & speech bubble inside window bounds, and unclipped native Electron right-click menu + **Back to Main Menu** routing across tray, native menu, and web fallback menu.

---

## Historical Work Log
*(Entries moved verbatim from `docs/TODO.md`)*
- **2026-12-19 — Archived Completed Docs & Started Option 2:** Moved `current-upgrade.md`, `upgrades-changelog.md`, and `ACTION-PLAN.md` into `docs/completed/`; wired live rigs into `VectorChessShell`, `BossPlayShell`, `DraftArenaShell`, and `RhythmBossShell`. (`15/15` tests OK)
- **2026-12-19 — Boss Gallery Polish:** Added `bossGalleryHelpers.ts`, live `pose` animation, `Compare` view, and `750×1050` PNG trading card export. (`13/13` tests OK)
- **2026-12-19 — Anime DBZ Transformation Audio & Training Lab Upgrades:** Added `transformAudioProfile.ts` (6-layer synth), `trainingLabLogic.ts`, Sandbox/Parry/Dodge AI, full loadout pickers, and synced `2D Rig / 3D .GLB` toggle. (`17/17` tests OK)
- **2026-12-19 — Vectormon Sprites Batch 3 (`52 → 77`):** Added `vectormonSpritesExpansion.ts` (+25). (`11/11` tests OK)
- **2026-12-19 — 3D Pipeline (`7 → 10` + Phase II VFX) & Vectormon Batch 4 (`77 → 102`):** Added `finale3DBossModelsFinale.ts`, `Finale3DBossLayer.ts` enrage shockwave/pillar/shake, and `vectormonSpritesBatch4.ts` (+25). (`20/20` tests OK)
- **2026-12-19 — Vectormon Fine-Detail Map Texture & Overworld Polish Pass:** Enhanced `vectormonWorldArt.ts` and `vectormonEngine.ts` (overworld rustle fix, footprints, fireflies, sakura sway). (`13/13` tests OK)
- **2026-12-19 — Playtest & Game-Feel Polish Pass:** Added `gamepadHaptics.ts`, mobile/touch sizing across 9 canvases, D-pad overlays, and cross-mode balance caps.
- **2026-12-19 — PixiJS v8 Warning Audit + 3D Batch 2 (`10 → 14`) + Vectormon Batch 5 (`102 → 127`):** Added `finale3DBossModelsBatch2.ts` and `vectormonSpritesBatch5.ts` (+25). (`26/26` tests OK)
- **2026-12-19 — Vectormon Live HD-2D Overhaul:** Completed Milestones A–D; archived `vectormon-upgrade.md` & `vmon-upgradelog.md`. (`47/47` tests OK)
- **2026-12-19 — Audio, Splash & Bongo Boss Overhaul + Global Input / Toast / Menu Fixes:** Completed and verified across `tsc --noEmit`, `vite build`, Electron syntax checks, and unit tests.

# STRIKEVECTOR — TODO & Next Upgrades Backlog

> Active living backlog updated **2026-12-19**.
> All completed milestones and historical logs live in [`docs/completed/done.md`](./completed/done.md) alongside archived plans/specs in [`docs/completed/`](./completed/).

---

## Current Baseline Snapshot
- **Vectormon Bespoke 1:1 Sprites:** `152 / 324` (`172` remaining in `VECTORMON_DEX`)
- **3D Flagship Bosses:** `14` procedural PBR rigs (custom `.glb` drop-in slots ready in `public/assets/models/<id>.glb`)
- **Splash Screens:** `38` animated scenes, `7` main titles, `27` taglines
- **Music Catalog:** `240` procedural + arcade tracks across `27` banks
- **Themed Universes:** `19` universes powering Core, Gallery, Training Lab, and side modes

## Status Legend
- `[x]` Complete & verified
- `[~]` In progress
- `[ ]` Proposed / ready to pick up
- `[!]` Deferred / waiting on external setup (e.g. hosting)

---

## Content Expansion Backlog

### 1. Upgraded Bespoke Vectormon 1:1 Pixel Sprites (`157 → 324`)
**Status:** `[~]` In Progress (`157 / 324` done; `167` remaining — Batch 8 ready) · **Impact:** Very High · **Effort:** Medium per 25-sprite pack  
**Files:** `src/game/vectormonSprites.ts`, `src/game/vectormonSpritesBatch7.ts` (and onward), `src/game/vectormonSprites.test.ts`  
**Why it matters:** Both Classic 2D and the new live HD-2D renderer (`vectormonSpriteAtlasCache.ts`) pull directly from the bespoke sprite registry, so every pack upgrades both render editions automatically.
- [x] **Batch 6 (`127 → 152`):** Completed in `src/game/vectormonSpritesBatch6.ts` (logged in `docs/completed/done.md`).
- [x] **Batch 7 (`152 → 157`):** Completed in `src/game/vectormonSpritesBatch7.ts` — a mixed focus pack upgrading 5 standout procedural species: *Kashimo* (Jujutsu Kaisen), *Neff* (Sega Genesis / Altered Beast), *White Defender* (Hollow Knight: Silksong), *Weather Report* (JoJo Stone Ocean), and *Dorio* (Cyberpunk: Edgerunners).
- [ ] **Batch 8+ (`157 → 324`):** Remaining heavy hitters from Dragon Ball (*Piccolo Jr.*, *Moro*, *Super 17*, *Cumber*, *Hearts*, *General Rilldo*), Hellaverse (*Valentino*, *Velvette*, *Lute*, *Mammon*, *Asmodeus*, *Striker*), Sega Genesis (*Death Adder*, *Shadow Master*, *Seven Force*), The Matrix (*Seraph*, *Merovingian*, *Deus Ex Machina*), PlayStation/Xbox (*Baron Praxis*, *Nebulax*, *Gravemind*, *Gargos*, *Prophet of Regret*), Homestar Runner (*Dangeresque*), and remaining Cyberpunk 2077, Arcane, Hollow Knight, Hades, JJK, Demon Slayer, Chainsaw Man, JoJo, Bleach, DOOM roster members until `324 / 324` bespoke coverage is achieved.
- [ ] Keep every pack's entries unique (zero overlap, zero dead keys) enforced by `src/game/vectormonSprites.test.ts`, with matte styling on all South Park entries and shiny variants verified.

---

### 2. Upgraded HD 3D Flagship Boss Models (`14 → 22+` + `.GLB` Drop-Ins)
**Status:** `[ ]` Ready · **Impact:** High · **Effort:** Medium–High  
**Files:** `src/rendering/finale3DBossManifest.ts`, `src/rendering/finale3DBossModels*.ts`, `src/rendering/DualPassRenderer.ts`, `src/rendering/Finale3DBossLayer.ts`, `scripts/check-3d-models.mjs`, `public/assets/models/<id>.glb`, `docs/GLB-3D-MODEL-SPEC.md`
- [ ] **Batch 3 Procedural PBR Flagships (`14 → 18`):** Add high-impact silhouettes such as *Mahoraga* (rotating Dharma wheel + Eight-Handled Sword), *Darkness Devil* (floating astronaut choir silhouette + dark void halo), *Ulquiorra* (Segunda Etapa bat wings + emerald Lanza), and *Cerberus* (three-headed armored guardian).
- [ ] **Batch 4 Procedural PBR Flagships (`18 → 22`):** Candidates: *Yoriichi Tsugikuni*, *Davoth (Dark Lord)*, *Kars (Ultimate)*, *Warwick (Arcane)*.
- [ ] **Material / Lighting Upgrade Pass:** Add richer roughness/metalness contrast, rim-lit silhouettes, articulated secondary appendages (capes, halos, wings), and tighter `naturalHeight` normalization across both `Finale3DBossViewer` and Vectormon HD-2D (`DualPassRenderer.ts`).
- [ ] **Optional Custom Blender `.glb` Assets:** Drop rigged `.glb` exports into `public/assets/models/<id>.glb`, validate via `npm run check:models`, and verify zero-console-warning loading + fallback when absent.

---

### 3. More Splash Screens & Parody Scenes (`38 → 50+`)
**Status:** `[ ]` Ready · **Impact:** Medium · **Effort:** Low–Medium  
**Files:** `src/game/splashScreenData.ts`, `src/game/splashScreenData.test.ts`, `src/rendering/splashSceneRenderer.ts`, `src/rendering/splashScenesExtraA.ts`, `src/rendering/splashScenesExtraB.ts`, `src/rendering/splashScenesHd.ts`, `docs/SPLASHSCREEN.md`, `docs/TITLES.md`
- [ ] Add **12+ new animated parody scenes** (e.g. *Matrix Bullet-Time Dodge*, *Arcane Jinx Rocket Ride*, *Hades Styx Boatman Toll*, *Hollow Knight Bench Rest*, *Cyberpunk Sandevistan Afterimages*, *Dragon Ball Beam Struggle*, *DOOM Rip & Tear Elevator*, *JoJo Menacing Staircase*, *One Piece Gear 5 Bounce*, *Bongo Boss Desk Jam*, *Vectormon Tall Grass Ambush*, *Streets of Rage Street Trash Chicken*).
- [ ] Expand `SPLASH_MAIN_TITLES` (`7 → 10+`) and `SPLASH_TAGLINES` (`27 → 40+`) covering newer modes (Vectormon HD-2D, Bongo Boss, Core Siege, Draft Arena, Vector Chess).
- [ ] Ensure every new scene honors `reducedFlashing` and strictly matte rendering when featuring South Park actors, plus passes `src/game/splashScreenData.test.ts`.
- [ ] Add an optional **"Replay Splash" / Scene Picker** toggle inside Settings or Jukebox so players can admire all scenes on demand.

---

### 4. More Music Tracks & Dynamic Arrangements (`240 → 280+`)
**Status:** `[ ]` Ready · **Impact:** Medium–High · **Effort:** Medium  
**Files:** `src/game/musicCatalog.ts`, `src/game/musicTracks.ts`, `src/game/musicArrangements.ts`, `src/game/musicFandoms.ts`, `src/game/musicVectormon.ts`, `src/game/musicTracks.test.ts`, `src/components/MusicJukeboxModal.tsx`
- [ ] Add **new boss themes / remixes** for under-represented banks and newer standalone modes (Vectormon HD-2D town/route night variants, Bongo Boss chill lo-fi desk jam loop, Core Siege escalating wave stems).
- [ ] Expand **dynamic battle intensity stems** (calm intro → mid-fight percussion → Phase II enrage layer) so longer fights feel alive without looping too early.
- [ ] Add **Jukebox Favorites / Playlist Queue** and per-mode default track pinning persisted cleanly in `localStorage`.
- [ ] Verify every track is registered in `musicCatalog.ts`, peak-normalized (no harsh clipping or echo buildup), and passes `src/game/musicTracks.test.ts`.

---

### 5. More Modes Based on Movies, TV Shows & Anime
**Status:** `[ ]` Ready · **Impact:** Very High · **Effort:** High per mode  
**Shared Foundations:** `src/rendering/canvas2dRigAdapter.ts`, `src/game/themedUniverses.ts`, `src/game/audio.ts`, `src/game/gamepadHaptics.ts`, `data-sv-menu-overlay="true"`
- [ ] **Matrix "Bullet Time" Arena** — Slow-mo dodge/deflect survival mode with green falling code backdrop, curving tracer volleys, focus-meter time dilation, and escalating Agent Smith clones.
- [ ] **Dragon Ball "Beam Struggle" Duel** — Fast mash/timing + rhythmic ki-charge tug-of-war clash against iconic DBZ/DBS bosses with camera shake, arena cratering, and transformation tier escalation.
- [ ] **JoJo "Stand Rush" Beat-'Em-Up / Clash** — Side-scrolling lane brawler with paired fighter + phantom Stand barrage combos, time-stop freeze bursts, and stylized *MENACING* impact frames.
- [ ] **Cyberpunk "Sandevistan" Heist Run** — High-speed dash-through-lasers & turret-hacking gauntlet with afterimage trails, quickhack slows, and Adam Smasher extraction finale.
- [ ] **One Piece "Grand Line" Boss Rush** — Island-hopping roguelite bounty ladder with Devil Fruit mutator relics, crew assist summons, and escalating Yonko bounty posters.
- [ ] **Hollow Knight / Hades "Trial Chamber" Gauntlet** — Tight dash-parry-boon micro-rooms mixing procedural boons with boss mini-phases (zero clutter, crisp telegraphing).
- [ ] *Rule for every new mode:* Reuse live boss rigs (`canvas2dRigAdapter`), keep `reducedFlashing` & South Park matte rules intact, ensure continuous music transitions, support touch + gamepad navigation/rumble, and include pure headless logic unit tests.

---

## Engineering, Quality & Infrastructure Backlog

### 6. Unified Save Export / Import & Backup Hub
**Status:** `[ ]` Proposed · **Impact:** High · **Effort:** Medium  
**Why it matters:** Player progress currently spans multiple separate `localStorage` keys (Vectormon, Bongo Boss, Boss Compendium, Display Settings, Audio prefs). One backup file prevents accidental data loss between browser/Electron builds.
- [ ] Build a pure `src/game/saveBackup.ts` schema (`SVBK1:` versioned JSON envelope with checksum validation & safe per-key merge/restore).
- [ ] Add **Export Backup / Import Backup / Reset Mode** controls in Settings / Profile modal without breaking any existing save keys (`strikevector_vectormon_save_v1`, `SVTM1:`, Bongo save, Compendium).
- [ ] Add unit tests covering corrupt payloads, partial imports, version upgrades, and round-trip fidelity.

---

### 7. Bundle Size & Lazy-Chunk Load-Time Audit
**Status:** `[ ]` Proposed · **Impact:** High · **Effort:** Low–Medium  
**Commands:** `npm run check:bundle`, `npm run build`
- [ ] Run `npm run check:bundle` after the Vectormon HD-2D overhaul, 14 3D boss rigs, and expanding sprite packs (Batch 5 → 6+).
- [ ] Verify heavy modules (`three`, `pixi.js`, `VectormonHd2dViewport`, sprite expansion batches) stay cleanly code-split out of the initial title-screen bundle.
- [ ] Trim duplicate imports or split growing sprite/model files lazily if any chunk crosses budget warnings.

---

### 8. Desktop (`.exe`) Packaging & Live QA Pass
**Status:** `[ ]` Proposed · **Impact:** High · **Effort:** Medium  
**Scripts:** `npm run package:exe`, `npm run package:win`, `electron/main.cjs`, `electron/preload.cjs`
- [ ] Run a full packaged Windows Electron build and smoke-test **Bongo Boss Desktop Pet**:
  - Windows `GetAsyncKeyState` passive global mouse/keyboard slap tracking (zero double-counting on direct clicks or drags, zero missed counts during fast typing).
  - Unclipped unlock toast & speech bubble at Small (`0.8`), Medium (`1.0`), and Large (`1.3`) scales.
  - Native OS right-click menu & system tray **Back to Main Menu** action returning cleanly to the title screen from any mode.
- [ ] Smoke-test **Vectormon HD-2D** live across `1280×720`, `1920×1080`, and ultrawide/mobile viewports (door warps, Bayer roof fade, weather toggle, Reduced Flashing, South Park matte companion, VectorDex `???`).
- [ ] Audit console output in dev/preview for any remaining WebGL, PixiJS, or audio lifecycle warnings.

---

### 9. Cross-Mode Audio & Music Continuity Sweep
**Status:** `[ ]` Proposed · **Impact:** Medium · **Effort:** Low–Medium  
**Files:** `src/game/audio.ts`, `src/game/musicCatalog.ts`, all mode `*Shell.tsx` files
- [ ] Audit every mode entry/exit transition (Core Siege, Draft Arena, Vector Chess, Rhythm Duel, Be the Boss, Vector Brawl, Training Lab, Vectormon, Vectormon PvP, Bongo Boss) to confirm background music never stalls unexpectedly unless muted.
- [ ] Confirm global volume popover sliders (`Master`, `Music`, `SFX`) consistently govern Web Audio, MP3 arcade tracks, Bongo Boss click packs, and transformation awaken SFX.
- [ ] Add automated transition sanity checks where practical inside `src/game/audioDynamic.test.ts` / `src/game/musicTracks.test.ts`.

---

## External / Deferred Items
- `[!]` **Deploy `firestore.rules`:** Intentionally deferred until hosting is ready (see `docs/completed/ACTION-PLAN.md`, Section 3.4).

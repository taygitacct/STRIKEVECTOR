# STRIKEVECTOR — TODO & Next Upgrades Backlog

> Active living backlog updated **2026-12-21**.
> All completed milestones and historical logs live in [`docs/completed/done.md`](./completed/done.md) alongside archived plans/specs in [`docs/completed/`](./completed/).

---

## Current Baseline Snapshot
- **Vectormon Bespoke 1:1 Sprites:** `194 / 324` registered (`130` remaining in `VECTORMON_DEX`; **Batch 9 complete `25 / 25`** at ~185 lines/sprite avg + upgraded **Asmongold** & newly added **Filian** in Batch 4) — now rendered live across **Boss Gallery Museum**, **Core Arena (PixiJS v8 Tier 3 fallback)**, **all 33 2D Splash Scenes**, **Mega & Sonic Side-Scroller**, **Vampire Survivors**, **Rhythm Duel**, **Vector Chess**, **Be the Boss**, **Draft Arena**, **Training Lab**, and **Bongo Boss**
- **3D Flagship Bosses:** `19` procedural PBR rigs (Batch 3 added *Mahoraga*, *Ulquiorra Segunda Etapa*, *DIO & The World*; creator flagships added **Asmongold** #18 & **Filian** #19; custom `.glb` drop-in slots ready in `public/assets/models/<id>.glb`)
- **Splash Screens:** `38` animated scenes, `12` main titles, `42` taglines (replays from Jukebox return straight to the **Splash Scenes** tab)
- **Music Catalog:** `240` procedural + arcade tracks across `27` banks (opened from the circular bottom dock)
- **Themed Universes:** `19` universes powering Core, Gallery, Training Lab, and side modes
- **Secrets & Integrity:** Hidden **The Cheat** console (unlocked via **About STRIKEVECTOR** + custom chime) with 6 live toggles & `cheatsEnabled` leaderboard flag (`Cheat` badge on Global/Local tables; DB/Firestore rules updated — redeploy backend rules/schema before relying on live server)
- **Boss Vault Browsing:** **Boss Gallery**, **Boss Avatar Selector**, and **All Modes Gallery** paginated at **8 per page** (`4 × 2` desktop grids with directional slide-and-fade cross-page arrow/gamepad navigation in **All Modes** & **Boss Gallery**; `BossPaginationBar` + shared `paginateItems()` helpers)
- **Console Home UI:** Nintendo Switch–style home shelf + fullscreen hero stage (with upper-right `16:9` preview box centered title overlay & `.sv-launch-portal` launch zoom transition) + single-home circular bottom icon dock opening **7 full-screen `100vw × 100vh` Switch dock views** (dual-tone `@property` ambient washes, translucent chrome, **Customize** kept as a right slide-over drawer, compact alerts/The Cheat/nested sub-modals kept floating; `MODE_CATALOG` 40 modes; drop-in PNG art populated for `8 / 40` modes: **Survival**, **Story Stages**, **Roguelike Ascent**, **Dark Souls Gauntlet**, **South Park**, **Vectormon**, **Mega & Sonic Boss Rush**, and **LATENT DRIFT**, wireframe slots ready for remaining modes at `public/assets/modes/<id>.png` & `<id>-hero.png`)

## Status Legend
- `[x]` Complete & verified
- `[~]` In progress
- `[ ]` Proposed / ready to pick up
- `[!]` Deferred / waiting on external setup (e.g. hosting)

---

## Content Expansion Backlog

### 1. Upgraded Bespoke Vectormon 1:1 Pixel Sprites (`194 → 324`)
**Status:** `[~]` In Progress (`194 / 324` done; `130` remaining) · **Impact:** Very High · **Effort:** Medium per 25-sprite pack  
**Files:** `src/game/vectormonSprites.ts`, `src/game/vectormonSpritesBatch9.ts` (and onward), `src/game/vectormonSprites.test.ts`  
**Why it matters:** Both Classic 2D and the new live HD-2D renderer (`vectormonSpriteAtlasCache.ts`) pull directly from the bespoke sprite registry, so every pack upgrades both render editions automatically.
- [x] **Batch 6 (`127 → 152`):** Completed in `src/game/vectormonSpritesBatch6.ts` (logged in `docs/completed/done.md`).
- [x] **Batch 7 (`152 → 157`):** Completed in `src/game/vectormonSpritesBatch7.ts` — a mixed focus pack upgrading 5 standout procedural species: *Kashimo* (Jujutsu Kaisen), *Neff* (Sega Genesis / Altered Beast), *White Defender* (Hollow Knight: Silksong), *Weather Report* (JoJo Stone Ocean), and *Dorio* (Cyberpunk: Edgerunners).
- [x] **Batch 8 (`157 → 168`):** Completed in `src/game/vectormonSpritesBatch8.ts` — 11 creator/boss sprites (*Buddha*, *VideoGameDunkey*, *Jynxzi*, *Lirik*, *Mr. Checkbook*, *Northernlion*, *Sheila Broflovski*, *Shroud*, redesigned *Sodapoppin*, *Valkyrae*, *X-Elixir*).
- [x] **Batch 9 (`168 → 193` — ALL `25 / 25` Upgraded, ~185 lines/sprite avg):** Completed in `src/game/vectormonSpritesBatch9.ts` across 5 focused passes surpassing Batch 7 (`96` avg) and Batch 8 (`176` avg):
  - [x] **Pass 1/5 — Dragon Ball (`5/25` upgraded, ~215 lines/sprite avg):** *Piccolo Jr.* (`286` lines), *Moro* (`219`), *Super 17* (`194`), *Cumber* (`195`), *Ultimate Hearts* (`180`) — canon palettes/props, depth-sorted orbs/cubes, distinct back views, shiny variants, and animated VFX.
  - [x] **Pass 2/5 — Dragon Ball / Hellaverse (`10/25` upgraded, ~185 lines/sprite avg):** *General Rilldo* (`169` lines), *Valentino* (`222`), *Velvette* (`175`), *Lute* (`185`), *Striker* (`173`) — canon palettes (incl. Velvette warm brown skin, Rilldo crimson/chrome), 4 moth arms, layered angel wings, spinning drill flutes, rattlesnake tail, blessed rifle, distinct back views, and shiny variants.
  - [x] **Pass 3/5 — Hellaverse / Sega Genesis (`15/25` upgraded, ~172 lines/sprite avg):** *Mammon* (`206` lines), *Asmodeus* (`165`), *Death Adder* (`147`), *Shadow Master* (`183`), *Seven Force* (`158`) — canon palettes (incl. Death Adder pale-mint skin), 4 jester-spider arms + orbiting gold coins, triple-head Oz + peacock eyespot fan, double-headed Golden Axe, shadow-clone afterimages + 3 spinning shurikens, and transforming octagonal Seven Force core.
  - [x] **Pass 4/5 — The Matrix / PlayStation (`20/25` upgraded, ~188 lines/sprite avg):** *Seraph* (`222` lines), *The Merovingian* (`199`), *Deus Ex Machina* (`171`), *Space Bully Nebulax* (`164`), *Baron Praxis* (`182`) — golden code rain, orbital chi beads, motion-smeared Wing-Chun palms & Guardian back seal; crimson-lined Chateau trenchcoat, brass cane, swirling vintage glass & Cause/Effect halo; servo-jointed triple-prong Sentinel claws, electric arcs, plasma spine thruster & 4-bar vocal equalizer; multi-band tractor beam, cosmic stars, stolen PS5-blue CPU chip, hydraulic claw hoses & coiled antenna; orbital-strike beam, tattered gold-trimmed cape, holstered sidearm, louver furnace chest, beacon radar ring, spiked pauldrons & bubbling Eco pack.
  - [x] **Pass 5/5 — Xbox / Homestar Runner / Chainsaw Man (`25/25` upgraded, ~164 lines/sprite avg):** *Prophet of Regret* (`172` lines), *Gargos* (`175`), *The Gravemind* (`128`), *Dangeresque* (`135`), *Angel Devil* (`211`) — Covenant Gravity Throne w/ plasma wings, glyph panels & towering halo miter; tattered Astral-veined demon wings, heart core & Portal-Punch vortex; bubbling Flood ooze, 6 cyst tendrils & 3-petal fanged maw w/ glowing intelligence eye; Strong Bad luchador mask, popped trenchcoat, slanted red shades & chained Nunchuck-Gun; multi-tier scalloped ivory wings, halo & forged Thousand-Year Steel Spear.
- [x] **Creator Tribute Upgrades (`193 → 194` — `src/game/vectormonSpritesBatch4.ts`):** Rebuilt **Asmongold** (*The One True Roach King*, grounded tall-lanky silhouette, receding brow, shoulder/floor roaches, Dr Pepper can w/ straw, crooked OTK crown, greatsword) and added bespoke **Filian** (*Batch 4 = 26 entries*, snowy-white bob w/ star clips, twitching cat ears, bell choker, VR waist/ankle trackers, grape Fruit Snack pouch w/ bobbing gummies, back-view & cyber-grape shiny variant).
- [ ] **Batch 10+ (`194 → 324`):** Remaining creators, VTubers, South Park civic/celebrity bosses, and remaining Chainsaw Man, Cyberpunk 2077, Arcane, Hollow Knight, Hades, JJK, Demon Slayer, JoJo, Bleach, and DOOM roster members until `324 / 324` bespoke coverage is achieved.
- [ ] Keep every pack's entries unique (zero overlap, zero dead keys) enforced by `src/game/vectormonSprites.test.ts`, with matte styling on all South Park entries and shiny variants verified.

---

### 2. Upgraded HD 3D Flagship Boss Models (`19 → 22+` + `.GLB` Drop-Ins)
**Status:** `[~]` In Progress (`19` done — Batch 3 shipped *Mahoraga*, *Ulquiorra Segunda Etapa*, *DIO & The World*; creator flagships added **Asmongold** #18 & **Filian** #19) · **Impact:** High · **Effort:** Medium–High  
**Files:** `src/rendering/finale3DBossManifest.ts`, `src/rendering/finale3DBossModels*.ts`, `src/rendering/DualPassRenderer.ts`, `src/rendering/Finale3DBossLayer.ts`, `scripts/check-3d-models.mjs`, `public/assets/models/<id>.glb`, `docs/GLB-3D-MODEL-SPEC.md`
- [x] **Batch 3 Procedural PBR Flagships (`14 → 17` — `src/rendering/finale3DBossModelsBatch3.ts`):** Added research-matched rigs for *Mahoraga (Eight-Handled)* (winged eye-sockets, occipital crest tail, dark pleated hakama, Sword of Extermination, click-rotating golden Eight-Handled Dharma Wheel), *Ulquiorra Cifer (Segunda Etapa)* (bone-white torso w/ dripping void Hollow hole, green sclera + yellow slit eyes & tear streaks, snow-white curved horns, colossal scalloped bat wings w/ thumb claws, prehensile arrowhead tail, emerald *Lanza del Relámpago*), and *DIO (The World)* (dual-figure showcase: yellow cropped jacket, green heart headband/belt/knee-pads, curled gold boots, throwing knives, *The World* Stand w/ Egyptian crown, twin chrome oxygen tanks/hoses & spinning Time-Stop Clockwork Halo).
- [x] **5-Boss Batch 3-Tier Retrofit (`src/rendering/finale3DGeometry.ts`, `finale3DBossModelsExtra.ts`, `finale3DBossModelsFinale.ts`, `finale3DBossModelsBatch2.ts`):** Extracted shared `createTaperedTube`, `createSkullReliefGroup`, and `createTatteredPanelGeometry` helpers and retrofitted the 5 leanest existing 3D bosses (*Cyberdemon*, *The Hollow Knight*, *Metal Sonic*, *Lord Hades*, *Muzan Kibutsuji*) to match Batch 3 silhouette, anatomy, and PBR material fidelity while keeping all existing `anchorNodes` intact.
- [x] **Creator Tribute Flagships (`17 → 19` — `finale3DBossModelsAsmongold.ts`, `finale3DBossModelsFilian.ts`):** Built bespoke PBR rigs for **Asmongold** (16 swaying hair locks, articulated brows, crooked OTK crown, Dr Pepper sip idle, beveled greatsword, scattering shoulder & floor roaches) and **Filian** (10 swaying bob locks, twitching cat ears, bell choker, VR tracker pucks, glossy Fruit Snack pouch w/ gummy gems, 360° mid-air backflip `attack`, drywall-crash dropkick `slam`).
- [ ] **Remaining Batch 3/4 Procedural PBR Flagships (`19 → 22+`):** Candidates: *Darkness Devil* (`csm_boss_darkness`), *Cerberus* (`hd_boss_cerberus`), *Kaido of the Beasts* (`op_boss_kaido`), *Ganondorf* (`nin_boss_ganondorf`), *Yoriichi Tsugikuni* (`kny_boss_yoriichi`), *Davoth (Dark Lord)* (`dm_boss_davoth`), *Kars* (`jojo_boss_kars`), *Warwick* (`arc_boss_warwick`).
- [ ] **Material / Lighting Upgrade Pass:** Add richer roughness/metalness contrast, rim-lit silhouettes, articulated secondary appendages (capes, halos, wings), and tighter `naturalHeight` normalization across both `Finale3DBossViewer` and Vectormon HD-2D (`DualPassRenderer.ts`).
- [ ] **Optional Custom Blender `.glb` Assets:** Drop rigged `.glb` exports into `public/assets/models/<id>.glb`, validate via `npm run check:models`, and verify zero-console-warning loading + fallback when absent.

---

### 3. More Splash Screens & Parody Scenes (`38 → 50+`)
**Status:** `[~]` In Progress (`12` main titles, `42` taglines, Jukebox Scene Picker done; `38` scenes) · **Impact:** Medium · **Effort:** Low–Medium  
**Files:** `src/game/splashScreenData.ts`, `src/game/splashScreenData.test.ts`, `src/components/MusicJukeboxModal.tsx`, `src/components/SplashScreenOverlay.tsx`, `src/rendering/splashSceneRenderer.ts`, `src/rendering/splashScenesExtraA.ts`, `src/rendering/splashScenesExtraB.ts`, `src/rendering/splashScenesHd.ts`, `docs/SPLASHSCREEN.md`, `docs/TITLES.md`
- [ ] Add **12+ new animated parody scenes** (e.g. *Matrix Bullet-Time Dodge*, *Arcane Jinx Rocket Ride*, *Hades Styx Boatman Toll*, *Hollow Knight Bench Rest*, *Cyberpunk Sandevistan Afterimages*, *Dragon Ball Beam Struggle*, *DOOM Rip & Tear Elevator*, *JoJo Menacing Staircase*, *One Piece Gear 5 Bounce*, *Bongo Boss Desk Jam*, *Vectormon Tall Grass Ambush*, *Streets of Rage Street Trash Chicken*).
- [x] Expand `SPLASH_MAIN_TITLES` (`7 → 12`) and `SPLASH_TAGLINES` (`27 → 42`) covering newer modes (Vectormon HD-2D, Bongo Boss, Core Siege, Draft Arena, Vector Chess).
- [ ] Ensure every new scene honors `reducedFlashing` and strictly matte rendering when featuring South Park actors, plus passes `src/game/splashScreenData.test.ts`.
- [x] Add an optional **"Replay Splash" / Scene Picker** tab directly inside **Music Jukebox** (`MusicJukeboxModal.tsx`) so players can replay any of the 38 scenes (2D + HD 3D PBR) or trigger a Random Splash on demand.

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
**Status:** `[x]` Complete (`2026-12-21`) · **Impact:** High · **Effort:** Medium  
**Why it matters:** Player progress spans multiple separate `localStorage` keys (Vectormon, Bongo Boss, Boss Compendium, Display Settings, Audio prefs, Arcade modes). One backup file prevents accidental data loss between browser/Electron builds.
- [x] Build a pure `src/game/saveBackup.ts` schema (`SVBK1:` versioned JSON envelope with FNV-1a checksum validation & safe per-category merge/restore across 33 allowlisted keys, excluding internal sync metadata and cheat flags).
- [x] Add **Export `.json` / Copy `SVBK1:` Code / Import File / Paste Code / Reset Selected** inside a sleek **`Save Data`** tab in **Settings** (`SaveBackupHub.tsx` inside `MenuSettingsModal.tsx`) with live preview, segmented storage bar, Merge vs Replace toggle, and two-step inline reset confirmation.
- [x] Add unit tests (`src/game/saveBackup.test.ts`, `5/5` passing) covering corrupt payloads, tampered checksums, foreign key rejection, smart merge, replace mode, category reset, and round-trip fidelity.

---

### 7. Bundle Size & Lazy-Chunk Load-Time Audit
**Status:** `[x]` Complete (`2026-12-21`) · **Impact:** High · **Effort:** Low–Medium  
**Commands:** `npm run check:bundle`, `npm run build`
- [x] Upgraded `scripts/check-bundle-size.mjs` to parse `dist/index.html`, separate **Eager Cold-Boot** vs **Lazy On-Demand** chunks with raw + gzip sizes, track on-demand gallery portraits, and warn if eager gzip exceeds the `1,200 KB` soft budget.
- [x] Verified cold-boot architecture for modern connections & instant splash transitions: eager payload is **`867.7 KB` gzip** (`3,253.5 KB` raw, `11` chunks); **`vendor-three` (`168.9 KB` gz)**, **`vendor-firebase` (`182.8 KB` gz)**, and all `16` mode shells/modals (`29` chunks, `695.5 KB` gz) stay cleanly lazy-loaded. Intentionally kept tiny audio/catchphrase/Pixi chunks eager to prioritize zero-stutter runtime transitions over unnecessary async complexity.
- [x] Added a dedicated `data-sprites` cache chunk (`vite.config.ts`) isolating `vectormonSprites*` + shared `bossCatalog` data (`615.3 KB` raw / `185.6 KB` gz) from `index-*.js` (`1,400.2 KB → 1,211.2 KB` raw), and compressed the 6 `boss_portrait_*.jpg` gallery images in-place at full `896×1200` progressive quality 85 (**`5,322.1 KB → 1,254.1 KB`, `76.4%` smaller**).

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
**Status:** `[x]` Complete (`2026-12-21`) · **Impact:** Medium · **Effort:** Low–Medium  
**Files:** `src/game/audio.ts`, `src/game/audioDynamic.ts`, `src/game/audioDynamic.test.ts`, `src/components/BongoBossPet.tsx`, `src/components/BongoBossShell.tsx`, `src/components/BossPlayShell.tsx`, `src/components/VampireSurvivorsShell.tsx`, `src/components/VectorBrawlShell.tsx`, `src/components/VectormonShell.tsx`
- [x] Audit every mode entry/exit transition (Core Siege, Draft Arena, Vector Chess, Rhythm Duel, Be the Boss, Vector Brawl, Training Lab, Vectormon, Vectormon PvP, Bongo Boss) and add unmount `setBossThemeOverride(null)` + `setAudioStemState('calm')` resets in `BossPlayShell`, `VampireSurvivorsShell`, `VectorBrawlShell`, and `VectormonShell`.
- [x] Confirm global volume popover sliders (`Master`, `Music`, `SFX`, mute) consistently govern Web Audio, MP3 arcade tracks, transformation awaken SFX, Vectormon SFX (via `clampVolume01`), and Bongo Boss click packs (via `resolveScaledSfxGain`).
- [x] Add automated clamping, SFX scaling, stem lifecycle, and equal-power crossfade continuity tests inside `src/game/audioDynamic.test.ts`.

---

### 10. Cross-Mode Flow, Feng Shui & Time-Control Overhaul
**Status:** `[x]` Complete — Phases 1–5 Complete (`2026-12-21`) · **Impact:** Very High · **Effort:** Medium–High  
**Why it matters:** Audit across Core (`App.tsx`) and all 12 standalone shells showed inconsistent headers/exit labels, missing pause menus in 7 modes, speed controls in only 2 modes, missing `VolumeControlButton` in 9 shells, missing `reducedFlashing` wiring in 7 shells, and inconsistent tab-blur auto-pause and `document.body.dataset.state` updates. Grounded in Game Accessibility Guidelines (instant honest pause, `0.5×–2×` speed toggles decoupled from UI animation, clear focus rings) and arcade-hub UX (*Hades*, *Vampire Survivors*, *Balatro*: neutral archival chrome, generous negative space, adaptive mode accents, frictionless transitions).
- [x] **Phase 1 — Shared Mode Chrome & Pause/Escape Contract (`modeShellChrome.ts`, `ModeShellHeader.tsx`, `ModePauseOverlay.tsx`):**
  - Rolled out the Switch-glass 48px `ModeShellHeader` and `ModePauseOverlay` across all **10 playable standalone shells** (*Vampire Survivors*, *Mega & Sonic Boss Rush*, *Vectormon*, *Rhythm Boss Duel*, *Vector Chess*, *Be the Boss*, *Vector Brawl*, *Core Siege*, *Draft Arena*, *Vectormon PvP*) plus **Boss Training Lab** (`← Gallery`).
  - Wired global `Master` / `Music` / `SFX` / Mute / `Next Track` and `Reduced Flashing` props through `App.tsx` and `BossGalleryModal.tsx`; kept `Vector Chess` `1× / 2×` live while persisting `0.5×–2×` preferences in `localStorage` elsewhere with honest `"Saved · Live timing in Phase 2"` status copy.
  - Enforced universal `Escape` peeling (`close nested → cancel exit confirm → pause/resume → exit`), inline abandon confirmation only during active non-demo runs, simulation `pausedRef` guards in combat/rhythm/draft shells, and accurate `document.body.dataset.state` (`'title' | 'playing' | 'paused' | 'gameover'`). Verified with `src/game/modeShellChrome.test.ts` (`4/4` passing).
- [x] **Phase 2 — Universal Time Control & Auto-Pause Hook (`useGameClockControl.ts`):**
  - Extended `src/game/modeShellChrome.ts` with per-mode speed map persistence (`strikevector_mode_speeds_v1`, clean `1×` default per mode, strict preset sanitization), `speedSupport="locked"` enforcement, `shouldAutoPauseOnUnfocus`, and `runScaledSubsteps` (`maxRawDt = 0.05s`, safe sub-stepping at `1.5×/2×`, spiral-of-death cap). Verified with `src/game/modeShellChrome.test.ts` (`7/7` passing).
  - Created `src/hooks/useGameClockControl.ts` listening to both `visibilitychange` (`document.hidden`) and guarded `window.blur` (`!document.hasFocus()`) during active non-demo play, keeping the Switch-glass Pause Overlay open with a calm **`Paused — tab unfocused`** note on return and clearing held movement/action key sets to prevent stuck keys after Alt-Tab.
  - Upgraded `vampireSurvivorsEngine.ts`, `sideScrollEngine.ts`, and `vectormonEngine.ts` with live `setTimeScale` / `setPaused` (resetting timestamps & accumulators on resume), and wired all **10 playable shells** + **Boss Training Lab** (*Rhythm Boss Duel* locked strictly at **`1×`** for music sync with drift-free `pausedAtRef` shifting; *Vector Chess* expanded from `1×/2×` to full sub-stepped `0.5×–2×`; *Training Lab* accumulator-paced for slow-mo parry practice; *Vectormon PvP* & *Draft Arena* scaling AI delays).
- [x] **Phase 3 — Visual Feng Shui, Breathing Room & Mode Identity Harmony:**
  - Harmonized neutral dark `#070a12` top-bar chrome (`ModeShellHeader.tsx`, `ArenaForgeShell.tsx`) with subtle adaptive `accentHex` hairline tints per mode shell, crisp `focus-visible` outlines, and `tabular-nums` on header counters/timers.
  - Wired live `reducedFlashing` gating into `CoreSiegeShell` (shake + turret flash), `VectorChessShell` (unit hit flash + glow), `RhythmBossShell` (hit flash + lane flash alpha), `BossPlayShell` (shake + hit flash + glow), `VectorBrawlShell` (combined with `Shake Off`), `VampireSurvivorsShell` / `vampireSurvivorsEngine.ts` (shake + transform beam + softened rosary wash), `DraftArenaShell` / `VectormonPvpShell` / `BossTrainingLab`, and `ArenaForgeShell` (`sv-reduced-motion`).
  - Added a calm **`Last Played` / `Continue`** focal anchor and crisp `focus-visible` rings to `SwitchHomeMenu.tsx`.
- [x] **Phase 4 — Universal Quick-Help & Onboarding (`ModeControlsPopover.tsx`, `modeControlsData.ts`):**
  - Added pure unit-tested `src/game/modeControlsData.ts` (`modeControlsData.test.ts`) defining concise goals, keyboard bindings, gamepad notes, and 1-line tips for all 11 shells (`ModeSpeedId`), plus `ModeControlsPopover.tsx` with capture-phase `Escape` peeling.
  - Wired `helpModeId` directly into `ModeShellHeader.tsx` across all 10 shells + Training Lab (keeping `VectorChessShell`'s rich How to Play modal and unifying `VectorBrawlShell`'s inline popover).
- [x] **Phase 5 — Mode Drop-In Intro Splashes (`2–8s` Launch Transitions, Gaming Modes Only):**
  - Added pure unit-tested `src/game/modeIntroLogic.ts` (`modeIntroLogic.test.ts`, `4/4` passing) managing eligibility (all playable gaming modes; excludes *Arena Forge*, *Bongo Boss*, *Training Lab*, *Boss Gallery*, **Demo Mode**, retries, and `?autostart=1` / `?bongoPet=1` deep links), persisted **`strikevector_mode_intro_pref_v1`** preference (`Full (2–8s)` / `Quick (2s)` / `Off`), selection metadata, strict **South Park** matte paper flag, **Reduced Flashing / OS `prefers-reduced-motion`** gating, and zero-spoiler `???` masking for undefeated bosses.
  - Added lazy-loaded Three.js WebGL2 flagship diorama `src/rendering/MegaSonicIntroDiorama.ts` for **Mega & Sonic Boss Rush** (`5.8s` Full / `2.0s` Quick) uniting all **3 live PBR boss rigs** (*Dr. Ivo Eggman*, *Chaos Zero*, *Metal Sonic*) on a brushed hexagonal steel deck with `RoomEnvironment` IBL, 3-point studio lighting + softboxes (skipped strictly on software WebGL), instanced sweeping golden rings, `afterDraw` software-GL pacing, Canvas 2D trio silhouette fallback on context loss, and full resource disposal.
  - Added `src/components/ModeIntroOverlay.tsx` (`z-[115]`, separate from cold-boot `SplashScreenOverlay`) with capture-phase key/pointer/gamepad instant skip (`0.2s` fade), tab-blur pause & resume, themed Switch-glass placeholder cards for all other eligible modes, flat matte construction-paper override for **South Park**, and procedural `sfxBus` launch stings via `AudioEngine.playModeIntroSting()`.
  - Exposed **Mode Intros** inside **Settings → Display & Themes** (`MenuSettingsModal.tsx`) right beside *Flashing & Motion Effects* and orchestrated pre-mounted launches from `SwitchHomeMenu`, `ModeGalleryModal`, and `CustomizeModal` in `src/App.tsx`.

---

### 11. Gundam Multiverse 3D-HD RTS/FPS Hybrid Mode (`Mobile Suit Command / G-COMMAND`)
**Status:** `[~]` R&D Blueprint & Pre-Production Decisions Locked (`2026-12-21`) · **Impact:** Very High · **Effort:** High (multi-milestone M0 → M5)  
**Doc:** [`docs/GUNDAM-MODE-RD.md`](./GUNDAM-MODE-RD.md)  
**Why it matters:** First STRIKEVECTOR game mode built **solely on the 3D-HD (`Three.js` WebGL2) engine** — combining a *StarCraft 2*-style 2-camp RTS across Earth, Zero-G space, and O'Neill space colonies with seamless **Unit FPS Cockpit Possession** (+ optional *GTA / Gundam Breaker 4*-style 3rd-person camera), *Gundam Breaker 4* modular part customization/Synthesis/EX Mastery, and *SD Gundam G Generation* Warship Crew, GET Gauge, Development Tree, and Offline Patrol Dispatch systems.
- [x] **R&D Research & Architecture Blueprint:** Completed in `docs/GUNDAM-MODE-RD.md` covering RTS/FPS hybrid lessons (*NS2*, *Executive Assault 2*, *Battlezone*, *Silica*, *SC2*), heavy mecha/cockpit feel (*GBO2*, *Senjou no Kizuna*), all 11 Gundam timelines in anime release order, 3 playable theaters, dual-camera WebGL2 cockpit pipeline, `InstancedMesh` + Spatial Grid + Flow Field performance design, and M0–M5 prototype roadmap.
- [x] **Pre-Production Decisions Locked:** Placed in the existing **Mode Dropdown**; Story progresses in **anime release order** (`UC 1979 → AS 2022`); **True FPS default + optional GTA/GB4-style 3rd-person chase cam** (`F5`/`Y`); **single-player first** (deterministic decoupled sim ready for optional future direct-connect, zero server dependency).
- [x] **M0.1 — Core Types, Release-Order Catalog & UC 1979 Maps (`src/gundam/gundamTypes.ts`, `src/gundam/gundamCatalog.ts`, `src/gundam/gundamCatalog.test.ts`):** Pure headless domain contracts, all 11 timelines in ascending anime release order (`1979 → 2022`), 3 theater physics profiles, 7 mirrored SC2-style structures, 14 UC weapons, Earth Federation & Zeon starter rosters, 3 balanced/validated UC maps (*Side 7*, *Loum*, *Odessa* w/ symmetric `50.6m` rally-to-node clearance), plus relative `.glb` asset URL & colony zone helpers. Verified `5/5` Node tests passing.
- [x] **M0.2 — Map Nav Grid & Flow Field Pathfinding (`src/gundam/gundamNavGrid.ts`, `src/gundam/gundamNavGrid.test.ts`):** Zero-GC flat typed-array passability grid, dynamic per-scenario `navCellSizeM` scaling (`720m` colonies → `3.2km+` planetary/space sectors), pre-allocated binary min-heap integer octile Dijkstra Flow Fields (`10/14` costs, strict corner-cut blocking, LRU cache), destructible obstacle invalidation, DDA line-of-sight raycast, Minovsky/hazard/portal/altitude helpers. Verified `5/5` Node tests passing (100% reachability across all 3 UC maps; `10,000`-cell `3.2km` A Baoa Qu bake in `~11ms`).
- [ ] **M0.3 — Core Combat, Physics & Economy Loop:** Reuse `FixedTimestepAccumulator` & `createSimRngStreams` (`src/sim/simClock.ts`) for inertia, gravity/Zero-G drag, EN/heat/stagger, swept hit detection, resource harvesting, and build queues.
- [ ] **M0.4 — Faction AI, Save Schema & 100-Unit Bench:** Autonomous unit/commander AI, versioned `strikevector_gundam_save_v1`, and `< 4 ms/tick` headless benchmark.
- [ ] **M1 — 3D Sandbox, Dual-Camera Cockpit & 3rd-Person Toggle:** Procedural socketed *RX-78-2* vs. *Zaku II* kitbash rigs in Three.js, true FPS cockpit + `F5`/`Y` chase camera, wired into the existing Mode Dropdown.

---

### 12. LATENT DRIFT: v2.0 AI-Native Overhaul & Custom Vessels
**Status:** `[x]` Completed (`2026-12-21`) — All **Phases A–E** implemented & verified (`57/57` tests green) · **Impact:** Very High · **Effort:** High (Phases A–E)  
**Doc:** [`docs/MODE_SPEC_RESONANCE_ARCHIVE.md`](./MODE_SPEC_RESONANCE_ARCHIVE.md) (Section 8)  
**Why it matters:** Moves **LATENT DRIFT** decisively beyond grounded side-view wave combat into an unmistakably AI-native experience built around spatial embeddings, perplexity, probability sampling, habit prediction, and recursive Mandelbox/KIFS cathedral geometry.
- [x] **Cross-Mode Controller & Switch-Glass Upgrade Menus (`gamepadMenuNav.ts`, `LatentDriftShell`, `VampireSurvivorsShell`, `DraftArenaShell`, `SideScrollShell`, `VectorChessShell`, `App.tsx`):** Silent initial auto-focus (`data-gamepad-autofocus="true"` / `data-gamepad-initial="true"`), overlay scoping fixes, preserved `Escape`/`1–3` hotkeys, and cohesive Switch-glass styling across relic/level-up/draft/stage menus.
- [x] **3 Custom AI-Native Player Vessels (`src/rendering/latentDriftPlayerModels.ts`, `src/assets/images/vessel_*.jpg`):** *The Synapse Loom*, *The Probability Bell*, and *The Marginalia Moth* — bespoke 1:1 portraits on the Pre-Run Axiom Wall selector + live animated Canvas 2D vector sprites (mirrored by Mirror Ghost, `reducedFlashing`-safe, persisted via `selectedVessel`).
- [x] **v2.0 Spec Amendment (`docs/MODE_SPEC_RESONANCE_ARCHIVE.md` §8):** Locked design for zero-floor Embedding-Space Arena, Perplexity Combat, Live Branch Sampling, Habit-Predicting Finale Boss, and fractal cathedral visuals inspired by `docs/references/Recording_2026-12-21_202237_e19b724b.mp4`.
- [x] **Phase A — Pure Simulation Core (`src/game/latentDriftV2Core.ts`, `src/game/latentDriftV2Core.test.ts`):** Zero-floor 360° Embedding-Space gliding & `sampleEmbeddingWeights`, progressive **Fractal Cathedral Ascent** profiles (`4 → 6 → 8`-fold climb calibrated to 5 keyframes of the reference video), `perplexityTracker`, `branchSampler`, `habitPredictor`, mid-flight construct morphing (`0.35s`), and 4-bastion Mandala boss flow (`8/8` new tests; `21/21` Latent Drift tests passing). v1 `latentDriftLogic.ts` remains backward-compatible pending Phase B/C integration.
- [x] **Phase B — WebGL2 Fractal Cathedral Shader + Canvas 2D Fallback (`src/rendering/latentDriftBackdrop.ts`, `src/rendering/latentDriftConstructs.ts`, `src/rendering/latentDriftRenderer.ts`):** Low-res upscaled KIFS/Mandelbox cathedral tunnel shader (capped `840×472`, `<= 0.38` luminance cap, `reducedFlashing` safe) + automatic Canvas 2D coffered vault fallback driven by `getCathedralAscentProfile` (`4 → 6 → 8`-fold climb across Movements I → IV), 4 morphable Fractal Construct families, Perplexity Halo, 3-closest Probability Branch Ghost Trees, `0.45s` Boss Prediction Ghost, and 4-bastion Cathedral Mandala enclosure (`24/24` Latent Drift tests passing).
- [x] **Phase C — Controls & Minimal Diegetic HUD (`src/game/latentDriftV2Session.ts`, `src/game/latentDriftV2Session.test.ts`, `src/components/LatentDriftShell.tsx`):** Wired zero-floor 360° glide (`WASD`/Arrows) + `Space` Resonance Brake, live Perplexity Combat (`COLLAPSE` / `PERPLEXITY CRIT`), `BRANCH RIDE` overrides, `0.45s` Boss Prediction Ghost & `WEIGHT MISMATCH` feints, Quadrant Compass dot, Perplexity strip, compact `BRANCH`/`MISMATCH` badges, and **Run Habit Axiom** on Run Summary (`27/27` Latent Drift tests passing).
- [x] **Phase D — Cathedral Audio Synthesis (`src/game/latentDriftAudioParams.ts`, `src/game/latentDriftAudioParams.test.ts`, `src/game/audio.ts`, `src/components/LatentDriftShell.tsx`):** Continuous `musicBus` sub-harmonic manifold drone (quadrant cutoff/chorus blend, Origin Aperture swell, Movement I → IV lift, Mode Collapse detune/clamp) + `sfxBus` cues for Perplexity Crit, Branch Override, Mode Collapse, Boss Feint Mismatch, and `25%` HP Re-Weighting bell, with full mute/pause/unmount teardown (`35/35` Latent Drift tests passing).
- [x] **Phase E — Copy, Docs, Tests & Final Verification (`src/game/modeCatalog.ts`, `src/game/modeControlsData.ts`, `src/rendering/latentDriftRenderer.ts`):** Refreshed `MODE_CATALOG` tagline/meta (`Cathedral · AI-Native`) & `?` controls popover, removed dead Phase B silhouette helpers, synced all 5 docs, and verified `57/57` related unit tests + `compile_applet` + `lint_applet`.

---

### 13. Mega & Sonic Boss Rush Overhaul (Vectormon-Parity+)
**Status:** `[~]` Phases 1, 1.5 & 2 Complete (`2026-12-21`) — Stage Art, Genesis 1:1 Scale/Physics & Bespoke Hero Rigs complete; Phases 3–5 queued · **Impact:** Very High · **Effort:** High (Phases 1–5)  
**Why it matters:** Brings **Mega & Sonic Boss Rush** up to — and beyond — the visual craft benchmark set by **Vectormon** towns/wilds/sprites and the **HD 3D Boss Gallery**, eliminating primitive stick-figure hero rendering, sparse rectangular backdrops, and flat platforms while honoring strict South Park matte paper and Reduced Flashing rules.
- [x] **Phase 1 — Stage Art, Parallax Biomes & Set-Dressing Overhaul (`src/game/sideScrollStageArt.ts`, `src/game/sideScrollRender.ts`, `src/game/sideScrollStageArt.test.ts`):**
  - Replace minimal gradient/rectangle parallax with **12 universe- & biome-tailored parallax worlds** (*Green Hill*, *Chemical Plant*, *Kingdom Wilds*, *Kingdom City*, *Cyber Neon* w/ animated monorail, *Gothic Cathedral*, *Cosmic Wasteland*, *Snow Village*, *Tournament Arena*, *Metro Town*, *Emerald Wilds*, and flat-matte *South Park* paper-cutout town).
  - Add Vectormon-density **towns, villages, wilds & ground-line set dressing**: pitched-roof cottages w/ warm-lit paned windows, planter boxes & smoking chimneys, windmills, market stalls, gothic buttresses & rose windows, palm trees/totems/waterfalls & distant *Death Egg*, streetlamps w/ radial light pools, benches, wooden fences, wildflowers, shrines, braziers, snowmen, school bus & bus stops, cables, and monumental Boss Gate archways.
  - Upgrade ground decks & platforms with **cached offscreen tile textures**, overhanging grass/snow/steel caps, stratified earth/brick cutaway walls, and structural support pillars/trusses/hanging chains + sparse translucent foreground framing silhouettes (`1.18×`).
  - Wire `reducedFlashing` from `SideScrollShell` → `SideScrollEngine` → `SideScrollRenderSnapshot`, enforce strict flat matte construction-paper rendering (zero `shadowBlur`, zero glossy glow) on all South Park stages, and upgrade crates, barrels, springs, grind rails, crumbling bridges, boost pads, and boss gates.
- [x] **Phase 1.5 — Sega Genesis 1:1 Scale, Physics & Pacing Calibration (Gate before Phase 2!):**
  - *Researched canonical Sega Genesis Sonic benchmarks (`320×224` @ 60 FPS, `1 Genesis px = 1.40 world px` where our hero is `~55 px` tall):*
    - **Sprite-to-Screen Scale (biggest gap):** Genesis Sonic is `~29×39 px` (`32×48` box) = **`17.4%` of screen height** (`~5.7` Sonics tall, `~11` wide). Currently our `~52 px` hero in a `680 px` virtual height is only **`7.6%` of screen height (`13.1` heroes tall — less than half scale!)**. Target zoomed gameplay viewport **`~320–360 px` virtual height** (`~6×` hero height, `~570–640 px` wide at 16:9) and widen slightly during Boss Arena lock only as needed to frame both walls + boss.
    - **Momentum & Ground Physics (`1.4×` Genesis units, 60 Hz):** Top speed `6 px/f → 504 px/s` (current `415`), ground accel `0.046875 px/f² → 236 px/s²` (current **`2600` — 11× too twitchy!**), passive friction `0.046875 → 236 px/s²` (current `2200`!), active skid braking `0.5 → 2520 px/s²`, air accel `0.09375 → 473 px/s²` (current `1850`), gravity `0.21875 → 1102.5 px/s²` (current `1650`), jump impulse `-6.5 → -546 px/s` (current `-665`), variable **jump-release cutoff** `-4.0 → -336 px/s` (currently missing!), `0.96875` per-frame air drag while rising at speed, hard cap `16 px/f → 1344 px/s`.
    - **Spin-Dash, Springs & Slopes:** Chargeable Spin-Dash release `8–12 px/f → 672–1008 px/s` with true rolling inertia (no hard `0.34s` snap stop); Yellow/Red Springs `-10 / -16 px/f → -840 / -1344 px/s`; ground/roll slope factor (`0.125` running) ready for future curved hills/loops.
    - **Camera & Pacing:** Soft horizontal look-ahead/lag deadzone (`±64` Genesis px `≈ ±90` world px, scroll cap `16` Genesis px/f) + vertical tracking window so players see downrange at high speed. *Green Hill Act 1* is `10,288 × 1,566` Genesis px (~32 screens, ~45–90s); zooming our existing `~5,200–6,600 px` stages to 1:1 scale naturally turns them from `~4.3` zoomed-out screens (~12s) into **`~10–12` Genesis screens (~25–40s snappy Boss-Rush mini-Acts)**, while preserving `~775 px` boss arena pacing!
  - Apply matching **`1.4×` scale pass** to `sideScrollStageArt.ts` props/houses/trees/platforms once zoomed camera is enabled so towns feel monumentally chunky like Genesis *Green Hill* / *Chemical Plant* (not oversized giants).
- [x] **Phase 2 — Bespoke Hero Overhaul: "Mega Striker" & "Sonic Dasher" (`src/game/sideScrollHeroSprites.ts`, `src/game/sideScrollHeroSprites.test.ts`, `src/components/HeroPreviewCanvas.tsx`):**
  - Replaced primitive stick/arc `drawHero()` and placeholder afterimages/PB ghost with a **1,892-line articulated Canvas 2D hero rig module** (~600+ lines per hero, well above the ~197 lines/sprite Batch 9 benchmark) supporting **11 poses** (`idle`, `run`, `peel_out`, `jump_rise`, `fall`, `hover`, `spin_dash`, `skid`, `grind`, `hurt`, `victory`).
  - **Mega Striker:** flowing multi-segment scarlet scarf trail, sculpted helmet dome w/ sagittal crest jewel & ear turbine pod, expressive blinking face, armored torso w/ core diamond & shoulder pauldron, heavy thruster jet boots w/ dual plasma plumes, and evolving **X-Buster Arm Cannon** (Tiers 1–8: top stabilizer fin, lower rail claw, Omega halo prongs, capacitor core & rotating charge vortex) plus **stolen boss weapon palette swaps**.
  - **Sonic Dasher:** sculpted 3-quill Genesis silhouette (dramatically upward-lifted in Super/Hyper!), peach muzzle & connected eye mask w/ emerald/red/violet irises, white cuffed gloves (pointing victory taunt!), cuffed power sneakers w/ gold buckles & Tier 3–8 speed cleats/wings, **figure-eight super-peel-out leg blur**, serrated 8-spike **Spin-Dash ball** w/ ground sparks, **DBZ / Super golden-to-Hyper silver lightning aura**, and strict flat-matte **South Park paper-cutout** variants for both heroes.
  - Added live animated **`HeroPreviewCanvas`** inside **Customize** hero cards (`App.tsx`), the top-left HUD vitals card, and Game Over / Victory hero switcher cards (`SideScrollShell.tsx`).
- [ ] **Phase 3 — Biome-Themed Enemies, Interactables & Arena Set Pieces:**
  - Replace generic slime domes with biome-tailored badniks/critters (Moto-Bug-style clockwork hoppers, hovering turret drones, gothic gargoyle/slime wisps, cyber data-bugs, South Park paper minions) with telegraph animations and hit-react debris.
  - Add biome-specific destructible variants (supply monitors, emerald canisters, barrels, paper gift boxes), dynamic water/waterfall splash strips, drifting ambient fauna (birds, bats, koi/fireflies), and multi-variant Boss Arena backdrops tied to `seed % 3`.
- [ ] **Phase 4 — Game Feel, Camera, Audio & HUD Craft:**
  - Dynamic look-ahead + smooth vertical camera lead for high/low split chunks, crisp micro-hitstop & spark bursts on stomps/charged shots, speedlines gated by `reducedFlashing`, and seamless **biome ambience audio layers** (wind, rain, crowd murmur, industrial hum, forest birds).
  - Refresh the in-run HUD/boss-intro title card & stage-clear splits with Switch-glass polish while keeping 100% readable contrast and zero pill clutter.
- [ ] **Phase 5 — Optional HD-2D / Three.js Showcase Edition:**
  - Mirror Vectormon's HD-2D toggle with an optional Three.js orthographic diorama pass reusing `MegaSonicIntroDiorama`'s PBR lighting & boss rigs on Boss Arenas and curated showcase stages.

---

## External / Deferred Items
- `[!]` **Deploy `firestore.rules`:** Intentionally deferred until hosting is ready (see `docs/completed/ACTION-PLAN.md`, Section 3.4).

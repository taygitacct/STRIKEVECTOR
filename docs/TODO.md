# STRIKEVECTOR — TODO & Next Upgrades Backlog

> Active living backlog updated **2026-12-21**.
> All completed milestones and historical logs live in [`docs/completed/done.md`](./completed/done.md) alongside archived plans/specs in [`docs/completed/`](./completed/).

---

## Current Baseline Snapshot
- **Vectormon Bespoke 1:1 Sprites:** `193 / 324` registered (`131` remaining in `VECTORMON_DEX`; **Batch 9 complete `25 / 25`** at ~185 lines/sprite avg, beating Batch 7 `96` and Batch 8 `176` avg) — now rendered live across **Boss Gallery Museum**, **Core Arena (PixiJS v8 Tier 3 fallback)**, **all 33 2D Splash Scenes**, **Mega & Sonic Side-Scroller**, **Vampire Survivors**, **Rhythm Duel**, **Vector Chess**, **Be the Boss**, **Draft Arena**, **Training Lab**, and **Bongo Boss**
- **3D Flagship Bosses:** `14` procedural PBR rigs (custom `.glb` drop-in slots ready in `public/assets/models/<id>.glb`)
- **Splash Screens:** `38` animated scenes, `12` main titles, `42` taglines (replays from Jukebox return straight to the **Splash Scenes** tab)
- **Music Catalog:** `240` procedural + arcade tracks across `27` banks (opened from the circular bottom dock)
- **Themed Universes:** `19` universes powering Core, Gallery, Training Lab, and side modes
- **Secrets & Integrity:** Hidden **The Cheat** console (unlocked via **About STRIKEVECTOR** + custom chime) with 6 live toggles & `cheatsEnabled` leaderboard flag (`Cheat` badge on Global/Local tables; DB/Firestore rules updated — redeploy backend rules/schema before relying on live server)
- **Boss Vault Browsing:** **Boss Gallery**, **Boss Avatar Selector**, and **All Modes Gallery** paginated at **8 per page** (`BossPaginationBar` + shared `paginateItems()` helpers)
- **Console Home UI:** Nintendo Switch–style home shelf + fullscreen hero stage + single-home circular bottom icon dock (`MODE_CATALOG` 39 modes, wireframe PNG drop-in slots ready at `public/assets/modes/<id>.png` & `<id>-hero.png`)

## Status Legend
- `[x]` Complete & verified
- `[~]` In progress
- `[ ]` Proposed / ready to pick up
- `[!]` Deferred / waiting on external setup (e.g. hosting)

---

## Content Expansion Backlog

### 1. Upgraded Bespoke Vectormon 1:1 Pixel Sprites (`193 → 324`)
**Status:** `[~]` In Progress (`193 / 324` done; `131` remaining) · **Impact:** Very High · **Effort:** Medium per 25-sprite pack  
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
- [ ] **Batch 10+ (`193 → 324`):** Remaining creators, VTubers, South Park civic/celebrity bosses, and remaining Chainsaw Man, Cyberpunk 2077, Arcane, Hollow Knight, Hades, JJK, Demon Slayer, JoJo, Bleach, and DOOM roster members until `324 / 324` bespoke coverage is achieved.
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
**Status:** `[x]` Complete (`2026-12-21`) · **Impact:** Medium · **Effort:** Low–Medium  
**Files:** `src/game/audio.ts`, `src/game/audioDynamic.ts`, `src/game/audioDynamic.test.ts`, `src/components/BongoBossPet.tsx`, `src/components/BongoBossShell.tsx`, `src/components/BossPlayShell.tsx`, `src/components/VampireSurvivorsShell.tsx`, `src/components/VectorBrawlShell.tsx`, `src/components/VectormonShell.tsx`
- [x] Audit every mode entry/exit transition (Core Siege, Draft Arena, Vector Chess, Rhythm Duel, Be the Boss, Vector Brawl, Training Lab, Vectormon, Vectormon PvP, Bongo Boss) and add unmount `setBossThemeOverride(null)` + `setAudioStemState('calm')` resets in `BossPlayShell`, `VampireSurvivorsShell`, `VectorBrawlShell`, and `VectormonShell`.
- [x] Confirm global volume popover sliders (`Master`, `Music`, `SFX`, mute) consistently govern Web Audio, MP3 arcade tracks, transformation awaken SFX, Vectormon SFX (via `clampVolume01`), and Bongo Boss click packs (via `resolveScaledSfxGain`).
- [x] Add automated clamping, SFX scaling, stem lifecycle, and equal-power crossfade continuity tests inside `src/game/audioDynamic.test.ts`.

---

### 10. Cross-Mode Flow, Feng Shui & Time-Control Overhaul
**Status:** `[ ]` Planned (`2026-12-21`) · **Impact:** Very High · **Effort:** Medium–High  
**Why it matters:** Audit across Core (`App.tsx`) and all 12 standalone shells showed inconsistent headers/exit labels, missing pause menus in 7 modes, speed controls in only 2 modes, missing `VolumeControlButton` in 9 shells, missing `reducedFlashing` wiring in 7 shells, and inconsistent tab-blur auto-pause and `document.body.dataset.state` updates. Grounded in Game Accessibility Guidelines (instant honest pause, `0.5×–2×` speed toggles decoupled from UI animation, clear focus rings) and arcade-hub UX (*Hades*, *Vampire Survivors*, *Balatro*: neutral archival chrome, generous negative space, adaptive mode accents, frictionless transitions).
- [ ] **Phase 1 — Shared Mode Chrome & Pause/Escape Contract (`ModeShellHeader.tsx`, `ModePauseOverlay.tsx`):**
  - Standardize one predictable top bar layout across all modes: left (`← Menu` + `Pause`), center (mode title + accent-tinted phase/wave/round badge), right (Speed toggle + `CpuAutoPlayToggle` + `VolumeControlButton` + `?` Controls).
  - Build a unified `ModePauseOverlay` following the *Frictionless Exit* rule: **Resume**, **Game Speed (`0.5× / 0.75× / 1× / 1.5× / 2×`)**, **Audio / Reduced Flashing quick toggles**, **Restart**, and **Exit to Menu** (confirming only when abandoning an active run in progress).
  - Enforce one universal `Escape` hierarchy (`close modal → pause/resume → exit prompt → menu`) and accurate `document.body.dataset.state` (`'title' | 'playing' | 'paused'`) across all 12 shells.
- [ ] **Phase 2 — Universal Time Control & Auto-Pause Hook (`useGameClockControl.ts`):**
  - Centralize `paused`, `togglePause()`, and `speedScale` (`0.5 | 0.75 | 1 | 1.5 | 2`) with safe `dt` clamping so resuming never spikes physics or teleports enemies.
  - Add automatic pause on `visibilitychange` (`document.hidden`) and window `blur` during active play across standalone shells (with a calm "Paused — tab unfocused" return state).
  - Roll out to real-time shells first (`CoreSiegeShell`, `BossPlayShell`, `VampireSurvivorsShell`, `VectorBrawlShell`, `RhythmBossShell`), then unify `DraftArenaShell` and `VectorChessShell`'s existing `speedMul` controls onto the same component.
- [ ] **Phase 3 — Visual Feng Shui, Breathing Room & Mode Identity Harmony:**
  - Unify neutral dark surface tokens (`#070a12` frame, consistent border alpha, uniform `z-index` strata, consistent top bar height) while using one adaptive mode accent glow (preserving strict flat matte zero-glow styling in South Park).
  - Wire `reducedFlashing` into all remaining shells (`CoreSiegeShell`, `VectorChessShell`, `RhythmBossShell`, `BossPlayShell`, `VectorBrawlShell`, `VampireSurvivorsShell`, `ArenaForgeShell`).
  - Apply crisp keyboard/gamepad focus rings and `tabular-nums` on all timers, scores, and counters to stop layout jitter; tighten `MainMenuHub` with a calm "Continue / Last Played" focal anchor.
- [ ] **Phase 4 — Universal Quick-Help & Onboarding (`ModeControlsPopover.tsx`):**
  - Extract `VectorChessShell`'s "How to Play" pattern into a concise, data-driven popover triggered by `?` in every mode header (mode goal + keyboard/touch/gamepad controls in 1–2 lines per action).
- [ ] **Phase 5 — Mode Drop-In Intro Splashes (`2–8s` Launch Transitions, Gaming Modes Only):**
  - **Concept & Goal:** When the player hits **Start** on an actual playable game mode, play a crisp, animated **`2.0s–8.0s` drop-in splash scene** showcasing what they actually selected (hero, boss, starter, universe, stage, difficulty, or song BPM), pre-mounting the real mode underneath so the final `0.5s` wipe drops straight onto frame 1 with zero black flash or loading seam.
  - **Strict Mode Eligibility (Actual Gaming Modes Only):**
    - *Included:* Core (*Survival*, *Story*, *Roguelike*, *Local Co-Op*, *Local PvP*, *Online* pre-match sync), *Dark Souls Gauntlet*, *South Park*, all **19 Themed Universes**, *Mega & Sonic Boss Rush*, *Vampire Survivors*, *Vectormon* & *Vectormon PvP*, *Vector Chess*, *Vector Brawl*, *Be the Boss*, *Core Siege*, *Draft Arena*, and *Rhythm Boss Duel*.
    - *Excluded:* Non-match tools, editors & companions (**Arena Forge**, **Boss Gallery/Vault**, **Training Lab**, **Bongo Boss** desktop pet), menu modals (**Jukebox**, **Daily Challenges**, **Leaderboard**, **Settings**), **Demo Mode** rotation loops, instant **Retry / Rematch** restarts (keep retries frictionless), and `?autostart=1` / `?bongoPet=1` deep links.
  - **Pacing Tiers & Player Time Control:**
    - *Quick Arcade (`2.5–3.5s`)* for snappy session modes (*Survival*, *Draft Arena*, *Vector Brawl*, *Vector Chess*, *Rhythm Boss*, *Core Siege*, *Vectormon PvP*).
    - *Cinematic Feature (`4.5–7.5s`)* for campaign/world launches (*Story*, *Roguelike*, *Dark Souls Gauntlet*, *South Park*, **19 Themed Universes**, *Mega & Sonic*, *Vampire Survivors*, *Vectormon*, *Be the Boss*).
    - Add a persisted **"Mode Intros"** preference (`Full 2–8s` / `Quick 2s` / `Off`) in Settings so speedrunners and repeat players always own the clock.
    - Instant skip on any key press, click/tap, or gamepad button (`0.2s` fade using capture-phase listeners so inputs never leak onto frame 1), plus `pause` awareness if the tab blurs mid-intro.
  - **Selection-Aware Scene Templates (Reusing Live Rigs & Shared Helpers):**
    - *Core / Story / Survival / Roguelike:* Arena shutter slam + chosen stickfighter landing drop-in + mode/difficulty badge zooming directly into Wave 1.
    - *Dark Souls Gauntlet:* Rising bonfire embers + chapter title card (`CHAPTER I · UNDEAD CRYPT`) + drifting ash reveal.
    - *South Park:* Strictly **matte construction-paper** curtain pull / bus-stop hop-in with **zero glow/blur** and flat comic typography.
    - *19 Themed Universes:* Signature palette wipe + 1 tailored micro-beat (*Matrix* code rain freeze, *DBZ* ki flare, *Cyberpunk* Sandevistan streak, *JoJo* `ゴ` crosswalk pose, *Hollow Knight* bench gleam, *One Piece* ocean spray, etc.) + active universe mechanic callout.
    - *Mega & Sonic Boss Rush:* Side-scroll stage shutter (`ACT 1`) + chosen hero entry (*Mega Striker* buster charge / *Sonic Dasher* spin-dash ring burst).
    - *Vampire Survivors:* Gothic bell pulse + crimson mist parting over survivor silhouette and glowing slime eyes.
    - *Vectormon / Vectormon PvP:* Crisp pixel-art encounter/town postcard featuring the player's actual lead companion hopping in (or VS split-card for PvP).
    - *Vector Chess:* Isometric board tile cascade + synergy emblem banner (`3v3 / 5v5 · ROUND 1`).
    - *Vector Brawl:* Slanted Smash-style roster VS strip + punchy stage reveal (`READY!`).
    - *Be the Boss:* Letterbox spotlight framing the **chosen Boss Vault rig** in an enrage pose against incoming hero silhouettes (strictly zero-spoiler).
    - *Core Siege:* Blueprint grid sweep + turret silhouettes locking online around the pulsing Core.
    - *Draft Arena:* Split card-slam duel banner + arena spotlight crossfade.
    - *Rhythm Boss Duel:* Equalizer wave swell + vinyl BPM/track card pulsing on beat beside the selected boss rig.
  - **Audio, Accessibility & Zero-Spoiler Contracts:**
    - Short mode-matched procedural sting gated by global `Master` / `SFX` / `muted` (`resolveScaledSfxGain`) seamlessly crossfading into the mode's actual OST so music never restarts or stutters.
    - Strict **`reducedFlashing`** compliance (disable strobes, white flashes, rapid speedlines, and 3D enrage flares; keep calm slide/opacity transitions) and strict South Park matte paper rules.
    - Strict **Zero-Spoiler Vault** rule (never render undefeated Boss Vault names/silhouettes in rival slots or background props).
  - **Proposed Files & Tests:** `src/game/modeIntroData.ts` (eligibility map, duration tiers, scene metadata, copy builders + `modeIntroData.test.ts`), `src/rendering/modeIntroRenderer.ts` (Canvas 2D scenes reusing `canvas2dRigAdapter.ts`, `splashSceneShared.ts`, and `vectormonSprites.ts`), and `src/components/ModeIntroOverlay.tsx` (`z-[115]` thin overlay separate from cold-boot `SplashScreenOverlay`).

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

## External / Deferred Items
- `[!]` **Deploy `firestore.rules`:** Intentionally deferred until hosting is ready (see `docs/completed/ACTION-PLAN.md`, Section 3.4).

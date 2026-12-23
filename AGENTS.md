# AGENTS.md — STRIKEVECTOR Architecture, Maintainer & Coding-Agent Guide

This file is the single canonical engineering handbook for human developers, maintainers, and AI coding agents working on **STRIKEVECTOR**. Read it before editing engines, renderers, modes, bosses, soundtracks, UI shells, or packaging scripts.

> For player-facing feature summaries, rosters, and controls, see `README.md`. For date-stamped history, see `CHANGELOG.md`. For the completed 6-phase visual/lighting roadmap, see `current-upgrade.md` and `upgrades-changelog.md`.

---

## 1. Architecture at a Glance

STRIKEVECTOR is a TypeScript + React 19 + Vite + Express application pairing imperative simulation/rendering engines with a declarative React shell, procedural Web Audio synthesis, and optional backend/desktop targets:

1. **Core Stickfighter Engine (`src/game/engine.ts` + `src/game/rig.ts` + `src/rendering/`)**
   - Rendered with **PixiJS v8** (WebGL2/WebGPU) using a three-channel `RenderLayers` pipeline (`albedo`, `normal`, `emissiveOccluder`, `postEffects`), procedural 2.5D IK stickfighters, South Park construction-paper cutouts, 19 themed universe rigs, multi-plane parallax `StageRenderer`, mode/fandom-themed `graffitiArt.ts`, half-res 2D Radiance Cascades GI (`LightingPipeline` + `graphicsQuality`), `CombatJuice` post-FX (`ShockwaveFilter`/`RGBSplitFilter`), and optional Blender 3-pass sprite atlases (`SyncedAnimatedSprite` + `tools/render_spritesheet_passes.py`).
   - Supports dynamic Boss Phase II transitions, destructible stage props/floor decals, perk synergy evolutions, ascension mutators (`coreUpgrades.ts`), and data-driven signature universe mechanics across all 19 themed worlds (`universeMechanics.ts`).
   - Toggle debug buffers anytime with **`F1`–`F5`** (Albedo, Normals, Emissive/Occluder, SDF, GI Irradiance).
   - Emits throttled read-only `HudSnapshot` and `GameState` events out to `src/App.tsx` via callbacks (`onHudUpdate`, `onStateChange`, `onGameOver`, `onDraftGamepadNav`).
2. **Vampire Survivors Engine (`src/game/vampireSurvivorsEngine.ts` + `src/game/vampireSurvivorsData.ts` + `src/game/vsStageVisuals.ts` + `src/game/vsHelpers.ts` + `src/rendering/VsWebGLHordeLayer.ts`)**
   - Hybrid **PixiJS v8 WebGL2 horde layer** (shadow pass + archetype sprite pools) with **HTML5 Canvas 2D** fallback (`0.92×` wider world zoom via `VS_WORLD_ZOOM`, `VS_WORLD_TILE = 84`, ~85% more visible arena area than legacy `1.25×`) inside `src/components/VampireSurvivorsShell.tsx` (selected via *Vampire Survivors Mode* in the Main Menu dropdown).
   - Pulls playable characters from Core Stickfighters, South Park Boys (borderless paper cutouts via `drawRigToCanvas` + `SouthParkBoyPortrait` cards), all 19 Themed Universes, and unlocked Compendium Boss Avatars (rendering bespoke pixel sprites when available); spawns **5 classified swarm archetypes** (`flyer`, `runner`, `brute`, `caster`, `cutout`) with translucent anime slimes and compact radii along the furthest on-screen perimeter (`computeFurthestOnScreenSpawn`) alongside mini-bosses (all **53/53 Creator Boss elites** linked via `catalogId` for bespoke 1:1 sprites) and all **324 bosses**, **8 arenas** with unified SE directional lighting (strict matte flat on `south_park_basin`), 12 evolvable auto-weapons, 13 passives, enlarged `215`px magnetic XP/item pickup pull (`stepMagnetPickup`), deterministic solid world obstacles, **29 per-stage Relics** (`4` each on original 5 + `3` each on 3 new), Gold PowerUps shop, `drawVsHeroSprite` anime starter hero, scaled DBZ-style Ascension forms, and a live Escape-menu tactical radar (`VsTacticalMap.tsx`).
3. **Mega & Sonic Side-Scroller Engine (`src/game/sideScrollEngine.ts` + `src/game/sideScrollLogic.ts`)**
   - Rendered on **HTML5 Canvas 2D** inside `src/components/SideScrollShell.tsx` (selected via *Mega & Sonic Boss Rush (Side-Scroller)* in the Main Menu dropdown while preserving STRIKEVECTOR's native `sv-menu-themed` styling and hiding weapon dropdowns).
   - Features Basic Player Select (*Mega Striker* Arm Buster vs *Sonic Dasher* Power Spin-Shoes), **Mega Man Weapon-Steal** + **Master Weapon Wheel** (`R` / `Q`/`E`), **Ring Shield** hit-absorption meter, **Grind Rails & Crumbling Bridges**, **PB Ghost Replay Racing** (`strikevector_ms_ghosts_v1`), Hold-Jump short flight/hover, bouncing Slimes, centered cinematic boss arena with dual left/right barriers, auto-collected multi-item boss drops, **324 themed boss stages** with boss entrance + `BOSS OST` themes, DBZ transformations, and speedrunner split/PB tracking.
4. **Vectormon Handheld RPG Engine (`src/game/vectormonEngine.ts` + `vectormonData.ts` + `vectormonWorld.ts` + `vectormonLogic.ts` + `vectormonEndgame.ts` + `vectormonSprites.ts` + `vectormonWorldArt.ts`)**
   - Rendered on **HTML5 Canvas 2D** (`320×288` crisp pixel art) inside `src/components/VectormonShell.tsx` (Wide Game Gear & Classic Game Boy Color virtual shells with 4 finishes, preserving STRIKEVECTOR menu styling and hiding weapon dropdowns).
   - Implements the classic Pokémon Red & Blue loop: bedroom PC Potion withdrawal → Mom → Prof. Mon Route 1 interception & starter triangle → Rival Kai → **42 connected maps** (10 distinct towns, 9 wild routes with hoppable ledges & item balls, 10 V-Centers with healing/Mart/PC Box, 10 Gyms) → all **324 bosses** in `VECTORMON_DEX` → Hall of Fame, plus Battle Tower, Nuzlocke, Randomizer Seed, `SVTM1:` Team Export, 2-frame idle sprites, Collector Battle Portrait Cards, follow-along lead companion, and `localStorage` auto-save.
5. **Rhythm Boss Duel & Boss Vault Training Lab (`src/game/rhythmLogic.ts`, `src/components/RhythmBossShell.tsx`, `src/components/BossTrainingLab.tsx`)**
   - Full-viewport 4-lane beat-synced Canvas rhythm duel converting any boss track's BPM and note arrays into `Easy`/`Normal`/`Hyper` charts with saved scores (`strikevector_rhythm_scores_v1`).
   - Interactive Boss Vault Training Lab sandbox with target boss dummy selector, **Freeze Frame / Step +1f** hitbox inspector, and rolling 3s Live/Peak DPS telemetry.
6. **Procedural Web Audio & Music Catalog (`src/game/audio.ts` + `musicArrangements.ts` + `musicTracks.ts` + `musicFandoms.ts` + `musicVectormon.ts` + `musicCatalog.ts`)**
   - Synthesizes all SFX and **245 tracks across 28 soundtracks** (Arcade MP3s, Symphonic Rock, Gothic Opera, Dark Souls, South Park, Vampire Survivors, Mega & Sonic, 19 Themed Universes/Fandoms, **102** Vectormon chiptune tracks) across 13 hardware/genre synth profiles, plus universal per-boss `BOSS OST · ...` overrides for every boss in `BOSS_CATALOG`.
7. **Declarative UI Shell, Backend & Packaging (`src/App.tsx`, `src/components/`, `server.ts`, `src/db/`, `electron/`, `scripts/`)**
   - Express + WebSocket multiplayer relay (`port 3000`), optional Drizzle PostgreSQL leaderboards + Firebase auth, and release pipelines for itch.io HTML5 (`package:itch`), Windows self-hosted server (`package:win`), and Electron desktop `.exe` (`package:exe`, themed with tracked `electron/icon.ico` and runtime `electron/icon.png`).

---

## 2. Repository Directory Map

### Root Files & Config
| File | Purpose | When to Edit |
| --- | --- | --- |
| `AGENTS.md` | This canonical architecture, maintainer, and coding-agent handbook | Updating project rules, module map, invariants, or workflows |
| `README.md` | Player-facing overview, rosters, controls, and quick-start scripts | Updating user-facing features or controls |
| `CHANGELOG.md` | Date-stamped log of additions, changes, and bug fixes | Logging releases and feature batches |
| `current-upgrade.md` & `upgrades-changelog.md` | Completed 6-phase visual fidelity, lighting, asset pipeline, and UI overhaul plan + dedicated upgrade changelog | Tracking rendering/lighting/UI upgrade milestones |
| `server.ts` | Express + HTTP + WebSocket entry point (`port 3000`). Serves `/api/health`, `/api/rooms`, `/api/export/itch`, `/api/export/screenshots`, `/api/shutdown`, leaderboard/profile endpoints, and mounts Vite in dev or `dist/` in prod | Online APIs, server startup, or static export endpoints |
| `package.json` | Scripts (`dev`, `build`, `build:server`, `lint`, `package:itch`, `package:win`, `package:exe`, `electron:preview`), deps, and targeted `overrides` keeping `npm install` warning- and vulnerability-free | Updating scripts or dependencies (keep overrides intact) |
| `vite.config.ts` | Vite + React + Tailwind v4 build config (`base` uses `./` when `VITE_ITCH_STATIC=true`; `manualChunks` splits vendor chunks plus cacheable `data-sprites` for `vectormonSprites*` & shared `bossCatalog`) | Build/plugin configuration |
| `scripts/check-bundle-size.mjs` | Eager cold-boot vs lazy on-demand bundle reporter (`npm run check:bundle`) with raw + gzip sizes, portrait totals, and soft budget warnings | Bundle/asset regression checks |
| `electron-builder.json` | Windows Electron x64 Portable & NSIS Setup `.exe` build config (wired to tracked `electron/icon.ico`) | Changing desktop packaging metadata/targets |
| `electron/` | Desktop host (`main.cjs`, `preload.cjs`, `icon.ico`, `icon.png`): borderless fullscreen default matching desktop resolution, persisted `display-settings.json` IPC (`Native/480p/720p/1080p/1440p/2560p` + borderless toggle), `F11`/`Alt+Enter`, offline `dist-electron/` boot, strict single-instance lock (`app.exit(0)` on duplicates), and full teardown of tray, Bongo pet window & Windows global input watcher on main-window close (`forceShutdownApp`) | Window behavior, IPC settings, lifecycle teardown, or desktop icons |
| `firebase-applet-config.json` | Client Firebase project config for optional auth/leaderboard sign-in | Firebase project configuration |
| `docs/TODO.md` | Living ranked feature backlog (`docs/completed/ACTION-PLAN.md` and `docs/completed/visual-lighting-spec/` archive completed plans and shader/lighting specs) | Planning and tracking upcoming iterations |
| `docs/SPRITES-AGENTS.md` | Standalone **4× Canvas 2D bespoke sprite authoring guide** (`272×264` grid, `ctx.scale(0.25, 0.25)`, file references, template, registration & test commands) | Authoring or upgrading bespoke character/boss sprites |

### Core Game Modules (`src/game/`)
| Module | Responsibility |
| --- | --- |
| `engine.ts` | `StickFighterEngine`: arena rendering, Matrix digital rain, stage themes, player/enemy state machines, melee/ranged combat, hitstop/slow-mo/shake, Fisher-Yates boss decks & cinematics, spawn shields, Phase II, destructible props, pickups, perks, dynamic Surge labels, and `HudSnapshot` emission |
| `rig.ts` | Procedural PixiJS `Graphics` + `VerletRagdoll` renderers: `updateRigAndDraw` (stick fighters, DBZ transformation aura/hair/orbs, Creator/Souls boss capes & accessories), `drawSouthParkCharacter`, and `drawThemedUniverseCharacter` |
| `types.ts` | Shared TypeScript contracts (`GameMode`, `ThemedUniverseId`, `NonStandardGameModeId`, `GameState`, `RunOptions`, `HudSnapshot`, `PlayerHudInfo`, `RunSummary`, `LocalRecords`, etc.) |
| `bosses.ts` | `CREATOR_BOSSES` (**53** YouTube/Twitch/Kick bosses incl. *Shoe0nHead*), `DARK_SOULS_CHAPTERS` (**10** chapters across 30 floors with minions, mini-bosses, and 10 bosses on `3, 6, ..., 30`), `BossProfileDef`, and `BossAccessoryKind` |
| `themedUniverses.ts` / `themedUniversesBatchA.ts` / `themedUniversesBatchB.ts` | Unified data specs (`THEMED_UNIVERSES`, `NON_STANDARD_MODE_OPTIONS`) across **19 themed universes** (9 core + 10 fandom expansions: `jujutsu_kaisen`, `demon_slayer`, `chainsaw_man`, `hazbin_hotel`, `hades`, `hollow_knight`, `jojo`, `bleach`, `arcane`, `doom`) |
| `southPark.ts` | `SOUTH_PARK_BOYS` (Stan, Kyle, Cartman, Kenny), `71` regular enemies, `25` Celebrity Mini-Bosses, `42` Bosses, and `13` South Park stages (incl. Canadian DLC / Imaginationland mini-arc) |
| `southParkBoysRig.ts` | Modern-season borderless construction-paper cutout rigs for Stan, Kyle, Cartman & Kenny, canonical TV matte palettes, replacement eye/mouth/hand resolver, 3/4 facing parallax, cached `256×256` cardstock grain pattern, and matte episode weapons (shared with `SouthParkBoyPortrait.tsx`, Core Arena, Training Lab & Vampire Survivors) |
| `southParkExtras.ts` | Canadian DLC / Imaginationland stages (`canada_border`, `scotts_igloo`, `imagination_citadel`), matte comic speech-bubble callouts, cardboard-flap wobble physics, and flat scissors-cut stage props |
| `bossCatalog.ts` | Unified **324-boss** compendium (`BOSS_CATALOG`), `localStorage` persistence (`strikevector_boss_compendium_v1`), kill tracking across all **24** `BossGameModeCategory` tabs, `getBossAvatarShoutLines`, and zero-spoiler `getModeBossStats` masking |
| `bossCatchphrasesCore.ts` / `SouthPark.ts` / `Themed.ts` / `FandomsA.ts` / `FandomsB.ts` | Catchphrase banks wired into `getBossAvatarShoutLines()` for all 324 bosses |
| `bossPortraits.ts` & `bossGalleryHelpers.ts` | 6 commissioned oil-painting museum portrait mappings, archival plate specs, pose frame driver, compare-pair rules, `750×1050` PNG trading-card export, and shared 8-per-page pagination (`BOSS_PAGE_SIZE`, `paginateItems`, `buildPaginationTokens`) |
| `weapons.ts` | Standard arsenal (`10` `MELEE_WEAPONS`, `8` `RANGED_WEAPONS`) and South Park episode weapons (`SOUTH_PARK_MELEE_WEAPONS`, `SOUTH_PARK_RANGED_WEAPONS`, `SOUTH_PARK_BOY_SIGNATURE_LOADOUTS`) |
| `combat.ts` | Frame data, hitboxes, knockback, and combo attack curves (`PLAYER_MOVES`) |
| `coreUpgrades.ts` | Boss Phase II transitions (`<=50%` HP), destructible stage props/capped floor decals, 6 Perk Draft Synergy Evolutions, and 5 persisted Ascension Mutators |
| `universeMechanics.ts` | Exhaustive data-driven signature universe mechanics (`dash` / `combo` / `kill`) and HUD badges for all 19 themed worlds |
| `stages.ts` & `stageLoader.ts` | Built-in arena builders (`buildPvpStage`, `buildDarkSoulsStage`, `buildSouthParkStage`, `buildThemedUniverseStage`, `STAGE_THEMES`) plus validated external JSON stage loader (`parseJsonStageSpec`, `loadJsonStage`) |
| `transformations.ts` | 10-tier DBZ transformation specs (`PLAYER_TRANSFORMATION_MODES`), spread-out main-game power pacing (`computePlayerPowerScore`), and VS-scaled power curve (`computeVsPlayerPowerScore`) |
| `perks.ts` | Roguelike/Story/Dark Souls perk database and draft card rollers (`rollDraftChoices`, `rollSoulsDraftChoices`) |
| `rhythmLogic.ts` | Pure beat-synced 4-lane **Rhythm Boss Duel** chart generator, timing windows, scoring, ranks, and `strikevector_rhythm_scores_v1` persistence |
| `vectorChessLogic.ts` | Pure **Vector Chess** 3v3/5v5 auto-battler rules: 324-boss trait classification (6 synergies), `★1–★3` triple merging, shop/economy, wave generator, headless battle simulator, and `strikevector_vector_chess_v1` persistence |
| `bossPlayLogic.ts` | Pure **Be the Boss** simulation: zero-spoiler playable boss derivation (plus *Vector Overlord* prototype), 8 signature `specialStyle` attacks, Phase II Enrage, escalating hero waves, and `strikevector_boss_play_v1` persistence |
| `vampireSurvivorsData.ts` | VS weapons (`VS_WEAPONS`, 12 evolvable), passives (`VS_PASSIVES`, 13), stages (`VS_STAGES`, **8 arenas**), permanent PowerUps (`VS_META_POWERUPS`), `VsSwarmArchetype` / `classifySwarmArchetype()`, compact radii (`10–16` / `17–20` / `26`), dynamic cross-mode pools (**53/53** Creator Boss elites linked via `catalogId` + 324 bosses), and Gold persistence |
| `vsStageVisuals.ts` | Pure VS visual constants (`VS_WORLD_ZOOM = 0.92`, `VS_WORLD_TILE = 84`), per-stage SE directional lighting profiles (`getStageLightingProfile`, strict `matteFlat` on `south_park_basin`), soft/flat shadows, layered Mad Forest foliage/rocks/fences/pillars, cel-shaded **`drawVsHeroSprite()`** anime starter hero, and **`drawSwarmArchetype2D()`** fallback silhouettes |
| `vampireSurvivorsEngine.ts` | Top-down Canvas 2D + WebGL2 hybrid horde auto-battler (`VampireSurvivorsEngine`, `0.92×` zoom): 5 swarm archetypes, bespoke pixel sprites for bosses/linked elites/unlocked Boss Avatars (`reducedFlashing`-safe), South Park borderless paper cutouts, furthest-perimeter spawning, `215`px magnet pickup pull, deterministic `getObstacleInCell()` solid obstacles (plus non-blocking bushes/snowbanks), **29 Stage Relics**, scaled DBZ forms, braziers, Treasure Chest evolutions, boss rush triggers, and `VsHudSnapshot`/`VsMinimapSnapshot` emission |
| `vsHelpers.ts` | Pure unit-tested Vampire Survivors helpers (`computeFurthestOnScreenSpawn`, `stepMagnetPickup`, `computeVsSpawnDirector`, `rollVsSwarmEvent`, `VS_MAX_RUN_SECONDS = 900`) |
| `src/rendering/VsWebGLHordeLayer.ts` | Lazy PixiJS v8 WebGL2 GPU horde layer for Vampire Survivors: dedicated soft/flat SE shadow pass (`shadowContainer`/`shadowPool`), pre-baked archetype sprite textures (`runner`/`runnerJelly`/`flyer`/`brute`/`caster`/`cutout`/`miniBoss`/`boss`) with translucent anime slime jelly cores, bubbles & facing flips |
| `sideScrollLogic.ts` | Pure unit-tested side-scroller rules for `mega_sonic`: `MEGA_SONIC_HEROES`, near 1:1 `GENESIS_PHYSICS`/`computeRunCameraScale`/`computeCameraTopY`, Lv.1–8 Buster/Spin-Shoe upgrades, **Mega Man Weapon-Steal** (`deriveStolenWeapon`), 324 procedural boss-themed stages, `computeBossArenaCamera`, `stepDropMagnet`, `stepJumpAndFlight`, `rollMegaSonicDrops`, DBZ scaling, and speedrun par/rank math |
| `sideScrollStageArt.ts` | Pure biome theme registry (`12` universe/motif variants incl. strict flat-matte `south_park`), deterministic seeded village/wilds set-dressing planner, cached `128×192` offscreen ground tile stamps, architectural platforms w/ pillars/trusses/icicles, foreground silhouettes & calm-gated atmospheric weather for `sideScrollRender.ts` |
| `sideScrollHeroSprites.ts` | Bespoke articulated Canvas 2D hero rigs (`drawBespokeHero`, `drawHeroAfterimage`, `drawHeroGhost`) for **Mega Striker** & **Sonic Dasher**: 11 poses, Tier 1–8 X-Buster/sneaker evolutions, stolen boss weapon swaps, figure-8 peel-out blur, 8-spike Spin-Dash, DBZ/Super/Hyper lightning aura, and strict flat-matte South Park paper-cutout variants (`HeroPreviewCanvas.tsx` reuses this directly in menus/HUD) |
| `sideScrollEngine.ts` | Canvas 2D side-scrolling platformer & boss-rush engine (`SideScrollEngine`): bouncing Slimes, Hold-Jump flight, Buster/Spin-Stomp/stolen weapons, paused centered boss-arena intro with dual shutters, 324 boss AI encounters, auto-vacuumed drops, rings/coins, highest level, DBZ auras, Vault unlocks, and split emission |
| `vectormonTypes.ts` / `vectormonLogic.ts` | Shared types and pure unit-tested battle rules (`ELEMENT_COLORS`, `getTypeEffectiveness`, `computeStat`, `calculateMoveDamage`, `computeCritChance`, status conditions, `attemptCatch`, `grantXpToInstance`, `computeBadgeMultiplier`, `computeBlackoutMoneyLoss`, `STRUGGLE_MOVE`, BFS waypoint route finder) |
| `vectormonData.ts` / `vectormonWorld.ts` | `VECTORMON_DEX` (all **324 bosses**), `VECTORMON_ITEMS`, `34` `VECTORMON_MOVES`, `STARTER_SPECIES` triangle, `VECTORMON_TOWNS` (10 distinct towns & Gym Leaders), and `VECTORMON_MAPS` (**42** connected maps + 19-node World Map) |
| `vectormonSpritePrimitives.ts` / `vectormonSprites.ts` / `vectormonHeroSprites.ts` / `vectormonSpritesExtra.ts` / `vectormonSpritesExpansion.ts` / `vectormonSpritesBatch4.ts`–`Batch21.ts` / `vectormonWorldArt.ts` | **213 bespoke namesake boss pixel sprites** (`111` remaining in `BOSS_CATALOG` / `VECTORMON_DEX`) + **`3 / 26` bespoke playable hero sprites** (`Batch21` Set 11 in dedicated `vectormonHeroSprites.ts`, zero boss overlap; incl. **46 / 46** polished Lookbook characters / `322` plates, *Rebecca* `cp_boss_rebecca`, *Pokimane* sweater+leggings/shiny bikini, *Shylily* Orca Halter Bikini, upgraded *Zentreya*, *Asmongold*, *Filian*, *Ironmouse*, *Emiru*, *Fuslie*, *Dokibird*, *Valkyrae*, *Mori Calliope*, *Gawr Gura*, *Shoe0nHead*, Dark Souls, Dragon Ball, One Piece, Hellaverse, PlayStation/Xbox, Matrix, Cyberpunk, Sega Genesis, Homestar Runner, Streets of Rage, anime, gaming icons, and matte South Park cutouts), shared cel-shading helpers, quantized 2-frame idle animation, Collector Battle Portrait Cards, and upgraded tile/building/water/foliage/lighting art — see `docs/SPRITES-AGENTS.md` |
| `vectormonEndgame.ts` | Battle Tower (`F1+`, shiny boss every 5th floor), Nuzlocke rules toggle, deterministic Randomizer Seed, and `SVTM1:` Team Export Code |
| `vectormonEngine.ts` | Imperative `320×288` pixel-art Canvas 2D handheld RPG engine (`VectormonEngine`): Red/Blue loop, PC Box storage, curtain wipes, move VFX/shake/faint drop, follow-along companion, tall-grass sparkles, dusk/night wash, Shiny Charm boost, synthesized `RetroSfx`, and `localStorage` auto-save (`strikevector_vectormon_save_v1`) |
| `musicArrangements.ts` | 13 hardware/genre `MusicVoiceProfile` definitions, `midiToHz`/`phrase`/`chords` helpers, 20 drum groove masks, `VOICE_PROFILE_BY_MODE`, and 8-bar (`128`-step) `MODE_ARRANGEMENTS` |
| `musicTracks.ts` / `musicFandoms.ts` / `musicVectormon.ts` | All track banks (`THEMED_MUSIC_BANKS`): `arcade_rock`, Gothic Opera, Dragon Ball, South Park, Cyberpunk, 10 fandom modes (40 tracks), **102 Vectormon tracks**, `CREATOR_BOSS_THEMES` (**53**), `DARK_SOULS_BOSS_THEMES` (`10`), and universal `getBossThemeTrack` covering all **324 bosses** |
| `musicCatalog.ts` | Searchable unified catalog of all **245 tracks / 28 soundtracks** powering `MusicJukeboxModal.tsx` and full-catalog main menu skip |
| `arenaForgeLogic.ts` | **Arena Forge** data model, 3 starter presets, sanitization, `stageLoader.ts` JSON converter, `SVAF1:` share-code codec, and `strikevector_arena_forge_v1` persistence |
| `brawlLogic.ts` | **Vector Brawl** 1–4P Smash-style stock fighter engine: percent knockback math, 4 archetypes, 4 stages, spikes, shields, air-dodge, CPU recovery AI, and `strikevector_brawl_records_v1` records |
| `audio.ts`, `audioDynamic.ts` & `transformAudioProfile.ts` | `AudioEngine`: procedural Web Audio SFX, 13-profile multi-bar step-sequencer with dynamic layered stems, splash-to-menu volume/filter normalization (`TITLE_MENU` holds Splash Screen `0.58` BGM gain, `14 kHz` low-pass, and parity-matched HTML5 fallback via `resolveBgmStemGain`/`resolveBgmElementVolume`/`setSplashMenuNormalization`), equal-power crossfades, 10 voice-blip signatures, and 6-layer anime DBZ transformation synthesis profiles (`Tiers I–X`) |
| `stats.ts` / `difficulty.ts` / `colors.ts` | Stat modifier aggregation, `DIFFICULTY_CONFIGS` / Dark Souls presets, and `FIGHTER_COLORS` |
| `dailyChallenges.ts` | Seeded daily mission generator, 60-day history archive, and 3-reel casino gacha reward payouts (`localStorage`) |
| `gamepad.ts` / `keyBindings.ts` / `displaySettings.ts` | XInput/Gamepad polling, customizable keyboard bindings, and persisted display/resolution presets |
| `menuTheme.ts` / `mmtm.ts` / `storage.ts` | Menu palette themes, MMTM visualizer settings, user preferences, per-mode best records, and local run history (`localStorage`) |
| `cpuAutoPlay.ts` | Shared `localStorage`-persisted CPU Auto-Play toggle (`strikevector_cpu_autoplay_v1`), subscriber hook state, active Demo Mode guard (`isDemoModeActive`/`setDemoModeActive` blocking boss unlocks in `recordBossDefeat`), and 14-mode **Arcade Demo Mode** playlist (`DEMO_PLAYLIST`, `75–90s` each) with Fisher-Yates shuffled queue helpers (`buildShuffledDemoOrder`, `advanceDemoQueue`, `cpuAutoPlay.test.ts`) |
| `modeShellChrome.ts` | Pure shared chrome helpers for all 11 playable standalone shells + Training Lab: universal `Escape` peeling (`resolveModeEscapeAction`), active-run exit confirm gating (`shouldConfirmModeExit`), `0.5×–2×` speed persistence (`strikevector_mode_speeds_v1`), exit labels, and `document.body.dataset.state` syncing (`modeShellChrome.test.ts`) |
| `modeCatalog.ts` & `menuColorSystem.ts` | Single canonical **42-mode** catalog (`MODE_CATALOG`: 6 Core, 6 Special incl. secret `ova_showcase`, 11 Arcade incl. `gundam_command`, 19 Themed; 29 w/ Customize screen, 13 instant-launch standalone; 41 unlocked at start, 40 on static itch), concise 1-line taglines, relative drop-in PNG slots (`./assets/modes/<id>.png` & `<id>-hero.png`), `localStorage` recent-shelf ordering (`strikevector_home_shelf_v1`, `modeCatalog.test.ts`), and dual-tone `@property` color-shift / dock accent definitions |
| `src/gundam/gundamRtsMacro.ts`, `src/render3d/gundam/gundamRtsSync.ts` & `GundamSkirmishView.tsx` | **Project G-COMMAND (`Mobile Suit Command`) M2**: pure headless Area-of-Control influence math, `worker_hero_skirmish` opening (upgraded *Ball*/*Zaku I* + capturable neutral MS), 4-branch Tech Armory upgrades, unit veterancy, destructible RTS structures, zero-GC 3D sync bridge (`gundamRtsSync.test.ts`), and live Skirmish view (box-select, `Ctrl+1–4`, smart right-click, **Hold `Q` radial wheel + `1–4`**, free influence-bound placement, AI + Rival Ace, Tactical Pause `P`), mounted inside `GundamCommandShell.tsx` via a single-WebGL2-context **Skirmish \| Sandbox** toggle (`95/95` tests) |
| `modeIntroLogic.ts`, `MegaSonicIntroDiorama.ts` & `ModeIntroOverlay.tsx` | **Mode Drop-In Intro Splashes** (`strikevector_mode_intro_pref_v1`, `Full`/`Quick`/`Off` in **Settings → Display & Themes**): eligibility filtering (gaming modes only; excludes editors/companions/demo/retries/deep links), zero-spoiler **Mega & Sonic** HD 3D Three.js trio diorama (*Eggman*, *Chaos Zero*, *Metal Sonic*, software-GL `afterDraw` + Canvas 2D fallback), themed Switch-glass/matte-paper placeholder cards, `AudioEngine.playModeIntroSting()` (`sfxBus`), capture-phase instant skip, and tab-blur pause (`modeIntroLogic.test.ts`) |
| `latentDriftLogic.ts` | **LATENT DRIFT: The Resonance Archive** deterministic 3-movement simulation (`strikevector_latent_drift_v1`, incl. persisted `selectedVessel`), 3-Word Axiom seed wall, Temperature Dial & Auto-Drift, superposition collapse, Attention Thread polygons, Mirror Ghost duet playback, 5 Synthesis Relics, and *The Unfinished Sentence* boss prism (`latentDriftLogic.test.ts`); paired with `src/rendering/latentDriftPlayerModels.ts` (**3 custom AI-native vessels**: *Synapse Loom*, *Probability Bell*, *Marginalia Moth*), `latentDriftRenderer.ts`, `latentDriftVisuals.ts` (`latentDriftVisuals.test.ts`), and v2.0 overhaul spec (`docs/MODE_SPEC_RESONANCE_ARCHIVE.md`) |
| `latentDriftV2Core.ts`, `latentDriftV2Session.ts` & `latentDriftAudioParams.ts` | **LATENT DRIFT v2.0 (Phases A–E Complete)** pure AI-native simulation core (`latentDriftV2Core.test.ts`), live runtime session bridge (`latentDriftV2Session.test.ts`), & Cathedral Audio Synthesis parameter curves (`latentDriftAudioParams.test.ts`, wired into `audio.ts` on `musicBus`/`sfxBus`): zero-floor 360° Embedding-Space gliding, `Space` Resonance Brake, `0.35s` construct morphing, progressive **Fractal Cathedral Ascent** profiles (`4 → 6 → 8`-fold climb), Perplexity Combat, Live Branch Sampling (`BRANCH_RIDE` overrides), online Markov Habit Predictor / 4-bastion Cathedral Mandala boss feints, and continuous quadrant-blended manifold drone + event synth cues; rendered live via `src/rendering/latentDriftBackdrop.ts` (WebGL2 KIFS shader + Canvas 2D coffered fallback) and `src/rendering/latentDriftConstructs.ts` |
| `cheats.ts` | **The Cheat** hidden cheat console state (`strikevector_the_cheat_v1`), reversible Vault backup key (`strikevector_the_cheat_boss_backup_v1`), 6 toggle metadata defs (*Unlock All Bosses*, *God Mode*, *Infinite Energy/Stamina*, *One-Hit KO*, *Moon Gravity*, *Turbo Speed*), and `getActiveCheatCount()` |
| `bongoBossLogic.ts` & `bongoCosmeticsCatalog.ts` | **Bongo Boss** companion clicker logic (`strikevector_bongo_boss_v1`), **209 unique cosmetics** (52 Desks / 53 Props / 52 Hats / 52 Click FX), 28 click milestones up to `1,000,000+` clicks, shout/action pickers, save sanitization, and zero-spoiler boss roster (`bongoBossLogic.test.ts`); shared procedural Canvas 2D renderer in `src/rendering/bongoCosmeticRenderer.ts` |
| `splashScreenData.ts` | Cold-launch **Splash Screen** data pools synced with `docs/TITLES.md` (**12** favorite main titles, **42** four-category taglines, **38 parody scenes** at `24–30s` each: 33 2D + 5 HD 3D), replay session helpers (`createSplashSessionForScene`, `createRandomSplashSession`), and zero-spoiler `castSplashActors()` (`splashScreenData.test.ts`); modular renderers in `src/rendering/splashSceneShared.ts`, `splashSceneRenderer.ts`, `splashScenesExtraA.ts` (13 movies/TV), `splashScenesExtraB.ts` (12 anime/sci-fi/cinema), `splashScenesHd.ts` (5 HD 3D PBR backdrops using lazy `Finale3DBossLayer`), and overlay in `src/components/SplashScreenOverlay.tsx` (`docs/SPLASHSCREEN.md`) |

### Visual Fidelity, Lighting & Asset Pipeline (`src/rendering/`, `tools/`)
| Module / Path | Responsibility |
| --- | --- |
| `src/rendering/RenderLayers.ts` | Three-channel PixiJS v8 scene-graph manager (`albedoContainer`, `normalContainer`, `emissiveOccluderContainer`, `postEffectsContainer`), camera transform sync, bottom-center debug badge, and **`F1`–`F5`** view toggling |
| `src/rendering/vector25d.ts` | Procedural Tier 1/2 helpers for 2.5D layered capsules, shaded heads, pseudo tangent-space normals, solid black occluders, and mode-safe fallback proxies |
| `src/rendering/MeshRopeTrails.ts` | Zero-allocation pooled GPU `MeshRope` ribbons for melee slash arcs and projectile trails |
| `src/rendering/StageRenderer.ts` | Multi-plane parallax depth renderer, biome skylines/pillars, 2.5D beveled slabs mirrored to normal/occluder/emissive buffers, and dynamic flickering stage light anchors |
| `src/rendering/graffitiArt.ts` | Mode- and fandom-themed **zero-text** back-wall graffiti stencils across all 19 Themed Universes, Roguelike, PvP, and subtle Dark Souls carvings; random abstract street art in Story/Survival; disabled in South Park and Reduced Flashing |
| `src/rendering/LightingPipeline.ts` | Half-res WebGL2 offscreen lighting (`rgba16float` with packed `rgba8unorm` fallback): `1+JFA` Euclidean SDF, 2D Radiance Cascades GI with Yaazarai bilinear-fix merge, irradiance resolve, selective `AdvancedBloomFilter`, and resize rebinding |
| `src/rendering/graphicsQuality.ts` | `localStorage`-persisted presets (`Classic`, `High / GI`, `Ultra`) |
| `src/rendering/CombatJuice.ts` | Zero-alloc `pixi-filters` v6.x post-FX (`ShockwaveFilter`, `RGBSplitFilter`) disabled in South Park & Reduced Flashing |
| `src/rendering/bespokeBossSprite.ts` | Shared **213 bespoke pixel sprite** renderer for Canvas 2D (`drawBespokeBossSprite`: facing flip, action poses, flash-white, `isBack`/`shiny`, South Park matte & Reduced Flashing gating) and lazy PixiJS v8 Tier 3 baking (`getBespokeBossPixiFrames` at `256×256` albedo + black occluder) powering Boss Gallery, `canvas2dRigAdapter`, Splash Scenes, Side-Scroller, Vampire Survivors, and Core Arena |
| `src/rendering/SyncedAnimatedSprite.ts`, `entityAtlasRegistry.ts` & `entityAtlasManifest.ts` | Relative-path (`./assets/entities/<id>/`) 3-pass sprite atlas loader with HDR `emissiveScale`, South Park/Reduced Flashing gating, optional `vectorBevel.frag` fallback, and cached non-blocking fallback to Tier 3 bespoke sprites / Tier 1–2 rigs |
| `src/rendering/Finale3DBossLayer.ts`, `finale3DGeometry.ts`, `finale3DBossModels.ts`, `finale3DBossModelsExtra.ts`, `finale3DBossModelsFinale.ts`, `finale3DBossModelsBatch2.ts`, `finale3DBossModelsBatch3.ts`, `finale3DBossModelsAsmongold.ts`, `finale3DBossModelsFilian.ts` & `finale3DBossManifest.ts` | Lazy-loaded (`vendor-three`) transparent Three.js overlay for **19 flagship bosses** (*Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, *Adam Smasher*, *Ryomen Sukuna*, *The Hollow Knight*, *Metal Sonic*, *Frieza*, *Dr. Eggman*, *Lord Hades*, *Muzan Kibutsuji*, *Mahoraga*, *Ulquiorra Segunda Etapa*, *DIO & The World*, *Asmongold*, *Filian*) with shared procedural geometry helpers, multi-part PBR rigs, zero-GC Phase II enrage shockwave/pillar VFX + camera shake, `.glb` auto-upgrade (`docs/GLB-3D-MODEL-SPEC.md`, `scripts/check-3d-models.mjs`), South Park/Reduced Flashing bypass, and immediate WebGL teardown |
| `src/rendering/shaders/` | GLSL ES 3.0 shaders (`fullscreenQuad.vert`, `jfaSeed.frag`, `jfaStep.frag`, `sdfGenerate.frag`, `sdfDebug.frag`, `radianceCascade.frag`, `irradianceResolve.frag`, `giDebug.frag`, `lightComposite.frag`, `vectorBevel.frag`) |
| `tools/render_spritesheet_passes.py` & `tools/README.md` | Headless Blender 4.x/5.x 3-pass sprite-sheet exporter |

### React UI Components (`src/App.tsx`, `src/index.css`, `src/components/`)
| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Top-level screen router (`TITLE_MENU`, active HUD, `PAUSED`, `LEVEL_UP_DRAFT`, `GAME_OVER`), `PlayerVitalCard`, **Customize** full-screen `z-40` split-pane setup modal (`CustomizeModal.tsx`, staged over the focused mode's backdrop while preserving 100% of run setup & Online lobby controls), nested Escape peeling, and standalone mode launchers |
| `SwitchHomeMenu.tsx`, `ModeGalleryModal.tsx`, `ModeArtSlot.tsx`, `MenuSettingsModal.tsx` & `SaveBackupHub.tsx` | Nintendo Switch–inspired home screen (minimal 3-zone header, fullscreen active-mode hero showcase with upper-right `data-sv-hero-preview="true"` box + centered mode-name overlay on loaded hero PNGs, `.sv-launch-portal` pop-to-fullscreen launch transition from **Continue / Play Now**, horizontal recently-played **Quick Launch** shelf + dedicated **Multiplayer** banner row below with `↑`/`↓` row switching & `←`/`→`/`Enter` where title cards open the mode's config modal when `hasCustomizeOptions` is true or launch directly otherwise, circular single-home icon dock), **full-screen 8-per-page (`4 × 2`) Mode Gallery** with dual-tone ambient wash, `Setup`/`Play` actions, directional slide-and-fade paging, and cross-page keyboard/gamepad navigation reusing `BossPaginationBar`, blueprint wireframe PNG drop-in art slots (`./assets/modes/<id>.png`), and **full-screen** consolidated Settings view (flat matte `#171f2b` in South Park, dims behind `MenuThemeModal`) with **`General` / `Save Data`** tabs hosting the unified `SVBK1:`/JSON backup hub (`src/game/saveBackup.ts`) |
| `MainMenuHub.tsx` | Legacy hub components retained for reference while the main menu routes through `SwitchHomeMenu.tsx` |
| `src/index.css` | Tailwind v4 base + beveled glass design tokens (`.sv-surface-glass`, `.sv-btn-bevel`, `.sv-bar-track`), `.sv-launch-portal` (`380ms` expansion transition), `.sv-screen-enter` / `.sv-page-enter-next` / `.sv-page-enter-prev` (`220ms` compositor-only Switch screen/page transitions, all disabled under `.sv-reduced-motion` / `prefers-reduced-motion: reduce`), custom `<select>`/range/scrollbar styling, `.sv-paper-mode`, and `.sv-reduced-motion` |
| `BossAvatarModal.tsx`, `BossStatsModal.tsx` & `BossPaginationBar.tsx` | Zero-spoiler unlocked boss model selector (8 per page, 4-col desktop grid), per-mode boss kill tracker (`???` masking), and shared `museum`/`slate` pagination bar |
| `BossGalleryModal.tsx` & `BossGalleryPortrait.tsx` | **Full-screen** museum exhibition for defeated bosses (`4 × 2`, 8 per page, directional slide-and-fade paging, unified cross-page keyboard/gamepad nav with `preferredPadIndex`, page preserved across detail inspection) defaulting to bespoke sprites when available, with **Sprite / Rig / Oil / 3D / Compare** tabs, **Front/Back** & **Normal/Shiny** controls, **Sprites (N)** filter pill, `SPRITE` corner badge, Pose/Action picker (`Idle`/`Attack`/`Windup`/`Powerup`/`Staggered`), Trading Card PNG export, theme play, catchphrase button, Rhythm Duel & Training Lab launchers |
| `BossTrainingLab.tsx` | Interactive Canvas sandbox with *Parry/Dodge* boss attack practice, Fighter Skin/Weapon/Transform loadout + SFX audition, Freeze Frame / Step +1f hitbox inspection, live DPS/streak telemetry, and synced `2D Rig / 3D .GLB` toggle |
| `RhythmBossShell.tsx` | Responsive full-viewport beat-synced 4-lane Canvas rhythm game shell |
| `VectorChessShell.tsx` | Full-viewport **Vector Chess** 3v3/5v5 auto-battler shell with responsive Canvas grid, synergy rail, bench, 5-card shop, and How to Play modal |
| `ArenaForgeShell.tsx` | Full-viewport **Arena Forge** SVG drag-and-drop custom stage editor with resize handles, grid snap, light anchors, zero-spoiler boss picker, music selector, `SVAF1:` share/JSON import-export, and **Play Arena** launch |
| `VectorBrawlShell.tsx` | Full-viewport **Vector Brawl** 1–4P Smash-style stock fighter shell with stage/roster lobby, keyboard + gamepad input, responsive Canvas arena, percent HUD, and results scoreboard |
| `BossPlayShell.tsx` | Full-viewport **Be the Boss** shell with zero-spoiler boss picker, responsive Canvas arena, Phase II Enrage, and boss theme audio |
| `MusicJukeboxModal.tsx` | **Full-screen** searchable Music Jukebox (dynamic dual-tone wash shifting purple↔amber between tabs) browsing all 245 tracks / 28 soundtracks plus the **Splash Scenes (38)** replay picker (`All` / `2D Parodies` / `HD 3D PBR`, search, **Random Splash**, `initialTab` return-on-finish flow, and `prevOpenRef`-guarded tab initialization) |
| `DailyChallengesModal.tsx` & `ArcadeRewardOverlay.tsx` | **Full-screen** daily quests view (60-day history archive, 3-reel gacha point bank) and milestone/City Wok slot overlays |
| `LeaderboardModal.tsx` & `TrophiesPanel.tsx` | **Full-screen** local-first run history (Core, Dark Souls, South Park, Mega & Sonic per-difficulty, Survivors, Vectormon, Rhythm Duel), optional global leaderboard, amber `Cheat` badges for `cheatsEnabled` runs, and **Trophies & Unlocks** cross-mode tab |
| `DisplaySettingsModal.tsx` & `ControlsModal.tsx` | Compact borderless fullscreen/resolution presets dialog and **full-screen** keyboard/gamepad rebinding view |
| `MenuThemeModal.tsx` / `MmtmBackground.tsx` / `MmtmControlsPanel.tsx` | Menu palette customizer and audio-reactive MMTM visualizer controls |
| `SideScrollShell.tsx` / `VectormonShell.tsx` / `VampireSurvivorsShell.tsx` / `VsTacticalMap.tsx` | Full-viewport shells for Mega & Sonic, Vectormon handheld console, Vampire Survivors auto-battler, and Escape-menu tactical radar |
| `CpuAutoPlayToggle.tsx` | Shared `useCpuAutoPlay(forceOn)` hook and `CpuAutoPlayToggle` button wired into Core Arena (`App.tsx`) and all 10 playable standalone mode shells |
| `ModeShellHeader.tsx`, `ModePauseOverlay.tsx`, `ModeControlsPopover.tsx` & `useGameClockControl.ts` | Shared Switch-glass 48px header (with adaptive `accentHex` hairline, `tabular-nums`, and built-in `?` quick-help popover driven by `src/game/modeControlsData.ts`), pause overlay (`Paused — tab unfocused`), live per-mode `0.5×–2×` speed (`strikevector_mode_speeds_v1`, safe sub-stepping, *Rhythm Boss Duel* locked `1×`), global Audio mixer + live `reducedFlashing` VFX gating across all shells, and `visibilitychange`/guarded `window.blur` auto-pause |
| `BongoBossShell.tsx` / `BongoBossPet.tsx` / `BongoBossWardrobeModal.tsx` | **Bongo Boss** desktop companion mode (`BongoBossShell` web stage + `BongoBossDesktopOverlay` transparent `?bongoPet=1` Electron tray window), animated Canvas pet widget with centered right-click menu & matte-paper South Park shouts, and self-contained 4-tab Wardrobe modal |
| `LatentDriftShell.tsx` | Full-viewport **LATENT DRIFT: The Resonance Archive** shell with Switch-glass temperature-reactive atmosphere, 3-card custom AI vessel selector with portrait previews (`src/assets/images/vessel_*.jpg`), capture-phase `inputBuffer` controls, immediate gamepad autofocus (no `role="dialog"` on inline phase overlays so `Escape` and `1–3` hotkeys stay live), CPU demo support, Auto-Drift toggle, Pre-Run Axiom Wall, Relic Picker, and Run Summary with inline Copy Seed |
| `AboutEasterEggModal.tsx`, `TheCheatMenu.tsx` & `ErrorBoundary.tsx` | Hidden title-click transmission modal (clickable heading plays `audio.playTheCheatUnlock()` to reveal **The Cheat** silhouette button & cheat console pop-up) and React error boundary |

### Networking, Shared Libs, Database & Release Scripts
| Path | Responsibility |
| --- | --- |
| `src/server/multiplayer.ts` & `src/shared/multiplayer-types.ts` | Authoritative WebSocket room manager (`createRoom`, `joinRoom`, `startMatch`, tick relay) and shared message types |
| `src/lib/multiplayer.ts` | Browser `OnlineClient` WebSocket wrapper |
| `src/lib/crossModeProfile.ts` | Unified Mastery Level/XP, Rank Title, 14 trophies, and 6 cross-mode perks (incl. Vectormon Shiny Charm) read from local saves |
| `src/lib/gamepadMenuNav.ts` | Active-controller spatial menu navigation hook (`useGamepadMenuController`), `data-sv-menu-overlay="true"` topmost-overlay scoping, silent initial autofocus (`data-gamepad-autofocus="true"` / `data-gamepad-initial="true"`), and `Start`-as-`Escape` dispatching across all upgrade/relic/draft/modal menus |
| `src/lib/leaderboardLogic.ts` | Pure unit-tested leaderboard sorting/formatting/validation helpers (incl. optional `cheatsEnabled` flag bypassing combat plausibility caps when explicitly flagged) |
| `src/lib/api.ts` / `firebase.ts` / `firebase-admin.ts` / `firestoreLeaderboard.ts` | REST/Firestore client (only defaults online when `VITE_ENABLE_GLOBAL_LEADERBOARD=true` or Postgres is configured), `cheatsEnabled` persistence/rules support (`firestore.rules`), and Firebase Auth client/admin token helpers |
| `src/middleware/auth.ts` | Express middleware attaching authenticated Firebase UID to requests |
| `src/db/schema.ts` / `index.ts` / `leaderboards.ts` / `drizzle.config.ts` | Drizzle ORM PostgreSQL schema (incl. `leaderboard_runs.cheats_enabled`) and leaderboard query helpers (gracefully inactive when `SQL_HOST`/`SQL_DB_NAME` are unset) |
| `scripts/package-itch.mjs` / `package-windows.mjs` / `package-exe.mjs` | Release build pipelines for itch.io HTML5 zip, Windows Node self-host server, and Windows Electron `.exe` |
| `deploy/windows/start-server.bat` & `build-exe.bat` | One-click Windows batch helpers to launch the self-hosted server or build the Electron `.exe` |

---

## 3. Local Development, Verification & Release Packaging

### Prerequisites
- **Node.js 20+** and `npm`
- **Optional (Backend Only)**: PostgreSQL (`SQL_*` vars in `.env`) or explicit Firestore opt-in (`VITE_ENABLE_GLOBAL_LEADERBOARD=true`). Otherwise leaderboards default to **Local**; single-player, local co-op/PvP, itch.io static builds, and the Electron `.exe` require zero database setup.

### Commands & Verification Workflow
Always validate code changes with strict TypeScript checking, a production Vite build, and relevant unit tests:

```bash
# Install dependencies (runtime + Vite + TypeScript + Electron)
npm install

# Full-stack dev server (Express + WebSockets + Vite on http://localhost:3000)
npm run dev

# Strict TypeScript verification (MUST pass with zero errors)
npm run lint

# Production Vite client bundle check
npm run build

# Server bundle check (required whenever editing server.ts or src/server/)
npm run build:server

# Run all unit & security rule test suites
npx --yes tsx --test \
  firestore.rules.test.ts \
  src/game/arenaForgeLogic.test.ts \
  src/game/audioDynamic.test.ts \
  src/game/bongoBossLogic.test.ts \
  src/game/bossCatalog.test.ts \
  src/game/bossGalleryHelpers.test.ts \
  src/game/bossPlayLogic.test.ts \
  src/game/brawlLogic.test.ts \
  src/game/contentPacks.test.ts \
  src/game/coreSiegeLogic.test.ts \
  src/game/coreUpgrades.test.ts \
  src/game/cpuAutoPlay.test.ts \
  src/game/inputBuffer.test.ts \
  src/game/latentDriftLogic.test.ts \
  src/game/latentDriftV2Core.test.ts \
  src/game/latentDriftV2Session.test.ts \
  src/game/modeCatalog.test.ts \
  src/game/modeControlsData.test.ts \
  src/game/modeIntroLogic.test.ts \
  src/game/modeShellChrome.test.ts \
  src/game/musicTracks.test.ts \
  src/game/packValidator.test.ts \
  src/game/saveBackup.test.ts \
  src/game/sideScrollHeroSprites.test.ts \
  src/game/sideScrollLogic.test.ts \
  src/game/sideScrollStageArt.test.ts \
  src/game/southParkBoysRig.test.ts \
  src/game/southParkExtras.test.ts \
  src/game/splashScreenData.test.ts \
  src/game/trainingLabLogic.test.ts \
  src/game/transformAudioProfile.test.ts \
  src/game/universeMechanics.test.ts \
  src/game/vectorChessLogic.test.ts \
  src/game/vectormonEndgame.test.ts \
  src/game/vectormonLogic.test.ts \
  src/game/vsEvents.test.ts \
  src/game/vsHelpers.test.ts \
  src/game/vsStageVisuals.test.ts \
  src/lib/cloudSaveLogic.test.ts \
  src/lib/gamepadMenuNav.test.ts \
  src/lib/gamepadProfiles.test.ts \
  src/lib/leaderboardLogic.test.ts \
  src/lib/summaryCard.test.ts \
  src/rendering/entityAtlasRegistry.test.ts \
  src/rendering/environmentalWeather.test.ts \
  src/rendering/finale3DBossManifest.test.ts \
  src/rendering/latentDriftVisuals.test.ts

# Preview Electron desktop shell locally (run with npm run dev in another terminal)
STRIKEVECTOR_URL=http://localhost:3000 npm run electron:preview
```

### Release & Packaging Pipelines
All outputs land inside `release/` (gitignored):

| Target | Command | Output | Notes |
| --- | --- | --- | --- |
| **itch.io HTML5 Zip** | `npm run package:itch` | `release/strikevector-itch-html5.zip` | Standalone static HTML5 (`VITE_ITCH_STATIC=true`, `base=./`). Downloadable via `GET /api/export/itch`. |
| **Windows Self-Host Server** | `npm run package:win` | `release/strikevector-win/` & `.zip` | Bundles `dist/`, `dist-server/server.mjs`, `deploy/windows/start-server.bat`, and PowerShell installers. |
| **Windows Electron Desktop `.exe`** | `npm run package:exe` (or `deploy\windows\build-exe.bat` on Windows) | `release/strikevector-exe/` | Packages standalone offline desktop builds with tracked `electron/icon.ico` + `electron/icon.png` (Portable + Setup `.exe` on Windows/Linux+Wine; `win-unpacked/STRIKEVECTOR.exe` without Wine). |

---

## 4. Non-Negotiable Engineering Rules & Architectural Invariants

### Menu & UI Design Philosophy (Nintendo Switch–Inspired Console Ecosystem)
All future menu, mode, shell, and modal additions MUST follow these eight design rules so the UI stays cohesive across every screen:
1. **Single Home Per Action (Zero Duplicate Triggers):** Top bar contains only the `STRIKEVECTOR` wordmark (Easter-egg click) and global system utilities (`Demo`, `Volume`, `Sign In`, `Exit`). Every destination modal/companion belongs **once** in the circular bottom icon dock (`All Modes`, `Boss Gallery`, `Jukebox & Splash`, `Daily Challenges`, `Leaderboards & Trophies`, `Bongo Boss`, `Controls`, `Settings`, plus conditional `The Cheat`). Do not re-add duplicate buttons inside Settings or sub-headers.
2. **Screen Hierarchy — Full-Screen Dock Views, Split-Pane Setup & Compact Utilities:** All **7 primary dock views** (`ModeGalleryModal`, `BossGalleryModal`, `MusicJukeboxModal`, `DailyChallengesModal`, `LeaderboardModal`, `ControlsModal`, `MenuSettingsModal`) MUST render edge-to-edge (`fixed inset-0 z-50 h-screen w-screen overflow-hidden`) with translucent chrome (`bg-[#0d1017]/82` header/footer, `bg-[#090b10]/80` left rail, `backdrop-blur-md`) and readable centered inner containers (`max-w-[1360px]`–`max-w-7xl`). Render **Customize** (`CustomizeModal`) as a full-screen `z-40` split-pane modal staged over a dimmed focused-mode artwork backdrop (`ModeArtSlot` `variant="backdrop"` + gentle audio-reactive accent glow; flat matte `#171f2b` in South Park, static under Reduced Flashing), keep compact utilities (**The Cheat**, alerts, confirmations, `DisplaySettingsModal`, `MenuThemeModal`, `BossAvatarModal`, `BossStatsModal`) floating and compact, and preserve `MenuSettingsModal` dimming (`opacity-12 pointer-events-none`) behind `MenuThemeModal`.
3. **Adaptive Dual-Tone Color System & Motion Grammar:** Route ambient washes through `.sv-home-atmosphere` + `.sv-gallery-wash` using `--sv-hero-accent`, `--sv-hero-accent-2` (`deriveSecondaryAccent`, `+46°` analogous hue), and `--sv-hero-base` (`deriveAmbientBaseColor`) from `src/game/menuColorSystem.ts` (`DOCK_ACCENTS`, active mode/boss hover & cursor highlights, Jukebox purple↔amber tab shift, *LATENT DRIFT* temperature dial). Use compositor-only tokens in `src/index.css`: `.sv-screen-enter`, `.sv-page-enter-next` / `.sv-page-enter-prev` (`220ms cubic-bezier(0.22, 1, 0.36, 1)`), and `.sv-launch-portal` (`380ms` zoom from the upper-right `data-sv-hero-preview="true"` box with centered title overlay).
4. **Canonical Mode Registry (`src/game/modeCatalog.ts`):** Every playable mode (Core, Special, Arcade, Themed Universe) MUST be registered in `MODE_CATALOG` with a short title, 1-line tagline (`<= 74` chars), unboxed `·`-separated metadata, accent hex, and relative drop-in art paths (`./assets/modes/<id>.png` & `./assets/modes/<id>-hero.png`). Never hardcode separate mode counts or parallel arrays in UI components.
5. **Shared `4 × 2` (8-Card) Paged Gallery Rhythm & Cross-Page Navigation:** Large collections (**All Modes**, **Boss Gallery**, **Boss Avatar Selector**) MUST lock desktop grids to **`4 × 2` (`lg:grid-cols-4`, `BOSS_PAGE_SIZE = 8`)** reusing `paginateItems()` and `BossPaginationBar`, resetting to page `1` on filter/search changes, and preserving exact `page` state across detail inspection. **All Modes** and **Boss Gallery** MUST share `stepModeGalleryIndex` / `stepModeGalleryPage` for directional slide-and-fade cross-page arrow/`WASD`/D-pad/left-stick/`LB`/`RB`/`PageUp`/`PageDown` navigation (marking chrome wrappers with `data-mode-gallery-chrome="true"` / `data-boss-gallery-chrome="true"` so focused buttons keep native `Enter`/`Space` clicks, and passing `preferredPadIndex` from `App.tsx`).
6. **Drop-In Wireframe Slots & Satirical Key-Art Convention:** Use `ModeArtSlot` for mode artwork so missing PNGs render as blueprint wireframe slots with an in-memory failed-URL cache (hero view also falls back to `portraitPath` if a dedicated `-hero.png` is missing — zero flicker, zero broken images, safe for itch/Electron `./` base paths). Generated mode key art under `public/assets/modes/` (`12 / 42` complete portrait + hero pairs — covering the full initial 9-tile Quick Launch set — plus `3` Multiplayer `*-banner.png` cards: `online`, `coop`, `pvp`) uses exact `896×1200` (`3:4`) portraits and `1376×768` (`16:9`) heroes — hyper-realistic satirical genre parodies, zero stickfigures, zero baked-in text, and strictly matte physical craft/cardboard photography for `south_park`.
7. **In-Game Switch-Glass Harmony & Controller Scoping:** Standalone shells use `ModeShellHeader` (adaptive `accentHex` hairline, `tabular-nums`, built-in `?` `ModeControlsPopover` from `modeControlsData.ts`). Style upgrade, relic, draft, and chest overlays with Switch-glass tokens (`.sv-surface-glass`, `.sv-btn-bevel`), mark active overlays with `data-sv-menu-overlay="true"`, and use `data-gamepad-autofocus="true"` / `data-gamepad-initial="true"` for silent initial focus (omit `role="dialog"` on inline phase overlays like *LATENT DRIFT* when `Escape` and `1–3` hotkeys must remain live).
8. **Nested Escape Peeling, South Park Matte & Reduced Flashing:** Global `Escape` handling closes topmost nested sub-modals (`Display`, `Theme`, `Controls`, `Boss Avatar/Stats`, `Leaderboards`, `Daily`, inspected boss detail, quick-help popovers) before parent views. Preserve flat matte paper styling (`#171f2b` / `.sv-paper-mode`, zero neon glows/washes) whenever South Park Mode or a `southParkSpec` boss is focused, and disable all non-essential transitions, launch zooms, and page slides under `.sv-reduced-motion` and `@media (prefers-reduced-motion: reduce)`.

### A. Keep Per-Frame Game State Out of React (and Isolate Engine Effects)
- **Never** store physics coordinates, projectiles, enemy arrays, cooldown timers, or animation phases in React `useState`.
- Keep all `requestAnimationFrame` loops inside `StickFighterEngine`, `VampireSurvivorsEngine`, `SideScrollEngine`, or `VectormonEngine`, emitting throttled snapshots only when React needs to redraw HUD cards, drafts, Pause menus, or summaries.
- **Engine Lifecycle Isolation (`VampireSurvivorsShell.tsx`, `SideScrollShell.tsx`, `VectormonShell.tsx`)**: Store dynamic React callbacks/audio in `useRef`s and keep the engine instantiation `useEffect` strictly keyed to run lifecycle values (`[inRun, runNonce]`, `[runNonce, heroId, difficulty, startStage]`, or `[]`). Adding unstable callbacks or polled objects to `useEffect` dependencies tears down and resets active runs.

### B. Capture-Phase Input Handling
- Global hotkeys (`Escape`, `KeyP`, `WASD`, `Arrow*`, `Space`) in `VampireSurvivorsEngine`, `SideScrollEngine`, and `VectormonEngine` attach with `{ capture: true }` and call `e.stopImmediatePropagation()` when handling active-run keys so outer `App.tsx` listeners do not swallow Pause or movement inputs.

### C. PixiJS v8 Path Chaining (`beginPath()`)
- In PixiJS v8, calling `.arc(...)` after `.ellipse()` or `.roundRect()` appends onto the open subpath (`_initNextPathLocation()`), drawing stray diagonal lines across the viewport.
- **Rule**: Always call `.beginPath()` immediately before standalone `.arc(...)` draws in `src/game/rig.ts` and `src/game/engine.ts`.

### D. Vampire Survivors Single-Source Obstacles
- Solid terrain across all **8 arenas** is defined deterministically in `getObstacleInCell()` inside `src/game/vampireSurvivorsEngine.ts`.
- Do not hardcode separate hitbox arrays or draw scenery without checking `getObstacleInCell()`. Floor rendering, sliding physics (`resolveWorldCollision`), Relic placement (`initStageRelics`), and `minimap.obstacles` must all consume it together. (Keep decorative bushes/berry clusters and South Park snowbanks non-blocking, and keep `south_park_basin` strictly `matteFlat: true` with `penumbraAlpha: 0` in `getStageLightingProfile()`.)

### E. Zero-Spoiler Boss Vault Contract & Randomized Boss Decks
- Undefeated bosses must remain hidden as `??? · Undiscovered Boss` in `BossAvatarModal.tsx`, `BossStatsModal.tsx`, and `BossGalleryModal.tsx`.
- Always query `getModeBossStats()` (`src/game/bossCatalog.ts`) rather than reading `BOSS_CATALOG` directly when listing locked bosses, and keep **Boss Avatar** / **Boss Kill Stats** buttons hidden when `unlockedBossCount === 0`.
- `engine.ts` uses Fisher-Yates shuffled decks (`creatorBossDeck`, `southParkBossDeck`, `southParkMiniBossDeck`) to avoid back-to-back repeats. Always set `catalogBossId` in `spawnEnemy` so defeats unlock compendium entries.

### F. Mode Style, Lighting, Graffiti & UI Guardrails
- **South Park Mode (`south_park`)**: Never enable MMTM neon backgrounds, DBZ transformations, Dark Souls stamina/Estus, Radiance Cascades GI, bloom, shockwaves, RGB split, back-wall graffiti, or laser/neon impact sparks. Use matte construction-paper shapes (`.sv-paper-mode` UI), white snowflakes, **City Surge**, and South Park episode weapons.
- **Reduced Flashing**: Disables bloom, shockwaves/RGB split, back-wall graffiti, and UI pulse/shimmer/entrance animations (`.sv-reduced-motion`).
- **Themed Graffiti (`src/rendering/graffitiArt.ts`)**: Keep all street-art stencils strictly **zero-text/no words**. Story & Survival modes remain random abstract street art; Dark Souls uses subtle dusty ember-chalk carvings; all 19 themed fandoms, Roguelike, and PvP use recognizable themed emblems.
- **Console Modes (`playstation`, `nintendo`, `xbox`)**: Strictly enforce historical platform exclusivity for playable heroes, enemies, and bosses (no multi-platform third-party franchises).
- **PixiJS v8 Filter Space & Bloom Isolation**: Keep `worldTextContainer` outside `bloomFxContainer` so damage text stays razor-sharp, and never attach a screen-space `filterArea` directly to `worldContainer` (use viewport-normalized `vScreenUV` inside `lightComposite.frag`).
- **Mega & Sonic / Vectormon Menu Styling**: Keep `App.tsx`'s native `sv-menu-themed` card styling, omit weapon dropdowns / Boss Avatar overrides, and keep pure logic/rules in `sideScrollLogic.ts` / `vectormonLogic.ts` covered by `node:test`.

### G. DBZ Transformation Curves (`src/game/transformations.ts`)
- Both main Stickfighter (`computePlayerPowerScore`) and Vampire Survivors (`computeVsPlayerPowerScore`) resolve against the 10-tier `PLAYER_TRANSFORMATION_MODES` table (`0, 6, 14, 24, 38, 55, 74, 96, 122, 150`).
- Main-game power progression spreads across an entire multi-wave/multi-stage arc so players experience mid-tier forms rather than hitting Tier 10 (*Omni Ascendant*) early. When tuning VS scaling, adjust `computeVsPlayerPowerScore` without compressing main-game thresholds.

### H. Static itch.io, Packaging & Styling Hygiene
- Gate any server API calls (`/api/*`) or WebSocket connections behind `!IS_STATIC_ITCH` (`import.meta.env.VITE_ITCH_STATIC === 'true'`). Both `package:itch` and `package:exe` compile with `VITE_ITCH_STATIC=true` and `base=./`. Use relative `./assets/entities/<id>/` URLs in `SyncedAnimatedSprite.ts`.
- Style React components strictly with **Tailwind CSS v4** utility classes; avoid inline `<style>` tags or arbitrary CSS files.
- Keep the targeted `overrides` block in `package.json` (`electron-builder-squirrel-windows`, `global-agent`, `@electron/asar`, `tar`, and scoped `app-builder-lib`/`@electron/universal` `minimatch` + `semver`) intact unless upgrading `electron-builder` itself—they eliminate deprecated/vulnerable transitive dependencies and the blocked `electron-winstaller` install script while keeping `portable` and `nsis` builds clean.
- Windows desktop icon assets live in **`electron/`** (not `build/`, which is in `.gitignore`): `electron/icon.ico` (multi-size `256`→`16`px) and `electron/icon.png` (`256×256` runtime window icon).

### I. Visual Lighting Shaders, Asset Fallback & Completed GI Milestones
Follow `docs/completed/visual-lighting-spec/` when modifying the PixiJS v8 three-channel rendering, 2D Radiance Cascades GI, or sprite atlas pipeline:
- **Shader & Uniform Compliance**: Every `.frag` shader must use `#version 300 es` and declare matching PixiJS v8 uniform blocks (`jfaUniforms`, `sdfUniforms`, `cascadeUniforms`, `compositeUniforms`, `bevelUniforms`) per `02-RADIANCE-CASCADES-SHADERS.md` and `03-LIGHTING-PIPELINE-TS.md`.
- **Half-Resolution Offscreen Passes**: Keep offscreen JFA, SDF, and Radiance Cascade passes at half resolution (`resolutionScale: 0.5`) to preserve 60+ FPS.
- **Asset Fallback Safety**: Ensure `SyncedAnimatedSprite.ts` falls back cleanly to a black-tinted occluder silhouette and `createVectorBevelFilter()` whenever an entity lacks `normal.json` or `emissive.json`.
- **Execution Order & Completed Milestones** (from `00-OVERVIEW-AND-ROADMAP.md`, merged from the retired `GEMINI-HYDROGEN.md` handoff):
  - [x] **PR 1:** `RenderLayers` (`albedoContainer`, `normalContainer`, `emissiveOccluderContainer`, `postEffectsContainer`), Tier 1/2 stylized 2.5D vector upgrades (`vector25d.ts`), `MeshRope` trails (`MeshRopeTrails.ts`), `StageRenderer` parallax biomes & light anchors, and `F1–F3` debug toggles.
  - [x] **PR 2:** `LightingPipeline.ts` half-res `RenderTexture` ping-pong targets (`rgba16float` + packed `rgba8unorm` fallback), `fullscreenQuad.vert`, `jfaSeed.frag`, `jfaStep.frag`, `sdfGenerate.frag`, `sdfDebug.frag`, and `F4` SDF debug toggle.
  - [x] **PR 3:** `radianceCascade.frag` with `Yaazarai/GMShaders-Radiance-Cascades` bilinear fix & SDF midpoint visibility gating, `irradianceResolve.frag`, `giDebug.frag`, `lightComposite.frag`, `AdvancedBloomFilter` (`pixi-filters` v6.x), `graphicsQuality.ts` (`Classic / High · GI / Ultra` cycler), and `F5` GI debug toggle.
  - [x] **PR 4:** `SyncedAnimatedSprite.ts` multi-atlas loader (`./assets/entities/<id>/`), `entityAtlasRegistry.ts`, hardened Blender 4.x/5.x exporter (`tools/render_spritesheet_passes.py` + `tools/README.md`), and `vectorBevel.frag` procedural normal filter fallback.
  - [x] **PR 5 (Phase 6):** `CombatJuice.ts` (`ShockwaveFilter` / `RGBSplitFilter`), lit emissive sparks & rings casting real GI bounce light, validated JSON stage loader (`src/game/stageLoader.ts`), full beveled glass UI overhaul + South Park matte paper mode + Reduced Flashing compliance (`src/index.css`, `src/App.tsx`), and mode/fandom-themed zero-text graffiti (`src/rendering/graffitiArt.ts`).

---

## 5. Design Notes & Extension Playbooks

### Adding a New Weapon
- **Standard / South Park Weapon**: Add stats & ID in `src/game/weapons.ts`, visual draw routine in `src/game/rig.ts` (`drawSouthParkWeapon` or standard stick weapon draw), and combat/projectile behavior in `src/game/engine.ts`.
- **Vampire Survivors Auto-Weapon**: Add weapon ID to `VsWeaponId`, define leveling notes and `catalystPassive` in `VS_WEAPONS` (`src/game/vampireSurvivorsData.ts`), and implement firing + rendering in `updateWeapons()` / `render()` inside `src/game/vampireSurvivorsEngine.ts`.

### Adding a New Boss (Automatic Compendium, VectorDex & Theme Music)
1. Add the boss profile to its source module:
   - Creator or Dark Souls boss → `CREATOR_BOSSES` / `DARK_SOULS_CHAPTERS` in `src/game/bosses.ts` (optional `accessory` branch in `src/game/rig.ts`)
   - South Park boss → `SOUTH_PARK_BOSSES` in `src/game/southPark.ts`
   - Themed Universe boss → `THEMED_UNIVERSES[id].bosses` in `src/game/themedUniverses.ts`
2. Ensure `catalogBossId` is set when spawning the boss in `src/game/engine.ts` (`vampireSurvivorsEngine.ts` pulls `catalogId` automatically via `buildAllModesBossPool()`).
3. `src/game/bossCatalog.ts` automatically indexes it into `BOSS_CATALOG`, unlock tracking, playable Boss Avatars, **Vectormon** `VECTORMON_DEX`, and Boss Kill Stats totals, and `getBossThemeTrack()` (`src/game/musicTracks.ts`) generates/assigns its `BOSS OST` theme track.

### Adding a New Themed Universe Mode (e.g., `'capcom'`)
Non-standard modes live in the Main Menu `<select>` dropdown (`NON_STANDARD_MODE_OPTIONS`) and drive `effectiveMenuTheme = getEffectiveMenuTheme(menuTab, menuTheme)` via `menuStyle`, plus modular character silhouettes/traits in `drawThemedUniverseCharacter` (`src/game/rig.ts`):
1. **`src/game/types.ts`**: Append the new literal ID to `ThemedUniverseId` (updates `NonStandardGameModeId` and `GameMode`).
2. **`src/game/themedUniverses.ts`**: Add an option entry to `NON_STANDARD_MODE_OPTIONS` and a full `ThemedUniverseDef` under `THEMED_UNIVERSES[id]` (`menuStyle`, `stages`, `heroes`, `minions`, `miniBosses`, `bosses` with globally unique IDs).
3. **`src/game/musicTracks.ts`**: Add `3+` `ArcadeTrackDef` entries under `THEMED_MUSIC_BANKS[id]` (automatically enables the Main Menu **Next Track** button).
4. **`src/game/bossCatalog.ts`**: Register `{ id, label, description }` in `MODE_STATS_META` (`THEMED_UNIVERSE_BOSS_ENTRIES` auto-indexes all bosses).
5. **Stages, Storage & Exhaustive Check**: `buildThemedUniverseStage` (`src/game/stages.ts`), `themedHeroSelections` / `themedBest*` (`src/game/storage.ts`), and `engine.ts` / `App.tsx` already route via `isThemedUniverseMode(mode)`. Run `npm run lint` to catch any remaining exhaustive `Record<ThemedUniverseId, ...>` maps.

### Updating Existing Soundtracks
- Append an `ArcadeTrackDef` entry to any bank in `src/game/musicTracks.ts` (or `musicFandoms.ts` / `musicVectormon.ts`). Both the **Music Jukebox** (`musicCatalog.ts`) and the Main Menu **Next Track** button automatically pick it up.

---

## 6. Documentation Sync Checklist

Whenever finishing a meaningful feature, balance change, or architectural update, keep these four docs aligned:
- `README.md` — Player-facing features, rosters, controls, and quick-start scripts.
- `CHANGELOG.md` — Date-stamped **Added / Changed / Fixed** notes.
- `AGENTS.md` — Module map, boss/track/mode counts, test list, and architectural invariants.
- `docs/TODO.md` — Update the **Current Baseline Snapshot** counts, check off completed items (and move major finished milestones to `docs/completed/done.md`), and keep the updated date fresh so the backlog always reflects the live repo.

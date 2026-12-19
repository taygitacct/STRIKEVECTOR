# STRIKEVECTOR — Iterative Growth & Scaling Action Plan

> Living backlog of ranked feature upgrades, new modes, and architecture investments for STRIKEVECTOR (**324 bosses**, **53 YouTube/creator bosses**, **240+ music tracks**, **19 Themed Universes**, **42-map Vectormon RPG**, **2D Radiance Cascades GI lighting**, and **online Co-op/PvP**).
> Companion docs: `current-upgrade.md` (completed Phases 1–6 visual/lighting roadmap), `AGENTS.md`, `docs/visual-lighting-spec/`.

**How to iterate:** Pick any `[ ]` item (or sub-bullet), flip it to `[~]` while in progress, log scope notes inline if needed, and mark `[x]` once verified by `npm run build`, `tsc --noEmit`, tests, and live preview.

---

## Priority Top 3 — Start Here

### [x] Top 1 — Cross-Mode Unlock Hub + Interactive Boss Vault Museum & Jukebox
**Impact:** Very High · **Effort:** Medium · **Reuses:** `BOSS_CATALOG` (324), `musicCatalog` (240+), `rig.ts`, `LeaderboardModal`, `BossGalleryModal`, `MusicJukeboxModal`
- [x] **Interactive Boss Vault Museum *(already existed & extended)*:** `BossGalleryModal.tsx` already showcases all 324 bosses with oil portraits, accession numbers, quotes, filters, and theme playback. Extended with direct **Rhythm Duel** and **Test in Lab** launch buttons on every boss plaque.
- [x] **Music Jukebox *(already existed)*:** `MusicJukeboxModal.tsx` already browses all 240+ tracks across 27 banks (`DailyChallengesModal.tsx` also already exists).
- [x] **Sandbox / Training Room (`src/components/BossTrainingLab.tsx`):** Added **Training Lab** toggle inside the Boss Vault with target boss selector, `Freeze Frame` + `Step +1f` frame-by-frame timeline (`Startup / Active / Recovery` + hitbox overlay), 4 move buttons/keys (`Z / X / C / Space`), rolling 3s **Live DPS**, Peak DPS, Total DMG, Combo/Max, Last Hit, and `Reset`.
- [x] **Cross-Mode Unlocks & Player Profile (`src/lib/crossModeProfile.ts`):** Unified Mastery Level/XP, Rank Title, 6 active unlock perks (incl. **Vectormon Shiny Charm — 3× shiny odds** after 3 Dark Souls bosses or 500 lifetime kills), and 14 rarity-coded trophies wired directly to real `strikevector_records_v1`, `strikevector_boss_compendium_v1`, `strikevector_vectormon_save_v1`, and `strikevector_rhythm_scores_v1` saves.
- [x] **Trophy & Milestone Hall (`src/components/TrophiesPanel.tsx`):** Added **Trophies & Unlocks** tab inside `LeaderboardModal.tsx` with XP progress bar, active perk chips, and progress bars for all 14 trophies.

### [x] Top 2 — Vectormon Battle Juice, Living Overworld & Sprite Expansion
**Impact:** Very High · **Effort:** Medium · **Reuses:** `vectormonEngine.ts`, `vectormonSprites.ts`, `vectormonSpritesExtra.ts`, `vectormonWorldArt.ts`
- [x] **Animated move VFX & battle camera (`vectormonEngine.ts`):** Added type-colored beam + radial shockwave bursts + spark particles (`moveVfx`, respects `battleAnim` option), camera hit-shake (`battleShake`), and smooth enemy faint slide/fade (`enemyFaintDrop`).
- [x] **Follow-along companion sprite (`vectormonEngine.ts`):** Renders the party's lead non-fainted Vectormon trailing behind the player in the overworld with facing sync, bounce, and shiny sparkles.
- [x] **Overworld life & rarity cues (`vectormonEngine.ts`):** Tall-grass leaf rustle particles on step, occasional rare grass sparkle cues, real-time clock-synced dusk/moonlight tint wash (18–21 dusk, 21–06 night), and cross-mode **Shiny Charm** boosting wild shiny odds from `3%` → `9%`.
- [x] **Bespoke 1:1 Sprite Pass (`src/game/vectormonSprites.ts`, `src/game/vectormonSpritesExtra.ts`, `src/game/vectormonSprites.test.ts`):** Expanded hand-crafted 1:1 bespoke pixel sprites **`27 → 52` verified live species** (fixed legacy dead keys `db_boss_buu` → `db_boss_kid_buu`/`db_boss_majin_buu`, `sg_boss_chaos` → `sg_boss_chaos_zero`, dropped unused `nin_boss_mario`, and added 25 iconic bosses & creators: *Vaelor*, *Ornstein & Smough*, *Nameless King*, *Gael*, *Malakor*, *Vegeta*, *Majin Vegeta*, *Goku Black*, *Broly*, *King Piccolo*, *Baby Vegeta*, *Mihawk*, *Mewtwo*, *Ridley*, *DIO*, *Gun Devil*, *Agent Smith*, *Johnny Silverhand*, *Rebecca*, *Viktor*, *Sevika*, *Zentreya*, *Shylily*, *PewDiePie*, *Markiplier*). Remaining 272 species render via namesake-aware procedural rigs + quantized 2-frame idle + **Battle Portrait Cards**.
- [x] **Endgame Loop (`src/game/vectormonEndgame.ts`, `VectormonShell.tsx` `Extras` menu):** Added escalating **Battle Tower / Elite Gauntlet** (`F1+`, shiny boss every 5th floor, prize money & `battleTowerBest`), **Nuzlocke Rules** toggle (heals skip KO'd party members), deterministic **Randomizer Seed** mode + `Roll` button, and **`SVTM1:` Team Export Code** clipboard export ready for local/online PvP import.

### [x] Top 3 — Rhythm Boss Duel & Mega Man Weapon-Steal (Fastest High-Fun Payoff)
**Impact:** High · **Effort:** Low–Medium · **Reuses:** `musicTracks.ts` (BPM + sequenced note arrays), `sideScrollLogic.ts`, `sideScrollEngine.ts`, `audio.ts`
- [x] **Rhythm Boss Duel (`src/game/rhythmLogic.ts`, `src/components/RhythmBossShell.tsx`):** Full 4-lane beat-synced Canvas mode converting any boss track's `bpm`, `melodyNotes`, and `bassNotes` into `easy` / `normal` / `hyper` charts (`D F J K` / arrow keys / touch pads), with `PERFECT / GREAT / GOOD / MISS` timing windows, combo multipliers, Guard HP, `S+`–`C` rank grades, 16 featured bosses (incl. **Shoe0nHead**), header launcher, **Boss Vault** launch button, and persistent high scores (`strikevector_rhythm_scores_v1`).
- [x] **Mega Man Weapon-Steal (`src/game/sideScrollLogic.ts`, `src/game/sideScrollEngine.ts`, `src/components/SideScrollShell.tsx`):** Defeating bosses awards their derived master weapon (`BLADE` / `PULSE` / `TOSS` / `BUSTER`) with `GET EQUIPPED: <NAME>!` callout, color/damage/pierce/blast/extra-projectile bonuses, `Q`/`E` cycling, and a clickable weapon pill in the HUD. *(Full visual weapon wheel + weakness chart remains optional follow-up under `1.3`.)*

---

## 1. Upgrades for Existing Modes (Ranked by Importance)

### [x] 1.1 Themed Universes — Signature Universe Mechanics (19/19 Worlds)
**Impact:** High · **Effort:** Medium
- [x] Give each universe at least one distinct mechanical rule so every mode plays uniquely rather than only reskinning visuals/audio.
- [x] **First pilot batch (`src/game/universeMechanics.ts`, `src/game/engine.ts`, `src/App.tsx`):**
  - [x] *Matrix:* bullet-time slow-motion dodge on dash (+15 energy, emerald burst, 2.6s cooldown)
  - [x] *JoJo:* **ORA! Stand Barrage** shockwave every 5-hit combo (melee or ranged)
  - [x] *Hollow Knight:* **Soul Focus** heal on dash when hurt with 45+ Soul (+bonus Soul on kills)
  - [x] *Doom:* **Glory Kill** HP & Armor restore on kill (bonus close-range & boss restore)
  - [x] *Cyberpunk:* **Quickhack EMP** dash pulse that damages & slows nearby foes
- [x] Roll out compact data-driven rule hooks across all remaining 14 universes (`Record<ThemedUniverseId, SignatureMechanicDef>`): *Dragon Ball* (Zenkai Burst), *One Piece* (Conqueror's Haki), *Sega Genesis* (Spin Dash), *Homestar Runner* (Burninate!), *PlayStation* (Spartan Rage), *Nintendo* (Star Power), *Xbox* (Overshield), *Jujutsu Kaisen* (Black Flash), *Demon Slayer* (Total Concentration), *Chainsaw Man* (Blood Rev), *Hazbin Hotel* (Overlord Encore), *Hades* (Athena Deflect), *Bleach* (Flash Step), and *Arcane* (Hextech Surge).

### [x] 1.2 Core Stickfighter / Story / Survival / Roguelike — Phase Transitions & Synergies
**Impact:** High · **Effort:** Medium–High
- [x] **Dynamic Boss Phase Transitions (`engine.ts`):** Bosses cross `<= 50%` HP into **PHASE II · ENRAGED** with double shockwave rings, brief shield burst, camera shake, crimson glow shift, scorch decal, +24% speed, and +18% damage.
- [x] **Destructible Stage Props & Decals (`coreUpgrades.ts`, `engine.ts`):** 3 breakable crates/pillars per stage shatter into sparks, drop heal/XP pickups, and stamp persistent capped floor scorch/scuff/debris decals (strictly flat matte gray in South Park mode).
- [x] **Perk Draft Synergy Evolutions (`coreUpgrades.ts`, `engine.ts`, `App.tsx`):** 6 paired perk evolutions (*Afterimage Bolt*, *Crimson Rend*, *Tempest Arc*, *Inferno Ricochet*, *Blood Aegis*, *Phantom Nova*) highlight **`SYNERGY READY`** directly inside Draft Pick cards and trigger permanent stat bonuses + fanfare on pick.
- [x] **Endless Ascension / Mutators (`coreUpgrades.ts`, `engine.ts`, `App.tsx`):** 5 persisted heat toggles (*Double Bosses*, *Glass Cannon*, *Turbo*, *No Heal*, *Mirror Match*) with stacked score bonuses right above the Play button.

### [x] 1.3 Mega & Sonic Boss Rush — Speedrun & Setpiece Polish
**Impact:** High · **Effort:** Medium
- [x] **Master Weapon Wheel (`SideScrollShell.tsx`, `sideScrollEngine.ts`):** Toggleable overlay (`R` / click HUD pill) listing base + all stolen boss weapons with damage/pierce/extra-projectile stats and instant one-click equip alongside `Q`/`E` cycling.
- [x] **Sonic Chao / Ring Shield Meter (`sideScrollLogic.ts`, `sideScrollEngine.ts`, `SideScrollShell.tsx`):** Collecting rings builds a Ring Shield bank (`10` arms / `30` max) granting up to `+18%` speed, a golden halo, and full hit absorption (`-15` rings + i-frames & scatter sparks).
- [x] **Stage Setpieces (`sideScrollLogic.ts`, `sideScrollEngine.ts`):** Guaranteed procedural **Grind Rails** (high-speed spark-showering ride) and **Crumbling Bridges** (shake warning → drop → respawn) across every act.
- [x] **Ghost Replay Racing (`sideScrollLogic.ts`, `sideScrollEngine.ts`, `SideScrollShell.tsx`):** Compact `localStorage` PB keyframes (`strikevector_ms_ghosts_v1`), translucent `PB` ghost silhouette on Canvas, and live speedrun delta timer under the Speedrun Timer.

### [x] 1.4 Vampire Survivors Mode — Evolutions, Events & Horde Scaling
**Impact:** Medium–High · **Effort:** Medium–High
- [x] **Weapon Evolutions & Chest Jackpots (`src/game/vsEvents.ts`, `src/game/vampireSurvivorsEngine.ts`):** Added radial GI shockwave pulses on every weapon evolution and chest opening, plus **Jackpot Fever** bonus gold/heal bursts on Tier 3 & Tier 5 Penta chests.
- [x] **Biome Stages & Mini-Events (`src/game/vampireSurvivorsData.ts`, `src/game/vsEvents.ts`, `src/game/vsEvents.test.ts`):** Expanded stages `5 → 8` (*Neon Grid Foundry*, *Frozen South Park Basin* matte paper snow, *Celestial Clockwork Spire*), added **Capture-Circle Shrines**, **Magnet Storms**, and biome-matched moving hazards (`laser` / `saw` / `snowdrift`) with live HUD event badges.
- [x] **PixiJS v8 WebGL2 GPU Horde Renderer (`src/rendering/VsWebGLHordeLayer.ts`, `src/game/vsRenderMode.ts`, `src/game/vsRenderMode.test.ts`, `src/game/vampireSurvivorsEngine.ts`, `src/components/VampireSurvivorsShell.tsx`):** Layered transparent PixiJS v8 WebGL2 horde canvas (`floor` → `WebGL2 horde` → `foreground 2D`) with pre-baked procedural slime/miniboss/boss/gem textures, zero-GC Sprite pools (`1,600` enemies / `1,200` XP gems), lazy dynamic import, HiDPI-safe resize check, live **`WebGL2 / Canvas 2D`** toggle in the VS header & Pause menu, and instant Canvas 2D fallback.

### [x] 1.5 Dark Souls Mode — Interconnected Loop & Co-op Phantoms
**Impact:** Medium–High · **Effort:** Medium–High
- [x] **Bonfire / Estus / Fog-Gate Loop (`src/game/darkSoulsLoop.ts`, `engine.ts`, `App.tsx`):** Persisted chapter Bonfire checkpoints (`strikevector_ds_bonfires_v1`), 3-node chapter trail HUD (`🔥 F1 · ⚔ F2 · FOG F3`), Fog Gate mist barriers on boss floors, and recoverable emerald **"Vector Souls" Bloodstains** (`strikevector_ds_bloodstain_v1`) dropped on death.
- [x] **Combat Depth:** Stamina-managed dodge i-frames, timed parry/riposte windows, and boss/mini-boss **Poise Meter** triggering **`POISE BROKEN · RIPOSTE!`** (`2.8s` stagger + golden shockwave).
- [x] **Co-op Phantom Summons:** Summon a **Golden Co-op Phantom** (*Solaire of Vector*, *Siegmund*, or *Lyra*) exclusively on Dark Souls Fog-Gate boss floors via the live HUD button, fighting alongside P1 with golden slashes, poise damage, and automatic farewell banish.

### [x] 1.6 Online Co-op & PvP — Competitive & Community Loops
**Impact:** Medium–High · **Effort:** Medium
- [x] **Daily / Weekly Seeded Challenges (`src/game/seededChallenges.ts`, `DailyChallengesModal.tsx`):** Deterministic shared seed codes across *Roguelike*, *Vampire Survivors*, and *Mega & Sonic* with automatic Monday UTC weekly rollover, live reset countdown, **Copy Seed**, and **Seeded Runs** launcher tab (`strikevector_weekly_seeds_v1`).
- [x] **Ranked 1v1 / 2v2 Draft Arena (`src/game/draftArenaLogic.ts`, `src/components/DraftArenaShell.tsx`):** Full Best-of-3 pre-round alternating **Ban & Pick** perk draft (8 perks), live Canvas 2D 1v1/2v2 combat arena (CPU or local 2P), Bo3 round pips, and ranked Elo rating persistence (`strikevector_draft_arena_v1`), launched from **Modes → Arcade → Draft Arena (Bo3)**.
- [x] **Vectormon PvP Bridge (`src/game/vectormonPvpLogic.ts`, `src/components/VectormonPvpShell.tsx`):** Import your saved Vectormon party, paste portable **`SVTM1:`** share codes, or pick preset squads for turn-based **Hot-Seat 2P** (blind hand-off curtain) or **Smart CPU** link battles with optional Lv.50 equalize and saved records (`strikevector_vectormon_pvp_v1`), launched from **Modes → Arcade → Vectormon PvP**.

### [x] 1.7 South Park Mode — Paper-Cutout Physics & Mini-Arc
**Impact:** Medium · **Effort:** Low–Medium
- [x] Keep strictly matte construction paper styling (zero neon glow, zero lasers, flat snow).
- [x] Add cardboard-flap hit knockback (`computeCardboardFlapOffset`), comic speech-bubble interrupts (`pickSouthParkComicBubble`), and flat scissors-cut stage props (`buildPaperCutoutProps`) in `src/game/southParkExtras.ts` + `src/game/engine.ts`.
- [x] Add a themed **Canadian DLC / Imaginationland** mini-campaign chapter (`SOUTH_PARK_CANADIAN_DLC_THEMES`: *Canadian Border Gate*, *Scott's Igloo Fortress*, *Imaginationland Citadel*, `10 → 13` stages) reusing existing South Park specs and flappy-head rigs.

---

## 2. New Modes Worth Adding (Ranked by Importance)

### [x] 2.1 Boss Vault Museum & Live Training Lab *(paired with Top 1)*
- [x] Interactive showcase of all 324 bosses (`BossGalleryModal.tsx`), 240+ soundtrack player (`MusicJukeboxModal.tsx`), Rhythm Duel launcher, and cross-mode unlock tracker (`TrophiesPanel.tsx`).
- [x] Live hitbox/frame-by-frame/DPS **Training Lab** dummy inside Boss Vault (`BossTrainingLab.tsx`).

### [x] 2.2 Rhythm Boss Duel *(paired with Top 3)*
- [x] Beat-synced 4-lane duel playable with featured boss tracks & any Boss Vault boss from `musicTracks.ts`.
- [x] Selectable note densities (`Easy / Normal / Hyper`), hit-timing feedback (`PERFECT / GREAT / GOOD / MISS`), `S+`–`C` rank grades, and per-track high scores (`strikevector_rhythm_scores_v1`).

### [x] 2.3 Boss Play Mode ("Be the Boss")
**Impact:** High · **Effort:** Medium
- [x] Play as any unlocked Vault boss (plus free *Vector Overlord* prototype on fresh saves while keeping locked bosses hidden) against escalating hero waves (`Striker`, `Knight`, `Archer`, `Assassin`, `Champion`) with that boss's actual `specialStyle`, `specialCallout`, Phase II Enrage, and boss theme (`src/game/bossPlayLogic.ts`, `src/components/BossPlayShell.tsx`, `src/game/bossPlayLogic.test.ts`).
- [x] Wired dual launch buttons in the Main Menu header (**Be the Boss**) and on every unlocked plaque in **Boss Gallery Museum** (`Play as Boss`), with saved records (`strikevector_boss_play_v1`).

### [x] 2.4 Arena Forge / Custom Campaign Maker
**Impact:** High · **Effort:** Medium–High
- [x] Lightweight drag-and-drop visual editor built on top of the existing JSON/`LDtk` stage loader (`src/game/arenaForgeLogic.ts`, `src/game/arenaForgeLogic.test.ts`, `src/components/ArenaForgeShell.tsx`, `src/game/stageLoader.ts`).
- [x] Let players place platforms, lighting anchors, braziers, hazards, spawn points, pick a boss (zero-spoiler unlocked Vault + starter prototypes) + music track + architecture, preview live, play directly in the live engine, and export/import via `SVAF1:` share code or JSON file.

### [x] 2.5 Auto-Battler / Squad Clash ("Vector Chess")
**Impact:** Medium–High · **Effort:** Medium–High
- [x] Compact 3v3 / 5v5 draft battler using the full 324-boss roster (`src/game/vectorChessLogic.ts`, `src/components/VectorChessShell.tsx`, `src/game/vectorChessLogic.test.ts`).
- [x] Added 6 synergy traits (*Anime*, *YouTube Creators*, *Dark Souls*, *Retro Consoles*, *South Park*, *Gaming Legends*) with 2/4-tier bonuses, 3-of-a-kind `★1 → ★2 → ★3` auto-merging, bench + 5-card shop + reroll/lock economy, headless Canvas auto-battle simulation, boss theme audio, and persisted `strikevector_vector_chess_v1` records.

### [x] 2.6 Smash-Style Platform Fighter / Stock Brawl (1–4P)
**Impact:** Medium · **Effort:** High
- [x] Percent-based knockback stock mode (**Vector Brawl**, `src/game/brawlLogic.ts`, `src/game/brawlLogic.test.ts`, `src/components/VectorBrawlShell.tsx`) supporting 1–4P local couch multiplayer (keyboard P1/P2 + P1–P4 Gamepad API) plus Easy/Normal/Hard CPU bots.
- [x] Features 4 archetypes (*Striker*, *Vanguard*, *Cipher*, *Nova*), 4 stages (*Vector Field*, *Final Grid*, *Sky Spires*, *Twin Pillars*), directional attacks, meteor **Spikes**, Up-Special recoveries, Shield Break, air-dodge, hitstop, blast-zone plasma beams, and saved records (`strikevector_brawl_records_v1`).

### [x] 2.7 Survivors × Tower Defense Hybrid ("Core Siege")
**Impact:** Medium · **Effort:** Medium–High
- [x] Defend a central glowing Vector Core against escalating universe raids (`src/game/coreSiegeLogic.ts`, `src/game/coreSiegeLogic.test.ts`, `src/components/CoreSiegeShell.tsx`, launched from **Modes → Arcade → Core Siege**).
- [x] Blends direct hero combat (WASD + dash + auto-aim pulse cannon) with 6 hex build pads, 4 upgradeable turret archetypes (*Pulse*, *Arc Tesla*, *Nova Mortar*, *Stasis Pylon* Lv.1–3), magnetic Scrap drops, **Core Overcharge** shockwave/heal, and saved records (`strikevector_core_siege_v1`).

---

## 3. Overall Project & Scaling Suggestions (Ranked by Importance)

### [x] 3.1 Lazy Code-Splitting & Fast Boot Scaling (500–1,000+ Boss Readiness)
**Impact:** Very High · **Effort:** Medium
- [x] Lazy-loaded all **8 full-viewport arcade mode shells** and **4 heavy modals** (`React.lazy` + `<Suspense>` in `src/App.tsx`) plus `vendor-react` / `vendor-pixi` / `vendor-firebase` / `vendor-icons` `manualChunks` in `vite.config.ts` — slashing main `index-*.js` from **`6,012.6 KB` → `1,806.9 KB` (`-70%`)** across `24` JS/CSS chunks.
- [x] Track main bundle size and per-mode chunk sizes in build scripts (`scripts/check-bundle-size.mjs`) so growing the roster doesn't slow startup.

### [x] 3.2 Data-Driven Boss / Universe Pack Architecture
**Impact:** Very High · **Effort:** Medium
- [x] Added typed plugin pack registry & blueprint (`src/game/contentPacks.ts`, `src/game/contentPacks.test.ts`, **Neon Ronin Blueprint Pack**) bundling metadata, catchphrases, BPM, weather preset, Vectormon element, and boss specs into self-contained validated packs.
- [x] Add an automated pack validator test (`src/game/packValidator.test.ts`) verifying uniqueness, IDs, accent hex codes, music links, Vectormon species stats, and all 19 universe entries automatically.

### [x] 3.3 Dynamic Audio Stems & Voice-Blip Signatures
**Impact:** High · **Effort:** Low–Medium
- [x] Layer existing synth tracks into dynamic stems (exploration/calm → combat drums → low-HP tension pulse → victory fanfare) via `src/game/audioDynamic.ts` + `src/game/audio.ts` (`calm` / `combat` / `tension` / `victory` stem gains, lowpass warmth, and double-thump heartbeat pulse on low HP or enraged Phase II bosses).
- [x] Add smooth crossfades between tracks/menus (equal-power BGM fade + `symphonicBus` ramp) and archetype-matched dialogue voice-blip pitch signatures across **Vectormon**, **Boss Vault Museum**, and **Boss Entrance Intros**.

### [x] 3.4 Cloud Save Sync & Shareable PNG Summary Cards
**Impact:** High · **Effort:** Medium
- [x] Added optional Firebase Cloud Save Sync (`src/lib/cloudSaveLogic.ts`, `src/lib/cloudSaveLogic.test.ts`, `src/lib/cloudSave.ts`, `firebase-blueprint.json`, `firestore.rules`, `firestore.rules.test.ts`, `security_spec.md`) for Vectormon saves, Boss Vault unlocks, cross-mode records/trophies, Rhythm scores, Vampire Survivors meta progression, extra mode bests, and settings under strictly owner-only `/playerSaves/{playerId}` with monotonic non-destructive merging and seamless `localStorage` offline fallback. Wired **Sync Now** / **Restore Backup** / **Sign in to Sync** into `TrophiesPanel.tsx`. *(Project owner must deploy updated `firestore.rules` once to enable live writes.)*
- [x] Add one-click exportable PNG **Trainer Cards / Run Summary Cards** (`src/lib/summaryCard.ts`, `src/lib/summaryCard.test.ts`, **Export PNG Card** button inside `TrophiesPanel.tsx`) sized `1200×630` for Discord/X sharing.

### [x] 3.5 Tier 3/4 Flagship Baked Atlases (Selective Blender Pipeline)
**Impact:** Medium–High · **Effort:** Medium–High
- [x] **Expanded Flagship Manifest & Runtime Hookup (`src/rendering/entityAtlasRegistry.ts`, `src/rendering/entityAtlasManifest.ts`, `src/rendering/entityAtlasRegistry.test.ts`, `src/game/engine.ts`, `scripts/check-flagship-atlases.mjs`):** **15 showcase entries** (`12` bosses incl. *Ironmouse*, *Shoe0nHead*, *Artorias*, *Bowser*, *Cyberdemon*, *Sukuna*, *Trogdor*, *Adam Smasher*, *Vaelor*, *Malakor / Soul of Cinder*, *Master Hand*, *Chaos Zero* + hero + 2 arena prop kits) now auto-probe & mount via `SyncedAnimatedSprite` inside `GameEngine.syncBakedBossAtlas()` with normal/occluder/emissive sync, South Park & Reduced Flashing guards, and seamless zero-error fallback to procedural 2.5D rigs. Validator script reads directly from `entityAtlasManifest.ts` (`npm run check:atlases`).
- [x] Keep the rest of the 324-boss roster on Tier 1/2 procedural 2.5D/pixel rigs so web/itch/Electron bundles stay lean.

### [x] 3.6 PWA / Offline Installability & Mobile + Controller Profiles
**Impact:** Medium–High · **Effort:** Medium
- [x] Added PWA Web App Manifest (`public/manifest.webmanifest` linked from `index.html`) and production-only versioned offline service worker (`public/sw.js` registered in `src/main.tsx`, skipping dev mode and `file:` Electron/itch builds).
- [x] Support saved per-controller button remap profiles & stick deadzone (`src/lib/gamepadProfiles.ts`, `src/lib/gamepadProfiles.test.ts`, integrated into `ControlsModal.tsx` and `VectorBrawlShell.tsx`).

### [x] 3.7 Environmental Weather & Wet/Reflective Floor Shaders
**Impact:** Medium · **Effort:** Medium
- [x] Added biome-matched rain, ash, embers, and matte snow weather particles (`src/rendering/environmentalWeather.ts`, `src/rendering/environmentalWeather.test.ts`, wired into `src/game/engine.ts`) while keeping South Park strictly flat matte paper snow.
- [x] Added shimmering wet-floor specular reflection pools under stage lights & active fighters (strictly gated by `Graphics Quality: High/Ultra`, non-South Park, and `!reducedFlashing`).

### [x] 3.8 Selective 3D Set-Piece Bosses (Optional Finale Showcase)
**Impact:** Low–Medium (High Wow Factor) · **Effort:** High
- [x] Added lazy-loaded transparent Three.js overlay (`vendor-three` chunk, `src/rendering/finale3DBossManifest.ts`, `src/rendering/finale3DBossManifest.test.ts`, `src/rendering/finale3DBossModels.ts`, `src/rendering/Finale3DBossLayer.ts`, wired dynamically in `src/game/engine.ts`) exclusively for *Master Hand*, *Chaos Zero*, and *Malakor, Soul of Cinder*, with immediate WebGL context teardown, authoritative 2D hitboxes, and South Park / Reduced Flashing bypass.
- [x] Shipped multi-part procedural PBR 3D rigs + zero-404 `.glb` auto-upgrade loader, `.glb` specification + Electron vs. Tauri assessment (`docs/GLB-3D-MODEL-SPEC.md`), and binary validator (`scripts/check-3d-models.mjs`).

---

## Iteration Notes & Next Check-In
- **Baseline (pre-Top 3):** `BOSS_CATALOG = 324`, `CREATOR_BOSSES = 53`, `VECTORMON_DEX = 324`, `42` Vectormon maps, `44/44` unit tests passing.
- **Iteration 1 (2026-12-18 — Top 1, Top 2, Top 3):**
  - Shipped **Cross-Mode Profile & Trophies** (`crossModeProfile.ts`, `TrophiesPanel.tsx`, `LeaderboardModal` `Trophies & Unlocks` tab, `BossGalleryModal` Rhythm Duel button). Fixed real storage key/schema mapping (`strikevector_records_v1`, `compendium.defeated`, `LocalRecords`).
  - Shipped **Vectormon Battle Juice & Living Overworld** (`moveVfx`, `battleShake`, `enemyFaintDrop`, follow-along companion sprite, tall-grass rustle particles, rare sparkle cues, real-time dusk/moonlight tint, and cross-mode **Shiny Charm** `3%` → `9%` odds).
  - Shipped **Rhythm Boss Duel** (`rhythmLogic.ts`, `RhythmBossShell.tsx`, header + Boss Vault launch, `AudioEngine.setBossThemeOverride` playback) and **Mega Man Weapon-Steal** (`deriveStolenWeapon` in `sideScrollLogic.ts`, `Q`/`E` cycling + HUD chip in `SideScrollShell.tsx`).
  - Verified: `compile_applet` (Vite build OK), `lint_applet` (`tsc --noEmit` 0 errors), `44/44` unit tests passing, and Node smoke test (`featured=16 shoeNotes=122 w1=VAELOR, BLADE w2=SHOE0NHEAD PULSE lvl=8 trophies=6/14`). *(Note: Playwright/Chromium is unavailable in this container.)*
- **Iteration 2 (2026-12-18 — Rhythm Duel Viewport Expansion + 1.1 Pilot Batch):**
  - Expanded **Rhythm Boss Duel** (`RhythmBossShell.tsx`) to a nearly full-viewport, DPR-sharp responsive Canvas (`ResizeObserver` up to `1440px` wide) with scaled 4-lane highway, flanking beat-reactive equalizer wings, boss title watermark, receptor key labels, and hit-burst shockwave rings.
  - Shipped **Signature Universe Mechanics Pilot Batch** (`universeMechanics.ts`, `universeMechanics.test.ts`, `engine.ts`, `types.ts`, `App.tsx`) bringing distinct gameplay rules + player-card HUD badges to *Matrix*, *JoJo*, *Hollow Knight*, *Doom*, and *Cyberpunk*.
- **Iteration 3 (2026-12-18 — Section 1.2 Complete):**
  - Shipped **Dynamic Boss Phase II Transitions**, **Destructible Crates/Pillars & Persistent Capped Floor Decals** (matte in South Park), **6 Perk Draft Synergy Evolutions** with `SYNERGY READY` card highlights, and **5 Ascension Mutators** (`double_bosses`, `glass_cannon`, `turbo`, `no_heal`, `mirror_match`) with stacked score multipliers (`coreUpgrades.ts`, `coreUpgrades.test.ts`, `engine.ts`, `types.ts`, `App.tsx`).
- **Iteration 4 (2026-12-18 — Top 1 & Top 2 Remaining Boxes):**
  - Shipped **Boss Vault Training Lab** (`BossTrainingLab.tsx`, wired into `BossGalleryModal.tsx` header + per-boss `Test in Lab` button) with boss dummy selector, frame-by-frame `Freeze Frame` / `Step +1f` timeline & hitbox overlay, 4 attacks (`Z / X / C / Space`), and rolling 3s Live DPS / Peak DPS / Combo telemetry.
  - Shipped **Vectormon Endgame Loop** (`vectormonEndgame.ts`, `vectormonEndgame.test.ts`, `vectormonTypes.ts`, `vectormonEngine.ts`, `VectormonShell.tsx` `Extras` popover): escalating **Battle Tower** (`battleTowerBest`), **Nuzlocke Rules** toggle, deterministic **Randomizer Seed** + `Roll`, and `SVTM1:` **Team Export Code** copy.
  - Shipped **Vectormon 2-Frame Idle & Collector Battle Portrait Cards** (`vectormonSprites.ts`, `vectormonEngine.ts`, toggleable in `Extras`). *(Left `[~]` for expanding bespoke hand-crafted 1:1 pixel art across the remaining non-bespoke roster as a dedicated future art pass.)*
  - Verified: `compile_applet` (Vite build OK), `lint_applet` (`tsc --noEmit` 0 errors), and `55/55` unit tests passing.
- **Iteration 5 (2026-12-19 — Section 1.1 Complete: 19/19 Signature Universe Mechanics):**
  - Converted `src/game/universeMechanics.ts` into an exhaustive `Record<ThemedUniverseId, SignatureMechanicDef>` covering all **19 themed universes** with declarative `dash`, `combo`, and `kill` rule hooks and safe math helpers (`computeSignatureWaveDamage`, `computeKillHealAmount`, `computeSignatureShieldGain`).
  - Replaced pilot-only branches in `src/game/engine.ts` with unified data-driven handlers respecting the `no_heal` Ascension Mutator, boss scaling, cooldowns, and player-card HUD badges.
  - Expanded `src/game/universeMechanics.test.ts` to verify unique badge labels, dropdown coverage, helper bounds, and valid cooldown/combo intervals across all 19 worlds.
- **Iteration 6 (2026-12-19 — Section 1.3 Complete: Mega & Sonic Speedrun & Setpiece Polish):**
  - Added **Master Weapon Wheel** overlay (`R` / HUD pill) in `SideScrollShell.tsx` + `selectStolenWeapon()` in `SideScrollEngine`.
  - Added **Sonic Ring Shield Meter** (`computeRingShieldBonus`, `consumeRingShieldHit`), golden halo, speed scaling, and hit-absorption scatter.
  - Added guaranteed **Grind Rails** and respawning **Crumbling Bridges** per generated act (`generateStageLayout`).
  - Added **Ghost Replay Racing** (`strikevector_ms_ghosts_v1`, `recordGhostSample`, `interpolateGhostAtTime`), translucent `PB` ghost silhouette, and live PB delta timer.
- **Iteration 7 (2026-12-19 — Section 1.7 Complete: South Park Paper-Cutout Physics & Canadian DLC Mini-Arc):**
  - Added `src/game/southParkExtras.ts` + `src/game/southParkExtras.test.ts`: **3 matte snow/blizzard Canadian DLC & Imaginationland stages** (`10 → 13` South Park stages), **comic speech-bubble interrupts** on heavy/crit hits, **cardboard-flap knockback wobble**, and flat **scissors-cut stage props** (pine trees, benches, signs, Canadian maple flags) strictly adhering to South Park's zero-neon matte paper rule.
- **Iteration 8 (2026-12-19 — Section 2.5 Complete: Vector Chess 3v3 / 5v5 Auto-Battler):**
  - Added `src/game/vectorChessLogic.ts`, `src/game/vectorChessLogic.test.ts`, and `src/components/VectorChessShell.tsx` (launched from the Main Menu header **Vector Chess** button): full **324-boss** tactical draft battler across `3v3` & `5v5` modes with **6 universe synergy traits** (*Anime*, *YouTube Creators*, *Dark Souls*, *Retro Consoles*, *South Park*, *Gaming Legends*), `★1→★2→★3` triple merging, 5-card shop with `PAIR` / `MERGE ★2!` hints + reroll/lock/streak/interest economy, animated Canvas auto-clash with synergy link arcs, special bursts, projectiles, and persisted `strikevector_vector_chess_v1` records.
- **Iteration 9 (2026-12-19 — Section 2.3 Complete: Boss Play Mode "Be the Boss"):**
  - Added `src/game/bossPlayLogic.ts`, `src/game/bossPlayLogic.test.ts`, and `src/components/BossPlayShell.tsx` (launched from Main Menu header **Be the Boss** and **Boss Gallery Museum** `Play as Boss` plaques): play as any defeated Vault boss (or free *Vector Overlord* prototype) with all 8 signature `specialStyle` attack patterns, Phase II Enrage burst, Essence orbs, boss theme audio, escalating hero waves with Champions every 3rd wave, and saved records (`strikevector_boss_play_v1`).
- **Iteration 10 (2026-12-19 — Section 3.3 Complete: Dynamic Audio Stems & Voice-Blip Signatures):**
  - Added `src/game/audioDynamic.ts` + `src/game/audioDynamic.test.ts` with pure stem state resolution (`calm` / `combat` / `tension` / `victory`), equal-power crossfade math, 10 distinct voice archetypes (`hero`, `heavy`, `elder`, `opera`, `goblin`, `cyber`, `abyssal`, `cheerful`, `rival`, `narrator`), speaker classifier, and punctuation-aware voice-blip sampler.
  - Upgraded `src/game/audio.ts` with smooth BGM & `symphonicBus` crossfades, dynamic `stemFilter` lowpass + per-layer stem gain scaling (`pad`, `arp`, `bass`, `lead`, `drum`, `accent`), low-HP/Phase II heartbeat tension pulse, and `playVoiceBlip()` / `playVoiceSignature()`.
  - Wired dynamic stems & archetype voice signatures across `src/game/engine.ts` (HUD state stems + boss entrance signatures), `src/components/BossGalleryModal.tsx` + `src/App.tsx` (catchphrase plaque signatures), `src/game/vectormonEngine.ts` (NPC typewriter voice blips + greeting cadence), `src/components/VectormonShell.tsx` (exploration/battle/gym stems), and `src/components/VampireSurvivorsShell.tsx` (menu calm vs run combat stems).
- **Iteration 11 (2026-12-19 — Section 2.4 Complete: Arena Forge Custom Stage Editor):**
  - Added `src/game/arenaForgeLogic.ts` + `src/game/arenaForgeLogic.test.ts` (`ForgeArenaDef`, 3 starter presets, full sanitization, `forgeArenaToJsonStageSpec()` feeding the existing `stageLoader.ts` parser, `SVAF1:` base64/JSON share codes, and `strikevector_arena_forge_v1` persistence).
  - Added `src/components/ArenaForgeShell.tsx` (full-viewport 3-column SVG drag-and-drop editor with pointer-capture move + right-edge resize handles, 10px grid snap, light anchor glow previews, draggable P1/Boss spawns, zero-spoiler boss picker, `ALL_MUSIC_CATALOG` track selector/preview, Inspector rail, save/load/delete, `SVAF1:` share/import modal, JSON export/import, and direct **Play Arena** launch).
  - Wired `customArena` into `src/game/types.ts` + `src/game/engine.ts` (`startRun` builds custom stage via `parseJsonStageSpec`, spawns configured minions & boss, applies selected track, and triggers victory fanfare on clear) and added the **Arena Forge** card in `src/components/MainMenuHub.tsx` + `src/App.tsx`.
- **Iteration 12 (2026-12-19 — Section 2.6 Complete: Vector Brawl 1–4P Stock Fighter):**
  - Added `src/game/brawlLogic.ts` + `src/game/brawlLogic.test.ts` (percent-based Smash knockback scaling, 4 archetypes *Striker/Vanguard/Cipher/Nova*, 4 stages *Vector Field/Final Grid/Sky Spires/Twin Pillars*, directional jab/smash/meteor spike/neutral-B projectile/Up-B recovery, shrinking Shield + Shield Break stun, air-dodge, angel drop-in respawn platforms, blast-zone ring-outs, smart recovery/combat CPU AI, and `strikevector_brawl_records_v1` persistence).
  - Added `src/components/VectorBrawlShell.tsx` (full-viewport stage/roster lobby with mini SVG stage previews, 1–4P Human/CPU/Off slots, P1/P2 keyboard + P1–P4 Gamepad API polling, DPR-sharp Canvas arena with blast beams, swoosh arcs, hitstop, percent HUD cards, dynamic stems, and post-match scoreboard) wired into **Modes → Arcade → Vector Brawl**.
- **Iteration 13 (2026-12-19 — Sections 1.5 & 1.6 Complete in Parallel):**
  - Shipped **1.5 Dark Souls Interconnected Loop & Co-op Phantoms** (`src/game/darkSoulsLoop.ts`, `darkSoulsLoop.test.ts`, `engine.ts`, `types.ts`, `App.tsx`): persisted chapter Bonfire checkpoints, Fog Gate mist veils, recoverable emerald Vector Souls Bloodstains, boss/mini-boss Poise meter + **`POISE BROKEN · RIPOSTE!`**, and Golden Co-op Phantom summons (*Solaire of Vector*, *Siegmund*, *Lyra*) on boss floors.
  - Shipped **1.6 Online Co-op & PvP Competitive Loops**: **Daily / Weekly Seeded Challenges** (`seededChallenges.ts`, `seededChallenges.test.ts`, `DailyChallengesModal.tsx` **Seeded Runs** tab with Monday UTC rollover reset countdown), **Ranked 1v1 / 2v2 Draft Arena (Bo3)** (`draftArenaLogic.ts`, `draftArenaLogic.test.ts`, `DraftArenaShell.tsx` with alternating Ban/Pick phase, live Canvas 2D fight, and Elo rating), and **Vectormon PvP Bridge** (`vectormonPvpLogic.ts`, `vectormonPvpLogic.test.ts`, `VectormonPvpShell.tsx` importing live saves or `SVTM1:` export codes for Hot-Seat 2P or AI link battles).
  - Verified: `compile_applet` (Vite build OK), `lint_applet` (`tsc --noEmit` 0 errors), and `10/10` new unit tests passing.
- **Iteration 14 (2026-12-19 — Section 1.4 WebGL2 Horde Renderer & Top 2 Bespoke Sprites Expansion):**
  - Shipped **1.4 PixiJS v8 WebGL2 Horde Layer** (`VsWebGLHordeLayer.ts`, `vsRenderMode.ts`, `vsRenderMode.test.ts`, wired into `VampireSurvivorsEngine` + `VampireSurvivorsShell.tsx`) with 3-layer z-order (`floor` → `WebGL2 horde` → `foreground 2D`), zero-GC `1,600` enemy / `1,200` gem Sprite pools, lazy chunk load, and live `WebGL2 / Canvas 2D` switcher.
  - Shipped **Top 2 Bespoke Vectormon 1:1 Sprites (`27 → 52` verified live)** (`vectormonSpritesExtra.ts`, `vectormonSprites.ts`, `vectormonSprites.test.ts`), adding 25 iconic bosses & creators and fixing 3 legacy dead keys (`db_boss_kid_buu`, `db_boss_majin_buu`, `sg_boss_chaos_zero`).
  - Verified: `compile_applet` (Vite build OK), `lint_applet` (`tsc --noEmit` 0 errors), and `6/6` new unit tests passing.
- **Iteration 15 (2026-12-19 — Section 3.5 Runtime Flagship Atlas Hookup & Project Audit):**
  - Wired `entityAtlasRegistry` + `SyncedAnimatedSprite` into `GameEngine.syncBakedBossAtlas()` so dropping any Blender-exported `diffuse/normal/emissive` bundle into `public/assets/entities/<id>/` automatically upgrades that boss at runtime while keeping all 15 unbaked entries on lean Tier 1/2 procedural 2.5D rigs.
  - Updated `scripts/check-flagship-atlases.mjs` to parse IDs directly from `entityAtlasManifest.ts` (single source of truth) and added `check:atlases`, `check:models`, and `check:bundle` scripts to `package.json`.
  - **All Priority Top 3, Sections 1.1–1.7, 2.1–2.7, and 3.1–3.8 are now `[x]` complete!** *(Only live deployment of `firestore.rules` for `3.4` awaits hosting setup.)*
- **Iteration 16 (2026-12-19 — 4-Batch Optimization Pass):**
  - Lazy-loaded Firebase SDK (`firebaseConfig.ts`, `api.ts`, `App.tsx` via `authUserRef`), decoupled `isThemedUniverseMode` (`themedUniverseIds.ts`), added `SpatialHashGrid` + signature-cached `computeStats()` + zero-GC `updateEffects()` in `vampireSurvivorsEngine.ts`, added shared cached `safeStorage.ts` (wired into `cloudSave.ts`), paused idle gamepad polling in `App.tsx`, and added `{ once: true }` on `src/main.tsx` service worker registration.
  - Verified: `compile_applet` (Vite build OK), `lint_applet` (`tsc --noEmit` 0 errors), and `13/13` unit tests passing.
- **Iteration 17 (2026-12-19 — Production Overhaul: 3D/GLB Bosses, Interactive Showcase & Audio Mastering):**
  - Fixed `mapActionToFinaleClip()` for real `FighterAction` values (`light1`–`light3`, `heavy`, `special`, `riposte`, `airSlam`, `windup`, `staggered`) and expanded the 3D / `.glb` flagship boss roster from `3 → 7` (*Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, *Adam Smasher*).
  - Added `src/rendering/finale3DTextures.ts` (procedural sRGB/linear PBR `CanvasTexture` sets, contact shadows, `THREE.Points` orbital halos), upgraded `Finale3DBossLayer.ts` (WebGL context-loss guard + Phase II dynamic lighting), and built lazy-loaded `src/rendering/Finale3DBossViewer.tsx` wired into `BossGalleryModal.tsx` with **3D Models** tab, `2D/3D` toggle, clip/lighting controls, and drag-and-drop local `.glb` preview + budget readout.
  - Upgraded `src/game/audio.ts` with analog tilt EQ, `4x` oversampled `tanh` soft-clipper, procedural stereo hall `ConvolverNode` reverb send, stereo-panned drums/fanfares, kick click + snare body layering, upgraded `playBossEntrance()`, and new `playBossEnrage()` wired into `src/game/engine.ts` Phase II transitions.
  - Updated `scripts/check-3d-models.mjs` and `docs/GLB-3D-MODEL-SPEC.md`. Verified: `compile_applet` OK, `lint_applet` 0 errors, `9/9` unit tests pass, `check:models` (`7` fallback, `0` invalid), `check:atlases` (`15` fallback, `0` invalid).
- **Suggested next pick:** Drop custom Blender `.glb` exports into `public/assets/models/<id>.glb` (preview instantly inside **Boss Gallery → 3D / .GLB Model**), or deploy `firestore.rules` when hosting is ready.

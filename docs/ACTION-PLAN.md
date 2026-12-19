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

### [~] Top 2 — Vectormon Battle Juice, Living Overworld & Sprite Expansion
**Impact:** Very High · **Effort:** Medium · **Reuses:** `vectormonEngine.ts`, `vectormonSprites.ts`, `vectormonWorldArt.ts`
- [x] **Animated move VFX & battle camera (`vectormonEngine.ts`):** Added type-colored beam + radial shockwave bursts + spark particles (`moveVfx`, respects `battleAnim` option), camera hit-shake (`battleShake`), and smooth enemy faint slide/fade (`enemyFaintDrop`).
- [x] **Follow-along companion sprite (`vectormonEngine.ts`):** Renders the party's lead non-fainted Vectormon trailing behind the player in the overworld with facing sync, bounce, and shiny sparkles.
- [x] **Overworld life & rarity cues (`vectormonEngine.ts`):** Tall-grass leaf rustle particles on step, occasional rare grass sparkle cues, real-time clock-synced dusk/moonlight tint wash (18–21 dusk, 21–06 night), and cross-mode **Shiny Charm** boosting wild shiny odds from `3%` → `9%`.
- [~] **Bespoke 1:1 Sprite Pass (Phase 2):** Shipped quantized **2-frame idle animation** inside `drawVectormonSpriteV2` and framed Collector **Battle Portrait Cards** (`drawBattlePortraitCard`, toggleable via `Extras` → **Battle Portrait Cards**) building on the 27 existing bespoke sprites + namesake-aware procedural renderers. *Expanding additional hand-crafted 1:1 pixel definitions across the remaining 297 species remains an optional dedicated art pass.*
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

### [ ] 1.4 Vampire Survivors Mode — Evolutions, Events & Horde Scaling
**Impact:** Medium–High · **Effort:** Medium–High
- [ ] **Weapon Evolutions & Chest Jackpots:** Combine passive relics + max-level weapons into super-evolutions with radial GI light pulses.
- [ ] **Biome Stages & Mini-Events:** Multiple themed arenas, capture-circle shrine events, boss-drop magnet storms, and moving hazards.
- [ ] **Optional PixiJS/WebGL Renderer Migration:** Move high-density horde rendering onto PixiJS particle/sprite containers to sustain 1,000+ enemies at 60fps with real dynamic lights.

### [ ] 1.5 Dark Souls Mode — Interconnected Loop & Co-op Phantoms
**Impact:** Medium–High · **Effort:** Medium–High
- [ ] **Bonfire / Estus / Fog-Gate Loop:** Short interconnected mini-world linking chapters with rest checkpoints and recoverable "Vector Souls" bloodstains after death.
- [ ] **Combat Depth:** Stamina-managed dodge i-frames, timed parry/riposte windows, and dramatic boss poise-break staggers.
- [ ] **Co-op Phantom Summons:** Allow a friend to join temporarily as a golden phantom strictly for a boss encounter.

### [ ] 1.6 Online Co-op & PvP — Competitive & Community Loops
**Impact:** Medium–High · **Effort:** Medium
- [ ] **Daily / Weekly Seeded Challenges:** Identical roguelike, survivors, or speedrun seed for all players with a weekly leaderboard reset.
- [ ] **Ranked 1v1 / 2v2 Draft Arena:** Pre-round perk pick/ban phase with visible best-of-3 round tracking.
- [ ] **Vectormon PvP Bridge:** Import your saved Vectormon party for turn-based link battles (local hot-seat first, WebSocket relay second).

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

### [ ] 2.4 Arena Forge / Custom Campaign Maker
**Impact:** High · **Effort:** Medium–High
- [ ] Lightweight drag-and-drop visual editor built on top of the existing JSON/`LDtk` stage loader.
- [ ] Let players place platforms, lighting anchors, braziers, hazards, spawn points, pick a boss + music track + biome, preview live, and export/import via a compact share code or JSON file.

### [x] 2.5 Auto-Battler / Squad Clash ("Vector Chess")
**Impact:** Medium–High · **Effort:** Medium–High
- [x] Compact 3v3 / 5v5 draft battler using the full 324-boss roster (`src/game/vectorChessLogic.ts`, `src/components/VectorChessShell.tsx`, `src/game/vectorChessLogic.test.ts`).
- [x] Added 6 synergy traits (*Anime*, *YouTube Creators*, *Dark Souls*, *Retro Consoles*, *South Park*, *Gaming Legends*) with 2/4-tier bonuses, 3-of-a-kind `★1 → ★2 → ★3` auto-merging, bench + 5-card shop + reroll/lock economy, headless Canvas auto-battle simulation, boss theme audio, and persisted `strikevector_vector_chess_v1` records.

### [ ] 2.6 Smash-Style Platform Fighter / Stock Brawl (1–4P)
**Impact:** Medium · **Effort:** High
- [ ] Percent-based knockback stock mode supporting local couch multiplayer (keyboard + multiple gamepads) and online relay rooms.
- [ ] Reuse existing fighters, stages, platforms, and hit VFX with ring-out blast zones.

### [ ] 2.7 Survivors × Tower Defense Hybrid ("Core Siege")
**Impact:** Medium · **Effort:** Medium–High
- [ ] Defend a central glowing Vector Core against escalating universe raids.
- [ ] Blend direct hero combat with deployable turrets/summons powered by scrap/XP drops.

---

## 3. Overall Project & Scaling Suggestions (Ranked by Importance)

### [ ] 3.1 Lazy Code-Splitting & Fast Boot Scaling (500–1,000+ Boss Readiness)
**Impact:** Very High · **Effort:** Medium
- [ ] Lazy-load heavy mode bundles (`vectormon`, `themedUniversesBatchA/B`, `musicTracks`) on mode selection rather than at initial page boot.
- [ ] Track main bundle size and per-mode chunk sizes in CI/build scripts so growing the roster doesn't slow startup.

### [ ] 3.2 Data-Driven Boss / Universe Pack Architecture
**Impact:** Very High · **Effort:** Medium
- [ ] Refactor universe/creator additions into self-contained plugin packs (`metadata + catchphrases + sprite/rig spec + MIDI theme + Vectormon species`).
- [ ] Add an automated pack validator test so adding a new YouTuber or fandom only touches one folder and verifies uniqueness, IDs, music links, and sprite safety automatically.

### [ ] 3.3 Dynamic Audio Stems & Voice-Blip Signatures
**Impact:** High · **Effort:** Low–Medium
- [ ] Layer existing synth tracks into dynamic stems (exploration/calm → combat drums → low-HP tension pulse → victory fanfare).
- [ ] Add smooth crossfades between tracks/menus and archetype-matched dialogue voice-blip pitch signatures (Vectormon, Boss Vault, Story intros).

### [ ] 3.4 Cloud Save Sync & Shareable PNG Summary Cards
**Impact:** High · **Effort:** Medium
- [ ] Add optional Firebase cloud sync for Vectormon saves, Boss Vault unlocks, cross-mode trophies, and settings (keeping `localStorage` seamless offline fallback).
- [ ] Add one-click exportable PNG **Trainer Cards / Run Summary Cards** sized for Discord/X sharing.

### [ ] 3.5 Tier 3/4 Flagship Baked Atlases (Selective Blender Pipeline)
**Impact:** Medium–High · **Effort:** Medium–High
- [ ] Roll out baked normal + emissive spritesheets via `tools/render_spritesheet_passes.py` and `SyncedAnimatedSprite.ts` for the top ~10–15 showcase characters (*Ironmouse*, *Shoe0nHead*, *Artorias*, *Bowser*, *Cyberdemon*, *Sukuna*, *Trogdor*, *Adam Smasher*).
- [ ] Keep the rest of the 324-boss roster on Tier 1/2 procedural 2.5D/pixel rigs so web/itch/Electron bundles stay lean.

### [ ] 3.6 PWA / Offline Installability & Mobile + Controller Profiles
**Impact:** Medium–High · **Effort:** Medium
- [ ] Add full PWA manifest + service worker caching for offline play (especially Vectormon, Boss Vault, and Mega & Sonic).
- [ ] Support saved per-controller button remap profiles and crisp adaptive touch controls for phones/tablets.

### [ ] 3.7 Environmental Weather & Wet/Reflective Floor Shaders
**Impact:** Medium · **Effort:** Medium
- [ ] Add GI-lit rain, ash, snow, and embers reacting to dynamic radiance lightmaps (while keeping South Park strictly flat paper snow).
- [ ] Add optional wet-floor specular reflections on eligible high-quality stages (gated by `Graphics Quality: High/Ultra` and `Reduced Flashing`).

### [ ] 3.8 Selective 3D Set-Piece Bosses (Optional Finale Showcase)
**Impact:** Low–Medium (High Wow Factor) · **Effort:** High
- [ ] Reserve WebGL/Three.js or `pixijs/3d` `.glb` bosses exclusively for 2–3 colossal finale encounters (*Master Hand*, *Chaos Zero*, *Soul of Cinder*).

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
- **Suggested next pick:** **3.3 Dynamic Audio Stems & Voice-Blip Signatures**, **1.5 Dark Souls Mode** bonfire/poise-break loop, or **3.1 Lazy Code-Splitting**.

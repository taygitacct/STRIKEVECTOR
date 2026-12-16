# Changelog

All notable changes implemented today (**2026-12-16**) are documented in this file.

## [2026-12-16]

### Added
- **Player Transformation Cinematics**:
  - Extended player transformation freeze-frame pause (`2.1s`, shortened to `0.65s` with Reduced Flashing) across all 10 Super Saiyan-style transformation tiers.
  - Added a wide-stance, arms-flexed `powerup` animation pose, descending sky beam of light, camera focus/shake, temporary invulnerability (`duration + 0.35s`), and `+45` energy restoration on transformation.
- **Creator & Stage Boss Entrance Cinematics + Temporary Spawn Shield**:
  - Added a `2.05s` boss spawn freeze-frame (`0.65s` with Reduced Flashing) with sky beam highlight and camera shake for YouTube/Kick/Twitch Creator Bosses and major bosses.
  - Added a `4.0s` protective spawn shield on major bosses (`1.6s` on South Park Celebrity Mini-Bosses) complete with a live HUD shield bar, pulsing barrier ring, and deflection sparks/SFX so players can appreciate boss designs before bursting them down.
- **Daily Challenges Window, History Archive & Gacha Point Bank**:
  - Created `src/game/dailyChallenges.ts` and `src/components/DailyChallengesModal.tsx` with 4 seeded daily missions spanning kills, boss kills, combo chains, high scores, Survival waves, Story/Roguelike stages, Dark Souls floors, and South Park stages.
  - Added automatic 60-day calendar rollover into a persistent **History Archive** where completed, unclaimed missions from past days remain collectible.
  - Built a 3-reel casino/gacha multiplier strip (`1x` Daily Payout, `1.5x` Double Pair, `2x` Mega Match, `3x` Triple `777` Jackpot) plus a **Full-House Daily Jackpot Spin** (`350` base points × up to `3x`) feeding an animated **Daily Point Bank** saved for the upcoming Unlock Shop.
- **Ironmouse-Inspired Music Mode**:
  - Added a persisted `MusicPreference` (`arcade` vs `ironmouse`) toggle in the menu.
  - Implemented `playIronmouseBeat` in `src/game/audio.ts`: a `136 BPM` D harmonic minor gothic opera / idol-synth pop sequence featuring baroque harpsichord 16th-note arpeggios, driving synth bass, vibrato coloratura soprano vocal lead, and idol-rock percussion.
- **South Park Game Mode**:
  - Added `south_park` mode with custom construction-paper character rendering (`drawSouthParkCharacter` in `src/game/rig.ts`) supporting hats, hair styles, glasses, facial hair, braces, wheelchairs, crutches, hinged Canadian heads, and unique props.
  - Added 4 playable boys (**Stan Marsh**, **Kyle Broflovski**, **Eric Cartman**, **Kenny McCormick**) with unique stats, quotes, and South Park-specific melee & ranged arsenals replacing the standard menu weapon selector when South Park Mode is active:
    - *Stan*: **Sword of a Thousand Truths** & **Jimbo’s "Coming Right For Us!" Boomstick**
    - *Kyle*: **High Jew Elf King’s Staff** & **"Kick the Baby!" Ike Cannon**
    - *Cartman*: **Authoritah! Police Nightstick** & **Cheesy Poofs Mega-Blaster**
    - *Kenny*: **Mysterion’s Nocturnal Sai** & **Anime Ninja Shuriken Barrage**
  - Added **10 themed South Park stages** (with falling snow/blizzard effects on outdoor winter stages such as *South Park Bus Stop*, *Stark’s Pond*, *Tegridy Farms*, and *Imaginationland Gate*), plus a `130 BPM` banjo & slap-bass soundtrack (`playSouthParkBeat`) and slapstick combat SFX (`playSouthParkHit`).
  - Added **71 regular South Park enemies** across students, faculty, parents, townsfolk, villains, and cameos; **25 Celebrity Mini-Bosses** (Dead Celebrities Purgatory Plane & *200*/*201* lawsuit crew); and **42 Bosses** spanning iconic townsfolk/authority (*PC Principal*, *Bat Dad*, *President Garrison*, *Sheila Broflovski*, *Mayor McDaniels*, *Officer Barbrady*, *Sgt. Yates*, *Dr. Mephesto*, *Professor Chaos*, *Darth Chef*, *Santa Claus*, *Jesus Christ*), monsters (*Mecha-Streisand*, *ManBearPig*, *Cthulhu*, *Satan*, *Crab Emperor*), and celebrity parodies (*Tom Cruise*, *Kanye West*, *Mickey Mouse*, *Mel Gibson*, *Jeff Bezos*, *Russell Crowe*, *Rob Reiner*, *Caitlyn Jenner*, *David Blaine*, *Snooki*, *Mark Zuckerberg*, *Jennifer Lopez / Mitch Conner*, *Paris Hilton*, *Bono*, *Saddam Hussein*, *Michael Jackson*, *Barack Obama*, *Bill Clinton*, *Slash*, *Honey Boo Boo & Mama June*, *George Clooney*, *Michael Buffer*, *Prince Harry & Meghan*, *Cesar Millan*, *Ozzy Osbourne*).
  - Excluded MMTM visuals, DBZ transformations, Dark Souls mechanics, and Roguelike overlays from South Park Mode.
- **Boss Vault: Playable Boss Avatars & Zero-Spoiler Boss Statistics (`src/game/bossCatalog.ts`, `src/components/BossAvatarModal.tsx`, `src/components/BossStatsModal.tsx`)**:
  - Added a unified **57-boss compendium** (`12` Creator Bosses, `3` Dark Souls Abyssal Guardians, `42` South Park Bosses) persisted in `localStorage` (`strikevector_boss_compendium_v1`).
  - Added hidden-until-first-boss-kill **Boss Avatar** and **Boss Kill Stats** buttons on the **Main Menu**, **Dark Souls**, and **South Park** player select screens (unlocked automatically once at least 1 boss in any mode is defeated).
  - **Boss Avatar Selector**: Allows equipping any unlocked boss model across all game modes as the player's combat avatar (updating live title-menu preview, in-game rig rendering, and HUD identity badge) or reverting to the default mode fighter.
  - **Boss Kill Stats Window**: Tracks unique bosses defeated and total kills per mode (*Story & Co-Op Story*, *Survival & Co-Op Survival*, *Roguelike & Co-Op Roguelike*, *Dark Souls Gauntlet*, *South Park Mode*) out of each mode's maximum, while strictly masking undefeated bosses as `??? · Undiscovered Boss`.

### Changed
- **Randomized Boss Spawns & Survival Crossovers**: Replaced sequential modulo boss picking with Fisher-Yates shuffled boss decks (`drawNextCreatorBoss`, `drawNextSouthParkBoss`, `drawNextSouthParkMiniBoss`) so bosses spawn in randomized order without immediate back-to-back repeats across Story, Survival, Roguelike, and South Park Mode. Added a ~38% chance per boss wave for Survival and Co-Op Survival to spawn randomized South Park crossover bosses alongside Creator Bosses.
- **South Park HUD Character Identity**: Updated `PlayerVitalCard` (top-left HUD) and the South Park character/controller selector to display the active boy's full name (*Stan Marsh*, *Kyle Broflovski*, *Eric Cartman*, *Kenny McCormick*) and accent color instead of *Neon Blue*.
- **City Surge Rename & Callouts**: Renamed *Vector Surge* to **City Surge** throughout South Park Mode (HUD gauge, `ORDER READY` badge, controls hints, **City Wok Jackpot** / **City Surge Fever** banners, and randomized Tuong Lu Kim / City Wok shoutouts on activation).
- **South Park Particle & Weapon Color Cleanup**: Replaced neon impact sparks, concentric neon rings, rainbow ambient orbs, rainbow stage-clear confetti, and stickman ragdoll corpses in South Park Mode with clean white snowflake particles, white snow flurries, and flat matte construction-paper weapon/projectile colors.

### Fixed
- **Diagonal Attack Line Rendering Glitch**: Fixed a PixiJS v8 `Graphics` path-chaining bug where standalone `.arc()` calls after `ellipse()` (triggered when mouths opened during windups/attacks) inherited a fallback `moveTo(0, 0)` from `_initNextPathLocation()` and drew diagonal wedges across the viewport; prepended `.beginPath()` before standalone `.arc()` calls in `src/game/rig.ts` and `src/game/engine.ts`, and suppressed neon laser windup sightlines in South Park Mode.


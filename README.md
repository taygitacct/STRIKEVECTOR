# STRIKEVECTOR — GPU Stick Fighter

A high-FPS WebGL2 procedural vector stick-fighter built with React, TypeScript, PixiJS v8, and Web Audio synthesis. Features procedural inverse-kinematics (IK) combat, hitstop & camera shake juice, weapon arsenals, 10-tier DBZ-style player transformations, creator boss cinematics, a Daily Challenges Gacha vault, an Ironmouse-inspired gothic opera soundtrack mode, and a complete **South Park Mode**.

---

## Key Features

### Game Modes & Dynamic Themed Main Menu
- **Non-Standard & Themed Modes Dropdown**: All non-standard experiences are neatly grouped in a Main Menu dropdown alongside core modes (*Survival*, *Story*, *Roguelike*, *Local Co-Op*, *Local PvP*, *Online*, *MMTM Visuals*). Selecting any non-standard mode dynamically restyles the Main Menu palette, title typography, surge labels, hero cards, and soundtrack preview around that universe.
- **Main Menu Music Jukebox (240 Tracks / 27 Soundtracks)**: Click the top-bar **Music** button to browse, search, and play any track across Arcade MP3s, 16-Bit Rock, Gothic Opera, Dark Souls, Vectormon (`102` tracks), South Park, Vampire Survivors, Mega & Sonic, and all `19` Themed Universes & Fandoms—or click **Now Playing / Skip** to cycle through all `240` tracks straight from the main menu.
- **Boss Gallery Museum & Live Training Lab**: Click **Gallery** on the main menu to inspect all **324 bosses** as framed museum exhibits with **6 commissioned oil-painting portraits** (*Ironmouse*, *Vaelor*, *Trogdor*, *Adam Smasher*, *Ryomen Sukuna*, *Cyberdemon*) plus deterministic archival illustration plates for every remaining boss, each equipped with a **Theme Play** button, an **`!`** catchphrase button, a direct **Rhythm Duel** launcher, a **Test in Lab** button, and an enlarged **Accession Detail View**. Toggle **Training Lab** in the header to test moves (`Z / X / C / Space`) against any boss dummy with **Freeze Frame / Step +1f** hitbox inspection and rolling 3s Live DPS / Peak DPS / Combo telemetry.
- **Rhythm Boss Duel (`RhythmBossShell`)**: Launch from the main menu header or any Boss Vault plaque for a full-viewport, beat-synced 4-lane Canvas rhythm game turning any boss track's BPM and note arrays into `Easy` / `Normal` / `Hyper` charts (`D F J K` / arrows / touch pads), with beat-reactive equalizer wings, `PERFECT / GREAT / GOOD / MISS` timing windows, combo multipliers, Guard HP, `S+`–`C` rank grades, 16 featured bosses (incl. **Shoe0nHead**), and saved high scores (`strikevector_rhythm_scores_v1`).
- **Vector Chess (`VectorChessShell` — 3v3 / 5v5 Auto-Battler)**: Launch from the main menu header to draft squads from all **324 bosses** across **6 universe synergy traits** (*Anime*, *YouTube Creators*, *Dark Souls*, *Retro Consoles*, *South Park*, *Gaming Legends*). Features 3-of-a-kind `★1 → ★2 → ★3` auto-merging, bench + 5-card shop with reroll/lock/streak/interest economy, `PAIR` / `MERGE` badges, live tactical Canvas auto-battles with synergy link arcs, special bursts, boss themes, `1×`/`2×` speed, Endless Mode after Round 10, a top-bar **How to Play** guide modal, and saved records (`strikevector_vector_chess_v1`).
- **Be the Boss (`BossPlayShell`)**: Launch from the main menu header or any unlocked **Boss Gallery Museum** plaque (`Play as Boss`) to fight escalating waves of stickfighter heroes (*Striker*, *Knight*, *Archer*, *Assassin*, *Champion*) using any defeated Vault boss (or the starter *Vector Overlord* prototype) with all 8 signature `specialStyle` attack patterns, **Phase II Enrage** (`E`), Essence orb pickups, boss theme music, and saved records (`strikevector_boss_play_v1`).
- **Cross-Mode Profile, Unlocks & Trophies (`TrophiesPanel`)**: Unified **Trophies & Unlocks** tab inside the **Leaderboard** modal tracking Mastery Level/XP, Rank Title, 14 rarity-coded trophies, and 6 active cross-mode perks (including the **Vectormon Shiny Charm — 3× wild shiny odds**) pulled directly from real local saves across modes.
- **Survival, Story & Roguelike (with Phase II, Destructible Props, Synergies & Mutators)**: Core modes (and Co-Op variants) now feature **Dynamic Boss Phase II transitions** (`<=50%` HP with shockwaves, enraged speed/damage, and crimson glow), **3 destructible stage crates/pillars** dropping pickups with persistent capped floor decals (strictly matte in South Park), **6 Perk Draft Synergy Evolutions** (`SYNERGY READY` card highlights), and **5 Ascension Mutators** (*Double Bosses*, *Glass Cannon*, *Turbo*, *No Heal*, *Mirror Match*) with stacked score bonuses right above Play.
- **Dark Souls Gauntlet (10 Chapters / 30 Floors)**: Expanded 30-floor Abyss climb split into **10 distinct Abyssal Chapters** (*Undead Crypt*, *Cathedral of the Deep*, *Anor Londo Spires*, *Oolacile Chasm*, *Farron Keep*, *Irithyll Boreal Valley*, *Painted World of Ariandel*, *Archdragon Peak*, *Ringed City Ruins*, *Kiln of the First Flame*)—featuring chapter minions, mini-bosses (`Floors 2, 5, ..., 29`), and 10 iconic Abyssal Bosses (*Vaelor*, *Arch-Deacon Royce*, *Ornstein & Smough*, *Artorias*, *Abyss Watchers*, *Pontiff Sulyvahn*, *Blackflame Sister Friede*, *Nameless King*, *Slave Knight Gael*, *Malakor, Soul of Cinder*), backed by stamina, Estus, shield blocking, parries, and a 3-track symphonic soundtrack.
- **South Park Mode**: Complete standalone construction-paper mode with no MMTM, DBZ, Souls, or Roguelike overlays—just pure Season 1–current South Park combat, snowstorms, banjo/march grooves, and **City Surge**.
- **Vampire Survivors Mode (1:1 Top-Down Endless Auto-Battler)**: Selectable from the Main Menu dropdown (`Vampire Survivors Mode`), fully swapping the interface to a dedicated gothic Vampire Survivors menu & 2D top-down horde survival loop with a **Return to Stickfighter** Go Back button.
  - **All-Mode Playable Roster**: Unlock and play as Core Stickfighters, all 4 South Park Boys, every hero across all 19 Themed Universes, and any unlocked Boss Avatars from your Compendium (`bossCatalog`).
  - **Unified Enemy & 324-Boss Rush**: Combines regular minions, mini-bosses (dropping 1/3/5-item Treasure Chests), and all **324 bosses** from every mode into continuous endless swarms culminating in *Death, The Red Reaper*. Defeating major bosses also unlocks their Boss Avatars in Stickfighter.
  - **Bouncing Slimes, Perimeter Spawns, Wide Magnetic Pickups & 4 Unique Relics per Arena**: Enemies initially spawn along the furthest on-screen screen edges (`computeFurthestOnScreenSpawn`) and render as expressive bouncing Slimes with squash-and-stretch hops, horns, and boss crowns; trees, pines, rocks, fences, study desks, kiosks, and pillars have solid sliding collision; XP gems and pickups pull magnetically across an enlarged `215`px base pickup range with magnetic energy tethers; and each of the 5 arenas hides **4 unique Stage Relics** (*Ancient Forest Crown*, *Sandevistan Core*, *Sunbro's Estus Flask*, *Chaos Emerald Heart*, etc.) granting major permanent run boosts.
  - **Escape Menu Tactical Area Map & Scaled DBZ Transformations**: Pressing `Escape` opens a live radar showing your current position, obstacles, tiered XP diamonds, Health `+` pickups, Power-Ups/Chests, Bosses, and rim-pinned compass trackers for uncollected Stage Relics—while survivors ascend through **10 VS-scaled DBZ-style transformations** matching the horde scale.
  - **12 Evolvable Auto-Weapons + 13 Passives & Meta PowerUps Shop**: Automatic attacks up to `6` weapons + `6` passives with full chest evolutions (*Bloody Tear*, *Holy Vector Wand*, *Thousand Edge*, *Death Spiral*, *Heaven Sword*, *Unholy Vespers*, *Hellfire Meteor*, *Soul Eater*, *Thunder Loop*, *NO FUTURE*, *MaxTac Overdrive*, *Crimson Shroud*), destructible braziers, magnetic XP gems, 5 arenas (*Mad Forest*, *Inlaid Gothic Library*, *Night City Megablock 2077*, *Kiln of the Abyss*, *All-Universe Boss Pantheon*), permanent Gold PowerUps + Refund, and a 5-track 16-bit gothic OST.
- **Mega & Sonic Boss Rush (Side-Scroller) (`mega_sonic`)**: Selectable from the Main Menu dropdown while preserving STRIKEVECTOR's signature menu styling. Strips out weapon dropdowns in favor of **Basic Player Select**: **Mega Striker** (upgrading Arm X-Buster Cannon Lv.1–8 with charge shots) or **Sonic Dasher** (bounce-stomp Power Spin-Shoes Lv.1–8, Spin-Dash & air Homing Attack).
  - **324 Boss-Themed Stages, Weapon-Steal & Master Weapon Wheel**: Races through **324 side-scrolling acts** (one uniquely paletted stage per custom boss from `BOSS_CATALOG`) populated with bouncing **Slimes** from Vampire Survivors, springs, speed boost strips, **Grind Rails**, respawning **Crumbling Bridges**, rings, traversal OSTs, and `playBossEntrance()` + `BOSS OST · ...` boss theme music. Defeating bosses awards their derived master weapon (`BLADE` / `PULSE` / `TOSS` / `BUSTER`) with `GET EQUIPPED` callouts, `Q`/`E` cycling, and an interactive **Master Weapon Wheel** (`R` / click HUD badge).
  - **Cinematic Centered Boss Arena & Auto-Collected Boss Drops**: Reaching the boss gate briefly pauses combat (`1.75s` letterbox intro), smoothly centers the camera on the arena with dual shutters closing on **both far-left and far-right edges** so the boss spawn is visibly framed, and automatically vacuums all dropped multi-item upgrades and heals into the player before opening Stage Clear.
  - **Ring Shield Meter, Hold-Jump Flight & DBZ Ascension**: Collecting rings charges a **Sonic Ring Shield** (`10` arms / `30` max) granting up to `+18%` speed, a golden halo, and full hit absorption (`-15` rings + i-frames); hold Jump in mid-air to hover/fly using a rechargeable flight fuel gauge; and kills + stage clears unlock all **10 DBZ-style Ascension forms**.
  - **Speedrunner Splits, PB Ghost Replay Racing & Persistence**: Tracks live run timer (`MM:SS.cc`), per-stage split vs par (`S+`/`S`/`A`/`B` ranks, no-hit & speed bonuses), translucent **PB Ghost Replay** silhouettes (`strikevector_ms_ghosts_v1`) with live delta readouts, kills, coins/rings collected, **Highest Level Reached**, and PBs persisted in `localStorage`.
  - **Polished Local-First Leaderboards & Trophies**: Leaderboards default to **Local** unless an online database is explicitly configured (`SQL_HOST` + `SQL_DB_NAME` on the server or `VITE_ENABLE_GLOBAL_LEADERBOARD=true` for Firestore). Redesigned **Local Device Records** cards organize stats cleanly across *Core Modes*, *Dark Souls*, *South Park*, **Mega & Sonic** (per difficulty), **Vampire Survivors**, **Vectormon**, and **Rhythm Duel**, alongside the unified **Trophies & Unlocks** tab.
- **Vectormon (Handheld Color RPG) (`vectormon`)**: Full-color classic Pokémon Red & Blue–style turn-based RPG inside a virtual handheld console (**Wide / Game Gear** and **Classic / Game Boy Color** shells with 4 finishes: Carbon, Berry, Teal, Amber), directly launchable via the Main Menu dropdown or `?mode=vectormon&autostart=1` while keeping STRIKEVECTOR menu styling.
  - **Classic Intro & Starting Loop**: Wake in your bedroom, withdraw a free **Potion** from your bedroom PC, head downstairs to **Mom**, and walk out toward Route 1 (where **Prof. Mon** intercepts you if you leave unprotected!). Inside **Prof. Mon's Lab**, choose 1 of 3 starters in a classic **BLAZE / VOLT / FROST** triangle (**Bowser**, **Metal Sonic**, **Hollow Knight**), receive the VectorDex, 8 Vector Balls, 2 Ultra V-Balls, Potions & a Revive, and fight **Rival Kai** with overhead `!` alerts.
  - **42 Connected Maps, 10 Distinct Towns & 324-Boss VectorDex**: Explore `3` starting interiors, `10` uniquely handcrafted towns (*New Vector Town* through *Apex Sanctum* with bridges, oasis, frozen lakes, moat, shrine, and lava rivers), `9` wild boss routes featuring one-way hoppable cliff ledges & ground item balls, `10` **Vectormon-Centers** (healing pad pulse animation, badge-tiered Vector Mart with `×1..×9` quantity selector, and full **Vector PC** Withdraw/Deposit Box Storage), and `10` **Gyms** with `GYM GUIDE` NPCs led by iconic STRIKEVECTOR bosses (*Eggman*, *Jinx*, *Artorias*, *Cyberdemon*, *Thor*, *Hades*, *Kaido*, *Muzan*, *Sukuna*, and Champion *Aizen*) culminating in the **Hall of Fame**.
  - **Interactive World Map & Waypoint System (`M` / `MAP`)**: Pixel-art island continent map displaying all 10 towns and 9 wild routes with a blinking player pin, pulsing golden waypoint marker, shortest-path BFS route highlight, `SET WAYPOINT` / `CLEAR WP` / `FLY HERE` popup, overworld compass HUD strip, hovering golden exit chevron leading through doors & routes, and arrival chimes.
  - **Authentic Red/Blue Battle, Living Overworld, Upgraded Pixel Art & Extras**: Classic 7-item Start Menu (`DEX`, `TEAM`, `BAG`, `CARD`, `MAP`, `SAVE`, `OPT`), upgraded high-detail world tiles/buildings/lighting (`vectormonWorldArt.ts`) plus **27 bespoke namesake sprites** (including **Shoe0nHead**), quantized **2-frame idle animation**, toggleable Collector **Battle Portrait Cards**, type-colored move VFX/camera shake/faint drop, **follow-along lead companion**, tall-grass rustles, rare grass sparkles, real-time dusk/night tint, cross-mode **Shiny Charm** (`3%` → `9%` odds), **102-track Pokémon Red/Blue & anime-inspired OST**, and an **Extras** header menu featuring **Battle Tower** (`F1+` with shiny boss every 5th floor), **Nuzlocke Rules**, deterministic **Randomizer Seed**, and **`SVTM1:` Team Export Code** copy.
- **19 Themed Universe Modes** (plus *Dark Souls Gauntlet*, *South Park Mode*, *Vampire Survivors Mode*, *Mega & Sonic Boss Rush*, and *Vectormon* — **24 Non-Standard Modes** plus the **Rhythm Boss Duel** arcade launcher):
  - **Signature Universe Mechanics (All 19/19 Worlds — `universeMechanics.ts`)**: Data-driven gameplay rules and HUD badges for every themed universe — including **Matrix** (*Bullet Time*), **JoJo** (*Stand Barrage*), **Hollow Knight** (*Soul Focus*), **Doom** (*Glory Kill*), **Cyberpunk** (*Quickhack EMP*), **Dragon Ball** (*Zenkai Burst*), **One Piece** (*Conqueror's Haki*), **Sega Genesis** (*Spin Dash*), **Homestar Runner** (*Burninate!*), **PlayStation** (*Spartan Rage*), **Nintendo** (*Star Power*), **Xbox** (*Overshield*), **Jujutsu Kaisen** (*Black Flash*), **Demon Slayer** (*Total Concentration*), **Chainsaw Man** (*Blood Rev*), **Hazbin Hotel** (*Overlord Encore*), **Hades** (*Athena Deflect*), **Bleach** (*Flash Step*), and **Arcane** (*Hextech Surge*).
  - Includes the 10 fandom universe expansions: **Jujutsu Kaisen**, **Demon Slayer**, **Chainsaw Man**, **Hazbin Hotel**, **Hades**, **Hollow Knight**, **JoJo's Bizarre Adventure**, **Bleach**, **Arcane**, and **DOOM** (each with bespoke stages, heroes, minions, mini-bosses, 12 bosses, catchphrases, and 4 original 8-bar soundtrack tracks), alongside the 9 core themed modes below.
  - **Cyberpunk 2077 & Edgerunners Mode**: Night City & Arasaka arenas with *6* playable legends (*V (Male)*, *V (Female)*, *David Martinez*, *Lucy*, *Roman Carax*, *Talia Young*), Edgerunner minions & MaxTac mini-bosses, and **20 collectible bosses** (*Johnny Silverhand*, *Jackie Welles*, *Misty*, *Viktor Vektor*, *Weak Kingsley*, *Rebecca*, *Maine*, *Dorio*, *Kiwi*, *Pilar*, *Falco*, *Faraday*, *Adam Smasher*, *Panam Palmer*, *Judy Alvarez*, *Rogue*, *Takemura*, *Songbird*, *Solomon Reed*, *Kurt Hansen*), always featuring *"I Really Want to Stay at Your House (Edgerunners 16-Bit)"* on the menu and as the opening gameplay track before randomizing across 6 Cyberpunk tracks, paired with *Sandevistan Surge*.
  - **One Piece Grand Line Mode**: Play as Luffy's full **10-member Straw Hat crew** (*Monkey D. Luffy*, *Roronoa Zoro*, *Nami*, *Usopp*, *Sanji*, *Tony Tony Chopper*, *Nico Robin*, *Franky*, *Brook*, *Jinbe*) across Grand Line & Wano arenas against Marine/Pirate forces and **12 collectible bosses** (*Buggy*, *Arlong*, *Crocodile*, *God Enel*, *Rob Lucci*, *Akainu*, *Doflamingo*, *Katakuri*, *Mihawk*, *Big Mom*, *Kaido*, *Blackbeard*) with *Gear 5 Surge*.
  - **Sega Genesis Classics Mode**: *8* Genesis legends (*Sonic the Hedgehog*, *Tails*, *Knuckles*, *Axel Stone*, *Joe Musashi*, *Vectorman*, *Gunstar Red*, *Sparkster*), Badnik/Syndicate/Neo Zeed enemies, and **8 iconic bosses** (*Dr. Eggman*, *Metal Sonic*, *Mr. X*, *Death Adder*, *Neff*, *Shadow Master*, *Seven Force*, *Chaos Zero*) with *Blast Processing Surge*.
  - **Homestar Runner Mode**: *6* Free Country USA stages (*The Field*, *Strong Badia*, *Basement*, *Bubs' Stand*, *KOT Castle*, *Peasantry*), *6* heroes (*Homestar Runner*, *Strong Bad*, *The Cheat*, *Strong Mad*, *Coach Z*, *Homsar*), Teen Girl Squad & Cheat Commando foes, *5* mini-bosses (*Stinkoman*, *Senor Cardgage*, *Thnikkaman*, *Poopsmith*, *Marzipan*), and *8* bosses topped by **Trogdor the Burninator** with *Burninate Surge*.
  - **Dragon Ball Universe (`DB / DBZ / DBS / DBGT / Heroes`)**: Our longest saga gauntlet! *12* arenas (*23rd Budokai*, *Namek*, *Cell Games*, *Time Chamber*, *Kai World*, *Tournament of Power*, *Arctic Glacier*, *Planet M-2*, *Prison Planet*), *8* heroes (*UI Goku*, *UE Vegeta*, *Beast Gohan*, *Orange Piccolo*, *Future Trunks*, *DBS Broly*, *Gogeta*, *Golden/Black Frieza*), *8* saga minions, *8* mini-bosses (*Mercenary Tao*, *Raditz*, *Nappa*, *Ginyu*, *Dabura*, etc.), and **22 bosses** (*Demon King Piccolo*, *Frieza*, *Super Perfect Cell*, *Kid Buu*, *Beerus*, *Hit*, *Goku Black Rosé*, *Jiren*, *Broly*, *Moro*, *Super Baby Vegeta 2*, *Omega Shenron*, *Cumber*, *Hearts*, *Fused Zamasu*, and more) with *Kamehameha Surge*.
  - **The Matrix Movies Mode**: *6* Construct & Machine City stages featuring falling green digital rain, *5* heroes (*Neo*, *Trinity*, *Morpheus*, *Niobe*, *Seraph*), *4* enemies, *3* mini-bosses, and *6* bosses (*Agent Smith*, *The Twins*, *The Merovingian*, *Smith Megaswarm*, *Deus Ex Machina Sentinel*) with *Bullet-Time Surge*.
  - **Sony PlayStation Classics (Platform-Exclusive Roster)**: *6* stages from *Mount Olympus* to *Yharnam*, *7* PlayStation icons (*Kratos*, *Astro Bot*, *Ratchet*, *Jak & Daxter*, *Sly Cooper*, *Bloodborne Hunter*, *Cole MacGrath*), and *8* platform-exclusive bosses (*Zeus*, *Thor*, *Dr. Nefarious*, *Clockwerk*, *Father Gascoigne*, *Sweet Tooth*, *Nebulax*, *Baron Praxis*).
  - **Nintendo Classics (Platform-Exclusive Roster)**: *6* stages from *Mushroom Kingdom* to *Final Destination*, *7* Nintendo icons (*Mario*, *Link*, *Samus Aran*, *Kirby*, *Pikachu*, *Donkey Kong*, *Captain Falcon*), and *7* platform-exclusive bosses (*Bowser*, *Ganondorf*, *Ridley*, *King Dedede*, *King K. Rool*, *Mewtwo*, *Master Hand*).
  - **Xbox Classics (Platform-Exclusive Roster)**: *6* stages from *Installation 04* to *Bowerstone*, *6* Xbox legends (*Master Chief*, *The Arbiter*, *Marcus Fenix*, *Hero of Bowerstone*, *Jago*, *Blinx*), and *8* platform-exclusive bosses (*Tartarus*, *General RAAM*, *Atriox*, *Jack of Blades*, *Fulgore*, *Prophet of Regret*, *Gargos*, *The Gravemind*).
- **Local PvP & Co-Op**: Multi-slot keyboard + Xbox/PlayStation/XInput controller fighting with round-based scoring.

---

### South Park Mode
- **4 Playable Boys** (each with unique stats, quotes, ko-lines, and custom construction-paper rigs):
  - **Stan Marsh**: Balanced 4th Grader — *Sword of a Thousand Truths* & *Jimbo’s "Coming Right For Us!" Boomstick*
  - **Kyle Broflovski**: Quick & fiery striker — *High Jew Elf King’s Staff* & *"Kick the Baby!" Ike Cannon*
  - **Eric Cartman**: Big-boned tank — *Authoritah! Police Nightstick* & *Cheesy Poofs Mega-Blaster*
  - **Kenny McCormick**: Orange-parka daredevil — *Mysterion’s Nocturnal Sai* & *Anime Ninja Shuriken Barrage*
- **Dedicated South Park Weapon Loadout Menu**: Replaces the standard melee/ranged selector with episode-inspired melee and ranged weapons (mix-and-match or auto-equip signature sets).
- **142+ Character Roster Across Seasons 1–Current** (`71` regular enemies, `25` Celebrity Mini-Bosses, `42` Townsfolk/Monster/Celebrity Bosses, plus the `4` boys).
- **13 Themed Stages (incl. Canadian DLC / Imaginationland Mini-Arc with Snow & Blizzard Effects)**: *South Park Bus Stop (Snow)*, *South Park Elementary*, *Stark’s Pond (Blizzard)*, *Dead Celebrities Purgatory Plane*, *City Wok & City Wall*, *200 Celebrity Lawsuit Compound*, *Tegridy Farms (Winter)*, *Imaginationland Gate (Snow)*, *Casa Bonita Cliff*, *Hall of Super Best Friends*, plus the bonus **Canadian DLC / Imaginationland** trio (*Canadian Border Gate*, *Scott’s Igloo Fortress*, *Imaginationland Citadel*).
- **Clean Construction-Paper Visuals, Cutout Physics & City Surge**:
  - White snowflake particles, matte scissors-cut background props (pines, benches, signs, maple flags), cardboard-flap hit wobble, comic speech-bubble interrupts on heavy/crit hits, and matte construction-paper weapon/projectile colors (no neon glow lines or laser sights).
  - Top-left HUD displays the active boy's full name (*Stan Marsh*, *Kyle Broflovski*, *Eric Cartman*, *Kenny McCormick*) and theme color.
  - **City Surge** replaces *Vector Surge* with **ORDER READY** indicators, **City Wok Jackpot** / **City Surge Fever** banners, and randomized Tuong Lu Kim / City Wok callouts on activation.
- **Original South Park Soundtrack Bank (7 Tracks)**: Opens with an F♯ minor 142 BPM Primus-inspired banjo & slap-bass town theme (*South Park Town Theme*, *Tegridy Hoe-Down 16-Bit*, *Coon & Friends 16-Bit March*, *Quiet Mountain Snow*, *Quiet Mountain Broadway*, *City Wok Kung-Fu Banjo Shred*, *Casa Bonita Cliff-Dive Fiesta*).

---

### Boss Vault, Transformations & Creator Cinematics
- **324-Boss Compendium & Playable Boss Avatars**: Defeating bosses across any of the **24 tracked mode categories** (*Story*, *Survival*, *Roguelike*, *Dark Souls*, *South Park*, *Homestar Runner*, *Dragon Ball*, *Matrix*, *PlayStation*, *Nintendo*, *Xbox*, *Cyberpunk 2077*, *One Piece*, *Sega Genesis*, plus all 10 new fandom universes) unlocks them in the hidden-until-first-kill **Boss Avatar** selector and **Boss Kill Stats** window (undefeated bosses stay masked as `???`).
- **10-Tier Super Saiyan Player Transformations**: Ascending forms from *Base Vector (I)* through *Super Vector I–III*, *Vector Mystic*, *Prism God*, *Ultra Instinct*, and *Omni Ascendant (X)* with escalating spiked hair, bio-electric lightning, orbiting orbs, and spectral halo wings—paced smoothly across full runs in the main game and scaled directly into Vampire Survivors mode.
- **53 YouTube / Kick / Twitch Creator Bosses (+ Universal Boss Theme Music)**: *Ironmouse*, *Zentreya*, *Shylily*, *Asmongold*, *Lord Kebun*, *Buddha*, *BurntPeanut*, *Mr. Checkbook*, *X-Elixir*, *Queso-Load*, *iShowSpark*, *Moist-Blade*, *Kai Cenat*, *Ninja Hyper*, *PewDiePie*, *Markiplier*, *Jacksepticeye*, *Valkyrae*, *Pokimane*, *Ludwig*, *LolTyler1*, *Shroud*, *TimTheTatman*, *Jerma985*, *Dr. Disrespect*, *HasanAbi*, *Mizkif*, *Sodapoppin*, *Lirik*, *Summit1G*, *NICKMERCS*, *Sykkuno*, *Disguised Toast*, *Emiru*, *Fuslie*, *Tarik*, *TenZ*, *Vinesauce Vinny*, *Northernlion*, *VideoGameDunkey*, *Mori Calliope*, *Gawr Gura*, *Dokibird*, *Filian*, *CDawgVA*, *CoryxKenshin*, *Maximilian Dood*, *Jynxzi*, *CohhCarnage*, *Moonmoon*, *Technoblade*, *Vsauce Michael*, and **Shoe0nHead** (featuring her *Sneaky Snitch* YouTube commentary clip theme) — plus signature per-boss theme songs and expanded Boss Avatar catchphrases for **all 324 bosses** across Creator, Dark Souls, South Park, and Themed Universe modes.
- **Boss Entrance & Spawn Shield**: `2.05s` sky-beam entrance cinematic (`0.65s` with Reduced Flashing) plus a temporary protective barrier (`4.0s` for major bosses, `1.6s` for mini-bosses).

---

### Daily Challenges & Gacha Point Bank
- **Daily Challenges Modal (`DailyChallengesModal`)**: 4 seeded daily missions across kills, boss takedowns, max combos, high scores, Survival waves, Story/Roguelike/Themed stages, Dark Souls floors, and South Park stages.
- **60-Day History Archive**: Previous days automatically roll into a persistent History tab so any completed but unclaimed challenges can still be collected later.
- **3-Reel Casino/Gacha Multiplier & Point Bank**: Claiming any completed challenge spins a 3-reel slot machine (`1x` payout, `1.5x` Double Pair, `2x` Mega Match, `3x` Triple `777` Jackpot). Completing all 4 daily challenges unlocks a **Full-House Daily Jackpot Spin** (`350` base pts × up to `3x`).

---

### Soundtrack Banks, Weapons Dropdowns & Track Switcher
- **16-Bit Symphonic & Operatic Driving Rock (9 Tracks)**: High-energy `arcade_rock` bank selectable directly from the core music toggle (*Valkyrie Overture 16-Bit*, *Cathedral Overdrive*, *Symphony of Neon Steel*, *Crimson Requiem Blitz*, *Aegis of the Fallen Star*, *Hyperion Choir Drive*, *Tempest Fugue 1994*, *Titanfall Aria*, *Final Vector Sonata*).
- **Gothic Opera (Ironmouse-Inspired — 8 Tracks)**: Expanded idol-opera & 16-bit gothic soundtrack (*Music Box of Fate* 116 BPM, *Cry For Me (WA WA WA)* 124 BPM, *Hell Again* 135 BPM, *Time to Feast* 148 BPM, *Devilicious · Anarchy* 115 BPM, *Battery* 138 BPM, plus 2 bonus cathedral/soprano themes) featuring celesta music-box & vibrato soprano synthesis.
- **Dragon Ball Universe (8 Tracks) & South Park (7 Tracks)**: *Dragon Ball* opens with **Cha-La Head-Cha-La (16-Bit Anime OP)** (`158 BPM`, E–D–C–G → D–G–A–Bm with synth-brass fanfare, dual-oscillator guitar lead, picked J-rock bass, and crash accents); *South Park* opens with **South Park Town Theme** (`142 BPM`, F♯ minor with 3-finger banjo roll, Primus-style slap bass, alt-rock guitar stabs, and cowbell pops). Both auto-randomize after two full 8-bar cycles during gameplay.
- **Themed Fast 8-Bit & 16-Bit OST Banks + Universal Boss Themes**: Every non-standard mode plays `4–8` original **8-bar (`128`-step)** tracks using **13 distinct hardware & genre synth profiles** (Sega Genesis YM2612 2-op FM slap bass/brass, SNES SPC700 warm flute/bell, NES 2A03 pulse/triangle, PS1 SPU strings/breakbeat, Xbox SoundStorm choir/taiko/guitar, Cyberpunk chorus synth + gated snare + sidechain ducking locked to *"I Really Want to Stay at Your House"* at 125 BPM D♯m/F♯maj on menu & opening run, Grand Line brass rock, TB-303 acid, banjo folk), plus automatic `BOSS OST · ...` theme overrides for **every boss** in the game.
- **Live Track Switcher**: Cycle tracks anytime from the **Next Track** button in the Main Menu top bar.
- **Expanded 18-Weapon Standard Arsenal (Tidy Dropdown UI) & MMTM Engine**: **10 Melee Styles** (*Katana Blade*, *Kinetic Bo Staff*, *Storm Parasol*, *Twin Neon Daggers*, *Vector Fists*, *Colossal Greatsword*, *Razor Chain Whip*, *Seismic War Hammer*, *Crimson War Scythe*, *Rocket Gauntlets*) and **8 Firearms** (*Dual Vector Pistols*, *Pulse Submachine Gun*, *Scatter Vector Shotgun*, *Hyper Railgun*, *Heavy Plasma Cannon*, *Tactical Shuriken Fan*, *Thermal Flamethrower*, *Arc Particle Laser*), cleanly organized in Main Menu `<select>` dropdowns alongside audio-reactive theater washes and customizable UI themes.

---

### Visual Fidelity, 2D Radiance Cascades GI, UI Overhaul & Themed Graffiti
- **Three-Channel 2.5D Rendering Pipeline (`src/rendering/`)**: Synchronized `albedo`, tangent-space `normal`, and `emissiveOccluder` buffers power layered 2.5D fighters, weapons, parallax biome arenas, beveled architectural slabs, fluted pillars, flickering stage light anchors, and pooled `MeshRope` slash/projectile ribbons.
- **Real-Time 2D Radiance Cascades Global Illumination & Bloom**: Half-resolution Jump Flood Algorithm (JFA) Euclidean SDF + multi-cascade radiance raymarching with Yaazarai bilinear-fix light-leak protection, screen-space normal relief, selective `AdvancedBloomFilter` (keeping floating damage text crisp outside bloom), and lit combat sparks/rings that cast dynamic bounce light. Includes a runtime **`GFX: Classic / High · GI / Ultra`** cycler in the main menu (`localStorage` persisted).
- **Combat Juice Post-FX & Validated JSON Stage Loader**: Heavy impacts and transformations trigger brief expanding `ShockwaveFilter` distortions and `RGBSplitFilter` chromatic hit splits (`CombatJuice.ts`), while `stageLoader.ts` validates optional external JSON stage definitions with safe fallback to built-in biome stages.
- **3-Pass Blender Asset Pipeline & Atlas Registry**: Headless Blender 4.x/5.x exporter (`tools/render_spritesheet_passes.py` + `tools/README.md`) and `SyncedAnimatedSprite.ts` / `entityAtlasRegistry.ts` enable drop-in diffuse + normal + emissive sprite sheets under `./assets/entities/<id>/` with graceful fallback to procedural 2.5D rigs.
- **Unified Beveled Glass Arcade UI (`src/index.css` & `src/App.tsx`)**: All menus, HUD cards and bars, modals, drawers, `<select>` dropdowns, range sliders, and scrollbars share a cohesive beveled glass design system that automatically switches to **flat matte construction-paper styling** in South Park Mode and calms motion/flashes under Reduced Flashing while preserving custom `.sv-menu-themed` palettes and `[data-gamepad-focus="true"]` rings.
- **Mode- & Fandom-Themed Graffiti System (`src/rendering/graffitiArt.ts`)**: Back-wall street-art stencils adapt per game mode and fandom with zero text/words across all **19 Themed Universes** (e.g., PlayStation button quartet, Triforce/Mushroom, Straw Hat/Jolly Roger, Dragon Balls/Saiyan crest, Golden Ring/Quills, Oni cyber-mask, Hextech crystal, Vessel horned mask, JoJo birthmark star, Slayer chevrons), **Roguelike** rune emblems, **PvP** clash marks, and subtle dusty ember-chalk carvings in **Dark Souls**—while staying **random abstract street art** in Story & Survival modes and remaining strictly **disabled** in South Park Mode and under Reduced Flashing.

---

## Tech Stack & Project Structure
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, PixiJS v8 (WebGL2/WebGPU), Lucide Icons, Motion
- **Audio**: Procedural Web Audio API synthesizer (`src/game/audio.ts` + `src/game/musicArrangements.ts` + `src/game/musicTracks.ts`) + HTML5 BGM track queue
- **Backend / Sync**: Express (`server.ts`), Drizzle ORM + PostgreSQL (`src/db/`), WebSocket multiplayer/relay support, Firebase config (`firebase-applet-config.json`)
- **Core Game Modules (`src/game/`)**:
  - `engine.ts` — Main game loop, physics, combat hitboxes, weapon finishers/projectiles, Matrix digital rain, particles, cinematics, AI, and HUD snapshots
  - `rig.ts` — Procedural vector stick-fighter, South Park construction-paper, and Themed Universe character renderers
  - `themedUniverses.ts` — Data-driven roster, stages, bosses, minions, mini-bosses, and menu themes across all 19 themed universe modes
  - `southPark.ts` — Complete South Park character specs, celebrity cameos, bosses, mini-bosses, and 10 stage themes
  - `musicArrangements.ts` & `musicTracks.ts` — 13 hardware/genre synth profiles, 8-bar (`128`-step) multi-bar MIDI arrangements, expanded mode playlists (`4–8` tracks each), Symphonic Rock / Gothic Opera / Creator Boss themes, and unit-tested boss theme resolution (`musicTracks.test.ts`)
  - `bosses.ts` & `bossCatalog.ts` — **53 Creator Bosses** (incl. *Shoe0nHead*), Dark Souls 10-chapter roster, and unified **324-boss compendium**
  - `coreUpgrades.ts` & `universeMechanics.ts` — Boss Phase II transitions, destructible stage props/floor decals, 6 perk synergy evolutions, 5 ascension mutators, and signature universe mechanics across all 19 themed worlds
  - `rhythmLogic.ts` & `src/components/RhythmBossShell.tsx` — Beat-synced 4-lane **Rhythm Boss Duel** engine, chart generator, timing windows, and responsive Canvas shell
  - `vectorChessLogic.ts` & `src/components/VectorChessShell.tsx` — **Vector Chess** 3v3 / 5v5 auto-battler drafting all 324 bosses with 6 synergy traits, triple-merge upgrades, economy, and headless battle simulation
  - `bossPlayLogic.ts` & `src/components/BossPlayShell.tsx` — **Be the Boss** mode with zero-spoiler unlocked boss picker, 8 signature attack patterns, Phase II Enrage, and escalating hero waves
  - `src/components/BossTrainingLab.tsx` & `src/lib/crossModeProfile.ts` — Boss Vault frame-by-frame/live-DPS **Training Lab**, cross-mode Mastery XP/perks, and 14 trophies (`TrophiesPanel.tsx`)
  - `vampireSurvivorsData.ts`, `vampireSurvivorsEngine.ts`, & `vsHelpers.ts` — 1:1 Vampire Survivors roster, 12 evolvable auto-weapons, 13 passives, 5 stages, furthest-perimeter spawning, wide magnetic XP/item attraction, bouncing Slimes, solid obstacle physics, 20 Stage Relics, Gold PowerUps shop, scaled DBZ forms, and tactical minimap snapshots
  - `sideScrollLogic.ts` & `sideScrollEngine.ts` — Mega & Sonic Boss Rush (`mega_sonic`) side-scroller engine: **324 boss-themed stages**, Mega Man **Weapon-Steal** (`deriveStolenWeapon` + `Q`/`E` cycling), Mega Striker & Sonic Dasher, Hold-Jump flight/hover, bouncing Slimes, centered cinematic boss arena with dual left/right barriers, auto-collected multi-item boss drops, DBZ transformations, and speedrunner splits
  - `vectormonTypes.ts`, `vectormonLogic.ts`, `vectormonData.ts`, `vectormonWorld.ts`, `vectormonSprites.ts`, `vectormonWorldArt.ts`, `vectormonEndgame.ts`, & `vectormonEngine.ts` — **Vectormon** handheld color RPG engine (`320×288` crisp pixel art): **324-boss VectorDex**, 27 bespoke sprites + 2-frame idle + Collector Battle Portrait Cards, upgraded world tile/building/lighting art, battle VFX/shake/faint drop, follow-along companion, **Battle Tower / Nuzlocke / Randomizer / `SVTM1:` Team Export**, 42 connected maps, and `localStorage` auto-save
  - `dailyChallenges.ts` — Seeded daily mission generator, 60-day rollover history, and gacha slot payout logic
  - `stageLoader.ts` — Validated JSON stage spec loader with safe fallback to built-in biome arenas
  - `transformations.ts` & `weapons.ts` — 10-tier transformation progression curves (Stickfighter + VS/Side-Scroller scaling) & 18 standard + 8 South Park weapon definitions
- **Rendering, Lighting & Asset Tooling (`src/rendering/`, `tools/`)**:
  - `RenderLayers.ts`, `vector25d.ts`, `MeshRopeTrails.ts` — Three-channel scene graph, 2.5D layered rigs, and pooled `MeshRope` ribbons
  - `StageRenderer.ts` & `graffitiArt.ts` — Multi-plane parallax biomes, beveled slabs, light anchors, and mode/fandom-themed zero-text graffiti stencils
  - `LightingPipeline.ts`, `graphicsQuality.ts`, & `shaders/*.vert|*.frag` — Half-res JFA/SDF, 2D Radiance Cascades GI, Yaazarai bilinear merge, and selective `AdvancedBloomFilter`
  - `CombatJuice.ts`, `SyncedAnimatedSprite.ts`, & `entityAtlasRegistry.ts` — Impact shockwaves/RGB split post-FX and optional 3-pass sprite atlas loader with procedural fallback
  - `tools/render_spritesheet_passes.py` & `tools/README.md` — Headless Blender 4.x/5.x 3-pass (diffuse/normal/emissive) sprite-sheet exporter

---

## Development & Packaging

### Prerequisites
- Node.js 20+ and npm (or Bun)

### Commands
```bash
# Install dependencies
npm install

# Run full-stack development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build production client bundle
npm run build

# Build production server bundle
npm run build:server

# Package standalone static HTML5 build for itch.io
npm run package:itch

# Package Windows self-hosted server release
npm run package:win

# Package standalone Windows Electron .exe (Portable + Setup on Windows)
npm run package:exe

# Preview Electron desktop shell locally
npm run electron:preview
```

> Windows users can also double-click `deploy/windows/build-exe.bat` (alongside `deploy/windows/start-server.bat`) to build the `.exe` release cleanly with the custom multi-size **STRIKEVECTOR** icon (`electron/icon.ico`, covering executable, Portable launcher, taskbar, and Setup/Uninstaller). Targeted dependency overrides keep `npm install` free of deprecation warnings, blocked install scripts, and known audit vulnerabilities. See `AGENTS.md` for architecture, agent development playbooks, invariants, and release workflows.

---

## Controls (Default Keyboard / Gamepad)
- **Move**: `A` / `D` or `Left Stick`
- **Jump**: `W` / `Space` or `A` / `Cross`
- **Light Melee Combo**: `J` or `X` / `Square`
- **Heavy Strike / Air Slam**: `K` or `Y` / `Triangle`
- **Ranged Fire**: `L` / `F` or `B` / `Circle`
- **Dash / Dodge**: `Shift` / `Left Bumper`
- **Vector Surge / City Surge**: `U` / `R` or `Right Trigger`
- **Dark Souls Mode**: Supports shoulder-button Souls controls (`RB`/`RT`/`LB`/`LT`), Estus Flask healing, parry/riposte, and backstep/roll options.
- **Mega & Sonic Boss Rush**: `A`/`D` or `Arrows` Move, Hold `W`/`Space`/`Up` Jump & Short Flight/Hover, `J`/`F` Buster (hold charge) or Sonic Spin-Homing (plus Jump Stomp), `Shift` Dash, `Esc`/`P` or `Start` Pause.
- **Vectormon (Handheld RPG)**: `WASD` / `Arrows` Move & navigate menus (or on-screen D-Pad), `Z` / `Enter` / `Space` **`A`** (Confirm / Talk / Interact), `X` / `Backspace` **`B`** (Back / Cancel), `Esc` / `Tab` **`START`** (Team, Bag, VectorDex, Town Map, Save), **`MAP`** button for instant fast-travel.
- **Rendering Debug Overlays (`F1`–`F5`)**: `F1` Albedo Buffer, `F2` Screen-Space Normal Buffer, `F3` Emissive & Occluder Buffer, `F4` Half-Res Euclidean SDF, `F5` Radiance Cascades GI Irradiance (press active key again to return to Composite view).
- **Display & Window Settings**: Launches in **borderless fullscreen matching your desktop resolution** by default. Click the top-bar **Display** button (or **Display** inside Pause) to pick **Native / 480p / 720p / 1080p / 1440p / 2560p** and toggle **Borderless Window** on or off (`F11` / `Alt+Enter` toggles borderless desktop fullscreen anytime).
- **Rhythm Boss Duel**: `D` / `F` / `J` / `K` or Arrow Keys (or click/tap lane pads) to hit notes, `Esc` to exit.
- **Boss Vault Training Lab**: Click **Gallery** → **Training Lab** (or **Test in Lab** on any boss plaque). Use `Z` / `X` / `C` / `Space` (or click move buttons) to strike the dummy; toggle **Freeze Frame** and **Step +1f** to inspect frame data and hitboxes.
- **Controller Menu Navigation**: Use **D-Pad / Left Stick** to move focus across any menu, modal, draft, pause screen, or dropdown (`Left`/`Right` cycles focused `<select>` options and sliders), **LB/RB** to jump focus, **A** to confirm, **B** to go back, and **Start** as **`Escape`** everywhere.

<br />
<sub><em>Field note: Fighters who click the game's own name on the Main Menu might uncover a hidden transmission window — check back there occasionally for special announcements. See <code>docs/ACTION-PLAN.md</code> for the live feature roadmap.</em></sub>

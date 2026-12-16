# STRIKEVECTOR — GPU Stick Fighter

A high-FPS WebGL2 procedural vector stick-fighter built with React, TypeScript, PixiJS v8, and Web Audio synthesis. Features procedural inverse-kinematics (IK) combat, hitstop & camera shake juice, weapon arsenals, 10-tier DBZ-style player transformations, creator boss cinematics, a Daily Challenges Gacha vault, an Ironmouse-inspired gothic opera soundtrack mode, and a complete **South Park Mode**.

---

## Key Features

### Game Modes
- **Survival & Co-Op Survival**: Endless escalating waves with stage transitions, stat pickups, jackpot slots, and creator boss showdowns.
- **Story & Co-Op Story**: Multi-stage progression through themed arenas culminating in boss encounters.
- **Roguelike & Co-Op Roguelike**: Draftable perks and cursed/legendary build modifiers between stages.
- **Dark Souls Gauntlet**: 30-floor Abyss climb featuring stamina-governed combat, Estus Flask charges, shield blocking, dodge rolls/backsteps, parry ripostes, and three Abyssal Lords (*Vaelor, Ashen Warden*; *Obsidian Executioner*; *Malakor, Abyssal Sovereign*), backed by an escalating symphonic soundtrack.
- **South Park Mode**: Complete standalone construction-paper mode with no MMTM, DBZ, Souls, or Roguelike overlays—just pure Season 1–current South Park combat, snowstorms, banjo grooves, and **City Surge**.
- **Local PvP**: Multi-slot keyboard + Xbox/PlayStation/XInput controller fighting with round-based scoring.

---

### South Park Mode
- **4 Playable Boys** (each with unique stats, quotes, ko-lines, and custom construction-paper rigs):
  - **Stan Marsh**: Balanced 4th Grader — *Sword of a Thousand Truths* & *Jimbo’s "Coming Right For Us!" Boomstick*
  - **Kyle Broflovski**: Quick & fiery striker — *High Jew Elf King’s Staff* & *"Kick the Baby!" Ike Cannon*
  - **Eric Cartman**: Big-boned tank — *Authoritah! Police Nightstick* & *Cheesy Poofs Mega-Blaster*
  - **Kenny McCormick**: Orange-parka daredevil — *Mysterion’s Nocturnal Sai* & *Anime Ninja Shuriken Barrage*
- **Dedicated South Park Weapon Loadout Menu**: Replaces the standard melee/ranged selector with episode-inspired melee and ranged weapons (mix-and-match or auto-equip signature sets).
- **142+ Character Roster Across Seasons 1–Current** (`71` regular enemies, `25` Celebrity Mini-Bosses, `42` Townsfolk/Monster/Celebrity Bosses, plus the `4` boys):
  - **Students & Kids**: Butters, Wendy, Bebe, Craig, Tweek, Clyde, Tolkien, Jimmy (crutches), Timmy (wheelchair), Ike, Scott Malkinson, Pip, Damien, Nathan & Mimsy, Goth Kids, 6th Graders, Mysterion, The Coon, Mintberry Crunch, AWESOM-O 4000, Cred Hypebeast.
  - **Faculty, Parents & Townsfolk**: Mr. Garrison & Mr. Hat, Mr. Mackey, Principal Victoria, Ms. Choksondik, Strong Woman, Ms. Crabtree, Randy (Tegridy Farms), Sharon, Shelly, Gerald (Skankhunt42), Liane Cartman, Stephen Stotch, Stuart & Carol McCormick, Chef, Jimbo & Ned, Skeeter, Tuong Lu Kim (City Wok), Father Maxi, Big Gay Al, Mr. Slave, Towelie, Terrance & Phillip, Ugly Bob, Mr. Hankey, Underpants Gnome, Grey Visitor, Scuzzlebutt, Starvin’ Marvin, Crab People, Woodland Critters, Jenkins the Griefer, Member Berries.
  - **Townsfolk, Supernatural & Kaiju Bosses**: PC Principal, Bat Dad, President Garrison, Sheila Broflovski, Mayor McDaniels, Officer Barbrady, Sgt. Harrison Yates, Dr. Mephesto, Professor Chaos, Darth Chef, Santa Claus, Jesus Christ, Mecha-Streisand, ManBearPig, Cthulhu, Satan, Crab Emperor.
  - **Celebrity Cameos, Mini-Bosses & Bosses**: Tom Cruise, Kanye West (Gay Fish), Mickey Mouse (CEO), Mel Gibson, Jeff Bezos, Russell Crowe, Rob Reiner, Caitlyn Jenner, David Blaine, Snooki, Mark Zuckerberg, Jennifer Lopez (Mitch Conner), Paris Hilton, Bono, Saddam Hussein, Michael Jackson (Dead Celebrities Plane Captain), Barack Obama, Bill Clinton, Slash (Vunter Slaush), Honey Boo Boo & Mama June, George Clooney, Michael Buffer, Prince Harry & Meghan, Cesar Millan, Ozzy Osbourne, Farrah Fawcett, Billy Mays, Patrick Swayze, David Carradine, Walter Cronkite & Ed McMahon, John Travolta, R. Kelly, Tiger Woods, Charlie Sheen, Martha Stewart, Jared Fogle, Sally Struthers, George Lucas, Steven Spielberg, Oprah Winfrey, Phil Collins, Robert Smith, Elton John, Ben Affleck, Alec Baldwin, PewDiePie, Lorde (Randy), and Korn.
- **10 Themed Stages (with Snow & Blizzard Effects)**: *South Park Bus Stop (Snow)*, *South Park Elementary*, *Stark’s Pond (Blizzard)*, *Dead Celebrities Purgatory Plane*, *City Wok & City Wall*, *200 Celebrity Lawsuit Compound*, *Tegridy Farms (Winter)*, *Imaginationland Gate (Snow)*, *Casa Bonita Cliff*, and *Hall of Super Best Friends*.
- **Clean Construction-Paper Visuals & City Surge**:
  - White snowflake particles and matte construction-paper weapon/projectile colors (no neon glow lines or laser sights).
  - Top-left HUD displays the active boy's full name (*Stan Marsh*, *Kyle Broflovski*, *Eric Cartman*, *Kenny McCormick*) and theme color.
  - **City Surge** replaces *Vector Surge* with **ORDER READY** indicators, **City Wok Jackpot** / **City Surge Fever** banners, and randomized Tuong Lu Kim / City Wok callouts on activation.
- **Original South Park-Style Audio**: Bouncy `130 BPM` Colorado banjo & slap-bass loop with custom slapstick hit sound effects.

---

### Transformations & Creator Boss Cinematics
- **10-Tier Super Saiyan Player Transformations**: Ascending forms from *Base Vector (I)* through *Super Vector I–III*, *Vector Mystic*, *Prism God*, *Ultra Instinct*, and *Omni Ascendant (X)* with escalating spiked hair, bio-electric lightning, orbiting orbs, and spectral halo wings.
- **Transformation Power-Up Sequence**: `2.1s` dramatic freeze-frame pause (`0.65s` with Reduced Flashing), wide-stance flexed-arms power-up pose, descending sky beam of light, camera zoom/focus, invulnerability window, and `+45` energy surge.
- **12 YouTube / Kick / Twitch Creator Bosses**: *Ironmouse*, *Zentreya*, *Shylily*, *Asmongold*, *Lord Kebun*, *Buddha*, *BurntPeanut*, *Mr. Checkbook*, *X-Elixir*, *Queso-Load*, *iShowSpark*, and *Moist-Blade*.
- **Boss Entrance & Spawn Shield**: `2.05s` sky-beam entrance cinematic (`0.65s` with Reduced Flashing) plus a temporary protective barrier (`4.0s` for major bosses, `1.6s` for South Park Celebrity Mini-Bosses) with deflection sparks and a live shield meter on the boss bar so players can see the boss's design before bursting them down.

---

### Daily Challenges & Gacha Point Bank
- **Daily Challenges Modal (`DailyChallengesModal`)**: 4 seeded daily missions across kills, boss takedowns, max combos, high scores, Survival waves, Story/Roguelike stages, Dark Souls floors, and South Park stages.
- **60-Day History Archive**: Previous days automatically roll into a persistent History tab so any completed but unclaimed challenges can still be collected later.
- **3-Reel Casino/Gacha Multiplier & Point Bank**: Claiming any completed challenge spins a 3-reel slot machine (`1x` payout, `1.5x` Double Pair, `2x` Mega Match, `3x` Triple `777` Jackpot). Completing all 4 daily challenges unlocks a **Full-House Daily Jackpot Spin** (`350` base pts × up to `3x`). Points accumulate in an animated **Daily Point Bank** saved in `localStorage` for the upcoming Unlock Shop.

---

### Soundtrack & Visual Customization
- **Music Style Toggle**: Switch between the **Arcade** soundtrack and an **Ironmouse-Inspired** `136 BPM` D harmonic minor Gothic Opera / Idol-Synth Pop track (baroque harpsichord arpeggios, driving synth bass, coloratura soprano vocal synth with vibrato, and idol-rock drums).
- **Standard Arsenal**: 5 Melee styles (*Katana Blade*, *Kinetic Bo Staff*, *Storm Parasol*, *Twin Vector Daggers*, *Vector Fists*) & 3 Ranged firearms (*Dual Vector Pistols*, *Pulse Submachine Gun*, *Scatter Vector Shotgun*).
- **MMTM Engine & Menu Themes**: Theater wash, music-reactive spirals, VU meters, and customizable UI themes (automatically paused in South Park Mode to preserve the pure paper-cut aesthetic).

---

## Tech Stack & Project Structure
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, PixiJS v8 (WebGL2/WebGPU), Lucide Icons, Motion
- **Audio**: Procedural Web Audio API synthesizer (`src/game/audio.ts`) + HTML5 BGM track queue
- **Backend / Sync**: Express (`server.ts`), Drizzle ORM + PostgreSQL (`src/db/`), WebSocket multiplayer/relay support, Firebase config (`firebase-applet-config.json`)
- **Core Game Modules (`src/game/`)**:
  - `engine.ts` — Main game loop, physics, combat hitboxes, particles, cinematics, AI, and HUD snapshots
  - `rig.ts` — Procedural vector stick-fighter & South Park construction-paper character renderer
  - `southPark.ts` — Complete South Park character specs, celebrity cameos, bosses, mini-bosses, and 10 stage themes
  - `dailyChallenges.ts` — Seeded daily mission generator, 60-day rollover history, and gacha slot payout logic
  - `transformations.ts` — 10-tier DBZ-inspired transformation progression
  - `bosses.ts` — Creator Bosses & Dark Souls Abyssal Lords
  - `weapons.ts` — Standard and South Park melee/ranged weapon definitions
  - `audio.ts` — Sound effects, Dark Souls symphonic engine, Ironmouse gothic-pop beat, and South Park banjo loop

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

# Package Windows desktop release
npm run package:win
```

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

# STRIKEVECTOR — Gundam Multiverse 3D RTS/FPS Hybrid Mode (`R&D Blueprint`)

> **Status:** Active Implementation (**M0–M3 Verified**) · **Created:** `2026-12-21` · **Updated:** `2026-12-22`  
> **Working Codename:** **Project G-COMMAND** *(Mobile Suit Command)*  
> **Rendering Milestone:** First STRIKEVECTOR game mode built **solely on the 3D-HD engine (`Three.js` WebGL2)**, shipping with articulated placeholder/kitbash primitives first and supporting drop-in `.glb` part upgrades over time.

---

## 1. Executive Vision & Core Pillars

**Project G-COMMAND** brings the entire **Gundam Multiverse**—Earth strongholds, deep-space asteroid fortresses, and rotating O'Neill space colonies—into one replayable, hybrid **RTS + Direct-Control FPS** war game.

1. **Pure 3D-HD Battlefield (Placeholder-First, `.glb`-Ready):** Built directly on STRIKEVECTOR's existing `three@^0.187.0` WebGL2 stack, with modular socket-based procedural 3D primitives (`Head`, `Torso`, `L-Arm`, `R-Arm`, `Legs`, `Backpack`) so **part-swapping works visually on Day 1** and perfected `.glb` parts slot in individually without breaking physics or hitboxes.
2. **StarCraft 2-Style 2-Faction Macro RTS:** Every Gundam timeline simplifies naturally into **two opposing camps per scenario** (*Good Guys / Freedom Coalition* vs. *Bad Guys / Hegemony*), letting players construct bases/hangars, capture physical resource nodes, research tech trees, recruit canonical pilots, and manufacture Mobile Suits (MS), Mobile Armors (MA), and Battleships.
3. **Seamless "Drop-In Cockpit" FPS Possession:** Click *any* owned unit—a tiny **Human Pilot**, a mass-produced **Grunt MS**, an **Ace Gundam**, or a **Battleship Bridge / Mega-Particle Turret**—and drop straight into a **first-person cockpit view** with authentic heavy mecha physics, heat/EN management, weapons, and radar while your fleet keeps fighting autonomously.
4. **Gundam Breaker + G Generation Meta-Loop:** Persistent **Scorekeeping, Unlocks, Hangar Assembly, Synthesis, EX/OP Skill Mastery, Warship Crew Assignments, GET Gauge Unlocks, Development Trees, and Offline Patrol Dispatches**.
5. **Multiverse Campaign Scale:** Scenarios spanning **all major Gundam timelines** across Earth gravity, Zero-G space/asteroid fields, and O'Neill cylinder interiors/exteriors.

---

## 2. Industry & Genre Research Synthesis

### 2.1 Lessons from RTS/FPS Hybrids (*Natural Selection 2*, *Executive Assault 2*, *Battlezone*, *Silica*, *StarCraft II*)
| Reference | Key Lesson | How G-COMMAND Applies It |
| :--- | :--- | :--- |
| **Natural Selection 2** | Pure top-down Commander bottlenecks ruin fun when one side plays passive chores; **resource nodes must be combat hotspots**. | Physical asteroid veins, solar relays, and colony reactors generate economy **only when held**, pulling FPS duels right onto strategic expansion points. |
| **Executive Assault 2** | Decentralizing command lets players seamlessly shift between fleet CEO and individual ship/mech pilot. | Player is *both* Commander and Ace: drop into any MS or Battleship turret instantly (`V`) without abandoning the macro layer. |
| **Battlezone (1998/Redux)** | Grounding strategy UI inside the cockpit keeps immersion intact instead of slapping a clunky mouse cursor over an FPS. | Cockpit & RTS share a **diegetic `144×144` Tactical Radar minimap** (LMB pan, RMB formation move) plus a **Hold `Q` / `1–4` quick-command radial** *(Push Forward, Rally on Me, Hold Position, Focus Aim Target)* so you can issue fleet orders *mid-firefight*. |
| **Silica** | Clean cognitive separation between FPS controls and overhead RTS camera prevents motion sickness and UI clutter. | **Distinct HUD layouts per camera mode** + a crisp `0.6s` orbital-dive/zoom transition so the player's brain always re-indexes position and facing. |
| **StarCraft II** | Crisp macro cadence (`Workers → Supply → Production → Upgrades → Army`) creates addictive flow. | Streamlined **2-resource + Supply** macro loop with **shift-queued builds**, **one-key production cycling (`F1`/`F2`, `Ctrl+1–4`)**, plus **Tactical Pause (`P`)** *(planned `0.5×–2×` Speed via `useGameClockControl`)* so solo players never drown in APM stress. |

### 2.2 Heavy Mecha Feel & Cockpit Immersion (*Senjou no Kizuna*, *GBO2*, *Rise from the Ashes*, *Extreme Vs.*)
* **Weight & Inertia (*GBO2*):** Mobile suits must feel like 18-meter, 60-ton war machines—not floaty human FPS skins. Add boost inertia, thruster landing lag under Earth gravity, directional braking plumes, and heavy footstep camera bob (toggled down when `reducedFlashing` / motion sensitivity is enabled).
* **Stagger / Shock Meta (*GBO2*, *AC6*):** Ballistic bazookas, railguns, and charged beam shots build a visible **Balance/Stagger** gauge. Breaking stagger opens enemies up to **Beam Saber / Heat Hawk downswings** and huge score multipliers.
* **Panoramic Linear Seat (*Senjou no Kizuna*, *Rise from the Ashes*):** Scale the cockpit aesthetic by timeline era:
  1. *Classic Multi-Monitor (Early UC / OYW):* Beveled armored steel pillars, three stitched display panels, analog gauges.
  2. *360° Linear Panoramic (Late UC / Zeta / Nu / Unicorn):* Thin spherical grid frame projecting outside space directly around the player, crisp vector lock-on diamonds.
  3. *Neural Link Overlay (PD Alaya-Vijnana / AS GUND-BIT / AD Trans-Am):* Pulsing biometric/particle overlays, peripheral target arcs, subtle chromatic drift during overdrive.
  4. *Battleship Bridge Console:* Panoramic forward viewport overlooking hangar catapult decks, broadside firing arcs, and live MS launch timers.
* **Eject & Ground Pilot Loop (*GBO2*, *Titanfall*):** When a player-controlled MS drops below critical HP, **`E` Ejects** the human pilot (tiny scale inside a huge battlefield!) to dash toward a friendly carrier, **repair damaged allies**, **capture neutral colony relays**, or **board enemy turrets / plant reactor charges**.

### 2.3 Modular Customization & Progression (*Gundam Breaker 4*, *MS Saga*, *SD Gundam G Generation Cross Rays*)
* **Core Assembly (*GB4*):** Every Mobile Suit is assembled from **6 articulated body sockets** (`Head`, `Torso`, `R-Arm`, `L-Arm`, `Legs`, `Backpack`) + `R-Weapon`, `L-Weapon`, `Shield`, and up to **`4` Builder Parts** (extra wings, shoulder pods, radomes, ammo racks). **Dual-wielding** melee/ranged combos are supported.
* **Synthesis & Skill Mastery (*GB4*):**
  * **Enhance Level** (spend Scrap/Plastic salvaged from destroyed enemies).
  * **Inherit Passive Traits** (transfer stats/perks between parts so players keep their favorite *aesthetic look* at endgame power!).
  * **Evolve Rarity (`1★ → 5★`)** (unlocks extra trait slots & higher level caps).
  * **EX Skills & Option (OP) Skills + Mastery:** High-impact ultimates (*Trans-Am*, *EXAM*, *Twin Buster Rifle*, *Funnel Swarm*, *Shining Finger*, *Moonlight Butterfly*) and quick-cooldown shoulder/head vulcans & micro-missiles. **Mastering a part** lets you equip its skill universally on *any* custom suit (optionally rendering the signature *Breaker* holographic emitter effect).
  * **Ability Cartridges:** Endgame slottable chips providing dramatic multipliers (e.g., *+35% Beam Efficiency*, *Zero-G Thruster Refund*, *Newtype Lock-On Speed*).
* **Fleet & Pilot Meta (*G Generation Cross Rays*):**
  * **Warship Groups vs. Raid Groups:** Deploy either a **Carrier-led Group** (1 Battleship + 1 Master Ace + 2 squads of 4 MS that dock to repair/resupply HP & EN and trigger **Warship Link Attacks**) or a fast **Raid Group** (autonomous squadrons that trade dock-repair for passive proximity regen).
  * **6-Slot Battleship Bridge Crew:** **Captain** (Command aura radius & ship stats), **Helm** (evasion/turn rate), **Comms** (lock-on/radar range), **Navigation** (fleet speed), **Maintenance** (hangar repair speed), and **Guest** (*Charisma* boosts squad EXP!).
  * **GET Gauge Unlocks:** Using Guest/Scenario hero suits to score kills fills a `0–100%` **GET Gauge**; reaching `100%` unlocks that suit for permanent Hangar Production.
  * **Development Tree:** Level up mass-production frames and evolve them canonically (e.g., *Zaku I → Zaku II → Gouf → Dom → Gelgoog → Sazabi* or *GM → GM Sniper II → Gundam Ground → RX-78-2 → Nu Gundam*).
  * **Offline Patrol Dispatch:** Send idle Warship Groups on timed patrols (computed purely from `Date.now()` deltas in `localStorage`) to passively earn Scrap, Capital, Pilot EXP, and rare blueprint drops.

### 2.4 Weapon Archetypes & Combat Verbs
| Archetype | Iconic Examples | Mechanic |
| :--- | :--- | :--- |
| **Beam Rifle / Cannon** | RX-78-2 Rifle, Buster Rifle | High velocity, high armor pen; drains **EN / E-Cap**; chargeable sniper shots. |
| **Rapid Ballistic** | Zaku Machine Gun, Gatling | Shreds infantry, shields & missile waves; minimal heat; steady stagger buildup. |
| **Heavy Explosive** | Hyper Bazooka, Flauros Railgun | Arc/splash damage, **instant stagger break** against mid-size MS. |
| **Close-Quarters Melee** | Beam Saber, Heat Hawk, Barbatos Mace | Boost-lunge lock-on combos; ignores projectile shields; **Heat Gauge** or **EN** cost. |
| **Shield / Barrier** | Gundam Shield, I-Field, GN Field | Active directional block (`Right-Click / L2`), breakable durability pool that staggers on shatter. |
| **Remote Funnels / Bits** | Nu Fin Funnels, Aerial GUND-BITs | Unlocked by **Newtype / Innovator / Permet** pilot traits; autonomous multi-angle swarm attacks while you keep maneuvering. |

---

## 3. Gundam Multiverse Matrix — Anime Release-Order Campaign

The **"Story" playthrough progresses strictly in anime broadcast release order**, starting with the 1979 Universal Century foundation and evolving each era's tech, weapons, and cockpit HUD alongside real Gundam history. Every scenario maps cleanly onto **Camp A (Allied / Freedom / Protagonist)** vs. **Camp B (Hegemony / Empire / Antagonist)** while keeping **shared RTS skeletons** (unique stats, models, colors, voices, and superweapons per camp):

| # | Year | Timeline & Series | Camp A ("Good Guys") | Camp B ("Bad Guys") | Flagship Suits | Flagship Carriers | Iconic Scenarios |
| :-: | :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **1979** | **UC** *(Mobile Suit Gundam → Zeta / CCA / Unicorn)* | Earth Federation / AEUG / Londo Bell | Principality of Zeon / Titans / Neo Zeon | RX-78-2, Zeta, Nu, Unicorn / Zaku II, Zeong, Sazabi, Sinanju | *White Base, Argama, Ra Cailum* / *Musai, Zanzibar, Rewloola* | **Start:** *Side 7 Escape*, *Battle of Loum*, *Operation Odessa* · **Late UC:** *Jaburo*, *A Baoa Qu*, *Axis Shock* |
| **2** | **1994** | **FC** *(G Gundam)* | Shuffle Alliance | Dark / Devil Gundam Corps | God (Burning), Shining / Master, Devil Gundam | National Transports / *Neo Japan Carrier* | *Neo Tokyo Tournament Arena*, *Lantau Island Finals* |
| **3** | **1995** | **AC** *(Gundam Wing)* | Gundam Pilots / Preventers | OZ / Romefeller / White Fang | Wing Zero, Deathscythe, Heavyarms / Tallgeese, Epyon | *Peacemillion* / *Libra Fortress* | *Operation Meteor Drop*, *Libra Final Descent* |
| **4** | **1996** | **AW** *(Gundam X)* | Freeden Crew | New UNE / Space Rev. Army | Gundam X, Double X / Virsago, Ashtaron | *Freeden* / *SRA Land-Cruisers* | *Satellite Cannon Dawn*, *Ruined Colony Drop Zone* |
| **5** | **1999** | **CC** *(Turn A Gundam)* | Militia / Dianna Counter | Moonrace / Gym Ghingham | Turn A / Turn X, SUMO | *Soleil* / *Willgem* | *Moonlight Butterfly Finale* *(also unlocked as Endgame Convergence Skirmish!)* |
| **6** | **2002** | **CE** *(Gundam SEED → DESTINY / FREEDOM)* | Orb / Three Ships Alliance | ZAFT / Blue Cosmos | Strike, Freedom, Justice / Destiny, Providence, Impulse | *Archangel, Eternal* / *Minerva, Dominion* | *Heliopolis Colony Raid*, *JOSH-A Defense*, *Boaz / Genesis* |
| **7** | **2007** | **AD** *(Gundam 00)* | Celestial Being | Union / AEU / HRL / Innovators | Exia, 00 Raiser, Dynames / Reborns, Flag Custom | *Ptolemaios* / *ESF Mother-Vessels* | *Orbital Elevator Crisis*, *Memento Mori Assault* |
| **8** | **2011** | **AG** *(Gundam AGE)* | Earth Federation (*Diva*) | Vagan | AGE-1, AGE-2, AGE-FX / Legilis | *Diva* / *Vagan Mobile Fortresses* | *Fardain Colony Battle*, *La Gramis Showdown* |
| **9** | **2014** | **RC** *(Reconguista in G)* | Capital Guard / Megafauna | Ameria / Capital Army | G-Self / Kabakali | *Megafauna* / *Crescent Ship* | *Orbital Ring Engagement* |
| **10** | **2015** | **PD** *(Iron-Blooded Orphans)* | Tekkadan / Teiwaz | Gjallarhorn | Barbatos Lupus Rex, Gusion, Flauros / Bael, Kimaris Vidar | *Isaribi, Hotarubi* / *Skipjack Carriers* | *Chryse Atmosphere Entry*, *Mars Capital Last Stand* |
| **11** | **2022** | **AS** *(The Witch from Mercury)* | Earth House | Benerit Group / Quiet Zero | Aerial, Calibarn / Darilbalde, Pharact, Schwarzette | *Asticassia Front* / Corporate Freighters | *Plant Quetta Skirmish*, *Quiet Zero Sector* |

> **First Build Priority:** Start strictly with Chapter 1 — **UC (`1979`, Earth Federation vs. Zeon)** across **3 distinct theaters** (*Side 7* Colony, *Battle of Loum* Space, *Operation Odessa* Earth), then roll out Chapters 2–11 in exact anime release order via pure data manifests. *(Side OVA packs like `0080`, `0083`, `08th MS Team`, `Thunderbolt`, and `Hathaway` slot cleanly under Chapter 1's UC sub-chapters later!)*

---

## 4. The Three Playable 3D Theaters (Global + Space Scale)

| Theater | Example Maps | Environmental & Tactical Rules |
| :--- | :--- | :--- |
| **1. Earth / Gravity** | *Odessa Mining Basin*, *Jaburo Cavern*, *Mars Craters* | Strong gravity, thruster boost limits, landing lag, destructible ridge/bunker cover, ground hover/walk dust plumes, **Minovsky jamming fog** softening long-range radar. |
| **2. Zero-G Deep Space & Asteroids** | *Battle of Loum*, *A Baoa Qu*, *Axis Corridor* | Soft **3-plane altitude system** (`Low / Mid / High` bands so RTS orders remain crisp and readable while FPS piloting gets full vertical freedom!), drifting asteroid cover, **Battleship broadside lanes**, occasional **Solar Ray / Colony Laser warning corridors**. |
| **3. O'Neill Space Colony** | *Side 7*, *Heliopolis*, *Asticassia Front* | Iconic **rotating cylinder** with interior lush parkland/streets + central solar strip **and** exterior dockyard/mirror petals! Breachable colony airlocks let players fly straight from interior urban street battles into zero-G outer space (with a **Colony Structural Integrity** score penalty if wild beam shots puncture the hull!). |

> **Two-Layer Scale Standard (`2026-12-22`):** Keep the **playable tactical zone** crisp (`0.8–4.0 km`) so RTS armies remain readable, boosts feel snappy, and WebGL depth stays razor sharp. Render truly astronomical landmarks—**32 km O'Neill cylinders**, **curved Earth horizons**, **falling 10 km Axis asteroids**, and **distant capital fleets**—in an **outer landmark skybox layer** that dynamically looms closer as the battle clock/phase escalates.

---

## 5. Dual-Layer Gameplay Loop (RTS Macro ↔ FPS Micro)

### 5.1 StarCraft 2-Adapted Macro Economy & Tech Tree
* **Resources (2 Universal + Supply):**
  * **Alloy / Scrap** (*Minerals* equivalent): mined from ore fields, colony ruins, and salvaged MS wrecks (**+scavenge bonus when destroyed in FPS!**).
  * **Reactor Fuel** (*Vespene Gas* equivalent — Minovsky / GN / Ahab / Permet): harvested at captured energy geysers & orbital solar collectors.
  * **Hangar Berths / Fleet Supply**: expanded by constructing **Supply Docks / Colony Modules** (never a frustrating silent cap—clear amber warning + one-key build shortcut).
* **Base & Fleet Structures:**
  1. **Command Base / Flagship Carrier** — HQ, unit drop-off, Pilot recruitment, mobile repair bay (can relocate in Space/Air!).
  2. **Resource Extractor** — Built directly on contested Alloy/Energy hotspots.
  3. **MS Factory / Mobile Foundry** — Produces Grunt MS, Support/Repair Units, Artillery Tanks.
  4. **Flight Hangar / Catapult Bay** — Produces High-Mobility MS, Space Fighters, Transformable Units, and **Custom Player Gunpla**.
  5. **Orbital Shipyard / Drydock** — Constructs Cruisers, Carriers, Battleships, and Mobile Armors.
  6. **Tech Armory / R&D Lab** — Unlocks Tier 1–3 Weapon/Armor upgrades + **Timeline Super-Systems** (*EXAM*, *Zero System*, *Trans-Am*, *NTD*, *Alaya-Vijnana*).
  7. **Point-Defense / Mega-Turret** — Static AA/Anti-MS beam turrets (also **possessable in FPS**!).

### 5.2 Seamless Camera & Control Modes
| Mode | Hotkey | Controls & Role |
| :--- | :---: | :--- |
| **Tactical RTS View** | `Tab` / `V` *(exit)* | Classic tilted overhead orbit camera, box-select, double-click same-type, right-click smart orders, `Shift+A` Attack-Move, `Ctrl+1–4` groups, `F1`/`F2` worker/army, clickable Radar & alert jumps, influence-bound build placement ghost. |
| **Unit FPS Cockpit** | `Tab` / `V` *(enter selected)* | **True first-person panoramic cockpit** (`WASD` move/strafe, `Space` boost-ascend, `Shift` quick-dash, `LMB` main weapon, `RMB` shield/aim/sub-weapon, `F`/`J` melee combo, `E` eject pilot, **Hold `Q` radial fleet orders + `1–4` hotkeys**). |
| **3rd-Person Action Cam** | `F5` / `Y` *(toggle)* | Optional **Grand Theft Auto / Gundam Breaker 4-style trailing chase camera** behind your possessed MS or Pilot—same snappy action controls, dynamic collision pull-in, ADS zoom (`RMB`), and full visibility of your custom Gunpla build. |
| **Battleship Bridge** | `Tab` / `V` *(on carrier)* | Broadside aiming, Mega-Particle Cannon charge, MS squad catapult launch (`M4+` full recall pulse). |
| **Commander Pause / Speed** | `P` *(live)* · `0.5×–2×` *(planned)* | **Tactical Pause (`P`)** works live while panning/selecting/building/researching; `useGameClockControl` speed control queued for M3+. |

---

## 6. Scorekeeping, Unlocks & Addictive "One More Sortie" Loops

1. **Post-Sortie Scorecard (`S / A / B / C` Rank):** Tracks *Time Clear*, *Kills / Ace Duels*, *Units Lost*, *Resource Efficiency*, *FPS Hero Bonus*, and *Colony Damage Penalty* (encourages precision!).
2. **Blueprint & Parts Loot Table:** Destroyed enemy MS & Aces drop **salvaged parts** scaled by scenario difficulty (`1★–5★` rarity) directly into the **Gundam Breaker Hangar**.
3. **Zero-Spoiler Compendium Vault:** Reuses STRIKEVECTOR's `???` silhouette convention so undiscovered Aces, secret Gundams (*Turn A*, *Unicorn Destroy*, *Barbatos Rex*), and Battleships stay exciting to chase.
4. **Rival Ace Invasions:** High-momentum play can summon a dramatic **Named Rival Ace** (e.g., *Char's Red Zaku II* at Loum, *Tallgeese*, *Sinanju*) with a brief radio cut-in, unique OST intensity stem escalation, and guaranteed rare part drop!
5. **Global Tension Flashpoints:** Mid-battle scripted events—*Colony Drop Trajectory*, *Solar Ray Firing Corridor*, *Reinforcement Carrier Hyperspace Jump*—that force immediate tactical pivots.
6. **Offline Patrol Dispatch:** Assign spare Warship Groups to timed missions (*Asteroid Sweep*, *Escort Freighter*, *Ruins Salvage*) before closing the app; collect rewards on return.
7. **Unified Persistence:** Stores progress in a versioned `localStorage` key (`strikevector_gundam_save_v1`), wired directly into the unified `SVBK1:` backup hub (`src/game/saveBackup.ts`).

---

## 7. Pure 3D-HD Engine Architecture (Grounded in STRIKEVECTOR)

### 7.1 What We Reuse Directly
* **`three@^0.187.0` (WebGL2)** — Zero new heavy dependencies required.
* **`docs/GLB-3D-MODEL-SPEC.md` Drop-In Pipeline** — Relative `./assets/models/gundam/<part_id>.glb` `HEAD` probe + `GLTFLoader` auto-swap with **zero-404 graceful fallback** to procedural 3D kitbash geometry.
* **`src/rendering/graphicsQuality.ts`** — Reuse `classic / high / ultra` profiles to scale bloom, shadow quality, starfield density, and pixel ratio.
* **Accessibility & Audio Hooks** — Honor `reducedFlashing` (soften beam flashes, disable cockpit strobes/shakes) and route all beam/saber/thruster/alarm SFX through `resolveScaledSfxGain` (`src/game/audioDynamic.ts`), plus unmount cleanup (`setBossThemeOverride(null)`, `setAudioStemState('calm')`).
* **Planned UX Chrome (`docs/completed/done.md` §12, archived from `TODO.md` §10)** — Slot directly into `ModeShellHeader`, `ModePauseOverlay`, `useGameClockControl`, and the `4.5–7.5s` **Mode Drop-In Intro Splash** (orbital carrier launch catapult sequence!).

### 7.2 High-FPS Browser RTS + FPS Engineering Blueprint
To run **150–300+ active MS/ships/projectiles** smoothly at 60 FPS in WebGL2 (web, itch.io, Electron):
1. **`THREE.InstancedMesh` Pools per Chassis Class:** Mass-produced grunts (e.g., 40 Zaku IIs, 40 GMs, fighters, debris, beams, explosions) render in **1 draw call per class**, with per-instance color tinting (`setColorAt`) for faction/ace stripes and custom vertex-shader bob/thruster flicker.
2. **Hero / Possessed Unit Rig Separation:** The player's currently possessed unit and up to `8` nearby Named Aces use articulated multi-socket `THREE.Group` rigs (`Head`, `Torso`, `L-Arm`, `R-Arm`, `Legs`, `Backpack`, `WeaponL/R`, `Shield`) for true Breaker kitbash visuals & smooth melee animation.
3. **Dual-Camera Zero-Clip Cockpit Pass:**
   ```text
   renderer.autoClear = false;
   1. renderer.clear();
   2. Hide possessed unit exterior hull during settled fps_cockpit (prevents chest-anchor clipping)
   3. renderer.render(sceneWorld, cameraWorld);     // near = 0.5, far = 4500 (zero Z-fighting + full Loum Earth limb!)
   4. Restore possessed unit exterior hull visibility immediately
   5. renderer.clearDepth();
   6. renderer.render(sceneCockpit, cameraCockpit); // near = 0.01, far = 12 (zero wall clipping!)
   7. Crisp DOM/Canvas2D panoramic HUD overlay (pointer-events: none; tabular-nums)
   ```
4. **O(1) Spatial Hash Grid + Flow Field Pathfinding:**
   * Partition the battlefield into fixed `10–16m` spatial cells for zero-lag targeting, projectile sweeps, and boid separation.
   * Group RTS move commands run **one Dijkstra pass** to produce a shared **Flow Field** vector grid—moving 100 units costs nearly the same as moving 5!
5. **Zero-GC Simulation Loop & Fixed Timestep:** Decoupled pure headless simulation (`src/gundam/sim.ts`, `dt` clamped, pre-allocated `Vector3`/`Matrix4`/`Quaternion` scratch pools) so unit tests run purely in Node (`npx tsx --test`).
6. **Dynamic Resolution Scaling:** Auto-trim `renderer.setPixelRatio()` slightly during huge space beam barrages to hold frame pacing rock steady, then restore when calm.
7. **Procedural Placeholder Kitbashing (Day-1 Breaker Compatibility):**
   * Every `Head`, `Torso`, `Arm`, `Leg`, and `Backpack` has a compact procedural builder returning a normalized `THREE.Group` matching standardized anchor sockets (`neck`, `shoulderL/R`, `hipL/R`, `backMount`, `handL/R`, `forearmShield`).
   * Dropping a perfected `.glb` into `public/assets/models/gundam/<partId>.glb` automatically replaces *just that socket* while keeping animations, weapons, and physics identical!

### 7.3 Proposed Module Layout
```text
src/gundam/
  gundamCatalog.ts        # Timelines, Factions, MS/MA/Battleship definitions, scenarios
  gundamParts.ts          # Breaker parts, traits, EX/OP skills, dev tree, synthesis rules
  gundamSim.ts            # Pure headless RTS/FPS sim (spatial grid, flow field, combat, AI)
  gundamSave.ts           # Persistent Hangar, Pilots, Scores, GET gauges, Dispatch timers
  gundamSim.test.ts       # Node unit tests (economy, pathfinding, synthesis, stagger, save)
src/render3d/gundam/
  GundamEngine3D.ts       # Dual-camera WebGL2 renderer, InstancedMesh pools, sky/colonies
  gundamPartMeshes.ts     # Placeholder kitbash procedural builders + .glb socket loader
  gundamCockpitHud.ts     # Era-themed panoramic cockpit overlay & diegetic minimap
  gundamSpaceVfx.ts       # Beam sabers, rifle bolts, thrusters, explosions, funnels, Solar Ray
src/components/
  GundamCommandShell.tsx  # Thin React shell: Campaign, Hangar/Breaker, HUD, RTS/FPS switch
  GundamHangarModal.tsx   # Visual 3D turntable assembly, Synthesis, Crew & Dispatch UI
```

---

## 8. Phased R&D & Prototype Roadmap

| Milestone | Scope & Goal | Exit Criteria |
| :--- | :--- | :--- |
| **M0 — Headless Sim Core** | Pure TS economy, 2-faction AI, spatial grid, flow field, unit stats, stagger/heat/EN math, save schema. | `npx tsx --test src/gundam/gundamSim.test.ts` passes deterministically (`100+` simulated units `< 4 ms/tick`). |
| **M1 — 3D Sandbox & Cockpit FPS (`M1.1–M1.6`)** | Split in `docs/TODO.md` §11: (`M1.1`) socket rig contracts/PBR armor textures/`.glb` loader, (`M1.2`) *RX-78-2* & *GM* rigs, (`M1.3`) *Zaku II / Char's Zaku / Gouf* & carriers, (`M1.4`) pose kinematics & Two-Layer arenas, (`M1.5`) Dual-Camera zero-clip cockpit + `F5`/`Y` 3rd-person cam + RTS orbit, (`M1.6`) VFX/audio/Mode Dropdown sandbox. | Smooth 60 FPS switching between overhead orbit, FPS cockpit, and 3rd-person chase cam with crisp Gunpla-grade articulated rigs, shooting, melee, and hitstop. |
| **M2 — RTS Macro Layer (`M2a–M2d`)** | (`M2a`) Area-of-Control influence rules, `worker_hero_skirmish` opening (upgraded *Ball*/*Zaku I* + capturable neutral MS), 4-branch Tech Armory upgrades & unit veterancy, 3D sync bridge; (`M2b`) box-select, `Ctrl+1–4`, Flow-Field orders & **Hold `Q` radial wheel + `1–4` hotkeys** in Cockpit/Chase; (`M2c`) influence-bound snap placement ghost, Alloy/Fuel/Supply HUD, queues & classic upgrade UI; (`M2d`) live AI opponent, Rival Ace, Tactical Pause (`P`), carrier launch & `S/A/B/C` end card. | Playable full skirmish from upgraded-worker start → MS capture/tech rush → carrier launch → win/loss loop with seamless FPS drop-in at any moment. |
| **M3 — 3-Theater Scenario Pack (`M3a–M3d`)** | (`M3a`) Persistent `getGauges`, sortie loot & one-shot `applySortieRewards()`; (`M3b`) non-lethal cyclic *Loum* broadside sweep (`>= 25%` hero safety floor), Minovsky radar dimming, *Odessa* steppe dust & *Side 7* Hull %; (`M3c`) compact `GundamBriefingBar`, `Next Theater` flow & live Rival Ace cut-in; (`M3d`) `>= 44px` mobile touch action bar & clean HUD gating. | All 3 theaters feel physically distinct, honor `reducedFlashing`, stay synced across pause/briefing, and run cleanly across desktop & mobile. |
| **M4 — Gundam Breaker Hangar & Fleet Meta (`M4a–M4d`)** | **Completed (`2026-12-22`).** 3D Anaheim drydock turntable assembly, 6 sockets + 4 MS-only Builder Parts + custom paint, Workshop (Enhance, Inherit Trait, Evolve across shipped `1★–4★` `common → rare → epic → prototype` scale), EX/OP Mastery, 6-slot Warship Bridge Crew, UC 1979 Dev Tree (zero-spoiler `???`), Offline Patrol Dispatch (`Date.now()` deltas), and live skirmish stat/rig/cockpit/pilot-XP integration. *Note:* Aspirational `1★–5★` tiering, Ability Cartridges & Warship Link Attacks are deferred to a later milestone. | Full *"Sortie → Salvage → Customize → Dispatch → Next Scenario"* loop verified end-to-end across headless tests & live WebGL2 skirmishes. |
| **M5 — Multiverse Expansion & `.glb` Upgrades** | Roll out Chapters 2–11 (**FC, AC, AW, CC, CE, AD, AG, RC, PD, AS**) in exact anime release order, add custom `.glb` kitbash imports validated via `check:models`, and keep the deterministic sim ready if optional direct-connect Co-Op/PvP is ever explored later. | All 11 timelines playable; optional perfected `.glb` parts swap in with zero errors; zero external multiplayer server dependency. |

---

## 9. Key Technical Risks & Mitigations

1. **3D Space Readability Risk:** Full 6-DOF RTS is famously confusing. → *Mitigation:* Use **3 soft vertical altitude planes** (`Low / Mid / High`) in RTS view with vertical drop-lines to the tactical plane, while unlocking free vertical thrusters inside FPS cockpit mode.
2. **APM / Multitasking Overload:** Fighting in FPS while losing your base feels awful. → *Mitigation:* Competent autonomous unit AI, **optional Auto-Macro queue advisor**, diegetic **Battlefield Alert Pings**, and **instant Tactical Pause (`P`)**.
3. **WebGL2 Draw-Call & Memory Limits:** Large fleets + custom shaders on laptops/Electron. → *Mitigation:* `InstancedMesh` pools for grunts/VFX, shared procedural material atlas, strict `dispose()` lifecycle, dynamic pixel ratio, and lazy code-splitting (`React.lazy`) so the title screen bundle stays lightweight.
4. **Scope Creep on 3D Art:** Hand-modeling 100+ Gundams blocks engineering. → *Mitigation:* Ship **modular placeholder kitbash primitives** mapped to real proportions/colors first; upgrade flagship suits/parts incrementally via `public/assets/models/gundam/<id>.glb`.
5. **Dual-Camera Post-Processing:** Naïve Bloom blurs HUD lines or clears the cockpit buffer. → *Mitigation:* Render bloom/tone-mapping on `sceneWorld` (or render cockpit with tuned emissive clamp and `clearDepth()` only), keeping DOM HUD razor sharp outside WebGL.
6. **Input Conflict (RTS vs. FPS Pointer Lock):** Browsers require a user gesture for `requestPointerLock()` and iframe/Electron sandboxes can block it. → *Mitigation:* Support **both Pointer Lock FPS mouse-look AND fallback drag/cursor-offset steering** seamlessly, plus full gamepad dual-stick mapping.

---

## 10. Locked Pre-Production Decisions (`2026-12-21`)
1. **Menu Name & Placement:** **Mobile Suit Command (`G-COMMAND`)** — registered as `gundam_command` in `MODE_CATALOG` and permanently pinned on the **Switch Home Quick Launch Shelf** between **South Park** and **Vectormon** with custom museum portrait (`896×1200`) and launch-bay hero (`1376×768`) PNG key art.
2. **Campaign ("Story") Order:** Strictly **anime broadcast release order** (`UC 1979 → FC 1994 → AC 1995 → AW 1996 → CC 1999 → CE 2002 → AD 2007 → AG 2011 → RC 2014 → PD 2015 → AS 2022`), building Chapter 1 (**UC**) first across Earth, Space, and O'Neill Colony theaters.
3. **Camera Options:** **True First-Person Cockpit View** by default, plus an optional **Third-Person Chase Camera** (`F5` / `Y`) in the style of *Grand Theft Auto* / *Gundam Breaker 4* so players can smoothly switch between full immersion and admiring their custom build.
4. **Multiplayer Stance:** **Single-player first** — focus 100% on deep RTS/FPS gameplay, AI competence, and progression loops without relying on hosted multiplayer services. Keep the headless simulation deterministic & cleanly decoupled so future **direct-connect** play remains possible if ever committed later.
5. **Two-Layer Scale Architecture:** Pair crisp `0.8–4.0 km` playable tactical arenas with an outer astronomical landmark layer (`O'Neill cylinders`, `Earth curvature`, `Axis colony drop` dynamically looming closer by scenario phase) so anime-epic scale never harms depth precision or RTS pacing.

---

## 11. Research Sources & References
* RTS/FPS Hybrids: *Natural Selection 2*, *Executive Assault 2*, *Battlezone (1998/Redux)*, *Silica*, *StarCraft II* Terran macro cadence.
* Gundam Mechanics & Meta: *Gundam Breaker 4* (modular parts, Synthesis, EX/OP Mastery), *SD Gundam G Generation Cross Rays* (Warship vs. Raid groups, Bridge Crew stats, GET Gauge, Group Dispatch), *Gundam Battle Operation 2* (inertia, stagger, parts break, pilot eject), *Senjou no Kizuna* (P.O.D. panoramic cockpit), *Gihren's Greed* (OYW macro scale), *Gundam Side Story 0079: Rise from the Ashes*, *Extreme Vs.*, *MS Saga*, *Armored Core VI*.
* WebGL2 / Three.js Architecture: `InstancedMesh` batching + vertex-shader animation, spatial hash grids, flow-field pathfinding, dual-camera `renderer.autoClear = false` + `clearDepth()` cockpit rendering, zero-GC pooled math.
* Internal STRIKEVECTOR Refs: `docs/GLB-3D-MODEL-SPEC.md`, `src/rendering/graphicsQuality.ts`, `src/game/audioDynamic.ts`, `docs/completed/done.md` §12 *(archived `TODO.md` §10)*.

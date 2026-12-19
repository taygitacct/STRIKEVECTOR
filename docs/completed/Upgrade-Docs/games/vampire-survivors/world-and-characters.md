# Vampire Survivors — World and Characters

> Last reviewed: 2026-12-19 | Spoiler notice: Endgame bosses and unlockable relic guardians are noted briefly below for systems research.

## Setting & Tone

*Vampire Survivors* is set in a tongue-in-cheek gothic-horror rural Italy (ca. 2021 in its comedic lore framing), featuring haunted forests, inlaid libraries, dairy plants, gallo towers, chapels, and crossover dimensions via DLC. Its writing uses dry humor, exaggerated gothic tropes, and deliberate "there are no vampires here" misdirection rather than heavy cutscene exposition.

## Notable Base-Game Playable Archetypes (Representative Sample)

Characters function primarily as **starting weapon + passive growth-curve vectors** rather than narrative protagonists:

| Character | Starting Weapon | Archetype / Growth Role | Confidence |
| :--- | :--- | :--- | :--- |
| Antonio Belpaese | Whip | Beginner bruiser; periodic Might scaling | `corroborated` |
| Imelda Belpaese | Magic Wand | Precision caster; XP Growth scaling | `corroborated` |
| Pasqualina Belpaese | Runetracer | Ricochet specialist; projectile Speed scaling | `corroborated` |
| Gennaro Belpaese | Knife | Early burst DPS; +1 Amount projectile | `corroborated` |
| Arca Ladonna | Fire Wand | Cooldown-focused heavy hitter | `corroborated` |
| Poe Ratcho | Garlic | Early aura-farm specialist; Magnet bonus, lower Max HP | `corroborated` |
| Mask of the Red Death | Death Spiral | Secret reward for defeating the 30:00 Reaper; extreme MoveSpeed & Might | `corroborated` |

*(DLC packs such as Legacy of the Moonspell, Tides of the Foscari, Emergency Meeting, Operation Guns, and Ode to Castlevania add dozens of additional crossover/themed characters — not exhaustively enumerated here.)*

## Key Stage Archetypes (Base Game Progression)

1. **Mad Forest** — Open horizontal plane; classic tutorial pacing, tree/bush visual breaks, hidden passive relics in outer corners.
2. **Inlaid Library** — Bounded horizontal corridor; forces predictable left/right kiting and dense linear wave clearance; free *Empty Tome* / *Stone Mask* spawns.
3. **Dairy Plant** — Industrial grid with hazards, minecarts, and tighter obstacle routing.
4. **Gallo Tower** — Vertical corridor mirroring Inlaid Library's constraint along the Y-axis; reinforces vertical camera readability.
5. **Cappella Magna** — Endgame chapel stage culminating in the *Great Gospel* relic encounter (unlocking Limit Break).

## Enemy Archetypes & Boss Design

- **Swarm Fodder (Bats, Skeletons, Zombies, Ghosts):** Low HP, high count; create spatial compression and XP gem density.
- **Line/Ring Formations (Flower Walls, Bat Swarms):** Temporarily enclose the player to punish passive camping and reward knockback/pierce.
- **Elites / Glowing Mini-Bosses:** High HP silhouettes that stand out inside dense crowds to telegraph **Treasure Chest** drops.
- **The Reaper (Red Death) / White Death:** Hard-clock executioners enforcing the 30-minute session boundary (`confirmed` / `corroborated`).

## Transferable World-Design Note

*Analysis:* Stage geometry acts as a **build multiplier** even with simple 2D tiles. Swapping from open planes (*Mad Forest*) to horizontal corridors (*Inlaid Library*) or vertical corridors (*Gallo Tower*) radically alters which weapons dominate — directly applicable to HD-2D Three.js dioramas built from Tiled JSON (`01-tiled-json-to-3d-map-loader.md`).

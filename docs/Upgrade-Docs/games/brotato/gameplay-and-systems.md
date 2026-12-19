# Brotato — Gameplay and Systems

> Last reviewed: 2026-12-19

## Core Loop

1. **Compact Wave Surge (`20–90 s`):** Dodge enemies across a single bordered arena while up to **6 equipped weapons** fire automatically. Enemies teleport in only after grounded telegraph markers appear.
2. **Material Collection:** Collect green dropped materials (XP + currency combined!). Any uncollected materials left on the floor carry into a **double-value bonus bag** for the next wave rather than punishing aggressive dodging.
3. **Level-Up Draft:** Select 1 of 4 stat upgrades (rerollable).
4. **Inter-Wave Shop:** Spend materials on new weapons (combining identical pairs upgrades their tier I → IV!), passive trade-off items, locked items held for next wave, and paid rerolls.
5. **Wave 20 Boss Climax (→ Optional Endless):** Defeat the Wave 20 boss/elite encounter to clear the run, or push onward into **Endless Mode**.

## Verified Core Stat & Economy Formulas (`corroborated`)

| System | Verified Formula / Rule | Design Insight |
| :--- | :--- | :--- |
| **Armor Mitigation** | `DamageTaken = 1 / (1 + Armor / 15)` | **Linear Effective HP scaling:** every `+1` Armor adds **`+6.67%` EHP** (`0 → 0%`, `15 → 50%`, `60 → 80%` damage reduction) without ever hitting 100% immunity |
| **Harvesting (Waves 1–20)** | Pays material & XP equal to `Harvesting` at wave end, then **compounds `+5%` per wave (rounded up)** | Classic early-game snowball stat rewarding greed over immediate DPS |
| **Harvesting (Endless)** | Flips to **`−20%` decay per wave** after Wave 20 | Clever mathematical ceiling stopping infinite exponential runaway in Endless |
| **Dodge Cap** | Hard-capped at **`60%`** | Prevents degenerate immortal evasion builds while remaining valuable at mid-high investment |
| **Weapon Slots** | **`6` max weapon slots** (combinable same-tier pairs → higher tier) | Clean slot tension mirrored closely to *Vampire Survivors* 6+6 economy |
| **Trade-off Items** | Most items pair a **positive stat** with a **negative stat** (e.g., `+Melee Damage / −Attack Speed`) | Eliminates blind "pick highest rarity" clicks; forces real build identity |

## Contrast vs. *Vampire Survivors*

- **Bite-sized wave pacing** vs. uninterrupted 30-min marathon.
- **Combined XP+Currency loop** (materials buy shop items AND level you up) vs. separate XP gems & gold coins.
- **Single-screen bounded arena** with zero camera scrolling vs. infinite scrolling map planes.

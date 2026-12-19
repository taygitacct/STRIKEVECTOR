# Vampire Survivors — Gameplay and Systems

> Last reviewed: 2026-12-19 | Note: Exact numeric scaling curves vary by stage, patch version, and active modifiers (Hyper, Hurry, Inverse, Endless, Curse).

## 1. Core & Secondary Gameplay Loops

- **Moment-to-Moment (Micro Loop):** Move with one analog stick / WASD/Arrows (`auto-fire` handles attacks on deterministic cooldown timers) → kite or carve through enemy swarms → scoop dropped XP gems → survive contact hits using HP, Armor, Recovery, knockback, and invulnerability frames.
- **Run Progression (Meso Loop):** Reach XP thresholds → pick 1 of 3–4 random weapon/passive upgrades → fill up to **6 active weapon slots + 6 passive item slots** → defeat glowing mini-bosses/elites to drop **Treasure Chests** → after **10:00** (or on special early-evolution maps), evolve maxed weapons into transformed super-weapons (`confirmed` / `corroborated`).
- **Meta-Progression (Macro Loop):** Spend collected Gold on permanent **PowerUps** (Might, Armor, Max Health, Recovery, Cooldown, Area, Speed, Duration, Amount, MoveSpeed, Magnet, Luck, Growth, Greed, Curse, Charm, Revival, Reroll/Skip/Banish, Seal) → unlock **Relics** (Arcanas, Yellow Sign, Great Gospel, Endless/Inverse toggles) → farm **Golden Eggs** for uncapped stat drift.

## 2. Wave Pacing & Spawn Scaling (Minute 0:00 to 30:00)

| Window | Pacing Role | Pressure Characteristics | Confidence |
| :--- | :--- | :--- | :--- |
| **00:00–05:00** | Onboarding & Stabilization | Sparse, slow enemies; teaches gem collection, weapon rhythm, and first 2–3 level-ups. | `corroborated` |
| **05:00–15:00** | Swarm Escalation & Evolution Gate | Time-based enemy pools rotate every ~60–90 seconds; mini-bosses spawn chests; minute 10:00 unlocks standard chest evolutions. | `corroborated` |
| **15:00–29:59** | Convergence & DPS Check | High density rings/waves, faster and higher-HP units; enemy HP/damage scales with elapsed time and player level (`CurrentHealth = BaseHealth × ScalingFactor`). | `community-reported` |
| **30:00+** | Final Execution Check (or Endless Loop) | Standard spawns halt (exceptions exist, e.g., Cappella Magna); **The Reaper (Red Death)** spawns. In Endless Mode, waves loop back to 0:00 with scaled HP instead of terminating. | `corroborated` |

- **Active Enemy Hard Cap:** **500 active enemies** rendered simultaneously on screen (`corroborated`). Reaching the cap suppresses new spawns until units are cleared.

## 3. Curse, Charm, and Gold Fever

| Modifier | Affects | Risk/Reward Role | Confidence |
| :--- | :--- | :--- | :--- |
| **Curse** | Enemy **Speed**, **Max HP**, **Spawn Frequency**, AND **Spawn Quantity** | Hardcore dial: boosts XP/Gold farm speed while raising lethality. Sources: Curse PowerUp (+10%/rank, +50% max), Skull O'Maniac, Torrona's Box (+100% at Lv 9), select characters. | `corroborated` |
| **Charm** | Enemy **Spawn Quantity** and **Spawn Frequency** ONLY | Clean density dial: thicker hordes for farming/fever without inflating enemy HP or speed. | `corroborated` |
| **Gold Fever** | Bonus gold per kill (scaled by Greed) + decaying countdown bar | Triggered by Gold Nuggets/Bags or *Disco of Gold* Arcana. Kills refresh the bar, while the **baseline decay rate accelerates over time**, demanding high spawn density to sustain. | `corroborated` |

## 4. The 30-Minute Reaper Formula

- **Spawn HP:** $\text{Death HP} = \text{Player Level} \times 655,350$ (`corroborated` — $65,535 \times 10$, tied to 16-bit unsigned integer limit `0xFFFF`).
  - Example: At Level 2 (low-XP survival), Death spawns with ~1,310,700 HP; at Level 100, Death spawns with **65,535,000 HP**.
- **Damage:** Deals extreme lethal contact ticks (~65,535 base before mitigation) designed to end standard runs (`community-reported`).
- **Counter-Build Win Condition:** *Infinite Corridor* (halves enemies' current HP periodically) + *Crimson Shroud* (caps incoming hit damage) can legally defeat Red Death, unlocking **Mask of the Red Death** and summoning White Death to conclude the stage (`corroborated`).

## 5. Weapon Evolution & Union Recipes (Base Game Reference)

Standard rule: Max-level base weapon (typically Lv 8) + required passive item (any level for most classic recipes; max level where noted) + Treasure Chest dropped after 10:00 (some special stage chests bypass the 10:00 timer). Passive items remain in inventory after evolution.

| Base Weapon | Max Lv | Required Catalyst(s) | Evolved Weapon / Union | Type |
| :--- | :---: | :--- | :--- | :--- |
| Whip | 8 | Hollow Heart (any) | Bloody Tear | Evolution |
| Magic Wand | 8 | Empty Tome (any) | Holy Wand | Evolution |
| Knife | 8 | Bracer (any) | Thousand Edge | Evolution |
| Axe | 8 | Candelabrador (any) | Death Spiral | Evolution |
| Cross | 8 | Clover (any) | Heaven Sword | Evolution |
| King Bible | 8 | Spellbinder (any) | Unholy Vespers | Evolution |
| Fire Wand | 8 | Spinach (any) | Hellfire | Evolution |
| Garlic | 8 | Pummarola (any) | Soul Eater | Evolution |
| Santa Water | 8 | Attractorb (any) | La Borra | Evolution |
| Runetracer | 8 | Armor (any) | NO FUTURE | Evolution |
| Song of Mana | 8 | Skull O'Maniac (max) | Mannajja | Evolution |
| Lightning Ring | 8 | Duplicator (max) | Thunder Loop | Evolution |
| Pentagram | 8 | Crown (max) | Gorgeous Moon | Evolution |
| Ebony Wings + Peachone | Max both | None (merge pair) | Vandalier | Union |
| Phiera Der Tuplo + Eight The Sparrow | Max both | Tiragisú (max) | Phieraggi | Union |
| Clock Lancet | 8 | Silver Ring + Gold Ring (both max) | Infinite Corridor | Dual-Catalyst |
| Laurel | 8 | Metaglio Left + Metaglio Right (both max) | Crimson Shroud | Dual-Catalyst |

## 6. Arcanas & Limit Break

- **Arcanas (via *Randomazzo* relic unlock):** Complete 22-card catalog (`0`–`XXI`) and *Mad Forest* / *Inlaid Library* milestone wave timelines documented in [wave-and-arcana-tables.md](wave-and-arcana-tables.md). Key synergy highlights:
  - **II – Twilight Requiem:** Expiring projectiles/explosions spawn delayed cosmic damage zones (pairs with *La Borra*, *King Bible*).
  - **XII – Out of Bounds:** Freezing enemies causes blasts; enhances *Clock Lancet* / *Infinite Corridor*.
  - **XV – Disco of Gold:** Coin bags trigger Gold Fever; picking up coins heals HP.
  - **XIX – Heart of Fire:** Confirmed canonical name — projectiles and destroyed light sources explode; fast movement leaves fire trails.
  - **XX – Silent Old Sanctuary:** `+3` Reroll/Skip/Banish + stacking Cooldown reduction and Might per empty weapon slot (up to `+100%` Might / `-50%` Cooldown on a 1-weapon build).
- **Limit Break (via *Great Gospel* relic):** Converts post-max XP level-ups into continuous per-weapon stat upgrades (Might, Area, Speed, Duration, Amount, etc.), bypassing standard additive passive soft caps (~+1000% typical cap on core stats like Might/Area) (`community-reported`). Toggleable prior to run start.

## 7. Controls, UX & Accessibility

- **Minimal input grammar:** 4/8-way movement + confirm/cancel + pause/map. Eliminates aim fatigue and lowers barrier to entry on keyboard, gamepad, and mobile touch.
- **Build-agency controls:** Reroll, Skip, Banish, and Seal meta-upgrades convert RNG drafts into controllable build planning.
- **Visual/epilepsy warning:** Late-game flashing/screen-covering effects are extreme; modern versions expose toggles for flashing VFX, damage numbers, and screen shake (`corroborated`).

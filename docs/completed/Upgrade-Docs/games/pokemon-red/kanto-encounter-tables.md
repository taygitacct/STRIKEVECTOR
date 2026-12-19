# Kanto Route-by-Route Wild Encounter Tables (*Pokémon Red* & *Blue*)

> Last reviewed: 2026-12-19 | Reference dataset for **both** [Pokémon Red](README.md) and [Pokémon Blue](../pokemon-blue/README.md).  
> Engine rule reminder: Each step checks `rand(0..255) < stepRate`; when triggered, a 10-slot table weighted `[51, 51, 39, 25, 25, 25, 13, 13, 11, 3]` (sum = `256`) selects the species & level. Percentages below reflect standard Gen 1 approximations (`~20%, ~15%, ~10%, ~5%, ~4%, ~1%`).  
> Machine-readable version: [data/kanto-encounter-tables.json](data/kanto-encounter-tables.json).

---

## 1. Early Kanto (Routes 1–4, 22, 24–25, Viridian Forest, Mt. Moon)

| Zone | Surface / Rate | Shared Wild Species | *Red*-Specific | *Blue*-Specific |
| :--- | :--- | :--- | :--- | :--- |
| **Route 1** | Grass (`25/256`) | Pidgey (Lv 2–5, 50%), Rattata (Lv 2–4, 50%) | — | — |
| **Route 2** | Grass (`25/256`) | Pidgey (Lv 3–5, 40%), Rattata (Lv 3–5, ~40%) | Caterpie / Weedle minor split* | Weedle / Caterpie minor split* |
| **Viridian Forest** | Grass (`~8/256` low*) | Pikachu (Lv 3–5, 5%) | Weedle (Lv 3–5, **50%**), Kakuna (Lv 4–6, **35%**), Caterpie (Lv 3–5, 5%), Metapod (Lv 4–6, 5%) | Caterpie (Lv 3–5, **45%**), Metapod (Lv 4–6, **40%**), Weedle (Lv 3–5, 5%), Kakuna (Lv 4–6, 5%) |
| **Route 22** | Grass (`25/256`) | Rattata (Lv 2–4, 40%), Spearow (Lv 3/5, 10%) | Nidoran♂ (**40%**, Lv 2–4), Nidoran♀ (**5%**, Lv 3–4) | Nidoran♀ (**40%**, Lv 2–4), Nidoran♂ (**5%**, Lv 3–4) |
| **Route 3** | Grass (`20/256`) | Pidgey (Lv 6–8, 50%), Spearow (Lv 6–8, 50%) | — | — |
| **Mt. Moon (1F/B1F/B2F)** | Cave (`10/256`) | Zubat (Lv 6–11, 79%), Geodude (Lv 8–10, 15%), Paras (Lv 8, 5%), Clefairy (Lv 8/11, 1%) | — | — |
| **Route 4** | Grass (`20/256`) | Rattata (Lv 8–12, 40%), Spearow (Lv 8–12, 35%) *(no Mankey in R/B)* | Ekans (Lv 6–12, **25%**) | Sandshrew (Lv 6–12, **25%**) |
| **Route 24** | Grass (`25/256`) | Pidgey (Lv 12–14, 15%), Abra (Lv 10–12, 15%) | Oddish / Weedle / Kakuna (common), Caterpie/Metapod (minor) | Bellsprout (**25%**), Caterpie (**25%**), Metapod (**15%**) |
| **Route 25** | Grass (`25/256`) | Pidgey (Lv 13, 15%), Abra (Lv 10/12, 15%) | Oddish (**25%**, Lv 12–14), Weedle (20%), Kakuna (20%), Caterpie (1%), Metapod (4%) | Bellsprout (**25%**, Lv 12–14), Caterpie (20%), Metapod (20%), Weedle (1%), Kakuna (4%) |

*\*Notes: Route 2 exact 10-slot bug split & Viridian Forest exact step rate flagged for direct `pret/pokered` `data/wild/maps/` check before locking into a faithful sim.*

---

## 2. Mid-Game Hub Routes (Routes 5–18)

| Zone | Shared Wild Species | *Red*-Specific | *Blue*-Specific |
| :--- | :--- | :--- | :--- |
| **Route 5** | Pidgey (Lv 13–16, 35%) | Oddish (Lv 13–16, **40%**), Mankey (Lv 10–16, **25%**) | Bellsprout (Lv 13–16, **40%**), Meowth (Lv 10–16, **25%**) |
| **Route 6** | Pidgey (Lv 13–16, 35%) *(matches Route 5)* | Oddish (Lv 13–16, **40%**), Mankey (Lv 10–16, **25%**) | Bellsprout (Lv 13–16, **40%**), Meowth (Lv 10–16, **25%**) |
| **Route 7** | Pidgey (Lv 19/22, 30%) *(no cross-version Mankey/Meowth in R/B)* | Oddish (**30%**), Mankey (**30%**), Growlithe (**10%**, Lv 18/20) | Bellsprout (**30%**), Meowth (**30%**), Vulpix (**10%**, Lv 18/20) |
| **Route 8** | Pidgey (Lv 18/20, 30%) | Mankey (**30%**), Ekans (**20%**, Lv 17/19), Growlithe (**20%**, Lv 15–18) | Meowth (**30%**), Sandshrew (**20%**, Lv 17/19), Vulpix (**20%**, Lv 15–18) |
| **Route 9** | Rattata (Lv 14–17, 45%), Spearow (Lv 13–17, 30%) | Ekans (Lv 11–17, **25%**) | Sandshrew (Lv 11–17, **25%**) |
| **Route 10** | Voltorb (Lv 14–17, 40%), Spearow (Lv 13–17, 35%) | Ekans (Lv 11–17, **25%**) | Sandshrew (Lv 11–17, **25%**) |
| **Route 11** | Spearow (Lv 13–17, 35%), Drowzee (Lv 9–15, 25%) | Ekans (Lv 12–15, **40%**) | Sandshrew (Lv 12–15, **40%**) |
| **Route 12** | Pidgey (40%), Venonat (20%), Pidgeotto (5%) *(+ static Snorlax Lv 30)* | Oddish (**30%**), Gloom (**5%**, Lv 30) | Bellsprout (**30%**), Weepinbell (**5%**, Lv 30) |
| **Route 13** | Pidgey (30%), Venonat (20%), Ditto (5%, Lv 25) | Oddish (**35%**), Gloom (**5%**, Lv 28–30) | Bellsprout (**35%**), Weepinbell (**5%**, Lv 28–30) |
| **Route 14** | Pidgey (20%), Venonat (20%), Ditto (15%, Lv 23), Pidgeotto (5%) | Oddish (**35%**), Gloom (**5%**, Lv 30) | Bellsprout (**35%**), Weepinbell (**5%**, Lv 30) |
| **Route 15** | Pidgey (20%), Venonat (20%), Ditto (15%, Lv 23), Pidgeotto (5%) | Oddish (**35%**), Gloom (**5%**, Lv 30) | Bellsprout (**35%**), Weepinbell (**5%**, Lv 30) |
| **Route 16** | Spearow (35%), Doduo (30%), Rattata (30%), Raticate (5%) *(+ static Snorlax Lv 30)* | — | — |
| **Route 17** | Spearow (35%), Rattata (30%), Raticate (20%), Fearow (10%), Doduo (5%) | — | — |
| **Route 18** | Spearow (60%), Doduo (25%), Raticate (20%*), Fearow (15%*) *(approx combined)* | — | — |

---

## 3. Sea Routes (19–21) & Victory Approach (23)

| Zone | Surface | Wild Species & Notes |
| :--- | :--- | :--- |
| **Route 19** | Water (`5/256`) | Surfing: Tentacool (Lv 5–40, 100%). Fishing: Magikarp (Old Rod), Poliwag/Goldeen (Good Rod), Tentacool/Goldeen (Super Rod) |
| **Route 20** | Water (`5/256`) | Surfing: Tentacool (Lv 5–40, 100%). Good Rod swaps Horsea/Krabby emphasis by version |
| **Route 21** | Grass + Water (`5/256`) | Grass: Pidgey (25%, Lv 21/23), Tangela (10%, Lv 28/32), Rattata/Raticate/Pidgeotto remainder. Water: Tentacool (Lv 5–40, 100%). *Famous Gen 1 glitch: surfing east shoreline rolls grass encounters.* |
| **Route 23** | Grass | Ditto (Lv 38–46, ~50%), Fearow (30%), Spearow, plus **Red**: Ekans/Arbok \| **Blue**: Sandshrew/Sandslash |

---

## 4. Dungeons & Post-Game

| Dungeon | Shared Core Species | Version Delta (*Red* vs. *Blue*) | Static Encounters |
| :--- | :--- | :--- | :--- |
| **Rock Tunnel (1F / B1F)** | Zubat (50–55%), Geodude (25–26%), Machop (15%), Onix (5–9%, Lv 13–17) | — | — |
| **Diglett's Cave** | Diglett (Lv 15–22, 95%), Dugtrio (Lv 29–31, 5%) | — | — |
| **Power Plant** | Magnemite (30%), Voltorb (30%), Pikachu (25%), Magneton (10%, Lv 32–35) | **Red:** Electabuzz (5%, Lv 33–36) \| **Blue:** Raichu (5%, Lv 33–36) | Voltorb (Lv 40), Electrode (Lv 43), **Zapdos (Lv 50)** |
| **Pokémon Mansion (1F–B1F)** | Ponyta (25–40%), Grimer (5%), Weezing (4%), Muk (1%) | **Red:** Koffing (40%), Growlithe (10–25%) \| **Blue:** Grimer (40% slot swap), Vulpix (10–25%) | — |
| **Seafoam Islands (1F–B4F)** | Seel (25%), Psyduck (15%), Zubat (10%), Slowpoke (5%), Golbat (5%) | **Red:** Horsea, Shellder, Golduck (1%) \| **Blue:** Krabby, Staryu, Slowbro (1%) | **Articuno (Lv 50, B4F)** |
| **Victory Road (1F–3F)** | Zubat (25%), Golbat (20%), Geodude (15%), Onix (15%), Venomoth (10%), Machop (5%), Marowak (5%) | **Red:** Arbok (5%, Lv 45) \| **Blue:** Sandslash (5%, Lv 45) | **Moltres (Lv 50, 2F)** |
| **Cerulean Cave (1F pool)** | Golbat (25%), Magneton (15%), Hypno (15%), Venomoth (10%), Dodrio (10%), Parasect (5%), Kadabra (5%), Raichu (4%), Ditto (1%) | **Red:** Arbok (10%, Lv 52) \| **Blue:** Sandslash (10%, Lv 52) | **Mewtwo (Lv 70, B1F)** |

---

## 5. Known Verification Note

- *Safari Zone:* Identical wild encounter pools between international *Red* and *Blue* (both contain *Pinsir* and *Scyther* wild; only **Celadon Game Corner** splits *Scyther* [*Red*] vs. *Pinsir* [*Blue*]).
- *Before building a bit-accurate ROM/sim:* Reconcile individual 10-slot percentages on *Route 2*, *Route 18* (rounding sum), and *Pokémon Mansion* floor totals directly against `pret/pokered` `data/wild/maps/`.

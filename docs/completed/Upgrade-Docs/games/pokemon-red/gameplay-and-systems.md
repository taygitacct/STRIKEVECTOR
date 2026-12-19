# Pokémon Red — Gameplay and Systems

> Last reviewed: 2026-12-19 | Note: Documents Generation I *Pokémon Red* rules (including famous quirks) verified against `pokered` community references and Bulbapedia/Smogon.

## 1. Core Classic 8-Bit RPG Loop

1. **Explore** tile-grid towns, routes, and dungeons (4-directional step grid, NPC sightline trainer triggers, interactable signs/items).
2. **Trigger Encounters** in tall grass, caves, or water via step RNG checks.
3. **Battle** turn-based 1v1 (up to 6-slot party), choosing Fight / PkMn / Item / Run; manage PP, HP, status, and elemental matchups.
4. **Capture or Train** to earn XP, evolve species (level, stone, or Link Cable trade), and collect Badges.
5. **Unlock World Gates** via HMs, key items, and defeated Gym Leaders leading to the Indigo Plateau Elite Four + Champion.

## 2. Wild Encounter System (256-Byte Engine)

### Step Trigger Check
On every step in grass/caves/water, the game rolls `r ∈ [0..255]`. If `r < mapEncounterRate`, a battle triggers (`corroborated` via `pokered` / Bulbapedia):
- Typical Route 1 grass rate: `25 / 256` (~9.77% per step).
- Typical cave rate: `10–15 / 256`.
- Water surfing rate (universal across Gen 1 water tiles): `5 / 256` (~1.95% per step).

### 10-Slot Weighted Encounter Distribution (`data/wild/probabilities.asm`)

| Slot | Byte Share (/256) | Exact % | Design Role |
| :---: | :---: | :---: | :--- |
| **1** | 51 | 19.92% | Primary common species |
| **2** | 51 | 19.92% | Primary common species |
| **3** | 39 | 15.23% | Secondary common |
| **4** | 25 | 9.77% | Mid-common |
| **5** | 25 | 9.77% | Mid-common |
| **6** | 25 | 9.77% | Mid-common |
| **7** | 13 | 5.08% | Uncommon |
| **8** | 13 | 5.08% | Uncommon |
| **9** | 11 | 4.30% | Rare |
| **10** | 3 | 1.17% | Very rare |
| **Total** | **256** | **100.00%** | Exact 1-byte table |

*(Design trick: Rare finds like Viridian Forest Pikachu sit in Slots 9 + 10 → `14 / 256 ≈ 5.47%`.)*

## 3. HM Obstacles & Badge-Gating Matrix

Acquiring an HM item allows teaching it immediately, **but its overworld field effect stays locked until the matching Gym Badge is earned**:

| HM | Move | Item Location | Field Effect | Required Badge (Gym) |
| :--- | :--- | :--- | :--- | :--- |
| **HM01** | Cut | S.S. Anne (Vermilion) | Chops small skinny trees | **Cascade Badge** (Misty, Cerulean) |
| **HM02** | Fly | Route 16 (north of Cycling Road) | Fast-travel warp to visited Centers | **Thunder Badge** (Lt. Surge, Vermilion) |
| **HM03** | Surf | Safari Zone Secret House | Cross water bodies | **Soul Badge** (Koga, Fuchsia) |
| **HM04** | Strength | Fuchsia Warden (after Gold Teeth) | Push heavy boulders | **Rainbow Badge** (Erika, Celadon) |
| **HM05** | Flash | Route 2 Gate (Oak's Aide, ≥10 species caught) | Illuminate dark caves (Rock Tunnel) | **Boulder Badge** (Brock, Pewter) |

## 4. Kanto Macro Progression Route (8 Phases)

1. **Pallet → Viridian → Pewter:** Oak's Parcel unlocks Poké Balls/Pokédex → **Brock (Boulder Badge)**.
2. **Route 3 → Mt. Moon → Cerulean → Vermilion:** **Misty (Cascade Badge)** → S.S. Anne (**HM01 Cut**) → cut gym bush → **Lt. Surge (Thunder Badge)**.
3. **Routes 9–10 → Rock Tunnel → Lavender Town:** Optional **HM05 Flash** lights pitch-dark tunnel.
4. **Celadon → Pokémon Tower → Snorlax:** Infiltrate Rocket Hideout (**Silph Scope**) → **Erika (Rainbow Badge)** → clear Pokémon Tower (**Poké Flute**) → wake Route 12/16 Snorlax.
5. **Fuchsia City & Safari Zone:** Claim **HM03 Surf** & **HM04 Strength** (via Gold Teeth) → **Koga (Soul Badge)** unlocks Surf.
6. **Saffron City Liberation:** Give vending-machine drink to thirsty guards → clear Silph Co. (**Master Ball**) → **Sabrina (Marsh Badge)**.
7. **Cinnabar Island:** Surf south from Pallet → Pokémon Mansion (**Secret Key**) → **Blaine (Volcano Badge)**.
8. **Viridian Gym → Victory Road → Indigo Plateau:** **Giovanni (Earth Badge)** returns at 7 badges → Elite Four + Champion.

## 5. *Pokémon Red* Exclusives & Trade Evolutions

- **Red-exclusive wild lines (6 families):** Ekans/Arbok, Oddish/Gloom/Vileplume, Mankey/Primeape, Growlithe/Arcanine, Scyther (also Celadon Game Corner coin prize), Electabuzz.
- **Note on Safari Zone:** Both international *Red* and *Blue* share identical Safari Zone wild tables (both include wild *Pinsir* and *Scyther* despite their Game Corner prize split).
- **Trade evolutions (4 total, no held items in Gen 1):** Kadabra → Alakazam, Machoke → Machamp, Graveler → Golem, Haunter → Gengar.

## 6. Notable Gen 1 Battle Math & Quirks (`corroborated` via Smogon/Bulbapedia)

- **Unified `Special` stat:** Single stat governs both Special attack and Special defense (e.g., *Amnesia* +2 boosts both offense and defense simultaneously).
- **Speed-tied Critical Hits:** Base crit chance ≈ `BaseSpeed / 512`; high-crit moves (*Slash*, *Razor Leaf*, *Crabhammer*, *Karate Chop*) use `BaseSpeed / 64`, reaching **255/256 (99.6%)** for Base Speed > 64. Crits ignore **all** stat stages and screens (*Reflect*) — a crit can deal *less* damage than a boosted regular hit.
- **1/256 Miss Glitch:** 100%-accuracy moves still roll against `< 255` instead of `≤ 255`, creating a **1/256 (~0.39%)** miss rate.
- **Badge Boost Glitch:** Stat stage changes mistakenly re-apply the 1/8th Gym Badge battle boost repeatedly (up to cap `999`).
- **Permanent Freeze & Wrap Trapping:** Frozen units never thaw naturally (only Fire moves or *Haze*); faster *Wrap*/*Bind* users lock targets completely.
- **Ghost vs. Psychic Coding Oversight:** Ghost-type was coded as having no effect on Psychic-type rather than super-effective (contrary to printed expectations), amplifying Psychic dominance.

# Vampire Survivors — Art Direction and Visual References

> Status: Official storefront, studio, and press-hub references compiled 2026-12-19. External links only; no copyrighted images copied locally.

## Google Images Discovery Links

- [Vampire Survivors official Steam gameplay screenshots](https://www.google.com/search?tbm=isch&q=Vampire+Survivors+official+Steam+gameplay+screenshots)
- [Vampire Survivors weapon evolutions & particle chaos](https://www.google.com/search?tbm=isch&q=Vampire+Survivors+evolved+weapons+late+game+screenshots)
- [Vampire Survivors DLC stages (Moonspell, Foscari, Castlevania)](https://www.google.com/search?tbm=isch&q=Vampire+Survivors+Ode+to+Castlevania+Legacy+of+the+Moonspell+screenshots)

## Verified Original Source Galleries

| Source / Page | Media Type | Visual Aspects Supported | Rights / Notes | Access Date |
| :--- | :--- | :--- | :--- | :--- |
| [Vampire Survivors — Steam Store (App 1794680)](https://store.steampowered.com/app/1794680/Vampire_Survivors/) | Official storefront gameplay screenshots & trailers | Core pixel-art readability, XP gem carpet density, weapon-effect layering, UI top XP bar & slot tray, DLC stage contrast | Link only; © poncle | 2026-12-19 |
| [poncle Official Site](https://poncle.games/) | Official studio portal & announcement art | Brand tone, expansion key art, platform announcements | Link only; © poncle | 2026-12-19 |
| [Games Press — poncle Releases](https://www.gamespress.com/) | Press-kit / release distribution portal | High-res approved promotional stills and expansion logos | Link only; publisher press terms | 2026-12-19 |
| [Phaser.io Showcase](https://phaser.io/) | Technical spotlight | Historical HTML5/Phaser visual baseline | Link only; third-party editorial | 2026-12-19 |

## Visual Analysis (Readability in Low-Res Chaos)

1. **Value Hierarchy Over Realism:** Ground tiles occupy a dark, low-contrast, low-saturation band (muted olive/moss, slate stone, deep library wood), pushing enemy silhouettes into mid-values and XP gems / projectiles / crit numbers into bright high-value accents.
2. **Color-Coded Pickups:** Distinct hues and simple diamond/round silhouettes let players read XP value tiers (blue → green → red), healing food, coin bags, vacuums, and boss chests in peripheral vision in under 100 ms.
3. **Chunky 16–32 px Sprites:** Bold dark outlines and minimal internal noise preserve readability when hundreds of units overlap or zoom out.
4. **Chest Fanfare Contrast:** Treasure chests halt simulation momentarily and fill the screen with golden light beams, bouncing chest lids, and celebratory music — converting statistical RNG into peak dopamine pacing.
5. **UI Anchoring:** Top edge holds a persistent full-width XP progress bar plus compact 6+6 weapon/passive icon grid, leaving ~90% of the center viewport clear for spatial dodging.

## HD-2D Translation Rules

- Keep terrain material roughness high (`0.85–0.95`) and luminance restrained so selective HDR bloom (`luminanceThreshold: 1.0`) never triggers on floor tiles.
- Use emissive HDR color multipliers (e.g., `new THREE.Color(2.2, 1.4, 0.6)`, `toneMapped: false`) strictly on rare/evolved projectiles, lightning arcs, flame torches, and treasure-chest bursts.
- Preserve dark pixel-outline contrast on billboarded enemies so Depth of Field bokeh at screen edges softens background clutter while the central combat ring remains razor sharp.

## Protected-Expression-Safe Prompt Brief

> **Original prompt starter:** "Top-down HD-2D miniature diorama action-survival arena rendered with crisp low-resolution pixel-art billboards inside a softly lit 3D dungeon courtyard. Dark muted slate-and-moss stone tiles with low contrast keep the floor calm beneath an advancing ring of shadowed fantasy monsters. Bright luminous arcane arcs, warm golden glowing pickup crystals, and selective ember particles illuminate the central hero with sharp silhouettes and gentle ground shadows. Subtle tilt-shift blur frames the distant stone pillars, leaving the center combat space crisp and readable. Use original monster designs, original weapon motifs, and no copyrighted characters, logos, UI frames, or franchise references."

**Exclusions:** No *Vampire Survivors* character sprites, no *Castlevania*/*Contra*/*Among Us* crossover designs, no exact Garlic/Whip/Pentagram UI icons, no poncle logos, and no screenshot layout tracing.

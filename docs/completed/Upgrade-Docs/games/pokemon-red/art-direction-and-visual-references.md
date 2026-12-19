# Pokémon Red — Art Direction and Visual References

> Status: Public archival/wiki references compiled 2026-12-19. External links only; no Game Boy ROM sprites or copyrighted images copied locally.

## Google Images Discovery Links

- [Pokémon Red Game Boy & Super Game Boy gameplay screenshots](https://www.google.com/search?tbm=isch&q=Pokemon+Red+Game+Boy+Super+Game+Boy+official+gameplay+screenshots)
- [Pokémon Red box art & Ken Sugimori Gen 1 illustration style](https://www.google.com/search?tbm=isch&q=Pokemon+Red+original+1996+1998+box+art+Ken+Sugimori)
- [Pokémon Red Kanto map & tile architecture](https://www.google.com/search?tbm=isch&q=Pokemon+Red+Kanto+town+tileset+map+screenshots)

## Verified Reference Pages

| Source | Media Type | Visual Aspects Supported | Rights / Notes | Access Date |
| :--- | :--- | :--- | :--- | :--- |
| [Bulbapedia — Pokémon Red and Blue Versions](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Red_and_Blue_Versions) | Archival screenshots & SGB palette docs | 160×144 framing, UI dialog box proportions, HP bar layout, SGB town tinting | Link only; © Nintendo / Creatures / Game Freak | 2026-12-19 |
| [Serebii — Red & Blue Archive](https://www.serebii.net/rb/) | Map/screenshot index | Route density, cave darkness (Rock Tunnel), battle composition | Link only | 2026-12-19 |
| [PokémonDB — Red & Blue](https://pokemondb.net/red-blue) | Data & sprite-era comparison | Evolution of JP *Red/Green* vs. JP *Blue*/International *Red* sprite clarity | Link only | 2026-12-19 |
| [pret/pokered](https://github.com/pret/pokered) | Open-source structural reference | Tilemap structure, 2bpp layout, palette assignments | Source architecture reference | 2026-12-19 |

## Visual Analysis (8-Bit Readability → HD-2D)

- **Extreme Constraint Clarity:** 4 shades of gray (or 4-color Super Game Boy palettes) forced every tile — grass, tall grass, path, ledge, water, roof, tree — to have a **distinct repeating silhouette/pattern** readable without color cues alone.
- **Iconic Red Accent Palette:** *Red*'s Super Game Boy palette shifts towns/menus toward warm crimson/terracotta accents contrasted against crisp off-white UI boxes with double-line black pixel borders.
- **Clear Battle Framing:** Diagonal composition (player back-sprite bottom-left, opponent front-sprite top-right, clean white backdrop) maximizes readability on tiny `160×144` screens.
- **Transferable HD-2D Rule:** Preserve the distinct **pattern language** of walkable grass vs. encounter tall grass vs. cliff ledges when extruding them into 3D via `TiledMapBuilder.ts`, so navigation stays instant even under dusk/night fog.

## Protected-Expression-Safe Prompt Brief

> **Original prompt starter:** "Warm crimson-tinted HD-2D miniature diorama of a cozy retro handheld RPG village square, featuring crisp 16x16 pixel-art tile paths, raised cobblestone cliff ledges, swaying tall encounter grass, and a small glowing lantern beside a red-roofed clinic building. Low FOV tilt-shift camera, soft directional afternoon sunlight casting crisp sprite silhouettes across the ground, subtle atmospheric distance fog, and crisp off-white pixel dialog box aesthetic overlaid cleanly. Invent original monster silhouettes, original trainer clothing, and original town names; no copyrighted franchise characters, creatures, logos, or Kanto map replicas."

**Exclusions:** No *Pokémon* creatures, no Red/Blue/Oak/Pikachu likenesses, no Poké Ball iconography, no Nintendo/Game Freak logos, no copied Kanto town layouts.

# Halls of Torment — Implementation Prompt Dossier (IP-Clean)

> Use these **original, protected-expression-safe** prompt briefs to prototype ARPG gear extraction, toggleable manual aiming, and readable dark-dungeon telegraphing without copying *Halls of Torment*'s sprites, names, or assets.

## Prompt 1 — Extractable Gear Vault Loop
- Add an **Account Vault** separate from ephemeral run inventory.
- During a 30-minute dungeon run, allow the player to find rare equipment and spend a limited extraction charge (`1` per stage clear or shrine event) to ship **one chosen piece** permanently back to the camp Vault for future classes.

## Prompt 2 — Toggleable Manual Aim vs. Auto-Aim
- Implement primary weapon firing supporting both automatic nearest-threat targeting and an instant toggle (`Right-Click` / `Space` / Twin-Stick) pointing toward the cursor or right analog stick.
- Ensure boss projectiles and elite charges render crisp high-contrast dashed ground indicators before activating.

## Prompt 3 — Classic Restrained Dark-Palette Lighting
- Build a low-saturation slate-and-stone dungeon floor (`luminance < 0.25`) so warm amber braziers, glowing XP shards, and crimson enemy danger lanes stay effortlessly readable without excessive bloom haze.

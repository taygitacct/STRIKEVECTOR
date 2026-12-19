# Octopath Traveler II — Implementation Prompt Dossier (IP-Clean)

> Use these **original, protected-expression-safe** prompt briefs to prototype HD-2D diorama lighting, combat timing, and dual-time-of-day world systems without replicating *Octopath Traveler II*'s characters, names, or proprietary assets.

## Prompt 1 — Dual Day/Night Diorama Lighting Toggle
- Design a single coastal town scene built from tiled 3D blocks and crisp pixel-art textures with an instant **Day ↔ Night** toggle.
- Pair neutral-warm daylight (`#fff6e5`, high sun angle) against cool indigo moonlight (`#89a8e8`) plus warm amber practical lantern pools (`#ff9e42`) and planar water reflections.
- Keep foreground/background tilt-shift blur subtle in gameplay and offer a Performance tier disabling planar mirrors and shadow-casting lanterns.

## Prompt 2 — Charge-Point & Shield-Break Turn Combat
- Implement a clean turn-based combat module where every party member earns `+1` Charge Point per turn (capped at `5`, spending up to `3` to amplify strikes or hit multi-times).
- Give enemies a visible integer **Guard Counter** and icon-coded elemental/weapon weaknesses. Reducing Guard to `0` triggers an `80–120 ms` hitstop, camera punch-in, stunned skip-turn state, and boosted incoming damage.

## Prompt 3 — Dual Time-State NPC Schedules
- Store NPC entries with `{ schedule: 'day' | 'night' | 'both', role, actionType, dialogId }`.
- Flip NPC placement, lighting LUT, and ambient music stem seamlessly on a single keybind so every town supports twice the discovery loop inside the same map geometry.

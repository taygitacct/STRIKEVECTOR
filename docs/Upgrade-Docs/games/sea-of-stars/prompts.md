# Sea of Stars — Implementation Prompt Dossier (IP-Clean)

> Use these **original, protected-expression-safe** prompt briefs to prototype seamless in-place combat, dynamic sun-angle sprite lighting, and elemental orb resource loops without copying *Sea of Stars*'s characters, names, or assets.

## Prompt 1 — Dynamic Time-Shift Lighting Puzzle
- Build a small stepped 3D pixel-art plateau with a sun/moon angle control (`0°–180°`).
- Cast crisp real-time directional shadows across cliff walls and mirror pools; allow light-sensitive floor switches to activate only when the sun beam hits an unobstructed crystal angle.
- Keep the entire viewport sharp (disable DoF blur) so puzzle geometry remains unmistakable.

## Prompt 2 — In-Place Encounter Staging & Lock Interruption
- On touching a patrolling overworld enemy, freeze movement and smoothly fan 3 party billboards into battle positions **directly on the current map tiles**.
- Give charging enemies a floating row of icon-coded **Channel Locks**; breaking all icons via matching attacks or absorbed mana orbs cancels the enemy's charge with a short hitstop and particle burst.

## Prompt 3 — Elemental Mana Orb Loop
- Make every basic attack spawn `1–2` glowing ground/floating mana orbs beside the party.
- Let players tap a boost toggle before selecting a strike to pull nearby orbs into the character, imbuing the attack with elemental power and extra glow (`toneMapped: false`).

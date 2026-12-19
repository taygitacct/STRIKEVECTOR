# Brotato — Implementation Prompt Dossier (IP-Clean)

> Use these **original, protected-expression-safe** prompt briefs to prototype compact wave pacing, trade-off item math, and fair spawn telegraphing without copying *Brotato*'s mascot, names, or assets.

## Prompt 1 — Pure Stat-Reducer & Trade-Off Item Economy
- Design a pure TypeScript stat calculator supporting positive and negative modifiers per item (`{ stat, delta }`).
- Implement linear EHP armor mitigation (`DamageTaken = 1 / (1 + Armor / 15)`), hard Dodge capping at `60%`, and a Harvesting economy stat that compounds `+5%` rounded up through Wave 20 before switching to `−20%` decay in Endless Mode.

## Prompt 2 — Inter-Wave Shop With Lock & Merge
- Alternate crisp `30–60 s` bounded arena waves with a pause shop offering 4 cards, a paid reroll button, a per-card **Lock** toggle carrying into next wave, and automatic weapon tier merging when holding two identical weapons of the same tier.

## Prompt 3 — Uncollected Material Carryover Bank
- When a wave timer hits `0`, vacuum uncollected dropped materials into a **Bonus Bag** applied as `2×` payout on the first pickups of the next wave—rewarding survival movement without FOMO punishing players at the buzzer.

/** Lists remaining procedural-only species (not yet bespoke) from VECTORMON_DEX. */
import { VECTORMON_DEX } from '../src/game/vectormonData';
import { getBespokeSpriteIds } from '../src/game/vectormonSprites';

const bespoke = new Set(getBespokeSpriteIds());
const procedural = VECTORMON_DEX.filter((s) => !bespoke.has(s.id));

console.log(`DEX total: ${VECTORMON_DEX.length}, bespoke: ${bespoke.size}, procedural: ${procedural.length}`);
const from = Number(process.argv[2] ?? 0);
const to = Number(process.argv[3] ?? 40);
for (const sp of procedural.slice(from, to)) {
  console.log(
    [
      `#${sp.dexNumber ?? '?'}`,
      sp.id,
      sp.name,
      `type=${sp.type ?? '?'}`,
      `shape=${sp.spriteShape ?? '?'}`,
      `primary=${sp.primaryColor ?? '?'}`,
      `secondary=${sp.secondaryColor ?? '?'}`,
      `accent=${sp.accentHex ?? '?'}`,
    ].join(' | '),
  );
}
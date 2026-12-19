# STRIKEVECTOR — Blender Three-Pass Spritesheet Exporter

Exports synchronized PixiJS v8 multi-atlas bundles (`diffuse`, `normal`, `emissive`) that drop straight into `public/assets/entities/<id>/` and load automatically via `src/rendering/SyncedAnimatedSprite.ts` and `src/rendering/entityAtlasRegistry.ts`.

## Headless CLI Export

```bash
blender -b hero.blend -P tools/render_spritesheet_passes.py -- \
  --entity player_hero \
  --out public/assets/entities/player_hero \
  --frame-size 256 \
  --frame-step 2 \
  --directions 2 \
  --pitch 0 \
  --ortho-scale 3.2
```

## Multi-Action Export

Pass one or more Blender Action names plus the target armature:

```bash
blender -b vaelor.blend -P tools/render_spritesheet_passes.py -- \
  --entity vaelor \
  --armature VaelorRig \
  --actions idle run attack \
  --out public/assets/entities/vaelor \
  --directions 2
```

## Notes
- **Normals:** Rendered as 16-bit float world-space EXR, transformed into camera space, and Y-flipped to match `src/rendering/vector25d.ts` and `lightComposite.frag`.
- **Emissive HDR:** Peak emission across all frames is recorded in `emissive.json` (`meta.emissiveScale`) so bright glow stays lossless inside an 8-bit PNG atlas.
- **Fallback:** Missing atlases gracefully fall back to Tier 1/2 procedural 2.5D vector rigs with zero errors or stalls.

# Sprite Sheet Animation & Camera-Relative 8-Directional Facing

In an HD-2D game with a rotating or angled 3D camera, a character's sprite row must reflect their movement direction **relative to the camera's current yaw angle**, not just raw world coordinates. This module provides a zero-allocation UV-offset sprite animator (`SpriteSheetAnimator.ts`) that updates both the visible `MeshStandardMaterial` and the `customDepthMaterial` shadow map simultaneously.

---

## 1. Standard Sprite Sheet Grid Layout

Organize your character PNG atlas in uniform cells (for example, `4 columns x 4 rows` or `4 columns x 8 rows`):

* **4-Directional Layout (`rows = 4`):**
  * Row `0`: Down (Toward Camera)
  * Row `1`: Left
  * Row `2`: Right
  * Row `3`: Up (Away from Camera)
* **8-Directional Layout (`rows = 8`):**
  * Row `0`: Down (`S`)
  * Row `1`: Down-Left (`SW`)
  * Row `2`: Left (`W`)
  * Row `3`: Up-Left (`NW`)
  * Row `4`: Up (`N`)
  * Row `5`: Up-Right (`NE`)
  * Row `6`: Right (`E`)
  * Row `7`: Down-Right (`SE`)

---

## 2. `src/SpriteSheetAnimator.ts`

```typescript
import * as THREE from 'three';

export type DirectionMode = 4 | 8;

export interface SpriteAnimatorOptions {
  texture: THREE.Texture;
  columns: number;
  rows: number;
  fps?: number;
  directionMode?: DirectionMode;
  idleColumn?: number;
}

export class SpriteSheetAnimator {
  public readonly texture: THREE.Texture;
  private columns: number;
  private rows: number;
  private fps: number;
  private directionMode: DirectionMode;
  private idleColumn: number;

  private currentRow = 0;
  private currentCol = 0;
  private timer = 0;

  constructor(options: SpriteAnimatorOptions) {
    this.texture = options.texture;
    this.columns = options.columns;
    this.rows = options.rows;
    this.fps = options.fps ?? 8;
    this.directionMode = options.directionMode ?? 4;
    this.idleColumn = options.idleColumn ?? 0;

    // Enforce crisp pixel sampling and configure UV window to a single frame
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.repeat.set(1 / this.columns, 1 / this.rows);

    this.applyFrame(0, this.idleColumn);
  }

  /**
   * Computes the sprite row relative to the 3D camera yaw angle and advances walk frames.
   * @param dt Delta time in seconds
   * @param moveX World X movement input (-1 to 1)
   * @param moveZ World Z movement input (-1 to 1)
   * @param camera Active Three.js camera
   */
  public update(
    dt: number,
    moveX: number,
    moveZ: number,
    camera: THREE.Camera
  ): void {
    const isMoving = Math.hypot(moveX, moveZ) > 0.001;

    if (isMoving) {
      this.currentRow = this.computeCameraRelativeRow(moveX, moveZ, camera);
      this.timer += dt;
      const frameDuration = 1 / this.fps;

      if (this.timer >= frameDuration) {
        this.timer -= frameDuration;
        this.currentCol = (this.currentCol + 1) % this.columns;
      }
    } else {
      this.timer = 0;
      this.currentCol = this.idleColumn;
    }

    this.applyFrame(this.currentRow, this.currentCol);
  }

  /**
   * Manually force a facing direction (e.g., during NPC dialogue or cutscenes)
   */
  public setDirectionRow(row: number): void {
    this.currentRow = THREE.MathUtils.clamp(row, 0, this.rows - 1);
    this.applyFrame(this.currentRow, this.idleColumn);
  }

  private computeCameraRelativeRow(
    moveX: number,
    moveZ: number,
    camera: THREE.Camera
  ): number {
    // Camera forward projected onto the XZ ground plane
    const camForward = new THREE.Vector3();
    camera.getWorldDirection(camForward);
    camForward.y = 0;
    camForward.normalize();

    const camRight = new THREE.Vector3()
      .crossVectors(camForward, new THREE.Vector3(0, 1, 0))
      .normalize();

    // Project world movement vector into camera-relative screen space
    const relForward = moveX * camForward.x + moveZ * camForward.z; // +1 = away from camera, -1 = toward camera
    const relRight = moveX * camRight.x + moveZ * camRight.z;       // +1 = screen right, -1 = screen left

    // Angle in radians where 0 = Down (toward camera), PI/2 = Right, PI = Up, -PI/2 = Left
    const angle = Math.atan2(relRight, -relForward);

    if (this.directionMode === 4) {
      // Snap to 4 quadrants
      if (angle >= -Math.PI * 0.25 && angle < Math.PI * 0.25) return 0; // Down
      if (angle >= Math.PI * 0.25 && angle < Math.PI * 0.75) return 2;  // Right
      if (angle >= -Math.PI * 0.75 && angle < -Math.PI * 0.25) return 1; // Left
      return 3; // Up
    } else {
      // Snap to 8 sectors (45 degrees each)
      const normalized = (angle + Math.PI * 2) % (Math.PI * 2);
      const sector = Math.round(normalized / (Math.PI / 4)) % 8;
      // Maps sector 0 (Down) -> 0, 1 (Down-Right) -> 7, ..., 7 (Down-Left) -> 1
      const sectorToRow8 = [0, 7, 6, 5, 4, 3, 2, 1];
      return sectorToRow8[sector];
    }
  }

  private applyFrame(row: number, col: number): void {
    const u = col / this.columns;
    // WebGL UV origin (0,0) is bottom-left, whereas image row 0 is top
    const v = 1 - (row + 1) / this.rows;
    this.texture.offset.set(u, v);
  }
}
```

---

## 3. Wiring `SpriteSheetAnimator` Into `PixelBillboard`

Because `PixelBillboard` shares the same `THREE.Texture` instance between `mesh.material.map` and `mesh.customDepthMaterial.map`, updating `animator.update(...)` automatically updates **both** the character's visible animation frame and their real-time 3D shadow silhouette:

```typescript
// Initialization
const heroSheetTex = new THREE.TextureLoader().load('/sprites/hero_4x4.png');
const heroAnimator = new SpriteSheetAnimator({
  texture: heroSheetTex,
  columns: 4,
  rows: 4,
  fps: 8,
  directionMode: 4,
});

const player = createPixelBillboard({
  texture: heroSheetTex,
  width: 1.25,
  height: 1.25,
});
scene.add(player);

// Inside animate(dt) loop
heroAnimator.update(dt, moveX, moveZ, camera);
```

---

## 4. Research Deep-Dive: Production Pitfalls & Multi-Entity Scaling

> **Scope note:** Architectural research reference only for your separate HD-2D game project (no code changes made in this workspace).

### 4.1 Critical Bug Trap: Shared `THREE.Texture.offset`
In the starter `SpriteSheetAnimator`, calling `this.texture.offset.set(u, v)` mutates the **Texture object itself**.
- **Works when:** One hero or a handful of NPCs each own their own cloned `THREE.Texture` handle.
- **Breaks when:** Multiple NPCs or 300+ *Vampire Survivors*-style swarm enemies share the same `THREE.Texture` — every enemy snaps to the exact same walk frame and facing direction simultaneously!
- **Research Fixes (Pick by Scale):**
  - **< 25 unique actors (RPG Towns / NPCs):** Clone lightweight `THREE.Texture` wrappers sharing the same `source` image (cheap in Three.js r150+, still 1 draw call per mesh).
  - **50–500+ actors (*Vampire Survivors* Swarms):** Use **`THREE.InstancedMesh` + custom `InstancedBufferAttribute` (`vec4 aUvRect` = `[uOffset, vOffset, uScale, vScale]`)** injected via `onBeforeCompile` (or `ShaderMaterial` / TSL). Updates **all 500 animations + directional rows in 1 draw call** with zero GPU texture cloning! Note: remember to mirror `aUvRect` in the custom depth shader so directional shadow silhouettes stay synced too.

### 4.2 Zero-Allocation Update Loop
Notice the starter `computeCameraRelativeRow` allocates three `new THREE.Vector3()` instances **every single frame per character**. At 60 FPS with 200 units, that produces 36,000 short-lived heap objects per second and GC micro-stutters.
- **Research Rule:** Hoist scratch vectors (`_camForward`, `_camRight`, `_upAxis`) to module scope and compute camera basis **once per frame**, passing `(camFwdX, camFwdZ, camRightX, camRightZ)` into every sprite animator.

### 4.3 Direction-Snap Hysteresis (Stopping Diagonal Flicker)
On analog sticks or rotated cameras, walking right along a `45°` (4-dir) or `22.5°` (8-dir) boundary causes characters to rapidly strobe between two facing rows.
- **Fix:** Add a **±5°–8° deadband hysteresis** around sector boundaries: only change `currentRow` when the movement vector crosses past the threshold *plus* the deadband buffer.
- **Velocity Fallback:** Update facing from **intended input vector** (not post-collision clamped velocity) so characters still turn visually while pressing against a wall (*Pokémon* classic feel!).

---

## 5. Sprite Atlas Authoring & Pixel-Art Readability Rules

1. **Extruded Cell Gutters:** Reserve a **1–2 px transparent or extruded padding border** around every sprite cell (and never place opaque pixels on the exact cell edge if scaling down). This eliminates neighbor-frame "ghost lines" during camera motion or DoF sampling.
2. **Baseline / Foot Anchor Consistency:** Keep every frame's feet anchored on the **exact bottom pixel row** inside its cell (`y = cellHeight - 1`) so bottom-center pivoted billboards (`geometry.translate(0, height * 0.5, 0)`) never float or sink during walk bounces.
3. **Aspect-Ratio Parity:** Match `PlaneGeometry(width, height)` aspect ratio strictly to the sprite cell (`cellW / cellH`); mismatched rectangles distort crisp pixels and create uneven texel density against terrain tiles.
4. **JP *Blue* Silhouette Discipline:** Study how *Pokémon* JP *Blue* redrew early sprites into cleaner, more readable silhouettes — bold 1 px dark outer outlines preserve character readability across bright snow, ochre desert, and dark twilight (*Fortnite* readability pillar).

---

## 6. HD-2D Depth, Grass Immersion & Combat Feedback Shaders

| Visual Need | Source Game Inspiration | Recommended Technique |
| :--- | :--- | :--- |
| **Standing in Tall Encounter Grass** | *Pokémon Red/Blue* | Render bottom 25–35% of grass tuft cards slightly in front (`+0.04` Z-bias) or mask player sprite's lower pixels via a subtle `depthTest` / soft vertical fade when inside an `Encounters` zone. |
| **Hit-Flash / Damage Telegraph** | *Vampire Survivors* | Add a `uHitFlash` float (`0.0 → 1.0`) per instance to pulse white/crimson for `60–90 ms` on impact without swapping materials. |
| **Invulnerability Blink** | *Vampire Survivors* / *Pokémon* | Toggle alpha discard or tint brightness cleanly at `~12 Hz` rather than standard `transparent: true` blending (avoids Z-buffer sorting glitches). |
| **Shadow Bias & Floating Gap** | *Octopath* / HD-2D pipeline | Billboard planes cast thin shadows when `sunLight` shines parallel to the plane normal; either use **crossed/dual-angle shadow proxy quads** or slight camera-independent `normalBias` / subtle elliptical ground contact shadow decal underneath feet. |
| **Slopes & Tilted Terrain Clipping** | `Jiaquarium/unity-URP-2.5D-lit-shader` | Apply a small camera-facing vertex depth offset (or `polygonOffset`) so tilted sprites never bisect stairs or elevated cliffs. |

---

## 7. Animation State Machine Extensions (Beyond Walk Cycles)

To support turn-based battles (*Pokémon*) and frantic action (*Vampire Survivors*) inside the same animator contract, separate **directional locomotion** from **override states**:
- **States:** `idle`, `walk`, `run`, `attack_lunge`, `hurt`, `cast`, `faint` (optional `customColumns` + `loop: boolean` per row or separate action atlas).
- **One-Shot Events:** Emit deterministic frame markers (e.g., `onFrame(2) => spawnProjectile()` or `playFootstepSfx()`) so audio and hitboxes stay synced with pixel keyframes at variable FPS.
- **Shadow Sync Verification:** Whenever using `ShaderMaterial` or `onBeforeCompile` for hit-flashes, UV offsets, or procedural squash-and-stretch, mirror the exact vertex/UV transform in `mesh.customDepthMaterial` (or use `onBeforeCompile` on `MeshDepthMaterial`) so shadows never lag behind animated limbs.


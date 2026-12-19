"""
STRIKEVECTOR — Hardened Blender 4.x / 5.x Three-Pass Spritesheet Exporter
-------------------------------------------------------------------------
Exports synchronized PixiJS v8 multi-atlas bundles:
  - diffuse.png  + diffuse.json   (Standard RGBA albedo/combined)
  - normal.png   + normal.json    (Camera-space tangent normals, Y-flipped to match vector25d.ts)
  - emissive.png + emissive.json  (Emissive RGB + solid occluder Alpha + meta.emissiveScale)

Usage (headless CLI):
  blender -b hero.blend -P tools/render_spritesheet_passes.py -- \
    --entity player_hero \
    --out public/assets/entities/player_hero \
    --frame-size 256 \
    --frame-step 2 \
    --directions 2 \
    --pitch 0 \
    --ortho-scale 3.2
"""

import argparse
import json
import math
import os
import shutil
import sys

import bpy
from mathutils import Matrix

try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False


# ==============================================================================
# DEFAULT CONFIGURATION (overridable via CLI args after `--`)
# ==============================================================================
DEFAULT_ENTITY_ID = "hero"
DEFAULT_OUTPUT_DIR = bpy.path.abspath("//exported_spritesheets/hero")
DEFAULT_FRAME_SIZE = 256
DEFAULT_FRAME_STEP = 2
DEFAULT_DIRECTIONS = 2        # 1 (single-side + runtime flip), 2 (left/right), or 8 (turntable)
DEFAULT_CAMERA_PITCH_DEG = 0.0
DEFAULT_ORTHO_SCALE = 3.2
DEFAULT_ACTION_NAMES: list[str] = []  # Empty = export active timeline range as "default"
DEFAULT_KEEP_TEMP = False


def parse_cli_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="STRIKEVECTOR 3-Pass Blender Spritesheet Exporter")
    parser.add_argument("--entity", default=DEFAULT_ENTITY_ID, help="Entity ID prefix for frame keys")
    parser.add_argument("--out", default=DEFAULT_OUTPUT_DIR, help="Output directory for atlas files")
    parser.add_argument("--frame-size", type=int, default=DEFAULT_FRAME_SIZE)
    parser.add_argument("--frame-step", type=int, default=DEFAULT_FRAME_STEP)
    parser.add_argument("--directions", type=int, choices=[1, 2, 4, 8], default=DEFAULT_DIRECTIONS)
    parser.add_argument("--pitch", type=float, default=DEFAULT_CAMERA_PITCH_DEG)
    parser.add_argument("--ortho-scale", type=float, default=DEFAULT_ORTHO_SCALE)
    parser.add_argument("--actions", nargs="*", default=DEFAULT_ACTION_NAMES, help="Blender Action names")
    parser.add_argument("--armature", default="", help="Optional armature object name for multi-Action export")
    parser.add_argument("--keep-temp", action="store_true", default=DEFAULT_KEEP_TEMP)
    return parser.parse_args(argv)


def ensure_dir(path: str) -> None:
    os.makedirs(path, exist_ok=True)


def setup_camera_rig(pitch_deg: float, ortho_scale: float) -> tuple[bpy.types.Object, bpy.types.Object]:
    """Creates an orthographic camera parented to an origin turntable pivot."""
    pivot = bpy.data.objects.get("SpritePivot")
    if pivot is None:
        pivot = bpy.data.objects.new("SpritePivot", None)
        bpy.context.scene.collection.objects.link(pivot)
    pivot.location = (0.0, 0.0, 1.0)

    cam_obj = bpy.data.objects.get("SpriteCamera")
    if cam_obj is None:
        cam_data = bpy.data.cameras.new("SpriteCamera")
        cam_obj = bpy.data.objects.new("SpriteCamera", cam_data)
        bpy.context.scene.collection.objects.link(cam_obj)

    cam_obj.data.type = 'ORTHO'
    cam_obj.data.ortho_scale = ortho_scale
    cam_obj.parent = pivot

    pitch_rad = math.radians(90.0 - pitch_deg)
    cam_obj.location = (0.0, -10.0, 0.0)
    cam_obj.rotation_euler = (pitch_rad, 0.0, 0.0)

    bpy.context.scene.camera = cam_obj
    bpy.context.view_layer.update()
    return pivot, cam_obj


def configure_render_settings(frame_size: int) -> None:
    scene = bpy.context.scene
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    scene.render.resolution_x = frame_size
    scene.render.resolution_y = frame_size
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'

    view_layer = bpy.context.view_layer
    view_layer.use_pass_normal = True
    view_layer.use_pass_emit = True


def setup_compositor_outputs(base_dir: str) -> dict[str, bpy.types.CompositorNodeOutputFile]:
    """Routes Diffuse, World-Space Normal (EXR float for exact camera-space transform), and HDR Emit."""
    scene = bpy.context.scene
    scene.use_nodes = True
    tree = scene.node_tree
    tree.nodes.clear()

    rl_node = tree.nodes.new(type='CompositorNodeRLayers')
    rl_node.location = (-420, 0)

    outputs: dict[str, bpy.types.CompositorNodeOutputFile] = {}

    # 1. Diffuse / Albedo Pass (8-bit sRGB PNG)
    out_diffuse = tree.nodes.new(type='CompositorNodeOutputFile')
    out_diffuse.label = "DiffuseOutput"
    out_diffuse.base_path = os.path.join(base_dir, "frames_diffuse")
    out_diffuse.format.file_format = 'PNG'
    out_diffuse.format.color_mode = 'RGBA'
    out_diffuse.file_slots[0].path = "frame_"
    out_diffuse.location = (220, 260)
    tree.links.new(rl_node.outputs['Image'], out_diffuse.inputs[0])
    outputs['diffuse'] = out_diffuse

    # 2. World-Space Normal Pass (16-bit half-float OPEN_EXR so signed [-1,1] stays lossless before camera transform)
    set_alpha_norm = tree.nodes.new(type='CompositorNodeSetAlpha')
    set_alpha_norm.mode = 'REPLACE_ALPHA'
    set_alpha_norm.location = (-40, 0)
    tree.links.new(rl_node.outputs['Normal'], set_alpha_norm.inputs['Image'])
    tree.links.new(rl_node.outputs['Alpha'], set_alpha_norm.inputs['Alpha'])

    out_normal = tree.nodes.new(type='CompositorNodeOutputFile')
    out_normal.label = "NormalOutput"
    out_normal.base_path = os.path.join(base_dir, "frames_normal")
    out_normal.format.file_format = 'OPEN_EXR'
    out_normal.format.color_depth = '16'
    out_normal.format.color_mode = 'RGBA'
    out_normal.file_slots[0].path = "frame_"
    out_normal.location = (220, 0)
    tree.links.new(set_alpha_norm.outputs['Image'], out_normal.inputs[0])
    outputs['normal'] = out_normal

    # 3. HDR Emissive + Occluder Pass (OPEN_EXR retains true >1.0 HDR peak for meta.emissiveScale)
    set_alpha_emit = tree.nodes.new(type='CompositorNodeSetAlpha')
    set_alpha_emit.mode = 'REPLACE_ALPHA'
    set_alpha_emit.location = (-40, -260)
    tree.links.new(rl_node.outputs['Emit'], set_alpha_emit.inputs['Image'])
    tree.links.new(rl_node.outputs['Alpha'], set_alpha_emit.inputs['Alpha'])

    out_emissive = tree.nodes.new(type='CompositorNodeOutputFile')
    out_emissive.label = "EmissiveOutput"
    out_emissive.base_path = os.path.join(base_dir, "frames_emissive")
    out_emissive.format.file_format = 'OPEN_EXR'
    out_emissive.format.color_depth = '16'
    out_emissive.format.color_mode = 'RGBA'
    out_emissive.file_slots[0].path = "frame_"
    out_emissive.location = (220, -260)
    tree.links.new(set_alpha_emit.outputs['Image'], out_emissive.inputs[0])
    outputs['emissive'] = out_emissive

    return outputs


def world_normals_to_camera_space(
    arr: "np.ndarray",
    cam_world_to_local_3x3: Matrix,
) -> "np.ndarray":
    """Convert RGBA world-space normal buffer to [0,1] camera-space matching vector25d.ts (Y-down)."""
    rgb = arr[:, :, :3].astype(np.float32)
    alpha = arr[:, :, 3:4].astype(np.float32)

    rot = np.array(cam_world_to_local_3x3, dtype=np.float32)
    cam_n = np.einsum('ij,hwj->hwi', rot, rgb)

    # Normalize safely; zero-length/transparent pixels fall back to neutral flat normal (0, 0, 1)
    lengths = np.linalg.norm(cam_n, axis=2, keepdims=True)
    valid = (alpha > 0.05) & (lengths > 1e-4)
    cam_n = np.where(valid, cam_n / np.maximum(lengths, 1e-4), np.array([0.0, 0.0, 1.0], dtype=np.float32))

    # Flip Y so Blender Y-up matches OpenGL/PixiJS top-lit screen-space convention (-Y = up)
    cam_n[:, :, 1] = -cam_n[:, :, 1]
    encoded = np.clip(cam_n * 0.5 + 0.5, 0.0, 1.0)
    out = np.concatenate([encoded, np.clip(alpha, 0.0, 1.0)], axis=2)
    return out


def load_image_array(path: str, frame_size: int) -> "np.ndarray":
    loaded = bpy.data.images.load(path)
    buf = np.empty(frame_size * frame_size * 4, dtype=np.float32)
    loaded.pixels.foreach_get(buf)
    bpy.data.images.remove(loaded)
    return buf.reshape((frame_size, frame_size, 4))


def find_frame_file(folder: str, tag: str, frame: int) -> str:
    """Locate Blender's output file regardless of .png/.exr extension."""
    for ext in (".png", ".exr"):
        candidate = os.path.join(folder, f"{tag}_{frame:04d}{ext}")
        if os.path.exists(candidate):
            return candidate
    raise FileNotFoundError(f"Rendered frame missing for {tag}_{frame:04d} in {folder}")


def pack_spritesheet_and_json(
    pass_name: str,
    frame_records: list[dict],
    base_dir: str,
    frame_size: int,
    directions: int,
    emissive_scale: float = 1.0,
) -> None:
    """Packs individual frames into a single PNG atlas + PixiJS v8 JSON (NumPy fast path)."""
    total = len(frame_records)
    if total == 0:
        return

    cols = math.ceil(math.sqrt(total))
    rows = math.ceil(total / cols)
    sheet_w = cols * frame_size
    sheet_h = rows * frame_size

    atlas_json = {
        "frames": {},
        "animations": {},
        "meta": {
            "app": "STRIKEVECTOR-Blender-Pipeline",
            "version": "2.0",
            "image": f"{pass_name}.png",
            "format": "RGBA8888",
            "size": {"w": sheet_w, "h": sheet_h},
            "scale": "1",
            "directions": directions,
            "normalSpace": "camera-y-down" if pass_name == "normal" else None,
            "emissiveScale": round(float(emissive_scale), 4) if pass_name == "emissive" else None,
        },
    }
    # Remove null meta entries cleanly
    atlas_json["meta"] = {k: v for k, v in atlas_json["meta"].items() if v is not None}

    sheet_img = bpy.data.images.new(
        name=f"Sheet_{pass_name}",
        width=sheet_w,
        height=sheet_h,
        alpha=True,
    )

    if HAS_NUMPY:
        sheet_arr = np.zeros((sheet_h, sheet_w, 4), dtype=np.float32)
    else:
        sheet_pixels = [0.0] * (sheet_w * sheet_h * 4)

    for idx, rec in enumerate(frame_records):
        col = idx % cols
        row = idx // cols
        x_px = col * frame_size
        y_px_top = row * frame_size
        y_px_bottom = sheet_h - y_px_top - frame_size
        img_path = rec["files"][pass_name]

        if HAS_NUMPY:
            arr = load_image_array(img_path, frame_size)
            if pass_name == "normal":
                arr = world_normals_to_camera_space(arr, rec["cam_inv_rot"])
            elif pass_name == "emissive":
                # Normalize linear HDR emission by sheet-wide peak emissive_scale before 8-bit PNG write
                rgb = np.clip(arr[:, :, :3] / max(emissive_scale, 1.0), 0.0, 1.0)
                alpha = np.clip(arr[:, :, 3:4], 0.0, 1.0)
                arr = np.concatenate([rgb, alpha], axis=2)
            sheet_arr[y_px_bottom : y_px_bottom + frame_size, x_px : x_px + frame_size, :] = arr
        else:
            loaded = bpy.data.images.load(img_path)
            src_pixels = list(loaded.pixels)
            bpy.data.images.remove(loaded)
            if pass_name == "emissive" and emissive_scale > 1.0:
                inv_scale = 1.0 / emissive_scale
                for i in range(0, len(src_pixels), 4):
                    src_pixels[i] = min(1.0, max(0.0, src_pixels[i] * inv_scale))
                    src_pixels[i + 1] = min(1.0, max(0.0, src_pixels[i + 1] * inv_scale))
                    src_pixels[i + 2] = min(1.0, max(0.0, src_pixels[i + 2] * inv_scale))
            for py in range(frame_size):
                src_row_start = py * frame_size * 4
                dst_row_start = ((y_px_bottom + py) * sheet_w + x_px) * 4
                sheet_pixels[dst_row_start : dst_row_start + frame_size * 4] = src_pixels[
                    src_row_start : src_row_start + frame_size * 4
                ]

        frame_key = rec["key"]
        atlas_json["frames"][frame_key] = {
            "frame": {"x": x_px, "y": y_px_top, "w": frame_size, "h": frame_size},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": frame_size, "h": frame_size},
            "sourceSize": {"w": frame_size, "h": frame_size},
            "anchor": {"x": 0.5, "y": 0.5},
        }
        atlas_json["animations"].setdefault(rec["anim"], []).append(frame_key)

    if HAS_NUMPY:
        sheet_img.pixels.foreach_set(sheet_arr.ravel())
    else:
        sheet_img.pixels = sheet_pixels

    sheet_img.filepath_raw = os.path.join(base_dir, f"{pass_name}.png")
    sheet_img.file_format = 'PNG'
    sheet_img.save()
    bpy.data.images.remove(sheet_img)

    json_path = os.path.join(base_dir, f"{pass_name}.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(atlas_json, f, indent=2)


def measure_peak_emissive(frame_records: list[dict], frame_size: int) -> float:
    """Scan HDR EXR emissive frames for sheet-wide peak RGB (>1.0) so PNG stays lossless."""
    peak = 1.0
    if not HAS_NUMPY:
        return peak
    for rec in frame_records:
        arr = load_image_array(rec["files"]["emissive"], frame_size)
        frame_peak = float(np.max(arr[:, :, :3]))
        if frame_peak > peak:
            peak = frame_peak
    return min(peak, 8.0)  # Clamp pathological firefly spikes


def resolve_actions(args: argparse.Namespace) -> list[tuple[str, bpy.types.Action | None, int, int]]:
    scene = bpy.context.scene
    if not args.actions:
        return [("default", None, scene.frame_start, scene.frame_end)]

    resolved = []
    for name in args.actions:
        act = bpy.data.actions.get(name)
        if act is None:
            print(f"[STRIKEVECTOR Exporter] Warning: Action '{name}' not found; skipping.")
            continue
        start_f = int(math.floor(act.frame_range[0]))
        end_f = int(math.ceil(act.frame_range[1]))
        resolved.append((name, act, start_f, end_f))
    return resolved or [("default", None, scene.frame_start, scene.frame_end)]


def run_export() -> None:
    args = parse_cli_args()
    out_dir = os.path.abspath(args.out)
    ensure_dir(out_dir)
    configure_render_settings(args.frame_size)
    pivot, cam_obj = setup_camera_rig(args.pitch, args.ortho_scale)
    outputs = setup_compositor_outputs(out_dir)

    scene = bpy.context.scene
    armature = bpy.data.objects.get(args.armature) if args.armature else None
    actions = resolve_actions(args)

    frame_records: list[dict] = []

    for action_name, action_obj, start_f, end_f in actions:
        if armature is not None and action_obj is not None:
            if armature.animation_data is None:
                armature.animation_data_create()
            armature.animation_data.action = action_obj

        for dir_idx in range(args.directions):
            angle_deg = dir_idx * (360.0 / args.directions)
            pivot.rotation_euler = (0.0, 0.0, math.radians(angle_deg))
            bpy.context.view_layer.update()
            cam_inv_rot = cam_obj.matrix_world.to_3x3().inverted()

            for frame in range(start_f, end_f + 1, args.frame_step):
                scene.frame_set(frame)
                tag = f"{action_name}_dir{dir_idx}_f{frame:04d}"

                for pass_name, node in outputs.items():
                    node.file_slots[0].path = f"{tag}_"

                bpy.ops.render.render(write_still=False)

                frame_records.append(
                    {
                        "key": f"{args.entity}_{tag}.png",
                        "anim": f"{action_name}_dir{dir_idx}" if args.directions > 1 else action_name,
                        "cam_inv_rot": cam_inv_rot.copy(),
                        "files": {
                            pass_name: find_frame_file(
                                os.path.join(out_dir, f"frames_{pass_name}"),
                                tag,
                                frame,
                            )
                            for pass_name in outputs
                        },
                    }
                )

    emissive_scale = measure_peak_emissive(frame_records, args.frame_size)

    for pass_name in ("diffuse", "normal", "emissive"):
        pack_spritesheet_and_json(
            pass_name,
            frame_records,
            out_dir,
            args.frame_size,
            args.directions,
            emissive_scale=emissive_scale if pass_name == "emissive" else 1.0,
        )

    if not args.keep_temp:
        for pass_name in outputs:
            temp_dir = os.path.join(out_dir, f"frames_{pass_name}")
            if os.path.isdir(temp_dir):
                shutil.rmtree(temp_dir, ignore_errors=True)

    print(
        f"[STRIKEVECTOR Exporter] Exported {len(frame_records)} frames "
        f"(emissiveScale={emissive_scale:.2f}, numpy={HAS_NUMPY}) -> {out_dir}"
    )


if __name__ == "__main__":
    run_export()

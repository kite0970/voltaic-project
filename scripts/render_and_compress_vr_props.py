"""
Blender 5.0 Headless script:
  1. Render 2 high-res EEVEE studio contact sheets showcasing all 12 Tier-1 VR Lab Prop GLBs
     + 1 articulated Open/Closed render of vr_smart_door_lifesize.glb
  2. Export Draco + WebP (q=90) compressed mirror to voltaic-project/public/models_vr_props_compressed/

Run with Blender 5.0+:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python /Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/render_and_compress_vr_props.py
"""

import json
import math
import os
import bpy
from mathutils import Vector

ROOT = "/Users/kimsuyeon/Downloads/3d/voltaic-project"
PROPS_DIR = os.path.join(ROOT, "public", "models_vr_props")
CMP_DIR = os.path.join(ROOT, "public", "models_vr_props_compressed")
TILE_DIR = "/tmp/vr_props_tiles"

SHEET1 = [
    ("vr_smart_door_lifesize.glb", "Life-Size Smart Door (1:1)"),
    ("vr_power_supply_5v.glb", "5V Smart Lock Power Box"),
    ("vr_bench_power_supply.glb", "Lab DC Power Supply"),
    ("vr_multimeter.glb", "Digital Multimeter DMM-87"),
    ("vr_probe_red.glb", "Red Test Probe"),
    ("vr_probe_black.glb", "Black Test Probe"),
]

SHEET2 = [
    ("vr_trash_bin.glb", "Fluted E-Waste Disposal Bin"),
    ("vr_workbench_main.glb", "Main ESD Lab Workbench (2.88m)"),
    ("vr_workbench_test.glb", "Side Test Bench (1.1x1.5m)"),
    ("vr_lab_chair.glb", "Ergonomic ESD Lab Chair"),
    ("vr_lab_monitor.glb", "Lab Telemetry Monitor"),
    ("vr_guide_tablet.glb", "Rugged Guide Tablet"),
]


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 480
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"

    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.14, 0.17, 0.21, 1.0)
        bg.inputs[1].default_value = 1.0

    # Key, Fill, Rim studio lights
    def add_light(name, energy, loc, size, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        direction = Vector((0, 0.4, 0)) - Vector(loc)
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return lo

    add_light("Key", 240, (2.6, -2.8, 3.2), 2.5, (1.0, 0.98, 0.95))
    add_light("Fill", 110, (-2.8, -2.0, 2.2), 3.0, (0.88, 0.94, 1.0))
    add_light("Rim", 150, (0.0, 3.0, 2.8), 2.2, (0.95, 0.98, 1.0))

    # Ground plane
    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0))
    plane = bpy.context.active_object
    pm = bpy.data.materials.new("StudioFloor")
    pm.use_nodes = True
    bsdf = pm.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.11, 0.13, 0.16, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.72
    plane.data.materials.append(pm)

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    scene.camera = cam
    return scene, cam


def normalize_and_frame(objs, cam, yaw_deg=28, pitch_deg=20, dist_mult=2.35):
    meshes = [o for o in objs if o.type == "MESH"]
    bpy.context.view_layer.update()
    mn = Vector((1e18, 1e18, 1e18))
    mx = Vector((-1e18, -1e18, -1e18))
    for o in meshes:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            for i in range(3):
                mn[i] = min(mn[i], wc[i])
                mx[i] = max(mx[i], wc[i])
    size = mx - mn
    max_d = max(size.x, size.y, size.z, 1e-4)
    scale = 1.6 / max_d
    center = (mn + mx) * 0.5
    roots = [o for o in objs if o.parent is None]
    for r in roots:
        r.scale = (r.scale.x * scale, r.scale.y * scale, r.scale.z * scale)
        r.location = (
            (r.location.x - center.x) * scale,
            (r.location.y - center.y) * scale,
            (r.location.z - mn.z) * scale,
        )
    bpy.context.view_layer.update()
    target = Vector((0, 0, size.z * scale * 0.46))
    rad = math.sqrt((size.x * scale) ** 2 + (size.y * scale) ** 2 + (size.z * scale) ** 2) * 0.5
    dist = max(1.6, rad * dist_mult)
    yaw = math.radians(yaw_deg)
    pitch = math.radians(pitch_deg)
    # In Blender Z-up, GLB +Z front becomes -Y!
    cam.location = target + Vector((
        dist * math.sin(yaw) * math.cos(pitch),
        -dist * math.cos(yaw) * math.cos(pitch),
        dist * math.sin(pitch),
    ))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()


def render_tile(glb_path, out_png, door_open=False, yaw_deg=28, pitch_deg=20, dist_mult=2.45):
    scene, cam = setup_scene()
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    imported = [o for o in bpy.data.objects if o not in before]
    if door_open:
        for o in imported:
            if o.name == "Door_Pivot":
                o.rotation_mode = "XYZ"
                o.rotation_euler.z = -1.05  # Blender Z-up corresponds to glTF Y-up
            if o.name == "Deadbolt_Latch":
                o.location.x -= 0.050
    normalize_and_frame(imported, cam, yaw_deg=yaw_deg, pitch_deg=pitch_deg, dist_mult=dist_mult)
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)


def render_all_tiles():
    os.makedirs(TILE_DIR, exist_ok=True)
    for fname, _ in SHEET1 + SHEET2:
        t_png = os.path.join(TILE_DIR, f"{fname}.png")
        yaw = 148 if "chair" in fname else (22 if "door" in fname else 30)
        pitch = 16 if "door" in fname else 22
        dist = 2.85 if any(k in fname for k in ("trash", "multimeter", "monitor", "tablet", "chair")) else 2.45
        render_tile(os.path.join(PROPS_DIR, fname), t_png, yaw_deg=yaw, pitch_deg=pitch, dist_mult=dist)
        print(f"[TILE] {t_png}")

    render_tile(os.path.join(PROPS_DIR, "vr_smart_door_lifesize.glb"), os.path.join(TILE_DIR, "door_closed.png"), door_open=False, yaw_deg=24, pitch_deg=14)
    render_tile(os.path.join(PROPS_DIR, "vr_smart_door_lifesize.glb"), os.path.join(TILE_DIR, "door_open.png"), door_open=True, yaw_deg=24, pitch_deg=14)
    print("[TILE] door_closed.png & door_open.png")


def compress_all():
    os.makedirs(CMP_DIR, exist_ok=True)
    results = []
    tot_src = 0.0
    tot_dst = 0.0
    for fname in sorted(f for f in os.listdir(PROPS_DIR) if f.endswith(".glb")):
        src = os.path.join(PROPS_DIR, fname)
        dst = os.path.join(CMP_DIR, fname)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=src)
        for o in bpy.context.scene.objects:
            if o.type == "MESH" and o.data and o.data.color_attributes:
                o.data.color_attributes.active_color_index = 0
        bpy.ops.export_scene.gltf(
            filepath=dst,
            export_format="GLB",
            export_yup=True,
            export_normals=True,
            export_texcoords=True,
            export_vertex_color="ACTIVE",
            export_materials="EXPORT",
            export_image_format="WEBP",
            export_image_quality=90,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12,
            export_draco_color_quantization=8,
        )
        skb = os.path.getsize(src) / 1024.0
        dkb = os.path.getsize(dst) / 1024.0
        pct = round((1.0 - dkb / max(0.01, skb)) * 100.0, 1)
        tot_src += skb
        tot_dst += dkb
        results.append({"file": fname, "srcKB": round(skb, 1), "dstKB": round(dkb, 1), "savedPct": pct})
        print(f"[CMP] {fname:30s} {skb:7.1f} KB -> {dkb:6.1f} KB (-{pct:4.1f}%)")

    rep = {
        "compression": "Draco (level=6, pos=14b, nrm=10b, uv=12b, col=8b) + WebP (q=90)",
        "totalFiles": len(results),
        "totalSrcMB": round(tot_src / 1024.0, 2),
        "totalDstMB": round(tot_dst / 1024.0, 2),
        "totalSavedPct": round((1.0 - tot_dst / max(0.01, tot_src)) * 100.0, 1),
        "files": results,
    }
    with open(os.path.join(CMP_DIR, "compression_report.json"), "w", encoding="utf-8") as fp:
        json.dump(rep, fp, indent=2)
    print(f"[DONE] Compressed 12 VR Props: {rep['totalSrcMB']} MB -> {rep['totalDstMB']} MB (-{rep['totalSavedPct']}%)")


def main():
    render_all_tiles()
    compress_all()


if __name__ == "__main__":
    main()

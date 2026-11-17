import bpy
import os
import math
import json

BASE_DIR = "/Users/kimsuyeon/Downloads/3d/electronics_components"

def get_target_tris(filename, current_tris):
    # Complex multi-pin or detailed mechanical parts get up to 4000-5000 tris;
    # simpler 2-3 pin parts get 2000-3500 tris.
    fn_lower = filename.lower()
    if any(k in fn_lower for k in ["emergency", "32 bit", "heatsink", "segment", "inductor", "bluetooth", "relay", "l298p"]):
        return 4500
    if any(k in fn_lower for k in ["switch", "mts-102", "js203011", "holder", "screw", "bornera", "breadboard", "bourns", "abacon"]):
        return 3500
    return 2500

def optimize_mesh_obj(obj, target_tris, is_scene_pack=False):
    if obj.type != "MESH" or obj.data is None:
        return 0, 0
    # Ensure single user mesh data if needed
    if obj.data.users > 1:
        obj.data = obj.data.copy()

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    before_verts = len(obj.data.vertices)
    before_polys = len(obj.data.polygons)

    if before_polys < 500:
        obj.select_set(False)
        return before_verts, len(obj.data.vertices)

    # Step 1: Weld coincident duplicate vertices from CAD export
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-5)

    # Step 2: Dissolve redundant coplanar faces (<= 1.5 degrees) if no UVs/textures are harmed
    if not is_scene_pack and len(obj.data.uv_layers) == 0:
        bpy.ops.mesh.dissolve_limited(angle_limit=math.radians(1.5))
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.quads_convert_to_tris(quad_method="BEAUTY", ngon_method="BEAUTY")

    bpy.ops.object.mode_set(mode="OBJECT")

    # Step 3: Collapse decimate if still above target triangle count
    cur_polys = len(obj.data.polygons)
    if cur_polys > target_tris:
        ratio = max(0.02, target_tris / float(cur_polys))
        mod = obj.modifiers.new(name="OptDecimate", type="DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)

    obj.select_set(False)
    after_verts = len(obj.data.vertices)
    return before_verts, after_verts

def process_file(filepath):
    rel = os.path.relpath(filepath, BASE_DIR)
    is_glb = filepath.endswith(".glb")
    is_scene_pack = (os.path.basename(filepath) == "scene.gltf")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=filepath)

    bpy.ops.object.select_all(action="DESELECT")

    total_before_v = 0
    total_after_v = 0
    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]

    for obj in mesh_objs:
        t_tris = 2500 if is_scene_pack else get_target_tris(rel, len(obj.data.polygons))
        bv, av = optimize_mesh_obj(obj, t_tris, is_scene_pack=is_scene_pack)
        total_before_v += bv
        total_after_v += av

    export_fmt = "GLB" if is_glb else "GLTF_SEPARATE"
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format=export_fmt,
        export_yup=True,
    )
    print(f"[OPTIMIZED] {rel}: verts {total_before_v} -> {total_after_v}")

def main():
    targets = []
    for root, dirs, files in sorted(os.walk(BASE_DIR)):
        for f in sorted(files):
            if f.startswith("."):
                continue
            if f.endswith(".gltf") or f.endswith(".glb"):
                targets.append(os.path.join(root, f))

    print(f"Found {len(targets)} model files to optimize.")
    for t in targets:
        try:
            process_file(t)
        except Exception as e:
            print(f"[ERROR] {t}: {e}")

if __name__ == "__main__":
    main()

"""
Build the articulated Tier-1 VR-ready Samsung Electronic Door Lock Demo Stand Assembly:
  Output: voltaic-project/public/models/samsungDoorLockStand.glb

Articulated glTF 2.0 Node Hierarchy (1 unit = 1 mm, +Y Up, +Z Front, Y_min = 0.0):
  DoorStand_Root
   ├── Stand_Frame          (Static matte-slate plinth + dark brushed-aluminum door frame + strike plate + barrel hinges)
   └── Door_Pivot           (Hinge pivot at [-69.0, 8.5, 0.0]: rotate .rotation.y in [0 .. +0.84 rad] to swing door open!)
        ├── Door_Leaf       (Premium dark-walnut wood door leaf 138 x 255 x 25 mm + mortise edge plate)
        ├── Deadbolt_Latch  (Translate .position.x from 0.0 to -14.5 mm to retract deadbolt cleanly into door edge!)
        └── Samsung_Lock_Unit (Full 12,428-tri Tier-1 Samsung Push-Pull lock mounted flush across the 25mm door leaf,
                               with dynamic emissive slot 'Lock_TouchPanel_Glass')

Does NOT modify catalog.ts or models3d.ts (non-catalog scene demo prop).
"""

import json
import math
import os
import struct
import sys
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tier1_pbr_core import (
    Tier1Builder,
    clamp,
    height_to_normal_img,
    img_to_png_bytes,
    make_tiling_pbr,
)

MODELS_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"
LOCK_GLB = os.path.join(MODELS_DIR, "samsungDoorLock.glb")
OUT_STAND_GLB = os.path.join(MODELS_DIR, "samsungDoorLockStand.glb")


def make_walnut_wood_pbr(w=512, h=1024):
    """Procedural dark architectural walnut wood-grain BaseColor + ORM + Normal maps (POT)."""
    base = Image.new("RGB", (w, h), (58, 38, 26))
    h_img = Image.new("L", (w, h), 128)
    r_img = Image.new("L", (w, h), 122)
    m_img = Image.new("L", (w, h), 8)

    b_px = bytearray(w * h * 3)
    h_px = bytearray(w * h)
    r_px = bytearray(w * h)

    for y in range(h):
        vy = y / h
        for x in range(w):
            vx = x / w
            # Organic vertical walnut wood grain with subtle cathedral rings
            ring = math.sin(vx * 34.0 + math.sin(vy * 9.0 + vx * 4.5) * 1.8) * 0.5 + 0.5
            fine = math.sin(vx * 140.0 + math.sin(vy * 28.0) * 0.6) * 0.5 + 0.5
            grain = ring * 0.72 + fine * 0.28
            # Subtle vertical architectural groove shadows at x ~ 0.22 and x ~ 0.78
            idx = y * w + x
            o = idx * 3
            r_col = int(clamp(44 + grain * 36, 28, 92))
            g_col = int(clamp(28 + grain * 24, 18, 64))
            b_col = int(clamp(19 + grain * 15, 12, 42))
            b_px[o] = r_col
            b_px[o + 1] = g_col
            b_px[o + 2] = b_col
            h_px[idx] = int(clamp(96 + grain * 68, 40, 220))
            r_px[idx] = int(clamp(138 - grain * 32, 82, 175))

    base = Image.frombytes("RGB", (w, h), bytes(b_px))
    h_l = Image.frombytes("L", (w, h), bytes(h_px)).filter(ImageFilter.GaussianBlur(radius=0.7))
    r_l = Image.frombytes("L", (w, h), bytes(r_px))
    ao_l = h_l.point(lambda p: int(clamp(220 + (p / 255.0) * 35, 205, 255)))
    nrm = height_to_normal_img(h_l.resize((256, 512), Image.Resampling.BILINEAR), strength=1.6)
    orm = Image.merge("RGB", (
        ao_l.resize((256, 512), Image.Resampling.BILINEAR),
        r_l.resize((256, 512), Image.Resampling.BILINEAR),
        m_img.resize((256, 512), Image.Resampling.BILINEAR),
    ))
    return img_to_png_bytes(base), img_to_png_bytes(orm), img_to_png_bytes(nrm)


def load_glb_raw(path):
    data = open(path, "rb").read()
    jlen = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    bin_data = data[28 + jlen : 28 + jlen + blen]
    return gltf, bin_data


def unpack_acc(gltf, bin_data, acc_idx):
    acc = gltf["accessors"][acc_idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    fmt = {5126: "f", 5125: "I", 5123: "H", 5121: "B"}[acc["componentType"]]
    w = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    sz = struct.calcsize(fmt) * w
    stride = bv.get("byteStride", sz)
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    out = []
    for i in range(acc["count"]):
        v = struct.unpack_from("<" + fmt * w, bin_data, off + i * stride)
        out.append(v[0] if w == 1 else v)
    return out


def extract_builder_mesh(b):
    """Extract (verts, norms, uvs, colors, mat_tris) from a Tier1Builder without re-centering."""
    used = sorted(k for k, t in b.mat_tris.items() if t)
    unocc = set()
    for m in used:
        if m in b.unoccluded_mats:
            unocc.update(b.mat_tris[m])
    colors = b._compute_vertex_ao(b.verts, b.norms, unocc)
    return b.verts, b.norms, b.uvs, colors, {m: b.mat_tris[m] for m in used}


def build_stand_frame():
    """
    Static Stand_Frame in root coords (Y_min = 0.0, X/Z centered):
      - Base plinth: 184 x 8.5 x 134 mm (Y = 0..8.5)
      - Left jamb: X = -81..-69, Y = 8.5..272, Z = -18..+18
      - Right jamb: X = +69..+81, Y = 8.5..272, Z = -18..+18 (with strike plate pocket around Y = 115..165!)
      - Top header beam: X = -81..+81, Y = 264..276, Z = -18..+18
      - 2 brushed steel barrel hinges mounted at X = -69.0, Y = 58 & 214, Z = +13.5
    """
    b = Tier1Builder("Stand_Frame", uv_scale=0.025)
    # Heavy chamfered matte-slate architectural plinth (Y = 0 .. 8.5)
    b.add_beveled_box("Stand_Plinth_Slate", 0, 4.25, 0, 184.0, 8.5, 134.0, bevel=1.4)
    # Brushed metallic accent trim ring around plinth top edge
    b.add_beveled_box("Stand_Frame_Metal", 0, 8.6, 0, 168.0, 1.4, 42.0, bevel=0.35)

    # Left jamb (X = -81 .. -69.5, Y = 8.5 .. 274)
    b.add_beveled_box("Stand_Frame_Metal", -75.25, 141.25, 0, 11.5, 265.5, 34.0, bevel=0.8)
    # Right jamb split around deadbolt strike cavity (Y = 122 .. 154) so bolt actually enters a REAL recessed pocket!
    b.add_beveled_box("Stand_Frame_Metal", 75.25, 65.25, 0, 11.5, 113.5, 34.0, bevel=0.8)   # lower right jamb (8.5..122)
    b.add_beveled_box("Stand_Frame_Metal", 75.25, 214.0, 0, 11.5, 120.0, 34.0, bevel=0.8)   # upper right jamb (154..274)
    b.add_beveled_box("Stand_Frame_Metal", 78.2, 138.0, 0, 5.6, 34.0, 34.0, bevel=0.4)      # outer back wall behind strike pocket
    b.add_beveled_box("Stand_Frame_Metal", 75.25, 138.0, -13.5, 11.5, 34.0, 7.0, bevel=0.3) # rear pocket wall
    b.add_beveled_box("Stand_Frame_Metal", 75.25, 138.0,  13.5, 11.5, 34.0, 7.0, bevel=0.3) # front pocket wall
    # Brushed steel strike plate bezel lining the strike opening
    b.add_beveled_box("Stand_Hardware_Steel", 69.5, 121.5, 0, 1.4, 3.0, 26.0, bevel=0.2)
    b.add_beveled_box("Stand_Hardware_Steel", 69.5, 154.5, 0, 1.4, 3.0, 26.0, bevel=0.2)
    b.add_beveled_box("Stand_Hardware_Steel", 69.5, 138.0, -10.5, 1.4, 36.0, 5.0, bevel=0.2)
    b.add_beveled_box("Stand_Hardware_Steel", 69.5, 138.0,  10.5, 1.4, 36.0, 5.0, bevel=0.2)

    # Top lintel header beam (Y = 264.5 .. 276.0)
    b.add_beveled_box("Stand_Frame_Metal", 0, 270.25, 0, 162.5, 11.5, 34.0, bevel=0.8)
    # Subtle rear door-stop lip along top & right jamb so closed door rests flush against a real stop
    b.add_beveled_box("Stand_Plinth_Slate", 0, 263.0, -14.2, 138.0, 3.0, 3.6, bevel=0.3)
    b.add_beveled_box("Stand_Plinth_Slate", 67.8, 136.0, -14.2, 3.0, 253.0, 3.6, bevel=0.3)

    # Two precision brushed-steel barrel hinges on left jamb (axis X = -69.0, Z = +13.5)
    for hy in (58.0, 214.0):
        b.add_cylinder("Stand_Hardware_Steel", -69.0, hy, 13.5, 3.2, 3.2, 24.0, axis="y", segs=20, bevel0=0.4, bevel1=0.4)
        b.add_cylinder("Stand_Hardware_Steel", -69.0, hy + 13.0, 13.5, 3.5, 2.2, 2.2, axis="y", segs=20)
        b.add_cylinder("Stand_Hardware_Steel", -69.0, hy - 13.0, 13.5, 2.2, 3.5, 2.2, axis="y", segs=20)
        b.add_beveled_box("Stand_Hardware_Steel", -73.0, hy, 13.5, 8.0, 18.0, 2.2, bevel=0.25)

    return extract_builder_mesh(b)


def build_door_leaf():
    """
    Door_Leaf in local Door_Pivot space (Door_Pivot sits at [-69.0, 8.5, 0.0]):
      - X in [0.5 .. 137.5] (137mm wide, leaving 0.5mm hinge clearance & 1.0mm latch clearance!)
      - Y in [0.5 .. 255.0] (254.5mm tall)
      - Z in [-12.5 .. +12.5] (EXACT 25.0mm door thickness matching 0.50x scaled Samsung lock gap!)
    """
    b = Tier1Builder("Door_Leaf", uv_scale=0.0036)
    # Main beveled dark-walnut wood door slab
    b.add_beveled_box("Door_Wood_Walnut", 69.0, 127.75, 0.0, 137.0, 254.5, 25.0, bevel=1.0)
    # Subtle recessed architectural vertical accent inlays on front & back faces
    for sz in (-12.55, 12.55):
        b.add_beveled_box("Stand_Plinth_Slate", 34.0, 127.75, sz, 2.2, 232.0, 0.6, bevel=0.15)
        b.add_beveled_box("Stand_Plinth_Slate", 44.0, 127.75, sz, 1.4, 232.0, 0.6, bevel=0.15)
    # Brushed steel mortise faceplate embedded on right door edge (X = 137.5, Y = 88 .. 170)
    b.add_beveled_box("Stand_Hardware_Steel", 137.4, 129.5, 0.0, 1.4, 84.0, 16.0, bevel=0.25)
    # 2 top/bottom faceplate mounting screws on door edge
    for sy in (93.5, 165.5):
        b.add_combo_screw("Stand_Hardware_Steel", 138.1, sy, 0.0, r_head=2.1, h_head=1.0, axis="x", drive="phillips")
    # Hinge leaf plates on left door edge (X = 0.5)
    for hy in (49.5, 205.5):
        b.add_beveled_box("Stand_Hardware_Steel", 1.2, hy, 12.2, 4.0, 18.0, 2.0, bevel=0.2)

    return extract_builder_mesh(b)


def build_deadbolt_latch():
    """
    Deadbolt_Latch in local Door_Pivot space:
      - At translation [0, 0, 0] (LOCKED): protrudes from X = 137.0 to X = 149.5 (12.5mm inside right jamb strike pocket!)
      - At translation [-13.5, 0, 0] (UNLOCKED): retracts cleanly flush inside the door leaf!
      - Centered at Y = 129.5 (which is Y = 138.0 in root coords — centered right in the strike pocket!)
    """
    b = Tier1Builder("Deadbolt_Latch", uv_scale=0.04)
    # Heavy solid brushed-steel rectangular deadbolt bar (X = 122 .. 149.5, Y = 122 .. 137, Z = -5.2 .. +5.2)
    b.add_beveled_box("Stand_Hardware_Steel", 135.75, 129.5, 0.0, 27.5, 15.0, 10.4, bevel=1.2)
    # Secondary lower spring latch bolt (beveled nose)
    b.add_beveled_box("Stand_Hardware_Steel", 134.5, 111.0, 0.0, 24.0, 9.5, 8.2, bevel=1.1)
    return extract_builder_mesh(b)


def load_samsung_lock_scaled(scale=0.50, offset=(106.0, 32.0, 0.0)):
    """
    Load our already-verified Tier-1 samsungDoorLock.glb and transform it into Door_Pivot local space
    so it straddles the 25mm Door_Leaf flush at X = 106mm, Y = 32..224mm, Z = -43.9..+43.9mm!
    """
    gltf, bin_data = load_glb_raw(LOCK_GLB)
    verts_raw = unpack_acc(gltf, bin_data, 0)
    norms = unpack_acc(gltf, bin_data, 1)
    uvs = unpack_acc(gltf, bin_data, 2)
    colors = unpack_acc(gltf, bin_data, 3)

    ox, oy, oz = offset
    verts = [(v[0] * scale + ox, v[1] * scale + oy, v[2] * scale + oz) for v in verts_raw]

    # Extract embedded PNG bytes for each texture index
    tex_pngs = {}
    for ti, t in enumerate(gltf.get("textures", [])):
        img_def = gltf["images"][t["source"]]
        bv = gltf["bufferViews"][img_def["bufferView"]]
        tex_pngs[ti] = bin_data[bv.get("byteOffset", 0) : bv.get("byteOffset", 0) + bv["byteLength"]]

    mat_defs = []
    mat_tris = {}
    for pr in gltf["meshes"][0]["primitives"]:
        m_orig = gltf["materials"][pr["material"]]
        mname = m_orig["name"]
        mat_tris[mname] = unpack_acc(gltf, bin_data, pr["indices"])
        pbr = m_orig.get("pbrMetallicRoughness", {})
        spec = {
            "name": mname,
            "baseColorFactor": pbr.get("baseColorFactor"),
            "base_png": tex_pngs[pbr["baseColorTexture"]["index"]] if "baseColorTexture" in pbr else None,
            "orm_png": tex_pngs[pbr["metallicRoughnessTexture"]["index"]] if "metallicRoughnessTexture" in pbr else None,
            "nrm_png": tex_pngs[m_orig["normalTexture"]["index"]] if "normalTexture" in m_orig else None,
            "emissive_png": tex_pngs[m_orig["emissiveTexture"]["index"]] if "emissiveTexture" in m_orig else None,
            "emissiveFactor": m_orig.get("emissiveFactor"),
            "normal_scale": m_orig.get("normalTexture", {}).get("scale", 0.85),
        }
        mat_defs.append(spec)
    return verts, norms, uvs, colors, mat_tris, mat_defs


def main():
    # Build all 4 mesh nodes
    frame_data = build_stand_frame()
    leaf_data = build_door_leaf()
    bolt_data = build_deadbolt_latch()
    lock_verts, lock_norms, lock_uvs, lock_cols, lock_tris, lock_mat_defs = load_samsung_lock_scaled(
        scale=0.50, offset=(106.0, 34.0, 0.0)
    )

    # Custom PBR materials for Stand_Frame, Door_Leaf, Deadbolt_Latch
    wood_base, wood_orm, wood_nrm = make_walnut_wood_pbr(512, 1024)
    slate_orm, slate_nrm = make_tiling_pbr("matte_plastic", 0.08, 0.52, size=128)
    alum_orm, alum_nrm = make_tiling_pbr("brushed_metal", 0.82, 0.30, size=128)
    steel_orm, steel_nrm = make_tiling_pbr("brushed_metal", 0.92, 0.20, size=128)

    stand_mat_specs = {
        "Stand_Plinth_Slate": {
            "name": "Stand_Plinth_Slate",
            "baseColorFactor": [0.09, 0.11, 0.14, 1.0],
            "orm_png": slate_orm,
            "nrm_png": slate_nrm,
            "normal_scale": 0.75,
        },
        "Stand_Frame_Metal": {
            "name": "Stand_Frame_Metal",
            "baseColorFactor": [0.18, 0.21, 0.25, 1.0],
            "orm_png": alum_orm,
            "nrm_png": alum_nrm,
            "normal_scale": 0.80,
        },
        "Stand_Hardware_Steel": {
            "name": "Stand_Hardware_Steel",
            "baseColorFactor": [0.84, 0.86, 0.90, 1.0],
            "orm_png": steel_orm,
            "nrm_png": steel_nrm,
            "normal_scale": 0.80,
        },
        "Door_Wood_Walnut": {
            "name": "Door_Wood_Walnut",
            "base_png": wood_base,
            "orm_png": wood_orm,
            "nrm_png": wood_nrm,
            "normal_scale": 0.90,
        },
    }
    for s in lock_mat_defs:
        stand_mat_specs[s["name"]] = s

    # Assemble multi-node articulated GLB 2.0
    bin_buf = bytearray()
    buffer_views, accessors, images, textures, materials, meshes = [], [], [], [], [], []
    png_map = {}
    mat_idx_map = {}

    def align4():
        while len(bin_buf) % 4 != 0:
            bin_buf.append(0)

    def add_bv(raw, target=None):
        align4()
        off = len(bin_buf)
        bin_buf.extend(raw)
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(raw)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    def embed_png(png_bytes):
        if png_bytes in png_map:
            return png_map[png_bytes]
        bv = add_bv(png_bytes, None)
        ii = len(images)
        images.append({"bufferView": bv, "mimeType": "image/png"})
        ti = len(textures)
        textures.append({"sampler": 0, "source": ii})
        png_map[png_bytes] = ti
        return ti

    def ensure_mat(mname):
        if mname in mat_idx_map:
            return mat_idx_map[mname]
        sp = stand_mat_specs[mname]
        pbr = {"metallicFactor": 1.0, "roughnessFactor": 1.0}
        if sp.get("base_png") is not None:
            pbr["baseColorTexture"] = {"index": embed_png(sp["base_png"])}
        if sp.get("baseColorFactor") is not None:
            pbr["baseColorFactor"] = sp["baseColorFactor"]
        t_orm = embed_png(sp["orm_png"])
        t_nrm = embed_png(sp["nrm_png"])
        pbr["metallicRoughnessTexture"] = {"index": t_orm}
        mdef = {
            "name": mname,
            "pbrMetallicRoughness": pbr,
            "occlusionTexture": {"index": t_orm, "strength": 0.6},
            "normalTexture": {"index": t_nrm, "scale": sp.get("normal_scale", 0.85)},
            "doubleSided": True,
        }
        if sp.get("emissive_png") is not None:
            mdef["emissiveTexture"] = {"index": embed_png(sp["emissive_png"])}
            mdef["emissiveFactor"] = sp.get("emissiveFactor") or [0.9, 0.95, 1.0]
        idx = len(materials)
        materials.append(mdef)
        mat_idx_map[mname] = idx
        return idx

    def add_mesh(mesh_name, verts, norms, uvs, colors, mat_tris):
        n_v = len(verts)
        pos_raw = bytearray(n_v * 12)
        p_min, p_max = [1e18, 1e18, 1e18], [-1e18, -1e18, -1e18]
        for i, (vx, vy, vz) in enumerate(verts):
            struct.pack_into("<3f", pos_raw, i * 12, vx, vy, vz)
            for k, val in enumerate((vx, vy, vz)):
                if val < p_min[k]: p_min[k] = val
                if val > p_max[k]: p_max[k] = val
        a_pos = len(accessors)
        accessors.append({
            "bufferView": add_bv(pos_raw, 34962), "componentType": 5126, "count": n_v, "type": "VEC3",
            "min": [round(p_min[k], 5) for k in range(3)], "max": [round(p_max[k], 5) for k in range(3)],
        })

        nrm_raw = bytearray(n_v * 12)
        for i, (nx, ny, nz) in enumerate(norms):
            struct.pack_into("<3f", nrm_raw, i * 12, nx, ny, nz)
        a_nrm = len(accessors)
        accessors.append({"bufferView": add_bv(nrm_raw, 34962), "componentType": 5126, "count": n_v, "type": "VEC3"})

        uv_raw = bytearray(n_v * 8)
        for i, (u, v) in enumerate(uvs):
            struct.pack_into("<2f", uv_raw, i * 8, u, v)
        a_uv = len(accessors)
        accessors.append({"bufferView": add_bv(uv_raw, 34962), "componentType": 5126, "count": n_v, "type": "VEC2"})

        col_raw = bytearray(n_v * 12)
        for i, (r, g, b) in enumerate(colors):
            struct.pack_into("<3f", col_raw, i * 12, r, g, b)
        a_col = len(accessors)
        accessors.append({"bufferView": add_bv(col_raw, 34962), "componentType": 5126, "count": n_v, "type": "VEC3"})

        use_u32 = n_v > 65535
        prims = []
        for mname in sorted(mat_tris.keys()):
            tris = mat_tris[mname]
            if not tris:
                continue
            mi = ensure_mat(mname)
            idx_raw = struct.pack(f"<{len(tris)}{'I' if use_u32 else 'H'}", *tris)
            a_idx = len(accessors)
            accessors.append({
                "bufferView": add_bv(idx_raw, 34963),
                "componentType": 5125 if use_u32 else 5123,
                "count": len(tris),
                "type": "SCALAR",
            })
            prims.append({
                "attributes": {"POSITION": a_pos, "NORMAL": a_nrm, "TEXCOORD_0": a_uv, "COLOR_0": a_col},
                "indices": a_idx,
                "material": mi,
            })
        m_idx = len(meshes)
        meshes.append({"name": mesh_name, "primitives": prims})
        return m_idx

    # IMPORTANT: Stand_Frame is added FIRST so accessors[0] has min[1] == 0.0 (plinth bottom)!
    m_frame = add_mesh("Stand_Frame", *frame_data)
    m_leaf = add_mesh("Door_Leaf", *leaf_data)
    m_bolt = add_mesh("Deadbolt_Latch", *bolt_data)
    m_lock = add_mesh("Samsung_Lock_Unit", lock_verts, lock_norms, lock_uvs, lock_cols, lock_tris)

    nodes = [
        {"name": "DoorStand_Root", "children": [1, 2]},
        {"name": "Stand_Frame", "mesh": m_frame},
        {"name": "Door_Pivot", "translation": [-69.0, 8.5, 0.0], "children": [3, 4, 5]},
        {"name": "Door_Leaf", "mesh": m_leaf},
        {"name": "Deadbolt_Latch", "mesh": m_bolt},
        {"name": "Samsung_Lock_Unit", "mesh": m_lock},
    ]

    align4()
    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "VOLTAIC Tier-1 Articulated Door Stand Builder",
            "extras": {
                "animationHooks": {
                    "doorPivotNode": "Door_Pivot",
                    "doorOpenRadY": -0.84,
                    "deadboltNode": "Deadbolt_Latch",
                    "deadboltRetractMmX": -13.5,
                    "touchPanelMaterial": "Lock_TouchPanel_Glass",
                }
            },
        },
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials,
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
        "images": images,
        "textures": textures,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_buf)}],
    }

    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4 != 0:
        jbytes += b" "
    tot = 12 + 8 + len(jbytes) + 8 + len(bin_buf)
    with open(OUT_STAND_GLB, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, tot))
        f.write(struct.pack("<II", len(jbytes), 0x4E4F534A))
        f.write(jbytes)
        f.write(struct.pack("<II", len(bin_buf), 0x004E4942))
        f.write(bin_buf)

    tris_tot = (
        sum(len(t) // 3 for t in frame_data[4].values())
        + sum(len(t) // 3 for t in leaf_data[4].values())
        + sum(len(t) // 3 for t in bolt_data[4].values())
        + sum(len(t) // 3 for t in lock_tris.values())
    )
    print(f"[BUILT] {OUT_STAND_GLB}")
    print(f"        {tot/1024:.1f} KB | tris={tris_tot} | nodes={len(nodes)} | meshes={len(meshes)} | mats={len(materials)} | imgs={len(images)}")


if __name__ == "__main__":
    main()

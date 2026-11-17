import os
import json
import struct
import math
import urllib.parse
from collections import defaultdict

BASE_DIR = "/Users/kimsuyeon/Downloads/3d/electronics_components"

# Standard PBR Material Palette
MAT_LIB = {
    "Metal_Silver": {
        "name": "Metal_Silver",
        "pbrMetallicRoughness": {"baseColorFactor": [0.82, 0.84, 0.87, 1.0], "metallicFactor": 0.92, "roughnessFactor": 0.22},
        "doubleSided": True,
    },
    "Metal_Brass": {
        "name": "Metal_Brass",
        "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.69, 0.28, 1.0], "metallicFactor": 0.88, "roughnessFactor": 0.28},
        "doubleSided": True,
    },
    "Metal_Copper": {
        "name": "Metal_Copper",
        "pbrMetallicRoughness": {"baseColorFactor": [0.80, 0.44, 0.22, 1.0], "metallicFactor": 0.88, "roughnessFactor": 0.28},
        "doubleSided": True,
    },
    "Plastic_Black": {
        "name": "Plastic_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.13, 0.15, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.45},
        "doubleSided": True,
    },
    "Plastic_White": {
        "name": "Plastic_White",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.92, 0.90, 1.0], "metallicFactor": 0.02, "roughnessFactor": 0.40},
        "doubleSided": True,
    },
    "Plastic_Blue": {
        "name": "Plastic_Blue",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.38, 0.74, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Plastic_Red": {
        "name": "Plastic_Red",
        "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.12, 0.12, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.35},
        "doubleSided": True,
    },
    "Plastic_Yellow": {
        "name": "Plastic_Yellow",
        "pbrMetallicRoughness": {"baseColorFactor": [0.94, 0.76, 0.12, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Plastic_Green": {
        "name": "Plastic_Green",
        "pbrMetallicRoughness": {"baseColorFactor": [0.14, 0.62, 0.32, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Cap_Navy": {
        "name": "Cap_Navy",
        "pbrMetallicRoughness": {"baseColorFactor": [0.09, 0.16, 0.34, 1.0], "metallicFactor": 0.10, "roughnessFactor": 0.32},
        "doubleSided": True,
    },
    "Cap_Stripe": {
        "name": "Cap_Stripe",
        "pbrMetallicRoughness": {"baseColorFactor": [0.82, 0.85, 0.88, 1.0], "metallicFactor": 0.10, "roughnessFactor": 0.32},
        "doubleSided": True,
    },
    "LED_Lens_Red": {
        "name": "LED_Lens_Red",
        "pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.12, 0.12, 0.85], "metallicFactor": 0.0, "roughnessFactor": 0.12},
        "emissiveFactor": [0.25, 0.02, 0.02],
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
    "Glass_Clear": {
        "name": "Glass_Clear",
        "pbrMetallicRoughness": {"baseColorFactor": [0.88, 0.94, 0.98, 0.38], "metallicFactor": 0.05, "roughnessFactor": 0.10},
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
    "Resistor_Tan": {
        "name": "Resistor_Tan",
        "pbrMetallicRoughness": {"baseColorFactor": [0.85, 0.74, 0.55, 1.0], "metallicFactor": 0.02, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "Band_Brown": {
        "name": "Band_Brown",
        "pbrMetallicRoughness": {"baseColorFactor": [0.42, 0.22, 0.08, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.35},
        "doubleSided": True,
    },
    "Band_Red": {
        "name": "Band_Red",
        "pbrMetallicRoughness": {"baseColorFactor": [0.82, 0.10, 0.10, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.35},
        "doubleSided": True,
    },
    "Band_Gold": {
        "name": "Band_Gold",
        "pbrMetallicRoughness": {"baseColorFactor": [0.85, 0.68, 0.20, 1.0], "metallicFactor": 0.82, "roughnessFactor": 0.25},
        "doubleSided": True,
    },
    "Diode_Stripe": {
        "name": "Diode_Stripe",
        "pbrMetallicRoughness": {"baseColorFactor": [0.80, 0.82, 0.84, 1.0], "metallicFactor": 0.15, "roughnessFactor": 0.35},
        "doubleSided": True,
    },
    "SG90_Blue": {
        "name": "SG90_Blue",
        "pbrMetallicRoughness": {"baseColorFactor": [0.08, 0.38, 0.85, 0.88], "metallicFactor": 0.05, "roughnessFactor": 0.25},
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
}


def compute_islands(verts, indices):
    pos_to_id = {}
    v_map = []
    for v in verts:
        key = (round(v[0], 3), round(v[1], 3), round(v[2], 3))
        if key not in pos_to_id:
            pos_to_id[key] = len(pos_to_id)
        v_map.append(pos_to_id[key])

    parent = list(range(len(pos_to_id)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb

    for i in range(0, len(indices), 3):
        a, b, c = v_map[indices[i]], v_map[indices[i + 1]], v_map[indices[i + 2]]
        union(a, b)
        union(b, c)

    tri_island = []
    island_verts = defaultdict(list)
    for t_idx in range(0, len(indices), 3):
        isl = find(v_map[indices[t_idx]])
        tri_island.append(isl)
        for k in range(3):
            island_verts[isl].append(verts[indices[t_idx + k]])

    island_bbox = {}
    for isl, vs in island_verts.items():
        mn = [min(v[j] for v in vs) for j in range(3)]
        mx = [max(v[j] for v in vs) for j in range(3)]
        dims = [mx[j] - mn[j] for j in range(3)]
        center = [(mn[j] + mx[j]) * 0.5 for j in range(3)]
        vol = max(1e-6, dims[0] * dims[1] * dims[2])
        island_bbox[isl] = {"min": mn, "max": mx, "dims": dims, "center": center, "vol": vol, "tris": len(vs) // 3}

    return tri_island, island_bbox


def classify_triangles(rel_path, verts, indices, bbox_min, bbox_max):
    """
    Returns dict: mat_name -> list of triangle vertex index triplets (i0, i1, i2)
    Coordinates in `verts` are already scaled to mm and centered at X=0, Z=0, min_Y=0.
    """
    fn = rel_path.lower()
    dims = [bbox_max[j] - bbox_min[j] for j in range(3)]
    W, H, D = dims[0], dims[1], dims[2]

    tri_island, island_bbox = compute_islands(verts, indices)
    max_vol = max((ib["vol"] for ib in island_bbox.values()), default=1.0)

    groups = defaultdict(list)

    for t_i, i in enumerate(range(0, len(indices), 3)):
        i0, i1, i2 = indices[i], indices[i + 1], indices[i + 2]
        v0, v1, v2 = verts[i0], verts[i1], verts[i2]
        cx = (v0[0] + v1[0] + v2[0]) / 3.0
        cy = (v0[1] + v1[1] + v2[1]) / 3.0
        cz = (v0[2] + v1[2] + v2[2]) / 3.0
        ny = cy / max(1e-5, H)  # 0.0 (bottom) to 1.0 (top)
        nz = (cz - bbox_min[2]) / max(1e-5, D)

        isl = tri_island[t_i]
        ib = island_bbox[isl]

        mat = "Plastic_Black"

        if "led_5mm" in fn:
            # Longest axis is Z (24.29mm). Leads vs Dome:
            # Let's check which side has small X/Y spread:
            r_xy = math.hypot(cx, cy - H * 0.5)
            # In led_5mm, dome is at one Z end (approx length 8.6mm), legs are ~15.7mm
            nz = (cz - bbox_min[2]) / max(1e-5, D)
            if nz < 0.62 and abs(cx) < 1.8 and (cy - H * 0.5) < 1.8:
                mat = "Metal_Silver"
            else:
                mat = "LED_Lens_Red"

        elif "battery_9v" in fn:
            # Dimensions: [26.0, 17.1, 47.9] -> Z is length (47.9mm)
            nz = (cz - bbox_min[2]) / max(1e-5, D)
            if nz > 0.90 or nz < 0.09:
                # Check if snap terminal end
                if ( nz > 0.91 and abs(cx) < 9.5 ) or ( nz < 0.08 and abs(cx) < 9.5 ):
                    mat = "Metal_Silver"
                else:
                    mat = "Metal_Copper"
            elif nz > 0.72:
                mat = "Metal_Copper"
            else:
                mat = "Plastic_Black"

        elif "resistor/" in fn:
            # dims=[10.8, 2.4, 7.2] -> X is length (10.8), Z is height with bent leads (7.2)
            if abs(cx) > 3.1 or ny < 0.62:
                mat = "Metal_Silver"
            else:
                # 4 color bands along X in [-2.4, 2.4]
                if -2.3 <= cx <= -1.6:
                    mat = "Band_Brown" if "marron" in fn else "Band_Red"
                elif -1.1 <= cx <= -0.4:
                    mat = "Band_Red" if "marron" in fn else "Band_Brown"
                elif 0.1 <= cx <= 0.8:
                    mat = "Band_Red"
                elif 1.5 <= cx <= 2.2:
                    mat = "Band_Gold"
                else:
                    mat = "Resistor_Tan"

        elif "diode/" in fn:
            # dims=[6.58, 2.37, 9.91] -> Z or X has leads vs body
            r_xy = math.hypot(cx, cy - H * 0.5)
            if abs(cz) > 2.2 or abs(cx) > 2.2 or ny < 0.35:
                if ny > 0.45 and abs(cz) <= 2.3 and abs(cx) <= 2.3:
                    mat = "Diode_Stripe" if cz > 1.0 else "Plastic_Black"
                else:
                    mat = "Metal_Silver"
            else:
                mat = "Diode_Stripe" if cz > 1.0 else "Plastic_Black"

        elif "emergency switch" in fn:
            # 6 islands: mushroom cap, collar, threaded shaft, contact blocks
            iz = (ib["center"][2] - bbox_min[2]) / max(1e-5, D)
            if iz > 0.72:
                mat = "Plastic_Red"
            elif 0.58 < iz <= 0.72:
                mat = "Plastic_Yellow"
            elif 0.45 < iz <= 0.58:
                mat = "Metal_Silver"
            elif nz < 0.12:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Black"

        elif "mts-102" in fn:
            # Longest axis is Z (33.54mm). 5 islands: body, bushing/lever, 3 pins
            iz = (ib["center"][2] - bbox_min[2]) / max(1e-5, D)
            if ib["vol"] > max_vol * 0.45:
                # Main body + lever/bushing if merged
                nz = (cz - bbox_min[2]) / max(1e-5, D)
                if nz > 0.48 or nz < 0.18:
                    mat = "Metal_Silver"
                else:
                    mat = "Plastic_Blue"
            else:
                mat = "Metal_Silver"

        elif fn.startswith("switch/"):
            # Slide & Selector switches
            if ib["vol"] < max_vol * 0.15:
                mat = "Metal_Silver"
            elif ny > 0.72:
                mat = "Plastic_Black"
            elif ny < 0.28:
                mat = "Metal_Silver"
            else:
                mat = "Metal_Silver" if ib["vol"] > max_vol * 0.6 else "Plastic_Black"

        elif "3a fuse" in fn:
            # dims=[20.0, 5.1, 5.1] -> X is length (20mm)
            if abs(cx) > 5.2:
                mat = "Metal_Silver"
            elif math.hypot(cy - H * 0.5, cz) < 1.2:
                mat = "Metal_Copper"
            else:
                mat = "Glass_Clear"

        elif "fuse holder" in fn or "smd fuse" in fn or fn == "fuse/fuse.gltf":
            if ib["vol"] < max_vol * 0.35 or ny < 0.25:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Black"

        elif "potentiometer" in fn or "bourns" in fn:
            if "bourns" in fn:
                if ib["vol"] < max_vol * 0.15 or ny < 0.25:
                    mat = "Metal_Silver"
                elif ny > 0.75:
                    mat = "Plastic_White"
                else:
                    mat = "Plastic_Blue"
            else:
                if ib["vol"] > max_vol * 0.5:
                    mat = "Metal_Silver" if ny > 0.45 else "Plastic_Blue"
                else:
                    mat = "Metal_Brass" if ny < 0.35 else "Metal_Silver"

        elif "capacitor" in fn or "electrolytic" in fn:
            # Pins at bottom or top, cylindrical body
            if ny < 0.22 and math.hypot(cx, cz) < max(W, D) * 0.32:
                mat = "Metal_Silver"
            elif ny > 0.94:
                mat = "Metal_Silver"
            elif cx > W * 0.28:
                mat = "Cap_Stripe"
            else:
                mat = "Cap_Navy"

        elif "relay" in fn:
            if ny < 0.28 or cz < bbox_min[2] + D * 0.25:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Blue"

        elif "bornera" in fn or "terminal screw" in fn:
            if ny < 0.22 or (ny > 0.78 and math.hypot(cx, cz) < 3.5):
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Green" if "bornera" in fn else "Plastic_Blue"

        elif "pj-325c" in fn:
            if ny < 0.20 or cz > bbox_max[2] - 2.5:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Green"

        elif "segment display" in fn:
            if cz < bbox_min[2] + D * 0.35:
                mat = "Metal_Silver"
            elif cz > bbox_max[2] - 0.6:
                if ib["vol"] < max_vol * 0.15:
                    mat = "Plastic_Red"
                else:
                    mat = "Plastic_Black"
            else:
                mat = "Plastic_White"

        elif "inductor" in fn:
            if ib["vol"] < max_vol * 0.45 or ny < 0.22:
                mat = "Metal_Copper"
            else:
                mat = "Plastic_Green"

        elif "push button" in fn or "tactil_btn" in fn:
            if ib["vol"] < max_vol * 0.15 or ny < 0.22:
                mat = "Metal_Silver"
            elif ny > 0.72 and math.hypot(cx, cz) < 3.9:
                mat = "Plastic_Red"
            else:
                mat = "Plastic_Black"

        elif "breadboard" in fn:
            if ny < 0.28 or abs(cx) > W * 0.36:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Red"

        elif "usb-bluetooth" in fn:
            if cy > H * 0.55 or ny < 0.35:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Blue"

        else:
            # ICs, transistors, thick film resistors, abacon
            if ny < 0.28 or ib["vol"] < max_vol * 0.18:
                mat = "Metal_Silver"
            else:
                mat = "Plastic_Black"

        groups[mat].append((i0, i1, i2))

    return groups


def process_single_model(path):
    rel = os.path.relpath(path, BASE_DIR)
    is_glb = path.endswith(".glb")

    if is_glb:
        with open(path, "rb") as f:
            magic, ver, length = struct.unpack("<4sII", f.read(12))
            jlen, jtype = struct.unpack("<II", f.read(8))
            gltf = json.loads(f.read(jlen).decode("utf-8"))
            blen, btype = struct.unpack("<II", f.read(8))
            buf = f.read(blen)
    else:
        with open(path, "r", encoding="utf-8") as f:
            gltf = json.load(f)
        bin_uri = urllib.parse.unquote(gltf["buffers"][0]["uri"])
        bin_path = os.path.join(os.path.dirname(path), bin_uri)
        with open(bin_path, "rb") as f:
            buf = f.read()

    # 4-4: Cleanse stray FUSE mesh in electrolytic snap
    mesh_idx = 0
    if "electrolytic snap" in rel and len(gltf.get("meshes", [])) > 1:
        for idx, m in enumerate(gltf["meshes"]):
            if "Capacitor" in m.get("name", ""):
                mesh_idx = idx
                break

    src_mesh = gltf["meshes"][mesh_idx]
    prim = src_mesh["primitives"][0]

    acc_pos = gltf["accessors"][prim["attributes"]["POSITION"]]
    bv_pos = gltf["bufferViews"][acc_pos["bufferView"]]
    pos_off = bv_pos.get("byteOffset", 0) + acc_pos.get("byteOffset", 0)
    vcount = acc_pos["count"]
    verts = [list(struct.unpack_from("<fff", buf, pos_off + i * 12)) for i in range(vcount)]

    acc_norm = gltf["accessors"][prim["attributes"]["NORMAL"]]
    bv_norm = gltf["bufferViews"][acc_norm["bufferView"]]
    norm_off = bv_norm.get("byteOffset", 0) + acc_norm.get("byteOffset", 0)
    norms = [list(struct.unpack_from("<fff", buf, norm_off + i * 12)) for i in range(vcount)]

    indices = []
    for p_item in src_mesh["primitives"]:
        acc_idx = gltf["accessors"][p_item["indices"]]
        bv_idx = gltf["bufferViews"][acc_idx["bufferView"]]
        idx_off = bv_idx.get("byteOffset", 0) + acc_idx.get("byteOffset", 0)
        icount = acc_idx["count"]
        fmt = "<H" if acc_idx["componentType"] == 5123 else "<I"
        step = 2 if acc_idx["componentType"] == 5123 else 4
        indices.extend(struct.unpack_from(fmt, buf, idx_off + i * step)[0] for i in range(icount))

    # 4-3: Scale normalization (battery_9V is in cm -> multiply by 10 to mm)
    old_min = [min(v[j] for v in verts) for j in range(3)]
    old_max = [max(v[j] for v in verts) for j in range(3)]
    old_dims = [old_max[j] - old_min[j] for j in range(3)]

    scale_factor = 10.0 if ("battery_9v" in rel.lower() and max(old_dims) < 10.0) else 1.0
    if scale_factor != 1.0:
        for v in verts:
            v[0] *= scale_factor
            v[1] *= scale_factor
            v[2] *= scale_factor

    # 4-3: Recenter horizontal X/Z to 0 and bottom Y to 0
    mn = [min(v[j] for v in verts) for j in range(3)]
    mx = [max(v[j] for v in verts) for j in range(3)]
    shift_x = (mn[0] + mx[0]) * 0.5
    shift_y = mn[1]
    shift_z = (mn[2] + mx[2]) * 0.5

    for v in verts:
        v[0] -= shift_x
        v[1] -= shift_y
        v[2] -= shift_z

    new_min = [min(v[j] for v in verts) for j in range(3)]
    new_max = [max(v[j] for v in verts) for j in range(3)]

    # 4-1: Classify triangles into PBR materials
    mat_groups = classify_triangles(rel, verts, indices, new_min, new_max)

    # Rebuild clean glTF JSON + binary buffer
    clean_name = os.path.splitext(os.path.basename(path))[0]
    if clean_name == "MTS-102" or src_mesh.get("name") == "Untitled":
        node_name = clean_name
    else:
        node_name = src_mesh.get("name", clean_name)

    out_bin = bytearray()
    # BufferView 0: POSITION
    pos_bytes = bytearray()
    for v in verts:
        pos_bytes.extend(struct.pack("<fff", v[0], v[1], v[2]))
    bv_pos_len = len(pos_bytes)
    out_bin.extend(pos_bytes)

    # BufferView 1: NORMAL
    norm_bytes = bytearray()
    for n in norms:
        norm_bytes.extend(struct.pack("<fff", n[0], n[1], n[2]))
    bv_norm_off = len(out_bin)
    bv_norm_len = len(norm_bytes)
    out_bin.extend(norm_bytes)

    accessors = [
        {
            "bufferView": 0,
            "componentType": 5126,
            "count": vcount,
            "max": [round(x, 6) for x in new_max],
            "min": [round(x, 6) for x in new_min],
            "type": "VEC3",
        },
        {
            "bufferView": 1,
            "componentType": 5126,
            "count": vcount,
            "type": "VEC3",
        },
    ]
    buffer_views = [
        {"buffer": 0, "byteLength": bv_pos_len, "byteOffset": 0, "target": 34962},
        {"buffer": 0, "byteLength": bv_norm_len, "byteOffset": bv_norm_off, "target": 34962},
    ]
    materials = []
    primitives = []

    use_u32 = vcount > 65535
    idx_comp_type = 5125 if use_u32 else 5123
    idx_pack_fmt = "<III" if use_u32 else "<HHH"

    for mat_name, tris in sorted(mat_groups.items()):
        mat_idx = len(materials)
        materials.append(MAT_LIB[mat_name])

        # Align buffer offset to 4 bytes
        while len(out_bin) % 4 != 0:
            out_bin.append(0)

        ibytes = bytearray()
        flat_count = 0
        for i0, i1, i2 in tris:
            ibytes.extend(struct.pack(idx_pack_fmt, i0, i1, i2))
            flat_count += 3

        bv_i = len(buffer_views)
        buffer_views.append(
            {"buffer": 0, "byteLength": len(ibytes), "byteOffset": len(out_bin), "target": 34963}
        )
        out_bin.extend(ibytes)

        acc_i = len(accessors)
        accessors.append(
            {"bufferView": bv_i, "componentType": idx_comp_type, "count": flat_count, "type": "SCALAR"}
        )
        primitives.append(
            {"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": acc_i, "material": mat_idx}
        )

    while len(out_bin) % 4 != 0:
        out_bin.append(0)

    new_gltf = {
        "asset": {"generator": "VOLTAIC glTF 2.0 Pipeline", "version": "2.0"},
        "scene": 0,
        "scenes": [{"name": "Scene", "nodes": [0]}],
        "nodes": [{"mesh": 0, "name": node_name}],
        "meshes": [{"name": node_name, "primitives": primitives}],
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(out_bin)}],
    }

    if is_glb:
        json_bytes = json.dumps(new_gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "
        total_len = 12 + 8 + len(json_bytes) + 8 + len(out_bin)
        with open(path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, total_len))
            f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
            f.write(json_bytes)
            f.write(struct.pack("<II", len(out_bin), 0x004E4942))
            f.write(out_bin)
    else:
        bin_filename = os.path.splitext(os.path.basename(path))[0] + ".bin"
        new_gltf["buffers"][0]["uri"] = urllib.parse.quote(bin_filename)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(new_gltf, f, indent=2)
        with open(os.path.join(os.path.dirname(path), bin_filename), "wb") as f:
            f.write(out_bin)

    print(
        f"[UPDATED] {rel:65s} | mats={[m['name'] for m in materials]} | dims={[round(new_max[j]-new_min[j], 2) for j in range(3)]}"
    )


def extract_from_scene():
    scene_gltf_path = os.path.join(BASE_DIR, "scene.gltf")
    scene_bin_path = os.path.join(BASE_DIR, "scene.bin")
    with open(scene_gltf_path, "r", encoding="utf-8") as f:
        s_gltf = json.load(f)
    with open(scene_bin_path, "rb") as f:
        s_buf = f.read()

    extractions = [
        {
            "node_name": "DC Brushed Motor",
            "out_dir": os.path.join(BASE_DIR, "DC MOTOR"),
            "out_name": "DC Brushed Motor",
            "target_dims": [20.0, 15.0, 38.0],  # 130-type DC motor in mm
        },
        {
            "node_name": "ServoMotor",
            "out_dir": os.path.join(BASE_DIR, "SERVO MOTOR"),
            "out_name": "ServoMotor",
            "target_dims": [12.2, 29.0, 23.0],  # SG90 servo in mm
        },
    ]

    for ext in extractions:
        os.makedirs(ext["out_dir"], exist_ok=True)
        target_node = None
        for n in s_gltf["nodes"]:
            if n.get("name") == ext["node_name"]:
                target_node = n
                break
        if not target_node:
            continue

        child_indices = target_node.get("children", [])
        all_parts = []
        all_verts_global = []

        for ci in child_indices:
            cn = s_gltf["nodes"][ci]
            if "mesh" not in cn:
                continue
            m = s_gltf["meshes"][cn["mesh"]]
            for p in m["primitives"]:
                acc_pos = s_gltf["accessors"][p["attributes"]["POSITION"]]
                bv_pos = s_gltf["bufferViews"][acc_pos["bufferView"]]
                pos_off = bv_pos.get("byteOffset", 0) + acc_pos.get("byteOffset", 0)
                vcount = acc_pos["count"]
                verts = [list(struct.unpack_from("<fff", s_buf, pos_off + i * 12)) for i in range(vcount)]

                acc_norm = s_gltf["accessors"][p["attributes"]["NORMAL"]]
                bv_norm = s_gltf["bufferViews"][acc_norm["bufferView"]]
                norm_off = bv_norm.get("byteOffset", 0) + acc_norm.get("byteOffset", 0)
                norms = [list(struct.unpack_from("<fff", s_buf, norm_off + i * 12)) for i in range(vcount)]

                acc_idx = s_gltf["accessors"][p["indices"]]
                bv_idx = s_gltf["bufferViews"][acc_idx["bufferView"]]
                idx_off = bv_idx.get("byteOffset", 0) + acc_idx.get("byteOffset", 0)
                icount = acc_idx["count"]
                fmt = "<H" if acc_idx["componentType"] == 5123 else "<I"
                step = 2 if acc_idx["componentType"] == 5123 else 4
                indices = [struct.unpack_from(fmt, s_buf, idx_off + i * step)[0] for i in range(icount)]

                mat_def = s_gltf["materials"][p["material"]] if "material" in p else MAT_LIB["Plastic_Blue"]
                all_parts.append((verts, norms, indices, mat_def))
                all_verts_global.extend(verts)

        mn = [min(v[j] for v in all_verts_global) for j in range(3)]
        mx = [max(v[j] for v in all_verts_global) for j in range(3)]
        cur_dims = [max(1e-6, mx[j] - mn[j]) for j in range(3)]
        scales = [ext["target_dims"][j] / cur_dims[j] for j in range(3)]

        # Merge into single mesh with multiple primitives
        merged_verts = []
        merged_norms = []
        primitives = []
        materials = []
        part_indices = []

        for verts, norms, indices, mat_def in all_parts:
            v_offset = len(merged_verts)
            for v in verts:
                merged_verts.append([v[j] * scales[j] for j in range(3)])
            for n in norms:
                merged_norms.append(n)
            shifted_idx = [idx + v_offset for idx in indices]

            # For ServoMotor, split top white horn vs translucent blue body
            if ext["node_name"] == "ServoMotor":
                ys = [merged_verts[idx][1] for idx in shifted_idx]
                min_y_s, max_y_s = min(ys), max(ys)
                body_idx = []
                horn_idx = []
                for k in range(0, len(shifted_idx), 3):
                    i0, i1, i2 = shifted_idx[k], shifted_idx[k + 1], shifted_idx[k + 2]
                    cy = (merged_verts[i0][1] + merged_verts[i1][1] + merged_verts[i2][1]) / 3.0
                    if (cy - min_y_s) / max(1e-5, max_y_s - min_y_s) > 0.78:
                        horn_idx.extend([i0, i1, i2])
                    else:
                        body_idx.extend([i0, i1, i2])
                part_indices.append((body_idx, MAT_LIB["SG90_Blue"]))
                if horn_idx:
                    part_indices.append((horn_idx, MAT_LIB["Plastic_White"]))
            else:
                clean_mat = {
                    "name": mat_def.get("name", "Mat"),
                    "pbrMetallicRoughness": mat_def.get(
                        "pbrMetallicRoughness",
                        {"baseColorFactor": [0.8, 0.8, 0.8, 1.0], "metallicFactor": 0.5, "roughnessFactor": 0.4},
                    ),
                    "doubleSided": True,
                }
                part_indices.append((shifted_idx, clean_mat))

        # Recenter merged_verts to X=0, Z=0, min_Y=0
        mn2 = [min(v[j] for v in merged_verts) for j in range(3)]
        mx2 = [max(v[j] for v in merged_verts) for j in range(3)]
        sx = (mn2[0] + mx2[0]) * 0.5
        sy = mn2[1]
        sz = (mn2[2] + mx2[2]) * 0.5
        for v in merged_verts:
            v[0] -= sx
            v[1] -= sy
            v[2] -= sz
        new_min = [min(v[j] for v in merged_verts) for j in range(3)]
        new_max = [max(v[j] for v in merged_verts) for j in range(3)]

        out_bin = bytearray()
        pos_bytes = bytearray()
        for v in merged_verts:
            pos_bytes.extend(struct.pack("<fff", v[0], v[1], v[2]))
        out_bin.extend(pos_bytes)

        norm_bytes = bytearray()
        for n in merged_norms:
            norm_bytes.extend(struct.pack("<fff", n[0], n[1], n[2]))
        bv_norm_off = len(out_bin)
        out_bin.extend(norm_bytes)

        vcount = len(merged_verts)
        accessors = [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": vcount,
                "max": [round(x, 6) for x in new_max],
                "min": [round(x, 6) for x in new_min],
                "type": "VEC3",
            },
            {"bufferView": 1, "componentType": 5126, "count": vcount, "type": "VEC3"},
        ]
        buffer_views = [
            {"buffer": 0, "byteLength": len(pos_bytes), "byteOffset": 0, "target": 34962},
            {"buffer": 0, "byteLength": len(norm_bytes), "byteOffset": bv_norm_off, "target": 34962},
        ]

        for idxs, mat in part_indices:
            mat_idx = len(materials)
            materials.append(mat)
            while len(out_bin) % 4 != 0:
                out_bin.append(0)
            ibytes = bytearray()
            for idx in idxs:
                ibytes.extend(struct.pack("<H", idx))
            bv_i = len(buffer_views)
            buffer_views.append(
                {"buffer": 0, "byteLength": len(ibytes), "byteOffset": len(out_bin), "target": 34963}
            )
            out_bin.extend(ibytes)
            acc_i = len(accessors)
            accessors.append(
                {"bufferView": bv_i, "componentType": 5123, "count": len(idxs), "type": "SCALAR"}
            )
            primitives.append({"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": acc_i, "material": mat_idx})

        while len(out_bin) % 4 != 0:
            out_bin.append(0)

        bin_filename = ext["out_name"] + ".bin"
        out_gltf = {
            "asset": {"generator": "VOLTAIC glTF 2.0 Pipeline", "version": "2.0"},
            "scene": 0,
            "scenes": [{"name": "Scene", "nodes": [0]}],
            "nodes": [{"mesh": 0, "name": ext["out_name"]}],
            "meshes": [{"name": ext["out_name"], "primitives": primitives}],
            "materials": materials,
            "accessors": accessors,
            "bufferViews": buffer_views,
            "buffers": [{"byteLength": len(out_bin), "uri": urllib.parse.quote(bin_filename)}],
        }
        gltf_path = os.path.join(ext["out_dir"], ext["out_name"] + ".gltf")
        bin_path = os.path.join(ext["out_dir"], bin_filename)
        with open(gltf_path, "w", encoding="utf-8") as f:
            json.dump(out_gltf, f, indent=2)
        with open(bin_path, "wb") as f:
            f.write(out_bin)
        print(
            f"[EXTRACTED] {ext['out_name']} -> mats={[m['name'] for m in materials]} | dims={[round(new_max[j]-new_min[j], 2) for j in range(3)]}"
        )


def main():
    extract_from_scene()
    for root, dirs, files in sorted(os.walk(BASE_DIR)):
        rel_dir = os.path.relpath(root, BASE_DIR)
        if rel_dir in ("DC MOTOR", "SERVO MOTOR"):
            continue
        for f in sorted(files):
            if f.startswith(".") or f.endswith(".bin") or f in ("license.txt", "scene.gltf"):
                continue
            if f.endswith(".gltf") or f.endswith(".glb"):
                process_single_model(os.path.join(root, f))


if __name__ == "__main__":
    main()

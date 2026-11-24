import os
import json
import math
import struct
import urllib.parse

SRC_DIR = "/Users/kimsuyeon/Downloads/3d/electronics_components/RESISTOR"
FILES = ["marron 1.1k.gltf", "rouge 2.1k.gltf"]

# Body X range is [-2.96, +2.96] mm (length 5.92 mm), cylinder axis at Y=1.20, Z=-2.40
BODY_X_MIN = -2.96
BODY_X_MAX = 2.96
BODY_LEN = BODY_X_MAX - BODY_X_MIN


def upgrade_resistor_gltf(gltf_path):
    with open(gltf_path, "r", encoding="utf-8") as f:
        gltf = json.load(f)

    bin_uri = urllib.parse.unquote(gltf["buffers"][0]["uri"])
    bin_path = os.path.join(os.path.dirname(gltf_path), bin_uri)
    with open(bin_path, "rb") as f:
        raw_bin = f.read()

    pos_acc = gltf["accessors"][0]
    norm_acc = gltf["accessors"][1]
    v_count = pos_acc["count"]

    pos_bv = gltf["bufferViews"][pos_acc["bufferView"]]
    norm_bv = gltf["bufferViews"][norm_acc["bufferView"]]

    pos_bytes = raw_bin[pos_bv["byteOffset"] : pos_bv["byteOffset"] + pos_bv["byteLength"]]
    norm_bytes = raw_bin[norm_bv["byteOffset"] : norm_bv["byteOffset"] + norm_bv["byteLength"]]

    verts = [struct.unpack_from("<3f", pos_bytes, i * 12) for i in range(v_count)]

    # Collect all existing triangles across all primitives
    all_tris = []
    for prim in gltf["meshes"][0]["primitives"]:
        idx_acc = gltf["accessors"][prim["indices"]]
        idx_bv = gltf["bufferViews"][idx_acc["bufferView"]]
        idx_count = idx_acc["count"]
        idx_offset = idx_bv["byteOffset"]
        indices = [struct.unpack_from("<H", raw_bin, idx_offset + k * 2)[0] for k in range(idx_count)]
        for k in range(0, len(indices), 3):
            all_tris.append((indices[k], indices[k + 1], indices[k + 2]))

    # Compute cylindrical UV coordinates (TEXCOORD_0) for every vertex:
    # u in [0, 1] mapped along X in [-2.96, +2.96]
    # v in [0, 1] mapped around cylinder circumference (center Y=1.2, Z=-2.4)
    uv_bytes = bytearray()
    u_min, u_max = 1.0, 0.0
    v_min, v_max = 1.0, 0.0
    for vx, vy, vz in verts:
        u = max(0.0, min(1.0, (vx - BODY_X_MIN) / BODY_LEN))
        angle = math.atan2(vz + 2.4, vy - 1.2)
        v = max(0.0, min(1.0, (angle / (2.0 * math.pi)) + 0.5))
        u_min = min(u_min, u)
        u_max = max(u_max, u)
        v_min = min(v_min, v)
        v_max = max(v_max, v)
        uv_bytes.extend(struct.pack("<2f", u, v))

    # Classify triangles into 360-degree full-circumference ceramic body & bands vs Metal_Silver leads
    is_marron = "marron" in os.path.basename(gltf_path).lower()
    groups = {
        "Band_Brown": [],
        "Band_Gold": [],
        "Band_Red": [],
        "Metal_Silver": [],
        "Resistor_Tan": [],
    }

    for i0, i1, i2 in all_tris:
        v0, v1, v2 = verts[i0], verts[i1], verts[i2]
        cx = (v0[0] + v1[0] + v2[0]) / 3.0
        if abs(cx) > 2.98:
            groups["Metal_Silver"].extend([i0, i1, i2])
        else:
            # Full 360-degree cylinder bands along X in [-2.96, +2.96]
            if -2.3 <= cx <= -1.6:
                groups["Band_Brown" if is_marron else "Band_Red"].extend([i0, i1, i2])
            elif -1.1 <= cx <= -0.4:
                groups["Band_Red" if is_marron else "Band_Brown"].extend([i0, i1, i2])
            elif 0.1 <= cx <= 0.8:
                groups["Band_Red"].extend([i0, i1, i2])
            elif 1.5 <= cx <= 2.2:
                groups["Band_Gold"].extend([i0, i1, i2])
            else:
                groups["Resistor_Tan"].extend([i0, i1, i2])

    mat_order = ["Band_Brown", "Band_Gold", "Band_Red", "Metal_Silver", "Resistor_Tan"]

    new_bin = bytearray()
    buffer_views = []
    accessors = []

    # 0: POSITION
    buffer_views.append({"buffer": 0, "byteOffset": len(new_bin), "byteLength": len(pos_bytes), "target": 34962})
    new_bin.extend(pos_bytes)
    accessors.append(pos_acc)

    # 1: NORMAL
    buffer_views.append({"buffer": 0, "byteOffset": len(new_bin), "byteLength": len(norm_bytes), "target": 34962})
    new_bin.extend(norm_bytes)
    accessors.append(norm_acc)

    # 2: TEXCOORD_0
    buffer_views.append({"buffer": 0, "byteOffset": len(new_bin), "byteLength": len(uv_bytes), "target": 34962})
    new_bin.extend(uv_bytes)
    accessors.append(
        {
            "bufferView": 2,
            "componentType": 5126,
            "count": v_count,
            "min": [round(u_min, 5), round(v_min, 5)],
            "max": [round(u_max, 5), round(v_max, 5)],
            "type": "VEC2",
        }
    )

    primitives = []
    for mat_idx, mat_name in enumerate(mat_order):
        idxs = groups[mat_name]
        idx_bytes = bytearray()
        for idx in idxs:
            idx_bytes.extend(struct.pack("<H", idx))
        while len(idx_bytes) % 4 != 0:
            idx_bytes.append(0)

        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": len(new_bin),
                "byteLength": len(idxs) * 2,
                "target": 34963,
            }
        )
        new_bin.extend(idx_bytes)

        acc_idx = len(accessors)
        accessors.append(
            {
                "bufferView": bv_idx,
                "componentType": 5123,
                "count": len(idxs),
                "type": "SCALAR",
            }
        )
        primitives.append(
            {
                "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                "indices": acc_idx,
                "material": mat_idx,
            }
        )

    gltf["meshes"][0]["primitives"] = primitives
    gltf["bufferViews"] = buffer_views
    gltf["accessors"] = accessors
    gltf["buffers"][0]["byteLength"] = len(new_bin)

    with open(bin_path, "wb") as f:
        f.write(new_bin)
    with open(gltf_path, "w", encoding="utf-8") as f:
        json.dump(gltf, f, indent=2)

    print(f"[UPGRADED UV] {os.path.basename(gltf_path)} | verts={v_count} | tris={len(all_tris)} | UV added (TEXCOORD_0)")


if __name__ == "__main__":
    for fn in FILES:
        upgrade_resistor_gltf(os.path.join(SRC_DIR, fn))

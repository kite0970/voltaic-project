"""
Package standalone unpacked GLTF models (Arduino Uno, Breadboard Links) into
self-contained, normalized GLB 2.0 files inside voltaic-project/public/models/.

Conventions enforced (matching voltaic-project/src/lib/circuit/models3d.test.ts):
- Single binary GLB 2.0 with zero external URIs (geometry + textures embedded)
- 1 unit = 1 mm, Y-up, bottom resting at Y = 0, centered on X and Z
- Global POSITION accessor at accessors[0] with accurate min/max
- Proper normal transformation (inverse-transpose of upper 3x3)
- CC-BY-4.0 attribution preserved in asset.extras
"""

import io
import json
import math
import os
import struct
import urllib.parse
from PIL import Image

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"
ARDUINO_SRC = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/Arduino/arduino_uno/scene.gltf"
BREADBOARD_LINK_SRC = "/Users/kimsuyeon/Downloads/3d/electronics_components/breadboard/Breadboard Links.gltf"
BREADBOARD_400_SRC = "/Users/kimsuyeon/Downloads/3d/electronics_components/breadboard/breadboard_arduino.glb"


def mat4_mul(a, b):
    out = [0.0] * 16
    for col in range(4):
        for row in range(4):
            out[col * 4 + row] = sum(a[k * 4 + row] * b[col * 4 + k] for k in range(4))
    return out


def trs_to_mat4(t=(0.0, 0.0, 0.0), r=(0.0, 0.0, 0.0, 1.0), s=(1.0, 1.0, 1.0)):
    x, y, z, w = r
    xx, yy, zz = x * x, y * y, z * z
    xy, xz, yz = x * y, x * z, y * z
    wx, wy, wz = w * x, w * y, w * z
    sx, sy, sz = s
    return [
        (1.0 - 2.0 * (yy + zz)) * sx, (2.0 * (xy + wz)) * sx, (2.0 * (xz - wy)) * sx, 0.0,
        (2.0 * (xy - wz)) * sy, (1.0 - 2.0 * (xx + zz)) * sy, (2.0 * (yz + wx)) * sy, 0.0,
        (2.0 * (xz + wy)) * sz, (2.0 * (yz - wx)) * sz, (1.0 - 2.0 * (xx + yy)) * sz, 0.0,
        t[0], t[1], t[2], 1.0,
    ]


def rot_x_mat4(deg):
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    return [
        1.0, 0.0, 0.0, 0.0,
        0.0, c,   s,   0.0,
        0.0, -s,  c,   0.0,
        0.0, 0.0, 0.0, 1.0,
    ]


def transform_pt(m, p):
    x, y, z = p
    return (
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
    )


def normal_matrix_3x3(m):
    """Return column-major inverse-transpose of upper 3x3 of column-major 4x4 matrix m."""
    a00, a10, a20 = m[0], m[1], m[2]
    a01, a11, a21 = m[4], m[5], m[6]
    a02, a12, a22 = m[8], m[9], m[10]
    c00 = a11 * a22 - a12 * a21
    c01 = -(a10 * a22 - a12 * a20)
    c02 = a10 * a21 - a11 * a20
    c10 = -(a01 * a22 - a02 * a21)
    c11 = a00 * a22 - a02 * a20
    c12 = -(a00 * a21 - a01 * a20)
    c20 = a01 * a12 - a02 * a11
    c21 = -(a00 * a12 - a02 * a10)
    c22 = a00 * a11 - a01 * a10
    det = a00 * c00 + a01 * c01 + a02 * c02
    if abs(det) < 1e-18:
        return (1, 0, 0, 0, 1, 0, 0, 0, 1)
    inv_det = 1.0 / det
    # Transpose of adjugate divided by det = cofactor matrix divided by det (in column-major)
    return (
        c00 * inv_det, c10 * inv_det, c20 * inv_det,
        c01 * inv_det, c11 * inv_det, c21 * inv_det,
        c02 * inv_det, c12 * inv_det, c22 * inv_det,
    )


def transform_normal(nm, n):
    x, y, z = n
    nx = nm[0] * x + nm[3] * y + nm[6] * z
    ny = nm[1] * x + nm[4] * y + nm[7] * z
    nz = nm[2] * x + nm[5] * y + nm[8] * z
    length = math.sqrt(nx * nx + ny * ny + nz * nz)
    if length < 1e-12:
        return (0.0, 1.0, 0.0)
    return (nx / length, ny / length, nz / length)


def read_accessor_vec(buf, gltf, acc_idx):
    acc = gltf["accessors"][acc_idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    comp_count = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    fmt_char = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}[acc["componentType"]]
    elem_size = struct.calcsize("<" + fmt_char)
    stride = bv.get("byteStride", elem_size * comp_count)
    fmt = "<" + fmt_char * comp_count
    out = []
    for i in range(acc["count"]):
        v = struct.unpack_from(fmt, buf, off + i * stride)
        out.append(v[0] if comp_count == 1 else v)
    return out


def pad4(ba, byte=0):
    while len(ba) % 4 != 0:
        ba.append(byte)


def write_glb(dst_path, gltf_dict, bin_bytes):
    pad4(bin_bytes, 0)
    gltf_dict["buffers"] = [{"byteLength": len(bin_bytes)}]
    json_bytes = json.dumps(gltf_dict, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "
    total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    with open(dst_path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_length))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)
    return total_length


def encode_optimized_image(img_path, max_dim, jpeg_quality=88):
    with Image.open(img_path) as im:
        w, h = im.size
        if w <= 32 and h <= 32:
            # Tiny solid swatch PNG: keep as-is
            with open(img_path, "rb") as f:
                return f.read(), "image/png"
        im = im.convert("RGB")
        if max(w, h) > max_dim:
            im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        im.save(out, format="JPEG", quality=jpeg_quality, optimize=True)
        return out.getvalue(), "image/jpeg"


def package_arduino_uno(src_gltf_path, dst_glb_path):
    base_dir = os.path.dirname(src_gltf_path)
    with open(src_gltf_path, "r", encoding="utf-8") as f:
        src = json.load(f)

    bin_path = os.path.join(base_dir, urllib.parse.unquote(src["buffers"][0]["uri"]))
    with open(bin_path, "rb") as f:
        src_buf = f.read()

    # Semantic material naming & deduplication map
    # - Materials without texture (Material_53..75): identical ICSP pin bases -> single Metal_Silver_Pin
    # - Materials sharing tex=3 (Material_234..256): identical ICSP header pins -> single Metal_Pin_Header
    # - Remaining 10 textured materials: meaningful names
    TEX_MAT_NAMES = {
        "textures/Material_258_baseColor.png": ("Arduino_PCB", 1024, 90),
        "textures/Material_260_baseColor.png": ("Arduino_USB_Port", 256, 85),
        "textures/Material_218_baseColor.png": ("Arduino_DC_Jack", 256, 85),
        "textures/Material_220_baseColor.png": ("Arduino_ATmega328P", 256, 88),
        "textures/Material_222_baseColor.png": ("Arduino_Header_D8_AREF", 256, 85),
        "textures/Material_224_baseColor.png": ("Arduino_Header_D0_D7", 256, 85),
        "textures/Material_226_baseColor.png": ("Arduino_Header_A0_A5", 256, 85),
        "textures/Material_228_baseColor.png": ("Arduino_Header_Power", 256, 85),
        "textures/Material_230_baseColor.png": ("Arduino_Cap_Left", 256, 85),
        "textures/Material_232_baseColor.png": ("Arduino_Cap_Right", 256, 85),
        "textures/Material_234_baseColor.png": ("Arduino_ICSP_Pin", 64, 90),
    }

    # Build deduplicated material key per source material index
    src_mat_to_key = {}
    for i, m in enumerate(src["materials"]):
        bct = m.get("pbrMetallicRoughness", {}).get("baseColorTexture")
        if bct is not None:
            tex = src["textures"][bct["index"]]
            uri = src["images"][tex["source"]]["uri"]
            mat_name = TEX_MAT_NAMES[uri][0]
            src_mat_to_key[i] = ("tex", uri, mat_name)
        else:
            src_mat_to_key[i] = ("solid", "Arduino_Pin_Base")

    # Collect geometry transformed into Y-up space (Rx(-90 deg) turns +Z components into +Y up)
    rx = rot_x_mat4(-90.0)
    nodes = src["nodes"]
    meshes = src["meshes"]

    def local_mat(n):
        if "matrix" in n:
            return n["matrix"]
        return trs_to_mat4(
            n.get("translation", (0.0, 0.0, 0.0)),
            n.get("rotation", (0.0, 0.0, 0.0, 1.0)),
            n.get("scale", (1.0, 1.0, 1.0)),
        )

    # Group geometry by deduplicated material key
    buckets = {}  # key -> {"pos": [], "nrm": [], "uv": [], "idx": []}

    def visit(nidx, parent_m):
        n = nodes[nidx]
        m = mat4_mul(parent_m, local_mat(n))
        if "mesh" in n:
            nm3 = normal_matrix_3x3(m)
            mesh = meshes[n["mesh"]]
            for prim in mesh["primitives"]:
                key = src_mat_to_key[prim["material"]]
                b = buckets.setdefault(key, {"pos": [], "nrm": [], "uv": [], "idx": []})
                base_v = len(b["pos"])
                positions = read_accessor_vec(src_buf, src, prim["attributes"]["POSITION"])
                normals = read_accessor_vec(src_buf, src, prim["attributes"]["NORMAL"])
                if "TEXCOORD_0" in prim["attributes"]:
                    uvs = read_accessor_vec(src_buf, src, prim["attributes"]["TEXCOORD_0"])
                else:
                    uvs = [(0.0, 0.0)] * len(positions)
                indices = read_accessor_vec(src_buf, src, prim["indices"])

                for p in positions:
                    b["pos"].append(transform_pt(m, p))
                for nv in normals:
                    b["nrm"].append(transform_normal(nm3, nv))
                b["uv"].extend(uvs)
                for idx in indices:
                    b["idx"].append(base_v + idx)
        for c in n.get("children", []):
            visit(c, m)

    for root_idx in src["scenes"][src.get("scene", 0)]["nodes"]:
        visit(root_idx, rx)

    # Compute overall bounding box in Y-up space to scale to real Arduino Uno R3 dimensions
    # Real Arduino Uno R3 PCB width (Z axis after Rx(-90)) = 53.34 mm (2.1 in)
    mins = [1e18, 1e18, 1e18]
    maxs = [-1e18, -1e18, -1e18]
    for b in buckets.values():
        for x, y, z in b["pos"]:
            if x < mins[0]: mins[0] = x
            if y < mins[1]: mins[1] = y
            if z < mins[2]: mins[2] = z
            if x > maxs[0]: maxs[0] = x
            if y > maxs[1]: maxs[1] = y
            if z > maxs[2]: maxs[2] = z

    raw_z_span = maxs[2] - mins[2]
    scale = 53.34 / raw_z_span
    cx = (mins[0] + maxs[0]) * 0.5
    cy = mins[1]
    cz = (mins[2] + maxs[2]) * 0.5

    # Merge all vertices into single shared POSITION / NORMAL / TEXCOORD_0 arrays
    # so accessors[0] is the global POSITION accessor matching models3d.test.ts!
    all_pos = []
    all_nrm = []
    all_uv = []
    ordered_keys = sorted(buckets.keys(), key=lambda k: k[-1])
    prim_index_lists = []

    for key in ordered_keys:
        b = buckets[key]
        offset = len(all_pos)
        for x, y, z in b["pos"]:
            all_pos.append(((x - cx) * scale, (y - cy) * scale, (z - cz) * scale))
        all_nrm.extend(b["nrm"])
        all_uv.extend(b["uv"])
        prim_index_lists.append([offset + i for i in b["idx"]])

    # Recompute exact normalized min/max
    gmin = [min(p[i] for p in all_pos) for i in range(3)]
    gmax = [max(p[i] for p in all_pos) for i in range(3)]
    # Clamp numerical noise on min.y to exact 0.0
    gmin[1] = 0.0

    # Assemble binary buffer
    bin_bytes = bytearray()
    buffer_views = []
    accessors = []

    def append_bv(raw_bytes, target=None):
        pad4(bin_bytes, 0)
        off = len(bin_bytes)
        bin_bytes.extend(raw_bytes)
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(raw_bytes)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    # 0: POSITION (accessors[0])
    pos_bytes = bytearray()
    for x, y, z in all_pos:
        pos_bytes.extend(struct.pack("<3f", x, y, z))
    pos_bv = append_bv(pos_bytes, target=34962)
    accessors.append({
        "bufferView": pos_bv,
        "componentType": 5126,
        "count": len(all_pos),
        "type": "VEC3",
        "min": [round(v, 6) for v in gmin],
        "max": [round(v, 6) for v in gmax],
    })

    # 1: NORMAL (accessors[1])
    nrm_bytes = bytearray()
    for nx, ny, nz in all_nrm:
        nrm_bytes.extend(struct.pack("<3f", nx, ny, nz))
    nrm_bv = append_bv(nrm_bytes, target=34962)
    accessors.append({
        "bufferView": nrm_bv,
        "componentType": 5126,
        "count": len(all_nrm),
        "type": "VEC3",
    })

    # 2: TEXCOORD_0 (accessors[2])
    uv_bytes = bytearray()
    for u, v in all_uv:
        uv_bytes.extend(struct.pack("<2f", u, v))
    uv_bv = append_bv(uv_bytes, target=34962)
    accessors.append({
        "bufferView": uv_bv,
        "componentType": 5126,
        "count": len(all_uv),
        "type": "VEC2",
    })

    # Index accessors per primitive (uint16 since vertex count < 65535)
    use_u16 = len(all_pos) <= 65535
    idx_comp_type = 5123 if use_u16 else 5125
    idx_fmt = "<H" if use_u16 else "<I"

    primitives = []
    materials = []
    images = []
    textures = []
    samplers = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]

    for mat_idx, (key, idx_list) in enumerate(zip(ordered_keys, prim_index_lists)):
        ib = bytearray()
        for iv in idx_list:
            ib.extend(struct.pack(idx_fmt, iv))
        ibv = append_bv(ib, target=34963)
        acc_idx = len(accessors)
        accessors.append({
            "bufferView": ibv,
            "componentType": idx_comp_type,
            "count": len(idx_list),
            "type": "SCALAR",
            "min": [min(idx_list)],
            "max": [max(idx_list)],
        })

        if key[0] == "tex":
            _, uri, mat_name = key
            _, max_dim, q = TEX_MAT_NAMES[uri]
            img_path = os.path.join(base_dir, uri)
            img_bytes, mime = encode_optimized_image(img_path, max_dim=max_dim, jpeg_quality=q)
            img_bv = append_bv(img_bytes)
            img_idx = len(images)
            images.append({"bufferView": img_bv, "mimeType": mime, "name": mat_name})
            tex_idx = len(textures)
            textures.append({"sampler": 0, "source": img_idx})
            materials.append({
                "name": mat_name,
                "doubleSided": True,
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": tex_idx},
                    "metallicFactor": 0.15 if "USB" in mat_name or "ICSP" in mat_name else 0.05,
                    "roughnessFactor": 0.35 if "USB" in mat_name or "ICSP" in mat_name else 0.65,
                },
            })
            attrs = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
        else:
            mat_name = key[1]
            materials.append({
                "name": mat_name,
                "doubleSided": True,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.78, 0.78, 0.78, 1.0],
                    "metallicFactor": 0.85,
                    "roughnessFactor": 0.28,
                },
            })
            attrs = {"POSITION": 0, "NORMAL": 1}

        primitives.append({
            "attributes": attrs,
            "indices": acc_idx,
            "material": mat_idx,
            "mode": 4,
        })

    out_gltf = {
        "asset": {
            "version": "2.0",
            "generator": "VOLTAIC glTF 2.0 Packaging Pipeline",
            "extras": src.get("asset", {}).get("extras", {}),
        },
        "scene": 0,
        "scenes": [{"name": "ArduinoUno", "nodes": [0]}],
        "nodes": [{"name": "Arduino_Uno_R3", "mesh": 0}],
        "meshes": [{"name": "Arduino_Uno_R3", "primitives": primitives}],
        "materials": materials,
        "textures": textures,
        "images": images,
        "samplers": samplers,
        "accessors": accessors,
        "bufferViews": buffer_views,
    }

    total_len = write_glb(dst_glb_path, out_gltf, bin_bytes)
    dims = [round(gmax[i] - gmin[i], 2) for i in range(3)]
    return total_len, len(all_pos), len(materials), len(images), dims


def package_simple_gltf(src_path, dst_path):
    with open(src_path, "r", encoding="utf-8") as f:
        gltf = json.load(f)
    bin_uri = urllib.parse.unquote(gltf["buffers"][0]["uri"])
    bin_path = os.path.join(os.path.dirname(src_path), bin_uri)
    with open(bin_path, "rb") as f:
        bin_bytes = bytearray(f.read())
    total_len = write_glb(dst_path, gltf, bin_bytes)
    pos_acc = gltf["accessors"][0]
    dims = [round(b - a, 2) for a, b in zip(pos_acc["min"], pos_acc["max"])]
    return total_len, pos_acc["count"], len(gltf.get("materials", [])), 0, dims


def verify_glb(glb_path):
    with open(glb_path, "rb") as f:
        data = f.read()
    magic, version, total_len = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and version == 2, f"Invalid GLB header: {glb_path}"
    assert total_len == len(data), f"Length mismatch: header={total_len}, actual={len(data)}"
    j_len, j_type = struct.unpack_from("<II", data, 12)
    assert j_type == 0x4E4F534A, f"Invalid JSON chunk: {glb_path}"
    gltf = json.loads(data[20 : 20 + j_len].decode("utf-8"))
    b_off = 20 + j_len
    b_len, b_type = struct.unpack_from("<II", data, b_off)
    assert b_type == 0x004E4942, f"Invalid BIN chunk: {glb_path}"
    bin_data = data[b_off + 8 : b_off + 8 + b_len]
    assert len(bin_data) == b_len
    assert "uri" not in gltf["buffers"][0], "External buffer URI remains"
    for img in gltf.get("images", []):
        assert "uri" not in img, "External image URI remains"
        bv = gltf["bufferViews"][img["bufferView"]]
        img_bytes = bin_data[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]
        with Image.open(io.BytesIO(img_bytes)) as im:
            im.verify()
    pos_acc = gltf["accessors"][0]
    assert abs(pos_acc["min"][1]) < 1e-3, f"min.y not 0: {pos_acc['min'][1]}"
    dims = [round(b - a, 2) for a, b in zip(pos_acc["min"], pos_acc["max"])]
    return dims, [m["name"] for m in gltf.get("materials", [])]


def package_breadboard_400(src_glb_path, dst_glb_path):
    """
    Convert Sketchfab KHR_materials_pbrSpecularGlossiness breadboard_arduino.glb
    into a standard glTF 2.0 pbrMetallicRoughness GLB normalized to Y-up, 1 unit = 1 mm,
    bottom centered at [0, 0, 0] (83.0 x 8.5 x 55.77 mm).
    """
    with open(src_glb_path, "rb") as f:
        data = f.read()

    j_len, _ = struct.unpack_from("<II", data, 12)
    src = json.loads(data[20 : 20 + j_len].decode("utf-8"))
    b_off = 20 + j_len
    b_len, _ = struct.unpack_from("<II", data, b_off)
    src_buf = data[b_off + 8 : b_off + 8 + b_len]

    # Traverse node hierarchy with Rx(-90 deg) so +Z (hole face) becomes +Y (up)
    rx = rot_x_mat4(-90.0)
    nodes = src["nodes"]
    meshes = src["meshes"]

    def local_mat(n):
        if "matrix" in n:
            return n["matrix"]
        return trs_to_mat4(
            n.get("translation", (0.0, 0.0, 0.0)),
            n.get("rotation", (0.0, 0.0, 0.0, 1.0)),
            n.get("scale", (1.0, 1.0, 1.0)),
        )

    raw_pos, raw_nrm, raw_uv, raw_idx = [], [], [], []

    def visit(nidx, parent_m):
        n = nodes[nidx]
        m = mat4_mul(parent_m, local_mat(n))
        if "mesh" in n:
            nm3 = normal_matrix_3x3(m)
            for prim in meshes[n["mesh"]]["primitives"]:
                base_v = len(raw_pos)
                positions = read_accessor_vec(src_buf, src, prim["attributes"]["POSITION"])
                normals = read_accessor_vec(src_buf, src, prim["attributes"]["NORMAL"])
                uvs = read_accessor_vec(src_buf, src, prim["attributes"]["TEXCOORD_0"])
                indices = read_accessor_vec(src_buf, src, prim["indices"])
                for p in positions:
                    raw_pos.append(transform_pt(m, p))
                for nv in normals:
                    raw_nrm.append(transform_normal(nm3, nv))
                raw_uv.extend(uvs)
                for iv in indices:
                    raw_idx.append(base_v + iv)
        for c in n.get("children", []):
            visit(c, m)

    for root_idx in src["scenes"][src.get("scene", 0)]["nodes"]:
        visit(root_idx, rx)

    mins = [min(p[i] for p in raw_pos) for i in range(3)]
    maxs = [max(p[i] for p in raw_pos) for i in range(3)]
    span_x = maxs[0] - mins[0]
    span_y = maxs[1] - mins[1]

    # Standard 400-point half breadboard: 83.0 mm length, ~55.8 mm width (proportional), 8.5 mm height
    sx = 83.0 / span_x
    sz = sx
    sy = 8.5 / span_y
    cx = (mins[0] + maxs[0]) * 0.5
    cy = mins[1]
    cz = (mins[2] + maxs[2]) * 0.5

    # Transform positions and re-normalize normals under non-uniform Y scale
    scale_nm3 = normal_matrix_3x3([
        sx, 0, 0, 0,
        0, sy, 0, 0,
        0, 0, sz, 0,
        0, 0, 0, 1,
    ])
    all_pos = [((x - cx) * sx, (y - cy) * sy, (z - cz) * sz) for x, y, z in raw_pos]
    all_nrm = [transform_normal(scale_nm3, nv) for nv in raw_nrm]

    gmin = [min(p[i] for p in all_pos) for i in range(3)]
    gmax = [max(p[i] for p in all_pos) for i in range(3)]
    gmin[1] = 0.0

    # Extract diffuseTexture (image 0) from KHR_materials_pbrSpecularGlossiness and optimize to JPEG
    mat0 = src["materials"][0]
    sg = mat0.get("extensions", {}).get("KHR_materials_pbrSpecularGlossiness", {})
    tex_idx = sg.get("diffuseTexture", {}).get("index", 0)
    img_idx = src["textures"][tex_idx]["source"]
    img_bv = src["bufferViews"][src["images"][img_idx]["bufferView"]]
    raw_img_bytes = src_buf[img_bv["byteOffset"] : img_bv["byteOffset"] + img_bv["byteLength"]]

    with Image.open(io.BytesIO(raw_img_bytes)) as im:
        im = im.convert("RGB")
        if max(im.size) > 1024:
            im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
        out_img = io.BytesIO()
        im.save(out_img, format="JPEG", quality=90, optimize=True)
        opt_img_bytes = out_img.getvalue()

    bin_bytes = bytearray()
    buffer_views = []
    accessors = []

    def append_bv(raw_b, target=None):
        pad4(bin_bytes, 0)
        off = len(bin_bytes)
        bin_bytes.extend(raw_b)
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(raw_b)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    pos_b = bytearray()
    for x, y, z in all_pos:
        pos_b.extend(struct.pack("<3f", x, y, z))
    accessors.append({
        "bufferView": append_bv(pos_b, 34962),
        "componentType": 5126,
        "count": len(all_pos),
        "type": "VEC3",
        "min": [round(v, 6) for v in gmin],
        "max": [round(v, 6) for v in gmax],
    })

    nrm_b = bytearray()
    for nx, ny, nz in all_nrm:
        nrm_b.extend(struct.pack("<3f", nx, ny, nz))
    accessors.append({
        "bufferView": append_bv(nrm_b, 34962),
        "componentType": 5126,
        "count": len(all_nrm),
        "type": "VEC3",
    })

    uv_b = bytearray()
    for u, v in raw_uv:
        uv_b.extend(struct.pack("<2f", u, v))
    accessors.append({
        "bufferView": append_bv(uv_b, 34962),
        "componentType": 5126,
        "count": len(raw_uv),
        "type": "VEC2",
    })

    idx_b = bytearray()
    for iv in raw_idx:
        idx_b.extend(struct.pack("<H", iv))
    accessors.append({
        "bufferView": append_bv(idx_b, 34963),
        "componentType": 5123,
        "count": len(raw_idx),
        "type": "SCALAR",
        "min": [min(raw_idx)],
        "max": [max(raw_idx)],
    })

    out_img_bv = append_bv(opt_img_bytes)

    out_gltf = {
        "asset": {
            "version": "2.0",
            "generator": "VOLTAIC glTF 2.0 Packaging Pipeline",
            "extras": src.get("asset", {}).get("extras", {}),
        },
        "scene": 0,
        "scenes": [{"name": "Breadboard400", "nodes": [0]}],
        "nodes": [{"name": "Breadboard_400", "mesh": 0}],
        "meshes": [{
            "name": "Breadboard_400",
            "primitives": [{
                "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                "indices": 3,
                "material": 0,
                "mode": 4,
            }],
        }],
        "materials": [{
            "name": "Breadboard_Body",
            "doubleSided": True,
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "metallicFactor": 0.02,
                "roughnessFactor": 0.55,
            },
        }],
        "textures": [{"sampler": 0, "source": 0}],
        "images": [{"bufferView": out_img_bv, "mimeType": "image/jpeg", "name": "Breadboard_Body"}],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
        "accessors": accessors,
        "bufferViews": buffer_views,
    }

    total_len = write_glb(dst_glb_path, out_gltf, bin_bytes)
    dims = [round(gmax[i] - gmin[i], 2) for i in range(3)]
    return total_len, len(all_pos), 1, 1, dims


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    arduino_dst = os.path.join(OUT_DIR, "arduinoUno.glb")
    sz, verts, mats, imgs, dims = package_arduino_uno(ARDUINO_SRC, arduino_dst)
    v_dims, v_mats = verify_glb(arduino_dst)
    print(f"[PACKAGED] arduinoUno.glb       | {sz/1024:6.1f} KB | verts={verts} | mats={mats} | imgs={imgs} | dims={v_dims}")
    print(f"           materials={v_mats}")

    bb_dst = os.path.join(OUT_DIR, "breadboard_link.glb")
    sz2, verts2, mats2, imgs2, dims2 = package_simple_gltf(BREADBOARD_LINK_SRC, bb_dst)
    v_dims2, v_mats2 = verify_glb(bb_dst)
    print(f"[PACKAGED] breadboard_link.glb  | {sz2/1024:6.1f} KB | verts={verts2} | mats={mats2} | imgs={imgs2} | dims={v_dims2}")
    print(f"           materials={v_mats2}")

    bb400_dst = os.path.join(OUT_DIR, "breadboard.glb")
    sz3, verts3, mats3, imgs3, dims3 = package_breadboard_400(BREADBOARD_400_SRC, bb400_dst)
    v_dims3, v_mats3 = verify_glb(bb400_dst)
    print(f"[PACKAGED] breadboard.glb       | {sz3/1024:6.1f} KB | verts={verts3} | mats={mats3} | imgs={imgs3} | dims={v_dims3}")
    print(f"           materials={v_mats3}")


if __name__ == "__main__":
    main()

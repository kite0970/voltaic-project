"""
Build 12 Tier-1 PBR + Vertex AO GLB assets replacing ALL procedural/code-generated 3D objects
in circuit-lab-vr (origin/main):
  Output directory: voltaic-project/public/models_vr_props/

  1. vr_smart_door_lifesize.glb  (1 unit = 1 m, articulated Door_Pivot + Deadbolt_Latch + Samsung_Lock_Unit)
  2. vr_power_supply_5v.glb      (mm, articulated Rocker_Switch + Power_Status_LED)
  3. vr_bench_power_supply.glb   (mm, articulated Knob_Voltage + Knob_Current + PSU_Display)
  4. vr_multimeter.glb           (mm, DMM_Screen + 3D rotary selector + rubber holster)
  5. vr_probe_red.glb            (mm, ergonomic ribbed red test probe)
  6. vr_probe_black.glb          (mm, ergonomic ribbed black test probe)
  7. vr_trash_bin.glb            (mm, fluted lab e-waste bin + articulated Lid_Pivot + foot pedal)
  8. vr_workbench_main.glb       (1 unit = 1 m, 2.88 x 0.82 x 1.472 m ESD lab workbench)
  9. vr_workbench_test.glb       (1 unit = 1 m, 1.10 x 0.82 x 1.50 m side test bench + shelf)
 10. vr_lab_chair.glb            (1 unit = 1 m, ergonomic ESD task chair + 5-star casters)
 11. vr_lab_monitor.glb          (mm, wide lab telemetry monitor + VESA stand + Monitor_Screen)
 12. vr_guide_tablet.glb         (mm, rugged aluminum lab guide tablet + Tablet_Screen)

Does NOT touch peri-main/, electronics_components/, catalog.ts, or models3d.ts.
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
    load_font,
    make_artwork_pbr,
    make_tiling_pbr,
)

ROOT = "/Users/kimsuyeon/Downloads/3d/voltaic-project"
OUT_DIR = os.path.join(ROOT, "public", "models_vr_props")
LOCK_GLB = os.path.join(ROOT, "public", "models", "samsungDoorLock.glb")


# ==============================================================================
# Shared Multi-Node Articulated GLB Exporter & Material Utilities
# ==============================================================================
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
    used = sorted(k for k, t in b.mat_tris.items() if t)
    unocc = set()
    for m in used:
        if m in b.unoccluded_mats:
            unocc.update(b.mat_tris[m])
    colors = b._compute_vertex_ao(b.verts, b.norms, unocc)
    return b.verts, b.norms, b.uvs, colors, {m: b.mat_tris[m] for m in used}


def make_wood_pbr(base_rgb=(176, 138, 94), delta_rgb=(36, 26, 18), w=512, h=512, freq=26.0, seed=1):
    """Procedural warm birch/oak/walnut wood-grain BaseColor + ORM + Normal (POT)."""
    b_px = bytearray(w * h * 3)
    h_px = bytearray(w * h)
    r_px = bytearray(w * h)
    m_img = Image.new("L", (256, 256), 6)
    for y in range(h):
        vy = y / h
        for x in range(w):
            vx = x / w
            ring = math.sin(vx * freq + math.sin(vy * 8.0 + vx * 3.5 + seed) * 1.6) * 0.5 + 0.5
            fine = math.sin(vx * (freq * 4.5) + math.sin(vy * 24.0 + seed) * 0.55) * 0.5 + 0.5
            g = ring * 0.72 + fine * 0.28
            idx = y * w + x
            o = idx * 3
            b_px[o] = int(clamp(base_rgb[0] + (g - 0.5) * delta_rgb[0], 18, 245))
            b_px[o + 1] = int(clamp(base_rgb[1] + (g - 0.5) * delta_rgb[1], 14, 240))
            b_px[o + 2] = int(clamp(base_rgb[2] + (g - 0.5) * delta_rgb[2], 10, 235))
            h_px[idx] = int(clamp(100 + g * 62, 40, 220))
            r_px[idx] = int(clamp(142 - g * 30, 82, 185))
    base = Image.frombytes("RGB", (w, h), bytes(b_px))
    h_l = Image.frombytes("L", (w, h), bytes(h_px)).filter(ImageFilter.GaussianBlur(radius=0.6))
    r_l = Image.frombytes("L", (w, h), bytes(r_px))
    ao_l = h_l.point(lambda p: int(clamp(224 + (p / 255.0) * 31, 205, 255)))
    nrm = height_to_normal_img(h_l.resize((256, 256), Image.Resampling.BILINEAR), strength=1.4)
    orm = Image.merge("RGB", (
        ao_l.resize((256, 256), Image.Resampling.BILINEAR),
        r_l.resize((256, 256), Image.Resampling.BILINEAR),
        m_img,
    ))
    return base, orm, nrm


def make_steel_door_pbr(
    base_rgb=(66, 71, 78),
    metallic=0.78,
    rough_base=0.38,
    w=512,
    h=512,
    seed=11,
):
    """Sleek flat architectural dark-gray hairline/powder-coated steel door PBR (BaseColor + ORM + Normal)."""
    b_px = bytearray(w * h * 3)
    h_px = bytearray(w * h)
    r_px = bytearray(w * h)
    m_px = bytearray(w * h)

    # Fine 1-pixel deterministic hairline streak value per row (no low-frequency ripples!)
    row_hair = []
    for y in range(h):
        hv = ((y * 2654435761 + seed * 1597334677) & 0xFFFFFFFF)
        hv = ((hv ^ (hv >> 13)) * 1274126177) & 0xFFFFFFFF
        row_hair.append(((hv ^ (hv >> 16)) & 0xFF) / 255.0)

    for y in range(h):
        rh = row_hair[y]
        for x in range(w):
            # Fine powder-coat / rolled steel micro-grain
            hv = ((x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF)
            hv = ((hv ^ (hv >> 13)) * 1274126177) & 0xFFFFFFFF
            noise = ((hv ^ (hv >> 16)) & 0xFF) / 255.0

            # Smooth long-span hairline fade along X (very subtle)
            hx = ((x // 32) * 1664525 + y * 1013904223 + seed * 73856093) & 0xFFFFFFFF
            hx_next = (((x // 32 + 1) % (w // 32)) * 1664525 + y * 1013904223 + seed * 73856093) & 0xFFFFFFFF
            t = (x % 32) / 32.0
            span_a = ((hx ^ (hx >> 16)) & 0xFF) / 255.0
            span_b = ((hx_next ^ (hx_next >> 16)) & 0xFF) / 255.0
            streak = span_a * (1.0 - t) + span_b * t

            grain = rh * 0.45 + streak * 0.30 + noise * 0.25

            idx = y * w + x
            o = idx * 3
            delta = (grain - 0.5) * 9.0
            b_px[o] = int(clamp(base_rgb[0] + delta, 24, 215))
            b_px[o + 1] = int(clamp(base_rgb[1] + delta, 26, 220))
            b_px[o + 2] = int(clamp(base_rgb[2] + delta * 1.04, 28, 228))

            # Subtle height relief for crisp flat brushed steel (zero wavy distortion)
            h_px[idx] = int(clamp(118 + (grain - 0.5) * 24.0, 96, 148))
            r_val = clamp(rough_base + (0.5 - grain) * 0.06 + (noise - 0.5) * 0.03, 0.26, 0.54)
            r_px[idx] = int(clamp(r_val * 255.0, 62, 145))
            m_val = clamp(metallic + (grain - 0.5) * 0.04, 0.68, 0.92)
            m_px[idx] = int(clamp(m_val * 255.0, 172, 238))

    base = Image.frombytes("RGB", (w, h), bytes(b_px))
    h_l = Image.frombytes("L", (w, h), bytes(h_px))
    r_l = Image.frombytes("L", (w, h), bytes(r_px))
    m_l = Image.frombytes("L", (w, h), bytes(m_px))
    ao_l = h_l.point(lambda p: int(clamp(236 + ((p - 118) / 24.0) * 18.0, 224, 255)))
    nrm = height_to_normal_img(h_l, strength=0.42)
    orm = Image.merge("RGB", (ao_l, r_l, m_l))
    return base, orm, nrm


def make_fabric_pbr(base_rgb=(66, 94, 114), size=256):
    """Woven ESD upholstery fabric BaseColor + ORM + Normal."""
    b_px = bytearray(size * size * 3)
    h_px = bytearray(size * size)
    r_px = bytearray(size * size)
    for y in range(size):
        for x in range(size):
            wx = math.sin(x * math.pi * 2 * 24 / size)
            wy = math.sin(y * math.pi * 2 * 24 / size)
            weave = (wx * wy) * 0.5 + 0.5
            idx = y * size + x
            o = idx * 3
            d = (weave - 0.5) * 18.0
            b_px[o] = int(clamp(base_rgb[0] + d, 20, 230))
            b_px[o + 1] = int(clamp(base_rgb[1] + d, 20, 230))
            b_px[o + 2] = int(clamp(base_rgb[2] + d, 20, 230))
            h_px[idx] = int(clamp(96 + weave * 74, 40, 220))
            r_px[idx] = int(clamp(215 - weave * 20, 175, 240))
    base = Image.frombytes("RGB", (size, size), bytes(b_px))
    h_l = Image.frombytes("L", (size, size), bytes(h_px))
    r_l = Image.frombytes("L", (size, size), bytes(r_px))
    ao_l = h_l.point(lambda p: int(clamp(205 + (p / 255.0) * 50, 185, 255)))
    nrm = height_to_normal_img(h_l, strength=2.2)
    orm = Image.merge("RGB", (ao_l, r_l, Image.new("L", (size, size), 4)))
    return base, orm, nrm


def export_articulated_glb(out_path, root_name, parts, mat_defs, extra_hooks=None, external_meshes=None):
    """
    Export a multi-node articulated glTF 2.0 GLB with full PBR (BaseColor/ORM/Normal) + Vertex AO.
    parts: list of dicts:
      - name: node name
      - builder: Tier1Builder (or None if parent-only / external)
      - translation: [x,y,z] optional
      - children_indices: list of indices in `parts` (resolved to node indices +1)
      - external_key: optional key into external_meshes
    mat_defs: dict mat_name -> dict(rgba, style/metallic/roughness, OR base_png/orm_png/nrm_png, emissive, doubleSided)
    """
    bin_buf = bytearray()
    buffer_views = []
    accessors = []
    images = []
    textures = []
    materials = []
    mat_map = {}

    def align4():
        rem = len(bin_buf) % 4
        if rem:
            bin_buf.extend(b"\x00" * (4 - rem))

    def add_bv(raw, target=None):
        align4()
        off = len(bin_buf)
        bin_buf.extend(raw)
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(raw)}
        if target is not None:
            bv["target"] = target
        buffer_views.append(bv)
        return len(buffer_views) - 1

    def embed_png(png_bytes):
        bv = add_bv(png_bytes)
        img_i = len(images)
        images.append({"bufferView": bv, "mimeType": "image/png"})
        tex_i = len(textures)
        textures.append({"sampler": 0, "source": img_i})
        return tex_i

    for mname, md in mat_defs.items():
        if "orm_png" in md and "nrm_png" in md:
            orm_png, nrm_png = md["orm_png"], md["nrm_png"]
            met, rgh = 1.0, 1.0
        else:
            style = md.get("style", "matte_plastic")
            m_val = md.get("metallic", 0.05)
            r_val = md.get("roughness", 0.5)
            orm_png, nrm_png = make_tiling_pbr(style, m_val, r_val, size=256)
            met, rgh = 1.0, 1.0

        pbr = {"metallicFactor": met, "roughnessFactor": rgh}
        if "base_png" in md and md["base_png"] is not None:
            pbr["baseColorTexture"] = {"index": embed_png(md["base_png"])}
            pbr["baseColorFactor"] = md.get("rgba", [1.0, 1.0, 1.0, 1.0])
        else:
            pbr["baseColorFactor"] = md.get("rgba", [0.8, 0.8, 0.8, 1.0])

        orm_tex = embed_png(orm_png)
        nrm_tex = embed_png(nrm_png)
        pbr["metallicRoughnessTexture"] = {"index": orm_tex}

        mat_obj = {
            "name": mname,
            "pbrMetallicRoughness": pbr,
            "occlusionTexture": {"index": orm_tex, "strength": md.get("ao_strength", 0.85)},
            "normalTexture": {"index": nrm_tex, "scale": md.get("normal_scale", 0.85)},
        }
        if "emissive_png" in md and md["emissive_png"] is not None:
            mat_obj["emissiveTexture"] = {"index": embed_png(md["emissive_png"])}
            mat_obj["emissiveFactor"] = md.get("emissiveFactor", [1.0, 1.0, 1.0])
        elif "emissiveFactor" in md:
            mat_obj["emissiveFactor"] = md["emissiveFactor"]
        if md.get("alphaMode"):
            mat_obj["alphaMode"] = md["alphaMode"]
        if md.get("doubleSided"):
            mat_obj["doubleSided"] = True

        mat_map[mname] = len(materials)
        materials.append(mat_obj)

    meshes = []

    def add_mesh_data(name, verts, norms, uvs, colors, mat_tris_dict):
        n = len(verts)
        pos_b = bytearray(n * 12)
        nrm_b = bytearray(n * 12)
        uv_b = bytearray(n * 8)
        col_b = bytearray(n * 12)
        vmin = [1e18, 1e18, 1e18]
        vmax = [-1e18, -1e18, -1e18]
        for i in range(n):
            x, y, z = verts[i]
            nx, ny, nz = norms[i]
            u, v = uvs[i]
            c = colors[i]
            r, g, b = c[0], c[1], c[2]
            if r > 1.0 or g > 1.0 or b > 1.0:
                r, g, b = r / 255.0, g / 255.0, b / 255.0
            struct.pack_into("<3f", pos_b, i * 12, x, y, z)
            struct.pack_into("<3f", nrm_b, i * 12, nx, ny, nz)
            struct.pack_into("<2f", uv_b, i * 8, u, v)
            struct.pack_into("<3f", col_b, i * 12, r, g, b)
            if x < vmin[0]: vmin[0] = x
            if y < vmin[1]: vmin[1] = y
            if z < vmin[2]: vmin[2] = z
            if x > vmax[0]: vmax[0] = x
            if y > vmax[1]: vmax[1] = y
            if z > vmax[2]: vmax[2] = z

        bv_p = add_bv(bytes(pos_b), 34962)
        bv_n = add_bv(bytes(nrm_b), 34962)
        bv_u = add_bv(bytes(uv_b), 34962)
        bv_c = add_bv(bytes(col_b), 34962)

        acc_p = len(accessors)
        accessors.append({"bufferView": bv_p, "componentType": 5126, "count": n, "type": "VEC3", "min": vmin, "max": vmax})
        acc_n = len(accessors)
        accessors.append({"bufferView": bv_n, "componentType": 5126, "count": n, "type": "VEC3"})
        acc_u = len(accessors)
        accessors.append({"bufferView": bv_u, "componentType": 5126, "count": n, "type": "VEC2"})
        acc_c = len(accessors)
        accessors.append({"bufferView": bv_c, "componentType": 5126, "count": n, "type": "VEC3"})

        prims = []
        for mname, idxs in mat_tris_dict.items():
            if not idxs:
                continue
            ib = bytearray(len(idxs) * 4)
            for k, idx in enumerate(idxs):
                struct.pack_into("<I", ib, k * 4, idx)
            bv_i = add_bv(bytes(ib), 34963)
            acc_i = len(accessors)
            accessors.append({"bufferView": bv_i, "componentType": 5125, "count": len(idxs), "type": "SCALAR"})
            prims.append({
                "attributes": {"POSITION": acc_p, "NORMAL": acc_n, "TEXCOORD_0": acc_u, "COLOR_0": acc_c},
                "indices": acc_i,
                "material": mat_map[mname],
            })
        mi = len(meshes)
        meshes.append({"name": name, "primitives": prims})
        return mi

    # Compute overall world bounding box across all parts for accessors[0] consistency
    # First build all meshes; note gltf nodes start with root at index 0, parts at 1..len(parts)
    nodes = [{"name": root_name, "children": []}]
    child_set = set()
    for p in parts:
        for ci in p.get("children_indices", []):
            child_set.add(ci)

    for idx, p in enumerate(parts):
        node = {"name": p["name"]}
        if "translation" in p:
            node["translation"] = p["translation"]
        if p.get("children_indices"):
            node["children"] = [ci + 1 for ci in p["children_indices"]]
        if p.get("builder") is not None:
            mdata = extract_builder_mesh(p["builder"])
            node["mesh"] = add_mesh_data(p["name"], *mdata)
        elif p.get("external_key") and external_meshes:
            mdata = external_meshes[p["external_key"]]
            node["mesh"] = add_mesh_data(p["name"], *mdata)
        nodes.append(node)
        if idx not in child_set:
            nodes[0]["children"].append(idx + 1)

    align4()
    asset = {"version": "2.0", "generator": "VOLTAIC Tier-1 VR Lab Prop Pipeline"}
    if extra_hooks:
        asset["extras"] = {"animationHooks": extra_hooks}

    gltf = {
        "asset": asset,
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

    j_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(j_bytes) % 4:
        j_bytes += b" "
    b_bytes = bytes(bin_buf)
    total = 12 + 8 + len(j_bytes) + 8 + len(b_bytes)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<3I", 0x46546C67, 2, total))
        f.write(struct.pack("<2I", len(j_bytes), 0x4E4F534A))
        f.write(j_bytes)
        f.write(struct.pack("<2I", len(b_bytes), 0x004E4942))
        f.write(b_bytes)
    kb = os.path.getsize(out_path) / 1024.0
    print(f"[VR-PROP] {os.path.basename(out_path):32s} -> {kb:7.1f} KB")


# ==============================================================================
# 1. vr_smart_door_lifesize.glb  (1 unit = 1 m, 0.9 x 2.1 x 0.045 m leaf!)
# ==============================================================================
def build_vr_smart_door_lifesize():
    # Load Tier-1 Samsung door lock (in mm) and scale 0.001 -> exact real meters (88 x 384.5 x 175.6 mm)
    l_gltf, l_bin = load_glb_raw(LOCK_GLB)
    l_mesh = l_gltf["meshes"][0]
    p0 = l_mesh["primitives"][0]
    l_pos = unpack_acc(l_gltf, l_bin, p0["attributes"]["POSITION"])
    l_nrm = unpack_acc(l_gltf, l_bin, p0["attributes"]["NORMAL"])
    l_uv = unpack_acc(l_gltf, l_bin, p0["attributes"]["TEXCOORD_0"])
    l_col = unpack_acc(l_gltf, l_bin, p0["attributes"]["COLOR_0"])

    # Position Samsung lock on the right side of the 0.9m door leaf (Door_Pivot local space: x=0..0.90, y=0..2.10)
    # Lock center at x=0.79m (11cm from latch edge), y=1.06m (ergonomic handle height), z=0.0m (straddling 45mm door!)
    # Note: samsungDoorLock.glb spans y in [0, 384.55] mm, x in [-44, 44], z in [-87.8, 87.8]
    # Center vertically around y = 1.06 -> y_offset = 1.06 - 0.192 = 0.868m
    scale = 0.001
    lx, ly, lz = 0.79, 0.868, 0.0
    t_pos = [(x * scale + lx, y * scale + ly, z * scale + lz) for (x, y, z) in l_pos]

    l_mat_tris = {}
    l_mat_defs = {}
    for prim in l_mesh["primitives"]:
        m_obj = l_gltf["materials"][prim["material"]]
        mname = m_obj["name"]
        l_mat_tris[mname] = unpack_acc(l_gltf, l_bin, prim["indices"])

        pbr = m_obj["pbrMetallicRoughness"]
        def _img_png(tex_info):
            if not tex_info:
                return None
            img_idx = l_gltf["textures"][tex_info["index"]]["source"]
            bv = l_gltf["bufferViews"][l_gltf["images"][img_idx]["bufferView"]]
            return l_bin[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]

        l_mat_defs[mname] = {
            "rgba": pbr.get("baseColorFactor", [1, 1, 1, 1]),
            "base_png": _img_png(pbr.get("baseColorTexture")),
            "orm_png": _img_png(pbr.get("metallicRoughnessTexture")),
            "nrm_png": _img_png(m_obj.get("normalTexture")),
            "emissive_png": _img_png(m_obj.get("emissiveTexture")),
            "emissiveFactor": m_obj.get("emissiveFactor", [0, 0, 0]) if m_obj.get("emissiveTexture") else None,
            "doubleSided": m_obj.get("doubleSided", False),
        }
        if l_mat_defs[mname]["emissiveFactor"] is None:
            l_mat_defs[mname].pop("emissiveFactor")

    # Static architectural wall frame + threshold + aluminum jamb + hinges + wall RFID reader
    wf = Tier1Builder("Wall_Frame", uv_scale=1.2)
    # Floor threshold platform (2.50 x 0.025 x 2.00 m, y = 0..0.025)
    wf.add_beveled_box("Floor_Threshold", 0.0, 0.0125, 0.0, 2.50, 0.025, 2.00, bevel=0.004)
    # Stainless door sill threshold strip directly under door
    wf.add_beveled_box("Aluminum_Jamb", 0.0, 0.027, 0.0, 0.96, 0.008, 0.16, bevel=0.002)
    # Architectural plaster walls (left, right, header) matching smart-door-lifesize.jsx opening (0.90 x 2.10m)
    wf.add_beveled_box("Wall_Plaster", -0.87, 1.26, 0.0, 0.76, 2.48, 0.15, bevel=0.008)
    wf.add_beveled_box("Wall_Plaster", +0.87, 1.26, 0.0, 0.76, 2.48, 0.15, bevel=0.008)
    wf.add_beveled_box("Wall_Plaster", 0.0, 2.33, 0.0, 1.04, 0.34, 0.15, bevel=0.008)
    # Dark anodized aluminum baseboard trim along floor
    wf.add_beveled_box("Baseboard_Dark", -0.87, 0.075, 0.078, 0.75, 0.10, 0.012, bevel=0.002)
    wf.add_beveled_box("Baseboard_Dark", +0.87, 0.075, 0.078, 0.75, 0.10, 0.012, bevel=0.002)
    wf.add_beveled_box("Baseboard_Dark", -0.87, 0.075, -0.078, 0.75, 0.10, 0.012, bevel=0.002)
    wf.add_beveled_box("Baseboard_Dark", +0.87, 0.075, -0.078, 0.75, 0.10, 0.012, bevel=0.002)

    # Recessed dark anodized aluminum door jamb surround (left, right, top)
    wf.add_beveled_box("Aluminum_Jamb", -0.475, 1.09, 0.0, 0.05, 2.14, 0.172, bevel=0.005)
    wf.add_beveled_box("Aluminum_Jamb", +0.475, 1.09, 0.0, 0.05, 2.14, 0.172, bevel=0.005)
    wf.add_beveled_box("Aluminum_Jamb", 0.0, 2.135, 0.0, 1.00, 0.05, 0.172, bevel=0.005)
    # Right strike plate & mortise pocket
    wf.add_beveled_box("Steel_Hardware", +0.449, 1.06, 0.0, 0.006, 0.16, 0.046, bevel=0.001)
    wf.add_box("Recess_Dark", +0.453, 1.06, 0.0, 0.008, 0.048, 0.022)
    # 3 Heavy-duty brushed stainless barrel hinges along left hinge line x = -0.450
    for hy in (0.30, 1.06, 1.82):
        wf.add_cylinder("Steel_Hardware", -0.450, hy, 0.026, 0.011, 0.011, 0.11, axis="y", segs=18)
        wf.add_cylinder("Steel_Hardware", -0.450, hy + 0.058, 0.026, 0.013, 0.013, 0.008, axis="y", segs=18)
        wf.add_cylinder("Steel_Hardware", -0.450, hy - 0.058, 0.026, 0.013, 0.013, 0.008, axis="y", segs=18)
        wf.add_beveled_box("Steel_Hardware", -0.450, hy, 0.0, 0.006, 0.105, 0.042, bevel=0.001)

    # Exterior wall-mounted RFID reader badge module (at x = +0.64, y = 1.40, z = +0.088)
    wf.add_beveled_box("RFID_Reader_Body", 0.64, 1.40, 0.088, 0.095, 0.135, 0.024, bevel=0.005)
    wf.add_beveled_box("RFID_Reader_Face", 0.64, 1.40, 0.101, 0.080, 0.120, 0.004, bevel=0.002)
    wf.add_beveled_box("RFID_Status_LED", 0.64, 1.448, 0.104, 0.042, 0.008, 0.003, bevel=0.001)

    # Door_Leaf inside Door_Pivot (pivot at [-0.45, 0.0, 0.0], leaf spans x = 0..0.90, y = 0.028..2.108)
    dl = Tier1Builder("Door_Leaf", uv_scale=0.55)
    # Main architectural dark-gray brushed steel security door leaf (0.896 x 2.080 x 0.045 m)
    # Note: Material name "Door_Leaf_Wood" is preserved for VR X-Ray animationHooks compatibility.
    dl.add_beveled_box("Door_Leaf_Wood", 0.448, 1.068, 0.0, 0.896, 2.080, 0.045, bevel=0.004)
    # Stamped architectural steel inset panels on front (+Z) and back (-Z)
    for zs in (+0.0235, -0.0235):
        dl.add_beveled_box("Door_Leaf_Trim", 0.448, 1.56, zs, 0.66, 0.82, 0.004, bevel=0.0015)
        dl.add_beveled_box("Door_Leaf_Trim", 0.448, 0.56, zs, 0.66, 0.82, 0.004, bevel=0.0015)
    # Brushed stainless mortise edge faceplate on right latch edge (x = 0.896)
    dl.add_beveled_box("Steel_Hardware", 0.896, 1.06, 0.0, 0.005, 0.22, 0.028, bevel=0.001)
    dl.add_combo_screw("Steel_Hardware", 0.899, 1.145, 0.0, 0.0045, 0.002, axis="x")
    dl.add_combo_screw("Steel_Hardware", 0.899, 0.975, 0.0, 0.0045, 0.002, axis="x")

    # Deadbolt_Latch inside Door_Pivot (x = 0.896..0.942 m, retracts by -0.050 m into door edge)
    db = Tier1Builder("Deadbolt_Latch", uv_scale=8.0)
    db.add_beveled_box("Steel_Hardware", 0.916, 1.06, 0.0, 0.050, 0.036, 0.015, bevel=0.002)
    db.add_beveled_box("Steel_Hardware", 0.908, 1.01, 0.0, 0.036, 0.020, 0.013, bevel=0.002)

    # Dark-gray brushed steel door PBR textures (BaseColor + ORM + Normal)
    steel_b, steel_orm, steel_nrm = make_steel_door_pbr((68, 73, 80), metallic=0.80, rough_base=0.39, w=512, h=512, seed=11)
    trim_b, trim_orm, trim_nrm = make_steel_door_pbr((52, 57, 64), metallic=0.84, rough_base=0.35, w=256, h=256, seed=23)

    mat_defs = {
        "Floor_Threshold": {"rgba": [0.76, 0.79, 0.81, 1.0], "style": "ceramic", "metallic": 0.04, "roughness": 0.72},
        "Wall_Plaster": {"rgba": [0.89, 0.91, 0.93, 1.0], "style": "matte_plastic", "metallic": 0.02, "roughness": 0.86},
        "Baseboard_Dark": {"rgba": [0.22, 0.27, 0.32, 1.0], "style": "satin_plastic", "metallic": 0.15, "roughness": 0.55},
        "Aluminum_Jamb": {"rgba": [0.24, 0.29, 0.34, 1.0], "style": "brushed_metal", "metallic": 0.82, "roughness": 0.34},
        "Steel_Hardware": {"rgba": [0.82, 0.85, 0.88, 1.0], "style": "brushed_metal", "metallic": 0.92, "roughness": 0.22},
        "Recess_Dark": {"rgba": [0.06, 0.07, 0.08, 1.0], "style": "matte_plastic", "metallic": 0.10, "roughness": 0.85},
        "RFID_Reader_Body": {"rgba": [0.14, 0.18, 0.22, 1.0], "style": "satin_plastic", "metallic": 0.12, "roughness": 0.42},
        "RFID_Reader_Face": {"rgba": [0.06, 0.09, 0.12, 1.0], "style": "clear_glass", "metallic": 0.08, "roughness": 0.12},
        "RFID_Status_LED": {"rgba": [0.20, 0.78, 0.96, 1.0], "style": "clear_glass", "metallic": 0.0, "roughness": 0.15, "emissiveFactor": [0.18, 0.72, 0.92]},
        "Door_Leaf_Wood": {"rgba": [1, 1, 1, 1], "base_png": img_to_png_bytes(steel_b), "orm_png": img_to_png_bytes(steel_orm), "nrm_png": img_to_png_bytes(steel_nrm), "normal_scale": 0.45},
        "Door_Leaf_Trim": {"rgba": [1, 1, 1, 1], "base_png": img_to_png_bytes(trim_b), "orm_png": img_to_png_bytes(trim_orm), "nrm_png": img_to_png_bytes(trim_nrm), "normal_scale": 0.40},
    }
    mat_defs.update(l_mat_defs)

    parts = [
        {"name": "Wall_Frame", "builder": wf},
        {"name": "Door_Pivot", "translation": [-0.45, 0.0, 0.0], "children_indices": [2, 3, 4]},
        {"name": "Door_Leaf", "builder": dl},
        {"name": "Deadbolt_Latch", "builder": db},
        {"name": "Samsung_Lock_Unit", "external_key": "lock"},
    ]
    hooks = {
        "units": "meters",
        "doorPivotNode": "Door_Pivot",
        "doorOpenRadY": -1.43,
        "deadboltNode": "Deadbolt_Latch",
        "deadboltRetractMetersX": -0.050,
        "touchPanelMaterial": "Lock_TouchPanel_Glass",
        "doorLeafMaterial": "Door_Leaf_Wood",
        "rfidLedMaterial": "RFID_Status_LED",
    }
    export_articulated_glb(
        os.path.join(OUT_DIR, "vr_smart_door_lifesize.glb"),
        "LifeSizeSmartDoor_Root",
        parts,
        mat_defs,
        extra_hooks=hooks,
        external_meshes={"lock": (t_pos, l_nrm, l_uv, l_col, l_mat_tris)},
    )


# ==============================================================================
# 2. vr_power_supply_5v.glb  (224 x 162 x 144 mm, articulated Rocker_Switch)
# ==============================================================================
def build_vr_power_supply_5v():
    # Front silkscreened faceplate artwork (512 x 256 POT)
    fp = Image.new("RGB", (512, 256), (34, 44, 54))
    d = ImageDraw.Draw(fp)
    # Brushed subtle horizontal streaks
    for y in range(0, 256, 2):
        shade = 34 + (y % 6)
        d.line([(0, y), (512, y)], fill=(shade, shade + 10, shade + 20))
    d.rectangle([12, 12, 500, 244], outline=(110, 145, 165), width=3)
    d.rectangle([18, 18, 494, 68], fill=(24, 66, 86))
    f_big = load_font(34, True)
    f_med = load_font(22, True)
    f_sm = load_font(18, False)
    d.text((34, 24), "VOLTAIC  5V DC", fill=(235, 248, 255), font=f_big)
    d.text((360, 32), "EDU-5V2A", fill=(126, 224, 210), font=f_med)
    d.text((36, 88), "REGULATED POWER MODULE", fill=(185, 208, 222), font=f_sm)
    d.text((36, 114), "OUT: 5.0V DC  |  MAX 2.0A", fill=(140, 215, 190), font=f_sm)
    d.text((370, 92), "PWR", fill=(220, 232, 240), font=f_sm)
    d.text((120, 206), "+5V", fill=(248, 122, 118), font=f_med)
    d.text((340, 206), "GND", fill=(180, 198, 212), font=f_med)
    fp_b, fp_orm, fp_nrm = make_artwork_pbr(fp, default_rough=0.38, default_metal=0.45)

    body = Tier1Builder("Power5V_Body", uv_scale=0.015)
    # 4 rubber feet (Y = 0..8)
    for fx in (-88, 88):
        for fz in (-50, 50):
            body.add_cylinder("Rubber_Foot", fx, 4.0, fz, 13.0, 11.0, 8.0, axis="y", segs=20)
    # Main anodized aluminum chassis (224 x 136 x 144 mm, Y = 8..144)
    body.add_beveled_box("Alum_Enclosure", 0, 76, 0, 224, 136, 144, bevel=5.5)
    # Front and rear dark anodized bezel collars
    body.add_beveled_box("Bezel_Dark", 0, 76, 69, 218, 130, 8, bevel=2.5)
    body.add_beveled_box("Bezel_Dark", 0, 76, -69, 218, 130, 8, bevel=2.5)
    # Side cooling vent louvers (left & right)
    for sx in (-112.5, 112.5):
        for i in range(6):
            vz = -40 + i * 16
            body.add_beveled_box("Vent_Slot", sx, 84, vz, 3.0, 62, 6.5, bevel=0.8)
    # Front silkscreened faceplate quad (mapped [0,1] UV!)
    x0, x1, y0, y1, zf = -102, 102, 18, 134, 73.6
    body.add_quad("Front_Faceplate", (x0, y0, zf), (x1, y0, zf), (x1, y1, zf), (x0, y1, zf),
                  n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # 4 front corner Phillips screws
    for sx in (-94, 94):
        for sy in (26, 126):
            body.add_combo_screw("Chrome_Metal", sx, sy, 74.2, 3.8, 2.2, axis="z")
    # Power pilot LED bezel & jewel
    body.add_ring("Chrome_Metal", 58, 76, 74.0, 5.2, 7.6, 3.0, axis="z", segs=20)
    body.add_cylinder("Power_Status_LED", 58, 76, 75.5, 4.8, 4.4, 4.0, axis="z", segs=20)
    # Front binding posts: Red (+5V) at x=-46, Black (GND) at x=+46
    for bx, mat_c in ((-46, "Terminal_Red"), (46, "Terminal_Black")):
        body.add_cylinder("Bezel_Dark", bx, 46, 74.5, 12.5, 12.5, 4.0, axis="z", segs=24)
        body.add_knurled_cylinder(mat_c, bx, 46, 84.0, 10.2, 16.0, axis="z", teeth=20, depth=0.6)
        body.add_cylinder("Brass_Post", bx, 46, 94.0, 4.5, 4.5, 8.0, axis="z", segs=18)
    # Top recessed rocker switch bezel housing (Y = 144..154)
    body.add_beveled_box("Switch_Bezel", 0, 149, 0, 132, 10, 92, bevel=3.0)
    body.add_box("Vent_Slot", 0, 152, 0, 112, 6, 72)

    # Articulated Rocker_Switch node (pivot at [0, 153, 0])
    rk = Tier1Builder("Rocker_Switch", uv_scale=0.025)
    # Sculpted curved rocker actuator paddle
    rk.add_beveled_box("Rocker_Red", 0, 10, 0, 104, 18, 64, bevel=3.2)
    rk.add_beveled_box("Rocker_Red", 0, 20, -18, 96, 6, 22, bevel=2.0)
    rk.add_beveled_box("Rocker_Red", 0, 20, +18, 96, 6, 22, bevel=2.0)
    # Raised I / O symbols on top
    rk.add_beveled_box("Legend_White", 0, 23.5, -18, 5, 2, 14, bevel=0.5)
    rk.add_ring("Legend_White", 0, 23.5, +18, 5.5, 8.5, 2.0, axis="y", segs=20)

    mat_defs = {
        "Rubber_Foot": {"rgba": [0.10, 0.11, 0.12, 1.0], "style": "rubber", "metallic": 0.02, "roughness": 0.88},
        "Alum_Enclosure": {"rgba": [0.76, 0.81, 0.85, 1.0], "style": "brushed_metal", "metallic": 0.82, "roughness": 0.30},
        "Bezel_Dark": {"rgba": [0.14, 0.19, 0.24, 1.0], "style": "matte_plastic", "metallic": 0.10, "roughness": 0.52},
        "Vent_Slot": {"rgba": [0.05, 0.06, 0.08, 1.0], "style": "matte_plastic", "metallic": 0.08, "roughness": 0.85},
        "Front_Faceplate": {"rgba": [1, 1, 1, 1], "base_png": fp_b, "orm_png": fp_orm, "nrm_png": fp_nrm},
        "Chrome_Metal": {"rgba": [0.88, 0.90, 0.92, 1.0], "style": "lathed_metal", "metallic": 0.94, "roughness": 0.18},
        "Brass_Post": {"rgba": [0.88, 0.72, 0.32, 1.0], "style": "lathed_metal", "metallic": 0.92, "roughness": 0.22},
        "Power_Status_LED": {"rgba": [0.16, 0.92, 0.56, 1.0], "style": "clear_glass", "metallic": 0.0, "roughness": 0.14, "emissiveFactor": [0.12, 0.85, 0.48]},
        "Terminal_Red": {"rgba": [0.84, 0.16, 0.16, 1.0], "style": "satin_plastic", "metallic": 0.04, "roughness": 0.36},
        "Terminal_Black": {"rgba": [0.14, 0.15, 0.17, 1.0], "style": "satin_plastic", "metallic": 0.04, "roughness": 0.38},
        "Switch_Bezel": {"rgba": [0.15, 0.22, 0.28, 1.0], "style": "matte_plastic", "metallic": 0.08, "roughness": 0.48},
        "Rocker_Red": {"rgba": [0.80, 0.22, 0.22, 1.0], "style": "satin_plastic", "metallic": 0.04, "roughness": 0.32},
        "Legend_White": {"rgba": [0.95, 0.96, 0.98, 1.0], "style": "satin_plastic", "metallic": 0.02, "roughness": 0.40},
    }
    parts = [
        {"name": "Power5V_Body", "builder": body},
        {"name": "Rocker_Switch", "translation": [0.0, 153.0, 0.0], "builder": rk},
    ]
    hooks = {
        "units": "mm",
        "worktopScale": 0.003125,  # 1/320 -> exact 0.70 x 0.54 x 0.45 in 0.32 worktop units
        "rockerNode": "Rocker_Switch",
        "rockerOnRadX": -0.20,
        "rockerOffRadX": 0.20,
        "ledMaterial": "Power_Status_LED",
    }
    export_articulated_glb(os.path.join(OUT_DIR, "vr_power_supply_5v.glb"), "Power5V_Root", parts, mat_defs, extra_hooks=hooks)


# ==============================================================================
# 3. vr_bench_power_supply.glb (640 x 352 x 320 mm, articulated Knobs)
# ==============================================================================
def build_vr_bench_power_supply():
    # Front faceplate artwork (1024 x 512 POT) — quad maps x in [-298,+298] -> u in [0,1], y in [36,332] -> v in [1,0]
    fp = Image.new("RGB", (1024, 512), (222, 228, 230))
    d = ImageDraw.Draw(fp)
    d.rectangle([16, 16, 1008, 496], outline=(90, 112, 126), width=4)
    d.rectangle([28, 28, 996, 86], fill=(32, 54, 70))
    f_h = load_font(30, True)
    f_m = load_font(22, True)
    f_s = load_font(18, True)
    d.text((46, 40), "VOLTAIC PSU-3005  DC SUPPLY", fill=(236, 246, 250), font=f_h)
    d.text((795, 44), "0-30V / 5A", fill=(134, 224, 206), font=f_m)

    def x_to_px(x_mm):
        return int((x_mm + 298.0) / 596.0 * 1024.0)

    def y_to_px(y_mm):
        return int((332.0 - y_mm) / 296.0 * 512.0)

    # Dial markings precisely centered on Knob_Voltage (x=-10, y=132) & Knob_Current (x=+102, y=132)
    for k_mm, label in ((-10.0, "VOLTAGE"), (102.0, "CURRENT")):
        cx, cy = x_to_px(k_mm), y_to_px(132.0)
        for deg in range(-135, 136, 27):
            rad = math.radians(deg - 90)
            x1, y1 = cx + math.cos(rad) * 62, cy + math.sin(rad) * 62
            x2, y2 = cx + math.cos(rad) * 74, cy + math.sin(rad) * 74
            d.line([(x1, y1), (x2, y2)], fill=(52, 74, 88), width=3)
        d.text((cx, cy + 88), label, fill=(40, 60, 74), font=f_s, anchor="mm")

    d.text((x_to_px(214.0), y_to_px(188.0)), "OUTPUT", fill=(40, 60, 74), font=f_m, anchor="mm")
    for jx_mm, lbl, col in ((-238.0, "+OUT", (195, 38, 38)), (-176.0, "GND", (32, 128, 72)), (-114.0, "-OUT", (34, 42, 52))):
        d.text((x_to_px(jx_mm), y_to_px(56.0)), lbl, fill=col, font=f_s, anchor="mm")
    fp_b, fp_orm, fp_nrm = make_artwork_pbr(fp, default_rough=0.45, default_metal=0.18)

    body = Tier1Builder("BenchPSU_Body", uv_scale=0.008)
    # 4 heavy rubber feet (Y = 0..16)
    for fx in (-260, 260):
        for fz in (-118, 118):
            body.add_cylinder("Rubber_Black", fx, 8, fz, 24, 21, 16, axis="y", segs=20)
    # Main steel enclosure (640 x 336 x 320 mm, Y = 16..352)
    body.add_beveled_box("Chassis_Steel", 0, 184, 0, 640, 336, 320, bevel=10.0)
    # Front sculpted dark bezel surround
    body.add_beveled_box("Bezel_Dark", 0, 184, 156, 622, 316, 14, bevel=5.0)
    # Front instrument faceplate quad
    body.add_quad("PSU_Faceplate", (-298, 36, 163.5), (298, 36, 163.5), (298, 332, 163.5), (-298, 332, 163.5),
                  n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Recessed dual-readout display bezel + dark glass screen (`PSU_Display`)
    body.add_beveled_box("Bezel_Dark", -96, 232, 166, 356, 110, 8, bevel=3.0)
    body.add_quad("PSU_Display", (-262, 184, 170.5), (70, 184, 170.5), (70, 280, 170.5), (-262, 280, 170.5),
                  n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Side cooling louver slots (both sides)
    for sx in (-320.5, 320.5):
        for i in range(9):
            body.add_beveled_box("Vent_Dark", sx, 194, -108 + i * 27, 4, 168, 10, bevel=1.5)
    # Top ergonomic metal carry handle
    body.add_beveled_box("Metal_Trim", -145, 364, 0, 26, 24, 34, bevel=3.0)
    body.add_beveled_box("Metal_Trim", +145, 364, 0, 26, 24, 34, bevel=3.0)
    body.add_beveled_box("Rubber_Black", 0, 378, 0, 316, 20, 28, bevel=6.0)
    # Output toggle button on right side
    body.add_beveled_box("Bezel_Dark", 214, 134, 168, 112, 54, 10, bevel=3.0)
    body.add_beveled_box("Button_Green", 214, 134, 175, 96, 40, 10, bevel=3.0)
    # Three shrouded safety banana jacks (+ Red, GND Green, - Black) neatly spaced on left
    for jx, mat_c in ((-238, "Jack_Red"), (-176, "Jack_Green"), (-114, "Jack_Black")):
        body.add_cylinder(mat_c, jx, 104, 174, 17, 15.5, 20, axis="z", segs=24)
        body.add_ring("Metal_Trim", jx, 104, 184, 6, 11, 4, axis="z", segs=20)
        body.add_cylinder("Vent_Dark", jx, 104, 185, 5.5, 5.5, 4, axis="z", segs=16)

    # Articulated machined knurled rotary knobs (Voltage & Current)
    def make_knob(name):
        kb = Tier1Builder(name, uv_scale=0.04)
        kb.add_knurled_cylinder("Knob_Alum", 0, 0, 14, 26, 28, axis="z", teeth=28, depth=1.1)
        kb.add_cylinder("Metal_Trim", 0, 0, 29, 23, 21, 4, axis="z", segs=28)
        kb.add_beveled_box("Pointer_White", 0, 12, 31.5, 4.0, 14, 3.0, bevel=0.8)
        return kb

    mat_defs = {
        "Rubber_Black": {"rgba": [0.12, 0.13, 0.15, 1.0], "style": "rubber", "metallic": 0.02, "roughness": 0.85},
        "Chassis_Steel": {"rgba": [0.80, 0.83, 0.84, 1.0], "style": "matte_plastic", "metallic": 0.30, "roughness": 0.45},
        "Bezel_Dark": {"rgba": [0.16, 0.22, 0.27, 1.0], "style": "satin_plastic", "metallic": 0.12, "roughness": 0.42},
        "Vent_Dark": {"rgba": [0.05, 0.06, 0.08, 1.0], "style": "matte_plastic", "metallic": 0.05, "roughness": 0.88},
        "PSU_Faceplate": {"rgba": [1, 1, 1, 1], "base_png": fp_b, "orm_png": fp_orm, "nrm_png": fp_nrm},
        "PSU_Display": {"rgba": [0.08, 0.16, 0.19, 1.0], "style": "clear_glass", "metallic": 0.06, "roughness": 0.10, "emissiveFactor": [0.05, 0.18, 0.15]},
        "Metal_Trim": {"rgba": [0.84, 0.87, 0.90, 1.0], "style": "brushed_metal", "metallic": 0.90, "roughness": 0.22},
        "Knob_Alum": {"rgba": [0.28, 0.34, 0.40, 1.0], "style": "knurl_metal", "metallic": 0.78, "roughness": 0.32},
        "Pointer_White": {"rgba": [0.96, 0.96, 0.92, 1.0], "style": "satin_plastic", "metallic": 0.0, "roughness": 0.35},
        "Button_Green": {"rgba": [0.22, 0.62, 0.48, 1.0], "style": "satin_plastic", "metallic": 0.05, "roughness": 0.32},
        "Jack_Red": {"rgba": [0.84, 0.18, 0.18, 1.0], "style": "satin_plastic", "metallic": 0.04, "roughness": 0.35},
        "Jack_Green": {"rgba": [0.18, 0.62, 0.36, 1.0], "style": "satin_plastic", "metallic": 0.04, "roughness": 0.35},
        "Jack_Black": {"rgba": [0.14, 0.15, 0.17, 1.0], "style": "satin_plastic", "metallic": 0.04, "roughness": 0.38},
    }
    parts = [
        {"name": "BenchPSU_Body", "builder": body},
        {"name": "Knob_Voltage", "translation": [-10.0, 132.0, 164.0], "builder": make_knob("Knob_Voltage")},
        {"name": "Knob_Current", "translation": [102.0, 132.0, 164.0], "builder": make_knob("Knob_Current")},
    ]
    hooks = {
        "units": "mm",
        "worktopScale": 0.003125,
        "voltageKnobNode": "Knob_Voltage",
        "currentKnobNode": "Knob_Current",
        "displayMaterial": "PSU_Display",
    }
    export_articulated_glb(os.path.join(OUT_DIR, "vr_bench_power_supply.glb"), "BenchPSU_Root", parts, mat_defs, extra_hooks=hooks)


# ==============================================================================
# 4. vr_multimeter.glb (275 x 400 x 68 mm, Fluke-inspired industrial DMM)
# ==============================================================================
def build_vr_multimeter():
    # Front silkscreened DMM panel artwork (512 x 1024 POT) — quad x in [-112,112], y in [24,376]
    fp = Image.new("RGB", (512, 1024), (228, 168, 48))
    d = ImageDraw.Draw(fp)
    d.rectangle([18, 18, 494, 1006], outline=(42, 46, 52), width=6)
    d.rectangle([28, 28, 484, 92], fill=(32, 38, 46))
    f_h = load_font(30, True)
    f_m = load_font(22, True)
    f_s = load_font(19, True)
    d.text((44, 42), "VOLTAIC DMM-87", fill=(246, 212, 92), font=f_h)
    d.text((346, 48), "TRUE RMS", fill=(210, 224, 232), font=f_s)

    def x_to_px(x_mm):
        return int((x_mm + 112.0) / 224.0 * 512.0)

    def y_to_px(y_mm):
        return int((376.0 - y_mm) / 352.0 * 1024.0)

    # Dial range markings precisely around center (x=0, y=168 -> cy=605)
    cx, cy = x_to_px(0.0), y_to_px(168.0)
    d.ellipse([cx - 128, cy - 128, cx + 128, cy + 128], outline=(38, 42, 48), width=4)
    ranges = [(-132, "OFF"), (-92, "V~"), (-50, "V="), (0, "mV"), (50, "Ω"), (92, "mA"), (132, "10A")]
    for deg, lbl in ranges:
        rad = math.radians(deg - 90)
        tx = int(cx + math.cos(rad) * 168)
        ty = int(cy + math.sin(rad) * 168)
        d.text((tx, ty), lbl, fill=(28, 32, 38), font=f_m, anchor="mm")
    # Bottom input jack labels cleanly centered BELOW each jack (jacks at y=74 -> labels at y=40)
    for jx_mm, lbl, col in ((-76, "10A", (175, 28, 28)), (-25, "mA", (175, 28, 28)), (25, "COM", (24, 28, 34)), (76, "VΩ", (175, 28, 28))):
        d.text((x_to_px(jx_mm), y_to_px(42.0)), lbl, fill=col, font=f_m, anchor="mm")
    fp_b, fp_orm, fp_nrm = make_artwork_pbr(fp, default_rough=0.42, default_metal=0.05)

    b = Tier1Builder("Multimeter_DMM87", uv_scale=0.015)
    # Protective charcoal rubber holster shell (outer bumper)
    b.add_beveled_box("Rubber_Holster", 0, 200, -4, 276, 400, 62, bevel=16.0)
    # Side grip ribs on holster
    for sx in (-138, 138):
        for ry in range(70, 340, 24):
            b.add_beveled_box("Rubber_Holster", sx, ry, -2, 8, 10, 44, bevel=2.5)
    # Inner amber ABS multimeter body
    b.add_beveled_box("DMM_Amber", 0, 200, 8, 236, 366, 44, bevel=8.0)
    # Front silkscreened faceplate
    b.add_quad("DMM_Faceplate", (-112, 24, 30.6), (112, 24, 30.6), (112, 376, 30.6), (-112, 376, 30.6),
               n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Recessed LCD display bezel + screen
    b.add_beveled_box("Bezel_Dark", 0, 302, 32, 206, 92, 8, bevel=3.5)
    b.add_quad("DMM_Screen", (-94, 264, 36.6), (94, 264, 36.6), (94, 340, 36.6), (-94, 340, 36.6),
               n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # 4 tactile function buttons below LCD
    for i, bx in enumerate((-74, -25, 25, 74)):
        mat_btn = "Button_Blue" if i == 0 else "Bezel_Dark"
        b.add_beveled_box(mat_btn, bx, 238, 34, 38, 16, 8, bevel=2.5)
    # 3D raised rotary selector dial + angled pointer bar (radius 46 -> stays neatly inside range markings!)
    b.add_cylinder("Bezel_Dark", 0, 168, 36, 46, 43, 12, axis="z", segs=32)
    b.add_beveled_box("Dial_Pointer", 0, 168, 44, 15, 82, 11, bevel=3.0)
    b.add_beveled_box("Legend_White", 0, 196, 50.0, 5, 16, 2, bevel=0.5)
    # 4 recessed shrouded banana jacks along bottom (y=74, radius 15)
    for jx, jmat in ((-76, "Jack_Red"), (-25, "Jack_Red"), (25, "Jack_Black"), (76, "Jack_Red")):
        b.add_cylinder(jmat, jx, 74, 35, 15, 14, 10, axis="z", segs=22)
        b.add_ring("Chrome_Metal", jx, 74, 40, 5.5, 10, 3, axis="z", segs=18)
        b.add_cylinder("Vent_Dark", jx, 74, 40.5, 5.0, 5.0, 3, axis="z", segs=16)
    # Rear fold-out tilt stand
    b.add_beveled_box("Bezel_Dark", 0, 130, -39, 132, 176, 10, bevel=3.0)

    b.set_material_style("Rubber_Holster", "rubber", rgba=(0.14, 0.16, 0.18, 1.0), metallic=0.02, roughness=0.86)
    b.set_material_style("DMM_Amber", "satin_plastic", rgba=(0.89, 0.66, 0.19, 1.0), metallic=0.04, roughness=0.38)
    b.set_material_style("Bezel_Dark", "matte_plastic", rgba=(0.15, 0.18, 0.21, 1.0), metallic=0.08, roughness=0.48)
    b.set_material_style("Dial_Pointer", "satin_plastic", rgba=(0.20, 0.24, 0.28, 1.0), metallic=0.10, roughness=0.36)
    b.set_material_style("Button_Blue", "satin_plastic", rgba=(0.16, 0.46, 0.72, 1.0), metallic=0.04, roughness=0.36)
    b.set_material_style("DMM_Screen", "clear_glass", rgba=(0.13, 0.23, 0.25, 1.0), metallic=0.06, roughness=0.12)
    b.set_material_style("Jack_Red", "satin_plastic", rgba=(0.82, 0.18, 0.18, 1.0), metallic=0.04, roughness=0.36)
    b.set_material_style("Jack_Black", "satin_plastic", rgba=(0.12, 0.13, 0.15, 1.0), metallic=0.04, roughness=0.38)
    b.set_material_style("Chrome_Metal", "lathed_metal", rgba=(0.86, 0.88, 0.90, 1.0), metallic=0.92, roughness=0.20)
    b.set_material_style("Vent_Dark", "matte_plastic", rgba=(0.04, 0.05, 0.06, 1.0), metallic=0.04, roughness=0.88)
    b.set_material_style("Legend_White", "satin_plastic", rgba=(0.95, 0.96, 0.97, 1.0), metallic=0.0, roughness=0.35)
    b.set_textured_material("DMM_Faceplate", fp, default_rough=0.42, default_metal=0.05)

    b.export_glb(os.path.join(OUT_DIR, "vr_multimeter.glb"), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {'vr_multimeter.glb':32s} -> {os.path.getsize(os.path.join(OUT_DIR, 'vr_multimeter.glb'))/1024:.1f} KB")


# ==============================================================================
# 5 & 6. vr_probe_red.glb & vr_probe_black.glb (ergonomic test probes along -Z)
# ==============================================================================
def build_vr_probe(fname, color_rgba):
    b = Tier1Builder(fname[:-4], uv_scale=0.04)
    # Lathe profile along Z axis: (w_offset_along_Z, radius) — tip at -Z = -115, rear boot at +Z = +98
    # Needle stainless tip (-115 .. -52)
    b.add_lathe("Steel_Tip", 0, 18, 0, [
        (-115.0, 0.0), (-113.0, 0.8), (-92.0, 2.2), (-58.0, 3.4), (-52.0, 4.6),
    ], axis="z", segs=22)
    # Insulated nose cone + safety finger guard flange (-52 .. -12)
    b.add_lathe("Probe_Body", 0, 18, 0, [
        (-52.0, 4.6), (-46.0, 5.8), (-24.0, 8.5), (-20.0, 17.5), (-14.0, 17.5), (-12.0, 10.5),
    ], axis="z", segs=24)
    # Ribbed ergonomic main grip (-12 .. +68)
    grip_prof = [(-12.0, 10.5), (-4.0, 10.8)]
    for i in range(6):
        z0 = -2.0 + i * 10.0
        grip_prof.extend([(z0, 11.6), (z0 + 4.5, 11.6), (z0 + 5.5, 10.0), (z0 + 8.5, 10.0)])
    grip_prof.extend([(62.0, 10.6), (68.0, 9.2)])
    b.add_lathe("Probe_Grip", 0, 18, 0, grip_prof, axis="z", segs=24)
    # Flexible rear strain-relief boot (+68 .. +98)
    boot_prof = [(68.0, 8.4)]
    for i in range(4):
        z0 = 70.0 + i * 7.0
        r = 7.6 - i * 0.7
        boot_prof.extend([(z0, r), (z0 + 3.5, r - 1.2)])
    boot_prof.extend([(98.0, 4.4), (98.0, 0.0)])
    b.add_lathe("Rubber_Boot", 0, 18, 0, boot_prof, axis="z", segs=20)

    b.set_material_style("Steel_Tip", "lathed_metal", rgba=(0.86, 0.89, 0.92, 1.0), metallic=0.95, roughness=0.16)
    b.set_material_style("Probe_Body", "satin_plastic", rgba=color_rgba, metallic=0.04, roughness=0.34)
    b.set_material_style("Probe_Grip", "rubber", rgba=(color_rgba[0] * 0.78, color_rgba[1] * 0.78, color_rgba[2] * 0.78, 1.0), metallic=0.02, roughness=0.78)
    b.set_material_style("Rubber_Boot", "rubber", rgba=(0.14, 0.15, 0.17, 1.0), metallic=0.02, roughness=0.86)
    b.export_glb(os.path.join(OUT_DIR, fname), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {fname:32s} -> {os.path.getsize(os.path.join(OUT_DIR, fname))/1024:.1f} KB")


# ==============================================================================
# 7. vr_trash_bin.glb (370 x 660 x 325 mm, fluted e-waste bin + Lid_Pivot)
# ==============================================================================
def build_vr_trash_bin():
    # Front silkscreened E-WASTE badge (512 x 256 POT)
    lbl = Image.new("RGB", (512, 256), (230, 234, 228))
    d = ImageDraw.Draw(lbl)
    d.rounded_rectangle([16, 16, 496, 240], radius=24, fill=(238, 242, 238), outline=(72, 98, 114), width=6)
    d.rounded_rectangle([32, 32, 480, 108], radius=14, fill=(40, 64, 82))
    f_h = load_font(34, True)
    f_m = load_font(24, True)
    d.text((256, 70), "E-WASTE · DISPOSAL", fill=(236, 246, 250), font=f_h, anchor="mm")
    d.text((256, 148), "ELECTRONIC PARTS BIN", fill=(54, 78, 94), font=f_m, anchor="mm")
    d.text((256, 194), "DROP OR CLICK TO CLEAR", fill=(100, 122, 136), font=load_font(20, False), anchor="mm")
    lbl_b, lbl_orm, lbl_nrm = make_artwork_pbr(lbl, default_rough=0.55, default_metal=0.04)

    body = Tier1Builder("TrashBin_Body", uv_scale=0.008)
    # 4 low non-slip base pads (Y = 0..10)
    for fx in (-132, 132):
        for fz in (-104, 104):
            body.add_cylinder("Rubber_Dark", fx, 5, fz, 18, 18, 10, axis="y", segs=16)
    # Molded base skirt + slightly tapered fluted body (336 x 576 x 288 mm, Y = 10..586)
    body.add_beveled_box("Bin_Base", 0, 24, 0, 344, 28, 296, bevel=6.0)
    body.add_beveled_box("Bin_Body", 0, 310, 0, 336, 548, 288, bevel=18.0)
    # Vertical structural flutes on front, back, left, right
    for rx in (-112, -38, 38, 112):
        body.add_beveled_box("Bin_Rib", rx, 296, 145, 11, 456, 7, bevel=2.5)
        body.add_beveled_box("Bin_Rib", rx, 296, -145, 11, 456, 7, bevel=2.5)
    for rz in (-86, 0, 86):
        body.add_beveled_box("Bin_Rib", -169, 296, rz, 7, 456, 11, bevel=2.5)
        body.add_beveled_box("Bin_Rib", +169, 296, rz, 7, 456, 11, bevel=2.5)
    # Front silkscreened E-WASTE badge plate
    body.add_beveled_box("Rim_Steel", 0, 392, 146.5, 224, 114, 5, bevel=2.0)
    body.add_quad("Bin_Label", (-106, 340, 149.6), (106, 340, 149.6), (106, 444, 149.6), (-106, 444, 149.6),
                  n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Brushed stainless top rim collar (Y = 576..610)
    body.add_beveled_box("Rim_Steel", 0, 593, 0, 370, 34, 322, bevel=10.0)
    # Recessed foot pedal assembly at front bottom (+Z)
    body.add_beveled_box("Rubber_Dark", 0, 26, 152, 128, 26, 26, bevel=4.0)
    body.add_beveled_box("Rim_Steel", 0, 28, 174, 112, 12, 34, bevel=3.0)

    # Articulated Lid_Pivot at rear hinge [0, 610, -148]
    lid = Tier1Builder("Lid_Pivot", uv_scale=0.01)
    # Navy-slate beveled hinged lid spanning Z = 0..296 in local pivot space
    lid.add_beveled_box("Lid_Navy", 0, 24, 148, 346, 44, 286, bevel=14.0)
    # Recessed dark drop-flap slot on top
    lid.add_beveled_box("Slot_Dark", 0, 47, 178, 218, 8, 78, bevel=4.0)
    # Brushed steel handle lip at front of lid
    lid.add_beveled_box("Rim_Steel", 0, 22, 294, 118, 12, 10, bevel=3.0)

    mat_defs = {
        "Rubber_Dark": {"rgba": [0.13, 0.15, 0.17, 1.0], "style": "rubber", "metallic": 0.02, "roughness": 0.85},
        "Bin_Base": {"rgba": [0.76, 0.79, 0.77, 1.0], "style": "matte_plastic", "metallic": 0.04, "roughness": 0.62},
        "Bin_Body": {"rgba": [0.90, 0.91, 0.89, 1.0], "style": "satin_plastic", "metallic": 0.03, "roughness": 0.52},
        "Bin_Rib": {"rgba": [0.81, 0.84, 0.81, 1.0], "style": "satin_plastic", "metallic": 0.03, "roughness": 0.54},
        "Rim_Steel": {"rgba": [0.84, 0.87, 0.89, 1.0], "style": "brushed_metal", "metallic": 0.86, "roughness": 0.26},
        "Bin_Label": {"rgba": [1, 1, 1, 1], "base_png": lbl_b, "orm_png": lbl_orm, "nrm_png": lbl_nrm},
        "Lid_Navy": {"rgba": [0.16, 0.25, 0.33, 1.0], "style": "satin_plastic", "metallic": 0.08, "roughness": 0.42},
        "Slot_Dark": {"rgba": [0.07, 0.12, 0.16, 1.0], "style": "matte_plastic", "metallic": 0.05, "roughness": 0.72},
    }
    parts = [
        {"name": "TrashBin_Body", "builder": body},
        {"name": "Lid_Pivot", "translation": [0.0, 610.0, -148.0], "builder": lid},
    ]
    hooks = {
        "units": "mm",
        "worktopScale": 0.003125,
        "lidPivotNode": "Lid_Pivot",
        "lidOpenRadX": -0.65,
    }
    export_articulated_glb(os.path.join(OUT_DIR, "vr_trash_bin.glb"), "TrashBin_Root", parts, mat_defs, extra_hooks=hooks)


# ==============================================================================
# 8. vr_workbench_main.glb (1 unit = 1 m: 2.88 x 0.82 x 1.472 m ESD Lab Bench)
# ==============================================================================
def build_vr_workbench_main():
    # Birch butcher-block wood top PBR + Anti-static ESD silicone mat grid PBR
    wood_b, wood_orm, wood_nrm = make_wood_pbr((214, 186, 146), (26, 22, 16), w=512, h=512, freq=34.0, seed=11)

    mat_img = Image.new("RGB", (512, 512), (56, 84, 102))
    md = ImageDraw.Draw(mat_img)
    for x in range(0, 512, 32):
        md.line([(x, 0), (x, 512)], fill=(70, 102, 122), width=1)
    for y in range(0, 512, 32):
        md.line([(0, y), (512, y)], fill=(70, 102, 122), width=1)
    md.rectangle([8, 8, 504, 504], outline=(112, 152, 174), width=4)
    md.text((22, 20), "ESD SAFE WORKSTATION MAT  |  10^6 - 10^9 OHM", fill=(176, 212, 226), font=load_font(16, True))
    esd_b, esd_orm, esd_nrm = make_artwork_pbr(mat_img, default_rough=0.68, default_metal=0.02)

    b = Tier1Builder("Workbench_Main", uv_scale=0.6)
    W, H, D = 2.88, 0.82, 1.472
    top_t = 0.044
    # 4 heavy-duty leveling rubber feet + 4 steel H-frame square legs
    lx_list = (-1.34, 1.34)
    lz_list = (-0.62, 0.62)
    leg_h = H - top_t - 0.024
    for lx in lx_list:
        for lz in lz_list:
            b.add_cylinder("Rubber_Foot", lx, 0.012, lz, 0.036, 0.032, 0.024, axis="y", segs=18)
            b.add_beveled_box("Frame_Steel", lx, 0.024 + leg_h / 2, lz, 0.060, leg_h, 0.060, bevel=0.005)
        # Side H-frame lower & upper tie bars
        b.add_beveled_box("Frame_Steel", lx, 0.18, 0.0, 0.048, 0.048, 1.24, bevel=0.004)
        b.add_beveled_box("Frame_Steel", lx, H - top_t - 0.032, 0.0, 0.052, 0.056, 1.24, bevel=0.004)
    # Rear lower footrest & upper structural apron beams
    b.add_beveled_box("Frame_Steel", 0.0, 0.18, -0.62, 2.68, 0.052, 0.052, bevel=0.004)
    b.add_beveled_box("Frame_Steel", 0.0, H - top_t - 0.032, -0.62, 2.68, 0.064, 0.048, bevel=0.004)
    b.add_beveled_box("Frame_Steel", 0.0, H - top_t - 0.032, +0.62, 2.68, 0.064, 0.048, bevel=0.004)
    # Center support strut under wide 2.88m top
    b.add_beveled_box("Frame_Steel", 0.0, H - top_t - 0.032, 0.0, 0.052, 0.056, 1.24, bevel=0.004)
    # Under-front aluminum 6-outlet power strip bar
    b.add_beveled_box("Alum_Trim", -0.82, H - top_t - 0.055, +0.66, 0.62, 0.044, 0.046, bevel=0.004)
    for i in range(6):
        b.add_beveled_box("Outlet_Dark", -1.04 + i * 0.088, H - top_t - 0.055, +0.684, 0.046, 0.028, 0.006, bevel=0.001)
    # Thick laminated butcher-block top (Y = H - top_t .. H)
    b.add_beveled_box("Birch_Top", 0.0, H - top_t / 2, 0.0, W, top_t, D, bevel=0.006)
    # Perimeter brushed aluminum edge trim bumpers
    b.add_beveled_box("Alum_Trim", 0.0, H - top_t / 2, D / 2 + 0.004, W + 0.012, top_t - 0.004, 0.010, bevel=0.002)
    b.add_beveled_box("Alum_Trim", 0.0, H - top_t / 2, -D / 2 - 0.004, W + 0.012, top_t - 0.004, 0.010, bevel=0.002)
    # Inset ESD silicone soldering mat flush on top surface (Y = H .. H + 0.004)
    b.add_beveled_box("ESD_Mat_Base", 0.0, H + 0.0015, 0.02, 2.68, 0.003, 1.30, bevel=0.001)
    b.add_quad("ESD_Mat_Top", (-1.33, H + 0.0035, 0.66), (1.33, H + 0.0035, 0.66), (1.33, H + 0.0035, -0.62), (-1.33, H + 0.0035, -0.62),
               n=(0, 1, 0), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Brass ESD grounding snap button at back-left corner of mat
    b.add_cylinder("Brass_Snap", -1.26, H + 0.006, -0.56, 0.012, 0.012, 0.005, axis="y", segs=18)

    b.set_material_style("Rubber_Foot", "rubber", rgba=(0.11, 0.12, 0.14, 1.0), metallic=0.02, roughness=0.88)
    b.set_material_style("Frame_Steel", "matte_plastic", rgba=(0.34, 0.42, 0.47, 1.0), metallic=0.58, roughness=0.42)
    b.set_material_style("Alum_Trim", "brushed_metal", rgba=(0.78, 0.82, 0.85, 1.0), metallic=0.88, roughness=0.28)
    b.set_material_style("Outlet_Dark", "matte_plastic", rgba=(0.10, 0.12, 0.14, 1.0), metallic=0.05, roughness=0.70)
    b.set_material_style("ESD_Mat_Base", "rubber", rgba=(0.20, 0.30, 0.37, 1.0), metallic=0.02, roughness=0.72)
    b.set_material_style("Brass_Snap", "lathed_metal", rgba=(0.86, 0.72, 0.32, 1.0), metallic=0.92, roughness=0.22)
    b.set_textured_material("Birch_Top", wood_b, default_rough=0.45, default_metal=0.03)
    b.set_textured_material("ESD_Mat_Top", mat_img, default_rough=0.68, default_metal=0.02)

    b.export_glb(os.path.join(OUT_DIR, "vr_workbench_main.glb"), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {'vr_workbench_main.glb':32s} -> {os.path.getsize(os.path.join(OUT_DIR, 'vr_workbench_main.glb'))/1024:.1f} KB")


# ==============================================================================
# 9. vr_workbench_test.glb (1 unit = 1 m: 1.10 x 0.82 x 1.50 m Side Test Bench)
# ==============================================================================
def build_vr_workbench_test():
    wood_b, _, _ = make_wood_pbr((214, 186, 146), (26, 22, 16), w=512, h=512, freq=30.0, seed=19)
    b = Tier1Builder("Workbench_Test", uv_scale=0.6)
    W, H, D = 1.10, 0.82, 1.50
    top_t = 0.044
    leg_h = H - top_t - 0.024
    for lx in (-0.46, 0.46):
        for lz in (-0.64, 0.64):
            b.add_cylinder("Rubber_Foot", lx, 0.012, lz, 0.034, 0.030, 0.024, axis="y", segs=18)
            b.add_beveled_box("Frame_Steel", lx, 0.024 + leg_h / 2, lz, 0.054, leg_h, 0.054, bevel=0.005)
        b.add_beveled_box("Frame_Steel", lx, 0.22, 0.0, 0.044, 0.044, 1.28, bevel=0.004)
        b.add_beveled_box("Frame_Steel", lx, H - top_t - 0.028, 0.0, 0.044, 0.052, 1.28, bevel=0.004)
    for lz in (-0.64, 0.64):
        b.add_beveled_box("Frame_Steel", 0.0, 0.22, lz, 0.92, 0.044, 0.044, bevel=0.004)
        b.add_beveled_box("Frame_Steel", 0.0, H - top_t - 0.028, lz, 0.92, 0.052, 0.044, bevel=0.004)
    # Lower storage steel shelf tray
    b.add_beveled_box("Shelf_Metal", 0.0, 0.245, 0.0, 0.94, 0.022, 1.26, bevel=0.004)
    # Laminated butcher-block top + perimeter aluminum edge
    b.add_beveled_box("Birch_Top", 0.0, H - top_t / 2, 0.0, W, top_t, D, bevel=0.006)
    b.add_beveled_box("Alum_Trim", 0.0, H - top_t / 2, D / 2 + 0.004, W + 0.010, top_t - 0.004, 0.008, bevel=0.002)
    b.add_beveled_box("Alum_Trim", 0.0, H - top_t / 2, -D / 2 - 0.004, W + 0.010, top_t - 0.004, 0.008, bevel=0.002)
    # Charcoal ESD test pad on top
    b.add_beveled_box("Test_Pad", 0.0, H + 0.002, 0.0, 0.94, 0.004, 1.32, bevel=0.0015)

    b.set_material_style("Rubber_Foot", "rubber", rgba=(0.11, 0.12, 0.14, 1.0), metallic=0.02, roughness=0.88)
    b.set_material_style("Frame_Steel", "matte_plastic", rgba=(0.36, 0.44, 0.49, 1.0), metallic=0.58, roughness=0.42)
    b.set_material_style("Shelf_Metal", "brushed_metal", rgba=(0.74, 0.78, 0.80, 1.0), metallic=0.72, roughness=0.36)
    b.set_material_style("Alum_Trim", "brushed_metal", rgba=(0.80, 0.83, 0.86, 1.0), metallic=0.88, roughness=0.28)
    b.set_material_style("Test_Pad", "rubber", rgba=(0.24, 0.32, 0.38, 1.0), metallic=0.02, roughness=0.74)
    b.set_textured_material("Birch_Top", wood_b, default_rough=0.45, default_metal=0.03)

    b.export_glb(os.path.join(OUT_DIR, "vr_workbench_test.glb"), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {'vr_workbench_test.glb':32s} -> {os.path.getsize(os.path.join(OUT_DIR, 'vr_workbench_test.glb'))/1024:.1f} KB")


# ==============================================================================
# 10. vr_lab_chair.glb (1 unit = 1 m: Ergonomic ESD Task Chair)
# ==============================================================================
def build_vr_lab_chair():
    fab_b, _, _ = make_fabric_pbr((64, 92, 114), size=256)
    b = Tier1Builder("Lab_Chair", uv_scale=2.5)
    # 5-star die-cast base + twin-wheel casters (Y = 0..0.11)
    b.add_cylinder("Alum_Base", 0, 0.105, 0, 0.044, 0.052, 0.055, axis="y", segs=24)
    for i in range(5):
        ang = i * (2 * math.pi / 5)
        ca, sa = math.cos(ang), math.sin(ang)
        # Tapered radial base arm via tube path
        b.add_tube_path("Alum_Base", [
            (ca * 0.035, 0.112, sa * 0.035),
            (ca * 0.16, 0.095, sa * 0.16),
            (ca * 0.295, 0.078, sa * 0.295),
        ], r=0.019, segs=12)
        # Caster stem + dual wheel
        cx, cz = ca * 0.295, sa * 0.295
        b.add_cylinder("Chrome_Metal", cx, 0.056, cz, 0.008, 0.008, 0.032, axis="y", segs=12)
        b.add_cylinder("Caster_Wheel", cx, 0.026, cz, 0.026, 0.026, 0.036, axis="x" if abs(ca) < 0.5 else "z", segs=18)
    # Chrome pneumatic gas-lift column + black telescoping shroud
    b.add_cylinder("Shell_Dark", 0, 0.22, 0, 0.028, 0.030, 0.19, axis="y", segs=22)
    b.add_cylinder("Chrome_Metal", 0, 0.36, 0, 0.017, 0.017, 0.16, axis="y", segs=22)
    # Under-seat tilt mechanism housing + height paddle lever
    b.add_beveled_box("Shell_Dark", 0, 0.445, 0.01, 0.19, 0.046, 0.22, bevel=0.008)
    b.add_tube_path("Chrome_Metal", [(0.09, 0.44, 0.02), (0.20, 0.435, 0.02)], r=0.006, segs=10)
    b.add_beveled_box("Shell_Dark", 0.22, 0.435, 0.02, 0.055, 0.012, 0.032, bevel=0.003)
    # Molded seat under-pan + contoured upholstered cushion (Y = 0.465..0.54)
    b.add_beveled_box("Shell_Dark", 0, 0.474, 0.0, 0.48, 0.022, 0.46, bevel=0.010)
    b.add_beveled_box("Chair_Fabric", 0, 0.512, -0.004, 0.49, 0.064, 0.46, bevel=0.026)
    # Curved steel backrest spine bracket (+Z = back of chair matching lab-room.jsx!)
    b.add_tube_path("Alum_Base", [
        (0.0, 0.445, 0.09),
        (0.0, 0.455, 0.235),
        (0.0, 0.575, 0.265),
        (0.0, 0.785, 0.265),
    ], r=0.018, segs=14)
    # Contoured ergonomic backrest shell + cushioned lumbar pad (Y = 0.60..0.98)
    b.add_beveled_box("Shell_Dark", 0, 0.79, 0.258, 0.45, 0.37, 0.024, bevel=0.012)
    b.add_beveled_box("Chair_Fabric", 0, 0.79, 0.234, 0.44, 0.36, 0.044, bevel=0.018)
    # Side lumbar bolsters for sculpted ergonomic contour
    b.add_beveled_box("Chair_Fabric", -0.20, 0.78, 0.214, 0.065, 0.30, 0.032, bevel=0.014)
    b.add_beveled_box("Chair_Fabric", +0.20, 0.78, 0.214, 0.065, 0.30, 0.032, bevel=0.014)

    b.set_material_style("Alum_Base", "brushed_metal", rgba=(0.76, 0.80, 0.83, 1.0), metallic=0.86, roughness=0.28)
    b.set_material_style("Chrome_Metal", "lathed_metal", rgba=(0.90, 0.92, 0.94, 1.0), metallic=0.96, roughness=0.14)
    b.set_material_style("Caster_Wheel", "rubber", rgba=(0.14, 0.16, 0.18, 1.0), metallic=0.02, roughness=0.82)
    b.set_material_style("Shell_Dark", "matte_plastic", rgba=(0.16, 0.19, 0.22, 1.0), metallic=0.06, roughness=0.55)
    b.set_textured_material("Chair_Fabric", fab_b, default_rough=0.82, default_metal=0.02)

    b.export_glb(os.path.join(OUT_DIR, "vr_lab_chair.glb"), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {'vr_lab_chair.glb':32s} -> {os.path.getsize(os.path.join(OUT_DIR, 'vr_lab_chair.glb'))/1024:.1f} KB")


# ==============================================================================
# 11. vr_lab_monitor.glb (1280 x 1240 x 240 mm, Ultrawide Lab Telemetry Display)
# ==============================================================================
def build_vr_lab_monitor():
    b = Tier1Builder("Lab_Monitor", uv_scale=0.004)
    # Heavy weighted brushed aluminum stand base (Y = 0..24)
    b.add_beveled_box("Rubber_Pad", 0, 3, 25, 396, 6, 206, bevel=2.0)
    b.add_beveled_box("Alum_Stand", 0, 15, 25, 400, 18, 210, bevel=5.0)
    # Sculpted vertical aluminum stand column (Y = 24..720)
    b.add_beveled_box("Alum_Stand", 0, 372, -32, 68, 696, 52, bevel=8.0)
    # Cable management oval slot accent on column
    b.add_beveled_box("Bezel_Dark", 0, 220, -4, 24, 92, 6, bevel=3.0)
    # VESA mount boss behind screen
    b.add_beveled_box("Housing_Slate", 0, 740, -14, 210, 180, 34, bevel=8.0)
    # Main ultrawide display chassis (1280 x 528 x 44 mm, centered at Y = 940)
    b.add_beveled_box("Housing_Slate", 0, 940, 12, 1280, 528, 36, bevel=9.0)
    # Ultra-thin front bezel frame
    b.add_beveled_box("Bezel_Dark", 0, 940, 31, 1266, 514, 6, bevel=2.5)
    # Recessed anti-glare telemetry screen plane (`Monitor_Screen`)
    b.add_quad("Monitor_Screen", (-616, 704, 34.8), (616, 704, 34.8), (616, 1176, 34.8), (-616, 1176, 34.8),
               n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Subtle bottom-right status LED bar
    b.add_beveled_box("Status_LED", 560, 690, 34.5, 28, 4.5, 2.5, bevel=1.0)
    # Rear cooling vents
    for i in range(14):
        b.add_beveled_box("Bezel_Dark", -390 + i * 60, 1080, -6.5, 34, 14, 4, bevel=1.0)

    b.set_material_style("Rubber_Pad", "rubber", rgba=(0.10, 0.11, 0.13, 1.0), metallic=0.02, roughness=0.88)
    b.set_material_style("Alum_Stand", "brushed_metal", rgba=(0.70, 0.75, 0.79, 1.0), metallic=0.85, roughness=0.28)
    b.set_material_style("Housing_Slate", "satin_plastic", rgba=(0.18, 0.25, 0.31, 1.0), metallic=0.22, roughness=0.44)
    b.set_material_style("Bezel_Dark", "matte_plastic", rgba=(0.08, 0.11, 0.14, 1.0), metallic=0.10, roughness=0.38)
    b.set_material_style("Monitor_Screen", "clear_glass", rgba=(0.86, 0.92, 0.94, 1.0), metallic=0.04, roughness=0.14)
    b.set_material_style("Status_LED", "clear_glass", rgba=(0.24, 0.90, 0.66, 1.0), metallic=0.0, roughness=0.15, extra={"emissiveFactor": [0.18, 0.85, 0.58]})

    b.export_glb(os.path.join(OUT_DIR, "vr_lab_monitor.glb"), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {'vr_lab_monitor.glb':32s} -> {os.path.getsize(os.path.join(OUT_DIR, 'vr_lab_monitor.glb'))/1024:.1f} KB")


# ==============================================================================
# 12. vr_guide_tablet.glb (730 x 550 x 38 mm, Rugged Industrial Lab Tablet)
# ==============================================================================
def build_vr_guide_tablet():
    b = Tier1Builder("Guide_Tablet", uv_scale=0.006)
    # Anodized dark slate unibody chassis (730 x 550 x 34 mm)
    b.add_beveled_box("Tablet_Alum", 0, 275, 0, 720, 540, 32, bevel=12.0)
    # 4 rugged rubber corner bumpers
    for sx in (-342, 342):
        for sy in (28, 522):
            b.add_beveled_box("Rubber_Bumper", sx, sy, 0, 56, 66, 38, bevel=10.0)
    # Front dark glass bezel + active screen surface (`Tablet_Screen`)
    b.add_beveled_box("Bezel_Glass", 0, 275, 16.5, 696, 516, 4, bevel=2.0)
    b.add_quad("Tablet_Screen", (-326, 44, 19.2), (326, 44, 19.2), (326, 506, 19.2), (-326, 506, 19.2),
               n=(0, 0, 1), uv0=(0, 1), uv1=(1, 1), uv2=(1, 0), uv3=(0, 0))
    # Top webcam dot & ambient light sensor
    b.add_cylinder("Camera_Lens", 0, 524, 18.8, 5.5, 5.5, 2.0, axis="z", segs=16)
    # Machined side power & volume buttons on top edge
    b.add_beveled_box("Button_Alum", 230, 547, 0, 38, 6, 12, bevel=2.0)
    b.add_beveled_box("Button_Alum", 150, 547, 0, 74, 6, 12, bevel=2.0)
    # Rear aluminum articulated arm mounting boss
    b.add_cylinder("Button_Alum", 0, 275, -20, 62, 56, 12, axis="z", segs=24)

    b.set_material_style("Tablet_Alum", "brushed_metal", rgba=(0.18, 0.29, 0.38, 1.0), metallic=0.72, roughness=0.34)
    b.set_material_style("Rubber_Bumper", "rubber", rgba=(0.12, 0.15, 0.18, 1.0), metallic=0.02, roughness=0.84)
    b.set_material_style("Bezel_Glass", "clear_glass", rgba=(0.07, 0.10, 0.13, 1.0), metallic=0.08, roughness=0.12)
    b.set_material_style("Tablet_Screen", "clear_glass", rgba=(0.85, 0.91, 0.93, 1.0), metallic=0.02, roughness=0.14)
    b.set_material_style("Camera_Lens", "clear_glass", rgba=(0.04, 0.08, 0.14, 1.0), metallic=0.35, roughness=0.08)
    b.set_material_style("Button_Alum", "lathed_metal", rgba=(0.72, 0.78, 0.82, 1.0), metallic=0.88, roughness=0.24)

    b.export_glb(os.path.join(OUT_DIR, "vr_guide_tablet.glb"), normalize_center_xz=True, normalize_y0=True)
    print(f"[VR-PROP] {'vr_guide_tablet.glb':32s} -> {os.path.getsize(os.path.join(OUT_DIR, 'vr_guide_tablet.glb'))/1024:.1f} KB")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    build_vr_smart_door_lifesize()
    build_vr_power_supply_5v()
    build_vr_bench_power_supply()
    build_vr_multimeter()
    build_vr_probe("vr_probe_red.glb", (0.84, 0.19, 0.19, 1.0))
    build_vr_probe("vr_probe_black.glb", (0.16, 0.18, 0.21, 1.0))
    build_vr_trash_bin()
    build_vr_workbench_main()
    build_vr_workbench_test()
    build_vr_lab_chair()
    build_vr_lab_monitor()
    build_vr_guide_tablet()
    print(f"\n[DONE] Generated 12 Tier-1 VR Lab Prop GLBs in {OUT_DIR}")


if __name__ == "__main__":
    main()

"""
Generate Phase 4 Industrial Control Expansion 3D GLB assets into voltaic-project/public/models/:
  1. pushButton_22mm.glb  (30.0 x 54.0 x 30.0  mm) — Ø22mm Industrial Panel Pushbutton (PB0/PB1)
  2. fuse_2p.glb          (36.0 x 58.0 x 78.0  mm) — DIN Rail 2P Control Fuse Holder (10x38mm, L1/L3)
  3. tempController.glb   (48.0 x 66.0 x 48.0  mm) — DIN 48x48mm Digital Temperature Controller (TC)
                                                     (dedicated [0,1] UV TC_Display slot for live PV/SV)
  4. plcUnit.glb          (90.0 x 62.0 x 100.0 mm) — Compact Industrial PLC Unit (I0.0~I0.3 / Q0.0~Q0.3)
                                                     (dedicated dynamic LED_Run/Err/I0..3/Q0..3 slots)

Conventions enforced (matching voltaic-project/src/lib/circuit/models3d.test.ts):
- Self-contained glTF 2.0 binary (.glb), zero external URIs, pure pbrMetallicRoughness
- 1 unit = 1 mm, Y-up, bottom resting at Y = 0.0, centered on X and Z
- accessors[0] is global POSITION accessor with exact min/max
"""

import io
import json
import math
import os
import struct
from collections import defaultdict
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"
PREVIEW_DIR = "/Users/kimsuyeon/.gemini/antigravity-cli/brain/de4b4b59-631f-47ea-a0c9-00dca1095333/scratch/phase4_previews"

FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONT_REG = "/System/Library/Fonts/Helvetica.ttc"


def load_font(size, bold=True):
    for p in ([FONT_BOLD, FONT_REG] if bold else [FONT_REG, FONT_BOLD]):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


BASE_MATS = {
    "Metal_Silver": {
        "name": "Metal_Silver",
        "pbrMetallicRoughness": {"baseColorFactor": [0.84, 0.86, 0.89, 1.0], "metallicFactor": 0.92, "roughnessFactor": 0.22},
        "doubleSided": True,
    },
    "Metal_Chrome": {
        "name": "Metal_Chrome",
        "pbrMetallicRoughness": {"baseColorFactor": [0.90, 0.92, 0.94, 1.0], "metallicFactor": 0.95, "roughnessFactor": 0.14},
        "doubleSided": True,
    },
    "Metal_Brass": {
        "name": "Metal_Brass",
        "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.69, 0.28, 1.0], "metallicFactor": 0.88, "roughnessFactor": 0.26},
        "doubleSided": True,
    },
    "Plastic_Black": {
        "name": "Plastic_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.11, 0.12, 0.14, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.44},
        "doubleSided": True,
    },
    "Plastic_DarkGray": {
        "name": "Plastic_DarkGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.22, 0.24, 0.27, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "Plastic_MidGray": {
        "name": "Plastic_MidGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.54, 0.57, 0.60, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.40},
        "doubleSided": True,
    },
    "Plastic_LightGray": {
        "name": "Plastic_LightGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.84, 0.85, 0.85, 1.0], "metallicFactor": 0.03, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Plastic_White": {
        "name": "Plastic_White",
        "pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.96, 0.96, 1.0], "metallicFactor": 0.02, "roughnessFactor": 0.36},
        "doubleSided": True,
    },
    "Plastic_Blue": {
        "name": "Plastic_Blue",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.42, 0.78, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.36},
        "doubleSided": True,
    },
    "Button_Cap": {
        "name": "Button_Cap",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.68, 0.32, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.30},
        "doubleSided": True,
    },
    "Fuse_Carrier": {
        "name": "Fuse_Carrier",
        "pbrMetallicRoughness": {"baseColorFactor": [0.76, 0.78, 0.80, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "LED_Blown": {
        "name": "LED_Blown",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.14, 0.14, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.38, 0.04, 0.04],
        "doubleSided": True,
    },
    "LED_Out": {
        "name": "LED_Out",
        "pbrMetallicRoughness": {"baseColorFactor": [0.96, 0.66, 0.10, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.42, 0.26, 0.03],
        "doubleSided": True,
    },
    "LED_Run": {
        "name": "LED_Run",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.86, 0.34, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.05, 0.42, 0.12],
        "doubleSided": True,
    },
    "LED_Err": {
        "name": "LED_Err",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.14, 0.14, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.35, 0.03, 0.03],
        "doubleSided": True,
    },
}

# Individual PLC I/O LED slots (I0.0~I0.3 sky-blue, Q0.0~Q0.3 emerald-green)
for _i in range(4):
    BASE_MATS[f"LED_I{_i}"] = {
        "name": f"LED_I{_i}",
        "pbrMetallicRoughness": {"baseColorFactor": [0.14, 0.68, 0.96, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.04, 0.28, 0.42],
        "doubleSided": True,
    }
    BASE_MATS[f"LED_Q{_i}"] = {
        "name": f"LED_Q{_i}",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.86, 0.42, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.04, 0.38, 0.16],
        "doubleSided": True,
    }


class MeshBuilder:
    def __init__(self):
        self.verts = []
        self.norms = []
        self.uvs = []
        self.groups = defaultdict(list)
        self.tex_mats = {}

    def register_textured_material(self, name, pil_img, metallic=0.05, roughness=0.38, emissive=None):
        self.tex_mats[name] = (pil_img, metallic, roughness, emissive)

    def add_vert(self, p, n, uv=(0.0, 0.0)):
        idx = len(self.verts)
        self.verts.append([float(p[0]), float(p[1]), float(p[2])])
        l = math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2])
        self.norms.append([n[0] / l, n[1] / l, n[2] / l] if l > 1e-9 else [0.0, 1.0, 0.0])
        self.uvs.append([float(uv[0]), float(uv[1])])
        return idx

    def add_tri(self, mat, p0, p1, p2, n, uv0=(0, 0), uv1=(0, 0), uv2=(0, 0)):
        i0 = self.add_vert(p0, n, uv0)
        i1 = self.add_vert(p1, n, uv1)
        i2 = self.add_vert(p2, n, uv2)
        self.groups[mat].append((i0, i1, i2))

    def add_quad(self, mat, p0, p1, p2, p3, n, uv0=(0, 0), uv1=(1, 0), uv2=(1, 1), uv3=(0, 1)):
        i0 = self.add_vert(p0, n, uv0)
        i1 = self.add_vert(p1, n, uv1)
        i2 = self.add_vert(p2, n, uv2)
        i3 = self.add_vert(p3, n, uv3)
        self.groups[mat].append((i0, i1, i2))
        self.groups[mat].append((i0, i2, i3))

    def add_top_textured_plane(self, mat, cx, y, cz, sx, sz, u0=0.0, v0=0.0, u1=1.0, v1=1.0):
        x0, x1 = cx - sx * 0.5, cx + sx * 0.5
        z0, z1 = cz - sz * 0.5, cz + sz * 0.5
        self.add_quad(
            mat,
            (x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0),
            (0.0, 1.0, 0.0),
            (u0, v1), (u1, v1), (u1, v0), (u0, v0),
        )

    def add_box(self, mat, cx, cy, cz, sx, sy, sz, skip_top=False):
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        x0, x1 = cx - hx, cx + hx
        y0, y1 = cy - hy, cy + hy
        z0, z1 = cz - hz, cz + hz
        self.add_quad(mat, (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1))
        self.add_quad(mat, (x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (0, 0, -1))
        self.add_quad(mat, (x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (1, 0, 0))
        self.add_quad(mat, (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), (-1, 0, 0))
        if not skip_top:
            self.add_quad(mat, (x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), (0, 1, 0))
        self.add_quad(mat, (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (0, -1, 0))

    def add_cylinder_y(self, mat, cx, cz, y0, y1, r_bot, r_top=None, segs=24, cap_bot=True, cap_top=True):
        if r_top is None:
            r_top = r_bot
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            p00 = (cx + r_bot * c0, y0, cz + r_bot * s0)
            p01 = (cx + r_bot * c1, y0, cz + r_bot * s1)
            p11 = (cx + r_top * c1, y1, cz + r_top * s1)
            p10 = (cx + r_top * c0, y1, cz + r_top * s0)
            nm = ((c0 + c1) * 0.5, 0.0, (s0 + s1) * 0.5)
            self.add_quad(mat, p01, p00, p10, p11, nm)
            if cap_top and r_top > 1e-6:
                self.add_tri(mat, (cx, y1, cz), p11, p10, (0, 1, 0))
            if cap_bot and r_bot > 1e-6:
                self.add_tri(mat, (cx, y0, cz), p00, p01, (0, -1, 0))

    def add_ring_y(self, mat, cx, cz, y0, y1, r_in, r_out, segs=28):
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            # Top & bottom faces
            self.add_quad(
                mat,
                (cx + r_in * c0, y1, cz + r_in * s0),
                (cx + r_out * c0, y1, cz + r_out * s0),
                (cx + r_out * c1, y1, cz + r_out * s1),
                (cx + r_in * c1, y1, cz + r_in * s1),
                (0, 1, 0),
            )
            self.add_quad(
                mat,
                (cx + r_out * c0, y0, cz + r_out * s0),
                (cx + r_in * c0, y0, cz + r_in * s0),
                (cx + r_in * c1, y0, cz + r_in * s1),
                (cx + r_out * c1, y0, cz + r_out * s1),
                (0, -1, 0),
            )
            nm_out = ((c0 + c1) * 0.5, 0.0, (s0 + s1) * 0.5)
            self.add_quad(
                mat,
                (cx + r_out * c1, y0, cz + r_out * s1),
                (cx + r_out * c0, y0, cz + r_out * s0),
                (cx + r_out * c0, y1, cz + r_out * s0),
                (cx + r_out * c1, y1, cz + r_out * s1),
                nm_out,
            )
            nm_in = (-nm_out[0], 0.0, -nm_out[2])
            self.add_quad(
                mat,
                (cx + r_in * c0, y0, cz + r_in * s0),
                (cx + r_in * c1, y0, cz + r_in * s1),
                (cx + r_in * c1, y1, cz + r_in * s1),
                (cx + r_in * c0, y1, cz + r_in * s0),
                nm_in,
            )

    def add_screw_terminal(self, cx, y_base, cz, screw_r=2.2, screw_h=2.4):
        self.add_box("Metal_Brass", cx, y_base + 0.5, cz, screw_r * 2.4, 1.0, screw_r * 2.4)
        self.add_cylinder_y("Metal_Silver", cx, cz, y_base + 1.0, y_base + 1.0 + screw_h, screw_r, segs=16)
        top_y = y_base + 1.0 + screw_h
        self.add_box("Plastic_DarkGray", cx, top_y + 0.05, cz, screw_r * 1.4, 0.12, 0.55)
        self.add_box("Plastic_DarkGray", cx, top_y + 0.05, cz, 0.55, 0.12, screw_r * 1.4)

    def add_din_clip(self, cx, cz, width=32.0, z_span=18.0):
        self.add_box("Plastic_DarkGray", cx, 1.5, cz - z_span, width, 3.0, 5.0)
        self.add_box("Plastic_DarkGray", cx, 1.5, cz + z_span, width, 3.0, 5.0)
        self.add_box("Plastic_Blue", cx, 1.5, cz + z_span + 3.5, 10.0, 2.4, 3.5)

    def export_glb(self, dst_path, model_name):
        xs = [v[0] for v in self.verts]
        ys = [v[1] for v in self.verts]
        zs = [v[2] for v in self.verts]
        cx = (min(xs) + max(xs)) * 0.5
        cy = min(ys)
        cz = (min(zs) + max(zs)) * 0.5
        for v in self.verts:
            v[0] -= cx
            v[1] -= cy
            v[2] -= cz

        gmin = [min(v[i] for v in self.verts) for i in range(3)]
        gmax = [max(v[i] for v in self.verts) for i in range(3)]
        gmin[1] = 0.0

        bin_bytes = bytearray()
        buffer_views, accessors = [], []

        def pad4():
            while len(bin_bytes) % 4 != 0:
                bin_bytes.append(0)

        def append_bv(raw_b, target=None):
            pad4()
            off = len(bin_bytes)
            bin_bytes.extend(raw_b)
            bv = {"buffer": 0, "byteOffset": off, "byteLength": len(raw_b)}
            if target is not None:
                bv["target"] = target
            idx = len(buffer_views)
            buffer_views.append(bv)
            return idx

        pb = bytearray()
        for v in self.verts:
            pb.extend(struct.pack("<3f", v[0], v[1], v[2]))
        accessors.append({
            "bufferView": append_bv(pb, 34962),
            "componentType": 5126,
            "count": len(self.verts),
            "type": "VEC3",
            "min": [round(x, 6) for x in gmin],
            "max": [round(x, 6) for x in gmax],
        })

        nb = bytearray()
        for n in self.norms:
            nb.extend(struct.pack("<3f", n[0], n[1], n[2]))
        accessors.append({
            "bufferView": append_bv(nb, 34962),
            "componentType": 5126,
            "count": len(self.norms),
            "type": "VEC3",
        })

        ub = bytearray()
        for uv in self.uvs:
            ub.extend(struct.pack("<2f", uv[0], uv[1]))
        accessors.append({
            "bufferView": append_bv(ub, 34962),
            "componentType": 5126,
            "count": len(self.uvs),
            "type": "VEC2",
        })

        use_u16 = len(self.verts) <= 65535
        ic_type = 5123 if use_u16 else 5125
        ic_fmt = "<H" if use_u16 else "<I"

        materials, images, textures, primitives = [], [], [], []
        samplers = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}]

        for mat_idx, mat_name in enumerate(sorted(self.groups.keys())):
            tris = self.groups[mat_name]
            flat_idx = [i for tri in tris for i in tri]
            ib = bytearray()
            for iv in flat_idx:
                ib.extend(struct.pack(ic_fmt, iv))
            acc_idx = len(accessors)
            accessors.append({
                "bufferView": append_bv(ib, 34963),
                "componentType": ic_type,
                "count": len(flat_idx),
                "type": "SCALAR",
                "min": [min(flat_idx)],
                "max": [max(flat_idx)],
            })

            if mat_name in self.tex_mats:
                pil_img, met, rough, emissive = self.tex_mats[mat_name]
                # Ensure Power-of-Two (POT) dimensions for WebXR / mobile VR hardware mipmapping
                def _pot(n, hi=1024):
                    for p in (128, 256, 512, 1024):
                        if n <= p * 1.35:
                            return min(p, hi)
                    return hi
                tw, th = _pot(pil_img.width), _pot(pil_img.height)
                img_out = pil_img.convert("RGB")
                if (img_out.width, img_out.height) != (tw, th):
                    img_out = img_out.resize((tw, th), Image.Resampling.LANCZOS)
                out_im = io.BytesIO()
                img_out.save(out_im, format="PNG", optimize=True)
                img_bv = append_bv(out_im.getvalue())
                img_idx = len(images)
                images.append({"bufferView": img_bv, "mimeType": "image/png", "name": mat_name})
                tex_idx = len(textures)
                textures.append({"sampler": 0, "source": img_idx})
                mat_def = {
                    "name": mat_name,
                    "doubleSided": True,
                    "pbrMetallicRoughness": {
                        "baseColorTexture": {"index": tex_idx},
                        "metallicFactor": met,
                        "roughnessFactor": rough,
                    },
                }
                if emissive is not None:
                    mat_def["emissiveFactor"] = emissive
                materials.append(mat_def)
                attrs = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
            else:
                materials.append(BASE_MATS[mat_name])
                attrs = {"POSITION": 0, "NORMAL": 1}

            primitives.append({"attributes": attrs, "indices": acc_idx, "material": mat_idx, "mode": 4})

        pad4()
        gltf = {
            "asset": {"version": "2.0", "generator": "VOLTAIC Phase 4 Industrial Control Generator"},
            "scene": 0,
            "scenes": [{"name": model_name, "nodes": [0]}],
            "nodes": [{"name": model_name, "mesh": 0}],
            "meshes": [{"name": model_name, "primitives": primitives}],
            "materials": materials,
            "accessors": accessors,
            "bufferViews": buffer_views,
            "buffers": [{"byteLength": len(bin_bytes)}],
        }
        if textures:
            gltf["textures"] = textures
            gltf["images"] = images
            gltf["samplers"] = samplers

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "

        total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        with open(dst_path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, total_length))
            f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
            f.write(json_bytes)
            f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
            f.write(bin_bytes)

        dims = [round(gmax[i] - gmin[i], 2) for i in range(3)]
        return total_length, len(self.verts), len(materials), len(images), dims


# =====================================================================
# 1. Ø22mm Industrial Panel Pushbutton (PB0/PB1 — 30 x 54 x 30 mm)
# =====================================================================
def generate_pushbutton_22mm():
    mb = MeshBuilder()

    # Lower 1a1b contact block (Y: 0 -> 22 mm, 30 x 22 x 26 mm)
    mb.add_box("Plastic_Black", 0.0, 11.0, 0.0, 30.0, 22.0, 26.0)
    # 4 terminal screw lugs (NC 1-2 on -Z, NO 3-4 on +Z)
    for sx in (-10.5, 10.5):
        for sz in (-9.5, 9.5):
            mb.add_box("Metal_Brass", sx, 4.5, sz, 6.2, 6.0, 5.2)
            mb.add_cylinder_y("Metal_Silver", sx, sz, 0.0, 2.2, 2.2, segs=12)

    # Mounting collar & Ø22mm threaded barrel (Y: 22 -> 42 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 25.0, 0.0, 28.0, 6.0, 28.0)
    mb.add_cylinder_y("Plastic_DarkGray", 0.0, 0.0, 28.0, 42.0, 11.0, segs=28)
    # Panel locking ring nut (octagonal profile)
    mb.add_cylinder_y("Plastic_Black", 0.0, 0.0, 32.0, 37.0, 14.5, segs=8)

    # Front Ø29.5mm chrome/silver bezel ring (Y: 42 -> 52 mm)
    mb.add_ring_y("Metal_Chrome", 0.0, 0.0, 42.0, 52.0, 11.2, 14.8, segs=32)
    # Inner dark seal ring
    mb.add_ring_y("Plastic_Black", 0.0, 0.0, 42.0, 50.5, 10.6, 11.2, segs=28)

    # Dynamic colorable & depressible pushbutton cap (Button_Cap, top = 54.0 mm)
    mb.add_cylinder_y("Button_Cap", 0.0, 0.0, 42.0, 52.5, 10.5, 10.5, segs=32)
    mb.add_cylinder_y("Button_Cap", 0.0, 0.0, 52.5, 54.0, 10.5, 9.2, segs=32)

    return mb.export_glb(os.path.join(OUT_DIR, "pushButton_22mm.glb"), "PushButton_22mm_Industrial")


# =====================================================================
# 2. DIN Rail 2P Fuse Holder (10x38mm, L1/L3 — 36 x 58 x 78 mm)
# =====================================================================
def generate_fuse_2p():
    mb = MeshBuilder()
    W, H = 432, 540
    tex = Image.new("RGB", (W, H), (222, 224, 226))
    d = ImageDraw.Draw(tex)
    d.rectangle([10, 10, W - 10, H - 10], outline=(85, 92, 100), width=4)
    # Center vertical pole divider line
    d.line([(W // 2, 12), (W // 2, H - 12)], fill=(90, 96, 104), width=5)
    # Header bar
    d.rectangle([14, 14, W - 14, 98], fill=(32, 42, 56))
    f_lg = load_font(34, True)
    f_md = load_font(26, True)
    f_sm = load_font(20, True)
    d.text((34, 24), "FUSE  2P  10x38", fill=(255, 255, 255), font=f_lg)
    d.text((34, 66), "AC 220V  3A~10A", fill=(195, 212, 232), font=f_sm)

    # Pole markings F1 (L1 Brown) & F2 (L3 Gray)
    d.rounded_rectangle([32, 124, 192, 174], radius=10, fill=(138, 82, 42))
    d.text((54, 134), "F1 (L1)", fill=(255, 255, 255), font=f_md)
    d.rounded_rectangle([240, 124, 400, 174], radius=10, fill=(104, 112, 122))
    d.text((262, 134), "F2 (L3)", fill=(255, 255, 255), font=f_md)

    # Pull-to-open symbol & blown indicator label
    for cx in (112, 320):
        d.rounded_rectangle([cx - 56, 218, cx + 56, 360], radius=12, fill=(200, 204, 208), outline=(110, 118, 126), width=3)
        d.text((cx - 34, 274), "OPEN", fill=(48, 54, 64), font=f_sm)
        d.text((cx - 44, 412), "BLOWN", fill=(176, 36, 36), font=f_sm)
        d.text((cx - 28, 488), "LOAD", fill=(52, 58, 66), font=f_sm)

    tex.save(os.path.join(PREVIEW_DIR, "fuse_2p_tex.png"))
    mb.register_textured_material("Fuse2P_Faceplate", tex, metallic=0.04, roughness=0.38)

    mb.add_din_clip(0.0, 0.0, width=32.0, z_span=20.0)
    # Main modular 2P body (36 x 37 x 78 mm, Y: 3 -> 40 mm)
    mb.add_box("Plastic_LightGray", 0.0, 21.5, 0.0, 36.0, 37.0, 78.0)
    # Upper stepped fuse carrier housing (36 x 14 x 46 mm, Y: 40 -> 54 mm)
    mb.add_box("Plastic_LightGray", 0.0, 47.0, 0.0, 36.0, 14.0, 46.0, skip_top=True)
    mb.add_top_textured_plane("Fuse2P_Faceplate", 0.0, 54.05, 0.0, 35.0, 45.0)

    # Center pole separation groove & dual pull-out carrier tabs (top = 58.0 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 48.0, 0.0, 1.0, 16.0, 78.0)
    for fx in (-9.0, 9.0):
        # Hinged fuse carrier handle lip
        mb.add_box("Fuse_Carrier", fx, 56.0, 2.0, 12.0, 4.0, 8.0)
        # Blown fuse neon LED indicator
        mb.add_cylinder_y("LED_Blown", fx, 12.0, 54.0, 55.6, 1.6, segs=12)
        # Input (-Z) & Output (+Z) terminal screws
        for sz in (-31.0, 31.0):
            mb.add_screw_terminal(fx, 35.5, sz, screw_r=2.5, screw_h=2.6)

    # Side barrier walls on terminal bays
    for sz in (-31.0, 31.0):
        for bx in (-17.2, 0.0, 17.2):
            mb.add_box("Plastic_LightGray", bx, 43.0, sz, 1.6, 10.0, 16.0)

    return mb.export_glb(os.path.join(OUT_DIR, "fuse_2p.glb"), "Fuse_Holder_2P_DIN")


# =====================================================================
# 3. DIN 48x48mm Digital Temperature Controller (TC — 48 x 66 x 48 mm)
# =====================================================================
# 7-segment digit segments: [a(top), b(tr), c(br), d(bot), e(bl), f(tl), g(mid)]
SEG7 = {
    "0": (1, 1, 1, 1, 1, 1, 0),
    "1": (0, 1, 1, 0, 0, 0, 0),
    "2": (1, 1, 0, 1, 1, 0, 1),
    "3": (1, 1, 1, 1, 0, 0, 1),
    "4": (0, 1, 1, 0, 0, 1, 1),
    "5": (1, 0, 1, 1, 0, 1, 1),
    "6": (1, 0, 1, 1, 1, 1, 1),
    "7": (1, 1, 1, 0, 0, 0, 0),
    "8": (1, 1, 1, 1, 1, 1, 1),
    "9": (1, 1, 1, 1, 0, 1, 1),
}


def draw_7seg_digit(d, x, y, w, h, ch, color_on, color_off=(34, 38, 42)):
    t = max(4, int(w * 0.17))
    segs = SEG7.get(ch, (0, 0, 0, 0, 0, 0, 0))
    rects = [
        [x + t, y, x + w - t, y + t],                             # a
        [x + w - t, y + t, x + w, y + h // 2 - t // 2],           # b
        [x + w - t, y + h // 2 + t // 2, x + w, y + h - t],       # c
        [x + t, y + h - t, x + w - t, y + h],                     # d
        [x, y + h // 2 + t // 2, x + t, y + h - t],               # e
        [x, y + t, x + t, y + h // 2 - t // 2],                   # f
        [x + t, y + h // 2 - t // 2, x + w - t, y + h // 2 + t // 2],  # g
    ]
    for on, r in zip(segs, rects):
        d.rounded_rectangle(r, radius=2, fill=color_on if on else color_off)


def build_tc_display_texture(pv="254", sv="400"):
    W, H = 512, 512
    img = Image.new("RGB", (W, H), (22, 25, 30))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([12, 12, W - 12, H - 12], radius=16, outline=(72, 80, 92), width=5)

    f_hdr = load_font(24, True)
    f_sm = load_font(20, True)
    f_xs = load_font(16, True)

    d.text((34, 26), "TC-4S  PID CONTROLLER", fill=(210, 218, 228), font=f_hdr)
    d.text((428, 28), "°C", fill=(160, 174, 190), font=f_hdr)

    # PV Red 7-Segment Display Window
    d.rounded_rectangle([32, 70, 480, 218], radius=10, fill=(14, 16, 20), outline=(54, 60, 70), width=3)
    d.text((46, 86), "PV", fill=(238, 72, 66), font=f_sm)
    for i, ch in enumerate(pv):
        draw_7seg_digit(d, 130 + i * 102, 88, 76, 114, ch, (248, 56, 48), (46, 20, 20))
    # Decimal point between 2nd and 3rd digit (25.4)
    d.ellipse([314, 190, 326, 202], fill=(248, 56, 48))

    # SV Green 7-Segment Display Window
    d.rounded_rectangle([32, 232, 480, 356], radius=10, fill=(14, 16, 20), outline=(54, 60, 70), width=3)
    d.text((46, 246), "SV", fill=(62, 224, 118), font=f_sm)
    for i, ch in enumerate(sv):
        draw_7seg_digit(d, 172 + i * 86, 248, 64, 92, ch, (52, 232, 112), (18, 42, 24))
    d.ellipse([327, 328, 338, 339], fill=(52, 232, 112))

    # Status indicator strip
    d.text((42, 372), "OUT", fill=(248, 178, 38), font=f_xs)
    d.text((134, 372), "AL1", fill=(236, 86, 86), font=f_xs)
    d.text((226, 372), "AT", fill=(108, 194, 248), font=f_xs)
    d.text((314, 372), "K-TYPE TC", fill=(145, 156, 170), font=f_xs)

    # Bottom keypad legend (aligned above 4 physical buttons)
    for i, lbl in enumerate(["MODE", "<", "v", "^"]):
        bx = 78 + i * 118
        d.rounded_rectangle([bx - 42, 412, bx + 42, 476], radius=10, fill=(44, 48, 56), outline=(112, 120, 132), width=3)
        bbox = d.textbbox((0, 0), lbl, font=f_sm)
        d.text((bx - (bbox[2] - bbox[0]) / 2, 434), lbl, fill=(236, 242, 248), font=f_sm)

    return img


def generate_temp_controller():
    mb = MeshBuilder()
    tex = build_tc_display_texture()
    tex.save(os.path.join(PREVIEW_DIR, "tempController_tex.png"))
    mb.register_textured_material("TC_Display", tex, metallic=0.05, roughness=0.22, emissive=[0.12, 0.08, 0.05])

    # Rear terminal block base (Y: 0 -> 14 mm, 44 x 14 x 44 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 7.0, 0.0, 44.0, 14.0, 44.0)
    # 10 rear screw terminals (5 on -Z, 5 on +Z)
    for sz in (-18.5, 18.5):
        for i in range(5):
            tx = -16.0 + i * 8.0
            mb.add_screw_terminal(tx, 0.0, sz, screw_r=1.8, screw_h=2.0)

    # Main 1/16 DIN sleeve body (44.5 x 46 x 44.5 mm, Y: 14 -> 60 mm)
    mb.add_box("Plastic_Black", 0.0, 37.0, 0.0, 44.5, 46.0, 44.5)
    # Panel mounting clamp wings on left/right sides
    for sx in (-23.2, 23.2):
        mb.add_box("Plastic_DarkGray", sx, 46.0, 0.0, 2.0, 14.0, 16.0)

    # Front DIN 48 x 48 mm bezel frame (Y: 60 -> 66 mm)
    mb.add_box("Plastic_Black", 0.0, 63.0, 0.0, 48.0, 6.0, 48.0, skip_top=True)
    # Dedicated [0, 1] UV TC_Display screen face (supports dynamic CanvasTexture PV/SV!)
    mb.add_top_textured_plane("TC_Display", 0.0, 66.05, 0.0, 46.0, 46.0)

    # 4 subtle tactile button caps at bottom edge + OUT LED
    for i in range(4):
        bx = -15.8 + i * 10.5
        mb.add_box("Plastic_DarkGray", bx, 66.35, 17.5, 7.2, 0.7, 5.2)
    mb.add_cylinder_y("LED_Out", -17.5, 11.2, 66.0, 66.6, 1.1, segs=12)

    return mb.export_glb(os.path.join(OUT_DIR, "tempController.glb"), "Temp_Controller_DIN48")


# =====================================================================
# 4. Compact Industrial PLC Unit (90 x 62 x 100 mm)
#    Matches PlcLadderViewer I/O: I0.0~I0.3 inputs, Q0.0~Q0.3 outputs
# =====================================================================
def build_plc_faceplate_texture():
    W, H = 900, 620  # 90mm x 62mm center deck -> 10 px/mm
    img = Image.new("RGB", (W, H), (226, 230, 234))
    d = ImageDraw.Draw(img)
    d.rectangle([10, 10, W - 10, H - 10], outline=(82, 90, 100), width=4)

    f_lg = load_font(34, True)
    f_md = load_font(24, True)
    f_sm = load_font(20, True)
    f_xs = load_font(18, True)

    # Top Input terminal legend bar (8 terminals: L1, N, PE, COM, I0.0, I0.1, I0.2, I0.3)
    d.rectangle([14, 14, W - 14, 86], fill=(38, 44, 54))
    in_labels = ["L1", "N", "PE", "COM", "I0.0", "I0.1", "I0.2", "I0.3"]
    for i, lbl in enumerate(in_labels):
        px = 100 + i * 100
        col = (250, 204, 72) if i < 3 else ((180, 192, 206) if i == 3 else (102, 204, 255))
        bbox = d.textbbox((0, 0), lbl, font=f_sm)
        d.text((px - (bbox[2] - bbox[0]) / 2, 38), lbl, fill=col, font=f_sm)

    # Left PLC branding & CPU panel
    d.rounded_rectangle([32, 118, 412, 496], radius=14, fill=(32, 54, 84), outline=(22, 38, 62), width=4)
    d.text((54, 142), "VOLTAIC  PLC-S12", fill=(255, 255, 255), font=f_lg)
    d.text((54, 192), "IEC 61131-3  LADDER CPU", fill=(168, 212, 250), font=f_sm)
    d.line([(52, 234), (392, 234)], fill=(78, 114, 158), width=3)

    d.text((56, 258), "POWER : AC 220V 60Hz", fill=(224, 236, 248), font=f_xs)
    d.text((56, 290), "DI : 4CH  (I0.0 ~ I0.3)", fill=(136, 216, 255), font=f_xs)
    d.text((56, 322), "DO : 4CH  (Q0.0 ~ Q0.3)", fill=(122, 240, 168), font=f_xs)

    # CPU status LED labels
    d.text((88, 382), "RUN", fill=(116, 242, 156), font=f_sm)
    d.text((212, 382), "ERR", fill=(248, 116, 116), font=f_sm)
    d.text((310, 382), "ETH", fill=(180, 202, 224), font=f_sm)

    # Right I/O LED status bay frame
    d.rounded_rectangle([442, 118, 868, 496], radius=14, fill=(40, 45, 54), outline=(104, 112, 124), width=4)
    d.text((466, 140), "DIGITAL INPUTS (DI)", fill=(112, 206, 255), font=f_md)
    for i in range(4):
        px = 505 + i * 96
        d.text((px - 22, 238), f"I0.{i}", fill=(220, 232, 244), font=f_sm)

    d.line([(464, 304), (846, 304)], fill=(86, 94, 106), width=3)

    d.text((466, 326), "DIGITAL OUTPUTS (DO)", fill=(104, 236, 154), font=f_md)
    for i in range(4):
        px = 505 + i * 96
        d.text((px - 24, 428), f"Q0.{i}", fill=(220, 232, 244), font=f_sm)

    # Bottom Output terminal legend bar (8 terminals: COM, Q0.0, Q0.1, Q0.2, Q0.3, NC, 24V+, 0V)
    d.rectangle([14, H - 86, W - 14, H - 14], fill=(38, 44, 54))
    out_labels = ["COM", "Q0.0", "Q0.1", "Q0.2", "Q0.3", "NC", "24V+", "0V"]
    for i, lbl in enumerate(out_labels):
        px = 100 + i * 100
        col = (104, 236, 154) if lbl.startswith("Q") else ((250, 140, 120) if lbl == "24V+" else (190, 200, 212))
        bbox = d.textbbox((0, 0), lbl, font=f_sm)
        d.text((px - (bbox[2] - bbox[0]) / 2, H - 62), lbl, fill=col, font=f_sm)

    return img


def generate_plc_unit():
    mb = MeshBuilder()
    tex = build_plc_faceplate_texture()
    tex.save(os.path.join(PREVIEW_DIR, "plcUnit_tex.png"))
    mb.register_textured_material("PLC_Faceplate", tex, metallic=0.05, roughness=0.38)

    mb.add_din_clip(0.0, 0.0, width=76.0, z_span=22.0)
    # Lower PLC chassis (90 x 39 x 100 mm, Y: 3 -> 42 mm)
    mb.add_box("Plastic_LightGray", 0.0, 22.5, 0.0, 90.0, 39.0, 100.0)
    # Upper central CPU & I/O face deck (90 x 18 x 62 mm, Y: 42 -> 60 mm)
    mb.add_box("Plastic_LightGray", 0.0, 51.0, 0.0, 90.0, 18.0, 62.0, skip_top=True)
    mb.add_top_textured_plane("PLC_Faceplate", 0.0, 60.05, 0.0, 89.0, 61.0)

    # Top (Input) & Bottom (Output) 8-pole terminal bays (Z = -41mm, +41mm)
    for row_z in (-41.0, 41.0):
        # 9 barrier walls for 8 terminals (X pitch = 10.0 mm, centers at -35..+35)
        for b in range(9):
            bx = -40.0 + b * 10.0
            mb.add_box("Plastic_DarkGray", bx, 46.5, row_z, 1.4, 9.0, 18.0)
        for i in range(8):
            tx = -35.0 + i * 10.0
            mb.add_screw_terminal(tx, 42.0, row_z, screw_r=2.3, screw_h=2.5)

    # CPU status LEDs (RUN green, ERR red) + RJ45 Ethernet port recess
    mb.add_cylinder_y("LED_Run", -34.0, 13.5, 60.0, 62.0, 2.0, segs=14)
    mb.add_cylinder_y("LED_Err", -21.5, 13.5, 60.0, 62.0, 2.0, segs=14)
    # RJ45 Ethernet port housing on front-left
    mb.add_box("Plastic_DarkGray", -10.5, 60.6, 13.5, 10.0, 1.4, 8.0)
    mb.add_box("Metal_Silver",     -10.5, 61.1, 13.5,  8.0, 0.6, 6.0)

    # Individual Dynamic Digital Input LEDs (LED_I0 ~ LED_I3)
    for i in range(4):
        lx = 5.5 + i * 9.6
        mb.add_cylinder_y(f"LED_I{i}", lx, -10.0, 60.0, 62.0, 2.1, segs=14)

    # Individual Dynamic Digital Output LEDs (LED_Q0 ~ LED_Q3)
    for i in range(4):
        lx = 5.5 + i * 9.6
        mb.add_cylinder_y(f"LED_Q{i}", lx, 9.0, 60.0, 62.0, 2.1, segs=14)

    return mb.export_glb(os.path.join(OUT_DIR, "plcUnit.glb"), "PLC_Compact_Unit")


def verify_glb(glb_path):
    with open(glb_path, "rb") as f:
        data = f.read()
    magic, version, total_len = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and version == 2, f"Invalid header: {glb_path}"
    assert total_len == len(data), f"Length mismatch: {glb_path}"
    j_len, j_type = struct.unpack_from("<II", data, 12)
    assert j_type == 0x4E4F534A
    gltf = json.loads(data[20 : 20 + j_len].decode("utf-8"))
    b_off = 20 + j_len
    b_len, b_type = struct.unpack_from("<II", data, b_off)
    assert b_type == 0x004E4942
    bin_data = data[b_off + 8 : b_off + 8 + b_len]
    assert len(bin_data) == b_len
    assert "uri" not in gltf["buffers"][0]
    assert not gltf.get("extensionsRequired")
    for img in gltf.get("images", []):
        assert "uri" not in img
        bv = gltf["bufferViews"][img["bufferView"]]
        with Image.open(io.BytesIO(bin_data[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]])) as im:
            im.verify()
    pos_acc = gltf["accessors"][0]
    assert abs(pos_acc["min"][1]) < 1e-3, f"min.y not 0: {pos_acc['min'][1]}"
    dims = [round(b - a, 2) for a, b in zip(pos_acc["min"], pos_acc["max"])]
    mats = [m["name"] for m in gltf.get("materials", [])]
    return dims, mats


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(PREVIEW_DIR, exist_ok=True)

    builders = [
        ("pushButton_22mm.glb", generate_pushbutton_22mm),
        ("fuse_2p.glb", generate_fuse_2p),
        ("tempController.glb", generate_temp_controller),
        ("plcUnit.glb", generate_plc_unit),
    ]

    total_kb = 0.0
    for fname, fn in builders:
        sz, verts, mats, imgs, _ = fn()
        v_dims, v_mats = verify_glb(os.path.join(OUT_DIR, fname))
        total_kb += sz / 1024.0
        print(f"[GENERATED] {fname:22s} | {sz/1024:6.1f} KB | verts={verts:4d} | mats={mats:2d} | imgs={imgs} | dims={v_dims}")
        print(f"            materials={v_mats}")
    print(f"\nPhase 4 complete: {len(builders)} GLB assets generated ({total_kb:.1f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    main()

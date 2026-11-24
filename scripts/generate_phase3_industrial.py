"""
Generate Phase 3 Industrial / Korean Electrician Practical Exam (전기기능사 실기)
3D GLB assets into voltaic-project/public/models/:
  1. mccb_3p.glb          (75.0 x 68.0 x 130.0 mm) — 3P Molded Case Circuit Breaker (1,3,5 -> 2,4,6)
  2. eocr_12p.glb         (54.0 x 68.0 x 70.0  mm) — 12P Electronic Over-Current Relay (EOCR-SS)
  3. relay_8p.glb         (35.0 x 56.0 x 35.0  mm) — 8P Transparent Cover Octal Relay (X)
  4. flickerRelay_8p.glb  (40.0 x 62.0 x 48.0  mm) — 8P Flicker Relay (FR)
  5. floatlessSwitch_8p.glb (40.0 x 62.0 x 48.0 mm) — 8P Floatless Level Switch (FLS)
  6. socket_12p.glb       (48.0 x 26.0 x 68.0  mm) — Q-Net Standard 12P Socket Base (1..6 / 7..12)
  7. socket_8p.glb        (40.0 x 24.0 x 56.0  mm) — Q-Net Standard 8P Octal Socket Base (6,5,4,3 / 7,8,1,2)
  8. acMotor3p.glb        (96.0 x 92.0 x 116.0 mm) — 3-Phase AC Induction Motor (U, V, W, PE)
  9. terminalBlock_din.glb (52.0 x 22.0 x 30.0 mm) — DIN Rail 4P Barrier Terminal Block (TB1~TB4)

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
PREVIEW_DIR = "/Users/kimsuyeon/.gemini/antigravity-cli/brain/de4b4b59-631f-47ea-a0c9-00dca1095333/scratch/phase3_previews"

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
        "pbrMetallicRoughness": {"baseColorFactor": [0.83, 0.85, 0.88, 1.0], "metallicFactor": 0.92, "roughnessFactor": 0.22},
        "doubleSided": True,
    },
    "Metal_Brass": {
        "name": "Metal_Brass",
        "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.69, 0.28, 1.0], "metallicFactor": 0.88, "roughnessFactor": 0.26},
        "doubleSided": True,
    },
    "Metal_Copper": {
        "name": "Metal_Copper",
        "pbrMetallicRoughness": {"baseColorFactor": [0.82, 0.42, 0.18, 1.0], "metallicFactor": 0.86, "roughnessFactor": 0.28},
        "doubleSided": True,
    },
    "Motor_Shaft": {
        "name": "Motor_Shaft",
        "pbrMetallicRoughness": {"baseColorFactor": [0.85, 0.87, 0.90, 1.0], "metallicFactor": 0.94, "roughnessFactor": 0.18},
        "doubleSided": True,
    },
    "Motor_Body_BlueGray": {
        "name": "Motor_Body_BlueGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.24, 0.36, 0.48, 1.0], "metallicFactor": 0.52, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "Plastic_Black": {
        "name": "Plastic_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.11, 0.12, 0.14, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.44},
        "doubleSided": True,
    },
    "MCCB_Lever": {
        "name": "MCCB_Lever",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.13, 0.15, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.36},
        "doubleSided": True,
    },
    "Plastic_DarkGray": {
        "name": "Plastic_DarkGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.22, 0.24, 0.27, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "Plastic_MidGray": {
        "name": "Plastic_MidGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.52, 0.55, 0.58, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "Plastic_LightGray": {
        "name": "Plastic_LightGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.84, 0.85, 0.84, 1.0], "metallicFactor": 0.03, "roughnessFactor": 0.40},
        "doubleSided": True,
    },
    "Plastic_Ivory": {
        "name": "Plastic_Ivory",
        "pbrMetallicRoughness": {"baseColorFactor": [0.90, 0.89, 0.85, 1.0], "metallicFactor": 0.03, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Plastic_BlueGray": {
        "name": "Plastic_BlueGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.70, 0.76, 0.82, 1.0], "metallicFactor": 0.03, "roughnessFactor": 0.40},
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
    "Plastic_Red": {
        "name": "Plastic_Red",
        "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.14, 0.14, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.34},
        "doubleSided": True,
    },
    "Plastic_Orange": {
        "name": "Plastic_Orange",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.46, 0.10, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.34},
        "doubleSided": True,
    },
    "Cover_Clear": {
        "name": "Cover_Clear",
        "pbrMetallicRoughness": {"baseColorFactor": [0.90, 0.95, 1.0, 0.28], "metallicFactor": 0.05, "roughnessFactor": 0.08},
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
    "LED_Power": {
        "name": "LED_Power",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.86, 0.32, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.04, 0.38, 0.10],
        "doubleSided": True,
    },
    "LED_Trip": {
        "name": "LED_Trip",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.12, 0.12, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.42, 0.04, 0.04],
        "doubleSided": True,
    },
    "LED_Flicker": {
        "name": "LED_Flicker",
        "pbrMetallicRoughness": {"baseColorFactor": [0.96, 0.74, 0.10, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.45, 0.32, 0.03],
        "doubleSided": True,
    },
    "LED_Water": {
        "name": "LED_Water",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.62, 0.96, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.04, 0.24, 0.42],
        "doubleSided": True,
    },
    "LED_Coil": {
        "name": "LED_Coil",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.18, 0.14, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.18},
        "emissiveFactor": [0.38, 0.06, 0.04],
        "doubleSided": True,
    },
}


class MeshBuilder:
    def __init__(self):
        self.verts = []
        self.norms = []
        self.uvs = []
        self.groups = defaultdict(list)
        self.tex_mats = {}

    def register_textured_material(self, name, pil_img, metallic=0.05, roughness=0.40):
        self.tex_mats[name] = (pil_img, metallic, roughness)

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

    def add_cylinder_z(self, mat, cx, cy, z0, z1, r_back, r_front=None, segs=28, cap_back=True, cap_front=True):
        """Cylinder aligned along Z axis (ideal for horizontal AC motor housing & shaft)."""
        if r_front is None:
            r_front = r_back
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            p00 = (cx + r_back * c0, cy + r_back * s0, z0)
            p01 = (cx + r_back * c1, cy + r_back * s1, z0)
            p11 = (cx + r_front * c1, cy + r_front * s1, z1)
            p10 = (cx + r_front * c0, cy + r_front * s0, z1)
            nm = ((c0 + c1) * 0.5, (s0 + s1) * 0.5, 0.0)
            self.add_quad(mat, p00, p01, p11, p10, nm)
            if cap_front and r_front > 1e-6:
                self.add_tri(mat, (cx, cy, z1), p10, p11, (0, 0, 1))
            if cap_back and r_back > 1e-6:
                self.add_tri(mat, (cx, cy, z0), p01, p00, (0, 0, -1))

    def add_screw_terminal(self, cx, y_base, cz, screw_r=2.4, screw_h=2.6):
        """Industrial metal clamp plate + Phillips screw head."""
        self.add_box("Metal_Brass", cx, y_base + 0.5, cz, screw_r * 2.5, 1.0, screw_r * 2.5)
        self.add_cylinder_y("Metal_Silver", cx, cz, y_base + 1.0, y_base + 1.0 + screw_h, screw_r, segs=16)
        # Cross slot on screw head
        top_y = y_base + 1.0 + screw_h
        self.add_box("Plastic_DarkGray", cx, top_y + 0.05, cz, screw_r * 1.4, 0.12, 0.55)
        self.add_box("Plastic_DarkGray", cx, top_y + 0.05, cz, 0.55, 0.12, screw_r * 1.4)

    def add_octal_plug(self, cx, cz, y_bot=0.0, pin_len=11.0, base_h=5.0, n_pins=8, radius=8.5):
        """Standard 8-pin octal plug base + circular silver pins + center guide key."""
        self.add_cylinder_y("Plastic_Black", cx, cz, y_bot + pin_len, y_bot + pin_len + base_h, 13.5, segs=24)
        # Center guide spigot
        self.add_cylinder_y("Plastic_Black", cx, cz, y_bot, y_bot + pin_len, 3.6, segs=16)
        self.add_box("Plastic_Black", cx, y_bot + pin_len * 0.5, cz + 3.8, 1.8, pin_len, 1.6)
        for i in range(n_pins):
            a = 2.0 * math.pi * i / n_pins + math.pi / n_pins
            px = cx + radius * math.cos(a)
            pz = cz + radius * math.sin(a)
            self.add_cylinder_y("Metal_Silver", px, pz, y_bot, y_bot + pin_len, 1.15, segs=10)

    def add_din_clip(self, cx, cz, width=32.0):
        """Underbody DIN 35mm rail mounting channel feet (rests flat at Y=0)."""
        self.add_box("Plastic_DarkGray", cx, 1.5, cz - 18.0, width, 3.0, 5.0)
        self.add_box("Plastic_DarkGray", cx, 1.5, cz + 18.0, width, 3.0, 5.0)
        self.add_box("Plastic_Blue", cx, 1.5, cz + 21.5, 10.0, 2.4, 3.5)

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
        buffer_views = []
        accessors = []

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
                pil_img, met, rough = self.tex_mats[mat_name]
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
                materials.append({
                    "name": mat_name,
                    "doubleSided": True,
                    "pbrMetallicRoughness": {
                        "baseColorTexture": {"index": tex_idx},
                        "metallicFactor": met,
                        "roughnessFactor": rough,
                    },
                })
                attrs = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
            else:
                materials.append(BASE_MATS[mat_name])
                attrs = {"POSITION": 0, "NORMAL": 1}

            primitives.append({"attributes": attrs, "indices": acc_idx, "material": mat_idx, "mode": 4})

        pad4()
        gltf = {
            "asset": {"version": "2.0", "generator": "VOLTAIC Phase 3 Industrial Generator"},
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
# 1. MCCB 3P Molded Case Circuit Breaker (75 x 68 x 130 mm)
# =====================================================================
def generate_mccb_3p():
    mb = MeshBuilder()
    W, H = 600, 720
    tex = Image.new("RGB", (W, H), (226, 224, 218))
    d = ImageDraw.Draw(tex)
    d.rectangle([12, 12, W - 12, H - 12], outline=(90, 96, 104), width=4)
    # Top blue industrial header band
    d.rectangle([16, 16, W - 16, 118], fill=(22, 62, 122))
    f_lg = load_font(42, True)
    f_md = load_font(26, True)
    f_sm = load_font(22, True)
    d.text((34, 28), "MCCB  3P  30A", fill=(255, 255, 255), font=f_lg)
    d.text((34, 78), "3P3W AC 220/380V  60Hz", fill=(195, 222, 255), font=f_sm)

    # Top input pin markings
    for i, lbl in enumerate(["1 (L1)", "3 (L2)", "5 (L3)"]):
        px = 95 + i * 200
        d.text((px - 36, 134), lbl, fill=(32, 38, 46), font=f_md)

    # Center ON / OFF switch plate frame
    d.rounded_rectangle([180, 220, 420, 480], radius=16, fill=(42, 46, 54), outline=(110, 116, 124), width=4)
    d.text((262, 236), "I  ON", fill=(235, 80, 72), font=f_md)
    d.text((254, 434), "O OFF", fill=(102, 220, 145), font=f_md)

    # Trip test label
    d.text((438, 434), "TEST", fill=(190, 32, 32), font=f_sm)

    # Bottom output pin markings
    d.text((42, 540), "IEC 60947-2   Icu 10kA", fill=(70, 76, 86), font=f_sm)
    for i, lbl in enumerate(["2 (U)", "4 (V)", "6 (W)"]):
        px = 95 + i * 200
        d.text((px - 32, 652), lbl, fill=(32, 38, 46), font=f_md)

    tex.save(os.path.join(PREVIEW_DIR, "mccb_3p_tex.png"))
    mb.register_textured_material("MCCB_Faceplate", tex, metallic=0.04, roughness=0.40)

    # Main lower chassis (75 x 38 x 130 mm)
    mb.add_box("Plastic_Ivory", 0.0, 19.0, 0.0, 75.0, 38.0, 130.0)
    # Upper stepped cover (75 x 22 x 92 mm, Y: 38 -> 60 mm)
    mb.add_box("Plastic_Ivory", 0.0, 49.0, 0.0, 75.0, 22.0, 92.0, skip_top=True)
    mb.add_top_textured_plane("MCCB_Faceplate", 0.0, 60.05, 0.0, 74.0, 90.0)

    # Top & Bottom 3P terminal bays (Z = -55mm input, +55mm output)
    for side_z in (-55.0, 55.0):
        # Phase barrier walls (4 walls creating 3 bays)
        for bx in (-36.5, -12.5, 12.5, 36.5):
            mb.add_box("Plastic_Ivory", bx, 46.0, side_z, 2.0, 16.0, 20.0)
        # 3 heavy brass/silver screw terminals
        for tx in (-25.0, 0.0, 25.0):
            mb.add_screw_terminal(tx, 38.0, side_z, screw_r=3.6, screw_h=3.2)

    # Center toggle switch recess + dynamic actuator lever (MCCB_Lever, top = 68 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 60.5, 0.0, 22.0, 2.0, 26.0)
    mb.add_box("MCCB_Lever", 0.0, 64.0, -3.5, 16.0, 8.0, 11.0)
    # Red PUSH TO TRIP button
    mb.add_cylinder_y("Plastic_Red", 22.5, 11.5, 60.0, 62.2, 2.8, segs=16)

    return mb.export_glb(os.path.join(OUT_DIR, "mccb_3p.glb"), "MCCB_3P_30A")


# =====================================================================
# 2. EOCR 12P Electronic Over-Current Relay (54 x 68 x 70 mm)
# =====================================================================
def generate_eocr_12p():
    mb = MeshBuilder()
    W, H = 648, 840
    tex = Image.new("RGB", (W, H), (36, 40, 48))
    d = ImageDraw.Draw(tex)
    d.rectangle([12, 12, W - 12, H - 12], outline=(110, 120, 134), width=4)
    # Amber top stripe
    d.rectangle([16, 16, W - 16, 116], fill=(214, 152, 24))
    f_lg = load_font(44, True)
    f_md = load_font(24, True)
    f_sm = load_font(20, True)
    d.text((34, 24), "EOCR-SS  12P", fill=(18, 22, 28), font=f_lg)
    d.text((34, 78), "ELECTRONIC OVERCURRENT RELAY", fill=(28, 32, 38), font=f_sm)

    # Top pin labels 1..6
    for i, lbl in enumerate(["1:L1", "2:L2", "3:L3", "4:NC", "5:NO", "6:A1"]):
        px = 54 + i * 108
        d.text((px - 28, 128), lbl, fill=(230, 236, 244), font=f_sm)

    # Dial scale rings for D-TIME, O-TIME, LOAD(A)
    dial_specs = [(150, 320, "D-TIME (s)"), (498, 320, "O-TIME (s)"), (324, 520, "LOAD (A)")]
    for cx, cy, lbl in dial_specs:
        d.ellipse([cx - 82, cy - 82, cx + 82, cy + 82], outline=(190, 200, 214), width=4)
        for tick in range(9):
            a = math.radians(-210 + tick * 30)
            d.line(
                [(cx + 68 * math.cos(a), cy + 68 * math.sin(a)), (cx + 82 * math.cos(a), cy + 82 * math.sin(a))],
                fill=(235, 240, 248),
                width=3,
            )
        bbox = d.textbbox((0, 0), lbl, font=f_md)
        d.text((cx - (bbox[2] - bbox[0]) / 2, cy + 90), lbl, fill=(240, 244, 250), font=f_md)

    # LED & Button labels
    d.text((54, 650), "PWR", fill=(110, 235, 140), font=f_sm)
    d.text((150, 650), "TRIP", fill=(248, 110, 110), font=f_sm)
    d.text((365, 650), "TEST", fill=(248, 120, 120), font=f_sm)
    d.text((488, 650), "RESET", fill=(120, 185, 250), font=f_sm)

    # Bottom pin labels 7..12
    for i, lbl in enumerate(["7:U", "8:V", "9:W", "10:C", "11:97", "12:A2"]):
        px = 54 + i * 108
        d.text((px - 26, 796), lbl, fill=(230, 236, 244), font=f_sm)

    tex.save(os.path.join(PREVIEW_DIR, "eocr_12p_tex.png"))
    mb.register_textured_material("EOCR_Faceplate", tex, metallic=0.05, roughness=0.38)

    # Lower 12P plug base (Y: 0 -> 14 mm)
    mb.add_box("Plastic_Black", 0.0, 7.0, 0.0, 48.0, 14.0, 64.0)
    # 12 silver blade pins on bottom edge
    for row_z in (-24.0, 24.0):
        for i in range(6):
            px = -20.0 + i * 8.0
            mb.add_box("Metal_Silver", px, 2.0, row_z, 2.2, 4.0, 1.2)

    # Main EOCR body (54 x 48 x 70 mm, Y: 14 -> 62 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 38.0, 0.0, 54.0, 48.0, 70.0, skip_top=True)
    mb.add_top_textured_plane("EOCR_Faceplate", 0.0, 62.05, 0.0, 53.0, 69.0)

    # 3 rotary adjustment knobs (top = 68.0 mm)
    for kx, kz in [(-14.5, -8.3), (14.5, -8.3), (0.0, 8.3)]:
        mb.add_cylinder_y("Plastic_Blue", kx, kz, 62.0, 68.0, 4.8, 4.3, segs=20)
        mb.add_box("Plastic_White", kx, 68.05, kz - 1.4, 1.1, 0.3, 4.2)

    # Dynamic LED indicators (PWR green, TRIP red)
    mb.add_cylinder_y("LED_Power", -20.5, 22.5, 62.0, 64.0, 2.0, segs=14)
    mb.add_cylinder_y("LED_Trip",  -12.5, 22.5, 62.0, 64.0, 2.0, segs=14)

    # TEST (red) & RESET (blue) push buttons
    mb.add_box("Plastic_Red",   6.5, 64.2, 22.5, 7.5, 4.4, 5.2)
    mb.add_box("Plastic_Blue", 16.5, 64.2, 22.5, 7.5, 4.4, 5.2)

    return mb.export_glb(os.path.join(OUT_DIR, "eocr_12p.glb"), "EOCR_12P")


# =====================================================================
# 3. 8P Transparent Cover Octal Relay (X — 35 x 56 x 35 mm)
# =====================================================================
def generate_relay_8p():
    mb = MeshBuilder()
    W, H = 420, 420
    tex = Image.new("RGB", (W, H), (242, 245, 248))
    d = ImageDraw.Draw(tex)
    d.rectangle([10, 10, W - 10, H - 10], outline=(35, 68, 128), width=6)
    d.rectangle([14, 14, W - 14, 108], fill=(24, 66, 134))
    f_lg = load_font(42, True)
    f_md = load_font(28, True)
    f_sm = load_font(22, True)
    d.text((48, 34), "RELAY 8P (X)", fill=(255, 255, 255), font=f_lg)
    d.text((54, 146), "COIL : AC 220V", fill=(28, 36, 48), font=f_md)
    d.text((54, 198), "2 - 7 : POWER", fill=(45, 55, 70), font=f_sm)
    d.text((54, 240), "1 - 3(NO) / 1 - 4(NC)", fill=(45, 55, 70), font=f_sm)
    d.text((54, 282), "8 - 6(NO) / 8 - 5(NC)", fill=(45, 55, 70), font=f_sm)
    d.text((54, 346), "LY2N / MY2N 8-PIN", fill=(95, 105, 118), font=f_sm)

    tex.save(os.path.join(PREVIEW_DIR, "relay_8p_tex.png"))
    mb.register_textured_material("Relay8P_TopLabel", tex, metallic=0.04, roughness=0.35)

    # Bottom 8-pin octal plug (Y: 0 -> 16 mm)
    mb.add_octal_plug(0.0, 0.0, y_bot=0.0, pin_len=11.0, base_h=5.0)
    mb.add_box("Plastic_Black", 0.0, 17.5, 0.0, 35.0, 3.0, 35.0)

    # Internal visible copper coil + iron yoke + brass contact reeds (Y: 19 -> 50 mm)
    mb.add_cylinder_y("Metal_Copper", -4.5, 0.0, 21.0, 44.0, 9.2, segs=20)
    mb.add_box("Plastic_White", -4.5, 20.5, 0.0, 20.0, 2.0, 20.0)
    mb.add_box("Plastic_White", -4.5, 44.8, 0.0, 20.0, 2.0, 20.0)
    # Iron L-yoke & armature
    mb.add_box("Metal_Silver", 6.8, 33.0, 0.0, 2.6, 26.0, 14.0)
    mb.add_box("Metal_Silver", 1.0, 46.8, 0.0, 14.0, 2.2, 13.0)
    # Dual brass contact blades
    for cz in (-5.2, 5.2):
        mb.add_box("Metal_Brass", 11.2, 33.5, cz, 1.2, 24.0, 3.2)
        mb.add_box("Metal_Silver", 9.6, 40.0, cz, 2.0, 2.0, 2.0)
    # Internal coil energized status LED
    mb.add_cylinder_y("LED_Coil", -10.5, 10.5, 45.5, 49.5, 2.0, segs=12)

    # Transparent polycarbonate outer housing (35 x 37 x 35 mm, Y: 19 -> 56 mm)
    # Uses Cover_Clear (not Glass_Clear) so VR emissive /Lens|Glass|LED/ filters only glow LED_Coil
    mb.add_box("Cover_Clear", 0.0, 37.5, 0.0, 35.0, 37.0, 35.0)
    # Top specification label sticker (centered on top of clear case)
    mb.add_top_textured_plane("Relay8P_TopLabel", 0.0, 56.05, 0.0, 28.0, 28.0)

    return mb.export_glb(os.path.join(OUT_DIR, "relay_8p.glb"), "Relay_8P_Octal")


# =====================================================================
# 4. 8P Flicker Relay (FR — 40 x 62 x 48 mm)
# =====================================================================
def generate_flicker_relay_8p():
    mb = MeshBuilder()
    W, H = 560, 672
    tex = Image.new("RGB", (W, H), (225, 228, 232))
    d = ImageDraw.Draw(tex)
    d.rectangle([12, 12, W - 12, H - 12], outline=(70, 78, 90), width=4)
    d.rectangle([16, 16, W - 16, 118], fill=(214, 102, 24))
    f_lg = load_font(38, True)
    f_md = load_font(24, True)
    f_sm = load_font(20, True)
    d.text((34, 24), "FLICKER RELAY", fill=(255, 255, 255), font=f_lg)
    d.text((34, 74), "FR  •  8P  AC 220V", fill=(255, 236, 214), font=f_md)

    # Circular flicker time dial scale
    cx, cy = 280, 345
    d.ellipse([cx - 148, cy - 148, cx + 148, cy + 148], fill=(246, 248, 250), outline=(65, 72, 84), width=5)
    for k in range(11):
        a = math.radians(-225 + k * 27)
        d.line(
            [(cx + 112 * math.cos(a), cy + 112 * math.sin(a)), (cx + 138 * math.cos(a), cy + 138 * math.sin(a))],
            fill=(45, 52, 62),
            width=4,
        )
        lx = cx + 92 * math.cos(a)
        ly = cy + 92 * math.sin(a)
        d.text((lx - 8, ly - 10), str(k), fill=(35, 40, 48), font=f_sm)
    d.text((cx - 46, cy + 102), "SEC", fill=(195, 78, 18), font=f_md)

    # LED labels & Pin legend
    d.text((64, 524), "PWR", fill=(22, 120, 56), font=f_sm)
    d.text((405, 524), "OUT (FR)", fill=(195, 110, 12), font=f_sm)
    d.text((44, 608), "COIL: 2-7   NC: 8-5   NO: 8-6", fill=(42, 48, 58), font=f_sm)

    tex.save(os.path.join(PREVIEW_DIR, "flickerRelay_8p_tex.png"))
    mb.register_textured_material("Flicker_Faceplate", tex, metallic=0.04, roughness=0.38)

    # Bottom 8P octal plug (Y: 0 -> 16 mm)
    mb.add_octal_plug(0.0, 0.0, y_bot=0.0, pin_len=11.0, base_h=5.0)
    # Main body (40 x 40 x 48 mm, Y: 16 -> 56 mm)
    mb.add_box("Plastic_LightGray", 0.0, 36.0, 0.0, 40.0, 40.0, 48.0, skip_top=True)
    mb.add_top_textured_plane("Flicker_Faceplate", 0.0, 56.05, 0.0, 39.0, 47.0)

    # Orange rotary flicker dial knob (top = 62.0 mm)
    mb.add_cylinder_y("Plastic_Orange", 0.0, 0.5, 56.0, 62.0, 7.2, 6.4, segs=24)
    mb.add_box("Plastic_White", 0.0, 62.05, -2.2, 1.6, 0.35, 6.2)

    # Status LEDs
    mb.add_cylinder_y("LED_Power",   -12.5, 15.5, 56.0, 58.2, 2.0, segs=14)
    mb.add_cylinder_y("LED_Flicker",  12.5, 15.5, 56.0, 58.2, 2.0, segs=14)

    return mb.export_glb(os.path.join(OUT_DIR, "flickerRelay_8p.glb"), "Flicker_Relay_8P")


# =====================================================================
# 5. 8P Floatless Level Switch (FLS — 40 x 62 x 48 mm)
# =====================================================================
def generate_floatless_switch_8p():
    mb = MeshBuilder()
    W, H = 560, 672
    tex = Image.new("RGB", (W, H), (222, 232, 242))
    d = ImageDraw.Draw(tex)
    d.rectangle([12, 12, W - 12, H - 12], outline=(48, 84, 128), width=4)
    d.rectangle([16, 16, W - 16, 122], fill=(20, 96, 168))
    f_lg = load_font(36, True)
    f_md = load_font(24, True)
    f_sm = load_font(20, True)
    d.text((34, 24), "FLOATLESS SW", fill=(255, 255, 255), font=f_lg)
    d.text((34, 74), "FLS  •  8P  AC 220V", fill=(198, 232, 255), font=f_md)

    # Water tank & 3 electrode probes diagram (E1/E2/E3)
    d.rounded_rectangle([68, 162, 492, 438], radius=16, fill=(242, 248, 254), outline=(42, 108, 174), width=4)
    # Water fill inside tank
    d.rectangle([74, 290, 486, 432], fill=(154, 212, 248))
    # 3 Electrode rods E1(7), E2(8), E3(1)
    probes = [(160, 270, "E1 (7)"), (280, 345, "E2 (8)"), (400, 412, "E3 (1)")]
    for px, y_end, lbl in probes:
        d.rectangle([px - 6, 186, px + 6, y_end], fill=(55, 64, 76))
        d.text((px - 32, 166), lbl, fill=(22, 46, 78), font=f_sm)
    d.text((130, 392), "WATER LEVEL SENSOR", fill=(18, 66, 118), font=f_sm)

    # LED labels & pinout
    d.text((66, 474), "PWR", fill=(22, 120, 56), font=f_sm)
    d.text((385, 474), "LEVEL", fill=(20, 96, 168), font=f_sm)
    d.text((48, 564), "PWR : 5-6    COM : 4", fill=(32, 44, 58), font=f_sm)
    d.text((48, 606), "NO : 4-3     NC : 4-2", fill=(32, 44, 58), font=f_sm)

    tex.save(os.path.join(PREVIEW_DIR, "floatlessSwitch_8p_tex.png"))
    mb.register_textured_material("FLS_Faceplate", tex, metallic=0.04, roughness=0.38)

    mb.add_octal_plug(0.0, 0.0, y_bot=0.0, pin_len=11.0, base_h=5.0)
    mb.add_box("Plastic_BlueGray", 0.0, 36.0, 0.0, 40.0, 40.0, 48.0, skip_top=True)
    mb.add_top_textured_plane("FLS_Faceplate", 0.0, 56.05, 0.0, 39.0, 47.0)

    # Status LEDs & protective bezel ridge (top = 62.0 mm)
    mb.add_cylinder_y("LED_Power", -12.5, 13.5, 56.0, 58.6, 2.2, segs=14)
    mb.add_cylinder_y("LED_Water",  12.5, 13.5, 56.0, 58.6, 2.2, segs=14)
    # Top grip tabs on left/right edges
    mb.add_box("Plastic_Blue", -18.5, 59.0, 0.0, 3.0, 6.0, 14.0)
    mb.add_box("Plastic_Blue",  18.5, 59.0, 0.0, 3.0, 6.0, 14.0)

    return mb.export_glb(os.path.join(OUT_DIR, "floatlessSwitch_8p.glb"), "Floatless_Switch_8P")


# =====================================================================
# 6. Q-Net Standard 12P Socket Base (48 x 26 x 68 mm)
# =====================================================================
def generate_socket_12p():
    mb = MeshBuilder()
    W, H = 576, 384
    tex = Image.new("RGB", (W, H), (36, 39, 44))
    d = ImageDraw.Draw(tex)
    f_num = load_font(34, True)
    f_lbl = load_font(22, True)
    # Upper pin numbers 1..6 (matching internal_wiring.png 12P socket!)
    for i, num in enumerate(["1", "2", "3", "4", "5", "6"]):
        px = 52 + i * 94
        d.text((px - 10, 18), num, fill=(242, 246, 250), font=f_num)
    # Center label
    d.text((196, 174), "12P SOCKET", fill=(210, 218, 228), font=f_lbl)
    # Lower pin numbers 7..12
    for i, num in enumerate(["7", "8", "9", "10", "11", "12"]):
        px = 52 + i * 94
        off = 18 if len(num) == 2 else 10
        d.text((px - off, 326), num, fill=(242, 246, 250), font=f_num)

    tex.save(os.path.join(PREVIEW_DIR, "socket_12p_tex.png"))
    mb.register_textured_material("Socket12P_Label", tex, metallic=0.04, roughness=0.44)

    mb.add_din_clip(0.0, 0.0, width=40.0)
    # Base body (48 x 13 x 68 mm, Y: 3 -> 16 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 9.5, 0.0, 48.0, 13.0, 68.0)
    # Elevated center socket deck (48 x 10 x 34 mm, Y: 16 -> 26 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 21.0, 0.0, 48.0, 10.0, 34.0, skip_top=True)
    mb.add_top_textured_plane("Socket12P_Label", 0.0, 26.05, 0.0, 46.0, 32.0)

    # Center 12-pin receptacle ring
    mb.add_cylinder_y("Plastic_Black", 0.0, 0.0, 25.8, 26.2, 11.5, segs=24)
    for i in range(12):
        a = 2.0 * math.pi * i / 12.0
        mb.add_cylinder_y("Metal_Brass", 8.2 * math.cos(a), 8.2 * math.sin(a), 25.8, 26.35, 1.0, segs=10)

    # Upper (1..6) and lower (7..12) 6 screw terminals with barrier walls
    for row_z in (-25.5, 25.5):
        for b in range(7):
            bx = -23.4 + b * 7.8
            mb.add_box("Plastic_DarkGray", bx, 20.0, row_z, 1.2, 8.0, 16.0)
        for i in range(6):
            tx = -19.5 + i * 7.8
            mb.add_screw_terminal(tx, 16.0, row_z, screw_r=2.1, screw_h=2.4)

    return mb.export_glb(os.path.join(OUT_DIR, "socket_12p.glb"), "Socket_12P_Base")


# =====================================================================
# 7. Q-Net Standard 8P Octal Socket Base (40 x 24 x 56 mm)
#    Exact Q-Net 9p pin layout: Top (6, 5, 4, 3) / Bottom (7, 8, 1, 2)
# =====================================================================
def generate_socket_8p():
    mb = MeshBuilder()
    W, H = 480, 360
    tex = Image.new("RGB", (W, H), (36, 39, 44))
    d = ImageDraw.Draw(tex)
    f_num = load_font(38, True)
    f_lbl = load_font(22, True)
    # Exact Q-Net 8P socket numbering from internal_wiring.png!
    for i, num in enumerate(["6", "5", "4", "3"]):
        px = 66 + i * 116
        d.text((px - 12, 16), num, fill=(244, 248, 252), font=f_num)
    d.text((178, 164), "8P SOCKET", fill=(210, 218, 228), font=f_lbl)
    for i, num in enumerate(["7", "8", "1", "2"]):
        px = 66 + i * 116
        d.text((px - 12, 302), num, fill=(244, 248, 252), font=f_num)

    tex.save(os.path.join(PREVIEW_DIR, "socket_8p_tex.png"))
    mb.register_textured_material("Socket8P_Label", tex, metallic=0.04, roughness=0.44)

    mb.add_din_clip(0.0, 0.0, width=32.0)
    mb.add_box("Plastic_DarkGray", 0.0, 9.0, 0.0, 40.0, 12.0, 56.0)
    mb.add_box("Plastic_DarkGray", 0.0, 19.5, 0.0, 40.0, 9.0, 30.0, skip_top=True)
    mb.add_top_textured_plane("Socket8P_Label", 0.0, 24.05, 0.0, 38.0, 28.0)

    # Center 8-pin octal receptacle
    mb.add_cylinder_y("Plastic_Black", 0.0, 0.0, 23.8, 24.2, 10.5, segs=24)
    mb.add_cylinder_y("Plastic_MidGray", 0.0, 0.0, 23.9, 24.3, 3.6, segs=16)
    for i in range(8):
        a = 2.0 * math.pi * i / 8.0 + math.pi / 8.0
        mb.add_cylinder_y("Metal_Brass", 7.6 * math.cos(a), 7.6 * math.sin(a), 23.8, 24.35, 1.15, segs=10)

    # Upper (6,5,4,3) & lower (7,8,1,2) 4 screw terminals
    for row_z in (-21.0, 21.0):
        for b in range(5):
            bx = -19.2 + b * 9.6
            mb.add_box("Plastic_DarkGray", bx, 18.5, row_z, 1.2, 7.0, 13.0)
        for i in range(4):
            tx = -14.4 + i * 9.6
            mb.add_screw_terminal(tx, 15.0, row_z, screw_r=2.3, screw_h=2.4)

    return mb.export_glb(os.path.join(OUT_DIR, "socket_8p.glb"), "Socket_8P_Octal")


# =====================================================================
# 8. 3-Phase AC Induction Motor (M1/M2 — 96 x 92 x 116 mm)
# =====================================================================
def generate_ac_motor_3p():
    mb = MeshBuilder()
    W, H = 512, 384
    tex = Image.new("RGB", (W, H), (226, 230, 234))
    d = ImageDraw.Draw(tex)
    d.rectangle([10, 10, W - 10, H - 10], outline=(30, 42, 58), width=6)
    d.rectangle([14, 14, W - 14, 96], fill=(32, 62, 96))
    f_lg = load_font(34, True)
    f_md = load_font(24, True)
    f_sm = load_font(20, True)
    d.text((34, 30), "3~ INDUCTION MOTOR", fill=(255, 255, 255), font=f_lg)
    d.text((34, 122), "3P 3W  AC 220V  60Hz", fill=(24, 32, 42), font=f_md)
    d.text((34, 164), "0.4 kW  •  4P  •  1720 RPM", fill=(52, 62, 74), font=f_sm)
    d.line([(28, 224), (W - 28, 224)], fill=(120, 130, 142), width=3)
    d.text((34, 246), "TERMINALS :  U   V   W   PE", fill=(24, 58, 104), font=f_md)
    d.text((34, 308), "KS C IEC 60034  IP55", fill=(80, 90, 102), font=f_sm)

    tex.save(os.path.join(PREVIEW_DIR, "acMotor3p_tex.png"))
    mb.register_textured_material("Motor_Nameplate", tex, metallic=0.35, roughness=0.32)

    # Motor centerline height cy = 44.0 mm, cylinder radius = 34.0 mm
    cy = 44.0
    # Cast-iron mounting feet resting solidly at Y = 0.0 (X span = 96.0 mm)
    for fx in (-36.0, 36.0):
        mb.add_box("Motor_Body_BlueGray", fx, 4.5, -4.0, 24.0, 9.0, 62.0)
        mb.add_box("Motor_Body_BlueGray", fx * 0.72, 16.0, -4.0, 12.0, 16.0, 56.0)
        # Mounting bolt holes
        for fz in (-24.0, 16.0):
            mb.add_cylinder_y("Plastic_DarkGray", fx + (4.0 if fx > 0 else -4.0), fz, 8.9, 9.4, 3.2, segs=12)

    # Main stator cylinder body (Z: -38 -> +24 mm, R = 33 mm)
    mb.add_cylinder_z("Motor_Body_BlueGray", 0.0, cy, -38.0, 24.0, 33.0, segs=28)

    # 12 radial cooling fins along the stator barrel
    for k in range(12):
        a = 2.0 * math.pi * k / 12.0
        # Skip bottom mounting foot zone and top terminal box zone
        if -math.pi * 0.68 < a < -math.pi * 0.32:
            continue
        if math.pi * 0.35 < a < math.pi * 0.65:
            continue
        r_mid = 35.5
        fx = r_mid * math.cos(a)
        fy = cy + r_mid * math.sin(a)
        # Approximate radial fin aligned along Z
        w_fin = 6.5 if abs(math.cos(a)) > abs(math.sin(a)) else 2.2
        h_fin = 2.2 if abs(math.cos(a)) > abs(math.sin(a)) else 6.5
        mb.add_box("Motor_Body_BlueGray", fx, fy, -7.0, w_fin, h_fin, 54.0)

    # Rear cooling fan cowl (Z: -56 -> -38 mm)
    mb.add_cylinder_z("Motor_Body_BlueGray", 0.0, cy, -54.0, -38.0, 32.5, 33.0, segs=28)
    mb.add_cylinder_z("Motor_Body_BlueGray", 0.0, cy, -56.0, -54.0, 28.0, 32.5, segs=28)
    mb.add_cylinder_z("Plastic_DarkGray", 0.0, cy, -56.4, -55.8, 22.0, segs=24)

    # Front end-bell & bearing housing (Z: +24 -> +36 mm)
    mb.add_cylinder_z("Motor_Body_BlueGray", 0.0, cy, 24.0, 33.0, 33.0, 26.0, segs=28)
    mb.add_cylinder_z("Motor_Body_BlueGray", 0.0, cy, 33.0, 36.0, 14.0, segs=20)

    # Rotating steel output shaft + keyway (Motor_Shaft, Z: +36 -> +60 mm -> total Z span = 116 mm!)
    mb.add_cylinder_z("Motor_Shaft", 0.0, cy, 36.0, 60.0, 7.0, segs=20)
    mb.add_box("Plastic_DarkGray", 0.0, cy + 6.8, 49.0, 3.2, 1.4, 18.0)

    # Top terminal box (Y: 74 -> 92 mm -> total height = 92 mm!) + nameplate + cable gland
    mb.add_box("Motor_Body_BlueGray", 0.0, 82.0, -4.0, 38.0, 16.0, 34.0)
    mb.add_box("Plastic_DarkGray", 0.0, 90.8, -4.0, 40.0, 2.4, 36.0, skip_top=True)
    mb.add_top_textured_plane("Motor_Nameplate", 0.0, 92.05, -4.0, 36.0, 32.0)
    # Side cable gland for U/V/W/PE wiring
    mb.add_box("Plastic_Black", 21.5, 82.0, -4.0, 6.0, 8.0, 8.0)

    return mb.export_glb(os.path.join(OUT_DIR, "acMotor3p.glb"), "AC_Motor_3Phase")


# =====================================================================
# 9. DIN Rail 4P Barrier Terminal Block (TB1~TB4 — 52 x 22 x 30 mm)
# =====================================================================
def generate_terminal_block_din():
    mb = MeshBuilder()
    W, H = 560, 112
    tex = Image.new("RGB", (W, H), (248, 249, 250))
    d = ImageDraw.Draw(tex)
    d.rectangle([4, 4, W - 4, H - 4], outline=(160, 168, 176), width=3)
    f_lbl = load_font(38, True)
    for i, lbl in enumerate(["L1", "L2", "L3", "PE"]):
        px = 70 + i * 140
        if i > 0:
            d.line([(i * 140, 8), (i * 140, H - 8)], fill=(180, 186, 194), width=3)
        col = (24, 128, 52) if lbl == "PE" else (24, 28, 36)
        bbox = d.textbbox((0, 0), lbl, font=f_lbl)
        d.text((px - (bbox[2] - bbox[0]) / 2, 34), lbl, fill=col, font=f_lbl)

    tex.save(os.path.join(PREVIEW_DIR, "terminalBlock_din_tex.png"))
    mb.register_textured_material("TB_MarkerStrip", tex, metallic=0.02, roughness=0.38)

    # Main molded black phenolic base (52 x 10 x 30 mm)
    mb.add_box("Plastic_Black", 0.0, 5.0, 0.0, 52.0, 10.0, 30.0)
    # 5 high barrier walls creating 4 poles (X pitch = 10.0 mm, centers at -15, -5, +5, +15)
    for b in range(5):
        bx = -20.0 + b * 10.0
        mb.add_box("Plastic_Black", bx, 16.0, 0.0, 1.8, 12.0, 30.0)

    # Center raised spine + white marker strip (Y = 17.5 mm)
    mb.add_box("Plastic_DarkGray", 0.0, 13.5, 0.0, 40.0, 7.0, 8.0, skip_top=True)
    mb.add_top_textured_plane("TB_MarkerStrip", 0.0, 17.05, 0.0, 39.2, 7.6)

    # 4 pairs of brass busbars + upper/lower silver screws (total 8 screws)
    for i in range(4):
        tx = -15.0 + i * 10.0
        mb.add_box("Metal_Brass", tx, 10.6, 0.0, 6.8, 1.2, 24.0)
        mb.add_screw_terminal(tx, 11.2, -9.2, screw_r=2.5, screw_h=2.8)
        mb.add_screw_terminal(tx, 11.2,  9.2, screw_r=2.5, screw_h=2.8)

    # Left/right end mounting holes
    for ex in (-23.2, 23.2):
        mb.add_cylinder_y("Plastic_MidGray", ex, 0.0, 9.9, 10.4, 2.0, segs=12)

    return mb.export_glb(os.path.join(OUT_DIR, "terminalBlock_din.glb"), "Terminal_Block_DIN_4P")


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
        ("mccb_3p.glb", generate_mccb_3p),
        ("eocr_12p.glb", generate_eocr_12p),
        ("relay_8p.glb", generate_relay_8p),
        ("flickerRelay_8p.glb", generate_flicker_relay_8p),
        ("floatlessSwitch_8p.glb", generate_floatless_switch_8p),
        ("socket_12p.glb", generate_socket_12p),
        ("socket_8p.glb", generate_socket_8p),
        ("acMotor3p.glb", generate_ac_motor_3p),
        ("terminalBlock_din.glb", generate_terminal_block_din),
    ]

    total_kb = 0.0
    for fname, fn in builders:
        sz, verts, mats, imgs, _ = fn()
        v_dims, v_mats = verify_glb(os.path.join(OUT_DIR, fname))
        total_kb += sz / 1024.0
        print(f"[GENERATED] {fname:24s} | {sz/1024:6.1f} KB | verts={verts:4d} | mats={mats:2d} | imgs={imgs} | dims={v_dims}")
        print(f"            materials={v_mats}")
    print(f"\nPhase 3 complete: {len(builders)} GLB assets generated ({total_kb:.1f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    main()

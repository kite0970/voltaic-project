"""
Generate Phase 2 Smart Door Lock 3D GLB assets into voltaic-project/public/models/:
  1. mfrc522.glb      (60.0 x 6.5  x 40.0 mm) — MFRC522 13.56MHz RFID Reader Module (8P SPI header)
  2. rfidCard.glb     (85.6 x 0.85 x 54.0 mm) — ISO/IEC 14443A Contactless RFID Smart Card
  3. keypad4x4.glb    (69.0 x 3.2  x 91.0 mm) — 4x4 Membrane Matrix Keypad with 8P Ribbon Connector
  4. lcd1602_i2c.glb  (80.0 x 19.0 x 36.0 mm) — 16x2 Character LCD Module + PCF8574 I2C Backpack
                                                (dedicated [0,1] UV LCD_Screen slot for live CanvasTexture)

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
PREVIEW_DIR = "/Users/kimsuyeon/.gemini/antigravity-cli/brain/de4b4b59-631f-47ea-a0c9-00dca1095333/scratch/phase2_previews"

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


# Shared PBR Material Library
BASE_MATS = {
    "Metal_Silver": {
        "name": "Metal_Silver",
        "pbrMetallicRoughness": {"baseColorFactor": [0.84, 0.86, 0.89, 1.0], "metallicFactor": 0.92, "roughnessFactor": 0.22},
        "doubleSided": True,
    },
    "Metal_Gold": {
        "name": "Metal_Gold",
        "pbrMetallicRoughness": {"baseColorFactor": [0.90, 0.72, 0.25, 1.0], "metallicFactor": 0.90, "roughnessFactor": 0.24},
        "doubleSided": True,
    },
    "Metal_Black": {
        "name": "Metal_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.11, 0.13, 1.0], "metallicFactor": 0.65, "roughnessFactor": 0.32},
        "doubleSided": True,
    },
    "PCB_Blue": {
        "name": "PCB_Blue",
        "pbrMetallicRoughness": {"baseColorFactor": [0.06, 0.30, 0.59, 1.0], "metallicFactor": 0.08, "roughnessFactor": 0.36},
        "doubleSided": True,
    },
    "PCB_Green": {
        "name": "PCB_Green",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.45, 0.23, 1.0], "metallicFactor": 0.08, "roughnessFactor": 0.36},
        "doubleSided": True,
    },
    "PCB_Black": {
        "name": "PCB_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.11, 0.12, 1.0], "metallicFactor": 0.08, "roughnessFactor": 0.40},
        "doubleSided": True,
    },
    "Plastic_Black": {
        "name": "Plastic_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.11, 0.12, 0.14, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.46},
        "doubleSided": True,
    },
    "Plastic_DarkGray": {
        "name": "Plastic_DarkGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.22, 0.24, 0.27, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.44},
        "doubleSided": True,
    },
    "Plastic_White": {
        "name": "Plastic_White",
        "pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.96, 0.97, 1.0], "metallicFactor": 0.02, "roughnessFactor": 0.28},
        "doubleSided": True,
    },
    "Plastic_Blue": {
        "name": "Plastic_Blue",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.42, 0.78, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Ceramic_Tan": {
        "name": "Ceramic_Tan",
        "pbrMetallicRoughness": {"baseColorFactor": [0.72, 0.56, 0.38, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "LED_Power": {
        "name": "LED_Power",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.12, 0.12, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.20},
        "emissiveFactor": [0.45, 0.04, 0.04],
        "doubleSided": True,
    },
    "Ribbon_Clear": {
        "name": "Ribbon_Clear",
        "pbrMetallicRoughness": {"baseColorFactor": [0.88, 0.90, 0.92, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.25},
        "doubleSided": True,
    },
}


class MeshBuilder:
    def __init__(self):
        self.verts = []
        self.norms = []
        self.uvs = []
        self.groups = defaultdict(list)
        self.tex_mats = {}  # mat_name -> (PIL.Image, metallic, roughness, emissive)

    def register_textured_material(self, name, pil_img, metallic=0.05, roughness=0.40, emissive=None):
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
        """Horizontal top face (+Y normal) mapped so (x0, z0) is image top-left (u0, v0)."""
        x0, x1 = cx - sx * 0.5, cx + sx * 0.5
        z0, z1 = cz - sz * 0.5, cz + sz * 0.5
        # CCW when looking down from +Y: BL -> BR -> TR -> TL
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
        # +Z, -Z, +X, -X, +Y, -Y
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
            # Outward winding around Y (CCW viewed from outside)
            self.add_quad(mat, p01, p00, p10, p11, nm)
            if cap_top and r_top > 1e-6:
                self.add_tri(mat, (cx, y1, cz), p11, p10, (0, 1, 0))
            if cap_bot and r_bot > 1e-6:
                self.add_tri(mat, (cx, y0, cz), p00, p01, (0, -1, 0))

    def add_ring_y(self, mat, cx, cz, y0, y1, r_in, r_out, segs=24):
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            # Top ring face
            self.add_quad(
                mat,
                (cx + r_in * c0, y1, cz + r_in * s0),
                (cx + r_out * c0, y1, cz + r_out * s0),
                (cx + r_out * c1, y1, cz + r_out * s1),
                (cx + r_in * c1, y1, cz + r_in * s1),
                (0, 1, 0),
            )
            # Outer wall
            nm = ((c0 + c1) * 0.5, 0.0, (s0 + s1) * 0.5)
            self.add_quad(
                mat,
                (cx + r_out * c1, y0, cz + r_out * s1),
                (cx + r_out * c0, y0, cz + r_out * s0),
                (cx + r_out * c0, y1, cz + r_out * s0),
                (cx + r_out * c1, y1, cz + r_out * s1),
                nm,
            )

    def add_rounded_rect_prism(self, mat_side, mat_top, cx, cz, y0, y1, sx, sz, radius, segs_per_corner=8, uv_top=True):
        """Extruded rounded rectangle lying in XZ plane from y0 to y1.
        Top face gets normalized [0,1] UV if uv_top=True."""
        hx, hz = sx * 0.5, sz * 0.5
        r = min(radius, hx * 0.9, hz * 0.9)
        # Build perimeter points in clockwise order in XZ (so CCW when viewed from +Y is reversed)
        corners = [
            (cx + hx - r, cz + hz - r, 0.0, math.pi * 0.5),            # BR (+X, +Z)
            (cx - hx + r, cz + hz - r, math.pi * 0.5, math.pi),        # BL (-X, +Z)
            (cx - hx + r, cz - hz + r, math.pi, math.pi * 1.5),        # TL (-X, -Z)
            (cx + hx - r, cz - hz + r, math.pi * 1.5, math.pi * 2.0),  # TR (+X, -Z)
        ]
        ring = []
        for ccx, ccz, a_start, a_end in corners:
            for k in range(segs_per_corner + 1):
                a = a_start + (a_end - a_start) * (k / segs_per_corner)
                ring.append((ccx + r * math.cos(a), ccz + r * math.sin(a), math.cos(a), math.sin(a)))

        x0, z0 = cx - hx, cz - hz
        n_pts = len(ring)
        for i in range(n_pts):
            x_a, z_a, nxa, nza = ring[i]
            x_b, z_b, nxb, nzb = ring[(i + 1) % n_pts]
            # Side wall (outward normal)
            dx, dz = x_b - x_a, z_b - z_a
            # Since ring goes BR -> BL -> TL -> TR (clockwise from +Y), outward normal is (-dz, 0, dx)
            nm = (-dz, 0.0, dx)
            if dx * dx + dz * dz > 1e-12:
                self.add_quad(
                    mat_side,
                    (x_b, y0, z_b), (x_a, y0, z_a), (x_a, y1, z_a), (x_b, y1, z_b),
                    nm,
                )
            # Top cap fan (CCW from +Y: center -> B -> A)
            ua = ((x_a - x0) / sx, (z_a - z0) / sz) if uv_top else (0, 0)
            ub = ((x_b - x0) / sx, (z_b - z0) / sz) if uv_top else (0, 0)
            uc = (0.5, 0.5) if uv_top else (0, 0)
            self.add_tri(mat_top, (cx, y1, cz), (x_b, y1, z_b), (x_a, y1, z_a), (0, 1, 0), uc, ub, ua)
            # Bottom cap fan (CCW from -Y: center -> A -> B)
            self.add_tri(mat_side, (cx, y0, cz), (x_a, y0, z_a), (x_b, y0, z_b), (0, -1, 0))

    def export_glb(self, dst_path, model_name):
        # Center X/Z at 0 and set min Y = 0.0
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

        # 0: POSITION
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

        # 1: NORMAL
        nb = bytearray()
        for n in self.norms:
            nb.extend(struct.pack("<3f", n[0], n[1], n[2]))
        accessors.append({
            "bufferView": append_bv(nb, 34962),
            "componentType": 5126,
            "count": len(self.norms),
            "type": "VEC3",
        })

        # 2: TEXCOORD_0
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

        materials = []
        images = []
        textures = []
        samplers = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}]
        primitives = []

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
                img_bytes = out_im.getvalue()
                img_bv = append_bv(img_bytes)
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

            primitives.append({
                "attributes": attrs,
                "indices": acc_idx,
                "material": mat_idx,
                "mode": 4,
            })

        pad4()
        gltf = {
            "asset": {"version": "2.0", "generator": "VOLTAIC Phase 2 SmartLock Generator"},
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
# 1. MFRC522 13.56MHz RFID Reader Module (60.0 x 6.5 x 40.0 mm)
# =====================================================================
def build_mfrc522_texture():
    W, H = 960, 640  # 60mm x 40mm -> 16 px/mm
    img = Image.new("RGB", (W, H), (14, 72, 146))
    d = ImageDraw.Draw(img)

    # Subtle outer white silkscreen border
    d.rectangle([10, 10, W - 10, H - 10], outline=(215, 230, 248), width=3)

    # Copper-under-soldermask rectangular spiral antenna loop on right half
    ax0, ay0, ax1, ay1 = 460, 56, 875, 584
    for step in range(4):
        off = step * 16
        d.rounded_rectangle(
            [ax0 + off, ay0 + off, ax1 - off, ay1 - off],
            radius=28 - step * 4,
            outline=(36, 112, 198),
            width=7,
        )

    # White contactless RFID wave icon inside antenna loop
    cx, cy = 668, 320
    d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(235, 245, 255))
    for r in [46, 78, 110, 142]:
        d.arc([cx - r, cy - r, cx + r, cy + r], start=-48, end=48, fill=(235, 245, 255), width=8)
        d.arc([cx - r, cy - r, cx + r, cy + r], start=132, end=228, fill=(235, 245, 255), width=8)

    # Silkscreen title texts
    f_title = load_font(34, bold=True)
    f_sub = load_font(22, bold=True)
    f_pin = load_font(20, bold=True)
    d.text((195, 36), "MFRC522", fill=(242, 248, 255), font=f_title)
    d.text((195, 574), "RFID-RC522  13.56MHz", fill=(215, 232, 250), font=f_sub)

    # Left-side 8-pin silkscreen labels (aligned with 2.54mm pitch pins at X = -27.5mm -> px 40)
    pin_names = ["3.3V", "RST", "GND", "IRQ", "MISO", "MOSI", "SCK", "SDA"]
    # Wait: in Circuit-diagram.png top (-Z) to bottom (+Z): SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V!
    pin_names = ["SDA", "SCK", "MOSI", "MISO", "IRQ", "GND", "RST", "3.3V"]
    for i, pname in enumerate(pin_names):
        z_mm = -8.89 + i * 2.54  # -8.89 .. +8.89 mm
        py = int((z_mm + 20.0) * 16.0)
        # Gold ring around pin hole
        d.ellipse([26, py - 12, 54, py + 12], fill=(225, 185, 72), outline=(245, 215, 110), width=2)
        d.ellipse([34, py - 6, 46, py + 6], fill=(35, 38, 42))
        d.text((66, py - 11), pname, fill=(245, 250, 255), font=f_pin)

    # Subtle PCB traces from pins to IC area
    for i in range(8):
        z_mm = -8.89 + i * 2.54
        py = int((z_mm + 20.0) * 16.0)
        d.line([(135, py), (235, py), (285, 260 + i * 16)], fill=(28, 102, 185), width=3)

    # 4 corner mounting holes silkscreen rings
    for mx_mm, mz_mm in [(-26.0, -16.0), (26.0, -16.0), (-26.0, 16.0), (26.0, 16.0)]:
        px = int((mx_mm + 30.0) * 16.0)
        py = int((mz_mm + 20.0) * 16.0)
        d.ellipse([px - 28, py - 28, px + 28, py + 28], fill=(224, 184, 70))
        d.ellipse([px - 17, py - 17, px + 17, py + 17], fill=(12, 34, 68))

    return img


def generate_mfrc522():
    mb = MeshBuilder()
    tex = build_mfrc522_texture()
    mb.register_textured_material("MFRC522_PCB_Top", tex, metallic=0.08, roughness=0.35)
    tex.save(os.path.join(PREVIEW_DIR, "mfrc522_tex.png"))

    # PCB base (60 x 1.6 x 40 mm)
    mb.add_box("PCB_Blue", 0.0, 0.8, 0.0, 60.0, 1.6, 40.0, skip_top=True)
    mb.add_top_textured_plane("MFRC522_PCB_Top", 0.0, 1.6, 0.0, 60.0, 40.0)

    # 4 gold mounting hole rings
    for mx, mz in [(-26.0, -16.0), (26.0, -16.0), (-26.0, 16.0), (26.0, 16.0)]:
        mb.add_ring_y("Metal_Gold", mx, mz, 1.58, 1.68, 1.55, 2.55, segs=20)

    # 8-pin 2.54mm header along left edge (X = -27.5mm, Z = -8.89..+8.89)
    mb.add_box("Plastic_Black", -27.5, 1.6 + 1.25, 0.0, 2.54, 2.5, 20.32)
    for i in range(8):
        pz = -8.89 + i * 2.54
        mb.add_box("Metal_Silver", -27.5, 1.6 + 2.45, pz, 0.64, 4.9, 0.64)  # top = 6.50 mm

    # MFRC522 QFN-32 IC package (center-left)
    mb.add_box("Plastic_Black", -7.5, 1.6 + 0.55, 0.0, 6.2, 1.1, 6.2)
    mb.add_cylinder_y("Plastic_White", -9.6, -2.1, 2.68, 2.74, 0.45, segs=12)
    for k in range(8):
        off = -2.45 + k * 0.70
        mb.add_box("Metal_Silver", -7.5 + off, 1.6 + 0.18, -3.25, 0.32, 0.36, 0.45)
        mb.add_box("Metal_Silver", -7.5 + off, 1.6 + 0.18,  3.25, 0.32, 0.36, 0.45)
        mb.add_box("Metal_Silver", -7.5 - 3.25, 1.6 + 0.18, off, 0.45, 0.36, 0.32)
        mb.add_box("Metal_Silver", -7.5 + 3.25, 1.6 + 0.18, off, 0.45, 0.36, 0.32)

    # 27.12MHz silver metal crystal oscillator
    mb.add_box("Metal_Silver", -7.5, 1.6 + 1.2, -9.2, 8.2, 2.4, 3.6)
    mb.add_cylinder_y("Metal_Silver", -11.6, -9.2, 1.6, 4.0, 1.8, segs=16)
    mb.add_cylinder_y("Metal_Silver",  -3.4, -9.2, 1.6, 4.0, 1.8, segs=16)

    # SMD matching network resistors/capacitors
    for i in range(6):
        rz = -7.5 + i * 3.0
        mb.add_box("Ceramic_Tan", -0.5, 1.6 + 0.35, rz, 1.6, 0.7, 0.85)
        mb.add_box("Metal_Silver", -1.45, 1.6 + 0.36, rz, 0.35, 0.72, 0.88)
        mb.add_box("Metal_Silver",  0.45, 1.6 + 0.36, rz, 0.35, 0.72, 0.88)

    # 2 ferrite chip inductors
    for lz in (-3.2, 3.2):
        mb.add_box("Plastic_DarkGray", -14.8, 1.6 + 0.75, lz, 2.6, 1.5, 2.0)
        mb.add_box("Metal_Silver", -16.1, 1.6 + 0.75, lz, 0.3, 1.5, 2.0)
        mb.add_box("Metal_Silver", -13.5, 1.6 + 0.75, lz, 0.3, 1.5, 2.0)

    # Red power indicator LED (dynamic emissive slot)
    mb.add_box("LED_Power", -19.0, 1.6 + 0.45, -10.5, 1.6, 0.9, 1.0)
    mb.add_box("Metal_Silver", -20.0, 1.6 + 0.40, -10.5, 0.4, 0.8, 1.0)
    mb.add_box("Metal_Silver", -18.0, 1.6 + 0.40, -10.5, 0.4, 0.8, 1.0)

    dst = os.path.join(OUT_DIR, "mfrc522.glb")
    return mb.export_glb(dst, "MFRC522_RFID_Reader")


# =====================================================================
# 2. ISO/IEC 14443A RFID Smart Card (85.6 x 0.85 x 54.0 mm)
# =====================================================================
def build_rfid_card_texture():
    W, H = 1024, 646
    img = Image.new("RGB", (W, H), (247, 249, 252))
    d = ImageDraw.Draw(img)

    # Subtle modern diagonal accent header bar
    d.rectangle([0, 0, W, 118], fill=(16, 78, 152))
    d.rectangle([0, 118, W, 130], fill=(38, 166, 154))

    f_hdr = load_font(42, bold=True)
    f_sub = load_font(26, bold=True)
    f_sm = load_font(22, bold=False)

    d.text((48, 34), "SMART DOOR ACCESS", fill=(255, 255, 255), font=f_hdr)

    # Subtle chip outline graphic on left
    d.rounded_rectangle([68, 220, 210, 336], radius=16, fill=(232, 198, 102), outline=(182, 144, 52), width=4)
    d.line([(68, 260), (210, 260)], fill=(170, 132, 44), width=3)
    d.line([(68, 296), (210, 296)], fill=(170, 132, 44), width=3)
    d.line([(122, 220), (122, 336)], fill=(170, 132, 44), width=3)
    d.line([(156, 220), (156, 336)], fill=(170, 132, 44), width=3)

    # Contactless RFID wave symbol on right
    cx, cy = 820, 310
    d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=(16, 78, 152))
    for r in [44, 76, 108, 140]:
        d.arc([cx - r, cy - r, cx + r, cy + r], start=-42, end=42, fill=(16, 78, 152), width=11)

    d.text((68, 420), "RFID 13.56 MHz  •  ISO/IEC 14443A", fill=(36, 54, 78), font=f_sub)
    d.text((68, 470), "UID : 01  02  03  04", fill=(95, 112, 134), font=f_sm)
    d.text((68, 565), "VOLTAIC SMART LOCK KEY", fill=(120, 135, 155), font=f_sm)

    return img


def generate_rfid_card():
    mb = MeshBuilder()
    tex = build_rfid_card_texture()
    mb.register_textured_material("RFID_Card_Front", tex, metallic=0.02, roughness=0.22)
    tex.save(os.path.join(PREVIEW_DIR, "rfidCard_tex.png"))

    mb.add_rounded_rect_prism(
        mat_side="Plastic_White",
        mat_top="RFID_Card_Front",
        cx=0.0, cz=0.0,
        y0=0.0, y1=0.85,
        sx=85.6, sz=54.0,
        radius=3.18,
        segs_per_corner=8,
        uv_top=True,
    )
    dst = os.path.join(OUT_DIR, "rfidCard.glb")
    return mb.export_glb(dst, "RFID_Smart_Card")


# =====================================================================
# 3. 4x4 Membrane Matrix Keypad (69.0 x 3.2 x 91.0 mm)
# =====================================================================
KEYS_4X4 = [
    [("1", "blue"), ("2", "blue"), ("3", "blue"), ("A", "red")],
    [("4", "blue"), ("5", "blue"), ("6", "blue"), ("B", "red")],
    [("7", "blue"), ("8", "blue"), ("9", "blue"), ("C", "red")],
    [("*", "red"),  ("0", "blue"), ("#", "red"),  ("D", "red")],
]


def build_keypad_texture():
    W, H = 828, 924  # 69mm x 77mm -> 12 px/mm
    img = Image.new("RGB", (W, H), (48, 52, 58))
    d = ImageDraw.Draw(img)

    # Outer silver-white perimeter border line
    d.rounded_rectangle([26, 26, W - 26, H - 26], radius=34, outline=(195, 202, 210), width=6)
    d.rounded_rectangle([42, 42, W - 42, H - 42], radius=24, fill=(38, 41, 47))

    f_key = load_font(86, bold=True)

    # 4x4 key layout matching exact physical 3D key positions:
    # pitch X = 15.0 mm (180 px), pitch Z = 16.5 mm (198 px)
    # centers in mm relative to keypad pad center: x in [-22.5, -7.5, +7.5, +22.5], z in [-24.75, -8.25, +8.25, +24.75]
    key_w_px = int(12.2 * 12)
    key_h_px = int(13.2 * 12)

    for r in range(4):
        for c in range(4):
            label, kind = KEYS_4X4[r][c]
            kx_mm = -22.5 + c * 15.0
            kz_mm = -24.75 + r * 16.5
            px = int((kx_mm + 34.5) * 12)
            py = int((kz_mm + 38.5) * 12)
            x0, y0 = px - key_w_px // 2, py - key_h_px // 2
            x1, y1 = px + key_w_px // 2, py + key_h_px // 2

            fill_col = (56, 130, 214) if kind == "blue" else (216, 66, 62)
            edge_col = (140, 190, 245) if kind == "blue" else (246, 145, 140)
            d.rounded_rectangle([x0, y0, x1, y1], radius=16, fill=fill_col, outline=edge_col, width=4)

            bbox = d.textbbox((0, 0), label, font=f_key)
            tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
            d.text((px - tw / 2 - bbox[0], py - th / 2 - bbox[1]), label, fill=(255, 255, 255), font=f_key)

    return img


def generate_keypad4x4():
    mb = MeshBuilder()
    tex = build_keypad_texture()
    mb.register_textured_material("Keypad_Face", tex, metallic=0.04, roughness=0.38)
    tex.save(os.path.join(PREVIEW_DIR, "keypad4x4_tex.png"))

    # Pad center offset so full length (77mm pad + 14mm ribbon/connector = 91mm) centers nicely on Z
    pad_cz = -7.0  # pad Z spans [-45.5, +31.5], ribbon [+31.5, +41.5], header [+41.5, +45.5]

    # Rounded membrane keypad body (69 x 1.2 x 77 mm)
    mb.add_rounded_rect_prism(
        mat_side="Plastic_DarkGray",
        mat_top="Keypad_Face",
        cx=0.0, cz=pad_cz,
        y0=0.0, y1=1.2,
        sx=69.0, sz=77.0,
        radius=3.5,
        segs_per_corner=8,
        uv_top=True,
    )

    # 16 subtly raised tactile membrane domes with exact matching UVs cropped from Keypad_Face
    for r in range(4):
        for c in range(4):
            kx = -22.5 + c * 15.0
            kz_local = -24.75 + r * 16.5
            kz = pad_cz + kz_local
            kw, kh = 12.2, 13.2
            # Side skirt of dome
            mb.add_box("Plastic_DarkGray", kx, 1.2 + 0.225, kz, kw, 0.45, kh, skip_top=True)
            # Top face of dome mapped to exact UV region on Keypad_Face
            u0 = (kx - kw * 0.5 + 34.5) / 69.0
            u1 = (kx + kw * 0.5 + 34.5) / 69.0
            v0 = (kz_local - kh * 0.5 + 38.5) / 77.0
            v1 = (kz_local + kh * 0.5 + 38.5) / 77.0
            mb.add_top_textured_plane("Keypad_Face", kx, 1.66, kz, kw, kh, u0=u0, v0=v0, u1=u1, v1=v1)

    # Bottom 8-track flat flexible ribbon cable (Z: 31.5 -> 41.5 mm)
    mb.add_box("Ribbon_Clear", 0.0, 0.30, 36.5, 22.0, 0.40, 10.0)
    for i in range(8):
        px = -8.89 + i * 2.54  # R1, R2, R3, R4, C1, C2, C3, C4
        mb.add_box("Metal_Silver", px, 0.53, 36.5, 1.0, 0.08, 10.0)

    # 8-pin 2.54mm female DuPont connector housing at bottom edge (Z: 41.5 -> 45.5 mm, height 3.2 mm)
    mb.add_box("Plastic_Black", 0.0, 1.6, 43.5, 20.8, 3.2, 4.0)
    for i in range(8):
        px = -8.89 + i * 2.54
        mb.add_box("Metal_Silver", px, 1.6, 45.4, 0.9, 0.9, 0.35)

    dst = os.path.join(OUT_DIR, "keypad4x4.glb")
    return mb.export_glb(dst, "Keypad_4x4_Membrane")


# =====================================================================
# 4. 16x2 I2C LCD Module + PCF8574 Backpack (80.0 x 19.0 x 36.0 mm)
# =====================================================================
# Classic 5x7 dot-matrix glyphs for crisp authentic HD44780 LCD preview
FONT_5X7 = {
    " ": [0, 0, 0, 0, 0, 0, 0],
    "A": [0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
    "C": [0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E],
    "D": [0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E],
    "E": [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F],
    "K": [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
    "L": [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F],
    "M": [0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11],
    "O": [0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
    "R": [0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11],
    "S": [0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E],
    "T": [0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
    "Y": [0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04],
}


def build_lcd_screen_texture(line1="  SMART DOOR    ", line2="  LOCK SYSTEM   "):
    W, H = 1024, 256
    img = Image.new("RGB", (W, H), (138, 184, 52))  # Classic HD44780 yellow-green backlight
    d = ImageDraw.Draw(img)

    # Subtle inner glass shadow border
    d.rectangle([0, 0, W - 1, H - 1], outline=(88, 124, 30), width=8)

    margin_x, margin_y = 34, 24
    cell_w = (W - 2 * margin_x) / 16.0
    cell_h = (H - 2 * margin_y) / 2.0

    for row, text in enumerate([line1.ljust(16)[:16], line2.ljust(16)[:16]]):
        for col, ch in enumerate(text):
            cx0 = margin_x + col * cell_w + 5
            cy0 = margin_y + row * cell_h + 7
            cw = cell_w - 10
            ch_px = cell_h - 14
            # Faint unlit LCD character cell background
            d.rectangle([cx0, cy0, cx0 + cw, cy0 + ch_px], fill=(124, 168, 44))

            glyph = FONT_5X7.get(ch.upper(), FONT_5X7[" "])
            pw = cw / 5.0
            ph = ch_px / 8.0
            for gy in range(7):
                bits = glyph[gy]
                for gx in range(5):
                    px0 = cx0 + gx * pw + 1.2
                    py0 = cy0 + gy * ph + 1.2
                    px1 = cx0 + (gx + 1) * pw - 1.2
                    py1 = cy0 + (gy + 1) * ph - 1.2
                    if bits & (1 << (4 - gx)):
                        d.rectangle([px0, py0, px1, py1], fill=(22, 42, 16))
                    else:
                        d.rectangle([px0, py0, px1, py1], fill=(116, 158, 40))

    return img


def build_lcd_pcb_texture():
    W, H = 960, 432  # 80mm x 36mm -> 12 px/mm
    img = Image.new("RGB", (W, H), (22, 114, 58))
    d = ImageDraw.Draw(img)
    d.rectangle([8, 8, W - 8, H - 8], outline=(195, 232, 205), width=2)

    f_sm = load_font(16, bold=True)
    f_xs = load_font(13, bold=True)
    d.text((665, 22), "1602A  I2C LCD", fill=(235, 248, 238), font=f_sm)

    # Top 16-pin solder pads (16 x 2.54mm along -Z edge)
    for i in range(16):
        x_mm = -28.0 + i * 2.54
        px = int((x_mm + 40.0) * 12)
        py = int(2.6 * 12)
        d.ellipse([px - 10, py - 10, px + 10, py + 10], fill=(222, 182, 68))
        d.ellipse([px - 5, py - 5, px + 5, py + 5], fill=(30, 34, 38))
    d.text((118, 24), "1", fill=(235, 248, 238), font=f_xs)
    d.text((618, 24), "16", fill=(235, 248, 238), font=f_xs)

    # Left I2C pin silkscreen callout
    for i, lbl in enumerate(["GND", "VCC", "SDA", "SCL"]):
        z_mm = -3.81 + i * 2.54
        py = int((z_mm + 18.0) * 12)
        d.text((14, py - 8), lbl, fill=(240, 252, 242), font=f_sm)

    return img


def generate_lcd1602_i2c():
    mb = MeshBuilder()
    screen_tex = build_lcd_screen_texture()
    pcb_tex = build_lcd_pcb_texture()
    # Dedicated LCD_Screen material with gentle backlight glow & [0,1] UV plane!
    mb.register_textured_material("LCD_Screen", screen_tex, metallic=0.04, roughness=0.22, emissive=[0.08, 0.14, 0.03])
    mb.register_textured_material("LCD_PCB_Top", pcb_tex, metallic=0.08, roughness=0.36)
    screen_tex.save(os.path.join(PREVIEW_DIR, "lcd1602_screen_tex.png"))
    pcb_tex.save(os.path.join(PREVIEW_DIR, "lcd1602_pcb_tex.png"))

    # --- Rear PCF8574 I2C Backpack (Y: 0.0 -> 9.0 mm) ---
    # 4 corner standoffs so LCD rests level at Y = 0.0
    for sx, sz in [(-37.0, -15.0), (37.0, -15.0), (-37.0, 15.0), (37.0, 15.0)]:
        mb.add_cylinder_y("Metal_Gold", sx, sz, 0.0, 9.0, 1.8, segs=16)

    # Black I2C backpack PCB underneath main board
    mb.add_box("PCB_Black", -9.0, 5.2, -5.5, 42.0, 1.6, 19.0)
    # Blue contrast trimmer potentiometer (under backpack, touching Y=0.2)
    mb.add_box("Plastic_Blue", -15.0, 2.3, -5.5, 9.5, 4.2, 9.5)
    mb.add_cylinder_y("Metal_Silver", -15.0, -5.5, 0.0, 0.3, 2.4, segs=16)
    # PCF8574 SOIC-16 chip
    mb.add_box("Plastic_Black", -2.0, 3.8, -5.5, 10.2, 1.4, 5.4)
    # 2-pin backlight jumper cap on right of backpack
    mb.add_box("Plastic_Black", 9.0, 3.6, -5.5, 2.6, 2.4, 5.2)

    # 4-pin right-angle I2C header protruding at left (-X) edge (GND, VCC, SDA, SCL)
    # Kept within X=-40.0..+40.0 footprint (pins end right at X=-39.8mm for clean wiring!)
    mb.add_box("Plastic_Black", -32.2, 5.2, 0.0, 2.6, 2.6, 10.2)
    for i in range(4):
        pz = -3.81 + i * 2.54  # GND, VCC, SDA, SCL
        mb.add_box("Metal_Silver", -36.0, 5.2, pz, 7.6, 0.64, 0.64)

    # --- Main 1602A Green PCB (80.0 x 1.6 x 36.0 mm, Y: 9.0 -> 10.6 mm) ---
    mb.add_box("PCB_Green", 0.0, 9.8, 0.0, 80.0, 1.6, 36.0, skip_top=True)
    mb.add_top_textured_plane("LCD_PCB_Top", 0.0, 10.6, 0.0, 80.0, 36.0)
    for sx, sz in [(-37.0, -15.0), (37.0, -15.0), (-37.0, 15.0), (37.0, 15.0)]:
        mb.add_ring_y("Metal_Gold", sx, sz, 10.58, 10.70, 1.5, 2.5, segs=18)

    # Top 16-pin solder header pins connecting backpack to LCD PCB
    for i in range(16):
        px = -28.0 + i * 2.54
        mb.add_cylinder_y("Metal_Silver", px, -15.4, 5.2, 11.4, 0.36, segs=8)

    # --- Black Metal LCD Bezel with recessed screen cavity (71.2 x 8.4 x 24.2 mm, Y: 10.6 -> 19.0 mm) ---
    # 4 frame walls forming a true 3D bezel around the 64.5 x 16.0 mm active screen
    by_mid = 10.6 + 4.2  # 14.8, top = 19.0 mm
    # Top wall (-Z) & Bottom wall (+Z)
    mb.add_box("Metal_Black", 0.0, by_mid, -10.05, 71.2, 8.4, 4.1)
    mb.add_box("Metal_Black", 0.0, by_mid,  10.05, 71.2, 8.4, 4.1)
    # Left wall (-X) & Right wall (+X)
    mb.add_box("Metal_Black", -33.925, by_mid, 0.0, 3.35, 8.4, 16.0)
    mb.add_box("Metal_Black",  33.925, by_mid, 0.0, 3.35, 8.4, 16.0)
    # Recessed inner LCD floor behind active glass
    mb.add_box("Plastic_DarkGray", 0.0, 14.2, 0.0, 64.5, 7.2, 16.0, skip_top=True)
    # Side white LED backlight diffuser block
    mb.add_box("Plastic_White", 36.4, 13.6, 0.0, 1.8, 5.6, 15.0)

    # --- Active 16x2 LCD Screen Surface (Y = 17.85 mm, exact [0, 1] UV!) ---
    mb.add_top_textured_plane("LCD_Screen", 0.0, 17.85, 0.0, 64.5, 16.0)

    dst = os.path.join(OUT_DIR, "lcd1602_i2c.glb")
    return mb.export_glb(dst, "LCD_1602_I2C")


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
    assert not gltf.get("extensionsRequired"), f"Unexpected extensionsRequired in {glb_path}"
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
        ("mfrc522.glb", generate_mfrc522),
        ("rfidCard.glb", generate_rfid_card),
        ("keypad4x4.glb", generate_keypad4x4),
        ("lcd1602_i2c.glb", generate_lcd1602_i2c),
    ]

    total_kb = 0.0
    for fname, fn in builders:
        sz, verts, mats, imgs, _ = fn()
        v_dims, v_mats = verify_glb(os.path.join(OUT_DIR, fname))
        total_kb += sz / 1024.0
        print(f"[GENERATED] {fname:18s} | {sz/1024:6.1f} KB | verts={verts:4d} | mats={mats:2d} | imgs={imgs} | dims={v_dims}")
        print(f"            materials={v_mats}")
    print(f"\nPhase 2 complete: 4 GLB assets generated ({total_kb:.1f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    main()

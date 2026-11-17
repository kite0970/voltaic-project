import os
import json
import struct
import math
import urllib.parse
from collections import defaultdict

BASE_DIR = "/Users/kimsuyeon/Downloads/3d/electronics_components"

MAT_PALETTE = {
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
        "pbrMetallicRoughness": {"baseColorFactor": [0.82, 0.42, 0.18, 1.0], "metallicFactor": 0.85, "roughnessFactor": 0.28},
        "doubleSided": True,
    },
    "Metal_Aluminum": {
        "name": "Metal_Aluminum",
        "pbrMetallicRoughness": {"baseColorFactor": [0.76, 0.78, 0.80, 1.0], "metallicFactor": 0.80, "roughnessFactor": 0.35},
        "doubleSided": True,
    },
    "Plastic_Black": {
        "name": "Plastic_Black",
        "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.13, 0.15, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.45},
        "doubleSided": True,
    },
    "Plastic_DarkGray": {
        "name": "Plastic_DarkGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.24, 0.26, 0.29, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.42},
        "doubleSided": True,
    },
    "Plastic_LightGray": {
        "name": "Plastic_LightGray",
        "pbrMetallicRoughness": {"baseColorFactor": [0.84, 0.85, 0.83, 1.0], "metallicFactor": 0.03, "roughnessFactor": 0.40},
        "doubleSided": True,
    },
    "Plastic_White": {
        "name": "Plastic_White",
        "pbrMetallicRoughness": {"baseColorFactor": [0.94, 0.94, 0.92, 1.0], "metallicFactor": 0.02, "roughnessFactor": 0.38},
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
    "Plastic_Green": {
        "name": "Plastic_Green",
        "pbrMetallicRoughness": {"baseColorFactor": [0.14, 0.62, 0.32, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "Plastic_Yellow": {
        "name": "Plastic_Yellow",
        "pbrMetallicRoughness": {"baseColorFactor": [0.94, 0.76, 0.12, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.38},
        "doubleSided": True,
    },
    "CDS_Track_Orange": {
        "name": "CDS_Track_Orange",
        "pbrMetallicRoughness": {"baseColorFactor": [0.78, 0.28, 0.10, 1.0], "metallicFactor": 0.15, "roughnessFactor": 0.30},
        "doubleSided": True,
    },
    "Ceramic_Cream": {
        "name": "Ceramic_Cream",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.88, 0.78, 1.0], "metallicFactor": 0.02, "roughnessFactor": 0.35},
        "doubleSided": True,
    },
    "Glass_Clear": {
        "name": "Glass_Clear",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.96, 1.0, 0.32], "metallicFactor": 0.05, "roughnessFactor": 0.08},
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
    "Filament_Glow": {
        "name": "Filament_Glow",
        "pbrMetallicRoughness": {"baseColorFactor": [1.0, 0.82, 0.30, 1.0], "metallicFactor": 0.80, "roughnessFactor": 0.20},
        "emissiveFactor": [0.45, 0.30, 0.05],
        "doubleSided": True,
    },
    "Lens_Green": {
        "name": "Lens_Green",
        "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.85, 0.32, 0.82], "metallicFactor": 0.05, "roughnessFactor": 0.15},
        "emissiveFactor": [0.05, 0.28, 0.08],
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
    "Lens_Red": {
        "name": "Lens_Red",
        "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.10, 0.10, 0.82], "metallicFactor": 0.05, "roughnessFactor": 0.15},
        "emissiveFactor": [0.30, 0.03, 0.03],
        "alphaMode": "BLEND",
        "doubleSided": True,
    },
    "LCD_Screen": {
        "name": "LCD_Screen",
        "pbrMetallicRoughness": {"baseColorFactor": [0.58, 0.68, 0.52, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.22},
        "doubleSided": True,
    },
}


class MeshBuilder:
    def __init__(self):
        self.verts = []
        self.norms = []
        self.groups = defaultdict(list)

    def add_vert(self, p, n):
        idx = len(self.verts)
        self.verts.append([float(p[0]), float(p[1]), float(p[2])])
        length = math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2])
        if length > 1e-8:
            self.norms.append([n[0] / length, n[1] / length, n[2] / length])
        else:
            self.norms.append([0.0, 1.0, 0.0])
        return idx

    def add_quad(self, mat, p0, p1, p2, p3, n):
        i0 = self.add_vert(p0, n)
        i1 = self.add_vert(p1, n)
        i2 = self.add_vert(p2, n)
        i3 = self.add_vert(p3, n)
        self.groups[mat].append((i0, i1, i2))
        self.groups[mat].append((i0, i2, i3))

    def add_box(self, mat, cx, cy, cz, sx, sy, sz):
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        x0, x1 = cx - hx, cx + hx
        y0, y1 = cy - hy, cy + hy
        z0, z1 = cz - hz, cz + hz
        # +Z, -Z, +X, -X, +Y, -Y
        self.add_quad(mat, (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1))
        self.add_quad(mat, (x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (0, 0, -1))
        self.add_quad(mat, (x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (1, 0, 0))
        self.add_quad(mat, (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), (-1, 0, 0))
        self.add_quad(mat, (x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), (0, 1, 0))
        self.add_quad(mat, (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (0, -1, 0))

    def add_cylinder_y(self, mat, cx, y0, y1, r_bot, r_top=None, segs=24, cap_bot=True, cap_top=True):
        if r_top is None:
            r_top = r_bot
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            p00 = (cx[0] + r_bot * c0, y0, cx[1] + r_bot * s0)
            p10 = (cx[0] + r_bot * c1, y0, cx[1] + r_bot * s1)
            p11 = (cx[0] + r_top * c1, y1, cx[1] + r_top * s1)
            p01 = (cx[0] + r_top * c0, y1, cx[1] + r_top * s0)
            i00 = self.add_vert(p00, (c0, 0.0, s0))
            i10 = self.add_vert(p10, (c1, 0.0, s1))
            i11 = self.add_vert(p11, (c1, 0.0, s1))
            i01 = self.add_vert(p01, (c0, 0.0, s0))
            self.groups[mat].append((i00, i01, i11))
            self.groups[mat].append((i00, i11, i10))
        if cap_top and r_top > 1e-5:
            ic = self.add_vert((cx[0], y1, cx[1]), (0, 1, 0))
            for i in range(segs):
                a0 = 2.0 * math.pi * i / segs
                a1 = 2.0 * math.pi * (i + 1) / segs
                i0 = self.add_vert((cx[0] + r_top * math.cos(a0), y1, cx[1] + r_top * math.sin(a0)), (0, 1, 0))
                i1 = self.add_vert((cx[0] + r_top * math.cos(a1), y1, cx[1] + r_top * math.sin(a1)), (0, 1, 0))
                self.groups[mat].append((ic, i1, i0))
        if cap_bot and r_bot > 1e-5:
            ic = self.add_vert((cx[0], y0, cx[1]), (0, -1, 0))
            for i in range(segs):
                a0 = 2.0 * math.pi * i / segs
                a1 = 2.0 * math.pi * (i + 1) / segs
                i0 = self.add_vert((cx[0] + r_bot * math.cos(a0), y0, cx[1] + r_bot * math.sin(a0)), (0, -1, 0))
                i1 = self.add_vert((cx[0] + r_bot * math.cos(a1), y0, cx[1] + r_bot * math.sin(a1)), (0, -1, 0))
                self.groups[mat].append((ic, i0, i1))

    def add_cylinder_z(self, mat, cx, cy, z0, z1, r, segs=24, cap_front=True, cap_back=True):
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            p00 = (cx + r * c0, cy + r * s0, z0)
            p10 = (cx + r * c1, cy + r * s1, z0)
            p11 = (cx + r * c1, cy + r * s1, z1)
            p01 = (cx + r * c0, cy + r * s0, z1)
            i00 = self.add_vert(p00, (c0, s0, 0))
            i10 = self.add_vert(p10, (c1, s1, 0))
            i11 = self.add_vert(p11, (c1, s1, 0))
            i01 = self.add_vert(p01, (c0, s0, 0))
            self.groups[mat].append((i00, i10, i11))
            self.groups[mat].append((i00, i11, i01))
        if cap_front:
            ic = self.add_vert((cx, cy, z1), (0, 0, 1))
            for i in range(segs):
                a0 = 2.0 * math.pi * i / segs
                a1 = 2.0 * math.pi * (i + 1) / segs
                i0 = self.add_vert((cx + r * math.cos(a0), cy + r * math.sin(a0), z1), (0, 0, 1))
                i1 = self.add_vert((cx + r * math.cos(a1), cy + r * math.sin(a1), z1), (0, 0, 1))
                self.groups[mat].append((ic, i0, i1))
        if cap_back:
            ic = self.add_vert((cx, cy, z0), (0, 0, -1))
            for i in range(segs):
                a0 = 2.0 * math.pi * i / segs
                a1 = 2.0 * math.pi * (i + 1) / segs
                i0 = self.add_vert((cx + r * math.cos(a0), cy + r * math.sin(a0), z0), (0, 0, -1))
                i1 = self.add_vert((cx + r * math.cos(a1), cy + r * math.sin(a1), z0), (0, 0, -1))
                self.groups[mat].append((ic, i1, i0))

    def add_sphere(self, mat, cx, cy, cz, rx, ry, rz, rings=12, segs=24, hemi_top=False):
        r_start = rings // 2 if hemi_top else 0
        for r in range(r_start, rings):
            p0 = -0.5 * math.pi + math.pi * r / rings
            p1 = -0.5 * math.pi + math.pi * (r + 1) / rings
            cp0, sp0 = math.cos(p0), math.sin(p0)
            cp1, sp1 = math.cos(p1), math.sin(p1)
            for s in range(segs):
                t0 = 2.0 * math.pi * s / segs
                t1 = 2.0 * math.pi * (s + 1) / segs
                ct0, st0 = math.cos(t0), math.sin(t0)
                ct1, st1 = math.cos(t1), math.sin(t1)
                n00 = (cp0 * ct0, sp0, cp0 * st0)
                n10 = (cp0 * ct1, sp0, cp0 * st1)
                n11 = (cp1 * ct1, sp1, cp1 * st1)
                n01 = (cp1 * ct0, sp1, cp1 * st0)
                v00 = (cx + rx * n00[0], cy + ry * n00[1], cz + rz * n00[2])
                v10 = (cx + rx * n10[0], cy + ry * n10[1], cz + rz * n10[2])
                v11 = (cx + rx * n11[0], cy + ry * n11[1], cz + rz * n11[2])
                v01 = (cx + rx * n01[0], cy + ry * n01[1], cz + rz * n01[2])
                i00 = self.add_vert(v00, n00)
                i10 = self.add_vert(v10, n10)
                i11 = self.add_vert(v11, n11)
                i01 = self.add_vert(v01, n01)
                self.groups[mat].append((i00, i01, i11))
                self.groups[mat].append((i00, i11, i10))

    def save_gltf(self, out_dir, name):
        os.makedirs(out_dir, exist_ok=True)
        # Recenter X=0, Z=0, min_Y=0
        mn = [min(v[j] for v in self.verts) for j in range(3)]
        mx = [max(v[j] for v in self.verts) for j in range(3)]
        sx = (mn[0] + mx[0]) * 0.5
        sy = mn[1]
        sz = (mn[2] + mx[2]) * 0.5
        for v in self.verts:
            v[0] -= sx
            v[1] -= sy
            v[2] -= sz
        new_min = [min(v[j] for v in self.verts) for j in range(3)]
        new_max = [max(v[j] for v in self.verts) for j in range(3)]

        out_bin = bytearray()
        pos_bytes = bytearray()
        for v in self.verts:
            pos_bytes.extend(struct.pack("<fff", v[0], v[1], v[2]))
        out_bin.extend(pos_bytes)

        norm_bytes = bytearray()
        for n in self.norms:
            norm_bytes.extend(struct.pack("<fff", n[0], n[1], n[2]))
        bv_norm_off = len(out_bin)
        out_bin.extend(norm_bytes)

        vcount = len(self.verts)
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
        materials = []
        primitives = []

        for mat_name, tris in sorted(self.groups.items()):
            mat_idx = len(materials)
            materials.append(MAT_PALETTE[mat_name])
            while len(out_bin) % 4 != 0:
                out_bin.append(0)
            ibytes = bytearray()
            for i0, i1, i2 in tris:
                ibytes.extend(struct.pack("<HHH", i0, i1, i2))
            bv_i = len(buffer_views)
            buffer_views.append(
                {"buffer": 0, "byteLength": len(ibytes), "byteOffset": len(out_bin), "target": 34963}
            )
            out_bin.extend(ibytes)
            acc_i = len(accessors)
            accessors.append(
                {"bufferView": bv_i, "componentType": 5123, "count": len(tris) * 3, "type": "SCALAR"}
            )
            primitives.append({"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": acc_i, "material": mat_idx})

        while len(out_bin) % 4 != 0:
            out_bin.append(0)

        bin_filename = f"{name}.bin"
        gltf_obj = {
            "asset": {"generator": "VOLTAIC glTF 2.0 Pipeline", "version": "2.0"},
            "scene": 0,
            "scenes": [{"name": "Scene", "nodes": [0]}],
            "nodes": [{"mesh": 0, "name": name}],
            "meshes": [{"name": name, "primitives": primitives}],
            "materials": materials,
            "accessors": accessors,
            "bufferViews": buffer_views,
            "buffers": [{"byteLength": len(out_bin), "uri": urllib.parse.quote(bin_filename)}],
        }
        with open(os.path.join(out_dir, f"{name}.gltf"), "w", encoding="utf-8") as f:
            json.dump(gltf_obj, f, indent=2)
        with open(os.path.join(out_dir, bin_filename), "wb") as f:
            f.write(out_bin)

        dims = [round(new_max[j] - new_min[j], 2) for j in range(3)]
        tris_cnt = sum(len(t) for t in self.groups.values())
        print(f"[GENERATED] {name:36s} | tris={tris_cnt:4d} | mats={[m['name'] for m in materials]} | dims={dims}")


# 1. CDS Photoresistor (GL5528 5mm)
def build_cds():
    mb = MeshBuilder()
    # 2 wire leads (pitch 3.4mm, height 12mm)
    mb.add_cylinder_y("Metal_Silver", (-1.7, 0.0), 0.0, 12.0, 0.25, segs=16)
    mb.add_cylinder_y("Metal_Silver", (1.7, 0.0), 0.0, 12.0, 0.25, segs=16)
    # Ceramic disc head (oval 5.2 x 4.4 x 1.8mm at top)
    mb.add_cylinder_y("Ceramic_Cream", (0.0, 0.0), 11.8, 13.6, 2.55, segs=28)
    # Side metal electrodes
    mb.add_box("Metal_Silver", -1.8, 13.65, 0.0, 0.9, 0.15, 3.2)
    mb.add_box("Metal_Silver", 1.8, 13.65, 0.0, 0.9, 0.15, 3.2)
    # Serpentine CdS track bars on top surface
    for idx, z_pos in enumerate([-1.3, -0.65, 0.0, 0.65, 1.3]):
        mb.add_box("CDS_Track_Orange", 0.0, 13.68, z_pos, 2.8, 0.14, 0.32)
        conn_x = 1.25 if idx % 2 == 0 else -1.25
        if idx < 4:
            mb.add_box("CDS_Track_Orange", conn_x, 13.68, z_pos + 0.325, 0.35, 0.14, 0.35)
    # Clear epoxy dome coating on top
    mb.add_cylinder_y("Glass_Clear", (0.0, 0.0), 13.6, 13.95, 2.55, 2.35, segs=28)
    mb.save_gltf(os.path.join(BASE_DIR, "CDS"), "GL5528 CDS")


# 2. Piezo Buzzer (12mm Active Buzzer 5V)
def build_buzzer():
    mb = MeshBuilder()
    # 2 pins (+ long, - short, pitch 7.6mm)
    mb.add_cylinder_y("Metal_Silver", (-3.8, 0.0), 0.0, 6.0, 0.35, segs=16)
    mb.add_cylinder_y("Metal_Silver", (3.8, 0.0), 1.0, 6.0, 0.35, segs=16)
    # Outer black cylindrical shell (Ø12mm, H=9.5mm)
    mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), 5.0, 14.5, 6.0, segs=32)
    # Inner sound hole rim & acoustic cavity
    mb.add_cylinder_y("Plastic_DarkGray", (0.0, 0.0), 14.5, 14.65, 1.6, segs=20)
    mb.add_cylinder_y("Metal_Brass", (0.0, 0.0), 14.3, 14.52, 1.2, segs=20)
    # '+' polarity embossed mark on top
    mb.add_box("Plastic_White", -3.4, 14.55, 0.0, 1.6, 0.15, 0.4)
    mb.add_box("Plastic_White", -3.4, 14.55, 0.0, 0.4, 0.15, 1.6)
    mb.save_gltf(os.path.join(BASE_DIR, "BUZZER"), "Piezo Buzzer 12mm")


# 3. Miniature Lamp E10 + Socket Base (3V 0.3A)
def build_lamp():
    mb = MeshBuilder()
    # Black circular E10 socket base (Ø20mm, H=6mm) + 2 mounting tabs
    mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), 0.0, 6.0, 9.5, segs=28)
    mb.add_box("Plastic_Black", 0.0, 2.0, 0.0, 26.0, 4.0, 7.0)
    # 2 screw terminals on socket wings
    for sx in [-10.5, 10.5]:
        mb.add_cylinder_y("Metal_Silver", (sx, 0.0), 4.0, 6.8, 1.8, segs=16)
        mb.add_box("Metal_Brass", sx, 4.2, 0.0, 4.2, 0.6, 4.8)
    # Brass E10 threaded sleeve & bulb base
    mb.add_cylinder_y("Metal_Brass", (0.0, 0.0), 6.0, 13.5, 5.0, segs=24)
    mb.add_cylinder_y("Metal_Silver", (0.0, 0.0), 5.5, 6.2, 3.0, segs=20)
    # Internal glowing filament posts & coil
    mb.add_cylinder_y("Metal_Silver", (-1.2, 0.0), 13.5, 18.5, 0.22, segs=10)
    mb.add_cylinder_y("Metal_Silver", (1.2, 0.0), 13.5, 18.5, 0.22, segs=10)
    mb.add_box("Filament_Glow", 0.0, 18.5, 0.0, 2.6, 0.35, 0.35)
    # Clear glass globe (Ø11mm sphere)
    mb.add_sphere("Glass_Clear", 0.0, 18.0, 0.0, 5.6, 6.2, 5.6, rings=14, segs=24)
    mb.save_gltf(os.path.join(BASE_DIR, "LAMP"), "Miniature Lamp E10")


# 4-6. AA Battery Holders (1xAA 1.5V, 2xAA 3V, 4xAA 6V)
def build_battery_holder(cells, label):
    mb = MeshBuilder()
    cell_r = 7.0
    cell_len = 50.0
    wall = 2.0
    pitch = 15.2
    total_w = cells * pitch + wall * 2
    total_d = cell_len + 6.0
    base_h = 16.0

    # Black plastic holder tray (bottom + 4 walls + dividers)
    mb.add_box("Plastic_Black", 0.0, 1.2, 0.0, total_w, 2.4, total_d)
    mb.add_box("Plastic_Black", 0.0, base_h * 0.5, -total_d * 0.5 + 1.2, total_w, base_h, 2.4)
    mb.add_box("Plastic_Black", 0.0, base_h * 0.5, total_d * 0.5 - 1.2, total_w, base_h, 2.4)
    mb.add_box("Plastic_Black", -total_w * 0.5 + 1.2, base_h * 0.5, 0.0, 2.4, base_h, total_d)
    mb.add_box("Plastic_Black", total_w * 0.5 - 1.2, base_h * 0.5, 0.0, 2.4, base_h, total_d)

    start_x = -((cells - 1) * pitch) * 0.5
    for c in range(cells):
        cx = start_x + c * pitch
        # AA cell cylinder (Black body + Copper top section + Silver nub)
        mb.add_cylinder_z("Plastic_DarkGray", cx, 9.0, -21.0, 12.0, cell_r * 0.95, segs=20)
        mb.add_cylinder_z("Metal_Copper", cx, 9.0, 12.0, 22.5, cell_r * 0.95, segs=20)
        mb.add_cylinder_z("Metal_Silver", cx, 9.0, 22.5, 24.2, 2.2, segs=16)
        mb.add_cylinder_z("Metal_Silver", cx, 9.0, -25.0, -21.0, 3.2, segs=12)
        if c < cells - 1:
            mb.add_box("Plastic_Black", cx + pitch * 0.5, 6.0, 0.0, 1.2, 10.0, total_d - 4.0)

    # Red (+) and Black (-) terminal pins protruding at front
    mb.add_box("Plastic_Red", -4.5, 6.0, total_d * 0.5 + 1.5, 2.5, 2.5, 3.0)
    mb.add_box("Metal_Silver", -4.5, 6.0, total_d * 0.5 + 4.5, 1.2, 1.2, 4.0)
    mb.add_box("Plastic_Black", 4.5, 6.0, total_d * 0.5 + 1.5, 2.5, 2.5, 3.0)
    mb.add_box("Metal_Silver", 4.5, 6.0, total_d * 0.5 + 4.5, 1.2, 1.2, 4.0)
    mb.save_gltf(os.path.join(BASE_DIR, "BATTERY"), label)


# 7. SMPS 24V 5A Power Supply
def build_smps_24v():
    mb = MeshBuilder()
    # Aluminum perforated chassis (98 x 38 x 129 mm scaled compactly or true scale 98x38x129)
    W, H, D = 78.0, 32.0, 110.0
    mb.add_box("Metal_Aluminum", 0.0, H * 0.5, -6.0, W, H, D - 12.0)
    # Top ventilation grill slots (dark inset strips)
    for gz in [-36.0, -20.0, -4.0, 12.0, 28.0]:
        mb.add_box("Plastic_DarkGray", -15.0, H + 0.1, gz, 32.0, 0.3, 6.0)
        mb.add_box("Plastic_DarkGray", 20.0, H + 0.1, gz, 24.0, 0.3, 6.0)
    # Front 5-pin black screw terminal barrier strip
    mb.add_box("Plastic_Black", -6.0, 8.0, D * 0.5 - 6.0, 52.0, 14.0, 12.0)
    for i in range(5):
        tx = -26.0 + i * 10.0
        mb.add_cylinder_y("Metal_Silver", (tx, D * 0.5 - 6.0), 14.0, 16.5, 3.2, segs=16)
        mb.add_box("Plastic_Black", tx - 5.0, 11.0, D * 0.5 - 6.0, 1.2, 18.0, 12.2)
    mb.add_box("Plastic_Black", 24.0, 11.0, D * 0.5 - 6.0, 1.2, 18.0, 12.2)
    # Green LED power indicator + V-adj trimmer pot
    mb.add_cylinder_y("Lens_Green", (26.0, D * 0.5 - 6.0), 10.0, 13.5, 2.0, segs=16)
    mb.add_cylinder_y("Plastic_Yellow", (32.0, D * 0.5 - 6.0), 10.0, 13.0, 2.5, segs=16)
    mb.save_gltf(os.path.join(BASE_DIR, "BATTERY"), "SMPS 24V 5A")


# 8. ON Delay Timer Relay 12V (8-pin industrial timer)
def build_timer_relay():
    mb = MeshBuilder()
    # Bottom 8 blade/round pins
    for px in [-6.0, -2.0, 2.0, 6.0]:
        for pz in [-6.0, 6.0]:
            mb.add_cylinder_y("Metal_Silver", (px, pz), 0.0, 7.0, 0.9, segs=12)
    # Black octogonal/square base socket collar
    mb.add_box("Plastic_Black", 0.0, 9.5, 0.0, 21.5, 5.0, 27.5)
    # Light gray timer relay body (21 x 40 x 27 mm)
    mb.add_box("Plastic_LightGray", 0.0, 31.0, 0.0, 21.0, 38.0, 27.0)
    # Top dial scale plate + blue/black pointer knob
    mb.add_cylinder_y("Plastic_White", (0.0, 1.5), 50.0, 50.6, 8.2, segs=24)
    mb.add_cylinder_y("Plastic_Blue", (0.0, 1.5), 50.6, 55.5, 5.5, 4.8, segs=24)
    mb.add_box("Plastic_White", 0.0, 55.6, 3.0, 1.4, 0.4, 5.0)
    # Power (Green) & UP (Red) LED indicators on top corner
    mb.add_cylinder_y("Lens_Green", (-6.5, -9.5), 50.0, 51.5, 1.5, segs=14)
    mb.add_cylinder_y("Lens_Red", (6.5, -9.5), 50.0, 51.5, 1.5, segs=14)
    mb.save_gltf(os.path.join(BASE_DIR, "TIMER RELAY"), "Timer Relay 12V")


# 9. Pilot Lamp Ø22mm (LED Indicator)
def build_pilot_lamp():
    mb = MeshBuilder()
    # Bottom 2 screw terminals (X1, X2)
    for tx in [-5.5, 5.5]:
        mb.add_cylinder_y("Metal_Silver", (tx, 0.0), 0.0, 6.0, 2.0, segs=16)
        mb.add_box("Metal_Brass", tx, 6.0, 0.0, 4.5, 2.0, 5.0)
    # Cylindrical threaded body (Ø22mm, H=28mm) + fixing nut + black bezel ring
    mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), 6.0, 34.0, 10.8, segs=28)
    mb.add_cylinder_y("Plastic_DarkGray", (0.0, 0.0), 26.0, 30.0, 14.2, segs=8)
    mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), 34.0, 37.5, 14.5, 13.8, segs=32)
    # Glowing green/translucent pilot dome lens
    mb.add_cylinder_y("Lens_Green", (0.0, 0.0), 37.5, 42.5, 12.2, 11.2, segs=32)
    mb.add_sphere("Lens_Green", 0.0, 42.5, 0.0, 11.2, 4.0, 11.2, rings=10, segs=28, hemi_top=True)
    mb.save_gltf(os.path.join(BASE_DIR, "PILOT LAMP"), "Pilot Lamp 22mm")


# 10. Siren Alarm (Strobe + Buzzer DC 12~24V)
def build_alarm():
    mb = MeshBuilder()
    # 2 terminal pins at bottom
    mb.add_cylinder_y("Metal_Silver", (-8.0, 0.0), 0.0, 5.0, 1.2, segs=14)
    mb.add_cylinder_y("Metal_Silver", (8.0, 0.0), 0.0, 5.0, 1.2, segs=14)
    # Black siren base & acoustic louver rings (Ø50mm)
    mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), 5.0, 9.0, 26.0, segs=32)
    for h in [9.0, 13.5, 18.0]:
        mb.add_cylinder_y("Plastic_DarkGray", (0.0, 0.0), h, h + 3.0, 22.5, segs=28)
        mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), h + 3.0, h + 4.5, 20.5, segs=28)
    # Internal metallic reflector cone
    mb.add_cylinder_y("Metal_Silver", (0.0, 0.0), 22.5, 42.0, 12.0, 6.0, segs=24)
    # Red strobe beacon dome (Ø44mm)
    mb.add_cylinder_y("Lens_Red", (0.0, 0.0), 22.5, 44.0, 22.0, 19.5, segs=32)
    mb.add_sphere("Lens_Red", 0.0, 44.0, 0.0, 19.5, 10.0, 19.5, rings=12, segs=32, hemi_top=True)
    mb.save_gltf(os.path.join(BASE_DIR, "ALARM"), "Siren Alarm 12V")


# 11. Limit Switch (Roller Lever Type 1a1b)
def build_limit_switch():
    mb = MeshBuilder()
    # 3 bottom blade/screw terminals (COM, NO, NC)
    for tx in [-7.5, 0.0, 7.5]:
        mb.add_box("Metal_Silver", tx, 3.5, 0.0, 1.2, 7.0, 4.8)
        mb.add_cylinder_z("Metal_Brass", tx, 4.0, -0.8, 0.8, 1.4, segs=12)
    # Switch body (28 x 36 x 16 mm) — blue industrial body + black cap
    mb.add_box("Plastic_Blue", 0.0, 24.0, 0.0, 28.0, 34.0, 16.0)
    mb.add_box("Plastic_Black", 0.0, 9.5, 0.0, 28.4, 5.0, 16.4)
    # Metal turret head at top
    mb.add_box("Metal_Silver", 0.0, 46.5, 0.0, 24.0, 11.0, 15.0)
    mb.add_cylinder_z("Metal_Silver", -6.0, 47.0, -9.0, 9.0, 3.8, segs=18)
    # Slanted roller lever arm + black nylon roller at tip
    for s in range(8):
        t = s / 7.0
        mb.add_box("Metal_Silver", -6.0 + t * 18.0, 47.0 + t * 16.0, 8.2, 4.2, 4.2, 1.8)
    mb.add_cylinder_z("Plastic_Black", 12.5, 64.0, 3.5, 7.5, 7.0, segs=24)
    mb.add_cylinder_z("Metal_Silver", 12.5, 64.0, 3.0, 8.5, 2.5, segs=16)
    mb.save_gltf(os.path.join(BASE_DIR, "LIMIT SWITCH"), "Limit Switch Roller")


# 12. DC Miniature Circuit Breaker (1P MCB)
def build_breaker():
    mb = MeshBuilder()
    # 1P DIN rail modular profile (18mm wide x 72mm tall x 60mm deep)
    mb.add_box("Plastic_LightGray", 0.0, 36.0, -5.0, 18.0, 72.0, 44.0)
    mb.add_box("Plastic_White", 0.0, 36.0, 14.0, 17.8, 45.0, 16.0)
    # Top & Bottom screw terminal access holes + metal clamp screws
    mb.add_cylinder_y("Metal_Silver", (0.0, -8.0), 62.0, 71.5, 3.8, segs=18)
    mb.add_cylinder_y("Metal_Silver", (0.0, -8.0), 0.5, 10.0, 3.8, segs=18)
    mb.add_cylinder_z("Plastic_DarkGray", 0.0, 62.0, -27.1, 6.2, 4.2, segs=18)
    mb.add_cylinder_z("Plastic_DarkGray", 0.0, 10.0, -27.1, 6.2, 4.2, segs=18)
    # Blue breaker toggle handle on front face
    mb.add_box("Plastic_DarkGray", 0.0, 36.0, 22.2, 10.0, 16.0, 1.5)
    mb.add_box("Plastic_Blue", 0.0, 39.5, 26.5, 11.0, 6.5, 9.0)
    mb.add_cylinder_y("Plastic_Blue", (0.0, 29.5), 36.0, 43.0, 3.2, segs=16)
    # Green/Red status window
    mb.add_box("Plastic_Green", 0.0, 24.0, 22.1, 6.0, 3.0, 0.5)
    mb.save_gltf(os.path.join(BASE_DIR, "BREAKER"), "DC Circuit Breaker 1P")


# 13. Magnetic Contactor (MC DC 24V, 8 terminals: A1, A2, 1, 2, 13, 14, 21, 22)
def build_contactor():
    mb = MeshBuilder()
    # Industrial contactor body (45 x 74 x 72 mm)
    mb.add_box("Plastic_Black", 0.0, 37.0, -8.0, 45.0, 74.0, 48.0)
    mb.add_box("Plastic_DarkGray", 0.0, 37.0, 20.0, 43.0, 52.0, 18.0)
    # Top 4 terminals + Bottom 4 terminals with barrier fins and brass screws
    for ty in [66.0, 8.0]:
        for i, tx in enumerate([-16.5, -5.5, 5.5, 16.5]):
            mb.add_cylinder_z("Metal_Silver", tx, ty, 12.0, 16.8, 3.6, segs=16)
            mb.add_box("Metal_Brass", tx, ty, 14.0, 7.5, 5.0, 3.0)
            if i < 3:
                mb.add_box("Plastic_Black", tx + 5.5, ty, 14.5, 1.5, 14.0, 10.0)
    # Coil A1 / A2 top-rear terminals
    for tx in [-14.0, 14.0]:
        mb.add_cylinder_y("Metal_Silver", (tx, -18.0), 74.0, 77.5, 3.2, segs=16)
    # Front manual test/actuation plunger window (Blue frame + Red indicator)
    mb.add_box("Plastic_Blue", 0.0, 37.0, 29.5, 18.0, 22.0, 3.0)
    mb.add_box("Plastic_Red", 0.0, 37.0, 31.2, 8.0, 8.0, 2.0)
    mb.save_gltf(os.path.join(BASE_DIR, "CONTACTOR"), "Magnetic Contactor MC")


# 14. Thermal Overload Relay (THR, 1-2 main + 95-96 NC)
def build_thermal_relay():
    mb = MeshBuilder()
    # Main black housing (45 x 52 x 58 mm)
    mb.add_box("Plastic_Black", 0.0, 26.0, 0.0, 45.0, 52.0, 52.0)
    # Top 3 copper stab pins (that plug into contactor bottom)
    for tx in [-14.0, 0.0, 14.0]:
        mb.add_box("Metal_Copper", tx, 58.0, -8.0, 4.0, 12.0, 2.0)
    # Bottom load & auxiliary (95-96, 97-98) screw terminals
    for tx in [-15.0, -5.0, 5.0, 15.0]:
        mb.add_cylinder_z("Metal_Silver", tx, 8.0, 24.0, 27.5, 3.2, segs=16)
        mb.add_box("Metal_Brass", tx, 8.0, 25.0, 6.5, 5.0, 2.5)
    # Front current setting dial (White circular dial) + Blue RESET button + Red STOP/TEST button
    mb.add_cylinder_z("Plastic_White", -10.0, 34.0, 26.0, 29.0, 5.5, segs=20)
    mb.add_cylinder_z("Plastic_Blue", 6.0, 36.0, 26.0, 31.5, 3.2, segs=18)
    mb.add_box("Plastic_Red", 14.0, 36.0, 28.0, 5.0, 6.0, 4.5)
    mb.add_box("Plastic_Yellow", -10.0, 22.0, 26.3, 8.0, 4.0, 1.0)
    mb.save_gltf(os.path.join(BASE_DIR, "THERMAL RELAY"), "Thermal Overload Relay THR")


# 15. Ø22 Rotary Selector Switch (2-position industrial selector)
def build_rotary_selector():
    mb = MeshBuilder()
    # Bottom 3 contact block screw terminals (COM, 1, 2)
    for tx in [-8.0, 0.0, 8.0]:
        mb.add_cylinder_y("Metal_Silver", (tx, 0.0), 0.0, 5.0, 2.0, segs=14)
    # Contact block base (30 x 26 x 22 mm) + green/red contact plungers
    mb.add_box("Plastic_Black", 0.0, 17.0, 0.0, 30.0, 24.0, 22.0)
    # Ø22 threaded collar + silver bezel + rotary selector knob handle
    mb.add_cylinder_y("Plastic_DarkGray", (0.0, 0.0), 29.0, 42.0, 11.0, segs=28)
    mb.add_cylinder_y("Metal_Silver", (0.0, 0.0), 42.0, 46.5, 14.5, 13.8, segs=32)
    mb.add_cylinder_y("Plastic_Black", (0.0, 0.0), 46.5, 52.0, 11.5, segs=28)
    # Ergonomic selector blade handle + white position indicator bar
    mb.add_box("Plastic_Black", 0.0, 53.5, 0.0, 6.5, 10.0, 26.0)
    mb.add_box("Plastic_White", 0.0, 58.6, 7.0, 2.2, 0.5, 10.0)
    mb.save_gltf(os.path.join(BASE_DIR, "Switch"), "Rotary Selector Switch 22mm")


# 16 & 17. Ammeter (DC A) & Voltmeter (DC V)
def build_meter(name, body_color):
    mb = MeshBuilder()
    # Handheld/benchtop digital multimeter style casing (48 x 18 x 72 mm)
    mb.add_box(body_color, 0.0, 9.0, 0.0, 48.0, 18.0, 72.0)
    mb.add_box("Plastic_DarkGray", 0.0, 10.5, 0.0, 42.0, 16.0, 66.0)
    # Top LCD screen window
    mb.add_box("Plastic_Black", 0.0, 18.5, -14.0, 36.0, 1.2, 22.0)
    mb.add_box("LCD_Screen", 0.0, 19.0, -14.0, 32.0, 0.8, 18.0)
    # Center rotary range dial
    mb.add_cylinder_y("Plastic_Black", (0.0, 6.0), 18.0, 22.0, 10.5, segs=24)
    mb.add_box("Plastic_White", 0.0, 22.3, 6.0, 3.0, 1.5, 18.0)
    # Red (+) and Black (-) banana jack terminals at bottom front
    mb.add_cylinder_y("Plastic_Red", (11.0, 25.0), 18.0, 21.5, 4.2, segs=18)
    mb.add_cylinder_y("Metal_Silver", (11.0, 25.0), 21.5, 23.0, 2.2, segs=16)
    mb.add_cylinder_y("Plastic_Black", (-11.0, 25.0), 18.0, 21.5, 4.2, segs=18)
    mb.add_cylinder_y("Metal_Silver", (-11.0, 25.0), 21.5, 23.0, 2.2, segs=16)
    mb.save_gltf(os.path.join(BASE_DIR, "METER"), name)


def main():
    build_cds()
    build_buzzer()
    build_lamp()
    build_battery_holder(1, "Battery Holder 1xAA 1.5V")
    build_battery_holder(2, "Battery Holder 2xAA 3V")
    build_battery_holder(4, "Battery Holder 4xAA 6V")
    build_battery_holder(8, "Battery Holder 8xAA 12V")
    build_smps_24v()
    build_timer_relay()
    build_pilot_lamp()
    build_alarm()
    build_limit_switch()
    build_breaker()
    build_contactor()
    build_thermal_relay()
    build_rotary_selector()
    build_meter("Ammeter DC A", "Plastic_Yellow")
    build_meter("Voltmeter DC V", "Plastic_Red")


if __name__ == "__main__":
    main()

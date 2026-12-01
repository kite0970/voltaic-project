"""
Wave 1 Tier-1 Upgrade: 18 Basic Electronics, Power & Meter GLB Models
into voltaic-project/public/models/:
  1. resistor.glb         (10.8 x 2.4 x 7.2 mm)   [Dynamic 4/5-band cylindrical UV preserved!]
  2. capacitor.glb        (4.0 x 4.0 x 8.5 mm)
  3. diode.glb            (6.58 x 2.37 x 9.91 mm)
  4. led.glb              (5.37 x 5.63 x 24.29 mm)
  5. cds.glb              (5.1 x 13.95 x 5.1 mm)
  6. buzzer.glb           (12.0 x 14.65 x 12.0 mm)
  7. lamp.glb             (26.0 x 24.2 x 19.0 mm)
  8. fuse.glb             (20.0 x 5.1 x 5.1 mm)
  9. fuse_holder.glb      (21.6 x 5.8 x 11.75 mm)
 10. battery_1_5v.glb     (19.2 x 16.0 x 62.5 mm)
 11. battery_3v.glb       (34.4 x 16.0 x 62.5 mm)
 12. battery_6v.glb       (64.8 x 16.0 x 62.5 mm)
 13. battery_12v.glb      (125.6 x 16.0 x 62.5 mm)
 14. battery_9v.glb       (26.02 x 17.13 x 47.87 mm)
 15. battery.glb          (identical copy of battery_9v.glb)
 16. battery_24v.glb      (78.0 x 32.25 x 110.1 mm)
 17. ammeter.glb          (48.0 x 23.05 x 72.0 mm)
 18. voltmeter.glb        (48.0 x 23.05 x 72.0 mm)
"""

import math
import os
import shutil
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tier1_pbr_core import Tier1Builder, load_font

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"


# ---------------------------------------------------------------------------
# 1. Resistor (10.8 x 2.4 x 7.2 mm) — exact cylindrical TEXCOORD_0 U in [0,1]
# ---------------------------------------------------------------------------
def build_resistor():
    b = Tier1Builder("resistor")
    # Body centered at x=0, y=1.20, z=-2.40, X in [-2.96, +2.96] (5.92 mm long)
    # Waist profile (dog-bone ceramic body) so it looks unmistakably like a real 1/4W carbon resistor!
    cy, cz = 1.20, -2.40
    # Split profile into segments matching Band_Brown, Band_Red, Band_Gold, Resistor_Tan
    # While ensuring EVERY vertex on the ceramic body has u = (x - (-2.96)) / 5.92 in [0, 1]
    def r_at_x(x):
        ax = abs(x)
        if ax >= 2.95:
            return 0.35
        if ax >= 2.65:
            t = (ax - 2.65) / 0.30
            return 1.18 * math.cos(t * math.pi * 0.44) + 0.25
        if ax >= 1.75:
            return 1.18
        # Smooth waist dip in center
        t = ax / 1.75
        return 0.98 + 0.20 * (t * t)

    xs = [
        -2.96, -2.90, -2.75, -2.50,
        -2.30, -1.60,
        -1.35, -1.10, -0.40,
        -0.15,  0.10,  0.80,
         1.15,  1.50,  2.20,
         2.50,  2.75,  2.90,  2.96,
    ]
    segs = 28
    for j in range(len(xs) - 1):
        x0, x1 = xs[j], xs[j + 1]
        xc = 0.5 * (x0 + x1)
        if -2.30 <= xc <= -1.60:
            mat = "Band_Brown"
        elif -1.10 <= xc <= -0.40 or 0.10 <= xc <= 0.80:
            mat = "Band_Red"
        elif 1.50 <= xc <= 2.20:
            mat = "Band_Gold"
        else:
            mat = "Resistor_Tan"

        r0, r1 = r_at_x(x0), r_at_x(x1)
        u0 = max(0.0, min(1.0, (x0 + 2.96) / 5.92))
        u1 = max(0.0, min(1.0, (x1 + 2.96) / 5.92))
        dr = r1 - r0
        dx = x1 - x0
        l = math.sqrt(dx * dx + dr * dr)
        nx_c = -dr / l
        nr_c = dx / l

        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            v0 = i / segs
            v1 = (i + 1) / segs
            p00 = (x0, cy + r0 * c0, cz + r0 * s0)
            p01 = (x0, cy + r0 * c1, cz + r0 * s1)
            p11 = (x1, cy + r1 * c1, cz + r1 * s1)
            p10 = (x1, cy + r1 * c0, cz + r1 * s0)
            n00 = (nx_c, nr_c * c0, nr_c * s0)
            n01 = (nx_c, nr_c * c1, nr_c * s1)
            n11 = (nx_c, nr_c * c1, nr_c * s1)
            n10 = (nx_c, nr_c * c0, nr_c * s0)
            b.add_tri(mat, p00, p01, p11, n00, n01, n11, (u0, v0), (u0, v1), (u1, v1))
            b.add_tri(mat, p00, p11, p10, n00, n11, n10, (u0, v0), (u1, v1), (u1, v0))

    # Chamfered metal end collars & smooth bent axial leads extending to x=+-5.4 and z=+3.6
    for sgn in (-1, 1):
        pts = [
            (sgn * 2.90, cy, cz),
            (sgn * 4.55, cy, cz),
            (sgn * 5.05, cy - 0.15, cz + 0.45),
            (sgn * 5.10, 0.55, cz + 1.55),
            (sgn * 5.10, 0.35, 3.30),
        ]
        b.add_tube_path("Metal_Silver", pts, r=0.30, segs=12, cap_ends=True)
        # Keep exact bounding Y=0..2.4, X=-5.4..5.4, Z=-3.6..3.6
        b.add_cylinder("Metal_Silver", sgn * 5.10, 0.30, 3.30, 0.30, 0.24, 0.60, axis="z", segs=10)

    # Ensure exact U in [0,1] on Metal_Silver too (required by models3d.test.ts!)
    b.uvs = [(max(0.0, min(1.0, u)), max(0.0, min(1.0, v))) for u, v in b.uvs]
    return b.export_glb(os.path.join(OUT_DIR, "resistor.glb"), target_size=(10.8, 2.4, 7.2))


# ---------------------------------------------------------------------------
# 2. Electrolytic Capacitor (4.0 x 4.0 x 8.5 mm, lying along Z)
# ---------------------------------------------------------------------------
def build_capacitor():
    b = Tier1Builder("capacitor")

    # Crisp wraparound sleeve artwork (1024x512 POT)
    img = Image.new("RGB", (1024, 512), (16, 36, 88))
    dr = ImageDraw.Draw(img)
    # Subtle metallic sheen bands
    dr.rectangle([0, 0, 1024, 42], fill=(24, 52, 118))
    dr.rectangle([0, 470, 1024, 512], fill=(10, 24, 62))
    f_big = load_font(76, True)
    f_sm = load_font(52, True)
    for xoff in (80, 560):
        dr.text((xoff, 115), "100uF", fill=(235, 240, 248), font=f_big)
        dr.text((xoff, 215), "16V  105°C", fill=(195, 210, 232), font=f_sm)
        dr.text((xoff, 305), "VOLTAIC  LOW-ESR", fill=(160, 185, 220), font=load_font(34, False))
    b.set_textured_material("Cap_Navy", img.transpose(Image.Transpose.FLIP_LEFT_RIGHT), default_rough=0.28, default_metal=0.08, normal_strength=1.2)

    # Polarity stripe artwork
    s_img = Image.new("RGB", (256, 512), (218, 224, 232))
    sd = ImageDraw.Draw(s_img)
    for yy in range(48, 464, 96):
        sd.rectangle([48, yy, 208, yy + 32], fill=(24, 34, 60))
    b.set_textured_material("Cap_Stripe", s_img, default_rough=0.30, default_metal=0.22, normal_strength=1.5, pbr_size=(256, 256))

    # Main cylinder along Z from z=-1.0 to z=+4.25 (r=2.0, center y=2.0)
    # Rolled aluminum top rim & K-scored pressure relief vent
    cy = 2.0
    # Split sleeve into Cap_Navy (most circumference) & Cap_Stripe (side band)
    segs = 32
    z0, z1 = -0.95, 4.05
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + 1) / segs
        c0, s0 = math.cos(a0), math.sin(a0)
        c1, s1 = math.cos(a1), math.sin(a1)
        mat = "Cap_Stripe" if (i in (0, 1, 2, 31)) else "Cap_Navy"
        u0, u1 = i / segs, (i + 1) / segs
        r = 2.0
        p00 = (r * c0, cy + r * s0, z0)
        p01 = (r * c1, cy + r * s1, z0)
        p11 = (r * c1, cy + r * s1, z1)
        p10 = (r * c0, cy + r * s0, z1)
        n0, n1 = (c0, s0, 0), (c1, s1, 0)
        b.add_tri(mat, p00, p01, p11, n0, n1, n1, (u0, 0.0), (u1, 0.0), (u1, 1.0))
        b.add_tri(mat, p00, p11, p10, n0, n1, n0, (u0, 0.0), (u1, 1.0), (u0, 1.0))

    # Rolled top crimp bevel & exposed brushed aluminum vent disc at +Z
    b.add_lathe("Cap_Navy", 0, cy, 4.05, [(0.0, 2.0), (0.14, 1.88), (0.20, 1.65)], axis="z", segs=32)
    b.add_cylinder("Metal_Silver", 0, cy, 4.18, 1.66, 1.66, 0.14, axis="z", segs=32, bevel1=0.04)
    # Recessed K-vent cross score bars on aluminum top
    b.add_box("Metal_Silver", 0, cy, 4.24, 2.5, 0.14, 0.04)
    b.add_box("Metal_Silver", 0, cy, 4.24, 0.14, 2.5, 0.04)
    # Bottom crimp & rubber bung
    b.add_lathe("Cap_Navy", 0, cy, -0.95, [(0.0, 2.0), (-0.15, 1.82), (-0.20, 0.0)], axis="z", segs=24)
    # Leads pointing -Z at x=-0.75 (+, longer) and x=+0.75 (-, shorter)
    b.add_cylinder("Metal_Silver", -0.75, cy, -2.70, 0.24, 0.24, 3.10, axis="z", segs=12, bevel0=0.08)
    b.add_cylinder("Metal_Silver",  0.75, cy, -2.50, 0.24, 0.24, 2.70, axis="z", segs=12, bevel0=0.08)
    return b.export_glb(os.path.join(OUT_DIR, "capacitor.glb"), target_size=(4.0, 4.0, 8.5))


# ---------------------------------------------------------------------------
# 3. Rectifier Diode 1N4007 (6.58 x 2.37 x 9.91 mm)
# ---------------------------------------------------------------------------
def build_diode():
    b = Tier1Builder("diode")

    # Laser-marked DO-41 black epoxy body texture
    img = Image.new("RGB", (512, 512), (24, 26, 30))
    dr = ImageDraw.Draw(img)
    dr.text((90, 210), "1N4007", fill=(185, 190, 198), font=load_font(78, True))
    dr.text((155, 305), "MIC 1A", fill=(135, 140, 148), font=load_font(44, False))
    b.set_textured_material("Plastic_Black", img, default_rough=0.44, default_metal=0.05, normal_strength=1.5)

    cy, cz = 1.185, -3.77
    r = 1.185
    # DO-41 body along X from -2.55 to +2.55, cathode band near +X (+1.25 to +2.05)
    b.add_lathe("Plastic_Black", 0, cy, cz, [
        (-2.55, 0.0), (-2.55, r * 0.85), (-2.38, r), (1.25, r),
    ], axis="x", segs=28, uv_mode="cyl")
    b.add_lathe("Diode_Stripe", 0, cy, cz, [
        (1.25, r + 0.02), (2.05, r + 0.02),
    ], axis="x", segs=28, uv_mode="cyl")
    b.add_lathe("Plastic_Black", 0, cy, cz, [
        (2.05, r), (2.38, r), (2.55, r * 0.85), (2.55, 0.0),
    ], axis="x", segs=28, uv_mode="cyl")

    # Bent axial leads to +Z (pins at [-2.3, 0.2, 4.9] and [2.3, 0.2, 4.9])
    for sgn in (-1, 1):
        pts = [
            (sgn * 2.50, cy, cz),
            (sgn * 2.95, cy, cz),
            (sgn * 3.00, cy - 0.15, cz + 0.65),
            (sgn * 2.65, 0.55, 0.50),
            (sgn * 2.35, 0.32, 4.80),
        ]
        b.add_tube_path("Metal_Silver", pts, r=0.29, segs=12, cap_ends=True)
    return b.export_glb(os.path.join(OUT_DIR, "diode.glb"), target_size=(6.58, 2.37, 9.91))


# ---------------------------------------------------------------------------
# 4. 5mm LED (5.37 x 5.63 x 24.29 mm, dome at +Z, leads at -Z)
# ---------------------------------------------------------------------------
def build_led():
    b = Tier1Builder("led")
    cy = 2.815
    # Optical 5mm dome lens along +Z (z from +3.55 to +12.145)
    prof = [(3.55, 0.0), (3.55, 2.80), (4.55, 2.80), (4.65, 2.52), (9.45, 2.48)]
    # Smooth hemisphere dome cap
    for k in range(1, 11):
        ang = (math.pi * 0.5) * (k / 10.0)
        z = 9.45 + 2.695 * math.sin(ang)
        r = 2.48 * math.cos(ang)
        prof.append((z, max(0.0, r)))
    b.add_lathe("LED_Lens_Red", 0.0, cy, 0.0, prof, axis="z", segs=32)

    # Internal metallic cathode cup (anvil) + anode post + LED die visible inside translucent dome!
    # Cathode anvil (-X side or +X side: A is -1.27, K is +1.27)
    b.add_beveled_box("Metal_Silver", 0.72, cy, 6.40, 0.85, 0.45, 4.20, bevel=0.08)
    b.add_beveled_box("Metal_Silver", 0.25, cy, 8.20, 1.55, 0.48, 1.30, bevel=0.08)  # reflector cup
    b.add_beveled_box("Metal_Silver", -0.95, cy, 6.50, 0.55, 0.42, 4.00, bevel=0.08)  # anode post
    # External leads extending to -Z: Anode (A, -1.27) longer to -12.145, Cathode (K, +1.27) shorter
    b.add_beveled_box("Metal_Silver", -1.27, cy, -4.10, 0.52, 0.52, 16.09, bevel=0.06)
    b.add_beveled_box("Metal_Silver",  1.27, cy, -3.20, 0.52, 0.52, 14.30, bevel=0.06)
    # Internal lead-frame taper connecting legs to cup/post
    b.add_tube_path("Metal_Silver", [(-1.27, cy, 3.6), (-0.95, cy, 4.8)], r=0.28, segs=8)
    b.add_tube_path("Metal_Silver", [(1.27, cy, 3.6), (0.72, cy, 4.8)], r=0.28, segs=8)
    return b.export_glb(os.path.join(OUT_DIR, "led.glb"), target_size=(5.37, 5.63, 24.29))


# ---------------------------------------------------------------------------
# 5. GL5528 CdS Photoresistor (5.1 x 13.95 x 5.1 mm)
# ---------------------------------------------------------------------------
def build_cds():
    b = Tier1Builder("cds")
    # High-res serpentine photoresistor face artwork (512x512)
    img = Image.new("RGB", (512, 512), (236, 224, 198))
    h_img = Image.new("L", (512, 512), 110)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    # Outer ceramic ring & dark CdS serpentine electrode track
    dr.ellipse([18, 18, 494, 494], fill=(225, 212, 184), outline=(185, 168, 138), width=8)
    # Metallic comb electrodes (left & right) + orange-brown CdS meander
    dr.ellipse([48, 48, 464, 464], fill=(208, 72, 24))
    dh.ellipse([48, 48, 464, 464], fill=150)
    for row in range(7):
        y = 92 + row * 54
        if row % 2 == 0:
            dr.rectangle([72, y, 412, y + 20], fill=(215, 218, 224))
            dh.rectangle([72, y, 412, y + 20], fill=215)
        else:
            dr.rectangle([100, y, 440, y + 20], fill=(215, 218, 224))
            dh.rectangle([100, y, 440, y + 20], fill=215)
    b.set_textured_material("CDS_Track_Orange", img, height_img=h_img, default_rough=0.24, default_metal=0.18, normal_strength=2.4, pbr_size=(256, 256))

    # Ceramic body disc (y = 11.45 .. 13.35)
    b.add_cylinder("Ceramic_Cream", 0, 12.40, 0, 2.55, 2.55, 1.90, axis="y", segs=32, bevel0=0.22, bevel1=0.18)
    # Textured top CdS disc at y=13.36
    segs = 32
    r_tr = 2.22
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + 1) / segs
        c0, s0 = math.cos(a0), math.sin(a0)
        c1, s1 = math.cos(a1), math.sin(a1)
        b.add_tri(
            "CDS_Track_Orange",
            (0, 13.36, 0), (r_tr * c1, 13.36, r_tr * s1), (r_tr * c0, 13.36, r_tr * s0),
            (0, 1, 0), (0, 1, 0), (0, 1, 0),
            (0.5, 0.5), (0.5 + 0.5 * c1, 0.5 + 0.5 * s1), (0.5 + 0.5 * c0, 0.5 + 0.5 * s0),
        )
    # Clear glossy domed epoxy cap on top (y=13.35..13.95)
    prof = [(13.35, 2.40), (13.60, 2.34), (13.82, 1.75), (13.93, 0.85), (13.95, 0.0)]
    b.add_lathe("Glass_Clear", 0, 0, 0, prof, axis="y", segs=32)
    # Two tinned leads at x = -1.7, +1.7 (y = 0 .. 11.6)
    for x in (-1.7, 1.7):
        b.add_cylinder("Metal_Silver", x, 5.80, 0, 0.27, 0.27, 11.60, axis="y", segs=12, bevel0=0.08)
    return b.export_glb(os.path.join(OUT_DIR, "cds.glb"), target_size=(5.1, 13.95, 5.1))


# ---------------------------------------------------------------------------
# 6. 12mm Active Piezo Buzzer (12.0 x 14.65 x 12.0 mm)
# ---------------------------------------------------------------------------
def build_buzzer():
    b = Tier1Builder("buzzer")
    # Crisp top silkscreen decal on Plastic_White ring (+ symbol, 5V ACTIVE)
    img = Image.new("RGB", (512, 512), (24, 26, 30))
    h_img = Image.new("L", (512, 512), 120)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.ellipse([20, 20, 492, 492], outline=(235, 238, 242), width=10)
    dh.ellipse([20, 20, 492, 492], outline=185, width=10)
    # + polarity marker on left (-X)
    dr.ellipse([68, 216, 148, 296], outline=(240, 242, 245), width=7)
    dr.rectangle([101, 232, 115, 280], fill=(245, 245, 245))
    dr.rectangle([84, 249, 132, 263], fill=(245, 245, 245))
    dh.rectangle([101, 232, 115, 280], fill=210)
    dh.rectangle([84, 249, 132, 263], fill=210)
    dr.text((178, 86), "PIEZO", fill=(235, 238, 242), font=load_font(46, True))
    dr.text((185, 376), "5V DC", fill=(225, 228, 232), font=load_font(44, True))
    b.set_textured_material("Plastic_White", img, height_img=h_img, default_rough=0.38, default_metal=0.04, normal_strength=1.8, pbr_size=(256, 256))
    b.set_material_style("Metal_Brass", "lathed_metal")

    # Cylindrical chamfered ABS body (y = 5.15 .. 14.65, r = 6.0)
    b.add_cylinder("Plastic_Black", 0, 9.85, 0, 6.0, 6.0, 9.40, axis="y", segs=36, bevel0=0.45, bevel1=0.65)
    # Acoustic top collar ring (hollow around soundhole r_in=1.85, r_out=5.35)
    b.add_ring("Plastic_Black", 0, 14.42, 0, 1.85, 5.35, 0.46, axis="y", segs=36)
    # Recessed brass piezo vibrating diaphragm visible inside soundhole!
    b.add_cylinder("Metal_Brass", 0, 13.70, 0, 2.15, 2.15, 0.25, axis="y", segs=24)
    # Top silkscreen annulus ring (r_in=1.95..r_out=5.15 at y=14.65)
    segs = 36
    r_in, r_out = 1.92, 5.15
    y_top = 14.65
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + 1) / segs
        c0, s0 = math.cos(a0), math.sin(a0)
        c1, s1 = math.cos(a1), math.sin(a1)
        p0 = (r_in * c0, y_top, r_in * s0)
        p1 = (r_out * c0, y_top, r_out * s0)
        p2 = (r_out * c1, y_top, r_out * s1)
        p3 = (r_in * c1, y_top, r_in * s1)
        uv0 = (0.5 + 0.5 * (r_in / r_out) * c0, 0.5 + 0.5 * (r_in / r_out) * s0)
        uv1 = (0.5 + 0.5 * c0, 0.5 + 0.5 * s0)
        uv2 = (0.5 + 0.5 * c1, 0.5 + 0.5 * s1)
        uv3 = (0.5 + 0.5 * (r_in / r_out) * c1, 0.5 + 0.5 * (r_in / r_out) * s1)
        b.add_quad("Plastic_White", p0, p1, p2, p3, (0, 1, 0), uv0, uv1, uv2, uv3)

    # Bottom epoxy potting disc & stepped polarity pins (+ at x=-3.8 y=0..5.2, - at x=+3.8 y=1.0..5.2)
    b.add_cylinder("Plastic_DarkGray", 0, 5.15, 0, 5.45, 5.45, 0.35, axis="y", segs=32)
    b.add_cylinder("Metal_Silver", -3.8, 2.60, 0, 0.36, 0.36, 5.20, axis="y", segs=12, bevel0=0.08)
    b.add_cylinder("Metal_Silver",  3.8, 3.10, 0, 0.36, 0.36, 4.20, axis="y", segs=12, bevel0=0.08)
    return b.export_glb(os.path.join(OUT_DIR, "buzzer.glb"), target_size=(12.0, 14.65, 12.0))


# ---------------------------------------------------------------------------
# 7. E10 Miniature Incandescent Lamp & Socket (26.0 x 24.2 x 19.0 mm)
# ---------------------------------------------------------------------------
def build_lamp():
    b = Tier1Builder("lamp")
    b.set_material_style("Metal_Brass", "threaded_metal")

    # Molded phenolic base plate (26 x 4.6 x 19 mm) with mounting ears & screw holes
    b.add_rounded_extrude("Plastic_Black", "Plastic_Black", "Plastic_Black", 0, 0, 0.0, 4.6, 26.0, 19.0, radius=3.2, segs=6, bevel_top=0.45)
    # Raised central socket turret
    b.add_cylinder("Plastic_Black", 0, 6.4, 0, 7.6, 7.2, 3.6, axis="y", segs=32, bevel1=0.35)
    # Threaded E10 brass socket collar & bulb screw base
    b.add_cylinder("Metal_Brass", 0, 9.6, 0, 5.4, 5.4, 5.4, axis="y", segs=32, bevel1=0.25)
    b.add_ring("Metal_Brass", 0, 8.2, 0, 5.3, 6.4, 1.1, axis="y", segs=32)

    # Binding terminal posts at x = -10.5 and +10.5 (brass plate + knurled silver binding screw)
    for x in (-10.5, 10.5):
        b.add_beveled_box("Metal_Brass", x, 5.0, 0.0, 4.2, 0.9, 6.2, bevel=0.15)
        b.add_combo_screw("Metal_Silver", x, 6.4, 0.0, r_head=2.1, h_head=1.8, axis="y", drive="phillips",
                          washer_mat="Metal_Brass", washer_size=4.4)

    # Internal glass pinch stem & filament lead supports
    b.add_cylinder("Glass_Clear", 0, 14.1, 0, 1.4, 0.9, 3.6, axis="y", segs=16)
    b.add_tube_path("Metal_Silver", [(-0.55, 12.6, 0), (-1.45, 16.5, 0), (-1.95, 18.2, 0)], r=0.16, segs=6)
    b.add_tube_path("Metal_Silver", [( 0.55, 12.6, 0), ( 1.45, 16.5, 0), ( 1.95, 18.2, 0)], r=0.16, segs=6)
    # Glowing helical coiled tungsten filament arch!
    b.add_helix("Filament_Glow", 0.0, 18.3, 0.0, 0.42, 0.42, 0.14, 3.8, turns=10, axis="x", segs_per_turn=10, tube_segs=6)

    # Smooth blown E10 glass globe (y = 11.8 .. 24.2)
    prof = [(11.8, 4.95), (12.8, 5.15), (14.4, 6.05)]
    for k in range(13):
        ang = -math.pi * 0.22 + (math.pi * 0.72) * (k / 12.0)
        y = 17.6 + 6.60 * math.sin(ang)
        r = 6.55 * math.cos(ang)
        prof.append((y, max(0.0, r)))
    b.add_lathe("Glass_Clear", 0, 0, 0, prof, axis="y", segs=36)
    return b.export_glb(os.path.join(OUT_DIR, "lamp.glb"), target_size=(26.0, 24.2, 19.0))


# ---------------------------------------------------------------------------
# 8. 5x20mm Glass Cartridge Fuse (20.0 x 5.1 x 5.1 mm)
# ---------------------------------------------------------------------------
def build_fuse():
    b = Tier1Builder("fuse")
    # Engraved metal endcap artwork ("3A 250V F")
    img = Image.new("RGB", (512, 256), (212, 218, 226))
    h_img = Image.new("L", (512, 256), 145)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.text((70, 88), "F3A 250V~", fill=(118, 124, 132), font=load_font(64, True))
    dh.text((70, 88), "F3A 250V~", fill=85, font=load_font(64, True))
    b.set_textured_material("Metal_Silver", img.transpose(Image.Transpose.FLIP_LEFT_RIGHT), height_img=h_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT), default_rough=0.22, default_metal=0.92, normal_strength=2.2, pbr_size=(256, 256))

    cy = 2.55
    # Left & right chamfered nickel-silver endcaps (x in [-10..-5.2] and [+5.2..+10])
    for sgn in (-1, 1):
        b.add_cylinder("Metal_Silver", sgn * 7.6, cy, 0.0, 2.55, 2.55, 4.80, axis="x", segs=32, bevel0=0.35, bevel1=0.35)
        # Inner solder disc inside glass
        b.add_cylinder("Metal_Copper", sgn * 5.2, cy, 0.0, 0.62, 0.45, 0.60, axis="x", segs=16)

    # Internal visible copper fuse element (with slight S-curve & center bead)
    b.add_tube_path("Metal_Copper", [(-5.3, cy, 0), (-2.0, cy + 0.12, 0.1), (0.0, cy, 0), (2.0, cy - 0.12, -0.1), (5.3, cy, 0)], r=0.14, segs=8)
    b.add_cylinder("Metal_Copper", 0.0, cy, 0.0, 0.34, 0.34, 0.90, axis="x", segs=14, bevel0=0.18, bevel1=0.18)
    # Crystal glass tube (x in [-5.3..+5.3])
    b.add_cylinder("Glass_Clear", 0.0, cy, 0.0, 2.38, 2.38, 10.6, axis="x", segs=32, cap0=False, cap1=False)
    return b.export_glb(os.path.join(OUT_DIR, "fuse.glb"), target_size=(20.0, 5.1, 5.1))


# ---------------------------------------------------------------------------
# 9. PCB Fuse Holder (21.6 x 5.8 x 11.75 mm)
# ---------------------------------------------------------------------------
def build_fuse_holder():
    b = Tier1Builder("fuse_holder")
    # Beveled PBT insulating base
    b.add_beveled_box("Plastic_Black", 0, 1.15, 0, 21.6, 2.30, 11.75, bevel=0.35)
    # End retaining barriers & center rib
    b.add_beveled_box("Plastic_Black", -9.9, 2.75, 0, 1.4, 2.0, 8.2, bevel=0.22)
    b.add_beveled_box("Plastic_Black",  9.9, 2.75, 0, 1.4, 2.0, 8.2, bevel=0.22)
    b.add_beveled_box("Plastic_Black",  0.0, 2.25, 0, 4.8, 1.0, 5.8, bevel=0.18)
    # Curved spring-steel U-clips at both ends (x = +-7.4) + solder tabs to z=-5.6
    for sgn in (-1, 1):
        cx = sgn * 7.4
        b.add_beveled_box("Metal_Silver", cx, 2.45, 0.0, 4.4, 0.55, 5.2, bevel=0.08)
        for zs in (-1, 1):
            pts = [
                (cx, 2.55, zs * 2.45),
                (cx, 3.85, zs * 2.70),
                (cx, 5.10, zs * 2.15),
                (cx, 5.60, zs * 2.65),
            ]
            b.add_tube_path("Metal_Silver", pts, r=0.42, segs=8)
            # Wing walls
            b.add_beveled_box("Metal_Silver", cx, 4.15, zs * 2.55, 4.2, 2.9, 0.45, bevel=0.08)
        # End pin extending to (-10, 1, -5.6) / (+10, 1, -5.6)
        b.add_beveled_box("Metal_Silver", sgn * 9.8, 1.05, -5.2, 1.2, 0.55, 1.4, bevel=0.08)
    return b.export_glb(os.path.join(OUT_DIR, "fuse_holder.glb"), target_size=(21.6, 5.8, 11.75))


# ---------------------------------------------------------------------------
# 10~13. AA Battery Holders (1xAA, 2xAA, 4xAA, 8xAA)
# ---------------------------------------------------------------------------
def _make_aa_cell_texture(voltage_label):
    img = Image.new("RGB", (512, 512), (24, 26, 30))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    # Gold/Copper top band on UV V in [0..145]
    dr.rectangle([0, 0, 512, 145], fill=(198, 118, 52))
    dr.rectangle([0, 145, 512, 158], fill=(235, 195, 110))
    dh.rectangle([0, 145, 512, 158], fill=175)
    dr.text((48, 200), "VOLTAIC", fill=(242, 202, 118), font=load_font(62, True))
    dr.text((48, 275), "ALKALINE AA", fill=(230, 234, 240), font=load_font(44, True))
    dr.text((48, 340), f"1.5V  LR6  ({voltage_label})", fill=(175, 182, 192), font=load_font(34, False))
    dr.text((380, 42), "+", fill=(26, 22, 18), font=load_font(86, True))
    dr.text((390, 405), "-", fill=(225, 228, 232), font=load_font(86, True))
    return img.transpose(Image.Transpose.FLIP_LEFT_RIGHT), h_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)


def build_aa_holder(cells, out_name, width_mm, v_label):
    b = Tier1Builder(out_name.replace(".glb", ""))
    cell_img, cell_h = _make_aa_cell_texture(v_label)
    b.set_textured_material("Plastic_DarkGray", cell_img, height_img=cell_h, default_rough=0.28, default_metal=0.18, normal_strength=1.4, pbr_size=(256, 256))

    L = 62.5
    H = 16.0
    # Chamfered black ABS battery cradle (floor + side walls + end bulkheads + divider ribs)
    b.add_beveled_box("Plastic_Black", 0, 1.1, -1.6, width_mm, 2.2, 57.5, bevel=0.45)
    # Left & right outer side walls
    for sgn in (-1, 1):
        b.add_beveled_box("Plastic_Black", sgn * (width_mm * 0.5 - 1.1), 7.6, -1.6, 2.2, 13.0, 57.5, bevel=0.35)
    # Front & rear bulkheads
    b.add_beveled_box("Plastic_Black", 0, 7.6, -29.3, width_mm, 13.0, 2.2, bevel=0.35)
    b.add_beveled_box("Plastic_Black", 0, 7.6,  26.1, width_mm, 13.0, 2.2, bevel=0.35)

    pitch = (width_mm - 4.4) / cells
    for idx in range(cells):
        cx = -0.5 * (width_mm - 4.4) + pitch * (idx + 0.5)
        # Inter-cell divider rib
        if idx > 0:
            rx = cx - pitch * 0.5
            b.add_beveled_box("Plastic_Black", rx, 5.5, -1.6, 1.0, 8.6, 53.0, bevel=0.2)
        # AA cell (diameter 14.0mm, length 49.5mm along Z)
        flip = (idx % 2 == 1)
        z_pos = 20.5 if not flip else -23.7
        z_neg = -23.7 if not flip else 20.5
        # Main cell barrel (textured)
        b.add_cylinder("Plastic_DarkGray", cx, 9.0, -1.6, 6.85, 6.85, 44.0, axis="z", segs=28, bevel0=0.4, bevel1=0.4)
        # Copper-top shoulder at positive end
        z_cu = 18.8 if not flip else -22.0
        b.add_cylinder("Metal_Copper", cx, 9.0, z_cu, 6.82, 6.70, 5.2, axis="z", segs=28, bevel0=0.25, bevel1=0.35)
        # Silver positive button nub
        z_nub = 21.8 if not flip else -25.0
        b.add_cylinder("Metal_Silver", cx, 9.0, z_nub, 2.55, 2.45, 1.4, axis="z", segs=18, bevel1=0.2)
        # Helical negative steel spring at opposite end!
        z_sp = -25.8 if not flip else 22.6
        b.add_helix("Metal_Silver", cx, 9.0, z_sp, 3.6, 1.4, 0.34, 4.2, turns=4.5, axis="z", segs_per_turn=10, tube_segs=6)
        # Positive flat brass/silver contact tab on bulkhead
        z_tab = 24.4 if not flip else -27.6
        b.add_beveled_box("Metal_Silver", cx, 9.0, z_tab, 6.2, 6.2, 0.5, bevel=0.08)

    # Red (+) and Black (-) lead exits & strain-relief boots + tinned terminal tips at [-4.5, 6, 31.25] & [4.5, 6, 31.25]
    b.add_cylinder("Plastic_Red", -4.5, 6.0, 28.4, 1.25, 1.05, 4.6, axis="z", segs=14, bevel1=0.2)
    b.add_cylinder("Metal_Silver", -4.5, 6.0, 30.8, 0.55, 0.45, 0.9, axis="z", segs=12)
    b.add_cylinder("Plastic_Black", 4.5, 6.0, 28.4, 1.25, 1.05, 4.6, axis="z", segs=14, bevel1=0.2)
    b.add_cylinder("Metal_Silver", 4.5, 6.0, 30.8, 0.55, 0.45, 0.9, axis="z", segs=12)
    return b.export_glb(os.path.join(OUT_DIR, out_name), target_size=(width_mm, H, L))


# ---------------------------------------------------------------------------
# 14 & 15. 9V Alkaline Battery (26.02 x 17.13 x 47.87 mm)
# ---------------------------------------------------------------------------
def build_battery_9v():
    b = Tier1Builder("battery_9v")
    # Crisp 9V alkaline wraparound label on Plastic_Black
    img = Image.new("RGB", (1024, 1024), (20, 22, 26))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    # Metallic gold accent stripe & typography
    dr.rectangle([0, 0, 1024, 240], fill=(198, 126, 48))
    dr.rectangle([0, 240, 1024, 262], fill=(238, 198, 112))
    dh.rectangle([0, 240, 1024, 262], fill=185)
    dr.text((120, 340), "9V", fill=(242, 204, 112), font=load_font(210, True))
    dr.text((430, 375), "VOLTAIC", fill=(242, 244, 248), font=load_font(96, True))
    dr.text((435, 495), "ALKALINE 6LR61", fill=(185, 192, 204), font=load_font(54, True))
    dr.text((130, 660), "INDUSTRIAL POWER CELL · DO NOT RECHARGE", fill=(140, 146, 156), font=load_font(34, False))
    dr.text((140, 76), "+", fill=(24, 20, 16), font=load_font(120, True))
    dr.text((790, 76), "-", fill=(24, 20, 16), font=load_font(120, True))
    b.set_textured_material("Plastic_Black", img, height_img=h_img, default_rough=0.28, default_metal=0.14, normal_strength=1.4)

    # Main 9V rounded prism lying on XZ (Z from -23.93 to +19.8, copper cap z=+9.5..+19.8)
    # Use solid matte black corner swatch (0.02, 0.98) for side walls so ONLY the top face shows label!
    b.set_flat_uv((0.02, 0.98))
    b.add_beveled_box("Plastic_Black", 0, 8.56, -7.2, 26.0, 17.1, 33.4, bevel=1.8)
    b.set_flat_uv(None)
    b.add_beveled_box("Metal_Copper", 0, 8.56, 14.5, 26.02, 17.13, 10.6, bevel=1.8)
    # Top rolled steel crimp bezel plate
    b.add_beveled_box("Metal_Silver", 0, 8.56, 20.1, 24.4, 15.6, 1.2, bevel=0.55)
    # Phenolic terminal insulator deck
    b.set_flat_uv((0.02, 0.98))
    b.add_beveled_box("Plastic_Black", 0, 8.56, 20.6, 22.0, 13.6, 0.8, bevel=0.3)
    b.set_flat_uv(None)
    # Top face artwork overlay (clean un-mirrored planar UV on +Y top surface of battery)
    b.add_quad(
        "Plastic_Black",
        (-11.2, 17.13, 18.0), (11.2, 17.13, 18.0), (11.2, 17.13, -21.5), (-11.2, 17.13, -21.5),
        (0, 1, 0), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )

    # (+) Male circular stud snap at x = -6.4, y = 8.56, z = 20.8..23.93
    b.add_lathe("Metal_Silver", -6.4, 8.56, 20.8, [
        (0.0, 3.0), (0.6, 3.0), (0.7, 2.35), (2.2, 2.35), (2.7, 2.65), (3.13, 2.20), (3.13, 0.0),
    ], axis="z", segs=24)
    # (-) Female flared hexagonal socket snap at x = +6.4, y = 8.56, z = 20.8..23.93
    b.add_ring("Metal_Silver", 6.4, 8.56, 22.35, 2.45, 3.65, 3.10, axis="z", segs=6)
    b.add_ring("Metal_Silver", 6.4, 8.56, 23.65, 2.60, 4.10, 0.55, axis="z", segs=6)

    dst_9v = os.path.join(OUT_DIR, "battery_9v.glb")
    res = b.export_glb(dst_9v, target_size=(26.02, 17.13, 47.87))
    shutil.copy2(dst_9v, os.path.join(OUT_DIR, "battery.glb"))
    return res


# ---------------------------------------------------------------------------
# 16. 24V 5A Industrial SMPS (78.0 x 32.25 x 110.1 mm)
# ---------------------------------------------------------------------------
def build_battery_24v():
    b = Tier1Builder("battery_24v")
    # Perforated brushed aluminum honeycomb top/side texture + heightmap
    img = Image.new("RGB", (1024, 1024), (196, 202, 210))
    h_img = Image.new("L", (1024, 1024), 190)
    r_img = Image.new("L", (1024, 1024), 72)
    m_img = Image.new("L", (1024, 1024), 225)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr_r = ImageDraw.Draw(r_img)
    dr_m = ImageDraw.Draw(m_img)

    # Honeycomb ventilation perforations over middle region
    for row in range(14):
        yy = 120 + row * 48
        xoff = 24 if (row % 2) else 0
        for col in range(13):
            xx = 90 + col * 64 + xoff
            if xx < 930:
                dr.regular_polygon((xx, yy, 18), n_sides=6, fill=(28, 32, 38), outline=(145, 150, 158))
                dh.regular_polygon((xx, yy, 18), n_sides=6, fill=24)
                dr_r.regular_polygon((xx, yy, 18), n_sides=6, fill=220)
                dr_m.regular_polygon((xx, yy, 18), n_sides=6, fill=25)
    # Spec nameplate band near front (+Z)
    dr.rectangle([60, 815, 964, 980], fill=(224, 228, 234), outline=(80, 86, 94), width=5)
    dr.text((90, 835), "S-120-24   DC 24V 5.0A  SMPS", fill=(22, 26, 32), font=load_font(44, True))
    dr.text((90, 905), "INPUT: 100-240VAC 50/60Hz    L  N  PE   -V  -V  +V  +V", fill=(36, 42, 50), font=load_font(30, True))
    b.set_textured_material("Metal_Aluminum", img, height_img=h_img, rough_img=r_img, metal_img=m_img, normal_strength=2.8)

    # Main brushed perforated aluminum chassis (78 x 32.25 x 96 mm, rear z=-55..+41)
    b.add_beveled_box("Metal_Aluminum", 0, 16.125, -7.0, 78.0, 32.25, 96.0, bevel=1.2)
    # Crisp planar honeycomb top overlay
    b.add_quad(
        "Metal_Aluminum",
        (-37.5, 32.26, 39.5), (37.5, 32.26, 39.5), (37.5, 32.26, -53.5), (-37.5, 32.26, -53.5),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # Lower extended mounting base tray (+Z terminal apron to z=+55.05)
    b.add_beveled_box("Metal_Aluminum", 0, 1.8, 48.0, 78.0, 3.6, 14.1, bevel=0.5)
    # 7-position black barrier terminal block on front (+Z, z=41..54)
    b.add_beveled_box("Plastic_Black", -6.0, 10.2, 47.5, 62.0, 13.6, 13.0, bevel=0.5)
    for k in range(8):
        bx = -36.0 + k * 8.6
        b.add_beveled_box("Plastic_DarkGray", bx, 12.8, 47.5, 1.4, 11.0, 13.2, bevel=0.18)
    for k in range(7):
        sx = -31.7 + k * 8.6
        b.add_combo_screw("Metal_Silver", sx, 16.2, 48.5, r_head=2.4, h_head=2.0, axis="y", drive="phillips",
                          washer_mat="Metal_Silver", washer_size=5.6)
    # Green power LED & yellow V-ADJ trimmer on front right (+X)
    b.add_cylinder("Plastic_DarkGray", 28.5, 14.5, 43.0, 3.0, 3.0, 4.0, axis="z", segs=18)
    b.add_cylinder("Lens_Green", 28.5, 14.5, 45.2, 2.2, 2.0, 2.2, axis="z", segs=18, bevel1=0.4)
    b.add_cylinder("Plastic_Yellow", 33.5, 22.5, 42.5, 3.1, 3.1, 3.5, axis="z", segs=18, bevel1=0.35)
    b.add_box("Plastic_DarkGray", 33.5, 22.5, 44.3, 4.2, 0.9, 0.5)
    return b.export_glb(os.path.join(OUT_DIR, "battery_24v.glb"), target_size=(78.0, 32.25, 110.1))


# ---------------------------------------------------------------------------
# 17 & 18. Handheld Digital DC Ammeter & Voltmeter (48.0 x 23.05 x 72.0 mm)
# ---------------------------------------------------------------------------
def build_meter(is_ammeter):
    name = "ammeter" if is_ammeter else "voltmeter"
    body_mat = "Plastic_Yellow" if is_ammeter else "Plastic_Red"
    b = Tier1Builder(name)

    # Crisp digital LCD faceplate texture (512x256)
    lcd = Image.new("RGB", (512, 256), (146, 168, 136))
    ld = ImageDraw.Draw(lcd)
    ld.rectangle([10, 10, 502, 246], outline=(58, 72, 54), width=6)
    ld.text((28, 22), "DC AMMETER" if is_ammeter else "DC VOLTMETER", fill=(34, 48, 32), font=load_font(30, True))
    ld.text((385, 22), "AUTO", fill=(34, 48, 32), font=load_font(28, True))
    ld.text((46, 84), "0.00 A" if is_ammeter else "0.00 V", fill=(18, 28, 18), font=load_font(112, True))
    ld.rectangle([28, 212, 484, 224], fill=(66, 84, 62))
    b.set_textured_material("LCD_Screen", lcd, default_rough=0.14, default_metal=0.05, normal_strength=0.8, pbr_size=(256, 256), unoccluded=True)

    # Protective holster body (48 x 18.2 x 72 mm) with side anti-slip ribs
    b.add_rounded_extrude(body_mat, body_mat, body_mat, 0, 0, 0.0, 18.2, 48.0, 72.0, radius=4.5, segs=6, bevel_top=1.1)
    for sgn in (-1, 1):
        for k in range(6):
            rz = -18.0 + k * 7.2
            b.add_beveled_box("Plastic_DarkGray", sgn * 23.6, 9.2, rz, 1.2, 11.0, 2.4, bevel=0.35)

    # Recessed dark front instrument bezel
    b.add_beveled_box("Plastic_DarkGray", 0, 18.5, -1.5, 40.5, 1.6, 61.5, bevel=0.55)
    # Recessed LCD frame + LCD_Screen quad (upper half z in [-28..-10])
    b.add_beveled_box("Plastic_Black", 0, 19.3, -19.0, 35.5, 1.2, 18.5, bevel=0.4)
    b.add_quad(
        "LCD_Screen",
        (-16.0, 19.95, -11.2), (16.0, 19.95, -11.2), (16.0, 19.95, -26.8), (-16.0, 19.95, -26.8),
        (0, 1, 0), (0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0),
    )

    # Rotary range selector dial (center z = +4.5)
    b.add_ring("Plastic_White", 0, 19.38, 4.5, 11.2, 13.6, 0.35, axis="y", segs=32)
    b.add_knurled_cylinder("Plastic_Black", 0, 20.6, 4.5, 10.6, 2.4, axis="y", teeth=28, depth=0.35)
    # Raised ergonomic pointer bar across dial
    b.add_beveled_box("Plastic_DarkGray", 0, 22.1, 4.5, 4.2, 1.9, 19.2, bevel=0.45)
    b.add_beveled_box("Plastic_White", 0, 23.0, -1.8, 1.6, 0.35, 5.6, bevel=0.1)

    # Recessed shrouded 4mm banana jacks at (+11, 22.5, 25) and (-11, 22.5, 25)
    # Note: models3d.ts has + at [+11, 22.5, 25], - at [-11, 22.5, 25]
    for x, ring_mat in ((11.0, "Plastic_Red"), (-11.0, "Plastic_Black")):
        b.add_ring(ring_mat, x, 20.4, 25.0, 3.0, 5.2, 2.6, axis="y", segs=24)
        b.add_ring("Metal_Silver", x, 20.8, 25.0, 1.9, 2.9, 2.4, axis="y", segs=20)
        b.add_cylinder("Plastic_DarkGray", x, 19.4, 25.0, 1.85, 1.85, 1.0, axis="y", segs=16)

    return b.export_glb(os.path.join(OUT_DIR, f"{name}.glb"), target_size=(48.0, 23.05, 72.0))


def main():
    builders = [
        ("resistor", build_resistor),
        ("capacitor", build_capacitor),
        ("diode", build_diode),
        ("led", build_led),
        ("cds", build_cds),
        ("buzzer", build_buzzer),
        ("lamp", build_lamp),
        ("fuse", build_fuse),
        ("fuse_holder", build_fuse_holder),
        ("battery_1_5v", lambda: build_aa_holder(1, "battery_1_5v.glb", 19.2, "1.5V")),
        ("battery_3v", lambda: build_aa_holder(2, "battery_3v.glb", 34.4, "3V")),
        ("battery_6v", lambda: build_aa_holder(4, "battery_6v.glb", 64.8, "6V")),
        ("battery_12v", lambda: build_aa_holder(8, "battery_12v.glb", 125.6, "12V")),
        ("battery_9v", build_battery_9v),
        ("battery_24v", build_battery_24v),
        ("ammeter", lambda: build_meter(True)),
        ("voltmeter", lambda: build_meter(False)),
    ]
    print("=== Wave 1 Tier-1 Upgrade (18 files) ===")
    for label, fn in builders:
        info = fn()
        print(f"  [OK] {info['file']:22s} {info['kb']:6.1f} KB | tris={info['tris']:5d} | mats={info['mats']} | imgs={info['imgs']} | dims={info['dims']}")
    print("  [OK] battery.glb            (copied from battery_9v.glb)")


if __name__ == "__main__":
    main()

"""
Wave 4A Tier-1 Upgrade: 10 Industrial Panel & DIN-Rail Control Models
into voltaic-project/public/models/:
  1. breaker.glb         (18.0 x 72.0 x 59.8 mm)
  2. contactor.glb       (45.0 x 77.5 x 64.2 mm)
  3. thermalRelay.glb    (45.0 x 64.0 x 57.5 mm)
  4. timer.glb           (21.5 x 55.8 x 27.5 mm)  [glb-model.jsx: knob y >= 50.6]
  5. pilotLamp.glb       (29.0 x 46.5 x 29.0 mm)
  6. alarm.glb           (52.0 x 54.0 x 52.0 mm)
  7. mccb_3p.glb         (75.0 x 68.0 x 130.0 mm)
  8. eocr_12p.glb        (54.0 x 68.2 x 70.0 mm)
  9. relay_8p.glb        (35.0 x 56.05 x 35.0 mm) [Cover_Clear preserved!]
 10. flickerRelay_8p.glb (40.0 x 62.23 x 48.0 mm)
"""

import math
import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tier1_pbr_core import Tier1Builder, load_font

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"


# ---------------------------------------------------------------------------
# 1. 1P DIN Miniature Circuit Breaker MCB (18.0 x 72.0 x 59.8 mm)
# ---------------------------------------------------------------------------
def build_breaker():
    b = Tier1Builder("breaker")
    # IEC MCB front silkscreen faceplate on Plastic_White
    img = Image.new("RGB", (512, 512), (236, 238, 236))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([16, 16, 496, 496], outline=(160, 166, 174), width=5)
    dr.text((46, 36), "VOLTAIC", fill=(18, 76, 162), font=load_font(56, True))
    dr.text((46, 112), "DZ47-63  C16", fill=(24, 28, 34), font=load_font(52, True))
    dr.text((46, 184), "230/400V~ 50Hz", fill=(54, 60, 68), font=load_font(36, False))
    dr.rectangle([46, 240, 210, 294], outline=(28, 32, 38), width=5)
    dr.text((62, 246), "6000A", fill=(24, 28, 34), font=load_font(38, True))
    # IEC trip curve symbol
    dr.line([(290, 250), (350, 250), (380, 290), (445, 290)], fill=(24, 28, 34), width=6)
    dr.text((46, 340), "I-ON  /  O-OFF", fill=(18, 92, 52), font=load_font(36, True))
    dr.text((46, 412), "IEC 60898-1  1P", fill=(80, 86, 94), font=load_font(32, False))
    dh.rectangle([16, 16, 496, 496], outline=175, width=5)
    b.set_textured_material("Plastic_White", img, height_img=h_img, default_rough=0.38, default_metal=0.03, normal_strength=1.4, pbr_size=(256, 256))

    # Stepped modular DIN enclosure (x in [-9..+9], y in [0..72], z in [-29.9..+29.9])
    b.add_beveled_box("Plastic_LightGray", 0, 36.0, -7.5, 18.0, 72.0, 44.8, bevel=0.9)
    # Raised central front nose step (+Z)
    b.add_beveled_box("Plastic_LightGray", 0, 36.0, 17.8, 17.6, 44.0, 11.5, bevel=0.8)
    # Crisp IEC front nameplate on upper front nose
    b.add_quad(
        "Plastic_White",
        (-7.6, 44.0, 23.62), (7.6, 44.0, 23.62), (7.6, 56.5, 23.62), (-7.6, 56.5, 23.62),
        (0, 0, 1), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    # Green ON/OFF mechanical status indicator window
    b.add_beveled_box("Plastic_DarkGray", 0, 41.2, 23.5, 10.4, 4.2, 1.2, bevel=0.2)
    b.add_beveled_box("Plastic_Green", 0, 41.2, 23.9, 8.2, 2.6, 0.8, bevel=0.15)
    # Sculpted ergonomic blue breaker toggle dolly reaching z=+29.9
    b.add_beveled_box("Plastic_DarkGray", 0, 32.0, 23.4, 12.0, 13.0, 1.6, bevel=0.3)
    b.add_beveled_box("Plastic_Blue", 0, 33.6, 26.8, 11.4, 6.2, 6.2, bevel=0.9)
    b.add_beveled_box("Plastic_Blue", 0, 36.2, 28.6, 12.6, 3.8, 2.6, bevel=0.55)

    # Top (y=68) & bottom (y=4) recessed box-clamp screw terminals (matching pins [0, 68, -10.8], [0, 4, -10.8])
    for ty, sgn_y in ((68.0, 1.0), (4.0, -1.0)):
        b.add_beveled_box("Plastic_DarkGray", 0, ty, 6.0, 14.2, 8.0, 15.0, bevel=0.4)
        b.add_beveled_box("Metal_Silver", 0, ty, -10.8, 10.6, 5.2, 10.0, bevel=0.3)
        b.add_combo_screw("Metal_Silver", 0, ty, 13.8, r_head=3.6, h_head=2.4, axis="z", drive="phillips")
    # Rear DIN rail snap clip at -Z
    b.add_beveled_box("Plastic_DarkGray", 0, 36.0, -29.0, 14.0, 36.0, 1.8, bevel=0.35)
    return b.export_glb(os.path.join(OUT_DIR, "breaker.glb"), target_size=(18.0, 72.0, 59.8))


# ---------------------------------------------------------------------------
# 2. Magnetic Contactor MC (45.0 x 77.5 x 64.2 mm)
# ---------------------------------------------------------------------------
def build_contactor():
    b = Tier1Builder("contactor")
    # Crisp industrial MC faceplate markings on Plastic_Blue
    img = Image.new("RGB", (512, 512), (20, 78, 168))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([16, 16, 496, 496], outline=(232, 238, 248), width=6)
    dr.text((42, 42), "MC-18b", fill=(248, 250, 255), font=load_font(76, True))
    dr.text((42, 138), "MAGNETIC CONTACTOR", fill=(195, 222, 252), font=load_font(34, True))
    dr.text((42, 208), "1/L1  3/L2  5/L3  13NO  21NC", fill=(240, 244, 250), font=load_font(28, True))
    dr.text((42, 272), "AC-3  18A  380V  7.5kW", fill=(215, 228, 245), font=load_font(32, False))
    dr.text((42, 344), "COIL: A1-A2  220VAC", fill=(242, 220, 128), font=load_font(34, True))
    dr.text((42, 416), "2/T1  4/T2  6/T3  14NO  22NC", fill=(240, 244, 250), font=load_font(28, True))
    dh.rectangle([16, 16, 496, 496], outline=175, width=6)
    b.set_textured_material("Plastic_Blue", img, height_img=h_img, default_rough=0.36, default_metal=0.05, normal_strength=1.5, pbr_size=(256, 256))

    # Rear mounting base + DIN rail recess (z in [-32.1..-12])
    b.add_beveled_box("Plastic_DarkGray", 0, 38.75, -22.0, 45.0, 77.5, 20.2, bevel=1.2)
    # Main mid-tier body (z in [-12..+18])
    b.add_beveled_box("Plastic_Black", 0, 38.75, 3.0, 44.4, 74.0, 30.0, bevel=1.2)
    # Stepped front arc-chute nose (z in [+18..+32.1])
    b.add_beveled_box("Plastic_DarkGray", 0, 38.75, 24.5, 41.0, 44.0, 15.2, bevel=1.2)
    # Crisp blue front faceplate quad
    b.add_quad(
        "Plastic_Blue",
        (-17.8, 21.0, 32.15), (17.8, 21.0, 32.15), (17.8, 56.5, 32.15), (-17.8, 56.5, 32.15),
        (0, 0, 1), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    # Recessed red mechanical armature plunger indicator in front center
    b.add_beveled_box("Plastic_Black", 0, 38.5, 31.6, 12.0, 8.2, 1.4, bevel=0.3)
    b.add_beveled_box("Plastic_Red", 0, 38.5, 32.0, 8.6, 5.2, 1.4, bevel=0.35)

    # Top (y=66) & bottom (y=11) 4-pole terminal bays with inter-phase barriers & brass combo screws!
    for ty in (66.5, 11.0):
        for bx in (-21.0, -10.5, 0.0, 10.5, 21.0):
            b.add_beveled_box("Plastic_Black", bx, ty, 19.0, 2.0, 14.0, 14.0, bevel=0.25)
        for sx in (-15.75, -5.25, 5.25, 15.75):
            b.add_combo_screw("Metal_Silver", sx, ty, 24.0, r_head=3.1, h_head=2.2, axis="z", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=7.4)
    # Top rear A1/A2 coil terminals (y=75, z=-16)
    for sx in (-14.0, 14.0):
        b.add_combo_screw("Metal_Silver", sx, 74.0, -15.5, r_head=2.8, h_head=2.0, axis="y", drive="phillips",
                          washer_mat="Metal_Brass", washer_size=6.8)
    return b.export_glb(os.path.join(OUT_DIR, "contactor.glb"), target_size=(45.0, 77.5, 64.2))


# ---------------------------------------------------------------------------
# 3. Thermal Overload Relay THR (45.0 x 64.0 x 57.5 mm)
# ---------------------------------------------------------------------------
def build_thermal_relay():
    b = Tier1Builder("thermalRelay")
    # Printed amp-setting scale on Plastic_White dial ring
    img = Image.new("RGB", (512, 512), (240, 242, 242))
    dr = ImageDraw.Draw(img)
    dr.ellipse([26, 26, 486, 486], outline=(32, 36, 42), width=10)
    for k in range(12):
        ang = math.radians(-140 + k * 25.5)
        x0, y0 = 256 + 172 * math.cos(ang), 256 + 172 * math.sin(ang)
        x1, y1 = 256 + 220 * math.cos(ang), 256 + 220 * math.sin(ang)
        dr.line([(x0, y0), (x1, y1)], fill=(24, 28, 34), width=8)
    dr.text((146, 366), "4 - 6 A", fill=(196, 28, 28), font=load_font(62, True))
    b.set_textured_material("Plastic_White", img, default_rough=0.36, default_metal=0.03, normal_strength=1.2, pbr_size=(256, 256))

    # Main black beveled body (y = 0..50, z in [-28.75..+28.75])
    b.add_beveled_box("Plastic_Black", 0, 25.0, -1.5, 45.0, 50.0, 54.0, bevel=1.2)
    # 3 heavy copper stab-in prongs rising from top (y = 50..64)
    for px in (-14.0, 0.0, 14.0):
        pts = [(px, 49.0, -6.0), (px, 56.5, -8.5), (px, 63.5, -8.5)]
        b.add_tube_path("Metal_Copper", pts, r=1.55, segs=10)
    # Front amp-dial faceplate & recessed adjustment dial (upper-left front +Z)
    b.add_cylinder("Plastic_White", -10.0, 34.0, 26.0, 8.2, 8.2, 1.4, axis="z", segs=28)
    b.add_combo_screw("Plastic_Black", -10.0, 34.0, 27.2, r_head=4.2, h_head=1.8, axis="z", drive="slot")
    # Blue RESET button, Red STOP button, Yellow TEST slider on front right (+Z)
    b.add_cylinder("Plastic_Blue", 10.5, 38.5, 27.4, 4.2, 3.8, 3.2, axis="z", segs=22, bevel1=0.5)
    b.add_beveled_box("Plastic_Red", 10.5, 27.5, 27.2, 7.6, 5.2, 2.8, bevel=0.5)
    b.add_beveled_box("Plastic_Yellow", -10.0, 21.0, 26.8, 7.2, 3.6, 2.0, bevel=0.3)

    # Lower 5-position screw terminal bay (T1, T2, T3, 95NC, 96NC)
    for bx in (-21.0, -12.6, -4.2, 4.2, 12.6, 21.0):
        b.add_beveled_box("Plastic_Black", bx, 8.5, 24.5, 1.8, 12.0, 8.5, bevel=0.2)
    for sx in (-16.8, -8.4, 0.0, 8.4, 16.8):
        b.add_combo_screw("Metal_Silver", sx, 8.5, 27.0, r_head=2.6, h_head=2.0, axis="z", drive="phillips",
                          washer_mat="Metal_Brass", washer_size=6.2)
    return b.export_glb(os.path.join(OUT_DIR, "thermalRelay.glb"), target_size=(45.0, 64.0, 57.5))


# ---------------------------------------------------------------------------
# 4. 8-Pin On-Delay Timer Relay (21.5 x 55.8 x 27.5 mm)
#    CRITICAL: glb-model.jsx rotates Plastic_Blue/Plastic_White where y >= 50.6!
# ---------------------------------------------------------------------------
def build_timer():
    b = Tier1Builder("timer")
    # Crisp 0..30s dial scale on Plastic_LightGray top face (so dial face stays fixed while knob y>=50.6 rotates!)
    img = Image.new("RGB", (512, 512), (218, 222, 220))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([16, 16, 496, 496], outline=(48, 54, 62), width=6)
    dr.text((38, 28), "H3Y-2  TIMER", fill=(20, 62, 148), font=load_font(44, True))
    dr.text((370, 34), "12VDC", fill=(180, 32, 32), font=load_font(34, True))
    # Circular 0-30s dial graduation ring centered at (256, 290)
    cx, cy = 256, 290
    dr.ellipse([cx - 165, cy - 165, cx + 165, cy + 165], fill=(244, 246, 248), outline=(36, 42, 50), width=7)
    dh.ellipse([cx - 165, cy - 165, cx + 165, cy + 165], outline=180, width=7)
    for k in range(11):
        ang = math.radians(-225 + k * 27)
        x0, y0 = cx + 122 * math.cos(ang), cy + 122 * math.sin(ang)
        x1, y1 = cx + 155 * math.cos(ang), cy + 155 * math.sin(ang)
        dr.line([(x0, y0), (x1, y1)], fill=(24, 28, 34), width=6)
    dr.text((196, 422), "0 - 30 SEC", fill=(28, 32, 38), font=load_font(30, True))
    b.set_textured_material("Plastic_LightGray", img, height_img=h_img, default_rough=0.38, default_metal=0.04, normal_strength=1.5, pbr_size=(256, 256))

    # Main chamfered body (solid light-gray swatch on sides so dial graphic ONLY appears on top face!)
    b.set_flat_uv((0.01, 0.01))
    b.add_beveled_box("Plastic_LightGray", 0, 29.2, 0, 21.5, 42.4, 27.5, bevel=0.9)
    b.set_flat_uv(None)
    # Crisp planar dial faceplate on top at y = 50.42 (strictly below 50.6!)
    b.add_quad(
        "Plastic_LightGray",
        (-9.8, 50.42, 12.6), (9.8, 50.42, 12.6), (9.8, 50.42, -12.6), (-9.8, 50.42, -12.6),
        (0, 1, 0), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    # Black lower base skirt (y = 6.0 .. 11.0)
    b.add_beveled_box("Plastic_Black", 0, 8.5, 0, 21.0, 5.0, 27.0, bevel=0.5)
    # Dual jewel LEDs (PW green, UP red) at front top (z = -9.5, y = 50.2..51.8)
    b.add_cylinder("Lens_Green", -5.2, 51.0, -9.2, 1.8, 1.6, 1.6, axis="y", segs=18, bevel1=0.4)
    b.add_cylinder("Lens_Red",    5.2, 51.0, -9.2, 1.8, 1.6, 1.6, axis="y", segs=18, bevel1=0.4)

    # ROTATABLE KNOB strictly at y >= 50.65 centered at (0, _, 1.5) for glb-model.jsx!
    b.add_knurled_cylinder("Plastic_Blue", 0, 53.0, 1.5, 6.8, 4.7, axis="y", teeth=24, depth=0.25)
    b.add_cylinder("Plastic_Blue", 0, 55.4, 1.5, 6.2, 5.8, 0.8, axis="y", segs=24, bevel1=0.25)
    b.add_beveled_box("Plastic_White", 0, 55.62, -1.2, 1.3, 0.36, 5.2, bevel=0.08)

    # 8 bottom pins matching VR registry exact coordinates (y = 0 .. 6.2)
    for px in (-6.0, -2.0, 2.0, 6.0):
        for pz in (-6.0, 6.0):
            b.add_beveled_box("Metal_Silver", px, 3.1, pz, 1.2, 6.2, 0.65, bevel=0.1)
    return b.export_glb(os.path.join(OUT_DIR, "timer.glb"), target_size=(21.5, 55.8, 27.5))


# ---------------------------------------------------------------------------
# 5. Ø22mm Industrial Pilot Lamp (29.0 x 46.5 x 29.0 mm)
# ---------------------------------------------------------------------------
def build_pilot_lamp():
    b = Tier1Builder("pilotLamp")
    b.set_material_style("Plastic_DarkGray", "threaded_metal")
    # Rear terminal shroud & brass screw clamps (y = 0 .. 18.0)
    b.add_cylinder("Plastic_Black", 0, 10.5, 0, 10.2, 10.6, 17.0, axis="y", segs=28, bevel0=0.6)
    for px in (-5.5, 5.5):
        b.add_beveled_box("Metal_Brass", px, 2.2, 0, 4.2, 4.4, 4.8, bevel=0.2)
        b.add_combo_screw("Metal_Silver", px, 5.5, 10.4, r_head=2.2, h_head=1.6, axis="z", drive="phillips")
    # Threaded M22 barrel + knurled hex locknut (y = 18.0 .. 34.5)
    b.add_cylinder("Plastic_DarkGray", 0, 26.2, 0, 11.0, 11.0, 16.5, axis="y", segs=32)
    b.add_hex_nut("Plastic_DarkGray", 0, 24.5, 0, 14.5, 11.0, 4.8, axis="y")
    # Stepped chamfered black/chrome front bezel ring (y = 33.5 .. 37.8)
    b.add_cylinder("Plastic_Black", 0, 35.6, 0, 14.5, 14.0, 4.2, axis="y", segs=36, bevel0=0.5, bevel1=0.6)
    b.add_ring("Metal_Silver", 0, 37.5, 0, 11.4, 13.6, 1.0, axis="y", segs=36)
    # Diamond-ribbed Fresnel dome lens (Lens_Green — dynamic color & emissive!)
    prof = [(37.2, 11.5)]
    for k in range(1, 13):
        ang = (math.pi * 0.5) * (k / 12.0)
        y = 37.2 + 9.3 * math.sin(ang)
        r = 11.5 * math.cos(ang)
        prof.append((y, max(0.0, r)))
    b.add_lathe("Lens_Green", 0, 0, 0, prof, axis="y", segs=36)
    return b.export_glb(os.path.join(OUT_DIR, "pilotLamp.glb"), target_size=(29.0, 46.5, 29.0))


# ---------------------------------------------------------------------------
# 6. 12V Strobe Siren Alarm (52.0 x 54.0 x 52.0 mm)
# ---------------------------------------------------------------------------
def build_alarm():
    b = Tier1Builder("alarm")
    # Mounting flange base (y = 2.0 .. 7.0) with 2 mounting ears
    b.add_cylinder("Plastic_Black", 0, 4.5, 0, 26.0, 25.0, 5.0, axis="y", segs=36, bevel0=0.6, bevel1=0.6)
    # Acoustic siren base with louvered vent slots around circumference (y = 7.0 .. 24.5)
    b.add_cylinder("Plastic_DarkGray", 0, 15.8, 0, 22.8, 21.8, 17.6, axis="y", segs=36, bevel1=0.6)
    for k in range(12):
        ang = 2.0 * math.pi * k / 12.0
        gx, gz = 22.3 * math.cos(ang), 22.3 * math.sin(ang)
        b.add_beveled_box("Plastic_Black", gx, 15.8, gz, 3.2, 11.5, 3.2, bevel=0.35)
    # Internal parabolic chrome reflector & flash bulb silhouette visible through Fresnel red dome!
    b.add_lathe("Metal_Silver", 0, 24.0, 0, [(0.0, 14.0), (2.5, 11.0), (8.0, 7.5), (14.5, 9.8), (15.0, 0.0)], axis="y", segs=28)
    # Tall Fresnel-ribbed red warning strobe dome (y = 24.2 .. 54.0)
    prof = [(24.2, 21.2), (38.0, 19.6)]
    for k in range(1, 11):
        ang = (math.pi * 0.5) * (k / 10.0)
        y = 38.0 + 16.0 * math.sin(ang)
        r = 19.6 * math.cos(ang)
        prof.append((y, max(0.0, r)))
    b.add_lathe("Lens_Red", 0, 0, 0, prof, axis="y", segs=36)
    # Bottom +/- brass/silver screw terminals at x = +-8.0
    for px in (-8.0, 8.0):
        b.add_cylinder("Metal_Silver", px, 1.2, 0, 1.6, 1.6, 2.4, axis="y", segs=14, bevel0=0.25)
    return b.export_glb(os.path.join(OUT_DIR, "alarm.glb"), target_size=(52.0, 54.0, 52.0))


# ---------------------------------------------------------------------------
# 7. 3P Molded Case Circuit Breaker MCCB (75.0 x 68.0 x 130.0 mm)
# ---------------------------------------------------------------------------
def build_mccb_3p():
    b = Tier1Builder("mccb_3p")
    W, H, D = 75.0, 68.0, 130.0

    # High-DPI MCCB rating nameplate (1024x1024)
    img = Image.new("RGB", (1024, 1024), (232, 230, 222))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([24, 24, 1000, 1000], outline=(42, 46, 54), width=10)
    dr.rectangle([42, 42, 982, 210], fill=(26, 32, 44))
    dr.text((76, 68), "VOLTAIC  ABE-33b", fill=(246, 248, 252), font=load_font(74, True))
    dr.text((76, 152), "MOLDED CASE CIRCUIT BREAKER  3P 30A", fill=(180, 206, 242), font=load_font(34, True))
    dr.text((76, 256), "Ue: AC 220/380/460V  50/60Hz", fill=(28, 32, 38), font=load_font(44, True))
    dr.text((76, 322), "Icu: 10kA   Ui: 690V   IEC 60947-2", fill=(58, 64, 72), font=load_font(38, False))
    dr.text((130, 420), "1 (R/L1)", fill=(168, 42, 24), font=load_font(42, True))
    dr.text((430, 420), "3 (S/L2)", fill=(24, 28, 34), font=load_font(42, True))
    dr.text((730, 420), "5 (T/L3)", fill=(24, 72, 168), font=load_font(42, True))
    dr.text((130, 880), "2 (U/T1)", fill=(168, 42, 24), font=load_font(42, True))
    dr.text((430, 880), "4 (V/T2)", fill=(24, 28, 34), font=load_font(42, True))
    dr.text((730, 880), "6 (W/T3)", fill=(24, 72, 168), font=load_font(42, True))
    dr.text((415, 620), "ON / OFF", fill=(186, 26, 26), font=load_font(52, True))
    dh.rectangle([24, 24, 1000, 1000], outline=185, width=10)
    b.set_textured_material("MCCB_Faceplate", img, height_img=h_img, default_rough=0.38, default_metal=0.04, normal_strength=1.8)

    # Lower dark base & upper ivory beveled molded cover (y = 0..48)
    b.add_beveled_box("Plastic_DarkGray", 0, 14.0, 0, 75.0, 28.0, 130.0, bevel=1.4)
    b.add_beveled_box("Plastic_Ivory", 0, 38.0, 0, 73.5, 22.0, 104.0, bevel=1.4)
    # Crisp planar faceplate on top (y = 49.05)
    b.add_quad(
        "MCCB_Faceplate",
        (-34.5, 49.05, 49.5), (34.5, 49.05, 49.5), (34.5, 49.05, -49.5), (-34.5, 49.05, -49.5),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # Inter-phase arc barriers & 6 heavy brass/silver lug screw terminals (1,3,5 top / 2,4,6 bottom)
    for tz in (-57.5, 57.5):
        for bx in (-36.5, -12.5, 12.5, 36.5):
            b.add_beveled_box("Plastic_DarkGray", bx, 28.0, tz, 2.2, 26.0, 15.0, bevel=0.3)
        for sx in (-24.5, 0.0, 24.5):
            b.add_beveled_box("Metal_Brass", sx, 22.0, tz, 16.0, 3.2, 12.5, bevel=0.25)
            b.add_combo_screw("Metal_Silver", sx, 26.0, tz, r_head=4.4, h_head=3.2, axis="y", drive="phillips",
                              washer_mat="Metal_Silver", washer_size=11.0)
    # Central recessed handle escutcheon + sculpted ergonomic MCCB_Lever (y = 49..68)
    b.add_beveled_box("Plastic_DarkGray", 0, 50.5, 0, 24.0, 3.2, 28.0, bevel=0.6)
    b.add_beveled_box("MCCB_Lever", 0, 58.0, -2.5, 16.5, 14.0, 8.5, bevel=1.4)
    b.add_beveled_box("MCCB_Lever", 0, 65.5, -4.5, 19.0, 5.0, 10.5, bevel=1.1)
    # Recessed red TRIP test button
    b.add_cylinder("Plastic_Red", 22.0, 49.8, 12.0, 3.4, 3.2, 2.0, axis="y", segs=18, bevel1=0.35)
    return b.export_glb(os.path.join(OUT_DIR, "mccb_3p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 8. 12P Electronic Over-Current Relay EOCR-SS (54.0 x 68.2 x 70.0 mm)
# ---------------------------------------------------------------------------
def build_eocr_12p():
    b = Tier1Builder("eocr_12p")
    W, H, D = 54.0, 68.2, 70.0

    # High-DPI EOCR-SS Faceplate (1024x1024)
    img = Image.new("RGB", (1024, 1024), (36, 40, 48))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([20, 20, 1004, 1004], outline=(190, 196, 208), width=8)
    dr.rectangle([38, 38, 986, 175], fill=(22, 82, 168))
    dr.text((70, 58), "EOCR-SS   12P", fill=(248, 250, 255), font=load_font(74, True))
    dr.text((70, 210), "PWR        TRIP", fill=(228, 234, 244), font=load_font(38, True))
    # 3 Dial rings (D-TIME, O-TIME, LOAD)
    for (cx, cy, title) in [(250, 450, "D-TIME(s)"), (770, 450, "O-TIME(s)"), (512, 730, "LOAD (A)")]:
        dr.ellipse([cx - 125, cy - 125, cx + 125, cy + 125], fill=(238, 240, 244), outline=(140, 148, 162), width=7)
        dh.ellipse([cx - 125, cy - 125, cx + 125, cy + 125], outline=185, width=7)
        for k in range(9):
            ang = math.radians(-225 + k * 33.75)
            dr.line([(cx + 90 * math.cos(ang), cy + 90 * math.sin(ang)),
                     (cx + 118 * math.cos(ang), cy + 118 * math.sin(ang))], fill=(24, 28, 34), width=6)
        dr.text((cx - 88, cy + 132), title, fill=(235, 240, 248), font=load_font(34, True))
    dr.text((90, 922), "TEST           RESET", fill=(235, 240, 248), font=load_font(40, True))
    b.set_textured_material("EOCR_Faceplate", img, height_img=h_img, default_rough=0.40, default_metal=0.05, normal_strength=1.8)

    # Beveled dark-gray body (y = 8.0 .. 64.0) + bottom octal/12P plug skirt
    b.add_beveled_box("Plastic_DarkGray", 0, 36.0, 0, W, 56.0, D, bevel=1.4)
    b.add_beveled_box("Plastic_Black", 0, 9.5, 0, W - 3.0, 5.0, D - 3.0, bevel=0.6)
    # Crisp planar faceplate on top (y = 64.05)
    b.add_quad(
        "EOCR_Faceplate",
        (-25.0, 64.05, 33.0), (25.0, 64.05, 33.0), (25.0, 64.05, -33.0), (-25.0, 64.05, -33.0),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # 3 knurled potentiometer setting knobs + white slot pointer
    for (kx, kz) in [(-12.8, -3.5), (12.8, -3.5), (0.0, 15.0)]:
        b.add_knurled_cylinder("Plastic_Black", kx, 66.0, kz, 4.6, 3.8, axis="y", teeth=20, depth=0.22)
        b.add_beveled_box("Plastic_White", kx, 68.02, kz, 1.1, 0.36, 7.6, bevel=0.08)
    # PWR & TRIP LED jewel lenses
    b.add_cylinder("LED_Power", -14.5, 65.2, -18.5, 2.2, 2.0, 2.0, axis="y", segs=18, bevel1=0.45)
    b.add_cylinder("LED_Trip",   -2.5, 65.2, -18.5, 2.2, 2.0, 2.0, axis="y", segs=18, bevel1=0.45)
    # Tactile TEST (red) & RESET (blue) buttons
    b.add_beveled_box("Plastic_Red", -14.0, 65.8, 26.5, 8.2, 3.2, 5.4, bevel=0.45)
    b.add_beveled_box("Plastic_Blue", 14.0, 65.8, 26.5, 8.2, 3.2, 5.4, bevel=0.45)
    # 12 bottom pins (2 rows x 6 pins)
    for r_z in (-22.0, 22.0):
        for k in range(6):
            px = -20.0 + k * 8.0
            b.add_beveled_box("Metal_Silver", px, 4.0, r_z, 1.8, 8.0, 0.9, bevel=0.14)
    return b.export_glb(os.path.join(OUT_DIR, "eocr_12p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 9. 8-Pin Transparent Octal Relay MY2/MK2P (35.0 x 56.05 x 35.0 mm)
#    CRITICAL: Cover_Clear kept distinct from Glass_Clear for VR!
# ---------------------------------------------------------------------------
def build_relay_8p():
    b = Tier1Builder("relay_8p")
    b.set_material_style("Metal_Copper", "coil_copper")
    W, H, D = 35.0, 56.05, 35.0

    # Top crisp pinout label texture (512x512)
    img = Image.new("RGB", (512, 512), (242, 244, 246))
    dr = ImageDraw.Draw(img)
    dr.rectangle([16, 16, 496, 496], outline=(32, 38, 48), width=8)
    dr.text((48, 38), "MK2P-I   8P", fill=(18, 66, 152), font=load_font(62, True))
    dr.text((48, 122), "COIL: 2-7 (AC220V)", fill=(186, 28, 28), font=load_font(40, True))
    dr.text((48, 186), "1-3(NO)   1-4(NC)", fill=(28, 32, 38), font=load_font(38, True))
    dr.text((48, 244), "8-6(NO)   8-5(NC)", fill=(28, 32, 38), font=load_font(38, True))
    dr.ellipse([166, 315, 346, 475], outline=(32, 38, 48), width=6)
    dr.text((210, 372), "OCTAL", fill=(32, 38, 48), font=load_font(32, True))
    b.set_textured_material("Relay8P_TopLabel", img, default_rough=0.32, default_metal=0.04, normal_strength=1.2, pbr_size=(256, 256))

    # Black octal keyway plug base & 8 circular brass pins (y = 0 .. 15.5)
    b.add_cylinder("Plastic_Black", 0, 5.5, 0, 4.4, 4.4, 11.0, axis="y", segs=20, bevel0=0.4)
    b.add_beveled_box("Plastic_Black", 0, 12.2, 0, 34.4, 6.2, 34.4, bevel=0.8)
    for k in range(8):
        ang = 2.0 * math.pi * k / 8.0 + math.pi / 8.0
        b.add_cylinder("Metal_Brass", 9.6 * math.cos(ang), 4.6, 9.6 * math.sin(ang), 1.15, 1.05, 9.2, axis="y", segs=14, bevel0=0.25)

    # RICH INTERNAL MECHANISM visible through transparent Cover_Clear!
    # White bobbin flanges + copper-wound electromagnetic coil cylinder (with coil_copper wire normal!)
    b.add_cylinder("Plastic_White", -4.5, 29.0, 0, 10.6, 10.6, 1.8, axis="y", segs=24)
    b.add_cylinder("Plastic_White", -4.5, 44.5, 0, 10.6, 10.6, 1.8, axis="y", segs=24)
    b.add_cylinder("Metal_Copper",  -4.5, 36.8, 0, 9.2, 9.2, 13.8, axis="y", segs=28)
    # Laminated steel E-frame yoke & pivoting armature
    b.add_beveled_box("Metal_Silver", 5.8, 34.0, 0, 3.2, 26.0, 18.0, bevel=0.35)
    b.add_beveled_box("Metal_Silver", 0.6, 46.8, 0, 13.5, 2.2, 15.0, bevel=0.3)
    # Dual brass contact leaf springs & contact rivets
    for cz in (-5.5, 5.5):
        b.add_beveled_box("Metal_Brass", 10.8, 31.0, cz, 1.2, 22.0, 4.2, bevel=0.12)
        b.add_cylinder("Metal_Silver", 11.5, 38.0, cz, 1.3, 1.3, 1.4, axis="x", segs=12)
    # Internal LED_Coil indicator
    b.add_cylinder("LED_Coil", 10.5, 49.0, 9.5, 2.0, 1.8, 3.4, axis="y", segs=16, bevel1=0.45)

    # Beveled crystal polycarbonate cover shell (Cover_Clear)
    b.add_beveled_box("Cover_Clear", 0, 35.6, 0, W, 40.9, D, bevel=1.8)
    # Top pinout label decal quad at y = 56.05
    b.add_quad(
        "Relay8P_TopLabel",
        (-13.5, 56.05, 13.5), (13.5, 56.05, 13.5), (13.5, 56.05, -13.5), (-13.5, 56.05, -13.5),
        (0, 1, 0), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    return b.export_glb(os.path.join(OUT_DIR, "relay_8p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 10. 8-Pin Flicker Relay FR (40.0 x 62.23 x 48.0 mm)
# ---------------------------------------------------------------------------
def build_flicker_relay_8p():
    b = Tier1Builder("flickerRelay_8p")
    W, H, D = 40.0, 62.23, 48.0

    # High-DPI 0-10s Flicker Relay Faceplate
    img = Image.new("RGB", (1024, 1024), (222, 226, 228))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([20, 20, 1004, 1004], outline=(42, 46, 54), width=8)
    dr.rectangle([38, 38, 986, 175], fill=(214, 96, 22))
    dr.text((70, 62), "FLICKER RELAY  FR", fill=(250, 250, 252), font=load_font(64, True))
    dr.text((88, 212), "PWR           FLICKER", fill=(28, 32, 38), font=load_font(40, True))
    cx, cy = 512, 545
    dr.ellipse([cx - 210, cy - 210, cx + 210, cy + 210], fill=(246, 248, 250), outline=(42, 46, 54), width=8)
    dh.ellipse([cx - 210, cy - 210, cx + 210, cy + 210], outline=190, width=8)
    for k in range(11):
        ang = math.radians(-225 + k * 27)
        dr.line([(cx + 155 * math.cos(ang), cy + 155 * math.sin(ang)),
                 (cx + 195 * math.cos(ang), cy + 195 * math.sin(ang))], fill=(24, 28, 34), width=8)
    dr.text((130, 815), "2-7:COIL   8-5:NC   8-6:NO", fill=(28, 34, 44), font=load_font(42, True))
    dr.text((345, 895), "0 - 10 SEC", fill=(196, 78, 18), font=load_font(48, True))
    b.set_textured_material("Flicker_Faceplate", img, height_img=h_img, default_rough=0.38, default_metal=0.04, normal_strength=1.6)

    # Octal plug base & 8 circular silver pins (y = 0 .. 11)
    b.add_cylinder("Plastic_Black", 0, 5.2, 0, 4.4, 4.4, 10.4, axis="y", segs=20, bevel0=0.4)
    for k in range(8):
        ang = 2.0 * math.pi * k / 8.0 + math.pi / 8.0
        b.add_cylinder("Metal_Silver", 9.6 * math.cos(ang), 4.4, 9.6 * math.sin(ang), 1.15, 1.05, 8.8, axis="y", segs=12, bevel0=0.2)
    b.add_beveled_box("Plastic_Black", 0, 11.5, 0, W - 2.0, 5.0, D - 2.0, bevel=0.6)
    # Main beveled light-gray DIN housing (y = 14 .. 57.5)
    b.add_beveled_box("Plastic_LightGray", 0, 35.75, 0, W, 43.5, D, bevel=1.3)
    # Crisp planar faceplate at y = 57.55
    b.add_quad(
        "Flicker_Faceplate",
        (-18.2, 57.55, 22.0), (18.2, 57.55, 22.0), (18.2, 57.55, -22.0), (-18.2, 57.55, -22.0),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # Stepped knurled orange timing dial + white pointer bar (y = 57.5 .. 62.23)
    b.add_knurled_cylinder("Plastic_Orange", 0, 59.7, 1.5, 7.6, 4.2, axis="y", teeth=24, depth=0.28)
    b.add_beveled_box("Plastic_White", 0, 62.0, -1.0, 1.5, 0.45, 7.2, bevel=0.1)
    # PWR & FLICKER LEDs
    b.add_cylinder("LED_Power",   -9.5, 58.6, -12.5, 2.0, 1.8, 2.0, axis="y", segs=18, bevel1=0.45)
    b.add_cylinder("LED_Flicker",  9.5, 58.6, -12.5, 2.0, 1.8, 2.0, axis="y", segs=18, bevel1=0.45)
    return b.export_glb(os.path.join(OUT_DIR, "flickerRelay_8p.glb"), target_size=(W, H, D))


def main():
    builders = [
        ("breaker", build_breaker),
        ("contactor", build_contactor),
        ("thermalRelay", build_thermal_relay),
        ("timer", build_timer),
        ("pilotLamp", build_pilot_lamp),
        ("alarm", build_alarm),
        ("mccb_3p", build_mccb_3p),
        ("eocr_12p", build_eocr_12p),
        ("relay_8p", build_relay_8p),
        ("flickerRelay_8p", build_flicker_relay_8p),
    ]
    print("=== Wave 4A Tier-1 Upgrade (10 files) ===")
    for label, fn in builders:
        info = fn()
        print(f"  [OK] {info['file']:22s} {info['kb']:6.1f} KB | tris={info['tris']:5d} | mats={info['mats']} | imgs={info['imgs']} | dims={info['dims']}")


if __name__ == "__main__":
    main()

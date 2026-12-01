"""
Wave 2 Tier-1 Upgrade: 14 Switches, Relays, Terminals & Breadboard GLB Models
into voltaic-project/public/models/:
  1. pushButton.glb          (6.2 x 8.3 x 6.2 mm)
  2. pushButton_tactile.glb  (12.0 x 10.63 x 13.54 mm)
  3. slideSwitch.glb         (8.59 x 3.71 x 9.5 mm)
  4. toggleSwitch.glb        (13.2 x 12.0 x 33.54 mm)  [glb-model.jsx: Metal_Silver z < -4.5 lever]
  5. potentiometer.glb       (24.5 x 18.3 x 16.0 mm)   [glb-model.jsx: Metal_Silver knob @ (-4.25, 6.4, 0)]
  6. selectorSwitch.glb      (30.0 x 58.85 x 29.0 mm)  [glb-model.jsx: knob y >= 46.49]
  7. selectorSwitch_pcb.glb  (12.7 x 10.26 x 8.1 mm)
  8. emergencyStop.glb       (40.43 x 40.44 x 70.39 mm)
  9. limitSwitch.glb         (33.7 x 71.0 x 18.1 mm)
 10. relay.glb               (22.61 x 36.58 x 15.27 mm)
 11. terminalBlock.glb       (9.8 x 13.0 x 7.3 mm)
 12. terminalBlock_3p.glb    (10.5 x 13.75 x 7.6 mm)
 13. breadboard.glb          (83.0 x 8.5 x 55.78 mm)
 14. breadboard_link.glb     (9.69 x 10.68 x 4.87 mm)
"""

import math
import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tier1_pbr_core import Tier1Builder, load_font

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"


# ---------------------------------------------------------------------------
# 1. 6x6mm Tactile Push Button (6.2 x 8.3 x 6.2 mm)
# ---------------------------------------------------------------------------
def build_push_button():
    b = Tier1Builder("pushButton")
    # Black PBT lower switch housing (y = 1.6..4.8)
    b.add_beveled_box("Plastic_Black", 0, 3.2, 0, 6.0, 3.2, 6.0, bevel=0.3)
    # Brushed stamped stainless steel cover plate (y = 4.8..5.35)
    b.add_beveled_box("Metal_Silver", 0, 5.08, 0, 6.2, 0.56, 6.2, bevel=0.14)
    # 4 corner heat-staked black plastic rivets
    for sx in (-2.25, 2.25):
        for sz in (-2.25, 2.25):
            b.add_cylinder("Plastic_Black", sx, 5.45, sz, 0.52, 0.45, 0.35, axis="y", segs=12, bevel1=0.1)
    # Raised central boss & chamfered red plunger stem (y = 5.35..8.30)
    b.add_cylinder("Plastic_Red", 0, 6.82, 0, 1.75, 1.65, 2.95, axis="y", segs=24, bevel1=0.28)
    b.add_ring("Plastic_Red", 0, 5.65, 0, 1.70, 2.05, 0.45, axis="y", segs=24)
    # 4 gull-wing silver PCB legs (touching Y=0 at x=+-2.5)
    for sx in (-1, 1):
        for sz in (-2.1, 2.1):
            pts = [
                (sx * 2.9, 2.2, sz),
                (sx * 2.7, 1.2, sz),
                (sx * 2.5, 0.18, sz),
            ]
            b.add_tube_path("Metal_Silver", pts, r=0.22, segs=6)
    return b.export_glb(os.path.join(OUT_DIR, "pushButton.glb"), target_size=(6.2, 8.3, 6.2))


# ---------------------------------------------------------------------------
# 2. 12x12mm Square Cap Tactile Switch (12.0 x 10.63 x 13.54 mm)
# ---------------------------------------------------------------------------
def build_push_button_tactile():
    b = Tier1Builder("pushButton_tactile")
    # Black lower housing (12 x 4.2 x 12 mm, y = 2.0..6.2)
    b.add_beveled_box("Plastic_Black", 0, 4.1, 0, 12.0, 4.2, 12.0, bevel=0.45)
    # Stamped metal top plate + 4 corner rivets
    b.add_beveled_box("Metal_Silver", 0, 6.45, 0, 11.8, 0.55, 11.8, bevel=0.18)
    for sx in (-4.4, 4.4):
        for sz in (-4.4, 4.4):
            b.add_cylinder("Plastic_Black", sx, 6.85, sz, 0.95, 0.85, 0.45, axis="y", segs=14, bevel1=0.12)
    # Sculpted square red keycap with beveled top & slight dimple rim (y = 6.9..10.63)
    b.add_beveled_box("Plastic_Red", 0, 8.76, 0, 8.8, 3.73, 8.8, bevel=0.65)
    b.add_beveled_box("Plastic_Red", 0, 10.45, 0, 6.6, 0.36, 6.6, bevel=0.15)
    # 4 sturdy PCB pins at (+-2.628, 0, +-6.33)
    for sx in (-2.628, 2.628):
        for sz in (-1, 1):
            pts = [
                (sx, 3.2, sz * 5.8),
                (sx, 2.5, sz * 6.33),
                (sx, 0.2, sz * 6.33),
            ]
            b.add_tube_path("Metal_Silver", pts, r=0.38, segs=8)
    return b.export_glb(os.path.join(OUT_DIR, "pushButton_tactile.glb"), target_size=(12.0, 10.63, 13.54))


# ---------------------------------------------------------------------------
# 3. SS12D00 Slide Switch (8.59 x 3.71 x 9.5 mm)
# ---------------------------------------------------------------------------
def build_slide_switch():
    b = Tier1Builder("slideSwitch")
    # Phenolic black base (8.4 x 1.2 x 4.4 mm, z in [-4.75..-0.35])
    b.add_beveled_box("Plastic_Black", 0, 0.65, -2.55, 8.4, 1.3, 4.4, bevel=0.18)
    # Stamped brushed steel shell with side mounting tabs
    b.add_beveled_box("Metal_Silver", 0, 2.10, -2.55, 8.59, 2.75, 4.4, bevel=0.22)
    # Ribbed black sliding actuator protruding toward +Z (z = -0.5..+4.75)
    b.add_beveled_box("Plastic_Black", -1.4, 1.85, 2.15, 2.2, 2.2, 5.2, bevel=0.22)
    for rz in (0.4, 1.4, 2.4, 3.4, 4.2):
        b.add_box("Plastic_Black", -1.4, 3.00, rz, 2.0, 0.25, 0.38)
    # 3 silver pins on bottom/back
    for px in (-2.54, 0.0, 2.54):
        b.add_beveled_box("Metal_Silver", px, 0.30, -3.5, 0.65, 0.60, 2.2, bevel=0.06)
    return b.export_glb(os.path.join(OUT_DIR, "slideSwitch.glb"), target_size=(8.59, 3.71, 9.5))


# ---------------------------------------------------------------------------
# 4. MTS-102 Toggle Switch (13.2 x 12.0 x 33.54 mm)
#    CRITICAL: Metal_Silver lever at z < -4.5 for glb-model.jsx toggle pivot!
# ---------------------------------------------------------------------------
def build_toggle_switch():
    b = Tier1Builder("toggleSwitch")
    b.set_material_style("Metal_Silver", "lathed_metal")
    cy = 6.0
    # Blue phenolic rectangular switch body (z in [2.2 .. 12.6])
    b.add_beveled_box("Plastic_Blue", 0, cy, 7.4, 13.2, 11.8, 10.4, bevel=0.7)
    # Rear silver mounting flange & 3 SPDT solder lugs at z = 12.6..16.77
    b.add_beveled_box("Metal_Silver", 0, cy, 2.0, 12.8, 11.4, 1.0, bevel=0.2)
    for px in (-4.7, 0.0, 4.7):
        b.add_beveled_box("Metal_Silver", px, cy, 14.7, 1.7, 0.55, 4.15, bevel=0.08)
        b.add_ring("Metal_Silver", px, cy, 16.0, 0.35, 0.85, 0.58, axis="y", segs=12)

    # Threaded mounting bushing & hex locknut (strictly at z >= -4.4 so glb-model.jsx doesn't tilt it!)
    b.add_cylinder("Metal_Silver", 0, cy, -1.35, 3.0, 3.0, 6.1, axis="z", segs=24, bevel0=0.25)
    b.add_hex_nut("Metal_Silver", 0, cy, -2.5, 4.6, 3.0, 1.9, axis="z")
    b.add_ring("Metal_Silver", 0, cy, -0.9, 3.0, 4.8, 0.6, axis="z", segs=24)

    # Tapered chrome conical bat lever strictly at z in [-16.77 .. -4.65] (< -4.5!)
    prof = [
        (-4.65, 1.15), (-5.2, 1.25), (-14.6, 1.85),
        (-15.5, 1.90), (-16.2, 1.55), (-16.65, 0.85), (-16.77, 0.0),
    ]
    b.add_lathe("Metal_Silver", 0, cy, 0.0, prof, axis="z", segs=24)
    return b.export_glb(os.path.join(OUT_DIR, "toggleSwitch.glb"), target_size=(13.2, 12.0, 33.54))


# ---------------------------------------------------------------------------
# 5. WH148 Rotary Potentiometer (24.5 x 18.3 x 16.0 mm)
#    CRITICAL: Metal_Silver is rotated around [-4.25, 6.4, 0] in glb-model.jsx!
#    So ONLY the knurled shaft uses Metal_Silver; body/collar/pins use Metal_Brass & Plastic_Blue.
# ---------------------------------------------------------------------------
def build_potentiometer():
    b = Tier1Builder("potentiometer")
    b.set_material_style("Metal_Brass", "threaded_metal")
    b.set_material_style("Metal_Silver", "knurl_metal")

    sx, sz = -4.25, 0.0  # Exact knob center expected by circuit-lab-vr/src/glb-model.jsx!
    # Cylindrical blue housing base (r=8.0, y=0..6.4)
    b.add_cylinder("Plastic_Blue", sx, 3.2, sz, 8.0, 8.0, 6.4, axis="y", segs=32, bevel0=0.45, bevel1=0.45)
    # Phenolic terminal wafer extending toward +X to x=+8.2
    b.add_beveled_box("Plastic_Blue", 3.6, 1.8, 0.0, 9.5, 2.2, 13.6, bevel=0.35)
    # Brass threaded mounting bushing & hex nut (y = 6.4 .. 11.4)
    b.add_cylinder("Metal_Brass", sx, 8.9, sz, 3.6, 3.6, 5.0, axis="y", segs=24, bevel1=0.25)
    b.add_hex_nut("Metal_Brass", sx, 8.0, sz, 5.6, 3.6, 2.0, axis="y")
    b.add_ring("Metal_Brass", sx, 6.65, sz, 3.6, 5.9, 0.5, axis="y", segs=24)

    # Knurled Metal_Silver split shaft strictly centered at (sx=-4.25, sz=0), y = 11.2 .. 18.3
    b.add_cylinder("Metal_Silver", sx, 12.6, sz, 2.95, 2.95, 2.8, axis="y", segs=24)
    b.add_knurled_cylinder("Metal_Silver", sx, 16.0, sz, 3.0, 4.6, axis="y", teeth=20, depth=0.22)
    # Top split-shaft chamfered half-cylinders (classic WH148 split slot)
    b.add_beveled_box("Metal_Silver", sx, 18.0, sz - 1.3, 4.8, 0.6, 1.5, bevel=0.15)
    b.add_beveled_box("Metal_Silver", sx, 18.0, sz + 1.3, 4.8, 0.6, 1.5, bevel=0.15)

    # 3 brass solder terminals reaching x = +12.25, y = 0.85, z = -5, 0, +5
    for pz in (-5.0, 0.0, 5.0):
        b.add_beveled_box("Metal_Brass", 9.8, 0.85, pz, 4.9, 0.65, 1.8, bevel=0.1)
        b.add_ring("Metal_Brass", 11.5, 0.85, pz, 0.38, 0.88, 0.68, axis="y", segs=12)

    return b.export_glb(os.path.join(OUT_DIR, "potentiometer.glb"), target_size=(24.5, 18.3, 16.0))


# ---------------------------------------------------------------------------
# 6. Ø22mm 3-Position Rotary Selector Switch (30.0 x 58.85 x 29.0 mm)
#    CRITICAL: glb-model.jsx rotates Plastic_Black/Plastic_White with y >= 46.49!
# ---------------------------------------------------------------------------
def build_selector_switch():
    b = Tier1Builder("selectorSwitch")
    b.set_material_style("Metal_Silver", "threaded_metal")

    # Legend plate artwork ("MAN   0   AUTO") on DarkGray top bezel
    img = Image.new("RGB", (512, 512), (42, 46, 52))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.ellipse([26, 26, 486, 486], outline=(180, 186, 196), width=8)
    dh.ellipse([26, 26, 486, 486], outline=180, width=8)
    dr.text((70, 58), "MAN", fill=(235, 238, 242), font=load_font(44, True))
    dr.text((240, 26), "0", fill=(235, 238, 242), font=load_font(46, True))
    dr.text((340, 58), "AUTO", fill=(235, 238, 242), font=load_font(44, True))
    b.set_textured_material("Plastic_DarkGray", img, height_img=h_img, default_rough=0.42, default_metal=0.05, normal_strength=1.6, pbr_size=(256, 256))

    # Rear contact block (y = 2.0..28.5, solid DarkGray swatch so label only appears on top bezel!)
    b.set_flat_uv((0.01, 0.01))
    b.add_beveled_box("Plastic_DarkGray", 0, 15.2, 0, 28.0, 26.4, 24.0, bevel=0.9)
    b.set_flat_uv(None)
    # 3 bottom brass/silver screw terminals at x = -8, 0, +8, y = 0..2.2
    for px in (-8.0, 0.0, 8.0):
        b.add_beveled_box("Metal_Silver", px, 1.2, 0, 4.4, 2.4, 5.2, bevel=0.2)
        b.add_combo_screw("Metal_Silver", px, 7.5, 11.8, r_head=2.2, h_head=1.8, axis="z", drive="phillips")
        b.add_combo_screw("Metal_Silver", px, 7.5, -11.8, r_head=2.2, h_head=1.8, axis="z", drive="phillips", sign=-1.0)

    # Threaded M22 barrel + hex locknut + brushed bezel collar (y = 28.5 .. 46.2)
    b.add_cylinder("Metal_Silver", 0, 35.5, 0, 11.0, 11.0, 14.0, axis="y", segs=32)
    b.add_hex_nut("Plastic_DarkGray", 0, 34.0, 0, 15.0, 11.0, 4.8, axis="y")
    b.add_cylinder("Metal_Silver", 0, 44.3, 0, 14.8, 14.2, 3.8, axis="y", segs=36, bevel0=0.4, bevel1=0.6)
    # Legend top disc at y = 46.22 (below 46.49!)
    b.add_cylinder("Plastic_DarkGray", 0, 46.05, 0, 14.0, 13.8, 0.35, axis="y", segs=36)

    # ROTATABLE KNOB strictly at y >= 46.55 (matches glb-model.jsx y >= 46.49 predicate!)
    b.add_knurled_cylinder("Plastic_Black", 0, 48.8, 0, 11.2, 4.4, axis="y", teeth=28, depth=0.32)
    # Ergonomic sculpted thumb handle bar rising to y = 58.85
    b.add_beveled_box("Plastic_Black", 0, 54.4, 0, 7.4, 8.8, 25.0, bevel=1.4)
    # Crisp white pointer bar on top of handle
    b.add_beveled_box("Plastic_White", 0, 58.55, -2.5, 2.2, 0.6, 16.5, bevel=0.15)
    return b.export_glb(os.path.join(OUT_DIR, "selectorSwitch.glb"), target_size=(30.0, 58.85, 29.0))


# ---------------------------------------------------------------------------
# 7. PCB Selector Switch (12.7 x 10.26 x 8.1 mm)
# ---------------------------------------------------------------------------
def build_selector_switch_pcb():
    b = Tier1Builder("selectorSwitch_pcb")
    b.add_beveled_box("Metal_Silver", 0, 4.8, 0, 12.7, 5.2, 7.6, bevel=0.3)
    b.add_beveled_box("Plastic_Black", 0, 2.6, 0, 11.8, 1.4, 7.2, bevel=0.18)
    # Ribbed top actuator knob (y = 7.4..10.26)
    b.add_beveled_box("Plastic_Black", -1.6, 8.83, 0, 3.6, 2.86, 4.4, bevel=0.25)
    for rx in (-2.8, -2.0, -1.2, -0.4):
        b.add_box("Plastic_Black", rx, 10.20, 0, 0.35, 0.14, 3.8)
    # 6 PCB pins (2 rows x 3 cols)
    for px in (-2.54, 0.0, 2.54):
        for pz in (-1.9, 1.9):
            b.add_beveled_box("Metal_Silver", px, 1.0, pz, 0.65, 2.0, 0.45, bevel=0.06)
    return b.export_glb(os.path.join(OUT_DIR, "selectorSwitch_pcb.glb"), target_size=(12.7, 10.26, 8.1))


# ---------------------------------------------------------------------------
# 8. Emergency Stop Mushroom Switch (40.43 x 40.44 x 70.39 mm, along Z)
# ---------------------------------------------------------------------------
def build_emergency_stop():
    b = Tier1Builder("emergencyStop")
    # Red mushroom head top graphic with curved white turn-to-release arrows
    red_img = Image.new("RGB", (512, 512), (218, 28, 28))
    red_h = Image.new("L", (512, 512), 128)
    rd = ImageDraw.Draw(red_img)
    rh = ImageDraw.Draw(red_h)
    for ang_start in (20, 140, 260):
        rd.arc([92, 92, 420, 420], ang_start, ang_start + 70, fill=(248, 248, 248), width=18)
        rh.arc([92, 92, 420, 420], ang_start, ang_start + 70, fill=195, width=18)
    rd.ellipse([214, 214, 298, 298], outline=(245, 245, 245), width=8)
    b.set_textured_material("Plastic_Red", red_img, height_img=red_h, default_rough=0.30, default_metal=0.04, normal_strength=1.8, pbr_size=(256, 256))

    # Yellow collar ring graphic ("EMERGENCY STOP")
    yel_img = Image.new("RGB", (512, 512), (242, 196, 24))
    yd = ImageDraw.Draw(yel_img)
    yd.ellipse([14, 14, 498, 498], outline=(24, 24, 26), width=10)
    yd.text((100, 44), "EMERGENCY", fill=(22, 22, 24), font=load_font(48, True))
    yd.text((185, 412), "STOP", fill=(22, 22, 24), font=load_font(52, True))
    b.set_textured_material("Plastic_Yellow", yel_img, default_rough=0.34, default_metal=0.04, normal_strength=1.2, pbr_size=(256, 256))

    cy = 20.22
    # Rear contact block (z in [-35.2 .. -5.0])
    b.add_beveled_box("Plastic_Black", 0, cy, -20.0, 29.0, 28.0, 28.5, bevel=1.0)
    # 2 side screw terminals at z = -33.0, x = +-10.0
    for px in (-10.0, 10.0):
        b.add_beveled_box("Metal_Silver", px, 12.7, -33.2, 5.2, 5.2, 3.8, bevel=0.25)
        b.add_combo_screw("Metal_Silver", px, cy + 12.5, -24.0, r_head=2.6, h_head=2.0, axis="y", drive="phillips")
        b.add_combo_screw("Metal_Silver", px, cy - 12.5, -24.0, r_head=2.6, h_head=2.0, axis="y", drive="phillips", sign=-1.0)
    # M22 mounting barrel & yellow legend bezel flange (z = -5.5..+14.0)
    b.add_cylinder("Plastic_Black", 0, cy, 1.5, 11.2, 11.2, 13.5, axis="z", segs=28)
    b.add_hex_nut("Plastic_Black", 0, cy, -1.5, 15.2, 11.2, 4.5, axis="z")
    b.add_cylinder("Plastic_Yellow", 0, cy, 11.0, 19.6, 19.2, 5.6, axis="z", segs=36, bevel0=0.6, bevel1=0.6)
    # Neck stem + iconic sculpted red mushroom head (z = +14.0 .. +35.195)
    b.add_cylinder("Plastic_Red", 0, cy, 18.0, 8.2, 9.4, 9.0, axis="z", segs=28)
    prof = [
        (21.5, 9.6), (23.2, 18.2), (25.5, 20.2), (30.5, 20.2),
        (33.2, 18.8), (34.6, 14.8), (35.19, 8.5), (35.19, 0.0),
    ]
    b.add_lathe("Plastic_Red", 0, cy, 0.0, prof, axis="z", segs=36)
    # Planar arrow graphic disc on mushroom front face (z = +35.2)
    segs = 32
    r_f = 16.5
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + 1) / segs
        c0, s0, c1, s1 = math.cos(a0), math.sin(a0), math.cos(a1), math.sin(a1)
        b.add_tri(
            "Plastic_Red",
            (0, cy, 35.20), (r_f * c0, cy + r_f * s0, 35.20), (r_f * c1, cy + r_f * s1, 35.20),
            (0, 0, 1), (0, 0, 1), (0, 0, 1),
            (0.5, 0.5), (0.5 + 0.5 * c0, 0.5 - 0.5 * s0), (0.5 + 0.5 * c1, 0.5 - 0.5 * s1),
        )
    return b.export_glb(os.path.join(OUT_DIR, "emergencyStop.glb"), target_size=(40.43, 40.44, 70.39))


# ---------------------------------------------------------------------------
# 9. Roller Lever Limit Switch (33.7 x 71.0 x 18.1 mm)
# ---------------------------------------------------------------------------
def build_limit_switch():
    b = Tier1Builder("limitSwitch")
    # Engraved die-cast blue body nameplate texture
    img = Image.new("RGB", (512, 512), (24, 92, 188))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([42, 60, 470, 452], fill=(22, 26, 32), outline=(210, 216, 224), width=6)
    dh.rectangle([42, 60, 470, 452], fill=160, outline=200, width=6)
    dr.text((78, 92), "ME-8108", fill=(242, 244, 248), font=load_font(62, True))
    dr.text((78, 178), "LIMIT SWITCH", fill=(165, 205, 248), font=load_font(40, True))
    dr.text((78, 248), "5A 250VAC  1NO+1NC", fill=(215, 220, 228), font=load_font(32, False))
    dr.text((78, 308), "IP65  COM · NO · NC", fill=(180, 190, 202), font=load_font(30, False))
    b.set_textured_material("Plastic_Blue", img, height_img=h_img, default_rough=0.38, default_metal=0.14, normal_strength=1.8, pbr_size=(256, 256))

    # Main die-cast blue enclosure (solid blue swatch on sides; nameplate on front quad only)
    bx = -2.65
    b.set_flat_uv((0.01, 0.01))
    b.add_beveled_box("Plastic_Blue", bx, 23.0, 0, 25.5, 40.0, 17.6, bevel=1.2)
    b.set_flat_uv(None)
    # Crisp front nameplate quad
    b.add_quad(
        "Plastic_Blue",
        (bx - 10.5, 6.5, 8.85), (bx + 10.5, 6.5, 8.85), (bx + 10.5, 39.5, 8.85), (bx - 10.5, 39.5, 8.85),
        (0, 0, 1), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    # 4 corner cover screws
    for dx in (-9.6, 9.6):
        for dy in (6.5, 39.5):
            b.add_combo_screw("Metal_Silver", bx + dx, dy, 8.95, r_head=1.4, h_head=1.0, axis="z", drive="phillips")
    # Bottom conduit gland collar & 3 terminals at x = -10.15, -2.65, +4.85
    b.add_cylinder("Plastic_Black", bx, 2.2, 0, 5.6, 6.2, 2.4, axis="y", segs=20)
    for tx in (-10.15, -2.65, 4.85):
        b.add_cylinder("Metal_Silver", tx, 1.5, 0, 1.1, 1.0, 3.0, axis="y", segs=12, bevel0=0.2)

    # Metal rotary turret head (y = 43.0..56.0)
    b.add_beveled_box("Metal_Silver", bx, 49.5, 0, 24.0, 13.0, 16.5, bevel=1.0)
    b.add_cylinder("Metal_Silver", bx, 49.8, 9.0, 5.2, 4.8, 3.2, axis="z", segs=24, bevel1=0.3)
    # Brass clamping nut & angled steel lever arm reaching (+12.5, 65.5)
    b.add_hex_nut("Metal_Brass", bx, 49.8, 10.9, 3.4, 1.6, 1.8, axis="z")
    b.add_tube_path("Metal_Silver", [(bx, 49.8, 10.6), (bx + 6.5, 57.5, 10.6), (10.5, 64.5, 10.6)], r=1.5, segs=10)
    # Grooved rubber/nylon roller wheel on brass axle pin (top at y = 71.0)
    b.add_cylinder("Metal_Brass", 10.5, 64.5, 9.4, 2.1, 2.1, 6.2, axis="z", segs=18, bevel0=0.2, bevel1=0.2)
    b.add_cylinder("Plastic_Black", 10.5, 64.5, 5.2, 6.3, 6.3, 4.8, axis="z", segs=28, bevel0=0.6, bevel1=0.6)
    b.add_ring("Metal_Brass", 10.5, 64.5, 5.2, 2.0, 3.2, 5.0, axis="z", segs=20)
    return b.export_glb(os.path.join(OUT_DIR, "limitSwitch.glb"), target_size=(33.7, 71.0, 18.1))


# ---------------------------------------------------------------------------
# 10. Automotive / PCB Blue Relay (22.61 x 36.58 x 15.27 mm)
# ---------------------------------------------------------------------------
def build_relay():
    b = Tier1Builder("relay")
    # Crisp Songle-style top silkscreen schematic & rating print (512x512)
    img = Image.new("RGB", (512, 512), (18, 92, 188))
    h_img = Image.new("L", (512, 512), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([22, 22, 490, 490], outline=(235, 240, 248), width=6)
    dr.text((48, 46), "VOLTAIC", fill=(245, 248, 252), font=load_font(56, True))
    dr.text((48, 122), "SRD-12VDC-SL-C", fill=(235, 242, 252), font=load_font(40, True))
    dr.text((48, 188), "10A 250VAC  10A 30VDC", fill=(220, 232, 248), font=load_font(30, False))
    dr.text((48, 238), "COIL: 12VDC  400 OHM", fill=(215, 228, 245), font=load_font(28, False))
    # Internal schematic diagram box
    dr.rectangle([60, 305, 180, 445], outline=(240, 245, 252), width=6)
    dr.line([(60, 445), (180, 305)], fill=(240, 245, 252), width=5)
    dr.text((92, 452), "COIL", fill=(235, 240, 248), font=load_font(26, True))
    dr.line([(260, 375), (345, 375), (425, 330)], fill=(240, 245, 252), width=6)
    dr.ellipse([420, 320, 444, 344], fill=(240, 245, 252))
    dr.ellipse([420, 404, 444, 428], outline=(240, 245, 252), width=5)
    dr.text((260, 445), "COM   NO / NC", fill=(235, 240, 248), font=load_font(26, True))
    dh.rectangle([22, 22, 490, 490], outline=170, width=6)
    b.set_textured_material("Plastic_Blue", img, height_img=h_img, default_rough=0.34, default_metal=0.05, normal_strength=1.5, pbr_size=(256, 256))

    # Beveled blue relay housing (solid blue swatch on sides; crisp silkscreen on top face only!)
    b.set_flat_uv((0.01, 0.01))
    b.add_beveled_box("Plastic_Blue", 0, 21.04, 0, 22.61, 31.08, 15.27, bevel=1.1)
    b.set_flat_uv(None)
    # Crisp planar silkscreen top face
    b.add_quad(
        "Plastic_Blue",
        (-10.1, 36.59, 6.4), (10.1, 36.59, 6.4), (10.1, 36.59, -6.4), (-10.1, 36.59, -6.4),
        (0, 1, 0), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    # 5 bottom solder pins matching VR pins (+-8.128, 0, +-3.95) & center COM
    for px, pz in [(-8.128, -3.95), (8.128, -3.95), (-8.128, 3.924), (8.128, 3.924), (0.0, 0.0)]:
        b.add_beveled_box("Metal_Silver", px, 2.8, pz, 1.35, 5.6, 0.65, bevel=0.12)
    return b.export_glb(os.path.join(OUT_DIR, "relay.glb"), target_size=(22.61, 36.58, 15.27))


# ---------------------------------------------------------------------------
# 11 & 12. PCB Screw Terminal Blocks (2P Blue & 3P Green)
# ---------------------------------------------------------------------------
def build_pcb_terminal(poles, body_mat, out_name, target_size):
    b = Tier1Builder(out_name.replace(".glb", ""))
    W, H, D = target_size
    body_h = H - 3.2
    # Main beveled PBT block (y = 3.2 .. H)
    b.add_beveled_box(body_mat, 0, 3.2 + body_h * 0.5, 0, W, body_h, D, bevel=0.45)
    # Side interlocking dovetail key on +X
    b.add_beveled_box(body_mat, W * 0.5 + 0.1, 3.2 + body_h * 0.5, 0, 0.45, body_h * 0.65, 2.0, bevel=0.1)

    pitch = (W - 1.6) / poles
    for i in range(poles):
        px = -0.5 * (W - 1.6) + pitch * (i + 0.5)
        # Top recessed screw well & slotted silver screw
        b.add_combo_screw("Metal_Silver", px, H - 0.7, 0.0, r_head=min(1.5, pitch * 0.36), h_head=1.2, axis="y", drive="slot")
        # Front wire-entry metal clamp cage mouth (+Z)
        b.add_beveled_box("Metal_Silver", px, 3.2 + body_h * 0.36, D * 0.46, pitch * 0.62, 3.2, 0.9, bevel=0.12)
        # Bottom PCB solder pin (y = 0 .. 3.4)
        b.add_beveled_box("Metal_Silver", px, 1.7, 0.0, 0.95, 3.4, 0.65, bevel=0.1)
    return b.export_glb(os.path.join(OUT_DIR, out_name), target_size=target_size)


# ---------------------------------------------------------------------------
# 13. 400-Tie-Point Half Breadboard (83.0 x 8.5 x 55.78 mm)
# ---------------------------------------------------------------------------
def build_breadboard():
    b = Tier1Builder("breadboard")
    # High-res 1024x1024 Breadboard Top Silkscreen + Deep Socket Hole Height/Normal/ORM!
    W_px, H_px = 1024, 1024
    img = Image.new("RGB", (W_px, H_px), (238, 236, 228))
    h_img = Image.new("L", (W_px, H_px), 215)
    r_img = Image.new("L", (W_px, H_px), 92)
    m_img = Image.new("L", (W_px, H_px), 10)

    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    drr = ImageDraw.Draw(r_img)
    drm = ImageDraw.Draw(m_img)

    # Power rail lines (top: red + / blue -, bottom: red + / blue -)
    dr.rectangle([42, 42, 982, 50], fill=(215, 42, 42))
    dr.rectangle([42, 186, 982, 194], fill=(32, 92, 205))
    dr.rectangle([42, 830, 982, 838], fill=(215, 42, 42))
    dr.rectangle([42, 974, 982, 982], fill=(32, 92, 205))

    f_sgn = load_font(34, True)
    f_lbl = load_font(22, True)
    dr.text((14, 58), "+", fill=(215, 42, 42), font=f_sgn)
    dr.text((18, 134), "-", fill=(32, 92, 205), font=f_sgn)
    dr.text((14, 848), "+", fill=(215, 42, 42), font=f_sgn)
    dr.text((18, 922), "-", fill=(32, 92, 205), font=f_sgn)
    dr.text((990, 58), "+", fill=(215, 42, 42), font=f_sgn)
    dr.text((994, 134), "-", fill=(32, 92, 205), font=f_sgn)

    # Central DIP gutter shadow in texture & heightmap
    dr.rectangle([0, 480, 1024, 544], fill=(216, 214, 206))
    dh.rectangle([0, 480, 1024, 544], fill=70)

    def draw_hole(cx, cy):
        # Chamfered white rim -> dark socket interior -> metallic spring clip glint at center
        s_out = 9
        s_in = 6
        dr.rectangle([cx - s_out, cy - s_out, cx + s_out, cy + s_out], fill=(185, 182, 174))
        dr.rectangle([cx - s_in, cy - s_in, cx + s_in, cy + s_in], fill=(24, 26, 30))
        dr.rectangle([cx - 2, cy - 4, cx + 2, cy + 4], fill=(155, 162, 172))
        dh.rectangle([cx - s_out, cy - s_out, cx + s_out, cy + s_out], fill=145)
        dh.rectangle([cx - s_in, cy - s_in, cx + s_in, cy + s_in], fill=18)
        drr.rectangle([cx - s_in, cy - s_in, cx + s_in, cy + s_in], fill=215)
        drm.rectangle([cx - 2, cy - 4, cx + 2, cy + 4], fill=220)

    # 30 columns (x from 64 to 960, pitch ~30.9 px)
    col_xs = [int(64 + i * 30.9) for i in range(30)]
    # Power bus holes: 5 groups of 5 holes (skip col gaps 0, 6, 12, 18, 24)
    bus_cols = [i for i in range(30) if (i % 6) != 5][:25]
    for ci in bus_cols:
        cx = int(82 + ci * 30.2)
        for cy in (84, 152, 872, 940):
            draw_hole(cx, cy)

    # Main 30x10 matrix (a..e above gutter, f..j below gutter)
    top_ys = [248, 294, 340, 386, 432]
    bot_ys = [592, 638, 684, 730, 776]
    for ci, cx in enumerate(col_xs):
        for cy in top_ys + bot_ys:
            draw_hole(cx, cy)
        num = ci + 1
        if num == 1 or num % 5 == 0:
            dr.text((cx - 10, 206), str(num), fill=(72, 76, 84), font=f_lbl)
            dr.text((cx - 10, 796), str(num), fill=(72, 76, 84), font=f_lbl)

    for lbl, cy in zip(["j", "i", "h", "g", "f"], top_ys):
        dr.text((22, cy - 11), lbl, fill=(72, 76, 84), font=f_lbl)
        dr.text((988, cy - 11), lbl, fill=(72, 76, 84), font=f_lbl)
    for lbl, cy in zip(["e", "d", "c", "b", "a"], bot_ys):
        dr.text((22, cy - 11), lbl, fill=(72, 76, 84), font=f_lbl)
        dr.text((988, cy - 11), lbl, fill=(72, 76, 84), font=f_lbl)

    b.set_textured_material("Breadboard_Body", img, height_img=h_img, rough_img=r_img, metal_img=m_img, normal_strength=3.0)

    # Sculpted chamfered ABS body split around recessed central DIP channel!
    # Sample spotless ivory corner swatch (0.005, 0.005) on side walls & dovetail tabs!
    b.set_flat_uv((0.005, 0.005))
    b.add_beveled_box("Breadboard_Body", 0, 3.1, 0, 82.0, 6.2, 54.8, bevel=0.65)
    # Upper two decks flanking central DIP trough (z in [-27.4..-1.8] and [+1.8..+27.4], y = 6.0..8.5)
    b.add_beveled_box("Breadboard_Body", 0, 7.25, -14.6, 82.0, 2.5, 25.6, bevel=0.35)
    b.add_beveled_box("Breadboard_Body", 0, 7.25,  14.6, 82.0, 2.5, 25.6, bevel=0.35)
    # Interlocking dovetail tabs on +X and +Z edges (authentic breadboard detail)
    for sz in (-16.0, 16.0):
        b.add_beveled_box("Breadboard_Body", 41.2, 4.2, sz, 1.0, 6.8, 4.2, bevel=0.2)
    for sx in (-22.0, 22.0):
        b.add_beveled_box("Breadboard_Body", sx, 4.2, 27.6, 4.2, 6.8, 1.0, bevel=0.2)
    b.set_flat_uv(None)

    # Crisp planar UV top decks (mapped cleanly to top/bottom halves of the 1024x1024 artwork!)
    b.add_quad(
        "Breadboard_Body",
        (-40.6, 8.51, -2.0), (40.6, 8.51, -2.0), (40.6, 8.51, -27.0), (-40.6, 8.51, -27.0),
        (0, 1, 0), (0.01, 0.465), (0.99, 0.465), (0.99, 0.01), (0.01, 0.01),
    )
    b.add_quad(
        "Breadboard_Body",
        (-40.6, 8.51, 27.0), (40.6, 8.51, 27.0), (40.6, 8.51, 2.0), (-40.6, 8.51, 2.0),
        (0, 1, 0), (0.01, 0.99), (0.99, 0.99), (0.99, 0.535), (0.01, 0.535),
    )
    return b.export_glb(os.path.join(OUT_DIR, "breadboard.glb"), target_size=(83.0, 8.5, 55.78))


# ---------------------------------------------------------------------------
# 14. Breadboard U-Jumper Link Clip (9.69 x 10.68 x 4.87 mm)
# ---------------------------------------------------------------------------
def build_breadboard_link():
    b = Tier1Builder("breadboard_link")
    # Sculpted insulated red jumper cap with ribbed grip sides
    b.add_beveled_box("Plastic_Red", 0, 7.6, 0, 9.69, 6.1, 4.87, bevel=0.65)
    for rx in (-3.0, -1.5, 0.0, 1.5, 3.0):
        b.add_beveled_box("Plastic_Red", rx, 7.6, 0, 0.55, 4.2, 5.0, bevel=0.12)
    # Dual chamfered tinned copper jumper legs (y = 0..4.8)
    for sx in (-2.54, 2.54):
        b.add_cylinder("Metal_Silver", sx, 2.4, 0, 0.42, 0.42, 4.8, axis="y", segs=14, bevel0=0.2)
    return b.export_glb(os.path.join(OUT_DIR, "breadboard_link.glb"), target_size=(9.69, 10.68, 4.87))


def main():
    builders = [
        ("pushButton", build_push_button),
        ("pushButton_tactile", build_push_button_tactile),
        ("slideSwitch", build_slide_switch),
        ("toggleSwitch", build_toggle_switch),
        ("potentiometer", build_potentiometer),
        ("selectorSwitch", build_selector_switch),
        ("selectorSwitch_pcb", build_selector_switch_pcb),
        ("emergencyStop", build_emergency_stop),
        ("limitSwitch", build_limit_switch),
        ("relay", build_relay),
        ("terminalBlock", lambda: build_pcb_terminal(2, "Plastic_Blue", "terminalBlock.glb", (9.8, 13.0, 7.3))),
        ("terminalBlock_3p", lambda: build_pcb_terminal(3, "Plastic_Green", "terminalBlock_3p.glb", (10.5, 13.75, 7.6))),
        ("breadboard", build_breadboard),
        ("breadboard_link", build_breadboard_link),
    ]
    print("=== Wave 2 Tier-1 Upgrade (14 files) ===")
    for label, fn in builders:
        info = fn()
        print(f"  [OK] {info['file']:24s} {info['kb']:6.1f} KB | tris={info['tris']:5d} | mats={info['mats']} | imgs={info['imgs']} | dims={info['dims']}")


if __name__ == "__main__":
    main()

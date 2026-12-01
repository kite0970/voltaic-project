"""
Wave 3 Tier-1 Upgrade: 4 Smart Door Lock Modules into voltaic-project/public/models/:
  1. mfrc522.glb     (60.0 x 6.5 x 40.0 mm)
  2. rfidCard.glb    (85.6 x 0.85 x 54.0 mm)
  3. keypad4x4.glb   (69.0 x 3.2 x 91.08 mm)
  4. lcd1602_i2c.glb (80.0 x 19.0 x 36.0 mm)   [Independent [0,1] UV LCD_Screen preserved!]
"""

import math
import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tier1_pbr_core import Tier1Builder, load_font

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"


# ---------------------------------------------------------------------------
# 1. MFRC522 13.56MHz RFID Reader Module (60.0 x 6.5 x 40.0 mm)
# ---------------------------------------------------------------------------
def build_mfrc522():
    b = Tier1Builder("mfrc522")
    W, H, D = 60.0, 6.5, 40.0

    # High-DPI 1024x1024 Blue PCB Top Artwork + Raised Copper Spiral Antenna Normal/ORM!
    img = Image.new("RGB", (1024, 1024), (16, 62, 146))
    h_img = Image.new("L", (1024, 1024), 115)
    r_img = Image.new("L", (1024, 1024), 92)
    m_img = Image.new("L", (1024, 1024), 22)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    drr = ImageDraw.Draw(r_img)
    drm = ImageDraw.Draw(m_img)

    # White silkscreen board perimeter
    dr.rounded_rectangle([14, 14, 1010, 1010], radius=34, outline=(228, 236, 246), width=5)

    # 13.56MHz 4-turn rectangular spiral copper antenna on right half (x in [460..975], y in [75..949])
    for turn in range(4):
        pad = turn * 32
        x0, y0 = 468 + pad, 78 + pad
        x1, y1 = 972 - pad, 946 - pad
        dr.rounded_rectangle([x0, y0, x1, y1], radius=max(10, 48 - turn * 8), outline=(44, 108, 210), width=15)
        dh.rounded_rectangle([x0, y0, x1, y1], radius=max(10, 48 - turn * 8), outline=210, width=15)
        drr.rounded_rectangle([x0, y0, x1, y1], radius=max(10, 48 - turn * 8), outline=64, width=15)
        drm.rounded_rectangle([x0, y0, x1, y1], radius=max(10, 48 - turn * 8), outline=95, width=15)

    # Contactless wave emblem inside antenna loop
    cx, cy = 720, 512
    for rr in (54, 104, 154):
        dr.arc([cx - rr, cy - rr, cx + rr, cy + rr], -42, 42, fill=(235, 242, 250), width=11)
        dr.arc([cx - rr, cy - rr, cx + rr, cy + rr], 138, 222, fill=(235, 242, 250), width=11)
    dr.text((590, 225), "RFID-RC522", fill=(242, 246, 252), font=load_font(44, True))
    dr.text((612, 748), "13.56 MHz", fill=(215, 228, 245), font=load_font(38, True))

    # Left 8-pin silkscreen labels (SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V)
    pins = ["SDA", "SCK", "MOSI", "MISO", "IRQ", "GND", "RST", "3.3V"]
    f_pin = load_font(28, True)
    for idx, pname in enumerate(pins):
        py = int(285 + idx * 65)
        dr.text((104, py - 14), pname, fill=(240, 244, 250), font=f_pin)
        # Gold annular pad ring at x=54
        dr.ellipse([34, py - 16, 74, py + 16], fill=(228, 184, 62), outline=(14, 34, 82), width=3)
        dh.ellipse([34, py - 16, 74, py + 16], fill=215)
        drm.ellipse([34, py - 16, 74, py + 16], fill=235)
        drr.ellipse([34, py - 16, 74, py + 16], fill=48)

    # 4 corner mounting hole gold annular rings
    for mx, my in [(68, 72), (68, 952), (432, 72), (432, 952)]:
        dr.ellipse([mx - 34, my - 34, mx + 34, my + 34], fill=(230, 186, 62))
        dr.ellipse([mx - 19, my - 19, mx + 19, my + 19], fill=(12, 16, 24))
        dh.ellipse([mx - 34, my - 34, mx + 34, my + 34], fill=215)
        dh.ellipse([mx - 19, my - 19, mx + 19, my + 19], fill=15)
        drm.ellipse([mx - 34, my - 34, mx + 34, my + 34], fill=235)

    # PCB routing traces between header and QFN IC
    for k in range(6):
        yy = 310 + k * 60
        dr.line([(76, yy), (210, yy), (260, 440 + k * 24)], fill=(40, 102, 202), width=7)
        dh.line([(76, yy), (210, yy), (260, 440 + k * 24)], fill=185, width=7)

    b.set_textured_material("MFRC522_PCB_Top", img, height_img=h_img, rough_img=r_img, metal_img=m_img, normal_strength=2.4)

    # Rounded PCB slab (y = 0 .. 1.65 mm) with planar artwork top
    b.add_rounded_extrude("PCB_Blue", "MFRC522_PCB_Top", "PCB_Blue", 0, 0, 0.0, 1.65, W, D,
                          radius=2.2, segs=6, bevel_top=0.15, top_planar_uv=True)

    # 4 Gold plated mounting hole collars
    for mx, mz in [(-26.0, -17.0), (-26.0, 17.0), (-4.5, -17.0), (-4.5, 17.0)]:
        b.add_ring("Metal_Gold", mx, 1.68, mz, 1.15, 2.05, 0.14, axis="y", segs=18)

    # Central NXP MFRC522 QFN-32 IC package (5.5 x 1.0 x 5.5 mm) + 32 perimeter silver leads!
    ic_x, ic_z = -11.5, 0.0
    b.add_beveled_box("Plastic_Black", ic_x, 2.15, ic_z, 5.6, 1.0, 5.6, bevel=0.18)
    b.add_cylinder("Plastic_White", ic_x - 1.9, 2.66, ic_z - 1.9, 0.32, 0.32, 0.06, axis="y", segs=10)
    for k in range(8):
        off = (k - 3.5) * 0.56
        b.add_box("Metal_Silver", ic_x + off, 1.78, ic_z - 3.0, 0.24, 0.24, 0.55)
        b.add_box("Metal_Silver", ic_x + off, 1.78, ic_z + 3.0, 0.24, 0.24, 0.55)
        b.add_box("Metal_Silver", ic_x - 3.0, 1.78, ic_z + off, 0.55, 0.24, 0.24)
        b.add_box("Metal_Silver", ic_x + 3.0, 1.78, ic_z + off, 0.55, 0.24, 0.24)

    # 27.12MHz Metallic HC-49S Crystal Can (above IC)
    b.add_beveled_box("Plastic_DarkGray", -11.5, 1.88, -10.5, 11.4, 0.45, 4.6, bevel=0.12)
    b.add_rounded_extrude("Metal_Silver", "Metal_Silver", "Metal_Silver", -11.5, -10.5, 2.1, 4.9, 10.6, 4.0, radius=1.9, segs=6, bevel_top=0.35)

    # 2 SMD wire-wound matching inductors + 10 SMD 0603 ceramic caps & resistors
    for lz in (-3.2, 3.2):
        b.add_smd_chip(-3.8, 1.65, lz, 2.2, 1.15, 1.4, body_mat="Plastic_DarkGray", cap_mat="Metal_Silver")
    for sx, sz in [
        (-18.5, -12.0), (-18.5, -9.2), (-18.5, -6.4), (-18.5, 6.4), (-18.5, 9.2), (-18.5, 12.0),
        (-11.5, 8.2), (-11.5, 10.6), (-7.2, 8.2), (-7.2, 10.6), (-4.0, -7.8), (-4.0, 7.8),
    ]:
        b.add_smd_chip(sx, 1.65, sz, 1.6, 0.62, 0.85, body_mat="Ceramic_Tan" if sx > -14 else "Plastic_Black", cap_mat="Metal_Silver")

    # Power LED (LED_Power dynamic emissive slot!) on left side
    b.add_beveled_box("Plastic_White", -21.2, 1.92, -13.2, 2.2, 0.52, 1.35, bevel=0.1)
    b.add_beveled_box("LED_Power", -21.2, 2.38, -13.2, 1.35, 0.52, 1.05, bevel=0.12)

    # 8P 2.54mm SPI header at x = -27.5, z in [-8.89 .. +8.89], pin tips reaching y = 6.5 mm
    b.add_pin_header("Plastic_Black", "Metal_Silver", -27.5, 0.0, 1.65, count=8, pitch=2.54,
                     pin_h=5.4, plastic_h=2.5, along_x=False, angled=False)
    for idx in range(8):
        pz = (idx - 3.5) * 2.54
        b.add_ring("Metal_Gold", -27.5, 1.68, pz, 0.50, 0.92, 0.10, axis="y", segs=12)

    return b.export_glb(os.path.join(OUT_DIR, "mfrc522.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 2. ISO/IEC 14443A RFID Smart Card (85.6 x 0.85 x 54.0 mm)
# ---------------------------------------------------------------------------
def build_rfid_card():
    b = Tier1Builder("rfidCard")
    W, H, D = 85.6, 0.85, 54.0

    img = Image.new("RGB", (1024, 1024), (246, 248, 252))
    h_img = Image.new("L", (1024, 1024), 128)
    r_img = Image.new("L", (1024, 1024), 56)
    m_img = Image.new("L", (1024, 1024), 16)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    drm = ImageDraw.Draw(m_img)

    # Sleek modern blue-slate accent header bar & diagonal geometric motif
    dr.rectangle([0, 0, 1024, 240], fill=(22, 68, 152))
    dr.polygon([(620, 0), (1024, 0), (1024, 340), (760, 240)], fill=(38, 108, 212))
    dr.text((58, 62), "VOLTAIC ACCESS", fill=(248, 250, 255), font=load_font(62, True))
    dr.text((62, 148), "ISO 14443A · MIFARE 13.56MHz", fill=(182, 212, 252), font=load_font(34, True))

    # Gold smart-card contact pad emblem (metallic in ORM!)
    dr.rounded_rectangle([88, 360, 268, 520], radius=24, fill=(226, 184, 72), outline=(168, 130, 38), width=5)
    dh.rounded_rectangle([88, 360, 268, 520], radius=24, fill=165, outline=105, width=5)
    drm.rounded_rectangle([88, 360, 268, 520], radius=24, fill=228)
    dr.line([(88, 440), (268, 440)], fill=(158, 122, 36), width=5)
    dr.line([(148, 360), (148, 520)], fill=(158, 122, 36), width=5)
    dr.line([(208, 360), (208, 520)], fill=(158, 122, 36), width=5)

    # Contactless wave symbol on right
    cx, cy = 770, 465
    for rr in (42, 86, 130, 174):
        dr.arc([cx - rr, cy - rr, cx + rr, cy + rr], -48, 48, fill=(24, 84, 182), width=16)
        dh.arc([cx - rr, cy - rr, cx + rr, cy + rr], -48, 48, fill=185, width=16)

    # Embossed card serial ID
    dr.text((88, 695), "UID  A4 7E 2B 91", fill=(32, 42, 58), font=load_font(56, True))
    dh.text((88, 695), "UID  A4 7E 2B 91", fill=205, font=load_font(56, True))
    dr.text((88, 825), "AUTHORIZED SMART LOCK KEY CARD", fill=(102, 114, 132), font=load_font(34, True))

    b.set_textured_material("RFID_Card_Front", img, height_img=h_img, rough_img=r_img, metal_img=m_img, normal_strength=2.0)

    b.add_rounded_extrude("Plastic_White", "RFID_Card_Front", "Plastic_White", 0, 0, 0.0, H, W, D,
                          radius=3.18, segs=8, bevel_top=0.14, top_planar_uv=True)
    return b.export_glb(os.path.join(OUT_DIR, "rfidCard.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 3. 4x4 Membrane Matrix Keypad (69.0 x 3.2 x 91.08 mm)
# ---------------------------------------------------------------------------
def build_keypad4x4():
    b = Tier1Builder("keypad4x4")
    W, H, D = 69.0, 3.2, 91.08

    # High-DPI 1024x1024 Keypad Face Artwork + Raised Tactile Dome Key Height/Normal/ORM!
    img = Image.new("RGB", (1024, 1024), (24, 27, 32))
    h_img = Image.new("L", (1024, 1024), 100)
    r_img = Image.new("L", (1024, 1024), 108)
    m_img = Image.new("L", (1024, 1024), 12)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    drr = ImageDraw.Draw(r_img)

    # Outer red/blue accent trim frame
    dr.rounded_rectangle([24, 24, 1000, 1000], radius=46, outline=(52, 128, 224), width=10)
    dh.rounded_rectangle([24, 24, 1000, 1000], radius=46, outline=165, width=10)

    keys = [
        ["1", "2", "3", "A"],
        ["4", "5", "6", "B"],
        ["7", "8", "9", "C"],
        ["*", "0", "#", "D"],
    ]
    f_key = load_font(104, True)
    margin = 76
    step = (1024 - 2 * margin) / 4.0
    for r in range(4):
        for c in range(4):
            lbl = keys[r][c]
            x0 = int(margin + c * step + 18)
            y0 = int(margin + r * step + 18)
            x1 = int(margin + (c + 1) * step - 18)
            y1 = int(margin + (r + 1) * step - 18)
            is_alpha = lbl in ("A", "B", "C", "D")
            is_sym = lbl in ("*", "#")
            bg = (196, 36, 42) if is_alpha else ((36, 98, 198) if not is_sym else (186, 42, 48))
            border = (242, 245, 250)
            dr.rounded_rectangle([x0, y0, x1, y1], radius=24, fill=bg, outline=border, width=9)
            dh.rounded_rectangle([x0, y0, x1, y1], radius=24, fill=215, outline=245, width=9)
            drr.rounded_rectangle([x0, y0, x1, y1], radius=24, fill=68)
            # Inner tactile bubble highlight
            dr.rounded_rectangle([x0 + 18, y0 + 18, x1 - 18, y1 - 18], radius=16, outline=(255, 255, 255), width=2)
            cx_k, cy_k = (x0 + x1) // 2, (y0 + y1) // 2
            dr.text((cx_k - 32, cy_k - 58), lbl, fill=(250, 252, 255), font=f_key)

    b.set_textured_material("Keypad_Face", img, height_img=h_img, rough_img=r_img, metal_img=m_img, normal_strength=2.8)

    # Translucent FPC ribbon artwork with 8 visible silver-ink conductive traces!
    rib = Image.new("RGB", (512, 512), (206, 212, 222))
    rib_h = Image.new("L", (512, 512), 120)
    rib_m = Image.new("L", (512, 512), 24)
    rdr = ImageDraw.Draw(rib)
    rdh = ImageDraw.Draw(rib_h)
    rdm = ImageDraw.Draw(rib_m)
    for i in range(8):
        xx = int(52 + i * 58)
        rdr.rectangle([xx - 12, 0, xx + 12, 512], fill=(168, 174, 184))
        rdh.rectangle([xx - 12, 0, xx + 12, 512], fill=190)
        rdm.rectangle([xx - 12, 0, xx + 12, 512], fill=210)
    b.set_textured_material("Ribbon_Clear", rib, height_img=rib_h, metal_img=rib_m, default_rough=0.26, normal_strength=1.8, pbr_size=(256, 256), extra={"alphaMode": "BLEND"})

    # Main 69 x 76.5 mm membrane keypad pad positioned at z in [-45.54 .. +30.96]
    pad_cz = -7.29
    pad_d = 76.5
    b.add_rounded_extrude("Plastic_DarkGray", "Keypad_Face", "Plastic_Black", 0, pad_cz, 0.0, 1.35, W, pad_d,
                          radius=3.2, segs=6, bevel_top=0.18, top_planar_uv=True)

    # 16 individually sculpted 3D tactile dome keycaps mapped directly to their exact UV region on Keypad_Face!
    x0_pad, z0_pad = -W * 0.5, pad_cz - pad_d * 0.5
    m_x, m_z = 5.4, 6.0
    dx = (W - 2 * m_x) / 4.0
    dz = (pad_d - 2 * m_z) / 4.0
    for r in range(4):
        for c in range(4):
            kx = x0_pad + m_x + (c + 0.5) * dx
            kz = z0_pad + m_z + (r + 0.5) * dz
            kw, kd = dx - 2.6, dz - 2.6
            # Subtle raised 3D bevel bubble (y = 1.35 -> 2.15) with exact planar UVs matching Keypad_Face!
            y_lo, y_hi = 1.34, 2.05
            hw_o, hd_o = kw * 0.5, kd * 0.5
            hw_i, hd_i = kw * 0.40, kd * 0.40

            def k_uv(px, pz):
                return ((px - x0_pad) / W, (pz - z0_pad) / pad_d)

            p0, p1, p2, p3 = (kx - hw_i, y_hi, kz + hd_i), (kx + hw_i, y_hi, kz + hd_i), (kx + hw_i, y_hi, kz - hd_i), (kx - hw_i, y_hi, kz - hd_i)
            q0, q1, q2, q3 = (kx - hw_o, y_lo, kz + hd_o), (kx + hw_o, y_lo, kz + hd_o), (kx + hw_o, y_lo, kz - hd_o), (kx - hw_o, y_lo, kz - hd_o)
            b.add_quad("Keypad_Face", p0, p1, p2, p3, (0, 1, 0), k_uv(*p0[::2]), k_uv(*p1[::2]), k_uv(*p2[::2]), k_uv(*p3[::2]))
            b.add_quad("Keypad_Face", q0, q1, p1, p0, None, k_uv(*q0[::2]), k_uv(*q1[::2]), k_uv(*p1[::2]), k_uv(*p0[::2]))
            b.add_quad("Keypad_Face", q1, q2, p2, p1, None, k_uv(*q1[::2]), k_uv(*q2[::2]), k_uv(*p2[::2]), k_uv(*p1[::2]))
            b.add_quad("Keypad_Face", q2, q3, p3, p2, None, k_uv(*q2[::2]), k_uv(*q3[::2]), k_uv(*p3[::2]), k_uv(*p2[::2]))
            b.add_quad("Keypad_Face", q3, q0, p0, p3, None, k_uv(*q3[::2]), k_uv(*q0[::2]), k_uv(*p0[::2]), k_uv(*p3[::2]))

    # Translucent 8-trace flex FPC ribbon extending from pad (+30.96) to connector (+38.8)
    b.add_quad(
        "Ribbon_Clear",
        (-10.5, 0.72, 39.2), (10.5, 0.72, 39.2), (10.5, 0.72, 30.2), (-10.5, 0.72, 30.2),
        (0, 1, 0), (0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0),
    )
    b.add_box("Ribbon_Clear", 0, 0.56, 34.7, 21.0, 0.30, 9.0)

    # 8P 2.54mm DuPont female connector housing at z in [38.8 .. 45.54], y in [0.0 .. 3.2]
    b.add_beveled_box("Plastic_Black", 0, 1.60, 42.15, 20.8, 3.20, 6.75, bevel=0.28)
    for i in range(8):
        px = (i - 3.5) * 2.54
        # Exposed silver crimp contact windows on top + socket opening at +Z (z=45.4)
        b.add_beveled_box("Metal_Silver", px, 3.08, 41.8, 1.15, 0.25, 2.2, bevel=0.05)
        b.add_beveled_box("Metal_Silver", px, 1.60, 45.2, 0.85, 0.85, 0.65, bevel=0.08)

    return b.export_glb(os.path.join(OUT_DIR, "keypad4x4.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 4. 16x2 I2C LCD Module with PCF8574 Backpack (80.0 x 19.0 x 36.0 mm)
#    CRITICAL: LCD_Screen must have independent [0,1] planar UV for CanvasTexture!
# ---------------------------------------------------------------------------
def build_lcd1602():
    b = Tier1Builder("lcd1602_i2c")
    W, H, D = 80.0, 19.0, 36.0

    # High-DPI 1024x512 Green 1602A FR4 PCB Top Silkscreen + Gold Pads Height/Normal/ORM
    pcb = Image.new("RGB", (1024, 512), (18, 98, 46))
    pcb_h = Image.new("L", (1024, 512), 118)
    pcb_m = Image.new("L", (1024, 512), 20)
    pcb_r = Image.new("L", (1024, 512), 92)
    dr = ImageDraw.Draw(pcb)
    dh = ImageDraw.Draw(pcb_h)
    dm = ImageDraw.Draw(pcb_m)
    drr = ImageDraw.Draw(pcb_r)

    dr.rectangle([10, 10, 1014, 502], outline=(232, 240, 234), width=4)
    # 16 top-left plated through-holes (VSS, VDD, V0, RS, RW, E, D0..D7, A, K)
    pin_lbls = ["VSS", "VDD", "V0", "RS", "RW", "E", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "A", "K"]
    f_p = load_font(16, True)
    for i, pl in enumerate(pin_lbls):
        px = int(102 + i * 32.5)
        py = 36
        dr.ellipse([px - 11, py - 11, px + 11, py + 11], fill=(228, 186, 62), outline=(14, 62, 28), width=2)
        dr.ellipse([px - 5, py - 5, px + 5, py + 5], fill=(16, 20, 22))
        dh.ellipse([px - 11, py - 11, px + 11, py + 11], fill=215)
        dm.ellipse([px - 11, py - 11, px + 11, py + 11], fill=235)
        drr.ellipse([px - 11, py - 11, px + 11, py + 11], fill=48)
        dr.text((px - 10, 52), pl, fill=(236, 244, 238), font=f_p)
    # 4 corner mounting holes
    for mx, my in [(36, 36), (988, 36), (36, 476), (988, 476)]:
        dr.ellipse([mx - 24, my - 24, mx + 24, my + 24], fill=(230, 188, 64))
        dr.ellipse([mx - 14, my - 14, mx + 14, my + 14], fill=(12, 16, 18))
        dh.ellipse([mx - 24, my - 24, mx + 24, my + 24], fill=220)
        dm.ellipse([mx - 24, my - 24, mx + 24, my + 24], fill=238)
    dr.text((690, 24), "1602A  REV 2.0", fill=(236, 244, 238), font=load_font(26, True))
    dr.text((760, 470), "I2C PCF8574", fill=(224, 236, 228), font=load_font(22, True))
    b.set_textured_material("LCD_PCB_Top", pcb, height_img=pcb_h, rough_img=pcb_r, metal_img=pcb_m, normal_strength=2.2)

    # Default crisp 16x2 LCD_Screen base texture (replaced live by CanvasTexture in CircuitCanvas3D!)
    lcd = Image.new("RGB", (1024, 256), (112, 158, 52))
    ld = ImageDraw.Draw(lcd)
    ld.rectangle([10, 10, 1014, 246], outline=(56, 86, 24), width=5)
    # Subtle 16x2 character cell grid background
    for row in range(2):
        for col in range(16):
            cx0 = 36 + col * 60
            cy0 = 34 + row * 102
            ld.rectangle([cx0, cy0, cx0 + 48, cy0 + 82], fill=(98, 142, 44))
    ld.text((48, 40), "SMART DOOR LOCK", fill=(20, 38, 14), font=load_font(62, True))
    ld.text((48, 142), "Scan Card...", fill=(20, 38, 14), font=load_font(58, True))
    b.set_textured_material("LCD_Screen", lcd, default_rough=0.14, default_metal=0.04, normal_strength=0.6, pbr_size=(256, 256), unoccluded=True)

    # Main 80 x 36 mm Green FR4 PCB sitting at y = 8.4 .. 10.0 (leaving room beneath for PCF8574 I2C backpack!)
    b.add_rounded_extrude("PCB_Green", "LCD_PCB_Top", "PCB_Green", 0, 0, 8.4, 10.0, W, D,
                          radius=1.8, segs=5, bevel_top=0.12, top_planar_uv=True)
    # 4 corner brass/gold mounting hole collars + 16 solder dome beads along top edge
    for mx, mz in [(-37.2, -15.2), (37.2, -15.2), (-37.2, 15.2), (37.2, 15.2)]:
        b.add_ring("Metal_Gold", mx, 10.05, mz, 1.25, 2.0, 0.14, axis="y", segs=18)
    for i in range(16):
        px = -32.0 + i * 2.54
        b.add_cylinder("Metal_Silver", px, 10.22, -15.4, 0.65, 0.32, 0.45, axis="y", segs=10)

    # Stamped Matte-Black Steel LCD Bezel Frame (71.2 x 8.9 x 26.2 mm, y = 10.0 .. 19.0) with recessed viewing window!
    bx0, bx1, bz0, bz1 = -35.6, 35.6, -13.1, 13.1
    wx0, wx1, wz0, wz1 = -32.2, 32.2, -7.8, 7.8
    # 4 beveled bezel frame bars forming the recessed opening around LCD_Screen
    b.add_beveled_box("Metal_Black", 0, 14.5, (bz0 + wz0) * 0.5, 71.2, 9.0, wz0 - bz0, bevel=0.55)
    b.add_beveled_box("Metal_Black", 0, 14.5, (bz1 + wz1) * 0.5, 71.2, 9.0, bz1 - wz1, bevel=0.55)
    b.add_beveled_box("Metal_Black", (bx0 + wx0) * 0.5, 14.5, 0, wx0 - bx0, 9.0, 16.0, bevel=0.55)
    b.add_beveled_box("Metal_Black", (bx1 + wx1) * 0.5, 14.5, 0, bx1 - wx1, 9.0, 16.0, bevel=0.55)
    # White backlight diffuser backing + recessed LCD_Screen planar [0,1] quad at y = 17.65
    b.add_box("Plastic_White", 0, 14.0, 0, 65.0, 6.8, 16.2)
    b.add_quad(
        "LCD_Screen",
        (wx0, 17.65, wz1), (wx1, 17.65, wz1), (wx1, 17.65, wz0), (wx0, 17.65, wz0),
        (0, 1, 0), (0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0),
    )

    # Rear PCF8574T I2C Backpack Module beneath main PCB (y = 0.0 .. 8.4)
    b.add_beveled_box("PCB_Black", -12.0, 4.6, -5.0, 41.5, 1.6, 19.0, bevel=0.25)
    # 16-pin header bridging backpack to main PCB
    b.add_pin_header("Plastic_Black", "Metal_Silver", -12.5, -14.8, 5.4, count=16, pitch=2.54,
                     pin_h=3.6, plastic_h=2.4, along_x=True)
    # PCF8574T SOIC-16 IC chip on underside of backpack
    b.add_beveled_box("Plastic_Black", -10.5, 3.0, -5.5, 10.2, 1.7, 4.2, bevel=0.18)
    for k in range(8):
        lx = -14.8 + k * 1.27
        b.add_box("Metal_Silver", lx, 3.4, -8.0, 0.45, 0.3, 1.2)
        b.add_box("Metal_Silver", lx, 3.4, -3.0, 0.45, 0.3, 1.2)
    # Blue contrast trimmer potentiometer with recessed brass/silver cross-slot (touches y = 0)
    b.add_beveled_box("Plastic_Blue", -22.5, 1.9, -4.5, 7.0, 3.8, 7.0, bevel=0.3)
    b.add_combo_screw("Metal_Silver", -22.5, 0.35, -4.5, r_head=2.2, h_head=0.7, axis="y", drive="phillips", sign=-1.0)
    # 2-pin backlight jumper & black shunt cap on right of backpack
    b.add_beveled_box("Plastic_DarkGray", 6.5, 2.2, -5.0, 2.6, 4.4, 5.2, bevel=0.2)
    # 4-pin angled I2C header (GND, VCC, SDA, SCL) protruding to x = -39.5, y = 5.2, z in [-3.81..+3.81]
    b.add_beveled_box("Plastic_Black", -33.2, 5.2, 0.0, 2.6, 2.6, 10.4, bevel=0.2)
    for i in range(4):
        pz = (i - 1.5) * 2.54
        b.add_beveled_box("Metal_Silver", -36.5, 5.2, pz, 7.0, 0.64, 0.64, bevel=0.08)

    return b.export_glb(os.path.join(OUT_DIR, "lcd1602_i2c.glb"), target_size=(W, H, D))


def main():
    builders = [
        ("mfrc522", build_mfrc522),
        ("rfidCard", build_rfid_card),
        ("keypad4x4", build_keypad4x4),
        ("lcd1602_i2c", build_lcd1602),
    ]
    print("=== Wave 3 Tier-1 Upgrade (4 files) ===")
    for label, fn in builders:
        info = fn()
        print(f"  [OK] {info['file']:20s} {info['kb']:6.1f} KB | tris={info['tris']:5d} | mats={info['mats']} | imgs={info['imgs']} | dims={info['dims']}")


if __name__ == "__main__":
    main()

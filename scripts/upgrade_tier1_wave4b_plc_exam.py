"""
Wave 4B Tier-1 Upgrade: 9 Q-Net Electrician Exam & PLC Industrial Models
into voltaic-project/public/models/:
  1. floatlessSwitch_8p.glb (40.0 x 62.0 x 48.0 mm)
  2. socket_12p.glb         (48.0 x 26.35 x 68.0 mm)
  3. socket_8p.glb          (40.0 x 24.35 x 56.0 mm)
  4. acMotor3p.glb          (96.0 x 92.05 x 116.4 mm)
  5. terminalBlock_din.glb  (52.0 x 22.0 x 30.0 mm)
  6. pushButton_22mm.glb    (30.0 x 54.0 x 29.6 mm)
  7. fuse_2p.glb            (36.0 x 58.0 x 78.0 mm)
  8. tempController.glb     (48.4 x 66.7 x 48.0 mm)   [Independent [0,1] UV TC_Display preserved!]
  9. plcUnit.glb            (90.0 x 62.0 x 100.0 mm)
"""

import math
import os
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tier1_pbr_core import Tier1Builder, load_font

OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"


# ---------------------------------------------------------------------------
# 1. 8P Floatless Level Switch FLS (40.0 x 62.0 x 48.0 mm)
# ---------------------------------------------------------------------------
def build_floatless_switch():
    b = Tier1Builder("floatlessSwitch_8p")
    W, H, D = 40.0, 62.0, 48.0

    # High-DPI Tank & E1/E2/E3 Electrode Schematic Faceplate (1024x1024)
    img = Image.new("RGB", (1024, 1024), (176, 194, 212))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([20, 20, 1004, 1004], outline=(36, 48, 64), width=8)
    dr.rectangle([38, 38, 986, 175], fill=(20, 88, 178))
    dr.text((70, 60), "FLOATLESS  FLS", fill=(248, 250, 255), font=load_font(68, True))
    dr.text((88, 214), "PWR            WATER", fill=(22, 32, 46), font=load_font(42, True))
    # Water tank diagram with E1(7), E2(8), E3(1) probes
    dr.rectangle([140, 380, 884, 770], fill=(236, 242, 248), outline=(34, 48, 68), width=8)
    dr.rectangle([148, 560, 876, 762], fill=(122, 188, 242))
    for px, bot_y, lbl in [(310, 520, "E1(7)"), (512, 625, "E2(8)"), (714, 730, "E3(1)")]:
        dr.line([(px, 380), (px, bot_y)], fill=(28, 36, 48), width=12)
        dh.line([(px, 380), (px, bot_y)], fill=195, width=12)
        dr.text((px - 52, 328), lbl, fill=(20, 32, 48), font=load_font(36, True))
    dr.text((100, 825), "5-6:PWR  4-3:NO  4-2:NC", fill=(24, 34, 48), font=load_font(42, True))
    dr.text((235, 900), "AC 220V  50/60Hz", fill=(54, 66, 82), font=load_font(38, False))
    b.set_textured_material("FLS_Faceplate", img, height_img=h_img, default_rough=0.38, default_metal=0.04, normal_strength=1.6)

    # Octal plug base & 8 silver pins
    b.add_cylinder("Plastic_Black", 0, 5.2, 0, 4.4, 4.4, 10.4, axis="y", segs=20, bevel0=0.4)
    for k in range(8):
        ang = 2.0 * math.pi * k / 8.0 + math.pi / 8.0
        b.add_cylinder("Metal_Silver", 9.6 * math.cos(ang), 4.4, 9.6 * math.sin(ang), 1.15, 1.05, 8.8, axis="y", segs=12, bevel0=0.2)
    b.add_beveled_box("Plastic_Black", 0, 11.5, 0, W - 2.0, 5.0, D - 2.0, bevel=0.6)
    # Beveled blue-gray DIN housing with side vent ribs
    b.add_beveled_box("Plastic_BlueGray", 0, 37.5, 0, W, 47.0, D, bevel=1.3)
    for sgn in (-1, 1):
        for vy in (22.0, 28.0, 34.0, 40.0, 46.0):
            b.add_beveled_box("Plastic_Blue", sgn * (W * 0.5 - 0.2), vy, 0, 0.8, 1.8, 28.0, bevel=0.2)
    # Crisp planar faceplate on top
    b.add_quad(
        "FLS_Faceplate",
        (-18.2, 61.05, 22.0), (18.2, 61.05, 22.0), (18.2, 61.05, -22.0), (-18.2, 61.05, -22.0),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    b.add_cylinder("LED_Power", -9.5, 61.3, -12.0, 2.1, 1.9, 1.4, axis="y", segs=18, bevel1=0.35)
    b.add_cylinder("LED_Water",  9.5, 61.3, -12.0, 2.1, 1.9, 1.4, axis="y", segs=18, bevel1=0.35)
    return b.export_glb(os.path.join(OUT_DIR, "floatlessSwitch_8p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 2. Q-Net Standard 12P Socket Base (48.0 x 26.35 x 68.0 mm)
# ---------------------------------------------------------------------------
def build_socket_12p():
    b = Tier1Builder("socket_12p")
    W, H, D = 48.0, 26.35, 68.0

    # Q-Net 9p Standard 12P numbering strip (1~6 top, 7~12 bottom)
    img = Image.new("RGB", (1024, 1024), (36, 40, 48))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    f_num = load_font(76, True)
    dr.rectangle([16, 16, 1008, 1008], outline=(96, 104, 118), width=6)
    for k in range(6):
        cx = int(102 + k * 164)
        dr.text((cx - 24, 62), str(k + 1), fill=(248, 250, 252), font=f_num)
        dh.text((cx - 24, 62), str(k + 1), fill=200, font=f_num)
        dr.text((cx - 32, 868), str(k + 7), fill=(248, 250, 252), font=f_num)
        dh.text((cx - 32, 868), str(k + 7), fill=200, font=f_num)
    dr.text((285, 470), "12P SOCKET  Q-NET", fill=(185, 198, 218), font=load_font(48, True))
    b.set_textured_material("Socket12P_Label", img, height_img=h_img, default_rough=0.42, default_metal=0.04, normal_strength=1.6)

    # Lower DIN rail base + clip latch
    b.add_beveled_box("Plastic_Black", 0, 6.5, 0, W, 13.0, D, bevel=0.8)
    b.add_din_clip("Plastic_Blue", 0, 0, 0.0, W, clip_h=3.4)
    # Raised central socket deck (y = 13.0 .. 26.35)
    b.add_beveled_box("Plastic_DarkGray", 0, 19.6, 0, W - 2.0, 13.4, 34.0, bevel=0.8)
    # Crisp planar Q-Net pin label overlay
    b.add_quad(
        "Socket12P_Label",
        (-22.0, 26.35, 15.8), (22.0, 26.35, 15.8), (22.0, 26.35, -15.8), (-22.0, 26.35, -15.8),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # 12 recessed contact slots with brass wiper lips on central socket deck
    for sz in (-9.5, 9.5):
        for k in range(6):
            sx = -18.5 + k * 7.4
            b.add_beveled_box("Plastic_Black", sx, 26.15, sz, 3.0, 0.6, 1.8, bevel=0.08)
            b.add_beveled_box("Metal_Brass", sx, 26.25, sz, 2.2, 0.3, 1.0, bevel=0.05)

    # Top (1~6, z=-25) & bottom (7~12, z=+25) terminal bays with flame barriers & 12 combo screws
    for tz in (-25.0, 25.0):
        for k in range(7):
            bx = -22.2 + k * 7.4
            b.add_beveled_box("Plastic_DarkGray", bx, 17.5, tz, 1.3, 10.5, 14.5, bevel=0.2)
        for k in range(6):
            sx = -18.5 + k * 7.4
            b.add_combo_screw("Metal_Silver", sx, 16.5, tz, r_head=2.4, h_head=1.8, axis="y", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=5.6)
    return b.export_glb(os.path.join(OUT_DIR, "socket_12p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 3. Q-Net Standard 8P Octal Socket Base (40.0 x 24.35 x 56.0 mm)
#    Pin numbering: top 6,5,4,3 / bottom 7,8,1,2
# ---------------------------------------------------------------------------
def build_socket_8p():
    b = Tier1Builder("socket_8p")
    W, H, D = 40.0, 24.35, 56.0

    img = Image.new("RGB", (1024, 1024), (44, 48, 56))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    f_num = load_font(86, True)
    dr.rectangle([16, 16, 1008, 1008], outline=(108, 116, 130), width=6)
    for k, n_top, n_bot in [(0, "6", "7"), (1, "5", "8"), (2, "4", "1"), (3, "3", "2")]:
        cx = int(146 + k * 244)
        dr.text((cx - 26, 56), n_top, fill=(248, 250, 252), font=f_num)
        dh.text((cx - 26, 56), n_top, fill=205, font=f_num)
        dr.text((cx - 26, 868), n_bot, fill=(248, 250, 252), font=f_num)
        dh.text((cx - 26, 868), n_bot, fill=205, font=f_num)
    dr.ellipse([292, 292, 732, 732], outline=(180, 190, 206), width=8)
    dr.text((380, 486), "8P OCTAL", fill=(210, 218, 232), font=load_font(54, True))
    b.set_textured_material("Socket8P_Label", img, height_img=h_img, default_rough=0.42, default_metal=0.04, normal_strength=1.6)

    b.add_beveled_box("Plastic_Black", 0, 5.8, 0, W, 11.6, D, bevel=0.8)
    b.add_din_clip("Plastic_Blue", 0, 0, 0.0, W, clip_h=3.2)
    b.add_beveled_box("Plastic_MidGray", 0, 17.5, 0, W - 2.0, 13.6, 28.0, bevel=0.8)
    b.add_quad(
        "Socket8P_Label",
        (-18.0, 24.35, 13.0), (18.0, 24.35, 13.0), (18.0, 24.35, -13.0), (-18.0, 24.35, -13.0),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # Central octal keyway socket & 8 brass contact rings
    b.add_ring("Plastic_DarkGray", 0, 24.1, 0, 4.4, 12.6, 0.7, axis="y", segs=28)
    for k in range(8):
        ang = 2.0 * math.pi * k / 8.0 + math.pi / 8.0
        b.add_ring("Metal_Brass", 9.2 * math.cos(ang), 24.25, 9.2 * math.sin(ang), 0.9, 1.75, 0.45, axis="y", segs=12)

    # Top (6,5,4,3) & bottom (7,8,1,2) terminal bays with 8 combo screws
    for tz in (-21.0, 21.0):
        for k in range(5):
            bx = -18.0 + k * 9.0
            b.add_beveled_box("Plastic_DarkGray", bx, 15.8, tz, 1.5, 9.8, 12.0, bevel=0.2)
        for k in range(4):
            sx = -13.5 + k * 9.0
            b.add_combo_screw("Metal_Silver", sx, 15.2, tz, r_head=2.6, h_head=1.8, axis="y", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=6.2)
    return b.export_glb(os.path.join(OUT_DIR, "socket_8p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 4. 3-Phase AC Induction Motor (96.0 x 92.05 x 116.4 mm)
# ---------------------------------------------------------------------------
def build_ac_motor_3p():
    b = Tier1Builder("acMotor3p")
    b.set_material_style("Motor_Body_BlueGray", "satin_plastic", rgba=[0.20, 0.34, 0.48, 1.0], metallic=0.62, roughness=0.38)
    W, H, D = 96.0, 92.05, 116.4

    # Brushed Aluminum Laser-Etched Motor Nameplate (U / V / W / PE)
    img = Image.new("RGB", (512, 512), (206, 212, 220))
    h_img = Image.new("L", (512, 512), 140)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([16, 16, 496, 496], fill=(24, 28, 34), outline=(220, 226, 234), width=10)
    dh.rectangle([16, 16, 496, 496], outline=210, width=10)
    dr.text((48, 42), "3~ INDUCTION MOTOR", fill=(245, 248, 252), font=load_font(38, True))
    dr.text((48, 112), "220/380V  60Hz  4P  1.5kW", fill=(210, 220, 234), font=load_font(32, False))
    dr.text((48, 174), "1740 RPM   IP55   INS.F", fill=(190, 200, 214), font=load_font(32, False))
    dr.rectangle([48, 255, 464, 445], outline=(200, 208, 218), width=5)
    dr.text((78, 280), "TERMINAL  BLOCK", fill=(238, 206, 108), font=load_font(34, True))
    dr.text((72, 354), "U(R)   V(S)   W(T)   PE", fill=(248, 250, 252), font=load_font(36, True))
    b.set_textured_material("Motor_Nameplate", img, height_img=h_img, default_rough=0.28, default_metal=0.72, normal_strength=2.0, pbr_size=(256, 256))

    cy = 42.0
    # Heavy cast-iron cylindrical stator body along Z (z in [-38..+24], r=33.5)
    b.add_cylinder("Motor_Body_BlueGray", 0, cy, -7.0, 33.5, 33.5, 62.0, axis="z", segs=36, bevel0=1.2, bevel1=1.2)
    # 20 crisp radial cast-iron cooling fins around stator!
    for k in range(20):
        ang = 2.0 * math.pi * k / 20.0
        # Skip bottom mounting foot & top terminal box zone
        if -1.95 < ang - math.pi * 0.5 < -1.15:
            continue
        r_fin = 36.8
        fx, fy = r_fin * math.cos(ang), cy + r_fin * math.sin(ang)
        # Radial fin oriented outward
        c_a, s_a = math.cos(ang), math.sin(ang)
        t_a = (-s_a, c_a)
        r0, r1 = 32.5, 41.0
        hw = 1.15
        z0, z1 = -35.0, 21.0
        p00 = (r0 * c_a - hw * t_a[0], cy + r0 * s_a - hw * t_a[1], z0)
        p01 = (r1 * c_a - hw * t_a[0], cy + r1 * s_a - hw * t_a[1], z0)
        p11 = (r1 * c_a - hw * t_a[0], cy + r1 * s_a - hw * t_a[1], z1)
        p10 = (r0 * c_a - hw * t_a[0], cy + r0 * s_a - hw * t_a[1], z1)
        q00 = (r0 * c_a + hw * t_a[0], cy + r0 * s_a + hw * t_a[1], z0)
        q01 = (r1 * c_a + hw * t_a[0], cy + r1 * s_a + hw * t_a[1], z0)
        q11 = (r1 * c_a + hw * t_a[0], cy + r1 * s_a + hw * t_a[1], z1)
        q10 = (r0 * c_a + hw * t_a[0], cy + r0 * s_a + hw * t_a[1], z1)
        b.add_quad("Motor_Body_BlueGray", p00, p01, p11, p10)
        b.add_quad("Motor_Body_BlueGray", q01, q00, q10, q11)
        b.add_quad("Motor_Body_BlueGray", p01, q01, q11, p11)
        b.add_quad("Motor_Body_BlueGray", p10, p11, q11, q10)
        b.add_quad("Motor_Body_BlueGray", q00, q01, p01, p00)

    # Rear stamped steel fan cowl with recessed black intake grill (z in [-58.2..-37.5])
    b.add_lathe("Motor_Body_BlueGray", 0, cy, 0, [
        (-37.5, 36.5), (-50.0, 36.0), (-55.0, 31.5), (-58.2, 23.0), (-58.2, 0.0),
    ], axis="z", segs=36)
    b.add_cylinder("Plastic_Black", 0, cy, -58.0, 22.0, 22.0, 0.8, axis="z", segs=28)
    for r_g in (7.0, 12.5, 18.0):
        b.add_ring("Motor_Body_BlueGray", 0, cy, -58.15, r_g - 0.8, r_g + 0.8, 0.6, axis="z", segs=28)

    # Front stepped endbell + bearing housing boss (z in [+23.5..+36.0])
    b.add_lathe("Motor_Body_BlueGray", 0, cy, 0, [
        (23.5, 35.5), (30.5, 33.0), (34.5, 22.0), (36.5, 16.0), (36.5, 0.0),
    ], axis="z", segs=36)
    # Keyed chamfered steel Motor_Shaft extending to z = +58.2 (rotatable slot!)
    b.add_cylinder("Motor_Shaft", 0, cy, 47.0, 8.2, 8.2, 22.4, axis="z", segs=28, bevel1=0.9)
    b.add_beveled_box("Motor_Shaft", 0, cy + 8.1, 48.0, 3.6, 2.2, 16.5, bevel=0.25)

    # Heavy cast-iron mounting feet with slotted bolt pads (y = 0 .. 12.0, spanning X = +-48.0)
    for sgn in (-1, 1):
        b.add_beveled_box("Motor_Body_BlueGray", sgn * 34.0, 4.8, -7.0, 28.0, 9.6, 56.0, bevel=1.0)
        b.add_beveled_box("Motor_Body_BlueGray", sgn * 24.0, 14.0, -7.0, 14.0, 14.0, 46.0, bevel=1.0)
        for bz in (-24.0, 10.0):
            b.add_cylinder("Plastic_Black", sgn * 41.0, 9.6, bz, 3.2, 3.2, 0.5, axis="y", segs=16)

    # Top terminal conduit box + 4 cover screws + side cable gland + brushed nameplate (y = 72..92.05)
    b.add_beveled_box("Motor_Body_BlueGray", 0, 81.5, -5.0, 36.0, 21.0, 38.0, bevel=1.4)
    b.add_quad(
        "Motor_Nameplate",
        (-15.5, 92.05, 11.5), (15.5, 92.05, 11.5), (15.5, 92.05, -21.5), (-15.5, 92.05, -21.5),
        (0, 1, 0), (0.04, 0.96), (0.96, 0.96), (0.96, 0.04), (0.04, 0.04),
    )
    for sx in (-14.5, 14.5):
        for sz in (-20.5, 10.5):
            b.add_combo_screw("Plastic_DarkGray", sx, 91.6, sz, r_head=1.8, h_head=1.2, axis="y", drive="phillips")
    # Cable entry gland on +X side of terminal box
    b.add_cylinder("Plastic_Black", 21.5, 81.0, -5.0, 5.2, 4.6, 8.0, axis="x", segs=20, bevel1=0.6)
    b.add_hex_nut("Plastic_DarkGray", 22.0, 81.0, -5.0, 6.4, 4.6, 3.6, axis="x")
    return b.export_glb(os.path.join(OUT_DIR, "acMotor3p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 5. DIN Rail 4P Barrier Terminal Block TB1~TB4 (52.0 x 22.0 x 30.0 mm)
# ---------------------------------------------------------------------------
def build_terminal_block_din():
    b = Tier1Builder("terminalBlock_din")
    W, H, D = 52.0, 22.0, 30.0

    # Crisp L1 / L2 / L3 / PE marker strip (1024x256)
    img = Image.new("RGB", (1024, 256), (244, 246, 248))
    dr = ImageDraw.Draw(img)
    dr.rectangle([6, 6, 1018, 250], outline=(48, 54, 64), width=6)
    f_m = load_font(96, True)
    for idx, (txt, col) in enumerate([("L1", (168, 42, 24)), ("L2", (24, 28, 34)), ("L3", (22, 82, 178)), ("PE", (18, 138, 62))]):
        x0 = idx * 256
        dr.line([(x0, 6), (x0, 250)], fill=(120, 128, 140), width=5)
        dr.text((x0 + 68, 72), txt, fill=col, font=f_m)
    b.set_textured_material("TB_MarkerStrip", img, default_rough=0.34, default_metal=0.02, normal_strength=1.2, pbr_size=(256, 256))

    # Molded base with DIN clip channel & 5 tall inter-pole flame barriers
    b.add_beveled_box("Plastic_Black", 0, 5.5, 0, W, 11.0, D, bevel=0.7)
    b.add_beveled_box("Plastic_MidGray", 0, 2.0, 0, W - 4.0, 4.0, 16.0, bevel=0.35)
    for k in range(5):
        bx = -24.6 + k * 12.3
        b.add_beveled_box("Plastic_DarkGray", bx, 14.5, 0, 2.4, 15.0, D - 0.6, bevel=0.35)
    # Central marker strip rail & crisp L1/L2/L3/PE strip
    b.add_beveled_box("Plastic_Black", 0, 17.5, 0, W - 2.0, 7.2, 8.2, bevel=0.4)
    b.add_quad(
        "TB_MarkerStrip",
        (-24.0, 21.15, 3.6), (24.0, 21.15, 3.6), (24.0, 21.15, -3.6), (-24.0, 21.15, -3.6),
        (0, 1, 0), (0.01, 0.99), (0.99, 0.99), (0.99, 0.01), (0.01, 0.01),
    )
    # 8 brass busbars + 8 combo terminal screws (4 front + 4 rear)
    for k in range(4):
        px = -18.45 + k * 12.3
        b.add_beveled_box("Metal_Brass", px, 11.8, 0, 8.6, 1.8, 25.5, bevel=0.15)
        for sz in (-9.6, 9.6):
            b.add_combo_screw("Metal_Silver", px, 14.8, sz, r_head=3.2, h_head=2.4, axis="y", drive="phillips",
                              washer_mat="Metal_Silver", washer_size=7.6)
    return b.export_glb(os.path.join(OUT_DIR, "terminalBlock_din.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 6. Ø22mm Industrial Pushbutton PB0/PB1 (30.0 x 54.0 x 29.6 mm)
# ---------------------------------------------------------------------------
def build_pushbutton_22mm():
    b = Tier1Builder("pushButton_22mm")
    W, H, D = 30.0, 54.0, 29.6
    b.set_material_style("Plastic_DarkGray", "threaded_metal")

    # Rear dual-contact 1a1b block + 4 brass saddle screws (y = 0 .. 26.5)
    b.add_beveled_box("Plastic_Black", 0, 13.2, 0, 29.2, 26.4, 24.0, bevel=0.9)
    for sx in (-10.0, 10.0):
        for sz in (-11.8, 11.8):
            sgn = 1.0 if sz > 0 else -1.0
            b.add_combo_screw("Metal_Silver", sx, 8.0, sz, r_head=2.4, h_head=1.8, axis="z", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=5.6, sign=sgn)
    # Threaded M22 mounting barrel + hex locknut (y = 26.4 .. 42.5)
    b.add_cylinder("Plastic_DarkGray", 0, 34.5, 0, 11.0, 11.0, 16.0, axis="y", segs=32)
    b.add_hex_nut("Plastic_DarkGray", 0, 33.5, 0, 14.8, 11.0, 4.8, axis="y")
    # Mirror chrome stepped bezel ring (y = 42.0 .. 49.2)
    b.add_lathe("Metal_Chrome", 0, 42.0, 0, [
        (0.0, 14.8), (2.2, 15.0), (5.8, 14.4), (7.2, 12.6), (7.2, 11.2), (2.0, 11.2),
    ], axis="y", segs=36)
    # Sculpted concave-top dynamic Button_Cap (y = 46.5 .. 54.0)
    b.add_lathe("Button_Cap", 0, 46.5, 0, [
        (0.0, 11.0), (6.0, 10.9), (7.2, 10.1), (7.5, 8.4), (6.9, 4.2), (6.7, 0.0),
    ], axis="y", segs=36)
    return b.export_glb(os.path.join(OUT_DIR, "pushButton_22mm.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 7. DIN 2P 10x38mm Cartridge Fuse Holder (36.0 x 58.0 x 78.0 mm)
# ---------------------------------------------------------------------------
def build_fuse_2p():
    b = Tier1Builder("fuse_2p")
    W, H, D = 36.0, 58.0, 78.0

    # High-DPI F1(L1 brown) / F2(L3 gray) Faceplate
    img = Image.new("RGB", (512, 512), (218, 222, 220))
    dr = ImageDraw.Draw(img)
    dr.rectangle([12, 12, 500, 500], outline=(48, 54, 62), width=6)
    dr.rectangle([28, 30, 236, 130], fill=(138, 76, 36))
    dr.text((54, 48), "F1  L1", fill=(250, 250, 252), font=load_font(54, True))
    dr.rectangle([276, 30, 484, 130], fill=(96, 102, 112))
    dr.text((302, 48), "F2  L3", fill=(250, 250, 252), font=load_font(54, True))
    dr.text((64, 196), "RT18-32X  2P", fill=(24, 28, 34), font=load_font(54, True))
    dr.text((56, 278), "10x38mm  32A  500V~", fill=(54, 60, 68), font=load_font(38, False))
    dr.text((88, 372), "DO NOT OPEN UNDER LOAD", fill=(186, 28, 28), font=load_font(28, True))
    b.set_textured_material("Fuse2P_Faceplate", img, default_rough=0.38, default_metal=0.04, normal_strength=1.4, pbr_size=(256, 256))

    # Modular 2P DIN body (y = 0..46, z = -39..+39)
    b.add_beveled_box("Plastic_LightGray", 0, 23.0, 0, W, 46.0, D, bevel=1.0)
    b.add_din_clip("Plastic_Blue", 0, 0, 0.0, W, clip_h=3.4)
    # Center divider groove & crisp top faceplate strip
    b.add_box("Plastic_DarkGray", 0, 24.0, 0, 0.8, 44.0, D + 0.2)
    b.add_quad(
        "Fuse2P_Faceplate",
        (-16.5, 46.06, -18.5), (16.5, 46.06, -18.5), (16.5, 46.06, -35.5), (-16.5, 46.06, -35.5),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # Twin sculpted tilt-out Fuse_Carrier drawers with ribbed finger pulls (y = 44..58)
    for sx in (-9.0, 9.0):
        b.add_beveled_box("Fuse_Carrier", sx, 50.8, 4.0, 15.4, 13.6, 40.0, bevel=1.1)
        for rz in (12.0, 15.5, 19.0):
            b.add_beveled_box("Plastic_DarkGray", sx, 57.5, rz, 11.5, 1.0, 1.4, bevel=0.2)
    # Neon blown-fuse indicator jewel (LED_Blown)
    b.add_cylinder("LED_Blown", 0, 51.0, -14.0, 2.4, 2.2, 2.2, axis="y", segs=18, bevel1=0.45)
    # Top/bottom 4 recessed cage screw terminals
    for sz in (-33.0, 33.0):
        for sx in (-9.0, 9.0):
            b.add_beveled_box("Plastic_DarkGray", sx, 16.0, sz, 11.0, 11.0, 10.5, bevel=0.3)
            b.add_combo_screw("Metal_Silver", sx, 22.0, sz, r_head=3.2, h_head=2.4, axis="y", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=7.4)
    return b.export_glb(os.path.join(OUT_DIR, "fuse_2p.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 8. DIN 48x48 PID Digital Temperature Controller (48.4 x 66.7 x 48.0 mm)
#    CRITICAL: Independent [0,1] UV TC_Display preserved for live PV/SV swap!
# ---------------------------------------------------------------------------
def build_temp_controller():
    b = Tier1Builder("tempController")
    W, H, D = 48.4, 66.7, 48.0

    # High-DPI 7-Segment PV/SV PID Display Texture (1024x1024)
    disp = Image.new("RGB", (1024, 1024), (16, 18, 22))
    dd = ImageDraw.Draw(disp)
    dd.rectangle([16, 16, 1008, 1008], outline=(68, 76, 88), width=8)
    dd.text((64, 48), "TC4S   PID CONTROLLER", fill=(180, 192, 210), font=load_font(44, True))
    dd.text((64, 148), "PV", fill=(235, 62, 52), font=load_font(56, True))
    dd.text((220, 130), "25.4", fill=(252, 56, 44), font=load_font(215, True))
    dd.text((845, 240), "°C", fill=(235, 62, 52), font=load_font(78, True))
    dd.text((64, 438), "SV", fill=(48, 224, 112), font=load_font(56, True))
    dd.text((220, 418), "60.0", fill=(52, 238, 122), font=load_font(190, True))
    dd.text((845, 510), "°C", fill=(48, 224, 112), font=load_font(72, True))
    dd.rectangle([58, 680, 966, 704], fill=(42, 48, 58))
    dd.text((86, 755), "OUT     AT     AL1     AL2", fill=(195, 206, 220), font=load_font(42, True))
    dd.text((100, 868), "MODE       <       v       ^", fill=(232, 238, 246), font=load_font(46, True))
    b.set_textured_material("TC_Display", disp, default_rough=0.14, default_metal=0.05, normal_strength=0.6, pbr_size=(256, 256), unoccluded=True)

    # Rear ventilated DIN 48x48 enclosure (y = 4.0 .. 58.5)
    b.add_beveled_box("Plastic_DarkGray", 0, 31.2, 0, 44.6, 54.5, 44.6, bevel=1.2)
    # Side cooling vent louvers
    for sgn in (-1, 1):
        for vy in (16.0, 23.0, 30.0, 37.0, 44.0):
            b.add_beveled_box("Plastic_Black", sgn * 22.4, vy, 0, 0.8, 2.2, 28.0, bevel=0.2)
    # Beveled front panel bezel frame (48.4 x 8.2 x 48.0 mm, y = 58.5 .. 66.7)
    b.add_beveled_box("Plastic_Black", 0, 62.6, 0, W, 8.2, D, bevel=1.2)
    # Independent [0,1] planar UV TC_Display panel on top front face (y = 66.72)
    b.add_quad(
        "TC_Display",
        (-21.2, 66.72, 21.0), (21.2, 66.72, 21.0), (21.2, 66.72, -21.0), (-21.2, 66.72, -21.0),
        (0, 1, 0), (0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0),
    )
    # 4 sculpted tactile membrane keys & OUT LED indicator
    for kx in (-13.5, -4.5, 4.5, 13.5):
        b.add_beveled_box("Plastic_DarkGray", kx, 66.75, 16.5, 6.2, 0.8, 4.2, bevel=0.25)
    b.add_cylinder("LED_Out", -13.5, 66.85, 10.2, 1.7, 1.5, 0.9, axis="y", segs=16, bevel1=0.3)

    # Rear 8-terminal screw block at bottom (y = 0 .. 4.5)
    for sz in (-16.0, 16.0):
        for kx in (-15.0, -5.0, 5.0, 15.0):
            b.add_combo_screw("Metal_Silver", kx, 2.2, sz, r_head=2.4, h_head=1.8, axis="y", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=5.8, sign=-1.0)
    return b.export_glb(os.path.join(OUT_DIR, "tempController.glb"), target_size=(W, H, D))


# ---------------------------------------------------------------------------
# 9. Compact Industrial PLC Unit (90.0 x 62.0 x 100.0 mm)
#    10 individual dynamic LED slots: LED_Run, LED_Err, LED_I0..I3, LED_Q0..Q3
# ---------------------------------------------------------------------------
def build_plc_unit():
    b = Tier1Builder("plcUnit")
    W, H, D = 90.0, 62.0, 100.0

    # High-DPI PLC Faceplate (1024x1024)
    img = Image.new("RGB", (1024, 1024), (222, 226, 230))
    h_img = Image.new("L", (1024, 1024), 128)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    dr.rectangle([16, 16, 1008, 1008], outline=(52, 60, 72), width=8)
    # Header blue stripe
    dr.rectangle([24, 24, 1000, 156], fill=(18, 76, 166))
    dr.text((54, 48), "VOLTAIC  XBC-DR14E", fill=(248, 250, 255), font=load_font(62, True))
    # Input terminal labels (top)
    dr.rectangle([24, 170, 1000, 250], fill=(40, 46, 56))
    dr.text((52, 188), "L   N  PE  COM  I0.0  I0.1  I0.2  I0.3", fill=(238, 244, 252), font=load_font(42, True))
    # Status LED matrix panel
    dr.rounded_rectangle([48, 286, 976, 718], radius=24, fill=(32, 36, 44), outline=(110, 120, 136), width=6)
    dh.rounded_rectangle([48, 286, 976, 718], radius=24, fill=100, outline=180, width=6)
    dr.text((88, 326), "STATUS :    RUN       ERR", fill=(235, 240, 248), font=load_font(42, True))
    dr.text((88, 456), "INPUT  :   I0.0    I0.1    I0.2    I0.3", fill=(140, 238, 172), font=load_font(40, True))
    dr.text((88, 586), "OUTPUT :   Q0.0    Q0.1    Q0.2    Q0.3", fill=(252, 192, 112), font=load_font(40, True))
    # Output terminal labels (bottom)
    dr.rectangle([24, 756, 1000, 842], fill=(40, 46, 56))
    dr.text((52, 778), "24+ 0V COM  Q0.0  Q0.1  Q0.2  Q0.3  NC", fill=(238, 244, 252), font=load_font(40, True))
    dr.text((56, 896), "IEC 61131-3 LADDER · USB / RS-485", fill=(54, 62, 74), font=load_font(38, True))
    b.set_textured_material("PLC_Faceplate", img, height_img=h_img, default_rough=0.38, default_metal=0.04, normal_strength=1.8)

    # Stepped beveled DIN PLC enclosure (y = 0 .. 58)
    b.add_beveled_box("Plastic_DarkGray", 0, 16.0, 0, W, 32.0, D, bevel=1.3)
    b.add_din_clip("Plastic_Blue", 0, 0, 0.0, W, clip_h=3.6)
    b.add_beveled_box("Plastic_LightGray", 0, 44.0, 0, W - 1.5, 26.0, 68.0, bevel=1.4)
    # Side cooling louver ribs
    for sgn in (-1, 1):
        for kz in (-20.0, -10.0, 0.0, 10.0, 20.0):
            b.add_beveled_box("Plastic_DarkGray", sgn * (W * 0.5 - 0.5), 42.0, kz, 1.0, 16.0, 2.4, bevel=0.25)

    # Crisp planar faceplate on top of center deck (y = 57.05)
    b.add_quad(
        "PLC_Faceplate",
        (-42.5, 57.06, 32.0), (42.5, 57.06, 32.0), (42.5, 57.06, -32.0), (-42.5, 57.06, -32.0),
        (0, 1, 0), (0.02, 0.98), (0.98, 0.98), (0.98, 0.02), (0.02, 0.02),
    )
    # Hinged front programming port door bezel on right side
    b.add_beveled_box("Plastic_Blue", 32.0, 58.6, 22.0, 16.0, 3.2, 12.0, bevel=0.5)

    # 10 individual chamfered jewel LED light-pipes (y = 57.0 .. 62.0)
    b.add_cylinder("LED_Run", -8.0, 59.5, -10.0, 2.4, 2.1, 4.6, axis="y", segs=18, bevel1=0.5)
    b.add_cylinder("LED_Err",  6.0, 59.5, -10.0, 2.4, 2.1, 4.6, axis="y", segs=18, bevel1=0.5)
    for i in range(4):
        lx = -14.0 + i * 12.5
        b.add_cylinder(f"LED_I{i}", lx, 59.5,  1.5, 2.3, 2.0, 4.6, axis="y", segs=18, bevel1=0.5)
        b.add_cylinder(f"LED_Q{i}", lx, 59.5, 13.0, 2.3, 2.0, 4.6, axis="y", segs=18, bevel1=0.5)

    # Top (z=-42) & bottom (z=+42) 8-pole terminal bays = 16 recessed brass combo screws!
    for tz in (-42.0, 42.0):
        for k in range(9):
            bx = -40.0 + k * 10.0
            b.add_beveled_box("Plastic_DarkGray", bx, 35.5, tz, 1.5, 11.0, 14.5, bevel=0.2)
        for k in range(8):
            sx = -35.0 + k * 10.0
            b.add_combo_screw("Metal_Silver", sx, 34.5, tz, r_head=2.6, h_head=2.0, axis="y", drive="phillips",
                              washer_mat="Metal_Brass", washer_size=6.2)
    return b.export_glb(os.path.join(OUT_DIR, "plcUnit.glb"), target_size=(W, H, D))


def main():
    builders = [
        ("floatlessSwitch_8p", build_floatless_switch),
        ("socket_12p", build_socket_12p),
        ("socket_8p", build_socket_8p),
        ("acMotor3p", build_ac_motor_3p),
        ("terminalBlock_din", build_terminal_block_din),
        ("pushButton_22mm", build_pushbutton_22mm),
        ("fuse_2p", build_fuse_2p),
        ("tempController", build_temp_controller),
        ("plcUnit", build_plc_unit),
    ]
    print("=== Wave 4B Tier-1 Upgrade (9 files) ===")
    for label, fn in builders:
        info = fn()
        print(f"  [OK] {info['file']:24s} {info['kb']:6.1f} KB | tris={info['tris']:5d} | mats={info['mats']} | imgs={info['imgs']} | dims={info['dims']}")


if __name__ == "__main__":
    main()

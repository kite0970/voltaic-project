"""
Render 6 studio close-up visual verification contact sheets covering all 58 Tier-1 GLB models
in voltaic-project/public/models/ using Blender 5.0 EEVEE 3-point studio lighting.

Run with Blender 5.0+:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python /Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/render_tier1_showcase.py
"""

import math
import os
import bpy
from mathutils import Vector

MODELS_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"
OUT_DIR = "/Users/kimsuyeon/.gemini/antigravity-cli/brain/f2b228b6-8926-4841-b848-b20aba87832c"


def render_sheet(items, out_png, cols=5, cell_size=0.24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1800
    rows = math.ceil(len(items) / float(cols))
    scene.render.resolution_y = int(420 * rows)
    scene.eevee.taa_render_samples = 24

    world = bpy.data.worlds.new("ShowWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.055, 0.068, 0.092, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    for name, loc, rot_deg, energy, size in [
        ("KeyL", (1.2, -1.6, 1.8), (42, 0, 28), 110.0, 1.1),
        ("FillL", (-1.4, -1.2, 1.0), (54, 0, -45), 55.0, 1.5),
        ("RimL", (0.0, 1.5, 1.3), (-55, 0, 180), 70.0, 1.3),
    ]:
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        bpy.context.collection.objects.link(lo)

    for idx, (fname, rot_deg) in enumerate(items):
        r = idx // cols
        c = idx % cols
        gx = (c - (cols - 1) * 0.5) * cell_size
        gz = ((rows - 1) * 0.5 - r) * cell_size

        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, fname))
        new_objs = [o for o in bpy.context.scene.objects if o not in before]
        roots = [o for o in new_objs if o.parent is None]

        min_v = Vector((1e9, 1e9, 1e9))
        max_v = Vector((-1e9, -1e9, -1e9))
        for o in new_objs:
            if o.type == "MESH" and o.data:
                mw = o.matrix_world
                for v in o.data.vertices:
                    wc = mw @ v.co
                    min_v.x = min(min_v.x, wc.x); max_v.x = max(max_v.x, wc.x)
                    min_v.y = min(min_v.y, wc.y); max_v.y = max(max_v.y, wc.y)
                    min_v.z = min(min_v.z, wc.z); max_v.z = max(max_v.z, wc.z)

        center = (min_v + max_v) * 0.5
        span = max(max_v.x - min_v.x, max_v.y - min_v.y, max_v.z - min_v.z, 1e-5)
        sc = 0.175 / span

        holder = bpy.data.objects.new(f"Cell_{idx}_{fname}", None)
        bpy.context.collection.objects.link(holder)
        holder.location = (gx, 0.0, gz)
        holder.rotation_euler = tuple(math.radians(a) for a in rot_deg)

        for rt in roots:
            rt.parent = holder
            rt.location = (rt.location - center) * sc
            rt.scale = rt.scale * sc

    cam_data = bpy.data.cameras.new("ShowCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = cols * cell_size * 1.06
    cam_obj = bpy.data.objects.new("ShowCam", cam_data)
    cam_obj.location = (0.0, -2.0, 0.0)
    cam_obj.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[RENDERED] {out_png}")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    sheets = [
        ("tier1_sheet1_basic.png", [
            ("resistor.glb", (36, 0, -24)),
            ("capacitor.glb", (28, 0, -32)),
            ("diode.glb", (36, 0, -24)),
            ("led.glb", (26, 0, -35)),
            ("cds.glb", (24, 0, -28)),
            ("buzzer.glb", (34, 0, -26)),
            ("lamp.glb", (26, 0, -28)),
            ("fuse.glb", (30, 0, -26)),
            ("fuse_holder.glb", (32, 0, -28)),
            ("battery_9v.glb", (36, 0, -28)),
        ]),
        ("tier1_sheet2_power_meters.png", [
            ("battery_1_5v.glb", (38, 0, -30)),
            ("battery_3v.glb", (38, 0, -30)),
            ("battery_6v.glb", (38, 0, -28)),
            ("battery_12v.glb", (40, 0, -24)),
            ("battery_24v.glb", (38, 0, -28)),
            ("ammeter.glb", (46, 0, -22)),
            ("voltmeter.glb", (46, 0, -22)),
            ("breadboard.glb", (48, 0, -24)),
            ("breadboard_link.glb", (28, 0, -30)),
            ("terminalBlock.glb", (28, 0, -32)),
        ]),
        ("tier1_sheet3_switches.png", [
            ("pushButton.glb", (32, 0, -28)),
            ("pushButton_tactile.glb", (32, 0, -28)),
            ("slideSwitch.glb", (34, 0, -32)),
            ("toggleSwitch.glb", (28, 0, -34)),
            ("potentiometer.glb", (32, 0, -30)),
            ("selectorSwitch.glb", (28, 0, -28)),
            ("selectorSwitch_pcb.glb", (32, 0, -30)),
            ("emergencyStop.glb", (26, 0, -34)),
            ("limitSwitch.glb", (24, 0, -26)),
            ("relay.glb", (34, 0, -28)),
        ]),
        ("tier1_sheet4_smartlock_ccby.png", [
            ("arduinoUno.glb", (44, 0, -26)),
            ("mfrc522.glb", (48, 0, -24)),
            ("rfidCard.glb", (54, 0, -18)),
            ("keypad4x4.glb", (52, 0, -20)),
            ("lcd1602_i2c.glb", (44, 0, -24)),
            ("dcMotor.glb", (28, 0, -34)),
            ("servo.glb", (24, 0, -38)),
            ("terminalBlock_3p.glb", (28, 0, -32)),
            ("pushButton_22mm.glb", (30, 0, -28)),
            ("pilotLamp.glb", (28, 0, -28)),
        ]),
        ("tier1_sheet5_industrial_a.png", [
            ("breaker.glb", (26, 0, -32)),
            ("contactor.glb", (26, 0, -30)),
            ("thermalRelay.glb", (26, 0, -30)),
            ("timer.glb", (34, 0, -26)),
            ("alarm.glb", (26, 0, -26)),
            ("mccb_3p.glb", (40, 0, -26)),
            ("eocr_12p.glb", (42, 0, -26)),
            ("relay_8p.glb", (30, 0, -30)),
            ("flickerRelay_8p.glb", (38, 0, -26)),
            ("floatlessSwitch_8p.glb", (38, 0, -26)),
        ]),
        ("tier1_sheet6_industrial_b.png", [
            ("socket_12p.glb", (44, 0, -26)),
            ("socket_8p.glb", (44, 0, -26)),
            ("acMotor3p.glb", (28, 0, -36)),
            ("terminalBlock_din.glb", (42, 0, -28)),
            ("fuse_2p.glb", (36, 0, -28)),
            ("tempController.glb", (42, 0, -26)),
            ("plcUnit.glb", (42, 0, -24)),
            ("battery.glb", (36, 0, -28)),
        ]),
    ]
    for out_name, items in sheets:
        cols = 5 if len(items) >= 9 else 4
        render_sheet(items, os.path.join(OUT_DIR, out_name), cols=cols)


if __name__ == "__main__":
    main()

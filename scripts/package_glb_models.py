import os
import json
import struct
import shutil
import urllib.parse

SRC_DIR = "/Users/kimsuyeon/Downloads/3d/electronics_components"
OUT_DIR = "/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models"

MODEL_MAP = {
    # 27 Primary ComponentType models
    "battery.glb": "battery_9V.gltf",
    "pushButton.glb": "push button/botton.gltf",
    "slideSwitch.glb": "Switch/Selector Switch - SS12D00.gltf",
    "toggleSwitch.glb": "Switch/MTS-102.gltf",
    "cds.glb": "CDS/GL5528 CDS.gltf",
    "resistor.glb": "RESISTOR/marron 1.1k.gltf",
    "potentiometer.glb": "POTENTIOMETER/POTENTIOMETER.gltf",
    "fuse.glb": "FUSE GLASS/3A Fuse.gltf",
    "diode.glb": "DIODE/DIODE.gltf",
    "led.glb": "led_5mm.glb",
    "lamp.glb": "LAMP/Miniature Lamp E10.gltf",
    "dcMotor.glb": "DC MOTOR/DC Brushed Motor.gltf",
    "buzzer.glb": "BUZZER/Piezo Buzzer 12mm.gltf",
    "servo.glb": "SERVO MOTOR/ServoMotor.gltf",
    "ammeter.glb": "METER/Ammeter DC A.gltf",
    "voltmeter.glb": "METER/Voltmeter DC V.gltf",
    "selectorSwitch.glb": "Switch/Rotary Selector Switch 22mm.gltf",
    "relay.glb": "CIT AUTOMOTIVE RELAY/CIT AUTOMOTIVE RELAY.gltf",
    "timer.glb": "TIMER RELAY/Timer Relay 12V.gltf",
    "pilotLamp.glb": "PILOT LAMP/Pilot Lamp 22mm.gltf",
    "alarm.glb": "ALARM/Siren Alarm 12V.gltf",
    "emergencyStop.glb": "Switch/Emergency Switch.gltf",
    "limitSwitch.glb": "LIMIT SWITCH/Limit Switch Roller.gltf",
    "breaker.glb": "BREAKER/DC Circuit Breaker 1P.gltf",
    "capacitor.glb": "CAPACITOR/C-VERT__D-4__L-5__P-1,5__TMP-105__C-1u__U-16.gltf",
    "contactor.glb": "CONTACTOR/Magnetic Contactor MC.gltf",
    "thermalRelay.glb": "THERMAL RELAY/Thermal Overload Relay THR.gltf",
    "terminalBlock.glb": "TERMINAL SCREW/TERMINAL SCREW.gltf",
    # 6 Battery Voltage Variants (1.5V, 3V, 6V, 9V, 12V, 24V)
    "battery_1_5v.glb": "BATTERY/Battery Holder 1xAA 1.5V.gltf",
    "battery_3v.glb": "BATTERY/Battery Holder 2xAA 3V.gltf",
    "battery_6v.glb": "BATTERY/Battery Holder 4xAA 6V.gltf",
    "battery_9v.glb": "battery_9V.gltf",
    "battery_12v.glb": "BATTERY/Battery Holder 8xAA 12V.gltf",
    "battery_24v.glb": "BATTERY/SMPS 24V 5A.gltf",
    # 4 Additional Hardware Variants
    "fuse_holder.glb": "FUSE GLASS/Fuse Holder.gltf",
    "pushButton_tactile.glb": "tactile switch/tactil_btn_sq v4.glb",
    "selectorSwitch_pcb.glb": "Switch/Selector Switch.gltf",
    "terminalBlock_3p.glb": "bornera-3/bornera-3.gltf",
}


def gltf_to_glb(src_path, dst_path):
    if src_path.endswith(".glb"):
        shutil.copy2(src_path, dst_path)
        return os.path.getsize(dst_path)

    with open(src_path, "r", encoding="utf-8") as f:
        gltf = json.load(f)

    bin_uri = urllib.parse.unquote(gltf["buffers"][0]["uri"])
    bin_path = os.path.join(os.path.dirname(src_path), bin_uri)
    with open(bin_path, "rb") as f:
        bin_bytes = bytearray(f.read())

    while len(bin_bytes) % 4 != 0:
        bin_bytes.append(0)

    # Remove external URI for embedded GLB buffer 0
    gltf["buffers"] = [{"byteLength": len(bin_bytes)}]

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    with open(dst_path, "wb") as f:
        # GLB Header: magic ('glTF'), version (2), total_length
        f.write(struct.pack("<4sII", b"glTF", 2, total_length))
        # Chunk 0 (JSON): chunkLength, chunkType (0x4E4F534A = 'JSON')
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        # Chunk 1 (BIN): chunkLength, chunkType (0x004E4942 = 'BIN\0')
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)

    return total_length


def verify_glb(glb_path):
    with open(glb_path, "rb") as f:
        magic, version, total_len = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and version == 2, f"Invalid header in {glb_path}"
        j_len, j_type = struct.unpack("<II", f.read(8))
        assert j_type == 0x4E4F534A, f"Invalid JSON chunk in {glb_path}"
        gltf = json.loads(f.read(j_len).decode("utf-8"))
        b_len, b_type = struct.unpack("<II", f.read(8))
        assert b_type == 0x004E4942, f"Invalid BIN chunk in {glb_path}"
        bin_data = f.read(b_len)
        assert len(bin_data) == b_len, f"Truncated BIN chunk in {glb_path}"
        assert "uri" not in gltf["buffers"][0], f"External URI still present in {glb_path}"
        acc_pos = gltf["accessors"][0]
        dims = [round(b - a, 2) for a, b in zip(acc_pos["min"], acc_pos["max"])]
        mats = [m.get("name") for m in gltf.get("materials", [])]
        return len(mats), dims


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    total_bytes = 0
    for out_name, rel_src in sorted(MODEL_MAP.items()):
        src_path = os.path.join(SRC_DIR, rel_src)
        dst_path = os.path.join(OUT_DIR, out_name)
        sz = gltf_to_glb(src_path, dst_path)
        mat_cnt, dims = verify_glb(dst_path)
        total_bytes += sz
        print(f"[PACKAGED] {out_name:26s} | {sz/1024:6.1f} KB | mats={mat_cnt} | dims={dims} <- {rel_src}")
    print(f"\nSuccessfully packaged {len(MODEL_MAP)} .glb files ({total_bytes/1024/1024:.2f} MB total) into {OUT_DIR}")


if __name__ == "__main__":
    main()

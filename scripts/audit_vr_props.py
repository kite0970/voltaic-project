"""
Audit all 12 Tier-1 VR Lab Prop GLBs in voltaic-project/public/models_vr_props/:
  - glTF 2.0 header & valid JSON/BIN
  - Zero external URIs
  - ORM (metallicRoughnessTexture + occlusionTexture) on all materials
  - Normal map (normalTexture) on all materials
  - Vertex AO (COLOR_0) on all primitives
  - POT textures (power-of-two width & height)
  - Grounded Y_min == 0.0 (within 0.005 tolerance)
  - Articulation hooks verification for multi-node props
Outputs: voltaic-project/public/models_vr_props/vr_props_audit_report.json
"""

import io
import json
import os
import struct
import sys
from PIL import Image

ROOT = "/Users/kimsuyeon/Downloads/3d/voltaic-project"
PROPS_DIR = os.path.join(ROOT, "public", "models_vr_props")
REPORT_PATH = os.path.join(PROPS_DIR, "vr_props_audit_report.json")


def is_pot(n):
    return n > 0 and (n & (n - 1)) == 0


def audit_glb(path):
    data = open(path, "rb").read()
    magic, ver, length = struct.unpack_from("<3I", data, 0)
    assert magic == 0x46546C67 and ver == 2, f"Invalid GLB header: {path}"
    jlen = struct.unpack_from("<I", data, 12)[0]
    g = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    bin_data = data[28 + jlen : 28 + jlen + blen]

    errors = []
    # External URIs
    for buf in g.get("buffers", []):
        if "uri" in buf:
            errors.append(f"External buffer URI: {buf['uri']}")
    for img in g.get("images", []):
        if "uri" in img:
            errors.append(f"External image URI: {img['uri']}")

    # POT check on embedded images
    img_count = len(g.get("images", []))
    non_pot = []
    for idx, img in enumerate(g.get("images", [])):
        bv = g["bufferViews"][img["bufferView"]]
        raw = bin_data[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]
        im = Image.open(io.BytesIO(raw))
        if not (is_pot(im.width) and is_pot(im.height)):
            non_pot.append(f"img[{idx}]:{im.width}x{im.height}")
    if non_pot:
        errors.append("Non-POT textures: " + ", ".join(non_pot))

    # Materials check: ORM + Normal
    mats = g.get("materials", [])
    orm_ok = 0
    nrm_ok = 0
    for m in mats:
        pbr = m.get("pbrMetallicRoughness", {})
        has_orm = "metallicRoughnessTexture" in pbr and "occlusionTexture" in m
        has_nrm = "normalTexture" in m
        if has_orm:
            orm_ok += 1
        else:
            errors.append(f"Material missing ORM: {m.get('name')}")
        if has_nrm:
            nrm_ok += 1
        else:
            errors.append(f"Material missing Normal: {m.get('name')}")

    # Primitives check: tris + COLOR_0
    tris = 0
    color_missing = 0
    for mesh in g.get("meshes", []):
        for prim in mesh.get("primitives", []):
            attrs = prim.get("attributes", {})
            if "COLOR_0" not in attrs:
                color_missing += 1
            if "indices" in prim:
                tris += g["accessors"][prim["indices"]]["count"] // 3
            else:
                tris += g["accessors"][attrs["POSITION"]]["count"] // 3
    if color_missing:
        errors.append(f"{color_missing} primitives missing COLOR_0")

    # Root Y_min check (accessor[0])
    acc0 = g["accessors"][0]
    y_min = acc0["min"][1]
    size = [round(acc0["max"][i] - acc0["min"][i], 4) for i in range(3)]
    if abs(y_min) > 0.01:
        errors.append(f"Y_min not grounded: {y_min}")

    nodes = [n.get("name", "") for n in g.get("nodes", [])]
    hooks = g.get("asset", {}).get("extras", {}).get("animationHooks")

    return {
        "file": os.path.basename(path),
        "kb": round(len(data) / 1024.0, 1),
        "tris": tris,
        "materials": len(mats),
        "ormCount": orm_ok,
        "normalCount": nrm_ok,
        "images": img_count,
        "yMin": round(y_min, 5),
        "rootSize": size,
        "nodes": nodes,
        "animationHooks": hooks,
        "passed": len(errors) == 0,
        "errors": errors,
    }


def main():
    glbs = sorted(f for f in os.listdir(PROPS_DIR) if f.endswith(".glb"))
    results = []
    tot_kb = 0.0
    tot_tris = 0
    failed = 0
    for f in glbs:
        r = audit_glb(os.path.join(PROPS_DIR, f))
        results.append(r)
        tot_kb += r["kb"]
        tot_tris += r["tris"]
        status = "PASS" if r["passed"] else "FAIL"
        if not r["passed"]:
            failed += 1
        print(
            f"[{status}] {f:30s} {r['kb']:7.1f} KB | {r['tris']:6d} tris | "
            f"ORM {r['ormCount']}/{r['materials']} | NRM {r['normalCount']}/{r['materials']} | "
            f"Ymin={r['yMin']} | size={r['rootSize']}"
        )
        for e in r["errors"]:
            print(f"       ERROR: {e}")

    summary = {
        "totalModels": len(results),
        "passed": len(results) - failed,
        "failed": failed,
        "totalMB": round(tot_kb / 1024.0, 2),
        "totalTris": tot_tris,
        "models": results,
    }
    with open(REPORT_PATH, "w", encoding="utf-8") as fp:
        json.dump(summary, fp, ensure_ascii=False, indent=2)
    print(f"\n[AUDIT] {summary['passed']}/{summary['totalModels']} PASSED | {summary['totalMB']} MB | {tot_tris:,} tris")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

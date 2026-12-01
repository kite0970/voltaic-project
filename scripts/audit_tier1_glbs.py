"""
Tier-1 GLB Quality Audit across all 58 models in voltaic-project/public/models/.
Verifies:
  - glTF 2.0 binary header & zero external URIs
  - Every material has metallicRoughnessTexture (ORM) AND normalTexture
  - Every primitive has POSITION, NORMAL, TEXCOORD_0, COLOR_0 (Vertex AO)
  - Every embedded PNG/JPEG image has Power-of-Two (POT) dimensions
  - accessors[0] min[1] == 0.0 (resting cleanly on Y=0)
Writes summary JSON to voltaic-project/public/models/tier1_upgrade_report.json.
"""

import io
import json
import os
import pathlib
import struct
import sys
from PIL import Image

MODELS_DIR = pathlib.Path("/Users/kimsuyeon/Downloads/3d/voltaic-project/public/models")
REPORT_PATH = MODELS_DIR / "tier1_upgrade_report.json"


def is_pot(n):
    return n > 0 and (n & (n - 1)) == 0


def audit_one(path):
    data = path.read_bytes()
    magic, version, total_len = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and version == 2 and total_len == len(data), f"Bad GLB header: {path.name}"
    jlen, jtype = struct.unpack_from("<II", data, 12)
    assert jtype == 0x4E4F534A
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    blen, btype = struct.unpack_from("<II", data, 20 + jlen)
    assert btype == 0x004E4942
    bin_data = data[28 + jlen : 28 + jlen + blen]

    errors = []
    # External URI check
    for buf in gltf.get("buffers", []):
        if "uri" in buf:
            errors.append("External buffer URI found")
    for img in gltf.get("images", []):
        if "uri" in img:
            errors.append("External image URI found")

    # POT texture check
    img_sizes = []
    for i, img in enumerate(gltf.get("images", [])):
        bv = gltf["bufferViews"][img["bufferView"]]
        raw = bin_data[bv.get("byteOffset", 0) : bv.get("byteOffset", 0) + bv["byteLength"]]
        im = Image.open(io.BytesIO(raw))
        w, h = im.size
        img_sizes.append(f"{w}x{h}")
        if not (is_pot(w) and is_pot(h)):
            errors.append(f"Non-POT image[{i}]: {w}x{h}")

    # Material PBR check
    mats = gltf.get("materials", [])
    orm_cnt = sum(1 for m in mats if "metallicRoughnessTexture" in m.get("pbrMetallicRoughness", {}))
    nrm_cnt = sum(1 for m in mats if "normalTexture" in m)
    if orm_cnt != len(mats):
        errors.append(f"Missing ORM on {len(mats) - orm_cnt}/{len(mats)} materials")
    if nrm_cnt != len(mats):
        errors.append(f"Missing Normal on {len(mats) - nrm_cnt}/{len(mats)} materials")

    # Primitive attributes check
    tris = 0
    for mesh in gltf.get("meshes", []):
        for pr in mesh.get("primitives", []):
            attrs = pr.get("attributes", {})
            for req in ("POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0"):
                if req not in attrs:
                    errors.append(f"Missing attribute {req}")
            if "indices" in pr:
                tris += gltf["accessors"][pr["indices"]]["count"] // 3
            else:
                tris += gltf["accessors"][attrs["POSITION"]]["count"] // 3

    acc0 = gltf["accessors"][0]
    dims = [round(acc0["max"][k] - acc0["min"][k], 2) for k in range(3)]
    if abs(acc0["min"][1]) > 0.002:
        errors.append(f"min Y != 0: {acc0['min'][1]}")

    return {
        "file": path.name,
        "kb": round(len(data) / 1024.0, 1),
        "tris": tris,
        "mats": len(mats),
        "ormMats": orm_cnt,
        "normalMats": nrm_cnt,
        "images": len(gltf.get("images", [])),
        "dimsMm": dims,
        "errors": errors,
    }


def main():
    glbs = sorted(MODELS_DIR.glob("*.glb"))
    parts = [audit_one(p) for p in glbs]
    failed = [p for p in parts if p["errors"]]

    tot_kb = sum(p["kb"] for p in parts)
    tot_tris = sum(p["tris"] for p in parts)

    report = {
        "tier": "Tier 1 Upgraded (3-Map PBR BaseColor+ORM+Normal, Cavity Vertex AO, Chamfered CAD)",
        "totalFiles": len(parts),
        "passed": len(parts) - len(failed),
        "failed": len(failed),
        "totalMB": round(tot_kb / 1024.0, 2),
        "totalTris": tot_tris,
        "ormCoverage": f"{sum(1 for p in parts if p['ormMats'] == p['mats'])}/{len(parts)}",
        "normalCoverage": f"{sum(1 for p in parts if p['normalMats'] == p['mats'])}/{len(parts)}",
        "parts": parts,
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"=== Tier-1 GLB Audit: {report['passed']}/{report['totalFiles']} PASSED | {report['totalMB']} MB | {tot_tris} tris ===")
    print(f"    ORM Coverage: {report['ormCoverage']} | Normal Coverage: {report['normalCoverage']}")
    for p in failed:
        print(f"  [FAIL] {p['file']}: {p['errors']}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

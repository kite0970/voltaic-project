"""
Sync all 38 matching Tier-1 GLBs to voltaic-project/circuit-lab-vr/public/models/
AND generate Draco + WebP compressed mirror in voltaic-project/public/models_compressed/
using Blender 5.0 headless.

Run with Blender 5.0+:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python /Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/sync_and_compress_tier1.py
"""

import json
import os
import shutil
import bpy

ROOT = "/Users/kimsuyeon/Downloads/3d/voltaic-project"
SRC_DIR = os.path.join(ROOT, "public", "models")
VR_DIR = os.path.join(ROOT, "circuit-lab-vr", "public", "models")
CMP_DIR = os.path.join(ROOT, "public", "models_compressed")
REPORT_PATH = os.path.join(CMP_DIR, "compression_report.json")


def sync_vr_models():
    synced = []
    for fname in sorted(os.listdir(VR_DIR)):
        if not fname.endswith(".glb"):
            continue
        src_name = fname.replace(" (1).glb", ".glb")
        src_path = os.path.join(SRC_DIR, src_name)
        dst_path = os.path.join(VR_DIR, fname)
        if os.path.exists(src_path):
            shutil.copy2(src_path, dst_path)
            synced.append(fname)
    print(f"[SYNC] Synced {len(synced)} Tier-1 GLB models -> {VR_DIR}")
    return synced


def compress_one(fname):
    src_path = os.path.join(SRC_DIR, fname)
    dst_path = os.path.join(CMP_DIR, fname)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src_path)

    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.data and o.data.color_attributes:
            o.data.color_attributes.active_color_index = 0

    bpy.ops.export_scene.gltf(
        filepath=dst_path,
        export_format="GLB",
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=82,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_draco_color_quantization=8,
    )

    src_kb = os.path.getsize(src_path) / 1024.0
    dst_kb = os.path.getsize(dst_path) / 1024.0
    pct = round((1.0 - dst_kb / max(0.01, src_kb)) * 100.0, 1)
    return {"file": fname, "srcKB": round(src_kb, 1), "dstKB": round(dst_kb, 1), "savedPct": pct}


def main():
    synced = sync_vr_models()
    os.makedirs(CMP_DIR, exist_ok=True)
    results = []
    tot_src = 0.0
    tot_dst = 0.0

    for fname in sorted(os.listdir(SRC_DIR)):
        if not fname.endswith(".glb"):
            continue
        info = compress_one(fname)
        results.append(info)
        tot_src += info["srcKB"]
        tot_dst += info["dstKB"]
        print(f"[CMP] {fname:26s} {info['srcKB']:6.1f} KB -> {info['dstKB']:5.1f} KB (-{info['savedPct']:4.1f}%)")

    summary = {
        "compression": "Draco (level=6, pos=14b, nrm=10b, uv=12b, col=8b) + WebP (q=82)",
        "vrSyncedCount": len(synced),
        "totalFiles": len(results),
        "totalSrcMB": round(tot_src / 1024.0, 2),
        "totalDstMB": round(tot_dst / 1024.0, 2),
        "totalSavedPct": round((1.0 - tot_dst / max(0.01, tot_src)) * 100.0, 1),
        "files": results,
    }
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"\n[DONE] Compressed {len(results)} GLBs: {summary['totalSrcMB']} MB -> {summary['totalDstMB']} MB (-{summary['totalSavedPct']}%)")


if __name__ == "__main__":
    main()

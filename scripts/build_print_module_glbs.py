"""STL/3MF 출력 모듈을 /preview에서 볼 수 있는 GLB로 변환한다.

public/models_3dprint/ 의 출력용 원본(STL/3MF)을 읽어 public/models_3dprint_glb/ 에
모듈별 단일 GLB로 저장한다. 규격은 public/models_everyday/ 와 같다.

- 출력 원본은 Z-up(mm)이므로 Y-up으로 돌리고 바닥을 Y=0, X·Z 중심을 원점에 맞춘다.
- 조립 좌표로 들어 있는 3MF(카운트다운 타이머)는 파트 위치를 그대로 두고,
  파트가 따로 뽑힌 모듈은 원본 좌표가 서로 어긋나므로 한 줄로 나열한다.
- 셀 홀더처럼 삼각형이 지나치게 많은 파트는 목표 삼각형 수로 감축한다.

실행: python3 scripts/build_print_module_glbs.py
"""

from __future__ import annotations

import json
import pathlib
import sys

import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "models_3dprint"
DST = ROOT / "public" / "models_3dprint_glb"

# 파트 색: 출력물 느낌의 무채색 + 파트 구분용 색
PALETTE = {
    "body": [0.62, 0.64, 0.66, 1.0],
    "accent": [0.36, 0.40, 0.45, 1.0],
    "light": [0.86, 0.87, 0.85, 1.0],
    "clear": [0.80, 0.86, 0.90, 1.0],
}

# layout="row": 파트를 한 줄로 나열, "assembly": 원본 좌표(조립 상태) 유지
MODULES = [
    {
        "file": "printMorseKey.glb",
        "layout": "assembly",
        "parts": [
            # 키 전체 형상이 한 파일에 들어 있어 그대로 쓴다.
            {"src": "morse-key/morse-key.stl", "nodes": {"<mesh>": "morse-key"}, "color": "accent"},
        ],
    },
    {
        "file": "printUsbPowerbank.glb",
        "layout": "row",
        "parts": [
            {"src": "usb-powerbank/enclosure-base.3mf", "nodes": {"Body12": "enclosure-base"}, "color": "body", "tris": 4000},
            {"src": "usb-powerbank/cell-holder-31mm.3mf", "nodes": {"Body70": "cell-holder-31mm"}, "color": "accent", "tris": 12000},
            {"src": "usb-powerbank/enclosure-top.3mf", "nodes": {"Body10": "enclosure-top"}, "color": "body", "tris": 4000},
        ],
    },
    {
        "file": "printEpaperLogger.glb",
        "layout": "row",
        "parts": [
            {"src": "epaper-climate-logger/case-back.3mf", "nodes": {"1": "case-back"}, "color": "body"},
            {"src": "epaper-climate-logger/case-front.3mf", "nodes": {"1": "case-front"}, "color": "light"},
        ],
    },
    {
        "file": "printCountdownTimer.glb",
        "layout": "assembly",
        "parts": [
            {
                "src": "countdown-timer/countdown-timer-case.3mf",
                "nodes": {
                    "Top": "case-top",
                    "Bottom": "case-bottom",
                    "LCD Backplate": "lcd-backplate",
                    "Battery Backplate": "battery-backplate",
                    "Bottom 2 Rail": "bottom-rail-2",
                    "Bottom 4 Rail": "bottom-rail-4",
                },
                "tris": {"Top": 10000, "Bottom": 10000},
                "color": "body",
            },
        ],
    },
    {
        "file": "printBusyLight.glb",
        "layout": "row",
        "parts": [
            {"src": "busy-light/door-hook-enclosure.3mf", "nodes": {"Door Clip": "door-hook"}, "color": "body"},
            {"src": "busy-light/diffusers.3mf", "nodes": {"1": "interior-diffuser", "2": "exterior-diffuser"}, "color": "clear"},
        ],
    },
]

UP_Y = trimesh.transformations.rotation_matrix(-np.pi / 2, [1.0, 0.0, 0.0])


def load_parts(path: pathlib.Path) -> list[tuple[str, trimesh.Trimesh]]:
    loaded = trimesh.load(path, force=None)
    if isinstance(loaded, trimesh.Trimesh):
        return [("<mesh>", loaded)]
    parts = []
    for node in loaded.graph.nodes_geometry:
        transform, geom_name = loaded.graph[node]
        mesh = loaded.geometry[geom_name].copy()
        mesh.apply_transform(transform)
        parts.append((geom_name, mesh))
    return parts


def tri_target(spec_part: dict, geom_name: str) -> int | None:
    target = spec_part.get("tris")
    if isinstance(target, dict):
        return target.get(geom_name)
    return target


def simplify(mesh: trimesh.Trimesh, target: int | None) -> trimesh.Trimesh:
    if not target or len(mesh.faces) <= target:
        return mesh
    out = mesh.simplify_quadric_decimation(face_count=target)
    return out if out is not None else mesh


def add_part(scene: trimesh.Scene, node: str, mesh: trimesh.Trimesh, color: str) -> None:
    mesh.visual = trimesh.visual.TextureVisuals(
        material=PBRMaterial(name=node, baseColorFactor=PALETTE[color], metallicFactor=0.05, roughnessFactor=0.72)
    )
    scene.add_geometry(mesh, geom_name=node, node_name=node, metadata={"name": node})


def build(spec: dict) -> dict:
    parts: list[tuple[str, trimesh.Trimesh, str]] = []
    for spec_part in spec["parts"]:
        src_path = SRC / spec_part["src"]
        for geom_name, mesh in load_parts(src_path):
            node = spec_part["nodes"].get(geom_name, f"{src_path.stem}-{geom_name}")
            mesh.apply_transform(UP_Y)
            parts.append((node, simplify(mesh, tri_target(spec_part, geom_name)), spec_part["color"]))

    if spec["layout"] == "row":
        gap = max(4.0, max(max(m.extents) for _, m, _ in parts) * 0.08)
        cursor = 0.0
        for _, mesh, _ in parts:
            lo, hi = mesh.bounds
            mesh.apply_translation([-lo[0] + cursor, -lo[1], -(lo[2] + hi[2]) / 2.0])
            cursor += (hi[0] - lo[0]) + gap
        xs = [c for m in (m for _, m, _ in parts) for c in (m.bounds[0][0], m.bounds[1][0])]
        shift = -(min(xs) + max(xs)) / 2.0
        scene = trimesh.Scene()
        for node, mesh, color in parts:
            mesh.apply_translation([shift, 0.0, 0.0])
            add_part(scene, node, mesh, color)
    else:
        scene = trimesh.Scene()
        for node, mesh, color in parts:
            add_part(scene, node, mesh, color)
        lo, hi = scene.bounds
        scene.apply_translation([-(lo[0] + hi[0]) / 2.0, -lo[1], -(lo[2] + hi[2]) / 2.0])

    glb = scene.export(file_type="glb")
    out = DST / spec["file"]
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(glb)

    lo, hi = scene.bounds
    return {
        "file": spec["file"],
        "nodes": [node for node, _, _ in parts],
        "dims": [round(float(v), 2) for v in (hi - lo)],
        "tris": int(sum(len(m.faces) for _, m, _ in parts)),
        "kb": round(len(glb) / 1024.0, 1),
    }


def main() -> int:
    report = [build(spec) for spec in MODULES]
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

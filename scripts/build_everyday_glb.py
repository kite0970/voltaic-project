"""생활 사물 외형 GLB(초인종·손풍기)를 코드로 생성한다.

public/models_everyday/ 규격과 같게 저장한다.

- 단위 mm (1 unit = 1 mm), Y-up, 바닥 중심이 원점 (Y_min = 0)
- 파트는 조립 좌표 그대로 두고 노드로 나눠 한 GLB에 담는다
- 재질은 pbrMetallicRoughness (baseColor / metallic / roughness)

실행:  python3 scripts/build_everyday_glb.py
"""

from __future__ import annotations

import math
import os

import numpy as np
import trimesh
from shapely.geometry import box
from trimesh.creation import annulus, box as box_mesh, cylinder, icosphere
from trimesh.visual.material import PBRMaterial

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "models_everyday")


# ---------------------------------------------------------------- helpers
def rounded_rect(width: float, height: float, radius: float, quad_segs: int = 10):
    """중심이 (0,0)인 둥근 사각형 폴리곤."""
    radius = min(radius, min(width, height) / 2 - 1e-6)
    core = box(-(width / 2 - radius), -(height / 2 - radius), width / 2 - radius, height / 2 - radius)
    return core.buffer(radius, quad_segs=quad_segs, join_style="round")


def plate(width: float, height: float, depth: float, radius: float, z0: float = 0.0, quad_segs: int = 10) -> trimesh.Trimesh:
    """XY 평면 둥근 사각형을 +Z로 depth만큼 밀어낸 판. z0는 앞면 시작 위치."""
    poly = rounded_rect(width, height, radius, quad_segs)
    mesh = trimesh.creation.extrude_polygon(poly, height=depth, engine="earcut")
    mesh.apply_translation([0, 0, z0])
    return mesh


def tube(outer_r: float, inner_r: float, depth: float, sections: int = 96) -> trimesh.Trimesh:
    """축이 Z인 얇은 고리(링)."""
    return annulus(r_min=inner_r, r_max=outer_r, height=depth, sections=sections)


def cyl(radius: float, depth: float, z0: float = 0.0, sections: int = 96) -> trimesh.Trimesh:
    mesh = cylinder(radius=radius, height=depth, sections=sections)
    mesh.apply_translation([0, 0, z0 + depth / 2])
    return mesh


def bar(length: float, width: float, depth: float) -> trimesh.Trimesh:
    """X로 length, Y로 width, Z로 depth인 막대. 중심이 원점."""
    return box_mesh(extents=[length, width, depth])


def at(mesh: trimesh.Trimesh, x: float = 0.0, y: float = 0.0, z: float = 0.0, rz: float = 0.0, rx: float = 0.0) -> trimesh.Trimesh:
    out = mesh.copy()
    if rx:
        out.apply_transform(trimesh.transformations.rotation_matrix(math.radians(rx), [1, 0, 0]))
    if rz:
        out.apply_transform(trimesh.transformations.rotation_matrix(math.radians(rz), [0, 0, 1]))
    out.apply_translation([x, y, z])
    return out


def mat(name: str, color, metallic: float, roughness: float) -> PBRMaterial:
    return PBRMaterial(
        name=name,
        baseColorFactor=list(color) + [1.0],
        metallicFactor=metallic,
        roughnessFactor=roughness,
        doubleSided=False,
    )


def paint(mesh: trimesh.Trimesh, material: PBRMaterial) -> trimesh.Trimesh:
    """법선을 바깥으로 정리하고 재질을 입힌다."""
    mesh = mesh.copy()
    mesh.remove_unreferenced_vertices()
    trimesh.repair.fix_normals(mesh, multibody=True)
    # 면마다 법선을 따로 갖게 해서 판재 모서리가 뭉개지지 않게 한다
    mesh.unmerge_vertices()
    mesh.visual = trimesh.visual.TextureVisuals(material=material)
    return mesh


# ---------------------------------------------------------------- 초인종
def build_doorbell() -> trimesh.Scene:
    # 실제 현관 초인종 크기: 폭 62 × 높이 108 × 깊이 22 mm
    body = mat("DoorbellBody", (0.93, 0.93, 0.90), 0.05, 0.45)
    accent = mat("DoorbellAccent", (0.80, 0.81, 0.82), 0.25, 0.35)
    button = mat("DoorbellButton", (0.86, 0.87, 0.88), 0.10, 0.30)
    led = mat("DoorbellLed", (0.95, 0.32, 0.30), 0.00, 0.25)
    label = mat("DoorbellLabel", (0.97, 0.97, 0.95), 0.00, 0.55)

    parts = {}

    # 벽에 붙는 뒤판 (살짝 큰 판)
    parts["WallPlate"] = paint(plate(62, 108, 5, 9, z0=0), accent)

    # 본체: 뒤판 위에 얹히는 둥근 사각 기둥
    parts["Housing"] = paint(plate(56, 102, 13, 8.5, z0=5), body)

    # 앞면 테두리(베젤): 한 단 들어간 판
    parts["Bezel"] = paint(plate(50, 94, 3.6, 7.5, z0=17.0), accent)

    # 중앙 상단의 원형 버튼: 링 + 캡
    button_y = 16.0
    parts["ButtonRing"] = paint(at(tube(21.0, 17.4, 2.8), y=button_y, z=19.6), accent)
    cap = cyl(17.0, 2.2, z0=0, sections=96)
    dome = icosphere(subdivisions=3, radius=17.0)
    dome.apply_scale([1.0, 1.0, 0.20])
    dome.apply_translation([0, 0, 2.2])
    cap = trimesh.boolean.union([cap, dome], engine="manifold")
    cap.apply_translation([0, button_y, 19.8])
    parts["Button"] = paint(cap, button)

    # 버튼 아래 LED
    parts["Led"] = paint(at(cyl(2.6, 1.6, z0=0, sections=48), y=-9.0, z=20.0), led)

    # 하단 이름표 홈
    parts["Label"] = paint(at(plate(34, 14, 1.6, 3.0, z0=20.3), y=-31.0), label)

    # 네 모서리 나사 머리 (베젤 위에 살짝 도드라지게)
    for i, (sx, sy) in enumerate([(-21.5, 41), (21.5, 41), (-21.5, -41), (21.5, -41)], start=1):
        parts[f"Screw{i}"] = paint(at(cyl(2.6, 1.2, z0=0, sections=40), x=sx, y=sy, z=20.2), accent)

    return trimesh.Scene(parts)


# ---------------------------------------------------------------- 손풍기
def blade(length: float = 27.0, width: float = 18.0, thickness: float = 1.4, pitch: float = 28.0):
    """날개 한 장: 뿌리에서 바깥으로 뻗는 둥근 판."""
    prof = rounded_rect(length, width, min(width / 2 - 0.5, length / 2 - 0.5), quad_segs=8)
    m = trimesh.creation.extrude_polygon(prof, height=thickness, engine="earcut")
    m.apply_translation([length / 2, 0, 0])  # 뿌리를 원점에
    m.apply_transform(trimesh.transformations.rotation_matrix(math.radians(pitch), [1, 0, 0]))
    return m


def build_hand_fan() -> trimesh.Scene:
    # 실제 휴대용 손풍기 크기: 폭 82 × 높이 203 × 깊이 29 mm
    body = mat("FanBody", (0.93, 0.94, 0.95), 0.05, 0.42)
    guard = mat("FanGuard", (0.86, 0.87, 0.89), 0.20, 0.30)
    blade_m = mat("FanBlade", (0.60, 0.74, 0.85), 0.05, 0.45)
    accent = mat("FanAccent", (0.52, 0.55, 0.60), 0.45, 0.35)
    switch_m = mat("FanSwitch", (0.32, 0.35, 0.39), 0.20, 0.40)

    parts = {}

    # 손잡이 (Y 0~104) — 둥근 사각 기둥
    parts["Handle"] = paint(at(plate(36, 96, 25, 15, z0=-12.5), y=48), body)

    # 손잡이에서 머리로 이어지는 목
    parts["Neck"] = paint(at(plate(36, 56, 25.0, 15, z0=-12.5), y=112), body)

    head_y = 162.0
    head_depth = 24.0
    zf = head_depth / 2  # 앞면 12
    # 머리 테두리(링) — 가운데가 뚫려 있어 날개가 보인다
    parts["HeadRim"] = paint(at(tube(41.0, 36.0, head_depth, sections=120), y=head_y), body)

    # 앞·뒤 가드: 링 + 허브 + 살대
    z_guard = zf + 0.2
    for tag, zc, sign in (("Front", z_guard, 1), ("Rear", -z_guard - 2.4, -1)):
        parts[f"GuardRing{tag}"] = paint(at(tube(40.4, 36.6, 2.4), y=head_y, z=zc), guard)
        parts[f"GuardMid{tag}"] = paint(at(tube(27.0, 25.2, 1.8), y=head_y, z=zc + 0.3), guard)
        parts[f"GuardHub{tag}"] = paint(at(tube(8.6, 5.0, 1.8), y=head_y, z=zc + 0.3), guard)
        spokes = []
        for k in range(8):
            sp = bar(33.0, 1.7, 1.7)
            sp.apply_translation([(5.0 + 37.0) / 2, 0, 0])
            sp.apply_transform(trimesh.transformations.rotation_matrix(math.radians(k * 45.0), [0, 0, 1]))
            spokes.append(sp)
        spokes = trimesh.boolean.union(spokes, engine="manifold")
        parts[f"GuardSpokes{tag}"] = paint(at(spokes, y=head_y, z=zc + 0.35), guard)

    # 날개 3장 — 가드 사이 한가운데
    blades = []
    for k in range(3):
        b = blade()
        b.apply_transform(trimesh.transformations.rotation_matrix(math.radians(k * 120.0), [0, 0, 1]))
        blades.append(b)
    parts["Blades"] = paint(at(trimesh.boolean.union(blades, engine="manifold"), y=head_y), blade_m)

    # 날개축 허브와 모터 통
    parts["MotorHub"] = paint(at(cyl(8.2, 11.0, z0=-5.5, sections=72), y=head_y), accent)
    parts["MotorDrum"] = paint(at(cyl(13.5, 9.0, z0=-9.0, sections=96), y=head_y), accent)

    # 손잡이 앞면 슬라이드 스위치
    parts["Switch"] = paint(at(plate(14, 22, 2.6, 4.0, z0=12.0), y=74), switch_m)
    parts["SwitchKnob"] = paint(at(plate(10, 8, 2.4, 2.5, z0=14.2), y=69), accent)

    # 손잡이 아래 배터리 캡
    parts["BatteryCap"] = paint(at(plate(28, 20, 1.6, 5.0, z0=-12.5 - 1.2), y=16), accent)

    return trimesh.Scene(parts)


# ---------------------------------------------------------------- export
def normalize(scene: trimesh.Scene) -> trimesh.Scene:
    """Y-up·mm 유지, 바닥(Y_min)=0, X·Z 중심=0."""
    meshes = list(scene.geometry.values())
    lo = np.array([m.bounds[0] for m in meshes]).min(axis=0)
    hi = np.array([m.bounds[1] for m in meshes]).max(axis=0)
    shift = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2])
    out = trimesh.Scene()
    for name, m in scene.geometry.items():
        m = m.copy()
        m.apply_translation(shift)
        out.add_geometry(m, geom_name=name, node_name=name)
    return out


def save(scene: trimesh.Scene, filename: str) -> str:
    path = os.path.join(OUT_DIR, filename)
    scene = normalize(scene)
    scene.export(path, include_normals=True)
    lo, hi = scene.bounds
    print(
        f"{filename:16s} nodes={len(scene.geometry):2d} tris={sum(len(g.faces) for g in scene.geometry.values()):6d} "
        f"size={np.round(hi - lo, 1).tolist()} vol={os.path.getsize(path) / 1024:.0f}KB"
    )
    return path


if __name__ == "__main__":
    save(build_doorbell(), "doorbell.glb")
    save(build_hand_fan(), "handFan.glb")

"use client";

import { Line, OrbitControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "../../design/SafeCanvas";
import { StudioEnvironment } from "../../design/Studio";
import type { ObjectDef } from "../objects";
import { ItemModel, SIZE, Tag, itemsOf, setOpacity, slotLayout, useShell, type Item } from "./object3d";

/**
 * 사물 분해도. 껍데기 조각을 정해진 방향(없으면 긴 축)으로 떼어 띄우고, 안에 든 부품을 앞으로 꺼내 번호와 이름을 붙인다.
 * 전기 부품(레몬 번호)은 내가 넣을 것, 회색 번호는 사물에 원래 들어 있는 것.
 */

const ROW_Z = SIZE * 0.85;

function Scene({ obj, open, labels, focus }: { obj: ObjectDef; open: boolean; labels: boolean; focus: string | null }) {
  const shell = useShell(obj.shell);
  const items = useMemo(() => itemsOf(obj), [obj]);
  const { size, pieces } = shell;
  const t = useRef(0);
  const [shown, setShown] = useState(0);

  // 조각: 긴 축으로 정렬해서 순서대로 벌린다
  const plan = useMemo(() => {
    // 두 조각(앞판·뒤판)은 얇은 쪽으로, 여러 조각은 긴 쪽으로 벌린다
    const two = pieces.length === 2;
    const axis = two ? (size.x <= size.y && size.x <= size.z ? 0 : size.z <= size.y ? 2 : 1) : size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2;
    const sorted = [...pieces].sort((a, b) => a.box.getCenter(new THREE.Vector3()).getComponent(axis) - b.box.getCenter(new THREE.Vector3()).getComponent(axis));
    const base = new Map(pieces.map((p) => [p.node, p.node.position.clone()]));
    const parentInv = new Map(pieces.map((p) => [p.node, new THREE.Matrix4().copy(p.node.parent!.matrixWorld).invert()]));
    // 모델(extras.explode)이나 사물 정의에 떨어질 방향이 적혀 있으면 그 방향으로만 벌린다
    const hintOf = (node: THREE.Object3D): [number, number, number] | null =>
      (node.userData.explode as [number, number, number] | undefined) ?? obj.explode?.find(([name]) => node.name.startsWith(name))?.[1] ?? null;
    const hints = new Map(pieces.map((p) => [p.node, hintOf(p.node)]));
    const hinted = [...hints.values()].some(Boolean);
    return { axis, sorted, base, parentInv, hints, hinted };
  }, [pieces, size, obj]);

  // 부품: 안쪽 자리 → 앞줄
  const inside = useMemo(() => {
    const lay = slotLayout(items.length, size.x * 0.7, size.z * 0.7);
    return items.map((_, i) => lay.at(i).setY(size.y * 0.3));
  }, [items, size]);
  // 꺼낸 부품은 사물 앞쪽 반원에 늘어놓는다 (화면 양 끝에서 잘리지 않게)
  const rowGap = Math.max(34, Math.min(44, (SIZE * 3) / items.length));
  const out = useMemo(() => {
    const n = items.length;
    const R = ROW_Z + size.z / 2;
    const span = Math.min(150, 34 * (n - 1)) * (Math.PI / 180);
    return items.map((_, i) => {
      const a = n > 1 ? -span / 2 + (span * i) / (n - 1) : 0;
      return new THREE.Vector3(Math.sin(a) * R * 1.02, 0, Math.cos(a) * R);
    });
  }, [items, size]);
  const groups = useRef<(THREE.Group | null)[]>([]);

  useFrame((_, dt) => {
    t.current = THREE.MathUtils.damp(t.current, open ? 1 : 0, 3.2, dt);
    const k = t.current;
    const n = plan.sorted.length;
    plan.sorted.forEach((p, i) => {
      const world = new THREE.Vector3();
      const h = plan.hints.get(p.node);
      if (plan.hinted) {
        if (h) world.set(h[0], h[1], h[2]).multiplyScalar(SIZE * k);
      } else if (n > 1) {
        const gap = n === 2 ? Math.max(size.getComponent(plan.axis) * 1.6, SIZE * 0.45) : Math.min((size.getComponent(plan.axis) * 0.55 * 3) / Math.max(3, n), (SIZE * 0.45) / (n - 1));
        world.setComponent(plan.axis, (i - (n - 1) / 2) * gap * k);
        world.y += Math.min(size.y * 0.35, 20) * k;
      } else {
        world.y = size.y * 0.75 * k;
      }
      // 월드 이동량을 조각 부모 좌표로 바꾼다
      const origin = new THREE.Vector3().applyMatrix4(plan.parentInv.get(p.node)!);
      const moved = world.clone().applyMatrix4(plan.parentInv.get(p.node)!).sub(origin);
      p.node.position.copy(plan.base.get(p.node)!).add(moved);
      setOpacity(p.node, n > 1 || plan.hinted ? 1 - 0.15 * k : 1 - 0.55 * k);
    });
    items.forEach((_, i) => {
      const g = groups.current[i];
      if (!g) return;
      g.position.lerpVectors(inside[i], out[i], k);
      g.visible = k > 0.04;
      g.scale.setScalar(0.6 + 0.4 * k);
    });
    const s = k > 0.85 ? 1 : 0;
    if (s !== shown) setShown(s);
  });

  const cell = Math.min(30, rowGap * 0.72);
  return (
    <group>
      <primitive object={shell.root} />
      {items.map((it: Item, i) => {
        const strong = focus === it.key;
        return (
          <group key={it.key}>
            <group ref={(g) => void (groups.current[i] = g)}>
              <ItemModel item={it} size={strong ? cell * 1.15 : cell} />
              {strong && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
                  <ringGeometry args={[cell * 0.62, cell * 0.72, 48]} />
                  <meshBasicMaterial color="#111110" />
                </mesh>
              )}
            </group>
            {/* 인출선: 부품 바로 위에서 이름표까지 짧은 세로선 하나만 긋는다 (사물 가운데로 모이는 선은 겹쳐 보여 쓰지 않는다) */}
            {shown > 0 && (labels || strong) && <Line points={[[out[i].x, cell * 0.95, out[i].z], [out[i].x, cell + 1 + (i % 3) * 20, out[i].z]]} color={strong ? "#111110" : "#656561"} lineWidth={1} />}
            {shown > 0 && (labels || strong) && <Tag no={it.no} name={it.name} kind={it.kind} strong={strong} at={[out[i].x, cell + 6 + (i % 3) * 20, out[i].z]} />}
          </group>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, ROW_Z / 2]} receiveShadow>
        <planeGeometry args={[SIZE * 6, SIZE * 6]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </group>
  );
}

export default function ObjectExplode3D({ obj, open, labels, focus }: { obj: ObjectDef; open: boolean; labels: boolean; focus: string | null }) {
  return (
    <Canvas shadows camera={{ position: [0, 270, 450], fov: 36 }} dpr={[1, 2]}>
      <color attach="background" args={["#f4f4f2"]} />
      <StudioEnvironment />
      <ambientLight intensity={0.5} />
      <directionalLight position={[120, 260, 160]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-260} shadow-camera-right={260} shadow-camera-top={260} shadow-camera-bottom={-260} />
      <directionalLight position={[-160, 80, -120]} intensity={0.4} />
      <Suspense fallback={null}>
        <Scene key={obj.id} obj={obj} open={open} labels={labels} focus={focus} />
      </Suspense>
      <OrbitControls makeDefault target={[0, 40, ROW_Z * 0.6]} enablePan={false} minDistance={160} maxDistance={620} maxPolarAngle={Math.PI * 0.48} />
    </Canvas>
  );
}

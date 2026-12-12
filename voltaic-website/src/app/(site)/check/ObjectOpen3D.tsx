"use client";

import { Line, OrbitControls } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "../../design/SafeCanvas";
import { StudioEnvironment } from "../../design/Studio";
import { itemsOf, type ObjectDef } from "../objects";
import type { Kit } from "../progress";
import type { KitMode } from "./ObjectOpen";
import { ItemModel, Tag, slotLayout, useShell } from "../safety/object3d";

/**
 * 4~5단계: 제품을 눕혀 결합 나사를 돌려 빼고 커버를 들어 분리한다 (자르거나 단면으로 보지 않는다).
 * 안에는 회로와 상관없는 부품이 원래 자리에 이미 들어 있고, 비어 있는 칸에 회로 부품을 넣고 전선을 잇는다.
 * 5단계에서는 배선을 정리하고 덮개를 닫아 나사를 조인다.
 */

/** 조상까지 모두 보이는지 */
const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function Screw({ at, out, cover, tray, onClick, hint }: { at: THREE.Vector3; out: boolean; cover: React.RefObject<number>; tray: THREE.Vector3; onClick: () => void; hint: boolean }) {
  const g = useRef<THREE.Group>(null);
  const p = useRef(0);
  const [hover, setHover] = useState(false);
  useFrame((_, dt) => {
    const grp = g.current;
    if (!grp) return;
    p.current = THREE.MathUtils.damp(p.current, out ? 1 : 0, 4, dt);
    const k = smooth(clamp01(p.current));
    const q = smooth(clamp01((cover.current ?? 0) * 2));
    const lifted = at.clone().setY(at.y + 12 * k);
    grp.position.lerpVectors(lifted, tray, q);
    grp.rotation.y = -k * Math.PI * 6;
  });
  const hot = hint;
  return (
    <group
      ref={g}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = hint ? "pointer" : "";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      <mesh castShadow position={[0, 0.7, 0]}>
        <cylinderGeometry args={[2.6, 2.6, 1.4, 24]} />
        <meshStandardMaterial color={hot && hover ? "#f7f249" : "#c9ccd1"} metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <boxGeometry args={[3.4, 0.3, 0.6]} />
        <meshStandardMaterial color="#2b2d31" />
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <boxGeometry args={[0.6, 0.3, 3.4]} />
        <meshStandardMaterial color="#2b2d31" />
      </mesh>
      <mesh position={[0, -3.4, 0]}>
        <cylinderGeometry args={[1, 0.7, 7, 12]} />
        <meshStandardMaterial color="#b9bdc4" metalness={0.85} roughness={0.3} />
      </mesh>
      {hot && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
          <ringGeometry args={[3.4, 4.2, 32]} />
          <meshBasicMaterial color="#111110" />
        </mesh>
      )}
    </group>
  );
}

function Slot({ at, size, hot, onClick }: { at: THREE.Vector3; size: number; hot: boolean; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <group position={at}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.4, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = "";
        }}
      >
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial color="#f7f249" transparent opacity={hot ? 0.9 : hover ? 0.7 : 0.35} />
      </mesh>
      <lineSegments rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
        <edgesGeometry args={[new THREE.PlaneGeometry(size, size)]} />
        <lineBasicMaterial color="#111110" />
      </lineSegments>
      {hot && (
        <lineSegments rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.6, 0]}>
          <edgesGeometry args={[new THREE.PlaneGeometry(size * 1.12, size * 1.12)]} />
          <lineBasicMaterial color="#111110" />
        </lineSegments>
      )}
    </group>
  );
}

function Drop({ at, children }: { at: THREE.Vector3; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.position.x = at.x;
    g.current.position.z = at.z;
    g.current.position.y = THREE.MathUtils.damp(g.current.position.y, at.y, 8, dt);
  });
  return (
    <group ref={g} position={[at.x, at.y + 40, at.z]}>
      {children}
    </group>
  );
}

type Props = { obj: ObjectDef; kit: Kit; mode: KitMode; pick: string | null; onScrew: (i: number) => void; onSlot: (key: string) => void };

function Scene({ obj, kit, mode, pick, onScrew, onSlot }: Props) {
  const cover = useShell(obj.shell, true);
  const base = useShell(obj.shell, true);
  const size = cover.size;
  const items = useMemo(() => itemsOf(obj), [obj]);

  // 아래쪽 조각(뒤판 등)은 바닥에 남기고 나머지를 덮개로 든다. 나눌 수 없으면 껍데기 전체가 덮개.
  const split = useMemo(() => {
    // 바닥에 남는 조각은 낮고 넓은 판(뒤판)뿐: 높이는 절반 아래, 바닥 넓이는 전체의 40% 이상
    const low = cover.pieces.map((p) => {
      const s3 = p.box.getSize(new THREE.Vector3());
      return p.box.max.y < size.y * 0.5 && s3.x * s3.z > size.x * size.z * 0.4;
    });
    const ok = cover.pieces.length > 1 && low.some(Boolean) && !low.every(Boolean);
    cover.pieces.forEach((p, i) => (p.node.visible = !ok || !low[i]));
    base.pieces.forEach((p, i) => (p.node.visible = ok && low[i]));
    return ok;
  }, [cover, base, size]);

  // 나사 자리: 위에서 아래로 쏘아 덮개 겉면에 닿는 곳
  const screws = useMemo(() => {
    const ray = new THREE.Raycaster();
    cover.root.updateMatrixWorld(true);
    return [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([sx, sz]) => {
      for (const f of [0.36, 0.26, 0.16, 0.06]) {
        const x = sx * size.x * f;
        const z = sz * size.z * f;
        ray.set(new THREE.Vector3(x, size.y + 50, z), new THREE.Vector3(0, -1, 0));
        const hit = ray.intersectObject(cover.root, true).find((h) => shown(h.object));
        if (hit) return new THREE.Vector3(x, hit.point.y, z);
      }
      return new THREE.Vector3(sx * size.x * 0.06, size.y, sz * size.z * 0.06);
    });
  }, [cover, size]);
  const trays = useMemo(() => screws.map((_, i) => new THREE.Vector3(-12 + i * 8, 0.7, size.z / 2 + 14)), [screws, size]);

  const lay = useMemo(() => slotLayout(items.length, size.x * 0.78, size.z * 0.78), [items, size]);
  const cell = Math.min(30, lay.cell * 0.78);
  const slotAt = (i: number) => lay.at(i).setY(2.6);

  // 바닥(가운데)과 옆에 내려놓은 덮개가 함께 보이게 카메라를 맞춘다
  const tx = (size.x + 34) / 2;
  const camera = useThree((s3) => s3.camera);
  useEffect(() => {
    const D = (size.x * 2 + 34) * 1.45;
    camera.position.set(tx, D * 0.72, D * 0.82 + size.z * 0.3);
    camera.lookAt(tx, 6, 6);
  }, [camera, tx, size]);

  const c = useRef(0);
  const coverG = useRef<THREE.Group>(null);
  const inside = useRef<THREE.Group>(null);
  const allOut = kit.screws.every(Boolean);
  const openNow = kit.open && !kit.closed;
  useFrame((_, dt) => {
    c.current = THREE.MathUtils.damp(c.current, openNow ? 1 : 0, 2.4, dt);
    const k = c.current;
    const g = coverG.current;
    if (g) {
      g.position.y = Math.sin(Math.PI * clamp01(k)) * (size.y + 26);
      g.position.x = smooth(clamp01((k - 0.35) / 0.65)) * (size.x + 34);
    }
    if (inside.current) inside.current.visible = k > 0.08 || split;
  });

  const placedAll = items.filter((it) => it.kind === "elec").every((it) => kit.placed.includes(it.key));
  const pos = (key: string) => slotAt(items.findIndex((it) => it.key === key));
  const plusWires = new Set(obj.circuit.wires.filter((w) => (w.a.p.startsWith("BT") && w.a.t === "b") || (w.b.p.startsWith("BT") && w.b.t === "b")).map((w) => w.id));

  return (
    <group>
      <primitive object={base.root} />
      {/* 안쪽 판: 껍데기 바닥 크기에 맞춘 받침 */}
      <mesh position={[0, 1.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[size.x * 0.86, 2.2, size.z * 0.86]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.8} />
      </mesh>
      <group ref={inside}>
        {items.map((it, i) => {
          const at = slotAt(i);
          if (it.kind === "fixed")
            return (
              <group key={it.key} position={at}>
                <ItemModel item={it} size={cell} />
              </group>
            );
          if (!kit.placed.includes(it.key))
            return (
              <group key={it.key}>
                <Slot at={at} size={cell} hot={pick === it.key} onClick={() => onSlot(it.key)} />
                {allOut && openNow && <Tag no={it.no} name="" kind="elec" strong={pick === it.key} at={[at.x, 7, at.z]} />}
              </group>
            );
          return (
            <Drop key={it.key} at={at}>
              <ItemModel item={it} size={cell} />
            </Drop>
          );
        })}
        {placedAll &&
          obj.circuit.wires
            .filter((w) => kit.wired.includes(w.id))
            .map((w, wi) => {
              const a = pos(w.a.p);
              const b = pos(w.b.p);
              // 정리 전: 위로 붕 뜬 채 대각선으로 늘어진 선. 정리 후: 바닥에 붙어 직각으로 꺾인 선
              const h = kit.tidy ? 2.6 : 4;
              const pa = a.clone().add(new THREE.Vector3((w.a.t === "a" ? -1 : 1) * cell * 0.3, h, 0));
              const pb = b.clone().add(new THREE.Vector3((w.b.t === "a" ? -1 : 1) * cell * 0.3, h, 0));
              const pts = kit.tidy ? [pa, new THREE.Vector3(pb.x, h, pa.z), pb] : [pa, pa.clone().lerp(pb, 0.5).setY(16 + (wi % 3) * 5), pb];
              return <Line key={w.id} points={pts} color={plusWires.has(w.id) ? "#ff3333" : "#111110"} lineWidth={2.5} />;
            })}
      </group>
      <group ref={coverG}>
        <primitive object={cover.root} />
      </group>
      {screws.map((at, i) => (
        <Screw key={i} at={at} out={kit.screws[i] && !kit.tight[i]} cover={c} tray={trays[i]} hint={mode === "open" ? !kit.screws[i] && !kit.closed : mode === "close" && kit.closed && !kit.tight[i]} onClick={() => onScrew(i)} />
      ))}
      <OrbitControls makeDefault target={[tx, 6, 6]} enablePan={false} minDistance={90} maxDistance={480} maxPolarAngle={Math.PI * 0.47} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[size.x * 0.4, -0.1, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </group>
  );
}

export default function ObjectOpen3D(props: Props) {
  return (
    <Canvas shadows camera={{ position: [44, 150, 165], fov: 36 }} dpr={[1, 2]}>
      <color attach="background" args={["#f4f4f2"]} />
      <StudioEnvironment />
      <ambientLight intensity={0.5} />
      <directionalLight position={[120, 260, 120]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-220} shadow-camera-right={220} shadow-camera-top={220} shadow-camera-bottom={-220} />
      <directionalLight position={[-160, 80, -120]} intensity={0.4} />
      <Suspense fallback={null}>
        <Scene key={props.obj.id} {...props} />
      </Suspense>
    </Canvas>
  );
}

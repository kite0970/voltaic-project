"use client";

import { Html, Line, OrbitControls } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "../../design/SafeCanvas";
import { StudioEnvironment } from "../../design/Studio";
import { itemsOf, type Item, type ObjectDef } from "../objects";
import { sfx } from "../../design/sound";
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

/** 부품을 넣을 자리: 바닥에 번호 테두리를 그리고, 끌고 있는 부품의 자리면 진하게 강조한다 */
function Slot({ at, size, dims, hot, dim, near, onClick }: { at: THREE.Vector3; size: number; dims?: THREE.Vector3; hot: boolean; dim: boolean; near: boolean; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  const ring = useRef<THREE.Mesh>(null);
  // 자리 테두리가 맥박처럼 살짝 커졌다 작아진다
  useFrame(({ clock }) => {
    if (ring.current) ring.current.scale.setScalar(hot ? 1 + Math.sin(clock.elapsedTime * 6) * 0.06 : 1);
  });
  const r = size * 0.62;
  return (
    <group position={at}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.35, 0]}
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
        {dims ? <planeGeometry args={[dims.x + 4, dims.z + 4]} /> : <circleGeometry args={[r, 40]} />}
        <meshBasicMaterial color={near ? "#f7f249" : "#fcf9c4"} transparent opacity={dim ? 0.18 : near ? 0.95 : hot || hover ? 0.75 : 0.45} depthWrite={false} />
      </mesh>
      {dims ? (
        <lineSegments ref={ring as unknown as React.RefObject<THREE.LineSegments>} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.45, 0]}>
          <edgesGeometry args={[new THREE.PlaneGeometry(dims.x + 4, dims.z + 4)]} />
          <lineBasicMaterial color="#111110" transparent opacity={dim ? 0.3 : 1} />
        </lineSegments>
      ) : (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.45, 0]}>
          <ringGeometry args={[r * 0.94, r * (hot ? 1.1 : 1.02), 48]} />
          <meshBasicMaterial color="#111110" transparent opacity={dim ? 0.3 : 1} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/** 끌어 넣는 부품. 트레이에 놓였다가, 끌면 손을 따라오고, 제자리에 가까워지면 자석처럼 착 붙는다 */
function DragPart({
  item,
  home,
  target,
  size,
  dims,
  trayScale,
  liftY,
  snapR,
  placed,
  enabled,
  picked,
  onGrab,
  onNear,
  onRelease,
  onPick,
}: {
  item: Item;
  home: THREE.Vector3;
  target: THREE.Vector3;
  size: number;
  /** 자리 상자 크기: 있으면 부품을 자리 모양에 맞게 돌려 넣는다 */
  dims?: THREE.Vector3;
  /** 트레이에 놓였을 때 줄이는 비율 */
  trayScale: number;
  liftY: number;
  snapR: number;
  placed: boolean;
  enabled: boolean;
  picked: boolean;
  onGrab: (key: string | null) => void;
  onNear: (near: boolean) => void;
  onRelease: (key: string, at: THREE.Vector3) => void;
  onPick: (key: string) => void;
}) {
  const g = useRef<THREE.Group>(null);
  const dragging = useRef(false);
  const moved = useRef(false);
  const near = useRef(false);
  const goal = useRef(new THREE.Vector3());
  const start = useRef<THREE.Vector3 | null>(null);
  const last = useRef(new THREE.Vector3());
  const zoom = useRef(trayScale);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -liftY), [liftY]);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const { camera, raycaster, pointer, controls, gl } = useThree((s3) => ({ camera: s3.camera, raycaster: s3.raycaster, pointer: s3.pointer, controls: s3.controls as unknown as { enabled: boolean } | null, gl: s3.gl }));
  const settle = useRef(0);

  useEffect(() => {
    const up = () => {
      if (!dragging.current) return;
      dragging.current = false;
      start.current = null;
      if (controls) controls.enabled = true;
      gl.domElement.style.cursor = "";
      onGrab(null);
      // 자석 범위 안에서 놓으면 그대로 제자리. 아니면 손가락(포인터)이 있던 곳으로 판단한다
      if (!moved.current) onPick(item.key);
      else onRelease(item.key, near.current ? target.clone() : last.current.clone());
      if (near.current) {
        near.current = false;
        onNear(false);
      }
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [controls, gl, target, item.key, onGrab, onNear, onPick, onRelease]);

  useEffect(() => {
    if (placed) settle.current = 1;
  }, [placed]);

  // 처음 한 번만 트레이 자리에 둔다. position을 JSX로 넘기면 다시 그려질 때마다(가까워짐, 잡기 등)
  // 새 좌표가 들어가 끌던 부품이 트레이 쪽으로 튀었다 돌아오며 흔들린다
  useLayoutEffect(() => {
    g.current?.position.copy(placed ? target : home);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, dt) => {
    const grp = g.current;
    if (!grp) return;
    let rate = 10;
    if (placed) {
      goal.current.copy(target);
      rate = 26;
    } else if (dragging.current) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        if (!start.current) start.current = hit.clone();
        if (Math.hypot(hit.x - start.current.x, hit.z - start.current.z) > 3) moved.current = true;
        last.current.copy(hit);
        const d = Math.hypot(hit.x - target.x, hit.z - target.z);
        // 붙는 거리와 떨어지는 거리를 달리해 경계에서 붙었다 떨어졌다 떨리지 않게 한다
        const n = near.current ? d < snapR * 1.3 : d < snapR;
        if (n !== near.current) {
          near.current = n;
          onNear(n);
          if (n) sfx.click();
        }
        // 자석: 가까우면 제자리 위로 바로 끌려간다
        goal.current.copy(n ? target.clone().setY(target.y + size * 0.25) : hit);
        rate = n ? 30 : 24;
      }
    } else {
      goal.current.copy(home);
    }
    grp.position.x = THREE.MathUtils.damp(grp.position.x, goal.current.x, rate, dt);
    grp.position.y = THREE.MathUtils.damp(grp.position.y, goal.current.y, rate, dt);
    grp.position.z = THREE.MathUtils.damp(grp.position.z, goal.current.z, rate, dt);
    // 트레이에서는 작게, 들어 올리면 실제 크기로
    zoom.current = THREE.MathUtils.damp(zoom.current, placed || dragging.current ? 1 : trayScale, 14, dt);
    // 착 붙을 때 살짝 눌렸다가 돌아온다
    settle.current = Math.max(0, settle.current - dt * 4);
    const s = 1 - Math.sin(settle.current * Math.PI) * 0.08;
    const z = zoom.current;
    grp.scale.set(z / s, z * s, z / s);
  });

  return (
    <group
      ref={g}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        if (!enabled || placed) return;
        e.stopPropagation();
        // 캔버스 밖으로 나가도 놓을 때까지 따라오게 포인터를 붙잡는다
        (e.target as unknown as Element | null)?.setPointerCapture?.(e.pointerId);
        dragging.current = true;
        moved.current = false;
        start.current = null;
        if (controls) controls.enabled = false;
        gl.domElement.style.cursor = "grabbing";
        onGrab(item.key);
      }}
      onPointerOver={(e) => {
        if (!enabled || placed) return;
        e.stopPropagation();
        if (!dragging.current) gl.domElement.style.cursor = "grab";
      }}
      onPointerOut={() => {
        if (!dragging.current) gl.domElement.style.cursor = "";
      }}
    >
      <ItemModel item={item} size={size} dims={dims} />
      {!placed && (
        <mesh position={[0, size * 0.4, 0]}>
          <boxGeometry args={[size * 1.1, size * 0.9, size * 1.1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {!placed && picked && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
          <ringGeometry args={[size * 0.62, size * 0.72, 40]} />
          <meshBasicMaterial color="#111110" />
        </mesh>
      )}
    </group>
  );
}

type Props = {
  obj: ObjectDef;
  kit: Kit;
  mode: KitMode;
  pick: string | null;
  onScrew: (i: number) => void;
  onSlot: (key: string) => void;
  onPick: (key: string) => void;
  /** 끌어 놓은 곳: 맞는 자리면 그 key, 다른 부품 자리면 그 key, 빈 곳이면 null */
  onDrop: (key: string, at: string | null) => void;
};

function Scene({ obj, kit, mode, pick, onScrew, onSlot, onPick, onDrop }: Props) {
  const cover = useShell(obj.shell, true, obj.halve?.turn);
  const base = useShell(obj.shell, true, obj.halve?.turn);
  const halve = obj.halve;
  // 반으로 가르는 모델: 남길 부분이 바닥에 닿게 내리고, 그 부분의 크기로 장면을 맞춘다
  const lo = halve ? cover.size.y * halve.keep[0] : 0;
  const size = useMemo(() => {
    if (!halve) return cover.size;
    cover.root.position.y = -lo;
    base.root.position.y = -lo;
    cover.root.updateMatrixWorld(true);
    base.root.updateMatrixWorld(true);
    return new THREE.Vector3(cover.size.x, cover.size.y * (halve.keep[1] - halve.keep[0]), cover.size.z);
  }, [halve, cover, base, lo]);
  const items = useMemo(() => itemsOf(obj), [obj]);
  const elec = useMemo(() => items.filter((it) => it.kind === "elec"), [items]);

  // 아래쪽 조각(뒤판, 아래 하우징, 섀시 등)은 바닥에 남기고 나머지를 덮개로 든다. 나눌 수 없으면 껍데기 전체가 덮개.
  const split = useMemo(() => {
    // 바닥에 남는 조각은 낮고 넓은 판뿐: 높이는 절반 아래, 바닥 넓이는 전체의 40% 이상
    const low = cover.pieces.map((p) => {
      const s3 = p.box.getSize(new THREE.Vector3());
      return p.box.max.y < size.y * 0.5 && s3.x * s3.z > size.x * size.z * 0.4;
    });
    const ok = !halve && cover.pieces.length > 1 && low.some(Boolean) && !low.every(Boolean);
    cover.pieces.forEach((p, i) => (p.node.visible = !ok || !low[i]));
    base.pieces.forEach((p, i) => (p.node.visible = !ok || low[i]));
    return ok;
  }, [cover, base, size, halve]);

  // 조각으로 나눌 수 없는 제품(도어락 등)은 두께 방향 가운데를 잘라 반으로 가른다.
  // 아래 반쪽은 바닥에 남아 속이 보이고, 위 반쪽이 덮개가 되어 들린다
  const cutY = halve ? cover.size.y * halve.cut - lo : size.y * 0.5;
  const gl = useThree((s3) => s3.gl);
  const planes = useMemo(() => {
    if (split) return null;
    gl.localClippingEnabled = true;
    const top = new THREE.Plane(new THREE.Vector3(0, 1, 0), -cutY);
    const bottom = new THREE.Plane(new THREE.Vector3(0, -1, 0), cutY);
    // 남기지 않는 부분(도어락 안쪽 몸체)은 바닥 아래로 잘라 낸다
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.01);
    const roof = new THREE.Plane(new THREE.Vector3(0, -1, 0), size.y + 0.01);
    const clip = (root: THREE.Object3D, ...plane: THREE.Plane[]) =>
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          mat.clippingPlanes = plane;
          mat.clipShadows = true;
          mat.side = THREE.DoubleSide; // 잘린 면 너머 안쪽 벽이 보이게
        }
      });
    clip(cover.root, top, ...(halve ? [roof] : []));
    clip(base.root, bottom, ...(halve ? [floor] : []));
    return { top, bottom, roof };
  }, [split, gl, cover, base, cutY, halve, size]);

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
  // 푼 나사는 왼쪽 옆에 모아 둔다
  const trays = useMemo(() => screws.map((_, i) => new THREE.Vector3(-size.x / 2 - 12, 0.7, -12 + i * 8)), [screws, size]);

  // 자리: 모델에 실제 부품 자리가 있으면 그곳, 없으면 바닥 판을 칸으로 나눈다
  const real = split && elec.every((it) => base.slots.has(it.key));
  const lay = useMemo(() => slotLayout(items.length, size.x * 0.78, size.z * 0.78), [items, size]);
  const cell = Math.min(30, lay.cell * 0.78);
  const spot = (key: string) => {
    const s3 = real ? base.slots.get(key) : undefined;
    if (s3) return { at: s3.at.clone().setY(Math.max(s3.at.y, 0.5)), size: s3.size, dims: s3.dims };
    return { at: lay.at(items.findIndex((it) => it.key === key)).setY(2.6), size: cell, dims: undefined };
  };

  // 부품 트레이: 제품 앞쪽에 한 줄로
  const trayZ = size.z / 2 + 26;
  const trayGap = Math.min(30, (size.x + 40) / Math.max(1, elec.length));
  const trayW = trayGap * elec.length + 8;
  const homeOf = (i: number) => new THREE.Vector3(-((elec.length - 1) * trayGap) / 2 + i * trayGap, 2.2, trayZ);
  const traySize = Math.min(24, trayGap * 0.8);
  const liftY = size.y * 0.55 + 10;

  // 바닥(가운데), 옆에 내려놓은 덮개, 앞 트레이가 함께 보이게 카메라를 맞춘다
  // 왼쪽 끝은 푼 나사와 트레이 중 더 먼 쪽, 오른쪽 끝은 내려놓은 덮개
  const left = Math.min(-size.x / 2 - 20, -trayW / 2 - 4);
  const right = size.x * 1.5 + 34;
  const tx = (left + right) / 2;
  // 앞뒤로는 제품 뒤쪽 끝부터 앞 트레이까지
  const back = -size.z / 2;
  const front = size.z / 2 + 26 + 18;
  const tz = Math.max(14, (back + front) / 2);
  const camera = useThree((s3) => s3.camera);
  useEffect(() => {
    const D = Math.max(right - left, (front - back) * 1.25) * 1.12;
    camera.position.set(tx, D * 0.78, D * 0.78 + size.z * 0.3);
    camera.lookAt(tx, 6, tz);
  }, [camera, tx, tz, size, left, right, back, front]);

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
      // 반으로 가른 제품: 자르는 면이 들린 덮개를 따라 올라간다
      if (planes) {
        planes.top.constant = -(cutY + g.position.y);
        planes.roof.constant = size.y + 0.01 + g.position.y;
      }
    }
    if (inside.current) inside.current.visible = k > 0.08 || split || !!planes;
  });

  const [grab, setGrab] = useState<string | null>(null);
  const [near, setNear] = useState(false);
  const canPlace = mode === "open" && openNow && allOut;
  const placedAll = elec.every((it) => kit.placed.includes(it.key));
  const plusWires = new Set(obj.circuit.wires.filter((w) => (w.a.p.startsWith("BT") && w.a.t === "b") || (w.b.p.startsWith("BT") && w.b.t === "b")).map((w) => w.id));
  const focus = grab ?? pick;

  const release = (key: string, at: THREE.Vector3) => {
    // 가장 가까운 빈 자리를 찾는다
    let best: string | null = null;
    let bestD = Infinity;
    for (const it of elec) {
      if (kit.placed.includes(it.key)) continue;
      const s3 = spot(it.key);
      const d = Math.hypot(at.x - s3.at.x, at.z - s3.at.z);
      if (d < bestD) {
        bestD = d;
        best = it.key;
      }
    }
    const own = spot(key);
    const ownD = Math.hypot(at.x - own.at.x, at.z - own.at.z);
    if (ownD < snapOf(own.size)) onDrop(key, key);
    else if (best && bestD < snapOf(spot(best).size)) onDrop(key, best);
    else onDrop(key, null);
  };
  // 자석 범위: 자리 크기보다 넉넉하게 잡아 근처에만 가져가도 붙는다
  const snapOf = (s: number) => Math.max(18, s * 1.4);

  return (
    <group>
      <primitive object={base.root} />
      {/* 실제 자리가 없는 모델: 껍데기 바닥 크기에 맞춘 받침 */}
      {!real && (
        <mesh position={[0, 1.1, 0]} receiveShadow castShadow>
          <boxGeometry args={[size.x * 0.86, 2.2, size.z * 0.86]} />
          <meshStandardMaterial color="#e8e6e1" roughness={0.8} />
        </mesh>
      )}
      <group ref={inside}>
        {!real &&
          items
            .filter((it) => it.kind === "fixed")
            .map((it) => {
              const i = items.indexOf(it);
              return (
                <group key={it.key} position={lay.at(i).setY(2.6)}>
                  <ItemModel item={it} size={cell} />
                </group>
              );
            })}
        {elec.map((it) => {
          const s3 = spot(it.key);
          if (kit.placed.includes(it.key)) return null;
          const hot = focus === it.key;
          return (
            <group key={it.key}>
              <Slot at={s3.at} size={s3.size} dims={s3.dims} hot={hot} dim={!!grab && !hot} near={hot && near} onClick={() => onSlot(it.key)} />
              {canPlace && <Tag no={it.no} name={hot ? elecName(it) : ""} kind="elec" strong={hot} at={[s3.at.x, s3.at.y + s3.size * 0.55 + 4, s3.at.z]} />}
            </group>
          );
        })}
        {/* 끌고 있는 부품에서 제자리까지 안내선 */}
        {grab && !near && (
          <Line
            points={[homeOf(elec.findIndex((it) => it.key === grab)).clone().setY(4), spot(grab).at.clone().setY(spot(grab).at.y + 2)]}
            color="#111110"
            lineWidth={1.5}
            dashed
            dashSize={3}
            gapSize={2.4}
          />
        )}
        {placedAll &&
          obj.circuit.wires
            .filter((w) => kit.wired.includes(w.id))
            .map((w, wi) => {
              const a = spot(w.a.p);
              const b = spot(w.b.p);
              // 정리 전: 위로 붕 뜬 채 늘어진 선. 정리 후: 바닥에 붙어 직각으로 꺾인 선
              const h = kit.tidy ? 1.6 : 3;
              const pa = a.at.clone().add(new THREE.Vector3((w.a.t === "a" ? -1 : 1) * a.size * 0.3, h, 0));
              const pb = b.at.clone().add(new THREE.Vector3((w.b.t === "a" ? -1 : 1) * b.size * 0.3, h, 0));
              const top = Math.max(pa.y, pb.y);
              const pts = kit.tidy ? [pa, new THREE.Vector3(pb.x, top, pa.z), pb] : [pa, pa.clone().lerp(pb, 0.5).setY(top + 10 + (wi % 3) * 4), pb];
              return <Line key={w.id} points={pts} color={plusWires.has(w.id) ? "#ff3333" : "#111110"} lineWidth={2.5} />;
            })}
      </group>
      {/* 부품 트레이 */}
      {mode === "open" && openNow && !placedAll && (
        <group>
          <mesh position={[0, 0.6, trayZ]} receiveShadow>
            <boxGeometry args={[trayW, 1.2, traySize + 14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </mesh>
          <lineSegments position={[0, 1.25, trayZ]} rotation={[-Math.PI / 2, 0, 0]}>
            <edgesGeometry args={[new THREE.PlaneGeometry(trayW, traySize + 14)]} />
            <lineBasicMaterial color="#111110" />
          </lineSegments>
          <Html position={[-trayW / 2, 1.4, trayZ + traySize / 2 + 9]} style={{ pointerEvents: "none" }} zIndexRange={[20, 0]}>
            <span className="whitespace-nowrap rounded-sm bg-ink px-1.5 py-0.5 text-[12px] font-bold text-surface">부품 트레이</span>
          </Html>
        </group>
      )}
      {mode === "open" &&
        openNow &&
        elec.map((it, i) => {
          const s3 = spot(it.key);
          const done = kit.placed.includes(it.key);
          return (
            <group key={`p${it.key}`}>
              <DragPart
                item={it}
                home={homeOf(i)}
                target={s3.at}
                size={s3.size}
                dims={s3.dims}
                trayScale={Math.min(1, (traySize * 0.75) / s3.size)}
                liftY={liftY}
                snapR={snapOf(s3.size)}
                placed={done}
                enabled={canPlace}
                picked={pick === it.key}
                onGrab={setGrab}
                onNear={setNear}
                onRelease={release}
                onPick={onPick}
              />
              {!done && canPlace && grab !== it.key && <Tag no={it.no} name="" kind="elec" strong={pick === it.key} at={[homeOf(i).x, traySize + 6, trayZ]} />}
            </group>
          );
        })}
      {/* 5단계: 넣어 둔 부품은 제자리에 그대로 */}
      {mode !== "open" &&
        elec
          .filter((it) => kit.placed.includes(it.key))
          .map((it) => {
            const s3 = spot(it.key);
            return (
              <group key={`k${it.key}`} position={s3.at} visible={!kit.closed || c.current > 0.05}>
                <ItemModel item={it} size={s3.size} dims={s3.dims} />
              </group>
            );
          })}
      <group ref={coverG}>
        <primitive object={cover.root} />
      </group>
      {screws.map((at, i) => (
        <Screw key={i} at={at} out={kit.screws[i] && !kit.tight[i]} cover={c} tray={trays[i]} hint={mode === "open" ? !kit.screws[i] && !kit.closed : mode === "close" && kit.closed && !kit.tight[i]} onClick={() => onScrew(i)} />
      ))}
      <OrbitControls makeDefault target={[tx, 6, tz]} enablePan={false} minDistance={90} maxDistance={520} maxPolarAngle={Math.PI * 0.47} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[size.x * 0.4, -0.1, 0]} receiveShadow>
        <planeGeometry args={[700, 700]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </group>
  );
}

/** 3D 이름표용 짧은 이름: "BT1 건전지 9V" */
const elecName = (it: Item) => it.name;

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

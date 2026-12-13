"use client";

import { Html, useGLTF } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { FPart } from "../../design/freeCircuit";
import { Part } from "../../design/Studio";
import type { FixedShape, Item } from "../objects";
export type { Item } from "../objects";
export { itemsOf } from "../objects";

/** 분해도와 5단계 열기가 같이 쓰는 3D 도구. 겉껍데기는 크기가 제각각이라 가장 긴 변을 SIZE로 맞춘다. */
export const SIZE = 100;

export type Piece = { node: THREE.Object3D; box: THREE.Box3 };
/** 모델 Inside에 들어 있던 회로 부품 자리 (이름 = 회로 부품 번호). at은 바닥 가운데, size는 가장 긴 변 */
/** 부품 자리: 바닥 가운데, 가장 긴 변, 상자 크기(x,y,z) */
export type SlotSpot = { at: THREE.Vector3; size: number; dims: THREE.Vector3 };
export type Shell = {
  root: THREE.Group;
  size: THREE.Vector3;
  pieces: Piece[];
  slots: Map<string, SlotSpot>;
};

/** 메시가 하나라도 들어 있는지 */
const hasMesh = (o: THREE.Object3D) => {
  let f = false;
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) f = true;
  });
  return f;
};

/** 껍데기를 이루는 조각: 자식이 하나뿐인 노드는 건너뛰고, 메시가 든 자식들을 조각으로 본다 */
function piecesOf(root: THREE.Object3D): THREE.Object3D[] {
  let n: THREE.Object3D = root;
  for (;;) {
    const kids = n.children.filter(hasMesh);
    if (kids.length === 1 && !(kids[0] as THREE.Mesh).isMesh && kids[0].children.length) n = kids[0];
    else return kids.length ? kids : [n];
  }
}

/**
 * 겉껍데기를 불러와 크기를 SIZE에 맞추고, 바닥 가운데를 원점에 둔다.
 * flat이면 가장 얇은 쪽이 위를 보게 눕힌다 (뚜껑을 위로 여는 자세).
 */
export function useShell(url: string, flat = false, turnTo?: [number, number, number]): Shell {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    // 자체 모델링 사물은 안쪽 전기 부품을 Inside로 따로 묶었다. 분해도와 열기 화면은 실제 부품 모델을 따로 놓으므로
    // 자리만 읽어 두고 뺀다 (아래에서 크기를 맞춘 뒤)
    const insideNode = clone.getObjectByName("Inside");
    let keepUp = false;
    clone.traverse((o) => {
      if (o.userData?.keepUp) keepUp = true;
    });
    clone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const copy = mats.map((x) => x.clone());
      m.material = Array.isArray(m.material) ? copy : copy[0];
    });
    const turn = new THREE.Group();
    turn.add(clone);
    if (turnTo) turn.rotation.set(...turnTo);
    else if (flat && !keepUp) {
      const s0 = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
      const thin = s0.x <= s0.y && s0.x <= s0.z ? "x" : s0.z <= s0.y ? "z" : "y";
      if (thin === "x") turn.rotation.z = Math.PI / 2;
      if (thin === "z") turn.rotation.x = -Math.PI / 2;
    }
    const scale = new THREE.Group();
    scale.add(turn);
    scale.updateMatrixWorld(true);
    const b0 = new THREE.Box3().setFromObject(turn);
    const s = SIZE / Math.max(...b0.getSize(new THREE.Vector3()).toArray());
    scale.scale.setScalar(s);
    const root = new THREE.Group();
    root.add(scale);
    root.updateMatrixWorld(true);
    const b1 = new THREE.Box3().setFromObject(scale);
    const c = b1.getCenter(new THREE.Vector3());
    scale.position.set(-c.x, -b1.min.y, -c.z);
    root.updateMatrixWorld(true);
    const slots = new Map<string, SlotSpot>();
    insideNode?.children.forEach((k) => {
      if (!/^(BT|SW|PB|R|LED|BZ|M|F|LP|D)\d+$/.test(k.name)) return;
      const b = new THREE.Box3().setFromObject(k);
      const c = b.getCenter(new THREE.Vector3());
      const sz = b.getSize(new THREE.Vector3());
      slots.set(k.name, {
        at: new THREE.Vector3(c.x, b.min.y, c.z),
        size: Math.max(sz.x, sz.y, sz.z),
        dims: sz.clone(),
      });
    });
    insideNode?.removeFromParent();
    root.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
    const pieces = piecesOf(clone).map((node) => ({
      node,
      box: new THREE.Box3().setFromObject(node),
    }));
    return { root, size, pieces, slots };
  }, [scene, flat, turnTo]);
}

/** 껍데기 메시의 투명도를 바꾼다 */
export function setOpacity(o: THREE.Object3D, a: number) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      const sm = mat as THREE.MeshStandardMaterial;
      if (sm.userData.baseOpacity === undefined) sm.userData.baseOpacity = sm.opacity;
      sm.transparent = a < 0.999 || sm.userData.baseOpacity < 1;
      sm.opacity = sm.userData.baseOpacity * a;
      sm.depthWrite = a > 0.6;
      sm.needsUpdate = true;
    }
  });
}

/** 모델이 늦게 불러와져도 맞출 수 있게, 성공할 때까지 다음 화면마다 다시 시도한다 (최대 약 4초) */
function untilLoaded(fit: () => boolean) {
  if (fit()) return;
  let n = 0;
  let id = requestAnimationFrame(function again() {
    if (fit() || ++n > 240) return;
    id = requestAnimationFrame(again);
  });
  return () => cancelAnimationFrame(id);
}

/** 안에 든 것을 가장 긴 변이 size가 되게 맞추고 바닥 가운데를 원점에 둔다 */
export function Fit({ size, children }: { size: number; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  useLayoutEffect(
    () =>
      untilLoaded(() => {
        const o = outer.current;
        const i = inner.current;
        if (!o || !i) return false;
        o.scale.setScalar(1);
        i.position.set(0, 0, 0);
        o.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
        const b = new THREE.Box3().setFromObject(i).applyMatrix4(inv);
        if (b.isEmpty()) return false;
        const sz = b.getSize(new THREE.Vector3());
        const c = b.getCenter(new THREE.Vector3());
        i.position.set(-c.x, -b.min.y, -c.z);
        o.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z, 1e-6));
        return true;
      }),
    // 크기가 바뀔 때만 다시 맞춘다. 화면이 다시 그려질 때마다 맞추면 끄는 동안 다른 부품까지 흔들린다
    [size],
  );
  return (
    <group ref={outer}>
      <group ref={inner}>{children}</group>
    </group>
  );
}

/** 회로 부품 → 3D 부품 모델 id */
export function modelOf(p: FPart): string {
  switch (p.type) {
    case "battery":
      return (
        (
          {
            1.5: "battery_1_5v",
            3: "battery_3v",
            6: "battery_6v",
            9: "battery_9v",
          } as Record<number, string>
        )[p.volts ?? 9] ?? "battery_9v"
      );
    case "switch":
      return "slideSwitch";
    case "push":
      return "pushButton_tactile";
    case "motor":
      return "dcMotor";
    default:
      return p.type;
  }
}

/** 바닥 판 위 칸 나누기: n칸을 껍데기 바닥 크기 안에 고르게 */
export function slotLayout(n: number, w: number, d: number) {
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / Math.max(d, 1))));
  const rows = Math.ceil(n / cols);
  const cw = w / cols;
  const cd = d / rows;
  const cell = Math.min(cw, cd);
  return {
    cell,
    at: (i: number) => new THREE.Vector3(-w / 2 + cw * ((i % cols) + 0.5), 0, -d / 2 + cd * (Math.floor(i / cols) + 0.5)),
  };
}

/** 회로 밖 부품: 실제 모델 대신 알아볼 수 있는 단순한 형태로 */
export function FixedMesh({ shape }: { shape: FixedShape }) {
  const metal = { color: "#b9bdc4", metalness: 0.8, roughness: 0.3 };
  const dark = { color: "#2b2d31", roughness: 0.6 };
  switch (shape) {
    case "board":
      return (
        <group>
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[1.3, 0.08, 0.85]} />
            <meshStandardMaterial color="#2f6b3f" roughness={0.7} />
          </mesh>
          <mesh castShadow position={[-0.15, 0.14, 0]}>
            <boxGeometry args={[0.38, 0.12, 0.38]} />
            <meshStandardMaterial {...dark} />
          </mesh>
          {[-0.45, 0.25, 0.45].map((x, i) => (
            <mesh key={i} castShadow position={[x, 0.12, i === 0 ? 0.2 : -0.22]}>
              <boxGeometry args={[0.16, 0.1, 0.12]} />
              <meshStandardMaterial color="#1c1c1c" />
            </mesh>
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={`p${i}`} position={[-0.55 + i * 0.16, 0.1, 0.37]}>
              <boxGeometry args={[0.05, 0.06, 0.05]} />
              <meshStandardMaterial color="#d4a73a" metalness={0.9} roughness={0.3} />
            </mesh>
          ))}
        </group>
      );
    case "gear":
      return (
        <group>
          <mesh castShadow position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.18, 32]} />
            <meshStandardMaterial color="#e8e6e1" roughness={0.6} />
          </mesh>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <mesh key={i} castShadow position={[Math.cos(a) * 0.47, 0.09, Math.sin(a) * 0.47]} rotation={[0, -a, 0]}>
                <boxGeometry args={[0.12, 0.18, 0.09]} />
                <meshStandardMaterial color="#e8e6e1" roughness={0.6} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.3, 16]} />
            <meshStandardMaterial {...metal} />
          </mesh>
        </group>
      );
    case "reflector":
      return (
        <mesh castShadow position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.5, 0.14, 0.5, 40, 1, true]} />
          <meshStandardMaterial color="#e9edf2" metalness={1} roughness={0.12} side={THREE.DoubleSide} />
        </mesh>
      );
    case "blade":
      return (
        <group position={[0, 0.06, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.12, 24]} />
            <meshStandardMaterial {...dark} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} castShadow rotation={[0.25, (i * Math.PI) / 2, 0]} position={[Math.cos((i * Math.PI) / 2) * 0.32, 0, -Math.sin((i * Math.PI) / 2) * 0.32]}>
              <boxGeometry args={[0.5, 0.02, 0.2]} />
              <meshStandardMaterial color="#d9dde3" roughness={0.5} />
            </mesh>
          ))}
        </group>
      );
    case "speaker":
      return (
        <group>
          <mesh castShadow position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.16, 32]} />
            <meshStandardMaterial {...dark} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.38, 0.12, 0.1, 32, 1, true]} />
            <meshStandardMaterial color="#5a5d63" side={THREE.DoubleSide} />
          </mesh>
        </group>
      );
    case "heatsink":
      return (
        <group>
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[1, 0.08, 0.6]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} castShadow position={[-0.42 + i * 0.14, 0.22, 0]}>
              <boxGeometry args={[0.04, 0.3, 0.6]} />
              <meshStandardMaterial {...metal} />
            </mesh>
          ))}
        </group>
      );
    case "spring":
      return (
        <group>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} castShadow position={[0, 0.06 + i * 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.18, 0.025, 8, 24]} />
              <meshStandardMaterial {...metal} />
            </mesh>
          ))}
        </group>
      );
    case "latch":
      return (
        <mesh castShadow position={[0, 0.1, 0]}>
          <boxGeometry args={[1.1, 0.2, 0.28]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      );
    case "frame":
      return (
        <group position={[0, 0.07, 0]}>
          {[
            [0, -0.3, 1, 0.08],
            [0, 0.3, 1, 0.08],
            [-0.46, 0, 0.08, 0.6],
            [0.46, 0, 0.08, 0.6],
          ].map(([x, z, w, d], i) => (
            <mesh key={i} castShadow position={[x, 0, z]}>
              <boxGeometry args={[w, 0.14, d]} />
              <meshStandardMaterial color="#c9c6bf" roughness={0.8} />
            </mesh>
          ))}
        </group>
      );
  }
}

/** 부품 하나: 전기 부품은 실제 모델, 회로 밖 부품은 단순한 형태 */
/**
 * 자리 상자(dims)에 맞춰 넣는다: 부품의 긴 변을 자리의 긴 변 방향으로 돌리고, 자리 안에 들어가게 줄인다.
 * scale을 주면 같은 방향 그대로 크기만 바꾼다 (트레이에서 작게 보일 때).
 */
export function FitTo({ dims, scale = 1, children }: { dims: THREE.Vector3; scale?: number; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  useLayoutEffect(
    () =>
      untilLoaded(() => {
        const o = outer.current;
        const t = turn.current;
        const i = inner.current;
        if (!o || !t || !i) return false;
        o.scale.setScalar(1);
        t.rotation.set(0, 0, 0);
        t.position.set(0, 0, 0);
        i.position.set(0, 0, 0);
        o.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
        const b = new THREE.Box3().setFromObject(i).applyMatrix4(inv);
        if (b.isEmpty()) return false;
        const c = b.getCenter(new THREE.Vector3());
        i.position.set(-c.x, -c.y, -c.z);
        // 부품 축과 자리 축을 길이 순으로 짝짓는다
        const ps = b.getSize(new THREE.Vector3()).toArray();
        const ds = dims.toArray();
        const po = [0, 1, 2].sort((a, b2) => ps[b2] - ps[a]);
        const dor = [0, 1, 2].sort((a, b2) => ds[b2] - ds[a]);
        const cols = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        po.forEach((pa, k) => cols[pa].setComponent(dor[k], 1));
        const m = new THREE.Matrix4().makeBasis(cols[0], cols[1], cols[2]);
        if (m.determinant() < 0) cols[po[2]].multiplyScalar(-1);
        m.makeBasis(cols[0], cols[1], cols[2]);
        t.quaternion.setFromRotationMatrix(m);
        t.updateMatrixWorld(true);
        o.updateMatrixWorld(true);
        const b2 = new THREE.Box3().setFromObject(t).applyMatrix4(inv);
        const s2 = b2.getSize(new THREE.Vector3());
        t.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
        const k = Math.min(ds[0] / Math.max(s2.x, 1e-6), ds[1] / Math.max(s2.y, 1e-6), ds[2] / Math.max(s2.z, 1e-6));
        o.scale.setScalar(k * scale);
        return true;
      }),
    [dims, scale],
  );
  return (
    <group ref={outer}>
      <group ref={turn}>
        <group ref={inner}>{children}</group>
      </group>
    </group>
  );
}

export function ItemModel({ item, size, dims, scale }: { item: Item; size: number; dims?: THREE.Vector3; scale?: number }) {
  if (dims)
    return (
      <FitTo dims={dims} scale={scale}>
        {item.part ? <Part id={modelOf(item.part)} /> : <FixedMesh shape={item.fixed!.shape} />}
      </FitTo>
    );
  return <Fit size={size}>{item.part ? <Part id={modelOf(item.part)} /> : <FixedMesh shape={item.fixed!.shape} />}</Fit>;
}

/** 3D 위 이름표: 번호 칸 + 이름. 전기 부품은 레몬 번호 칸 */
export function Tag({ no, name, kind, strong, at }: { no: number; name: string; kind: "elec" | "fixed"; strong?: boolean; at: [number, number, number] }) {
  return (
    <Html position={at} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[12px] font-bold shadow-sm ${strong ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink"}`}
      >
        <span className={`num rounded-sm px-1 text-[11px] ${kind === "elec" ? "bg-accent text-ink" : "bg-surface-sunken text-ink-2"}`}>{String(no).padStart(2, "0")}</span>
        {name || null}
      </span>
    </Html>
  );
}

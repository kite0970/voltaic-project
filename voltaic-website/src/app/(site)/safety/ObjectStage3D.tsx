"use client";

import { Bounds, Center, OrbitControls, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Canvas } from "../../design/SafeCanvas";
import { Refit } from "../../design/Refit";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { StudioEnvironment } from "../../design/Studio";
import { setOpacity } from "./object3d";

/** 회로가 동작하면 사물도 같이 움직인다: 손전등과 스탠드는 빛, 선풍기와 손풍기는 날개 회전, 회전 진열대는 판 회전, 초인종은 버튼 눌림, 도어락은 문 열림 */

/** 노드를 바운딩 박스 가운데를 축으로 돌릴 수 있게 감싼다 */
function pivotOf(node: THREE.Object3D | undefined) {
  if (!node || !node.parent) return null;
  const parent = node.parent;
  parent.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
  const local = parent.worldToLocal(c.clone());
  const pivot = new THREE.Group();
  pivot.position.copy(local);
  parent.add(pivot);
  pivot.attach(node);
  return pivot;
}
/** 도어락: 3d-only 브랜치의 시연 스탠드 모델. 문이 경첩을 따라 열리고 걸쇠가 들어간다 */
function DoorLock({ on }: { on: boolean }) {
  const { scene } = useGLTF("/models/doorLockStand.glb");
  const root = useMemo(() => scene.clone(true), [scene]);
  const pivot = useMemo(() => root.getObjectByName("Door_Pivot"), [root]);
  const bolt = useMemo(() => root.getObjectByName("Deadbolt_Latch"), [root]);
  const glass = useMemo(() => {
    let m: THREE.MeshStandardMaterial | null = null;
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat, i) => {
        if (mat.name === "Lock_TouchPanel_Glass") {
          const c = (mat as THREE.MeshStandardMaterial).clone();
          if (Array.isArray(mesh.material)) mesh.material[i] = c;
          else mesh.material = c;
          m = c;
        }
      });
    });
    return m as THREE.MeshStandardMaterial | null;
  }, [root]);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += ((on ? 1 : 0) - t.current) * Math.min(1, dt * 3);
    if (bolt) bolt.position.x = -13.5 * Math.min(1, t.current * 2);
    if (pivot) pivot.rotation.y = -0.84 * Math.max(0, t.current * 1.25 - 0.25);
  });
  useEffect(() => {
    if (!glass) return;
    glass.emissive = new THREE.Color(on ? "#34d399" : "#93c5fd");
    glass.emissiveIntensity = on ? 1.35 : 0.75;
  }, [on, glass]);
  return <primitive object={root} />;
}

type Kind = "flashlight" | "pulllamp" | "fan" | "telegraph" | "desklamp" | "doorbell" | "handfan" | "turntable";

/** Poly Haven 모델 (CC0): 회로가 동작하면 날개가 돌고, 렌즈·전구가 빛나고, 전건이 눌린다 */
function GltfObject({ url, on, kind, xray }: { url: string; on: boolean; kind: Kind; xray: boolean }) {
  const { scene } = useGLTF(url);
  const root = useMemo(() => {
    const r = scene.clone(true);
    r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
    });
    return r;
  }, [scene]);
  // 자체 모델링 사물: 겉껍데기(Shell)와 안쪽 회로(Inside)가 나뉘어 있다
  const shellNode = useMemo(() => root.getObjectByName("Shell"), [root]);
  const insideNode = useMemo(() => root.getObjectByName("Inside"), [root]);
  const spin = useMemo(() => (kind === "handfan" ? pivotOf(root.getObjectByName("Blades")) : kind === "turntable" ? root.getObjectByName("Platter") ?? null : null), [root, kind]);
  const push = useMemo(() => (kind === "doorbell" ? root.getObjectByName("PushButton") ?? null : null), [root, kind]);
  const pushZ = useRef(push?.position.z ?? 0);
  const leds = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).name === "LedLens") list.push(m.material as THREE.MeshStandardMaterial);
    });
    return list;
  }, [root]);
  const blades = useMemo(() => root.getObjectByName("ceiling_fan_blades"), [root]);
  const key = useMemo(() => root.getObjectByName("vintage_radio_transceiver_morse_key_arm"), [root]);
  const glass = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (kind === "flashlight" && mat.name === "portable_searchlight_glass") {
        const c = mat.clone();
        m.material = c;
        list.push(c);
      }
    });
    return list;
  }, [root, kind]);
  const shade = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    if (kind !== "desklamp") return list;
    root.getObjectByName("TwistedHull")?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const c = (m.material as THREE.MeshStandardMaterial).clone();
      m.material = c;
      list.push(c);
    });
    return list;
  }, [root, kind]);
  const box = useMemo(() => new THREE.Box3().setFromObject(root), [root]);
  const speed = useRef(0);
  const clock = useRef(0);
  const keyRot = useRef(key?.rotation.x ?? 0);
  useFrame((_, dt) => {
    speed.current += ((on ? 9 : 0) - speed.current) * Math.min(1, dt * 1.5);
    if (blades) blades.rotation.y += speed.current * dt;
    if (key) key.rotation.x = keyRot.current + (on ? 0.12 : 0);
    clock.current += dt;
    // 3d-only 생활 사물: 회전판은 돌고, 초인종·손풍기는 떤다
    if (spin) {
      if (kind === "handfan") spin.rotation.z += speed.current * 2.2 * dt;
      else spin.rotation.y += speed.current * 0.12 * dt;
    }
    if (push) push.position.z = THREE.MathUtils.damp(push.position.z, pushZ.current - (on ? 2.2 : 0), 12, dt);
    if (kind === "doorbell") root.position.x = on ? Math.sin(clock.current * 70) * 0.25 : 0;
  });
  // 투시: 겉껍데기를 반투명하게 해 안쪽 회로를 보인다
  useEffect(() => {
    if (shellNode) setOpacity(shellNode, xray ? 0.16 : 1);
    // 안쪽 회로는 투시일 때만 보인다. 평소에는 완성품 겉모습만
    if (insideNode) insideNode.visible = xray;
  }, [xray, shellNode, insideNode]);
  useEffect(() => {
    for (const g of leds) {
      g.emissive = new THREE.Color(on ? "#f7f249" : "#000");
      g.emissiveIntensity = on ? 2.4 : 0;
    }
  }, [on, leds]);
  useEffect(() => {
    for (const g of glass) {
      g.emissive = new THREE.Color(on ? "#fff1b8" : "#000");
      g.emissiveIntensity = on ? 3 : 0;
    }
    for (const g of shade) {
      g.emissive = new THREE.Color(on ? "#fff1b8" : "#000");
      g.emissiveIntensity = on ? 1.6 : 0;
    }
  }, [on, glass, shade]);
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  return (
    <group>
      <primitive object={root} />
      {kind === "pulllamp" && (
        <mesh position={[c.x, box.min.y - size.y * 0.18, c.z]}>
          <sphereGeometry args={[size.x * 0.32, 32, 24]} />
          <meshStandardMaterial color={on ? "#fff6d0" : "#e8ecf1"} emissive={on ? "#ffd75e" : "#000"} emissiveIntensity={on ? 2.6 : 0} transparent opacity={0.92} />
        </mesh>
      )}
      {on && kind === "desklamp" && <pointLight position={[box.max.x - size.x * 0.12, box.max.y - size.y * 0.3, c.z]} intensity={6} distance={size.length() * 3} color="#fcf9c4" />}
      {on && (kind === "pulllamp" || kind === "flashlight") && <pointLight position={[c.x, c.y, c.z + size.z]} intensity={4} distance={size.length() * 4} color="#ffe680" />}
      {on && kind === "telegraph" && (
        <mesh position={[box.max.x - size.x * 0.1, box.max.y, c.z]}>
          <sphereGeometry args={[size.x * 0.03, 16, 12]} />
          <meshStandardMaterial color="#ff4d4d" emissive="#ff4d4d" emissiveIntensity={2} />
        </mesh>
      )}
    </group>
  );
}

const MODEL: Record<string, { url: string; kind: Kind }> = {
  flashlight: { url: "/models/objects/portable_searchlight/portable_searchlight.gltf", kind: "flashlight" },
  pulllamp: { url: "/models/objects/pull_chain_light_socket/pull_chain_light_socket.gltf", kind: "pulllamp" },
  fan: { url: "/models/objects/ceiling_fan/ceiling_fan.gltf", kind: "fan" },
  telegraph: { url: "/models/objects/vintage_radio_transceiver/vintage_radio_transceiver.gltf", kind: "telegraph" },
  // 3d-only 브랜치 생활 사물 (출처: public/models_everyday/CREDITS.md)
  desklamp: { url: "/models_everyday/deskLamp.glb", kind: "desklamp" },
  doorbell: { url: "/models_everyday/doorbell.glb", kind: "doorbell" },
  handfan: { url: "/models_everyday/handFan.glb", kind: "handfan" },
  turntable: { url: "/models_everyday/turntable.glb", kind: "turntable" },
};

export default function ObjectStage3D({ id, on, xray = false }: { id: string; on: boolean; xray?: boolean }) {
  const m = MODEL[id];
  return (
    <Canvas camera={{ position: [1.1, 0.7, 1.9], fov: 32 }} dpr={[1, 2]}>
      <color attach="background" args={["#f4f4f2"]} />
      <StudioEnvironment />
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 3]} intensity={1.5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.4} />
      <Suspense fallback={null}>
        <Bounds key={id} fit clip observe margin={1.3}>
          <Refit />
          <Center>
            {m ? <GltfObject url={m.url} on={on} kind={m.kind} xray={xray} /> : <DoorLock on={on} />}
          </Center>
        </Bounds>
      </Suspense>
      <OrbitControls makeDefault enablePan={false} autoRotate={!on} autoRotateSpeed={0.8} />
    </Canvas>
  );
}

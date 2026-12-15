"use client";

import { Bounds, Center, OrbitControls, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { asset } from "@/lib/asset";
import { Canvas } from "../../design/SafeCanvas";
import { Refit } from "../../design/Refit";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { StudioEnvironment } from "../../design/Studio";
import { setOpacity } from "./object3d";

/** 회로가 동작하면 사물도 같이 움직인다: 손전등과 스탠드는 빛, 실링팬과 손풍기는 날개 회전, 로봇청소기는 브러시와 라이다 회전, 초인종은 버튼 눌림, 전신기는 전건 눌림, 도어락은 문 열림 */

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
  const { scene } = useGLTF(asset("/models/doorLockStand.glb"));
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

/** 부드러운 불빛: 렌즈 쪽은 밝고 멀어질수록 옅어지는 원뿔 세 겹. 화면 맞춤(Bounds)에 끼지 않게 장면에 따로 둔다 */
function useBeam(root: THREE.Object3D, box: THREE.Box3, enabled: boolean) {
  const scene = useThree((s) => s.scene);
  const beam = useMemo(() => {
    if (!enabled) return null;
    const size = box.getSize(new THREE.Vector3());
    const r = Math.min(size.y, size.z) / 2;
    const len = size.x * 1.5;
    const group = new THREE.Group();
    const mats: THREE.ShaderMaterial[] = [];
    // 렌즈에 가까울수록 진하고(vUv.y), 원뿔 가장자리로 갈수록(시선과 면이 비스듬할수록) 옅어진다
    [
      [r * 2.2, 0.55],
      [r * 3.4, 0.28],
    ].forEach(([rad, op]) => {
      const m = new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color("#fbf6a8") }, opacity: { value: 0 } },
        vertexShader: `varying float vLen; varying float vFace;
          void main(){ vLen = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal);
          vFace = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 color; uniform float opacity; varying float vLen; varying float vFace;
          void main(){ float a = opacity * pow(vLen, 1.3) * pow(vFace, 2.2); gl_FragColor = vec4(color, a); }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      m.userData.max = op;
      mats.push(m);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, rad, len, 64, 1, true), m);
      cone.rotation.z = Math.PI / 2; // 좁은 끝이 렌즈(-x), 넓은 끝이 앞(+x)
      cone.position.x = len / 2;
      cone.raycast = () => {};
      group.add(cone);
    });
    const c3 = box.getCenter(new THREE.Vector3());
    group.position.set(box.max.x - size.x * 0.02, c3.y, c3.z);
    return { group, mats };
  }, [enabled, box]);
  useEffect(() => {
    if (!beam) return;
    scene.add(beam.group);
    return () => void scene.remove(beam.group);
  }, [beam, scene]);
  return beam
    ? (on: boolean, dt: number) => {
        // 손전등 모델의 실제 화면 위치를 따라간다 (가운데 맞춤으로 옮겨진 만큼)
        root.updateWorldMatrix(true, false);
        beam.group.matrixAutoUpdate = false;
        beam.group.updateMatrix();
        beam.group.matrix.premultiply(root.matrixWorld);
        beam.group.matrixWorldNeedsUpdate = true;
        for (const m of beam.mats) m.uniforms.opacity.value = THREE.MathUtils.damp(m.uniforms.opacity.value, on ? m.userData.max : 0, 6, dt);
      }
    : null;
}

type Kind = "flashlight" | "pulllamp" | "fan" | "telegraph" | "desklamp" | "doorbell" | "handfan" | "robotvac";

/** 생활 사물 모델: 회로가 동작하면 날개와 브러시가 돌고, 렌즈와 전구가 빛나고, 전건과 버튼이 눌린다 */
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
  const spin = useMemo(() => (kind === "handfan" ? pivotOf(root.getObjectByName("Blades")) : kind === "robotvac" ? root.getObjectByName("SideBrush") ?? null : null), [root, kind]);
  const lidar = useMemo(() => (kind === "robotvac" ? root.getObjectByName("LidarCap") ?? null : null), [root, kind]);
  const push = useMemo(() => (kind === "doorbell" ? root.getObjectByName("PushButton") ?? null : null), [root, kind]);
  const pushZ = useRef(push?.position.z ?? 0);
  const leds = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).name.startsWith("LedLens")) list.push(m.material as THREE.MeshStandardMaterial);
    });
    return list;
  }, [root]);
  const blades = useMemo(() => root.getObjectByName("ceiling_fan_blades"), [root]);
  const key = useMemo(() => root.getObjectByName("KeyLever"), [root]);
  const glass = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (kind === "flashlight" && mat.name === "LensGlass") {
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
  const beam = useBeam(root, box, kind === "flashlight");
  const speed = useRef(0);
  const clock = useRef(0);
  const keyRot = useRef(key?.rotation.x ?? 0);
  useFrame((_, dt) => {
    speed.current += ((on ? 9 : 0) - speed.current) * Math.min(1, dt * 1.5);
    if (blades) blades.rotation.y += speed.current * dt;
    if (key) key.rotation.x = THREE.MathUtils.damp(key.rotation.x, keyRot.current + (on ? 0.07 : 0), 14, dt);
    if (lidar) lidar.rotation.y += speed.current * 0.5 * dt;
    clock.current += dt;
    // 3d-only 생활 사물: 회전판은 돌고, 초인종·손풍기는 떤다
    if (spin) {
      if (kind === "handfan") spin.rotation.z += speed.current * 2.2 * dt;
      else spin.rotation.y -= speed.current * 1.4 * dt;
    }
    if (push) push.position.z = THREE.MathUtils.damp(push.position.z, pushZ.current - (on ? 2.2 : 0), 12, dt);
    if (kind === "doorbell") root.position.x = on ? Math.sin(clock.current * 70) * 0.25 : 0;
    beam?.(on, dt);
  });
  // 투시: 겉껍데기를 반투명하게 해 안쪽 회로를 보인다
  useEffect(() => {
    if (shellNode) setOpacity(shellNode, xray ? 0.16 : 1);
    // 안쪽 회로는 투시일 때만 보인다. 평소에는 완성품 겉모습만
    if (insideNode) insideNode.visible = xray;
  }, [xray, shellNode, insideNode]);
  useEffect(() => {
    for (const g of leds) {
      // 렌즈 색대로 빛난다: 흰색 LED는 따뜻한 흰빛, 빨강은 빨강, 파랑 링은 파랑. 예전 모델(LedLens)은 레몬
      const glow = g.name === "LedLensWhite" ? "#fff3d6" : g.name === "LedLensRed" ? "#ff3b30" : g.name === "LedLensBlue" ? "#6fb4ff" : "#f7f249";
      g.emissive = new THREE.Color(on ? glow : "#000");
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
      {on && kind === "pulllamp" && <pointLight position={[c.x, c.y, c.z + size.z]} intensity={4} distance={size.length() * 4} color="#ffe680" />}
      {on && kind === "flashlight" && <pointLight position={[box.max.x + size.x * 0.3, c.y, c.z]} intensity={6} distance={size.length() * 3} color="#fff3d6" />}
    </group>
  );
}

const MODEL: Record<string, { url: string; kind: Kind }> = {
  flashlight: { url: asset("/models_everyday/flashlight.glb"), kind: "flashlight" },
  pulllamp: { url: asset("/models/objects/pull_chain_light_socket/pull_chain_light_socket.gltf"), kind: "pulllamp" },
  fan: { url: asset("/models/objects/ceiling_fan/ceiling_fan.gltf"), kind: "fan" },
  telegraph: { url: asset("/models_everyday/telegraph.glb"), kind: "telegraph" },
  // 3d-only 브랜치 생활 사물 (출처: public/models_everyday/CREDITS.md)
  desklamp: { url: asset("/models_everyday/deskLamp.glb"), kind: "desklamp" },
  doorbell: { url: asset("/models_everyday/doorbell.glb"), kind: "doorbell" },
  handfan: { url: asset("/models_everyday/handFan.glb"), kind: "handfan" },
  robotvac: { url: asset("/models_everyday/robotVacuum.glb"), kind: "robotvac" },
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
      <OrbitControls makeDefault enablePan={false} />
    </Canvas>
  );
}

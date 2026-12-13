"use client";

import { Bounds, Center, Html, OrbitControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Canvas } from "../../design/SafeCanvas";
import { Refit } from "../../design/Refit";
import { Suspense, useRef, useState } from "react";
import * as THREE from "three";
import { Part, StudioEnvironment } from "../../design/Studio";
import { HOTSPOTS, type Hotspot } from "./hotspots";
import { Multimeter3D, type MeterMode } from "./Multimeter3D";

/** 부품 모양에 맞춰 점선 동그라미를 놓는다. 위치는 부품 크기(상자)에 대한 비율이라 모델 크기와 상관없다. */
function Spots({ id, open, onOpen, mode }: { id: string; open: string | null; onOpen(id: string | null): void; mode: MeterMode }) {
  const ref = useRef<THREE.Group>(null);
  const [box, setBox] = useState<{ c: THREE.Vector3; s: THREE.Vector3 } | null>(null);
  const tries = useRef(0);
  useFrame(() => {
    if (box || !ref.current || tries.current > 90) return;
    tries.current++;
    const b = new THREE.Box3().setFromObject(ref.current.children[0] ?? ref.current);
    if (b.isEmpty()) return;
    const inv = ref.current.matrixWorld.clone().invert();
    b.applyMatrix4(inv);
    setBox({ c: b.getCenter(new THREE.Vector3()), s: b.getSize(new THREE.Vector3()) });
  });
  const spots = HOTSPOTS[id] ?? [];
  return (
    <group ref={ref}>
      {id === "multimeter" ? <Multimeter3D mode={mode} /> : <Part id={id} />}
      {box &&
        spots.map((h: Hotspot, i) => {
          const pos: [number, number, number] = [box.c.x + h.at[0] * box.s.x, box.c.y + h.at[1] * box.s.y, box.c.z + h.at[2] * box.s.z];
          const on = open === h.id;
          return (
            <Html key={h.id} position={pos} center zIndexRange={[20, 0]}>
              <button
                onClick={(e) => (e.stopPropagation(), onOpen(on ? null : h.id))}
                aria-label={`${h.label} 설명 보기`}
                aria-expanded={on}
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed text-[12px] font-bold transition ${
                  on ? "border-primary bg-primary text-primary-ink" : "border-primary bg-surface/70 text-primary hover:bg-primary-soft"
                }`}
              >
                {i + 1}
              </button>
              {on && (
                <div className="pointer-events-none absolute left-11 top-1/2 w-[240px] -translate-y-1/2 rounded-md border border-line bg-surface px-3 py-2.5 text-left shadow-panel">
                  <p className="text-body font-bold text-ink">{h.label}</p>
                  <p className="mt-0.5 text-caption leading-5 text-ink-2">{h.desc}</p>
                </div>
              )}
            </Html>
          );
        })}
    </group>
  );
}

export default function PartStage3D({ id, autoRotate, open, onOpen, onGrab, mode = "v" }: { id: string; autoRotate: boolean; open: string | null; onOpen(id: string | null): void; onGrab(): void; mode?: MeterMode }) {
  return (
    <Canvas camera={{ position: [0.9, 0.75, 1.4], fov: 30 }} dpr={[1, 2]} onPointerDown={onGrab} onPointerMissed={() => onOpen(null)}>
      <color attach="background" args={["#f4f4f2"]} />
      <StudioEnvironment />
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 3]} intensity={1.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.45} />
      <Suspense fallback={null}>
        <Bounds key={id} fit clip observe margin={1.5}>
          <Refit />
          <Center>
            <Spots key={id} id={id} open={open} onOpen={onOpen} mode={mode} />
          </Center>
        </Bounds>
      </Suspense>
      <OrbitControls makeDefault autoRotate={autoRotate && !open} autoRotateSpeed={1.2} enablePan={false} />
    </Canvas>
  );
}

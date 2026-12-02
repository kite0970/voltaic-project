"use client";

import { Bounds, Center, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { Part, StudioEnvironment } from "./Studio";

export default function PartViewer3D({ id, autoRotate }: { id: string; autoRotate: boolean }) {
  return (
    <Canvas camera={{ position: [0.9, 0.75, 1.4], fov: 32 }} dpr={[1, 2]}>
      <color attach="background" args={["#f5f8fc"]} />
      <StudioEnvironment />
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 3]} intensity={1.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.45} />
      <Suspense fallback={null}>
        <Bounds key={id} fit clip observe margin={1.35}>
          <Center>
            <Part id={id} />
          </Center>
        </Bounds>
      </Suspense>
      <OrbitControls makeDefault autoRotate={autoRotate} autoRotateSpeed={1.4} enablePan={false} />
    </Canvas>
  );
}

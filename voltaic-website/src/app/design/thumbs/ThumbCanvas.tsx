"use client";

import { Bounds, Center } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { Part, StudioEnvironment } from "../Studio";

/** 부품 아이콘(public/parts/*.png)을 뽑을 때만 쓰는 화면. 배경은 투명합니다. */
export default function ThumbCanvas({ model, lit, yaw, tilt, margin }: { model: string; lit: boolean; yaw: number; tilt: number; margin: number }) {
  return (
    <Canvas
      gl={{ alpha: true, preserveDrawingBuffer: true, antialias: true }}
      camera={{ position: [0.9, 0.85, 1.25], fov: 28 }}
      dpr={2}
      style={{ width: 256, height: 256, background: "transparent" }}
    >
      <StudioEnvironment />
      <ambientLight intensity={0.35} />
      <directionalLight position={[2, 4, 3]} intensity={1.6} />
      <directionalLight position={[-3, 1.5, -2]} intensity={0.4} />
      <Suspense fallback={null}>
        <Bounds fit clip margin={margin} maxDuration={0}>
          <Center rotation={[tilt, yaw, 0]}>
            <Part id={model} lit={lit} />
          </Center>
        </Bounds>
      </Suspense>
    </Canvas>
  );
}

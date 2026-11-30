"use client";

import { Bounds, Center, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";

/** 3d-only 브랜치의 GLB 부품을 돌려 보는 뷰어 (마우스로 돌리고 휠로 확대) */
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene.clone()} />;
}

export default function PartViewer3D({ url, autoRotate }: { url: string; autoRotate: boolean }) {
  return (
    <Canvas camera={{ position: [0.9, 0.7, 1.4], fov: 35 }} dpr={[1, 2]}>
      <color attach="background" args={["#edf2f9"]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 2]} intensity={1.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} />
      <Suspense fallback={null}>
        <Bounds key={url} fit clip observe margin={1.3}>
          <Center>
            <Model url={url} />
          </Center>
        </Bounds>
      </Suspense>
      <OrbitControls makeDefault autoRotate={autoRotate} autoRotateSpeed={1.6} enablePan={false} />
    </Canvas>
  );
}

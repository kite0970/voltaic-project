import React, { Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { getChairMeshTextures } from './lab-textures.js';
import { calibratePBRMaterial } from './lab-theme.js';
import { withBase } from './base-url.js';

const DRACO_PATH = withBase('/draco/');
const CHAIR_GLB_URL = withBase('/models_vr_props/lab_chair_volum1.glb');
useGLTF.preload(CHAIR_GLB_URL, DRACO_PATH);

function LoadedModernLabChair() {
  const { scene } = useGLTF(CHAIR_GLB_URL, DRACO_PATH);
  const { map: meshMap, bumpMap: meshBump } = useMemo(() => getChairMeshTextures(), []);

  const clone = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map((m) => {
        const c = m?.clone?.() || m;
        if (!c) return c;
        if (o.name === 'Seat_Mesh' || o.name === 'Backrest_Mesh') {
          c.map = meshMap;
          c.bumpMap = meshBump;
          c.bumpScale = o.name === 'Seat_Mesh' ? 0.0045 : 0.004;
          c.color.set('#ffffff');
          c.roughness = 0.78;
          c.metalness = 0.03;
          c.envMapIntensity = 0.68;
          c.needsUpdate = true;
        } else {
          calibratePBRMaterial(c);
        }
        return c;
      });
      o.material = cloned.length === 1 ? cloned[0] : cloned;
    });
    return root;
  }, [scene, meshMap, meshBump]);

  return <primitive object={clone} />;
}

/**
 * Modern ergonomic lab drafting stool (GLB: /models_vr_props/lab_chair_volum1.glb)
 * modeled after 의자.png in VOLTAIC Volume. 1 colors (Warm Lemon 3D air-mesh, Light Monotone polymer,
 * mirror polished chrome, Carbon Ink twin-wheel casters).
 */
export function ModernLabChair({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <Suspense fallback={null}>
        <LoadedModernLabChair />
      </Suspense>
    </group>
  );
}

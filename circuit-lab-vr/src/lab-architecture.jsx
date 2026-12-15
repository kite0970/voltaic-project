import React, { Suspense, useMemo } from 'react';
import { Environment, Lightformer, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { LAB_THEME, calibratePBRMaterial } from './lab-theme.js';
import { getEpoxyFloorTexture, getStudioCycloramaTexture } from './lab-textures.js';
import { LAB_ROOM_CONFIG } from './lab-enclosure-config.js';
import { withBase } from './base-url.js';

const YELLOW_FLOOR = '#f2dc18';
const DRACO_PATH = withBase('/draco/');
const CANOPY_GLB_URL = withBase('/models_vr_props/lab_canopy_ring.glb');
const STEEL_FRAME_GLB_URL = withBase('/models_vr_props/lab_steel_frame.glb');
const GALLERY_GLB_URL = withBase('/models_vr_props/lab_gallery_display.glb');

useGLTF.preload(CANOPY_GLB_URL, DRACO_PATH);
useGLTF.preload(STEEL_FRAME_GLB_URL, DRACO_PATH);
useGLTF.preload(GALLERY_GLB_URL, DRACO_PATH);

/**
 * Gallery-grade bright studio lighting & zero-network PMREM IBL Environment.
 * Tuned for brushed stainless steel, clear tempered glass, satin concrete, and 60 GLB PBR parts.
 */
export const LabLighting = React.memo(function LabLighting({ isMR = false }) {
  const k = LAB_THEME.keyLight;
  const f = LAB_THEME.fillLight;
  return (
    <>
      <Environment resolution={256} frames={1} environmentIntensity={isMR ? 0.5 : 0.92}>
        {/* Overhead ring + gallery light strips for crisp chrome & glass reflections */}
        <Lightformer form="ring" intensity={2.5} color="#ffffff" position={[0.5, 4.4, -1.1]} rotation={[Math.PI / 2, 0, 0]} scale={[5.6, 5.6, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#f8faff" position={[0, 4.6, 1.8]} rotation={[Math.PI / 2, 0, 0]} scale={[7.2, 1.8, 1]} />
        {/* Soft cool-lavender gallery highlight matching canopy LED rim */}
        <Lightformer form="rect" intensity={1.1} color="#ebe6ff" position={[0, 3.2, -3.5]} rotation={[0, 0, 0]} scale={[6.0, 1.4, 1]} />
        {/* Bright open gallery perimeter reflections */}
        <Lightformer form="rect" intensity={1.9} color="#ffffff" position={[6.5, 2.2, 0.2]} rotation={[0, -Math.PI / 2, 0]} scale={[6.8, 2.8, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#fffdf4" position={[-6.5, 2.2, 0.2]} rotation={[0, Math.PI / 2, 0]} scale={[6.8, 2.8, 1]} />
        {/* Warm concrete floor bounce */}
        <Lightformer form="rect" intensity={0.65} color="#e5e2da" position={[0, -2.5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
      </Environment>

      <ambientLight intensity={isMR ? 0.42 : 0.34} />
      <hemisphereLight args={['#ffffff', '#dedbd3', isMR ? 0.9 : 0.72]} />
      <directionalLight
        position={k.position}
        intensity={isMR ? 1.1 : 1.35}
        color="#fffdf8"
        castShadow
        shadow-mapSize={[k.shadowMapSize, k.shadowMapSize]}
        shadow-camera-left={-k.shadowBounds}
        shadow-camera-right={k.shadowBounds}
        shadow-camera-top={k.shadowBounds}
        shadow-camera-bottom={-k.shadowBounds}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-bias={k.shadowBias}
        shadow-normalBias={k.shadowNormalBias}
      />
      {!isMR && <directionalLight position={f.position} intensity={0.48} color="#eef3ff" />}
    </>
  );
});

/** Minimalist white + vivid yellow floor teleport pad */
export function TeleportPad({ label, position, target, onNavigate }) {
  const [hover, setHover] = React.useState(false);
  return (
    <group
      position={[position[0], 0.008, position[2]]}
      userData={{ xrAction: { kind: 'teleport', point: [position[0], 0, position[2]] } }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onNavigate([position[0], 0, position[2]], target);
      }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 32]} />
        <meshStandardMaterial
          color={hover ? LAB_THEME.accent : '#ffffff'}
          transparent
          opacity={hover ? 0.95 : 0.88}
          roughness={0.45}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.18, 0.215, 32]} />
        <meshBasicMaterial color={hover ? LAB_THEME.ink : YELLOW_FLOOR} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.13, 0.142, 32]} />
        <meshBasicMaterial color={hover ? LAB_THEME.ink : '#9c9c96'} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <Text
        position={[0, 0.005, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.044}
        color={LAB_THEME.ink}
        anchorX="center"
        anchorY="middle"
        raycast={() => null}
      >
        {label}
      </Text>
    </group>
  );
}

/** Shared non-interactive architectural GLB loader with glass/emissive preservation & raycast disabled */
function ArchitecturalGLB({ url, castShadow = true }) {
  const { scene } = useGLTF(url, DRACO_PATH);
  const clone = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      o.raycast = () => null;
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map((m) => {
        const c = m?.clone?.() || m;
        if (!c) return c;
        if (/Glass/i.test(c.name)) {
          c.transparent = true;
          c.depthWrite = false;
          c.side = THREE.DoubleSide;
        } else if (/LEDRim|SpotGlow/i.test(c.name)) {
          c.toneMapped = false;
        } else {
          calibratePBRMaterial(c);
        }
        return c;
      });
      o.material = cloned.length === 1 ? cloned[0] : cloned;
      const isGlass = cloned.some((m) => /Glass/i.test(m?.name || ''));
      o.castShadow = castShadow && !isGlass;
      o.receiveShadow = !isGlass;
    });
    return root;
  }, [scene, castShadow]);

  return <primitive object={clone} />;
}

/**
 * Signature floating circular clear-glass & brushed stainless steel overhead canopy ring
 * (GLB: /models_vr_props/lab_canopy_ring.glb + dynamic crisp Volum.1 sign text).
 */
function CircularGlassCanopy() {
  const radius = 2.52;
  const y = 2.95;

  return (
    <group position={[0.55, y, -1.15]}>
      <Suspense fallback={null}>
        <ArchitecturalGLB url={CANOPY_GLB_URL} castShadow={false} />
      </Suspense>
      {/* Illuminated front Volum.1 glass canopy typography facing user */}
      <group position={[0, 0, radius + 0.03]}>
        <Text position={[0, 0.045, 0.02]} fontSize={0.115} letterSpacing={0.12} color={LAB_THEME.ink} anchorX="center" anchorY="middle" raycast={() => null}>
          Volum.1
        </Text>
        <Text position={[0, -0.075, 0.02]} fontSize={0.062} letterSpacing={0.24} color="#656561" anchorX="center" anchorY="middle" raycast={() => null}>
          OPEN LAB
        </Text>
      </group>
    </group>
  );
}

/**
 * Continuous slim 28mm pure-white architectural U-frame backdrop + track lighting
 * (GLB: /models_vr_props/lab_steel_frame.glb).
 */
function SteelBackdropFrame() {
  return (
    <Suspense fallback={null}>
      <ArchitecturalGLB url={STEEL_FRAME_GLB_URL} castShadow />
    </Suspense>
  );
}

export const GALLERY_DISPLAY_OFFSET = Object.freeze([1.4, 0, 0]);

/** Open-plan gallery glass display table & sculptural white octagonal portal (GLB: /models_vr_props/lab_gallery_display.glb) */
function OpenGalleryDisplayBays() {
  return (
    <group position={GALLERY_DISPLAY_OFFSET}>
      <Suspense fallback={null}>
        <ArchitecturalGLB url={GALLERY_GLB_URL} castShadow />
      </Suspense>
      {/* Glowing cool-white acrylic "Volum.1" sign above octagonal portal */}
      <group position={[4.75, 1.32, -1.1]} rotation={[0, -Math.PI / 2, 0]}>
        <Text
          position={[0, 1.56, 0]}
          fontSize={0.18}
          letterSpacing={0.12}
          color="#ffffff"
          outlineWidth={0.012}
          outlineColor="#c7c2ff"
          anchorX="center"
          anchorY="middle"
          raycast={() => null}
        >
          Volum.1
        </Text>
      </group>
    </group>
  );
}

/**
 * Seamless 360° Photographic Infinity Cyclorama Studio Dome.
 * Encloses the lab completely without flat walls, corners, pillars, or ceiling light fixtures,
 * blending smoothly into the #f2f1ed distance fog for a vast, bright, wall-free studio feel.
 */
function InfinityCycloramaDome() {
  const cycloramaTex = useMemo(() => getStudioCycloramaTexture(), []);
  const { center, domeRadius, domeHeight } = LAB_ROOM_CONFIG;
  const verticalScale = domeHeight / domeRadius;

  return (
    <mesh
      position={[center[0], 0, center[2]]}
      scale={[1, verticalScale, 1]}
      renderOrder={-10}
      raycast={() => null}
    >
      <sphereGeometry args={[domeRadius, 64, 40]} />
      <meshBasicMaterial
        map={cycloramaTex || undefined}
        color={cycloramaTex ? '#ffffff' : LAB_THEME.bg}
        side={THREE.BackSide}
        fog={false}
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * MCM LAB × Volume. 1 Seamless Infinity Cyclorama Laboratory Environment.
 * Preserves the wide, wall-free pre-panorama Volume. 1 Cleanlab look (satin concrete schematic floor,
 * floating glass/chrome canopy, pure-white steel backdrop frame, and gallery display bays) enclosed
 * inside a seamless 360° studio cyclorama dome with smooth distance fog.
 */
export const LabArchitecture = React.memo(function LabArchitecture() {
  const floorTex = useMemo(() => getEpoxyFloorTexture(8.6, 8.6), []);
  const [cx, , cz] = LAB_ROOM_CONFIG.center;

  return (
    <group raycast={() => null}>
      {/* Seamless 360° infinity cyclorama studio dome (no walls, no corners, no ceiling lights) */}
      <InfinityCycloramaDome />

      {/* Wide circular satin polished concrete floor extending past fog.far so no edge ever shows */}
      <mesh position={[cx, -0.02, cz]} receiveShadow>
        <cylinderGeometry args={[LAB_ROOM_CONFIG.floorRadius, LAB_ROOM_CONFIG.floorRadius, 0.04, 96]} />
        <meshStandardMaterial
          map={floorTex}
          color="#ffffff"
          roughness={0.44}
          metalness={0.08}
          envMapIntensity={0.65}
        />
      </mesh>

      {/* Floating Circular Glass & Brushed Chrome Overhead Lab Canopy (GLB) */}
      <CircularGlassCanopy />

      {/* Pure-White Slim Architectural Backdrop Frame (GLB) */}
      <SteelBackdropFrame />

      {/* Open-Plan Gallery Glass Display Table & Octagonal Portal (GLB) */}
      <OpenGalleryDisplayBays />
    </group>
  );
});

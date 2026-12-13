import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { LAB_THEME } from './lab-theme.js';
import { PANORAMA_LAB_CONFIG, perimeterPoint } from './lab-panorama-config.js';

export { PANORAMA_LAB_CONFIG, perimeterPoint };

// Procedural 2048x1024 360° equirectangular sunlit campus & sky panorama (zero network, instant load)
export function createLabPanoramaTexture() {
  if (typeof document === 'undefined') return null;
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Soft warm daylight sky gradient (clear sky zenith -> airy blue -> sunlit cream horizon -> soft ground)
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0.0, '#78a9d6');
  sky.addColorStop(0.24, '#a6cae8');
  sky.addColorStop(0.43, '#dce9f4');
  sky.addColorStop(0.50, '#f5efe3');
  sky.addColorStop(0.54, '#e6e1d6');
  sky.addColorStop(1.0, '#d6d2c7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // 2. Warm sunlight bloom aligned roughly with keyLight direction
  const sunX = width * 0.18;
  const sunY = height * 0.36;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 360);
  sunGlow.addColorStop(0.0, 'rgba(255, 251, 232, 0.92)');
  sunGlow.addColorStop(0.25, 'rgba(255, 245, 214, 0.48)');
  sunGlow.addColorStop(0.65, 'rgba(255, 242, 210, 0.12)');
  sunGlow.addColorStop(1.0, 'rgba(255, 242, 210, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // 3. Soft layered daytime clouds wrapping seamlessly across 360°
  const clouds = [
    [0.10, 0.25, 220, 42, 0.45],
    [0.24, 0.20, 260, 48, 0.38],
    [0.41, 0.29, 290, 52, 0.42],
    [0.58, 0.22, 240, 44, 0.35],
    [0.74, 0.27, 310, 56, 0.44],
    [0.89, 0.21, 230, 40, 0.40],
    [0.33, 0.37, 190, 28, 0.32],
    [0.67, 0.38, 210, 30, 0.30],
  ];
  for (const [u, v, rx, ry, alpha] of clouds) {
    for (const wrap of [-width, 0, width]) {
      const cx = u * width + wrap;
      const cy = v * height;
      const g = ctx.createRadialGradient(cx, cy, ry * 0.2, cx, cy, rx);
      g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      g.addColorStop(0.55, `rgba(252, 250, 245, ${alpha * 0.55})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 4. Distant soft rolling hills (360° periodic harmonic curve)
  const horizonY = height * 0.505;
  const drawRidge = (amp1, amp2, freq1, freq2, phase, baseOffset, fill) => {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 8) {
      const t = (x / width) * Math.PI * 2;
      const y =
        horizonY +
        baseOffset -
        (Math.sin(t * freq1 + phase) * amp1 +
          Math.cos(t * freq2 - phase * 0.7) * amp2 +
          Math.sin(t * (freq1 + freq2) + 1.1) * (amp2 * 0.45));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  drawRidge(22, 11, 2, 5, 0.4, -14, 'rgba(182, 196, 206, 0.52)');
  drawRidge(16, 8, 3, 7, 1.9, -2, 'rgba(166, 184, 174, 0.58)');

  // 5. Subtle low-contrast modern campus / city pavilion silhouettes along horizon
  ctx.fillStyle = 'rgba(196, 200, 198, 0.48)';
  const buildings = [
    [0.06, 28, 34], [0.09, 22, 48], [0.12, 30, 28],
    [0.36, 36, 40], [0.39, 24, 58], [0.42, 32, 32],
    [0.62, 26, 44], [0.65, 38, 30], [0.84, 28, 50], [0.87, 24, 34],
  ];
  for (const [u, bw, bh] of buildings) {
    ctx.fillRect(u * width, horizonY - bh + 4, bw, bh + 18);
  }

  // 6. Soft park tree canopy band just above horizon for a warm campus-studio feel
  drawRidge(10, 6, 9, 17, 0.8, 10, 'rgba(143, 168, 138, 0.62)');

  // 7. Soft atmospheric haze strip right on the horizon line
  const haze = ctx.createLinearGradient(0, horizonY - 36, 0, horizonY + 42);
  haze.addColorStop(0, 'rgba(245, 239, 227, 0)');
  haze.addColorStop(0.5, 'rgba(245, 239, 227, 0.55)');
  haze.addColorStop(1, 'rgba(226, 222, 213, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizonY - 36, width, 78);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

const OAK_COLOR = '#c9a67d';
const OAK_LIGHT = '#d7ba95';
const WARM_PLASTER = '#f3efe6';
const FRAME_CHARCOAL = '#3c4046';
const CERAMIC_CREAM = '#ebe5d8';

function WarmStudioCredenza({ angle, index }) {
  const pos = perimeterPoint(angle, PANORAMA_LAB_CONFIG.propRadius - 0.1, 0);
  const [cx, , cz] = PANORAMA_LAB_CONFIG.center;
  const facingYaw = Math.atan2(cx - pos[0], cz - pos[2]);
  const isBench = index === 0;

  if (isBench) {
    // Cozy pale-oak studio bench along the back window arc
    return (
      <group position={pos} rotation={[0, facingYaw, 0]} raycast={() => null}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.07, 0.56]} />
          <meshStandardMaterial color={OAK_LIGHT} roughness={0.62} metalness={0.04} />
        </mesh>
        {/* Soft fabric cushion */}
        <mesh position={[0, 0.505, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.98, 0.065, 0.50]} />
          <meshStandardMaterial color="#ded9ce" roughness={0.92} />
        </mesh>
        {/* Accent throw pillow in soft Volum.1 lemon */}
        <mesh position={[0.65, 0.62, -0.06]} rotation={[0.12, -0.25, -0.15]} castShadow>
          <boxGeometry args={[0.32, 0.24, 0.12]} />
          <meshStandardMaterial color={LAB_THEME.accent} roughness={0.88} />
        </mesh>
        {[-0.82, 0.82].map((lx) => (
          <mesh key={lx} position={[lx, 0.21, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.42, 0.46]} />
            <meshStandardMaterial color={OAK_COLOR} roughness={0.68} />
          </mesh>
        ))}
      </group>
    );
  }

  // Warm oak maker credenza with neat storage boxes & warm lamp
  return (
    <group position={pos} rotation={[0, facingYaw, 0]} raycast={() => null}>
      {/* Low oak cabinet body */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.68, 0.52]} />
        <meshStandardMaterial color={OAK_LIGHT} roughness={0.64} metalness={0.04} />
      </mesh>
      {/* Slim matte white cabinet doors */}
      {[-0.62, 0, 0.62].map((dx) => (
        <mesh key={dx} position={[dx, 0.42, 0.265]}>
          <boxGeometry args={[0.58, 0.58, 0.02]} />
          <meshStandardMaterial color="#f6f4ee" roughness={0.55} />
        </mesh>
      ))}
      {/* Subtle plinth legs */}
      {[-0.86, 0.86].map((lx) => (
        <mesh key={lx} position={[lx, 0.04, 0]}>
          <boxGeometry args={[0.07, 0.08, 0.44]} />
          <meshStandardMaterial color={FRAME_CHARCOAL} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      {/* Organized maker project bins & reference books on top */}
      <mesh position={[-0.55, 0.87, -0.04]} castShadow>
        <boxGeometry args={[0.38, 0.22, 0.28]} />
        <meshStandardMaterial color={LAB_THEME.accent} roughness={0.62} />
      </mesh>
      <mesh position={[-0.12, 0.85, -0.04]} castShadow>
        <boxGeometry args={[0.34, 0.18, 0.26]} />
        <meshStandardMaterial color="#cfd5d8" roughness={0.68} />
      </mesh>
      {/* Small warm studio table lamp */}
      <group position={[0.62, 0.76, -0.02]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.09, 0.16, 16]} />
          <meshStandardMaterial color={CERAMIC_CREAM} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.11, 0.15, 0.18, 20]} />
          <meshStandardMaterial
            color="#fff7e2"
            emissive="#ffe2a8"
            emissiveIntensity={0.45}
            roughness={0.75}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 360° Warm Daylight Panoramic Studio-Lab Enclosure.
 * Wraps the existing Volum.1 workbenches, glass canopy, steel backdrop, gallery bays, and smart door
 * inside a welcoming panoramic glass-and-oak atrium with a sunlit 360° sky & horizon dome.
 */
export function LabPanoramaEnvironment() {
  const skyTexture = useMemo(() => createLabPanoramaTexture(), []);
  useEffect(() => () => skyTexture?.dispose(), [skyTexture]);

  const {
    center,
    roomRadius,
    wallHeight,
    sillHeight,
    skylightRadius,
    skyDomeRadius,
    columnCount,
    rafterCount,
    credAngles,
  } = PANORAMA_LAB_CONFIG;

  const columns = useMemo(
    () =>
      Array.from({ length: columnCount }, (_, i) => {
        const angle = (i / columnCount) * Math.PI * 2;
        return {
          angle,
          x: Math.cos(angle) * roomRadius,
          z: Math.sin(angle) * roomRadius,
        };
      }),
    [columnCount, roomRadius]
  );

  const rafters = useMemo(
    () =>
      Array.from({ length: rafterCount }, (_, i) => {
        const angle = (i / rafterCount) * Math.PI * 2;
        const midR = (skylightRadius + roomRadius) * 0.5;
        return {
          angle,
          x: Math.cos(angle) * midR,
          z: Math.sin(angle) * midR,
          length: roomRadius - skylightRadius + 0.15,
        };
      }),
    [rafterCount, skylightRadius, roomRadius]
  );

  return (
    <group raycast={() => null}>
      {/* 1. Full 360° sunlit panoramic sky & horizon dome (unfogged so horizon stays crisp) */}
      <mesh position={[center[0], 0, center[2]]} renderOrder={-10}>
        <sphereGeometry args={[skyDomeRadius, 48, 32]} />
        <meshBasicMaterial
          map={skyTexture || undefined}
          color={skyTexture ? '#ffffff' : '#dce8f2'}
          side={THREE.BackSide}
          fog={false}
          depthWrite={false}
        />
      </mesh>

      {/* 2. 360° Panoramic Glass-and-Oak Studio-Lab Atrium */}
      <group position={center}>
        {/* Floor warm oak circular perimeter trim grounding the room */}
        <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[roomRadius - 0.36, roomRadius + 0.12, 64]} />
          <meshStandardMaterial
            color={OAK_LIGHT}
            roughness={0.62}
            metalness={0.04}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>

        {/* Low curved warm-plaster perimeter sill wall (0 -> 0.88m) */}
        <mesh position={[0, sillHeight / 2, 0]} receiveShadow>
          <cylinderGeometry args={[roomRadius, roomRadius, sillHeight, 64, 1, true]} />
          <meshStandardMaterial
            color={WARM_PLASTER}
            roughness={0.82}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Warm natural oak sill cap rail running smoothly around 360° */}
        <mesh position={[0, sillHeight + 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <torusGeometry args={[roomRadius - 0.04, 0.055, 10, 64]} />
          <meshStandardMaterial color={OAK_COLOR} roughness={0.58} metalness={0.05} />
        </mesh>

        {/* Subtle warm-tinted panoramic glass curtain wall (sill -> ceiling) */}
        <mesh position={[0, sillHeight + (wallHeight - sillHeight) / 2, 0]}>
          <cylinderGeometry
            args={[roomRadius + 0.04, roomRadius + 0.04, wallHeight - sillHeight, 64, 1, true]}
          />
          <meshPhysicalMaterial
            color="#f2f7fb"
            transparent
            opacity={0.11}
            roughness={0.08}
            metalness={0.05}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </mesh>

        {/* Slim charcoal + warm oak architectural window mullions around 360° */}
        {columns.map((col, idx) => (
          <group key={idx} position={[col.x, 0, col.z]} rotation={[0, -col.angle, 0]}>
            <mesh position={[0, wallHeight / 2, 0]} castShadow>
              <boxGeometry args={[0.11, wallHeight, 0.14]} />
              <meshStandardMaterial color={FRAME_CHARCOAL} roughness={0.48} metalness={0.35} />
            </mesh>
            {/* Inner warm oak decorative fin facing into the studio */}
            <mesh position={[-0.065, wallHeight / 2, 0]}>
              <boxGeometry args={[0.04, wallHeight - 0.12, 0.085]} />
              <meshStandardMaterial color={OAK_COLOR} roughness={0.62} metalness={0.04} />
            </mesh>
          </group>
        ))}

        {/* Horizontal upper glass transom ring + warm indirect cove light */}
        <mesh position={[0, wallHeight - 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[roomRadius - 0.02, 0.07, 10, 64]} />
          <meshStandardMaterial color={FRAME_CHARCOAL} roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, wallHeight - 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[roomRadius - 0.12, 0.018, 8, 64]} />
          <meshBasicMaterial color="#fff4d6" toneMapped={false} />
        </mesh>

        {/* Outer acoustic ceiling ring framing a giant open circular skylight above the lab */}
        <mesh position={[0, wallHeight, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[skylightRadius, roomRadius + 0.35, 64]} />
          <meshStandardMaterial color={WARM_PLASTER} roughness={0.86} side={THREE.DoubleSide} />
        </mesh>

        {/* Inner skylight trim ring */}
        <mesh position={[0, wallHeight - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[skylightRadius, 0.055, 10, 64]} />
          <meshStandardMaterial color={OAK_COLOR} roughness={0.6} />
        </mesh>

        {/* Radiating warm pale-oak acoustic ceiling slats */}
        {rafters.map((r, idx) => (
          <mesh
            key={idx}
            position={[r.x, wallHeight - 0.07, r.z]}
            rotation={[0, -r.angle, 0]}
          >
            <boxGeometry args={[r.length, 0.09, 0.055]} />
            <meshStandardMaterial color={OAK_LIGHT} roughness={0.64} metalness={0.03} />
          </mesh>
        ))}
      </group>

      {/* 3. Warm oak maker furniture along the outer perimeter */}
      {credAngles.map((angle, idx) => (
        <WarmStudioCredenza key={'cred-' + idx} angle={angle} index={idx} />
      ))}
    </group>
  );
}

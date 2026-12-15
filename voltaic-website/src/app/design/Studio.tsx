"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { asset } from "@/lib/asset";

/** 네트워크 없이 쓰는 스튜디오 반사광. 모든 3D 화면이 같은 조명을 씁니다. */
export function StudioEnvironment({ intensity = 0.45 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

const GLOW_SLOTS = /LED_Lens|Lens_|Filament|LED_/;

/** GLB 하나를 복제해 그립니다. lit이면 렌즈·필라멘트 재질을 발광시킵니다. */
export function PartModel({ url, lit = false, glow = "#ff3b30" }: { url: string; lit?: boolean; glow?: string }) {
  const { scene } = useGLTF(url);
  const object = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = mats.map((m) => {
        const mat = (m as THREE.MeshStandardMaterial).clone();
        if (mat.transparent && /LED_Lens|Lens_/.test(mat.name)) mat.opacity = Math.max(mat.opacity, 0.94);
        if (lit && GLOW_SLOTS.test(mat.name)) {
          mat.emissive = new THREE.Color(glow);
          mat.emissiveIntensity = 3.2;
          mat.toneMapped = false;
        }
        if (lit && /Glass/.test(mat.name)) {
          mat.emissive = new THREE.Color("#ffcf6b");
          mat.emissiveIntensity = 1.2;
          mat.opacity = 0.75;
        }
        return mat;
      }) as unknown as THREE.Material;
      if (mats.length === 1) mesh.material = (mesh.material as unknown as THREE.Material[])[0];
      if (url.includes("battery_9v")) fixNineVolt(mesh);
    });
    return copy;
  }, [scene, lit, glow, url]);
  return <primitive object={object} />;
}

/**
 * 9V 건전지 원본 모델은 구리색·검정 경계가 면을 대각선으로 갈라 얼룩져 보인다.
 * 모델은 그대로 두고, 단자 쪽 30%는 구리색 띠, 나머지는 검정 몸통으로 위치에 따라 다시 칠한다.
 */
function fixNineVolt(mesh: THREE.Mesh) {
  const geo = mesh.geometry;
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const cut = box.max.z - (box.max.z - box.min.z) * 0.3;
  const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[];
  const recolored = mats.map((m) => {
    if (!/Copper|Plastic_Black/.test(m.name)) return m;
    const mat = new THREE.MeshStandardMaterial({ name: "Battery_Body", roughness: 0.4, metalness: 0.2 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCut = { value: cut };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvZ = position.z;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vZ;\nuniform float uCut;")
        .replace(
          "vec4 diffuseColor = vec4( diffuse, opacity );",
          "float cap = step(uCut, vZ);\nvec4 diffuseColor = vec4( mix(vec3(0.045, 0.05, 0.06), vec3(0.78, 0.45, 0.2), cap), opacity );",
        )
        .replace("float metalnessFactor = metalness;", "float metalnessFactor = mix(0.08, 0.85, cap);")
        .replace("float roughnessFactor = roughness;", "float roughnessFactor = mix(0.42, 0.3, cap);");
    };
    return mat;
  });
  mesh.material = recolored.length === 1 ? recolored[0] : recolored;
}

/* ── 실제 치수(mm)로 만든 부품 ──────────────────────────────
   3d-only의 led.glb, resistor.glb는 모양이 거칠어서, 아이콘, 작업판에는
   5mm LED와 1/4W 저항을 실제 치수대로 다시 만들어 씁니다. */

const BAND_HEX: Record<string, string> = {
  black: "#1b1b1b", brown: "#7a3e12", red: "#d11f1f", orange: "#f07a12", yellow: "#f2c511",
  green: "#2f9e44", blue: "#2457c5", violet: "#7b3fb8", gray: "#8a8f98", white: "#f4f4f4", gold: "#c9a227",
};

const silver = () => new THREE.MeshStandardMaterial({ color: "#c9ced6", metalness: 0.95, roughness: 0.25 });

export function Resistor3D({ bands = ["yellow", "violet", "brown", "gold"] }: { bands?: string[] }) {
  const body = useMemo(() => {
    // 양 끝이 볼록한 저항 몸통 단면 (x축을 따라 돌림)
    const pts: THREE.Vector2[] = [];
    const prof = [[0, 0], [0.9, 0.05], [1.2, 0.35], [1.25, 0.9], [1.1, 1.5], [1.02, 2.0], [1.02, 4.3], [1.1, 4.8], [1.25, 5.4], [1.2, 5.95], [0.9, 6.25], [0, 6.3]];
    for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, 48);
    g.translate(0, -3.15, 0);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);
  const bandX = [-2.15, -1.25, -0.35, 1.9];
  const bandR = [1.24, 1.04, 1.04, 1.12];
  return (
    <group position={[0, 1.3, 0]}>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#dcc49a" roughness={0.55} />
      </mesh>
      {bands.map((b, i) => (
        <mesh key={i} position={[bandX[i], 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[bandR[i] + 0.02, bandR[i] + 0.02, 0.5, 48]} />
          <meshStandardMaterial color={BAND_HEX[b]} roughness={b === "gold" ? 0.3 : 0.5} metalness={b === "gold" ? 0.8 : 0} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 6.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={silver()}>
          <cylinderGeometry args={[0.3, 0.3, 6, 16]} />
        </mesh>
      ))}
    </group>
  );
}

export function Led3D({ color: baseColor = "#e0241b", lit = false, legs = [14, 12], level = 1, burned = false }: { color?: string; lit?: boolean; legs?: [number, number]; level?: number; burned?: boolean }) {
  const color = burned ? "#3b2624" : baseColor;
  const [anode, cathode] = legs;
  const base = Math.max(anode, cathode);
  const lens = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        emissive: lit ? new THREE.Color(color) : new THREE.Color("#000"),
        emissiveIntensity: lit ? 0.6 + 2 * Math.min(1.5, level) : 0,
        toneMapped: !lit,
      }),
    [color, lit, level],
  );
  const flange = useMemo(() => {
    // 캐소드(−) 쪽이 평평하게 깎인 테두리
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 2.9, -Math.acos(2.4 / 2.9), Math.acos(2.4 / 2.9) + 0.0001, true);
    shape.lineTo(2.4, -Math.sqrt(2.9 ** 2 - 2.4 ** 2));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 48 });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  return (
    <group>
      {[
        [-1.27, anode],
        [1.27, cathode],
      ].map(([x, h]) => (
        <mesh key={x} position={[x, base - h / 2, 0]} material={silver()}>
          <boxGeometry args={[0.45, h, 0.45]} />
        </mesh>
      ))}
      <group position={[0, base, 0]}>
        <mesh geometry={flange} material={lens} />
        <mesh position={[0, 1 + 2.4, 0]} material={lens}>
          <cylinderGeometry args={[2.5, 2.5, 4.8, 48]} />
        </mesh>
        <mesh position={[0, 1 + 4.8, 0]} material={lens}>
          <sphereGeometry args={[2.5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {lit && (
          <>
            <pointLight position={[0, 5, 0]} color={color} intensity={60 * Math.min(1.5, level)} distance={50} decay={2} />
            <GlowSprite color={color} y={4.6} size={10 + 14 * Math.min(1.5, level)} />
          </>
        )}
      </group>
    </group>
  );
}

export function Diode3D() {
  return (
    <group position={[0, 1.4, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[1.35, 1.35, 4.2, 40]} />
        <meshStandardMaterial color="#1d1f23" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[1.37, 1.37, 0.6, 40]} />
        <meshStandardMaterial color="#d6d9de" roughness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 5, 0]} material={silver()}>
          <cylinderGeometry args={[0.3, 0.3, 5.8, 16]} />
        </mesh>
      ))}
    </group>
  );
}

/** 켜진 렌즈 둘레의 빛 번짐 */
function GlowSprite({ color, y, size }: { color: string; y: number; size: number }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,0.95)");
    grd.addColorStop(0.18, "rgba(255,255,255,0.6)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <sprite position={[0, y, 0]} scale={[size, size, 1]}>
      <spriteMaterial map={map} color={color} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
    </sprite>
  );
}

/** 부품 하나를 그립니다. LED·저항·다이오드는 위 모델, 나머지는 3d-only GLB. */
export function Part({ id, lit = false }: { id: string; lit?: boolean }) {
  if (id === "resistor") return <Resistor3D />;
  if (id === "led") return <Led3D lit={lit} />;
  if (id === "diode") return <Diode3D />;
  return <PartModel url={asset(`/models/${id}.glb`)} lit={lit} />;
}

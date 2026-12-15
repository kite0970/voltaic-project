"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { asset } from "@/lib/asset";
import { Canvas } from "./SafeCanvas";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { Led3D, PartModel, Resistor3D, StudioEnvironment } from "./Studio";

/* 3D 프린터로 뽑은 받침판(단위 mm)에 부품을 차례로 끼우는 화면.
   step 0 = 받침판만, 1 건전지, 2 스위치, 3 저항, 4 LED, 5 전선, 6 켜 보기 */


const TRAY = { w: 124, d: 74, h: 3, x: -2 };
const PLA = "#e8e6e1";
const PLA_ACTIVE = "#4a67c7";

/** 0.2mm 적층 줄무늬. 옆면에서 출력물처럼 보이게 합니다. */
function useLayerTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 8;
    const g = c.getContext("2d")!;
    for (let y = 0; y < 8; y++) {
      const v = y % 2 === 0 ? 255 : 241;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, 4, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    return t;
  }, []);
}

function Printed({ size, position, active, layers }: { size: [number, number, number]; position: [number, number, number]; active?: boolean; layers: THREE.Texture }) {
  const materials = useMemo(() => {
    const t = layers.clone();
    t.needsUpdate = true;
    t.repeat.set(1, size[1] / 1.6);
    const color = active ? PLA_ACTIVE : PLA;
    const side = new THREE.MeshStandardMaterial({ color, roughness: 0.8, map: t, bumpMap: t, bumpScale: 0.25 });
    const flat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
    // 상자 면 순서: +x, −x, +y(윗면), −y, +z, −z
    return [side, side, flat, flat, side, side];
  }, [layers, size, active]);
  return (
    <mesh position={position} castShadow receiveShadow material={materials} userData={{ printed: true }}>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** 바닥 위에 벽 네 개로 둘러싼 홈 */
function Pocket({ x, z, w, d, h, active, layers }: { x: number; z: number; w: number; d: number; h: number; active: boolean; layers: THREE.Texture }) {
  const t = 1.6;
  const y = TRAY.h + h / 2;
  return (
    <group>
      <Printed layers={layers} active={active} size={[w + t * 2, h, t]} position={[x, y, z - d / 2 - t / 2]} />
      <Printed layers={layers} active={active} size={[w + t * 2, h, t]} position={[x, y, z + d / 2 + t / 2]} />
      <Printed layers={layers} active={active} size={[t, h, d]} position={[x - w / 2 - t / 2, y, z]} />
      <Printed layers={layers} active={active} size={[t, h, d]} position={[x + w / 2 + t / 2, y, z]} />
    </group>
  );
}

/** 목표 위치로 부드럽게 내려앉는 부품 */
function Drop({ show, lift, children, position, rotation }: { show: boolean; lift: number; children: React.ReactNode; position: [number, number, number]; rotation?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const targetY = position[1] + (show ? lift : 45);
    g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 7, dt);
    const s = THREE.MathUtils.damp(g.scale.x, show ? 1 : 0.001, 9, dt);
    g.scale.setScalar(s);
    g.visible = s > 0.01;
  });
  return (
    <group ref={ref} position={[position[0], position[1] + 45, position[2]]} rotation={rotation} scale={0.001}>
      {children}
    </group>
  );
}

function Wire({ points, color, show }: { points: [number, number, number][]; color: string; show: boolean }) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2);
    return new THREE.TubeGeometry(curve, 96, 0.85, 12, false);
  }, [points]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const total = geo.index ? geo.index.count : 0;
    const cur = (m.userData.draw as number) ?? 0;
    const next = THREE.MathUtils.damp(cur, show ? total : 0, 3.5, dt);
    m.userData.draw = next;
    geo.setDrawRange(0, Math.floor(next / 3) * 3);
    m.visible = next > 3;
  });
  return (
    <mesh ref={ref} geometry={geo} castShadow>
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
  );
}

function Tag({ n, at, active, done }: { n: number; at: [number, number, number]; active: boolean; done: boolean }) {
  return (
    <Html position={at} center zIndexRange={[10, 0]}>
      <span
        className={`grid size-6 place-items-center rounded-full border-2 text-caption font-bold tabular-nums shadow-sm transition ${
          active ? "border-primary bg-primary text-white" : done ? "border-ok bg-ok text-ink" : "border-line-strong bg-surface text-ink-2"
        }`}
      >
        {done ? "✓" : n}
      </span>
    </Html>
  );
}

/* 배치(mm). 건전지는 + 단자가 오른쪽(+x)을 보게 90° 돌려 눕힙니다. */
const BAT = { x: -36, z: 0 }; // 47.87 × 26.02 (돌린 뒤)
const SW = { x: 4, z: 20 };
const RES = { x: 24, z: 20 };
const LED = { x: 46, z: 0 };
const BOSS_H = 10;
const T = TRAY.h;

const WIRE_PLUS: [number, number, number][] = [[-12.1, T + 8.5, 6.4], [-7, T + 7, 9], [-4, T + 2.5, 15], [-0.3, T + 2, 20]];
const WIRE_SW_RES: [number, number, number][] = [[8.3, T + 2, 20], [12, T + 1.6, 20], [15.1, T + 1.4, 20]];
const WIRE_RES_LED: [number, number, number][] = [[32.9, T + 1.4, 20], [38, T + 1.4, 20], [44.73, T + 1.6, 9], [44.73, T + 2, 4.3]];
const WIRE_MINUS: [number, number, number][] = [[47.27, T + 2, -4.3], [47.27, T + 1.4, -16], [40, T + 1.2, -24], [0, T + 1.2, -24], [-8, T + 4, -14], [-12.1, T + 8.5, -6.4]];

export type Faults = { reversed: boolean; noResistor: boolean; short: boolean; burned: boolean; brightness: number; hotResistor: boolean; hotBattery: boolean };
const NO_FAULTS: Faults = { reversed: false, noResistor: false, short: false, burned: false, brightness: 1, hotResistor: false, hotBattery: false };

/** 3D 위에 붙는 경고 꼬리표 */
function Warn({ at, text, tone }: { at: [number, number, number]; text: string; tone: "warn" | "danger" }) {
  return (
    <Html position={at} center zIndexRange={[20, 10]}>
      <span
        className={`v-nudge inline-block whitespace-nowrap rounded-sm border-2 bg-surface px-2 py-0.5 text-caption font-bold shadow-sm ${
          tone === "danger" ? "border-danger text-danger-ink" : "border-warn text-warn-ink"
        }`}
      >
        {text}
      </span>
    </Html>
  );
}

/** 뜨거워진 곳: 주황빛이 깜빡임 */
function Heat({ position, size }: { position: [number, number, number]; size: number }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.intensity = 900 + Math.sin(clock.elapsedTime * 7) * 400;
  });
  return <pointLight ref={ref} position={position} color="#ff6a00" distance={size} decay={2} />;
}

const WIRE_JUMPER: [number, number, number][] = [[15.1, T + 1.4, 20], [24, T + 2.2, 20], [32.9, T + 1.4, 20]];
const WIRE_SHORT: [number, number, number][] = [[-12.1, T + 8.5, 6.4], [-6, T + 14, 0], [-12.1, T + 8.5, -6.4]];

function Scene({ step, exploded, trayRef, faults = NO_FAULTS }: { step: number; exploded: boolean; trayRef: React.RefObject<THREE.Group | null>; faults?: Faults }) {
  const layers = useLayerTexture();
  const lift = exploded ? 22 : 0;
  const done = step >= 6;
  const f = done ? faults : NO_FAULTS;
  const flowing = done && f.brightness > 0.02 && !f.burned;
  const bad = f.short || f.burned || f.hotResistor;
  // KEC: 직류 + 적색, − 흑색. 잘못되면 형광핑크.
  const wireColor = (polarity: "+" | "−") => (done && bad ? "#ff33cc" : polarity === "+" ? "#ef4444" : "#1e293b");
  return (
    <>
      <group ref={trayRef}>
        <Printed layers={layers} size={[TRAY.w, TRAY.h, TRAY.d]} position={[TRAY.x, TRAY.h / 2, 0]} />
        <Pocket layers={layers} active={step === 1} x={BAT.x} z={BAT.z} w={48.8} d={27} h={7} />
        <Pocket layers={layers} active={step === 2} x={SW.x} z={SW.z} w={9.4} d={10.3} h={2.4} />
        {/* 저항 받침 두 개 */}
        {[-3, 3].map((dx) => (
          <Printed key={dx} layers={layers} active={step === 3} size={[1.6, 1.2, 4]} position={[RES.x + dx, T + 0.6, RES.z]} />
        ))}
        {/* LED 꽂는 기둥 */}
        <mesh position={[LED.x, T + BOSS_H / 2, LED.z]} castShadow receiveShadow userData={{ printed: true }}>
          <cylinderGeometry args={[5.2, 5.6, BOSS_H, 48]} />
          <meshStandardMaterial color={step === 4 ? PLA_ACTIVE : PLA} roughness={0.78} />
        </mesh>
        {/* 전선 홈 자리 표시 */}
        <mesh position={[TRAY.x - 30, T + 0.02, -TRAY.d / 2 + 6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[28, 5]} />
          <meshBasicMaterial color="#cfccc5" />
        </mesh>
      </group>

      <Drop show={step >= 1} lift={lift} position={[BAT.x, T, BAT.z]} rotation={[0, Math.PI / 2, 0]}>
        <PartModel url={asset("/models/battery_9v.glb")} />
      </Drop>
      <Drop show={step >= 2} lift={lift} position={[SW.x, T, SW.z]}>
        <PartModel url={asset("/models/slideSwitch.glb")} />
      </Drop>
      <Drop show={step >= 3 && !f.noResistor} lift={lift} position={[RES.x, T + 0.1, RES.z]}>
        <Resistor3D />
      </Drop>
      <Drop show={step >= 4} lift={lift} position={[LED.x, T + BOSS_H - 9, LED.z]} rotation={[0, f.reversed ? Math.PI : 0, 0]}>
        <Led3D lit={flowing} level={f.brightness} burned={f.burned} legs={[9, 8]} />
      </Drop>

      {/* 검사에서 걸린 실수 */}
      {!exploded && f.noResistor && <Wire points={WIRE_JUMPER} color="#8a93a3" show />}
      {!exploded && f.short && <Wire points={WIRE_SHORT} color="#ff33cc" show />}
      {f.hotBattery && <Heat position={[BAT.x + 10, T + 22, BAT.z]} size={90} />}
      {f.hotResistor && <Heat position={[RES.x, T + 8, RES.z]} size={40} />}
      {done && f.short && <Warn at={[BAT.x, T + 30 + lift, BAT.z]} text="합선. 건전지가 뜨겁습니다" tone="danger" />}
      {done && f.burned && <Warn at={[LED.x, T + 26 + lift, LED.z]} text="LED가 탔습니다" tone="danger" />}
      {done && !f.burned && f.reversed && <Warn at={[LED.x, T + 26 + lift, LED.z]} text="거꾸로입니다" tone="warn" />}
      {done && f.noResistor && !f.burned && <Warn at={[RES.x, T + 12 + lift, RES.z]} text="저항이 없습니다" tone="warn" />}
      {done && f.hotResistor && <Warn at={[RES.x, T + 12 + lift, RES.z]} text="저항이 뜨겁습니다" tone="danger" />}

      {!exploded && (
        <>
          <Wire points={WIRE_PLUS} color={wireColor("+")} show={step >= 5} />
          <Wire points={WIRE_SW_RES} color={wireColor("+")} show={step >= 5} />
          <Wire points={WIRE_RES_LED} color={wireColor("+")} show={step >= 5} />
          <Wire points={WIRE_MINUS} color={wireColor("−")} show={step >= 5} />
        </>
      )}

      <Tag n={1} at={[BAT.x, T + 24 + lift, BAT.z + 16]} active={step === 1} done={step > 1} />
      <Tag n={2} at={[SW.x, T + 12 + lift, SW.z + 6]} active={step === 2} done={step > 2} />
      <Tag n={3} at={[RES.x, T + 10 + lift, RES.z + 5]} active={step === 3} done={step > 3} />
      <Tag n={4} at={[LED.x + 8, T + 18 + lift, LED.z + 6]} active={step === 4} done={step > 4} />
    </>
  );
}

export default function PrintAssembly3D({ step, exploded, faults }: { step: number; exploded: boolean; faults?: Faults }) {
  const trayRef = useRef<THREE.Group>(null);
  const downloadStl = () => {
    if (!trayRef.current) return;
    const data = new STLExporter().parse(trayRef.current, { binary: true }) as DataView;
    const url = URL.createObjectURL(new Blob([data.buffer as ArrayBuffer], { type: "model/stl" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "voltaic-손전등-받침판.stl";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="relative h-full w-full">
      <Canvas shadows camera={{ position: [66, 112, 150], fov: 32, near: 1, far: 2000 }} dpr={[1, 2]}>
        <color attach="background" args={["#f4f4f2"]} />
        <StudioEnvironment />
        <ambientLight intensity={0.25} />
        <directionalLight
          position={[60, 140, 80]}
          intensity={1.8}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-90}
          shadow-camera-right={90}
          shadow-camera-top={90}
          shadow-camera-bottom={-90}
          shadow-bias={-0.0004}
        />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[600, 600]} />
          <shadowMaterial opacity={0.12} />
        </mesh>
        <gridHelper args={[400, 40, "#c2d2e7", "#d9e3f0"]} position={[0, -0.01, 0]} />
        <Suspense fallback={null}>
          <Scene step={step} exploded={exploded} trayRef={trayRef} faults={faults} />
        </Suspense>
        <OrbitControls makeDefault target={[-6, 4, 2]} enablePan={false} minDistance={70} maxDistance={320} maxPolarAngle={Math.PI / 2.15} />
      </Canvas>
      <button
        type="button"
        onClick={downloadStl}
        className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-surface/95 px-3 text-caption font-semibold text-ink-2 shadow-sm hover:border-primary-hover hover:text-primary"
      >
        출력용 STL 받기
      </button>
    </div>
  );
}

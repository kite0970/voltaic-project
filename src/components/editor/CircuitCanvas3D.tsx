"use client";

import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { SafeHtml } from "./SafeHtml";
import { CATALOG } from "@/lib/circuit/catalog";
import {
  MODELS_3D,
  componentWorldPosition3d,
  getModel3dSpec,
  rotateVec3Y,
  size3dOf,
  terminalWorldPosition3d,
} from "@/lib/circuit/models3d";
import { encodeResistorBands, paintResistorTextureCanvas } from "@/lib/circuit/resistorColorCode";
import { evaluateSmartDoorLockReadiness, paintLcd1602Canvas } from "@/lib/smartDoorLock";
import { SmartDoorLockStageProp } from "./SmartDoorLockStageProp";
import type { SimulationResult } from "@/lib/circuit/simulate";
import type { AnyComponent, LedColor, ResistorBandCount, ResistorTolerance, TerminalRef, Vec3 } from "@/lib/circuit/types";
import { postToHost } from "@/lib/embed/bridge";
import { BOARD, findFreeSpot, sizeOf } from "@/lib/editor/geometry";
import type { RoutedWire, WireTone } from "@/lib/editor/wiring";
import { type ProbeMode, useEditor } from "@/store/editor";

const MM_PER_GRID = 10;
const BOARD_W = BOARD.cols * MM_PER_GRID; // 480mm
const BOARD_D = BOARD.rows * MM_PER_GRID; // 270mm
const DRACO_PATH = "/draco/";

const WIRE_COLORS: Record<WireTone, string> = {
  positive: "#ef4444",
  negative: "#334155",
  signal: "#f97316",
  neutral: "#f59e0b",
};

const LED_HEX: Record<LedColor, string> = {
  red: "#ef4444",
  yellow: "#facc15",
  green: "#22c55e",
  blue: "#3b82f6",
  white: "#f8fafc",
};

const resistorTextureCache = new Map<string, THREE.CanvasTexture>();
const lcdTextureCache = new Map<string, THREE.CanvasTexture>();

/** 16×2 I2C LCD 3D 모델(lcd1602_i2c.glb)의 LCD_Screen 슬롯용 실시간 CanvasTexture를 생성/캐시한다 */
export function getLcd1602Texture(options: {
  line1: string;
  line2: string;
  powered: boolean;
  backlight: boolean;
}): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = `${options.line1}|${options.line2}|${options.powered ? 1 : 0}|${options.backlight ? 1 : 0}`;
  const cached = lcdTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  paintLcd1602Canvas(ctx, canvas.width, canvas.height, options);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  lcdTextureCache.set(key, texture);
  return texture;
}

/**
 * 단일 저항 3D 모델(resistor.glb)에 매핑할 동적 UV 텍스처(CanvasTexture)를 생성/캐시한다.
 * 모델 지오메트리는 1개만 유지하고, 저항값·색띠 수(4/5)·허용오차·정격전력에 따라 텍스처만 교체한다.
 */
export function getResistorBandTexture(options: {
  resistance: number;
  bands?: ResistorBandCount;
  tolerance?: ResistorTolerance;
  ratedW?: number;
}): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = `${options.resistance}|${options.bands ?? 4}|${options.tolerance ?? (options.bands === 5 ? 1 : 5)}|${options.ratedW ?? 0.25}`;
  const cached = resistorTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  paintResistorTextureCanvas(ctx, canvas.width, canvas.height, options);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  resistorTextureCache.set(key, texture);
  return texture;
}

export interface CircuitCanvas3DProps {
  routed: RoutedWire[];
  tones: Map<string, WireTone>;
  result: SimulationResult;
  coachTerminals?: string[];
  probe?: { red?: string; black?: string; mode: ProbeMode } | null;
  onProbe?: (terminalKey: string) => void;
  readonly?: boolean;
}

export function CircuitCanvas3D({
  routed,
  tones,
  result,
  coachTerminals = [],
  probe = null,
  onProbe,
  readonly = false,
}: CircuitCanvas3DProps) {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const pending = useEditor((s) => s.pending);
  const [cursor3d, setCursor3d] = useState<Vec3 | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showDoorStand, setShowDoorStand] = useState(true);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const selectedComp =
    selection?.kind === "component" ? doc.components.find((c) => c.id === selection.id) : undefined;

  const hasAttributedPart = doc.components.some((c) => c.type === "dcMotor" || c.type === "servo");
  const hasArduinoPart = doc.components.some((c) => c.type === "arduinoUno");
  const doorLockReadiness = useMemo(() => evaluateSmartDoorLockReadiness(doc, result), [doc, result]);
  const doorStandActive = doorLockReadiness.isDoorLockExperiment && showDoorStand;

  const handleTriggerDoorLock = useCallback(
    (next: "locked" | "unlocked" | "denied", source: "rfid" | "keypad") => {
      const { setProps, doc: currentDoc } = useEditor.getState();
      const line1 =
        next === "locked"
          ? "Scan Card..."
          : next === "unlocked"
            ? source === "rfid"
              ? "RFID Accepted"
              : "Correct"
            : source === "rfid"
              ? "Access Denied"
              : "Wrong Password";
      const line2 =
        next === "locked"
          ? "SMART DOOR LOCK"
          : next === "unlocked"
            ? "Door Open"
            : source === "rfid"
              ? "Invalid UID"
              : "Access Denied";

      for (const c of currentDoc.components) {
        if (c.type === "arduinoUno") {
          setProps(c.id, { lockState: next, authSource: next === "locked" ? "idle" : source });
        } else if (c.type === "servo") {
          setProps(c.id, { angle: next === "unlocked" ? 90 : 0 });
        } else if (c.type === "lcd1602") {
          setProps(c.id, { line1, line2 });
        } else if (c.type === "mfrc522") {
          setProps(c.id, {
            cardPresent: source === "rfid" && next !== "locked",
            validCard: next !== "denied",
          });
        } else if (c.type === "keypad4x4" && source === "keypad") {
          setProps(c.id, { entered: "", lastKey: next === "locked" ? "*" : "#" });
        }
      }
    },
    [],
  );

  const handleBoardMove = useCallback(
    (pt: THREE.Vector3) => {
      setCursor3d([pt.x, Math.max(4, pt.y + 4), pt.z]);
      if (!draggingId || readonly) return;
      const comp = useEditor.getState().doc.components.find((c) => c.id === draggingId);
      if (!comp) return;
      const { w, h } = sizeOf(comp);
      const gx = Math.round(pt.x / MM_PER_GRID + BOARD.cols / 2 - w / 2);
      const gy = Math.round(pt.z / MM_PER_GRID + BOARD.rows / 2 - h / 2);
      useEditor.getState().moveComponent(draggingId, gx, gy);
    },
    [draggingId, readonly],
  );

  const stopDragging = useCallback(() => {
    if (draggingId) setDraggingId(null);
  }, [draggingId]);

  useEffect(() => {
    const onUp = () => setDraggingId(null);
    window.addEventListener("pointerup", onUp);
    return () => window.removeEventListener("pointerup", onUp);
  }, []);

  return (
    <div className="relative h-full w-full select-none bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950">
      {/* 상단 3D 조작 안내 및 빠른 액션 바 */}
      <div className="pointer-events-none absolute left-4 right-4 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-200 shadow-xl backdrop-blur">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-bold text-white">3D 회로 조립대</span>
          <span className="text-slate-400">·</span>
          <span className="text-[11px] text-slate-300">
            {pending
              ? `⚡ [${pending.component}:${pending.terminal}]에서 이을 다음 단자 구슬을 클릭하세요 (ESC 취소)`
              : "단자 구슬 클릭: 전선 연결 · 부품 드래그: 위치 이동 · 스위치 더블클릭: ON/OFF 조작"}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {selectedComp && !readonly && (
            <div className="flex items-center gap-1 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-1 shadow-xl backdrop-blur">
              <span className="px-2.5 text-xs font-extrabold text-amber-300">
                {selectedComp.id} ({CATALOG[selectedComp.type].label})
              </span>
              <button
                onClick={() => useEditor.getState().rotateComponent(selectedComp.id)}
                className="rounded-xl bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
                title="90° 회전 (단축키 R)"
              >
                ↻ 회전 (R)
              </button>
              <button
                onClick={() => useEditor.getState().removeSelection()}
                className="rounded-xl bg-red-950/80 px-2.5 py-1.5 text-xs font-bold text-red-300 transition hover:bg-red-900"
                title="선택 삭제 (Delete)"
              >
                삭제
              </button>
            </div>
          )}
          {doorLockReadiness.isDoorLockExperiment && (
            <>
              <span
                title={doorLockReadiness.summary}
                className={`rounded-2xl border px-3 py-2 text-xs font-extrabold shadow-xl backdrop-blur ${
                  doorLockReadiness.ready
                    ? "border-emerald-500/60 bg-emerald-950/85 text-emerald-200"
                    : "border-amber-500/50 bg-amber-950/75 text-amber-200"
                }`}
              >
                {doorLockReadiness.ready
                  ? doorLockReadiness.doorMode === "unlocked"
                    ? "🔓 도어락 열림"
                    : doorLockReadiness.doorMode === "denied"
                      ? "🚨 접근 거부"
                      : "🔒 도어락 연동 완료"
                  : `⏳ 도어락 배선 ${doorLockReadiness.progressPct}%`}
              </span>
              <button
                onClick={() => setShowDoorStand((v) => !v)}
                className={`rounded-2xl border px-3 py-2 text-xs font-bold shadow-xl backdrop-blur transition ${
                  showDoorStand
                    ? "border-emerald-500/50 bg-slate-900/90 text-emerald-200 hover:bg-slate-800"
                    : "border-slate-700/80 bg-slate-900/90 text-slate-400 hover:bg-slate-800"
                }`}
                title="작업 보드 왼쪽 시연용 삼성 도어락 스탠드 표시 전환"
              >
                {showDoorStand ? "🚪 왼쪽 도어락 표시" : "🚪 도어락 숨김"}
              </button>
            </>
          )}
          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`rounded-2xl border px-3 py-2 text-xs font-bold shadow-xl backdrop-blur transition ${
              showLabels
                ? "border-sky-500/50 bg-sky-950/80 text-sky-200"
                : "border-slate-700/80 bg-slate-900/90 text-slate-400"
            }`}
          >
            {showLabels ? "🏷 단자·이름 표시 중" : "🏷 단자·이름 숨김"}
          </button>
        </div>
      </div>

      <Canvas
        shadows
        gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }}
        camera={{ position: [0, 260, 290], fov: 42, near: 1, far: 3000 }}
        onPointerMissed={() => {
          if (pending) useEditor.getState().cancelPending();
          else useEditor.getState().select(null);
        }}
      >
        <color attach="background" args={["#0f172a"]} />
        <ambientLight intensity={0.85} />
        <directionalLight
          position={[140, 320, 180]}
          intensity={1.35}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <directionalLight position={[-180, 200, -140]} intensity={0.55} />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enabled={!draggingId}
          minDistance={60}
          maxDistance={1100}
          maxPolarAngle={Math.PI / 2 - 0.04}
          target={[0, 10, 0]}
        />

        <DoorLockCameraFraming active={doorStandActive} controlsRef={controlsRef} />

        {/* 3D 작업 보드 (480mm × 270mm) */}
        <WorkboardPlane
          onMove={handleBoardMove}
          onUp={stopDragging}
          onDoubleClickBoard={(pt) => {
            if (readonly) return;
            // 선택된 부품이 있으면 더블클릭한 위치로 즉시 이동
            const sel = useEditor.getState().selection;
            if (sel?.kind === "component") {
              const comp = useEditor.getState().doc.components.find((c) => c.id === sel.id);
              if (comp) {
                const { w, h } = sizeOf(comp);
                const gx = Math.round(pt.x / MM_PER_GRID + BOARD.cols / 2 - w / 2);
                const gy = Math.round(pt.z / MM_PER_GRID + BOARD.rows / 2 - h / 2);
                const spot = findFreeSpot(useEditor.getState().doc.components, comp.type, comp.rot, gx, gy);
                if (spot) {
                  useEditor.getState().checkpoint();
                  useEditor.getState().moveComponent(comp.id, spot[0], spot[1]);
                }
              }
            }
          }}
        />

        {/* 부품 3D 모델 및 단자 핀 렌더링 */}
        <Suspense fallback={null}>
          {doc.components.map((component) => (
            <Component3DNode
              key={component.id}
              component={component}
              result={result}
              selected={selection?.kind === "component" && selection.id === component.id}
              pending={pending}
              coachTerminals={coachTerminals}
              probe={probe}
              onProbe={onProbe}
              showLabels={showLabels}
              readonly={readonly}
              onStartDrag={(id) => {
                if (readonly) return;
                useEditor.getState().checkpoint();
                setDraggingId(id);
              }}
            />
          ))}
        </Suspense>

        {/* 스마트 도어락 실험 전용 왼쪽 시연 스탠드 (정식 카탈로그 미등록 · 물리 전선 미연결) */}
        {doorStandActive && (
          <Suspense fallback={null}>
            <SmartDoorLockStageProp
              readiness={doorLockReadiness}
              showLabels={showLabels}
              onTriggerState={readonly ? undefined : handleTriggerDoorLock}
            />
          </Suspense>
        )}

        {/* 연결된 3D 전선 및 전류 흐름 애니메이션 */}
        {routed.map((rw) => (
          <Wire3DTube
            key={rw.wire.id}
            routedWire={rw}
            components={doc.components}
            tone={tones.get(rw.net) ?? "neutral"}
            selected={selection?.kind === "wire" && selection.id === rw.wire.id}
            active={result.status === "ok" && result.summary.current > 1e-4}
            readonly={readonly}
          />
        ))}

        {/* 배선 대기 중(pending)일 때 마우스 커서를 따라가는 3D 미리보기 선 */}
        {pending && cursor3d && (
          <PendingWire3D pending={pending} components={doc.components} cursor3d={cursor3d} />
        )}
      </Canvas>

      {/* 하단 CC-BY-4.0 라이선스 표기 (모터/서보 포함 시 또는 상시 작게 표시) */}
      <div className="pointer-events-none absolute bottom-2.5 right-4 z-10 flex items-center gap-2 text-[10px] text-slate-400">
        {hasAttributedPart && (
          <span className="pointer-events-auto rounded-lg bg-slate-900/80 px-2.5 py-1 backdrop-blur">
            3D Motor/Servo based on{" "}
            <a
              href="https://sketchfab.com/3d-models/electronics-components-2d438fc3577a46f3ab7ad0bf88ab9f32"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-200"
            >
              &quot;Electronics Components&quot;
            </a>{" "}
            by Aficionado (CC-BY-4.0)
          </span>
        )}
        {hasArduinoPart && (
          <span className="pointer-events-auto rounded-lg bg-slate-900/80 px-2.5 py-1 backdrop-blur">
            3D Arduino Uno by{" "}
            <a
              href="https://sketchfab.com/3d-models/arduino-uno-775a2bf901a74fd190f175f5f0dcf2d0"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-200"
            >
              kakaeka
            </a>{" "}
            (CC-BY-4.0)
          </span>
        )}
      </div>
    </div>
  );
}

function DoorLockCameraFraming({
  active,
  controlsRef,
}: {
  active: boolean;
  controlsRef: RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const prevActiveRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (prevActiveRef.current === active) return;
    prevActiveRef.current = active;

    if (active) {
      camera.position.set(-70, 285, 450);
      if (controlsRef.current) {
        controlsRef.current.target.set(-75, 45, 0);
        controlsRef.current.update();
      }
    } else {
      camera.position.set(0, 260, 290);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 10, 0);
        controlsRef.current.update();
      }
    }
  }, [active, camera, controlsRef]);

  return null;
}

function WorkboardPlane({
  onMove,
  onUp,
  onDoubleClickBoard,
}: {
  onMove: (pt: THREE.Vector3) => void;
  onUp: () => void;
  onDoubleClickBoard: (pt: THREE.Vector3) => void;
}) {
  return (
    <group>
      {/* 메인 절연 작업 보드 베이스 */}
      <mesh
        position={[0, -2.5, 0]}
        receiveShadow
        onPointerMove={(e) => onMove(e.point)}
        onPointerUp={() => onUp()}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDoubleClickBoard(e.point);
        }}
      >
        <boxGeometry args={[BOARD_W + 20, 5, BOARD_D + 20]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} metalness={0.1} />
      </mesh>

      {/* 보드 테두리 베젤 */}
      <mesh position={[0, -2.6, 0]}>
        <boxGeometry args={[BOARD_W + 28, 4.5, BOARD_D + 28]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.3} />
      </mesh>

      {/* 10mm 단위 격자 가이드 */}
      <gridHelper
        args={[Math.max(BOARD_W, BOARD_D), Math.max(BOARD.cols, BOARD.rows), "#334155", "#1e293b"]}
        position={[0, 0.05, 0]}
        scale={[1, 1, BOARD_D / Math.max(BOARD_W, BOARD_D)]}
      />
    </group>
  );
}

function Component3DNode({
  component,
  result,
  selected,
  pending,
  coachTerminals,
  probe,
  onProbe,
  showLabels,
  readonly,
  onStartDrag,
}: {
  component: AnyComponent;
  result: SimulationResult;
  selected: boolean;
  pending: TerminalRef | null;
  coachTerminals: string[];
  probe: { red?: string; black?: string; mode: ProbeMode } | null;
  onProbe?: (terminalKey: string) => void;
  showLabels: boolean;
  readonly: boolean;
  onStartDrag: (id: string) => void;
}) {
  const spec = getModel3dSpec(component);
  const gltf = useGLTF(spec.url, DRACO_PATH);
  const compResult = result.components[component.id];
  const worldPos = componentWorldPosition3d(component, MM_PER_GRID);
  const [w, h, d] = size3dOf(component);
  const rotY = -component.rot * (Math.PI / 2);

  // 각 부품 인스턴스마다 독립적인 메쉬·재질 복제본 생성
  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });
    return clone;
  }, [gltf.scene]);

  // 시뮬레이션 결과 및 부품 속성(LED 색상, 저항값, 전구 밝기, 퓨즈 용단 등)을 3D 재질에 실시간 반영
  useEffect(() => {
    const brightness = compResult?.brightness ?? 0;
    const current = Math.abs(compResult?.current ?? 0);

    clonedScene.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;

        if (component.type === "led" && m.name === "LED_Lens_Red") {
          const hex = LED_HEX[component.properties.color];
          m.color.set(hex);
          m.emissive.set(hex);
          m.emissiveIntensity = brightness > 0.01 ? 0.4 + brightness * 2.2 : 0.05;
        } else if (component.type === "pilotLamp" && m.name === "Lens_Green") {
          const hex = LED_HEX[component.properties.color];
          m.color.set(hex);
          m.emissive.set(hex);
          m.emissiveIntensity = brightness > 0.01 ? 0.5 + brightness * 2.0 : 0.05;
        } else if (component.type === "lamp" && m.name === "Filament_Glow") {
          m.emissive.set("#fbbf24");
          m.emissiveIntensity = brightness > 0.01 ? 0.5 + brightness * 3.0 : 0.05;
        } else if (component.type === "alarm" && m.name === "Lens_Red") {
          m.emissive.set("#ef4444");
          m.emissiveIntensity = current > 0.01 ? 2.2 : 0.08;
        } else if (component.type === "resistor") {
          if (m.name !== "Metal_Silver") {
            const tex = getResistorBandTexture(component.properties);
            if (tex) {
              m.color.set("#ffffff");
              m.map = tex;
              m.roughness = (component.properties.ratedW ?? 0.25) >= 1 ? 0.75 : 0.35;
              m.metalness = 0.04;
              m.needsUpdate = true;
            } else {
              const encoded = encodeResistorBands(
                component.properties.resistance,
                component.properties.bands ?? 4,
                component.properties.tolerance,
              );
              if (m.name === "Band_Brown") m.color.set(encoded.hexes[0]);
              if (m.name === "Band_Red") m.color.set(encoded.hexes[1]);
              if (m.name === "Band_Gold") m.color.set(encoded.hexes[encoded.hexes.length - 1]);
            }
          }
        } else if (component.type === "fuse" && m.name === "Metal_Copper") {
          m.color.set(component.properties.blown ? "#1e293b" : "#d97706");
        } else if (component.type === "mfrc522" && m.name === "LED_Power") {
          const powered = !!compResult?.powered;
          m.emissive.set(powered ? "#ef4444" : "#1e293b");
          m.emissiveIntensity = powered ? 2.2 : 0.05;
        } else if (component.type === "lcd1602" && m.name === "LCD_Screen") {
          const powered = !!compResult?.powered;
          const tex = getLcd1602Texture({
            line1: component.properties.line1,
            line2: component.properties.line2,
            powered,
            backlight: component.properties.backlight,
          });
          if (tex) {
            m.color.set("#ffffff");
            m.map = tex;
            m.emissive.set(powered && component.properties.backlight ? "#65a30d" : "#000000");
            m.emissiveIntensity = powered && component.properties.backlight ? 0.35 : 0;
            m.needsUpdate = true;
          }
        }
      }
    });
  }, [clonedScene, component, compResult]);

  // DC 모터 회전 및 서보 각도 애니메이션
  const animGroupRef = useRef<THREE.Group>(null);
  const servoArmRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (component.type === "dcMotor" && animGroupRef.current) {
      const v = compResult?.voltage ?? 0;
      if (Math.abs(v) > 0.2) {
        animGroupRef.current.rotation.z += delta * v * 4.0;
      }
    }
    if (component.type === "servo" && servoArmRef.current) {
      const targetRad = ((component.properties.angle - 90) * Math.PI) / 180;
      servoArmRef.current.rotation.y += (targetRad - servoArmRef.current.rotation.y) * Math.min(1, delta * 10);
    }
  });

  // 더블클릭 시 스위치/버튼/도어락 상태 즉시 토글
  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const { setProps, doc: currentDoc } = useEditor.getState();
    switch (component.type) {
      case "pushButton":
      case "emergencyStop":
        setProps(component.id, { pressed: !component.properties.pressed });
        break;
      case "slideSwitch":
      case "toggleSwitch":
        setProps(component.id, { on: !component.properties.on });
        break;
      case "selectorSwitch":
        setProps(component.id, { position: component.properties.position === 1 ? 2 : 1 });
        break;
      case "limitSwitch":
        setProps(component.id, { actuated: !component.properties.actuated });
        break;
      case "breaker":
        if (component.properties.tripped) {
          setProps(component.id, { tripped: false, on: true });
        } else {
          setProps(component.id, { on: !component.properties.on });
        }
        break;
      case "arduinoUno": {
        const next = component.properties.lockState === "unlocked" ? "locked" : "unlocked";
        setProps(component.id, { lockState: next, authSource: next === "unlocked" ? "rfid" : "idle" });
        for (const c of currentDoc.components) {
          if (c.type === "servo") setProps(c.id, { angle: next === "unlocked" ? 90 : 0 });
          if (c.type === "lcd1602") {
            setProps(c.id, {
              line1: next === "unlocked" ? "RFID Accepted" : "Scan Card...",
              line2: next === "unlocked" ? "Door Open" : "SMART DOOR LOCK",
            });
          }
        }
        break;
      }
      default:
        if (!readonly) useEditor.getState().rotateComponent(component.id);
        break;
    }
  };

  const isGlowing = (compResult?.brightness ?? 0) > 0.05;
  const glowColor =
    component.type === "led" || component.type === "pilotLamp"
      ? LED_HEX[component.properties.color]
      : "#fbbf24";

  return (
    <group position={worldPos}>
      {/* 선택 하이라이트 링 */}
      {selected && (
        <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w + 8, d + 8]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.28} />
        </mesh>
      )}

      {/* 발광 부품(LED, 전구, 표시등) 점광원 효과 */}
      {isGlowing && (
        <pointLight
          position={[0, h + 6, 0]}
          color={glowColor}
          intensity={(compResult?.brightness ?? 0) * 18}
          distance={90}
        />
      )}

      {/* 3D 모델 본체 */}
      <group
        ref={animGroupRef}
        rotation={[0, rotY, 0]}
        onPointerDown={(e) => {
          e.stopPropagation();
          useEditor.getState().select({ kind: "component", id: component.id });
          postToHost({ type: "voltaic:selection-change", selection: { kind: "component", id: component.id }, component });
          if (e.button === 0 && !readonly) {
            onStartDrag(component.id);
          }
        }}
        onDoubleClick={handleDoubleClick}
      >
        <primitive object={clonedScene} />
        {/* SG90 서보 각도(0° 잠금 ↔ 90° 열림) 실시간 3D 래치 암 인디케이터 */}
        {component.type === "servo" && (
          <group ref={servoArmRef} position={[0, h + 1.2, 5.2]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[2.6, 2.6, 2.2, 16]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
            <mesh position={[8.5, 0, 0]}>
              <boxGeometry args={[17, 2.0, 4.2]} />
              <meshStandardMaterial
                color={component.properties.angle >= 60 ? "#22c55e" : "#f97316"}
                emissive={component.properties.angle >= 60 ? "#16a34a" : "#ea580c"}
                emissiveIntensity={0.35}
                roughness={0.3}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* 부품 이름 및 상태 배지 (소형 모델 넘침 방지: 리더선 + 클램프) */}
      {showLabels && (() => {
        const isNarrowPart = Math.min(w, d) < 28;
        const badgeY = isNarrowPart ? h + 14 : h + 8;
        const statusSuffix =
          component.type === "battery"
            ? ` (${component.properties.voltage}V)`
            : component.type === "resistor"
              ? ` (${component.properties.resistance}Ω)`
              : component.type === "slideSwitch" || component.type === "toggleSwitch"
                ? ` [${component.properties.on ? "ON" : "OFF"}]`
                : component.type === "pushButton" || component.type === "emergencyStop"
                  ? ` [${component.properties.pressed ? "누름" : "열림"}]`
                  : component.type === "servo"
                    ? ` [${component.properties.angle}°]`
                    : component.type === "arduinoUno"
                      ? ` [${component.properties.lockState === "unlocked" ? "열림" : component.properties.lockState === "denied" ? "거부" : "잠김"}]`
                      : "";
        const fullLabel = `${component.id}${statusSuffix}`;
        return (
          <group>
            {isNarrowPart && (
              <mesh position={[0, h + 7, 0]}>
                <cylinderGeometry args={[0.35, 0.35, 11, 6]} />
                <meshBasicMaterial color="#a7b8d0" transparent opacity={0.8} />
              </mesh>
            )}
            <SafeHtml position={[0, badgeY, 0]} center distanceFactor={280} zIndexRange={[10, 0]}>
              <div
                title={fullLabel}
                className={`pointer-events-none truncate rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold shadow backdrop-blur ${
                  selected
                    ? "max-w-[180px] border-[#4a67c7] bg-[#1e3a8a]/95 text-white ring-1 ring-white/40"
                    : "max-w-[120px] border-[#a7b8d0]/40 bg-[#0f1b2d]/90 text-slate-100"
                }`}
              >
                {fullLabel}
              </div>
            </SafeHtml>
          </group>
        );
      })()}

      {/* 각 단자(Terminal) 인터랙티브 3D 커넥터 핀 (밀집 핀 2단 스태거링 적용) */}
      {CATALOG[component.type].terminals.map((term, termIdx) => {
        const localPos = spec.terminals[term] ?? [0, 4, 0];
        const rotatedPos = rotateVec3Y(localPos, component.rot);
        const termKey = `${component.id}:${term}`;
        const isPending = pending?.component === component.id && pending?.terminal === term;
        const isRecommended = coachTerminals.includes(termKey);
        const isProbeRed = probe?.red === termKey;
        const isProbeBlack = probe?.black === termKey;
        const denseHeader = CATALOG[component.type].terminals.length >= 6;
        const labelOffsetY = denseHeader && termIdx % 2 === 1 ? 8.2 : 4.2;

        return (
          <TerminalPin3D
            key={term}
            componentId={component.id}
            terminal={term}
            position={rotatedPos}
            labelOffsetY={labelOffsetY}
            isPending={isPending}
            isRecommended={isRecommended}
            isProbeRed={isProbeRed}
            isProbeBlack={isProbeBlack}
            showLabel={showLabels}
            onClick={() => {
              postToHost({ type: "voltaic:terminal-click", component: component.id, terminal: term });
              if (probe && onProbe) {
                onProbe(termKey);
              } else if (!readonly) {
                useEditor.getState().clickTerminal({ component: component.id, terminal: term });
              }
            }}
          />
        );
      })}
    </group>
  );
}

function TerminalPin3D({
  componentId,
  terminal,
  position,
  labelOffsetY = 4.2,
  isPending,
  isRecommended,
  isProbeRed,
  isProbeBlack,
  showLabel,
  onClick,
}: {
  componentId: string;
  terminal: string;
  position: Vec3;
  labelOffsetY?: number;
  isPending: boolean;
  isRecommended: boolean;
  isProbeRed: boolean;
  isProbeBlack: boolean;
  showLabel: boolean;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const pinColor = isProbeRed
    ? "#ef4444"
    : isProbeBlack
      ? "#0f172a"
      : isPending
        ? "#38bdf8"
        : isRecommended
          ? "#facc15"
          : hovered
            ? "#4ade80"
            : "#cbd5e1";

  return (
    <group position={position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[hovered || isPending || isRecommended ? 2.6 : 1.9, 16, 16]} />
        <meshStandardMaterial
          color={pinColor}
          emissive={pinColor}
          emissiveIntensity={hovered || isPending || isRecommended ? 0.85 : 0.25}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>

      {(showLabel || hovered || isPending || isRecommended) && (
        <SafeHtml position={[0, labelOffsetY, 0]} center distanceFactor={240} zIndexRange={[20, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            className={`max-w-[64px] truncate rounded px-1.5 py-0.5 text-[10px] font-black shadow transition ${
              isPending
                ? "bg-[#4a67c7] text-white ring-2 ring-white"
                : isRecommended
                  ? "animate-bounce bg-[#f5b800] text-[#0f1b2d] ring-2 ring-[#ee7a12]"
                  : hovered
                    ? "bg-[#12a150] text-white"
                    : "bg-[#0f1b2d]/90 text-[#f5b800] hover:bg-[#1e3a8a]"
            }`}
            title={`${componentId}:${terminal} 단자 연결`}
          >
            {terminal}
          </button>
        </SafeHtml>
      )}
    </group>
  );
}

function Wire3DTube({
  routedWire,
  components,
  tone,
  selected,
  active,
  readonly,
}: {
  routedWire: RoutedWire;
  components: AnyComponent[];
  tone: WireTone;
  selected: boolean;
  active: boolean;
  readonly: boolean;
}) {
  const fromComp = components.find((c) => c.id === routedWire.wire.from.component);
  const toComp = components.find((c) => c.id === routedWire.wire.to.component);

  const curve = useMemo(() => {
    if (!fromComp || !toComp) return null;
    const start = new THREE.Vector3(...terminalWorldPosition3d(fromComp, routedWire.wire.from.terminal, MM_PER_GRID));
    const end = new THREE.Vector3(...terminalWorldPosition3d(toComp, routedWire.wire.to.terminal, MM_PER_GRID));

    const pts: THREE.Vector3[] = [start];
    const wireLiftY = Math.max(start.y, end.y, 6) + 6;

    if (routedWire.points.length > 2) {
      pts.push(new THREE.Vector3(start.x, wireLiftY, start.z));
      for (let i = 1; i < routedWire.points.length - 1; i++) {
        const [gx, gy] = routedWire.points[i];
        const wx = (gx - BOARD.cols / 2) * MM_PER_GRID;
        const wz = (gy - BOARD.rows / 2) * MM_PER_GRID;
        pts.push(new THREE.Vector3(wx, wireLiftY, wz));
      }
      pts.push(new THREE.Vector3(end.x, wireLiftY, end.z));
    } else {
      const mid = start.clone().lerp(end, 0.5);
      mid.y = wireLiftY + 6;
      pts.push(mid);
    }

    pts.push(end);
    return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.25);
  }, [fromComp, toComp, routedWire]);

  const pulseRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (active && curve && pulseRef.current) {
      const t = (clock.getElapsedTime() * 0.55) % 1;
      const pos = curve.getPointAt(t);
      pulseRef.current.position.copy(pos);
    }
  });

  if (!curve) return null;
  const color = selected ? "#38bdf8" : WIRE_COLORS[tone];

  return (
    <group>
      <mesh
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          if (readonly) return;
          useEditor.getState().select({ kind: "wire", id: routedWire.wire.id });
        }}
      >
        <tubeGeometry args={[curve, 40, selected ? 1.55 : 1.15, 10, false]} />
        <meshStandardMaterial
          color={color}
          roughness={0.35}
          metalness={0.15}
          emissive={selected ? "#38bdf8" : "#000000"}
          emissiveIntensity={selected ? 0.4 : 0}
        />
      </mesh>

      {/* 전류가 흐를 때 전선을 따라 이동하는 전류 입자 */}
      {active && (
        <mesh ref={pulseRef}>
          <sphereGeometry args={[1.9, 12, 12]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      )}
    </group>
  );
}

function PendingWire3D({
  pending,
  components,
  cursor3d,
}: {
  pending: TerminalRef;
  components: AnyComponent[];
  cursor3d: Vec3;
}) {
  const fromComp = components.find((c) => c.id === pending.component);
  const curve = useMemo(() => {
    if (!fromComp) return null;
    const start = new THREE.Vector3(...terminalWorldPosition3d(fromComp, pending.terminal, MM_PER_GRID));
    const end = new THREE.Vector3(...cursor3d);
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + 18;
    return new THREE.CatmullRomCurve3([start, mid, end]);
  }, [fromComp, pending.terminal, cursor3d]);

  if (!curve) return null;
  return (
    <mesh>
      <tubeGeometry args={[curve, 24, 0.9, 8, false]} />
      <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} />
    </mesh>
  );
}

// 주요 부품 GLB 프리로드 (Draco+WebP 로컬 디코더)
for (const spec of Object.values(MODELS_3D)) {
  useGLTF.preload(spec.url, DRACO_PATH);
}

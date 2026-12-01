"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SafeHtml } from "./SafeHtml";
import type { SmartLockReadiness } from "@/lib/smartDoorLock";

const STAND_URL = "/models/samsungDoorLockStand.glb";
const RFID_CARD_URL = "/models/rfidCard.glb";
const DRACO_PATH = "/draco/";

// GLB asset.extras.animationHooks 계약 값
const DOOR_PIVOT_NODE = "Door_Pivot";
const DEADBOLT_NODE = "Deadbolt_Latch";
const TOUCH_PANEL_MAT = "Lock_TouchPanel_Glass";
const DOOR_OPEN_RAD_Y = -0.84;
const DEADBOLT_RETRACT_X = -13.5;

// 작업 보드(480×270mm, 베젤 좌단 X=-254mm) 왼쪽 옆 독립 시연 배치 좌표 (물리 전선 없음)
export const DOOR_STAND_POSITION: [number, number, number] = [-375, 0, -10];
export const DOOR_STAND_ROTATION_Y = 0.32;

export interface SmartDoorLockStagePropProps {
  readiness: SmartLockReadiness;
  showLabels: boolean;
  /** 도어락 위 빠른 시험 버튼 또는 3D 도어 클릭 시 보드(U1/SV1/LCD1/RFID1/KP1) 상태를 동기화하는 콜백 */
  onTriggerState?: (next: "locked" | "unlocked" | "denied", source: "rfid" | "keypad") => void;
}

const TOUCH_EMISSIVE: Record<SmartLockReadiness["doorMode"], { hex: string; intensity: number; lightHex: string }> = {
  offline: { hex: "#000000", intensity: 0, lightHex: "#000000" },
  locked: { hex: "#93c5fd", intensity: 0.75, lightHex: "#60a5fa" },
  unlocked: { hex: "#34d399", intensity: 1.35, lightHex: "#34d399" },
  denied: { hex: "#ef4444", intensity: 1.6, lightHex: "#ef4444" },
};

/**
 * 스마트 도어락 회로 실험 전용 3D 시연 프롭 (정식 카탈로그 미등록).
 * 작업 보드 왼쪽 옆에 독립 배치되며 물리적 전선 없이 보드 회로 상태와 실시간 동기화된다.
 */
export function SmartDoorLockStageProp({ readiness, showLabels, onTriggerState }: SmartDoorLockStagePropProps) {
  const gltf = useGLTF(STAND_URL, DRACO_PATH);

  const doorPivotRef = useRef<THREE.Object3D | null>(null);
  const deadboltRef = useRef<THREE.Object3D | null>(null);
  const touchMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const boltXRef = useRef(0);
  const doorRotYRef = useRef(0);
  const deniedTimerRef = useRef(0);
  const prevModeRef = useRef<SmartLockReadiness["doorMode"]>(readiness.doorMode);

  // 인스턴스별 씬·재질 복제 및 가동 노드(Door_Pivot, Deadbolt_Latch, Lock_TouchPanel_Glass) 바인딩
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

  useEffect(() => {
    doorPivotRef.current = clonedScene.getObjectByName(DOOR_PIVOT_NODE) ?? null;
    deadboltRef.current = clonedScene.getObjectByName(DEADBOLT_NODE) ?? null;
    touchMatRef.current = null;

    clonedScene.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && m.name === TOUCH_PANEL_MAT) {
          touchMatRef.current = m;
        }
      }
    });

    if (doorPivotRef.current) doorPivotRef.current.rotation.y = doorRotYRef.current;
    if (deadboltRef.current) deadboltRef.current.position.x = boltXRef.current;
  }, [clonedScene]);

  // 도어 모드 전환 시 터치패드 LED 발광 반영 및 거부 진동 타이머 초기화
  useEffect(() => {
    if (readiness.doorMode === "denied" && prevModeRef.current !== "denied") {
      deniedTimerRef.current = 0.42;
    } else if (readiness.doorMode !== "denied") {
      deniedTimerRef.current = 0;
    }
    prevModeRef.current = readiness.doorMode;

    const mat = touchMatRef.current;
    if (mat) {
      const style = TOUCH_EMISSIVE[readiness.doorMode];
      mat.emissive.set(style.hex);
      mat.emissiveIntensity = style.intensity;
      mat.needsUpdate = true;
    }
  }, [readiness.doorMode]);

  // 2단계 개폐 애니메이션: 열림(데드볼트 후퇴 → 문 열림), 닫힘(문 닫힘 → 데드볼트 돌출), 거부(짧은 진동 + 적색 점멸)
  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const mode = readiness.doorMode;

    if (mode === "unlocked") {
      boltXRef.current += (DEADBOLT_RETRACT_X - boltXRef.current) * Math.min(1, delta * 14);
      if (boltXRef.current <= -9.0) {
        doorRotYRef.current += (DOOR_OPEN_RAD_Y - doorRotYRef.current) * Math.min(1, delta * 5);
      }
    } else {
      doorRotYRef.current += (0 - doorRotYRef.current) * Math.min(1, delta * 6.5);
      if (Math.abs(doorRotYRef.current) < 0.04) {
        boltXRef.current += (0 - boltXRef.current) * Math.min(1, delta * 14);
      }
    }

    let shakeOffset = 0;
    if (mode === "denied") {
      if (deniedTimerRef.current > 0) {
        const elapsed = 0.42 - deniedTimerRef.current;
        shakeOffset = Math.sin(elapsed * 52) * Math.exp(-elapsed * 7.5) * 0.026;
        deniedTimerRef.current = Math.max(0, deniedTimerRef.current - delta);
      }
      if (touchMatRef.current) {
        const pulse = 1.0 + 0.65 * Math.abs(Math.sin(clock.getElapsedTime() * 8));
        touchMatRef.current.emissiveIntensity = pulse;
      }
    }

    if (deadboltRef.current) {
      deadboltRef.current.position.x = boltXRef.current;
    }
    if (doorPivotRef.current) {
      doorPivotRef.current.rotation.y = doorRotYRef.current + shakeOffset;
    }
  });

  const showRfidCard = readiness.ready && readiness.authSource === "rfid" && readiness.doorMode !== "locked";
  const touchStyle = TOUCH_EMISSIVE[readiness.doorMode];
  const firstMissing = readiness.modules.find((m) => m.present && m.missingPins.length > 0);
  const statusBadge =
    readiness.doorMode === "unlocked"
      ? { text: "🔓 문 열림", cls: "border-emerald-400/70 bg-emerald-950/90 text-emerald-200" }
      : readiness.doorMode === "denied"
        ? { text: "🚨 접근 거부", cls: "border-red-400/70 bg-red-950/90 text-red-200" }
        : readiness.doorMode === "locked"
          ? { text: "🔒 잠금 대기", cls: "border-sky-400/70 bg-sky-950/90 text-sky-200" }
          : { text: `⏳ 배선 대기 ${readiness.progressPct}%`, cls: "border-amber-400/60 bg-slate-900/90 text-amber-200" };

  return (
    <group position={DOOR_STAND_POSITION} rotation={[0, DOOR_STAND_ROTATION_Y, 0]}>
      {/* 왼쪽 보조 시연 받침 패드 (작업 보드와 독립, Y=0 바닥면 정렬) */}
      <mesh position={[0, -2.5, 0]} receiveShadow>
        <boxGeometry args={[196, 5, 148]} />
        <meshStandardMaterial color="#1e293b" roughness={0.82} metalness={0.12} />
      </mesh>
      <mesh position={[0, -2.6, 0]}>
        <boxGeometry args={[202, 4.5, 154]} />
        <meshStandardMaterial color="#0f172a" roughness={0.65} metalness={0.28} />
      </mesh>

      {/* 삼성 푸시풀 도어락 + 경첩 문짝 가동 스탠드 본체 */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          if (!readiness.ready || !onTriggerState) return;
          const next = readiness.doorMode === "unlocked" ? "locked" : "unlocked";
          onTriggerState(next, "rfid");
        }}
        onPointerOver={() => {
          if (readiness.ready) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <primitive object={clonedScene} />
      </group>

      {/* 터치패드 상태 표시 보조 포인트 라이트 */}
      {readiness.ready && (
        <pointLight position={[14, 155, 58]} color={touchStyle.lightHex} intensity={readiness.doorMode === "locked" ? 8 : 16} distance={130} />
      )}

      {/* RFID 인증 연출용 비접촉 카드 슬라이드 인 소품 */}
      {showRfidCard && (
        <Suspense fallback={null}>
          <RfidCardTapProp granted={readiness.doorMode === "unlocked"} />
        </Suspense>
      )}

      {/* 상단 상태 HUD 및 원클릭 시험 제어 */}
      {showLabels && (
        <SafeHtml position={[0, 294, 10]} center distanceFactor={360} zIndexRange={[15, 0]}>
          <div className="w-52 max-w-[216px] break-keep rounded-xl border border-[#a7b8d0]/40 bg-[#0f1b2d]/92 p-2 text-center shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-black tracking-tight text-slate-300">🚪 삼성 도어락 시연대</span>
              <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${statusBadge.cls}`}>
                {statusBadge.text}
              </span>
            </div>

            {!readiness.ready ? (
              <div className="mt-1.5 text-left">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${readiness.progressPct}%` }}
                  />
                </div>
                <p className="mt-1 truncate text-[10px] font-semibold text-slate-300" title={readiness.summary}>
                  {readiness.summary}
                </p>
                {firstMissing && (
                  <p className="mt-0.5 truncate font-mono text-[9px] text-amber-300/90">
                    누락: {firstMissing.missingPins.slice(0, 2).join(", ")}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-1.5 space-y-1">
                <p className="text-[9px] font-medium text-emerald-300/90">무선 회로 연동 활성 · 문 클릭 또는 아래 시험</p>
                {onTriggerState && (
                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerState("unlocked", "rfid");
                      }}
                      className="rounded-md bg-emerald-600/90 px-1 py-1 text-[9px] font-extrabold text-white transition hover:bg-emerald-500"
                      title="등록 RFID 카드 태깅 (문 열림)"
                    >
                      🪪 카드
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerState("unlocked", "keypad");
                      }}
                      className="rounded-md bg-sky-600/90 px-1 py-1 text-[9px] font-extrabold text-white transition hover:bg-sky-500"
                      title="비밀번호 1234# 입력 (문 열림)"
                    >
                      🔢 1234#
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerState("denied", "keypad");
                      }}
                      className="rounded-md bg-rose-600/90 px-1 py-1 text-[9px] font-extrabold text-white transition hover:bg-rose-500"
                      title="오입력 / 미등록 카드 (접근 거부)"
                    >
                      ⛔ 거부
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerState("locked", "rfid");
                      }}
                      className="rounded-md bg-slate-700 px-1 py-1 text-[9px] font-extrabold text-slate-100 transition hover:bg-slate-600"
                      title="문 닫기 및 잠금 대기"
                    >
                      🔒 잠금
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </SafeHtml>
      )}
    </group>
  );
}

function RfidCardTapProp({ granted }: { granted: boolean }) {
  const gltf = useGLTF(RFID_CARD_URL, DRACO_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const clonedCard = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  useFrame(({ clock }, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const targetZ = 54 + Math.sin(clock.getElapsedTime() * 3.2) * 2.5;
    groupRef.current.position.z += (targetZ - groupRef.current.position.z) * Math.min(1, delta * 9);
  });

  return (
    <group ref={groupRef} position={[22, 178, 86]} rotation={[Math.PI / 2 - 0.18, 0, -0.14]} scale={[0.72, 0.72, 0.72]}>
      <primitive object={clonedCard} />
      <pointLight position={[0, 6, 0]} color={granted ? "#34d399" : "#ef4444"} intensity={6} distance={40} />
    </group>
  );
}

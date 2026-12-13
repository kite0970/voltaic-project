"use client";

import { Html, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * 멀티미터 하나로 전압과 전류를 잰다. 몸체 색은 같고, 측정 모드에 따라
 * 로터리 다이얼이 V⎓ 또는 A⎓ 쪽으로 돌아가고, 빨간 리드가 VΩ 단자 또는 10A 단자로 옮겨 꽂히며, 화면 표시가 V 또는 A로 바뀐다.
 * 검은 리드는 늘 COM 단자에 꽂는다.
 * 앞면이 위(+y), 화면이 뒤(-z), 단자가 앞(+z). 단위는 mm.
 */
export type MeterMode = "v" | "a";

const DIAL_Z = 4;
const JACK_Z = 56;
/** 단자 x 위치: 10A, COM, VΩ */
const JACK = { a: -22, com: 0, v: 22 } as const;
/** 다이얼 바늘 각도 (위에서 볼 때, 화면 쪽이 0): V⎓는 오른쪽, A⎓는 왼쪽 */
const DIAL_ANGLE = { v: -Math.PI / 4, a: Math.PI / 4 } as const;

const C = {
  holster: "#3a3d42",
  face: "#17181a",
  lcd: "#b7c2a4",
  seg: "#1c1f1a",
  knob: "#26282b",
  mark: "#f2f2ee",
  red: "#c92b2b",
  black: "#151515",
  metal: "#c4c8cd",
};

/** 7세그먼트 숫자 하나. 가로 5, 세로 9 */
const SEGS: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
function Digit({ ch, x }: { ch: string; x: number }) {
  const on = SEGS[ch] ?? "";
  const w = 5;
  const h = 4.4;
  const t = 0.9;
  const seg: Record<string, [number, number, number, number]> = {
    a: [0, h, w, t],
    g: [0, 0, w, t],
    d: [0, -h, w, t],
    f: [-w / 2, h / 2, t, h],
    b: [w / 2, h / 2, t, h],
    e: [-w / 2, -h / 2, t, h],
    c: [w / 2, -h / 2, t, h],
  };
  return (
    <group position={[x, 0, 0]}>
      {[...on].map((k) => {
        const [sx, sz, sw, sd] = seg[k];
        return (
          <mesh key={k} position={[sx, 0, -sz]}>
            <boxGeometry args={[sw, 0.3, sd]} />
            <meshStandardMaterial color={C.seg} roughness={0.6} />
          </mesh>
        );
      })}
    </group>
  );
}
/** 화면의 단위 글자 V 또는 A (막대로 그린다) */
function UnitGlyph({ mode }: { mode: MeterMode }) {
  const bar = (x: number, z: number, len: number, rot: number) => (
    <mesh position={[x, 0, z]} rotation={[0, rot, 0]}>
      <boxGeometry args={[1.1, 0.3, len]} />
      <meshStandardMaterial color={C.seg} roughness={0.6} />
    </mesh>
  );
  return mode === "v" ? (
    <group>
      {bar(-1.7, 0, 10.4, 0.33)}
      {bar(1.7, 0, 10.4, -0.33)}
    </group>
  ) : (
    <group>
      {bar(-1.7, 0, 10.4, -0.33)}
      {bar(1.7, 0, 10.4, 0.33)}
      {bar(0, 1.4, 3.6, Math.PI / 2)}
    </group>
  );
}

function Jack({ x, ring, label }: { x: number; ring: string; label: string }) {
  return (
    <group position={[x, 31, JACK_Z]}>
      <mesh>
        <cylinderGeometry args={[6, 6, 1.4, 40]} />
        <meshStandardMaterial color={ring} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[2.8, 2.8, 1.6, 24]} />
        <meshStandardMaterial color="#050505" roughness={0.9} />
      </mesh>
      <Html position={[0, 1, -10]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <span className="num whitespace-nowrap text-[12px] font-bold text-ink">{label}</span>
      </Html>
    </group>
  );
}

/** 리드 한 가닥: 단자에 꽂힌 플러그 + 앞으로 늘어진 선 + 끝의 탐침 */
function Lead({ color, x, end }: { color: string; x: React.RefObject<number>; end: [number, number, number] }) {
  const plug = useRef<THREE.Group>(null);
  const tube = useRef<THREE.Mesh>(null);
  const lift = useRef(0);
  const last = useRef<number | null>(null);
  useFrame(() => {
    const px = x.current ?? 0;
    // 옮겨 꽂는 동안 살짝 뽑았다가 다시 꽂는다
    if (last.current === null) last.current = px;
    const moving = Math.abs(px - last.current) > 0.05;
    lift.current = THREE.MathUtils.lerp(lift.current, moving ? 10 : 0, 0.2);
    last.current = px;
    if (plug.current) plug.current.position.set(px, 31 + lift.current, JACK_Z);
    if (tube.current) {
      const top = new THREE.Vector3(px, 46 + lift.current, JACK_Z);
      const curve = new THREE.CatmullRomCurve3([top, new THREE.Vector3(px, 52 + lift.current, JACK_Z + 14), new THREE.Vector3((px + end[0]) / 2, 20, JACK_Z + 40), new THREE.Vector3(...end)]);
      tube.current.geometry.dispose();
      tube.current.geometry = new THREE.TubeGeometry(curve, 48, 1.4, 10, false);
    }
  });
  return (
    <group>
      <group ref={plug}>
        <mesh position={[0, 4, 0]}>
          <cylinderGeometry args={[2.4, 2.4, 8, 20]} />
          <meshStandardMaterial color={C.metal} metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 10, 0]}>
          <cylinderGeometry args={[4.2, 4.6, 12, 28]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
      </group>
      <mesh ref={tube}>
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {/* 탐침 */}
      <group position={end} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, 10, 0]}>
          <cylinderGeometry args={[3, 3.4, 22, 20]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
        <mesh position={[0, 26, 0]}>
          <cylinderGeometry args={[0.6, 1.2, 12, 12]} />
          <meshStandardMaterial color={C.metal} metalness={0.9} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

export function Multimeter3D({ mode }: { mode: MeterMode }) {
  const dial = useRef<THREE.Group>(null);
  const redX = useRef<number>(JACK[mode]);
  useFrame((_, dt) => {
    if (dial.current) dial.current.rotation.y = THREE.MathUtils.damp(dial.current.rotation.y, DIAL_ANGLE[mode], 6, dt);
    redX.current = THREE.MathUtils.damp(redX.current, JACK[mode], 5, dt);
  });
  const comX = useRef<number>(JACK.com);
  const reading = mode === "v" ? "900" : "019";
  // 다이얼 둘레 눈금: V⎓, A⎓
  const marks = useMemo(
    () => [
      { a: DIAL_ANGLE.v, t: "V⎓" },
      { a: DIAL_ANGLE.a, t: "A⎓" },
    ],
    [],
  );
  return (
    <group>
      {/* 고무 홀스터와 검은 앞판 */}
      <RoundedBox args={[78, 30, 156]} radius={7} smoothness={4} position={[0, 15, 0]}>
        <meshStandardMaterial color={C.holster} roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[66, 3, 144]} radius={1.4} smoothness={3} position={[0, 29.6, 0]}>
        <meshStandardMaterial color={C.face} roughness={0.5} />
      </RoundedBox>
      {/* 화면 */}
      <RoundedBox args={[56, 1.2, 34]} radius={0.5} smoothness={2} position={[0, 31.2, -44]}>
        <meshStandardMaterial color={C.lcd} roughness={0.35} />
      </RoundedBox>
      <group position={[-6, 31.9, -44]}>
        {[...reading].map((ch, i) => (
          <Digit key={i} ch={ch} x={-14 + i * 9} />
        ))}
        <mesh position={[-9.5, 0, 4.6]}>
          <boxGeometry args={[1.2, 0.3, 1.2]} />
          <meshStandardMaterial color={C.seg} />
        </mesh>
        <group position={[22, 0, 0]}>
          <UnitGlyph mode={mode} />
        </group>
        {/* 직류 표시 ⎓ */}
        <mesh position={[22, 0, 8.4]}>
          <boxGeometry args={[7, 0.3, 0.8]} />
          <meshStandardMaterial color={C.seg} />
        </mesh>
      </group>
      {/* 로터리 다이얼 */}
      <group position={[0, 31, DIAL_Z]}>
        <mesh>
          <cylinderGeometry args={[25, 25, 1, 64]} />
          <meshStandardMaterial color="#2a2c2f" roughness={0.6} />
        </mesh>
        {marks.map((m) => (
          <group key={m.t} rotation={[0, m.a, 0]}>
            <mesh position={[0, 0.7, -27.5]}>
              <boxGeometry args={[1.2, 0.3, 4]} />
              <meshStandardMaterial color={C.mark} />
            </mesh>
          </group>
        ))}
        {marks.map((m) => (
          <Html key={`l${m.t}`} position={[-Math.sin(m.a) * 33, 1, -Math.cos(m.a) * 33]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
            <span className={`num whitespace-nowrap rounded-sm px-1 text-[12px] font-bold ${(m.t === "V⎓" && mode === "v") || (m.t === "A⎓" && mode === "a") ? "bg-ink text-surface" : "text-ink-2"}`}>{m.t}</span>
          </Html>
        ))}
        <group ref={dial} rotation={[0, DIAL_ANGLE[mode], 0]}>
          <mesh position={[0, 5, 0]}>
            <cylinderGeometry args={[19, 20, 9, 64]} />
            <meshStandardMaterial color={C.knob} roughness={0.55} />
          </mesh>
          {/* 손잡이 등과 바늘 */}
          <mesh position={[0, 10.2, 0]}>
            <boxGeometry args={[8, 3, 34]} />
            <meshStandardMaterial color="#303236" roughness={0.5} />
          </mesh>
          <mesh position={[0, 11.9, -12]}>
            <boxGeometry args={[2, 0.4, 10]} />
            <meshStandardMaterial color={C.mark} />
          </mesh>
        </group>
      </group>
      {/* 단자 세 개: 10A, COM, VΩ */}
      <Jack x={JACK.a} ring={C.red} label="10A" />
      <Jack x={JACK.com} ring={C.black} label="COM" />
      <Jack x={JACK.v} ring={C.red} label="VΩ" />
      {/* 리드: 검정은 COM, 빨강은 모드에 따라 VΩ 또는 10A */}
      <Lead color={C.black} x={comX} end={[-26, 4, 104]} />
      <Lead color={C.red} x={redX} end={[26, 4, 104]} />
    </group>
  );
}

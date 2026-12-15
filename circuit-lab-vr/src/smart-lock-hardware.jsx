import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { calibratePBRMaterial } from './lab-theme.js';
import { withBase } from './base-url.js';

const DRACO_PATH = withBase('/draco/');
const SMART_DOOR_RIG_URL = withBase('/models_vr_props/smart_door_rig.glb');
useGLTF.preload(SMART_DOOR_RIG_URL, DRACO_PATH);

const Box = ({ size, position = [0, 0, 0], color, ...props }) => (
  <mesh position={position} castShadow receiveShadow {...props}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.5} />
  </mesh>
);

export function BenchPowerSwitch({ api }) {
  const on = api.current.on;
  const p = api.current.result.smartLock.progress;
  const press = () => api.current.toggleLockPower();
  return (
    <group
      position={[0, 0.5, 0]}
      userData={{ xrAction: { kind: 'command', run: press } }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        press();
      }}
    >
      <Box size={[0.52, 0.04, 0.36]} color="#253e4d" />
      <group rotation={[on ? -0.2 : 0.2, 0, 0]}>
        <Box size={[0.42, 0.1, 0.27]} position={[0, 0.055, 0]} color={on ? '#209c73' : p.complete ? '#bd5354' : '#73858c'} />
        <Text position={[0, 0.111, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.1} color="#ffffff" raycast={() => null}>
          {on ? 'ON' : 'OFF'}
        </Text>
      </group>
      <Text position={[0, 0.23, 0.02]} fontSize={0.12} color="#264e64" raycast={() => null}>
        전원 {on ? 'ON' : 'OFF'} · 누르기
      </Text>
      {!p.complete && (
        <Text position={[0, 0.38, 0]} fontSize={0.075} maxWidth={1.25} textAlign="center" color="#577183" raycast={() => null}>
          배선 {p.done}/32 · 완료 후 켜기
        </Text>
      )}
    </group>
  );
}

function SmartDoorRigGLB({ data, api }) {
  const { scene } = useGLTF(SMART_DOOR_RIG_URL, DRACO_PATH);
  const labelPivot = useRef();
  const release = THREE.MathUtils.clamp((data.angle || 0) / 90, 0, 1);
  const act = () => api.current.lockEvent({ type: 'door' });

  const { clone, refs } = useMemo(() => {
    const root = scene.clone(true);
    let ledMat = null;
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map((m) => {
        const c = m?.clone?.() || m;
        if (c) calibratePBRMaterial(c);
        return c;
      });
      o.material = cloned.length === 1 ? cloned[0] : cloned;
      if (o.name === 'Status_LED') ledMat = cloned[0];
    });
    const pivot = root.getObjectByName('Door_Pivot');
    const latch = root.getObjectByName('Deadbolt_Latch');
    const horn = root.getObjectByName('Servo_Horn');
    if (pivot) {
      pivot.traverse((child) => {
        child.userData.isDoorLeaf = true;
      });
    }
    return { clone: root, refs: { pivot, latch, horn, ledMat } };
  }, [scene]);

  useEffect(() => {
    if (refs.pivot) {
      refs.pivot.traverse((child) => {
        child.userData.xrAction = { kind: 'command', run: act };
      });
    }
    if (refs.latch) {
      refs.latch.position.x = 0.97 + 0.16 * (1 - release);
    }
    if (refs.horn) {
      refs.horn.rotation.set(0, -(data.angle || 0) * (Math.PI / 180), 0);
    }
    if (refs.ledMat) {
      const unlocked = (data.angle || 0) >= 80;
      const col = unlocked ? '#49f0a4' : '#f76868';
      refs.ledMat.color.set(col);
      if (refs.ledMat.emissive) {
        refs.ledMat.emissive.set(col);
        refs.ledMat.emissiveIntensity = 1.6;
      }
    }
  }, [refs, release, data.angle, api]);

  useFrame((_, dt) => {
    if (refs.pivot) {
      refs.pivot.rotation.y = THREE.MathUtils.damp(refs.pivot.rotation.y, ((data.doorAngle || 0) * Math.PI) / 180, 18, dt);
      if (labelPivot.current) {
        labelPivot.current.rotation.y = refs.pivot.rotation.y;
      }
    }
  });

  return (
    <group>
      <primitive
        object={clone}
        onPointerDown={(e) => {
          if (e.object?.userData?.isDoorLeaf) e.stopPropagation();
        }}
        onClick={(e) => {
          if (e.object?.userData?.isDoorLeaf) {
            e.stopPropagation();
            act();
          }
        }}
      />
      <group ref={labelPivot} position={[0.35, 0.2, 0]}>
        <Text position={[0.56, 1.42, 0.065]} fontSize={0.1} color="#3b4f59" raycast={() => null}>
          SMART LOCK
        </Text>
      </group>
    </group>
  );
}

export function SmartDoorRig({ data, api }) {
  const status = data.doorOpen ? '문 열림' : (data.doorAngle || 0) > 2 ? '문 닫히는 중' : data.angle >= 80 ? '잠금 해제' : '잠김';
  const release = THREE.MathUtils.clamp((data.angle || 0) / 90, 0, 1);

  return (
    <group>
      <Suspense fallback={null}>
        <SmartDoorRigGLB data={data} api={api} />
      </Suspense>
      <Text position={[0.9, 2.21, 0]} fontSize={0.12} color={data.doorOpen ? '#b07a23' : release > 0.88 ? '#25886c' : '#3c5669'} raycast={() => null}>
        {status}
      </Text>
      <Text position={[0.9, 2.4, 0]} fontSize={0.085} color="#42657b" raycast={() => null}>
        {data.doorOpen ? '문을 눌러 닫기' : data.angle >= 80 ? '손잡이·문을 눌러 열기' : '카드·비밀번호 인증 → 잠금쇠 해제'}
      </Text>
    </group>
  );
}

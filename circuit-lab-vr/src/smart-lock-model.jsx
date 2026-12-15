import { SmartDoorRig } from './smart-lock-hardware';
import React, { useMemo, useEffect } from 'react';
import { useGLTF, Text } from '@react-three/drei';
import * as THREE from 'three';
import { lockKeys } from './smart-lock-config';
import { calibratePBRMaterial } from './lab-theme.js';
import { withBase } from './base-url.js';

const DRACO_PATH = withBase('/draco/');

// Asset geometry/textures are cached by useGLTF; only animated materials are cloned.
export function SmartLockGLB({ slot, m, data, report, api }) {
  const { scene } = useGLTF(withBase(slot.url), DRACO_PATH);
  const s = report?.smartLock;
  const v = report?.values?.[m.id];
  const lines = s?.lcd || ['LCD 16×2', '미연결'];
  const poweredOn = !!api?.current?.on;
  const progress = s?.progress;

  const texture = useMemo(() => {
    if (m.kind !== 'lcd') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const t = new THREE.CanvasTexture(canvas);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [m.kind]);

  const { clone, refs } = useMemo(() => {
    const root = scene.clone(true);
    const powerLeds = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const mats = list.map((mat) => {
        if (!mat) return mat;
        if (m.kind === 'lcd' && mat.name === 'LCD_Screen') {
          const c = mat.clone();
          c.map = texture;
          c.color.set('#ffffff');
          c.emissive.set('#ffffff');
          c.emissiveMap = texture;
          c.emissiveIntensity = 0.35;
          c.needsUpdate = true;
          return c;
        }
        if ((m.kind === 'led' && /lens/i.test(mat.name)) || (m.kind === 'rfid' && mat.name === 'LED_Power')) {
          return mat.clone();
        }
        if (m.kind === 'power') {
          const c = mat.clone();
          calibratePBRMaterial(c);
          if (c.name === 'Power_Status_LED') powerLeds.push(c);
          return c;
        }
        return mat;
      });
      o.material = Array.isArray(o.material) ? mats : mats[0];
    });
    const rocker = m.kind === 'power' ? root.getObjectByName('Rocker_Switch') : null;
    if (rocker) {
      rocker.traverse((child) => {
        child.userData.isPowerRocker = true;
      });
    }
    return { clone: root, refs: { rocker, powerLeds } };
  }, [scene, m.kind, texture]);

  useEffect(() => {
    if (!texture) return;
    const c = texture.image.getContext('2d');
    c.fillStyle = s?.powered?.lcd ? '#062d20' : '#1b2926';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = s?.powered?.lcd ? '#b9ffa6' : '#53685d';
    c.font = 'bold 29px monospace';
    c.textBaseline = 'top';
    lines.forEach((line, i) => c.fillText(line.slice(0, 16), 12, 17 + i * 52));
    texture.needsUpdate = true;
  }, [texture, lines.join('|'), s?.powered?.lcd]);

  useEffect(() => () => texture?.dispose(), [texture]);

  useEffect(() => {
    clone.traverse((o) => {
      if (!o.isMesh) return;
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m.kind === 'led' && /lens/i.test(mat.name)) {
          mat.color.set(m.color);
          mat.emissive.set(m.color);
          mat.emissiveIntensity = ((v?.brightness || 0) / 100) * 4;
        }
        if (m.kind === 'rfid' && mat.name === 'LED_Power') {
          mat.emissive.set('#58ed91');
          mat.emissiveIntensity = s?.powered?.rfid ? 2 : 0;
        }
      }
    });
  }, [clone, m.kind, m.color, v?.brightness, s?.powered?.rfid]);

  useEffect(() => {
    if (m.kind !== 'power') return;
    if (refs.rocker) {
      refs.rocker.rotation.x = poweredOn ? -0.22 : 0.22;
      const toggle = () => api?.current?.toggleLockPower?.();
      refs.rocker.traverse((child) => {
        child.userData.xrAction = { kind: 'command', run: toggle };
      });
    }
    for (const led of refs.powerLeds) {
      if (led.emissive) {
        led.emissive.set(poweredOn ? '#12a150' : '#18251f');
        led.emissiveIntensity = poweredOn ? 2.0 : 0;
      }
    }
  }, [m.kind, refs, poweredOn, api]);

  const event = (e) => api?.current?.lockEvent?.(e);
  const togglePower = () => api?.current?.toggleLockPower?.();
  const scale = slot.scale;

  return (
    <group>
      <primitive
        object={clone}
        scale={scale}
        position={slot.position || [0, 0, 0]}
        rotation={slot.rotation || [0, 0, 0]}
        onPointerDown={(e) => {
          if (m.kind === 'power' && e.object?.userData?.isPowerRocker) e.stopPropagation();
        }}
        onClick={(e) => {
          if (m.kind === 'power' && e.object?.userData?.isPowerRocker) {
            e.stopPropagation();
            togglePower();
          }
        }}
      />
      {m.kind === 'power' && api?.current && (
        <group
          position={[0, 0.56, 0.02]}
          userData={{ xrAction: { kind: 'command', run: togglePower } }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            togglePower();
          }}
        >
          {/* Generous invisible hit pad over the physical 5V rocker switch for easy desktop & VR toggling */}
          <mesh position={[0, -0.05, -0.02]}>
            <boxGeometry args={[0.46, 0.14, 0.32]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
          <Text position={[0, 0.11, 0]} fontSize={0.11} color={poweredOn ? '#0c7c48' : '#264e64'} outlineWidth={0.004} outlineColor="#ffffff" raycast={() => null}>
            전원 {poweredOn ? 'ON' : 'OFF'} · 누르기
          </Text>
          {progress && !progress.complete && (
            <Text position={[0, 0.24, 0]} fontSize={0.072} maxWidth={1.25} textAlign="center" color="#577183" outlineWidth={0.003} outlineColor="#ffffff" raycast={() => null}>
              배선 {progress.done}/32 · 완료 후 켜기
            </Text>
          )}
        </group>
      )}
      {m.kind === 'keypad' &&
        lockKeys.flatMap((row, r) =>
          row.map((key, c) => (
            <mesh
              key={key}
              position={[(-22.5 + c * 15) * scale, 1.9 * scale, (-31.75 + r * 16.5) * scale]}
              userData={{ xrAction: { kind: 'command', run: () => event({ type: 'key', key }) } }}
              onClick={(e) => {
                e.stopPropagation();
                event({ type: 'key', key });
              }}
            >
              <boxGeometry args={[12.2 * scale, 0.016, 13.2 * scale]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          ))
        )}
      {m.kind === 'rfid' && (
        <>
          <RFIDCard position={[0, 0.12, 0.55]} onClick={() => event({ type: 'card', uid: '01020304' })} />
          <RFIDCard position={[0, 0.12, -0.55]} onClick={() => event({ type: 'card', uid: 'DEADBEEF' })} />
          <Text position={[0, 0.18, 0.8]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.052} maxWidth={0.55} textAlign="center" color="#1e3a8a" outlineWidth={0.003} outlineColor="#ffffff">
            RFID 01 02 03 04
          </Text>
          <Text position={[0, 0.18, -0.8]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.052} maxWidth={0.55} textAlign="center" color="#a11f1f" outlineWidth={0.003} outlineColor="#ffffff">
            RFID DE AD BE EF
          </Text>
        </>
      )}
      {m.kind === 'servo' && !api?.current?.lifeSizeDoor && <SmartDoorRig data={data} api={api} />}
    </group>
  );
}

function RFIDCard({ position, onClick }) {
  const { scene } = useGLTF(withBase('/models/rfidCard.glb'), DRACO_PATH);
  const clone = useMemo(() => scene.clone(true), [scene]);
  return (
    <group
      position={position}
      scale={0.006}
      userData={{ xrAction: { kind: 'command', run: onClick } }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <primitive object={clone} />
    </group>
  );
}

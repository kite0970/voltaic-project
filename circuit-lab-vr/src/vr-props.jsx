import React, { Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { calibratePBRMaterial } from './lab-theme.js';
import { withBase } from './base-url.js';

const DRACO_PATH = withBase('/draco/');

function LoadedVRProp({
  file,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  doorAngle = 0,
  lockAngle = 0,
  xray = false,
  powered = false,
  voltage = 0,
  current = 0,
}) {
  const { scene } = useGLTF(withBase(`/models_vr_props/${file}.glb`), DRACO_PATH);

  const { clone, refs } = useMemo(() => {
    const root = scene.clone(true);
    const xrayMats = [];
    const ledMats = [];

    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = list.map((m) => m?.clone?.() || m);
      o.material = cloned.length === 1 ? cloned[0] : cloned;
      for (const m of cloned) {
        if (!m) continue;
        calibratePBRMaterial(m);
        if (/Door_Leaf_Wood|Door_Leaf_Trim/i.test(o.name) || /Door_Leaf_Wood|Door_Leaf_Trim/i.test(m.name)) {
          xrayMats.push(m);
        }
        if (m.name === 'Power_Status_LED') {
          ledMats.push(m);
        }
        if (/PSU_Display|Display|LCD|Screen/i.test(m.name) && m.emissive) {
          m.emissive.set('#0e241b');
          m.emissiveIntensity = 0.25;
        }
        if (file === 'vr_trash_bin') {
          if (m.name === 'Lid_Navy') {
            m.color.set('#f0e83a');
            m.roughness = 0.44;
            m.metalness = 0.05;
            m.envMapIntensity = 0.85;
          } else if (m.name === 'Rim_Steel') {
            m.color.set('#eef2f6');
            m.metalness = 0.92;
            m.roughness = 0.14;
            m.envMapIntensity = 1.35;
          } else if (m.name === 'Bin_Body') {
            m.color.set('#f4f4f0');
            m.roughness = 0.48;
            m.metalness = 0.04;
          } else if (m.name === 'Bin_Base' || m.name === 'Bin_Rib') {
            m.color.set('#e6e6e0');
            m.roughness = 0.54;
            m.metalness = 0.06;
          } else if (m.name === 'Slot_Dark' || m.name === 'Rubber_Dark') {
            m.color.set('#1c1e22');
            m.roughness = 0.68;
            m.metalness = 0.08;
          }
          m.needsUpdate = true;
        }
      }
    });

    const latch = root.getObjectByName('Deadbolt_Latch');
    if (latch && latch.userData.baseX == null) {
      latch.userData.baseX = latch.position.x;
    }

    return {
      clone: root,
      refs: {
        pivot: root.getObjectByName('Door_Pivot'),
        latch,
        xrayMats,
        rocker: root.getObjectByName('Rocker_Switch'),
        ledMats,
        voltageKnob: root.getObjectByName('Knob_Voltage'),
        currentKnob: root.getObjectByName('Knob_Current'),
      },
    };
  }, [scene, file]);

  useEffect(() => {
    if (file === 'vr_smart_door_lifesize') {
      if (refs.pivot) {
        refs.pivot.rotation.y = -THREE.MathUtils.clamp(doorAngle, 0, 82) * Math.PI / 180;
      }
      if (refs.latch) {
        const base = refs.latch.userData.baseX ?? refs.latch.position.x;
        refs.latch.position.x = base - (lockAngle >= 80 ? 0.05 : 0);
      }
      for (const m of refs.xrayMats) {
        m.transparent = xray;
        m.opacity = xray ? 0.2 : 1;
        m.depthWrite = !xray;
        m.needsUpdate = true;
      }
    }

    if (file === 'vr_power_supply_5v') {
      if (refs.rocker) {
        refs.rocker.rotation.x = powered ? -0.2 : 0.2;
      }
      for (const m of refs.ledMats) {
        m.emissive.set(powered ? '#12a150' : '#18251f');
        m.emissiveIntensity = powered ? 1.8 : 0;
      }
    }

    if (file === 'vr_bench_power_supply') {
      if (refs.voltageKnob) refs.voltageKnob.rotation.z = 2.356 - THREE.MathUtils.clamp(voltage / 12, 0, 1) * 4.712;
      if (refs.currentKnob) refs.currentKnob.rotation.z = 2.356 - THREE.MathUtils.clamp(current / 2, 0, 1) * 4.712;
    }
  }, [refs, file, doorAngle, lockAngle, xray, powered, voltage, current]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={clone} dispose={null} />
    </group>
  );
}

export function VRPropModel(props) {
  return (
    <Suspense fallback={null}>
      <LoadedVRProp {...props} />
    </Suspense>
  );
}

for (const file of [
  'vr_bench_power_supply',
  'vr_lab_chair',
  'vr_lab_monitor',
  'vr_multimeter',
  'vr_power_supply_5v',
  'vr_probe_black',
  'vr_probe_red',
  'vr_smart_door_lifesize',
  'vr_trash_bin',
  'vr_workbench_main',
  'vr_workbench_test',
]) {
  useGLTF.preload(withBase(`/models_vr_props/${file}.glb`), DRACO_PATH);
}

import React, { Suspense, useMemo, useRef } from 'react';
import { useGLTF, Text, Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { modelFor } from './model-config';

const DRACO_PATH = '/draco/';

class ModelBoundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <Text fontSize={0.07} maxWidth={0.9} textAlign="center" color="#d93636">
        GLB 로드 실패 · 전기 모델과 별개
      </Text>
    ) : (
      this.props.children
    );
  }
}

function Loaded({ meta, result, part }) {
  const { scene } = useGLTF(meta.url, DRACO_PATH);
  const dynamic = useRef([]);
  const knob = useRef();
  const moving = useRef([]);

  const clone = useMemo(() => {
    const root = scene.clone(true);
    dynamic.current = [];
    moving.current = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.originalRaycast = o.raycast;
      o.castShadow = !part?.ghost;
      o.receiveShadow = true;
      if (part?.ghost) o.raycast = () => null;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      o.material = materials.map((m) => {
        if (part?.ghost) {
          const copy = m.clone();
          copy.transparent = true;
          copy.opacity = 0.16;
          copy.depthWrite = false;
          copy.color.set('#4a67c7');
          return copy;
        }
        if (/Lens|Glass|Bulb|LED|Filament/i.test(m.name)) {
          const copy = m.clone();
          dynamic.current.push(copy);
          return copy;
        }
        return m;
      });
      if (o.material.length === 1) o.material = o.material[0];
    });

    const meshes = [];
    root.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });

    for (const mesh of meshes) {
      const name = mesh.material?.name || '';
      const type = part?.type;
      let pivot = null;
      let rule = null;
      let mode = null;
      if (type === 'potentiometer' && name === 'Metal_Silver') {
        pivot = [-4.25, 6.4, 0];
        mode = 'pot';
      }
      if (type === 'motor' && name === 'glossmetal') {
        pivot = [-0.184, 0, -0.741];
        mode = 'motor';
      }
      if (type === 'pushButton' && name === 'Plastic_Red') {
        pivot = [0, 5, 0];
        mode = 'press';
      }
      // Draco 14-bit quantization epsilon tolerance (-0.04mm)
      if ((type === 'selectorSwitch' || type === 'switch') && ['Plastic_Black', 'Plastic_White'].includes(name)) {
        pivot = [0, 46.5, 0];
        rule = (p) => p.y >= 46.45;
        mode = 'selector';
      }
      if ((type === 'switch' || type === 'toggleSwitch') && meta.id === 'toggleSwitch' && name === 'Metal_Silver') {
        pivot = [0, 5.9935, -3.15];
        rule = (p) => p.z < -4.45;
        mode = 'toggle';
      }
      if (type === 'timer' && ['Plastic_Blue', 'Plastic_White'].includes(name)) {
        pivot = [0, 50.6, 1.5];
        rule = (p) => p.y >= 50.55;
        mode = 'timer';
      }
      if (!pivot) continue;

      let target = mesh;
      if (rule) {
        const g = mesh.geometry;
        const pos = g.attributes.position;
        if (!pos) continue;
        const idx = g.index;
        const triCount = idx ? idx.count : pos.count;
        const yes = [];
        const no = [];
        const v = new THREE.Vector3();
        for (let i = 0; i < triCount; i += 3) {
          const ids = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
          const hit = ids.every((j) => rule(v.fromBufferAttribute(pos, j)));
          (hit ? yes : no).push(...ids);
        }
        if (!yes.length) continue;
        if (no.length > 0) {
          const split = (ids) => {
            const next = new THREE.BufferGeometry();
            for (const [k, a] of Object.entries(g.attributes)) next.setAttribute(k, a);
            next.setIndex(ids);
            return next;
          };
          target = new THREE.Mesh(split(yes), mesh.material);
          target.castShadow = true;
          mesh.geometry = split(no);
          mesh.parent.add(target);
        }
      }

      const parent = target.parent;
      const group = new THREE.Group();
      group.position.set(...pivot);
      parent.add(group);
      group.add(target);
      target.position.sub(group.position);
      if (mode === 'pot') group.userData.xrAction = { kind: 'part-dial', id: part.id };
      moving.current.push({ group, mode });
    }

    root.traverse((o) => {
      if (o.isMesh && !o.userData.originalRaycast) o.userData.originalRaycast = o.raycast;
    });
    return root;
  }, [scene]);

  useFrame((_, dt) => {
    clone.traverse((o) => {
      if (o.isMesh) {
        o.raycast = part?.ghost || part?.wireView || part?.preview ? () => null : o.userData.originalRaycast;
      }
    });
    for (const { group, mode } of moving.current) {
      if (mode === 'pot') group.rotation.y = (-(part?.value || 0) / Math.max(1, part?.totalResistance || 1000)) * Math.PI * 1.5;
      if (mode === 'motor') group.rotation.y += (dt * (result?.speedRpm || 0) * Math.PI) / 30;
      if (mode === 'press') group.position.y = part?.pressed ? 4.2 : 5;
      if (mode === 'selector') {
        group.rotation.y = part?.type === 'switch' ? (part.value ? -0.45 : 0.45) : part?.value === 1 ? -0.6 : part?.value === 2 ? 0.6 : 0;
      }
      if (mode === 'toggle') group.rotation.y = part?.value ? -0.3 : 0.3;
      if (mode === 'timer') group.rotation.y = (-(part?.delay ?? 3) / 30) * Math.PI * 1.5;
    }
    const amount = (result?.brightness || 0) / 100;
    for (const material of dynamic.current) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = amount * 4;
    }
    if (knob.current) {
      knob.current.rotation.y = (-(part?.value || 0) / Math.max(1, part?.totalResistance || 1000)) * Math.PI * 1.5;
    }
  });

  const glow = ['led', 'lamp', 'pilotLamp'].includes(part?.type) && result?.brightness > 0;
  const meterWidth = Math.max(0.28, (meta.size?.[0] || 0.5) * 0.84);
  return (
    <group>
      <group scale={meta.scale}>
        <group position={meta.offset}>
          <group rotation={meta.rotation || [0, 0, 0]}>
            <primitive object={clone} />
          </group>
        </group>
      </group>
      {glow && (
        <>
          <pointLight
            position={[0, meta.size[1] * 0.7, 0]}
            color={part.type === 'led' ? '#ff3939' : '#ffdc8a'}
            intensity={((result.brightness || 0) / 100) * 0.65}
            distance={1.4}
          />
          <Billboard position={[0, meta.size[1] * 0.7, 0]}>
            <mesh renderOrder={5}>
              <circleGeometry args={[0.055 + (0.065 * result.brightness) / 100, 24]} />
              <meshBasicMaterial
                color={part.type === 'led' ? '#ffad95' : '#fff4b8'}
                transparent
                opacity={0.45 + result.brightness / 200}
                toneMapped={false}
                depthWrite={false}
              />
            </mesh>
          </Billboard>
        </>
      )}
      {part?.type === 'potentiometer' && (
        <group ref={knob} position={[(-4.25 + meta.offset[0]) * meta.scale, (18.3 + meta.offset[1]) * meta.scale, 0.0]}>
          <mesh position={[0.035, 0.006, 0]}>
            <boxGeometry args={[0.07, 0.008, 0.012]} />
            <meshBasicMaterial color="#f2ece0" />
          </mesh>
        </group>
      )}
      {['voltmeter', 'ammeter'].includes(part?.type) && (
        <Text
          position={[0, meta.size[1] + 0.035, 0.06]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={Math.min(0.085, meterWidth / 5.5)}
          maxWidth={meterWidth}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
          color="#0f1b2d"
          outlineWidth={0.004}
          outlineColor="#ffffff"
        >
          {part.type === 'voltmeter' ? Number(result?.v || 0).toFixed(3) + ' V' : ((result?.i || 0) * 1000).toFixed(2) + ' mA'}
        </Text>
      )}
      {meta.supported === false && (
        <Text
          position={[0, meta.size[1] + 0.1, 0]}
          fontSize={0.052}
          maxWidth={Math.max(0.55, (meta.size?.[0] || 0.6) * 1.1)}
          textAlign="center"
          color="#8a3b00"
          outlineWidth={0.003}
          outlineColor="#ffeedd"
        >
          형상 전용 · 전기 모델 미지원
        </Text>
      )}
    </group>
  );
}

export function GLBModel({ part, result }) {
  const meta = modelFor(part);
  if (!meta) return null;
  return (
    <ModelBoundary key={meta.id}>
      <Suspense fallback={<Text fontSize={0.065} color="#66758c">GLB 불러오는 중…</Text>}>
        <Loaded meta={meta} part={part} result={result} />
      </Suspense>
    </ModelBoundary>
  );
}

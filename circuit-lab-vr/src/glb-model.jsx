import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF, Text, Billboard, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { modelFor } from './model-config';
import { withBase } from './base-url.js';
import { calibratePBRMaterial, LAB_THEME } from './lab-theme.js';
import { getResistorBandTexture, getOpticalGlowTexture } from './lab-textures.js';

const DRACO_PATH = withBase('/draco/');

// Preload core circuit GLBs (including lamp) with explicit base-resolved URLs before VR entry.
for (const url of [
  '/models/lamp.glb',
  '/models/pilotLamp.glb',
  '/models/battery_1_5v.glb',
  '/models/battery_3v.glb',
  '/models/battery_6v.glb',
  '/models/resistor.glb',
  '/models/led.glb',
  '/models/toggleSwitch.glb',
  '/models/potentiometer.glb',
  '/models/dcMotor.glb',
  '/models/buzzer.glb',
]) {
  useGLTF.preload(withBase(url), DRACO_PATH);
}

function FallbackPartMesh({ part, result, meta }) {
  const failed = !!result?.failed || !!part?.failed;
  const rawBrightness = failed ? 0 : Math.max(0, Math.min(100, result?.brightness || 0));
  const amount = rawBrightness > 0 ? Math.pow(rawBrightness / 100, 0.55) : 0;
  if (part?.type === 'lamp' || part?.type === 'pilotLamp') {
    const isPilot = part.type === 'pilotLamp';
    const glowColor = isPilot ? '#4ade80' : '#ffdd7a';
    return (
      <group>
        <RoundedBox args={[0.78, 0.14, 0.54]} position={[0, 0.07, 0]} radius={0.03}>
          <meshStandardMaterial color="#1f242c" roughness={0.55} metalness={0.18} />
        </RoundedBox>
        {[-0.31, 0.31].map((x) => (
          <mesh key={x} position={[x, 0.16, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
            <meshStandardMaterial color="#c9a54a" metalness={0.82} roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.19, 24]} />
          <meshStandardMaterial color="#c8a246" metalness={0.84} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.50, 0]}>
          <sphereGeometry args={[isPilot ? 0.17 : 0.23, 24, 18]} />
          <meshPhysicalMaterial
            color={isPilot ? '#22c55e' : '#f4f7fb'}
            transparent
            opacity={isPilot ? 0.85 : 0.42}
            roughness={0.14}
            metalness={0.05}
            emissive={glowColor}
            emissiveIntensity={amount * 3.8}
          />
        </mesh>
        {!isPilot && (
          <mesh position={[0, 0.48, 0]}>
            <torusGeometry args={[0.06, 0.012, 8, 18, Math.PI]} />
            <meshStandardMaterial color="#f5c95c" emissive="#ffcf54" emissiveIntensity={0.4 + amount * 5.0} />
          </mesh>
        )}
        {amount > 0 && (
          <pointLight position={[0, 0.56, 0]} color={glowColor} intensity={amount * 0.7} distance={1.5} />
        )}
      </group>
    );
  }
  const w = Math.max(0.24, Math.min(0.85, meta?.size?.[0] || 0.45));
  const h = Math.max(0.16, Math.min(0.75, meta?.size?.[1] || 0.3));
  const d = Math.max(0.22, Math.min(0.75, meta?.size?.[2] || 0.35));
  return (
    <RoundedBox args={[w, h, d]} position={[0, h / 2, 0]} radius={0.025}>
      <meshStandardMaterial color="#4b5a68" roughness={0.5} metalness={0.25} />
    </RoundedBox>
  );
}

class ModelBoundary extends React.Component {
  state = { error: false, retry: 0 };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error) {
    const url = this.props.url;
    console.error('[GLBModel] load error:', url, error);
    if (this.state.retry < 1 && url) {
      try {
        useGLTF.clear(url);
      } catch {}
      setTimeout(() => {
        this.setState((s) => ({ error: false, retry: s.retry + 1 }));
      }, 250);
    }
  }
  render() {
    if (this.state.error) {
      return <FallbackPartMesh part={this.props.part} result={this.props.result} meta={this.props.meta} />;
    }
    return <React.Fragment key={this.state.retry}>{this.props.children}</React.Fragment>;
  }
}

function Loaded({ meta, result, part }) {
  const { scene } = useGLTF(withBase(meta.url), DRACO_PATH);
  const dynamic = useRef([]);
  const resistorBodyMats = useRef([]);
  const bodyMats = useRef([]);
  const knob = useRef();
  const moving = useRef([]);
  const thermalRing = useRef();
  const glowTex = useMemo(() => getOpticalGlowTexture(), []);

  const clone = useMemo(() => {
    const root = scene.clone(true);
    dynamic.current = [];
    resistorBodyMats.current = [];
    bodyMats.current = [];
    moving.current = [];
    const isResistor = part?.type === 'resistor';

    root.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.originalRaycast = o.raycast;
      o.castShadow = !part?.ghost;
      o.receiveShadow = true;
      if (part?.ghost) o.raycast = () => null;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      o.material = materials.map((m) => {
        if (!m) return m;
        if (part?.ghost) {
          const copy = m.clone();
          copy.transparent = true;
          copy.opacity = 0.22;
          copy.depthWrite = false;
          copy.color.set('#38bdf8');
          if (copy.emissive) {
            copy.emissive.set('#f7f249');
            copy.emissiveIntensity = 0.28;
          }
          return copy;
        }
        const copy = m.clone();
        calibratePBRMaterial(copy);
        if (copy.color) copy.userData = { ...(copy.userData || {}), baseColorHex: copy.color.getHex() };

        if (/Lens|Glass|Bulb|LED|Filament/i.test(copy.name)) {
          dynamic.current.push(copy);
        } else if (isResistor && copy.name === 'Resistor_Tan') {
          resistorBodyMats.current.push(copy);
        } else if (isResistor && /^Band_/i.test(copy.name)) {
          o.visible = false;
        } else {
          bodyMats.current.push(copy);
        }
        return copy;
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
      if (type === 'generator' && name === 'Generator_Rotor_Brass') {
        pivot = [0, 8.5, -19.2];
        mode = 'generator';
      }
      if (type === 'pushButton' && name === 'Plastic_Red') {
        pivot = [0, 5, 0];
        mode = 'press';
      }
      if (type === 'emergencyStop' && /Red/i.test(name)) {
        pivot = [0, 20, 0];
        mode = 'estop';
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
  }, [scene, part?.type, part?.ghost, meta.id]);

  // Dynamic IEC 60062 resistor color-band texture binding
  useEffect(() => {
    if (part?.ghost || part?.type !== 'resistor' || !resistorBodyMats.current.length) return;
    const tex = getResistorBandTexture({
      resistance: part?.value ?? 330,
      ratedPower: part?.ratedPower ?? 0.25,
    });
    if (!tex) return;
    for (const mat of resistorBodyMats.current) {
      mat.color.set('#ffffff');
      mat.map = tex;
      mat.roughness = (part?.ratedPower ?? 0.25) >= 1 ? 0.72 : 0.36;
      mat.metalness = 0.04;
      mat.needsUpdate = true;
    }
  }, [part?.type, part?.value, part?.ratedPower, part?.ghost, clone]);

  // Visual burnout / failed material darkening
  useEffect(() => {
    if (part?.ghost) return;
    const failed = !!result?.failed || !!part?.failed;
    for (const mat of bodyMats.current) {
      if (!mat.color || mat.userData?.baseColorHex == null) continue;
      mat.color.setHex(mat.userData.baseColorHex);
      if (failed) mat.color.multiplyScalar(0.38);
    }
  }, [result?.failed, part?.failed, part?.ghost, clone]);

  useFrame(({ clock }, dt) => {
    clone.traverse((o) => {
      if (o.isMesh) {
        o.raycast = part?.ghost || part?.wireView || part?.preview ? () => null : o.userData.originalRaycast;
      }
    });
    for (const { group, mode } of moving.current) {
      if (mode === 'pot') group.rotation.y = (-(part?.value || 0) / Math.max(1, part?.totalResistance || 1000)) * Math.PI * 1.5;
      if (mode === 'motor') group.rotation.y += (dt * (result?.speedRpm || 0) * Math.PI) / 30;
      if (mode === 'generator') {
        const rpm = result?.speedRpm || (Math.abs(result?.i || 0) > 1e-4 ? Math.min(360, Math.abs(result.i) * 2400) : 0);
        group.rotation.z += (dt * rpm * Math.PI) / 30;
      }
      if (mode === 'press') group.position.y = part?.pressed ? 4.2 : 5;
      if (mode === 'estop') group.position.y = part?.value ? 18.2 : 20;
      if (mode === 'selector') {
        group.rotation.y = part?.type === 'switch' ? (part.value ? -0.45 : 0.45) : part?.value === 1 ? -0.6 : part?.value === 2 ? 0.6 : 0;
      }
      if (mode === 'toggle') group.rotation.y = part?.value ? -0.3 : 0.3;
      if (mode === 'timer') group.rotation.y = (-(part?.delay ?? 3) / 30) * Math.PI * 1.5;
    }
    const failed = !!result?.failed || !!part?.failed;
    const rawBrightness = failed ? 0 : Math.max(0, Math.min(100, result?.brightness || 0));
    const amount = rawBrightness > 0 ? Math.pow(rawBrightness / 100, 0.55) : 0;
    for (const material of dynamic.current) {
      if (material.emissive) {
        material.emissive.copy(material.color);
        material.emissiveIntensity = amount * 4.2;
      }
    }
    if (knob.current) {
      knob.current.rotation.y = (-(part?.value || 0) / Math.max(1, part?.totalResistance || 1000)) * Math.PI * 1.5;
    }
    if (thermalRing.current) {
      const pulse = 0.55 + 0.45 * Math.sin(clock.elapsedTime * 7.5);
      thermalRing.current.material.opacity = 0.28 + pulse * 0.42;
      const s = 0.96 + pulse * 0.08;
      thermalRing.current.scale.set(s, s, 1);
    }
  });

  const failed = !!result?.failed || !!part?.failed;
  const glow = !failed && ['led', 'lamp', 'pilotLamp'].includes(part?.type) && (result?.brightness || 0) > 0;
  const hot = !part?.ghost && !failed && (['danger', 'critical'].includes(result?.risk) || (result?.temp || 0) > 65);
  const meterWidth = Math.max(0.28, (meta.size?.[0] || 0.5) * 0.84);
  const haloSize = 0.24 + (0.34 * Math.min(100, result?.brightness || 0)) / 100;

  return (
    <group>
      <group scale={meta.scale}>
        <group position={meta.offset}>
          <group rotation={meta.rotation || [0, 0, 0]}>
            <primitive object={clone} />
          </group>
        </group>
      </group>

      {/* Soft optical LED / Lamp radial glow halo */}
      {glow && (
        <>
          <pointLight
            position={[0, meta.size[1] * 0.72, 0]}
            color={part.type === 'led' ? '#ff3939' : '#ffdc8a'}
            intensity={((result.brightness || 0) / 100) * 0.7}
            distance={1.5}
          />
          <Billboard position={[0, meta.size[1] * 0.72, 0]}>
            <mesh renderOrder={6} raycast={() => null}>
              <planeGeometry args={[haloSize, haloSize]} />
              <meshBasicMaterial
                map={glowTex}
                color={part.type === 'led' ? '#ff5442' : '#ffe699'}
                transparent
                opacity={0.45 + Math.min(100, result.brightness) / 210}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
                depthWrite={false}
              />
            </mesh>
          </Billboard>
        </>
      )}

      {/* Subtle thermal overload halo */}
      {hot && (
        <mesh
          ref={thermalRing}
          position={[0, 0.015, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <ringGeometry args={[Math.max(0.24, (meta.size?.[0] || 0.5) * 0.45), Math.max(0.32, (meta.size?.[0] || 0.5) * 0.62), 32]} />
          <meshBasicMaterial
            color={result?.risk === 'critical' ? LAB_THEME.danger : LAB_THEME.warn}
            transparent
            opacity={0.5}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Potentiometer pointer indicator */}
      {part?.type === 'potentiometer' && (
        <group ref={knob} position={[(-4.25 + meta.offset[0]) * meta.scale, (18.3 + meta.offset[1]) * meta.scale, 0.0]}>
          <mesh position={[0.035, 0.006, 0]}>
            <boxGeometry args={[0.07, 0.008, 0.012]} />
            <meshBasicMaterial color={LAB_THEME.accent} />
          </mesh>
        </group>
      )}

      {/* Voltmeter / Ammeter Crisp Anodized LCD Readout Plate */}
      {['voltmeter', 'ammeter'].includes(part?.type) && (
        <group position={[0, meta.size[1] + 0.04, 0.05]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <RoundedBox args={[meterWidth + 0.08, 0.14, 0.012]} radius={0.018} position={[0, 0, -0.008]}>
            <meshStandardMaterial color={LAB_THEME.bezel} roughness={0.45} metalness={0.5} />
          </RoundedBox>
          <Text
            position={[0, 0, 0.004]}
            fontSize={Math.min(0.078, meterWidth / 5.5)}
            maxWidth={meterWidth}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color={LAB_THEME.accent}
          >
            {part.type === 'voltmeter' ? Number(result?.v || 0).toFixed(3) + ' V' : ((result?.i || 0) * 1000).toFixed(2) + ' mA'}
          </Text>
        </group>
      )}

      {!part?.preview && meta.supported === false && (
        <Text
          position={[0, meta.size[1] + 0.1, 0]}
          fontSize={0.052}
          maxWidth={Math.max(0.55, (meta.size?.[0] || 0.6) * 1.1)}
          textAlign="center"
          color={LAB_THEME.warnInk}
          outlineWidth={0.003}
          outlineColor={LAB_THEME.warnSoft}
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
  const resolvedUrl = withBase(meta.url);
  return (
    <ModelBoundary key={meta.id} url={resolvedUrl} part={part} result={result} meta={meta}>
      <Suspense fallback={<FallbackPartMesh part={part} result={result} meta={meta} />}>
        <Loaded meta={meta} part={part} result={result} />
      </Suspense>
    </ModelBoundary>
  );
}

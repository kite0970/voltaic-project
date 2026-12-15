import { WIRE_STYLES, createWireCurve } from './wire-geometry.js';
import { withBase } from './base-url.js';
import { createPickupGesture } from './pickup-gesture';
import { GLBModel } from './glb-model';
import { modelFor, terminalSpecs, contactMomentary, terminalColors, directControl, isLargeTogglePart } from './model-config';
import React, { Suspense, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Line, RoundedBox, Billboard, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { PCBAssembly } from './pcb-assembly';
import { ModelCalloutBadge } from './fitted-label';
import { VOLTAIC_TOKENS, formatCompactPartLabel } from './label-fit.js';
import { LAB_THEME } from './lab-theme.js';
import { getOpticalGlowTexture } from './lab-textures.js';

export const riskColors = {
  normal: VOLTAIC_TOKENS.ok,
  off: VOLTAIC_TOKENS.ink3,
  caution: VOLTAIC_TOKENS.flow,
  danger: VOLTAIC_TOKENS.warn,
  critical: VOLTAIC_TOKENS.danger,
};

export function Lead({ a, b, r = 0.013, color = '#c4cbd2' }) {
  const delta = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize());
  return (
    <mesh position={new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(0.5)} quaternion={q}>
      <cylinderGeometry args={[r, r, delta.length(), 10]} />
      <meshStandardMaterial color={color} metalness={0.88} roughness={0.22} envMapIntensity={1.25} />
    </mesh>
  );
}

export function ComponentModel({
  type,
  value = 9,
  current = 0,
  voltage = 0,
  circuit,
  result,
  label,
  partId,
  onTerminal,
  pending,
  hovered,
  modelId,
  part,
}) {
  const rotor = useRef();
  useFrame((_, dt) => {
    if (rotor.current) {
      rotor.current.rotation.x += dt * (result?.speedRpm !== undefined ? (result.speedRpm * Math.PI) / 30 * Math.sign(voltage) : Math.abs(voltage) * 5);
    }
  });
  if (modelFor(part || { type, modelId })) return <GLBModel part={part || { type, modelId, value }} result={result} />;
  return (
    <group>
      {type === 'pcb' && (
        <PCBAssembly circuit={circuit} result={result} label={label} partId={partId} onTerminal={onTerminal} pending={pending} hovered={hovered} />
      )}
      {type === 'battery' && (
        <>
          <RoundedBox args={[0.52, 0.53, 0.29]} position={[0, 0.27, 0]} radius={0.025}>
            <meshStandardMaterial color="#c9aa55" metalness={0.62} roughness={0.32} envMapIntensity={1.2} />
          </RoundedBox>
          <RoundedBox args={[0.53, 0.2, 0.3]} position={[0, 0.45, 0]} radius={0.015}>
            <meshStandardMaterial color="#1d2228" roughness={0.42} metalness={0.2} />
          </RoundedBox>
          <Text position={[0, 0.31, 0.152]} fontSize={0.09} color="#111110">
            {value}V
          </Text>
          <Text position={[0, 0.18, 0.152]} fontSize={0.047} color="#3d422e">
            ALKALINE
          </Text>
          {[-1, 1].map((s, i) => (
            <group key={s}>
              <mesh position={[s * 0.14, 0.57, 0]}>
                <cylinderGeometry args={[i ? 0.06 : 0.04, i ? 0.06 : 0.04, 0.055, 12]} />
                <meshStandardMaterial color="#d4d8dc" metalness={0.92} roughness={0.18} envMapIntensity={1.3} />
              </mesh>
              <Lead a={[s * 0.14, 0.57, 0]} b={[s * 0.43, 0.065, 0]} />
            </group>
          ))}
        </>
      )}
      {['resistor', 'diode'].includes(type) && (
        <>
          <Lead a={[-0.43, 0.065, 0]} b={[0.43, 0.065, 0]} />
          <mesh position={[0, 0.065, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[type === 'diode' ? 0.075 : 0.095, type === 'diode' ? 0.075 : 0.095, 0.43, 24]} />
            <meshStandardMaterial color={type === 'diode' ? '#22292d' : '#e4cfa6'} roughness={0.38} />
          </mesh>
          {(type === 'diode' ? [0.15] : [-0.14, -0.075, -0.01, 0.13]).map((x, i) => (
            <mesh key={x} position={[x, 0.065, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[type === 'diode' ? 0.077 : 0.098, type === 'diode' ? 0.077 : 0.098, 0.034, 24]} />
              <meshStandardMaterial color={type === 'diode' ? '#d6d9da' : ['#e1ba3b', '#733633', '#553a25', '#b99843'][i]} />
            </mesh>
          ))}
        </>
      )}
      {type === 'led' && (
        <>
          <Lead a={[-0.43, 0.065, 0]} b={[-0.07, 0.13, 0]} />
          <Lead a={[0.43, 0.065, 0]} b={[0.07, 0.13, 0]} />
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.2, 24]} />
            <meshPhysicalMaterial
              color={result?.failed ? '#532a2e' : '#ff263b'}
              transparent
              opacity={result?.failed ? 1 : 0.78}
              roughness={0.14}
              metalness={0.05}
              emissive="#ff182b"
              emissiveIntensity={result?.failed ? 0 : result?.brightness !== undefined ? 3 * Math.pow(result.brightness / 100, 0.65) : Math.min(4, current * 130)}
            />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <sphereGeometry args={[0.115, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial
              color={result?.failed ? '#532a2e' : '#ff263b'}
              transparent
              opacity={result?.failed ? 1 : 0.8}
              roughness={0.14}
              emissive="#ff253b"
              emissiveIntensity={result?.failed ? 0 : result?.brightness !== undefined ? 3 * Math.pow(result.brightness / 100, 0.65) : Math.min(4, current * 130)}
            />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.04, 24]} />
            <meshStandardMaterial color="#ae1830" />
          </mesh>
          {current > 1e-6 && (
            <pointLight
              position={[0, 0.4, 0]}
              color="#ff393c"
              intensity={result?.failed ? 0 : Math.min(0.8, ((result?.brightness ?? current * 5000) / 100) * 0.8)}
              distance={1.1}
            />
          )}
        </>
      )}
      {type === 'led' && !result?.failed && current > 1e-6 && (
        <Billboard position={[0, 0.31, 0]}>
          <mesh renderOrder={8}>
            <planeGeometry args={[0.85, 0.85]} />
            <shaderMaterial
              transparent
              depthWrite={false}
              depthTest={false}
              toneMapped={false}
              blending={THREE.AdditiveBlending}
              uniforms={{
                strength: { value: 0.25 + 0.75 * Math.pow(Math.max(0, Math.min(1, (result?.brightness ?? current * 5000) / 100)), 0.5) },
              }}
              vertexShader={'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'}
              fragmentShader={
                'varying vec2 vUv;uniform float strength;void main(){float d=length(vUv-.5)*2.;float a=pow(max(0.,1.-d),2.)*strength;gl_FragColor=vec4(1.,.10,.035,a*.85);}'
              }
            />
          </mesh>
          <mesh renderOrder={9}>
            <circleGeometry args={[0.055, 24]} />
            <meshBasicMaterial color="#ffe3b2" toneMapped={false} depthTest={false} />
          </mesh>
        </Billboard>
      )}
      {type === 'buzzer' && (
        <>
          <Lead a={[-0.43, 0.065, 0]} b={[-0.12, 0.07, 0]} />
          <Lead a={[0.43, 0.065, 0]} b={[0.12, 0.07, 0]} />
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.24, 32]} />
            <meshStandardMaterial color="#20252b" roughness={0.48} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.285, 0]}>
            <circleGeometry args={[0.065, 24]} />
            <meshBasicMaterial color={result?.sounding ? LAB_THEME.accent : '#0c0e11'} />
          </mesh>
          {result?.sounding &&
            [0, 1].map((i) => (
              <mesh key={i} position={[0, 0.3 + i * 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.22 + i * 0.07, 0.008, 8, 32]} />
                <meshBasicMaterial color={LAB_THEME.accent} transparent opacity={0.6 - i * 0.2} />
              </mesh>
            ))}
        </>
      )}
      {type === 'switch' && (
        <>
          <RoundedBox args={[0.43, 0.2, 0.31]} position={[0, 0.1, 0]} radius={0.02}>
            <meshStandardMaterial color="#1d2228" roughness={0.45} />
          </RoundedBox>
          <RoundedBox args={[0.31, 0.09, 0.23]} position={[0, 0.23, 0]} rotation={[0, 0, value ? -0.22 : 0.22]} radius={0.025}>
            <meshStandardMaterial color="#d93636" roughness={0.35} />
          </RoundedBox>
          <Text position={[0, 0.285, 0.01]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.065} color="white">
            {value ? 'I' : 'O'}
          </Text>
          <Lead a={[-0.43, 0.065, 0]} b={[0.43, 0.065, 0]} />
        </>
      )}
      {['motor', 'generator'].includes(type) && (
        <>
          <mesh position={[0, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.18, 0.18, 0.42, 32]} />
            <meshStandardMaterial color="#b8c0c6" metalness={0.88} roughness={0.22} envMapIntensity={1.25} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.22, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.16, 0.16, 0.04, 24]} />
              <meshStandardMaterial color={s < 0 ? '#2b3138' : '#e0bc55'} roughness={0.4} metalness={0.4} />
            </mesh>
          ))}
          <Lead a={[-0.43, 0.065, 0]} b={[-0.2, 0.14, -0.09]} />
          <Lead a={[0.43, 0.065, 0]} b={[-0.2, 0.14, 0.09]} />
          <group ref={rotor} position={[0.31, 0.18, 0]}>
            <Lead a={[-0.07, 0, 0]} b={[0.08, 0, 0]} r={0.025} />
            <mesh position={[0.08, 0, 0]}>
              <boxGeometry args={[0.035, 0.43, 0.055]} />
              <meshStandardMaterial color={type === 'generator' ? '#d3a25a' : '#4a67c7'} metalness={0.35} roughness={0.35} />
            </mesh>
          </group>
        </>
      )}
      {type === 'potentiometer' && (
        <>
          <RoundedBox args={[0.42, 0.045, 0.35]} position={[0, 0.035, 0]} radius={0.02}>
            <meshStandardMaterial color="#aa6f32" roughness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.15, 24]} />
            <meshStandardMaterial color="#b3b8ba" metalness={0.78} roughness={0.26} envMapIntensity={1.2} />
          </mesh>
          <mesh position={[0, 0.27, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.2, 20]} />
            <meshStandardMaterial color="#d2d6d9" metalness={0.88} roughness={0.2} envMapIntensity={1.3} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} position={[Math.cos((i * Math.PI) / 6) * 0.071, 0.27, Math.sin((i * Math.PI) / 6) * 0.071]}>
              <boxGeometry args={[0.01, 0.19, 0.01]} />
              <meshStandardMaterial color="#737d84" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
          <Lead a={[-0.43, 0.065, 0]} b={[-0.16, 0.035, 0.15]} />
          <Lead a={[0.43, 0.065, 0]} b={[0, 0.035, 0.15]} />
        </>
      )}
      {(type === 'lamp' || type === 'pilotLamp') && (
        <>
          <RoundedBox args={[0.78, 0.14, 0.54]} position={[0, 0.07, 0]} radius={0.03}>
            <meshStandardMaterial color="#1f242c" roughness={0.55} metalness={0.18} />
          </RoundedBox>
          <mesh position={[0, 0.23, 0]}>
            <cylinderGeometry args={[0.16, 0.18, 0.19, 24]} />
            <meshStandardMaterial color="#c8a246" metalness={0.84} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[type === 'pilotLamp' ? 0.17 : 0.23, 24, 18]} />
            <meshPhysicalMaterial
              color={type === 'pilotLamp' ? '#22c55e' : '#f4f7fb'}
              transparent
              opacity={type === 'pilotLamp' ? 0.85 : 0.42}
              roughness={0.14}
              metalness={0.05}
              emissive={type === 'pilotLamp' ? '#4ade80' : '#ffdd7a'}
              emissiveIntensity={result?.failed ? 0 : result?.brightness ? Math.pow(Math.min(100, result.brightness) / 100, 0.55) * 3.8 : 0}
            />
          </mesh>
          <Lead a={[-0.43, 0.065, 0]} b={[-0.31, 0.15, 0]} />
          <Lead a={[0.43, 0.065, 0]} b={[0.31, 0.15, 0]} />
        </>
      )}
    </group>
  );
}

export function Terminal({ id, position, pending, hovered, guided = false, guideNumber = 0, guideLock = false, enabled = true, connected = true, onTerminal, compact = false, largeToggle = false }) {
  const [localHover, LH] = useState(false);
  const active = pending === id;
  const near = hovered === id || localHover || guided;
  const color = terminalColors[Number(id.split(':').at(-1)) % terminalColors.length];
  const sphereRadius = largeToggle ? (near || active ? 0.095 : 0.082) : compact ? (near || active ? 0.052 : 0.04) : 0.068;
  const ringRadius = largeToggle ? (near || active ? 0.15 : 0.125) : compact ? (near || active ? 0.082 : 0.064) : near ? 0.13 : 0.092;
  const ringTube = largeToggle ? 0.018 : compact ? 0.009 : 0.009;
  const colliderRadius = largeToggle ? (guideLock && guided ? 0.19 : 0.165) : guideLock && guided ? 0.12 : compact ? 0.1 : 0.12;
  return (
    <group
      position={position}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!enabled) return;
        LH(true);
      }}
      onPointerOut={() => LH(false)}
      userData={{ xrAction: { kind: 'terminal', id } }}
      onClick={(e) => {
        e.stopPropagation();
        if (enabled) onTerminal(id);
      }}
    >
      <mesh renderOrder={compact || largeToggle ? 10 : 0} raycast={enabled ? undefined : () => null}>
        <sphereGeometry args={[sphereRadius, 16, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} depthTest={!(compact || largeToggle)} />
      </mesh>
      {(largeToggle || !compact || near || active) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={largeToggle ? 11 : 0} raycast={enabled ? undefined : () => null}>
          <torusGeometry args={[ringRadius, ringTube, 8, 24]} />
          <meshBasicMaterial
            color={active || near ? LAB_THEME.accent : connected ? LAB_THEME.ok : largeToggle ? color : '#8997a6'}
            toneMapped={false}
            depthTest={!largeToggle}
          />
        </mesh>
      )}
      <mesh userData={{ terminalCollider: true }} raycast={enabled ? undefined : () => null}>
        <sphereGeometry args={[colliderRadius, 12, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {guided && (guideNumber === 1 || guideNumber === 2) && (
        <Billboard position={[guideNumber === 1 ? -0.07 : 0.07, largeToggle ? 0.22 : 0.16, 0]} raycast={() => null}>
          <mesh renderOrder={42} raycast={() => null}>
            <circleGeometry args={[largeToggle ? 0.088 : 0.062, 20]} />
            <meshBasicMaterial color="#ffd400" toneMapped={false} depthTest={false} />
          </mesh>
          <Text position={[0, 0, 0.004]} fontSize={largeToggle ? 0.105 : 0.072} color="#282100" depthTest={false} renderOrder={43} raycast={() => null}>
            {guideNumber}
          </Text>
        </Billboard>
      )}
    </group>
  );
}

export function Part({
  part,
  selected,
  grabbed,
  result,
  pending,
  hovered,
  onSelect,
  onBodyClick,
  onToggleSwitch,
  onTerminal,
  onMove,
  onBeginMove,
  onEndMove,
  onMomentary,
  onAdjust,
  tool,
  flash,
  labelColor = '#dce8e9',
  guidedTerminals = [],
  guidedOnly = false,
  connectedTerminals = [],
}) {
  const overlay = useRef();
  const press = useRef(null);
  const pickup = useRef(createPickupGesture());
  useFrame(({ clock }) => {
    if (overlay.current) {
      const risk = result?.risk;
      overlay.current.material.opacity = ['critical', 'danger'].includes(risk)
        ? 0.65 + Math.sin(clock.elapsedTime * 7) * 0.25
        : selected || grabbed || flash
          ? 0.85
          : 0.42;
    }
  });
  const risk = result?.risk || 'off';
  const color = flash || riskColors[risk];
  return (
    <group
      position={part.pos}
      rotation={[0, part.rotation || 0, 0]}
      userData={{ xrAction: { kind: 'part', id: part.id } }}
      onClick={(e) => {
        e.stopPropagation();
        const moved = !!press.current?.moved || (e.delta || 0) >= 5;
        press.current = null;
        if (onBodyClick) onBodyClick(part.id, moved);
        else if (!moved) {
          onSelect(part.id);
          if (part.type === 'switch' && tool !== 'delete') onToggleSwitch?.(part.id);
        }
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (contactMomentary(part) && tool !== 'delete' && !e.shiftKey) {
          e.stopPropagation();
          e.target.setPointerCapture(e.pointerId);
          onMomentary?.(part.id, true);
          return;
        }
        const armed = tool === 'move' && pickup.current.press(part.id, performance.now());
        press.current = { x: e.clientX, y: e.clientY, moved: false, armed };
        if (armed) {
          e.target.setPointerCapture(e.pointerId);
          onBeginMove(part.id);
        }
      }}
      onPointerCancel={(e) => {
        e.stopPropagation();
        if (contactMomentary(part)) onMomentary?.(part.id, false);
        if (press.current?.armed) {
          onEndMove(part.id);
          if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
        }
        press.current = null;
        pickup.current.reset();
      }}
      onPointerUp={(e) => {
        if (contactMomentary(part) && !press.current) {
          e.stopPropagation();
          onMomentary?.(part.id, false);
          if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
          return;
        }
        e.stopPropagation();
        if (press.current?.armed) {
          if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
          onEndMove(part.id);
        }
      }}
      onWheel={(e) => {
        if (part.type === 'potentiometer') {
          e.stopPropagation();
          onAdjust?.(part.id, e.deltaY < 0 ? 50 : -50);
        }
      }}
      onPointerMove={(e) => {
        if (contactMomentary(part) && !press.current) return;
        if (tool === 'move' && e.buttons && press.current?.armed && e.target.hasPointerCapture(e.pointerId)) {
          e.stopPropagation();
          if (press.current && !press.current.moved && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) < 5) return;
          if (press.current) press.current.moved = true;
          onMove(part.id, e.ray);
        }
      }}
    >
      <mesh raycast={tool === 'wire' && !directControl(part) ? () => null : undefined} position={[0, part.type === 'pcb' ? 0 : 0.25, 0]}>
        <boxGeometry args={part.type === 'pcb' ? [2.3, 0.07, 1.6] : [0.58, 0.55, 0.32]} />
        <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
      </mesh>
      <ComponentModel
        part={{ ...part, wireView: tool === 'wire' && !directControl(part) }}
        modelId={part.modelId}
        type={part.type}
        circuit={part.circuit}
        partId={part.id}
        onTerminal={onTerminal}
        pending={pending}
        hovered={hovered}
        label={part.label}
        result={result}
        value={part.value}
        current={result?.i || 0}
        voltage={result?.v || 0}
      />
      {terminalSpecs(part).map((pin, i) => (
        <Terminal
          key={i}
          id={part.id + ':' + i}
          compact={!!modelFor(part)}
          largeToggle={isLargeTogglePart(part)}
          position={pin.position}
          pending={pending}
          hovered={hovered}
          guideLock={guidedOnly}
          enabled={!guidedOnly || guidedTerminals.includes(part.id + ':' + i)}
          connected={connectedTerminals.includes(part.id + ':' + i)}
          guided={guidedTerminals.includes(part.id + ':' + i)}
          guideNumber={guidedOnly ? (guidedTerminals.indexOf(part.id + ':' + i) + 1) : 0}
          onTerminal={onTerminal}
        />
      ))}
      {/* Grounded contact shadow disc + slim precision status ring */}
      {part.type !== 'pcb' && (
        <mesh position={[0, -0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <circleGeometry args={[0.42, 32]} />
          <meshBasicMaterial color="#0b0d10" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}
      <mesh
        ref={overlay}
        position={[0, part.type === 'pcb' ? 0.005 : -0.01, 0]}
        rotation={part.type === 'pcb' ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        {part.type === 'pcb' ? <boxGeometry args={[2.45, 0.08, 1.72]} /> : <ringGeometry args={[0.485, 0.505, 48]} />}
        <meshBasicMaterial color={color} transparent opacity={0.45} wireframe={part.type === 'pcb'} side={THREE.DoubleSide} />
      </mesh>
      {(selected || grabbed) && (
        <mesh position={[0, -0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          {part.type === 'pcb' ? <ringGeometry args={[1.48, 1.51, 48]} /> : <ringGeometry args={[0.535, 0.56, 48]} />}
          <meshBasicMaterial color={grabbed ? '#38bdf8' : LAB_THEME.accent} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      )}
      {(() => {
        const meta = modelFor(part);
        const modelW = meta?.size?.[0] || 0.6;
        const modelH = meta?.size?.[1] || 0.45;
        const expanded = selected || grabbed || ['danger', 'critical'].includes(risk) || result?.failed;
        const fullTitle = `${part.name} · ${
          part.type === 'pcb'
            ? `${part.circuit.parts.length}개 부품`
            : part.type === 'switch'
              ? part.value
                ? 'ON · 눌러서 끄기'
                : 'OFF · 눌러서 켜기'
              : part.value + part.unit
        }`;
        const title = expanded ? fullTitle : formatCompactPartLabel(part);
        const sub = `${result?.failed ? '고장 · 교체 필요 ' : ['danger', 'critical'].includes(risk) ? '⚠ ' : ''}${Math.abs(
          (result?.i || 0) * 1000
        ).toFixed(1)} mA · ${Math.abs(result?.v || 0).toFixed(2)} V`;
        const badgeStatus =
          result?.failed || risk === 'critical' ? 'critical' : risk === 'danger' || risk === 'caution' ? 'warn' : risk === 'normal' ? 'ok' : 'normal';
        return (
          <ModelCalloutBadge
            title={title}
            subtitle={sub}
            anchorY={Math.max(0.36, modelH)}
            clearance={0.2}
            modelWidth={modelW}
            expanded={expanded}
            tone="light"
            status={badgeStatus}
            showLeader={modelW < 0.52 || expanded}
          />
        );
      })()}
    </group>
  );
}

export { WIRE_STYLES } from './wire-geometry.js';

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Preserves existing screen-space <Line> geometry while upgrading live current flow
 * into oriented luminous energy-pulse capsules + soft additive glow halos.
 */
export function Wire({
  points,
  current = 0,
  color,
  style = 'control',
  flowVisible = true,
  onDelete,
  active = false,
  interactionAction,
  hitWidth = 12,
  straight = false,
  singleConnection = false,
  laneIndex = 0,
  obstacles = [],
  curveOverride,
}) {
  const pulses = useRef([]);
  const halos = useRef([]);
  const arrows = useRef([]);
  const glowTex = useMemo(() => getOpticalGlowTexture(), []);
  const curve = useMemo(
    () =>
      curveOverride === false
        ? null
        : curveOverride || createWireCurve(points, { style, straight, singleConnection: singleConnection || active, laneIndex, obstacles }),
    [curveOverride, JSON.stringify(points), style, straight, singleConnection, active, laneIndex, JSON.stringify(obstacles)]
  );
  const spec = WIRE_STYLES[style] || WIRE_STYLES.control;
  const sampled = useMemo(() => curve?.getPoints(200) || [], [curve]);
  const absCurrent = Math.abs(current);
  const count = Math.min(10, Math.max(2, Math.ceil(absCurrent * 220)));
  const moving = !!curve && flowVisible && absCurrent > 1e-7 && !active;
  const intensity = Math.min(1, Math.pow(absCurrent / 0.08, 0.55));

  useFrame(({ clock }) => {
    if (!moving || !curve) return;
    const sign = current < 0 ? -1 : 1;
    const speed = Math.min(1.45, Math.max(0.14, absCurrent * 10.5));
    const tBase = sign * clock.elapsedTime * speed;
    const tangent = new THREE.Vector3();
    const pos = new THREE.Vector3();

    pulses.current.forEach((mesh, i) => {
      if (!mesh) return;
      const t = ((tBase + i / count) % 1 + 1) % 1;
      curve.getPoint(t, pos);
      curve.getTangent(t, tangent).multiplyScalar(sign).normalize();
      mesh.position.copy(pos);
      mesh.quaternion.setFromUnitVectors(UP_AXIS, tangent);
      const shimmer = 0.85 + 0.25 * Math.sin(clock.elapsedTime * 6 + i * 1.4);
      mesh.scale.set(0.9 + intensity * 0.25, (0.9 + intensity * 0.5) * shimmer, 0.9 + intensity * 0.25);

      const halo = halos.current[i];
      if (halo) {
        halo.position.copy(pos);
        const hs = (0.11 + intensity * 0.08) * shimmer;
        halo.scale.set(hs, hs, 1);
      }
    });

    arrows.current.forEach((mesh, i) => {
      if (!mesh) return;
      const t = ((tBase + i / 3 + 0.14) % 1 + 1) % 1;
      curve.getPoint(t, pos);
      curve.getTangent(t, tangent).multiplyScalar(sign).normalize();
      mesh.position.copy(pos);
      mesh.quaternion.setFromUnitVectors(UP_AXIS, tangent);
    });
  });

  if (!curve) return null;

  // Guides keep their existing colors; physical wires always use the KEC fixed palette.
  return (
    <group
      userData={{ xrAction: !active && onDelete ? { kind: 'wire', run: onDelete, ...interactionAction } : undefined }}
      onClick={(e) => {
        if (onDelete) {
          e.stopPropagation();
          onDelete();
        }
      }}
    >
      {onDelete && <Line points={sampled} lineWidth={Math.max(hitWidth, 12)} transparent opacity={0} depthWrite={false} colorWrite={false} />}
      <Line points={sampled} color={active && color ? color : spec.color} lineWidth={spec.width} toneMapped={false} raycast={active || !onDelete ? () => null : undefined} />
      {style === 'pe' && !active && (
        <Line points={sampled} color={spec.stripe} lineWidth={1.1} dashed dashSize={0.09} gapSize={0.08} toneMapped={false} raycast={() => null} />
      )}
      {moving &&
        Array.from({ length: count }, (_, i) => (
          <React.Fragment key={i}>
            <mesh raycast={() => null} ref={(x) => (pulses.current[i] = x)}>
              <capsuleGeometry args={[0.015, 0.048, 4, 8]} />
              <meshBasicMaterial color={LAB_THEME.accent} toneMapped={false} />
            </mesh>
            <Billboard ref={(x) => (halos.current[i] = x)}>
              <mesh raycast={() => null} renderOrder={7}>
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial
                  map={glowTex}
                  color="#fde047"
                  transparent
                  opacity={0.45 + intensity * 0.35}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                  depthWrite={false}
                />
              </mesh>
            </Billboard>
          </React.Fragment>
        ))}
      {moving &&
        [0, 1, 2].map((i) => (
          <mesh raycast={() => null} key={'arr-' + i} ref={(x) => (arrows.current[i] = x)}>
            <coneGeometry args={[0.028, 0.075, 8]} />
            <meshBasicMaterial color="#fef08a" toneMapped={false} />
          </mesh>
        ))}
    </group>
  );
}

const HARNESS_CLIP_GLB_URL = withBase('/models_vr_props/cable_harness_clip.glb');
const DRACO_PATH = withBase('/draco/');
useGLTF.preload(HARNESS_CLIP_GLB_URL, DRACO_PATH);

function CableHarnessClipsGLB({ clips }) {
  const { scene } = useGLTF(HARNESS_CLIP_GLB_URL, DRACO_PATH);
  const clones = useMemo(
    () =>
      clips.map(() => {
        const root = scene.clone(true);
        root.traverse((o) => {
          o.raycast = () => null;
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        return root;
      }),
    [scene, clips.length]
  );

  return (
    <group raycast={() => null}>
      {clips.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]} rotation={[0, c.yaw, 0]} raycast={() => null}>
          <primitive object={clones[idx]} />
        </group>
      ))}
    </group>
  );
}

/**
 * Minimalist Volume. 1 workbench cable-management clips (GLB: cable_harness_clip.glb)
 * placed along straight dressed trunks without blocking raycasts.
 */
export function CableHarnessClips({ clips = [] }) {
  if (!clips.length) return null;
  return (
    <Suspense fallback={null}>
      <CableHarnessClipsGLB clips={clips} />
    </Suspense>
  );
}

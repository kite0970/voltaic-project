import { lockWidgetBanks } from './smart-lock-widget.js';
import { SmartLockWidgetPreview } from './smart-lock-widget-preview';
import { TrashBin } from './trash-bin';
import { worktop, tableLayout, tableAnchor, guideDisplayPosition, guideTabletPosition, guideTabletRotation, guidePromptPosition, partsWidgetPose, workspaceDropZone } from './workspace-config.js';
import { useThree } from '@react-three/fiber';
import { BasicPartSettings } from './basic-collection-ui';
import { shelfBanks, shelfSlot, widgetPageSize } from './shelves';
import { modelRegistry, terminalSpecs } from './model-config';
import React, { Suspense, useLayoutEffect, useMemo, useRef, useState, useEffect } from 'react';
import { Text, RoundedBox, Line, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SpatialButton } from './xr';
import { ComponentModel, Terminal, riskColors } from './components';
import { catalog } from './engine';
import { breadboardHoles, nearestBreadboardHole } from './breadboard';
import { VRPropModel } from './vr-props.jsx';
import { SurfaceFittedText } from './fitted-label.jsx';
import { LAB_THEME, calibratePBRMaterial } from './lab-theme.js';
import { withBase } from './base-url.js';

const DRACO_PATH = withBase('/draco/');
const SLIM_MONITOR_GLB_URL = withBase('/models_vr_props/lab_monitor_slim.glb');
useGLTF.preload(SLIM_MONITOR_GLB_URL, DRACO_PATH);

function SlimMonitorFrameGLB({ floorY, baseH, pillarH }) {
  const { scene } = useGLTF(SLIM_MONITOR_GLB_URL, DRACO_PATH);
  const { clone, pillar, base } = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map((m) => {
        const c = m?.clone?.() || m;
        if (c && !/PowerLED/i.test(c.name)) calibratePBRMaterial(c);
        return c;
      });
      o.material = cloned.length === 1 ? cloned[0] : cloned;
    });
    return {
      clone: root,
      pillar: root.getObjectByName('Stand_Pillar'),
      base: root.getObjectByName('Stand_Base'),
    };
  }, [scene]);

  useEffect(() => {
    if (pillar) {
      pillar.scale.set(1, pillarH, 1);
      pillar.position.y = floorY + baseH + pillarH / 2;
    }
    if (base) {
      base.position.y = floorY + baseH / 2;
    }
  }, [pillar, base, floorY, baseH, pillarH]);

  return <primitive object={clone} />;
}
import { getESDMatTexture } from './lab-textures.js';
import { LabArchitecture, TeleportPad } from './lab-architecture.jsx';
import { ModernLabChair } from './lab-chair.jsx';

const Box = ({ size, pos = [0, 0, 0], color = '#c5cdd0', roughness = 0.82, metalness = 0.05, ...props }) => (
  <mesh position={pos} {...props}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
  </mesh>
);

export const supplyPart = (activeTable = 'practice') => ({
  id: 'bench-supply',
  type: 'supply',
  value: 3,
  currentLimit: 0.1,
  internalResistance: 0.2,
  enabled: true,
  pos: [...tableLayout(activeTable).supply],
  rotation: 0,
});
export const equipmentDefaults = Object.freeze(Object.fromEntries(['practice', 'basic'].map((activeTable) => {
  const layout = tableLayout(activeTable);
  return [activeTable, {
    tablet: guideTabletPosition(activeTable),
    meter: [...layout.meter],
    redProbe: [...layout.redProbe],
    blackProbe: [...layout.blackProbe],
  }];
})));
export const dropZone = workspaceDropZone;

export function LabRoom({ height = 0.82, hasSmartDoor = false, onNavigate }) {
  const esdTex = useMemo(() => getESDMatTexture(), []);
  return (
    <group>
      <LabArchitecture hasSmartDoor={hasSmartDoor} />

      {/* Main ESD Precision Workbench + Anti-Static Work Mat */}
      <VRPropModel file="vr_workbench_main" position={[0, 0, -1.25]} />
      <mesh position={[0, 0.831, -1.23]} receiveShadow raycast={() => null}>
        <boxGeometry args={[2.68, 0.003, 1.32]} />
        <meshStandardMaterial map={esdTex} roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Existing small right bench is reserved for basic circuit lessons. */}
      <group position={[tableAnchor('basic').x, 0, tableAnchor('basic').z]}>
        <VRPropModel file="vr_workbench_test" />
        <mesh position={[0, 0.827, 0]} receiveShadow raycast={() => null}>
          <boxGeometry args={[0.98, 0.003, 1.32]} />
          <meshStandardMaterial color="#e4e7ea" roughness={0.62} metalness={0.08} />
        </mesh>
        <SurfaceFittedText
          text="기초 회로 학습"
          position={[0, height + 0.055, 0.58]}
          rotation={[-Math.PI / 2, 0, 0]}
          modelWidth={0.96}
          baseFontSize={0.065}
          minFontSize={0.04}
          maxLines={1}
          tone="light"
          backplate
        />
      </group>

      {/* Ergonomic Lab Drafting Chair (Volume. 1 Warm Lemon 3D Air-Mesh + Chrome) */}
      <ModernLabChair position={[0, 0, 0.38]} />

      {/* Modern Volume. 1 Floor Teleport Pads */}
      {[
        ['작업대', [0, 0, 0.95], [tableAnchor('practice').x, 0.95, tableAnchor('practice').z]],
        ['부품 위젯', [1.6, 0, 0.95]],
        ['테스트존', [tableAnchor('basic').x, 0, 0.15], [tableAnchor('basic').x, 0.95, tableAnchor('basic').z]],
      ].map(([label, pos, target]) => (
        <TeleportPad key={label} label={label} position={pos} target={target} onNavigate={onNavigate} />
      ))}
    </group>
  );
}

export function Breadboard({ enabled, pending, hovered, onTerminal, activeTable = 'practice' }) {
  const ref = useRef();
  const layout = tableLayout(activeTable);
  const holes = useMemo(() => breadboardHoles.filter((h) => {
    if (activeTable !== 'basic') return true;
    const match = h.id.match(/-(\d+):/);
    return match && Number(match[1]) >= layout.boardColumns[0] && Number(match[1]) <= layout.boardColumns[1];
  }), [activeTable, layout]);
  useLayoutEffect(() => {
    if (!enabled || !ref.current) return;
    const dummy = new THREE.Object3D();
    holes.forEach((h, i) => {
      dummy.position.set(h.x, h.y, h.z);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [enabled, holes]);
  if (!enabled) return null;
  const highlight = holes.find((h) => h.id === (hovered || pending));
  const [firstCol, lastCol] = layout.boardColumns;
  const firstX = (firstCol - 15.5) * 0.15;
  const lastX = (lastCol - 15.5) * 0.15;
  return (
    <group>
      {/* Brushed aluminum base plate under breadboard */}
      <RoundedBox args={[layout.boardWidth + 0.1, 0.024, layout.boardDepth + 0.1]} position={[0, -0.02, 0.35]} radius={0.012} receiveShadow>
        <meshStandardMaterial color="#30363e" roughness={0.42} metalness={0.68} />
      </RoundedBox>
      {/* Matte warm-ivory ABS breadboard body */}
      <RoundedBox args={[layout.boardWidth, 0.08, layout.boardDepth]} position={[0, 0.015, 0.35]} radius={0.024} receiveShadow>
        <meshStandardMaterial color="#f3f2ec" roughness={0.78} metalness={0.02} />
      </RoundedBox>
      {/* Center DIP IC trench */}
      <Box size={[layout.boardWidth - 0.3, 0.016, 0.12]} pos={[0, 0.06, 0.35]} color="#d4d5cf" roughness={0.85} />
      {/* Instanced metallic spring-clip tie points */}
      <instancedMesh ref={ref} args={[null, null, holes.length]} raycast={() => null}>
        <cylinderGeometry args={[0.023, 0.023, 0.012, 8]} />
        <meshStandardMaterial color="#4b5563" metalness={0.75} roughness={0.35} />
      </instancedMesh>
      {/* KEC Power Bus Lines (+ Red / - Blue) */}
      {[-1.18, -1.02, 1.72, 1.88].map((z, i) => (
        <Line
          key={i}
          points={[
            [firstX, 0.066, z],
            [lastX, 0.066, z],
          ]}
          color={i % 2 ? '#2563eb' : '#ef4444'}
          lineWidth={1.6}
        />
      ))}
      {Array.from({ length: lastCol - firstCol + 1 }, (_, i) => {
        const col = firstCol + i;
        return (
        <Text
          key={col}
          raycast={() => null}
          position={[(col - 15.5) * 0.15, 0.07, -0.65]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.055}
          color={LAB_THEME.ink3}
        >
          {col}
        </Text>
      )})}
      {'abcdefghij'.split('').map((l, i) => (
        <Text
          key={l}
          raycast={() => null}
          position={[firstX - 0.08, 0.07, [-0.85, -0.7, -0.55, -0.4, -0.25, 0.25, 0.4, 0.55, 0.7, 0.85][i] + 0.35]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.07}
          color={LAB_THEME.ink3}
        >
          {l}
        </Text>
      ))}
      <mesh
        position={[0, 0.073, 0.35]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ xrAction: { kind: 'breadboard' } }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          const local = e.object.parent.worldToLocal(e.point.clone());
          const h = nearestBreadboardHole(local, 0.095, holes);
          if (h) onTerminal(h.id);
        }}
      >
        <planeGeometry args={[layout.boardWidth - 0.04, layout.boardDepth - 0.04]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {highlight && (
        <mesh position={[highlight.x, 0.08, highlight.z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[0.042, 0.075, 20]} />
          <meshBasicMaterial color={LAB_THEME.accent} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function LabButton(props) {
  return <SpatialButton {...props} fontSize={0.065} />;
}

function MonitorButton(props) {
  return <SpatialButton height={0.21} fontSize={0.13} {...props} />;
}

function Station({ id, position, api, world, children }) {
  return (
    <group
      position={position}
      userData={{ xrAction: { kind: 'equipment', id } }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (api.current.tool === 'move') e.target.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (api.current.tool === 'move' && e.buttons && e.target.hasPointerCapture(e.pointerId)) {
          e.stopPropagation();
          const hit = e.ray.intersectPlane(
            new THREE.Plane(new THREE.Vector3(0, 1, 0), -(world.current.position.y + position[1] * 0.32)),
            new THREE.Vector3()
          );
          if (hit) api.current.moveEquipment(id, world.current.worldToLocal(hit).toArray());
        }
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (e.target.hasPointerCapture(e.pointerId)) {
          e.target.releasePointerCapture(e.pointerId);
          api.current.endEquipment(id);
        }
      }}
    >
      {children}
    </group>
  );
}

function FixedTablet({ position, rotation = [0, 0.34, 0], api, children }) {
  const ref = useRef();
  const { camera } = useThree();
  const expanded = api.current.tabletExpanded;
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    if (!expanded) {
      g.position.set(...position);
      g.rotation.set(...rotation);
      g.scale.setScalar(1);
      return;
    }
    camera.updateWorldMatrix(true, false);
    g.parent.updateWorldMatrix(true, false);
    const point = new THREE.Vector3(0, 0, -1.18).applyMatrix4(camera.matrixWorld);
    const q = camera.getWorldQuaternion(new THREE.Quaternion());
    const m = new THREE.Matrix4().compose(point, q, new THREE.Vector3(0.48, 0.48, 0.48));
    m.premultiply(g.parent.matrixWorld.clone().invert());
    m.decompose(g.position, g.quaternion, g.scale);
    g.updateMatrixWorld(true);
  }, [expanded, camera, position[0], position[1], position[2], rotation[0], rotation[1], rotation[2]]);
  return (
    <group
      ref={ref}
      position={position}
      rotation={rotation}
      userData={{ xrAction: { kind: 'command', run: () => api.current.openTablet() } }}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if ((e.delta || 0) < 5) api.current.openTablet();
      }}
    >
      {children}
      <SpatialButton
        label={expanded ? '닫기' : '크게'}
        position={[0.82, -0.62, 0.14]}
        width={0.3}
        height={0.1}
        fontSize={0.05}
        color={expanded ? LAB_THEME.ink : LAB_THEME.accent}
        textColor={expanded ? '#ffffff' : LAB_THEME.ink}
        onClick={() => (expanded ? api.current.closeTablet() : api.current.openTablet())}
      />
    </group>
  );
}

function Dial({ kind, position, api }) {
  const drag = useRef(null);
  return (
    <group
      position={position}
      userData={{ xrAction: { kind: 'dial', id: kind } }}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.target.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, moved: false };
      }}
      onPointerMove={(e) => {
        if (!drag.current || !e.buttons) return;
        e.stopPropagation();
        const delta = e.clientX - drag.current.x;
        if (Math.abs(delta) >= 7) {
          drag.current.moved = true;
          api.current.adjustSupply(kind === 'voltage' ? Math.sign(delta) * 0.5 : 0, kind === 'current' ? Math.sign(delta) * 0.025 : 0);
          drag.current.x = e.clientX;
        }
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
        if (drag.current && !drag.current.moved) api.current.adjustSupply(kind === 'voltage' ? 0.5 : 0, kind === 'current' ? 0.025 : 0);
        drag.current = null;
      }}
      onWheel={(e) => {
        e.stopPropagation();
        const sign = e.deltaY < 0 ? 1 : -1;
        api.current.adjustSupply(kind === 'voltage' ? sign * 0.5 : 0, kind === 'current' ? sign * 0.025 : 0);
      }}
    >
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.115, 0.115, 0.12, 20]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      <Text
        position={[0, -0.125, 0.01]}
        fontSize={0.058}
        maxWidth={0.42}
        textAlign="center"
        color={LAB_THEME.ink}
        outlineWidth={0.003}
        outlineColor="#ffffff"
        raycast={() => null}
      >
        {kind === 'voltage' ? '전압 V' : '전류 제한 I'}
      </Text>
    </group>
  );
}

export function LabStations({
  centerPanelVisible = true,
  api,
  world,
  height,
  equipment,
  result,
  on,
  learning,
  history,
  notice,
  meterMode,
  reading,
  probeText,
  probes,
  libraryOpen,
  library,
  basicContent,
  schematic,
  showSchematic,
  worldScale = 0.32,
  worldY = height,
}) {
  const [page, Page] = useState(0);
  const activeTable = api.current.activeTable || 'practice';
  useEffect(() => {
    if (learning.open) Page(0);
  }, [learning.active, learning.open]);
  const supply = api.current.data.parts.find((p) => p.type === 'supply') || supplyPart(activeTable);
  const s = result.supplyModes?.[supply.id];
  const mode = s?.mode || 'OFF';
  const steps = [
    ['전원 차단 후 시작', !!learning.active],
    ['필요한 부품 준비', !!learning.active && !learning.analysis?.missing.length],
    ['고스트 위치에 배치', !!learning.active && !learning.analysis?.unplaced.length],
    ['회로 연결', !!learning.analysis?.correct],
    ['전원 공급', on],
    ['측정기 사용', probes.length === 2 || !!api.current.data.currentMeasurement],
    ['실험 목표 달성', learning.success],
  ];

  return (
    <group>
      {/* Modular Parts Widget */}
      <PartsWidget height={height} api={api} />
      <TrashBin height={worldY} api={api} activeTable={activeTable} worldScale={worldScale} />

      {/* Bench DC Power Supply */}
      <group visible={!api.current.data.smartLock} position={supply.pos}>
        <VRPropModel
          file="vr_bench_power_supply"
          scale={0.003125}
          voltage={s?.voltage || supply.value}
          current={supply.currentLimit}
        />
        <Text position={[-0.3, 0.8, 0.545]} fontSize={0.145} maxWidth={0.92} textAlign="center" color="#e2f5e9">
          {(s?.voltage || 0).toFixed(2)} V
        </Text>
        <Text position={[-0.3, 0.66, 0.545]} fontSize={0.118} maxWidth={0.92} textAlign="center" color="#f7f249">
          {((s?.current || 0) * 1000).toFixed(1)} mA
        </Text>
        <Text
          position={[0.588, 0.784, 0.545]}
          fontSize={0.115}
          maxWidth={0.42}
          textAlign="center"
          color={mode === 'CC' ? LAB_THEME.warn : mode === 'CV' ? LAB_THEME.ok : LAB_THEME.inkDisabled}
        >
          {mode}
        </Text>
        <SurfaceFittedText
          text="DC 전원 공급 장치 · 0–12V"
          compactText="DC 전원 · 0–12V"
          position={[0, 1.36, 0]}
          modelWidth={1.85}
          baseFontSize={0.115}
          minFontSize={0.07}
          maxLines={1}
          tone="light"
          backplate
        />
        <Dial kind="voltage" position={[-0.3, 0.4, 0.56]} api={api} />
        <Dial kind="current" position={[0.25, 0.4, 0.56]} api={api} />
        <LabButton
          label={on && supply.enabled !== false ? '출력 OFF' : '출력 ON'}
          position={[0.66, 0.44, 0.545]}
          width={0.44}
          color={on && supply.enabled !== false ? LAB_THEME.ok : LAB_THEME.bezelLight}
          onClick={() => api.current.toggleSupply()}
        />
        <Text
          position={[0, 0.22, 0.528]}
          fontSize={0.066}
          maxWidth={0.82}
          textAlign="center"
          color={LAB_THEME.ink}
          raycast={() => null}
        >
          설정 {supply.value.toFixed(1)}V · 제한 {(supply.currentLimit * 1000).toFixed(0)}mA
        </Text>
        {[0, 1].map((i) => (
          <Terminal
            key={i}
            id={supply.id + ':' + i}
            position={[i ? 0.6 : -0.6, 0.25, 0.575]}
            pending={api.current.pending}
            hovered={api.current.hover}
            onTerminal={api.current.terminal}
          />
        ))}
      </group>

      {/* Ultra-Slim Dark Anodized Precision Analysis Monitor (Volume. 1 Instrumentation Style) */}
      {(() => {
        const floorY = -2.58 - worldY / worldScale;
        const pillarTopY = -0.15;
        const baseH = 0.04;
        const pillarH = Math.max(0.2, pillarTopY - (floorY + baseH));
        return (
          <group visible={centerPanelVisible} position={guideDisplayPosition}>
            {/* Paper-thin dark anodized monitor chassis, bezel, VESA & floor stand (GLB: lab_monitor_slim.glb) */}
            <Suspense fallback={null}>
              <SlimMonitorFrameGLB floorY={floorY} baseH={baseH} pillarH={pillarH} />
            </Suspense>
            {/* Crisp Volume. 1 Paper Monitor Screen */}
            <Box size={[5.44, 1.94, 0.014]} pos={[0, 0, 0.024]} color={LAB_THEME.ground} roughness={0.55} metalness={0.02} />
            {/* Assembly & Circuit Guide Content on Center Monitor (full 5.44 x 1.94 widescreen layout) */}
            <group position={[0, 0, -0.05]}>
              {libraryOpen ? (
                library
              ) : basicContent ? (
                basicContent
              ) : showSchematic && page === 2 ? (
                <group scale={[1.22, 1.22, 1]}>{schematic}</group>
              ) : (
                <group position={[0, 0, 0.1]}>
                  <Text position={[0, 0.77, 0]} fontSize={0.21} color={LAB_THEME.ink}>
                    실습 가이드 · {page + 1}/5
                  </Text>
                  {page === 0 ? (
                    <>
                      <Text position={[0, 0.44, 0]} fontSize={0.2} maxWidth={4.9} textAlign="center" color={LAB_THEME.ink}>
                        {learning.active ? learning.definition.title : '회로 실습을 선택하세요'}
                      </Text>
                      <Text position={[0, 0.06, 0]} fontSize={0.165} maxWidth={4.85} textAlign="center" color={LAB_THEME.ink2}>
                        {learning.active
                          ? learning.guide?.detail || learning.definition.objective
                          : '부품 위젯에서 종류를 선택해 꺼내고 정면에서 연결한 뒤 오른쪽 테스트존에서 동작을 관찰하세요.'}
                      </Text>
                      <MonitorButton
                        label="실생활 실습 라이브러리"
                        position={[0, -0.37, 0.02]}
                        width={3.1}
                        height={0.22}
                        fontSize={0.135}
                        color={LAB_THEME.accent}
                        textColor={LAB_THEME.ink}
                        onClick={() => api.current.toggleLibrary()}
                      />
                    </>
                  ) : page === 1 ? (
                    <Text position={[0, 0.1, 0]} fontSize={0.15} maxWidth={4.85} textAlign="center" color={LAB_THEME.ink2}>
                      {learning.mode === 'free'
                        ? '자유 설계: 목표 기능을 직접 설계하세요.'
                        : learning.definition.roles.map((p) => catalog[p.type]?.name + ' ' + p.value + (catalog[p.type]?.unit || '')).join(' · ')}
                    </Text>
                  ) : page === 2 ? (
                    <Text position={[0, 0.1, 0]} fontSize={0.165} maxWidth={4.8} textAlign="center" color={LAB_THEME.ink2}>
                      회로도는 실습을 선택한 뒤 확인할 수 있습니다. 자유 설계에서는 정답 회로도를 숨깁니다.
                    </Text>
                  ) : page === 3 ? (
                    <>
                      {steps.map(([label, done], i) => {
                        const col = i < 4 ? 0 : 1;
                        const row = i < 4 ? i : i - 4;
                        return (
                          <Text
                            key={i}
                            position={[col === 0 ? -2.35 : 0.15, 0.44 - row * 0.27, 0]}
                            anchorX="left"
                            fontSize={0.15}
                            maxWidth={2.35}
                            color={done ? LAB_THEME.okInk : LAB_THEME.ink3}
                          >
                            {done ? '✓' : '○'} {label}
                          </Text>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      <Text position={[0, 0.44, 0]} fontSize={0.2} maxWidth={4.8} textAlign="center" color={LAB_THEME.ink}>
                        {learning.success ? '실습 성공' : result.issues[0]?.title || '회로 상태 확인'}
                      </Text>
                      <Text position={[0, 0.08, 0]} fontSize={0.155} maxWidth={4.8} textAlign="center" color={LAB_THEME.ink2}>
                        {result.issues[0]?.fix || learning.definition.principle}
                      </Text>
                      <MonitorButton
                        label="결과 기록"
                        position={[0, -0.37, 0.02]}
                        width={2.1}
                        height={0.22}
                        fontSize={0.135}
                        color={LAB_THEME.ink}
                        onClick={learning.record}
                      />
                    </>
                  )}
                </group>
              )}
              {!libraryOpen && !basicContent && (
                <group position={[0, 0, 0.1]}>
                  <MonitorButton label="이전" position={[-1.65, -0.74, 0.025]} width={1.25} onClick={() => Page((page + 4) % 5)} />
                  <MonitorButton label="다음" position={[1.65, -0.74, 0.025]} width={1.25} onClick={() => Page((page + 1) % 5)} />
                </group>
              )}
            </group>
          </group>
        );
      })()}

      {/* Digital Multimeter & Probes */}
      <Station id="meter" position={equipment.meter} api={api} world={world}>
        <VRPropModel file="vr_multimeter" scale={0.003125} />
        <Text position={[0, 1.025, 0.126]} fontSize={0.125} maxWidth={0.66} textAlign="center" color="#e2f5e9">
          {reading} {meterMode}
        </Text>
        <SurfaceFittedText
          text="디지털 멀티미터"
          position={[0, 1.4, 0.03]}
          modelWidth={0.96}
          baseFontSize={0.11}
          minFontSize={0.065}
          maxLines={1}
          tone="light"
          backplate
        />
        {['V', 'A', 'Ω', ')))'].map((m, i) => (
          <LabButton
            key={m}
            label={m}
            position={[-0.27 + i * 0.18, 0.725, 0.122]}
            width={0.16}
            color={meterMode === m ? LAB_THEME.accent : LAB_THEME.panelButton}
            textColor={meterMode === m ? LAB_THEME.ink : '#ffffff'}
            onClick={() => api.current.setMeterMode(m)}
          />
        ))}
        <Text
          position={[0, 0.516, 0.118]}
          fontSize={0.054}
          maxWidth={0.68}
          textAlign="center"
          overflowWrap="break-word"
          color={LAB_THEME.ink}
          raycast={() => null}
        >
          {probeText}
        </Text>
        <LabButton
          label="프로브 측정"
          position={[0, 0.288, 0.122]}
          width={0.56}
          color={LAB_THEME.ink}
          onClick={() => api.current.toggleMeter()}
        />
      </Station>

      {[
        ['redProbe', '#d95b55'],
        ['blackProbe', '#343b43'],
      ].map(([id]) => (
        <Station key={id} id={id} position={equipment[id]} api={api} world={world}>
          <VRPropModel file={id === 'redProbe' ? 'vr_probe_red' : 'vr_probe_black'} scale={0.003125} />
        </Station>
      ))}

      {/* Brushed Chrome & Satin White Current Waveform Tablet */}
      <FixedTablet position={guideTabletPosition(activeTable)} rotation={guideTabletRotation(activeTable)} api={api}>
        <RoundedBox args={[2.12, 1.6, 0.09]} radius={0.06}>
          <meshStandardMaterial color="#dce1e6" roughness={0.24} metalness={0.78} />
        </RoundedBox>
        <Box size={[1.98, 1.46, 0.016]} pos={[0, 0, 0.058]} color="#ffffff" roughness={0.48} />
        {/* Top Vivid Yellow Accent Stripe */}
        <Box size={[1.98, 0.042, 0.02]} pos={[0, 0.71, 0.064]} color={LAB_THEME.accent} roughness={0.35} />
        {/* Status Header Bar */}
        <Box size={[1.82, 0.15, 0.012]} pos={[0, 0.55, 0.072]} color={LAB_THEME.ink} roughness={0.5} />
        {/* Status LED Indicator Pill */}
        <Box size={[0.08, 0.08, 0.016]} pos={[-0.81, 0.55, 0.076]} color={riskColors[result.risk]} roughness={0.3} />
        <Text
          position={[0.04, 0.55, 0.084]}
          fontSize={0.076}
          maxWidth={1.58}
          textAlign="center"
          overflowWrap="break-word"
          color="#ffffff"
        >
          실시간 전류 파동 · {result.issues[0]?.title || '정상 동작'}
        </Text>
        {/* Primary Telemetry Readout */}
        <Text position={[0, 0.34, 0.078]} fontSize={0.11} maxWidth={1.82} textAlign="center" color={LAB_THEME.ink}>
          {result.voltage.toFixed(2)}V · {(result.current * 1000).toFixed(2)}mA · {result.power.toFixed(3)}W
        </Text>
        {/* Secondary Telemetry */}
        <Text position={[0, 0.18, 0.078]} fontSize={0.068} maxWidth={1.82} textAlign="center" color={LAB_THEME.ink2}>
          등가저항 {Number.isFinite(result.equivalentResistance) ? result.equivalentResistance.toFixed(1) : '—'}Ω · 예상{' '}
          {Number.isFinite(result.runtime) ? result.runtime.toFixed(1) : '—'}h
        </Text>
        <Text
          position={[0, 0.04, 0.078]}
          fontSize={0.058}
          maxWidth={1.82}
          textAlign="center"
          overflowWrap="break-word"
          color={LAB_THEME.ink3}
        >
          {api.current.selected
            ? catalog[api.current.data.parts.find((p) => p.id === api.current.selected)?.type]?.name +
              ' · ' +
              (result.values[api.current.selected]?.v || 0).toFixed(2) +
              'V · ' +
              ((result.values[api.current.selected]?.i || 0) * 1000).toFixed(2) +
              'mA'
            : '부품을 선택하면 개별 전압·전류를 표시합니다'}
        </Text>
        {/* Light Monotone Current Waveform Plot Surface & Grid */}
        <Box size={[1.8, 0.46, 0.01]} pos={[0, -0.29, 0.072]} color="#f2f2ee" roughness={0.62} />
        <Line
          points={[
            [-0.9, -0.06, 0.079],
            [0.9, -0.06, 0.079],
            [0.9, -0.52, 0.079],
            [-0.9, -0.52, 0.079],
            [-0.9, -0.06, 0.079],
          ]}
          color="#c8c8c2"
          lineWidth={1.0}
        />
        {[-0.41, -0.29, -0.17].map((y, idx) => (
          <Line key={idx} points={[[-0.86, y, 0.08], [0.86, y, 0.08]]} color="#d8d8d2" lineWidth={0.8} />
        ))}
        {history.length > 1 && (
          <Line
            points={history.map((v, i) => [-0.84 + (i * 1.68) / 59, -0.47 + (v / Math.max(0.001, ...history)) * 0.36, 0.084])}
            color="#8c6200"
            lineWidth={2.2}
          />
        )}
        <Text position={[-0.88, -0.62, 0.078]} anchorX="left" fontSize={0.056} color={LAB_THEME.ink3}>
          전류 파동 (mA)
        </Text>
      </FixedTablet>

      {/* Bench Front Edge Quick Controls */}
      <group position={[0, 0.02, 2.02]}>
        <LabButton label="긴급 정지" position={[0, 0.08, 0]} width={0.85} color={LAB_THEME.danger} onClick={() => api.current.stop()} />
        <LabButton
          label="75cm"
          position={[-1.25, 0.08, 0]}
          width={0.6}
          color={Math.abs(height - 0.75) < 0.02 ? LAB_THEME.accent : LAB_THEME.panelButton}
          textColor={Math.abs(height - 0.75) < 0.02 ? LAB_THEME.ink : '#ffffff'}
          onClick={() => api.current.setBenchHeight(0.75)}
        />
        <LabButton
          label="85cm"
          position={[-0.58, 0.08, 0]}
          width={0.6}
          color={Math.abs(height - 0.85) < 0.02 ? LAB_THEME.accent : LAB_THEME.panelButton}
          textColor={Math.abs(height - 0.85) < 0.02 ? LAB_THEME.ink : '#ffffff'}
          onClick={() => api.current.setBenchHeight(0.85)}
        />
        <LabButton
          label={api.current.data.breadboard ? '자유 배치' : '브레드보드'}
          position={[1.2, 0.08, 0]}
          width={1.0}
          color={LAB_THEME.panelButton}
          onClick={() => api.current.toggleBreadboard()}
        />
      </group>
    </group>
  );
}

export function SpatialDeviceInfo({ api, result }) {
  const p = api.current.data.parts.find((p) => p.id === api.current.selected);
  if (!p) return null;
  const meta = modelRegistry[p.modelId || { battery: 'battery_3v', switch: 'toggleSwitch', motor: 'dcMotor' }[p.type] || p.type];
  const pins = terminalSpecs(p);
  const r = result.values[p.id];
  const c = catalog[p.type];
  return (
    <group position={[-3.5, 1.8, 1.5]} rotation={[0, 0.25, 0]}>
      <RoundedBox args={[2.22, 1.92, 0.06]} radius={0.03}>
        <meshStandardMaterial color="#dce1e6" roughness={0.26} metalness={0.76} />
      </RoundedBox>
      <Box size={[2.1, 1.8, 0.02]} pos={[0, 0, 0.032]} color="#ffffff" roughness={0.5} />
      <Box size={[2.1, 0.042, 0.025]} pos={[0, 0.88, 0.036]} color={LAB_THEME.accent} roughness={0.35} />
      <Text position={[0, 0.76, 0.05]} fontSize={0.1} color={LAB_THEME.ink}>
        {c.name} · {r?.state || '선택됨'}
      </Text>
      <Text position={[0, 0.55, 0.05]} fontSize={0.072} maxWidth={1.95} textAlign="center" color={LAB_THEME.ink3}>
        {meta?.supported ? '교육용 전기 모델 · 실시간 시뮬레이션' : meta?.reason || c.description}
      </Text>
      <Text position={[0, 0.33, 0.05]} fontSize={0.072} maxWidth={1.95} textAlign="center" color={LAB_THEME.ink2}>
        {c.description}
      </Text>
      <Text position={[0, 0.08, 0.05]} fontSize={0.072} maxWidth={1.95} textAlign="center" color={LAB_THEME.ink2}>
        {pins.map((pin, i) => i + ' ' + pin.label).join(' · ')}
      </Text>
      <Text position={[0, -0.1, 0.05]} fontSize={0.082} color={LAB_THEME.ink}>
        {Number(r?.v || 0).toFixed(2)}V · {((r?.i || 0) * 1000).toFixed(1)}mA · {(r?.power || 0).toFixed(3)}W
      </Text>
      {p.type === 'timer' ? (
        <>
          <Text position={[0, -0.28, 0.05]} fontSize={0.08} color={LAB_THEME.ink2}>
            {p.timerMode === 'offDelay' ? 'OFF 지연' : 'ON 지연'} · {(p.elapsed || 0).toFixed(1)} / {p.delay ?? 3}s
          </Text>
          <LabButton
            label="−1초"
            position={[-0.65, -0.48, 0.06]}
            width={0.5}
            onClick={() => api.current.update(p.id, { delay: Math.max(0.1, (p.delay ?? 3) - 1), elapsed: 0 })}
          />
          <LabButton
            label="모드 전환"
            position={[0, -0.48, 0.06]}
            width={0.65}
            onClick={() => api.current.update(p.id, { timerMode: p.timerMode === 'offDelay' ? 'onDelay' : 'offDelay', elapsed: 0, output: false })}
          />
          <LabButton
            label="+1초"
            position={[0.65, -0.48, 0.06]}
            width={0.5}
            onClick={() => api.current.update(p.id, { delay: (p.delay ?? 3) + 1, elapsed: 0 })}
          />
        </>
      ) : p.type === 'potentiometer' ? (
        <>
          <LabButton label="−50Ω" position={[-0.55, -0.4, 0.06]} width={0.8} onClick={() => api.current.adjustPot(p.id, -50)} />
          <LabButton label="+50Ω" position={[0.55, -0.4, 0.06]} width={0.8} onClick={() => api.current.adjustPot(p.id, 50)} />
          <Text position={[0, -0.58, 0.05]} fontSize={0.08} color={LAB_THEME.ink2}>
            1–W {p.value}Ω / 전체 {p.totalResistance || 1000}Ω
          </Text>
        </>
      ) : null}
      {api.current.basicStatus && <BasicPartSettings api={api} p={p} />}
      <LabButton
        label="90° 회전"
        position={[-0.55, -0.75, 0.06]}
        width={0.9}
        color={LAB_THEME.accent}
        textColor={LAB_THEME.ink}
        onClick={() => api.current.update(p.id, { rotation: (p.rotation || 0) + Math.PI / 2 })}
      />
      <LabButton label="선택 닫기" position={[0.55, -0.75, 0.06]} width={0.9} onClick={() => api.current.select(null)} />
    </group>
  );
}

function PartsWidget({ height, api }) {
  const lock = api.current.data.smartLock;
  const banks = lock ? lockWidgetBanks : shelfBanks;
  const [category, Category] = useState('power');
  const [page, Page] = useState(0);
  const [open, Open] = useState(true);
  const loc = api.current.partLocation;
  useEffect(() => {
    if (loc) {
      Category(loc.bankId);
      Page(loc.page);
    }
    Open(true);
  }, [loc?.assetId, api.current.widgetRequest]);
  const bank = banks.find((b) => b.id === category) || banks[0];
  const activeTable = api.current.activeTable || 'practice';
  const widgetPose = lock ? { position: bank.position, yaw: bank.yaw } : partsWidgetPose(activeTable);
  const pages = Math.ceil(bank.items.length / widgetPageSize);
  const current = Math.min(page, pages - 1);
  const items = bank.items.slice(current * widgetPageSize, (current + 1) * widgetPageSize);

  return (
    <group
      position={[widgetPose.position[0] / 0.32, (widgetPose.position[1] - height) / 0.32, (widgetPose.position[2] + 1.25) / 0.32]}
      rotation={[0, widgetPose.yaw, 0]}
      scale={0.64}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <SpatialButton
        label={open ? '부품 위젯 접기' : '부품 위젯 열기'}
        position={[0, 3.52, -0.02]}
        width={3.6}
        height={0.44}
        fontSize={0.26}
        color={open ? LAB_THEME.bezel : LAB_THEME.accent}
        textColor={open ? '#ffffff' : LAB_THEME.ink}
        onClick={() => Open((v) => !v)}
      />
      {open && (
        <>
          {/* Satin White + Brushed Chrome Modular Display Frame */}
          <RoundedBox args={[4.72, 6.94, 0.07]} position={[0, 0.45, -0.07]} radius={0.09}>
            <meshStandardMaterial color="#f5f5f3" roughness={0.42} metalness={0.14} />
          </RoundedBox>
          <RoundedBox args={[4.78, 7.0, 0.04]} position={[0, 0.45, -0.095]} radius={0.1}>
            <meshStandardMaterial color="#d4dae0" roughness={0.24} metalness={0.82} />
          </RoundedBox>
          {/* Top Vivid Yellow Accent Indicator Bar */}
          <Box size={[4.52, 0.065, 0.02]} pos={[0, 3.87, -0.02]} color={LAB_THEME.accent} roughness={0.35} />
          {/* Category Tabs */}
          {banks.map((b, i) => (
            <SpatialButton
              key={b.id}
              label={b.title + ' ' + b.items.length}
              position={[-1.52 + (i % 3) * 1.52, 2.96 - Math.floor(i / 3) * 0.49, -0.02]}
              width={1.48}
              height={0.44}
              fontSize={0.185}
              color={category === b.id ? LAB_THEME.accent : '#e7e8e4'}
              textColor={LAB_THEME.ink}
              onClick={() => {
                Category(b.id);
                Page(0);
              }}
            />
          ))}
          {/* Component Preview Cards */}
          {items.map((asset, i) => {
            const c = catalog[asset.type];
            const active = loc?.assetId === asset.id;
            const ready = !!lock?.modules.some((m) => m.id === asset.moduleId);
            const take = () => {
              if (lock) {
                if (!ready) api.current.requestLockPart(asset.moduleId);
              } else api.current.requestSpawn(asset.type, undefined, asset.modelId, asset.modelStyle);
            };
            const cardBg = ready ? LAB_THEME.okSoft : active ? LAB_THEME.accentSoft : LAB_THEME.ground;
            const [sx, sy] = shelfSlot(bank, i);
            return (
              <group
                key={asset.id}
                position={[sx, sy, -0.008]}
                userData={{
                  xrAction: lock
                    ? { kind: 'command', run: take }
                    : { kind: 'spawn', type: asset.type, modelId: asset.modelId, modelStyle: asset.modelStyle },
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  take();
                }}
              >
                <RoundedBox args={[1.38, 1.44, 0.045]} position={[0, -0.08, 0]} radius={0.045}>
                  <meshStandardMaterial color={cardBg} roughness={0.62} />
                </RoundedBox>
                {/* Status corner badge strip */}
                <Box
                  size={[0.38, 0.06, 0.012]}
                  pos={[-0.44, 0.56, 0.028]}
                  color={ready ? LAB_THEME.ok : active ? LAB_THEME.accent : asset.supported ? LAB_THEME.ink : LAB_THEME.warn}
                  roughness={0.4}
                />
                {lock ? (
                  <group position={[0, 0.14, 0]} scale={0.78}>
                    <SmartLockWidgetPreview kind={asset.kind} />
                  </group>
                ) : (
                  <group position={[0, 0.08, 0.14]} scale={asset.type === 'pcb' ? 0.25 : 0.42}>
                    <ComponentModel
                      part={{ type: asset.type, modelId: asset.modelId, modelStyle: asset.modelStyle, value: c.value, preview: true }}
                      type={asset.type}
                      modelId={asset.modelId}
                      value={c.value}
                    />
                  </group>
                )}
                <Text position={[0, -0.34, 0.032]} fontSize={0.21} lineHeight={1.08} maxWidth={1.30} textAlign="center" color={LAB_THEME.ink} raycast={() => null}>
                  {lock ? (ready ? '✓ ' : '') + asset.label : c.name}
                </Text>
                <Text position={[0, -0.63, 0.032]} fontSize={0.145} lineHeight={1.08} maxWidth={1.32} textAlign="center" color={LAB_THEME.ink3} raycast={() => null}>
                  {lock
                    ? ready
                      ? '준비 완료'
                      : active
                        ? '이번 부품 · 2번 클릭'
                        : '필요 부품 · 2번 클릭'
                    : asset.modelStyle
                      ? '기본 모델'
                      : asset.label}
                </Text>
                {!asset.supported && (
                  <Text position={[0.24, 0.56, 0.032]} fontSize={0.135} color={LAB_THEME.warnInk} raycast={() => null}>
                    형상 전용
                  </Text>
                )}
              </group>
            );
          })}
          <SpatialButton label="이전" position={[-1.66, -2.28, -0.02]} width={1.1} height={0.42} fontSize={0.24} onClick={() => Page((current + pages - 1) % pages)} />
          <Text position={[0, -2.28, -0.025]} fontSize={0.23} maxWidth={2.05} textAlign="center" color={LAB_THEME.ink} raycast={() => null}>
            {bank.title} · {current + 1}/{pages}
          </Text>
          <SpatialButton label="다음" position={[1.66, -2.28, -0.02]} width={1.1} height={0.42} fontSize={0.24} onClick={() => Page((current + 1) % pages)} />
          <Text position={[0, -2.74, -0.025]} fontSize={0.185} lineHeight={1.1} maxWidth={4.5} textAlign="center" color={LAB_THEME.ink3} raycast={() => null}>
            {lock ? '노란 칸: 다음 부품 · 초록 칸: 준비 완료' : '두 번 클릭/트리거로 꺼내기 · VR 그립으로 집기'}
          </Text>
        </>
      )}
    </group>
  );
}

// Guide and library controls live on the original fixed tablet in LabStations.
export function SpatialConnectionGuide({ api, learning }) {
  if (learning.active && !learning.open) return null;
  const g = learning.guide;
  const activeTable = api.current.activeTable || 'practice';
  return (
    <group position={guidePromptPosition(activeTable)} rotation={guideTabletRotation(activeTable)}>
      <RoundedBox args={[2.12, 0.8, 0.055]} radius={0.03}>
        <meshStandardMaterial color="#ffffff" roughness={0.42} metalness={0.08} />
      </RoundedBox>
      <Box size={[2.06, 0.04, 0.014]} pos={[0, 0.36, 0.03]} color={LAB_THEME.accent} roughness={0.35} />
      <Text position={[0, 0.22, 0.04]} fontSize={0.13} maxWidth={1.96} textAlign="center" overflowWrap="break-word" color={LAB_THEME.ink}>
        {g?.title || '가이드 실습으로 시작하기'}
      </Text>
      <Text position={[0, 0.02, 0.04]} fontSize={0.095} maxWidth={1.94} textAlign="center" overflowWrap="break-word" color={LAB_THEME.ink2}>
        {g?.detail || '실습 선택 → 부품 꺼내기 → 색 단자 연결 → 전원 켜기'}
      </Text>
      <SpatialButton
        label={g?.pair ? '가이드 보기 · 1번부터 연결' : learning.active ? '단계 가이드 켜기' : '가이드 실습 선택'}
        position={[0, -0.24, 0.06]}
        width={1.78}
        height={0.14}
        fontSize={0.09}
        color={LAB_THEME.accent}
        textColor={LAB_THEME.ink}
        onClick={() => api.current.openGuide()}
      />
    </group>
  );
}

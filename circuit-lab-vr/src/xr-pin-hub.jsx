import React, { useMemo } from 'react';
import { Billboard, Line, RoundedBox, Text } from '@react-three/drei';
import { VOLTAIC_TOKENS } from './label-fit.js';
import { isLargeTogglePart, modelFor, terminalColors, terminalSpecs } from './model-config.js';
import { lockModules, lockPinColor, lockPinLocal } from './smart-lock-config.js';
import { computePinFanoutLayout, shouldFanoutPins } from './xr-pin-targeting.js';
import { catalog } from './engine.js';
import { lockErrorColor } from './smart-lock-flow.js';

const ignoreRaycast = () => null;

/**
 * Temporary VR breakout hub floating above dense-pin parts (e.g., Arduino Uno 22 pins,
 * Keypad 8 pins, RFID 8 pins, Timer 8 pins, LED/12V battery tight pins).
 * Renders spacious proxy pin spheres tethered by leader lines to the physical GLB pins.
 */
export function XRPinFanoutHub({
  part = null,
  lockNode = null,
  pending = null,
  hovered = null,
  guidedIds = [],
  connectedIds = [],
  badIds = null,
  onPin,
}) {
  const isLock = !!lockNode;
  const lockDef = useMemo(
    () => (lockNode ? lockModules.find((m) => m.id === lockNode.id) || null : null),
    [lockNode]
  );

  const spec = useMemo(() => {
    if (isLock && lockDef) {
      const pins = lockDef.pins.map((pin) => ({
        id: `${lockDef.id}:${pin}`,
        label: pin,
        position: lockPinLocal(lockDef, pin),
        color: lockPinColor(pin),
      }));
      if (!shouldFanoutPins(pins)) return null;
      const layout = computePinFanoutLayout({ pins, partHeight: 0.42, rowSpacing: 0.30, colSpacing: 0.28 });
      return {
        partId: lockDef.id,
        partName: lockDef.name,
        pos: lockNode.pos,
        rotation: lockNode.rotation || 0,
        layout,
      };
    }

    if (part) {
      const rawPins = terminalSpecs(part);
      const pins = rawPins.map((pin, idx) => ({
        id: `${part.id}:${idx}`,
        label: pin.label || String(idx),
        position: pin.position,
        color: terminalColors[idx % terminalColors.length],
      }));
      const isLargeToggle = isLargeTogglePart(part);
      if (!isLargeToggle && !shouldFanoutPins(pins)) return null;
      const meta = modelFor(part);
      const partHeight = meta?.size?.[1] || 0.45;
      const layout = computePinFanoutLayout({
        pins,
        partHeight,
        rowSpacing: isLargeToggle ? 0.40 : 0.30,
        colSpacing: isLargeToggle ? 0.40 : 0.28,
      });
      return {
        partId: part.id,
        partName: catalog[part.type]?.name || part.name || part.type,
        pos: part.pos,
        rotation: part.rotation || 0,
        layout,
        isLargeToggle,
      };
    }

    return null;
  }, [isLock, lockDef, lockNode, part]);

  if (!spec) return null;

  const { partId, partName, pos, rotation, layout, isLargeToggle = false } = spec;
  const [panelW, panelH] = layout.panelSize;
  const guidedSet = new Set(guidedIds || []);
  const connectedSet = new Set(connectedIds || []);

  return (
    <group position={pos} rotation={[0, rotation, 0]}>
      {/* Backing plate keeps focus alive while sweeping between pins */}
      <group
        position={[0, layout.panelCenterY, -0.025]}
        userData={{ xrAction: { kind: 'pin-hub', partId, isLock } }}
      >
        <RoundedBox args={[panelW, panelH + 0.14, 0.024]} radius={0.035}>
          <meshStandardMaterial
            color={VOLTAIC_TOKENS.ink}
            transparent
            opacity={0.86}
            roughness={0.65}
          />
        </RoundedBox>
        <Text
          position={[0, panelH / 2 + 0.01, 0.018]}
          fontSize={0.068}
          maxWidth={panelW - 0.1}
          textAlign="center"
          color={VOLTAIC_TOKENS.primarySoft}
          raycast={ignoreRaycast}
        >
          {partName} · 핀 확대 연결
        </Text>
      </group>

      {layout.items.map((item) => {
        const isPending = pending === item.id;
        const isHovered = hovered === item.id;
        const isGuided = guidedSet.has(item.id);
        const isConnected = connectedSet.has(item.id);
        const isBad = !!badIds?.has?.(item.id);

        const sphereColor = isBad
          ? lockErrorColor
          : isHovered
            ? VOLTAIC_TOKENS.ok
            : isPending || isGuided
              ? VOLTAIC_TOKENS.flow
              : item.color;

        const ringColor = isHovered
          ? '#83f5ff'
          : isPending
            ? VOLTAIC_TOKENS.flow
            : isGuided
              ? '#ffd400'
              : isConnected
                ? VOLTAIC_TOKENS.ok
                : VOLTAIC_TOKENS.lineStrong;

        return (
          <group key={item.id}>
            {/* Physical-to-proxy tether */}
            <Line
              points={[item.realLocalPos, item.proxyLocalPos]}
              color={isHovered || isPending || isGuided ? ringColor : '#94a3b8'}
              lineWidth={isHovered || isPending || isGuided ? 2.2 : 1.1}
              transparent
              opacity={isHovered || isPending || isGuided ? 0.92 : 0.42}
              raycast={ignoreRaycast}
            />

            {/* Spacious interactive proxy pin */}
            <group
              position={item.proxyLocalPos}
              userData={{
                xrAction: {
                  kind: isLock ? 'lock-terminal' : 'terminal',
                  id: item.id,
                  partId,
                  isProxy: true,
                  isLock,
                  label: item.label,
                  partName,
                },
              }}
              onClick={(e) => {
                e.stopPropagation();
                onPin?.(item.id, isLock);
              }}
            >
              <mesh renderOrder={30}>
                <sphereGeometry args={[isLargeToggle ? (isHovered || isPending ? 0.125 : 0.105) : isHovered || isPending ? 0.082 : 0.068, 16, 12]} />
                <meshBasicMaterial color={sphereColor} toneMapped={false} />
              </mesh>
              <mesh renderOrder={29}>
                <ringGeometry args={isLargeToggle ? [0.13, 0.165, 24] : [0.084, 0.104, 24]} />
                <meshBasicMaterial color={ringColor} side={2} toneMapped={false} />
              </mesh>
              <mesh>
                <sphereGeometry args={[isLargeToggle ? 0.17 : 0.105, 12, 10]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
              </mesh>
              <Text
                position={[0, isLargeToggle ? -0.17 : -0.115, 0.02]}
                fontSize={isLargeToggle ? (isHovered || isPending || isGuided ? 0.112 : 0.098) : isHovered || isPending || isGuided ? 0.074 : 0.064}
                maxWidth={isLargeToggle ? 0.36 : 0.25}
                textAlign="center"
                color={isHovered || isGuided ? '#ffffff' : VOLTAIC_TOKENS.paper}
                outlineWidth={0.004}
                outlineColor={VOLTAIC_TOKENS.ink}
                raycast={ignoreRaycast}
              >
                {item.label}
              </Text>
            </group>
          </group>
        );
      })}
    </group>
  );
}

/**
 * World-space billboard badge floating above the currently locked XR terminal target.
 * Shows part name, pin label, and connection intent so users confirm before pressing trigger.
 */
export function XRTargetTooltip({ target, pending = null }) {
  if (!target?.worldPos) return null;
  const pos = [target.worldPos.x, target.worldPos.y + 0.058, target.worldPos.z];
  const isConnecting = !!pending && pending !== target.id;
  const accent = isConnecting
    ? VOLTAIC_TOKENS.ok
    : target.isGuided
      ? VOLTAIC_TOKENS.flow
      : VOLTAIC_TOKENS.primaryHover;
  const actionText = isConnecting
    ? '여기에 연결 (트리거)'
    : target.isGuided
      ? '가이드 목표 단자'
      : '시작 단자 선택 (트리거)';
  const title = `${target.partName || '단자'} · ${target.label || target.id}`;
  const width = Math.min(0.28, Math.max(0.145, title.length * 0.011 + 0.04));

  return (
    <Billboard position={pos}>
      <group renderOrder={120}>
        <RoundedBox args={[width, 0.052, 0.004]} radius={0.008} raycast={ignoreRaycast}>
          <meshBasicMaterial
            color={VOLTAIC_TOKENS.ink}
            transparent
            opacity={0.94}
            depthTest={false}
          />
        </RoundedBox>
        <mesh position={[-width / 2 + 0.004, 0, 0.003]} raycast={ignoreRaycast}>
          <planeGeometry args={[0.006, 0.044]} />
          <meshBasicMaterial color={accent} depthTest={false} toneMapped={false} />
        </mesh>
        <Text
          position={[0.004, 0.009, 0.004]}
          fontSize={0.0145}
          maxWidth={width - 0.02}
          textAlign="center"
          color="#ffffff"
          depthTest={false}
          renderOrder={121}
          raycast={ignoreRaycast}
        >
          {title}
        </Text>
        <Text
          position={[0.004, -0.011, 0.004]}
          fontSize={0.011}
          maxWidth={width - 0.02}
          textAlign="center"
          color={accent}
          depthTest={false}
          renderOrder={121}
          raycast={ignoreRaycast}
        >
          {actionText}
        </Text>
      </group>
    </Billboard>
  );
}

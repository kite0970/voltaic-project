import React from 'react';
import { trashZoneForTable } from './workspace-config.js';
import { VRPropModel } from './vr-props.jsx';
import { SurfaceFittedText } from './fitted-label.jsx';

export function TrashBin({ height, api, activeTable = 'practice', worldScale = 0.32 }) {
  const zone = trashZoneForTable(activeTable);
  return (
    <group
      position={[zone.x, -height / worldScale, zone.z]}
      userData={{ xrAction: { kind: 'command', run: () => api.current.removeSelected() } }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        api.current.removeSelected();
      }}
    >
      <VRPropModel file="vr_trash_bin" scale={0.003125} />
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[1.16, 1.91, 1.1]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      <SurfaceFittedText
        text="부품 폐기"
        position={[0, 1.17, 0.59]}
        modelWidth={0.92}
        baseFontSize={0.115}
        minFontSize={0.06}
        maxLines={1}
        tone="light"
        backplate
      />
      <SurfaceFittedText
        text="부품을 놓거나 선택 후 클릭"
        compactText="선택 후 클릭"
        position={[0, 2.12, 0]}
        modelWidth={1.25}
        baseFontSize={0.095}
        minFontSize={0.055}
        maxLines={2}
        tone="light"
        backplate
      />
    </group>
  );
}

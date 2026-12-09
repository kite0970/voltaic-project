import React from 'react';
import { Billboard, Line, RoundedBox, Text } from '@react-three/drei';
import { computeFittedText, contrastPaletteForSurface } from './label-fit.js';

/**
 * Floating Pill + vertical Leader Line callout for small/curved models
 * where surface-attached text would overflow the model's bounds.
 */
export function ModelCalloutBadge({
  title,
  subtitle = '',
  anchorY = 0.25,
  clearance = 0.26,
  modelWidth = 0.4,
  expanded = false,
  tone = 'light',
  status = 'normal',
  showLeader = true,
}) {
  const palette = contrastPaletteForSurface(tone, status);
  const fit = computeFittedText({
    text: title,
    compactText: title,
    modelWidth: expanded ? Math.max(modelWidth, 0.9) : modelWidth,
    baseFontSize: expanded ? 0.072 : 0.064,
    minFontSize: 0.044,
    maxLines: 1,
    surfaceMinWidth: 99, // always render crisp callout pill
  });

  const subFont = Math.max(0.042, fit.fontSize * 0.82);
  const pillW = Math.max(fit.pillWidth || 0.62, subtitle ? Math.min(1.25, subtitle.length * subFont * 0.72 + 0.16) : 0.54);
  const pillH = subtitle ? fit.fontSize * 1.4 + subFont * 1.45 + 0.08 : (fit.pillHeight || 0.15);
  const badgeY = anchorY + clearance + pillH * 0.5;

  return (
    <group raycast={() => null}>
      {showLeader && (
        <Line
          points={[
            [0, anchorY + 0.02, 0],
            [0, badgeY - pillH * 0.5, 0],
          ]}
          color={palette.border}
          lineWidth={1.25}
          transparent
          opacity={0.78}
          raycast={() => null}
        />
      )}
      <Billboard position={[0, badgeY, 0]}>
        <RoundedBox args={[pillW + 0.018, pillH + 0.018, 0.008]} position={[0, 0, -0.004]} radius={0.028} raycast={() => null}>
          <meshBasicMaterial color={palette.border} transparent opacity={0.85} depthWrite={false} />
        </RoundedBox>
        <RoundedBox args={[pillW, pillH, 0.012]} radius={0.024} raycast={() => null}>
          <meshBasicMaterial color={palette.bg} transparent opacity={0.96} depthWrite={false} />
        </RoundedBox>
        {/* Volume. 1 status indicator dot */}
        <mesh position={[-pillW * 0.5 + 0.045, subtitle ? pillH * 0.17 : 0, 0.011]} raycast={() => null}>
          <circleGeometry args={[0.018, 14]} />
          <meshBasicMaterial color={status === 'normal' ? '#111110' : palette.border} />
        </mesh>
        <Text
          position={[0.02, subtitle ? pillH * 0.17 : 0, 0.01]}
          fontSize={fit.fontSize}
          maxWidth={pillW - 0.11}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
          overflowWrap="break-word"
          color={palette.text}
          raycast={() => null}
        >
          {fit.text}
        </Text>
        {subtitle && (
          <Text
            position={[0, -pillH * 0.21, 0.01]}
            fontSize={subFont}
            maxWidth={pillW - 0.08}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            overflowWrap="break-word"
            color={status === 'normal' ? '#656561' : palette.text}
            raycast={() => null}
          >
            {subtitle}
          </Text>
        )}
      </Billboard>
    </group>
  );
}

/**
 * Surface-mounted text with automatic width clamp, font shrinking,
 * and optional high-contrast backplate for dark materials (e.g., dark gray steel door).
 */
export function SurfaceFittedText({
  text,
  compactText = null,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  modelWidth = 0.8,
  baseFontSize = 0.065,
  minFontSize = 0.032,
  maxLines = 2,
  tone = 'light',
  status = 'normal',
  backplate = false,
  color,
}) {
  const fit = computeFittedText({
    text,
    compactText,
    modelWidth,
    baseFontSize,
    minFontSize,
    maxLines,
    surfaceMinWidth: 0.08,
  });
  const palette = contrastPaletteForSurface(tone, status);
  const textColor = color || palette.text;
  const plateW = Math.min(modelWidth * 0.94, Math.max(0.24, fit.maxWidth + 0.08));
  const plateH = fit.fontSize * (fit.maxLines > 1 && text.length * fit.fontSize * 0.72 > fit.maxWidth ? 2.5 : 1.55) + 0.03;

  return (
    <group position={position} rotation={rotation} raycast={() => null}>
      {backplate && (
        <RoundedBox args={[plateW, plateH, 0.008]} position={[0, 0, -0.006]} radius={0.018} raycast={() => null}>
          <meshBasicMaterial color={palette.bg} transparent opacity={tone === 'dark' ? 0.86 : 0.92} depthWrite={false} />
        </RoundedBox>
      )}
      <Text
        position={[0, 0, 0.004]}
        fontSize={fit.fontSize}
        maxWidth={fit.maxWidth}
        lineHeight={1.2}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        overflowWrap="break-word"
        color={textColor}
        outlineWidth={backplate ? 0 : 0.003}
        outlineColor={palette.outline}
        raycast={() => null}
      >
        {fit.text}
      </Text>
    </group>
  );
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { PANORAMA_LAB_CONFIG, perimeterPoint } from './lab-panorama-config.js';
import { tableAnchor } from './workspace-config.js';
import { doorDimensions } from './smart-door-test.js';

test('360° panoramic lab atrium encloses all workbenches, smart door, gallery bays, and teleport bounds with clearance', () => {
  const [cx, , cz] = PANORAMA_LAB_CONFIG.center;
  const distFromCenter = (x, z) => Math.hypot(x - cx, z - cz);

  const keyFootprints = [
    ['practice bench', tableAnchor('practice').x, tableAnchor('practice').z, 1.6],
    ['basic bench', tableAnchor('basic').x, tableAnchor('basic').z, 1.0],
    ['smart door', doorDimensions.centerX, doorDimensions.wallZ, 1.2],
    ['gallery portal', 6.15, -1.1, 1.0],
    ['teleport front-left', -4, -6, 0.5],
    ['teleport front-right', 4, -6, 0.5],
    ['teleport back-left', -4, 3, 0.5],
    ['teleport back-right', 4, 3, 0.5],
  ];

  for (const [label, x, z, margin] of keyFootprints) {
    const r = distFromCenter(x, z) + margin;
    assert.ok(
      r < PANORAMA_LAB_CONFIG.roomRadius,
      `${label} (r=${r.toFixed(2)}m) should sit cleanly inside roomRadius (${PANORAMA_LAB_CONFIG.roomRadius}m)`
    );
  }
});

test('perimeter studio furniture stays outside active workbenches and inside the glass wall', () => {
  const [cx, , cz] = PANORAMA_LAB_CONFIG.center;
  const allProps = PANORAMA_LAB_CONFIG.credAngles.map((a) =>
    perimeterPoint(a, PANORAMA_LAB_CONFIG.propRadius - 0.1)
  );

  for (const [x, , z] of allProps) {
    const r = Math.hypot(x - cx, z - cz);
    assert.ok(r > 7.5 && r < PANORAMA_LAB_CONFIG.roomRadius - 0.6, `prop radius ${r.toFixed(2)}m out of perimeter band`);
    assert.ok(Math.hypot(x - tableAnchor('practice').x, z - tableAnchor('practice').z) > 4.0);
    assert.ok(Math.hypot(x - tableAnchor('basic').x, z - tableAnchor('basic').z) > 3.5);
    assert.ok(Math.hypot(x - doorDimensions.centerX, z - doorDimensions.wallZ) > 2.5);
  }
});

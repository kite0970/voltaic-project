import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LAB_ROOM_CONFIG, isInsideLabBounds } from './lab-enclosure-config.js';
import { LAB_THEME } from './lab-theme.js';
import { tableAnchor } from './workspace-config.js';
import { doorDimensions } from './smart-door-test.js';

test('infinity cyclorama studio floor extends past fog.far and encloses all benches, smart door, frames, gallery bays, teleport bounds, and desktop orbit reach', () => {
  assert.equal(LAB_ROOM_CONFIG.mode, 'cyclorama');
  assert.ok(LAB_ROOM_CONFIG.floorRadius > LAB_THEME.fog.far);
  assert.ok(LAB_ROOM_CONFIG.domeHeight >= 15);

  const keyFootprints = [
    ['practice bench', tableAnchor('practice').x, tableAnchor('practice').z, 1.5],
    ['basic bench', tableAnchor('basic').x, tableAnchor('basic').z, 1.0],
    ['smart door', doorDimensions.centerX, doorDimensions.wallZ, 1.4],
    ['steel frame back-left', -5.2, -5.1, 1.0],
    ['steel frame back-right', 5.2, -5.1, 1.0],
    ['gallery display table', 5.05, 0.25, 0.8],
    ['gallery octagonal portal', 6.15, -1.1, 1.0],
    ['teleport front-left', -4, -6, 1.0],
    ['teleport front-right', 4, -6, 1.0],
    ['teleport back-left', -4, 3, 1.0],
    ['teleport back-right', 4, 3, 1.0],
    ['desktop orbit maxDistance west', -6.0, -1.15, 0.5],
    ['desktop orbit maxDistance east', 6.0, -1.15, 0.5],
    ['desktop orbit maxDistance north', 0, -7.15, 0.5],
    ['desktop orbit maxDistance south', 0, 4.85, 0.5],
  ];

  for (const [label, x, z, margin] of keyFootprints) {
    assert.ok(
      isInsideLabBounds(x, z, margin),
      `${label} (${x}, ${z}) with margin ${margin}m should stay well inside cyclorama studio floorRadius (${LAB_ROOM_CONFIG.floorRadius}m)`
    );
  }
});

test('LAB_THEME restores pre-panorama Volume. 1 Cleanlab background and retains distance fog', () => {
  assert.equal(LAB_THEME.bg, '#f2f1ed');
  assert.deepEqual(LAB_THEME.fog, { color: '#f2f1ed', near: 11.5, far: 25 });
});

test('LabArchitecture uses seamless infinity cyclorama dome without boxy walls, ceiling lights, or outdoor panorama', () => {
  const src = fs.readFileSync(new URL('./lab-architecture.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /lab-panorama/);
  assert.doesNotMatch(src, /EnclosedCleanlabShell/);
  assert.doesNotMatch(src, /ceilingLightPanels|led-panel/);
  assert.match(src, /InfinityCycloramaDome/);
  assert.match(src, /getStudioCycloramaTexture/);
  assert.match(src, /LAB_ROOM_CONFIG\.floorRadius/);
});

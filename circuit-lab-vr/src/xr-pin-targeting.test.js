import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  annotateNeighborDistances,
  computePinFanoutLayout,
  createRaySmoother,
  minLocalPinSpacing,
  selectTerminalByProximity,
  selectTerminalByRay,
  shouldFanoutPins,
} from './xr-pin-targeting.js';
import { modelRegistry, terminalSpecs } from './model-config.js';
import { isLargeTogglePart } from './model-config.js';
import { lockModules, lockPinLocal } from './smart-lock-config.js';
import { connectionError } from './interaction.js';

function makeCandidate(id, x, y, z, extra = {}) {
  return {
    id,
    partId: id.split(':')[0],
    label: id.split(':')[1] || id,
    partName: 'test',
    worldPos: new THREE.Vector3(x, y, z),
    localPos: [x / 0.32, y / 0.32, z / 0.32],
    isLock: false,
    isProxy: false,
    isBreadboard: false,
    isGuided: false,
    ...extra,
  };
}

test('tight 1.18cm keypad pins select the inner aimed pin rather than front overlapping neighbor', () => {
  // Keypad spacing in VR world space is ~1.18 cm (0.0118m). Place pins along oblique Z/X line.
  const candidates = annotateNeighborDistances([
    makeCandidate('keypad:R1', -0.0118, 0.85, -0.985),
    makeCandidate('keypad:R2', 0.0, 0.85, -1.0),
    makeCandidate('keypad:R3', 0.0118, 0.85, -1.015),
  ]);
  const origin = new THREE.Vector3(-0.02, 1.0, 0.0);
  const direction = candidates[1].worldPos.clone().sub(origin).normalize();
  const picked = selectTerminalByRay({ origin, direction, candidates });
  assert.ok(picked);
  assert.equal(picked.candidate.id, 'keypad:R2');
});

test('hysteresis holds previous pin under 0.5 deg jitter and switches cleanly on deliberate move', () => {
  // 2.0 cm spacing (timer / battery_12v realistic VR spacing) at 1.0m distance
  const candidates = annotateNeighborDistances([
    makeCandidate('timer:0', 0.0, 1.0, -1.0),
    makeCandidate('timer:1', 0.02, 1.0, -1.0),
  ]);
  const origin = new THREE.Vector3(0, 1.0, 0);

  // Small 0.5 deg jitter toward pin 1 (~0.0087m off pin 0, still closer to pin 0 with hysteresis)
  const jitterAngle = (0.5 * Math.PI) / 180;
  const jitterDir = new THREE.Vector3(Math.sin(jitterAngle), 0, -Math.cos(jitterAngle));
  const held = selectTerminalByRay({
    origin,
    direction: jitterDir,
    candidates,
    previousId: 'timer:0',
  });
  assert.equal(held?.candidate.id, 'timer:0');

  // Deliberate aim directly at pin 1 (~1.15 deg, 0m perp to pin 1, 2cm off pin 0)
  const moveDir = new THREE.Vector3(0.02, 0, -1.0).normalize();
  const switched = selectTerminalByRay({
    origin,
    direction: moveDir,
    candidates,
    previousId: 'timer:0',
  });
  assert.equal(switched?.candidate.id, 'timer:1');
});

test('pending mode filters out self, already-connected pairs, and same-part 2-pin bypasses', () => {
  const parts = [
    { id: 'r1', type: 'resistor', modelId: 'resistor', pos: [0, 0.12, 0], rotation: 0 },
    { id: 'l1', type: 'led', modelId: 'led', pos: [1, 0.12, 0], rotation: 0 },
  ];
  const wires = [['r1:0', 'l1:0']];
  const candidates = annotateNeighborDistances([
    makeCandidate('r1:0', 0.0, 1.0, -1.0),
    makeCandidate('r1:1', 0.004, 1.0, -1.0),
    makeCandidate('l1:0', 0.005, 1.0, -1.0),
    makeCandidate('l1:1', 0.015, 1.0, -1.0),
  ]);
  const origin = new THREE.Vector3(0.01, 1.0, 0);
  const direction = new THREE.Vector3(0, 0, -1);

  const picked = selectTerminalByRay({
    origin,
    direction,
    candidates,
    pendingId: 'r1:0',
    isValidTarget: (id) => connectionError(parts, wires, 'r1:0', id, false) === null,
  });
  assert.equal(picked?.candidate.id, 'l1:1');
});

test('soft guide priority breaks exact ties without forcing wrong aim onto guided pin', () => {
  const candidates = annotateNeighborDistances([
    makeCandidate('board:D10', 0.0, 1.0, -1.0, { isGuided: true }),
    makeCandidate('board:D11', 0.02, 1.0, -1.0, { isGuided: false }),
  ]);
  const origin = new THREE.Vector3(0.01, 1.0, 0);
  const tieDir = new THREE.Vector3(0, 0, -1);
  const tied = selectTerminalByRay({ origin, direction: tieDir, candidates });
  assert.equal(tied?.candidate.id, 'board:D10');

  // Deliberate aim directly on D11 must still pick D11 (allows deliberate error testing)
  const deliberateOrigin = new THREE.Vector3(0.02, 1.0, 0);
  const deliberate = selectTerminalByRay({ origin: deliberateOrigin, direction: new THREE.Vector3(0, 0, -1), candidates });
  assert.equal(deliberate?.candidate.id, 'board:D11');
});

test('One-Euro ray smoother suppresses high-frequency hand jitter and resets cleanly', () => {
  const smoother = createRaySmoother({ minCutoff: 1.8, beta: 0.08, dCutoff: 1.0 });
  const origin = new THREE.Vector3(0, 1.2, 0);
  const dt = 1 / 72;
  const jitterRad = (1.5 * Math.PI) / 180;
  let maxSmoothedX = 0;

  for (let i = 0; i < 60; i++) {
    const sign = i % 2 === 0 ? 1 : -1;
    const rawDir = new THREE.Vector3(Math.sin(sign * jitterRad), 0, -Math.cos(sign * jitterRad));
    const res = smoother.update(origin, rawDir, dt);
    if (i >= 10) maxSmoothedX = Math.max(maxSmoothedX, Math.abs(res.direction.x));
  }
  assert.ok(maxSmoothedX < Math.sin(jitterRad) * 0.45, `expected strong jitter attenuation, got ${maxSmoothedX}`);

  // Reset should immediately accept a brand new direction with zero lag
  smoother.reset();
  const fresh = smoother.update(new THREE.Vector3(1, 2, 3), new THREE.Vector3(0, 1, 0), dt);
  assert.ok(fresh.direction.distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-6);
});

test('fan-out layout triggers on dense VR/smart-lock modules and guarantees wide proxy spacing', () => {
  const resistorPins = terminalSpecs({ type: 'resistor', modelId: 'resistor' }).map((p, i) => ({
    id: `r:${i}`,
    label: p.label,
    position: p.position,
  }));
  assert.equal(shouldFanoutPins(resistorPins), false);

  const denseCases = [
    {
      name: 'timer',
      pins: modelRegistry.timer.pins.map((p, i) => ({ id: `t:${i}`, label: p.label, position: p.position })),
    },
    {
      name: 'led',
      pins: modelRegistry.led.pins.map((p, i) => ({ id: `l:${i}`, label: p.label, position: p.position })),
    },
    ...['board', 'keypad', 'rfid', 'lcd', 'servo'].map((id) => {
      const m = lockModules.find((x) => x.id === id);
      return {
        name: `lock-${id}`,
        pins: m.pins.map((pin) => ({ id: `${id}:${pin}`, label: pin, position: lockPinLocal(m, pin) })),
      };
    }),
  ];

  for (const c of denseCases) {
    assert.equal(shouldFanoutPins(c.pins), true, `expected fanout for ${c.name}`);
    const layout = computePinFanoutLayout({ pins: c.pins, partHeight: 0.5 });
    assert.equal(layout.items.length, c.pins.length);
    const proxySpacing = minLocalPinSpacing(layout.items.map((it) => ({ position: it.proxyLocalPos })));
    assert.ok(proxySpacing >= 0.22, `${c.name} proxy spacing ${proxySpacing} < 0.22`);
  }

  // Verify Arduino Uno retains 2-row hardware grouping (top D13..D0 row above bottom 3.3V..A5 row)
  const board = lockModules.find((m) => m.id === 'board');
  const boardLayout = computePinFanoutLayout({
    pins: board.pins.map((pin) => ({ id: `board:${pin}`, label: pin, position: lockPinLocal(board, pin) })),
  });
  assert.equal(boardLayout.rows, 2);
  const d10 = boardLayout.items.find((it) => it.label === 'D10');
  const gnd = boardLayout.items.find((it) => it.label === 'GND');
  assert.ok(d10.proxyLocalPos[1] > gnd.proxyLocalPos[1], 'expected digital header row above power/analog row');
});

test('side-angle ray targeting with rig radiusScale and side hand proximity both capture terminals cleanly', () => {
  const candidates = annotateNeighborDistances([
    makeCandidate('b:0', -0.4, 0.85, -1.0, { isGuided: true }),
    makeCandidate('l:0', 0.4, 0.85, -1.0, { isGuided: false }),
  ]);
  // Horizontal side approach ray from the right, slightly offset vertically (no vertical lifting required)
  const origin = new THREE.Vector3(0.5, 0.88, -0.8);
  const direction = new THREE.Vector3(-0.9, -0.02, -0.2).normalize();
  const picked = selectTerminalByRay({
    origin,
    direction,
    candidates,
    maxDistance: 3.5 * 1.8,
    maxAngle: 0.085,
    radiusScale: 1.8,
  });
  assert.equal(picked?.candidate.id, 'b:0');

  // Side hand proximity (hand approaching horizontally at bench height, 7cm to the side of the pin)
  const prox = selectTerminalByProximity({
    point: new THREE.Vector3(-0.33, 0.85, -1.0),
    candidates,
    radius: 0.085 * 1.8,
  });
  assert.equal(prox?.candidate.id, 'b:0');
});

test('isLargeTogglePart covers battery and all button/switch types', () => {
  for (const type of ['battery', 'switch', 'toggleSwitch', 'pushButton', 'tactile', 'selectorSwitch', 'selectorPCB', 'slideSwitch', 'limitSwitch', 'emergencyStop', 'breaker', 'pushButton_22mm', 'keypad4x4']) {
    assert.equal(isLargeTogglePart({ type }), true, `expected ${type} to use enlarged wire toggle`);
  }
  assert.equal(isLargeTogglePart({ type: 'resistor' }), false);
  assert.equal(isLargeTogglePart(null), false);
});

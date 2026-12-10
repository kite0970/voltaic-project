import test from 'node:test';
import assert from 'node:assert/strict';
import { routeCircuitWires, routeProbeWires, circuitObstacles, guidedFallbackCurve } from './wire-manager.js';
import { inspectWireCurve, segmentHitsOBB3D } from './wire-geometry.js';
import { terminalPosition } from './interaction.js';

function makePointFn(parts) {
  return (t) => {
    const [id, idx] = t.split(':');
    const p = parts.find((x) => x.id === id);
    return p ? terminalPosition(p, Number(idx)).toArray() : [0, 0.12, 0];
  };
}

test('guided fallback wire remains anchored to the exact two requested terminals', () => {
  const start = [-0.37, 0.12, 0.21];
  const end = [0.84, 0.18, -0.42];
  const curve = guidedFallbackCurve(start, end);
  assert.ok(curve);
  curve.getPoint(0).toArray().forEach((value, index) => assert.ok(Math.abs(value - start[index]) < 1e-9));
  curve.getPoint(1).toArray().forEach((value, index) => assert.ok(Math.abs(value - end[index]) < 1e-9));
});

test('routeCircuitWires avoids intermediate component models with zero collisions', () => {
  const parts = [
    { id: 'bat', type: 'battery', value: 3, pos: [-2.0, 0.12, 0.0], rotation: 0 },
    { id: 'blocker', type: 'motor', value: 12, pos: [0.0, 0.12, 0.0], rotation: 0.4 },
    { id: 'res', type: 'resistor', value: 220, pos: [2.0, 0.12, 0.0], rotation: 0 },
    { id: 'led', type: 'led', value: 2, pos: [0.0, 0.12, 1.35], rotation: 0 },
  ];
  const wires = [
    ['bat:0', 'res:0'],
    ['res:1', 'led:0'],
    ['led:1', 'bat:1'],
  ];
  const wireStates = [{ polarity: 'positive' }, { polarity: 'signal' }, { polarity: 'negative' }];
  const routed = routeCircuitWires(parts, wires, makePointFn(parts), wireStates, { breadboard: false, dressed: true });

  assert.equal(routed.failedWire, null);
  assert.equal(routed.routes.length, 3);
  for (let i = 0; i < wires.length; i++) {
    const [a, b] = wires[i];
    const ids = [a.split(':')[0], b.split(':')[0]];
    const check = inspectWireCurve(routed.routes[i], routed.obstacles, ids, routed.surfaceY, 0.016, 0.008, { padClearance: 0.006 });
    assert.equal(check.collisions.length, 0, `wire ${a} -> ${b} penetrated a component`);
  }
});

test('dressed wires descend from tall terminals and sit flush on the workbench desk instead of floating in mid-air', () => {
  const parts = [
    { id: 'sup', type: 'supply', value: 5, pos: [-2.4, 0.12, -1.2], rotation: 0 },
    { id: 'led', type: 'led', value: 2, pos: [2.0, 0.12, 0.8], rotation: 0 },
  ];
  const pointFn = (t) => (t === 'sup:0' ? [-2.4, 0.46, -0.58] : [2.0, 0.44, 0.8]);
  const routed = routeCircuitWires(parts, [['sup:0', 'led:0']], pointFn, [{ polarity: 'positive' }], {
    breadboard: false,
    dressed: true,
  });

  assert.equal(routed.failedWire, null);
  const curve = routed.routes[0];
  assert.ok(curve);
  const mid = curve.getPoint(0.5);
  // Endpoints are at y ~0.45, yet the dressed interior run sits flush right on the ESD desk mat (~0.046).
  assert.ok(mid.y < 0.055, `expected desk-flush y < 0.055, got ${mid.y.toFixed(3)}`);
  assert.ok(mid.y >= routed.surfaceY, `expected y above worktop ${routed.surfaceY}, got ${mid.y.toFixed(3)}`);
  assert.ok(routed.clips.length >= 1, 'long straight dressed run should produce at least one harness clip');
});

test('parallel wires comb into distinct side-by-side lanes instead of overlapping on identical tracks', () => {
  const parts = [];
  const pointFn = (t) =>
    ({
      'a:0': [-1.8, 0.2, 0.0],
      'b:0': [1.8, 0.2, 0.0],
      'a:1': [-1.8, 0.2, 0.02],
      'b:1': [1.8, 0.2, 0.02],
    })[t];
  const wires = [
    ['a:0', 'b:0'],
    ['a:1', 'b:1'],
  ];
  const routed = routeCircuitWires(parts, wires, pointFn, [{ polarity: 'positive' }, { polarity: 'negative' }], {
    breadboard: false,
    dressed: true,
  });

  assert.equal(routed.failedWire, null);
  const p0 = routed.routes[0].getPoint(0.5);
  const p1 = routed.routes[1].getPoint(0.5);
  const lateralSep = Math.abs(p0.z - p1.z);
  assert.ok(lateralSep >= 0.035, `expected combed parallel lane separation >= 0.035, got ${lateralSep.toFixed(4)}`);
});

test('circuitObstacles includes bench supply and PCB with positive base-aligned heights', () => {
  const obs = circuitObstacles([
    { id: 'bench-supply', type: 'supply', pos: [0, 0.12, -1.8], rotation: 0 },
    { id: 'pcb-1', type: 'pcb', pos: [1, 0.12, 0.4], rotation: 0 },
  ]);
  assert.equal(obs.length, 2);
  assert.equal(obs[0].id, 'bench-supply');
  assert.ok(obs[0].y > 0.5 && obs[1].width > 2.0);
});

test('fixed bench equipment obstacles and multimeter probe wires avoid all 3D component bodies', () => {
  const parts = [
    { id: 'bat', type: 'battery', value: 9, pos: [-2.0, 0.12, 0.0], rotation: 0 },
    { id: 'sw', type: 'switch', value: 1, pos: [0.0, 0.12, 0.0], rotation: 0 },
    { id: 'res', type: 'resistor', value: 220, pos: [2.0, 0.12, 0.0], rotation: 0 },
    { id: 'led', type: 'led', value: 2, pos: [0.0, 0.12, 1.5], rotation: 0 },
  ];
  const equipment = { meter: [2.35, 0.12, -1.5], redProbe: [1.85, 0.12, 0.7], blackProbe: [2.4, 0.12, 0.7] };
  const wires = [
    ['bat:0', 'sw:0'],
    ['sw:1', 'res:0'],
    ['res:1', 'led:0'],
    ['led:1', 'bat:1'],
  ];
  const pointFn = makePointFn(parts);
  const routed = routeCircuitWires(
    parts,
    wires,
    pointFn,
    [{ polarity: 'positive' }, { polarity: 'signal' }, { polarity: 'signal' }, { polarity: 'negative' }],
    { breadboard: false, dressed: true, equipment }
  );
  assert.equal(routed.failedWire, null);
  assert.ok(routed.obstacles.some((o) => o.id === 'bench-supply'), 'fixed bench power supply must be included');
  assert.ok(routed.obstacles.some((o) => o.id === 'bench-meter'), 'fixed digital multimeter must be included');

  for (let i = 0; i < wires.length; i++) {
    const [a, b] = wires[i];
    const ids = [a.split(':')[0], b.split(':')[0]];
    const check = inspectWireCurve(routed.routes[i], routed.obstacles, ids, routed.surfaceY, 0.016, 0.008, { padClearance: 0.006 });
    assert.equal(check.collisions.length, 0, `${a} -> ${b} had collisions`);
    const pts = routed.routes[i].getPoints(160);
    for (const o of routed.obstacles) {
      if (ids.includes(o.id)) continue;
      for (let k = 1; k < pts.length; k++) {
        assert.equal(segmentHitsOBB3D(pts[k - 1], pts[k], o, 0), false, `${a} -> ${b} hit 3D OBB of ${o.id}`);
      }
    }
  }

  const probes = routeProbeWires(['bat:0', 'led:1'], equipment, pointFn, routed.obstacles, {
    breadboard: false,
    dressed: true,
  });
  assert.equal(probes.filter(Boolean).length, 2);
  for (let i = 0; i < probes.length; i++) {
    const check = inspectWireCurve(probes[i], routed.obstacles, ['', ['bat', 'led'][i]], routed.surfaceY, 0.018, 0.01, { padClearance: 0.006 });
    assert.equal(check.collisions.length, 0, `probe ${i} penetrated a component`);
  }
});

test('dressed workbench circuit and probe wires stay strictly 90-degree orthogonal with zero diagonal segments', () => {
  const parts = [
    { id: 'bat', type: 'battery', value: 9, pos: [-2.0, 0.12, -0.4], rotation: 0 },
    { id: 'sw', type: 'switch', value: 1, pos: [0.0, 0.12, -0.4], rotation: 0 },
    { id: 'res', type: 'resistor', value: 220, pos: [2.0, 0.12, 0.2], rotation: 0 },
    { id: 'led', type: 'led', value: 2, pos: [0.0, 0.12, 1.3], rotation: 0 },
  ];
  const equipment = { meter: [2.35, 0.12, -1.5], redProbe: [1.85, 0.12, 0.7], blackProbe: [2.4, 0.12, 0.7] };
  const wires = [
    ['bat:0', 'sw:0'],
    ['sw:1', 'res:0'],
    ['res:1', 'led:0'],
    ['led:1', 'bat:1'],
  ];
  const pointFn = makePointFn(parts);
  const routed = routeCircuitWires(
    parts,
    wires,
    pointFn,
    [{ polarity: 'positive' }, { polarity: 'signal' }, { polarity: 'signal' }, { polarity: 'negative' }],
    { breadboard: false, dressed: true, equipment }
  );
  assert.equal(routed.failedWire, null);
  const probes = routeProbeWires(['bat:0', 'led:1'], equipment, pointFn, routed.obstacles, {
    breadboard: false,
    dressed: true,
  });
  for (const curve of [...routed.routes, ...probes]) {
    assert.ok(curve);
    const wp = curve.waypoints;
    for (let k = 1; k < wp.length; k++) {
      const dx = Math.abs(wp[k].x - wp[k - 1].x);
      const dy = Math.abs(wp[k].y - wp[k - 1].y);
      const dz = Math.abs(wp[k].z - wp[k - 1].z);
      if (dy > 0.01 && dx < 0.005 && dz < 0.005) continue;
      assert.ok(dx < 0.005 || dz < 0.005, `expected 90-degree segment, got dx=${dx.toFixed(4)} dz=${dz.toFixed(4)}`);
    }
  }
});

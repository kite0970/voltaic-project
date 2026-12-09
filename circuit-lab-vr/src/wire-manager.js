import { modelFor } from './model-config.js';
import {
  createWireCurve,
  inspectWireCurve,
  wireObstacle,
  computeGLBCollider,
  recordWireCells,
  extractWireClips,
  WIRE_STYLES,
} from './wire-geometry.js';

const BENCH_SUPPLY_DEFAULT_POS = [0, 0.12, -1.8];
const BENCH_SUPPLY_SIZE = [1.96, 1.26, 1.08];
const BENCH_METER_SIZE = [1.0, 1.28, 0.3];

/**
 * Build exact 3D OBB colliders for every workbench component (matching rendered GLB rawBounds + offset + innerRotation)
 * plus fixed workbench equipment (bench DC power supply & digital multimeter) when equipment is provided.
 */
export function circuitObstacles(parts = [], equipment = null) {
  const list = [];
  let hasSupply = false;

  for (const p of parts) {
    if (!p || !Array.isArray(p.pos) || p.id === 'meter-current') continue;
    if (p.type === 'supply') {
      hasSupply = true;
      list.push(wireObstacle(p.pos, BENCH_SUPPLY_SIZE, p.rotation || 0, p.id));
    } else if (p.type === 'pcb') {
      list.push(wireObstacle(p.pos, [2.36, 0.24, 1.66], p.rotation || 0, p.id));
    } else {
      const meta = modelFor(p);
      if (meta?.rawBounds) {
        list.push(
          computeGLBCollider({
            pos: p.pos,
            yaw: p.rotation || 0,
            rawBounds: meta.rawBounds,
            scale: meta.scale,
            offset: meta.offset,
            innerRotation: meta.rotation,
            fallbackSize: meta.size,
            pad: 0.024,
            id: p.id,
            mode: 'glb',
          })
        );
      } else {
        const size = meta?.size ? meta.size.map((v) => v + 0.024) : [0.64, 0.56, 0.44];
        list.push(wireObstacle(p.pos, size, p.rotation || 0, p.id));
      }
    }
  }

  // Always include physically present bench DC power supply & multimeter in live workbench mode
  if (equipment) {
    if (!hasSupply) {
      list.push(wireObstacle(BENCH_SUPPLY_DEFAULT_POS, BENCH_SUPPLY_SIZE, 0, 'bench-supply'));
    }
    if (Array.isArray(equipment.meter)) {
      list.push(wireObstacle(equipment.meter, BENCH_METER_SIZE, 0, 'bench-meter'));
    }
  }
  return list;
}

export function circuitWireStyle(wireState) {
  if (wireState?.polarity === 'positive') return 'dcPositive';
  if (wireState?.polarity === 'negative') return 'dcNegative';
  return 'signal';
}

function terminalOwnerId(terminalId) {
  if (!terminalId || typeof terminalId !== 'string') return '';
  if (terminalId.startsWith('bb-')) return '';
  if (terminalId.includes('/')) return terminalId.split('/')[0];
  return terminalId.split(':')[0];
}

/**
 * Batch wire-management coordinator for normal workbench circuits:
 * - Routes power buses first, then combs signal leads into neat parallel orthogonal lanes
 * - Guarantees zero component penetration via inflated rotated footprints + sampled verification
 * - Keeps cables flat and grounded on the ESD worktop / breadboard surface with localized crossing hops
 * - Extracts tidy workbench cable-clip positions along straight dressed runs
 */
export function routeCircuitWires(
  parts = [],
  wires = [],
  pointFn,
  wireStates = [],
  { breadboard = true, dressed = true, equipment = null } = {}
) {
  const obstacles = circuitObstacles(parts, equipment);
  const surfaceY = breadboard ? 0.08 : 0.026;
  const routes = new Array(wires.length).fill(null);
  const routedConnections = [];
  const occupiedCells = new Map();

  // Route thicker power buses first so signal cables comb neatly around them.
  const order = wires
    .map((pair, index) => {
      const style = circuitWireStyle(wireStates?.[index]);
      const priority = style === 'dcPositive' ? 0 : style === 'dcNegative' ? 1 : 2;
      return { index, pair, style, priority };
    })
    .sort((a, b) => a.priority - b.priority || a.index - b.index);

  let failedWire = null;

  for (const { index, pair, style } of order) {
    const [a, b] = pair;
    const pa = pointFn(a);
    const pb = pointFn(b);
    const endpointIds = [terminalOwnerId(a), terminalOwnerId(b)];
    const radius = Math.max(0.016, (WIRE_STYLES[style]?.width || 2.2) / 200);
    const sharedTerminalPaths = routedConnections
      .filter(
        (entry) =>
          entry.terminals[0] !== a &&
          entry.terminals[1] !== a &&
          entry.terminals[0] !== b &&
          entry.terminals[1] !== b
      )
      .map((entry) => entry.path);

    let curve = null;
    const attempts = dressed
      ? [
          { routePadding: 0.04, clearance: 0.022, orthogonal: true },
          { routePadding: 0.018, clearance: 0.015, orthogonal: true },
          { routePadding: 0.0, clearance: 0.01, orthogonal: true },
          { routePadding: 0.0, clearance: 0.008, orthogonal: false },
        ]
      : [
          { routePadding: 0.035, clearance: 0.02, orthogonal: false },
          { routePadding: 0.0, clearance: 0.01, orthogonal: false },
        ];

    for (const cfg of attempts) {
      const candidate = createWireCurve([pa, pb], {
        style,
        obstacles,
        endpointIds,
        surfaceY,
        laneIndex: index % 3,
        crossingPaths: sharedTerminalPaths,
        clearance: cfg.clearance,
        routePadding: cfg.routePadding,
        allowWireCrossings: true,
        crossingClearance: Math.max(0.055, radius * 2 + 0.014),
        crossingZone: 0.12,
        dressed,
        orthogonal: cfg.orthogonal,
        occupiedCells: dressed ? occupiedCells : null,
      });
      if (candidate && inspectWireCurve(candidate, obstacles, endpointIds, surfaceY, radius, cfg.clearance).safe) {
        curve = candidate;
        break;
      }
    }

    if (!curve) {
      failedWire = [a, b];
      routes[index] = null;
      continue;
    }

    routes[index] = curve;
    recordWireCells(occupiedCells, curve);
    routedConnections.push({
      terminals: [a, b],
      path: curve.getPoints(96).map((pt) => pt.toArray()),
    });
  }

  const validRoutes = routes.filter(Boolean);
  const clips = dressed ? extractWireClips(validRoutes, surfaceY, { minRunLength: 0.72, maxClips: 12 }) : [];

  return { routes, obstacles, clips, surfaceY, failedWire };
}

/**
 * Route multimeter test-probe leads cleanly around all workbench components and equipment
 * so probe cables never cut straight through parts on the bench.
 */
export function routeProbeWires(
  probes = [],
  equipment = null,
  pointFn,
  obstacles = [],
  { breadboard = true, dressed = true } = {}
) {
  if (!equipment || !probes?.length) return [];
  const surfaceY = breadboard ? 0.08 : 0.026;
  const occupiedCells = new Map();
  return probes.map((terminalId, i) => {
    if (!terminalId) return null;
    const probePos = equipment[i ? 'blackProbe' : 'redProbe'];
    if (!probePos) return null;
    const targetPos = pointFn(terminalId);
    const endpointIds = ['', terminalOwnerId(terminalId)];
    const style = i ? 'dcNegative' : 'dcPositive';
    const radius = Math.max(0.018, (WIRE_STYLES[style]?.width || 4.2) / 200);
    for (const [routePadding, orthogonal] of [
      [0.035, dressed],
      [0.015, dressed],
      [0.0, false],
    ]) {
      const candidate = createWireCurve([probePos, targetPos], {
        style,
        obstacles,
        endpointIds,
        surfaceY,
        clearance: 0.012,
        routePadding,
        allowWireCrossings: true,
        dressed,
        orthogonal,
        occupiedCells: dressed ? occupiedCells : null,
      });
      if (candidate && inspectWireCurve(candidate, obstacles, endpointIds, surfaceY, radius, 0.01).safe) {
        recordWireCells(occupiedCells, candidate);
        return candidate;
      }
    }
    return null;
  });
}

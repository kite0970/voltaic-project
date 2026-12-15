import * as THREE from 'three';

function oneEuroAlpha(cutoff, dt) {
  const tau = 1 / (2 * Math.PI * Math.max(1e-4, cutoff));
  return 1 / (1 + tau / dt);
}

class OneEuroScalar {
  constructor(minCutoff, beta, dCutoff) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.x = null;
    this.dx = 0;
  }

  reset() {
    this.x = null;
    this.dx = 0;
  }

  filter(value, dt) {
    if (this.x === null) {
      this.x = value;
      this.dx = 0;
      return value;
    }
    const rawDx = (value - this.x) / dt;
    const ad = oneEuroAlpha(this.dCutoff, dt);
    this.dx = this.dx + ad * (rawDx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    const ax = oneEuroAlpha(cutoff, dt);
    this.x = this.x + ax * (value - this.x);
    return this.x;
  }
}

/**
 * One-Euro Filter for an XR controller ray (origin + unit direction).
 * Suppresses fine hand jitter during slow aiming while keeping rapid sweeps responsive.
 */
export function createRaySmoother({ minCutoff = 1.8, beta = 0.08, dCutoff = 1.0 } = {}) {
  const ox = new OneEuroScalar(minCutoff, beta, dCutoff);
  const oy = new OneEuroScalar(minCutoff, beta, dCutoff);
  const oz = new OneEuroScalar(minCutoff, beta, dCutoff);
  const dx = new OneEuroScalar(minCutoff, beta, dCutoff);
  const dy = new OneEuroScalar(minCutoff, beta, dCutoff);
  const dz = new OneEuroScalar(minCutoff, beta, dCutoff);

  return {
    reset() {
      ox.reset();
      oy.reset();
      oz.reset();
      dx.reset();
      dy.reset();
      dz.reset();
    },
    update(origin, direction, dt = 1 / 72) {
      const safeDt = Math.min(0.1, Math.max(1 / 240, Number.isFinite(dt) && dt > 0 ? dt : 1 / 72));
      const dir = direction.clone().normalize();
      const smoothedOrigin = new THREE.Vector3(
        ox.filter(origin.x, safeDt),
        oy.filter(origin.y, safeDt),
        oz.filter(origin.z, safeDt)
      );
      const smoothedDir = new THREE.Vector3(
        dx.filter(dir.x, safeDt),
        dy.filter(dir.y, safeDt),
        dz.filter(dir.z, safeDt)
      );
      if (smoothedDir.lengthSq() < 1e-8) smoothedDir.copy(dir);
      else smoothedDir.normalize();
      return { origin: smoothedOrigin, direction: smoothedDir };
    },
  };
}

/**
 * Minimum Euclidean distance between distinct pins in local workbench units.
 */
export function minLocalPinSpacing(pins) {
  if (!Array.isArray(pins) || pins.length < 2) return Infinity;
  let min = Infinity;
  for (let i = 0; i < pins.length; i++) {
    const a = pins[i]?.position;
    if (!a) continue;
    for (let j = i + 1; j < pins.length; j++) {
      const b = pins[j]?.position;
      if (!b) continue;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d > 1e-6 && d < min) min = d;
    }
  }
  return min;
}

/**
 * Dense-pin trigger: 4+ pins OR any two pins closer than 0.125 local (~4.0 cm in VR).
 */
export function shouldFanoutPins(pins) {
  if (!Array.isArray(pins) || pins.length < 2) return false;
  return pins.length >= 4 || minLocalPinSpacing(pins) < 0.125;
}

/**
 * Compute spacious temporary breakout (fan-out) proxy pin positions floating above a dense part.
 * Preserves natural left-to-right and top/bottom row ordering so learners retain hardware mapping.
 */
export function computePinFanoutLayout({
  pins,
  partHeight = 0.45,
  rowSpacing = 0.26,
  colSpacing = 0.24,
} = {}) {
  if (!Array.isArray(pins) || !pins.length) {
    return { anchorY: 0.5, panelCenterY: 0.5, panelSize: [0.65, 0.36], rows: 0, items: [] };
  }

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const p of pins) {
    const [x, y, z] = p.position || [0, 0, 0];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  let rowGroups = null;
  if (pins.length >= 4 && spanZ >= 0.25) {
    const midZ = (minZ + maxZ) / 2;
    const topRow = pins.filter((p) => (p.position?.[2] ?? 0) <= midZ).sort((a, b) => (a.position?.[0] ?? 0) - (b.position?.[0] ?? 0));
    const bottomRow = pins.filter((p) => (p.position?.[2] ?? 0) > midZ).sort((a, b) => (a.position?.[0] ?? 0) - (b.position?.[0] ?? 0));
    if (topRow.length > 0 && bottomRow.length > 0 && topRow.length <= 14 && bottomRow.length <= 14) {
      rowGroups = [topRow, bottomRow];
    }
  }

  if (!rowGroups) {
    const axis = spanX >= spanZ && spanX >= spanY ? 0 : spanZ >= spanY ? 2 : 1;
    const sorted = [...pins].sort((a, b) => {
      const da = a.position?.[axis] ?? 0;
      const db = b.position?.[axis] ?? 0;
      if (Math.abs(da - db) > 1e-4) return da - db;
      return (a.position?.[0] ?? 0) - (b.position?.[0] ?? 0);
    });
    if (sorted.length <= 4) {
      rowGroups = [sorted];
    } else {
      const split = Math.ceil(sorted.length / 2);
      rowGroups = [sorted.slice(0, split), sorted.slice(split)];
    }
  }

  const anchorY = Math.max(0.48, Number(partHeight || 0) + 0.36);
  const rowCount = rowGroups.length;
  const maxCols = Math.max(...rowGroups.map((r) => r.length), 1);
  const items = [];

  rowGroups.forEach((row, rowIdx) => {
    const y = anchorY + (rowCount - 1 - rowIdx) * rowSpacing;
    row.forEach((pin, colIdx) => {
      const x = (colIdx - (row.length - 1) / 2) * colSpacing;
      items.push({
        id: pin.id,
        label: pin.label ?? pin.id,
        color: pin.color || '#559ee2',
        realLocalPos: [...(pin.position || [0, 0, 0])],
        proxyLocalPos: [Number(x.toFixed(4)), Number(y.toFixed(4)), 0],
        row: rowIdx,
        col: colIdx,
      });
    });
  });

  const panelWidth = Math.max(0.68, (maxCols - 1) * colSpacing + 0.38);
  const panelHeight = rowCount * rowSpacing + 0.24;
  const panelCenterY = anchorY + ((rowCount - 1) * rowSpacing) / 2;

  return {
    anchorY: Number(anchorY.toFixed(4)),
    panelCenterY: Number(panelCenterY.toFixed(4)),
    panelSize: [Number(panelWidth.toFixed(4)), Number(panelHeight.toFixed(4))],
    rows: rowCount,
    items,
  };
}

/**
 * Annotate candidates with each candidate's nearest neighbor world distance (within the same part/group)
 * so capture radii scale tightly on dense headers without overlapping adjacent pins.
 */
export function annotateNeighborDistances(candidates) {
  for (let i = 0; i < candidates.length; i++) {
    const a = candidates[i];
    if (a.isProxy || a.isBreadboard) {
      a.minNeighborWorldDist = Infinity;
      continue;
    }
    let min = Infinity;
    for (let j = 0; j < candidates.length; j++) {
      if (i === j) continue;
      const b = candidates[j];
      if (b.isProxy || b.isBreadboard) continue;
      const d = a.worldPos.distanceTo(b.worldPos);
      if (d > 1e-5 && d < min) min = d;
    }
    a.minNeighborWorldDist = min;
  }
  return candidates;
}

/**
 * Select the single best terminal candidate closest to the controller ray centerline.
 * Prevents overlapping sphere colliders from stealing hits from inner pins, enforces
 * hysteresis to resist trigger-pull jitter, and filters invalid targets while pending.
 */
export function selectTerminalByRay({
  origin,
  direction,
  candidates,
  previousId = null,
  pendingId = null,
  isValidTarget = null,
  maxDistance = 3.5,
  maxAngle = 0.055,
  radiusScale = 1,
} = {}) {
  if (!origin || !direction || !Array.isArray(candidates) || !candidates.length) return null;
  const dir = direction.clone().normalize();
  if (dir.lengthSq() < 1e-8) return null;
  const scale = Number.isFinite(Number(radiusScale)) && Number(radiusScale) > 0 ? Number(radiusScale) : 1;

  const delta = new THREE.Vector3();
  const projected = new THREE.Vector3();
  let best = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    if (!c?.worldPos) continue;
    if (pendingId && c.id === pendingId) continue;
    if (isValidTarget && !isValidTarget(c.id)) continue;

    delta.subVectors(c.worldPos, origin);
    const t = delta.dot(dir);
    if (t < 0.02 || t > maxDistance) continue;

    projected.copy(origin).addScaledVector(dir, t);
    const perp = c.worldPos.distanceTo(projected);
    const angle = Math.atan2(perp, t);

    let baseRadius;
    if (c.isProxy) {
      baseRadius = 0.036 * scale;
    } else if (c.isBreadboard) {
      baseRadius = 0.022 * scale;
    } else {
      const neighbor = Number.isFinite(c.minNeighborWorldDist) ? c.minNeighborWorldDist : 0.08 * scale;
      baseRadius = Math.min(0.036 * scale, Math.max(0.009, neighbor * 0.52));
    }
    if (c.isGuided) baseRadius = Math.max(baseRadius, (c.isProxy ? 0.06 : 0.052) * scale);

    const isPrev = !!previousId && c.id === previousId;
    const radiusLimit = isPrev ? baseRadius * 1.35 : baseRadius;
    const angleLimit = isPrev ? maxAngle * 1.35 : maxAngle;
    if (perp > radiusLimit || angle > angleLimit) continue;

    let score = perp;
    if (isPrev) score *= 0.72;
    if (c.isGuided) score *= 0.85;
    if (c.isProxy) score *= 0.9;

    if (score < bestScore) {
      bestScore = score;
      best = { candidate: c, perpDist: perp, angle, rayT: t };
    }
  }

  return best;
}

/**
 * Select the closest valid terminal to a 3D hand/pinch point from any direction
 * (allows comfortable side-approach wiring without lifting the hand vertically above parts).
 */
export function selectTerminalByProximity({
  point,
  candidates,
  pendingId = null,
  isValidTarget = null,
  radius = 0.085,
} = {}) {
  if (!point || !Array.isArray(candidates) || !candidates.length) return null;
  const px = Array.isArray(point) ? point[0] : point.x;
  const py = Array.isArray(point) ? point[1] : point.y;
  const pz = Array.isArray(point) ? point[2] : point.z;
  let best = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    if (!c?.worldPos) continue;
    if (pendingId && c.id === pendingId) continue;
    if (isValidTarget && !isValidTarget(c.id)) continue;
    const d = Math.hypot(c.worldPos.x - px, c.worldPos.y - py, c.worldPos.z - pz);
    const limit = c.isGuided ? radius * 1.25 : radius;
    if (d > limit) continue;
    const score = c.isGuided ? d * 0.8 : d;
    if (score < bestScore) {
      bestScore = score;
      best = { candidate: c, dist: d };
    }
  }
  return best;
}

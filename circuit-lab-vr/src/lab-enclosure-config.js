// Seamless Volume. 1 Infinity Cyclorama Studio dimensions & spatial bounds.
// Floor radius (26m) exceeds LAB_THEME.fog.far (25m) so the concrete schematic floor
// dissolves seamlessly into the #f2f1ed cyclorama horizon with zero visible edge or box walls.

const CENTER_X = 0.5;
const CENTER_Z = -1.25;
const FLOOR_RADIUS = 26.0;
const DOME_RADIUS = 26.0;
const DOME_HEIGHT = 17.0;

export const LAB_ROOM_CONFIG = Object.freeze({
  mode: 'cyclorama',
  center: Object.freeze([CENTER_X, 0, CENTER_Z]),
  floorRadius: FLOOR_RADIUS,
  domeRadius: DOME_RADIUS,
  domeHeight: DOME_HEIGHT,
  bounds: Object.freeze({
    minX: CENTER_X - FLOOR_RADIUS,
    maxX: CENTER_X + FLOOR_RADIUS,
    minZ: CENTER_Z - FLOOR_RADIUS,
    maxZ: CENTER_Z + FLOOR_RADIUS,
    minY: 0,
    maxY: DOME_HEIGHT,
  }),
});

export function isInsideLabBounds(x, z, margin = 0) {
  const [cx, , cz] = LAB_ROOM_CONFIG.center;
  const dist = Math.hypot(x - cx, z - cz);
  return dist <= LAB_ROOM_CONFIG.floorRadius - margin;
}

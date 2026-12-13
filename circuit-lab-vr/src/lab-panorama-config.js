export const PANORAMA_LAB_CONFIG = Object.freeze({
  center: Object.freeze([0.5, 0, -1.0]),
  roomRadius: 9.2,
  wallHeight: 4.55,
  sillHeight: 0.88,
  skylightRadius: 5.4,
  skyDomeRadius: 42,
  columnCount: 16,
  rafterCount: 24,
  propRadius: 8.15,
  // Angles (radians, 0 = +X, PI/2 = +Z behind user) carefully placed along perimeter
  credAngles: Object.freeze([1.57, 2.38, 0.78]),
});

export function perimeterPoint(angleRad, radius = PANORAMA_LAB_CONFIG.propRadius, y = 0) {
  const [cx, , cz] = PANORAMA_LAB_CONFIG.center;
  return [cx + Math.cos(angleRad) * radius, y, cz + Math.sin(angleRad) * radius];
}

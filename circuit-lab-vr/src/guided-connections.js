export const GUIDED_TOUCH_RADIUS = 0.065;

export function guidedPairMatches(pair, a, b) {
  return Array.isArray(pair)
    && pair.length === 2
    && ((pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a));
}

export function guidedEndpointAllowed(pair, pending, candidate) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.includes(candidate)) return false;
  return pending ? guidedPairMatches(pair, pending, candidate) : candidate === pair[0];
}

export function guidedSnapTarget(pair, pending, handPosition, candidates, radius = GUIDED_TOUCH_RADIUS) {
  if (!Array.isArray(pair) || pair.length !== 2 || pending !== pair[0] || !handPosition || !Array.isArray(candidates)) return null;
  const target = pair[1];
  const candidate = candidates.find((item) => item.id === target);
  if (!candidate) return null;
  const position = candidate.worldPos?.toArray ? candidate.worldPos.toArray() : candidate.worldPos;
  if (!Array.isArray(position) || position.length < 3) return null;
  const distance = Math.hypot(
    handPosition[0] - position[0],
    handPosition[1] - position[1],
    handPosition[2] - position[2]
  );
  return distance <= radius ? candidate : null;
}

export function resolveGuidedWireRelease({
  pair,
  startId,
  pendingId,
  handPosition,
  candidates,
  radius = GUIDED_TOUCH_RADIUS,
  canceled = false,
}) {
  if (canceled || !startId || pendingId !== startId) {
    return { action: 'cancel', target: null };
  }
  const target = guidedSnapTarget(pair, pendingId, handPosition, candidates, radius);
  if (!target) {
    return { action: 'cancel', target: null };
  }
  return { action: 'connect', target };
}

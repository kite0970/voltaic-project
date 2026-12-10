export function guidedPairMatches(pair, a, b) {
  return Array.isArray(pair)
    && pair.length === 2
    && ((pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a));
}

export function guidedEndpointAllowed(pair, pending, candidate) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.includes(candidate)) return false;
  return !pending || guidedPairMatches(pair, pending, candidate);
}

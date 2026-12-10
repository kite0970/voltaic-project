import test from 'node:test';
import assert from 'node:assert/strict';
import { guidedEndpointAllowed, guidedPairMatches, guidedSnapTarget } from './guided-connections.js';

test('guided mode starts only at pin 1 and accepts its paired pin 2', () => {
  const pair = ['battery:0', 'lamp:1'];
  assert.equal(guidedEndpointAllowed(pair, null, pair[0]), true);
  assert.equal(guidedEndpointAllowed(pair, null, pair[1]), false);
  assert.equal(guidedEndpointAllowed(pair, pair[0], pair[1]), true);
  assert.equal(guidedEndpointAllowed(pair, pair[0], 'other:0'), false);
  assert.equal(guidedPairMatches(pair, pair[1], pair[0]), true);
});

test('guided snap chooses only the current pair destination inside the hand radius', () => {
  const pair = ['battery:0', 'lamp:1'];
  const candidates = [
    { id: 'lamp:1', worldPos: [1, 0.5, 0] },
    { id: 'unrelated:0', worldPos: [1.01, 0.5, 0] },
  ];
  assert.equal(guidedSnapTarget(pair, pair[0], [0.9, 0.5, 0], candidates, 0.17)?.id, 'lamp:1');
  assert.equal(guidedSnapTarget(pair, pair[0], [0.8, 0.5, 0], candidates, 0.17), null);
  assert.equal(guidedSnapTarget(pair, pair[0], [1.01, 0.5, 0], candidates, 0.17)?.id, 'lamp:1');
  assert.equal(guidedSnapTarget(pair, pair[1], [1, 0.5, 0], candidates), null);
});

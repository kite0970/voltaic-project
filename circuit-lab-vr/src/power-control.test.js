import test from 'node:test';
import assert from 'node:assert/strict';
import { nextSupplyToggle } from './power-control.js';
import { solve } from './engine.js';

test('supply toggle synchronizes master output and restores the output on the next press', () => {
  assert.deepEqual(nextSupplyToggle(false, true), { outputEnabled: true, masterOn: true });
  assert.deepEqual(nextSupplyToggle(true, true), { outputEnabled: false, masterOn: true });
  assert.deepEqual(nextSupplyToggle(true, false), { outputEnabled: true, masterOn: true });
});

test('repeated supply toggle immediately changes the simulated load current', () => {
  const parts = [
    { id: 'ps', type: 'supply', value: 5, currentLimit: 0.5, enabled: true },
    { id: 'r', type: 'resistor', value: 100 },
  ];
  const wires = [['ps:0', 'r:0'], ['r:1', 'ps:1']];
  let toggle = nextSupplyToggle(false, parts[0].enabled);
  parts[0].enabled = toggle.outputEnabled;
  assert.ok(solve(parts, wires, toggle.masterOn).current > 0);
  toggle = nextSupplyToggle(toggle.masterOn, parts[0].enabled);
  parts[0].enabled = toggle.outputEnabled;
  assert.equal(solve(parts, wires, toggle.masterOn).current, 0);
  toggle = nextSupplyToggle(toggle.masterOn, parts[0].enabled);
  parts[0].enabled = toggle.outputEnabled;
  assert.ok(solve(parts, wires, toggle.masterOn).current > 0);
  toggle = nextSupplyToggle(toggle.masterOn, parts[0].enabled);
  parts[0].enabled = toggle.outputEnabled;
  assert.equal(solve(parts, wires, toggle.masterOn).current, 0);
});

test('disabling the bench supply stops its circuit while an independent battery remains active', () => {
  const parts = [
    { id: 'ps', type: 'supply', value: 5, currentLimit: 0.5, enabled: false },
    { id: 'r', type: 'resistor', value: 100 },
  ];
  const wires = [['ps:0', 'r:0'], ['r:1', 'ps:1']];
  assert.equal(solve(parts, wires, true).current, 0);

  parts.push({ id: 'battery', type: 'battery', value: 1.5 });
  const batteryWires = [...wires, ['battery:0', 'r:0'], ['r:1', 'battery:1']];
  assert.ok(solve(parts, batteryWires, true).current > 0);
  assert.equal(solve(parts, batteryWires, false).current, 0);
});

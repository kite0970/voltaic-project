import test from 'node:test';
import assert from 'node:assert/strict';
import { nextSupplyToggle } from './power-control.js';
import { solve } from './engine.js';

test('supply toggle enables the simulator on first press, then switches output', () => {
  assert.deepEqual(nextSupplyToggle(false, true), { outputEnabled: true, masterOn: true });
  assert.deepEqual(nextSupplyToggle(true, true), { outputEnabled: false, masterOn: false });
  assert.deepEqual(nextSupplyToggle(true, false), { outputEnabled: true, masterOn: true });
});

test('repeated supply toggle immediately changes the simulated load current', () => {
  const parts = [
    { id: 'ps', type: 'supply', value: 5, currentLimit: 0.5, enabled: true },
    { id: 'r', type: 'resistor', value: 330 },
    { id: 'l', type: 'led', value: 2 },
  ];
  const wires = [['ps:0', 'r:0'], ['r:1', 'l:0'], ['l:1', 'ps:1']];
  let masterOn = false;
  for (let press = 0; press < 12; press++) {
    const next = nextSupplyToggle(masterOn, parts[0].enabled);
    parts[0].enabled = next.outputEnabled;
    masterOn = next.masterOn;
    const result = solve(parts, wires, masterOn);
    const outputOn = masterOn && parts[0].enabled;
    assert.equal(result.current > 0, outputOn, `output state after toggle ${press + 1}`);
    assert.equal(result.power > 0, outputOn, `load power after toggle ${press + 1}`);
    assert.equal(result.values.l.brightness > 0, outputOn, `LED state after toggle ${press + 1}`);
    assert.equal(result.wireCurrents.some((current) => Math.abs(current) > 1e-7), outputOn, `wire flow after toggle ${press + 1}`);
    assert.equal(result.supplyModes.ps.mode === 'OFF', !parts[0].enabled);
  }
});

test('an OFF supply has no simulated terminal current, load current, or power', () => {
  const parts = [
    { id: 'ps', type: 'supply', value: 5, currentLimit: 0.5, enabled: false },
    { id: 'r', type: 'resistor', value: 330 },
    { id: 'l', type: 'led', value: 2 },
  ];
  const wires = [['ps:0', 'r:0'], ['r:1', 'l:0'], ['l:1', 'ps:1']];
  const result = solve(parts, wires, true);
  assert.equal(result.values.ps.i, 0);
  assert.equal(result.current, 0);
  assert.equal(result.power, 0);
  assert.equal(result.values.l.brightness, 0);
  assert.ok(result.wireCurrents.every((current) => current === 0));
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
  const batteryOnlyResult = solve(parts, batteryWires, true);
  assert.ok(batteryOnlyResult.current > 0);
  assert.equal(batteryOnlyResult.values.ps.i, 0);
  assert.ok(batteryOnlyResult.values.battery.i > 0);
  assert.equal(solve(parts, batteryWires, false).current, 0);
});

test('the practice master OFF state disconnects battery current without changing its voltage setting', () => {
  const parts = [
    { id: 'battery', type: 'battery', value: 1.5 },
    { id: 'lamp', type: 'lamp', value: 60, ratedVoltage: 1.5 },
  ];
  const wires = [['battery:0', 'lamp:0'], ['lamp:1', 'battery:1']];
  assert.ok(solve(parts, wires, true).current > 0);
  const outputBefore = parts[0].value;
  const result = solve(parts, wires, false);
  assert.equal(result.current, 0);
  assert.equal(result.power, 0);
  assert.equal(result.values.battery.i, 0);
  assert.ok(result.wireCurrents.every((current) => current === 0));
  assert.equal(parts[0].value, outputBefore);
});

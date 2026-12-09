import test from 'node:test';
import assert from 'node:assert/strict';
import { LAB_THEME, calibratePBRMaterial } from './lab-theme.js';
import { encodeResistorBands } from './lab-textures.js';
import { VOLTAIC_TOKENS } from './label-fit.js';

test('LAB_THEME matches Volume. 1 Daylight Cleanlab core tokens', () => {
  assert.equal(LAB_THEME.id, 'daylight-cleanlab');
  assert.equal(LAB_THEME.wallMain, '#f4f4f2');
  assert.equal(LAB_THEME.ink, '#111110');
  assert.equal(LAB_THEME.accent, '#f7f249');
  assert.equal(VOLTAIC_TOKENS.ink, LAB_THEME.ink);
  assert.equal(VOLTAIC_TOKENS.paper, LAB_THEME.wallMain);
  assert.equal(VOLTAIC_TOKENS.accent, LAB_THEME.accent);
});

test('calibratePBRMaterial boosts metallic reflections and softens matte housings', () => {
  const metal = { isMeshStandardMaterial: true, metalness: 0.9, roughness: 0.2, name: 'Metal_Silver', envMapIntensity: 1 };
  const matte = { isMeshStandardMaterial: true, metalness: 0.05, roughness: 0.85, name: 'Plastic_Body', envMapIntensity: 1 };
  const lens = { isMeshPhysicalMaterial: true, metalness: 0.0, roughness: 0.1, name: 'LED_Lens', envMapIntensity: 1 };

  calibratePBRMaterial(metal);
  calibratePBRMaterial(matte);
  calibratePBRMaterial(lens);

  assert.ok(metal.envMapIntensity > matte.envMapIntensity);
  assert.equal(metal.envMapIntensity, 1.25);
  assert.equal(matte.envMapIntensity, 0.72);
  assert.equal(lens.envMapIntensity, 1.15);
});

test('encodeResistorBands computes standard IEC 60062 4-band and 5-band codes', () => {
  const r220 = encodeResistorBands(220, 4);
  assert.deepEqual(r220.colors, ['red', 'red', 'brown', 'gold']);

  const r1k = encodeResistorBands(1000, 4);
  assert.deepEqual(r1k.colors, ['brown', 'black', 'red', 'gold']);

  const r4k7 = encodeResistorBands(4700, 4);
  assert.deepEqual(r4k7.colors, ['yellow', 'violet', 'red', 'gold']);

  const r10k5 = encodeResistorBands(10000, 5);
  assert.deepEqual(r10k5.colors, ['brown', 'black', 'black', 'red', 'brown']);
});

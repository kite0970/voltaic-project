import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOLTAIC_TOKENS,
  estimateTextWidthEm,
  computeFittedText,
  formatCompactPartLabel,
  staggerPinHeights,
  contrastPaletteForSurface,
} from './label-fit.js';

test('wide surface model fits text directly on surface with safe margin', () => {
  const fit = computeFittedText({
    text: '제품 작동 테스트',
    modelWidth: 1.1,
    baseFontSize: 0.07,
    minFontSize: 0.036,
    maxLines: 2,
  });
  assert.equal(fit.mode, 'surface');
  assert.equal(fit.useCallout, false);
  assert.ok(fit.maxWidth <= 1.1 * 0.86 + 1e-6);
  assert.ok(fit.fontSize >= 0.036 && fit.fontSize <= 0.07);
});

test('long text on medium model shrinks font or switches to compactText before callout', () => {
  const fit = computeFittedText({
    text: '아주 긴 부품 안내 설명 문장이 모델 폭보다 넓습니다',
    compactText: 'R1 · 330Ω',
    modelWidth: 0.45,
    baseFontSize: 0.085,
    minFontSize: 0.045,
    maxLines: 2,
  });
  assert.equal(fit.mode, 'compact');
  assert.equal(fit.text, 'R1 · 330Ω');
  assert.equal(fit.useCallout, false);
});

test('narrow or small model escalates to floating callout pill with leader line', () => {
  const fit = computeFittedText({
    text: '저항 · 330Ω',
    compactText: '저항 330Ω',
    modelWidth: 0.22,
    baseFontSize: 0.09,
    minFontSize: 0.036,
  });
  assert.equal(fit.mode, 'callout');
  assert.equal(fit.useCallout, true);
  assert.ok(fit.pillWidth > 0.45);
  assert.ok(fit.pillHeight > 0.08);
});

test('dense pin headers receive 2-tier staggered Y offsets while spaced pins stay on baseY', () => {
  const densePins = [
    { id: 'D13', position: [-0.06, 0.19, -0.57] },
    { id: 'D12', position: [0.0, 0.19, -0.57] },
    { id: 'D11', position: [0.06, 0.19, -0.57] },
    { id: 'FAR', position: [0.55, 0.19, -0.57] },
  ];
  const map = staggerPinHeights(densePins, { minSpacing: 0.12, baseY: 0.07, stepY: 0.055 });
  assert.equal(map.get('D13'), 0.07);
  assert.equal(map.get('D12'), 0.125);
  assert.equal(map.get('D11'), 0.07);
  assert.equal(map.get('FAR'), 0.07);
});

test('compact part label and dark surface contrast palette use VOLTAIC design tokens', () => {
  assert.equal(formatCompactPartLabel({ name: '스위치', type: 'switch', value: 1 }), '스위치 · ON');
  assert.equal(formatCompactPartLabel({ name: '저항', type: 'resistor', value: 330, unit: 'Ω' }), '저항 330Ω');
  assert.ok(estimateTextWidthEm('한글') > estimateTextWidthEm('AB'));

  const dark = contrastPaletteForSurface('dark', 'normal');
  assert.equal(dark.text, '#ffffff');
  assert.equal(dark.bg, VOLTAIC_TOKENS.ink);

  const err = contrastPaletteForSurface('light', 'critical');
  assert.equal(err.border, VOLTAIC_TOKENS.danger);
});

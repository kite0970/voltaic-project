// VOLTAIC Volume. 1 Design System tokens + 5-step Adaptive Model-Text Overflow Guard

export const VOLTAIC_TOKENS = {
  paper: '#f4f4f2',
  paperGrid: '#e5e5e0',
  paperGridMajor: '#d0d0ca',
  surface: '#ffffff',
  surfaceSunken: '#ecece8',
  line: '#d6d6d2',
  lineStrong: '#8e8e88',
  ink: '#111110',
  ink2: '#3a3a38',
  ink3: '#656561',
  inkDisabled: '#9c9c96',
  accent: '#f7f249',
  primary: '#f7f249',
  primaryStrong: '#dbd416',
  primaryHover: '#ebe52d',
  primarySoft: '#fcf9c4',
  primaryInk: '#111110',
  ok: '#12a150',
  okSoft: '#e2f5e9',
  okInk: '#0b6b35',
  warn: '#ee7a12',
  warnSoft: '#ffeedd',
  warnInk: '#8a3b00',
  danger: '#d93636',
  dangerSoft: '#fde8e8',
  dangerInk: '#a11f1f',
  wireFault: '#ff2bd6',
  flow: '#f5b800',
};

/**
 * Estimate visual text width in em units.
 * Korean Hangul/CJK characters take ~1.0em, ASCII/digits ~0.62em, spaces ~0.35em.
 */
export function estimateTextWidthEm(text) {
  const s = String(text ?? '');
  let em = 0;
  for (const ch of s) {
    if (ch === '\n') continue;
    if (/[가-힣ㄱ-ㅎㅏ-ㅣ\u4e00-\u9fff]/.test(ch)) em += 1.0;
    else if (ch === ' ') em += 0.35;
    else if (/[·•—×Ω°]/.test(ch)) em += 0.8;
    else em += 0.62;
  }
  return Math.max(0.5, em);
}

/**
 * Step 1~4: Adaptive Model-Text Fit Policy.
 * Determines whether a text guide fits on a model's surface, should switch to compact form,
 * or must escalate to an external floating Pill + Leader Line callout.
 */
export function computeFittedText({
  text,
  compactText = null,
  modelWidth = 0.6,
  marginRatio = 0.86,
  baseFontSize = 0.085,
  minFontSize = 0.036,
  maxLines = 2,
  surfaceMinWidth = 0.34,
} = {}) {
  const full = String(text ?? '').trim();
  const safeWidth = Math.max(0.08, Number(modelWidth || 0) * marginRatio);

  const fitLine = (str, lines) => {
    const em = estimateTextWidthEm(str);
    // Longest line width when wrapped across `lines`
    const perLineEm = Math.max(1, em / Math.max(1, lines));
    const ideal = Math.min(baseFontSize, safeWidth / (perLineEm * 1.08));
    return { em, ideal };
  };

  // Step 1 & 2: Check surface auto-fit + wrap
  if (safeWidth >= surfaceMinWidth) {
    const { ideal } = fitLine(full, maxLines);
    if (ideal >= minFontSize) {
      return {
        mode: 'surface',
        text: full,
        fontSize: Number(ideal.toFixed(4)),
        maxWidth: Number(safeWidth.toFixed(4)),
        maxLines,
        useCallout: false,
      };
    }

    // Step 3: Compact label on surface before giving up surface placement
    if (compactText) {
      const compact = String(compactText).trim();
      const { ideal: compactIdeal } = fitLine(compact, 1);
      if (compactIdeal >= minFontSize) {
        return {
          mode: 'compact',
          text: compact,
          fontSize: Number(compactIdeal.toFixed(4)),
          maxWidth: Number(safeWidth.toFixed(4)),
          maxLines: 1,
          useCallout: false,
        };
      }
    }
  }

  // Step 4: Model width is too narrow or curved -> escalate to floating Pill + Leader Line callout
  const display = String(compactText || full).trim();
  const displayEm = estimateTextWidthEm(display);
  const calloutFont = Math.max(minFontSize, Math.min(baseFontSize * 0.88, 0.068));
  const pillMaxWidth = Math.min(1.15, Math.max(0.46, displayEm * calloutFont * 1.16 + 0.12));
  const linesUsed = Math.min(maxLines, Math.max(1, Math.ceil((displayEm * calloutFont * 1.08) / Math.max(0.2, pillMaxWidth - 0.1))));
  const pillHeight = linesUsed * calloutFont * 1.38 + 0.065;

  return {
    mode: 'callout',
    text: display,
    fontSize: Number(calloutFont.toFixed(4)),
    maxWidth: Number((pillMaxWidth - 0.1).toFixed(4)),
    pillWidth: Number(pillMaxWidth.toFixed(4)),
    pillHeight: Number(pillHeight.toFixed(4)),
    maxLines,
    useCallout: true,
  };
}

/**
 * Convenience helper for compact part readout when unselected.
 */
export function formatCompactPartLabel(part) {
  if (!part) return '';
  if (part.type === 'pcb') return `PCB · ${part.circuit?.parts?.length || 0}부품`;
  if (part.type === 'switch') return `${part.name} · ${part.value ? 'ON' : 'OFF'}`;
  const val = part.value !== undefined && part.value !== null ? `${part.value}${part.unit || ''}` : '';
  return val ? `${part.name} ${val}` : String(part.name || part.type || '');
}

/**
 * Step 5: Compute 2-tier Y staggering for dense pin headers so adjacent pin labels never collide.
 * Expects array of { id, position: [x, y, z] }.
 * Returns Map<id, yOffset>.
 */
export function staggerPinHeights(pins, { minSpacing = 0.14, baseY = 0.068, stepY = 0.056 } = {}) {
  const offsets = new Map();
  if (!Array.isArray(pins) || !pins.length) return offsets;

  // Sort along primary horizontal axis (X then Z) to detect tight neighbor clusters
  const sorted = pins.map((pin, idx) => ({ pin, idx })).sort((a, b) => {
    const dx = (a.pin.position?.[0] || 0) - (b.pin.position?.[0] || 0);
    if (Math.abs(dx) > 1e-4) return dx;
    return (a.pin.position?.[2] || 0) - (b.pin.position?.[2] || 0);
  });

  let tier = 0;
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i].pin;
    let crowded = false;
    if (i > 0) {
      const prev = sorted[i - 1].pin;
      const dist = Math.hypot(
        (cur.position?.[0] || 0) - (prev.position?.[0] || 0),
        (cur.position?.[2] || 0) - (prev.position?.[2] || 0)
      );
      if (dist < minSpacing) crowded = true;
    }
    tier = crowded ? (tier + 1) % 2 : 0;
    offsets.set(cur.id, Number((baseY + tier * stepY).toFixed(4)));
  }
  return offsets;
}

/**
 * Step 5: High-contrast palette selector for dark vs light 3D surfaces (WCAG AA).
 */
export function contrastPaletteForSurface(tone = 'light', status = 'normal') {
  if (status === 'critical' || status === 'danger') {
    return {
      text: VOLTAIC_TOKENS.dangerInk,
      bg: VOLTAIC_TOKENS.dangerSoft,
      border: VOLTAIC_TOKENS.danger,
      outline: '#ffffff',
    };
  }
  if (status === 'warn' || status === 'caution') {
    return {
      text: VOLTAIC_TOKENS.warnInk,
      bg: VOLTAIC_TOKENS.warnSoft,
      border: VOLTAIC_TOKENS.warn,
      outline: '#ffffff',
    };
  }
  if (status === 'ok') {
    return {
      text: VOLTAIC_TOKENS.okInk,
      bg: VOLTAIC_TOKENS.okSoft,
      border: VOLTAIC_TOKENS.ok,
      outline: '#ffffff',
    };
  }
  if (tone === 'dark') {
    return {
      text: '#ffffff',
      bg: VOLTAIC_TOKENS.ink,
      border: VOLTAIC_TOKENS.primaryHover,
      outline: VOLTAIC_TOKENS.ink,
    };
  }
  return {
    text: VOLTAIC_TOKENS.ink,
    bg: VOLTAIC_TOKENS.surface,
    border: VOLTAIC_TOKENS.lineStrong,
    outline: '#ffffff',
  };
}

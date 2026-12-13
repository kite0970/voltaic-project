import * as THREE from 'three';

// ── KS C IEC 60062 Resistor Color Band Encoder ────────────────────────────────
export const RESISTOR_COLORS = Object.freeze({
  black: '#18181b',
  brown: '#78350f',
  red: '#dc2626',
  orange: '#ea580c',
  yellow: '#facc15',
  green: '#16a34a',
  blue: '#2563eb',
  violet: '#7c3aed',
  gray: '#6b7280',
  white: '#f8fafc',
  gold: '#ca8a04',
  silver: '#94a3b8',
});

const DIGITS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'gray', 'white'];
const EXP_TO_COLOR = {
  [-2]: 'silver',
  [-1]: 'gold',
  0: 'black',
  1: 'brown',
  2: 'red',
  3: 'orange',
  4: 'yellow',
  5: 'green',
  6: 'blue',
  7: 'violet',
  8: 'gray',
  9: 'white',
};
const TOL_TO_COLOR = { 1: 'brown', 2: 'red', 0.5: 'green', 0.25: 'blue', 0.1: 'violet', 5: 'gold', 10: 'silver' };

export function encodeResistorBands(ohms, bands = 4, tolerance) {
  const safeOhms = Math.max(0.1, Number.isFinite(ohms) ? ohms : 330);
  const tol = tolerance ?? (bands === 5 ? 1 : 5);
  const tolColor = TOL_TO_COLOR[tol] || 'gold';

  if (bands === 5) {
    let exp = Math.floor(Math.log10(safeOhms)) - 2;
    let sig = Math.round(safeOhms / 10 ** exp);
    if (sig >= 1000) {
      sig = Math.round(sig / 10);
      exp += 1;
    }
    sig = Math.min(999, Math.max(100, sig));
    exp = Math.min(9, Math.max(-2, exp));
    const colors = [
      DIGITS[Math.floor(sig / 100)] || 'brown',
      DIGITS[Math.floor(sig / 10) % 10] || 'black',
      DIGITS[sig % 10] || 'black',
      EXP_TO_COLOR[exp] || 'black',
      tolColor,
    ];
    return {
      bands: 5,
      tolerance: tol,
      colors,
      hexes: colors.map((c) => RESISTOR_COLORS[c]),
      bodyHex: '#93c5fd',
      bodyStrokeHex: '#3b82f6',
    };
  }

  let exp = Math.floor(Math.log10(safeOhms)) - 1;
  let sig = Math.round(safeOhms / 10 ** exp);
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  sig = Math.min(99, Math.max(10, sig));
  exp = Math.min(9, Math.max(-2, exp));
  const colors = [
    DIGITS[Math.floor(sig / 10)] || 'brown',
    DIGITS[sig % 10] || 'black',
    EXP_TO_COLOR[exp] || 'black',
    tolColor,
  ];
  return {
    bands: 4,
    tolerance: tol,
    colors,
    hexes: colors.map((c) => RESISTOR_COLORS[c]),
    bodyHex: '#e9d5b0',
    bodyStrokeHex: '#c4a574',
  };
}

const resistorTexCache = new Map();

export function getResistorBandTexture({ resistance = 330, bands = 4, tolerance, ratedPower = 0.25 } = {}) {
  if (typeof document === 'undefined') return null;
  const rVal = Math.max(0.1, Number.isFinite(resistance) ? resistance : 330);
  const key = `${rVal.toPrecision(4)}|${bands}|${tolerance ?? ''}|${ratedPower >= 1 ? 'cement' : 'film'}`;
  if (resistorTexCache.has(key)) return resistorTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (ratedPower >= 1) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 26, 64);
    ctx.fillRect(486, 0, 26, 64);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = rVal >= 1000 ? `${(rVal / 1000).toFixed(1)}kΩ ${ratedPower}W` : `${Math.round(rVal)}Ω ${ratedPower}W`;
    ctx.fillText(label, 256, 32);
  } else {
    const encoded = encodeResistorBands(rVal, bands, tolerance);
    ctx.fillStyle = encoded.bodyHex;
    ctx.fillRect(0, 0, 512, 64);

    ctx.fillStyle = encoded.bodyStrokeHex;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, 0, 30, 64);
    ctx.fillRect(482, 0, 30, 64);
    ctx.globalAlpha = 1;

    const positions =
      encoded.bands === 5
        ? [[0.11, 0.18], [0.24, 0.31], [0.37, 0.44], [0.50, 0.57], [0.78, 0.85]]
        : [[0.13, 0.21], [0.29, 0.37], [0.45, 0.53], [0.76, 0.84]];

    for (let i = 0; i < encoded.hexes.length; i++) {
      const [u0, u1] = positions[i];
      const x = Math.round(u0 * 512);
      const w = Math.max(3, Math.round((u1 - u0) * 512));
      ctx.fillStyle = encoded.hexes[i];
      ctx.fillRect(x, 0, w, 64);
      if (['white', 'yellow', 'silver', 'gold'].includes(encoded.colors[i])) {
        ctx.fillStyle = 'rgba(17, 17, 16, 0.24)';
        ctx.fillRect(x, 0, 2, 64);
        ctx.fillRect(x + w - 2, 0, 2, 64);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  resistorTexCache.set(key, texture);
  return texture;
}

// ── Procedural Architectural PBR Textures (Zero Network Footprint) ────────────
const archTexCache = new Map();

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Seamless 2048x2048 architectural schematic circuit floor texture on satin warm-gray concrete.
 * Text-free, fine-line, softly translucent schematic layer composited over concrete grain.
 */
export function getEpoxyFloorTexture(repeatX = 5, repeatY = 5) {
  const cacheKey = `floor:${repeatX}x${repeatY}`;
  if (archTexCache.has(cacheKey)) return archTexCache.get(cacheKey);
  const S = 2048;
  const canvas = makeCanvas(S, S);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // 1. Satin warm-gray polished concrete base
  ctx.fillStyle = '#e2e0d9';
  ctx.fillRect(0, 0, S, S);

  // Subtle concrete troweling & mineral grain (deterministic LCG)
  let seed = 1337;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 120; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 60 + rand() * 180;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, rad);
    grad.addColorStop(0, rand() > 0.45 ? 'rgba(255,255,252,0.12)' : 'rgba(155,150,140,0.07)');
    grad.addColorStop(1, 'rgba(226,224,217,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(17,17,16,0.022)' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }

  // Ultra-faint drafting dot grid (64px pitch)
  ctx.fillStyle = 'rgba(17, 17, 16, 0.045)';
  for (let y = 32; y < S; y += 64) {
    for (let x = 32; x < S; x += 64) {
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  // 2. Draw crisp text-free fine-line schematic onto dedicated transparent layer,
  //    then composite with uniform alpha so intersections stay silky-clean.
  const layer = makeCanvas(S, S);
  const g = layer.getContext('2d');

  const YELLOW = '#e6cf12';
  const YELLOW_SOFT = '#ebd94a';
  const INK = 'rgba(69, 72, 77, 0.36)';
  const INK_SOFT = 'rgba(105, 110, 116, 0.22)';

  g.lineCap = 'round';
  g.lineJoin = 'round';

  const drawTrace = (pts, color = YELLOW, width = 3.4) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.stroke();
  };

  const drawNode = (x, y, r = 5.5, color = YELLOW, hollow = false) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (hollow) {
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000000';
      g.fill();
      g.restore();
      g.strokeStyle = color;
      g.lineWidth = 2.6;
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
  };

  const clearBox = (x, y, w, h) => {
    g.clearRect(x, y, w, h);
  };

  // Pure geometric schematic symbols (no text)
  const drawResistor = (cx, cy, vertical = false, color = YELLOW) => {
    g.save();
    g.translate(cx, cy);
    if (vertical) g.rotate(Math.PI / 2);
    clearBox(-58, -22, 116, 44);
    g.strokeStyle = color;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(-62, 0);
    g.lineTo(-46, 0);
    const peaks = [-36, -21, -6, 9, 24, 39];
    peaks.forEach((px, i) => g.lineTo(px, i % 2 === 0 ? -15 : 15));
    g.lineTo(48, 0);
    g.lineTo(62, 0);
    g.stroke();
    g.restore();
  };

  const drawCapacitor = (cx, cy, vertical = false, color = YELLOW) => {
    g.save();
    g.translate(cx, cy);
    if (vertical) g.rotate(Math.PI / 2);
    clearBox(-22, -30, 44, 60);
    g.strokeStyle = color;
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(-46, 0);
    g.lineTo(-10, 0);
    g.moveTo(10, 0);
    g.lineTo(46, 0);
    g.moveTo(-10, -25);
    g.lineTo(-10, 25);
    g.moveTo(10, -25);
    g.lineTo(10, 25);
    g.stroke();
    g.restore();
  };

  const drawInductor = (cx, cy, vertical = false, color = YELLOW) => {
    g.save();
    g.translate(cx, cy);
    if (vertical) g.rotate(Math.PI / 2);
    clearBox(-62, -24, 124, 34);
    g.strokeStyle = color;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(-68, 0);
    g.lineTo(-52, 0);
    for (let i = 0; i < 4; i++) {
      g.arc(-39 + i * 26, 0, 13, Math.PI, 0, false);
    }
    g.lineTo(68, 0);
    g.stroke();
    g.restore();
  };

  const drawDiode = (cx, cy, vertical = false, isLed = false, color = YELLOW) => {
    g.save();
    g.translate(cx, cy);
    if (vertical) g.rotate(Math.PI / 2);
    clearBox(-30, -26, 60, 52);
    g.strokeStyle = color;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(-46, 0);
    g.lineTo(-18, 0);
    g.moveTo(18, 0);
    g.lineTo(46, 0);
    g.stroke();
    g.beginPath();
    g.moveTo(-18, -19);
    g.lineTo(-18, 19);
    g.lineTo(16, 0);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.moveTo(18, -21);
    g.lineTo(18, 21);
    g.stroke();
    if (isLed) {
      g.lineWidth = 2.4;
      for (const ox of [-5, 11]) {
        g.beginPath();
        g.moveTo(ox, -25);
        g.lineTo(ox + 14, -40);
        g.moveTo(ox + 14, -40);
        g.lineTo(ox + 6, -38);
        g.moveTo(ox + 14, -40);
        g.lineTo(ox + 12, -32);
        g.stroke();
      }
    }
    g.restore();
  };

  const drawGround = (cx, cy, color = INK) => {
    g.strokeStyle = color;
    g.lineWidth = 3.0;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx, cy + 26);
    g.moveTo(cx - 22, cy + 26);
    g.lineTo(cx + 22, cy + 26);
    g.moveTo(cx - 14, cy + 36);
    g.lineTo(cx + 14, cy + 36);
    g.moveTo(cx - 6, cy + 46);
    g.lineTo(cx + 6, cy + 46);
    g.stroke();
  };

  const drawBattery = (cx, cy, color = YELLOW) => {
    clearBox(cx - 28, cy - 38, 56, 76);
    g.strokeStyle = color;
    g.lineWidth = 3.3;
    g.beginPath();
    g.moveTo(cx, cy - 50);
    g.lineTo(cx, cy - 16);
    g.moveTo(cx - 26, cy - 16);
    g.lineTo(cx + 26, cy - 16);
    g.moveTo(cx - 14, cy - 2);
    g.lineTo(cx + 14, cy - 2);
    g.moveTo(cx - 26, cy + 12);
    g.lineTo(cx + 26, cy + 12);
    g.moveTo(cx - 14, cy + 26);
    g.lineTo(cx + 14, cy + 26);
    g.moveTo(cx, cy + 26);
    g.lineTo(cx, cy + 50);
    g.stroke();
  };

  const drawSwitch = (cx, cy, color = YELLOW) => {
    clearBox(cx - 38, cy - 28, 76, 44);
    g.strokeStyle = color;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(cx - 46, cy);
    g.lineTo(cx - 26, cy);
    g.moveTo(cx + 26, cy);
    g.lineTo(cx + 46, cy);
    g.moveTo(cx - 26, cy);
    g.lineTo(cx + 20, cy - 22);
    g.stroke();
    drawNode(cx - 26, cy, 5.5, color, true);
    drawNode(cx + 26, cy, 5.5, color, true);
  };

  const drawOpAmp = (cx, cy, color = YELLOW) => {
    g.save();
    g.beginPath();
    g.moveTo(cx - 50, cy - 46);
    g.lineTo(cx - 50, cy + 46);
    g.lineTo(cx + 52, cy);
    g.closePath();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000000';
    g.fill();
    g.restore();
    g.strokeStyle = color;
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(cx - 50, cy - 46);
    g.lineTo(cx - 50, cy + 46);
    g.lineTo(cx + 52, cy);
    g.closePath();
    g.stroke();
  };

  const drawTransistor = (cx, cy, color = YELLOW) => {
    g.save();
    g.beginPath();
    g.arc(cx, cy, 38, 0, Math.PI * 2);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000000';
    g.fill();
    g.restore();
    g.strokeStyle = color;
    g.lineWidth = 3.1;
    g.beginPath();
    g.arc(cx, cy, 38, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 52, cy);
    g.lineTo(cx - 14, cy);
    g.moveTo(cx - 14, cy - 20);
    g.lineTo(cx - 14, cy + 20);
    g.moveTo(cx - 14, cy - 8);
    g.lineTo(cx + 16, cy - 24);
    g.lineTo(cx + 16, cy - 48);
    g.moveTo(cx - 14, cy + 8);
    g.lineTo(cx + 16, cy + 24);
    g.lineTo(cx + 16, cy + 48);
    g.stroke();
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(cx + 13, cy + 22);
    g.lineTo(cx + 1, cy + 22);
    g.lineTo(cx + 6, cy + 12);
    g.closePath();
    g.fill();
  };

  const drawIC = (cx, cy, w, h, pinsPerSide, color = INK) => {
    clearBox(cx - w / 2, cy - h / 2, w, h);
    g.strokeStyle = color;
    g.lineWidth = 3.4;
    g.strokeRect(cx - w / 2, cy - h / 2, w, h);
    // Subtle inner package outline & pin-1 notch
    g.lineWidth = 1.8;
    g.strokeRect(cx - w / 2 + 14, cy - h / 2 + 14, w - 28, h - 28);
    g.lineWidth = 3.0;
    g.beginPath();
    g.arc(cx, cy - h / 2, 14, 0, Math.PI, false);
    g.stroke();
    const step = h / (pinsPerSide + 1);
    for (let i = 1; i <= pinsPerSide; i++) {
      const py = cy - h / 2 + i * step;
      drawTrace([[cx - w / 2 - 36, py], [cx - w / 2, py]], color, 2.8);
      drawTrace([[cx + w / 2, py], [cx + w / 2 + 36, py]], color, 2.8);
      drawNode(cx - w / 2 - 36, py, 4.5, YELLOW, true);
      drawNode(cx + w / 2 + 36, py, 4.5, YELLOW, true);
    }
  };

  // Seamless Border-Connected Main Bus Network (exits at 256, 768, 1280, 1792)
  drawTrace([[0, 256], [512, 256], [576, 320], [1024, 320], [1088, 256], [2048, 256]], YELLOW, 3.6);
  drawTrace([[0, 768], [320, 768], [384, 704], [832, 704], [896, 768], [1536, 768], [1600, 832], [1856, 832], [1920, 768], [2048, 768]], INK, 2.8);
  drawTrace([[0, 1280], [640, 1280], [704, 1344], [1216, 1344], [1280, 1280], [2048, 1280]], YELLOW, 3.6);
  drawTrace([[0, 1792], [448, 1792], [512, 1728], [1152, 1728], [1216, 1792], [2048, 1792]], INK, 2.8);

  drawTrace([[256, 0], [256, 512], [320, 576], [320, 1088], [256, 1152], [256, 2048]], YELLOW, 3.6);
  drawTrace([[768, 0], [768, 448], [832, 512], [832, 960], [768, 1024], [768, 2048]], INK, 2.6);
  drawTrace([[1280, 0], [1280, 576], [1344, 640], [1344, 1216], [1280, 1280], [1280, 2048]], YELLOW, 3.6);
  drawTrace([[1792, 0], [1792, 640], [1728, 704], [1728, 1408], [1792, 1472], [1792, 2048]], INK, 2.6);

  // Fine parallel twin PCB bus traces
  drawTrace([[0, 278], [498, 278], [562, 342], [1036, 342], [1100, 278], [2048, 278]], YELLOW_SOFT, 1.8);
  drawTrace([[0, 1302], [628, 1302], [692, 1366], [1228, 1366], [1292, 1302], [2048, 1302]], YELLOW_SOFT, 1.8);
  drawTrace([[1302, 0], [1302, 564], [1366, 628], [1366, 1228], [1302, 1292], [1302, 2048]], YELLOW_SOFT, 1.8);
  drawTrace([[278, 1164], [278, 2048]], INK_SOFT, 1.6);
  drawTrace([[278, 0], [278, 500]], INK_SOFT, 1.6);

  // Local sub-circuits & 45-degree chamfered interconnect branches
  drawTrace([[512, 256], [512, 512], [640, 512]], YELLOW, 3.0);
  drawTrace([[640, 512], [640, 704]], INK, 2.6);
  drawTrace([[960, 320], [960, 540], [1088, 540]], YELLOW, 3.0);
  drawTrace([[1088, 540], [1088, 768]], YELLOW, 3.0);
  drawTrace([[1536, 256], [1536, 480], [1664, 480], [1664, 768]], YELLOW, 3.0);
  drawTrace([[1280, 960], [1536, 960], [1600, 1024], [1600, 1280]], YELLOW, 3.0);
  drawTrace([[448, 1280], [448, 1536], [640, 1536], [640, 1728]], YELLOW, 3.0);
  drawTrace([[960, 1344], [960, 1568], [1152, 1568], [1152, 1728]], YELLOW, 3.0);
  drawTrace([[1472, 1280], [1472, 1568], [1664, 1568], [1664, 1792]], YELLOW, 3.0);
  drawTrace([[320, 960], [512, 960], [576, 1024], [768, 1024]], YELLOW, 3.0);
  drawTrace([[1024, 960], [1024, 1152], [1280, 1152]], INK, 2.6);

  drawTrace([[832, 980], [902, 980]], INK, 2.4);
  drawTrace([[832, 1068], [902, 1068]], INK, 2.4);
  drawTrace([[1146, 980], [1280, 980]], YELLOW, 2.8);
  drawTrace([[1146, 1068], [1280, 1068]], YELLOW, 2.8);

  // Pure geometric schematic symbols
  drawIC(1024, 1024, 168, 206, 4, INK);

  drawResistor(384, 256, false, YELLOW);
  drawResistor(1408, 256, false, YELLOW);
  drawResistor(576, 704, false, INK);
  drawResistor(1088, 650, true, YELLOW);
  drawResistor(512, 1280, false, YELLOW);
  drawResistor(1568, 1568, false, YELLOW);
  drawResistor(1728, 1120, true, INK);

  drawCapacitor(768, 320, false, YELLOW);
  drawCapacitor(1536, 380, true, YELLOW);
  drawCapacitor(640, 1630, true, YELLOW);
  drawCapacitor(1472, 1420, true, YELLOW);
  drawCapacitor(1024, 1728, false, INK);

  drawInductor(1180, 768, false, INK);
  drawInductor(860, 1344, false, YELLOW);

  drawDiode(1664, 620, true, true, YELLOW);
  drawDiode(448, 1410, true, true, YELLOW);
  drawDiode(1420, 960, false, false, YELLOW);
  drawDiode(1560, 1792, false, false, INK);

  drawOpAmp(640, 512, YELLOW);
  drawTransistor(1600, 1152, YELLOW);

  drawBattery(256, 1520, YELLOW);
  drawSwitch(1880, 256, YELLOW);
  drawSwitch(448, 960, YELLOW);

  drawGround(640, 704, INK);
  drawGround(1152, 1728, INK);
  drawGround(1664, 1792, INK);
  drawGround(256, 1792, INK);

  const junctions = [
    [256, 256], [512, 256], [768, 256], [1280, 256], [1536, 256],
    [256, 768], [768, 768], [1088, 768], [1280, 768], [1664, 768],
    [256, 1280], [448, 1280], [768, 1280], [1280, 1280], [1472, 1280], [1600, 1280],
    [256, 1792], [768, 1792], [1280, 1792], [1664, 1792], [1792, 1792],
  ];
  for (const [jx, jy] of junctions) {
    drawNode(jx, jy, 5.5, YELLOW, false);
  }
  const vias = [
    [320, 768], [960, 320], [1600, 1024], [576, 1024], [960, 1568], [1728, 832], [448, 1792],
  ];
  for (const [vx, vy] of vias) {
    drawNode(vx, vy, 7.5, YELLOW, true);
  }

  // Composite schematic layer onto concrete base with subtle architectural translucency
  ctx.save();
  ctx.globalAlpha = 0.52;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  archTexCache.set(cacheKey, tex);
  return tex;
}

/** Bright satin-silver architectural ESD precision workbench mat (harmonizes with white/chrome/yellow lab) */
export function getESDMatTexture() {
  if (archTexCache.has('esdMat')) return archTexCache.get('esdMat');
  const canvas = makeCanvas(1024, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Clean architectural light cool-gray ESD surface
  ctx.fillStyle = '#e7eaec';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle brushed matte grain
  let seed = 4099;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(17,17,16,0.022)';
    ctx.fillRect(rand() * 1024, rand() * 512, 2, 2);
  }

  // Minor 32px metric grid
  ctx.strokeStyle = 'rgba(17, 17, 16, 0.055)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 488);
    ctx.stroke();
  }
  for (let y = 32; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(1000, y);
    ctx.stroke();
  }

  // Major 128px precision grid
  ctx.strokeStyle = 'rgba(17, 17, 16, 0.13)';
  ctx.lineWidth = 1.5;
  for (let x = 128; x < 1024; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 488);
    ctx.stroke();
  }
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(1000, y);
    ctx.stroke();
  }

  // Crisp hairline perimeter & vivid yellow lab corner brackets
  ctx.strokeStyle = 'rgba(17, 17, 16, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 976, 464);

  ctx.strokeStyle = '#f2dc18';
  ctx.lineWidth = 4;
  const corners = [[24, 24, 1, 1], [1000, 24, -1, 1], [24, 488, 1, -1], [1000, 488, -1, -1]];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 26);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 26, cy);
    ctx.stroke();
  }

  // Minimalist technical markings
  ctx.fillStyle = 'rgba(17, 17, 16, 0.48)';
  ctx.font = '600 13px monospace';
  ctx.fillText('Volum.1 · ESD PRECISION BENCH SURFACE · 10^6–10^9 Ω/SQ', 44, 474);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#111110';
  ctx.fillText('GND SNAP ⏚', 980, 474);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  archTexCache.set('esdMat', tex);
  return tex;
}

/** Perforated dark anodized aluminum pegboard pattern for back wall */
export function getPegboardTexture() {
  if (archTexCache.has('pegboard')) return archTexCache.get('pegboard');
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2b3036';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#121518';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y + 1.1, 5.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  archTexCache.set('pegboard', tex);
  return tex;
}

/** Soft radial optical glow texture for LEDs, lamps, and current pulse halos */
export function getOpticalGlowTexture() {
  if (archTexCache.has('glow')) return archTexCache.get('glow');
  const canvas = makeCanvas(128, 128);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  archTexCache.set('glow', tex);
  return tex;
}

/**
 * Procedural 3D breathable air-mesh fabric texture (color map + bump map)
 * calibrated to Volume. 1 Warm Lemon (#F7F249) for the ergonomic lab drafting chair.
 */
export function getChairMeshTextures() {
  if (archTexCache.has('chairMesh')) return archTexCache.get('chairMesh');
  const S = 256;
  const colorCanvas = makeCanvas(S, S);
  const bumpCanvas = makeCanvas(S, S);
  if (!colorCanvas || !bumpCanvas) return { map: null, bumpMap: null };

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  // Deep shadow undertone inside woven mesh cells
  cCtx.fillStyle = '#aba41e';
  cCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, S, S);

  // Staggered 3D air-mesh woven dimple grid
  const stepX = 16;
  const stepY = 14;
  for (let row = 0; row <= S / stepY + 1; row++) {
    const y = row * stepY;
    const xOff = (row % 2) * (stepX / 2);
    for (let col = -1; col <= S / stepX + 1; col++) {
      const x = col * stepX + xOff;

      // Woven thread ridge highlight around each cell
      cCtx.strokeStyle = '#f7f249';
      cCtx.lineWidth = 3.2;
      cCtx.beginPath();
      cCtx.ellipse(x, y, 6.2, 5.2, 0, 0, Math.PI * 2);
      cCtx.stroke();

      // Subtle inner warm-lemon sheen
      cCtx.fillStyle = '#d9d234';
      cCtx.beginPath();
      cCtx.ellipse(x, y, 4.0, 3.3, 0, 0, Math.PI * 2);
      cCtx.fill();

      // Micro air-mesh pore center
      cCtx.fillStyle = '#878114';
      cCtx.beginPath();
      cCtx.ellipse(x, y + 0.6, 2.0, 1.6, 0, 0, Math.PI * 2);
      cCtx.fill();

      // Bump map: bright woven threads, dark pores
      bCtx.strokeStyle = '#f2f2f2';
      bCtx.lineWidth = 3.4;
      bCtx.beginPath();
      bCtx.ellipse(x, y, 6.2, 5.2, 0, 0, Math.PI * 2);
      bCtx.stroke();

      bCtx.fillStyle = '#181818';
      bCtx.beginPath();
      bCtx.ellipse(x, y, 2.4, 2.0, 0, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 8);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 8);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  const pair = { map, bumpMap };
  archTexCache.set('chairMesh', pair);
  return pair;
}

/**
 * Seamless Volume. 1 Infinity Cyclorama Studio dome texture (vertical studio light gradient).
 * Horizon band matches LAB_THEME.fog.color (#f2f1ed) exactly so the fogged concrete floor blends
 * invisibly into a smooth, wall-free enclosed studio dome in 360° with zero sky/void seams.
 */
export function getStudioCycloramaTexture() {
  if (archTexCache.has('studioCyclorama')) return archTexCache.get('studioCyclorama');
  const W = 512;
  const H = 1024;
  const canvas = makeCanvas(W, H);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Sphere UV v=0 (top of canvas, y=0) is zenith (+Y); v=0.5 (y=H/2) is horizon (Y=0); v=1 (y=H) is nadir (-Y).
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, '#f9f8f5');  // Soft diffused studio zenith overhead
  grad.addColorStop(0.18, '#f5f4f0'); // Gentle overhead studio falloff
  grad.addColorStop(0.34, '#eeede7'); // Subtle mid-dome studio tonal curve for spatial depth
  grad.addColorStop(0.45, '#f0efeb'); // Soft transition into infinity horizon
  grad.addColorStop(0.50, '#f2f1ed'); // Exact LAB_THEME.fog.color (#f2f1ed) at horizon
  grad.addColorStop(0.56, '#f2f1ed'); // Match fog color cleanly just below horizon
  grad.addColorStop(1.0, '#e8e6e0');  // Grounded underside below floor plane
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle deterministic micro-dither to prevent 8-bit gradient banding on large VR displays
  let seed = 7919;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 4500; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(17,17,16,0.014)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  archTexCache.set('studioCyclorama', tex);
  return tex;
}

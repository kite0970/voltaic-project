// Volume. 1 Daylight Cleanlab Theme & PBR Calibration Tokens for VOLT SPACE VR Lab

export const LAB_THEME = Object.freeze({
  id: 'daylight-cleanlab',
  label: 'Volume. 1 클린랩',

  // Scene atmosphere (disabled automatically in immersive-ar / MR mode)
  bg: '#f2f1ed',
  fog: { color: '#f2f1ed', near: 11.5, far: 25 },

  // Architectural palette (MCM LAB Open Gallery × Volume. 1 Light Monotone + Brushed Chrome + Vivid Yellow)
  floor: '#e2e0d9',
  floorGridMinor: '#d2d0c8',
  floorGridMajor: '#bdbbb2',
  esdMat: '#dfe3e6',
  esdBorder: '#c2c8ce',
  wallMain: '#f4f4f2',
  wallSecondary: '#ffffff',
  wallFeature: '#f7e625',
  ceiling: '#f6f6f4',
  baffle: '#e9e9e5',
  mullion: '#cfd4d9',
  chrome: '#dce1e6',
  trim: '#d6d8d4',
  glassTint: '#eef4fa',
  ledRim: '#dfd8ff',
  cabinetBody: '#f8f8f6',
  cabinetDrawer: '#ffffff',
  pegboard: '#e8eae6',
  duct: '#d4d8dc',

  // Volume. 1 semantic ink & accent tokens
  ground: '#ffffff',
  paper: '#f4f4f2',
  surface: '#ffffff',
  surfaceSunken: '#ecece8',
  ink: '#111110',
  ink2: '#3a3a38',
  ink3: '#656561',
  inkDisabled: '#9c9c96',
  line: '#d6d6d2',
  lineStrong: '#8e8e88',

  // Warm Lemon Point Color (#F7F249)
  accent: '#f7f249',
  accentHover: '#ebe52d',
  accentStrong: '#dbd416',
  accentSoft: '#fcf9c4',
  accentInk: '#111110',

  // Spatial UI panels (dark anodized aluminum bezel + crisp paper screen)
  bezel: '#181a1d',
  bezelLight: '#2a2e34',
  panelScreen: '#f7f7f5',
  panelDark: '#15181c',
  panelButton: '#1f2329',
  panelButtonHover: '#2e343d',

  // Functional & safety colors (KEC 121.2 + semantic status)
  ok: '#12a150',
  okSoft: '#e2f5e9',
  okInk: '#0b6b35',
  warn: '#ee7a12',
  warnSoft: '#ffeedd',
  warnInk: '#8a3b00',
  danger: '#d93636',
  dangerSoft: '#fde8e8',
  dangerInk: '#a11f1f',
  flow: '#f5b800',
  wireFault: '#ff2bd6',

  // Lighting rig calibration (ACESFilmic toneMapping, exposure 1.04)
  toneMappingExposure: 1.04,
  ambientIntensity: 0.24,
  hemi: { sky: '#f7faff', ground: '#c8c3ba', intensity: 0.58 },
  keyLight: {
    color: '#fffbf2',
    intensity: 1.38,
    position: [-2.4, 3.65, 2.1],
    shadowMapSize: 2048,
    shadowBounds: 5.5,
    shadowBias: -0.00035,
    shadowNormalBias: 0.02,
  },
  fillLight: { color: '#e6f0ff', intensity: 0.42, position: [4.2, 2.5, -1.2] },
  envIntensity: 0.82,
});

// PBR environment reflection calibration by material archetype
export function calibratePBRMaterial(material) {
  if (!material || (!material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial)) return;
  const metalness = Number(material.metalness ?? 0);
  const roughness = Number(material.roughness ?? 0.5);
  const name = String(material.name || '');

  if (/Lens|Glass|Bulb|LED|Filament|Screen|Display|TouchPanel/i.test(name)) {
    material.envMapIntensity = 1.15;
    return;
  }
  if (/PCB|Solder|Board/i.test(name)) {
    material.envMapIntensity = 0.95;
    return;
  }
  if (metalness >= 0.55) {
    material.envMapIntensity = 1.25;
  } else if (roughness <= 0.35) {
    material.envMapIntensity = 1.05;
  } else {
    material.envMapIntensity = 0.72;
  }
}

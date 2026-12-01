import type { ResistorBandCount, ResistorTolerance } from "./types";

export type ResistorBandColor =
  | "black"
  | "brown"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "violet"
  | "gray"
  | "white"
  | "gold"
  | "silver";

export interface ResistorColorSpec {
  id: ResistorBandColor;
  label: string;
  shortLabel: string;
  hex: string;
  textHex: string;
  /** 유효숫자 (0~9). 금/은은 undefined */
  digit?: number;
  /** 승수 (10^exp) */
  multiplier: number;
  multiplierExp: number;
  multiplierLabel: string;
  /** 허용오차 (±%). 정의된 색상만 오차띠로 사용 */
  tolerance?: ResistorTolerance;
}

/** KS C IEC 60062 표준 저항 색띠 규격표 */
export const RESISTOR_COLOR_TABLE: Record<ResistorBandColor, ResistorColorSpec> = {
  black: {
    id: "black",
    label: "검정 (0)",
    shortLabel: "검",
    hex: "#18181b",
    textHex: "#ffffff",
    digit: 0,
    multiplier: 1,
    multiplierExp: 0,
    multiplierLabel: "×1Ω",
  },
  brown: {
    id: "brown",
    label: "갈색 (1)",
    shortLabel: "갈",
    hex: "#78350f",
    textHex: "#ffffff",
    digit: 1,
    multiplier: 10,
    multiplierExp: 1,
    multiplierLabel: "×10Ω",
    tolerance: 1,
  },
  red: {
    id: "red",
    label: "빨강 (2)",
    shortLabel: "적",
    hex: "#dc2626",
    textHex: "#ffffff",
    digit: 2,
    multiplier: 100,
    multiplierExp: 2,
    multiplierLabel: "×100Ω",
    tolerance: 2,
  },
  orange: {
    id: "orange",
    label: "주황 (3)",
    shortLabel: "주",
    hex: "#ea580c",
    textHex: "#ffffff",
    digit: 3,
    multiplier: 1_000,
    multiplierExp: 3,
    multiplierLabel: "×1kΩ",
  },
  yellow: {
    id: "yellow",
    label: "노랑 (4)",
    shortLabel: "노",
    hex: "#facc15",
    textHex: "#0f172a",
    digit: 4,
    multiplier: 10_000,
    multiplierExp: 4,
    multiplierLabel: "×10kΩ",
  },
  green: {
    id: "green",
    label: "초록 (5)",
    shortLabel: "초",
    hex: "#16a34a",
    textHex: "#ffffff",
    digit: 5,
    multiplier: 100_000,
    multiplierExp: 5,
    multiplierLabel: "×100kΩ",
    tolerance: 0.5,
  },
  blue: {
    id: "blue",
    label: "파랑 (6)",
    shortLabel: "파",
    hex: "#2563eb",
    textHex: "#ffffff",
    digit: 6,
    multiplier: 1_000_000,
    multiplierExp: 6,
    multiplierLabel: "×1MΩ",
    tolerance: 0.25,
  },
  violet: {
    id: "violet",
    label: "보라 (7)",
    shortLabel: "보",
    hex: "#7c3aed",
    textHex: "#ffffff",
    digit: 7,
    multiplier: 10_000_000,
    multiplierExp: 7,
    multiplierLabel: "×10MΩ",
    tolerance: 0.1,
  },
  gray: {
    id: "gray",
    label: "회색 (8)",
    shortLabel: "회",
    hex: "#6b7280",
    textHex: "#ffffff",
    digit: 8,
    multiplier: 100_000_000,
    multiplierExp: 8,
    multiplierLabel: "×100MΩ",
  },
  white: {
    id: "white",
    label: "흰색 (9)",
    shortLabel: "흰",
    hex: "#f8fafc",
    textHex: "#0f172a",
    digit: 9,
    multiplier: 1_000_000_000,
    multiplierExp: 9,
    multiplierLabel: "×1GΩ",
  },
  gold: {
    id: "gold",
    label: "금색 (±5%)",
    shortLabel: "금",
    hex: "#ca8a04",
    textHex: "#ffffff",
    multiplier: 0.1,
    multiplierExp: -1,
    multiplierLabel: "×0.1Ω",
    tolerance: 5,
  },
  silver: {
    id: "silver",
    label: "은색 (±10%)",
    shortLabel: "은",
    hex: "#94a3b8",
    textHex: "#0f172a",
    multiplier: 0.01,
    multiplierExp: -2,
    multiplierLabel: "×0.01Ω",
    tolerance: 10,
  },
};

export const DIGIT_COLORS: readonly ResistorBandColor[] = [
  "black",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "violet",
  "gray",
  "white",
];

/** 첫 번째 색띠는 0(검정)이 올 수 없으므로 1(갈색)~9(흰색) */
export const FIRST_DIGIT_COLORS: readonly ResistorBandColor[] = DIGIT_COLORS.slice(1);

export const MULTIPLIER_COLORS: readonly ResistorBandColor[] = [
  "silver",
  "gold",
  "black",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
];

export const TOLERANCE_COLORS: readonly ResistorBandColor[] = [
  "brown",
  "red",
  "green",
  "blue",
  "violet",
  "gold",
  "silver",
];

const EXP_TO_COLOR: Record<number, ResistorBandColor> = {
  [-2]: "silver",
  [-1]: "gold",
  0: "black",
  1: "brown",
  2: "red",
  3: "orange",
  4: "yellow",
  5: "green",
  6: "blue",
  7: "violet",
  8: "gray",
  9: "white",
};

const TOLERANCE_TO_COLOR: Record<ResistorTolerance, ResistorBandColor> = {
  1: "brown",
  2: "red",
  0.5: "green",
  0.25: "blue",
  0.1: "violet",
  5: "gold",
  10: "silver",
};

export interface EncodedResistorBands {
  bands: ResistorBandCount;
  tolerance: ResistorTolerance;
  /** 순서대로 [1띠, 2띠, (3띠), 승수띠, 오차띠] 색상 ID */
  colors: ResistorBandColor[];
  /** 순서대로 HEX 색상 코드 */
  hexes: string[];
  /** 저항 몸통 배경 색상 (4색띠 탄소피막=베이지, 5색띠 금속피막=하늘색) */
  bodyHex: string;
  bodyStrokeHex: string;
}

/**
 * 저항값(Ω), 색띠 수(4 | 5), 허용오차(%)를 받아 IEC 60062 규격에 맞는 색띠 배열을 반환한다.
 */
export function encodeResistorBands(
  ohms: number,
  bands: ResistorBandCount = 4,
  tolerance?: ResistorTolerance,
): EncodedResistorBands {
  const safeOhms = Math.max(0.1, Number.isFinite(ohms) ? ohms : 330);
  const tol: ResistorTolerance = tolerance ?? (bands === 5 ? 1 : 5);
  const tolColor = TOLERANCE_TO_COLOR[tol] ?? "gold";

  if (bands === 5) {
    // 5색띠: 유효숫자 3자리 (100 ~ 999) × 10^exp
    let exp = Math.floor(Math.log10(safeOhms)) - 2;
    let sig = Math.round(safeOhms / 10 ** exp);
    if (sig >= 1000) {
      sig = Math.round(sig / 10);
      exp += 1;
    }
    sig = Math.min(999, Math.max(100, sig));
    exp = Math.min(9, Math.max(-2, exp));

    const d1 = Math.floor(sig / 100);
    const d2 = Math.floor(sig / 10) % 10;
    const d3 = sig % 10;
    const colors: ResistorBandColor[] = [
      DIGIT_COLORS[d1] ?? "brown",
      DIGIT_COLORS[d2] ?? "black",
      DIGIT_COLORS[d3] ?? "black",
      EXP_TO_COLOR[exp] ?? "black",
      tolColor,
    ];
    return {
      bands: 5,
      tolerance: tol,
      colors,
      hexes: colors.map((c) => RESISTOR_COLOR_TABLE[c].hex),
      bodyHex: "#93c5fd",
      bodyStrokeHex: "#3b82f6",
    };
  }

  // 4색띠: 유효숫자 2자리 (10 ~ 99) × 10^exp
  let exp = Math.floor(Math.log10(safeOhms)) - 1;
  let sig = Math.round(safeOhms / 10 ** exp);
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  sig = Math.min(99, Math.max(10, sig));
  exp = Math.min(9, Math.max(-2, exp));

  const d1 = Math.floor(sig / 10);
  const d2 = sig % 10;
  const colors: ResistorBandColor[] = [
    DIGIT_COLORS[d1] ?? "brown",
    DIGIT_COLORS[d2] ?? "black",
    EXP_TO_COLOR[exp] ?? "black",
    tolColor,
  ];
  return {
    bands: 4,
    tolerance: tol,
    colors,
    hexes: colors.map((c) => RESISTOR_COLOR_TABLE[c].hex),
    bodyHex: "#e9d5b0",
    bodyStrokeHex: "#c4a574",
  };
}

/**
 * 사용자가 색띠(4색띠 또는 5색띠)를 직접 변경했을 때 실제 저항값(Ω)과 허용오차(%)를 역산한다.
 */
export function decodeResistorBands(colors: readonly ResistorBandColor[]): {
  resistance: number;
  bands: ResistorBandCount;
  tolerance: ResistorTolerance;
} {
  if (colors.length === 5) {
    const d1 = RESISTOR_COLOR_TABLE[colors[0]]?.digit ?? 1;
    const d2 = RESISTOR_COLOR_TABLE[colors[1]]?.digit ?? 0;
    const d3 = RESISTOR_COLOR_TABLE[colors[2]]?.digit ?? 0;
    const mult = RESISTOR_COLOR_TABLE[colors[3]]?.multiplier ?? 1;
    const tolerance = RESISTOR_COLOR_TABLE[colors[4]]?.tolerance ?? 1;
    const raw = (d1 * 100 + d2 * 10 + d3) * mult;
    return {
      resistance: Number(raw.toPrecision(6)),
      bands: 5,
      tolerance,
    };
  }

  const d1 = RESISTOR_COLOR_TABLE[colors[0]]?.digit ?? 1;
  const d2 = RESISTOR_COLOR_TABLE[colors[1]]?.digit ?? 0;
  const mult = RESISTOR_COLOR_TABLE[colors[2]]?.multiplier ?? 1;
  const tolerance = RESISTOR_COLOR_TABLE[colors[3]]?.tolerance ?? 5;
  const raw = (d1 * 10 + d2) * mult;
  return {
    resistance: Number(raw.toPrecision(6)),
    bands: 4,
    tolerance,
  };
}

/**
 * 단일 저항 3D 모델(resistor.glb)의 원통형 UV(U ∈ [0, 1])에 매핑할 2D 캔버스 텍스처를 그린다.
 * - U = 0.0: 저항 몸통 좌측 끝 (단자 1 측)
 * - U = 1.0: 저항 몸통 우측 끝 (단자 2 측)
 * - IEC 60062 규격에 따라 유효숫자·승수 띠는 좌측에 일정 간격으로 배치하고,
 *   마지막 허용오차 띠는 우측 캡 위에 넓은 간격(Reading Gap)을 두고 배치한다.
 */
export function paintResistorTextureCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    resistance: number;
    bands?: ResistorBandCount;
    tolerance?: ResistorTolerance;
    ratedW?: number;
  },
) {
  const ratedW = options.ratedW ?? 0.25;
  if (ratedW >= 1) {
    // 시멘트/권선 저항 (5W 등): 백색 세라믹 질감 + 규격 각인
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, 0, Math.round(width * 0.05), height);
    ctx.fillRect(Math.round(width * 0.95), 0, Math.round(width * 0.05), height);
    return;
  }

  const encoded = encodeResistorBands(options.resistance, options.bands ?? 4, options.tolerance);

  // 1. 저항 세라믹 코팅 본체 배경색 (4색띠: 탄소피막 베이지 / 5색띠: 정밀 금속피막 하늘색)
  ctx.fillStyle = encoded.bodyHex;
  ctx.fillRect(0, 0, width, height);

  // 양 끝 캡(End-cap) 음영 디테일
  ctx.fillStyle = encoded.bodyStrokeHex;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(0, 0, Math.round(width * 0.06), height);
  ctx.fillRect(Math.round(width * 0.94), 0, Math.round(width * 0.06), height);
  ctx.globalAlpha = 1.0;

  // 2. IEC 60062 표준 색띠 위치 (U 좌표 비율)
  // 승수띠와 허용오차띠 사이에 약 2.5~3배 넓은 간격(Reading Gap)을 두어 읽는 방향(좌→우)을 명확히 구분
  const bandPositions: [number, number][] =
    encoded.bands === 5
      ? [
          [0.11, 0.18], // 제1색띠 (백의 자리)
          [0.24, 0.31], // 제2색띠 (십의 자리)
          [0.37, 0.44], // 제3색띠 (일의 자리)
          [0.50, 0.57], // 제4색띠 (승수)
          [0.78, 0.85], // 제5색띠 (허용오차 — 넓은 간격 뒤 우측 캡)
        ]
      : [
          [0.13, 0.21], // 제1색띠 (십의 자리 — 좌측 캡)
          [0.29, 0.37], // 제2색띠 (일의 자리)
          [0.45, 0.53], // 제3색띠 (승수)
          [0.76, 0.84], // 제4색띠 (허용오차 — 넓은 간격 뒤 우측 캡)
        ];

  for (let i = 0; i < encoded.hexes.length; i++) {
    const [u0, u1] = bandPositions[i];
    const x = Math.round(u0 * width);
    const w = Math.max(2, Math.round((u1 - u0) * width));
    ctx.fillStyle = encoded.hexes[i];
    ctx.fillRect(x, 0, w, height);

    // 흰색/노란색/은색 등 밝은 색띠는 경계 시인성을 위해 미세 테두리 추가
    const colorId = encoded.colors[i];
    if (colorId === "white" || colorId === "yellow" || colorId === "silver" || colorId === "gold") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
      ctx.fillRect(x, 0, 1, height);
      ctx.fillRect(x + w - 1, 0, 1, height);
    }
  }
}

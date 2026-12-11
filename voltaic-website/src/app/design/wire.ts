/**
 * VOLTAIC 전선 색상 변환 · 두께 · 물리 곡선 엔진 (v4 - 색상 매핑 정규화)
 * 한국전기설비규정 KEC 121.2 식별 색. 2D 화면용.
 * - 전역 변수 오염 없음, 그림자/외곽선 없음
 * - DC -극은 #1E293B 흑색 계열로 고정
 * - 디자인 시스템 추가: 오류 전선은 형광핑크(FAULT)
 */
export const VOLTAIC_WIRE_ENGINE_V4 = Object.freeze({
  version: "4.0-color-fix",

  colors: Object.freeze({
    AC_L1: "#8B4513", // 갈색
    AC_L2: "#1E293B", // 흑색
    AC_L3: "#94A3B8", // 회색
    AC_N: "#2563EB", // 청색
    DC_PLUS: "#EF4444", // 적색
    DC_MINUS: "#1E293B", // 흑색 계열 고정
    PE_GREEN: "#16A34A", // 접지 베이스 녹색
    PE_YELLOW: "#FACC15", // 접지 스트라이프 황색
    FE_PINK: "#EC4899", // 기능성 접지 분홍
    CONTROL_YELLOW: "#EAB308", // 제어/스위치/릴레이 신호선 황색
    SIGNAL_GREEN: "#10B981", // 보조 신호선 녹색
    FAULT: "#ff33cc", // 오류 전선 형광핑크 (디자인 시스템)
  }),

  thickness: Object.freeze({
    thick: 4.2,
    thin: 2.2,
    ground: 3.0,
  }),

  physics: Object.freeze({
    thick: Object.freeze({
      shortThresholdPx: 145,
      uLoopDepthPx: 54,
      minStubPx: 24,
      maxHandlePx: 180,
      tension: 0.58,
      sagRatio: 0.07,
      maxSagPx: 30,
      laneSpacingPx: 10,
      outerPullRatio: 0.22,
      maxOuterPullPx: 80,
    }),
    thin: Object.freeze({
      minStubPx: 14,
      maxHandlePx: 150,
      tension: 0.42,
      sagRatio: 0.28,
      minSagPx: 20,
      maxSagPx: 96,
      laneSpacingPx: 8,
    }),
  }),
});

export type WireType = "AC_L1" | "AC_L2" | "AC_L3" | "AC_N" | "DC_PLUS" | "DC_MINUS" | "PE" | "FE" | "CONTROL" | "SIGNAL_GREEN";
export type Gauge = "thick" | "thin";
type Dir = "up" | "down" | "left" | "right";
export type WirePoint = { x: number; y: number; dir?: Dir; terminalWireCount?: number };
export type WireLayer = {
  wireType: WireType;
  d: string;
  fill: "none";
  stroke: string;
  strokeWidth: number;
  strokeDasharray: string;
  strokeLinecap: "round" | "butt";
  strokeLinejoin: "round";
};
export type WireOpts = {
  gauge?: Gauge;
  laneIndex?: number;
  straight?: boolean;
  uLoopSide?: Dir | "auto";
  outerSide?: Dir | "auto";
};

const ALIAS_TO_WIRE_TYPE: Readonly<Record<string, WireType>> = Object.freeze({
  AC_L1: "AC_L1", L1: "AC_L1", R: "AC_L1", U: "AC_L1", BROWN: "AC_L1", 갈색: "AC_L1",
  AC_L2: "AC_L2", L2: "AC_L2", S: "AC_L2", V: "AC_L2", BLACK: "AC_L2", 흑색: "AC_L2", 검정: "AC_L2",
  AC_L3: "AC_L3", L3: "AC_L3", T: "AC_L3", W: "AC_L3", GREY: "AC_L3", GRAY: "AC_L3", 회색: "AC_L3",
  AC_N: "AC_N", N: "AC_N", NEUTRAL: "AC_N", BLUE: "AC_N", 청색: "AC_N", 파랑: "AC_N",
  DC_PLUS: "DC_PLUS", "DC+": "DC_PLUS", "L+": "DC_PLUS", PLUS: "DC_PLUS", "+": "DC_PLUS", RED: "DC_PLUS", 적색: "DC_PLUS", 빨강: "DC_PLUS",
  DC_MINUS: "DC_MINUS", "DC-": "DC_MINUS", "L-": "DC_MINUS", MINUS: "DC_MINUS", "-": "DC_MINUS", GND: "DC_MINUS", GROUND_DC: "DC_MINUS", 마이너스: "DC_MINUS", 음극: "DC_MINUS",
  PE: "PE", PB: "PE", PBE: "PE", PBU: "PE", EARTH: "PE", GROUND: "PE", PROTECTIVE_EARTH: "PE", 접지: "PE", 보호도체: "PE", 녹황: "PE", 녹색노란색: "PE",
  FE: "FE", FB: "FE", PINK: "FE", 분홍: "FE",
  CONTROL: "CONTROL", CONTROL_YELLOW: "CONTROL", YELLOW: "CONTROL", 황색: "CONTROL", 노랑: "CONTROL",
  SIGNAL: "SIGNAL_GREEN", SIGNAL_GREEN: "SIGNAL_GREEN", GREEN: "SIGNAL_GREEN", 녹색: "SIGNAL_GREEN",
});

const HEX_TO_WIRE_TYPE: Readonly<Record<string, WireType>> = Object.freeze({
  "#8B4513": "AC_L1",
  "#1E293B": "DC_MINUS",
  "#94A3B8": "AC_L3",
  "#2563EB": "AC_N",
  "#EF4444": "DC_PLUS",
  "#16A34A": "PE",
  "#FACC15": "PE",
  "#EC4899": "FE",
  "#EAB308": "CONTROL",
  "#10B981": "SIGNAL_GREEN",
});

/** 다양한 형태의 입력값(코드, 상/극성, 한글/영문 색 이름, HEX)을 표준 wireType으로 변환 */
export function resolveVoltaicWireType(input: unknown): WireType {
  if (!input) return "CONTROL";
  if (typeof input === "object") {
    const o = input as Record<string, unknown>;
    const candidate = o.wireType ?? o.type ?? o.role ?? o.polarity ?? o.phase ?? o.colorKey ?? o.color ?? o.label;
    return resolveVoltaicWireType(candidate);
  }
  const raw = String(input).trim();
  if (!raw) return "CONTROL";
  const upper = raw.toUpperCase();
  if (ALIAS_TO_WIRE_TYPE[upper]) return ALIAS_TO_WIRE_TYPE[upper];
  if (ALIAS_TO_WIRE_TYPE[raw]) return ALIAS_TO_WIRE_TYPE[raw];
  const hex = upper.startsWith("#") ? upper : `#${upper}`;
  return HEX_TO_WIRE_TYPE[hex] ?? "CONTROL";
}

const DIR: Readonly<Record<Dir, { x: number; y: number }>> = Object.freeze({
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
});

const clampNum = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

function safeCoord(pt: WirePoint | undefined, fallback: { x: number; y: number; dir: Dir } = { x: 0, y: 0, dir: "down" }) {
  const x = Number.isFinite(pt?.x) ? pt!.x : fallback.x;
  const y = Number.isFinite(pt?.y) ? pt!.y : fallback.y;
  const dir: Dir = pt?.dir && DIR[pt.dir] ? pt.dir : fallback.dir;
  const wireCount = Number.isFinite(pt?.terminalWireCount) ? pt!.terminalWireCount! : 0;
  return { x, y, dir, wireCount };
}

export function buildVoltaicWirePathV4(rawP1: WirePoint, rawP2?: WirePoint, rawOpts: WireOpts = {}): string {
  const p1 = safeCoord(rawP1);
  const hasP2 = Boolean(rawP2 && Number.isFinite(rawP2.x) && Number.isFinite(rawP2.y));
  const p2 = hasP2 ? safeCoord(rawP2, { x: p1.x, y: p1.y, dir: "up" }) : null;
  const opts = rawOpts ?? {};
  const gauge: Gauge = opts.gauge === "thick" ? "thick" : "thin";
  const laneIndex = Number.isFinite(opts.laneIndex) ? opts.laneIndex! : 0;

  const isSingleWire = !p2 || opts.straight === true || (p1.wireCount === 1 && p2.wireCount === 0) || (p2.wireCount === 1 && p1.wireCount === 0);
  if (isSingleWire) {
    const endX = p2 ? p2.x : p1.x;
    const endY = p2 ? p2.y : p1.y;
    return `M ${p1.x} ${p1.y} L ${endX} ${endY}`;
  }

  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy);
  const v1 = DIR[p1.dir];
  const v2 = DIR[p2.dir];

  if (gauge === "thick") {
    const cfg = VOLTAIC_WIRE_ENGINE_V4.physics.thick;
    const laneOffset = laneIndex * cfg.laneSpacingPx;
    if (dist <= cfg.shortThresholdPx) {
      const depth = cfg.uLoopDepthPx + Math.max(0, laneOffset);
      const side = opts.uLoopSide || "auto";
      let pushX = 0;
      let pushY = 0;
      if (side === "up") pushY = -depth;
      else if (side === "down") pushY = depth;
      else if (side === "left") pushX = -depth;
      else if (side === "right") pushX = depth;
      else {
        const avgX = (v1.x + v2.x) * 0.5;
        const avgY = (v1.y + v2.y) * 0.5;
        pushX = avgX !== 0 ? avgX * depth : 0;
        pushY = avgY !== 0 ? avgY * depth : depth * 0.65;
      }
      const stub = Math.max(cfg.minStubPx, depth * 0.72);
      return `M ${p1.x} ${p1.y} C ${p1.x + v1.x * stub + pushX} ${p1.y + v1.y * stub + pushY}, ${p2.x + v2.x * stub + pushX} ${p2.y + v2.y * stub + pushY}, ${p2.x} ${p2.y}`;
    }
    const handleLen = clampNum(dist * cfg.tension, cfg.minStubPx, cfg.maxHandlePx);
    const sag = clampNum(dist * cfg.sagRatio, 0, cfg.maxSagPx) + laneOffset * 0.5;
    const outerPull = clampNum(dist * cfg.outerPullRatio, 0, cfg.maxOuterPullPx) + Math.max(0, laneOffset);
    let outX = 0;
    let outY = 0;
    const outerSide = opts.outerSide || "auto";
    if (outerSide === "left") outX = -outerPull;
    else if (outerSide === "right") outX = outerPull;
    else if (outerSide === "down") outY = outerPull;
    else if (outerSide === "up") outY = -outerPull;
    else if (Math.abs(dy) >= Math.abs(dx)) outX = (dx >= 0 ? 1 : -1) * outerPull * 0.65;
    else outY = sag;
    return `M ${p1.x} ${p1.y} C ${p1.x + v1.x * handleLen + outX} ${p1.y + v1.y * handleLen + outY}, ${p2.x + v2.x * handleLen + outX} ${p2.y + v2.y * handleLen + outY}, ${p2.x} ${p2.y}`;
  }

  const t = VOLTAIC_WIRE_ENGINE_V4.physics.thin;
  const laneOffset = laneIndex * t.laneSpacingPx;
  const handleLen = clampNum(dist * t.tension, t.minStubPx, t.maxHandlePx);
  const sag = clampNum(dist * t.sagRatio, t.minSagPx, t.maxSagPx) + laneOffset * 0.4;
  const effectiveSag = sag * (v1.y < 0 && v2.y < 0 ? 0.25 : 1);
  return `M ${p1.x} ${p1.y} C ${p1.x + v1.x * handleLen} ${p1.y + v1.y * handleLen + effectiveSag}, ${p2.x + v2.x * handleLen} ${p2.y + v2.y * handleLen + effectiveSag}, ${p2.x} ${p2.y}`;
}

/** 이미 정한 경로 d에 KEC 색·굵기를 입힌 SVG 층. 접지는 녹색 위에 황색 줄무늬 두 층. */
export function wireLayersForPath(d: string, wireInput: unknown = "CONTROL", gauge: Gauge = "thin", scale = 1): WireLayer[] {
  const type = resolveVoltaicWireType(wireInput);
  const c = VOLTAIC_WIRE_ENGINE_V4.colors;
  if (type === "PE") {
    const w = VOLTAIC_WIRE_ENGINE_V4.thickness.ground * scale;
    return [
      { wireType: "PE", d, fill: "none", stroke: c.PE_GREEN, strokeWidth: w, strokeDasharray: "none", strokeLinecap: "round", strokeLinejoin: "round" },
      { wireType: "PE", d, fill: "none", stroke: c.PE_YELLOW, strokeWidth: w, strokeDasharray: `${8 * scale} ${8 * scale}`, strokeLinecap: "butt", strokeLinejoin: "round" },
    ];
  }
  const palette: Record<WireType, string> = {
    AC_L1: c.AC_L1,
    AC_L2: c.AC_L2,
    AC_L3: c.AC_L3,
    AC_N: c.AC_N,
    DC_PLUS: c.DC_PLUS,
    DC_MINUS: c.DC_MINUS,
    PE: c.PE_GREEN,
    FE: c.FE_PINK,
    SIGNAL_GREEN: c.SIGNAL_GREEN,
    CONTROL: c.CONTROL_YELLOW,
  };
  return [
    {
      wireType: type,
      d,
      fill: "none",
      stroke: palette[type] ?? c.CONTROL_YELLOW,
      strokeWidth: VOLTAIC_WIRE_ENGINE_V4.thickness[gauge] * scale,
      strokeDasharray: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
  ];
}

export function buildVoltaicWireLayersV4(rawP1: WirePoint, rawP2: WirePoint | undefined, wireInput: unknown = "CONTROL", rawOpts: WireOpts = {}): WireLayer[] {
  const gauge: Gauge = rawOpts?.gauge === "thick" ? "thick" : "thin";
  return wireLayersForPath(buildVoltaicWirePathV4(rawP1, rawP2, { ...rawOpts, gauge }), wireInput, gauge);
}

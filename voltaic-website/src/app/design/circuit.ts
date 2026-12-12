/**
 * 초보자용 손전등 회로 계산 엔진.
 * CircuitJS·BreadBai와 같은 절점 해석(MNA)으로 전압·전류를 실제로 계산하고,
 * 결과를 보고 위험한 실수를 쉬운 말로 알려 준다.
 *
 * 회로: 건전지 → PB(실행) → 스위치 → 저항 → 부하(LED 또는 꼬마전구) → 건전지 −
 *       합선 전선을 켜면 건전지 + 와 − 가 바로 이어진다.
 */

export type Volts = 1.5 | 3 | 6 | 9 | 12;
export type Ohms = 0 | 22 | 100 | 220 | 470 | 1000;
export type Load = "led" | "lamp";

export type Setup = {
  volts: Volts;
  resistor: Ohms; // 0 = 저항 없이 바로 이음
  load: Load;
  reversed: boolean; // LED를 거꾸로 꽂음
  short: boolean; // 건전지 + 와 − 를 전선으로 바로 이음
  switchOn: boolean;
  power: boolean; // PB1 실행 / PB2 정지
  burned: boolean; // 부하가 이미 타 버림
};

export const DEFAULT_SETUP: Setup = { volts: 9, resistor: 470, load: "led", reversed: false, short: false, switchOn: true, power: true, burned: false };

export const VOLT_OPTIONS: { v: Volts; cells: string }[] = [
  { v: 1.5, cells: "AA 1개" },
  { v: 3, cells: "AA 2개" },
  { v: 6, cells: "AA 4개" },
  { v: 9, cells: "네모 9V" },
  { v: 12, cells: "AA 8개" },
];
export const OHM_OPTIONS: Ohms[] = [0, 22, 100, 220, 470, 1000];

/* ── 부품 값 ── */
const LED_VF = 1.85; // 켜지기 시작하는 전압
const LED_RS = 11; // LED 안쪽 저항 (9V·470Ω에서 Vf ≈ 2.01V가 되게 맞춤)
const LED_MAX_REVERSE = 5; // 거꾸로 견디는 전압 (데이터시트 값)
const LAMP_R = 10; // 3V 0.3A 꼬마전구
const WIRE_R = 0.02;
const SHORT_R = 0.03;
const OPEN_R = 1e9;
const internalR = (v: Volts) => (v === 9 ? 1.8 : 0.12 * (v / 1.5)); // 9V는 2Ω 안팎, AA는 한 개에 0.12Ω

/* ── 절점 해석 ── */
type El = { k: "R"; a: number; b: number; r: number } | { k: "V"; p: number; n: number; v: number };

/** 노드 0은 기준(건전지 −). 노드 전압과 전압원 전류를 돌려준다. */
export function solve(nodeCount: number, els: El[]): number[] {
  const nv = nodeCount - 1;
  const vs = els.filter((e) => e.k === "V");
  const size = nv + vs.length;
  const A = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const z = new Array<number>(size).fill(0);
  const idx = (node: number) => node - 1;
  let vi = 0;
  for (const e of els) {
    if (e.k === "R") {
      const g = 1 / e.r;
      if (e.a) A[idx(e.a)][idx(e.a)] += g;
      if (e.b) A[idx(e.b)][idx(e.b)] += g;
      if (e.a && e.b) {
        A[idx(e.a)][idx(e.b)] -= g;
        A[idx(e.b)][idx(e.a)] -= g;
      }
    } else {
      const row = nv + vi++;
      if (e.p) {
        A[idx(e.p)][row] += 1;
        A[row][idx(e.p)] += 1;
      }
      if (e.n) {
        A[idx(e.n)][row] -= 1;
        A[row][idx(e.n)] -= 1;
      }
      z[row] = e.v;
    }
  }
  // 가우스 소거 (부분 피벗)
  for (let c = 0; c < size; c++) {
    let piv = c;
    for (let r = c + 1; r < size; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    [z[c], z[piv]] = [z[piv], z[c]];
    const d = A[c][c] || 1e-12;
    for (let r = c + 1; r < size; r++) {
      const f = A[r][c] / d;
      if (!f) continue;
      for (let k = c; k < size; k++) A[r][k] -= f * A[c][k];
      z[r] -= f * z[c];
    }
  }
  const x = new Array<number>(size).fill(0);
  for (let r = size - 1; r >= 0; r--) {
    let s = z[r];
    for (let k = r + 1; k < size; k++) s -= A[r][k] * x[k];
    x[r] = s / (A[r][r] || 1e-12);
  }
  return [0, ...x.slice(0, nv)];
}

export type Result = {
  vTerminal: number; // 건전지 단자 전압
  current: number; // 건전지에서 나오는 전류 (A)
  iLoad: number;
  vLoad: number; // 부하 양 끝 전압 (LED 거꾸로면 거꾸로 걸린 전압)
  pResistor: number;
  pLoad: number;
  iShort: number;
  brightness: number; // 0 ~ 1.5
  flowing: boolean;
};

export function simulate(s: Setup): Result {
  // 노드: 1 건전지 안쪽, 2 건전지 +, 3 PB 뒤, 4 스위치 뒤, 5 부하 +, 6 LED 안쪽
  const R = (a: number, b: number, r: number): El => ({ k: "R", a, b, r });
  const base: El[] = [
    { k: "V", p: 1, n: 0, v: s.volts },
    R(1, 2, internalR(s.volts)),
    R(2, 3, s.power ? WIRE_R : OPEN_R),
    R(3, 4, s.switchOn ? WIRE_R : OPEN_R),
    R(4, 5, s.resistor || WIRE_R),
  ];
  if (s.short) base.push(R(2, 0, SHORT_R));

  let ledOn = false;
  let v: number[] = [];
  const [anode, cathode] = s.reversed ? [0, 5] : [5, 0];
  for (let i = 0; i < 6; i++) {
    const els = [...base];
    if (s.burned) els.push(R(5, 0, OPEN_R));
    else if (s.load === "lamp") els.push(R(5, 0, LAMP_R));
    else if (ledOn) els.push(R(anode, 6, LED_RS), { k: "V", p: 6, n: cathode, v: LED_VF });
    else els.push(R(anode, cathode, OPEN_R));
    v = solve(7, els);
    if (s.load !== "led" || s.burned) break;
    const next: boolean = ledOn ? (v[anode] - v[6]) / LED_RS > 0 : v[anode] - v[cathode] > LED_VF;
    if (next === ledOn) break;
    ledOn = next;
  }

  const current = (v[1] - v[2]) / internalR(s.volts);
  const iRes = (v[4] - v[5]) / (s.resistor || WIRE_R);
  let iLoad = 0;
  if (!s.burned) iLoad = s.load === "lamp" ? v[5] / LAMP_R : ledOn ? (v[anode] - v[6]) / LED_RS : 0;
  const vLoad = v[5];
  const brightness = s.burned ? 0 : s.load === "lamp" ? Math.min(1.5, (Math.max(0, v[5]) / 3) ** 2) : Math.min(1.5, iLoad / 0.02);
  return {
    vTerminal: v[2],
    current,
    iLoad,
    vLoad,
    pResistor: s.resistor ? iRes * iRes * s.resistor : 0,
    pLoad: s.load === "lamp" ? iLoad * Math.max(0, v[5]) : iLoad * (LED_VF + iLoad * LED_RS),
    iShort: s.short ? v[2] / SHORT_R : 0,
    brightness,
    flowing: current > 1e-4,
  };
}

/* ── 진단: 쉬운 말 ── */

export type Level = "danger" | "warn" | "info" | "ok";
export type Target = "battery" | "switch" | "resistor" | "load" | "short" | "power";
export type Issue = { level: Level; code: string; title: string; why: string; todo: string; target: Target; burns?: boolean };

const loadName = (s: Setup) => (s.load === "led" ? "LED" : "꼬마전구");

export function diagnose(s: Setup, r: Result): Issue[] {
  const out: Issue[] = [];
  if (s.burned) {
    out.push({
      level: "danger",
      code: "burned",
      title: `${loadName(s)}가 타 버렸습니다.`,
      why: "한 번 탄 부품은 안이 끊어져서 다시 켜지지 않습니다. 그래서 지금은 전기가 흐르지 않습니다.",
      todo: `새 ${loadName(s)}로 바꾸기`,
      target: "load",
    });
  }
  if (s.short && r.iShort > 0.5) {
    out.push({
      level: "danger",
      code: "short",
      title: "합선이 발생했습니다. 전원부 과열 위험이 있습니다.",
      why: `+ 와 − 가 부품 없이 바로 이어져서 ${fmtA(r.iShort)}나 한꺼번에 흐릅니다. 실제라면 건전지가 부풀거나 터질 수 있습니다.`,
      todo: "빨간 합선 전선 빼기",
      target: "short",
    });
  }
  if (!s.burned && s.load === "led" && s.reversed && r.vLoad > LED_MAX_REVERSE) {
    out.push({
      level: "danger",
      code: "led-reverse-high",
      title: "LED가 거꾸로 연결되어 역전압이 너무 높습니다.",
      why: `LED는 거꾸로는 ${LED_MAX_REVERSE}V까지만 견딥니다. 지금 ${fmtV(r.vLoad)}가 거꾸로 걸려서 망가질 수 있습니다.`,
      todo: "LED 돌려 꽂기",
      target: "load",
    });
  } else if (!s.burned && s.load === "led" && s.reversed && s.power && s.switchOn && !s.short) {
    out.push({
      level: "warn",
      code: "led-reverse",
      title: "LED가 거꾸로 꽂혔습니다.",
      why: "LED는 긴 다리(+) 쪽으로만 전기를 받습니다. 거꾸로면 불이 안 켜집니다.",
      todo: "LED 돌려 꽂기",
      target: "load",
    });
  }
  if (!s.burned && s.load === "led" && r.iLoad > 0.05) {
    out.push({
      level: "danger",
      code: "led-burn",
      title: "과전류로 인해 LED가 손상되었습니다.",
      why: `LED는 20mA 정도가 알맞은데 지금 ${fmtmA(r.iLoad)}가 흐릅니다. ${s.resistor ? "저항이 너무 작습니다." : "전기를 줄여 줄 저항이 없습니다."}`,
      todo: s.resistor ? "더 큰 저항으로 바꾸기" : "저항 끼우기",
      target: "load",
      burns: true,
    });
  } else if (!s.burned && s.load === "led" && r.iLoad > 0.03) {
    out.push({
      level: "warn",
      code: "led-bright",
      title: "LED가 너무 밝습니다.",
      why: `알맞은 양(20mA)보다 많은 ${fmtmA(r.iLoad)}가 흐릅니다. 오래 켜 두면 빨리 망가집니다.`,
      todo: "더 큰 저항으로 바꾸기",
      target: "load",
    });
  }
  if (!s.burned && s.load === "lamp" && r.vLoad > 3.9) {
    out.push({
      level: "danger",
      code: "lamp-burn",
      title: "꼬마전구가 끊어집니다.",
      why: `3V짜리 꼬마전구에 ${fmtV(r.vLoad)}가 걸렸습니다. 안의 가는 실(필라멘트)이 번쩍하고 끊어집니다.`,
      todo: "건전지를 낮추거나 저항 달기",
      target: "load",
      burns: true,
    });
  } else if (!s.burned && s.load === "lamp" && r.vLoad > 3.3) {
    out.push({
      level: "warn",
      code: "lamp-bright",
      title: "꼬마전구가 너무 밝습니다.",
      why: `알맞은 3V보다 높은 ${fmtV(r.vLoad)}가 걸렸습니다. 오래 켜면 끊어질 수 있습니다.`,
      todo: "건전지를 낮추기",
      target: "load",
    });
  }
  if (r.pResistor > 0.5) {
    out.push({
      level: "danger",
      code: "res-burn",
      title: "저항이 타려고 합니다. 손대지 마십시오.",
      why: `이 저항은 0.25W까지 견디는데 지금 ${fmtW(r.pResistor)}나 열을 냅니다. 연기가 나고 손을 델 수 있습니다.`,
      todo: "더 큰 저항으로 바꾸기",
      target: "resistor",
    });
  } else if (r.pResistor > 0.25) {
    out.push({
      level: "warn",
      code: "res-hot",
      title: "저항이 뜨겁습니다.",
      why: `견딜 수 있는 0.25W를 넘는 ${fmtW(r.pResistor)}를 열로 내고 있습니다.`,
      todo: "더 큰 저항으로 바꾸기",
      target: "resistor",
    });
  }
  if (!out.length) {
    if (!s.power) out.push({ level: "info", code: "stopped", title: "현재 전원이 차단된 상태입니다.", why: "부품을 변경하면 안전을 위해 전원이 자동으로 차단됩니다. PB1 실행 버튼을 누르고 스위치를 닫아 전류를 확인하십시오.", todo: "PB1 누르기", target: "power" });
    else if (!s.switchOn) out.push({ level: "info", code: "switch-off", title: "스위치가 꺼져 있습니다.", why: "스위치가 길을 막고 있어서 전기가 못 지나갑니다.", todo: "스위치 켜기", target: "switch" });
    else if (s.load === "led" && r.iLoad < 0.0005)
      out.push({
        level: "warn",
        code: "too-weak",
        title: "건전지 힘이 모자랍니다.",
        why: `LED는 ${LED_VF}V 넘게 밀어 줘야 켜집니다. ${s.volts}V로는 ${s.resistor >= 1000 ? "저항까지 커서 " : ""}거의 흐르지 않습니다.`,
        todo: "건전지를 높이기",
        target: "battery",
      });
    else if (r.brightness < 0.25)
      out.push({ level: "info", code: "dim", title: "켜졌지만 어둡습니다.", why: `지금 ${fmtmA(r.iLoad)}만 흐릅니다. 저항을 조금 작게 하면 밝아집니다.`, todo: "저항 줄이기", target: "resistor" });
    else out.push({ level: "ok", code: "ok", title: "완성. 불이 켜졌습니다.", why: `${fmtmA(r.iLoad)}가 흐릅니다. ${loadName(s)}에 딱 맞는 세기입니다.`, todo: "다음 수업으로", target: "load" });
  }
  const order: Record<Level, number> = { danger: 0, warn: 1, info: 2, ok: 3 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}

/** 다음 상태를 계산하고, 타는 실수가 있으면 부품을 탄 상태로 만든다 */
export function step(s: Setup): { setup: Setup; result: Result; issues: Issue[] } {
  let setup = s;
  let result = simulate(setup);
  let issues = diagnose(setup, result);
  if (!setup.burned && issues.some((i) => i.burns)) {
    const cause = issues.find((i) => i.burns)!;
    setup = { ...setup, burned: true };
    result = simulate(setup);
    issues = diagnose(setup, result).map((i) => (i.code === "burned" ? { ...i, why: `${cause.why} ${i.why}` } : i));
  }
  return { setup, result, issues };
}

/* ── 위험 테스트 목록: 일어날 수 있는 위험한 실수 전부 ── */

export type Scenario = { id: string; part: string; title: string; how: string; real: string; fix: string; setup: Setup | null };

export const SCENARIOS: Scenario[] = [
  {
    id: "short",
    part: "battery_9v",
    title: "합선",
    how: "건전지 + 와 − 를 전선으로 바로 잇기",
    real: "건전지가 뜨거워지고 부풀거나 터질 수 있습니다.",
    fix: "+ 와 − 사이에는 꼭 부품을 넣습니다.",
    setup: { ...DEFAULT_SETUP, short: true },
  },
  {
    id: "no-resistor",
    part: "led",
    title: "저항 없이 LED",
    how: "9V 건전지에 LED만 바로 잇기",
    real: "LED가 번쩍하고 타서 다시 켜지지 않습니다.",
    fix: "LED 앞에는 꼭 저항(470Ω 정도)을 답니다.",
    setup: { ...DEFAULT_SETUP, resistor: 0 },
  },
  {
    id: "led-reverse",
    part: "led",
    title: "LED 거꾸로 + 센 전압",
    how: "LED를 거꾸로 꽂고 9V 잇기",
    real: "불은 안 켜지고, 거꾸로 받은 센 전압에 LED가 망가질 수 있습니다.",
    fix: "긴 다리(+)가 건전지 + 쪽을 보게 꽂습니다.",
    setup: { ...DEFAULT_SETUP, reversed: true },
  },
  {
    id: "lamp-over",
    part: "lamp",
    title: "과전압",
    how: "3V 꼬마전구에 9V 건전지 잇기",
    real: "필라멘트가 번쩍하고 끊어집니다.",
    fix: "부품에 적힌 전압에 맞는 건전지를 고릅니다.",
    setup: { ...DEFAULT_SETUP, load: "lamp", resistor: 0 },
  },
  {
    id: "res-hot",
    part: "resistor",
    title: "저항 과열",
    how: "작은 저항(22Ω)으로 꼬마전구 켜기",
    real: "저항이 뜨거워져 연기가 나고 손을 델 수 있습니다.",
    fix: "알맞은 크기나 더 센 와트의 저항을 씁니다.",
    setup: { ...DEFAULT_SETUP, load: "lamp", resistor: 22 },
  },
  {
    id: "led-bright",
    part: "battery_6v",
    title: "센 건전지로 바꾸기",
    how: "LED 회로의 건전지를 12V로 바꾸기 (저항 220Ω)",
    real: "LED가 너무 밝게 켜지고 금방 망가집니다.",
    fix: "건전지를 올리면 저항도 같이 키웁니다.",
    setup: { ...DEFAULT_SETUP, volts: 12, resistor: 220 },
  },
  {
    id: "mains",
    part: "breaker",
    title: "감전 220V",
    how: "벽 콘센트 전기를 맨손으로 만지기",
    real: "사람이 크게 다칠 수 있습니다. 실제로는 절대 하면 안 됩니다.",
    fix: "콘센트 전기는 VR에서만 배웁니다.",
    setup: null,
  },
];

/* ── 수치 표기: 자리와 단위를 늘 같게 ── */
export const fmtV = (v: number) => `${v.toFixed(1)}V`;
export const fmtA = (a: number) => (a >= 1 ? `${a.toFixed(1)}A` : fmtmA(a));
export const fmtmA = (a: number) => `${(a * 1000).toFixed(a * 1000 >= 100 ? 0 : 1)}mA`;
export const fmtW = (w: number) => `${w.toFixed(2)}W`;
export const ohmLabel = (r: Ohms) => (r === 0 ? "없음" : r >= 1000 ? `${r / 1000}kΩ` : `${r}Ω`);

/** 전류가 많을수록 번개가 빠르고 많아진다 */
export function flowSpeed(current: number) {
  if (current <= 1e-4) return { dur: 0, count: 0 };
  const dur = Math.min(9, Math.max(0.45, 5 * Math.sqrt(0.015 / current)));
  const count = Math.round(Math.min(14, Math.max(4, 7 + Math.log10(current / 0.015) * 4)));
  return { dur, count };
}

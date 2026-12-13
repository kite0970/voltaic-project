/**
 * 회로도 배우기: 초보자용 회로도.
 * 부품은 기호로 그리고, 스위치를 누르면 접점이 열리고 닫히며 전선마다 실제로 계산한 전류가 흐른다.
 * 회로도 좌표는 520×320 칸 안에서 쓴다.
 */

export type DKind = "battery" | "switch" | "push" | "lamp" | "led" | "resistor" | "buzzer" | "motor" | "toggle" | "pot" | "fuse" | "diode" | "ground" | "voltmeter" | "ammeter";
export type DTerm = "a" | "b"; // 전류가 a → b 로 흐르면 + 방향. 건전지는 b가 +, LED는 a가 긴 다리(+).

export type DPart = {
  id: string;
  kind: DKind;
  code: string; // 도면 번호 (BT1, SW1 …)
  x: number;
  y: number;
  v?: boolean; // 세로로 놓기
  flip?: boolean; // a·b 자리 바꾸기
  ohms?: number;
  on?: boolean; // 처음 스위치 상태
  label?: [number, number, "start" | "middle" | "end"];
};

export type DWire = { id: string; a: [string, DTerm]; b: [string, DTerm]; via: [number, number][] };

export type DState = { on: Record<string, boolean>; bright: Record<string, number>; total: number };

export type Diagram = {
  id: string;
  no: string;
  title: string;
  line: string;
  parts: DPart[];
  wires: DWire[];
  know: { t: string; d: string }[];
  tasks: { text: string; ok: (s: DState) => boolean }[];
  /** 읽기·예측 문제: 회로도를 보고 먼저 생각해 본 뒤 직접 눌러 확인한다 */
  quiz: { kind: "읽기" | "예측"; q: string; options: string[]; answer: number; why: string }[];
  /** 다 하고 나서 한 줄로 정리 */
  sum: string;
};

export const KIND_NAME: Record<DKind, string> = {
  battery: "건전지",
  switch: "스위치",
  push: "누름 버튼",
  lamp: "꼬마전구",
  led: "LED",
  resistor: "저항",
  buzzer: "부저",
  motor: "모터",
  toggle: "토글 스위치",
  pot: "가변저항",
  fuse: "퓨즈",
  diode: "다이오드",
  ground: "접지",
  voltmeter: "전압계",
  ammeter: "전류계",
};

/** 기호 표에 쓰는 한 줄 설명 */
export const KIND_MEAN: Record<DKind, string> = {
  battery: "긴 줄이 +, 짧고 굵은 줄이 −. 전기를 밀어 보냅니다.",
  switch: "비스듬한 막대가 내려와 두 점을 이으면 닫힙니다.",
  push: "T 모양 손잡이를 누르는 동안만 막대가 두 점을 잇습니다.",
  lamp: "동그라미 안 X. 전기를 받으면 빛납니다.",
  led: "세모가 가리키는 쪽으로만 전기가 지나갑니다. 화살표는 빛.",
  resistor: "지그재그 선. 전기가 덜 흐르게 막습니다.",
  buzzer: "반달 모양. 전기를 받으면 소리를 냅니다.",
  motor: "동그라미 안 M. 전기를 받으면 돕니다.",
  toggle: "손잡이를 젖힌 쪽으로 길이 이어집니다. 그림은 밀기 스위치와 같습니다.",
  pot: "저항 위에 화살표. 노브를 돌려 저항값을 바꿉니다.",
  fuse: "가운데 선이 지나는 길쭉한 네모. 너무 많이 흐르면 끊어집니다.",
  diode: "세모와 막대. 세모 방향으로만 전기가 지나갑니다.",
  ground: "아래로 짧아지는 줄 세 개. 땅(0V)과 이어졌다는 뜻입니다.",
  voltmeter: "동그라미 안 V. 전압을 측정하는 계측기입니다. 부품 양쪽 단자에 병렬로 연결해 전압 차이를 확인하십시오.",
  ammeter: "동그라미 안 A. 전류의 세기를 측정하는 계측기입니다. 전선 경로 중간에 직렬로 연결해 흐르는 전류를 확인하십시오.",
};

/** 부품 사진 (public/parts) */
export const KIND_IMG: Record<DKind, string> = {
  battery: "battery_9v",
  switch: "slideSwitch",
  push: "pushButton",
  lamp: "lamp",
  led: "led",
  resistor: "resistor",
  buzzer: "buzzer",
  motor: "dcMotor",
  toggle: "toggleSwitch",
  pot: "potentiometer",
  fuse: "fuse",
  diode: "diode",
  ground: "terminalBlock",
  voltmeter: "voltmeter",
  ammeter: "ammeter",
};

export const LEAD = 32;

export function termAt(p: DPart, t: DTerm): [number, number] {
  const sign = (t === "a" ? -1 : 1) * (p.flip ? -1 : 1);
  return p.v ? [p.x, p.y + sign * LEAD] : [p.x + sign * LEAD, p.y];
}

/* ── 계산: 작은 회로 해석기 (마디 전압법) ── */

const V_BAT = 9;
const R_BAT = 0.3;
const R_WIRE = 0.01;
const R_OPEN = 1e9;
const R_LAMP = 60; // 9V에서 150mA 정도 먹는 꼬마전구
const LED_VF = 1.9;
const LED_RS = 12;

type El = { k: "R"; a: number; b: number; r: number } | { k: "V"; p: number; n: number; v: number };

function solve(n: number, els: El[]): number[] {
  const vs = els.filter((e) => e.k === "V");
  const size = n - 1 + vs.length;
  const A = Array.from({ length: size }, () => new Array(size + 1).fill(0));
  const ix = (node: number) => node - 1; // 0번 마디는 기준(0V)
  for (const e of els) {
    if (e.k !== "R") continue;
    const g = 1 / e.r;
    if (e.a) A[ix(e.a)][ix(e.a)] += g;
    if (e.b) A[ix(e.b)][ix(e.b)] += g;
    if (e.a && e.b) {
      A[ix(e.a)][ix(e.b)] -= g;
      A[ix(e.b)][ix(e.a)] -= g;
    }
  }
  vs.forEach((e, k) => {
    if (e.k !== "V") return;
    const row = n - 1 + k;
    if (e.p) {
      A[ix(e.p)][row] += 1;
      A[row][ix(e.p)] += 1;
    }
    if (e.n) {
      A[ix(e.n)][row] -= 1;
      A[row][ix(e.n)] -= 1;
    }
    A[row][size] = e.v;
  });
  for (let c = 0; c < size; c++) {
    let best = c;
    for (let r = c + 1; r < size; r++) if (Math.abs(A[r][c]) > Math.abs(A[best][c])) best = r;
    [A[c], A[best]] = [A[best], A[c]];
    const piv = A[c][c] || 1e-18;
    for (let r = 0; r < size; r++) {
      if (r === c) continue;
      const f = A[r][c] / piv;
      if (!f) continue;
      for (let k = c; k <= size; k++) A[r][k] -= f * A[c][k];
    }
  }
  const v = [0];
  for (let i = 0; i < n - 1; i++) v.push(A[i][size] / (A[i][i] || 1e-18));
  return v;
}

export type DResult = { wireI: Record<string, number>; partI: Record<string, number>; partV: Record<string, number>; bright: Record<string, number>; total: number };

export function run(d: Diagram, on: Record<string, boolean>): DResult {
  const node = new Map<string, number>();
  let n = 0;
  const bat = d.parts.find((p) => p.kind === "battery")!;
  node.set(`${bat.id}.a`, 0); // 건전지 − 가 기준
  for (const p of d.parts)
    for (const t of ["a", "b"] as DTerm[]) {
      const k = `${p.id}.${t}`;
      if (!node.has(k)) node.set(k, ++n);
    }
  const inner = ++n;
  const ledIn = new Map<string, number>();
  for (const p of d.parts) if (p.kind === "led") ledIn.set(p.id, ++n);
  const total = n + 1;
  const N = (pid: string, t: DTerm) => node.get(`${pid}.${t}`)!;
  const ledOn = new Map<string, boolean>();
  let v: number[] = [];
  for (let it = 0; it < 8; it++) {
    const els: El[] = [];
    for (let k = 1; k < total; k++) els.push({ k: "R", a: k, b: 0, r: R_OPEN });
    for (const w of d.wires) els.push({ k: "R", a: N(...w.a), b: N(...w.b), r: R_WIRE });
    for (const p of d.parts) {
      const A = N(p.id, "a");
      const B = N(p.id, "b");
      if (p.kind === "battery") els.push({ k: "V", p: inner, n: A, v: V_BAT }, { k: "R", a: inner, b: B, r: R_BAT });
      else if (p.kind === "switch" || p.kind === "push") els.push({ k: "R", a: A, b: B, r: on[p.id] ? R_WIRE : R_OPEN });
      else if (p.kind === "lamp") els.push({ k: "R", a: A, b: B, r: R_LAMP });
      else if (p.kind === "resistor") els.push({ k: "R", a: A, b: B, r: p.ohms ?? 470 });
      else if (p.kind === "buzzer") els.push({ k: "R", a: A, b: B, r: 300 });
      else if (p.kind === "motor") els.push({ k: "R", a: A, b: B, r: 30 });
      else if (p.kind === "led") {
        if (ledOn.get(p.id)) els.push({ k: "R", a: A, b: ledIn.get(p.id)!, r: LED_RS }, { k: "V", p: ledIn.get(p.id)!, n: B, v: LED_VF });
        else els.push({ k: "R", a: A, b: B, r: R_OPEN });
      }
    }
    v = solve(total, els);
    let changed = false;
    for (const p of d.parts) {
      if (p.kind !== "led") continue;
      const was = ledOn.get(p.id) ?? false;
      const now = was ? v[N(p.id, "a")] - v[ledIn.get(p.id)!] > 0 : v[N(p.id, "a")] - v[N(p.id, "b")] > LED_VF;
      if (now !== was) {
        ledOn.set(p.id, now);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const wireI: Record<string, number> = {};
  for (const w of d.wires) wireI[w.id] = (v[N(...w.a)] - v[N(...w.b)]) / R_WIRE;
  const partI: Record<string, number> = {};
  const partV: Record<string, number> = {};
  const bright: Record<string, number> = {};
  for (const p of d.parts) {
    const va = v[N(p.id, "a")];
    const vb = v[N(p.id, "b")];
    partV[p.id] = va - vb;
    if (p.kind === "battery") partI[p.id] = (v[inner] - vb) / R_BAT;
    else if (p.kind === "switch" || p.kind === "push") partI[p.id] = on[p.id] ? (va - vb) / R_WIRE : 0;
    else if (p.kind === "lamp") partI[p.id] = (va - vb) / R_LAMP;
    else if (p.kind === "resistor") partI[p.id] = (va - vb) / (p.ohms ?? 470);
    else if (p.kind === "buzzer") partI[p.id] = (va - vb) / 300;
    else if (p.kind === "motor") partI[p.id] = (va - vb) / 30;
    else if (p.kind === "led") partI[p.id] = ledOn.get(p.id) ? (va - v[ledIn.get(p.id)!]) / LED_RS : 0;
    if (p.kind === "lamp") bright[p.id] = Math.min(1.2, ((va - vb) / V_BAT) ** 2);
    if (p.kind === "led") bright[p.id] = Math.min(1.2, Math.max(0, partI[p.id]) / 0.015);
    if (p.kind === "buzzer") bright[p.id] = Math.min(1.2, Math.max(0, partI[p.id]) / 0.02);
    if (p.kind === "motor") bright[p.id] = Math.min(1.2, Math.abs(partI[p.id]) / 0.25);
  }
  const t = partI[bat.id];
  return { wireI, partI, partV, bright, total: Math.abs(t) < 1e-6 ? 0 : t };
}

/* ── 회로도 ── */

const BT = (extra: Partial<DPart> = {}): DPart => ({ id: "BT1", kind: "battery", code: "BT1", x: 80, y: 170, v: true, flip: true, label: [-24, 4, "end"], ...extra });

const has = (s: DState, id: string) => (s.bright[id] ?? 0) > 0.05;

export const DIAGRAMS: Diagram[] = [
  {
    id: "flashlight",
    no: "01",
    title: "손전등",
    line: "건전지, 스위치, 꼬마전구가 한 바퀴로 이어진 가장 쉬운 회로입니다.",
    parts: [
      BT(),
      { id: "SW1", kind: "switch", code: "SW1", x: 260, y: 70 },
      { id: "L1", kind: "lamp", code: "L1", x: 440, y: 170, v: true, label: [24, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["SW1", "a"], via: [[80, 70]] },
      { id: "w2", a: ["SW1", "b"], b: ["L1", "a"], via: [[440, 70]] },
      { id: "w3", a: ["L1", "b"], b: ["BT1", "a"], via: [[440, 270], [80, 270]] },
    ],
    know: [
      { t: "한 바퀴가 이어져야 합니다", d: "전원 +극에서 나온 전류가 스위치와 저항, 부하를 거쳐 -극으로 돌아와야 회로가 정상 동작합니다." },
      { t: "스위치는 길의 문", d: "스위치를 닫으면 길이 이어지고, 열면 그 자리에서 끊깁니다." },
      { t: "긴 줄이 + 입니다", d: "건전지 기호에서 길고 가는 줄이 +, 짧고 굵은 줄이 − 입니다." },
    ],
    quiz: [
      { kind: "읽기", q: "건전지 기호에서 + 쪽은 어디입니까?", options: ["길고 가는 줄 쪽", "짧고 굵은 줄 쪽"], answer: 0, why: "길고 가는 줄이 +, 짧고 굵은 줄이 − 입니다. 도면에도 빨강 + 표시가 붙어 있습니다." },
      { kind: "예측", q: "지금처럼 SW1이 열려 있으면 전구 L1은?", options: ["켜집니다", "꺼져 있습니다"], answer: 1, why: "스위치가 열린 곳에서 길이 끊겨 한 바퀴가 되지 않습니다." },
    ],
    sum: "회로는 +극에서 나와 부품을 지나 -극으로 돌아오는 한 바퀴입니다. 스위치는 그 경로를 여닫는 문입니다.",
    tasks: [
      { text: "스위치 SW1을 눌러 닫아 보십시오", ok: (s) => s.on.SW1 },
      { text: "전구 L1이 켜지는지 보십시오", ok: (s) => has(s, "L1") },
      { text: "다시 열어 전류가 멈추는 걸 보십시오", ok: (s) => !s.on.SW1 && s.total === 0 },
    ],
  },
  {
    id: "led-guard",
    no: "02",
    title: "LED와 저항",
    line: "LED는 전기를 너무 많이 받으면 탑니다. 저항이 앞에서 양을 줄여 줍니다.",
    parts: [
      BT(),
      { id: "SW1", kind: "switch", code: "SW1", x: 200, y: 70 },
      { id: "R1", kind: "resistor", code: "R1", x: 340, y: 70, ohms: 470, label: [0, -16, "middle"] },
      { id: "LED1", kind: "led", code: "LED1", x: 440, y: 170, v: true, label: [24, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["SW1", "a"], via: [[80, 70]] },
      { id: "w2", a: ["SW1", "b"], b: ["R1", "a"], via: [] },
      { id: "w3", a: ["R1", "b"], b: ["LED1", "a"], via: [[440, 70]] },
      { id: "w4", a: ["LED1", "b"], b: ["BT1", "a"], via: [[440, 270], [80, 270]] },
    ],
    know: [
      { t: "저항은 좁은 길", d: "길이 좁으면 전기가 덜 지나갑니다. 470Ω이면 LED가 딱 알맞게 빛납니다." },
      { t: "LED는 한쪽으로만", d: "세모가 가리키는 쪽으로만 전기가 지나갑니다. 긴 다리가 + 쪽입니다." },
      { t: "전류 점의 빠르기", d: "점이 느리게 움직이면 전류가 적게 흐르는 것입니다. 손전등 회로보다 느리게 움직입니다." },
    ],
    quiz: [
      { kind: "읽기", q: "지그재그 선(R1)은 무슨 부품입니까?", options: ["스위치", "저항", "전구"], answer: 1, why: "지그재그는 저항 기호입니다. 길이 좁아져 전기가 덜 흐릅니다." },
      { kind: "예측", q: "R1을 빼고 바로 이으면 LED는?", options: ["더 밝게 오래 켜집니다", "너무 많이 흘러 탑니다"], answer: 1, why: "LED는 20mA 정도가 알맞습니다. 저항이 없으면 수백 mA가 흘러 바로 탑니다." },
    ],
    sum: "LED 앞에는 늘 저항을 둡니다. 저항이 전기의 양을 LED에 맞게 줄여 줍니다.",
    tasks: [
      { text: "SW1을 닫아 LED를 켜 보십시오", ok: (s) => has(s, "LED1") },
      { text: "손전등보다 전류 점이 느린지 보십시오", ok: (s) => s.total > 0 && s.total < 0.03 },
    ],
  },
  {
    id: "series",
    no: "03",
    title: "전구 두 개 한 줄로 (직렬)",
    line: "전구 두 개를 한 줄로 이으면 건전지 힘을 나눠 써서 둘 다 어두워집니다.",
    parts: [
      BT(),
      { id: "SW1", kind: "switch", code: "SW1", x: 200, y: 70 },
      { id: "L1", kind: "lamp", code: "L1", x: 340, y: 70, label: [0, -20, "middle"] },
      { id: "L2", kind: "lamp", code: "L2", x: 440, y: 170, v: true, label: [24, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["SW1", "a"], via: [[80, 70]] },
      { id: "w2", a: ["SW1", "b"], b: ["L1", "a"], via: [] },
      { id: "w3", a: ["L1", "b"], b: ["L2", "a"], via: [[440, 70]] },
      { id: "w4", a: ["L2", "b"], b: ["BT1", "a"], via: [[440, 270], [80, 270]] },
    ],
    know: [
      { t: "길이 하나뿐", d: "전기는 L1을 지나고 나서 L2를 지납니다. 갈림길이 없습니다." },
      { t: "힘을 나눠 씁니다", d: "9V를 두 전구가 4.5V씩 나눠 받아서 손전등보다 어둡습니다." },
      { t: "하나가 끊기면 다 꺼집니다", d: "길이 하나라서 어디 한 곳만 끊겨도 둘 다 꺼집니다." },
    ],
    quiz: [
      { kind: "읽기", q: "이 회로도에서 전기가 지나갈 수 있는 길은 몇 개입니까?", options: ["1개", "2개"], answer: 0, why: "갈림길(●)이 없어서 길이 하나뿐입니다. 이렇게 한 줄로 잇는 걸 직렬이라고 합니다." },
      { kind: "예측", q: "손전등(전구 1개)과 비교하면 전구 밝기는?", options: ["더 밝습니다", "같습니다", "더 어둡습니다"], answer: 2, why: "9V를 두 전구가 나눠 받아 4.5V씩만 걸립니다. 그래서 어둡습니다." },
    ],
    sum: "직렬은 길이 하나라 전압을 나눠 씁니다. 하나가 끊기면 모두 꺼집니다.",
    tasks: [
      { text: "SW1을 닫아 두 전구를 켜 보십시오", ok: (s) => has(s, "L1") && has(s, "L2") },
      { text: "밝기 막대가 손전등의 1/4쯤인지 보십시오", ok: (s) => (s.bright.L1 ?? 0) > 0.1 && (s.bright.L1 ?? 0) < 0.4 },
    ],
  },
  {
    id: "parallel",
    no: "04",
    title: "전구 두 개 나란히 (병렬)",
    line: "갈림길을 만들면 전구마다 9V를 그대로 받습니다. 스위치도 따로따로 쓸 수 있습니다.",
    parts: [
      BT(),
      { id: "SW1", kind: "switch", code: "SW1", x: 280, y: 120, v: true, label: [-20, 4, "end"] },
      { id: "L1", kind: "lamp", code: "L1", x: 280, y: 220, v: true, label: [-22, 4, "end"] },
      { id: "SW2", kind: "switch", code: "SW2", x: 440, y: 120, v: true, label: [20, 4, "start"] },
      { id: "L2", kind: "lamp", code: "L2", x: 440, y: 220, v: true, label: [22, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["SW1", "a"], via: [[80, 50], [280, 50]] },
      { id: "w2", a: ["BT1", "b"], b: ["SW2", "a"], via: [[80, 50], [280, 50], [440, 50]] },
      { id: "w3", a: ["SW1", "b"], b: ["L1", "a"], via: [] },
      { id: "w4", a: ["SW2", "b"], b: ["L2", "a"], via: [] },
      { id: "w5", a: ["L1", "b"], b: ["BT1", "a"], via: [[280, 290], [80, 290]] },
      { id: "w6", a: ["L2", "b"], b: ["BT1", "a"], via: [[440, 290], [280, 290], [80, 290]] },
    ],
    know: [
      { t: "갈림길", d: "까만 점(●)에서 길이 둘로 나뉘었다가 다시 만납니다." },
      { t: "밝기가 그대로", d: "두 전구 모두 9V를 받아서 손전등만큼 밝습니다." },
      { t: "건전지는 더 빨리 닳습니다", d: "전구 둘이 따로 먹으니 건전지에서 나가는 전류는 두 배입니다." },
    ],
    quiz: [
      { kind: "읽기", q: "까만 점(●)은 무슨 뜻입니까?", options: ["전선이 이어진 곳(갈림길)", "전선이 그냥 지나가는 곳"], answer: 0, why: "회로도에서 ●는 전선끼리 이어진 곳입니다. 점이 없으면 이어지지 않은 것입니다." },
      { kind: "예측", q: "SW1만 닫으면 L2는?", options: ["같이 켜집니다", "꺼져 있습니다"], answer: 1, why: "L2는 SW2가 있는 다른 길에 있습니다. 길마다 따로 켜고 끌 수 있습니다." },
    ],
    sum: "병렬은 갈림길을 만들어 부품마다 9V를 그대로 받게 합니다. 집 안 전등이 이렇게 이어져 있습니다.",
    tasks: [
      { text: "SW1만 닫아 L1만 켜 보십시오", ok: (s) => has(s, "L1") && !has(s, "L2") },
      { text: "SW2도 닫아 둘 다 켜 보십시오", ok: (s) => has(s, "L1") && has(s, "L2") },
      { text: "둘 다 켜도 밝기가 그대로인지 보십시오", ok: (s) => (s.bright.L1 ?? 0) > 0.8 && (s.bright.L2 ?? 0) > 0.8 },
    ],
  },
  {
    id: "and",
    no: "05",
    title: "두 스위치 모두 눌러야 켜집니다",
    line: "스위치 두 개를 한 줄로 이으면 둘 다 닫혀야 길이 이어집니다. 안전 장치에 많이 씁니다.",
    parts: [
      BT(),
      { id: "SW1", kind: "switch", code: "SW1", x: 200, y: 70 },
      { id: "SW2", kind: "switch", code: "SW2", x: 330, y: 70 },
      { id: "L1", kind: "lamp", code: "L1", x: 440, y: 170, v: true, label: [24, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["SW1", "a"], via: [[80, 70]] },
      { id: "w2", a: ["SW1", "b"], b: ["SW2", "a"], via: [] },
      { id: "w3", a: ["SW2", "b"], b: ["L1", "a"], via: [[440, 70]] },
      { id: "w4", a: ["L1", "b"], b: ["BT1", "a"], via: [[440, 270], [80, 270]] },
    ],
    know: [
      { t: "문이 두 개", d: "한 길에 문이 두 개 있으면 둘 다 열려야(닫혀야) 지나갈 수 있습니다." },
      { t: "어디에 씁니까", d: "프레스 기계는 두 손으로 버튼 두 개를 눌러야 움직입니다. 손이 끼지 않게 합니다." },
    ],
    quiz: [
      { kind: "읽기", q: "SW1과 SW2는 어떻게 이어져 있습니까?", options: ["한 줄로 (직렬)", "나란히 (병렬)"], answer: 0, why: "갈림길 없이 SW1 다음에 SW2가 옵니다. 한 줄로 이어진 직렬입니다." },
      { kind: "예측", q: "SW1만 닫으면 L1은?", options: ["켜집니다", "꺼져 있습니다"], answer: 1, why: "SW2가 아직 열려 있어 길이 끊겨 있습니다. 둘 다 닫혀야 켜집니다." },
    ],
    sum: "스위치를 직렬로 이으면 '모두 닫혀야' 켜집니다. 안전 장치에 씁니다.",
    tasks: [
      { text: "SW1만 닫으면 꺼져 있는지 보십시오", ok: (s) => s.on.SW1 && !s.on.SW2 && !has(s, "L1") },
      { text: "SW2도 닫아 켜 보십시오", ok: (s) => has(s, "L1") },
    ],
  },
  {
    id: "or",
    no: "06",
    title: "어느 스위치로든 켜집니다",
    line: "스위치 두 개를 나란히 이으면 하나만 닫아도 길이 생깁니다.",
    parts: [
      BT(),
      { id: "SW1", kind: "switch", code: "SW1", x: 260, y: 50 },
      { id: "SW2", kind: "switch", code: "SW2", x: 260, y: 140, label: [0, 24, "middle"] },
      { id: "L1", kind: "lamp", code: "L1", x: 440, y: 200, v: true, label: [24, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["SW1", "a"], via: [[80, 95], [180, 95], [180, 50]] },
      { id: "w2", a: ["BT1", "b"], b: ["SW2", "a"], via: [[80, 95], [180, 95], [180, 140]] },
      { id: "w3", a: ["SW1", "b"], b: ["L1", "a"], via: [[340, 50], [340, 95], [440, 95]] },
      { id: "w4", a: ["SW2", "b"], b: ["L1", "a"], via: [[340, 140], [340, 95], [440, 95]] },
      { id: "w5", a: ["L1", "b"], b: ["BT1", "a"], via: [[440, 280], [80, 280]] },
    ],
    know: [
      { t: "길이 두 개", d: "위 길이나 아래 길 중 하나만 이어져도 전기가 지나갑니다." },
      { t: "어디에 씁니까", d: "현관과 거실 어디서든 누를 수 있는 초인종 버튼이 이런 모양입니다." },
    ],
    quiz: [
      { kind: "읽기", q: "SW1과 SW2는 어떻게 이어져 있습니까?", options: ["한 줄로 (직렬)", "나란히 (병렬)"], answer: 1, why: "● 에서 길이 위, 아래로 나뉘어 각 스위치를 지나고 다시 만납니다. 병렬입니다." },
      { kind: "예측", q: "SW2만 닫으면 L1은?", options: ["켜집니다", "꺼져 있습니다"], answer: 0, why: "아래 길(SW2)이 이어져서 전기가 지나갈 수 있습니다." },
    ],
    sum: "스위치를 병렬로 이으면 '하나만 닫혀도' 켜집니다. 여러 곳에서 켜는 초인종이 이렇습니다.",
    tasks: [
      { text: "SW1만 닫아 켜 보십시오", ok: (s) => s.on.SW1 && !s.on.SW2 && has(s, "L1") },
      { text: "SW1을 열고 SW2만 닫아 켜 보십시오", ok: (s) => !s.on.SW1 && s.on.SW2 && has(s, "L1") },
    ],
  },
  {
    id: "push",
    no: "07",
    title: "누르는 동안만 켜집니다",
    line: "누름 버튼은 손을 떼면 저절로 다시 열립니다. 초인종과 엘리베이터 버튼이 이렇습니다.",
    parts: [
      BT(),
      { id: "PB1", kind: "push", code: "PB1", x: 200, y: 70 },
      { id: "R1", kind: "resistor", code: "R1", x: 340, y: 70, ohms: 470, label: [0, -16, "middle"] },
      { id: "LED1", kind: "led", code: "LED1", x: 440, y: 170, v: true, label: [24, 4, "start"] },
    ],
    wires: [
      { id: "w1", a: ["BT1", "b"], b: ["PB1", "a"], via: [[80, 70]] },
      { id: "w2", a: ["PB1", "b"], b: ["R1", "a"], via: [] },
      { id: "w3", a: ["R1", "b"], b: ["LED1", "a"], via: [[440, 70]] },
      { id: "w4", a: ["LED1", "b"], b: ["BT1", "a"], via: [[440, 270], [80, 270]] },
    ],
    know: [
      { t: "스위치와 다릅니다", d: "밀기 스위치는 놓아도 그대로지만, 누름 버튼은 손을 떼면 다시 열립니다." },
      { t: "기호의 T 모양", d: "위에 붙은 T 모양 손잡이를 누르면 막대가 내려와 두 점을 잇습니다." },
    ],
    quiz: [
      { kind: "읽기", q: "PB1 기호의 T 모양은 무엇입니까?", options: ["누르는 손잡이", "전선이 이어진 점"], answer: 0, why: "T 모양은 손가락으로 누르는 손잡이입니다. 누르면 아래 막대가 두 점을 잇습니다." },
      { kind: "예측", q: "PB1을 눌렀다가 손을 떼면 LED는?", options: ["계속 켜져 있습니다", "꺼집니다"], answer: 1, why: "누름 버튼은 손을 떼면 저절로 다시 열립니다." },
    ],
    sum: "누름 버튼은 누르는 동안만 닫힙니다. 밀기 스위치는 놓아도 그대로입니다.",
    tasks: [
      { text: "PB1을 꾹 눌러 LED를 켜 보십시오", ok: (s) => has(s, "LED1") },
      { text: "손을 떼면 꺼지는지 보십시오", ok: (s) => !s.on.PB1 && !has(s, "LED1") },
    ],
  },
];

export const initialOn = (d: Diagram) => Object.fromEntries(d.parts.filter((p) => p.kind === "switch" || p.kind === "push").map((p) => [p.id, !!p.on]));

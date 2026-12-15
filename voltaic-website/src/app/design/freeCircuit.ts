/**
 * 자유 회로도: 부품을 놓고 단자끼리 전선을 이은 회로를 그대로 계산한다.
 * 단자마다 노드 하나, 전선은 0.02Ω 저항으로 보고 절점 해석(solve)으로 푼다.
 * 그래서 합선도 따로 처리하지 않고 큰 전류로 그대로 드러난다.
 */
import { routeOrthogonal } from "@/lib/routing/orthogonal";
import { flowSpeed, fmtA, fmtV, fmtW, fmtmA, solve, type Issue } from "./circuit";

export type FType = "battery" | "switch" | "resistor" | "led" | "lamp" | "push" | "buzzer" | "motor" | "fuse" | "diode" | "ammeter" | "cds" | "capacitor" | "relay" | "servo";
/** c는 서보 모터의 신호(SIG) 단자에만 있다 */
export type Term = "a" | "b" | "c";
/** light: 빛 센서에 닿는 빛 (0 어두움 ~ 1 밝음). vc: 콘덴서에 충전된 전압 */
export type FPart = { id: string; type: FType; x: number; y: number; rot: number; ohms?: number; on?: boolean; burned?: boolean; volts?: number; look?: string; light?: number; vc?: number };
export type FWire = { id: string; a: { p: string; t: Term }; b: { p: string; t: Term }; routed: boolean };
export type FCircuit = { parts: FPart[]; wires: FWire[] };

export const GRID = 20;
export const LEAD = 44; // 부품 가운데에서 단자까지

export const FDEF: Record<FType, { name: string; a: string; b: string; c?: string }> = {
  battery: { name: "건전지 9V", a: "−", b: "+" },
  switch: { name: "스위치", a: "", b: "" },
  resistor: { name: "저항", a: "", b: "" },
  led: { name: "LED", a: "+", b: "−" },
  lamp: { name: "꼬마전구", a: "", b: "" },
  push: { name: "누름 버튼", a: "", b: "" },
  buzzer: { name: "부저", a: "+", b: "−" },
  motor: { name: "모터", a: "", b: "" },
  fuse: { name: "퓨즈", a: "", b: "" },
  diode: { name: "다이오드", a: "+", b: "−" },
  ammeter: { name: "전류계", a: "+", b: "−" },
  cds: { name: "빛 센서", a: "", b: "" },
  capacitor: { name: "콘덴서", a: "+", b: "−" },
  relay: { name: "릴레이", a: "", b: "" },
  servo: { name: "서보 모터", a: "−", b: "+", c: "S" },
};

/** 부품의 단자: 서보 모터만 신호 단자(c)가 하나 더 있다 */
export const termsOf = (p: { type: FType }): Term[] => (p.type === "servo" ? ["a", "b", "c"] : ["a", "b"]);

export const AMMETER_R = 0.05;
/** 빛 센서(CDS): 밝으면 저항이 작고(200Ω) 어두우면 커진다(200kΩ) */
export const cdsOhms = (light = 1) => 200 * 1000 ** (1 - Math.max(0, Math.min(1, light)));
/** 콘덴서: 충전되는 모습이 눈에 보이도록 실제(100µF)보다 크게 잡는다. 330Ω과 함께 약 2초에 걸쳐 충전된다 */
export const CAP_C = 0.0066;
const CAP_ESR = 1;
/** 릴레이 코일: 5V에서 약 35mA */
export const RELAY_R = 140;
export const RELAY_PICKUP = 0.02;
/** 서보 모터: 5V에서 약 180mA. 신호 단자는 10kΩ으로 GND에 이어져 있고, 2.5V를 넘으면 90° 위치로 돈다 */
export const SERVO_R = 28;
const SERVO_SIG_R = 10000;

export const FUSE_R = 0.1;
export const FUSE_LIMIT = 1; // 1A 퓨즈
const DIODE_VF = 0.7;
const DIODE_RS = 1;

/** 버튼은 누르는 동안만, 부저는 + 쪽에서 전기가 들어올 때만 운다 */
export const BUZZER_R = 300;
export const MOTOR_R = 30;

const rotVec = (x: number, y: number, rot: number) => {
  const r = ((rot % 360) + 360) % 360;
  if (r === 90) return { x: -y, y: x };
  if (r === 180) return { x: -x, y: -y };
  if (r === 270) return { x: y, y: -x };
  return { x, y };
};

export function termPos(p: FPart, t: Term) {
  const v = t === "c" ? rotVec(0, LEAD, p.rot) : rotVec(t === "a" ? -LEAD : LEAD, 0, p.rot);
  const d = t === "c" ? rotVec(0, 1, p.rot) : rotVec(t === "a" ? -1 : 1, 0, p.rot);
  return { x: p.x + v.x, y: p.y + v.y, dx: d.x, dy: d.y };
}

export const termKey = (p: string, t: Term) => `${p}.${t}`;

/* ── 자동 배선 (원래 편집기와 같은 방식) ──
 * 단자를 누르고 다른 단자를 누르면, 부품을 피해 격자 위로 직각 경로를 찾는다(A*).
 * 짧은 전선부터 깔고, 다른 전선과 나란히 겹치는 칸은 비싸게 쳐서 돌아가게 한다. */

const ROUTE_W = 960;
const ROUTE_H = 540;
const OTHER_NET_COST = 6;
const SAME_NET_COST = 0.3;

type XY = { x: number; y: number };
const routeCache = new WeakMap<FCircuit, Record<string, XY[]>>();

function netsOf(c: FCircuit) {
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    const p = parent.get(k) ?? k;
    if (p === k) return k;
    const r = find(p);
    parent.set(k, r);
    return r;
  };
  for (const w of c.wires) parent.set(find(termKey(w.a.p, w.a.t)), find(termKey(w.b.p, w.b.t)));
  return find;
}

export function routeAll(c: FCircuit): Record<string, XY[]> {
  const hit = routeCache.get(c);
  if (hit) return hit;
  const cols = ROUTE_W / GRID;
  const rows = ROUTE_H / GRID;
  const key = (x: number, y: number) => y * (cols + 1) + x;
  const blocked = new Set<number>();
  for (const p of c.parts) {
    const x0 = Math.round((p.x - 30) / GRID);
    const x1 = Math.round((p.x + 30) / GRID);
    const y0 = Math.round((p.y - 30) / GRID);
    const y1 = Math.round((p.y + 30) / GRID);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) blocked.add(key(x, y));
  }
  const find = netsOf(c);
  const occupied = new Map<number, Set<string>>();
  const out: Record<string, XY[]> = {};
  const ends = (w: FWire) => {
    const pa = c.parts.find((p) => p.id === w.a.p);
    const pb = c.parts.find((p) => p.id === w.b.p);
    if (!pa || !pb) return null;
    return { S: termPos(pa, w.a.t), E: termPos(pb, w.b.t) };
  };
  const list = c.wires
    .map((w) => ({ w, e: ends(w) }))
    .filter((x): x is { w: FWire; e: { S: ReturnType<typeof termPos>; E: ReturnType<typeof termPos> } } => !!x.e)
    .sort((a, b) => Math.abs(a.e.S.x - a.e.E.x) + Math.abs(a.e.S.y - a.e.E.y) - (Math.abs(b.e.S.x - b.e.E.x) + Math.abs(b.e.S.y - b.e.E.y)));
  for (const { w, e } of list) {
    if (!w.routed) {
      out[w.id] = [e.S, e.E];
      continue;
    }
    const net = find(termKey(w.a.p, w.a.t));
    // 단자에서 바깥쪽으로 한 칸 나온 점(격자 위)에서 출발한다
    const cell = (t: ReturnType<typeof termPos>) => [Math.round((t.x + t.dx * 16) / GRID), Math.round((t.y + t.dy * 16) / GRID)] as [number, number];
    const a = cell(e.S);
    const b = cell(e.E);
    const path = routeOrthogonal(
      {
        cols,
        rows,
        isBlocked: (x, y) => blocked.has(key(x, y)),
        extraCost: (x, y) => {
          const s = occupied.get(key(x, y));
          if (!s) return 0;
          return s.has(net) && s.size === 1 ? SAME_NET_COST : OTHER_NET_COST;
        },
      },
      a,
      b,
    );
    if (!path) {
      out[w.id] = wirePointsSimple(c, w);
      continue;
    }
    for (let i = 0; i < path.length - 1; i++) {
      const [x0, y0] = path[i];
      const [x1, y1] = path[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 0; k <= n; k++) {
        const kk = key(x0 + Math.sign(x1 - x0) * k, y0 + Math.sign(y1 - y0) * k);
        if (!occupied.has(kk)) occupied.set(kk, new Set());
        occupied.get(kk)!.add(net);
      }
    }
    const pts = [{ x: e.S.x, y: e.S.y }, ...path.map(([x, y]) => ({ x: x * GRID, y: y * GRID })), { x: e.E.x, y: e.E.y }];
    // 단자와 첫 점이 어긋나면(세로 단자 등) 직각으로 맞춘다
    const fixed: XY[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p0 = fixed[fixed.length - 1];
      const p1 = pts[i];
      if (p0.x !== p1.x && p0.y !== p1.y) fixed.push(i === 1 ? (e.S.dx ? { x: p1.x, y: p0.y } : { x: p0.x, y: p1.y }) : e.E.dx ? { x: p0.x, y: p1.y } : { x: p1.x, y: p0.y });
      fixed.push(p1);
    }
    out[w.id] = fixed.filter((p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y).filter((p, i, arr) => {
      if (i === 0 || i === arr.length - 1) return true;
      const q = arr[i - 1];
      const r = arr[i + 1];
      return !((q.x === p.x && p.x === r.x) || (q.y === p.y && p.y === r.y));
    });
  }
  routeCache.set(c, out);
  return out;
}

/** 전선 꼭짓점: 자동 배선 결과 */
export function wirePoints(c: FCircuit, w: FWire): XY[] {
  return routeAll(c)[w.id] ?? wirePointsSimple(c, w);
}

/** 자동 배선이 길을 못 찾을 때 쓰는 간단한 직각 경로 */
function wirePointsSimple(c: FCircuit, w: FWire): { x: number; y: number }[] {
  const pa = c.parts.find((p) => p.id === w.a.p);
  const pb = c.parts.find((p) => p.id === w.b.p);
  if (!pa || !pb) return [];
  const S = termPos(pa, w.a.t);
  const E = termPos(pb, w.b.t);
  if (!w.routed) return [S, E];
  const stub = GRID;
  const s1 = { x: S.x + S.dx * stub, y: S.y + S.dy * stub };
  const e1 = { x: E.x + E.dx * stub, y: E.y + E.dy * stub };
  const snap = (n: number) => Math.round(n / GRID) * GRID;
  // 후보 경로: ㄱ자 두 가지, 가운데 꺾기, 바깥으로 돌기
  const xs = [snap((s1.x + e1.x) / 2), Math.min(s1.x, e1.x) - GRID * 2, Math.max(s1.x, e1.x) + GRID * 2];
  const ys = [snap((s1.y + e1.y) / 2), Math.min(s1.y, e1.y) - GRID * 2, Math.max(s1.y, e1.y) + GRID * 2];
  const cands: { x: number; y: number }[][] = [
    [{ x: s1.x, y: e1.y }],
    [{ x: e1.x, y: s1.y }],
    ...xs.map((mx) => [{ x: mx, y: s1.y }, { x: mx, y: e1.y }]),
    ...ys.map((my) => [{ x: s1.x, y: my }, { x: e1.x, y: my }]),
  ];
  const boxes = c.parts.map((p) => ({ x1: p.x - 32, y1: p.y - 32, x2: p.x + 32, y2: p.y + 32 }));
  const hits = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    boxes.filter((bx) => Math.max(a.x, b.x) > bx.x1 && Math.min(a.x, b.x) < bx.x2 && Math.max(a.y, b.y) > bx.y1 && Math.min(a.y, b.y) < bx.y2).length;
  let best: { x: number; y: number }[] = [S, E];
  let bestScore = Infinity;
  for (const mid of cands) {
    const pts = [S, s1, ...mid, e1, E].map((p) => ({ x: p.x, y: p.y })).filter((p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y);
    let ok = true;
    let len = 0;
    let bends = 0;
    let hit = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (a.x !== b.x && a.y !== b.y) ok = false; // 직각만 허용
      len += Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (i > 1 && i < pts.length - 1) hit += hits(a, b);
      if (i > 1) {
        const p0 = pts[i - 2];
        const cross = (a.x - p0.x) * (b.y - a.y) - (a.y - p0.y) * (b.x - a.x);
        if (cross !== 0) bends++;
        else if ((a.x - p0.x) * (b.x - a.x) + (a.y - p0.y) * (b.y - a.y) < 0) len += 200; // 되돌아가기 벌점
      }
    }
    if (!ok) continue;
    const score = hit * 1000 + len + bends * 20; // 꺾임 1번 = 20 (circuit-simulator 방식)
    if (score < bestScore) {
      bestScore = score;
      best = pts;
    }
  }
  return best;
}

/** 이어진 곳은 점, 그냥 지나가는 곳은 작은 다리(호)로 그린 경로 */
export function wirePaths(c: FCircuit): Record<string, string> {
  const segs: { w: string; x1: number; y1: number; x2: number; y2: number }[] = [];
  const pts: Record<string, { x: number; y: number }[]> = {};
  for (const w of c.wires) {
    pts[w.id] = wirePoints(c, w);
    const p = pts[w.id];
    for (let i = 1; i < p.length; i++) segs.push({ w: w.id, x1: p[i - 1].x, y1: p[i - 1].y, x2: p[i].x, y2: p[i].y });
  }
  const R = 6;
  const out: Record<string, string> = {};
  for (const w of c.wires) {
    const p = pts[w.id];
    if (!p.length) continue;
    let d = `M${p[0].x} ${p[0].y}`;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1];
      const b = p[i];
      const horizontal = a.y === b.y && a.x !== b.x && w.routed;
      if (horizontal) {
        const dir = Math.sign(b.x - a.x);
        const crosses = segs
          .filter((s) => s.w !== w.id && s.x1 === s.x2 && Math.min(s.y1, s.y2) < a.y - 1 && Math.max(s.y1, s.y2) > a.y + 1 && (s.x1 - a.x) * dir > R && (b.x - s.x1) * dir > R)
          .map((s) => s.x1)
          .sort((m, n) => (m - n) * dir);
        for (const cx of crosses) d += ` L${cx - R * dir} ${a.y} A${R} ${R} 0 0 ${dir > 0 ? 1 : 0} ${cx + R * dir} ${a.y}`;
      }
      d += ` L${b.x} ${b.y}`;
    }
    out[w.id] = d;
  }
  return out;
}

/** 깔끔하게 정리: 부품을 격자에 맞추고 겹치면 옆으로 비키고, 모든 전선을 직각 배선으로 */
export function cleanLayout(c: FCircuit): FCircuit {
  const step = GRID * 2;
  const taken = new Set<string>();
  const parts = c.parts.map((p) => {
    let x = Math.round(p.x / step) * step;
    const y = Math.round(p.y / step) * step;
    while (taken.has(`${x},${y}`)) x += step * 3;
    taken.add(`${x},${y}`);
    return { ...p, x, y, rot: (Math.round(p.rot / 90) * 90) % 360 };
  });
  return { parts, wires: c.wires.map((w) => ({ ...w, routed: true })) };
}

export const SAMPLE: FCircuit = {
  parts: [
    { id: "B1", type: "battery", x: 120, y: 240, rot: 270 },
    { id: "S1", type: "switch", x: 320, y: 120, rot: 0, on: true },
    { id: "R1", type: "resistor", x: 480, y: 120, rot: 0, ohms: 470 },
    { id: "L1", type: "led", x: 640, y: 240, rot: 90 },
  ],
  wires: [
    { id: "w1", a: { p: "B1", t: "b" }, b: { p: "S1", t: "a" }, routed: true },
    { id: "w2", a: { p: "S1", t: "b" }, b: { p: "R1", t: "a" }, routed: true },
    { id: "w3", a: { p: "R1", t: "b" }, b: { p: "L1", t: "a" }, routed: true },
    { id: "w4", a: { p: "L1", t: "b" }, b: { p: "B1", t: "a" }, routed: true },
  ],
};

/* ── 계산 ── */

const WIRE_R = 0.02;
const BAT_R = 1.8;
const LED_VF = 1.85;
const LED_RS = 11;
const LAMP_R = 10;
const OPEN = 1e9;

export type FResult = {
  ran: boolean;
  wireI: Record<string, number>; // a→b 방향이 +
  partI: Record<string, number>;
  partV: Record<string, number>; // a−b 전압
  brightness: Record<string, number>;
  batteryV: number;
  batteryI: number;
  nodeV: Record<string, number>; // 단자마다 전압 (건전지 − 기준). 멀티미터가 읽는다.
};

export function solveFree(c: FCircuit, power: boolean): FResult {
  const empty: FResult = { ran: false, wireI: {}, partI: {}, partV: {}, brightness: {}, batteryV: 0, batteryI: 0, nodeV: {} };
  const batteries = c.parts.filter((p) => p.type === "battery");
  if (!power || !batteries.length) return empty;
  const node = new Map<string, number>();
  let n = 1;
  for (const p of c.parts) for (const t of termsOf(p)) node.set(termKey(p.id, t), n++);
  const ground = node.get(termKey(batteries[0].id, "a"))!;
  const id = (k: string) => {
    const v = node.get(k)!;
    return v === ground ? 0 : v;
  };
  const internal = new Map<string, number>();
  for (const b of batteries) internal.set(b.id, n++);
  const ledInner = new Map<string, number>();
  for (const p of c.parts) if (p.type === "led" || p.type === "diode") ledInner.set(p.id, n++);
  const capInner = new Map<string, number>();
  for (const p of c.parts) if (p.type === "capacitor") capInner.set(p.id, n++);
  const total = n;

  type El = { k: "R"; a: number; b: number; r: number } | { k: "V"; p: number; n: number; v: number };
  const ledOn = new Map<string, boolean>(c.parts.filter((p) => p.type === "led" || p.type === "diode").map((p) => [p.id, false]));
  const vf = (p: FPart) => (p.type === "diode" ? DIODE_VF : LED_VF);
  const rs = (p: FPart) => (p.type === "diode" ? DIODE_RS : LED_RS);
  let v: number[] = [];
  for (let iter = 0; iter < 8; iter++) {
    const els: El[] = [];
    for (let k = 1; k < total; k++) els.push({ k: "R", a: k, b: 0, r: OPEN }); // 떠 있는 노드 방지 (기준으로 바뀐 번호도 비워 두지 않게)
    for (const w of c.wires) els.push({ k: "R", a: id(termKey(w.a.p, w.a.t)), b: id(termKey(w.b.p, w.b.t)), r: WIRE_R });
    for (const p of c.parts) {
      const A = id(termKey(p.id, "a"));
      const B = id(termKey(p.id, "b"));
      if (p.type === "battery") {
        const inn = internal.get(p.id)!;
        els.push({ k: "V", p: inn, n: A, v: p.volts ?? 9 }, { k: "R", a: inn, b: B, r: BAT_R });
      } else if (p.type === "resistor") els.push({ k: "R", a: A, b: B, r: p.ohms ?? 470 });
      else if (p.type === "switch" || p.type === "push") els.push({ k: "R", a: A, b: B, r: p.on ? WIRE_R : OPEN });
      else if (p.type === "buzzer") els.push({ k: "R", a: A, b: B, r: p.burned ? OPEN : BUZZER_R });
      else if (p.type === "fuse") els.push({ k: "R", a: A, b: B, r: p.burned ? OPEN : FUSE_R });
      else if (p.type === "motor") els.push({ k: "R", a: A, b: B, r: p.burned ? OPEN : MOTOR_R });
      else if (p.type === "lamp") els.push({ k: "R", a: A, b: B, r: p.burned ? OPEN : LAMP_R });
      else if (p.type === "ammeter") els.push({ k: "R", a: A, b: B, r: AMMETER_R });
      else if (p.type === "cds") els.push({ k: "R", a: A, b: B, r: cdsOhms(p.light) });
      else if (p.type === "relay") els.push({ k: "R", a: A, b: B, r: p.burned ? OPEN : RELAY_R });
      else if (p.type === "capacitor") {
        // 충전된 전압(vc)을 + 쪽이 높은 전압원으로 본다. 충전이 끝나면 전류가 멈춘다
        const inn = capInner.get(p.id)!;
        els.push({ k: "R", a: A, b: inn, r: CAP_ESR }, { k: "V", p: inn, n: B, v: p.vc ?? 0 });
      } else if (p.type === "servo") {
        const S = id(termKey(p.id, "c"));
        els.push({ k: "R", a: B, b: A, r: p.burned ? OPEN : SERVO_R }, { k: "R", a: S, b: A, r: SERVO_SIG_R });
      } else if (p.type === "led" || p.type === "diode") {
        if (!p.burned && ledOn.get(p.id)) els.push({ k: "R", a: A, b: ledInner.get(p.id)!, r: rs(p) }, { k: "V", p: ledInner.get(p.id)!, n: B, v: vf(p) });
        else els.push({ k: "R", a: A, b: B, r: OPEN });
      }
    }
    v = solve(total, els);
    let changed = false;
    for (const p of c.parts) {
      if ((p.type !== "led" && p.type !== "diode") || p.burned) continue;
      const A = id(termKey(p.id, "a"));
      const B = id(termKey(p.id, "b"));
      const on = ledOn.get(p.id)!;
      const next = on ? (v[A] - v[ledInner.get(p.id)!]) / rs(p) > 0 : v[A] - v[B] > vf(p);
      if (next !== on) {
        ledOn.set(p.id, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const V = (k: string) => v[id(k)] ?? 0;
  const wireI: Record<string, number> = {};
  for (const w of c.wires) wireI[w.id] = (V(termKey(w.a.p, w.a.t)) - V(termKey(w.b.p, w.b.t))) / WIRE_R;
  const partI: Record<string, number> = {};
  const partV: Record<string, number> = {};
  const brightness: Record<string, number> = {};
  for (const p of c.parts) {
    const va = V(termKey(p.id, "a"));
    const vb = V(termKey(p.id, "b"));
    partV[p.id] = va - vb;
    if (p.type === "resistor") partI[p.id] = (va - vb) / (p.ohms ?? 470);
    else if (p.type === "lamp") partI[p.id] = p.burned ? 0 : (va - vb) / LAMP_R;
    else if (p.type === "switch" || p.type === "push") partI[p.id] = p.on ? (va - vb) / WIRE_R : 0;
    else if (p.type === "buzzer") partI[p.id] = p.burned ? 0 : (va - vb) / BUZZER_R;
    else if (p.type === "motor") partI[p.id] = p.burned ? 0 : (va - vb) / MOTOR_R;
    else if (p.type === "led" || p.type === "diode") partI[p.id] = !p.burned && ledOn.get(p.id) ? (va - v[ledInner.get(p.id)!]) / rs(p) : 0;
    else if (p.type === "fuse") partI[p.id] = p.burned ? 0 : (va - vb) / FUSE_R;
    else if (p.type === "battery") partI[p.id] = (v[internal.get(p.id)!] - vb) / BAT_R;
    else if (p.type === "ammeter") partI[p.id] = (va - vb) / AMMETER_R;
    else if (p.type === "cds") partI[p.id] = (va - vb) / cdsOhms(p.light);
    else if (p.type === "relay") partI[p.id] = p.burned ? 0 : (va - vb) / RELAY_R;
    else if (p.type === "capacitor") partI[p.id] = (va - v[capInner.get(p.id)!]) / CAP_ESR;
    else if (p.type === "servo") partI[p.id] = p.burned ? 0 : (vb - va) / SERVO_R;
    if (p.type === "led") brightness[p.id] = Math.min(1.5, Math.max(0, partI[p.id] / 0.02));
    if (p.type === "lamp") brightness[p.id] = p.burned ? 0 : Math.min(1.5, (Math.max(0, Math.abs(va - vb)) / 3) ** 2);
    // 부저·모터는 '얼마나 세게 동작하는지'를 같은 칸에 0~1.5로 넣는다
    if (p.type === "buzzer") brightness[p.id] = Math.min(1.5, Math.max(0, partI[p.id]) / 0.02);
    if (p.type === "motor") brightness[p.id] = Math.min(1.5, Math.abs(partI[p.id]) / 0.25);
    // 릴레이: 코일에 전류가 충분히 흐르면 붙는다(1). 서보: 전원이 들어오면 신호에 따라 0°(0.5), 90°(1)
    if (p.type === "relay") brightness[p.id] = Math.abs(partI[p.id]) >= RELAY_PICKUP ? 1 : 0;
    if (p.type === "servo") brightness[p.id] = !p.burned && vb - va > 3 ? (V(termKey(p.id, "c")) - va > 2.5 ? 1 : 0.5) : 0;
  }
  const nodeV: Record<string, number> = {};
  for (const p of c.parts) for (const t of termsOf(p)) nodeV[termKey(p.id, t)] = V(termKey(p.id, t));
  const b0 = batteries[0];
  return { ran: true, wireI, partI, partV, brightness, batteryV: partV[b0.id] * -1, batteryI: partI[b0.id], nodeV };
}

/* ── 진단 ── */

export type FIssue = Issue & { ids: string[] };

export function unconnected(c: FCircuit) {
  const used = new Set(c.wires.flatMap((w) => [termKey(w.a.p, w.a.t), termKey(w.b.p, w.b.t)]));
  return c.parts.flatMap((p) => termsOf(p).filter((t) => !used.has(termKey(p.id, t))).map((t) => ({ p: p.id, t })));
}

export function diagnoseFree(c: FCircuit, r: FResult, power: boolean): FIssue[] {
  const out: FIssue[] = [];
  const wiresOf = (pid: string) => c.wires.filter((w) => w.a.p === pid || w.b.p === pid).map((w) => w.id);
  for (const p of c.parts.filter((x) => x.burned))
    if (p.type === "fuse")
      out.push({ level: "warn", code: "fuse-blown", title: "퓨즈가 끊어져 회로를 지켰습니다.", why: `${FUSE_LIMIT}A보다 많이 흘러서 퓨즈가 먼저 끊어졌습니다. 원인을 고친 뒤 새 퓨즈로 바꿉니다.`, todo: "새 퓨즈로 바꾸기", target: "load", ids: [p.id, ...wiresOf(p.id)] });
    else out.push({ level: "danger", code: "burned", title: `${FDEF[p.type].name}가 타 버렸습니다.`, why: "한 번 탄 부품은 안이 끊어져서 다시 켜지지 않습니다.", todo: "새 부품으로 바꾸기", target: "load", ids: [p.id, ...wiresOf(p.id)] });
  if (!c.parts.some((p) => p.type === "battery"))
    out.push({ level: "info", code: "no-battery", title: "건전지가 없습니다.", why: "왼쪽에서 건전지를 놓아야 전기가 흐릅니다.", todo: "", target: "battery", ids: [] });
  if (r.ran) {
    const big = c.wires.filter((w) => Math.abs(r.wireI[w.id] ?? 0) > 1);
    if (big.length || Math.abs(r.batteryI) > 1.5)
      out.push({
        level: "danger",
        code: "short",
        title: "합선이 발생했습니다. 전원부 과열 위험이 있습니다.",
        why: `부품을 거치지 않는 길로 ${fmtA(Math.abs(r.batteryI))}가 한꺼번에 흐릅니다. 보통은 0.02A 정도입니다.`,
        todo: "형광핑크 전선 지우기",
        target: "short",
        ids: [...big.map((w) => w.id), ...c.parts.filter((p) => p.type === "battery").map((p) => p.id)],
      });
    for (const p of c.parts) {
      if (p.burned) continue;
      const I = r.partI[p.id] ?? 0;
      const Vab = r.partV[p.id] ?? 0;
      if (p.type === "led") {
        if (I > 0.05) out.push({ level: "danger", code: "led-burn", title: "과전류로 인해 LED가 손상되었습니다.", why: `LED는 20mA가 알맞은데 ${fmtmA(I)}가 흐릅니다. 저항이 없거나 너무 작습니다.`, todo: "보호 저항 추가", target: "load", ids: [p.id, ...wiresOf(p.id)], burns: true });
        else if (I > 0.03) out.push({ level: "warn", code: "led-bright", title: "LED가 너무 밝습니다.", why: `알맞은 20mA보다 많은 ${fmtmA(I)}가 흐릅니다.`, todo: "더 큰 저항으로", target: "load", ids: [p.id] });
        if (-Vab > 5) out.push({ level: "danger", code: "led-reverse-high", title: "LED가 거꾸로 연결되어 역전압이 너무 높습니다.", why: `거꾸로는 5V까지만 견디는데 ${fmtV(-Vab)}가 걸렸습니다.`, todo: "LED 돌리기", target: "load", ids: [p.id, ...wiresOf(p.id)] });
        else if (-Vab > LED_VF) out.push({ level: "warn", code: "led-reverse", title: "LED가 거꾸로입니다.", why: "긴 다리(+)가 건전지 + 쪽을 봐야 켜집니다.", todo: "LED 돌리기", target: "load", ids: [p.id] });
      }
      if (p.type === "lamp") {
        if (Math.abs(Vab) > 3.9) out.push({ level: "danger", code: "lamp-burn", title: "꼬마전구가 끊어집니다.", why: `3V짜리에 ${fmtV(Math.abs(Vab))}가 걸렸습니다.`, todo: "보호 저항 추가", target: "load", ids: [p.id, ...wiresOf(p.id)], burns: true });
        else if (Math.abs(Vab) > 3.3) out.push({ level: "warn", code: "lamp-bright", title: "꼬마전구가 너무 밝습니다.", why: `알맞은 3V보다 높은 ${fmtV(Math.abs(Vab))}가 걸렸습니다.`, todo: "보호 저항 추가", target: "load", ids: [p.id] });
      }
      if (p.type === "fuse" && Math.abs(I) > FUSE_LIMIT) out.push({ level: "warn", code: "fuse-blow", title: "퓨즈가 끊어집니다.", why: `퓨즈는 ${FUSE_LIMIT}A까지인데 ${fmtA(Math.abs(I))}가 흐릅니다.`, todo: "", target: "load", ids: [p.id], burns: true });
      if (p.type === "capacitor" && Vab < -1) out.push({ level: "warn", code: "cap-reverse", title: "콘덴서가 거꾸로입니다.", why: "전해 콘덴서는 + 표시 다리가 건전지 + 쪽을 봐야 합니다. 거꾸로 걸면 부풀거나 터질 수 있습니다.", todo: "콘덴서 돌리기", target: "load", ids: [p.id] });
      if (p.type === "buzzer" && Vab < -1) out.push({ level: "warn", code: "buzzer-reverse", title: "부저가 거꾸로입니다.", why: "부저는 + 표시 다리가 건전지 + 쪽을 봐야 소리가 납니다.", todo: "부저 돌리기", target: "load", ids: [p.id] });
      if (p.type === "resistor") {
        const P = I * I * (p.ohms ?? 470);
        if (P > 0.5) out.push({ level: "danger", code: "res-burn", title: "저항이 타려고 합니다.", why: `0.25W까지 견디는데 ${fmtW(P)}나 열을 냅니다.`, todo: "더 큰 저항으로", target: "resistor", ids: [p.id, ...wiresOf(p.id)] });
        else if (P > 0.25) out.push({ level: "warn", code: "res-hot", title: "저항이 뜨겁습니다.", why: `견딜 수 있는 0.25W를 넘는 ${fmtW(P)}를 냅니다.`, todo: "더 큰 저항으로", target: "resistor", ids: [p.id] });
      }
    }
  }
  const open = unconnected(c);
  if (open.length)
    out.push({
      level: "warn",
      code: "unconnected",
      title: `단자 ${open.length}개가 이어지지 않았습니다.`,
      why: "회색 점선 고리는 비어 있는 단자입니다. 전류는 +극에서 나와 한 바퀴 돌아 -극으로 돌아와야 흐릅니다.",
      todo: "",
      target: "load",
      ids: [...new Set(open.map((o) => o.p))],
    });
  if (!out.some((i) => i.level === "danger" || i.level === "warn")) {
    if (!power) out.push({ level: "info", code: "stopped", title: "현재 전원이 차단된 상태입니다.", why: "부품을 변경하면 안전을 위해 전원이 자동으로 차단됩니다. 부품을 전선으로 연결한 뒤 PB1 실행 버튼을 누르고 스위치를 닫아 전류를 확인하십시오.", todo: "PB1 누르기", target: "power", ids: [] });
    else if (c.parts.some((p) => (p.type === "switch" || p.type === "push") && !p.on) && Math.abs(r.batteryI) < 1e-4)
      out.push({ level: "info", code: "switch-off", title: "스위치가 꺼져 있습니다.", why: "스위치를 눌러 닫거나 누름 버튼을 길게 누르십시오.", todo: "", target: "switch", ids: c.parts.filter((p) => p.type === "switch" || p.type === "push").map((p) => p.id) });
    else if (r.ran && Math.abs(r.batteryI) < 1e-4)
      out.push({ level: "warn", code: "open", title: "회로가 끊겨 있습니다.", why: "전선이 한 바퀴로 이어지지 않아 전류가 흐르지 않습니다.", todo: "", target: "load", ids: [] });
    else if (c.parts.some((p) => p.type === "servo" && (r.brightness[p.id] ?? 0) > 0)) {
      const sv = c.parts.find((p) => p.type === "servo" && (r.brightness[p.id] ?? 0) > 0)!;
      out.push({ level: "ok", code: "ok", title: `완성. 서보 모터가 ${r.brightness[sv.id] >= 1 ? "90°" : "0°"} 위치에 있습니다.`, why: `건전지에서 ${fmtmA(Math.abs(r.batteryI))}가 나와 서보 모터에 전원이 들어갑니다. 신호 단자에 전압이 걸리면 90°로 돕니다.`, todo: "", target: "load", ids: [] });
    } else {
      const lit = Object.values(r.brightness).filter((b) => b >= 0.25).length;
      if (lit) out.push({ level: "ok", code: "ok", title: c.parts.some((p) => (p.type === "lamp" || p.type === "led") && (r.brightness[p.id] ?? 0) >= 0.25) ? "완성. 불이 켜졌습니다." : "완성. 회로가 동작합니다.", why: `건전지에서 ${fmtmA(Math.abs(r.batteryI))}가 나와 한 바퀴를 돌고 있습니다.`, todo: "", target: "load", ids: [] });
      else out.push({ level: "info", code: "dim", title: "전기는 흐르지만 불이 어둡습니다.", why: "LED나 꼬마전구를 넣고, 저항 크기를 바꿔 보십시오.", todo: "", target: "load", ids: [] });
    }
  }
  const order = { danger: 0, warn: 1, info: 2, ok: 3 } as const;
  return out.sort((a, b) => order[a.level] - order[b.level]);
}

/** 실행: 타는 부품은 탄 상태로 바꾸고 다시 계산 */
export function runFree(c: FCircuit, power: boolean): { circuit: FCircuit; result: FResult; issues: FIssue[] } {
  let circuit = c;
  let result = solveFree(circuit, power);
  let issues = diagnoseFree(circuit, result, power);
  const burn = issues.filter((i) => i.burns).map((i) => i.ids[0]);
  if (burn.length) {
    circuit = { ...circuit, parts: circuit.parts.map((p) => (burn.includes(p.id) ? { ...p, burned: true } : p)) };
    result = solveFree(circuit, power);
    issues = diagnoseFree(circuit, result, power);
  }
  return { circuit, result, issues };
}

export { flowSpeed };

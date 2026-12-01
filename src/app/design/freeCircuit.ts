/**
 * 자유 회로도: 부품을 놓고 단자끼리 전선을 이은 회로를 그대로 계산한다.
 * 단자마다 노드 하나, 전선은 0.02Ω 저항으로 보고 절점 해석(solve)으로 푼다.
 * 그래서 합선도 따로 처리하지 않고 큰 전류로 그대로 드러난다.
 */
import { flowSpeed, fmtA, fmtV, fmtW, fmtmA, solve, type Issue } from "./circuit";

export type FType = "battery" | "switch" | "resistor" | "led" | "lamp";
export type Term = "a" | "b";
export type FPart = { id: string; type: FType; x: number; y: number; rot: number; ohms?: number; on?: boolean; burned?: boolean };
export type FWire = { id: string; a: { p: string; t: Term }; b: { p: string; t: Term }; routed: boolean };
export type FCircuit = { parts: FPart[]; wires: FWire[] };

export const GRID = 20;
export const LEAD = 44; // 부품 가운데에서 단자까지

export const FDEF: Record<FType, { name: string; a: string; b: string }> = {
  battery: { name: "건전지 9V", a: "−", b: "+" },
  switch: { name: "스위치", a: "", b: "" },
  resistor: { name: "저항", a: "", b: "" },
  led: { name: "LED", a: "+", b: "−" },
  lamp: { name: "꼬마전구", a: "", b: "" },
};

const rotVec = (x: number, y: number, rot: number) => {
  const r = ((rot % 360) + 360) % 360;
  if (r === 90) return { x: -y, y: x };
  if (r === 180) return { x: -x, y: -y };
  if (r === 270) return { x: y, y: -x };
  return { x, y };
};

export function termPos(p: FPart, t: Term) {
  const v = rotVec(t === "a" ? -LEAD : LEAD, 0, p.rot);
  const d = rotVec(t === "a" ? -1 : 1, 0, p.rot);
  return { x: p.x + v.x, y: p.y + v.y, dx: d.x, dy: d.y };
}

export const termKey = (p: string, t: Term) => `${p}.${t}`;

/** 전선 꼭짓점. 정리 전에는 곧은 선, 정리 후에는 직각 배선. */
export function wirePoints(c: FCircuit, w: FWire): { x: number; y: number }[] {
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
};

export function solveFree(c: FCircuit, power: boolean): FResult {
  const empty: FResult = { ran: false, wireI: {}, partI: {}, partV: {}, brightness: {}, batteryV: 0, batteryI: 0 };
  const batteries = c.parts.filter((p) => p.type === "battery");
  if (!power || !batteries.length) return empty;
  const node = new Map<string, number>();
  let n = 1;
  for (const p of c.parts) for (const t of ["a", "b"] as Term[]) node.set(termKey(p.id, t), n++);
  const ground = node.get(termKey(batteries[0].id, "a"))!;
  const id = (k: string) => {
    const v = node.get(k)!;
    return v === ground ? 0 : v;
  };
  const internal = new Map<string, number>();
  for (const b of batteries) internal.set(b.id, n++);
  const ledInner = new Map<string, number>();
  for (const p of c.parts) if (p.type === "led") ledInner.set(p.id, n++);
  const total = n;

  type El = { k: "R"; a: number; b: number; r: number } | { k: "V"; p: number; n: number; v: number };
  const ledOn = new Map<string, boolean>(c.parts.filter((p) => p.type === "led").map((p) => [p.id, false]));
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
        els.push({ k: "V", p: inn, n: A, v: 9 }, { k: "R", a: inn, b: B, r: BAT_R });
      } else if (p.type === "resistor") els.push({ k: "R", a: A, b: B, r: p.ohms ?? 470 });
      else if (p.type === "switch") els.push({ k: "R", a: A, b: B, r: p.on ? WIRE_R : OPEN });
      else if (p.type === "lamp") els.push({ k: "R", a: A, b: B, r: p.burned ? OPEN : LAMP_R });
      else if (p.type === "led") {
        if (!p.burned && ledOn.get(p.id)) els.push({ k: "R", a: A, b: ledInner.get(p.id)!, r: LED_RS }, { k: "V", p: ledInner.get(p.id)!, n: B, v: LED_VF });
        else els.push({ k: "R", a: A, b: B, r: OPEN });
      }
    }
    v = solve(total, els);
    let changed = false;
    for (const p of c.parts) {
      if (p.type !== "led" || p.burned) continue;
      const A = id(termKey(p.id, "a"));
      const B = id(termKey(p.id, "b"));
      const on = ledOn.get(p.id)!;
      const next = on ? (v[A] - v[ledInner.get(p.id)!]) / LED_RS > 0 : v[A] - v[B] > LED_VF;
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
    else if (p.type === "switch") partI[p.id] = p.on ? (va - vb) / WIRE_R : 0;
    else if (p.type === "led") partI[p.id] = !p.burned && ledOn.get(p.id) ? (va - v[ledInner.get(p.id)!]) / LED_RS : 0;
    else if (p.type === "battery") partI[p.id] = (v[internal.get(p.id)!] - vb) / BAT_R;
    if (p.type === "led") brightness[p.id] = Math.min(1.5, Math.max(0, partI[p.id] / 0.02));
    if (p.type === "lamp") brightness[p.id] = p.burned ? 0 : Math.min(1.5, (Math.max(0, Math.abs(va - vb)) / 3) ** 2);
  }
  const b0 = batteries[0];
  return { ran: true, wireI, partI, partV, brightness, batteryV: partV[b0.id] * -1, batteryI: partI[b0.id] };
}

/* ── 진단 ── */

export type FIssue = Issue & { ids: string[] };

export function unconnected(c: FCircuit) {
  const used = new Set(c.wires.flatMap((w) => [termKey(w.a.p, w.a.t), termKey(w.b.p, w.b.t)]));
  return c.parts.flatMap((p) => (["a", "b"] as Term[]).filter((t) => !used.has(termKey(p.id, t))).map((t) => ({ p: p.id, t })));
}

export function diagnoseFree(c: FCircuit, r: FResult, power: boolean): FIssue[] {
  const out: FIssue[] = [];
  const wiresOf = (pid: string) => c.wires.filter((w) => w.a.p === pid || w.b.p === pid).map((w) => w.id);
  for (const p of c.parts.filter((x) => x.burned))
    out.push({ level: "danger", code: "burned", title: `${FDEF[p.type].name}가 타 버렸어요.`, why: "한 번 탄 부품은 안이 끊어져서 다시 켜지지 않아요.", todo: "새 부품으로 바꾸기", target: "load", ids: [p.id, ...wiresOf(p.id)] });
  if (!c.parts.some((p) => p.type === "battery"))
    out.push({ level: "info", code: "no-battery", title: "건전지가 없어요.", why: "왼쪽에서 건전지를 놓아야 전기가 흘러요.", todo: "", target: "battery", ids: [] });
  if (r.ran) {
    const big = c.wires.filter((w) => Math.abs(r.wireI[w.id] ?? 0) > 1);
    if (big.length || Math.abs(r.batteryI) > 1.5)
      out.push({
        level: "danger",
        code: "short",
        title: "합선이에요! 건전지가 뜨거워져요.",
        why: `부품을 거치지 않는 길로 ${fmtA(Math.abs(r.batteryI))}가 한꺼번에 흘러요. 보통은 0.02A 정도예요.`,
        todo: "형광핑크 전선 지우기",
        target: "short",
        ids: [...big.map((w) => w.id), ...c.parts.filter((p) => p.type === "battery").map((p) => p.id)],
      });
    for (const p of c.parts) {
      if (p.burned) continue;
      const I = r.partI[p.id] ?? 0;
      const Vab = r.partV[p.id] ?? 0;
      if (p.type === "led") {
        if (I > 0.05) out.push({ level: "danger", code: "led-burn", title: "LED가 타 버려요!", why: `LED는 20mA가 알맞은데 ${fmtmA(I)}가 흘러요. 저항이 없거나 너무 작아요.`, todo: "저항 넣기", target: "load", ids: [p.id, ...wiresOf(p.id)], burns: true });
        else if (I > 0.03) out.push({ level: "warn", code: "led-bright", title: "LED가 너무 밝아요.", why: `알맞은 20mA보다 많은 ${fmtmA(I)}가 흘러요.`, todo: "더 큰 저항으로", target: "load", ids: [p.id] });
        if (-Vab > 5) out.push({ level: "danger", code: "led-reverse-high", title: "LED가 거꾸로인데 전압이 너무 세요.", why: `거꾸로는 5V까지만 견디는데 ${fmtV(-Vab)}가 걸렸어요.`, todo: "LED 돌리기", target: "load", ids: [p.id, ...wiresOf(p.id)] });
        else if (-Vab > LED_VF) out.push({ level: "warn", code: "led-reverse", title: "LED가 거꾸로예요.", why: "긴 다리(+)가 건전지 + 쪽을 봐야 켜져요.", todo: "LED 돌리기", target: "load", ids: [p.id] });
      }
      if (p.type === "lamp") {
        if (Math.abs(Vab) > 3.9) out.push({ level: "danger", code: "lamp-burn", title: "꼬마전구가 끊어져요!", why: `3V짜리에 ${fmtV(Math.abs(Vab))}가 걸렸어요.`, todo: "저항 넣기", target: "load", ids: [p.id, ...wiresOf(p.id)], burns: true });
        else if (Math.abs(Vab) > 3.3) out.push({ level: "warn", code: "lamp-bright", title: "꼬마전구가 너무 밝아요.", why: `알맞은 3V보다 높은 ${fmtV(Math.abs(Vab))}가 걸렸어요.`, todo: "저항 넣기", target: "load", ids: [p.id] });
      }
      if (p.type === "resistor") {
        const P = I * I * (p.ohms ?? 470);
        if (P > 0.5) out.push({ level: "danger", code: "res-burn", title: "저항이 타려고 해요.", why: `0.25W까지 견디는데 ${fmtW(P)}나 열을 내요.`, todo: "더 큰 저항으로", target: "resistor", ids: [p.id, ...wiresOf(p.id)] });
        else if (P > 0.25) out.push({ level: "warn", code: "res-hot", title: "저항이 뜨거워요.", why: `견딜 수 있는 0.25W를 넘는 ${fmtW(P)}를 내요.`, todo: "더 큰 저항으로", target: "resistor", ids: [p.id] });
      }
    }
  }
  const open = unconnected(c);
  if (open.length)
    out.push({
      level: "warn",
      code: "unconnected",
      title: `단자 ${open.length}개가 이어지지 않았어요.`,
      why: "회색 점선 고리가 비어 있는 단자예요. 전기는 + 에서 나와 한 바퀴 돌아 − 로 와야 흘러요.",
      todo: "",
      target: "load",
      ids: [...new Set(open.map((o) => o.p))],
    });
  if (!out.some((i) => i.level === "danger" || i.level === "warn")) {
    if (!power) out.push({ level: "info", code: "stopped", title: "전원이 꺼져 있어요.", why: "부품을 바꾸면 안전하게 먼저 꺼져요. PB1을 누르면 전기가 흘러요.", todo: "PB1 누르기", target: "power", ids: [] });
    else if (c.parts.some((p) => p.type === "switch" && !p.on) && Math.abs(r.batteryI) < 1e-4)
      out.push({ level: "info", code: "switch-off", title: "스위치가 꺼져 있어요.", why: "스위치 손잡이를 눌러 켜 보세요.", todo: "", target: "switch", ids: c.parts.filter((p) => p.type === "switch").map((p) => p.id) });
    else if (r.ran && Math.abs(r.batteryI) < 1e-4)
      out.push({ level: "warn", code: "open", title: "길이 끊겼어요.", why: "전선이 한 바퀴로 이어지지 않아서 전기가 흐르지 않아요.", todo: "", target: "load", ids: [] });
    else {
      const lit = Object.values(r.brightness).filter((b) => b >= 0.25).length;
      if (lit) out.push({ level: "ok", code: "ok", title: "완성! 불이 켜졌어요.", why: `건전지에서 ${fmtmA(Math.abs(r.batteryI))}가 나와 한 바퀴를 돌고 있어요.`, todo: "", target: "load", ids: [] });
      else out.push({ level: "info", code: "dim", title: "전기는 흐르지만 불이 어두워요.", why: "LED나 꼬마전구를 넣고, 저항 크기를 바꿔 보세요.", todo: "", target: "load", ids: [] });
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

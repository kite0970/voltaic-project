import { CATALOG } from "@/lib/circuit/catalog";
import { computeNets, terminalKey } from "@/lib/circuit/nets";
import type { AnyComponent, CircuitDoc, Wire } from "@/lib/circuit/types";
import { fallbackRoute, routeOrthogonal, type Pt } from "@/lib/routing/orthogonal";
import { BOARD, rectOf, terminalPoint } from "./geometry";

export interface RoutedWire {
  wire: Wire;
  points: Pt[];
  /** A*가 경로를 찾지 못해 ㄱ자로 그렸는지 */
  fallback: boolean;
  net: string;
}

/** 다른 넷 배선과 같은 점을 지날 때의 비용. 교차(1점)는 허용하되 나란히 겹치는 건 피한다 */
const OTHER_NET_COST = 6;
const SAME_NET_COST = 0.3;

export function routeWires(doc: Pick<CircuitDoc, "components" | "wires">): RoutedWire[] {
  const byId = new Map(doc.components.map((c) => [c.id, c]));
  const nets = computeNets(doc.wires);
  const key = (x: number, y: number) => y * (BOARD.cols + 1) + x;

  const blocked = new Set<number>();
  for (const c of doc.components) {
    const r = rectOf(c);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) blocked.add(key(x, y));
    for (const t of CATALOG[c.type].terminals) blocked.add(key(...terminalPoint(c, t)));
  }

  /** 점 → 그 점을 지나는 배선들의 넷 */
  const occupied = new Map<number, Set<string>>();

  const endpoints = (w: Wire): [Pt, Pt] | null => {
    const a = byId.get(w.from.component);
    const b = byId.get(w.to.component);
    if (!a || !b) return null;
    return [terminalPoint(a, w.from.terminal), terminalPoint(b, w.to.terminal)];
  };

  // 짧은 배선부터 깔아야 긴 배선이 그 주위를 돌아간다
  const ordered = doc.wires
    .map((wire) => ({ wire, ends: endpoints(wire) }))
    .filter((w): w is { wire: Wire; ends: [Pt, Pt] } => w.ends !== null)
    .sort((p, q) => manhattan(p.ends) - manhattan(q.ends));

  const routed: RoutedWire[] = [];
  for (const { wire, ends } of ordered) {
    const net = nets.get(terminalKey(wire.from.component, wire.from.terminal))!;
    const path = routeOrthogonal(
      {
        cols: BOARD.cols,
        rows: BOARD.rows,
        isBlocked: (x, y) => blocked.has(key(x, y)),
        extraCost: (x, y) => {
          const s = occupied.get(key(x, y));
          if (!s) return 0;
          return s.has(net) && s.size === 1 ? SAME_NET_COST : OTHER_NET_COST;
        },
      },
      ends[0],
      ends[1],
    );
    const points = path ?? fallbackRoute(ends[0], ends[1]);
    forEachPoint(points, (x, y) => {
      const k = key(x, y);
      if (!occupied.has(k)) occupied.set(k, new Set());
      occupied.get(k)!.add(net);
    });
    routed.push({ wire, points, fallback: path === null, net });
  }
  return routed;
}

function manhattan([[ax, ay], [bx, by]]: [Pt, Pt]) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function forEachPoint(points: Pt[], fn: (x: number, y: number) => void) {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const sx = Math.sign(bx - ax);
    const sy = Math.sign(by - ay);
    for (let x = ax, y = ay; x !== bx || y !== by; x += sx, y += sy) fn(x, y);
  }
  const last = points[points.length - 1];
  fn(last[0], last[1]);
}

export type WireTone = "positive" | "negative" | "signal" | "neutral";

/** 배선 색 규칙 (PRD 7장): 배터리 + 넷 빨강, − 넷 검정, 서보 SIG 주황, 나머지 노랑 */
export function wireTones(components: AnyComponent[], wires: Wire[]): Map<string, WireTone> {
  const nets = computeNets(wires);
  const tones = new Map<string, WireTone>();
  const mark = (componentId: string, terminal: string, tone: WireTone) => {
    const net = nets.get(terminalKey(componentId, terminal));
    if (net && !tones.has(net)) tones.set(net, tone);
  };
  for (const c of components) {
    if (c.type === "battery") {
      mark(c.id, "+", "positive");
      mark(c.id, "-", "negative");
    }
  }
  for (const c of components) if (c.type === "servo") mark(c.id, "SIG", "signal");
  return tones;
}

/**
 * 전선 번호: 실무 도면처럼 넷(같은 전위)마다 번호 하나. 배터리 + 넷이 1번,
 * 나머지는 배선 순서대로. 번호는 그 넷의 가장 긴 직선 구간 가운데에 붙인다.
 */
export function wireNumbers(components: AnyComponent[], routed: RoutedWire[]): { n: number; x: number; y: number }[] {
  const order: string[] = [];
  const nets = computeNets(routed.map((r) => r.wire));
  const battery = components.find((c) => c.type === "battery");
  const plus = battery ? nets.get(terminalKey(battery.id, "+")) : undefined;
  if (plus) order.push(plus);
  for (const r of routed) if (!order.includes(r.net)) order.push(r.net);
  return order.flatMap((net, i) => {
    let best: { len: number; x: number; y: number } | null = null;
    for (const r of routed) {
      if (r.net !== net) continue;
      for (let k = 0; k < r.points.length - 1; k++) {
        const [[ax, ay], [bx, by]] = [r.points[k], r.points[k + 1]];
        const len = Math.abs(bx - ax) + Math.abs(by - ay);
        if (!best || len > best.len) best = { len, x: (ax + bx) / 2, y: (ay + by) / 2 };
      }
    }
    return best ? [{ n: i + 1, x: best.x, y: best.y }] : [];
  });
}

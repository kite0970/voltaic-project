"use client";

import { CATALOG } from "@/lib/circuit/catalog";
import { computeNets, terminalKey } from "@/lib/circuit/nets";
import type { AnyComponent, ComponentType } from "@/lib/circuit/types";
import { GRID, type Pt, rectOf } from "@/lib/editor/geometry";
import type { RoutedWire } from "@/lib/editor/wiring";
import { useEditor } from "@/store/editor";

const GRAY = "#94a3b8";
const INK = "#64748b";

/** 부품별 사용법. 회로판에서 바로 조작하는 부품은 늘, 나머지는 선택했을 때만 보여준다 */
const USAGE: Partial<Record<ComponentType, { text: string; always?: boolean }>> = {
  slideSwitch: { text: "클릭하면 ON / OFF", always: true },
  pushButton: { text: "빨간 버튼을 누르고 있기", always: true },
  potentiometer: { text: "오른쪽 카드에서 노브 돌리기" },
  cds: { text: "오른쪽 카드에서 주변 밝기 조절" },
  servo: { text: "오른쪽 카드에서 각도 조절" },
  resistor: { text: "오른쪽 카드에서 저항값 바꾸기" },
  led: { text: "오른쪽 카드에서 색 바꾸기" },
  battery: { text: "오른쪽 카드에서 전압 바꾸기" },
};

export interface GuideLayerProps {
  /** 앞으로 이을 두 단자 위치 쌍 (첫 번째가 지금 할 연결). 마우스로 누르는 그대로 직선으로 보여준다 */
  ghostPairs: [Pt, Pt][];
  /** 끊어야 할 전선 */
  cut?: { points: Pt[]; label: string };
  routed: RoutedWire[];
  /** 오래 막혀 있을 때만 글자 안내를 보여준다 */
  showText: boolean;
  /** 왕초보: 삭제·회전 안내를 아예 보여주지 않는다 */
  playful: boolean;
}

interface LabelSpec {
  key: string;
  x: number;
  y: number;
  text: string;
  strong?: boolean;
  /** 점선으로 이어 줄 출발점 (부품) */
  from?: Pt;
}

interface PlacedLabel extends LabelSpec {
  width: number;
}

const LABEL_H = 22;

/** 회색 점선 가이드: 어디를 연결하고, 부품을 어떻게 쓰고, 어떻게 지우는지 */
export function GuideLayer({ ghostPairs, cut, routed, showText, playful }: GuideLayerProps) {
  const { doc, selection } = useEditor();
  const wired = computeNets(doc.wires);
  const hasCircuit = doc.wires.length > 0;

  const labels: LabelSpec[] = [];
  if (showText && ghostPairs[0]) {
    const [[ax, ay], [bx, by]] = ghostPairs[0];
    labels.push({ key: "ghost", x: ((ax + bx) / 2) * GRID, y: ((ay + by) / 2) * GRID, text: "① 누르고 ② 누르면 이어져요", strong: true });
  }
  if (showText && cut) {
    const [x, y] = midpoint(cut.points);
    labels.push({ key: "cut", x, y: y + 24, text: cut.label, strong: true, from: [x, y] });
  }
  for (const c of showText ? doc.components : []) {
    const r = rectOf(c);
    const selected = selection?.kind === "component" && selection.id === c.id;
    const unused = hasCircuit && !CATALOG[c.type].terminals.some((t) => wired.has(terminalKey(c.id, t)));
    const usage = USAGE[c.type];
    const text =
      unused && !playful
        ? "안 쓰면 선택 후 Delete로 삭제"
        : selected
          ? playful
            ? (usage?.text ?? null)
            : `${usage ? `${usage.text} · ` : ""}Delete 삭제 · R 회전`
          : usage?.always
            ? usage.text
            : null;
    if (!text) continue;
    const anchor: Pt = [((r.x0 + r.x1) / 2) * GRID, r.y1 * GRID];
    labels.push({ key: `use-${c.id}`, x: anchor[0], y: anchor[1] + 26, text, from: anchor });
  }
  if (showText && !playful && selection?.kind === "wire") {
    const w = routed.find((rw) => rw.wire.id === selection.id);
    if (w) {
      const [x, y] = midpoint(w.points);
      labels.push({ key: "wire", x, y: y - 24, text: "Delete 키로 이 전선 삭제", from: [x, y] });
    }
  }

  const placed = layoutLabels(labels, doc.components);

  return (
    <g style={{ pointerEvents: "none" }}>
      {/* 연결 안내: 두 단자를 잇는 직선이 깜빡이고, 손가락이 ① → ② 로 눌러 보인다 */}
      {ghostPairs.map(([[ax, ay], [bx, by]], i) => {
        const [x1, y1, x2, y2] = [ax * GRID, ay * GRID, bx * GRID, by * GRID];
        return (
          <g key={`ghost-${i}`} opacity={i === 0 ? 1 : 0.45}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={GRAY}
              strokeWidth={3}
              strokeDasharray="8 6"
              strokeLinecap="round"
              className="ghost-blink"
            />
            {i === 0 && <Pointer from={[x1, y1]} to={[x2, y2]} />}
          </g>
        );
      })}

      {/* 끊을 전선 */}
      {cut &&
        (() => {
          const [x, y] = midpoint(cut.points);
          return (
            <g>
              <path d={pathD(cut.points)} stroke={GRAY} strokeWidth={9} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
              <path
                d={`M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x + 7} ${y - 7} L${x - 7} ${y + 7}`}
                stroke={INK}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            </g>
          );
        })()}

      {placed.map((l) => (
        <g key={l.key}>
          {l.from && (
            <path
              d={`M${l.from[0]} ${l.from[1]} L${l.x} ${l.y + (l.y > l.from[1] ? -LABEL_H / 2 : LABEL_H / 2)}`}
              stroke={GRAY}
              strokeWidth={1.5}
              strokeDasharray="3 3"
              fill="none"
            />
          )}
          <rect
            x={l.x - l.width / 2}
            y={l.y - LABEL_H / 2}
            width={l.width}
            height={LABEL_H}
            rx={11}
            fill="#ffffff"
            stroke={GRAY}
            strokeDasharray="4 3"
          />
          <text x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={l.strong ? 800 : 600} fill={INK}>
            {l.text}
          </text>
        </g>
      ))}
    </g>
  );
}

/** ①을 누르고 ②로 옮겨 누르는 손가락 */
function Pointer({ from: [x1, y1], to: [x2, y2] }: { from: Pt; to: Pt }) {
  const path = `M${x1} ${y1} L${x2} ${y2}`;
  return (
    <g>
      <circle r={10} fill="none" stroke={INK} strokeWidth={2}>
        <animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;0.25;0.75;1" calcMode="linear" path={path} />
        <animate attributeName="r" values="14;6;6;6;14;6" keyTimes="0;0.12;0.25;0.75;0.82;1" dur="2.4s" repeatCount="indefinite" />
        <animate
          attributeName="opacity"
          values="0.8;0.2;0.5;0.5;0.8;0.2"
          keyTimes="0;0.12;0.25;0.75;0.82;1"
          dur="2.4s"
          repeatCount="indefinite"
        />
      </circle>
      <text x={-8} y={-2} fontSize={22} textAnchor="start" dominantBaseline="hanging" style={{ userSelect: "none" }}>
        👆
        <animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;0.25;0.75;1" calcMode="linear" path={path} />
      </text>
    </g>
  );
}

/** 글자 폭 추정: 한글은 넓게, 영문·숫자·기호는 좁게 */
function textWidth(text: string) {
  let w = 0;
  for (const ch of text) w += /[\u3131-\uD79D]/.test(ch) ? 11.5 : 6.8;
  return w + 18;
}

type Box = { x0: number; y0: number; x1: number; y1: number };
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** 부품(이름표 포함)과 다른 안내 글자를 피해 위아래로 비켜 놓는다 */
function layoutLabels(labels: LabelSpec[], components: AnyComponent[]): PlacedLabel[] {
  const obstacles: Box[] = components.map((c) => {
    const r = rectOf(c);
    return { x0: r.x0 * GRID - 8, y0: r.y0 * GRID - 24, x1: r.x1 * GRID + 8, y1: r.y1 * GRID + 8 };
  });
  const placed: PlacedLabel[] = [];
  const OFFSETS = [0, 26, -26, 52, -52, 78, -78, 104];
  for (const l of labels) {
    const width = textWidth(l.text);
    let chosen = l.y;
    for (const dy of OFFSETS) {
      const y = l.y + dy;
      const box = { x0: l.x - width / 2 - 4, y0: y - LABEL_H / 2 - 3, x1: l.x + width / 2 + 4, y1: y + LABEL_H / 2 + 3 };
      const hit = obstacles.some((o) => overlaps(box, o));
      if (!hit) {
        chosen = y;
        break;
      }
    }
    placed.push({ ...l, y: chosen, width });
    obstacles.push({ x0: l.x - width / 2 - 4, y0: chosen - LABEL_H / 2 - 3, x1: l.x + width / 2 + 4, y1: chosen + LABEL_H / 2 + 3 });
  }
  return placed;
}

function pathD(points: Pt[]) {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ");
}

/** 가장 긴 구간의 가운데 (라벨 위치) */
function midpoint(points: Pt[]): Pt {
  if (points.length === 1) return [points[0][0] * GRID, points[0][1] * GRID];
  let best = 0;
  let bestLen = -1;
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.abs(points[i + 1][0] - points[i][0]) + Math.abs(points[i + 1][1] - points[i][1]);
    if (len > bestLen) {
      bestLen = len;
      best = i;
    }
  }
  const [a, b] = [points[best], points[best + 1]];
  return [((a[0] + b[0]) / 2) * GRID, ((a[1] + b[1]) / 2) * GRID];
}

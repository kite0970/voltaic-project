"use client";

import { wirePoints, type FCircuit, type FPart } from "../../design/freeCircuit";
import { v } from "../../design/kit";
import { Symbol } from "../learn/LiveDiagram";
import type { DKind, DPart } from "../learn/diagrams";

/** 사물 회로를 전기 기호 회로도로 보여 준다 (눈으로만 보기, 누를 것 없음) */

const CODE: Record<string, string> = { battery: "BT", switch: "SW", push: "PB", resistor: "R", led: "LED", lamp: "L", buzzer: "BZ", motor: "M", fuse: "F", diode: "D" };

function toD(p: FPart): DPart {
  const r = ((p.rot % 360) + 360) % 360;
  return { id: p.id, kind: p.type as DKind, code: CODE[p.type] ?? p.id, x: p.x, y: p.y, v: r === 90 || r === 270, flip: r === 180 || r === 270, ohms: p.ohms };
}

const value = (p: FPart) => (p.type === "battery" ? `${p.volts ?? 9}V` : p.type === "resistor" ? `${p.ohms ?? 470}Ω` : "");

export function ObjectSchematic({ circuit }: { circuit: FCircuit }) {
  const xs = circuit.parts.map((p) => p.x);
  const ys = circuit.parts.map((p) => p.y);
  const x0 = Math.min(...xs) - 80;
  const y0 = Math.min(...ys) - 70;
  const w = Math.max(...xs) - x0 + 110;
  const h = Math.max(...ys) - y0 + 70;
  const ends = new Map<string, number>();
  const paths = circuit.wires.map((wi) => {
    const pts = wirePoints(circuit, wi);
    for (const q of [pts[0], pts[pts.length - 1]]) ends.set(`${q.x},${q.y}`, (ends.get(`${q.x},${q.y}`) ?? 0) + 1);
    return { id: wi.id, d: pts.map((q, i) => `${i ? "L" : "M"}${q.x} ${q.y}`).join(" ") };
  });
  const dots = [...ends.entries()].filter(([, n]) => n >= 2).map(([k]) => k.split(",").map(Number));
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="h-full w-full" role="img" aria-label="사물 회로도">
      {paths.map((p) => (
        <path key={p.id} d={p.d} fill="none" stroke={v("ink")} strokeWidth={2.5} strokeLinejoin="round" />
      ))}
      {dots.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={4} fill={v("ink")} />
      ))}
      {circuit.parts.map((p) => {
        const d = toD(p);
        return (
          <g key={p.id}>
            {/* 기호 끝(±32)에서 단자(±44)까지 잇는 짧은 선 */}
            <path d={d.v ? `M${p.x} ${p.y - 44} V${p.y - 32} M${p.x} ${p.y + 32} V${p.y + 44}` : `M${p.x - 44} ${p.y} H${p.x - 32} M${p.x + 32} ${p.y} H${p.x + 44}`} stroke={v("ink")} strokeWidth={2} />
            <Symbol p={d} closed={false} bright={0} />
            <text x={d.v ? p.x + 24 : p.x} y={d.v ? p.y + 4 : p.y - 24} textAnchor={d.v ? "start" : "middle"} fontSize={18} fontWeight={700} fill={v("ink")}>
              {p.id}
              <tspan className="num" fontWeight={500} fill={v("ink-3")}>
                {value(p) && ` ${value(p)}`}
              </tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

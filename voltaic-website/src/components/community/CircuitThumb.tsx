"use client";

import { useMemo } from "react";
import { simulate } from "@/lib/circuit/simulate";
import type { CircuitDoc } from "@/lib/circuit/types";
import { GRID, rectOf, svgTransform } from "@/lib/editor/geometry";
import { routeWires, wireTones } from "@/lib/editor/wiring";
import { PartGraphic } from "../editor/PartGraphic";

const WIRE = { positive: "#ef4444", negative: "#0f172a", signal: "#f97316", neutral: "#f59e0b" } as const;

/** 회로 미리보기 그림 (동작 중인 모습 그대로) */
export function CircuitThumb({ doc, className }: { doc: CircuitDoc; className?: string }) {
  const { routed, tones, result, box } = useMemo(() => {
    const routed = routeWires(doc);
    const xs: number[] = [];
    const ys: number[] = [];
    for (const c of doc.components) {
      const r = rectOf(c);
      xs.push(r.x0, r.x1);
      ys.push(r.y0, r.y1);
    }
    for (const w of routed) {
      for (const [x, y] of w.points) {
        xs.push(x);
        ys.push(y);
      }
    }
    const pad = 1.5;
    const box = xs.length
      ? {
          x: (Math.min(...xs) - pad) * GRID,
          y: (Math.min(...ys) - pad) * GRID,
          w: (Math.max(...xs) - Math.min(...xs) + pad * 2) * GRID,
          h: (Math.max(...ys) - Math.min(...ys) + pad * 2) * GRID,
        }
      : { x: 0, y: 0, w: 100, h: 60 };
    return { routed, tones: wireTones(doc.components, doc.wires), result: simulate(doc), box };
  }, [doc]);

  return (
    <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className={className} aria-hidden>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {routed.map(({ wire, points, net }) => (
        <path
          key={wire.id}
          d={points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ")}
          stroke={WIRE[tones.get(net) ?? "neutral"]}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {doc.components.map((c) => (
        <g key={c.id} transform={svgTransform(c)}>
          <PartGraphic component={c} result={result.components[c.id]} mode="build" />
        </g>
      ))}
    </svg>
  );
}

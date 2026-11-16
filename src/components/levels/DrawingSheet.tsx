"use client";

import { useMemo } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import type { CircuitDoc } from "@/lib/circuit/types";
import { GRID, rectOf, svgTransform } from "@/lib/editor/geometry";
import { routeWires, wireNumbers } from "@/lib/editor/wiring";
import { useEditor } from "@/store/editor";
import { WireNo, valueLabel } from "../editor/CircuitCanvas";
import { PartGraphic } from "../editor/PartGraphic";

const INK = "#0f172a";

/** 도면 양식: 테두리, 구역 번호(1~6 / A~D), 표제란, 접속점 표시 */
export function DrawingSheet({ doc, no, title, className }: { doc: CircuitDoc; no: string; title: string; className?: string }) {
  const { routed, junctions, box } = useMemo(() => {
    const routed = routeWires(doc);
    const xs: number[] = [];
    const ys: number[] = [];
    for (const c of doc.components) {
      const r = rectOf(c);
      xs.push(r.x0, r.x1);
      ys.push(r.y0 - 1.5, r.y1);
    }
    // 선 끝·꺾임이 세 갈래 이상 모이는 점은 접속점(●)으로 표시
    const ends = new Map<string, number>();
    for (const w of routed) {
      for (const [x, y] of w.points) {
        xs.push(x);
        ys.push(y);
      }
      for (const p of [w.points[0], w.points[w.points.length - 1]]) ends.set(p.join(","), (ends.get(p.join(",")) ?? 0) + 1);
    }
    const junctions = [...ends].filter(([, n]) => n >= 2).map(([k]) => k.split(",").map(Number));
    const pad = 3;
    const x0 = (Math.min(...xs) - pad) * GRID;
    const y0 = (Math.min(...ys) - pad) * GRID;
    const w = (Math.max(...xs) - Math.min(...xs) + pad * 2) * GRID;
    const h = (Math.max(...ys) - Math.min(...ys) + pad * 2) * GRID + 70;
    return { routed, junctions, box: { x0, y0, w: Math.max(w, 520), h: Math.max(h, 300) } };
  }, [doc]);

  const { x0, y0, w, h } = box;
  const m = 14;
  const zonesX = 6;
  const zonesY = 4;
  const date = new Date().toISOString().slice(0, 10);
  const tbW = 250;
  const tbH = 54;

  return (
    <svg
      viewBox={`${x0} ${y0} ${w} ${h}`}
      className={className}
      fontFamily="Pretendard, 'Noto Sans KR', sans-serif"
      aria-label={`도면 ${no} ${title}`}
    >
      <rect x={x0} y={y0} width={w} height={h} fill="#fff" />
      {/* 테두리와 구역 표시 */}
      <rect x={x0 + 4} y={y0 + 4} width={w - 8} height={h - 8} fill="none" stroke={INK} strokeWidth={0.8} />
      <rect x={x0 + m} y={y0 + m} width={w - m * 2} height={h - m * 2} fill="none" stroke={INK} strokeWidth={1.6} />
      {Array.from({ length: zonesX }, (_, i) => {
        const zx = x0 + m + ((w - m * 2) / zonesX) * (i + 0.5);
        return (
          <g key={`zx${i}`} fontSize={8} fill={INK} textAnchor="middle">
            <text x={zx} y={y0 + 11}>
              {i + 1}
            </text>
            <text x={zx} y={y0 + h - 6}>
              {i + 1}
            </text>
            {i > 0 && (
              <line
                x1={x0 + m + ((w - m * 2) / zonesX) * i}
                y1={y0 + 4}
                x2={x0 + m + ((w - m * 2) / zonesX) * i}
                y2={y0 + m}
                stroke={INK}
                strokeWidth={0.6}
              />
            )}
          </g>
        );
      })}
      {Array.from({ length: zonesY }, (_, i) => {
        const zy = y0 + m + ((h - m * 2) / zonesY) * (i + 0.5);
        return (
          <g key={`zy${i}`} fontSize={8} fill={INK} textAnchor="middle" dominantBaseline="central">
            <text x={x0 + 9} y={zy}>
              {"ABCD"[i]}
            </text>
            <text x={x0 + w - 9} y={zy}>
              {"ABCD"[i]}
            </text>
          </g>
        );
      })}

      {/* 결선 */}
      {routed.map(({ wire, points }) => (
        <path
          key={wire.id}
          d={points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ")}
          stroke={INK}
          strokeWidth={1.6}
          fill="none"
          strokeLinejoin="miter"
        />
      ))}
      {wireNumbers(doc.components, routed).map(({ n, x, y }) => (
        <WireNo key={`n${n}`} n={n} x={x * GRID} y={y * GRID} />
      ))}
      {junctions.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x * GRID} cy={y * GRID} r={3.2} fill={INK} />
      ))}
      {doc.components.map((c) => {
        const r = rectOf(c);
        return (
          <g key={c.id}>
            <g transform={svgTransform(c)}>
              <PartGraphic component={c} mode="schematic" />
            </g>
            <text x={r.x0 * GRID} y={r.y0 * GRID - 8} fontSize={10} fontWeight={700} fill={INK}>
              {c.id}
              <tspan fontWeight={400}>{`  ${valueLabel(c)}`}</tspan>
            </text>
          </g>
        );
      })}

      {/* 표제란 */}
      <g fontSize={9} fill={INK} transform={`translate(${x0 + w - m - tbW} ${y0 + h - m - tbH})`}>
        <rect width={tbW} height={tbH} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <line x1={0} y1={22} x2={tbW} y2={22} stroke={INK} />
        <line x1={0} y1={38} x2={tbW} y2={38} stroke={INK} />
        <line x1={70} y1={22} x2={70} y2={tbH} stroke={INK} />
        <line x1={160} y1={22} x2={160} y2={tbH} stroke={INK} />
        <text x={8} y={15} fontSize={11} fontWeight={800}>
          {title}
        </text>
        <text x={8} y={33}>
          도면번호
        </text>
        <text x={78} y={33} fontWeight={700}>
          {no}
        </text>
        <text x={168} y={33}>
          척도 NTS
        </text>
        <text x={8} y={49}>
          VOLTAIC
        </text>
        <text x={78} y={49}>
          KS C IEC 60617
        </text>
        <text x={168} y={49}>
          {date}
        </text>
      </g>
    </svg>
  );
}

/** 도면 크게 보기 팝업 */
interface ViewerState {
  /** openable: false면 회로판으로 불러오지 않고 보기만 (실무 과제 도면) */
  open: { doc: CircuitDoc; no: string; title: string; notes?: string[]; openable?: boolean } | null;
  show(open: ViewerState["open"]): void;
}
export const useDrawingViewer = create<ViewerState>((set) => ({ open: null, show: (open) => set({ open }) }));

export function DrawingViewer() {
  const open = useDrawingViewer((s) => s.open);
  const show = useDrawingViewer((s) => s.show);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-8 backdrop-blur-sm" onClick={() => show(null)}>
      <div
        className="flex max-h-full w-full max-w-5xl flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-xs font-bold text-slate-400">{open.no}</p>
            <h3 className="text-lg font-extrabold text-[#0F172A]">{open.title}</h3>
          </div>
          <div className="flex gap-2">
            {open.openable !== false && (
              <button
                onClick={() => {
                  const s = useEditor.getState();
                  s.loadDoc(open.doc);
                  s.setView("schematic");
                  show(null);
                }}
                className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F172A]"
              >
                회로판에서 열기
              </button>
            )}
            <button
              onClick={() => show(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:border-slate-400"
            >
              닫기
            </button>
          </div>
        </div>
        <DrawingSheet doc={open.doc} no={open.no} title={open.title} className="max-h-[62vh] w-full rounded-lg border border-slate-200" />
        {open.notes && (
          <ul className="grid gap-1.5 text-sm text-slate-700 md:grid-cols-2">
            {open.notes.map((n) => (
              <li key={n} className="rounded-lg bg-slate-50 px-3 py-2">
                {n}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}

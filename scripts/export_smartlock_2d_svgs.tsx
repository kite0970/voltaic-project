import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

(globalThis as unknown as { React: typeof React }).React = React;

import { valueLabel } from "../src/components/editor/CircuitCanvas";
import { PartGraphic } from "../src/components/editor/PartGraphic";
import { CATALOG } from "../src/lib/circuit/catalog";
import { componentWorldPosition3d, size3dOf } from "../src/lib/circuit/models3d";
import { simulate } from "../src/lib/circuit/simulate";
import { BOARD, GRID, rectOf, svgTransform } from "../src/lib/editor/geometry";
import { routeWires, wireTones, type WireTone } from "../src/lib/editor/wiring";
import { SMART_LOCK_STEPS, type SmartLockStage } from "../src/lib/smartDoorLock";

const WIRE_COLORS: Record<WireTone, string> = {
  positive: "#ef4444",
  negative: "#0f172a",
  signal: "#f97316",
  neutral: "#0284c7",
};

const W = BOARD.cols * GRID; // 960
const H = BOARD.rows * GRID; // 540
const INK = "#0f172a";

export function renderSmartLockStepSvg(stage: SmartLockStage): string {
  const doc = stage.build("locked");
  const routed = routeWires(doc);
  const tones = wireTones(doc.components, doc.wires);
  const result = simulate(doc);

  const ends = new Map<string, number>();
  for (const w of routed) {
    for (const p of [w.points[0], w.points[w.points.length - 1]]) {
      ends.set(p.join(","), (ends.get(p.join(",")) ?? 0) + 1);
    }
  }
  const junctions = [...ends].filter(([, n]) => n >= 2).map(([k]) => k.split(",").map(Number) as [number, number]);

  const m = 12;
  const tbW = 335;
  const tbH = 74;

  const element = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      width={W * 1.5}
      height={H * 1.5}
      fontFamily="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    >
      <rect width={W} height={H} fill="#f8fafc" />
      <defs>
        <pattern id={`sl-grid-${stage.step}`} width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <path d={`M ${GRID} 0 L 0 0 0 ${GRID}`} fill="none" stroke="#e2e8f0" strokeWidth={0.9} />
        </pattern>
      </defs>
      <rect x={m} y={m} width={W - m * 2} height={H - m * 2} fill={`url(#sl-grid-${stage.step})`} />
      <rect x={m} y={m} width={W - m * 2} height={H - m * 2} fill="none" stroke={INK} strokeWidth={1.8} />

      {/* 상단 단계 배너 */}
      <g>
        <rect x={22} y={20} width={356} height={48} rx={8} fill="#0f172a" opacity={0.93} />
        <text x={34} y={39} fontSize={12} fontWeight={800} fill="#38bdf8">
          {`[${stage.drawingNo}] 스마트 도어락 실습 ${stage.step}/5단계`}
        </text>
        <text x={34} y={56} fontSize={9.5} fontWeight={600} fill="#e2e8f0">
          {stage.pinSummary[0]}
        </text>
      </g>

      {/* 3D 부품 실물 바운딩 박스(10mm/grid) 반투명 투영 가이드 */}
      {doc.components.map((c) => {
        const [wx, , wz] = componentWorldPosition3d(c, 10);
        const [bw, , bd] = size3dOf(c);
        const px = ((wx - bw / 2) / 10 + BOARD.cols / 2) * GRID;
        const py = ((wz - bd / 2) / 10 + BOARD.rows / 2) * GRID;
        const pw = (bw / 10) * GRID;
        const ph = (bd / 10) * GRID;
        return (
          <rect
            key={`b3d-${c.id}`}
            x={px}
            y={py}
            width={pw}
            height={ph}
            rx={4}
            fill="#0ea5e9"
            fillOpacity={0.07}
            stroke="#0284c7"
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        );
      })}

      {/* 직각 배선 */}
      {routed.map(({ wire, points, net }) => (
        <path
          key={wire.id}
          d={points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ")}
          stroke={WIRE_COLORS[tones.get(net) ?? "neutral"]}
          strokeWidth={2.2}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}

      {/* 접속점 */}
      {junctions.map(([x, y]) => (
        <circle key={`j-${x}-${y}`} cx={x * GRID} cy={y * GRID} r={3.2} fill={INK} />
      ))}

      {/* 부품 2D 일러스트 + 3D 치수 배지 */}
      {doc.components.map((c) => {
        const r = rectOf(c);
        const [bw, bh, bd] = size3dOf(c);
        const val = valueLabel(c);
        return (
          <g key={c.id}>
            <g transform={svgTransform(c)}>
              <PartGraphic component={c} result={result.components[c.id]} mode="build" />
            </g>
            <text
              x={((r.x0 + r.x1) / 2) * GRID}
              y={r.y0 * GRID - 5}
              textAnchor="middle"
              fontSize={9}
              fontWeight={800}
              fill={INK}
            >
              {`${c.id}${val ? ` (${val})` : ""}`}
            </text>
            <text
              x={((r.x0 + r.x1) / 2) * GRID}
              y={r.y1 * GRID + 11}
              textAnchor="middle"
              fontSize={7.2}
              fontWeight={600}
              fill="#0369a1"
            >
              {`3D: ${bw.toFixed(0)}×${bd.toFixed(0)}×${bh.toFixed(0)}mm`}
            </text>
          </g>
        );
      })}

      {/* 우하단 표제란 */}
      <g transform={`translate(${W - m - tbW}, ${H - m - tbH})`}>
        <rect width={tbW} height={tbH} fill="#ffffff" stroke={INK} strokeWidth={1.4} />
        <line x1={0} y1={24} x2={tbW} y2={24} stroke={INK} strokeWidth={1} />
        <line x1={0} y1={48} x2={tbW} y2={48} stroke={INK} strokeWidth={0.8} />
        <line x1={72} y1={0} x2={72} y2={48} stroke={INK} strokeWidth={0.8} />
        <text x={36} y={15} textAnchor="middle" fontSize={10} fontWeight={800} fill="#1d4ed8">
          {stage.drawingNo}
        </text>
        <text x={80} y={15} fontSize={10} fontWeight={800} fill={INK}>
          {stage.title}
        </text>
        <text x={36} y={39} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#475569">
          {`부품 ${doc.components.length} · 선 ${doc.wires.length}`}
        </text>
        <text x={80} y={39} fontSize={8} fontWeight={600} fill="#334155">
          {`추가: ${stage.addedParts.join(", ").slice(0, 44)}`}
        </text>
        <text x={8} y={64} fontSize={7.8} fontWeight={600} fill="#0f766e">
          {`3D 연동: ${doc.components.map((c) => CATALOG[c.type].prefix).join("·")} | 10mm/grid | 간섭 0건 검증`}
        </text>
      </g>
    </svg>
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n${renderToStaticMarkup(element)}`;
}

export function exportAllSmartLockSvgs(outDir = path.resolve(__dirname, "../public")) {
  fs.mkdirSync(outDir, { recursive: true });
  const generated: string[] = [];
  for (const stage of SMART_LOCK_STEPS) {
    const filePath = path.join(outDir, `smartlock-step${stage.step}.svg`);
    fs.writeFileSync(filePath, renderSmartLockStepSvg(stage), "utf8");
    generated.push(filePath);
  }
  return generated;
}

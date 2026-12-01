import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

(globalThis as unknown as { React: typeof React }).React = React;
import { valueLabel, WireNo } from "../src/components/editor/CircuitCanvas";
import { PartGraphic } from "../src/components/editor/PartGraphic";
import { CATALOG } from "../src/lib/circuit/catalog";
import { componentWorldPosition3d, size3dOf } from "../src/lib/circuit/models3d";
import { simulate } from "../src/lib/circuit/simulate";
import { DRAWINGS } from "../src/lib/drawings";
import { BOARD, GRID, rectOf, svgTransform, terminalPoint } from "../src/lib/editor/geometry";
import { routeWires, wireNumbers, wireTones, type WireTone } from "../src/lib/editor/wiring";

const WIRE_COLORS: Record<WireTone, string> = {
  positive: "#ef4444",
  negative: "#0f172a",
  signal: "#f97316",
  neutral: "#f59e0b",
};

const drawing = DRAWINGS.find((d) => d.no === "E-303")!;
const doc = drawing.doc();
const routed = routeWires(doc);
const tones = wireTones(doc.components, doc.wires);
const result = simulate(doc);
const numbers = wireNumbers(doc.components, routed);

// 접속점 계산
const ends = new Map<string, number>();
for (const w of routed) {
  for (const p of [w.points[0], w.points[w.points.length - 1]]) {
    ends.set(p.join(","), (ends.get(p.join(",")) ?? 0) + 1);
  }
}
const junctions = [...ends].filter(([, n]) => n >= 2).map(([k]) => k.split(",").map(Number) as [number, number]);

const W = BOARD.cols * GRID; // 960
const H = BOARD.rows * GRID; // 540
const INK = "#0f172a";

function renderSchematicSvg() {
  const m = 14;
  const zx = 8;
  const zy = 5;
  const tbW = 310;
  const tbH = 66;

  const element = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      width={W * 1.5}
      height={H * 1.5}
      fontFamily="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    >
      <rect width={W} height={H} fill="#ffffff" />
      <defs>
        <pattern id="grid-paper" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <path d={`M ${GRID} 0 L 0 0 0 ${GRID}`} fill="none" stroke="#f1f5f9" strokeWidth={1} />
        </pattern>
      </defs>
      <rect x={m} y={m} width={W - m * 2} height={H - m * 2} fill="url(#grid-paper)" />

      {/* 기능 구역 안내 점선 박스 (제어부 / 출력단자대 / 외부기기) */}
      <rect
        x={2 * GRID}
        y={1.5 * GRID}
        width={38.5 * GRID}
        height={23.2 * GRID}
        rx={8}
        fill="none"
        stroke="#64748b"
        strokeWidth={1.2}
        strokeDasharray="6 4"
      />
      <text x={2.6 * GRID} y={2.4 * GRID} fontSize={9.5} fontWeight={800} fill="#334155">
        컨트롤러 내부 회로 (CONTROLLER UNIT — 3D 조립 보드 영역)
      </text>

      <rect
        x={42.2 * GRID}
        y={8.5 * GRID}
        width={5.4 * GRID}
        height={7 * GRID}
        rx={6}
        fill="#f8fafc"
        stroke="#0284c7"
        strokeWidth={1.2}
        strokeDasharray="4 3"
      />
      <text x={44.9 * GRID} y={9.3 * GRID} textAnchor="middle" fontSize={8.5} fontWeight={800} fill="#0369a1">
        외부 연결 기기
      </text>

      {/* 도면 외곽 테두리 및 구역 번호 */}
      <rect x={4} y={4} width={W - 8} height={H - 8} fill="none" stroke={INK} strokeWidth={0.8} />
      <rect x={m} y={m} width={W - m * 2} height={H - m * 2} fill="none" stroke={INK} strokeWidth={1.8} />
      {Array.from({ length: zx }, (_, i) => (
        <g key={`x${i}`} fontSize={8} fill={INK} textAnchor="middle">
          <text x={m + ((W - m * 2) / zx) * (i + 0.5)} y={11}>
            {i + 1}
          </text>
          <text x={m + ((W - m * 2) / zx) * (i + 0.5)} y={H - 5}>
            {i + 1}
          </text>
          {i > 0 && (
            <line
              x1={m + ((W - m * 2) / zx) * i}
              y1={4}
              x2={m + ((W - m * 2) / zx) * i}
              y2={m}
              stroke={INK}
              strokeWidth={0.6}
            />
          )}
        </g>
      ))}
      {Array.from({ length: zy }, (_, i) => (
        <g key={`y${i}`} fontSize={8} fill={INK} textAnchor="middle" dominantBaseline="central">
          <text x={9} y={m + ((H - m * 2) / zy) * (i + 0.5)}>
            {"ABCDE"[i]}
          </text>
          <text x={W - 9} y={m + ((H - m * 2) / zy) * (i + 0.5)}>
            {"ABCDE"[i]}
          </text>
        </g>
      ))}

      {/* 직각 결선 */}
      {routed.map(({ wire, points }) => (
        <path
          key={wire.id}
          d={points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ")}
          stroke={INK}
          strokeWidth={1.8}
          fill="none"
          strokeLinejoin="miter"
        />
      ))}

      {/* 접속점 ● */}
      {junctions.map(([x, y]) => (
        <circle key={`j${x},${y}`} cx={x * GRID} cy={y * GRID} r={3.5} fill={INK} />
      ))}

      {/* 전선 번호 */}
      {numbers.map(({ n, x, y }) => (
        <WireNo key={`n${n}`} n={n} x={x * GRID} y={y * GRID} />
      ))}

      {/* 부품 IEC 기호 및 라벨 */}
      {doc.components.map((c) => {
        const r = rectOf(c);
        const label = valueLabel(c);
        const compRes = result.components[c.id];
        return (
          <g key={c.id}>
            <g transform={svgTransform(c)}>
              <PartGraphic component={c} result={compRes} mode="schematic" />
            </g>
            <text x={r.x0 * GRID} y={r.y0 * GRID - 8} fontSize={10.5} fontWeight={800} fill={INK}>
              {c.id}
              {label && <tspan fontWeight={500} fill="#334155">{`  ${label}`}</tspan>}
            </text>
          </g>
        );
      })}

      {/* 표제란 (Title Block) */}
      <g fontSize={9.5} fill={INK} transform={`translate(${W - m - tbW} ${H - m - tbH})`}>
        <rect width={tbW} height={tbH} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
        <line x1={0} y1={24} x2={tbW} y2={24} stroke={INK} />
        <line x1={0} y1={44} x2={tbW} y2={44} stroke={INK} />
        <line x1={74} y1={24} x2={74} y2={tbH} stroke={INK} />
        <line x1={195} y1={24} x2={195} y2={tbH} stroke={INK} />
        <text x={10} y={16} fontSize={11} fontWeight={800}>
          외부 기기 연결용 다목적 DC 컨트롤러 회로도
        </text>
        <text x={10} y={37}>
          도면번호
        </text>
        <text x={82} y={37} fontWeight={800}>
          E-303 (REV.A)
        </text>
        <text x={203} y={37}>
          검수: 정상(5.04V/252mA)
        </text>
        <text x={10} y={58}>
          규격표준
        </text>
        <text x={82} y={58}>
          KS C IEC 60617
        </text>
        <text x={203} y={58}>
          2026-11-18 · VOLTAIC
        </text>
      </g>
    </svg>
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n${renderToStaticMarkup(element)}`;
}

function renderLayoutSvg() {
  const element = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      width={W * 1.5}
      height={H * 1.5}
      fontFamily="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    >
      <defs>
        <pattern id="dots-bg" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <circle cx={0} cy={0} r={1.3} fill="#cbd5e1" />
        </pattern>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="#f8fafc" />
      <rect width={W} height={H} fill="url(#dots-bg)" />

      {/* 3D 조립 구역 가이드 */}
      <rect
        x={1.5 * GRID}
        y={1.2 * GRID}
        width={39.2 * GRID}
        height={24.2 * GRID}
        rx={12}
        fill="#ffffff"
        fillOpacity={0.55}
        stroke="#94a3b8"
        strokeWidth={1.5}
        strokeDasharray="8 5"
      />
      <text x={2.2 * GRID} y={2.2 * GRID} fontSize={11} fontWeight={800} fill="#1e293b">
        🧊 컨트롤러 3D 케이스 내부 조립 영역 (1격자 = 10mm · 분홍 점선 = 실제 3D .glb 부품 외곽 치수)
      </text>

      {/* 각 부품의 실제 3D 바운딩 박스(mm)를 2D 평면(2px = 1mm)에 투영한 간섭 검수 외곽선 */}
      {doc.components.map((c) => {
        const [wx, , wz] = componentWorldPosition3d(c);
        const [w3d, h3d, d3d] = size3dOf(c);
        // 3D world center (mm) -> 2D pixel center: (wx/10 + BOARD.cols/2)*GRID
        const cxPx = (wx / 10 + BOARD.cols / 2) * GRID;
        const czPx = (wz / 10 + BOARD.rows / 2) * GRID;
        const boxW = (w3d / 10) * GRID;
        const boxD = (d3d / 10) * GRID;
        return (
          <g key={`bbox3d-${c.id}`}>
            <rect
              x={cxPx - boxW / 2}
              y={czPx - boxD / 2}
              width={boxW}
              height={boxD}
              rx={4}
              fill="#fdf2f8"
              fillOpacity={0.55}
              stroke="#ec4899"
              strokeWidth={1.2}
              strokeDasharray="3 2"
            />
            <text
              x={cxPx}
              y={czPx + boxD / 2 + 10}
              textAnchor="middle"
              fontSize={8}
              fontWeight={700}
              fill="#be185d"
            >
              {`3D: ${w3d.toFixed(1)}×${d3d.toFixed(1)}×H${h3d.toFixed(1)}mm`}
            </text>
          </g>
        );
      })}

      {/* 배선 */}
      {routed.map(({ wire, points, net }) => {
        const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ");
        const color = WIRE_COLORS[tones.get(net) ?? "neutral"];
        return (
          <g key={wire.id}>
            <path d={d} stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path
              d={d}
              stroke="#ffffff"
              strokeOpacity={0.85}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
              strokeDasharray="2 12"
            />
          </g>
        );
      })}

      {/* 부품 일러스트 */}
      {doc.components.map((c) => {
        const r = rectOf(c);
        const label = valueLabel(c);
        const compRes = result.components[c.id];
        return (
          <g key={c.id}>
            <g transform={svgTransform(c)}>
              <PartGraphic component={c} result={compRes} mode="build" />
            </g>
            <text x={r.x0 * GRID} y={r.y0 * GRID - 8} fontSize={10.5} fontWeight={800} fill="#0f172a">
              {c.id} ({CATALOG[c.type].label})
              {label && <tspan fontWeight={600} fill="#0369a1">{` · ${label}`}</tspan>}
            </text>
          </g>
        );
      })}

      {/* 단자 핀 표시 */}
      {doc.components.flatMap((c) =>
        CATALOG[c.type].terminals.map((t) => {
          const [x, y] = terminalPoint(c, t);
          return (
            <g key={`${c.id}:${t}`}>
              <circle cx={x * GRID} cy={y * GRID} r={4.2} fill="#1e3a8a" stroke="#ffffff" strokeWidth={1.5} />
            </g>
          );
        }),
      )}
    </svg>
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n${renderToStaticMarkup(element)}`;
}

export function generateController2dSvgs() {
  const publicDir = path.resolve(__dirname, "../public");
  const schematicPath = path.join(publicDir, "controller-schematic-2d.svg");
  const layoutPath = path.join(publicDir, "controller-layout-2d.svg");

  const schematicSvg = renderSchematicSvg();
  const layoutSvg = renderLayoutSvg();

  fs.writeFileSync(schematicPath, schematicSvg, "utf8");
  fs.writeFileSync(layoutPath, layoutSvg, "utf8");
  return { schematicPath, layoutPath, schematicSvg, layoutSvg };
}


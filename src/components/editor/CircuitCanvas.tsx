"use client";

import { useEffect, useRef, useState } from "react";
import { CATALOG } from "@/lib/circuit/catalog";
import { computeNets } from "@/lib/circuit/nets";
import type { Diagnostic, SimulationResult } from "@/lib/circuit/simulate";
import type { AnyComponent, ComponentType } from "@/lib/circuit/types";
import { BOARD, GRID, canPlace, rectOf, svgTransform, terminalPoint } from "@/lib/editor/geometry";
import { type RoutedWire, type WireTone, wireNumbers } from "@/lib/editor/wiring";
import { fmtOhm } from "@/lib/format";
import { SHORT_TIPS } from "@/lib/lessons";
import { useEditor } from "@/store/editor";
import { FixAction } from "./DiagnosticsBar";
import { GuideLayer, type GuideLayerProps } from "./GuideLayer";
import { LED_COLORS, PartGraphic } from "./PartGraphic";

export const PART_DRAG_TYPE = "application/x-voltaic-part";

const WIRE_COLORS: Record<WireTone, string> = {
  positive: "#ef4444",
  negative: "#0f172a",
  signal: "#f97316",
  neutral: "#f59e0b",
};

/** 극성이 있어 단자 이름을 보여줄 부품 */
const LABELED_TERMINALS = new Set<ComponentType>([
  "potentiometer",
  "servo",
  "selectorSwitch",
  "limitSwitch",
  "thermalRelay",
  "terminalBlock",
  "arduinoUno",
  "mfrc522",
  "keypad4x4",
  "lcd1602",
]);

interface Props {
  routed: RoutedWire[];
  tones: Map<string, WireTone>;
  result: SimulationResult;
  /** 가이드가 클릭하라고 안내하는 단자 ("BT1:+"), 순서대로 ①② 표시 */
  coachTerminals: string[];
  /** 회색 점선 가이드 (끄면 undefined) */
  guideLayer?: Omit<GuideLayerProps, "routed">;
  /** 왕초보·초보: 배터리의 미는 힘(⚡)과 부품이 먹는 전기(W)를 그림으로 보여준다 */
  playful?: boolean;
  /** 수업에서 눌러 보라고 반짝일 부품 */
  focus?: string[];
  /** 테스터기 모드 */
  probe?: { red?: string; black?: string } | null;
  onProbe?(key: string): void;
}

/** 전기를 먹는 부품의 표시 */
const EATS: Partial<Record<ComponentType, string>> = {
  lamp: "💡",
  led: "💡",
  dcMotor: "🌀",
  resistor: "🔥",
  buzzer: "🔔",
  potentiometer: "🔥",
  cds: "🔥",
  servo: "🦾",
};

export function valueLabel(c: AnyComponent): string {
  switch (c.type) {
    case "battery":
      return `${c.properties.voltage}V`;
    case "resistor":
      return fmtOhm(c.properties.resistance);
    case "potentiometer":
      return fmtOhm(c.properties.total);
    case "led":
      return LED_COLORS[c.properties.color].label;
    case "fuse":
      return `${c.properties.rating}A`;
    case "servo":
      return `${c.properties.angle}°`;
    case "cds":
      return `밝기 ${c.properties.light}%`;
    case "timer":
      return `${c.properties.delay}s`;
    case "breaker":
      return `${c.properties.rating}A`;
    case "thermalRelay":
      return `${c.properties.setting}A`;
    case "capacitor":
      return `${c.properties.capacitance}µF`;
    case "pushButton":
      return c.properties.nc ? "b접점" : "";
    case "terminalBlock":
      return c.properties.loadOhms && c.properties.loadOhms > 0 ? `출력포트 (${c.properties.loadOhms}Ω)` : "외부기기 출력포트";
    case "arduinoUno":
      return !c.properties.powerOn
        ? "전원 OFF"
        : c.properties.lockState === "unlocked"
          ? "🔓 문 열림"
          : c.properties.lockState === "denied"
            ? "🚨 인증 거부"
            : "🔒 잠금 대기";
    case "mfrc522":
      return c.properties.cardPresent ? (c.properties.validCard ? "🪪 카드 승인" : "⛔ 미등록 카드") : "3.3V SPI";
    case "keypad4x4":
      return c.properties.entered ? `입력: ${"*".repeat(c.properties.entered.length)}` : "4×4 비밀번호";
    case "lcd1602":
      return c.properties.line1 || "I2C 0x27";
    default:
      return "";
  }
}

export function CircuitCanvas({ routed, tones, result, coachTerminals, guideLayer, playful, focus, probe, onProbe }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  const [hoverTerminal, setHoverTerminal] = useState<string | null>(null);

  const { doc, view, selection, pending } = useEditor();
  const { select, clickTerminal, cancelPending, moveComponent, checkpoint, setProps, addComponent } = useEditor.getState();
  const schematic = view === "schematic";

  // 푸시 버튼은 손을 떼면 다시 열린다
  const pressedButton = useRef<string | null>(null);
  useEffect(() => {
    const release = () => {
      if (pressedButton.current) {
        useEditor.getState().setProps(pressedButton.current, { pressed: false }, false);
        pressedButton.current = null;
      }
    };
    window.addEventListener("pointerup", release);
    return () => window.removeEventListener("pointerup", release);
  }, []);

  const toBoard = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };

  const onPartPointerDown = (e: React.PointerEvent, c: AnyComponent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    select({ kind: "component", id: c.id });
    const p = toBoard(e);
    drag.current = { id: c.id, dx: p.x / GRID - c.x, dy: p.y / GRID - c.y, moved: false };
    svgRef.current!.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = toBoard(e);
    if (pending) setMouse(p);
    const d = drag.current;
    if (!d) return;
    const nx = Math.round(p.x / GRID - d.dx);
    const ny = Math.round(p.y / GRID - d.dy);
    const { doc } = useEditor.getState();
    const c = doc.components.find((c) => c.id === d.id);
    if (!c || (c.x === nx && c.y === ny) || !canPlace(doc.components, { ...c, x: nx, y: ny }, c.id)) return;
    if (!d.moved) {
      checkpoint();
      d.moved = true;
    }
    moveComponent(d.id, nx, ny);
  };

  const onBackgroundPointerDown = () => {
    select(null);
    cancelPending();
  };

  const onDrop = (e: React.DragEvent) => {
    const type = e.dataTransfer.getData(PART_DRAG_TYPE) as ComponentType;
    if (!type || !(type in CATALOG)) return;
    e.preventDefault();
    const p = toBoard(e);
    addComponent(type, [p.x / GRID, p.y / GRID]);
  };

  // 미연결은 만드는 중에 늘 생기므로 부품 옆 경고에서 빼고 가이드가 안내한다
  const flagged = new Map<string, Diagnostic>();
  for (const d of result.diagnostics) {
    if (d.level === "info" || d.code === "unconnected") continue;
    for (const id of d.componentIds) if (!flagged.has(id)) flagged.set(id, d);
  }
  const wiredTerminals = computeNets(doc.wires);
  const calloutDiagnostic = result.diagnostics.find((d) => d.level !== "info" && d.code !== "unconnected" && d.componentIds.length > 0);

  const pendingPoint = pending ? componentById(doc.components, pending.component) : undefined;
  const pendingXY = pendingPoint ? terminalPoint(pendingPoint, pending!.terminal) : null;

  const W = BOARD.cols * GRID;
  const H = BOARD.rows * GRID;

  return (
    <svg
      id="voltaic-canvas"
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full touch-none select-none"
      onPointerMove={onPointerMove}
      onPointerUp={() => (drag.current = null)}
      onPointerDown={onBackgroundPointerDown}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      xmlns="http://www.w3.org/2000/svg"
      fontFamily="Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    >
      <defs>
        <pattern id="dots" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <circle cx={0} cy={0} r={1.3} fill="#cbd5e1" />
        </pattern>
        <pattern id="paper" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <path d={`M ${GRID} 0 L 0 0 0 ${GRID}`} fill="none" stroke="#eef2f7" strokeWidth={1} />
        </pattern>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <rect width={W} height={H} fill={schematic ? "#ffffff" : "#f8fafc"} />
      <rect width={W} height={H} fill={schematic ? "url(#paper)" : "url(#dots)"} />
      {schematic && <DrawingFrame w={W} h={H} />}

      {!schematic && guideLayer && <GuideLayer {...guideLayer} routed={routed} />}

      {/* 배선 */}
      {routed.map(({ wire, points, net, fallback }) => {
        const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`).join(" ");
        const selected = selection?.kind === "wire" && selection.id === wire.id;
        const color = schematic ? "#0f172a" : WIRE_COLORS[tones.get(net) ?? "neutral"];
        const flow = schematic ? null : wireFlow(wire, result);
        return (
          <g key={wire.id}>
            {selected && <path d={d} stroke="#93c5fd" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            <path
              d={d}
              stroke={color}
              strokeWidth={schematic ? 2 : 4}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={fallback ? "6 6" : undefined}
            />
            {flow && (
              <path
                d={flow.reverse ? reversePath(points) : d}
                stroke="#ffffff"
                strokeOpacity={0.9}
                strokeWidth={2}
                fill="none"
                strokeLinecap="round"
                strokeDasharray="2 14"
                style={{ animation: `flow ${flow.duration}s linear infinite` }}
              />
            )}
            <path
              d={d}
              stroke="transparent"
              strokeWidth={14}
              fill="none"
              style={{ cursor: "pointer" }}
              onPointerDown={(e) => {
                e.stopPropagation();
                select({ kind: "wire", id: wire.id });
              }}
            />
          </g>
        );
      })}

      {/* 접속점: 실무 도면처럼 전선이 갈라지는 곳에 ● */}
      {schematic &&
        junctions(routed).map(([x, y]) => (
          <circle key={`j${x},${y}`} cx={x * GRID} cy={y * GRID} r={3.5} fill="#0f172a" style={{ pointerEvents: "none" }} />
        ))}

      {/* 전선 번호 (실무형 회로도) */}
      {schematic && wireNumbers(doc.components, routed).map(({ n, x, y }) => <WireNo key={`n${n}`} n={n} x={x * GRID} y={y * GRID} />)}

      {/* 부품 */}
      {doc.components.map((c) => {
        const r = rectOf(c);
        const selected = selection?.kind === "component" && selection.id === c.id;
        const diag = flagged.get(c.id);
        const flag = diag?.level as "error" | "warning" | undefined;
        const label = valueLabel(c);
        return (
          <g key={c.id}>
            {flag && (
              <rect
                x={r.x0 * GRID - 6}
                y={r.y0 * GRID - 6}
                width={(r.x1 - r.x0) * GRID + 12}
                height={(r.y1 - r.y0) * GRID + 12}
                rx={10}
                fill={flag === "error" ? "#fee2e2" : "#fef3c7"}
                stroke={flag === "error" ? "#ef4444" : "#f59e0b"}
                strokeWidth={2}
                strokeDasharray="5 4"
                className="pulse-ring"
              />
            )}
            {selected && (
              <rect
                x={r.x0 * GRID - 6}
                y={r.y0 * GRID - 6}
                width={(r.x1 - r.x0) * GRID + 12}
                height={(r.y1 - r.y0) * GRID + 12}
                rx={10}
                fill="none"
                stroke="#1e3a8a"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
            <g transform={svgTransform(c)} style={{ cursor: "grab" }} onPointerDown={(e) => onPartPointerDown(e, c)}>
              <PartGraphic
                component={c}
                result={result.components[c.id]}
                mode={schematic ? "schematic" : "build"}
                interactive
                onToggle={() => {
                  if (c.type === "slideSwitch" || c.type === "toggleSwitch") setProps(c.id, { on: !c.properties.on });
                  else if (c.type === "selectorSwitch") setProps(c.id, { position: c.properties.position === 1 ? 2 : 1 });
                  else if (c.type === "emergencyStop") setProps(c.id, { pressed: !c.properties.pressed });
                  else if (c.type === "limitSwitch") setProps(c.id, { actuated: !c.properties.actuated });
                  else if (c.type === "breaker") setProps(c.id, c.properties.on ? { on: false } : { on: true, tripped: false });
                }}
                onPress={(p) => {
                  pressedButton.current = c.id;
                  setProps(c.id, { pressed: p }, false);
                }}
              />
            </g>
            {playful && !schematic ? (
              // 왕초보·초보: 부품 번호 대신 이름을 크게, 그 아래 한 줄 설명
              <g style={{ pointerEvents: "none" }}>
                <text x={((r.x0 + r.x1) / 2) * GRID} y={r.y0 * GRID - 22} textAnchor="middle" fontSize={15} fontWeight={900} fill="#0f172a">
                  {CATALOG[c.type].label}
                  {label && <tspan fontSize={12} fontWeight={700} fill="#b45309">{`  ${label}`}</tspan>}
                </text>
                {SHORT_TIPS[c.type] && (
                  <text x={((r.x0 + r.x1) / 2) * GRID} y={r.y0 * GRID - 8} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="#64748b">
                    {SHORT_TIPS[c.type]}
                  </text>
                )}
              </g>
            ) : (
              <text
                x={r.x0 * GRID}
                y={r.y0 * GRID - 10}
                fontSize={11}
                fontWeight={700}
                fill={schematic ? "#0f172a" : "#475569"}
                style={{ pointerEvents: "none" }}
              >
                {c.id}
                {label && <tspan fontWeight={500} fill={schematic ? "#334155" : "#64748b"}>{`  ${label}`}</tspan>}
              </text>
            )}
            {focus?.includes(c.id) && (
              // 수업에서 "이 부품을 누르세요"
              <rect
                x={r.x0 * GRID - 9}
                y={r.y0 * GRID - 9}
                width={(r.x1 - r.x0) * GRID + 18}
                height={(r.y1 - r.y0) * GRID + 18}
                rx={12}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={4}
                className="pulse-ring"
                style={{ pointerEvents: "none" }}
              />
            )}
          </g>
        );
      })}

      {/* 미는 힘과 먹는 양 (왕초보·초보) */}
      {playful && !schematic && <PlayLayer components={doc.components} result={result} />}

      {/* 단자 */}
      {doc.components.flatMap((c) =>
        CATALOG[c.type].terminals.map((t) => {
          const [x, y] = terminalPoint(c, t);
          const key = `${c.id}:${t}`;
          const active = pending?.component === c.id && pending.terminal === t;
          const hover = hoverTerminal === key;
          const wired = wiredTerminals.has(key);
          return (
            <g key={key}>
              <circle
                cx={x * GRID}
                cy={y * GRID}
                r={active || hover ? 7 : wired ? 4 : 5.5}
                fill={active ? "#1e3a8a" : hover ? "#bfdbfe" : wired ? "#1e3a8a" : "#ffffff"}
                stroke="#1e3a8a"
                strokeWidth={2}
                style={{ cursor: "crosshair" }}
                onPointerEnter={() => setHoverTerminal(key)}
                onPointerLeave={() => setHoverTerminal(null)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (probe && onProbe) {
                    onProbe(key);
                    return;
                  }
                  setMouse(toBoard(e));
                  clickTerminal({ component: c.id, terminal: t });
                }}
              />
              {(LABELED_TERMINALS.has(c.type) || hover) && (
                <text
                  x={x * GRID}
                  y={y * GRID - 11}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={700}
                  fill="#1e3a8a"
                  style={{ pointerEvents: "none" }}
                >
                  {t === "-" ? "−" : t}
                </text>
              )}
            </g>
          );
        }),
      )}

      {/* 가이드가 가리키는 단자 */}
      {!schematic &&
        coachTerminals.map((key, i) => {
          const [id, t] = key.split(":");
          const c = componentById(doc.components, id);
          if (!c) return null;
          const [x, y] = terminalPoint(c, t);
          return (
            <g key={key} style={{ pointerEvents: "none" }}>
              <circle cx={x * GRID} cy={y * GRID} r={13} fill="none" stroke="#f59e0b" strokeWidth={3} className="coach-pulse" />
              <circle cx={x * GRID - 14} cy={y * GRID - 16} r={9} fill="#f59e0b" />
              <text
                x={x * GRID - 14}
                y={y * GRID - 16}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                fontWeight={900}
                fill="#0f172a"
              >
                {i + 1}
              </text>
            </g>
          );
        })}

      {/* 문제가 있는 부품 바로 옆 말풍선 */}
      {!schematic &&
        doc.components.map((c) => {
          const d = flagged.get(c.id);
          // 말풍선은 가장 중요한 문제 하나만 (진단은 이미 원인 우선으로 정렬돼 있다)
          if (!d || d !== calloutDiagnostic) return null;
          const r = rectOf(c);
          return (
            <foreignObject
              key={`callout-${c.id}`}
              x={r.x0 * GRID - 10}
              y={r.y1 * GRID + 10}
              width={250}
              height={96}
              style={{ overflow: "visible" }}
            >
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`callout-in inline-flex max-w-[250px] flex-col gap-1.5 rounded-xl border-2 px-3 py-2 text-[11px] font-bold leading-snug shadow-lg ${
                  d.level === "error" ? "border-red-300 bg-red-50 text-red-800" : "border-amber-300 bg-amber-50 text-amber-900"
                }`}
              >
                <span>{d.message.replace(/^(⚠️ 주의|❌ 오류): /, d.level === "error" ? "❌ " : "⚠️ ")}</span>
                <FixAction diagnostic={d} />
              </div>
            </foreignObject>
          );
        })}

      {/* 테스터기 리드 */}
      {probe &&
        (["red", "black"] as const).map((lead) => {
          const key = probe[lead];
          const [id, t] = key?.split(":") ?? [];
          const c = id ? componentById(doc.components, id) : undefined;
          if (!c) return null;
          const [x, y] = terminalPoint(c, t);
          return (
            <g key={lead} style={{ pointerEvents: "none" }}>
              <circle cx={x * GRID} cy={y * GRID} r={9} fill="none" stroke={lead === "red" ? "#dc2626" : "#0f172a"} strokeWidth={3} />
              <path
                d={`M${x * GRID} ${y * GRID} l12 -22`}
                stroke={lead === "red" ? "#dc2626" : "#0f172a"}
                strokeWidth={5}
                strokeLinecap="round"
              />
            </g>
          );
        })}

      {/* 배선 미리보기 */}
      {pendingXY && mouse && (
        <line
          x1={pendingXY[0] * GRID}
          y1={pendingXY[1] * GRID}
          x2={mouse.x}
          y2={mouse.y}
          stroke="#1e3a8a"
          strokeWidth={2}
          strokeDasharray="6 5"
          style={{ pointerEvents: "none" }}
        />
      )}
    </svg>
  );
}

function PlayLayer({ components, result }: { components: AnyComponent[]; result: SimulationResult }) {
  return (
    <g style={{ pointerEvents: "none" }} fontSize={12} fontWeight={800}>
      {components.map((c) => {
        const r = rectOf(c);
        const cx = ((r.x0 + r.x1) / 2) * GRID;
        const y = r.y1 * GRID + 16;
        if (c.type === "battery") {
          // 건전지 하나(1.5V)가 ⚡ 하나
          const bolts = Math.max(1, Math.round(c.properties.voltage / 1.5));
          return (
            <g key={c.id}>
              <rect x={cx - 8 - bolts * 7.5} y={y - 11} width={bolts * 15 + 16} height={22} rx={11} fill="#fef3c7" stroke="#f59e0b" />
              <text x={cx} y={y} textAnchor="middle" dominantBaseline="central" fill="#92400e">
                {"⚡".repeat(Math.min(bolts, 8))}
              </text>
            </g>
          );
        }
        const emoji = EATS[c.type];
        const w = Math.abs(result.components[c.id]?.power ?? 0);
        if (!emoji || w < 0.005) return null;
        const label = `${emoji} ${Number(w.toPrecision(2))}W 먹는 중`;
        const width = label.length * 7.5 + 12;
        return (
          <g key={c.id}>
            <rect
              x={cx - width / 2}
              y={y - 11}
              width={width}
              height={22}
              rx={11}
              fill={c.type === "resistor" ? "#ffedd5" : "#ecfdf5"}
              stroke={c.type === "resistor" ? "#fb923c" : "#34d399"}
            />
            <text x={cx} y={y} textAnchor="middle" dominantBaseline="central" fill="#0f172a">
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function WireNo({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <g style={{ pointerEvents: "none" }}>
      <rect x={x - 8} y={y - 15} width={16} height={11} rx={2} fill="#fff" />
      <text x={x} y={y - 9.5} textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight={700} fill="#1e3a8a">
        {n}
      </text>
    </g>
  );
}

/** 전선 끝이 두 개 이상 모이는 점 */
function junctions(routed: RoutedWire[]): [number, number][] {
  const ends = new Map<string, number>();
  for (const w of routed) {
    for (const p of [w.points[0], w.points[w.points.length - 1]]) ends.set(p.join(","), (ends.get(p.join(",")) ?? 0) + 1);
  }
  return [...ends].filter(([, n]) => n >= 2).map(([k]) => k.split(",").map(Number) as [number, number]);
}

function componentById(components: AnyComponent[], id: string) {
  return components.find((c) => c.id === id);
}

/**
 * 배선 위 전류 흐름 애니메이션. 배선 전류는 넷 단위로 합쳐져 있어 정확히 알 수 없으므로,
 * 양 끝 단자에서 부품으로 들어가는 전류의 방향으로 근사한다.
 */
function wireFlow(wire: RoutedWire["wire"], result: SimulationResult) {
  const into = (ref: typeof wire.from) => result.components[ref.component]?.inflow[ref.terminal] ?? 0;
  const atFrom = into(wire.from);
  const atTo = into(wire.to);
  const magnitude = Math.max(Math.abs(atFrom), Math.abs(atTo));
  if (magnitude < 1e-4) return null;
  // to 쪽 부품으로 전류가 들어가면 from → to 방향
  const forward = atTo > 0 || atFrom < 0;
  const duration = Math.max(0.25, Math.min(2.5, 0.02 / magnitude));
  return { reverse: !forward, duration: Number(duration.toFixed(2)) };
}

function reversePath(points: [number, number][]) {
  return [...points]
    .reverse()
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * GRID} ${y * GRID}`)
    .join(" ");
}

/** 실무형 회로도의 도면 양식: 테두리, 구역 번호, 표제란 */
function DrawingFrame({ w, h }: { w: number; h: number }) {
  const date = new Date().toISOString().slice(0, 10);
  const m = 12;
  const zx = 8;
  const zy = 5;
  const tbW = 280;
  const tbH = 58;
  return (
    <g fill="#0f172a" style={{ pointerEvents: "none" }}>
      <rect x={4} y={4} width={w - 8} height={h - 8} fill="none" stroke="#0f172a" strokeWidth={0.8} />
      <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke="#0f172a" strokeWidth={1.8} />
      {Array.from({ length: zx }, (_, i) => (
        <g key={`x${i}`} fontSize={8} textAnchor="middle">
          <text x={m + ((w - m * 2) / zx) * (i + 0.5)} y={10}>
            {i + 1}
          </text>
          <text x={m + ((w - m * 2) / zx) * (i + 0.5)} y={h - 4}>
            {i + 1}
          </text>
          {i > 0 && (
            <line x1={m + ((w - m * 2) / zx) * i} y1={4} x2={m + ((w - m * 2) / zx) * i} y2={m} stroke="#0f172a" strokeWidth={0.6} />
          )}
        </g>
      ))}
      {Array.from({ length: zy }, (_, i) => (
        <g key={`y${i}`} fontSize={8} textAnchor="middle" dominantBaseline="central">
          <text x={8} y={m + ((h - m * 2) / zy) * (i + 0.5)}>
            {"ABCDE"[i]}
          </text>
          <text x={w - 8} y={m + ((h - m * 2) / zy) * (i + 0.5)}>
            {"ABCDE"[i]}
          </text>
        </g>
      ))}
      <g fontSize={10} transform={`translate(${w - m - tbW} ${h - m - tbH})`}>
        <rect width={tbW} height={tbH} fill="#fff" stroke="#0f172a" strokeWidth={1.4} />
        <line x1={0} y1={24} x2={tbW} y2={24} stroke="#0f172a" />
        <line x1={0} y1={41} x2={tbW} y2={41} stroke="#0f172a" />
        <line x1={78} y1={24} x2={78} y2={tbH} stroke="#0f172a" />
        <line x1={180} y1={24} x2={180} y2={tbH} stroke="#0f172a" />
        <text x={10} y={16} fontWeight={800} letterSpacing={1}>
          VOLTAIC · 회로도
        </text>
        <text x={10} y={36}>
          도면번호
        </text>
        <text x={86} y={36} fontWeight={700}>
          VOL-001
        </text>
        <text x={188} y={36}>
          척도 NTS
        </text>
        <text x={10} y={53}>
          기호
        </text>
        <text x={86} y={53}>
          KS C IEC 60617
        </text>
        <text x={188} y={53}>
          {date}
        </text>
      </g>
    </g>
  );
}

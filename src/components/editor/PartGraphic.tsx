"use client";

import { encodeResistorBands } from "@/lib/circuit/resistorColorCode";
import type { ComponentResult } from "@/lib/circuit/simulate";
import type { AnyComponent, LedColor, Rotation } from "@/lib/circuit/types";

export type DrawMode = "build" | "schematic";

export const LED_COLORS: Record<LedColor, { fill: string; label: string }> = {
  red: { fill: "#ef4444", label: "빨강" },
  yellow: { fill: "#facc15", label: "노랑" },
  green: { fill: "#22c55e", label: "초록" },
  blue: { fill: "#3b82f6", label: "파랑" },
  white: { fill: "#e2e8f0", label: "흰색" },
};

interface Props {
  component: AnyComponent;
  result?: ComponentResult;
  mode: DrawMode;
  /** 회로판 위에서만 true. 팔레트 아이콘에서는 조작 불가 */
  interactive?: boolean;
  onToggle?(): void;
  onPress?(pressed: boolean): void;
}

const LEAD = "#94a3b8";
const INK = "#0f172a";

/** 회전 전 로컬 좌표(px)로 부품을 그린다. 회전은 부모 <g>가 적용한다 */
export function PartGraphic(props: Props) {
  return props.mode === "build" ? <Illustration {...props} /> : <IecSymbol {...props} />;
}

/** 부품이 회전해도 글자는 똑바로 보이게 반대로 돌린다 */
function UText({
  x,
  y,
  rot,
  children,
  size = 11,
  fill = "#fff",
  weight = 700,
}: {
  x: number;
  y: number;
  rot: Rotation;
  children: React.ReactNode;
  size?: number;
  fill?: string;
  weight?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      transform={`rotate(${-rot * 90} ${x} ${y})`}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={size}
      fontWeight={weight}
      fill={fill}
      style={{ pointerEvents: "none", userSelect: "none" }}
    >
      {children}
    </text>
  );
}

const Lead = ({ x1, y1, x2, y2, color = LEAD }: { x1: number; y1: number; x2: number; y2: number; color?: string }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={3} strokeLinecap="round" />
);

function Illustration({ component: c, result, interactive, onToggle, onPress }: Props) {
  const rot = c.rot;
  const stop = (e: React.PointerEvent) => e.stopPropagation();

  switch (c.type) {
    case "battery":
      return (
        <g>
          <Lead x1={0} y1={20} x2={8} y2={20} />
          <Lead x1={72} y1={20} x2={80} y2={20} />
          <rect x={8} y={6} width={64} height={28} rx={5} fill="#0f172a" />
          <rect x={62} y={6} width={10} height={28} rx={3} fill="#d97706" />
          <UText x={36} y={20} rot={rot} size={12}>
            {c.properties.voltage}V
          </UText>
          <UText x={15} y={20} rot={rot} size={12} fill="#94a3b8">
            −
          </UText>
          <UText x={67} y={20} rot={rot} size={12} fill="#fff">
            +
          </UText>
        </g>
      );

    case "resistor": {
      const encoded = encodeResistorBands(c.properties.resistance, c.properties.bands ?? 4, c.properties.tolerance);
      // 저항이 먹은 전기는 열이 된다: 소비 전력만큼 붉게 달아오른다
      const heat = Math.min(1, Math.abs(result?.power ?? 0) / 1);
      if ((c.properties.ratedW ?? 0.25) >= 1) {
        return (
          <g>
            <Lead x1={0} y1={20} x2={14} y2={20} />
            <Lead x1={66} y1={20} x2={80} y2={20} />
            {heat > 0.03 && (
              <rect x={10} y={2} width={60} height={36} rx={8} fill="#f97316" opacity={0.15 + heat * 0.5} filter="url(#glow)" />
            )}
            <rect x={14} y={8} width={52} height={24} rx={3} fill="#f8fafc" stroke="#94a3b8" />
            <UText x={40} y={20} rot={rot} size={10} fill="#334155" weight={800}>
              {c.properties.resistance}Ω
            </UText>
          </g>
        );
      }
      // IEC 60062 규격: 유효숫자·승수 띠는 좌측에 등간격 배치, 오차 띠는 우측 캡에 넓은 간격(Reading Gap)을 두고 배치
      const xs = encoded.bands === 5 ? [23, 29, 35, 41, 52] : [24, 31, 38, 51];
      const bw = encoded.bands === 5 ? 3.5 : 4;
      return (
        <g>
          {heat > 0.03 && (
            <rect x={14} y={4} width={52} height={32} rx={12} fill="#f97316" opacity={0.15 + heat * 0.5} filter="url(#glow)" />
          )}
          <Lead x1={0} y1={20} x2={18} y2={20} />
          <Lead x1={62} y1={20} x2={80} y2={20} />
          <rect x={18} y={11} width={44} height={18} rx={8} fill={encoded.bodyHex} stroke={encoded.bodyStrokeHex} />
          {encoded.hexes.map((color, i) => (
            <rect key={i} x={xs[i]} y={11} width={bw} height={18} fill={color} />
          ))}
        </g>
      );
    }

    case "led": {
      const { fill } = LED_COLORS[c.properties.color];
      const b = Math.min(1.5, result?.brightness ?? 0);
      return (
        <g>
          <Lead x1={0} y1={20} x2={30} y2={20} />
          <Lead x1={50} y1={20} x2={80} y2={20} />
          {b > 0.02 && <circle cx={40} cy={20} r={14 + b * 10} fill={fill} opacity={0.25 + b * 0.35} filter="url(#glow)" />}
          <path d="M28 30 L28 18 A12 12 0 0 1 52 18 L52 30 Z" fill={fill} opacity={b > 0.02 ? 1 : 0.55} stroke="#0f172a22" />
          <rect x={26} y={29} width={28} height={4} rx={1} fill={fill} opacity={0.8} />
          <UText x={12} y={10} rot={rot} size={10} fill="#64748b">
            A+
          </UText>
          <UText x={68} y={10} rot={rot} size={10} fill="#64748b">
            K−
          </UText>
        </g>
      );
    }

    case "pushButton": {
      const pressed = c.properties.pressed;
      const nc = !!c.properties.nc;
      return (
        <g>
          <Lead x1={0} y1={20} x2={20} y2={20} />
          <Lead x1={60} y1={20} x2={80} y2={20} />
          <rect x={20} y={5} width={40} height={30} rx={5} fill={nc ? "#1e293b" : "#334155"} />
          {nc && (
            <UText x={40} y={-3} rot={rot} size={8} fill="#64748b">
              b접점 NC
            </UText>
          )}
          <circle
            cx={40}
            cy={20}
            r={pressed ? 9 : 11}
            fill={nc ? (pressed ? "#a16207" : "#facc15") : pressed ? "#b91c1c" : "#ef4444"}
            stroke={nc ? "#713f12" : "#7f1d1d"}
            strokeWidth={2}
            style={interactive ? { cursor: "pointer" } : undefined}
            onPointerDown={
              interactive
                ? (e) => {
                    stop(e);
                    onPress?.(true);
                  }
                : undefined
            }
          />
        </g>
      );
    }

    case "slideSwitch": {
      const on = c.properties.on;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  stop(e);
                  onToggle?.();
                }
              : undefined
          }
        >
          <Lead x1={0} y1={20} x2={16} y2={20} />
          <Lead x1={64} y1={20} x2={80} y2={20} />
          <rect x={16} y={9} width={48} height={22} rx={5} fill="#1e293b" />
          <rect x={22} y={14} width={36} height={12} rx={6} fill="#0b1220" />
          <rect x={on ? 41 : 23} y={12} width={16} height={16} rx={4} fill={on ? "#22c55e" : "#94a3b8"} />
          <UText x={40} y={38} rot={rot} size={8} fill={on ? "#16a34a" : "#94a3b8"}>
            {on ? "ON" : "OFF"}
          </UText>
        </g>
      );
    }

    case "cds": {
      const light = c.properties.light / 100;
      return (
        <g>
          <Lead x1={0} y1={20} x2={25} y2={20} />
          <Lead x1={55} y1={20} x2={80} y2={20} />
          <circle cx={40} cy={20} r={15} fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
          <path d="M31 14 h6 v4 h6 v-4 h6 M31 22 h6 v4 h6 v-4 h6" stroke="#b45309" strokeWidth={2} fill="none" />
          <circle cx={40} cy={20} r={15} fill="#facc15" opacity={light * 0.35} />
        </g>
      );
    }

    case "potentiometer": {
      const angle = -135 + c.properties.wiper * 270;
      return (
        <g>
          <Lead x1={0} y1={20} x2={18} y2={20} />
          <Lead x1={62} y1={20} x2={80} y2={20} />
          <Lead x1={40} y1={46} x2={40} y2={60} />
          <rect x={18} y={4} width={44} height={42} rx={6} fill="#2563eb" />
          <circle cx={40} cy={25} r={13} fill="#e2e8f0" stroke="#1e3a8a" strokeWidth={2} />
          <line
            x1={40}
            y1={25}
            x2={40}
            y2={14}
            stroke="#1e3a8a"
            strokeWidth={3}
            strokeLinecap="round"
            transform={`rotate(${angle} 40 25)`}
          />
        </g>
      );
    }

    case "fuse": {
      const blown = result?.blown ?? c.properties.blown;
      return (
        <g>
          <Lead x1={0} y1={20} x2={14} y2={20} />
          <Lead x1={66} y1={20} x2={80} y2={20} />
          <rect x={14} y={11} width={52} height={18} rx={8} fill={blown ? "#fee2e2" : "#e0f2fe"} stroke="#94a3b8" />
          <rect x={14} y={11} width={9} height={18} rx={3} fill="#cbd5e1" />
          <rect x={57} y={11} width={9} height={18} rx={3} fill="#cbd5e1" />
          {blown ? (
            <>
              <path d="M23 20 h12 l3 -4 M57 20 h-12 l-3 4" stroke="#dc2626" strokeWidth={2} fill="none" />
            </>
          ) : (
            <line x1={23} y1={20} x2={57} y2={20} stroke="#64748b" strokeWidth={2} />
          )}
        </g>
      );
    }

    case "dcMotor": {
      const speed = result?.speed ?? 0;
      return (
        <g>
          <Lead x1={0} y1={40} x2={14} y2={40} color="#dc2626" />
          <Lead x1={66} y1={40} x2={80} y2={40} color="#0f172a" />
          <circle cx={40} cy={40} r={27} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <g
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              animation: speed > 0.02 ? `spin ${(0.5 / speed).toFixed(2)}s linear infinite` : "none",
            }}
          >
            <ellipse cx={40} cy={28} rx={6} ry={12} fill="#38bdf8" />
            <ellipse cx={40} cy={52} rx={6} ry={12} fill="#38bdf8" />
            <ellipse cx={28} cy={40} rx={12} ry={6} fill="#0ea5e9" />
            <ellipse cx={52} cy={40} rx={12} ry={6} fill="#0ea5e9" />
          </g>
          <circle cx={40} cy={40} r={5} fill="#334155" />
          <UText x={10} y={28} rot={rot} size={10} fill="#64748b">
            +
          </UText>
        </g>
      );
    }

    case "buzzer": {
      const on = result?.sounding ?? false;
      return (
        <g>
          <Lead x1={0} y1={40} x2={16} y2={40} color="#dc2626" />
          <Lead x1={64} y1={40} x2={80} y2={40} color="#0f172a" />
          <circle cx={40} cy={40} r={24} fill="#111827" />
          <circle cx={40} cy={40} r={5} fill="#374151" />
          <UText x={28} y={28} rot={rot} size={11}>
            +
          </UText>
          {on && (
            <g className="sound-waves" stroke="#1e3a8a" strokeWidth={2.5} fill="none" strokeLinecap="round">
              <path d="M62 18 a10 10 0 0 1 6 10" />
              <path d="M66 10 a18 18 0 0 1 10 16" />
            </g>
          )}
        </g>
      );
    }

    case "servo": {
      const powered = result?.powered ?? false;
      return (
        <g>
          <Lead x1={0} y1={20} x2={22} y2={20} color="#78350f" />
          <Lead x1={0} y1={40} x2={22} y2={40} color="#dc2626" />
          <Lead x1={0} y1={60} x2={22} y2={60} color="#f97316" />
          <rect x={22} y={10} width={74} height={60} rx={6} fill="#2563eb" />
          <rect x={22} y={34} width={74} height={12} fill="#1d4ed8" />
          <g transform={`rotate(${c.properties.angle - 90} 70 40)`} style={{ transition: "transform 0.3s" }}>
            <rect x={66} y={12} width={8} height={30} rx={4} fill={powered ? "#fff" : "#cbd5e1"} />
          </g>
          <circle cx={70} cy={40} r={8} fill={powered ? "#fff" : "#cbd5e1"} stroke="#1e3a8a" strokeWidth={2} />
        </g>
      );
    }

    case "lamp": {
      const b = Math.min(1.4, result?.brightness ?? 0);
      return (
        <g>
          <Lead x1={0} y1={40} x2={29} y2={40} />
          <Lead x1={51} y1={40} x2={80} y2={40} />
          {b > 0.03 && <circle cx={40} cy={24} r={18 + b * 12} fill="#fde047" opacity={0.3 + b * 0.35} filter="url(#glow)" />}
          <circle cx={40} cy={24} r={17} fill={b > 0.03 ? "#fef9c3" : "#f1f5f9"} stroke="#94a3b8" strokeWidth={1.5} opacity={0.95} />
          <path
            d="M34 37 L35 25 L38 30 L40 22 L42 30 L45 25 L46 37"
            stroke={b > 0.03 ? "#f59e0b" : "#64748b"}
            strokeWidth={b > 0.03 ? 2.5 : 1.5}
            fill="none"
            strokeLinejoin="round"
          />
          <rect x={29} y={36} width={22} height={16} rx={3} fill="#94a3b8" />
          <path d="M29 41 h22 M29 46 h22" stroke="#64748b" strokeWidth={1.5} />
        </g>
      );
    }

    case "diode":
      return (
        <g>
          <Lead x1={0} y1={20} x2={22} y2={20} />
          <Lead x1={58} y1={20} x2={80} y2={20} />
          <rect x={22} y={12} width={36} height={16} rx={4} fill="#1e293b" />
          <rect x={48} y={12} width={5} height={16} fill="#e2e8f0" />
          <UText x={10} y={9} rot={rot} size={10} fill="#64748b">
            A
          </UText>
          <UText x={70} y={9} rot={rot} size={10} fill="#64748b">
            K
          </UText>
        </g>
      );

    case "ammeter":
    case "voltmeter": {
      const isA = c.type === "ammeter";
      const reading = result
        ? isA
          ? meterAmps(result.current)
          : `${Math.abs(result.voltage) < 0.005 ? "0.00" : result.voltage.toFixed(2)}V`
        : "--";
      return (
        <g>
          <Lead x1={0} y1={40} x2={12} y2={40} color="#dc2626" />
          <Lead x1={68} y1={40} x2={80} y2={40} color="#0f172a" />
          <rect x={12} y={6} width={56} height={68} rx={10} fill={isA ? "#f59e0b" : "#1e3a8a"} />
          <rect x={17} y={13} width={46} height={24} rx={4} fill="#ecfccb" stroke="#0f172a33" />
          <UText x={40} y={25} rot={rot} size={reading.length > 6 ? 10 : 11} fill="#0f172a" weight={800}>
            {reading}
          </UText>
          <circle cx={40} cy={55} r={11} fill="#fff" />
          <UText x={40} y={55} rot={rot} size={13} fill={isA ? "#b45309" : "#1e3a8a"} weight={900}>
            {isA ? "A" : "V"}
          </UText>
          <UText x={6} y={28} rot={rot} size={10} fill="#64748b">
            +
          </UText>
        </g>
      );
    }

    case "toggleSwitch": {
      const on = c.properties.on;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  stop(e);
                  onToggle?.();
                }
              : undefined
          }
        >
          <Lead x1={0} y1={20} x2={22} y2={20} />
          <Lead x1={58} y1={20} x2={80} y2={20} />
          <rect x={22} y={14} width={36} height={22} rx={4} fill="#475569" />
          <circle cx={40} cy={25} r={7} fill="#cbd5e1" />
          <line x1={40} y1={25} x2={on ? 50 : 30} y2={2} stroke="#e2e8f0" strokeWidth={5} strokeLinecap="round" />
          <UText x={on ? 60 : 20} y={6} rot={rot} size={8} fill={on ? "#16a34a" : "#94a3b8"}>
            {on ? "ON" : "OFF"}
          </UText>
        </g>
      );
    }

    case "selectorSwitch": {
      const pos = c.properties.position;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  stop(e);
                  onToggle?.();
                }
              : undefined
          }
        >
          <Lead x1={0} y1={40} x2={14} y2={40} />
          <Lead x1={66} y1={20} x2={80} y2={20} />
          <Lead x1={66} y1={60} x2={80} y2={60} />
          <rect x={14} y={8} width={52} height={64} rx={8} fill="#1e293b" />
          <circle cx={40} cy={40} r={17} fill="#0f172a" stroke="#64748b" strokeWidth={2} />
          <rect
            x={36}
            y={24}
            width={8}
            height={32}
            rx={3}
            fill="#e2e8f0"
            transform={`rotate(${pos === 1 ? -40 : 40} 40 40)`}
            style={{ transition: "transform 0.2s" }}
          />
          <UText x={58} y={16} rot={rot} size={10} fill={pos === 1 ? "#facc15" : "#64748b"}>
            1
          </UText>
          <UText x={58} y={64} rot={rot} size={10} fill={pos === 2 ? "#facc15" : "#64748b"}>
            2
          </UText>
        </g>
      );
    }

    case "relay":
    case "timer": {
      const on = c.type === "relay" ? (result?.energized ?? c.properties.energized) : !!result?.powered;
      const closed = c.type === "relay" ? on : on && c.properties.elapsed;
      return (
        <g>
          <Lead x1={0} y1={20} x2={10} y2={20} />
          <Lead x1={0} y1={60} x2={10} y2={60} />
          {c.type === "relay" ? (
            <>
              <Lead x1={90} y1={20} x2={100} y2={20} />
              <Lead x1={90} y1={40} x2={100} y2={40} />
              <Lead x1={90} y1={60} x2={100} y2={60} />
            </>
          ) : (
            <>
              <Lead x1={90} y1={20} x2={100} y2={20} />
              <Lead x1={90} y1={60} x2={100} y2={60} />
            </>
          )}
          <rect x={10} y={4} width={80} height={72} rx={6} fill={c.type === "relay" ? "#2563eb" : "#334155"} />
          <circle cx={24} cy={16} r={4} fill={on ? "#4ade80" : "#1e293b"} />
          {c.type === "timer" ? (
            <>
              <circle cx={50} cy={40} r={18} fill="#0f172a" stroke="#94a3b8" strokeWidth={1.5} />
              {on && !c.properties.elapsed && (
                <circle
                  key={`run-${c.properties.delay}`}
                  cx={50}
                  cy={40}
                  r={15}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={4}
                  pathLength={100}
                  strokeDasharray="100"
                  style={{
                    animation: `timer-run ${c.properties.delay}s linear forwards`,
                    transform: "rotate(-90deg)",
                    transformOrigin: "50px 40px",
                  }}
                />
              )}
              {closed && <circle cx={50} cy={40} r={15} fill="none" stroke="#4ade80" strokeWidth={4} />}
              <UText x={50} y={40} rot={rot} size={11} fill="#fff" weight={800}>
                {c.properties.delay}s
              </UText>
            </>
          ) : (
            <>
              <rect x={30} y={28} width={40} height={24} rx={3} fill="#1d4ed8" />
              <UText x={50} y={40} rot={rot} size={12} fill="#fff" weight={900}>
                K
              </UText>
            </>
          )}
          <UText x={18} y={30} rot={rot} size={8} fill="#cbd5e1">
            A1
          </UText>
          <UText x={18} y={70} rot={rot} size={8} fill="#cbd5e1">
            A2
          </UText>
          {c.type === "relay" ? (
            <>
              <UText x={82} y={14} rot={rot} size={7} fill={closed ? "#4ade80" : "#cbd5e1"}>
                NO
              </UText>
              <UText x={80} y={46} rot={rot} size={7} fill="#cbd5e1">
                COM
              </UText>
              <UText x={82} y={68} rot={rot} size={7} fill={!closed ? "#4ade80" : "#cbd5e1"}>
                NC
              </UText>
            </>
          ) : (
            <>
              <UText x={80} y={14} rot={rot} size={7} fill="#cbd5e1">
                COM
              </UText>
              <UText x={82} y={68} rot={rot} size={7} fill={closed ? "#4ade80" : "#cbd5e1"}>
                NO
              </UText>
            </>
          )}
        </g>
      );
    }

    case "pilotLamp": {
      const fill = { red: "#ef4444", green: "#22c55e", yellow: "#facc15" }[c.properties.color];
      const b = Math.min(1.3, result?.brightness ?? 0);
      return (
        <g>
          <Lead x1={0} y1={20} x2={22} y2={20} />
          <Lead x1={58} y1={20} x2={80} y2={20} />
          {b > 0.05 && <circle cx={40} cy={20} r={18 + b * 8} fill={fill} opacity={0.25 + b * 0.35} filter="url(#glow)" />}
          <circle cx={40} cy={20} r={18} fill="#cbd5e1" />
          <circle cx={40} cy={20} r={13} fill={fill} opacity={b > 0.05 ? 1 : 0.35} stroke="#0f172a33" />
        </g>
      );
    }

    case "alarm": {
      const on = !!result?.sounding;
      return (
        <g>
          <Lead x1={0} y1={40} x2={16} y2={40} color="#dc2626" />
          <Lead x1={64} y1={40} x2={80} y2={40} color="#0f172a" />
          <rect x={16} y={50} width={48} height={16} rx={3} fill="#334155" />
          <path
            d="M20 50 L20 32 A20 20 0 0 1 60 32 L60 50 Z"
            fill="#ef4444"
            opacity={on ? 1 : 0.5}
            className={on ? "alarm-flash" : undefined}
          />
          <UText x={26} y={58} rot={rot} size={9} fill="#fff">
            +
          </UText>
          {on && (
            <g className="sound-waves" stroke="#dc2626" strokeWidth={2.5} fill="none" strokeLinecap="round">
              <path d="M66 14 a12 12 0 0 1 6 12" />
              <path d="M70 4 a20 20 0 0 1 10 20" />
            </g>
          )}
        </g>
      );
    }

    case "emergencyStop": {
      const pressed = c.properties.pressed;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  stop(e);
                  onToggle?.();
                }
              : undefined
          }
        >
          <Lead x1={0} y1={40} x2={14} y2={40} />
          <Lead x1={66} y1={40} x2={80} y2={40} />
          <rect x={14} y={14} width={52} height={52} rx={6} fill="#facc15" stroke="#a16207" />
          <circle cx={40} cy={40} r={pressed ? 17 : 20} fill={pressed ? "#991b1b" : "#dc2626"} stroke="#7f1d1d" strokeWidth={2} />
          <UText x={40} y={40} rot={rot} size={8} fill="#fff" weight={900}>
            {pressed ? "LOCK" : "STOP"}
          </UText>
        </g>
      );
    }

    case "limitSwitch": {
      const a = c.properties.actuated;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  stop(e);
                  onToggle?.();
                }
              : undefined
          }
        >
          <Lead x1={0} y1={40} x2={16} y2={40} />
          <Lead x1={60} y1={20} x2={80} y2={20} />
          <Lead x1={60} y1={60} x2={80} y2={60} />
          <rect x={16} y={30} width={44} height={42} rx={4} fill="#475569" />
          <line x1={38} y1={30} x2={a ? 46 : 28} y2={8} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
          <circle cx={a ? 46 : 28} cy={8} r={6} fill="#cbd5e1" stroke="#475569" />
          <UText x={38} y={52} rot={rot} size={8} fill="#e2e8f0">
            {a ? "ON" : "LS"}
          </UText>
        </g>
      );
    }

    case "breaker": {
      const closed = c.properties.on && !(result?.blown ?? c.properties.tripped);
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  stop(e);
                  onToggle?.();
                }
              : undefined
          }
        >
          <Lead x1={0} y1={40} x2={20} y2={40} />
          <Lead x1={60} y1={40} x2={80} y2={40} />
          <rect x={20} y={4} width={40} height={72} rx={4} fill="#f8fafc" stroke="#94a3b8" />
          <rect x={33} y={closed ? 18 : 40} width={14} height={22} rx={3} fill={closed ? "#1e3a8a" : "#94a3b8"} />
          <UText x={40} y={66} rot={rot} size={8} fill="#334155" weight={800}>
            {`${c.properties.rating}A`}
          </UText>
          {(result?.blown ?? c.properties.tripped) && (
            <UText x={40} y={12} rot={rot} size={7} fill="#dc2626" weight={900}>
              TRIP
            </UText>
          )}
        </g>
      );
    }

    case "capacitor":
      return (
        <g>
          <Lead x1={0} y1={20} x2={24} y2={20} />
          <Lead x1={56} y1={20} x2={80} y2={20} />
          <rect x={24} y={6} width={32} height={28} rx={6} fill="#1e3a8a" />
          <rect x={48} y={6} width={8} height={28} fill="#94a3b8" />
          <UText x={36} y={20} rot={rot} size={8} fill="#fff">{`${c.properties.capacitance}µ`}</UText>
          <UText x={10} y={9} rot={rot} size={10} fill="#64748b">
            +
          </UText>
        </g>
      );

    case "contactor": {
      const on = result?.energized ?? c.properties.energized;
      return (
        <g>
          <Lead x1={0} y1={40} x2={10} y2={40} />
          <Lead x1={0} y1={80} x2={10} y2={80} />
          {[40, 80].map((x) => (
            <g key={x}>
              <Lead x1={x} y1={0} x2={x} y2={10} />
              <Lead x1={x} y1={110} x2={x} y2={120} />
            </g>
          ))}
          <Lead x1={110} y1={40} x2={120} y2={40} />
          <Lead x1={110} y1={80} x2={120} y2={80} />
          <rect x={10} y={10} width={100} height={100} rx={6} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <rect x={30} y={44} width={60} height={32} rx={4} fill={on ? "#1e3a8a" : "#94a3b8"} />
          <UText x={60} y={60} rot={rot} size={12} fill="#fff" weight={900}>
            {c.id || "MC"}
          </UText>
          <UText x={22} y={30} rot={rot} size={8} fill="#334155">
            A1
          </UText>
          <UText x={22} y={92} rot={rot} size={8} fill="#334155">
            A2
          </UText>
          <UText x={40} y={20} rot={rot} size={8} fill="#334155">
            1
          </UText>
          <UText x={40} y={100} rot={rot} size={8} fill="#334155">
            2
          </UText>
          <UText x={80} y={20} rot={rot} size={8} fill="#334155">
            13
          </UText>
          <UText x={80} y={100} rot={rot} size={8} fill="#334155">
            14
          </UText>
          <UText x={98} y={32} rot={rot} size={8} fill="#334155">
            21
          </UText>
          <UText x={98} y={90} rot={rot} size={8} fill="#334155">
            22
          </UText>
        </g>
      );
    }

    case "thermalRelay": {
      const tripped = result?.blown ?? c.properties.tripped;
      return (
        <g>
          <Lead x1={20} y1={0} x2={20} y2={8} />
          <Lead x1={20} y1={72} x2={20} y2={80} />
          <Lead x1={60} y1={0} x2={60} y2={8} />
          <Lead x1={60} y1={72} x2={60} y2={80} />
          <rect x={8} y={8} width={64} height={64} rx={5} fill="#334155" />
          <circle cx={40} cy={34} r={11} fill="#0f172a" stroke="#94a3b8" />
          <UText x={40} y={34} rot={rot} size={8} fill="#fff">{`${c.properties.setting}A`}</UText>
          <rect x={28} y={52} width={24} height={10} rx={2} fill={tripped ? "#dc2626" : "#22c55e"} />
          <UText x={20} y={16} rot={rot} size={7} fill="#cbd5e1">
            1
          </UText>
          <UText x={60} y={16} rot={rot} size={7} fill="#cbd5e1">
            95
          </UText>
        </g>
      );
    }

    case "terminalBlock": {
      const loadOhms = c.properties.loadOhms ?? 0;
      return (
        <g>
          {/* IN+ / OUT+ (y=20) & IN- / OUT- (y=60) 리드 */}
          <Lead x1={0} y1={20} x2={12} y2={20} color="#ef4444" />
          <Lead x1={68} y1={20} x2={80} y2={20} color="#ef4444" />
          <Lead x1={0} y1={60} x2={12} y2={60} color="#334155" />
          <Lead x1={68} y1={60} x2={80} y2={60} color="#334155" />
          {/* 파란색 2구 스크류 터미널 블록 바디 */}
          <rect x={12} y={6} width={56} height={68} rx={6} fill="#1d4ed8" stroke="#1e3a8a" strokeWidth={2} />
          <line x1={12} y1={40} x2={68} y2={40} stroke="#1e3a8a" strokeWidth={1.5} />
          {/* 내부 관통 도체 바 */}
          <rect x={16} y={17} width={48} height={6} rx={2} fill="#94a3b8" opacity={0.45} />
          <rect x={16} y={57} width={48} height={6} rx={2} fill="#94a3b8" opacity={0.45} />
          {/* 스크류 헤드 2개 (+) / (−) */}
          {[20, 60].map((cy) => (
            <g key={cy}>
              <circle cx={40} cy={cy} r={9} fill="#e2e8f0" stroke="#475569" strokeWidth={1.5} />
              <line x1={34} y1={cy} x2={46} y2={cy} stroke="#334155" strokeWidth={2} />
              <line x1={40} y1={cy - 4} x2={40} y2={cy + 4} stroke="#334155" strokeWidth={1.5} />
            </g>
          ))}
          <UText x={21} y={13} rot={rot} size={7.5} fill="#fecaca">
            IN+
          </UText>
          <UText x={59} y={13} rot={rot} size={7.5} fill="#fecaca">
            OUT+
          </UText>
          <UText x={21} y={49} rot={rot} size={7.5} fill="#cbd5e1">
            IN−
          </UText>
          <UText x={59} y={49} rot={rot} size={7.5} fill="#cbd5e1">
            OUT−
          </UText>
          {loadOhms > 0 && (
            <UText x={40} y={40} rot={rot} size={7.5} fill="#fde047">
              {`부하 ${loadOhms}Ω`}
            </UText>
          )}
        </g>
      );
    }

    case "arduinoUno": {
      const { powerOn, lockState } = c.properties;
      const topPins = [
        ["D13", 20], ["D12", 40], ["D11", 60], ["D10", 80], ["D9", 100], ["D8", 120],
        ["D7", 140], ["D6", 160], ["D5", 180], ["D4", 200], ["D3", 220], ["D2", 240], ["D0", 260],
      ] as const;
      const botPins = [
        ["3.3V", 40], ["5V", 80], ["GND", 120],
        ["A0", 160], ["A1", 180], ["A2", 200], ["A3", 220], ["A4", 240], ["A5", 260],
      ] as const;
      const badgeColor = !powerOn ? "#64748b" : lockState === "unlocked" ? "#16a34a" : lockState === "denied" ? "#dc2626" : "#0284c7";
      const badgeText = !powerOn ? "OFF" : lockState === "unlocked" ? "OPEN" : lockState === "denied" ? "DENIED" : "LOCKED";
      return (
        <g>
          {/* Arduino Uno Teal PCB (280 x 120 px = 14 x 6 grid) */}
          <rect x={8} y={8} width={264} height={104} rx={8} fill="#0e7490" stroke="#164e63" strokeWidth={2.5} />
          {/* USB-B port & DC barrel jack on left */}
          <rect x={2} y={24} width={28} height={24} rx={3} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
          <rect x={2} y={76} width={26} height={20} rx={3} fill="#1e293b" stroke="#0f172a" strokeWidth={1.5} />
          {/* ATmega328P DIP-28 chip */}
          <rect x={122} y={66} width={112} height={22} rx={3} fill="#1e293b" stroke="#0f172a" strokeWidth={1.5} />
          <UText x={178} y={77} rot={rot} size={8} fill="#94a3b8">
            ATmega328P
          </UText>
          {/* Title & status badge */}
          <UText x={82} y={44} rot={rot} size={13} fill="#ffffff">
            ARDUINO UNO
          </UText>
          <rect x={162} y={32} width={58} height={20} rx={10} fill={badgeColor} />
          <UText x={191} y={42} rot={rot} size={9} fill="#ffffff">
            {badgeText}
          </UText>
          {/* Top Digital Header Pins */}
          <rect x={14} y={6} width={252} height={12} rx={2} fill="#0f172a" />
          {topPins.map(([label, px]) => (
            <g key={label}>
              <Lead x1={px} y1={0} x2={px} y2={8} color="#94a3b8" />
              <circle cx={px} cy={12} r={2.5} fill="#facc15" />
              <UText x={px} y={25} rot={rot} size={6.5} fill="#e0f2fe">
                {label}
              </UText>
            </g>
          ))}
          {/* Bottom Power & Analog Header Pins */}
          <rect x={34} y={102} width={232} height={12} rx={2} fill="#0f172a" />
          {botPins.map(([label, px]) => (
            <g key={label}>
              <Lead x1={px} y1={112} x2={px} y2={120} color={label === "5V" || label === "3.3V" ? "#ef4444" : label === "GND" ? "#334155" : "#94a3b8"} />
              <circle cx={px} cy={108} r={2.5} fill="#facc15" />
              <UText x={px} y={96} rot={rot} size={6.5} fill="#e0f2fe">
                {label}
              </UText>
            </g>
          ))}
        </g>
      );
    }

    case "mfrc522": {
      const powered = !!result?.powered;
      const pins = [
        ["SDA", 20], ["SCK", 40], ["MOSI", 60], ["MISO", 80],
        ["IRQ", 100], ["GND", 120], ["RST", 140], ["3.3V", 160],
      ] as const;
      return (
        <g>
          {/* Blue MFRC522 PCB (200 x 100 px = 10 x 5 grid, horizontal) */}
          <rect x={8} y={6} width={184} height={86} rx={8} fill="#1d4ed8" stroke="#1e3a8a" strokeWidth={2.2} />
          <rect x={118} y={16} width={62} height={54} rx={8} fill="none" stroke="#60a5fa" strokeWidth={2.2} />
          <rect x={126} y={23} width={46} height={40} rx={5} fill="none" stroke="#93c5fd" strokeWidth={1.6} />
          <circle cx={149} cy={43} r={4} fill="#eff6ff" />
          <path d="M139 33 A14 14 0 0 0 139 53 M159 33 A14 14 0 0 1 159 53" fill="none" stroke="#eff6ff" strokeWidth={2} />
          <circle cx={24} cy={20} r={4} fill={powered ? "#ef4444" : "#475569"} />
          <UText x={68} y={22} rot={rot} size={10} fill="#ffffff">
            MFRC522
          </UText>
          <UText x={68} y={37} rot={rot} size={7.5} fill="#bfdbfe">
            RFID 3.3V SPI
          </UText>
          {c.properties.cardPresent && (
            <g>
              <rect x={30} y={46} width={76} height={18} rx={9} fill={c.properties.validCard ? "#16a34a" : "#dc2626"} />
              <UText x={68} y={55} rot={rot} size={7.5} fill="#ffffff">
                {c.properties.validCard ? "CARD OK" : "DENIED"}
              </UText>
            </g>
          )}
          <rect x={14} y={82} width={154} height={10} rx={2} fill="#0f172a" />
          {pins.map(([label, px]) => (
            <g key={label}>
              <Lead x1={px} y1={90} x2={px} y2={100} color={label === "3.3V" ? "#ef4444" : label === "GND" ? "#334155" : "#f59e0b"} />
              <circle cx={px} cy={87} r={2.4} fill="#facc15" />
              <UText x={px} y={76} rot={rot} size={6} fill="#e0f2fe">
                {label}
              </UText>
            </g>
          ))}
        </g>
      );
    }

    case "keypad4x4": {
      const keys = [
        ["1", "2", "3", "A"],
        ["4", "5", "6", "B"],
        ["7", "8", "9", "C"],
        ["*", "0", "#", "D"],
      ];
      const pins = [
        ["R1", 20], ["R2", 40], ["R3", 60], ["R4", 80],
        ["C1", 100], ["C2", 120], ["C3", 140], ["C4", 160],
      ] as const;
      return (
        <g>
          {/* Charcoal 4x4 membrane keypad body (180 x 180 px = 9 x 9 grid) */}
          <rect x={8} y={6} width={164} height={152} rx={12} fill="#334155" stroke="#1e293b" strokeWidth={2.2} />
          <rect x={14} y={12} width={152} height={140} rx={8} fill="#1e293b" stroke="#64748b" strokeWidth={1.2} />
          {keys.map((row, r) =>
            row.map((k, col) => {
              const isRed = col === 3 || k === "*" || k === "#";
              const x = 22 + col * 36;
              const y = 18 + r * 32;
              return (
                <g key={k}>
                  <rect x={x} y={y} width={30} height={26} rx={5} fill={isRed ? "#dc2626" : "#2563eb"} stroke="#e2e8f0" strokeWidth={1} />
                  <UText x={x + 15} y={y + 13} rot={rot} size={11} fill="#ffffff">
                    {k}
                  </UText>
                </g>
              );
            }),
          )}
          {/* Bottom 8-pin ribbon connector */}
          <rect x={14} y={158} width={152} height={14} rx={2} fill="#0f172a" />
          {pins.map(([label, px]) => (
            <g key={label}>
              <Lead x1={px} y1={170} x2={px} y2={180} color="#94a3b8" />
              <UText x={px} y={165} rot={rot} size={6.5} fill="#e2e8f0">
                {label}
              </UText>
            </g>
          ))}
        </g>
      );
    }

    case "lcd1602": {
      const powered = !!result?.powered;
      const lit = powered && c.properties.backlight;
      const pins = [
        ["GND", 20], ["VCC", 40], ["SDA", 60], ["SCL", 80],
      ] as const;
      return (
        <g>
          {/* Emerald green 1602A PCB (200 x 100 px = 10 x 5 grid) */}
          <rect x={10} y={4} width={186} height={92} rx={6} fill="#15803d" stroke="#14532d" strokeWidth={2} />
          {/* Black LCD metal bezel */}
          <rect x={42} y={16} width={144} height={68} rx={4} fill="#0f172a" />
          {/* Active 16x2 HD44780 yellow-green screen */}
          <rect x={50} y={24} width={128} height={52} rx={2} fill={lit ? "#84cc16" : "#365314"} stroke="#3f6212" strokeWidth={1.5} />
          {powered && (
            <>
              <UText x={114} y={40} rot={rot} size={10} fill="#14532d">
                {c.properties.line1.slice(0, 16)}
              </UText>
              <UText x={114} y={60} rot={rot} size={10} fill="#14532d">
                {c.properties.line2.slice(0, 16)}
              </UText>
            </>
          )}
          {/* Left 4-pin I2C header */}
          {pins.map(([label, py]) => (
            <g key={label}>
              <Lead x1={0} y1={py} x2={12} y2={py} color={label === "VCC" ? "#ef4444" : label === "GND" ? "#334155" : "#f59e0b"} />
              <circle cx={14} cy={py} r={2.5} fill="#facc15" />
              <UText x={28} y={py} rot={rot} size={7} fill="#dcfce7">
                {label}
              </UText>
            </g>
          ))}
        </g>
      );
    }
  }
}

function meterAmps(a: number) {
  const abs = Math.abs(a);
  if (abs < 5e-5) return "0A";
  if (abs >= 0.1) return `${Number(a.toPrecision(3))}A`;
  return `${Number((a * 1000).toPrecision(3))}mA`;
}

function IecSymbol({ component: c, interactive, onToggle, onPress }: Props) {
  const rot = c.rot;
  const s = { stroke: INK, strokeWidth: 2, fill: "none" } as const;
  const L = ({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) => <line x1={x1} y1={y1} x2={x2} y2={y2} {...s} />;
  const hit = <rect x={0} y={0} width={80} height={40} fill="transparent" />;

  switch (c.type) {
    case "battery":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={35} y2={20} />
          <L x1={45} y1={20} x2={80} y2={20} />
          <line x1={35} y1={12} x2={35} y2={28} stroke={INK} strokeWidth={5} />
          <L x1={45} y1={4} x2={45} y2={36} />
          <UText x={56} y={6} rot={rot} size={11} fill={INK}>
            +
          </UText>
        </g>
      );
    case "resistor":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={20} y2={20} />
          <L x1={60} y1={20} x2={80} y2={20} />
          <rect x={20} y={13} width={40} height={14} {...s} fill="#fff" />
        </g>
      );
    case "potentiometer":
      return (
        <g>
          <rect x={0} y={0} width={80} height={60} fill="transparent" />
          <L x1={0} y1={20} x2={20} y2={20} />
          <L x1={60} y1={20} x2={80} y2={20} />
          <rect x={20} y={13} width={40} height={14} {...s} fill="#fff" />
          <L x1={40} y1={60} x2={40} y2={29} />
          <path d="M35 34 L40 27 L45 34" {...s} />
        </g>
      );
    case "cds":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={20} y2={20} />
          <L x1={60} y1={20} x2={80} y2={20} />
          <rect x={20} y={13} width={40} height={14} {...s} fill="#fff" />
          <path d="M22 0 L30 9 M26 9 L30 9 L30 5 M32 0 L40 9 M36 9 L40 9 L40 5" {...s} strokeWidth={1.5} />
        </g>
      );
    case "fuse":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={80} y2={20} />
          <rect x={20} y={14} width={40} height={12} {...s} fill="#fff" />
          <L x1={20} y1={20} x2={60} y2={20} />
        </g>
      );
    case "led":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={30} y2={20} />
          <L x1={50} y1={20} x2={80} y2={20} />
          <path d="M30 9 L30 31 L50 20 Z" {...s} fill="#fff" />
          <L x1={50} y1={9} x2={50} y2={31} />
          <path d="M44 7 L52 -1 M48 -1 L52 -1 L52 3 M50 9 L58 1 M54 1 L58 1 L58 5" {...s} strokeWidth={1.5} />
        </g>
      );
    case "slideSwitch": {
      const on = c.properties.on;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onToggle?.();
                }
              : undefined
          }
        >
          {hit}
          <L x1={0} y1={20} x2={26} y2={20} />
          <L x1={54} y1={20} x2={80} y2={20} />
          <circle cx={26} cy={20} r={2.5} fill={INK} />
          <circle cx={54} cy={20} r={2.5} fill={INK} />
          <L x1={26} y1={20} x2={on ? 54 : 52} y2={on ? 20 : 6} />
        </g>
      );
    }
    case "pushButton": {
      const pressed = c.properties.pressed;
      // a접점은 눌러야 붙고(위에서 내려옴), b접점은 평소 붙어 있다가 누르면 떨어진다
      const y = c.properties.nc ? (pressed ? 12 : 20) : pressed ? 20 : 12;
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={26} y2={20} />
          <L x1={54} y1={20} x2={80} y2={20} />
          <circle cx={26} cy={20} r={2.5} fill={INK} />
          <circle cx={54} cy={20} r={2.5} fill={INK} />
          <L x1={24} y1={y} x2={56} y2={y} />
          <g
            style={interactive ? { cursor: "pointer" } : undefined}
            onPointerDown={
              interactive
                ? (e) => {
                    e.stopPropagation();
                    onPress?.(true);
                  }
                : undefined
            }
          >
            <rect x={30} y={y - 12} width={20} height={12} fill="transparent" />
            <L x1={40} y1={y} x2={40} y2={y - 8} />
            <L x1={34} y1={y - 8} x2={46} y2={y - 8} />
          </g>
        </g>
      );
    }
    case "dcMotor":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={22} y2={40} />
          <L x1={58} y1={40} x2={80} y2={40} />
          <circle cx={40} cy={40} r={18} {...s} fill="#fff" />
          <UText x={40} y={40} rot={rot} size={16} fill={INK}>
            M
          </UText>
        </g>
      );
    case "buzzer":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={28} y2={40} />
          <L x1={52} y1={40} x2={80} y2={40} />
          <path d="M28 52 L28 28 A12 12 0 0 1 52 28 L52 52 Z" {...s} fill="#fff" />
          <L x1={28} y1={52} x2={52} y2={52} />
          <UText x={18} y={30} rot={rot} size={11} fill={INK}>
            +
          </UText>
        </g>
      );
    case "lamp":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={26} y2={40} />
          <L x1={54} y1={40} x2={80} y2={40} />
          <circle cx={40} cy={40} r={14} {...s} fill="#fff" />
          <path d="M30 30 L50 50 M50 30 L30 50" {...s} />
        </g>
      );
    case "diode":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={30} y2={20} />
          <L x1={50} y1={20} x2={80} y2={20} />
          <path d="M30 9 L30 31 L50 20 Z" {...s} fill="#fff" />
          <L x1={50} y1={9} x2={50} y2={31} />
        </g>
      );
    case "ammeter":
    case "voltmeter":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={24} y2={40} />
          <L x1={56} y1={40} x2={80} y2={40} />
          <circle cx={40} cy={40} r={16} {...s} fill="#fff" />
          <UText x={40} y={40} rot={rot} size={15} fill={INK}>
            {c.type === "ammeter" ? "A" : "V"}
          </UText>
          <UText x={16} y={30} rot={rot} size={11} fill={INK}>
            +
          </UText>
        </g>
      );
    case "toggleSwitch": {
      const on = c.properties.on;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onToggle?.();
                }
              : undefined
          }
        >
          {hit}
          <L x1={0} y1={20} x2={26} y2={20} />
          <L x1={54} y1={20} x2={80} y2={20} />
          <circle cx={26} cy={20} r={2.5} fill={INK} />
          <circle cx={54} cy={20} r={2.5} fill={INK} />
          <L x1={26} y1={20} x2={on ? 54 : 52} y2={on ? 20 : 6} />
        </g>
      );
    }
    case "selectorSwitch": {
      const pos = c.properties.position;
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onToggle?.();
                }
              : undefined
          }
        >
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={28} y2={40} />
          <path d="M56 20 L80 20 M56 60 L80 60" {...s} />
          <circle cx={28} cy={40} r={2.5} fill={INK} />
          <circle cx={56} cy={20} r={2.5} fill={INK} />
          <circle cx={56} cy={60} r={2.5} fill={INK} />
          <L x1={28} y1={40} x2={56} y2={pos === 1 ? 22 : 58} />
          <path d="M34 30 L40 26 L46 30" {...s} strokeWidth={1.2} />
          <UText x={64} y={12} rot={rot} size={9} fill={INK}>
            1
          </UText>
          <UText x={64} y={70} rot={rot} size={9} fill={INK}>
            2
          </UText>
        </g>
      );
    }
    case "relay":
    case "timer": {
      const on = c.type === "relay" ? c.properties.energized : false;
      return (
        <g>
          <rect x={0} y={0} width={100} height={80} fill="transparent" />
          {/* 코일 */}
          <L x1={0} y1={20} x2={14} y2={20} />
          <L x1={0} y1={60} x2={14} y2={60} />
          <L x1={14} y1={20} x2={14} y2={30} />
          <L x1={14} y1={50} x2={14} y2={60} />
          <rect x={4} y={30} width={20} height={20} {...s} fill="#fff" />
          {c.type === "timer" && <path d="M4 30 L24 50 M4 50 L24 30" {...s} strokeWidth={1} />}
          <UText x={34} y={40} rot={rot} size={10} fill={INK}>
            {c.id}
          </UText>
          {c.type === "relay" ? (
            <>
              {/* a접점 NO (위) · b접점 NC (아래), COM 공통 */}
              <L x1={100} y1={40} x2={80} y2={40} />
              <L x1={80} y1={40} x2={80} y2={on ? 22 : 30} />
              <L x1={88} y1={20} x2={100} y2={20} />
              <L x1={88} y1={60} x2={100} y2={60} />
              <L x1={72} y1={20} x2={88} y2={20} />
              <L x1={80} y1={40} x2={72} y2={on ? 40 : 58} />
              <L x1={68} y1={60} x2={88} y2={60} />
              <L x1={60} y1={14} x2={60} y2={66} />
              <line x1={24} y1={40} x2={60} y2={40} stroke={INK} strokeWidth={1} strokeDasharray="3 3" />
              <UText x={93} y={12} rot={rot} size={7} fill={INK}>
                NO
              </UText>
              <UText x={93} y={70} rot={rot} size={7} fill={INK}>
                NC
              </UText>
            </>
          ) : (
            <>
              {/* ON 딜레이 a접점: 반원 표시 */}
              <L x1={88} y1={20} x2={100} y2={20} />
              <L x1={88} y1={60} x2={100} y2={60} />
              <L x1={88} y1={20} x2={88} y2={30} />
              <L x1={88} y1={60} x2={88} y2={50} />
              <L x1={88} y1={50} x2={80} y2={32} />
              <path d="M70 36 A6 6 0 0 1 82 36" {...s} strokeWidth={1.5} />
              <line x1={24} y1={40} x2={74} y2={40} stroke={INK} strokeWidth={1} strokeDasharray="3 3" />
              <UText x={60} y={70} rot={rot} size={8} fill={INK}>{`${c.properties.delay}s`}</UText>
            </>
          )}
        </g>
      );
    }
    case "pilotLamp":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={26} y2={20} />
          <L x1={54} y1={20} x2={80} y2={20} />
          <circle cx={40} cy={20} r={14} {...s} fill="#fff" />
          <path d="M30 10 L50 30 M50 10 L30 30" {...s} />
          <UText x={40} y={-4} rot={rot} size={8} fill={INK}>
            {{ red: "RL", green: "GL", yellow: "YL" }[c.properties.color]}
          </UText>
        </g>
      );
    case "alarm":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={26} y2={40} />
          <L x1={54} y1={40} x2={80} y2={40} />
          <path d="M26 52 L26 28 A14 14 0 0 1 54 28 L54 52 Z" {...s} fill="#fff" />
          <L x1={22} y1={52} x2={58} y2={52} />
          <UText x={40} y={36} rot={rot} size={9} fill={INK}>
            BZ
          </UText>
          <UText x={16} y={30} rot={rot} size={11} fill={INK}>
            +
          </UText>
        </g>
      );
    case "emergencyStop":
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onToggle?.();
                }
              : undefined
          }
        >
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={26} y2={40} />
          <L x1={54} y1={40} x2={80} y2={40} />
          <circle cx={26} cy={40} r={2.5} fill={INK} />
          <circle cx={54} cy={40} r={2.5} fill={INK} />
          <L x1={24} y1={c.properties.pressed ? 30 : 42} x2={56} y2={c.properties.pressed ? 30 : 42} />
          <L x1={40} y1={c.properties.pressed ? 30 : 42} x2={40} y2={18} />
          <path d="M28 18 A12 12 0 0 1 52 18 Z" {...s} />
        </g>
      );
    case "limitSwitch":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={28} y2={40} />
          <path d="M56 20 L80 20 M56 60 L80 60" {...s} />
          <circle cx={28} cy={40} r={2.5} fill={INK} />
          <L x1={28} y1={40} x2={56} y2={c.properties.actuated ? 22 : 58} />
          <path d="M40 30 L46 24 L52 30" {...s} strokeWidth={1.2} />
          <UText x={66} y={12} rot={rot} size={8} fill={INK}>
            NO
          </UText>
          <UText x={66} y={70} rot={rot} size={8} fill={INK}>
            NC
          </UText>
        </g>
      );
    case "breaker":
      return (
        <g
          style={interactive ? { cursor: "pointer" } : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onToggle?.();
                }
              : undefined
          }
        >
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          <L x1={0} y1={40} x2={26} y2={40} />
          <L x1={54} y1={40} x2={80} y2={40} />
          <L
            x1={26}
            y1={40}
            x2={c.properties.on && !c.properties.tripped ? 54 : 50}
            y2={c.properties.on && !c.properties.tripped ? 40 : 24}
          />
          <path d="M50 36 L58 44 M58 36 L50 44" {...s} strokeWidth={1.5} />
          <UText x={40} y={62} rot={rot} size={9} fill={INK}>{`${c.properties.rating}A`}</UText>
        </g>
      );
    case "capacitor":
      return (
        <g>
          {hit}
          <L x1={0} y1={20} x2={36} y2={20} />
          <L x1={44} y1={20} x2={80} y2={20} />
          <L x1={36} y1={6} x2={36} y2={34} />
          <path d="M48 6 Q42 20 48 34" {...s} />
          <UText x={28} y={6} rot={rot} size={10} fill={INK}>
            +
          </UText>
        </g>
      );
    case "contactor":
      return (
        <g>
          <rect x={0} y={0} width={120} height={120} fill="transparent" />
          {/* 코일 */}
          <L x1={0} y1={40} x2={14} y2={40} />
          <L x1={0} y1={80} x2={14} y2={80} />
          <L x1={14} y1={40} x2={14} y2={50} />
          <L x1={14} y1={70} x2={14} y2={80} />
          <rect x={4} y={50} width={20} height={20} {...s} fill="#fff" />
          {/* 주접점 a (1-2), 보조 a (13-14) */}
          {[40, 80].map((x) => (
            <g key={x}>
              <L x1={x} y1={0} x2={x} y2={48} />
              <L x1={x} y1={72} x2={x} y2={120} />
              <L x1={x} y1={72} x2={x - 10} y2={c.properties.energized ? 48 : 52} />
            </g>
          ))}
          {/* 보조 b (21-22) */}
          <L x1={120} y1={40} x2={104} y2={40} />
          <L x1={104} y1={40} x2={104} y2={52} />
          <L x1={120} y1={80} x2={104} y2={80} />
          <L x1={104} y1={80} x2={104} y2={68} />
          <L x1={104} y1={68} x2={c.properties.energized ? 96 : 108} y2={50} />
          <line x1={24} y1={60} x2={100} y2={60} stroke={INK} strokeWidth={1} strokeDasharray="3 3" />
          <UText x={60} y={100} rot={rot} size={10} fill={INK}>
            {c.id || "MC"}
          </UText>
        </g>
      );
    case "thermalRelay":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          {/* 주회로 히터 */}
          <L x1={20} y1={0} x2={20} y2={28} />
          <path d="M20 28 h-8 v12 h16 v12 h-8" {...s} />
          <L x1={20} y1={52} x2={20} y2={80} />
          {/* 95-96 b접점 */}
          <L x1={60} y1={0} x2={60} y2={30} />
          <L x1={60} y1={50} x2={60} y2={80} />
          <L x1={60} y1={50} x2={c.properties.tripped ? 50 : 66} y2={30} />
          <line x1={28} y1={40} x2={56} y2={40} stroke={INK} strokeWidth={1} strokeDasharray="3 3" />
          <UText x={40} y={72} rot={rot} size={8} fill={INK}>
            THR
          </UText>
        </g>
      );
    case "servo":
      return (
        <g>
          <rect x={0} y={0} width={100} height={80} fill="transparent" />
          <L x1={0} y1={20} x2={30} y2={20} />
          <L x1={0} y1={40} x2={30} y2={40} />
          <L x1={0} y1={60} x2={30} y2={60} />
          <rect x={30} y={8} width={64} height={64} {...s} fill="#fff" />
          <circle cx={62} cy={36} r={14} {...s} />
          <UText x={62} y={36} rot={rot} size={14} fill={INK}>
            M
          </UText>
          <UText x={62} y={62} rot={rot} size={9} fill={INK}>
            SERVO
          </UText>
        </g>
      );
    case "terminalBlock":
      return (
        <g>
          <rect x={0} y={0} width={80} height={80} fill="transparent" />
          {/* 단자대 외곽 프레임 (KS C IEC 60617 단자 스트립) */}
          <rect x={22} y={6} width={36} height={68} {...s} fill="#fff" />
          <line x1={22} y1={40} x2={58} y2={40} {...s} strokeWidth={1.2} />
          {/* 1번 극 (+): IN+ ↔ OUT+ */}
          <L x1={0} y1={20} x2={35} y2={20} />
          <L x1={45} y1={20} x2={80} y2={20} />
          <circle cx={40} cy={20} r={5} {...s} fill="#fff" />
          {/* 2번 극 (−): IN- ↔ OUT- */}
          <L x1={0} y1={60} x2={35} y2={60} />
          <L x1={45} y1={60} x2={80} y2={60} />
          <circle cx={40} cy={60} r={5} {...s} fill="#fff" />
          <UText x={12} y={12} rot={rot} size={7.5} fill={INK}>
            IN+
          </UText>
          <UText x={68} y={12} rot={rot} size={7.5} fill={INK}>
            OUT+
          </UText>
          <UText x={12} y={70} rot={rot} size={7.5} fill={INK}>
            IN−
          </UText>
          <UText x={68} y={70} rot={rot} size={7.5} fill={INK}>
            OUT−
          </UText>
        </g>
      );
    case "arduinoUno": {
      const topPins = [
        ["D13", 20], ["D12", 40], ["D11", 60], ["D10", 80], ["D9", 100], ["D8", 120],
        ["D7", 140], ["D6", 160], ["D5", 180], ["D4", 200], ["D3", 220], ["D2", 240], ["D0", 260],
      ] as const;
      const botPins = [
        ["3.3V", 40], ["5V", 80], ["GND", 120],
        ["A0", 160], ["A1", 180], ["A2", 200], ["A3", 220], ["A4", 240], ["A5", 260],
      ] as const;
      return (
        <g>
          <rect x={8} y={10} width={264} height={100} {...s} fill="#fff" />
          <UText x={140} y={54} rot={rot} size={13} fill={INK}>
            MCU : ARDUINO UNO R3
          </UText>
          <UText x={140} y={70} rot={rot} size={9} fill={INK}>
            5V / 3.3V · ATmega328P
          </UText>
          {topPins.map(([lbl, px]) => (
            <g key={lbl}>
              <L x1={px} y1={0} x2={px} y2={10} />
              <UText x={px} y={22} rot={rot} size={7} fill={INK}>
                {lbl}
              </UText>
            </g>
          ))}
          {botPins.map(([lbl, px]) => (
            <g key={lbl}>
              <L x1={px} y1={110} x2={px} y2={120} />
              <UText x={px} y={98} rot={rot} size={7} fill={INK}>
                {lbl}
              </UText>
            </g>
          ))}
        </g>
      );
    }
    case "mfrc522": {
      const pins = [
        ["SDA", 20], ["SCK", 40], ["MOSI", 60], ["MISO", 80],
        ["IRQ", 100], ["GND", 120], ["RST", 140], ["3.3V", 160],
      ] as const;
      return (
        <g>
          <rect x={8} y={6} width={184} height={84} {...s} fill="#fff" />
          <UText x={100} y={36} rot={rot} size={11} fill={INK}>
            RFID : MFRC522 (3.3V SPI)
          </UText>
          {pins.map(([lbl, px]) => (
            <g key={lbl}>
              <L x1={px} y1={90} x2={px} y2={100} />
              <UText x={px} y={78} rot={rot} size={6.5} fill={INK}>
                {lbl}
              </UText>
            </g>
          ))}
        </g>
      );
    }
    case "keypad4x4": {
      const pins = [
        ["R1", 20], ["R2", 40], ["R3", 60], ["R4", 80],
        ["C1", 100], ["C2", 120], ["C3", 140], ["C4", 160],
      ] as const;
      return (
        <g>
          <rect x={10} y={8} width={160} height={158} {...s} fill="#fff" />
          <UText x={90} y={76} rot={rot} size={12} fill={INK}>
            4×4 KEYPAD
          </UText>
          <UText x={90} y={96} rot={rot} size={9} fill={INK}>
            MATRIX (16 KEYS)
          </UText>
          {pins.map(([lbl, px]) => (
            <g key={lbl}>
              <L x1={px} y1={166} x2={px} y2={180} />
              <UText x={px} y={156} rot={rot} size={7.5} fill={INK}>
                {lbl}
              </UText>
            </g>
          ))}
        </g>
      );
    }
    case "lcd1602": {
      const pins = [
        ["GND", 20], ["VCC", 40], ["SDA", 60], ["SCL", 80],
      ] as const;
      return (
        <g>
          <rect x={14} y={6} width={180} height={88} {...s} fill="#fff" />
          <rect x={54} y={24} width={126} height={52} {...s} strokeWidth={1.2} />
          <UText x={117} y={42} rot={rot} size={9.5} fill={INK}>
            16×2 I2C LCD
          </UText>
          <UText x={117} y={58} rot={rot} size={8} fill={INK}>
            {c.properties.line1.slice(0, 14)}
          </UText>
          {pins.map(([lbl, py]) => (
            <g key={lbl}>
              <L x1={0} y1={py} x2={14} y2={py} />
              <UText x={34} y={py} rot={rot} size={7.5} fill={INK}>
                {lbl}
              </UText>
            </g>
          ))}
        </g>
      );
    }
  }
}

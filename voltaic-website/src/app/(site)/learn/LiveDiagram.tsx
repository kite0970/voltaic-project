"use client";

import { useMemo } from "react";
import { v } from "../../design/kit";
import { KIND_NAME, termAt, type DPart, type DResult, type Diagram } from "./diagrams";

type Pt = [number, number];
type Seg = { a: Pt; b: Pt; i: number };

const same = (p: Pt, q: Pt) => p[0] === q[0] && p[1] === q[1];

/** 전선을 겹치는 토막끼리 합쳐서, 토막마다 실제로 흐르는 전류를 구한다 (갈림길에서는 더해진다). */
function segments(d: Diagram, r: DResult): Seg[] {
  const map = new Map<string, Seg>();
  for (const w of d.wires) {
    const pa = d.parts.find((p) => p.id === w.a[0])!;
    const pb = d.parts.find((p) => p.id === w.b[0])!;
    const pts: Pt[] = [termAt(pa, w.a[1]), ...w.via, termAt(pb, w.b[1])];
    const I = r.wireI[w.id] ?? 0;
    for (let k = 0; k < pts.length - 1; k++) {
      let a = pts[k];
      let b = pts[k + 1];
      if (same(a, b)) continue;
      let s = 1;
      if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) {
        [a, b] = [b, a];
        s = -1;
      }
      const key = `${a}|${b}`;
      const seg = map.get(key) ?? { a, b, i: 0 };
      seg.i += s * I;
      map.set(key, seg);
    }
  }
  return [...map.values()];
}

/** 세 갈래 이상 만나는 곳에 까만 점(●)을 찍는다 */
function junctions(segs: Seg[]): Pt[] {
  const count = new Map<string, number>();
  for (const s of segs) for (const p of [s.a, s.b]) count.set(`${p}`, (count.get(`${p}`) ?? 0) + 1);
  return [...count.entries()].filter(([, n]) => n >= 3).map(([k]) => k.split(",").map(Number) as Pt);
}

const ON = 1e-4;

/** 전류 점: 전류가 많을수록 빠르게, 방향은 실제 흐름 방향으로 */
function Dots({ seg }: { seg: Seg }) {
  const I = Math.abs(seg.i);
  if (I < ON) return null;
  const [from, to] = seg.i > 0 ? [seg.a, seg.b] : [seg.b, seg.a];
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const speed = Math.min(240, 40 + 1400 * I);
  const n = Math.max(1, Math.floor(len / 20));
  const dur = len / speed;
  const path = `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return (
    <g key={`${path}-${Math.round(speed)}`}>
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} r={3.2} fill={v("flow")} stroke={v("flow-ink")} strokeWidth={0.8}>
          <animateMotion dur={`${dur.toFixed(3)}s`} begin={`-${((k * dur) / n).toFixed(3)}s`} repeatCount="indefinite" path={path} />
        </circle>
      ))}
    </g>
  );
}

export function Symbol({ p, closed, bright }: { p: DPart; closed: boolean; bright: number }) {
  const rot = (p.v ? 90 : 0) + (p.flip ? 180 : 0);
  const st = { stroke: v("ink"), strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${rot})`}>
      {p.kind === "battery" && (
        <g {...st}>
          <path d="M-32 0 H-5 M5 0 H32" />
          <path d="M-5 -7 V7" strokeWidth={5} strokeLinecap="butt" />
          <path d="M5 -15 V15" />
        </g>
      )}
      {p.kind === "switch" && (
        <g {...st}>
          <path d="M-32 0 H-13 M13 0 H32" />
          <g transform="translate(-12 0)">
            <line x1={0} y1={0} x2={25} y2={0} style={{ transform: `rotate(${closed ? 0 : -32}deg)`, transition: "transform 160ms ease-out" }} strokeWidth={2.5} />
          </g>
          <circle cx={-12} cy={0} r={3} fill={v("surface")} />
          <circle cx={12} cy={0} r={3} fill={v("surface")} />
        </g>
      )}
      {p.kind === "push" && (
        <g {...st}>
          <path d="M-32 0 H-13 M13 0 H32" />
          <g style={{ transform: `translateY(${closed ? 0 : -9}px)`, transition: "transform 120ms ease-out" }}>
            <path d="M-15 0 H15" strokeWidth={2.5} />
            <path d="M0 0 V-14 M-7 -14 H7" />
          </g>
          <circle cx={-12} cy={0} r={3} fill={v("surface")} />
          <circle cx={12} cy={0} r={3} fill={v("surface")} />
        </g>
      )}
      {p.kind === "lamp" && (
        <g>
          {bright > 0.05 && <circle r={14 + 22 * Math.min(1, bright)} fill="url(#ld-glow)" />}
          <g {...st}>
            <path d="M-32 0 H-13 M13 0 H32" />
            <circle r={13} fill={bright > 0.05 ? `color-mix(in srgb, ${v("flow")} ${Math.round(30 + 60 * Math.min(1, bright))}%, white)` : v("surface")} />
            <path d="M-9 -9 L9 9 M9 -9 L-9 9" strokeWidth={1.5} />
          </g>
        </g>
      )}
      {p.kind === "led" && (
        <g>
          {bright > 0.05 && <circle r={12 + 18 * Math.min(1, bright)} fill="url(#ld-glow-red)" />}
          <g {...st}>
            <path d="M-32 0 H-9 M9 0 H32" />
            <path d="M-9 -10 V10 L9 0 Z" fill={bright > 0.05 ? "#ff5a5a" : v("surface")} />
            <path d="M9 -10 V10" />
          </g>
        </g>
      )}
      {p.kind === "resistor" && <path {...st} d="M-32 0 H-21 L-17 -8 L-10 8 L-3 -8 L4 8 L11 -8 L17 8 L21 0 H32" />}
      {p.kind === "toggle" && (
        <g {...st}>
          <path d="M-32 0 H-13 M13 0 H32 M-12 0 L10 -12" />
          <circle cx={-12} cy={0} r={3} fill={v("surface")} />
          <circle cx={12} cy={0} r={3} fill={v("surface")} />
        </g>
      )}
      {p.kind === "pot" && (
        <g {...st}>
          <path d="M-32 0 H-21 L-17 -8 L-10 8 L-3 -8 L4 8 L11 -8 L17 8 L21 0 H32" />
          <path d="M-14 14 L14 -14 M14 -14 L6 -13 M14 -14 L13 -6" strokeWidth={1.6} />
        </g>
      )}
      {p.kind === "fuse" && (
        <g {...st}>
          <path d="M-32 0 H32" />
          <rect x={-16} y={-7} width={32} height={14} fill="none" />
        </g>
      )}
      {p.kind === "diode" && (
        <g {...st}>
          <path d="M-32 0 H-9 M9 0 H32" />
          <path d="M-9 -10 V10 L9 0 Z" fill={v("surface")} />
          <path d="M9 -10 V10" />
        </g>
      )}
      {p.kind === "ground" && (
        <g {...st}>
          <path d="M-32 0 H0 M0 -14 V14 M7 -9 V9 M14 -4 V4" />
        </g>
      )}
      {p.kind === "buzzer" && (
        <g {...st}>
          <path d="M-32 0 H-10 M10 0 H32 M-10 0 V-6 M10 0 V-6" />
          <path d="M-14 -6 H14 A14 14 0 0 0 -14 -6 Z" fill={bright > 0.05 ? v("primary-soft") : v("surface")} />
        </g>
      )}
      {(p.kind === "voltmeter" || p.kind === "ammeter") && (
        <g {...st}>
          <path d="M-32 0 H-13 M13 0 H32" />
          <circle r={13} fill={v("surface")} />
          <text x={0} y={5} textAnchor="middle" fontSize={14} fontWeight={800} fill={v("ink")} stroke="none" transform={`rotate(${-((p.v ? 90 : 0) + (p.flip ? 180 : 0))})`}>
            {p.kind === "voltmeter" ? "V" : "A"}
          </text>
        </g>
      )}
      {p.kind === "motor" && (
        <g {...st}>
          <path d="M-32 0 H-13 M13 0 H32" />
          <circle r={13} fill={bright > 0.05 ? v("primary-soft") : v("surface")} />
          <text x={0} y={5} textAnchor="middle" fontSize={14} fontWeight={800} fill={v("ink")} stroke="none" transform={`rotate(${-((p.v ? 90 : 0) + (p.flip ? 180 : 0))})`}>
            M
          </text>
        </g>
      )}
    </g>
  );
}

function Label({ p }: { p: DPart }) {
  const [dx, dy, anchor] = p.label ?? [0, -22, "middle"];
  const extra = p.kind === "resistor" ? ` ${p.ohms ?? 470}Ω` : p.kind === "battery" ? " 9V" : "";
  return (
    <text x={p.x + dx} y={p.y + dy} textAnchor={anchor} fontSize={12.5} fontWeight={700} fill={v("ink")}>
      {KIND_NAME[p.kind]}{" "}
      <tspan className="num" fontWeight={500} fill={v("ink-3")}>
        {p.code}
        {extra}
      </tspan>
    </text>
  );
}

/** 건전지 + 쪽 표시 */
function PlusMark({ p }: { p: DPart }) {
  const [bx, by] = termAt(p, "b");
  const ux = Math.sign(bx - p.x);
  const uy = Math.sign(by - p.y);
  const x = p.x + ux * 13 + (uy ? 14 : 0);
  const y = p.y + uy * 13 + (ux ? -14 : 0) + 4;
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={13} fontWeight={800} fill={v("danger-ink")}>
      +
    </text>
  );
}

export function LiveDiagram({
  d,
  r,
  on,
  onToggle,
  onPress,
}: {
  d: Diagram;
  r: DResult;
  on: Record<string, boolean>;
  onToggle(id: string): void;
  onPress(id: string, down: boolean): void;
}) {
  const segs = useMemo(() => segments(d, r), [d, r]);
  const dots = useMemo(() => junctions(segs), [segs]);
  return (
    <svg viewBox="-70 16 660 296" className="block h-auto w-full select-none" role="img" aria-label={`${d.title} 회로도`}>
      <defs>
        <radialGradient id="ld-glow">
          <stop offset="0%" stopColor={v("flow")} stopOpacity={0.55} />
          <stop offset="100%" stopColor={v("flow")} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="ld-glow-red">
          <stop offset="0%" stopColor="#ff4d4d" stopOpacity={0.5} />
          <stop offset="100%" stopColor="#ff4d4d" stopOpacity={0} />
        </radialGradient>
      </defs>
      {segs.map((s) => {
        const live = Math.abs(s.i) >= ON;
        return (
          <line
            key={`${s.a}|${s.b}`}
            x1={s.a[0]}
            y1={s.a[1]}
            x2={s.b[0]}
            y2={s.b[1]}
            stroke={live ? v("wire-done") : v("ink")}
            strokeWidth={live ? 2.75 : 2}
            strokeLinecap="round"
            style={{ transition: "stroke 200ms" }}
          />
        );
      })}
      {dots.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={4.5} fill={v("ink")} />
      ))}
      {d.parts.map((p) => (
        <Symbol key={p.id} p={p} closed={!!on[p.id]} bright={r.bright[p.id] ?? 0} />
      ))}
      {segs.map((s) => (
        <Dots key={`d-${s.a}|${s.b}`} seg={s} />
      ))}
      {d.parts.map((p) => (
        <Label key={`l-${p.id}`} p={p} />
      ))}
      {d.parts.filter((p) => p.kind === "battery").map((p) => (
        <PlusMark key={`plus-${p.id}`} p={p} />
      ))}
      {d.parts
        .filter((p) => p.kind === "switch" || p.kind === "push")
        .map((p) => {
          const push = p.kind === "push";
          const name = `${p.code} ${KIND_NAME[p.kind]}`;
          const w = p.v ? 48 : 72;
          const h = p.v ? 72 : 52;
          return (
            <g
              key={`hit-${p.id}`}
              role="button"
              tabIndex={0}
              aria-pressed={!!on[p.id]}
              aria-label={push ? `${name} 누르기` : `${name} ${on[p.id] ? "열기" : "닫기"}`}
              className="group cursor-pointer outline-none"
              onClick={push ? undefined : () => onToggle(p.id)}
              onPointerDown={push ? (e) => (e.currentTarget.setPointerCapture(e.pointerId), onPress(p.id, true)) : undefined}
              onPointerUp={push ? () => onPress(p.id, false) : undefined}
              onPointerCancel={push ? () => onPress(p.id, false) : undefined}
              onKeyDown={(e) => {
                if (e.key !== " " && e.key !== "Enter") return;
                e.preventDefault();
                if (push) onPress(p.id, true);
                else if (!e.repeat) onToggle(p.id);
              }}
              onKeyUp={push ? (e) => (e.key === " " || e.key === "Enter") && onPress(p.id, false) : undefined}
            >
              <rect
                x={p.x - w / 2}
                y={p.y - h / 2 - (p.v ? 0 : 6)}
                width={w}
                height={h}
                rx={6}
                fill={v("primary")}
                className="opacity-0 transition-opacity group-hover:opacity-[0.07] group-focus-visible:opacity-[0.1]"
                stroke={v("primary")}
                strokeDasharray="4 3"
                strokeOpacity={0}
              />
              <rect x={p.x - w / 2} y={p.y - h / 2 - (p.v ? 0 : 6)} width={w} height={h} rx={6} fill="none" stroke={v("primary")} strokeWidth={1.5} className="opacity-0 group-focus-visible:opacity-100" />
            </g>
          );
        })}
    </svg>
  );
}

/** 기호 하나만 작게 그린다 (기호 표) */
export function Glyph({ kind, size = 96 }: { kind: DPart["kind"]; size?: number }) {
  const p: DPart = { id: "g", kind, code: "", x: 0, y: 0, flip: kind === "battery" };
  return (
    <svg viewBox="-40 -24 80 48" width={size} height={size * 0.6} aria-hidden>
      <Symbol p={p} closed={kind === "push" ? false : true} bright={0} />
    </svg>
  );
}

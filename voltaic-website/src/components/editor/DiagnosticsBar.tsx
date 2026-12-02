"use client";

import { useState } from "react";
import { suggestLedResistor } from "@/lib/circuit/advice";
import type { Diagnostic, SimulationResult } from "@/lib/circuit/simulate";
import { FRIENDLY, PRECISE, fmtOhm } from "@/lib/format";
import { useEditor } from "@/store/editor";

const OK_MESSAGE = "✨ 회로 상태 정상 (안정적인 전류 흐름 유지 중)";

const DOT = {
  ok: "bg-emerald-500 animate-pulse",
  info: "bg-slate-400",
  warning: "bg-amber-500 animate-pulse",
  error: "bg-red-500 animate-pulse",
} as const;

const TONE = {
  ok: "bg-emerald-50 border-emerald-300 text-emerald-800",
  info: "bg-slate-50 border-slate-200 text-slate-700",
  warning: "bg-amber-50 border-amber-300 text-amber-900",
  error: "bg-red-50 border-red-300 text-red-700",
} as const;

export type Quantity = "V" | "I" | "R" | "P";

/** highlight: 수업에서 지금 배우는 수치를 반짝여 보여준다 */
export function DiagnosticsBar({ result, highlight, friendly }: { result: SimulationResult; highlight?: Quantity; friendly?: boolean }) {
  const fmt = friendly ? FRIENDLY : PRECISE;
  const [showAll, setShowAll] = useState(false);
  const [formula, setFormula] = useState<Quantity | null>(null);
  const empty = useEditor((s) => s.doc.components.length === 0);
  const { summary, diagnostics, status } = result;
  // 아직 연결 중일 뿐인 상태를 빨간 오류로 겁주지 않는다
  const building = diagnostics.length > 0 && diagnostics.every((d) => d.code === "unconnected" || d.level === "info");
  const top = building ? undefined : diagnostics[0];
  const tone = empty || building ? "info" : status;
  const values: Record<Quantity, string> = {
    V: fmt.V(summary.voltage),
    I: fmt.I(summary.current),
    R: fmt.R(summary.resistance),
    P: fmt.P(summary.power),
  };

  return (
    <div className="relative z-10 shrink-0 px-5 pb-4 pt-1">
      <footer className="flex items-stretch gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_8px_30px_rgba(15,23,42,0.14)]">
        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(FORMULAS) as Quantity[]).map((q) => (
            <div key={q} className="relative">
              <Metric
                quantity={q}
                value={values[q]}
                onInfo={() => setFormula(formula === q ? null : q)}
                active={formula === q}
                highlight={highlight === q}
              />
              {formula === q && (
                <Popover onClose={() => setFormula(null)} className="left-0 w-80">
                  <FormulaCard quantity={q} summary={summary} fmt={fmt} />
                </Popover>
              )}
            </div>
          ))}
        </div>

        <div className={`relative flex min-w-0 flex-1 flex-col justify-center rounded-xl border-2 px-5 py-2.5 ${TONE[tone]}`}>
          <span className="mb-1 flex items-center gap-1.5 text-xs font-bold opacity-75">
            <span className={`h-2.5 w-2.5 rounded-full ${DOT[tone]}`} />
            실시간 회로 진단
          </span>
          <div className="flex items-center gap-2 text-base font-extrabold">
            <span className="truncate">
              {empty
                ? "부품을 놓으면 바로 계산을 시작해요"
                : building
                  ? "🔧 만드는 중이에요 — 가이드를 따라 단자를 이어 보세요"
                  : (top?.message ?? OK_MESSAGE)}
            </span>
            {top && <FixAction diagnostic={top} />}
            {!building && diagnostics.length > 1 && (
              <button onClick={() => setShowAll((v) => !v)} className="shrink-0 text-xs font-bold underline underline-offset-2">
                +{diagnostics.length - 1}개 더
              </button>
            )}
          </div>
          {showAll && (
            <Popover onClose={() => setShowAll(false)} className="right-0 w-[28rem]">
              <h4 className="mb-2 text-xs font-bold text-slate-400">진단 목록</h4>
              <ul className="flex flex-col gap-1.5">
                {diagnostics.map((d, i) => (
                  <li key={i} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${TONE[d.level]}`}>
                    <span className="flex-1">{d.message}</span>
                    <FixAction diagnostic={d} />
                  </li>
                ))}
              </ul>
            </Popover>
          )}
        </div>
      </footer>
    </div>
  );
}

/** 진단에 바로 적용할 수 있는 해결 버튼 */
export function FixAction({ diagnostic }: { diagnostic: Diagnostic }) {
  const doc = useEditor((s) => s.doc);
  const { insertProtectionResistor, setProps } = useEditor.getState();
  const id = diagnostic.componentIds[0];
  const target = doc.components.find((c) => c.id === id);
  if (!target) return null;

  if ((diagnostic.code === "led-burnout" || diagnostic.code === "led-overcurrent") && target.type === "led") {
    const supply = Math.max(...doc.components.map((c) => (c.type === "battery" ? c.properties.voltage : 0)));
    const ohms = suggestLedResistor(supply, target.properties.color);
    if (!ohms) return null;
    return <FixButton onClick={() => insertProtectionResistor(id, ohms)}>🛡 {fmtOhm(ohms)} 보호 저항 추가</FixButton>;
  }

  if (diagnostic.code === "fuse-blown" && target.type === "fuse") {
    return <FixButton onClick={() => setProps(id, { blown: false })}>🔧 퓨즈 교체</FixButton>;
  }

  if (diagnostic.code === "led-reversed" || diagnostic.code === "buzzer-reversed" || diagnostic.code === "diode-reversed") {
    return <FixButton onClick={() => useEditor.getState().flipPolarity(id)}>⇄ 방향 뒤집기</FixButton>;
  }

  return null;
}

function FixButton({ onClick, children }: { onClick(): void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="shrink-0 rounded-lg bg-[#1E3A8A] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#0F172A]"
    >
      {children}
    </button>
  );
}

const FORMULAS: Record<Quantity, { name: string; unit: string; color: string; formula: string; meaning: string; analogy: string }> = {
  V: {
    name: "전압",
    unit: "V (볼트)",
    color: "#d97706",
    formula: "V = I × R",
    meaning: "전압은 전류에 저항을 곱해서 구해요.",
    analogy: "물로 비유하면 전기를 미는 수압이에요.",
  },
  I: {
    name: "전류",
    unit: "A (암페어), 1A = 1000mA",
    color: "#1e3a8a",
    formula: "I = V ÷ R",
    meaning: "전류는 전압을 저항으로 나눠서 구해요. 저항이 2배면 전류는 절반!",
    analogy: "물로 비유하면 흐르는 물의 양이에요.",
  },
  R: {
    name: "저항",
    unit: "Ω (옴), 1kΩ = 1000Ω",
    color: "#7c3aed",
    formula: "R = V ÷ I",
    meaning: "저항은 전압을 전류로 나눠서 구해요. 회로 전체가 전기를 막는 정도예요.",
    analogy: "물로 비유하면 파이프가 좁은 정도예요.",
  },
  P: {
    name: "소비전력",
    unit: "W (와트), 1W = 1000mW",
    color: "#059669",
    formula: "P = V × I",
    meaning: "전력은 전압과 전류를 곱해서 구해요. 클수록 배터리가 빨리 닳고 부품이 뜨거워져요.",
    analogy: "물로 비유하면 물레방아를 돌리는 힘이에요.",
  },
};

function Metric({
  quantity,
  value,
  onInfo,
  active,
  highlight,
}: {
  quantity: Quantity;
  value: string;
  onInfo(): void;
  active: boolean;
  highlight: boolean;
}) {
  const f = FORMULAS[quantity];
  return (
    <div className={`min-w-[8.5rem] rounded-xl px-3.5 py-2.5 ${highlight ? "recommend bg-amber-50 ring-2 ring-amber-400" : "bg-slate-50"}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <span className="h-2 w-2 rounded-full" style={{ background: f.color }} />
          {f.name} ({quantity})
        </span>
        <button
          onClick={onInfo}
          aria-label={`${f.name} 구하는 공식`}
          title={`${f.name} 구하는 공식`}
          className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black transition ${
            active ? "bg-[#1E3A8A] text-white" : "bg-[#1E3A8A]/10 text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
          }`}
        >
          !
        </button>
      </div>
      <span className="font-mono text-xl font-black" style={{ color: f.color }}>
        {value}
      </span>
    </div>
  );
}

function Popover({ onClose, className, children }: { onClose(): void; className: string; children: React.ReactNode }) {
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className={`absolute bottom-full z-40 mb-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl ${className}`}>
        {children}
      </div>
    </>
  );
}

function FormulaCard({ quantity, summary, fmt }: { quantity: Quantity; summary: SimulationResult["summary"]; fmt: typeof PRECISE }) {
  const f = FORMULAS[quantity];
  const { voltage: V, current: I, resistance: R } = summary;
  const closed = I > 1e-6 && Number.isFinite(R);
  const worked: Record<Quantity, string> = {
    V: `${fmt.I(I)} × ${fmt.R(R)} = ${fmt.V(V)}`,
    I: `${fmt.V(V)} ÷ ${fmt.R(R)} = ${fmt.I(I)}`,
    R: `${fmt.V(V)} ÷ ${fmt.I(I)} = ${fmt.R(R)}`,
    P: `${fmt.V(V)} × ${fmt.I(I)} = ${fmt.P(V * I)}`,
  };
  return (
    <div className="text-sm text-slate-700">
      <h4 className="mb-2 font-extrabold text-[#0F172A]">
        {f.name}({quantity}) 구하는 공식
      </h4>
      <div className="mb-3 rounded-xl py-3 text-center font-mono text-2xl font-black text-white" style={{ background: f.color }}>
        {f.formula}
      </div>
      <p className="text-xs leading-relaxed text-slate-600">{f.meaning}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">💧 {f.analogy}</p>
      <div className="mt-3 rounded-xl bg-slate-50 p-3 font-mono text-xs leading-6">
        {closed ? (
          <>
            <span className="font-sans font-bold text-slate-400">지금 회로에 대입하면</span>
            <br />
            {worked[quantity]}
          </>
        ) : (
          <span className="font-sans text-slate-500">회로가 완성되면 실제 숫자를 넣어 계산해 보여드려요.</span>
        )}
      </div>
      <p className="mt-2 text-[11px] text-slate-400">단위: {f.unit}</p>
    </div>
  );
}

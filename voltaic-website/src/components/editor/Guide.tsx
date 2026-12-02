"use client";

import { useState } from "react";
import { COACH_STEPS, type CoachAction, type CoachState } from "@/lib/coach";
import { BOARD } from "@/lib/editor/geometry";
import { useEditor } from "@/store/editor";

const TONE = {
  todo: { ring: "border-[#1E3A8A]", badge: "bg-[#1E3A8A]", action: "bg-[#1E3A8A] hover:bg-[#0F172A]" },
  problem: { ring: "border-amber-400", badge: "bg-amber-500", action: "bg-amber-500 hover:bg-amber-600" },
  success: { ring: "border-emerald-400", badge: "bg-emerald-500", action: "bg-emerald-600 hover:bg-emerald-700" },
} as const;

/** 캔버스 왼쪽 위의 단계별 가이드 */
export function Guide({ state }: { state: CoachState }) {
  const [open, setOpen] = useState(true);
  const tone = TONE[state.tone];

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute left-5 top-5 z-20 flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-bold text-white shadow-lg"
      >
        🧭 가이드 {state.step + 1}/{COACH_STEPS.length} 열기
      </button>
    );
  }

  return (
    <div
      className={`absolute left-5 top-5 z-20 w-80 rounded-2xl border-2 bg-white/95 p-4 shadow-xl backdrop-blur ${tone.ring}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">🧭 만들기 가이드</span>
        <button onClick={() => setOpen(false)} className="text-xs font-bold text-slate-400 hover:text-slate-700">
          접기
        </button>
      </div>

      <ol className="mb-3 flex items-center gap-1">
        {COACH_STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col items-center gap-1">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black transition ${
                i < state.step || (i === state.step && state.tone === "success")
                  ? "bg-emerald-500 text-white"
                  : i === state.step
                    ? `${tone.badge} text-white ring-4 ring-current/10`
                    : "bg-slate-100 text-slate-400"
              }`}
            >
              {i < state.step || (i === state.step && state.tone === "success") ? "✓" : i + 1}
            </span>
            <span className={`text-[9px] font-bold ${i === state.step ? "text-[#0F172A]" : "text-slate-400"}`}>{label}</span>
          </li>
        ))}
      </ol>

      <div key={state.title} className="toast-in">
        <h3 className="text-sm font-extrabold text-[#0F172A]">
          <span className="mr-1 text-slate-400">STEP {state.step + 1}.</span>
          {state.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{state.body}</p>
        {state.terminals.length > 0 && (
          <p className="mt-2 text-[11px] font-semibold text-[#1E3A8A]">👉 회로판에서 깜빡이는 ①② 단자를 순서대로 클릭하세요</p>
        )}
        {state.palette.length > 0 && !state.action && (
          <p className="mt-2 text-[11px] font-semibold text-[#1E3A8A]">👈 왼쪽 부품 상자에서 ‘추천’ 표시된 부품을 클릭하세요</p>
        )}
        {state.action && (
          <button
            onClick={() => runAction(state.action!)}
            className={`mt-3 w-full rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition ${tone.action}`}
          >
            {state.action.label}
          </button>
        )}
      </div>
    </div>
  );
}

function runAction(action: CoachAction) {
  const s = useEditor.getState();
  switch (action.kind) {
    case "add": {
      // 배터리와 출력 부품 사이에 놓아 전기가 지나가는 순서대로 보이게 한다
      const battery = s.doc.components.find((c) => c.type === "battery");
      const load = s.doc.components.find((c) => c.type === "led" || c.type === "dcMotor" || c.type === "buzzer" || c.type === "servo");
      const at: [number, number] =
        battery && load
          ? [(battery.x + load.x) / 2 + 2, Math.min(battery.y, load.y) - 3]
          : battery
            ? [battery.x + 10, battery.y - 4]
            : [BOARD.cols / 2, BOARD.rows / 2];
      const id = s.addComponent(action.type, at);
      if (id && action.props) useEditor.getState().setProps(id, action.props, false);
      break;
    }
    case "setProps":
      s.setProps(action.id, action.patch);
      break;
    case "protect":
      s.insertProtectionResistor(action.ledId, action.ohms);
      break;
    case "insert":
      s.insertSeries(action.id, action.wireId);
      break;
    case "flip":
      s.flipPolarity(action.id);
      break;
  }
}

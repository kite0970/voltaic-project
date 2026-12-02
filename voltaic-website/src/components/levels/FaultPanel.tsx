"use client";

import { useState } from "react";
import { POINTS } from "@/lib/curriculum";
import { FAULTS, type FaultProblem } from "@/lib/faults";
import { useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";

export const faultKey = (id: string) => `engineer:fault:${id}`;

/** 엔지니어 고장 찾기: 회로를 불러와 테스터기로 재고, 고장 난 부품을 고른다 */
export function FaultPanel() {
  const solved = useProfile((s) => s.solved);
  const [openId, setOpenId] = useState<string | null>(null);
  const done = FAULTS.filter((f) => solved[faultKey(f.id)]).length;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-black text-slate-500">고장 찾기 (문제당 {POINTS.fault}점)</span>
        <span className="text-[11px] font-bold text-slate-400">
          {done} / {FAULTS.length} 해결
        </span>
      </div>
      {FAULTS.map((f, i) => (
        <FaultCard key={f.id} fault={f} index={i} open={openId === f.id} onToggle={() => setOpenId(openId === f.id ? null : f.id)} />
      ))}
    </div>
  );
}

function FaultCard({ fault: f, index, open, onToggle }: { fault: FaultProblem; index: number; open: boolean; onToggle(): void }) {
  const solved = useProfile((s) => !!s.solved[faultKey(f.id)]);
  const award = useProfile((s) => s.award);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const ids = f
    .doc()
    .components.filter((c) => c.type !== "battery")
    .map((c) => c.id);
  const correct = picked === f.answer;

  const load = () => {
    const s = useEditor.getState();
    s.loadDoc(f.doc());
    s.toggleProbe(true);
    s.setProbeMode("V");
    setLoaded(true);
    setPicked(null);
  };

  return (
    <div className={`rounded-xl border p-3 ${solved ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}>
      <button onClick={onToggle} className="flex w-full items-start gap-2 text-left">
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-black ${solved ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"}`}
        >
          {solved ? "✓" : index + 1}
        </span>
        <span className="flex-1 text-xs font-extrabold text-[#0F172A]">{f.title}</span>
        <span className="text-xs text-slate-400">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-2">
          <p className="text-[11px] leading-relaxed text-slate-700">📋 {f.symptom}</p>
          <button onClick={load} className="rounded-lg bg-[#1E3A8A] py-1.5 text-[11px] font-bold text-white hover:bg-[#0F172A]">
            {loaded ? "회로 다시 불러오기" : "회로 불러오기 + 테스터기 켜기"}
          </button>
          {loaded && (
            <>
              <p className="text-[11px] font-bold text-slate-500">고장 난 부품은? (테스터로 재 보고 고르세요)</p>
              <div className="flex flex-wrap gap-1">
                {ids.map((id) => (
                  <button
                    key={id}
                    disabled={correct}
                    onClick={() => {
                      setPicked(id);
                      if (id === f.answer) award(faultKey(f.id), POINTS.fault);
                    }}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold ${
                      picked === id
                        ? id === f.answer
                          ? "border-emerald-400 bg-emerald-100 text-emerald-800"
                          : "border-red-300 bg-red-50 text-red-700"
                        : "border-slate-200 text-slate-700 hover:border-[#1E3A8A]"
                    }`}
                  >
                    {id}
                  </button>
                ))}
              </div>
              {picked && (
                <p
                  className={`rounded-lg px-2.5 py-2 text-[11px] leading-relaxed ${correct ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}
                >
                  {correct ? `정답 (+${POINTS.fault}점). ${f.why}` : `아니에요. 힌트: ${f.hint}`}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { POINTS } from "@/lib/curriculum";
import { type BuildLevel, buildBatch, buildById, buildKey } from "@/lib/practice";
import { BATCH_SIZE, useAutoRenew, useBatch, useBatches } from "@/store/batches";
import { emptyDoc, useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { useSession } from "@/store/session";
import { CircuitThumb } from "../community/CircuitThumb";

export const buildBatchKey = (level: BuildLevel) => `build:${level}`;

/** 연습: 수업과 원리는 같고 모양이 다른 회로를 직접 만들어 본다. 아래에 부품 상자가 붙는다 */
export function BuildPanel({ level, children }: { level: BuildLevel; children: React.ReactNode }) {
  const solved = useProfile((s) => s.solved);
  const active = useBatches((s) => s.activeBuild);
  const make = (round: number, previous: string[]) => buildBatch(level, useProfile.getState().solved, round, BATCH_SIZE[level], previous);
  const ids = useBatch(buildBatchKey(level), make);
  useAutoRenew(buildBatchKey(level), ids, (id) => !!solved[buildKey(level, id)], make);
  const items = ids.map((id) => buildById(id)).filter((b) => !!b);
  const pick = (id: string) => {
    useBatches.getState().setActiveBuild(id === active ? null : id);
    useSession.getState().end();
    if (id !== active) useEditor.getState().loadDoc(emptyDoc());
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-[11px] font-semibold leading-relaxed text-slate-500">수업에서 배운 원리 그대로, 모양만 다른 회로를 직접 만들어 봐요.</p>
      {items.map((b) => {
        const done = !!solved[buildKey(level, b.id)];
        const open = active === b.id;
        return (
          <div
            key={b.id}
            className={`rounded-2xl border-2 transition ${open ? "border-amber-400 bg-amber-50/60 shadow-md" : done ? "border-emerald-200 bg-white" : "border-slate-200 bg-white"}`}
          >
            <button onClick={() => pick(b.id)} className="flex w-full items-center gap-3 p-2.5 text-left">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg ${done ? "bg-emerald-100" : "bg-amber-100"}`}>
                {b.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10px] font-black text-amber-600">같은 원리 · {b.principle}</span>
                <span className="block truncate text-sm font-black text-[#0F172A]">{b.title}</span>
              </span>
              <span className="text-xs font-black">{done ? "⭐" : open ? "▴" : "도전"}</span>
            </button>
            {open && (
              <div className="flex flex-col gap-2 px-3 pb-3">
                <p className="text-[13px] font-bold leading-relaxed text-[#0F172A]">🎯 {b.goal}</p>
                <p className="rounded-xl bg-white px-3 py-2 text-[11px] font-semibold leading-relaxed text-slate-600">🔍 {b.twist}</p>
                <div className="rounded-xl border border-slate-200 bg-white p-2">
                  <span className="mb-1 block text-[10px] font-black text-slate-400">이런 모양이에요</span>
                  <CircuitThumb doc={b.solution()} className="h-24 w-full" />
                </div>
                {done ? (
                  <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">🎉 해냈어요! (+{POINTS.build}점)</p>
                ) : (
                  <button
                    onClick={() => useSession.getState().startFollow(b.title, b.solution())}
                    className="rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-bold text-slate-600 hover:border-amber-400"
                  >
                    모르겠어요 → 따라 만들기
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <button
        onClick={() => {
          useBatches.getState().renew(buildBatchKey(level), make);
          useBatches.getState().setActiveBuild(null);
        }}
        className="rounded-2xl bg-amber-400 py-2.5 text-sm font-black text-[#0F172A] shadow-sm transition hover:bg-amber-300 active:scale-[0.98]"
      >
        🔄 다른 문제 더 풀기
      </button>
      <p className="mt-3 px-1 text-xs font-black text-[#0F172A]">🧰 부품</p>
      {children}
    </div>
  );
}

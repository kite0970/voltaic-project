"use client";

import { useState } from "react";
import { PROJECTS } from "@/lib/projects";
import { useProgress } from "@/store/progress";
import { useDrawingViewer } from "./DrawingSheet";
import { PromotionCard } from "./Progression";

export const projectKey = (id: string) => `project:${id}`;

/** 메이커 실무 과제: 도면과 사양을 보고 직접 만들면 동작 시험으로 판정한다 */
export function ProjectsPanel() {
  const completed = useProgress((s) => s.completed);
  const show = useDrawingViewer((s) => s.show);
  const [open, setOpen] = useState<string | null>(null);
  const done = PROJECTS.filter((p) => completed[projectKey(p.id)]).length;

  return (
    <div className="flex flex-col gap-3">
      <PromotionCard compact />
      <div className="rounded-2xl bg-[#0F172A] p-4 text-white">
        <p className="text-[11px] font-bold text-slate-400">실무 과제 · 과제당 30점 · 전기기능사/산업기사 실기 수준</p>
        <p className="mt-1 text-2xl font-black">
          {done} <span className="text-base text-slate-400">/ {PROJECTS.length}</span>
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
          도면을 보고 직접 만들면 버튼·시간 동작까지 가상 시험해 자동으로 판정해요.
        </p>
      </div>
      {PROJECTS.map((p, i) => {
        const isDone = !!completed[projectKey(p.id)];
        const expanded = open === p.id;
        return (
          <div
            key={p.id}
            className={`rounded-xl border p-3 ${isDone ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}
          >
            <button onClick={() => setOpen(expanded ? null : p.id)} className="flex w-full items-start gap-2 text-left">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${isDone ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"}`}
              >
                {isDone ? "✓" : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold text-[#0F172A]">{p.title}</span>
                <span className="block text-[10px] font-semibold text-slate-400">{p.exam}</span>
              </span>
              <span className="text-xs text-slate-400">{expanded ? "▴" : "▾"}</span>
            </button>
            {expanded && (
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-2">
                <p className="text-[11px] leading-relaxed text-slate-700">{p.brief}</p>
                <ul className="flex flex-col gap-0.5">
                  {p.spec.map((s) => (
                    <li key={s} className="text-[11px] text-slate-600">
                      · {s}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() =>
                    show({
                      doc: p.drawing(),
                      no: `P-${String(i + 1).padStart(3, "0")}`,
                      title: p.title,
                      notes: isDone ? [p.point] : undefined,
                      openable: false,
                    })
                  }
                  className="rounded-lg bg-[#1E3A8A] py-1.5 text-[11px] font-bold text-white hover:bg-[#0F172A]"
                >
                  📐 도면 보기
                </button>
                {isDone && <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">📘 {p.point}</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

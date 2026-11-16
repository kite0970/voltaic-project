"use client";

import { useState } from "react";
import { DRAWINGS, type Drawing } from "@/lib/drawings";
import { DrawingSheet, useDrawingViewer } from "./DrawingSheet";

const CATEGORIES = ["전체", "시퀀스", "직류회로", "보호", "계측"] as const;

/** 도면 자료실: 실무·자격시험 기본 회로를 도면 양식으로 */
export function DrawingsPanel() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("전체");
  const show = useDrawingViewer((s) => s.show);
  const list = DRAWINGS.filter((d) => category === "전체" || d.category === category);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${category === c ? "bg-[#0F172A] text-white" : "bg-slate-100 text-slate-600 hover:text-slate-900"}`}
          >
            {c}
          </button>
        ))}
      </div>
      {list.map((d) => (
        <DrawingCard key={d.no} drawing={d} onOpen={() => show({ doc: d.doc(), no: d.no, title: d.title, notes: d.notes })} />
      ))}
    </div>
  );
}

function DrawingCard({ drawing: d, onOpen }: { drawing: Drawing; onOpen(): void }) {
  return (
    <button
      onClick={onOpen}
      className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition hover:border-[#1E3A8A]"
    >
      <DrawingSheet doc={d.doc()} no={d.no} title={d.title} className="h-32 w-full border-b border-slate-100" />
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-extrabold text-[#0F172A]">{d.title}</span>
        <span className="font-mono text-[10px] text-slate-400">
          {d.no} · {d.category}
        </span>
      </div>
    </button>
  );
}

"use client";

import { useState } from "react";
import { ExamParts } from "../../design/kit";

const PROBLEMS = Array.from({ length: 18 }, (_, i) => String(i + 1).padStart(2, "0"));

export default function ExamView() {
  const [no] = useState("01");
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-caption font-semibold text-ink-3">공개문제</span>
        {PROBLEMS.map((p) => {
          const ready = p === "01";
          return (
            <button
              key={p}
              disabled={!ready}
              aria-current={p === no ? "true" : undefined}
              title={ready ? `공개문제 ${p}번` : "준비 중이에요"}
              className={`num h-8 w-10 rounded-sm border text-caption font-semibold ${p === no ? "border-primary bg-primary text-white" : ready ? "border-line-strong bg-surface text-ink-2 hover:border-primary-hover" : "border-line bg-surface-sunken text-ink-disabled"}`}
            >
              {p}
            </button>
          );
        })}
        <span className="ml-1 text-caption text-ink-3">02~18번은 같은 화면으로 준비 중이에요</span>
      </div>
      <ExamParts timeline />
    </div>
  );
}

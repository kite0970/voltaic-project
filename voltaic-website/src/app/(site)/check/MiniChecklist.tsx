"use client";

import { sfx } from "../../design/sound";
import { CHECK_ITEMS } from "../flow";
import { progress, useProgress } from "../progress";

/** 작은 O/X 점검표. 5단계 동작 확인 화면 오른쪽에 둔다 */
export function MiniChecklist() {
  const p = useProgress();
  const done = CHECK_ITEMS.filter((c) => p.answers[c.id] === "o").length;
  return (
    <div className="rounded-md border border-line-strong bg-surface p-3">
      <p className="flex items-baseline justify-between text-caption font-bold text-ink-3">
        <span>전원 투입 전 점검</span>
        <span className="num text-ink">
          {done}/{CHECK_ITEMS.length}
        </span>
      </p>
      <ol className="mt-2 flex flex-col gap-1.5">
        {CHECK_ITEMS.map((c) => {
          const a = p.answers[c.id];
          return (
            <li key={c.id} className={`flex items-center gap-2 rounded-sm border px-2 py-1.5 ${a === "o" ? "border-ok bg-ok-soft" : a === "x" ? "border-danger bg-danger-soft" : "border-line"}`}>
              <span className="flex-1 text-caption font-semibold leading-5">{c.t}</span>
              <span className="flex gap-1" role="radiogroup" aria-label={c.t}>
                {(["o", "x"] as const).map((v2) => (
                  <button
                    key={v2}
                    type="button"
                    role="radio"
                    aria-checked={a === v2}
                    onClick={() => {
                      if (v2 === "o") sfx.ok();
                      else sfx.warn();
                      progress.answer(c.id, v2);
                    }}
                    className={`flex h-7 w-7 items-center justify-center rounded-sm border text-[14px] font-extrabold ${
                      a === v2 ? (v2 === "o" ? "border-ok bg-ok text-ink" : "border-danger bg-danger text-ink") : "border-line-strong bg-surface text-ink-3 hover:border-ink"
                    }`}
                  >
                    {v2 === "o" ? "O" : "X"}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

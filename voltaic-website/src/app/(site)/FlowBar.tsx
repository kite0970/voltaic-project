"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STEPS, isDone } from "./flow";
import { useProgress } from "./progress";

/** 단계 페이지 위에 붙는 얇은 줄: 지금 몇 단계인지, 다음은 어디인지 */
export function FlowBar() {
  const path = usePathname();
  const p = useProgress();
  const here = STEPS.findIndex((s) => path === s.href || path.startsWith(s.href + "/"));
  if (here < 0) return null;
  const step = STEPS[here];
  const next = STEPS[here + 1];
  const c = step.count(p);
  return (
    <div className="border-b border-line bg-surface-sunken">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-2 px-(--page-edge) py-2">
        <ol className="flex items-center gap-1 overflow-x-auto" aria-label="배우는 순서">
          {STEPS.map((s, i) => {
            const done = isDone(s, p);
            const cur = i === here;
            return (
              <li key={s.href} className="flex items-center gap-1">
                {i > 0 && <span className={`h-px w-4 ${i <= here ? "bg-primary" : "bg-line-strong"}`} />}
                <Link
                  href={s.href}
                  aria-current={cur ? "step" : undefined}
                  className={`flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-caption font-semibold transition ${
                    cur ? "bg-primary text-primary-ink" : done ? "text-ok-ink hover:bg-surface" : "text-ink-3 hover:bg-surface hover:text-ink"
                  }`}
                >
                  <span
                    className={`num flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                      cur ? "bg-primary-ink text-primary" : done ? "bg-ok text-white" : "ring-1 ring-line-strong"
                    }`}
                  >
                    {done && !cur ? "✓" : s.no}
                  </span>
                  <span className={cur ? "" : "hidden md:inline"}>{s.label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-caption">
          <span className="text-ink-3">{step.link.from}</span>
          <span className="text-ink-disabled">→</span>
          <b className="text-ink">{step.link.here}</b>
          <span className="text-ink-disabled">→</span>
          <span className="text-ink-3">{step.link.to}</span>
          <span className={`num ml-1 rounded-sm px-1.5 font-semibold ${c.done >= c.of ? "bg-ok-soft text-ok-ink" : "bg-primary-soft text-primary"}`}>
            {c.done}/{c.of}
          </span>
        </p>
        <div className="ml-auto">
          {next ? (
            <Link href={next.href} className="inline-flex h-8 items-center gap-1 rounded-sm px-2.5 text-caption font-semibold text-primary hover:bg-primary-soft">
              다음은 {next.no}단계 {next.label} →
            </Link>
          ) : (
            <Link href="/me" className="inline-flex h-8 items-center gap-1 rounded-sm px-2.5 text-caption font-semibold text-primary hover:bg-primary-soft">
              내 기록 보기 →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STEPS, isDone } from "./flow";
import { useProgress } from "./progress";

/** 단계 페이지 위 단계 표시줄: Volume. 1 선과 접점 스텝퍼. 끝낸 단계는 실선, 지금 단계는 레몬 단자, 남은 단계는 점선 */
export function FlowBar() {
  const path = usePathname();
  const p = useProgress();
  const here = STEPS.findIndex((s) => path === s.href || path.startsWith(s.href + "/"));
  if (here < 0) return null;
  const step = STEPS[here];
  const next = STEPS[here + 1];
  const c = step.count(p);
  return (
    <div className="border-b border-line bg-surface">
      <div className="mx-auto max-w-[1440px] px-(--page-edge)">
        <ol className="v1-stepper grid-cols-5 overflow-x-auto" aria-label="배우는 순서">
          {STEPS.map((s, i) => {
            const state = i === here ? "active" : isDone(s, p) || i < here ? "done" : "open";
            return (
              <li key={s.href} className="min-w-[150px]">
                <Link href={s.href} className="v1-step" data-state={state} aria-current={i === here ? "step" : undefined}>
                  <span className="v1-step-row">
                    <span className="v1-step-circle">{String(s.no).padStart(2, "0")}</span>
                    <span className="v1-step-trace" />
                  </span>
                  <span>
                    <span className="v1-step-title">{s.label}</span>
                    <span className="v1-step-desc">{s.desc}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="border-t border-line bg-surface-sunken">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-(--page-edge) py-3">
          <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-caption">
            <span className="v1-badge">
              STAGE {String(step.no).padStart(2, "0")} / {c.done >= c.of ? "DONE" : "ENERGIZED"}
            </span>
            <b className="text-body text-ink">{step.link.here}</b>
            <span className="num text-ink-3">
              {c.done}/{c.of}
            </span>
          </p>
          {next ? (
            <Link href={next.href} className="text-caption font-semibold text-ink underline decoration-dashed underline-offset-4 hover:decoration-solid">
              다음 단계는 {next.no}단계 {next.label}입니다 →
            </Link>
          ) : (
            <Link href="/me" className="text-caption font-semibold text-ink underline decoration-dashed underline-offset-4">
              마지막 단계입니다. 내 기록 보기 →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

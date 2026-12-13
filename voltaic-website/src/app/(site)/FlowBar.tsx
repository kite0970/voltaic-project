"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STEPS } from "./flow";
import { useProgress } from "./progress";

/** 단계 페이지 위 단계 표시줄: Volume. 1 선과 접점 스텝퍼. 끝낸 단계는 실선, 지금 단계는 레몬 단자, 남은 단계는 점선 */
export function FlowBar() {
  const path = usePathname();
  const p = useProgress();
  const here = STEPS.findIndex((s) => path === s.href || path.startsWith(s.href + "/"));
  if (here < 0) return null;
  const step = STEPS[here];
  // 학습(01~03) 페이지에만 보인다. 실전(04, 05)은 단계 안 진행 표시가 따로 있다
  if (step.group === "실전") return null;
  const next = STEPS[here + 1];
  const c = step.count(p);
  return (
    <div>
      <div className="v1-ground-light">
        <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 px-(--section-pad-x) py-3">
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

"use client";

import Link from "next/link";
import { btn } from "../design/kit";
import { sfx } from "../design/sound";
import { NEED_TEXT, met, type Tab } from "./SubNav";
import { useProgress } from "./progress";

/**
 * 한 페이지 안의 구역을 한 번에 하나씩 보여 준다 (스크롤로 이어 보지 않는다).
 * 작업 화면 아래에 Volume. 1 선과 접점 스텝퍼(점과 전선)로 순서를 알리고, 그 아래에 이전 단계와 다음 단계 버튼.
 * 앞 단계의 할 일을 마쳐야 다음 단계가 열린다. 다음으로 넘어가면 스크롤 없이 바로 작업 화면이 보인다.
 */
export function StepWizard({ steps, step, onStep, finish, children }: { steps: Tab[]; step: number; onStep(i: number): void; finish?: { href: string; label: string }; children: React.ReactNode }) {
  const p = useProgress();
  // i단계까지 열려 있는지: 0..i 단계의 조건을 모두 만족
  const open = (i: number) => steps.slice(0, i + 1).every((t) => met(t.need, p));
  const go = (i: number) => {
    sfx.click();
    onStep(i);
    window.scrollTo({ top: 0 });
  };
  const next = steps[step + 1];
  const nextOpen = next ? open(step + 1) : false;
  const blocker = (i: number) => steps.slice(0, i + 1).find((t) => !met(t.need, p))?.need;
  return (
    <div id="step-wizard">
      {children}
      <nav aria-label="이 페이지 순서" className="border-t border-line bg-surface">
        <ol className="v1-stepper overflow-x-auto" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(180px, 300px))`, paddingInline: "var(--section-pad-x)" }}>
          {steps.map((t, i) => {
            const can = open(i);
            const b = blocker(i);
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => can && i !== step && go(i)}
                  disabled={!can}
                  className={`v1-step w-full ${can ? "" : "cursor-not-allowed"}`}
                  data-state={i < step ? "done" : i === step ? "active" : "open"}
                  aria-current={i === step ? "step" : undefined}
                  title={can || !b ? undefined : NEED_TEXT[b]}
                >
                  <span className="v1-step-row">
                    <span className="v1-step-circle">{String(i + 1).padStart(2, "0")}</span>
                    <span className="v1-step-trace" />
                  </span>
                  <span className="v1-step-title">{t.label}</span>
                  {!can && <span className="v1-step-desc">잠김</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6" style={{ paddingInline: "var(--section-pad-x)" }}>
        {step > 0 ? (
          <button type="button" className={btn.secondary} onClick={() => go(step - 1)}>
            ← 이전 단계: {steps[step - 1].label}
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <div className="flex flex-col items-end gap-1.5">
            <button type="button" className={nextOpen ? btn.primary : btn.disabled} disabled={!nextOpen} onClick={() => go(step + 1)}>
              다음 단계: {next.label} →
            </button>
            {!nextOpen && next.need && <span className="text-caption text-ink-3">{NEED_TEXT[next.need]}.</span>}
          </div>
        ) : (
          finish && (
            <Link href={finish.href} className={btn.primary}>
              {finish.label} →
            </Link>
          )
        )}
      </div>
    </div>
  );
}

/** 단계 위치를 이 브라우저에 기억한다. 다시 들어오면 하던 단계부터 */
export function loadStep(key: string, max: number) {
  try {
    const n = Number(localStorage.getItem(`voltaic:step:${key}`));
    return Number.isFinite(n) ? Math.min(Math.max(0, n), max) : 0;
  } catch {
    return 0;
  }
}
export function saveStep(key: string, i: number) {
  try {
    localStorage.setItem(`voltaic:step:${key}`, String(i));
  } catch {
    /* 저장이 막혀 있어도 화면은 그대로 */
  }
}

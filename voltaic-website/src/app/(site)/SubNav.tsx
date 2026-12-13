"use client";

import { useEffect, useSyncExternalStore } from "react";
import { CHECK_ITEMS } from "./flow";
import { useProgress, type Progress } from "./progress";
import { RailCard, RailKV, Section, SectionHead } from "./Frame";
import { Glossed } from "./Glossary";

/**
 * 한 페이지 안의 구역을 위에서 아래로 차례대로 보여 준다. 오른쪽 구역 목차는 두지 않는다.
 * 앞 구역에서 꼭 해야 할 일이 있으면, 그때까지 다음 구역은 제목과 안내만 보이고 내용은 잠긴다.
 */
export type Need = "object" | "wired" | "objectRan" | "opened" | "inserted" | "assembly" | "allO";
export type Tab = { id: string; label: string; need?: Need };

export const NEED_TEXT: Record<Need, string> = {
  object: "제품을 먼저 선택하십시오",
  wired: "전선 배선하기에서 회로를 연결하고 동작을 확인하십시오",
  objectRan: "PB1을 눌러 제품이 동작하는 것을 확인하십시오",
  opened: "커버를 먼저 분리하십시오",
  inserted: "회로 부품을 제품 안에 먼저 넣으십시오",
  assembly: "덮개를 닫고 나사를 모두 조이십시오",
  allO: "점검표를 모두 O로 채우십시오",
};

export const met = (n: Need | undefined, p: Progress) =>
  !n ||
  (n === "object"
    ? !!p.object
    : n === "wired"
      ? p.wired
      : n === "objectRan"
      ? p.objectRan
      : n === "opened"
        ? p.opened
        : n === "inserted"
          ? p.inserted
          : n === "assembly"
            ? p.assembly
            : CHECK_ITEMS.every((c) => p.answers[c.id] === "o"));

/* 페이지 안에서 공유하는 작은 상태: 탭 목록 */
let state: { tabs: Tab[] } = { tabs: [] };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
const useFlow = () => useSyncExternalStore(subscribe, () => state, () => state);

/** 탭 목록을 등록한다. 주소에 #구역이 있으면 그 구역으로 스크롤한다 */
export function SubNav({ tabs }: { tabs: Tab[] }) {
  useEffect(() => {
    state = { tabs };
    emit();
    const h = location.hash.slice(1);
    if (h) setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: "start" }), 120);
    return () => {
      state = { tabs: [] };
      emit();
    };
  }, [tabs]);
  return null;
}

/** 구역: Volume. 1 spec-section. 앞 구역의 할 일이 남아 있으면 내용 대신 잠김 안내를 보인다 */
export function SubSection({ id, no, title, note, spec, compact, children }: { id: string; no?: number; title: string; note: string; spec?: string; compact?: boolean; children: React.ReactNode }) {
  const f = useFlow();
  const p = useProgress();
  const i = f.tabs.findIndex((t) => t.id === id);
  const blocker = i >= 0 ? f.tabs.slice(0, i + 1).find((t) => !met(t.need, p)) : undefined;
  // compact: 단계 화면(StepWizard) 안에서 쓴다. 큰 제목과 전선 띠 없이 한 줄 안내만 두어 작업 화면이 바로 보이게 한다
  if (compact)
    return (
      <section id={id} aria-label={title} className="section-body" style={{ paddingTop: 16, paddingBottom: 24 }}>
        <p className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-title font-bold">{title}</span>
          <span className="text-caption text-ink-3">
            <Glossed text={note} />
          </span>
        </p>
        {blocker ? <p className="rounded-md border border-dashed border-line-strong bg-surface-sunken px-5 py-6 text-body font-semibold text-ink-2">이 단계는 잠겨 있습니다. {NEED_TEXT[blocker.need!]}.</p> : children}
      </section>
    );
  return (
    <Section id={id} bus={no ?? 0} label={title}>
      <SectionHead no={no} title={title} spec={spec} lead={note} />
      {blocker ? (
        <div className="flex items-center gap-3 rounded-md border border-dashed border-line-strong bg-surface-sunken px-5 py-6">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden className="shrink-0 text-ink-3">
            <rect x="4" y="9" width="12" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 9 V6.5 a3 3 0 0 1 6 0 V9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <p className="text-body font-semibold text-ink-2">이 구역은 잠겨 있습니다. {NEED_TEXT[blocker.need!]}.</p>
        </div>
      ) : (
        children
      )}
    </Section>
  );
}

export { RailCard, RailKV };

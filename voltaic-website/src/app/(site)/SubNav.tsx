"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { sfx } from "../design/sound";
import { CHECK_ITEMS } from "./flow";
import { useProgress, type Progress } from "./progress";
import { RailCard, RailKV, Section, SectionHead, StageCard, toTop } from "./Frame";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STEPS } from "./flow";

/**
 * 한 페이지 안의 구역을 한 번에 하나씩 보여 준다. 오른쪽 스티키 레일(Volume. 1 v2.4)에 구역 목차(선과 접점),
 * 이전/다음 구역, 이전/다음 단계, 맨 위로 버튼을 둔다. 앞 구역에서 꼭 해야 할 일이 있으면 그때까지 다음 구역은 잠긴다.
 */
export type Need = "object" | "objectRan" | "assembly" | "allO";
export type Tab = { id: string; label: string; need?: Need };

const NEED_TEXT: Record<Need, string> = {
  object: "사물을 먼저 고르십시오",
  objectRan: "작업판에서 한 번 켜 보십시오",
  assembly: "사물을 열어 회로 부품을 다 넣고 닫으십시오",
  allO: "점검표를 모두 O로 채우십시오",
};

const met = (n: Need | undefined, p: Progress) =>
  !n || (n === "object" ? !!p.object : n === "objectRan" ? p.objectRan : n === "assembly" ? p.assembly : CHECK_ITEMS.every((c) => p.answers[c.id] === "o"));

/* 페이지 안에서 공유하는 작은 상태: 탭 목록과 지금 구역 */
let state: { tabs: Tab[]; cur: string } = { tabs: [], cur: "" };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
const useFlow = () => useSyncExternalStore(subscribe, () => state, () => state);

function go(id: string) {
  if (state.cur === id) return;
  state = { ...state, cur: id };
  emit();
  if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  window.scrollTo({ top: 0 });
}

/** 잠기지 않은 구역 중에서 index까지 갈 수 있는지 */
function reachable(tabs: Tab[], i: number, p: Progress) {
  for (let k = 0; k <= i; k++) if (!met(tabs[k].need, p)) return false;
  return true;
}

/** 탭 목록을 등록만 한다. 목차는 각 구역 오른쪽 레일에 나온다 */
export function SubNav({ tabs }: { tabs: Tab[] }) {
  const pRef = useRef(useProgress());
  pRef.current = useProgress();

  // 페이지에 들어오면 탭을 등록하고, 주소의 #구역이 열려 있으면 그곳부터 보여 준다
  useEffect(() => {
    const pick = () => {
      const h = location.hash.slice(1);
      const i = tabs.findIndex((t) => t.id === h);
      return i >= 0 && reachable(tabs, i, pRef.current) ? tabs[i].id : tabs[0].id;
    };
    state = { tabs, cur: pick() };
    emit();
    const onHash = () => {
      const id = location.hash.slice(1);
      const i = tabs.findIndex((t) => t.id === id);
      if (i >= 0 && reachable(tabs, i, pRef.current)) go(id);
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      state = { tabs: [], cur: "" };
      emit();
    };
  }, [tabs]);
  return null;
}

/** 오른쪽 레일: 구역 목차, 이전/다음 구역, 이전/다음 단계, 맨 위로, 요약 */
function SectionRail({ i }: { i: number }) {
  const f = useFlow();
  const p = useProgress();
  const path = usePathname();
  const tabs = f.tabs;
  const prev = i > 0 ? tabs[i - 1] : null;
  const next = i >= 0 && i < tabs.length - 1 ? tabs[i + 1] : null;
  const blocker = next ? tabs.slice(0, i + 2).find((t) => !met(t.need, p)) : null;
  const si = STEPS.findIndex((s) => path === s.href || path.startsWith(s.href + "/"));
  const prevStep = si > 0 ? STEPS[si - 1] : null;
  const nextStep = si >= 0 ? STEPS[si + 1] ?? null : null;
  return (
    <>
      <div className="rail-moves">
        <span className="rail-head">SECTION / 구역 목차</span>
        <nav className="rail-toc" aria-label="이 페이지 구역">
          {tabs.map((t, k) => {
            const open = reachable(tabs, k, p);
            return (
              <button
                key={t.id}
                onClick={() => open && (sfx.click(), go(t.id))}
                disabled={!open}
                className="rail-toc-item"
                data-state={k < i ? "done" : k === i ? "active" : "open"}
                aria-current={k === i ? "step" : undefined}
                title={open ? undefined : NEED_TEXT[tabs.slice(0, k + 1).find((x) => !met(x.need, p))!.need!]}
              >
                <span className="v1-step-circle">{String(k + 1).padStart(2, "0")}</span>
                <span>
                  {t.label}
                  {!open && <span className="ml-1.5 text-[11px] font-normal">(잠김)</span>}
                </span>
              </button>
            );
          })}
        </nav>
        <div className="rail-btn-row">
          <button onClick={() => prev && (sfx.click(), go(prev.id))} disabled={!prev} className="rail-btn">
            <span>
              <small>이전 구역</small>
              {prev ? prev.label : "없음"}
            </span>
            ↑
          </button>
          <button onClick={() => next && !blocker && (sfx.click(), go(next.id))} disabled={!next || !!blocker} className={`rail-btn ${next && !blocker ? "is-primary" : ""}`} title={blocker ? NEED_TEXT[blocker.need!] : undefined}>
            <span>
              <small>다음 구역</small>
              {next ? next.label : "없음"}
            </span>
            ↓
          </button>
        </div>
        {blocker && <p className="text-[12px] leading-4 text-ink-3">다음 구역이 잠겨 있습니다. {NEED_TEXT[blocker.need!]}.</p>}
      </div>
      <div className="rail-moves">
        <span className="rail-head">PAGE / 단계 이동</span>
        <div className="rail-btn-row">
          <Link href={prevStep ? prevStep.href : "/"} className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>{prevStep ? "이전 단계" : "처음 화면"}</small>
              {prevStep ? prevStep.label : "홈"}
            </span>
            ←
          </Link>
          <Link href={nextStep ? nextStep.href : "/me"} className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>{nextStep ? "다음 단계" : "마지막"}</small>
              {nextStep ? nextStep.label : "내 기록"}
            </span>
            →
          </Link>
        </div>
        <button onClick={toTop} className="rail-btn">
          맨 위로 <span aria-hidden>↑</span>
        </button>
      </div>
      <StageCard extra={[["구역", `${i + 1} / ${tabs.length}`]]} />
    </>
  );
}

/** 구역: Volume. 1 spec-section. 지금 구역일 때만 보인다. 왼쪽 콘텐츠, 오른쪽 이동 레일 */
export function SubSection({ id, no, title, note, spec, children }: { id: string; no?: number; title: string; note: string; spec?: string; children: React.ReactNode }) {
  const f = useFlow();
  const i = f.tabs.findIndex((t) => t.id === id);
  if (f.cur !== id) return null;
  return (
    <Section id={id} bus={no ?? 0} label={title} rail={f.tabs.length > 0 ? <SectionRail i={i} /> : undefined}>
      <SectionHead no={no} title={title} spec={spec} lead={note} />
      {children}
    </Section>
  );
}

export { RailCard, RailKV };

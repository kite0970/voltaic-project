"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { btn } from "../design/kit";
import { sfx } from "../design/sound";
import { CHECK_ITEMS } from "./flow";
import { useProgress, type Progress } from "./progress";
import { WireBand } from "./WireBand";

/**
 * 한 페이지 안의 구역을 한 번에 하나씩 보여 준다. 위 스텝퍼(선과 접점)로 지금 위치를 보고,
 * 구역 맨 아래 '다음' 버튼으로 넘어간다. 앞 구역에서 꼭 해야 할 일이 있으면 그때까지 다음 구역은 잠긴다.
 */
export type Need = "object" | "objectRan" | "assembly" | "allO";
export type Tab = { id: string; label: string; need?: Need };

const NEED_TEXT: Record<Need, string> = {
  object: "사물을 먼저 고르십시오",
  objectRan: "작업판에서 한 번 켜 보십시오",
  assembly: "예제를 끝까지 따라 하십시오",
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
  document.getElementById("section-flow")?.scrollIntoView({ block: "start" });
}

/** 잠기지 않은 구역 중에서 index까지 갈 수 있는지 */
function reachable(tabs: Tab[], i: number, p: Progress) {
  for (let k = 0; k <= i; k++) if (!met(tabs[k].need, p)) return false;
  return true;
}

export function SubNav({ tabs }: { tabs: Tab[] }) {
  const p = useProgress();
  const f = useFlow();
  const pRef = useRef(p);
  pRef.current = p;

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

  const ci = Math.max(0, tabs.findIndex((t) => t.id === f.cur));
  return (
    <nav id="section-flow" aria-label="이 페이지 순서" className="scroll-mt-16 border-b border-line bg-surface">
      <ol className="v1-stepper mx-auto max-w-[1440px] overflow-x-auto px-(--page-edge)" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(180px, 300px))` }}>
        {tabs.map((t, i) => {
          const open = reachable(tabs, i, p);
          return (
            <li key={t.id}>
              <button
                onClick={() => open && (sfx.click(), go(t.id))}
                disabled={!open}
                className={`v1-step w-full py-3 ${open ? "" : "cursor-not-allowed"}`}
                data-state={i < ci ? "done" : i === ci ? "active" : "open"}
                aria-current={i === ci ? "step" : undefined}
                title={open ? undefined : NEED_TEXT[tabs.slice(0, i + 1).find((x) => !met(x.need, p))!.need!]}
              >
                <span className="v1-step-row">
                  <span className="v1-step-circle">{String(i + 1).padStart(2, "0")}</span>
                  <span className="v1-step-trace" />
                </span>
                <span className="v1-step-title">{t.label}</span>
                {!open && <span className="v1-step-desc">잠김</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** 구역: Volume. 1 spec-section 구성. 지금 구역일 때만 보이고, 맨 아래에 이전과 다음 버튼 */
export function SubSection({ id, no, title, note, spec, children }: { id: string; no?: number; title: string; note: string; spec?: string; children: React.ReactNode }) {
  const f = useFlow();
  const p = useProgress();
  const i = f.tabs.findIndex((t) => t.id === id);
  if (f.cur !== id) return null;
  const prev = i > 0 ? f.tabs[i - 1] : null;
  const next = i >= 0 && i < f.tabs.length - 1 ? f.tabs[i + 1] : null;
  const blocker = next ? f.tabs.slice(0, i + 2).find((t) => !met(t.need, p)) : null;
  return (
    <section id={id} className="bg-surface bg-[image:var(--raster-tone)]">
      <WireBand bus={no ?? 0} />
      <div className="mx-auto max-w-[1440px] px-(--page-edge) pb-(--section-pad-y)">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <div className="flex items-center gap-4">
            {no !== undefined && <span className="v1-chip">{String(no).padStart(2, "0")}</span>}
            <h2 className="text-display font-bold">{title}</h2>
          </div>
          {spec && <span className="num pt-1 text-[12px] text-ink-3">{spec}</span>}
        </div>
        <p className="mt-(--gap-head-body) max-w-[640px] text-lead text-ink-2">{note}</p>
        <div className="mt-(--gap-body-content)">{children}</div>

        {f.tabs.length > 0 && (prev || next) && (
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            {prev ? (
              <button onClick={() => (sfx.click(), go(prev.id))} className={btn.secondary}>
                ← 이전: {prev.label}
              </button>
            ) : (
              <span />
            )}
            {next &&
              (blocker ? (
                <button disabled className="inline-flex h-10 items-center justify-center rounded-sm border-[1.5px] border-dashed border-line-strong bg-surface-sunken px-4 text-body font-semibold text-ink-disabled">
                  다음: {next.label} (잠김, {NEED_TEXT[blocker.need!]})
                </button>
              ) : (
                <button onClick={() => (sfx.click(), go(next.id))} className={btn.primary}>
                  <span className="h-2 w-2 rounded-full border-[1.5px] border-ink" />
                  다음: {next.label} →
                </button>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { PartIcon, btn, imgOf } from "../../design/kit";
import { sfx } from "../../design/sound";
import { LEVELS, MISSIONS, type Level } from "./missions";
import Simulator from "./Simulator";

/**
 * 02 회로도 학습하기: 예제 회로 18개(기초부터 순서대로)와 자유 작업판.
 * 예제 목록은 평소에 접어 두고, 고른 예제 이름만 한 줄로 보인다. 목록을 펼쳐 고르면 다시 접혀 작업판에 집중한다.
 */

const FREE = "free";
const KEY = "voltaic:mission";

export default function BuildLab() {
  const [id, setId] = useState(MISSIONS[0].id);
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<Level | "전체">("전체");
  const top = useRef<HTMLDivElement>(null);

  // 하던 예제부터 다시
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && (saved === FREE || MISSIONS.some((m) => m.id === saved))) setId(saved);
    } catch {
      /* 저장소를 못 쓰면 첫 예제부터 */
    }
  }, []);

  const pick = (next: string) => {
    sfx.click();
    setId(next);
    setOpen(false);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* 저장이 막혀 있어도 화면은 그대로 */
    }
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const i = MISSIONS.findIndex((m) => m.id === id);
  const mission = i >= 0 ? MISSIONS[i] : undefined;
  const list = MISSIONS.filter((m) => level === "전체" || m.level === level);
  const no = (n: number) => String(n).padStart(2, "0");

  return (
    <div ref={top} className="flex scroll-mt-24 flex-col gap-4">
      {/* 예제 고르기: 접힌 상태에서는 지금 예제만 한 줄로 */}
      <section aria-label="예제 회로" className="rounded-md border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <span className="text-caption font-bold text-ink-3">예제 회로</span>
          {mission ? (
            <p className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <span className="num rounded-sm bg-ink px-1.5 text-caption font-bold text-surface">{no(mission.no)}</span>
              <span className="text-body font-bold text-ink">{mission.title}</span>
              <span className="rounded-sm border border-line-strong px-1.5 text-[12px] font-semibold text-ink-2">{mission.level}</span>
              <span className="num text-[12px] text-ink-3">{mission.min}분</span>
            </p>
          ) : (
            <p className="min-w-0 flex-1 text-body font-bold text-ink">자유 작업판</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {mission && (
              <>
                <button type="button" onClick={() => i > 0 && pick(MISSIONS[i - 1].id)} disabled={i <= 0} className={`${btn.secondary} h-9 px-3 text-caption disabled:opacity-40`}>
                  이전 예제
                </button>
                <button type="button" onClick={() => i < MISSIONS.length - 1 && pick(MISSIONS[i + 1].id)} disabled={i >= MISSIONS.length - 1} className={`${btn.secondary} h-9 px-3 text-caption disabled:opacity-40`}>
                  다음 예제
                </button>
              </>
            )}
            <button type="button" onClick={() => (sfx.click(), setOpen((o) => !o))} aria-expanded={open} aria-controls="mission-list" className={`${btn.primary} h-9 px-3 text-caption`}>
              {open ? "예제 목록 닫기" : `예제 목록 열기 (${MISSIONS.length}개)`}
            </button>
          </div>
        </div>

        {open && (
          <div id="mission-list" className="border-t border-line px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="난이도">
              {(["전체", ...LEVELS] as const).map((lv) => {
                const n = lv === "전체" ? MISSIONS.length : MISSIONS.filter((m) => m.level === lv).length;
                return (
                  <button key={lv} type="button" role="tab" aria-selected={level === lv} onClick={() => setLevel(lv)} className={`h-8 rounded-sm border px-3 text-caption font-bold ${level === lv ? "border-ink bg-accent-soft text-ink" : "border-line-strong bg-surface text-ink-2 hover:border-ink"}`}>
                    {lv} <span className="num font-semibold text-ink-3">{n}</span>
                  </button>
                );
              })}
              <span className="mx-1 h-6 w-px bg-line" />
              <button type="button" onClick={() => pick(FREE)} className={`h-8 rounded-sm border px-3 text-caption font-bold ${!mission ? "border-ink bg-accent-soft text-ink" : "border-line-strong bg-surface text-ink-2 hover:border-ink"}`}>
                자유 작업판
              </button>
            </div>
            {/* 한 줄 가로 배열: 옆으로 넘겨 고른다 */}
            <ol className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2">
              {list.map((m) => (
                <li key={m.id} className="snap-start">
                  <button type="button" onClick={() => pick(m.id)} aria-current={m.id === id ? "true" : undefined} className={`flex h-full w-[220px] flex-col gap-1.5 rounded-sm border-2 px-3 py-2.5 text-left ${m.id === id ? "border-ink bg-accent-soft" : "border-line bg-surface hover:border-ink"}`}>
                    <span className="flex items-center gap-2">
                      <span className="num text-caption font-bold text-ink-3">{no(m.no)}</span>
                      <span className="rounded-sm border border-line-strong px-1.5 text-[11px] font-semibold text-ink-2">{m.level}</span>
                      <span className="num ml-auto text-[11px] text-ink-3">{m.min}분</span>
                    </span>
                    <span className="text-body font-bold leading-snug text-ink">{m.title}</span>
                    <span className="text-[12px] leading-snug text-ink-3">{m.sub}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* 지금 예제: 알아볼 점과 필요한 부품 */}
        {mission && !open && (
          <div className="grid gap-x-6 gap-y-3 border-t border-line px-4 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p className="text-caption font-bold text-ink-3">이번 회로에서 알아볼 점</p>
              <p className="mt-1 text-body text-ink-2">{mission.principle}</p>
            </div>
            <div>
              <p className="text-caption font-bold text-ink-3">필요한 부품</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {mission.parts.map((pt) => {
                  const part = mission.circuit.parts.find((x) => x.id === pt.id);
                  return (
                    <li key={pt.id} className="flex items-center gap-2 rounded-sm border border-line bg-surface-sunken py-1 pl-1 pr-2.5">
                      {part && (
                        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-surface">
                          <PartIcon id={imgOf(part, false)} size={28} />
                        </span>
                      )}
                      <span className="leading-tight">
                        <span className="block text-caption font-bold text-ink">
                          <span className="num">{pt.id}</span> {pt.name}
                        </span>
                        <span className="block text-[11px] text-ink-3">{pt.spec}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </section>

      {mission ? <Simulator key={mission.id} mission={mission} persist={false} /> : <Simulator key={FREE} />}
    </div>
  );
}

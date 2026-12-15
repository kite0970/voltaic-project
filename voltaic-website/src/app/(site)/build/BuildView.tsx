"use client";

import { useEffect, useRef, useState } from "react";
import { PartIcon, btn, imgOf } from "../../design/kit";
import { sfx } from "../../design/sound";
import { MISSIONS, MISSION_LEVELS, type MissionLevel } from "./missions";
import Simulator from "./Simulator";

const FREE_ID = "free";
const MISSION_STORE_KEY = "voltaic:mission";

export default function BuildView() {
  const [selectedId, setSelectedId] = useState<string>(MISSIONS[0].id);
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<"전체" | MissionLevel>("전체");
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(MISSION_STORE_KEY);
      if (saved && (saved === FREE_ID || MISSIONS.some((m) => m.id === saved))) {
        setSelectedId(saved);
      }
    } catch {
      /* 저장소를 못 쓰면 기본 예제로 시작 */
    }
  }, []);

  const choose = (id: string) => {
    sfx.click();
    setSelectedId(id);
    setOpen(false);
    try {
      localStorage.setItem(MISSION_STORE_KEY, id);
    } catch {
      /* 저장 불가 환경 무시 */
    }
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const idx = MISSIONS.findIndex((m) => m.id === selectedId);
  const current = idx >= 0 ? MISSIONS[idx] : undefined;
  const visible = MISSIONS.filter((m) => level === "전체" || m.level === level);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div ref={topRef} className="flex scroll-mt-24 flex-col gap-4">
      <section aria-label="예제 회로" className="rounded-md border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <span className="text-caption font-bold text-ink-3">예제 회로</span>
          {current ? (
            <p className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <span className="num rounded-sm bg-ink px-1.5 text-caption font-bold text-surface">{pad(current.no)}</span>
              <span className="text-body font-bold text-ink">{current.title}</span>
              <span className="rounded-sm border border-line-strong px-1.5 text-[12px] font-semibold text-ink-2">{current.level}</span>
              <span className="num text-[12px] text-ink-3">{current.min}분</span>
            </p>
          ) : (
            <p className="min-w-0 flex-1 text-body font-bold text-ink">자유 작업판</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {current && (
              <>
                <button type="button" onClick={() => idx > 0 && choose(MISSIONS[idx - 1].id)} disabled={idx <= 0} className={`${btn.secondary} h-9 px-3 text-caption disabled:opacity-40`}>
                  이전 예제
                </button>
                <button type="button" onClick={() => idx < MISSIONS.length - 1 && choose(MISSIONS[idx + 1].id)} disabled={idx >= MISSIONS.length - 1} className={`${btn.secondary} h-9 px-3 text-caption disabled:opacity-40`}>
                  다음 예제
                </button>
              </>
            )}
            <button type="button" onClick={() => (sfx.click(), setOpen((v) => !v))} aria-expanded={open} aria-controls="mission-list" className={`${btn.primary} h-9 px-3 text-caption`}>
              {open ? "예제 목록 닫기" : `예제 목록 열기 (${MISSIONS.length}개)`}
            </button>
          </div>
        </div>

        {open && (
          <div id="mission-list" className="border-t border-line px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="난이도">
              {(["전체", ...MISSION_LEVELS] as const).map((lv) => {
                const count = lv === "전체" ? MISSIONS.length : MISSIONS.filter((m) => m.level === lv).length;
                return (
                  <button
                    key={lv}
                    type="button"
                    role="tab"
                    aria-selected={level === lv}
                    onClick={() => setLevel(lv)}
                    className={`h-8 rounded-sm border px-3 text-caption font-bold ${level === lv ? "border-ink bg-accent-soft text-ink" : "border-line-strong bg-surface text-ink-2 hover:border-ink"}`}
                  >
                    {lv} <span className="num font-semibold text-ink-3">{count}</span>
                  </button>
                );
              })}
              <span className="mx-1 h-6 w-px bg-line" />
              <button
                type="button"
                onClick={() => choose(FREE_ID)}
                className={`h-8 rounded-sm border px-3 text-caption font-bold ${current ? "border-line-strong bg-surface text-ink-2 hover:border-ink" : "border-ink bg-accent-soft text-ink"}`}
              >
                자유 작업판
              </button>
            </div>
            <ol className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2">
              {visible.map((m) => (
                <li key={m.id} className="snap-start">
                  <button
                    type="button"
                    onClick={() => choose(m.id)}
                    aria-current={m.id === selectedId ? "true" : undefined}
                    className={`flex h-full w-[220px] flex-col gap-1.5 rounded-sm border-2 px-3 py-2.5 text-left ${m.id === selectedId ? "border-ink bg-accent-soft" : "border-line bg-surface hover:border-ink"}`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="num text-caption font-bold text-ink-3">{pad(m.no)}</span>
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

        {current && !open && (
          <div className="grid gap-x-6 gap-y-3 border-t border-line px-4 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p className="text-caption font-bold text-ink-3">이번 회로에서 알아볼 점</p>
              <p className="mt-1 text-body text-ink-2">{current.principle}</p>
            </div>
            <div>
              <p className="text-caption font-bold text-ink-3">필요한 부품</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {current.parts.map((info) => {
                  const part = current.circuit.parts.find((p) => p.id === info.id);
                  return (
                    <li key={info.id} className="flex items-center gap-2 rounded-sm border border-line bg-surface-sunken py-1 pl-1 pr-2.5">
                      {part && (
                        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-surface">
                          <PartIcon id={imgOf(part, false)} size={28} />
                        </span>
                      )}
                      <span className="leading-tight">
                        <span className="block text-caption font-bold text-ink">
                          <span className="num">{info.id}</span> {info.name}
                        </span>
                        <span className="block text-[11px] text-ink-3">{info.spec}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </section>

      {current ? <Simulator key={current.id} mission={current} persist={false} /> : <Simulator key={FREE_ID} />}
    </div>
  );
}

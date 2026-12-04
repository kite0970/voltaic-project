"use client";

import { useMemo, useState } from "react";
import { DrawingSheet } from "@/components/levels/DrawingSheet";
import { DRAWINGS } from "@/lib/drawings";
import { LESSONS } from "@/lib/lessons";
import { sfx } from "../../../design/sound";
import { ToneIcon } from "../../../design/kit";

/** 데이터에 섞인 이모지는 화면에서 빼고 글만 쓴다 (디자인 시스템 11 문장 쓰기) */
const plain = (s: string) => s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s{2,}/g, " ").trim();

const TRACKS = [
  { id: "sprout", name: "처음 배우기", desc: "전압, 전류, 저항을 하나씩" },
  { id: "kid", name: "따라 만들기", desc: "생활 속 회로를 그림 보고" },
] as const;

type Pick = { kind: "lesson"; id: string } | { kind: "drawing"; no: string };

export default function LessonsView() {
  const base = LESSONS.filter((l) => !l.endless);
  const [pick, setPick] = useState<Pick>({ kind: "lesson", id: base[0].id });
  const [answer, setAnswer] = useState<number | null>(null);
  const choose = (p: Pick) => {
    sfx.click();
    setAnswer(null);
    setPick(p);
  };
  const lesson = pick.kind === "lesson" ? base.find((l) => l.id === pick.id)! : null;
  const drawing = pick.kind === "drawing" ? DRAWINGS.find((d) => d.no === pick.no)! : null;
  const doc = useMemo(() => (lesson ? lesson.target() : drawing!.doc()), [lesson, drawing]);
  const allItems: Pick[] = [...base.map((l) => ({ kind: "lesson" as const, id: l.id })), ...DRAWINGS.map((d) => ({ kind: "drawing" as const, no: d.no }))];
  const idx = allItems.findIndex((p) => (p.kind === "lesson" && pick.kind === "lesson" && p.id === pick.id) || (p.kind === "drawing" && pick.kind === "drawing" && p.no === pick.no));
  const categories = [...new Set(DRAWINGS.map((d) => d.category))];

  const item = (on: boolean, onClick: () => void, no: string, title: string, sub: string) => (
    <li key={no}>
      <button onClick={onClick} aria-current={on ? "true" : undefined} className={`flex w-full items-start gap-2.5 border-l-2 px-3 py-2 text-left ${on ? "border-primary bg-primary-soft" : "border-transparent hover:bg-surface-sunken"}`}>
        <span className={`num mt-0.5 w-10 shrink-0 text-caption ${on ? "font-bold text-primary" : "text-ink-3"}`}>{no}</span>
        <span className="min-w-0">
          <span className={`block text-body ${on ? "font-bold text-primary" : "font-semibold text-ink"}`}>{title}</span>
          <span className="block truncate text-caption text-ink-3">{sub}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-(--page-edge) py-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* 목차 */}
      <nav aria-label="강의 목차" className="self-start rounded-md border border-line bg-surface lg:sticky lg:top-20 lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto">
        {TRACKS.map((t) => {
          const list = base.filter((l) => l.track === t.id);
          return (
            <div key={t.id} className="border-b border-line pb-1">
              <div className="flex items-baseline justify-between px-4 pb-1 pt-3">
                <span className="text-caption font-bold text-ink">기초 강의 / {t.name}</span>
                <span className="num text-[11px] text-ink-3">{list.length}강</span>
              </div>
              <ul>{list.map((l) => item(pick.kind === "lesson" && pick.id === l.id, () => choose({ kind: "lesson", id: l.id }), `${t.id === "sprout" ? "A" : "B"}-${String(base.filter((x) => x.track === t.id).indexOf(l) + 1).padStart(2, "0")}`, l.title, plain(l.story)))}</ul>
            </div>
          );
        })}
        {categories.map((cat) => (
          <div key={cat} className="border-b border-line pb-1 last:border-b-0">
            <div className="flex items-baseline justify-between px-4 pb-1 pt-3">
              <span className="text-caption font-bold text-ink">실무 도면 / {cat}</span>
            </div>
            <ul>{DRAWINGS.filter((d) => d.category === cat).map((d) => item(pick.kind === "drawing" && pick.no === d.no, () => choose({ kind: "drawing", no: d.no }), d.no, d.title, plain(d.notes[0])))}</ul>
          </div>
        ))}
      </nav>

      {/* 본문 */}
      <article className="min-w-0">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-caption font-semibold text-ink-3">{lesson ? `기초 강의 / ${TRACKS.find((t) => t.id === lesson.track)!.name}` : `실무 도면, ${drawing!.category}, ${drawing!.no}`}</p>
            <h2 className="mt-0.5 text-title font-bold text-ink">{lesson ? lesson.title : drawing!.title}</h2>
            {lesson && <p className="mt-0.5 text-body text-ink-2">{plain(lesson.story)}</p>}
          </div>
          <div className="flex gap-1.5">
            <button disabled={idx <= 0} onClick={() => choose(allItems[idx - 1])} className="v-press h-9 rounded-sm border border-line-strong bg-surface px-3 text-caption font-semibold text-ink-2 hover:border-primary-hover disabled:border-line disabled:text-ink-disabled">
              ← 이전
            </button>
            <button disabled={idx >= allItems.length - 1} onClick={() => choose(allItems[idx + 1])} className="v-press h-9 rounded-sm bg-primary px-3 text-caption font-semibold text-white hover:bg-primary-hover disabled:bg-line disabled:text-ink-disabled">
              다음 →
            </button>
          </div>
        </header>

        <div className="overflow-hidden rounded-md border border-line-strong bg-white shadow-panel">
          <DrawingSheet doc={doc} no={lesson ? `L-${String(idx + 1).padStart(3, "0")}` : drawing!.no} title={lesson ? lesson.title : drawing!.title} className="block h-auto max-h-[520px] w-full" />
        </div>

        {lesson && (
          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex flex-col gap-6">
              <section aria-labelledby="concept">
                <h3 id="concept" className="mb-2 text-lead font-bold">
                  알아 두기
                </h3>
                <ol className="grid gap-3 md:grid-cols-3">
                  {lesson.concept.map((c, i) => (
                    <li key={i} className="rounded-md border border-line bg-surface p-4">
                      <span className="num text-caption font-bold text-primary">{String(i + 1).padStart(2, "0")}</span>
                      <p className="mt-1 text-body font-bold text-ink">{plain(c.title)}</p>
                      <p className="mt-1 text-caption text-ink-2">{plain(c.body)}</p>
                    </li>
                  ))}
                </ol>
              </section>
              <section aria-labelledby="tasks">
                <h3 id="tasks" className="mb-2 text-lead font-bold">
                  해 볼 일
                </h3>
                <ol className="rounded-md border border-line bg-surface">
                  {lesson.tasks.map((t, i) => (
                    <li key={i} className="flex gap-3 border-b border-line px-4 py-3 last:border-b-0">
                      <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-primary text-caption font-bold text-primary">{i + 1}</span>
                      <span className="text-body text-ink">{plain(t.text)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
            <aside className="flex flex-col gap-4">
              {lesson.quiz && (
                <section aria-labelledby="quiz" className="rounded-md border border-line bg-surface">
                  <h3 id="quiz" className="border-b border-line px-4 py-3 text-body font-bold">
                    확인 문제
                  </h3>
                  <div className="p-4">
                    <p className="text-body font-semibold text-ink">{plain(lesson.quiz.question)}</p>
                    <ul className="mt-3 flex flex-col gap-2">
                      {lesson.quiz.options.map((o, i) => {
                        const picked = answer === i;
                        const tone = picked ? (o.correct ? "border-ok bg-ok-soft" : "border-danger bg-danger-soft") : "border-line-strong hover:border-primary-hover";
                        return (
                          <li key={i}>
                            <button onClick={() => (setAnswer(i), sfx[o.correct ? "ok" : "warn"]())} className={`v-press flex w-full items-center gap-2 rounded-sm border px-3 py-2 text-left text-body ${tone}`}>
                              {picked ? <ToneIcon tone={o.correct ? "ok" : "danger"} size={18} /> : <span className="h-[18px] w-[18px] rounded-full border-2 border-line-strong" />}
                              {plain(o.text)}
                            </button>
                            {picked && <p className={`mt-1 px-1 text-caption ${o.correct ? "text-ok-ink" : "text-danger-ink"}`}>{plain(o.why)}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </section>
              )}
              <section className="rounded-md border border-primary/30 bg-primary-soft p-4">
                <p className="text-caption font-bold text-primary">오늘 배운 것</p>
                <p className="mt-1 text-body text-ink">{plain(lesson.summary)}</p>
              </section>
            </aside>
          </div>
        )}

        {drawing && (
          <section aria-labelledby="notes" className="mt-6 rounded-md border border-line bg-surface">
            <h3 id="notes" className="border-b border-line px-4 py-3 text-body font-bold">
              도면 읽기 메모
            </h3>
            <ul className="flex flex-col">
              {drawing.notes.map((n, i) => (
                <li key={i} className="flex gap-3 border-b border-line px-4 py-2.5 last:border-b-0">
                  <span className="num w-6 shrink-0 text-caption font-bold text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-body text-ink">{plain(n)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}

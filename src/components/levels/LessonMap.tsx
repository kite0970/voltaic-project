"use client";

import { useState } from "react";
import { endlessBatch, endlessLearned } from "@/lib/endless";
import { type Lesson, type Track, lessonById, lessonKey, lessonsOf } from "@/lib/lessons";
import { BATCH_SIZE, useBatches } from "@/store/batches";
import { useProfile } from "@/store/profile";
import { useSession } from "@/store/session";
import { Mascot } from "./Mascot";
import { PromotionCard } from "./Progression";

/** 수업 지도: 끝낸 수업 다음 하나까지만 열린다 */
export function LessonMap({ track }: { track: Track }) {
  const cleared = useProfile((s) => s.cleared);
  const session = useSession((s) => s.session);
  const { startLesson, end } = useSession.getState();
  const lessons = useCurrentLessons(track);
  const openUntil = lessons.findIndex((l) => !cleared[lessonKey(l)]);
  const doneCount = lessons.filter((l) => cleared[lessonKey(l)]).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-3xl bg-amber-50 p-4">
        <Mascot size={44} />
        <div>
          <p className="text-sm font-black text-[#0F172A]">{track === "sprout" ? "전기 탐험 지도" : "발명 지도"}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            {doneCount} / {lessons.length}개 완료 · 문제를 풀 때마다 전기가 모여요
          </p>
        </div>
      </div>

      <PromotionCard compact />

      <ol className="relative flex flex-col gap-2 pl-1">
        <span className="absolute bottom-6 left-[1.6rem] top-6 border-l-[3px] border-dashed border-slate-200" aria-hidden />
        {lessons.map((l, i) => {
          const done = !!cleared[lessonKey(l)];
          const open = done || i === openUntil || openUntil === -1;
          const playing = session?.lessonId === l.id;
          return (
            <li key={l.id}>
              <button
                disabled={!open}
                onClick={() => startLesson(l.id, track === "sprout")}
                className={`relative flex w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition ${
                  playing
                    ? "border-amber-400 bg-amber-50 shadow-md"
                    : done
                      ? "border-emerald-200 bg-white hover:border-emerald-400"
                      : open
                        ? "recommend border-amber-300 bg-white"
                        : "border-slate-100 bg-slate-50 opacity-60"
                }`}
              >
                <span
                  className={`z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ${
                    done ? "bg-emerald-100" : open ? "bg-amber-100" : "bg-slate-200 grayscale"
                  }`}
                >
                  {open ? l.emoji : "🔒"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-black text-amber-600">{i + 1}번째 수업</span>
                  <span className="block truncate text-sm font-black text-[#0F172A]">{l.title}</span>
                </span>
                <span className="text-xs font-black">{done ? "⭐" : playing ? "▶" : open ? "시작" : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {openUntil === -1 && (
        <button
          onClick={() => renewLessons(track)}
          className="rounded-2xl bg-amber-400 py-3 text-sm font-black text-[#0F172A] shadow-sm transition hover:bg-amber-300 active:scale-[0.98]"
        >
          🔄 다른 문제 더 풀기
        </button>
      )}

      <Learned
        summaries={[...lessonsOf(track).filter((l) => cleared[lessonKey(l)]).map((l) => l.summary), ...endlessLearned(track, cleared)]}
      />

      {session && (
        <button
          onClick={end}
          className="rounded-2xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:border-slate-400"
        >
          🎨 수업 쉬고 자유롭게 놀기
        </button>
      )}
    </div>
  );
}

export const lessonBatchKey = (track: Track) => `lesson:${track}`;

/** 지금 지도에 보이는 수업: 처음엔 정해진 수업, "다른 문제 더 풀기" 뒤에는 새로 만든 수업 */
export function useCurrentLessons(track: Track): Lesson[] {
  const items = useBatches((s) => s.items[lessonBatchKey(track)]);
  return items ? items.map((id) => lessonById(id)).filter((l) => !!l) : lessonsOf(track);
}

/** 다 끝낸 수업 대신 안 배운 주제 위주로 새 수업 묶음을 만들고, 새 목록을 돌려준다 */
export function renewLessons(track: Track): Lesson[] {
  const level = track === "sprout" ? "sprout" : "kid";
  useBatches
    .getState()
    .renew(lessonBatchKey(track), (round, previous) =>
      endlessBatch(track, useProfile.getState().cleared, round, BATCH_SIZE[level], previous),
    );
  return useBatches.getState().items[lessonBatchKey(track)].map((id) => lessonById(id)!);
}

/** 끝낸 수업에서 배운 것 모아 보기 */
function Learned({ summaries }: { summaries: string[] }) {
  const [open, setOpen] = useState(false);
  if (summaries.length === 0) return null;
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-xs font-black text-amber-800">
        📒 지금까지 배운 것 ({summaries.length})<span>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ul className="mt-2 flex flex-col gap-1.5">
          {summaries.map((text) => (
            <li key={text} className="rounded-xl bg-white px-3 py-2 text-[11px] font-semibold leading-relaxed text-slate-700">
              {text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

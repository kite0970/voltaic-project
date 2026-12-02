"use client";

import { useEffect, useState } from "react";
import { CATALOG } from "@/lib/circuit/catalog";
import type { SimulationResult } from "@/lib/circuit/simulate";
import type { AnyComponent, CircuitDoc } from "@/lib/circuit/types";
import type { FollowState } from "@/lib/follow";
import { POINTS } from "@/lib/curriculum";
import { optionOrder } from "@/lib/quizzes";
import { renewLessons, useCurrentLessons } from "./LessonMap";
import { EASY_TIPS, type Lesson, lessonById, lessonKey } from "@/lib/lessons";
import { useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { PREVIEW_SECONDS, type Session, useSession } from "@/store/session";
import { CircuitThumb } from "../community/CircuitThumb";
import { PartIcon } from "../editor/Sidebar";
import { Mascot, SpeechBubble } from "./Mascot";

interface StepsProps {
  session: Session;
  follow: FollowState;
  doc: CircuitDoc;
  result: SimulationResult;
}

/** 저장된 진행 상태가 지금 수업 내용과 맞는지 (수업이 바뀌면 예전 번호가 범위를 벗어날 수 있다) */
export function isValidSession(s: Session): boolean {
  if (!s.lessonId) return true;
  const lesson = lessonById(s.lessonId);
  if (!lesson) return false;
  if (s.phase === "learn") return s.index < lesson.concept.length;
  if (s.phase === "tasks") return s.index < lesson.tasks.length;
  if (s.phase === "quiz") return !!lesson.quiz;
  return true;
}

/** 왼쪽 패널에 들어가는 수업 진행: 따라 만들기 → 개념 → 실험 → 퀴즈 (회로판은 가리지 않는다) */
export function LessonSteps({ session, follow, doc, result }: StepsProps) {
  const lesson = session.lessonId ? lessonById(session.lessonId) : undefined;
  const { goto } = useSession.getState();
  const award = useProfile((s) => s.award);

  // 다 이으면 다음 단계로 (만들기도 문제 하나)
  useEffect(() => {
    if (session.phase !== "build" || !follow.complete) return;
    if (lesson) award(`${lesson.track}:lesson:${lesson.id}:build`, POINTS.lessonBuild);
    goto(lesson ? "learn" : "clear");
  }, [session.phase, follow.complete, lesson, goto, award]);

  return (
    <div className="flex flex-col gap-3" onPointerDown={(e) => e.stopPropagation()}>
      <Header session={session} lesson={lesson} />
      {session.phase === "build" && <Build session={session} follow={follow} />}
      {session.phase === "learn" && lesson && <Learn lesson={lesson} index={session.index} />}
      {session.phase === "tasks" && lesson && <Tasks lesson={lesson} index={session.index} doc={doc} result={result} follow={follow} />}
      {session.phase === "quiz" && lesson?.quiz && <Quiz lesson={lesson} />}
      {lesson?.showShare && (session.phase === "learn" || session.phase === "tasks") && <ShareBar doc={doc} result={result} />}
      {(session.phase === "preview" || session.phase === "clear") && (
        <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs font-bold text-slate-500">회로판을 보세요 👉</p>
      )}
    </div>
  );
}

/** 회로판 위에 띄우는 화면: 완성 그림 보기, 수업 완료 */
export function LessonOverlay({ session }: { session: Session }) {
  if (session.phase === "preview") return <Preview session={session} />;
  if (session.phase === "clear") return <Clear session={session} />;
  return null;
}

function Header({ session, lesson }: { session: Session; lesson?: Lesson }) {
  const end = useSession((s) => s.end);
  const lessons = useCurrentLessons(lesson?.track ?? "sprout");
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50 px-3 py-2.5">
      <div className="min-w-0">
        {lesson && <p className="text-[10px] font-black text-amber-600">{lessons.findIndex((l) => l.id === lesson.id) + 1}번째 수업</p>}
        <p className="truncate text-sm font-black text-[#0F172A]">{lesson ? `${lesson.emoji} ${lesson.title}` : `👣 ${session.title}`}</p>
      </div>
      <button onClick={end} className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-white">
        그만하기
      </button>
    </div>
  );
}

/** 완성 그림: 화면을 어둡게 하고 크게 보여준다 */
function Preview({ session }: { session: Session }) {
  const [left, setLeft] = useState(PREVIEW_SECONDS);
  const beginBuild = useSession((s) => s.beginBuild);
  const lesson = session.lessonId ? lessonById(session.lessonId) : undefined;

  useEffect(() => {
    if (left <= 0) {
      beginBuild();
      return;
    }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left, beginBuild]);

  // 회로판에 완성 회로가 그대로 보이고, 위쪽 띠에 크게 안내한다
  return (
    <div className="pointer-events-none absolute inset-x-0 top-5 z-20 flex justify-center">
      <div className="pop-in pointer-events-auto flex items-center gap-5 rounded-3xl bg-[#0F172A] px-7 py-4 shadow-2xl">
        <Mascot size={56} mood="wow" />
        <div>
          <p className="text-3xl font-black tracking-tight text-white">잘 봐 두세요!</p>
          <p className="mt-1 text-base font-extrabold text-amber-300">{lesson ? `${lesson.emoji} ${lesson.story}` : session.title}</p>
        </div>
        <span
          key={left}
          className="countdown flex h-14 w-14 items-center justify-center rounded-full bg-amber-400 text-2xl font-black text-[#0F172A]"
        >
          {Math.max(1, left)}
        </span>
        <button onClick={beginBuild} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20">
          다 봤어요 →
        </button>
      </div>
    </div>
  );
}

function Build({ session, follow }: { session: Session; follow: FollowState }) {
  const [zoom, setZoom] = useState(false);
  const placing = follow.step?.kind === "place" ? follow.step.component : null;
  const tip = placing ? EASY_TIPS[placing.type] : undefined;
  return (
    <>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-sm font-black text-[#1E3A8A]">
            STEP {Math.min(follow.done + 1, follow.total)} <span className="text-slate-400">/ {follow.total}</span>
          </span>
          <span className="text-[11px] font-bold text-slate-400">
            {session.strict ? "반짝이는 곳만 눌러요" : "그림을 보며 따라 만들어요"}
          </span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: follow.total }, (_, i) => (
            <span
              key={i}
              className={`h-2.5 flex-1 rounded-full transition ${i < follow.done ? "bg-emerald-500" : i === follow.done ? "animate-pulse bg-amber-400" : "bg-slate-200"}`}
            />
          ))}
        </div>
      </div>

      <div key={follow.done} className="pop-in flex items-start gap-2.5">
        <Mascot size={44} />
        <SpeechBubble>
          <span className="block text-base font-black">{follow.title}</span>
          <span className="mt-1 block text-[13px] font-semibold text-slate-700">
            {placing && tip ? `${tip.emoji} ${tip.text}` : placing ? follow.body : "깜빡이는 회색 선처럼 ① 단자를 누르고 ② 단자를 눌러요."}
          </span>
        </SpeechBubble>
      </div>
      {placing && <PlaceButton component={placing} />}

      <button
        onClick={() => setZoom((z) => !z)}
        className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-left transition hover:border-amber-300"
        title="눌러서 크게 보기"
      >
        <span className="mb-1 block text-[11px] font-black text-slate-500">🖼 완성 그림 {zoom ? "(작게)" : "(크게)"}</span>
        <CircuitThumb doc={session.target} className={`w-full transition-all ${zoom ? "h-48" : "h-24"}`} />
      </button>
    </>
  );
}

/** 지금 놓을 부품을 바로 놓는 큰 버튼 */
function PlaceButton({ component }: { component: AnyComponent }) {
  const place = () => {
    useEditor.getState().placeExact(component);
    const tip = EASY_TIPS[component.type];
    if (tip) useEditor.getState().toast(`${tip.emoji} ${CATALOG[component.type].label}: ${tip.text}`);
  };
  return (
    <button
      onClick={place}
      className="recommend flex items-center gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50 px-4 py-2.5 text-left transition hover:bg-amber-100 active:scale-[0.98]"
    >
      <span className="w-20 shrink-0">
        <PartIcon type={component.type} />
      </span>
      <span className="text-sm font-black text-[#0F172A]">👆 {CATALOG[component.type].label} 놓기</span>
    </button>
  );
}

function Learn({ lesson, index }: { lesson: Lesson; index: number }) {
  const { goto } = useSession.getState();
  const card = lesson.concept[index];
  const last = index === lesson.concept.length - 1;
  const next = () => (last ? goto(lesson.tasks.length ? "tasks" : lesson.quiz ? "quiz" : "clear") : goto("learn", index + 1));
  return (
    <div key={index} className="pop-in flex flex-col gap-3">
      <p className="text-[11px] font-black text-emerald-600">
        🎉 완성! 이제 알아볼까요? ({index + 1}/{lesson.concept.length})
      </p>
      <div className="rounded-3xl border-2 border-amber-200 bg-white p-4">
        <p className="text-lg font-black text-[#0F172A]">{card.title}</p>
        {card.visual && (
          <p className="my-3 rounded-2xl bg-amber-50 py-3 text-center text-xl font-black tracking-wide text-[#0F172A]">{card.visual}</p>
        )}
        {card.diagram === "resistance" && <ResistanceDiagram />}
        <p className="text-[13px] font-semibold leading-relaxed text-slate-700">{card.body}</p>
      </div>
      {lesson.quantity && index === 0 && <p className="text-center text-[11px] font-bold text-amber-700">👇 아래 반짝이는 칸도 보세요</p>}
      <button onClick={next} className={nextBtn}>
        {last ? "직접 실험해 보기 →" : "다음 →"}
      </button>
    </div>
  );
}

function Tasks({
  lesson,
  index,
  doc,
  result,
  follow,
}: {
  lesson: Lesson;
  index: number;
  doc: CircuitDoc;
  result: SimulationResult;
  follow: FollowState;
}) {
  const { goto } = useSession.getState();
  const award = useProfile((s) => s.award);
  const task = lesson.tasks[index];
  const [passedIndex, setPassedIndex] = useState(-1);
  const ok = task.check(doc, result);

  // 한 번 성공하면 (버튼에서 손을 떼도) 성공으로 남긴다
  useEffect(() => {
    if (!ok) return;
    setPassedIndex(index);
    award(`${lesson.track}:lesson:${lesson.id}:task${index}`, POINTS.lessonTask);
  }, [ok, index, lesson.id, lesson.track, award]);
  const passed = passedIndex === index;

  const last = index === lesson.tasks.length - 1;
  const next = () => (last ? goto(lesson.quiz ? "quiz" : "clear") : goto("tasks", index + 1));
  return (
    <div key={index} className="pop-in flex flex-col gap-3">
      <p className="text-[11px] font-black text-[#1E3A8A]">
        🧪 실험 {index + 1} / {lesson.tasks.length}
      </p>
      <div className="flex items-start gap-2.5">
        <Mascot size={44} mood={passed ? "wow" : "happy"} />
        <SpeechBubble>
          <span className="block text-[15px] font-black">{passed ? `✅ ${task.praise}` : task.text}</span>
          {!passed && !follow.complete && (
            <span className="mt-1 block text-[12px] font-semibold text-slate-500">깜빡이는 회색 선을 따라 이어 보세요</span>
          )}
        </SpeechBubble>
      </div>
      {!passed && follow.step?.kind === "place" && <PlaceButton component={follow.step.component} />}
      {passed && (
        <button onClick={next} className={nextBtn}>
          {last ? (lesson.quiz ? "퀴즈 풀기 →" : "수업 끝내기 →") : "다음 실험 →"}
        </button>
      )}
    </div>
  );
}

function Quiz({ lesson }: { lesson: Lesson }) {
  const { goto } = useSession.getState();
  const award = useProfile((s) => s.award);
  const [picked, setPicked] = useState<number | null>(null);
  const quiz = lesson.quiz!;
  const answer = picked === null ? undefined : quiz.options[picked];
  return (
    <div className="pop-in flex flex-col gap-3">
      <p className="text-[11px] font-black text-violet-600">❓ 퀴즈</p>
      <p className="text-base font-black text-[#0F172A]">{quiz.question}</p>
      <div className="flex flex-col gap-2">
        {optionOrder(lesson.id, quiz.options.length).map((i) => {
          const o = quiz.options[i];
          return (
            <button
              key={`${i}-${picked === i}`}
              onClick={() => {
                setPicked(i);
                if (o.correct) award(`${lesson.track}:lesson:${lesson.id}:quiz`, POINTS.lessonQuiz);
              }}
              disabled={answer?.correct}
              className={`rounded-2xl border-2 px-4 py-2.5 text-left text-sm font-bold transition ${
                picked === i
                  ? o.correct
                    ? "pop-in border-emerald-400 bg-emerald-50 text-emerald-800"
                    : "shake border-red-300 bg-red-50 text-red-700"
                  : "border-slate-200 bg-white text-slate-700 hover:border-amber-300"
              }`}
            >
              {picked === i ? (o.correct ? "⭕ " : "❌ ") : ""}
              {o.text}
            </button>
          );
        })}
      </div>
      {answer && (
        <p
          className={`rounded-xl px-3 py-2 text-xs font-semibold leading-relaxed ${answer.correct ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
        >
          {answer.why}
          {!answer.correct && " 다시 골라 볼까요?"}
        </p>
      )}
      {answer?.correct && (
        <button onClick={() => goto("clear")} className={nextBtn}>
          수업 끝내기 →
        </button>
      )}
    </div>
  );
}

const EAT_EMOJI: Partial<Record<AnyComponent["type"], string>> = { lamp: "💡", led: "🔴", dcMotor: "🌀", resistor: "🔥", buzzer: "🔔" };

/** 배터리가 준 전기를 부품들이 얼마씩 나눠 먹는지 */
function ShareBar({ doc, result }: { doc: CircuitDoc; result: SimulationResult }) {
  const eaters = doc.components
    .filter((c) => EAT_EMOJI[c.type])
    .map((c) => ({ c, w: Math.abs(result.components[c.id]?.power ?? 0) }))
    .filter((e) => e.w > 0.001);
  const total = result.summary.power;
  if (total < 0.001) return null;
  const color = (type: AnyComponent["type"]) =>
    ({ resistor: "#f97316", dcMotor: "#38bdf8", buzzer: "#a78bfa" })[type as string] ?? "#facc15";
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <p className="mb-2 text-[11px] font-black text-slate-500">🍽 전기 나눠 먹기 · 🔋 배터리가 주는 전기 {fmtW(total)}</p>
      <div className="flex h-4 overflow-hidden rounded-full bg-slate-100">
        {eaters.map((e) => (
          <div
            key={e.c.id}
            style={{ width: `${(e.w / total) * 100}%`, background: color(e.c.type) }}
            className="transition-all duration-500"
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {eaters.map((e) => (
          <span key={e.c.id} className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
            <span className="h-2 w-2 rounded-full" style={{ background: color(e.c.type) }} />
            {EAT_EMOJI[e.c.type]} {CATALOG[e.c.type].label} {fmtW(e.w)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 쉬운 숫자: 0.9W, 1.8W, 0.45W */
export function fmtW(w: number) {
  return `${Number(w.toPrecision(3))}W`;
}

/** 수업 완료: 모은 전기와 다음 레벨까지 남은 양 */
function Clear({ session }: { session: Session }) {
  const lesson = session.lessonId ? lessonById(session.lessonId) : undefined;
  const clearLesson = useProfile((s) => s.clearLesson);
  const cleared = useProfile((s) => s.cleared);
  const { startLesson, end } = useSession.getState();

  useEffect(() => {
    if (lesson) clearLesson(lessonKey(lesson));
  }, [lesson, clearLesson]);

  // 지도에 보이는 수업 중 아직 안 한 다음 수업. 다 끝냈으면 "다른 문제 더 풀기"로 새 수업 묶음
  const current = useCurrentLessons(lesson?.track ?? "sprout");
  const next = lesson ? current.find((l) => !cleared[lessonKey(l)] && l.id !== lesson.id) : undefined;
  const allDone = !!lesson && !next && current.some((l) => l.id === lesson.id);

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/30 p-6 backdrop-blur-[2px]"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="pop-in w-full max-w-md rounded-3xl border-4 border-amber-300 bg-white p-7 text-center shadow-2xl">
        <div className="text-6xl">🎉</div>
        <p className="mt-2 text-2xl font-black text-[#0F172A]">{lesson ? `${lesson.title} 완료!` : "따라 만들기 완성!"}</p>
        {lesson && (
          <div className="mt-4 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-left">
            <p className="text-[11px] font-black text-amber-700">📒 오늘 배운 것</p>
            <p className="mt-1 text-sm font-bold leading-relaxed text-[#0F172A]">{lesson.summary}</p>
          </div>
        )}
        <div className="mt-5 flex flex-col gap-2">
          {next && (
            <button onClick={() => startLesson(next.id, session.strict)} className={nextBtn}>
              다음 수업: {next.emoji} {next.title} →
            </button>
          )}
          {allDone && (
            <button onClick={() => startLesson(renewLessons(lesson.track)[0].id, session.strict)} className={nextBtn}>
              🔄 다른 문제 더 풀기
            </button>
          )}
          <button
            onClick={end}
            className="rounded-2xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:border-slate-400"
          >
            {lesson ? "수업 목록으로" : "이어서 자유롭게 만들기"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** 저항 그림: 위는 평평한 전선(전기가 쌩쌩), 아래는 오르막이 있는 저항(전기가 낑낑) */
function ResistanceDiagram() {
  const flat = "M10 30 H290";
  const hill = "M10 95 H100 L150 62 L200 95 H290";
  const dots = (path: string, dur: number) =>
    [0, 1, 2].map((k) => (
      <circle key={k} r={5} fill="#f59e0b">
        <animateMotion dur={`${dur}s`} begin={`${(k * dur) / 3}s`} repeatCount="indefinite" path={path} />
      </circle>
    ));
  return (
    <svg viewBox="0 0 300 120" className="my-3 w-full rounded-2xl bg-amber-50" aria-label="전선은 평지, 저항은 오르막">
      <path d={flat} stroke="#0f172a" strokeWidth={4} fill="none" strokeLinecap="round" />
      <text x={12} y={18} fontSize={12} fontWeight={800} fill="#0f172a">
        전선 = 평평한 길 (쌩쌩)
      </text>
      {dots(flat, 1.6)}
      <path d={hill} stroke="#ea580c" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M100 95 L150 62 L200 95 Z" fill="#fed7aa" opacity={0.6} />
      <text x={12} y={114} fontSize={12} fontWeight={800} fill="#c2410c">
        저항 = 오르막길 (낑낑, 덜 흘러요)
      </text>
      {dots(hill, 4)}
    </svg>
  );
}

const nextBtn =
  "rounded-2xl bg-amber-400 py-3 text-sm font-black text-[#0F172A] shadow-sm transition hover:bg-amber-300 active:scale-[0.98]";

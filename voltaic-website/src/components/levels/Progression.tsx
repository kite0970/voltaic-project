"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { EXAM, PLANS, POINTS } from "@/lib/curriculum";
import { levelSpec } from "@/lib/levels";
import { QUIZZES, type Question, endlessQuestion, optionOrder, questionById, quizBatch } from "@/lib/quizzes";
import { BATCH_SIZE, useBatch, useBatches } from "@/store/batches";
import { usePromotion, useProfile } from "@/store/profile";
import { chooseLevel } from "./LevelChooser";

/** 승급 진행: 지금 수준에서 모은 점수와 승급 기준 */
export function PromotionCard({ compact }: { compact?: boolean }) {
  const { level, points, plan, ready } = usePromotion();
  const [exam, setExam] = useState(false);
  if (!level || !plan?.next) return null;
  const spec = levelSpec(level);
  const next = levelSpec(plan.next);
  const pct = Math.min(100, (points / plan.threshold) * 100);
  return (
    <div className={`rounded-2xl border p-3 ${ready ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"}`}>
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-black text-slate-500">
          {spec.playful ? "🎓 " : ""}승급까지 · 다음: {next.name}
        </span>
        <span className="font-mono text-xs font-black text-[#0F172A]">
          {points} / {plan.threshold}점
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all ${ready ? "bg-emerald-500" : "bg-amber-400"}`} style={{ width: `${pct}%` }} />
      </div>
      {!compact && (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">{plan.how}로 점수를 모아요. 같은 문제는 한 번만 점수가 돼요.</p>
      )}
      {ready && (
        <button
          onClick={() => setExam(true)}
          className="mt-2 w-full rounded-xl bg-emerald-600 py-2 text-xs font-black text-white hover:bg-emerald-700"
        >
          승급 시험 보기 ({EXAM.size}문제 중 {EXAM.pass}개 이상) →
        </button>
      )}
      {exam && <ExamModal onClose={() => setExam(false)} />}
    </div>
  );
}

/**
 * 문제 묶음: 단계에 따라 5~10개. 안 푼 정해진 문제부터, 다 풀면 새로 만든 계산 문제.
 * "다른 문제 더 풀기"를 누르면 아직 안 푼 문제로 새 묶음을 만든다. 맞히면 그 수준 점수 +5.
 */
export function PracticePanel({ title = "연습 문제" }: { title?: string }) {
  const level = useProfile((s) => s.level)!;
  // 엔지니어·프로는 전문가 수준이라 예전 방식 그대로 (한 문제씩)
  return level === "engineer" || level === "pro" ? <ExpertPractice /> : <BatchPractice title={title} />;
}

function BatchPractice({ title }: { title: string }) {
  const level = useProfile((s) => s.level)!;
  // 새싹·꼬마는 수업처럼 노란색으로
  const kids = levelSpec(level).playful;
  const solved = useProfile((s) => s.solved);
  const award = useProfile((s) => s.award);
  const batchKey = `quiz:${level}`;
  const make = (round: number, previous: string[]) => quizBatch(level, useProfile.getState().solved, round, BATCH_SIZE[level], previous);
  const ids = useBatch(batchKey, make);
  const key = (id: string) => `${level}:quiz:${id}`;
  // 답을 맞혀도 해설을 읽을 수 있게 "다음"을 누를 때까지 지금 문제를 유지한다
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [earned, setEarned] = useState(false);
  const shownId = currentId && ids.includes(currentId) ? currentId : (ids.find((id) => !solved[key(id)]) ?? ids[0]);
  const current = shownId ? questionById(level, shownId) : undefined;
  if (!current) return null;
  const correct = picked === current.answer;
  const doneCount = ids.filter((id) => solved[key(id)]).length;

  const open = (id: string) => {
    setCurrentId(id);
    setPicked(null);
    setEarned(false);
  };
  const next = () => {
    // 묶음을 다 풀었으면 안 푼 문제로 새 묶음
    if (doneCount === ids.length) return renew();
    const at = ids.indexOf(current.id);
    const rest = [...ids.slice(at + 1), ...ids.slice(0, at)];
    open(rest.find((id) => !solved[key(id)]) ?? ids[(at + 1) % ids.length]);
  };
  const renew = () => {
    useBatches.getState().renew(batchKey, make);
    setCurrentId(null);
    setPicked(null);
    setEarned(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <PromotionCard />
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-black text-slate-500">{title}</span>
        <span className="text-[11px] font-bold text-slate-400">
          {doneCount} / {ids.length} 해결
        </span>
      </div>
      <div className="flex flex-wrap gap-1">
        {ids.map((id, i) => (
          <button
            key={id}
            onClick={() => open(id)}
            className={`h-7 w-7 rounded-lg text-[11px] font-black transition ${
              id === current.id
                ? kids
                  ? "bg-amber-400 text-[#0F172A]"
                  : "bg-[#0F172A] text-white"
                : solved[key(id)]
                  ? "bg-emerald-100 text-emerald-700"
                  : kids
                    ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            }`}
          >
            {solved[key(id)] && id !== current.id ? "✓" : i + 1}
          </button>
        ))}
      </div>
      <div key={current.id} className={`pop-in rounded-2xl border-2 bg-white p-4 ${kids ? "border-amber-200" : "border-slate-200"}`}>
        <p className="text-sm font-black leading-relaxed text-[#0F172A]">{current.q}</p>
        <div className="mt-3 flex flex-col gap-1.5">
          {optionOrder(current.id, current.options.length)
            .map((i) => ({ o: current.options[i], i }))
            .map(({ o, i }) => (
              <button
                key={`${current.id}-${i}-${picked === i}`}
                disabled={picked !== null && correct}
                onClick={() => {
                  setPicked(i);
                  if (i === current.answer) setEarned(award(key(current.id), POINTS.practice));
                }}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  picked === i
                    ? i === current.answer
                      ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                      : "shake border-red-300 bg-red-50 text-red-700"
                    : kids
                      ? "border-amber-100 text-slate-700 hover:border-amber-400"
                      : "border-slate-200 text-slate-700 hover:border-[#1E3A8A]"
                }`}
              >
                {o}
              </button>
            ))}
        </div>
        {picked !== null && (
          <p
            className={`mt-3 rounded-xl px-3 py-2 text-[11px] leading-relaxed ${correct ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
          >
            {correct ? (earned ? `정답! +${POINTS.practice}점 · ` : "정답! (이미 푼 문제) · ") : "다시 골라 보세요. "}
            {current.why}
          </p>
        )}
        {correct && (
          <button
            onClick={next}
            className={`mt-3 w-full rounded-xl py-2 text-xs font-bold ${kids ? "bg-amber-400 text-[#0F172A] hover:bg-amber-300" : "bg-[#1E3A8A] text-white hover:bg-[#0F172A]"}`}
          >
            다음 문제 →
          </button>
        )}
      </div>
      <button
        onClick={renew}
        className={`rounded-xl py-2.5 text-xs font-black transition ${
          doneCount === ids.length || kids
            ? "bg-amber-400 text-[#0F172A] hover:bg-amber-300"
            : "border border-slate-200 text-slate-600 hover:border-slate-400"
        }`}
      >
        🔄 다른 문제 더 풀기
      </button>
    </div>
  );
}

/**
 * 엔지니어·프로 연습 문제 (예전 방식): 안 푼 문제부터 하나씩. 맞히면 +5.
 * 다 풀면 숫자를 바꾼 새 계산 문제가 끝없이 나오고, 네 번째마다 예전 문제를 복습한다.
 */
function ExpertPractice() {
  const level = useProfile((s) => s.level)!;
  const solved = useProfile((s) => s.solved);
  const award = useProfile((s) => s.award);
  const deck = useMemo(() => QUIZZES[level] ?? [], [level]);
  const key = (q: Question) => `${level}:quiz:${q.id}`;
  const remaining = deck.filter((q) => !solved[key(q)]);
  const genDone = Object.keys(solved).filter((k) => k.startsWith(`${level}:quiz:gen-`)).length;
  const fresh = () => endlessQuestion(level, genDone + 1);
  // 답을 맞혀도 해설을 읽을 수 있게 "다음"을 누를 때까지 지금 문제를 유지한다
  const [current, setCurrent] = useState<Question | undefined>(() => remaining[0] ?? fresh());
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [earned, setEarned] = useState(false);
  if (!current) return null;
  const correct = picked === current.answer;
  const review = turn % 4 === 3 && remaining.length === 0 && !current.id.startsWith("gen-");

  const next = () => {
    const left = remaining.find((q) => q.id !== current.id);
    const t = turn + 1;
    setTurn(t);
    // 방금 푼 생성 문제는 이미 genDone에 들어가 있다
    setCurrent(left ?? (t % 4 === 3 && deck.length ? deck[Math.floor(Math.random() * deck.length)] : fresh()));
    setPicked(null);
    setEarned(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <PromotionCard />
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-black text-slate-500">연습 문제</span>
        <span className="text-[11px] font-bold text-slate-400">
          {remaining.length > 0 ? `${deck.length - remaining.length} / ${deck.length} 해결` : `♾️ 새 문제 ${genDone}개 풀었어요`}
        </span>
      </div>
      <div key={current.id} className="pop-in rounded-2xl border-2 border-slate-200 bg-white p-4">
        {(review || current.id.startsWith("gen-")) && (
          <p className={`mb-1.5 text-[10px] font-black ${review ? "text-sky-600" : "text-amber-600"}`}>
            {review ? "🔁 복습 문제 (점수 없음)" : "✨ 새 문제"}
          </p>
        )}
        <p className="text-sm font-black leading-relaxed text-[#0F172A]">{current.q}</p>
        <div className="mt-3 flex flex-col gap-1.5">
          {optionOrder(current.id, current.options.length)
            .map((i) => ({ o: current.options[i], i }))
            .map(({ o, i }) => (
              <button
                key={`${current.id}-${i}-${picked === i}`}
                disabled={picked !== null && correct}
                onClick={() => {
                  setPicked(i);
                  if (i === current.answer) setEarned(award(key(current), POINTS.practice));
                }}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  picked === i
                    ? i === current.answer
                      ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                      : "shake border-red-300 bg-red-50 text-red-700"
                    : "border-slate-200 text-slate-700 hover:border-[#1E3A8A]"
                }`}
              >
                {o}
              </button>
            ))}
        </div>
        {picked !== null && (
          <p
            className={`mt-3 rounded-xl px-3 py-2 text-[11px] leading-relaxed ${correct ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
          >
            {correct ? (earned ? `정답! +${POINTS.practice}점 · ` : "정답! (이미 푼 문제) · ") : "다시 골라 보세요. "}
            {current.why}
          </p>
        )}
        {correct && (
          <button onClick={next} className="mt-3 w-full rounded-xl bg-[#1E3A8A] py-2 text-xs font-bold text-white hover:bg-[#0F172A]">
            다음 문제 →
          </button>
        )}
      </div>
    </div>
  );
}

/** 승급 시험: 지금 수준 문제에서 무작위로 출제, 기준 이상 맞히면 다음 수준으로 */
function ExamModal({ onClose }: { onClose(): void }) {
  const level = useProfile((s) => s.level)!;
  const plan = PLANS[level];
  const [questions] = useState(() => shuffle(QUIZZES[level] ?? []).slice(0, EXAM.size));
  const [answers, setAnswers] = useState<number[]>([]);
  const index = answers.length;
  const done = index >= questions.length;
  const score = answers.filter((a, i) => a === questions[i].answer).length;
  const passed = done && score >= EXAM.pass;
  const next = plan.next ? levelSpec(plan.next) : undefined;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-6 backdrop-blur-sm">
      <div className="pop-in w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <p className="text-xs font-black text-slate-400">
            승급 시험 · {levelSpec(level).name} → {next?.name}
          </p>
          <button onClick={onClose} className="text-sm text-slate-400 hover:text-slate-700" aria-label="닫기">
            ✕
          </button>
        </div>
        {!done ? (
          <>
            <div className="mt-3 flex gap-1">
              {questions.map((q, i) => (
                <span
                  key={q.id}
                  className={`h-2 flex-1 rounded-full ${i < index ? (answers[i] === q.answer ? "bg-emerald-500" : "bg-red-400") : i === index ? "bg-amber-400" : "bg-slate-200"}`}
                />
              ))}
            </div>
            <p className="mt-4 text-base font-black leading-relaxed text-[#0F172A]">
              {index + 1}. {questions[index].q}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {optionOrder(questions[index].id, questions[index].options.length)
                .map((i) => ({ o: questions[index].options[i], i }))
                .map(({ o, i }) => (
                  <button
                    key={`${index}-${i}`}
                    onClick={() => setAnswers((a) => [...a, i])}
                    className="rounded-xl border-2 border-slate-200 px-4 py-2.5 text-left text-sm font-bold text-slate-700 transition hover:border-[#1E3A8A]"
                  >
                    {o}
                  </button>
                ))}
            </div>
          </>
        ) : (
          <div className="mt-4 text-center">
            <p className="text-5xl">{passed ? "🎓" : "📚"}</p>
            <p className="mt-2 text-xl font-black text-[#0F172A]">
              {questions.length}문제 중 {score}개 정답 — {passed ? "합격!" : "아쉬워요"}
            </p>
            <ul className="mt-4 flex flex-col gap-1.5 text-left">
              {questions.map((q, i) => (
                <li
                  key={q.id}
                  className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed ${answers[i] === q.answer ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}
                >
                  {answers[i] === q.answer ? "⭕" : "❌"} {q.q} — {q.why}
                </li>
              ))}
            </ul>
            {passed && next ? (
              <button
                onClick={() => {
                  onClose();
                  chooseLevel(next.id);
                }}
                className="mt-5 w-full rounded-2xl bg-emerald-600 py-3 text-sm font-black text-white hover:bg-emerald-700"
              >
                {next.badge ?? ""} {next.name}(으)로 올라가기 →
              </button>
            ) : (
              <button onClick={onClose} className="mt-5 w-full rounded-2xl bg-[#0F172A] py-3 text-sm font-black text-white">
                복습하고 다시 도전하기
              </button>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

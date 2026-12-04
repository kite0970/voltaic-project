"use client";

import { useEffect, useMemo, useState } from "react";
import { PartIcon, btn } from "../../design/kit";
import { sfx } from "../../design/sound";
import { DIAGRAMS, KIND_MEAN, KIND_NAME, initialOn, run } from "../learn/diagrams";
import { Glyph, LiveDiagram } from "../learn/LiveDiagram";
import { GUIDE } from "../symbols";

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** 기호 퀴즈: 가운데 기호를 보고 실물 3개 중 고르기 */
function Quiz({ onClose }: { onClose(): void }) {
  const qs = useMemo(
    () =>
      shuffle(GUIDE)
        .slice(0, 8)
        .map((g) => ({ g, options: shuffle([g, ...shuffle(GUIDE.filter((o) => o.kind !== g.kind)).slice(0, 2)]) })),
    [],
  );
  const [n, setN] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const done = n >= qs.length;
  const q = qs[Math.min(n, qs.length - 1)];
  const choose = (i: number) => {
    if (pick !== null) return;
    const ok = q.options[i].kind === q.g.kind;
    if (ok) {
      sfx.ok();
      setScore((x) => x + 1);
    } else sfx.warn();
    setPick(i);
  };
  const next = () => {
    sfx.click();
    setPick(null);
    setN((x) => x + 1);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="전기 기호 퀴즈" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <div className="w-full max-w-[720px] rounded-md bg-surface shadow-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-title font-bold">전기 기호 퀴즈</p>
          <div className="flex items-center gap-3">
            <span className="num text-body text-ink-3">{done ? `${qs.length} / ${qs.length}` : `${n + 1} / ${qs.length}`}</span>
            <button onClick={onClose} className={btn.ghost}>
              닫기
            </button>
          </div>
        </div>
        {done ? (
          <div className="flex flex-col items-center gap-3 px-5 py-12">
            <p className="num text-[48px] font-extrabold leading-none">
              {score}
              <span className="text-[24px] text-ink-3"> / {qs.length}</span>
            </p>
            <p className="text-lead text-ink-2">{score === qs.length ? "모두 맞았습니다" : "틀린 기호는 위 표에서 다시 확인합니다"}</p>
            <button
              onClick={() => {
                setN(0);
                setScore(0);
                setPick(null);
              }}
              className={`${btn.primary} mt-2`}
            >
              다시 풀기
            </button>
          </div>
        ) : (
          <div className="px-5 py-6">
            <p className="text-center text-body font-semibold text-ink-2">이 기호는 어떤 부품입니까?</p>
            <div className="mx-auto my-4 flex h-[180px] w-full max-w-[420px] items-center justify-center rounded-md border border-line bg-white">
              <Glyph kind={q.g.kind} size={260} />
            </div>
            <ul className="grid grid-cols-3 gap-3">
              {q.options.map((o, i) => {
                const right = o.kind === q.g.kind;
                const state = pick === null ? "" : right ? "border-ok bg-ok-soft" : pick === i ? "border-danger bg-danger-soft" : "opacity-50";
                return (
                  <li key={o.img}>
                    <button onClick={() => choose(i)} className={`flex w-full flex-col items-center gap-2 rounded-md border-2 p-4 transition ${state || "border-line hover:border-primary-hover"}`}>
                      <PartIcon id={o.img} size={88} />
                      <span className="text-body font-bold">{pick === null ? `${i + 1}번` : KIND_NAME[o.kind]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {pick !== null && (
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className={`text-body font-semibold ${q.options[pick].kind === q.g.kind ? "text-ok-ink" : "text-danger-ink"}`}>
                  {q.options[pick].kind === q.g.kind ? "맞습니다." : `정답은 ${KIND_NAME[q.g.kind]}입니다.`} <span className="font-normal text-ink-2">{KIND_MEAN[q.g.kind]}</span>
                </p>
                <button onClick={next} className={btn.primary}>
                  {n + 1 >= qs.length ? "결과 보기" : "다음"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function SymbolGuide() {
  const [quiz, setQuiz] = useState(false);
  const d = DIAGRAMS[0];
  const on = useMemo(() => ({ ...initialOn(d), SW1: true }), [d]);
  const r = useMemo(() => run(d, on), [d, on]);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-line-strong bg-surface-sunken text-caption text-ink-3">
                <th className="px-4 py-2.5 font-semibold">실물</th>
                <th className="px-4 py-2.5 font-semibold">전기 기호</th>
                <th className="px-4 py-2.5 font-semibold">이름</th>
                <th className="hidden px-4 py-2.5 font-semibold md:table-cell">읽는 법</th>
              </tr>
            </thead>
            <tbody>
              {GUIDE.map((g) => (
                <tr key={g.img} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-2">
                    <PartIcon id={g.img} size={56} />
                  </td>
                  <td className="px-4 py-2">
                    <Glyph kind={g.kind} size={120} />
                  </td>
                  <td className="px-4 py-2">
                    <p className="text-lead font-bold">{KIND_NAME[g.kind]}</p>
                    <p className="num text-caption text-ink-3">{g.code}</p>
                  </td>
                  <td className="hidden px-4 py-2 text-body text-ink-2 md:table-cell">{KIND_MEAN[g.kind]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="flex h-fit flex-col gap-3 lg:sticky lg:top-[120px]">
          <div className="overflow-hidden rounded-md border border-line bg-surface">
            <p className="border-b border-line px-3 py-2 text-caption font-semibold text-ink-3">예: 손전등 회로도</p>
            <div className="blueprint">
              <LiveDiagram d={d} r={r} on={on} onToggle={() => {}} onPress={() => {}} />
            </div>
          </div>
          <button onClick={() => (sfx.click(), setQuiz(true))} className={`${btn.primary} h-12 text-lead`}>
            전기 기호 퀴즈 풀기
          </button>
        </aside>
      </div>
      {quiz && <Quiz onClose={() => setQuiz(false)} />}
    </div>
  );
}

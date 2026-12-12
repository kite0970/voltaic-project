"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { sfx } from "../../design/sound";
import { PartIcon, Readout, StatusStrip, btn } from "../../design/kit";
import { useProgress, progress } from "../progress";
import { DIAGRAMS, KIND_IMG, KIND_MEAN, KIND_NAME, initialOn, run, type DKind, type DState, type Diagram } from "./diagrams";
import { Glyph, LiveDiagram } from "./LiveDiagram";
import { Glossed } from "../Glossary";
import { CheckMark } from "../CheckMark";

const fmtI = (a: number) => (a < 0.001 ? "0" : a < 1 ? (a * 1000).toFixed(a < 0.01 ? 1 : 0) : a.toFixed(2));

/** 지금 회로가 어떤 상태인지 한 줄로 */
function explain(d: Diagram, on: Record<string, boolean>, total: number, bright: Record<string, number>) {
  const loads = d.parts.filter((p) => p.kind === "lamp" || p.kind === "led");
  const lit = loads.filter((p) => (bright[p.id] ?? 0) > 0.05);
  if (total > 0 && lit.length)
    return {
      tone: "ok" as const,
      title: `${lit.map((p) => p.code).join(", ")} 점등. 전류가 회로를 한 바퀴 돌고 있습니다.`,
      hint: "전원 +극에서 나온 전류가 스위치와 저항, 부하를 거쳐 -극으로 돌아와야 회로가 정상 동작합니다. 전선 위 점이 빠를수록 전류가 큽니다.",
    };
  const open = d.parts.filter((p) => (p.kind === "switch" || p.kind === "push") && !on[p.id]);
  return {
    tone: "info" as const,
    title: open.length ? `${open.map((p) => p.code).join(", ")} 스위치가 열려 있어 전류가 흐르지 않습니다.` : "전류가 흐르지 않습니다.",
    hint: open.some((p) => p.kind === "push") ? "누름 버튼은 누르고 있는 동안만 닫힙니다. 회로도 위의 버튼을 길게 누르십시오." : "회로도 위의 스위치를 눌러 닫으십시오. 키보드에서는 Tab 키로 선택하고 Space 키로 조작합니다.",
  };
}

export default function LearnView() {
  const prog = useProgress();
  const [idx, setIdx] = useState(0);
  const d = DIAGRAMS[idx];
  const [on, setOn] = useState<Record<string, boolean>>(() => initialOn(d));
  const [done, setDone] = useState<number>(0); // 해 볼 일 중 앞에서부터 몇 개 했는지
  const [answers, setAnswers] = useState<Record<number, number>>({}); // 읽기·예측 문제에 고른 답
  const [table, setTable] = useState(false);
  const quizDone = d.quiz.every((q, i) => answers[i] === q.answer);
  const r = useMemo(() => run(d, on), [d, on]);
  const state: DState = { on, bright: r.bright, total: r.total };

  // 해 볼 일은 순서대로 체크한다
  useEffect(() => {
    if (!quizDone || done >= d.tasks.length) return;
    if (d.tasks[done].ok(state)) {
      sfx.ok();
      setDone((n) => n + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, done, d, quizDone]);

  useEffect(() => {
    if (quizDone && done >= d.tasks.length) progress.diagramDone(d.id);
  }, [done, d, quizDone]);

  const pick = (i: number) => {
    sfx.click();
    setIdx(i);
    setOn(initialOn(DIAGRAMS[i]));
    setDone(0);
    setAnswers({});
  };
  const toggle = (id: string) => {
    sfx.click();
    setOn((o) => ({ ...o, [id]: !o[id] }));
  };
  const press = (id: string, down: boolean) => {
    if (down) sfx.press();
    setOn((o) => (o[id] === down ? o : { ...o, [id]: down }));
  };
  const reset = () => {
    sfx.click();
    setOn(initialOn(d));
    setDone(0);
  };

  const s = explain(d, on, r.total, r.bright);
  const loads = d.parts.filter((p) => p.kind === "lamp" || p.kind === "led");
  const kinds = [...new Set(d.parts.map((p) => p.kind))];
  const allDone = quizDone && done >= d.tasks.length;
  const stage = !quizDone ? 0 : done < d.tasks.length ? 1 : 2;
  const next = DIAGRAMS[idx + 1];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      {/* 회로도 목록 */}
      <nav aria-label="회로도 목록" className="h-fit min-w-0 rounded-md border border-line bg-surface lg:col-span-2">
        <p className="border-b border-line px-4 py-2.5 text-body font-semibold">초보자 회로도</p>
        <ol className="flex flex-wrap gap-1 p-2">
          {DIAGRAMS.map((x, i) => {
            const ok = prog.diagrams.includes(x.id);
            const cur = i === idx;
            return (
              <li key={x.id} className="shrink-0">
                <button
                  onClick={() => pick(i)}
                  aria-current={cur ? "true" : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-body transition ${cur ? "bg-primary-soft font-semibold text-primary" : "text-ink-2 hover:bg-surface-sunken"}`}
                >
                  <span
                    className={`num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      ok ? "bg-ok text-ink" : cur ? "bg-primary text-primary-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"
                    }`}
                  >
                    {ok ? <CheckMark label="완료" /> : x.no}
                  </span>
                  <span className="whitespace-nowrap">{x.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-line px-4 py-3">
          <Link href="/learn/lessons" className="text-caption font-semibold text-primary hover:underline">
            기초 강의와 실무 도면 더 보기 →
          </Link>
        </div>
      </nav>

      {/* 회로도 */}
      <section className="flex min-w-0 flex-col gap-4">
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <p className="text-caption font-semibold text-primary">회로도 {d.no}</p>
              <h2 className="text-title font-bold">{d.title}</h2>
              <p className="mt-0.5 text-body text-ink-2">{d.line}</p>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => (sfx.click(), setTable(true))} className={btn.secondary}>
                기호가 기억이 안 납니다
              </button>
              <button onClick={reset} className={btn.ghost}>
                처음 상태로
              </button>
            </div>
          </div>
          {/* 기호 참고 띠: 지금 도면에 나온 기호만 차분한 잉크와 보더 톤으로. 접을 수 있다 */}
          <details open className="group border-b border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2 text-caption font-semibold text-ink-2">
              <span>기호 참고: 이 도면에 쓰인 기호 {kinds.length}종</span>
              <span className="text-ink-3 group-open:hidden">펼치기</span>
              <span className="hidden text-ink-3 group-open:inline">접기</span>
            </summary>
            <ul className="flex flex-wrap gap-2 px-4 pb-3">
              {kinds.map((k) => (
                <li key={k} className="flex items-center gap-2 rounded-sm border border-line bg-surface px-2 py-1">
                  <Glyph kind={k} size={40} />
                  <span className="text-caption font-semibold text-ink">{KIND_NAME[k]}</span>
                </li>
              ))}
            </ul>
          </details>
          <div className="blueprint px-2 py-3 sm:px-6">
            <div className="mx-auto max-w-[720px]">
              <LiveDiagram d={d} r={r} on={on} onToggle={toggle} onPress={press} />
            </div>
          </div>
          <StatusStrip tone={s.tone} title={s.title} hint={s.hint} />
        </div>

        <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-3">
          <Readout name="전류" unitName="흐르는 양" value={fmtI(Math.abs(r.total))} unit={Math.abs(r.total) < 1 ? "mA" : "A"} tip="건전지에서 나가는 전기의 양" active={r.total > 0} />
          <Readout name="전압" unitName="미는 힘" value="9" unit="V" tip="건전지가 미는 힘은 늘 9V" />
          <div className="bg-surface px-3 py-3">
            <p className="text-caption font-semibold text-ink-2">밝기</p>
            <ul className="mt-1.5 flex flex-col gap-1.5">
              {loads.map((p) => {
                const b = Math.min(1, r.bright[p.id] ?? 0);
                return (
                  <li key={p.id} className="flex items-center gap-2 text-caption">
                    <span className="num w-10 shrink-0 text-ink-3">{p.code}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-flow transition-[width] duration-300" style={{ width: `${b * 100}%` }} />
                    </span>
                    <span className="num w-9 text-right text-ink-2">{Math.round(b * 100)}%</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {allDone && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-ok bg-ok-soft px-4 py-3">
            <p className="text-body font-semibold text-ok-ink">회로도 {d.no} 확인을 완료했습니다.</p>
            {next ? (
              <button onClick={() => pick(idx + 1)} className={btn.primary}>
                다음 회로도 {next.title} →
              </button>
            ) : (
              <Link href="/safety" className={btn.primary}>
                4단계 제품 분리 및 회로 넣기로 →
              </Link>
            )}
          </div>
        )}
      </section>

      {/* 확인 항목, 알아 두기, 기호: 지금 진행할 카드 하나만 펼친다 */}
      <aside className="flex min-w-0 flex-col gap-4">
        <div className="rounded-md border-2 border-ink bg-surface">
          <ol className="grid grid-cols-3 border-b border-line text-center text-caption font-bold">
            {["1 읽기와 예측", "2 눌러 확인", "3 정리"].map((t, i) => (
              <li key={t} className={`px-1 py-2.5 ${i === stage ? "bg-accent-soft text-ink" : i < stage ? "bg-ok-soft text-ok-ink" : "text-ink-3"}`}>
                {i < stage ? <CheckMark label="완료" /> : null} 
                {t}
              </li>
            ))}
          </ol>
          <div className="flex flex-col gap-3 p-4">
            {quizDone && (
              <p className="flex items-center justify-between rounded-sm border border-line bg-surface px-3 py-2 text-caption font-semibold text-ink-2">
                읽기와 예측 완료
                <span className="num text-ok-ink">
                  {d.quiz.length}/{d.quiz.length}
                </span>
              </p>
            )}
            {!quizDone && d.quiz.map((q, qi) => {
              const pickd = answers[qi];
              const right = pickd === q.answer;
              return (
                <div key={q.q} className="rounded-sm border border-line bg-surface-sunken p-3">
                  <p className="text-caption font-bold text-primary">{q.kind}</p>
                  <p className="mt-0.5 text-body font-semibold">{q.q}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {q.options.map((o, oi) => (
                      <button
                        key={o}
                        onClick={() => {
                          if (right) return;
                          if (oi === q.answer) sfx.ok();
                          else sfx.warn();
                          setAnswers((a) => ({ ...a, [qi]: oi }));
                        }}
                        className={`rounded-sm border px-3 py-1.5 text-body font-semibold transition ${
                          pickd === oi ? (oi === q.answer ? "border-ok bg-ok text-ink" : "border-danger bg-danger-soft text-danger-ink") : "border-line-strong bg-surface hover:border-primary-hover"
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                  {pickd !== undefined && (
                    <p className={`mt-2 text-caption leading-5 ${right ? "text-ok-ink" : "text-danger-ink"}`}>
                      <b>{right ? "맞습니다." : "다시 골라 보십시오."}</b> {right && <Glossed text={q.why} />}
                    </p>
                  )}
                </div>
              );
            })}
            <div className={quizDone ? "" : "rounded-sm border border-line px-3 py-2"}>
              <p className="flex items-baseline justify-between text-body font-semibold">
                눌러서 확인하기
                <span className="num text-caption text-ink-3">
                  {Math.min(done, d.tasks.length)}/{d.tasks.length}
                </span>
              </p>
              {!quizDone && <p className="mt-0.5 text-caption text-ink-3">위 문제를 먼저 풀면 이 항목이 열립니다.</p>}
              {quizDone && <ol className="mt-2 flex flex-col gap-2">
                {d.tasks.map((t, i) => {
                  const ok = i < done;
                  const cur = quizDone && i === done;
                  return (
                    <li key={t.text} className={`flex items-start gap-2.5 text-body ${ok ? "text-ink-3" : cur ? "font-semibold text-ink" : "text-ink-3"}`}>
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${ok ? "bg-ok text-ink" : cur ? "bg-primary text-primary-ink" : "ring-1 ring-line-strong"}`}>{ok ? <CheckMark label="완료" /> : i + 1}</span>
                      <span className={ok ? "line-through decoration-ink-disabled" : ""}>{t.text}</span>
                    </li>
                  );
                })}
              </ol>}
            </div>
            {allDone && (
              <div className="rounded-sm border-l-4 border-ok bg-ok-soft px-3 py-2.5">
                <p className="text-caption font-bold text-ok-ink">정리</p>
                <p className="mt-0.5 text-body text-ink">
                  <Glossed text={d.sum} />
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="rounded-md border border-line bg-surface">
          <p className="border-b border-line px-4 py-2.5 text-body font-semibold">알아 두기</p>
          <ul className="flex flex-col divide-y divide-line">
            {d.know.map((k) => (
              <li key={k.t} className="px-4 py-3">
                <p className="text-body font-bold">{k.t}</p>
                <p className="mt-0.5 text-body text-ink-2">
                  <Glossed text={k.d} />
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-md border border-line bg-surface">
          <p className="border-b border-line px-4 py-2.5 text-body font-semibold">이 회로도의 실물과 기호</p>
          <SymbolRows kinds={kinds} compact />
          <p className="border-t border-line px-4 py-2 text-caption text-ink-3">
            생김새가 헷갈리면{" "}
            <Link href="/parts" className="font-semibold text-primary hover:underline">
              1단계 부품
            </Link>
            에서 다시 봅니다.
          </p>
        </div>
      </aside>
      {table && <SymbolTable onClose={() => setTable(false)} first={kinds} />}
    </div>
  );
}

const ALL_KINDS: DKind[] = ["battery", "switch", "push", "resistor", "lamp", "led", "buzzer", "motor"];

function SymbolRows({ kinds, compact }: { kinds: DKind[]; compact?: boolean }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-line text-caption text-ink-3">
          <th className="px-4 py-2 font-semibold">실물</th>
          <th className="px-2 py-2 font-semibold">기호</th>
          <th className="px-4 py-2 font-semibold">이름</th>
        </tr>
      </thead>
      <tbody>
        {kinds.map((k) => (
          <tr key={k} className="border-b border-line last:border-b-0">
            <td className="px-4 py-2">
              <PartIcon id={KIND_IMG[k]} size={compact ? 40 : 64} />
            </td>
            <td className="px-2 py-2">
              <Glyph kind={k} size={compact ? 64 : 104} />
            </td>
            <td className="px-4 py-2">
              <p className="text-body font-bold">{KIND_NAME[k]}</p>
              {!compact && <p className="text-caption text-ink-2">{KIND_MEAN[k]}</p>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 기호 표: 실물은 왼쪽, 기호는 오른쪽 */
function SymbolTable({ onClose, first }: { onClose(): void; first: DKind[] }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const kinds = [...first, ...ALL_KINDS.filter((k) => !first.includes(k))];
  return (
    <div role="dialog" aria-modal="true" aria-label="기호 표" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={onClose}>
      <div className="max-h-[86vh] w-full max-w-[640px] overflow-y-auto rounded-md bg-surface shadow-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
          <p className="text-title font-bold">실물과 기호 표</p>
          <button onClick={onClose} className={btn.ghost}>
            닫기 Esc
          </button>
        </div>
        <p className="px-4 pt-3 text-caption text-ink-3">위쪽은 지금 회로도에 나온 부품입니다.</p>
        <SymbolRows kinds={kinds} />
      </div>
    </div>
  );
}

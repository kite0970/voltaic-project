"use client";

import Link from "next/link";
import { useState } from "react";
import { SCENARIOS } from "../../design/circuit";
import { LIBRARY, PartIcon, btn } from "../../design/kit";
import { CHECK_ITEMS, STEPS, isDone } from "../flow";
import { CIRCUIT_KEY, progress, useProgress } from "../progress";
import { DIAGRAMS } from "../learn/diagrams";
import { CheckMark } from "../CheckMark";

const PART_NAME: Record<string, string> = { ...Object.fromEntries(LIBRARY.flatMap((g) => g.items.map(([id, name]) => [id, name]))), multimeter: "멀티미터" };

function Box({ title, count, children, href, empty }: { title: string; count: string; children: React.ReactNode; href: string; empty: boolean }) {
  return (
    <div className="flex flex-col rounded-md border border-line bg-surface">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
        <span className="text-body font-semibold">{title}</span>
        <span className="num text-caption text-ink-3">{count}</span>
      </div>
      <div className="flex-1 p-4">{empty ? <p className="text-body text-ink-3">아직 없습니다.</p> : children}</div>
      <div className="border-t border-line px-4 py-2.5">
        <Link href={href} className="text-caption font-semibold text-primary hover:underline">
          하러 가기 →
        </Link>
      </div>
    </div>
  );
}

export default function MeView() {
  const p = useProgress();
  const [ask, setAsk] = useState(false);
  const done = STEPS.filter((s) => isDone(s, p)).length;
  return (
    <div className="flex flex-col gap-6">
      <ol className="grid gap-2 sm:grid-cols-5">
        {STEPS.map((s) => {
          const c = s.count(p);
          const ok = c.done >= c.of;
          return (
            <li key={s.no}>
              <Link href={s.href} className={`flex h-full flex-col gap-2 rounded-md border bg-surface px-3 py-3 transition hover:border-primary-hover ${ok ? "border-ok" : "border-line"}`}>
                <span className="flex items-center gap-2 text-body font-bold">
                  <span className={`num flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${ok ? "bg-ok text-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"}`}>{ok ? <CheckMark label="완료" /> : s.no}</span>
                  {s.label}
                </span>
                <span className="text-caption text-ink-2">{s.goal}</span>
                <span className="mt-auto flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span className={`block h-full ${ok ? "bg-ok" : "bg-primary"}`} style={{ width: `${(c.done / c.of) * 100}%` }} />
                  </span>
                  <span className="num text-caption text-ink-3">
                    {c.done}/{c.of}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="text-body text-ink-2">
        다섯 단계 중 <b className="num text-ink">{done}</b>단계를 끝냈습니다.
      </p>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Box title="살펴본 부품" count={`${p.parts.length}개`} href="/parts" empty={!p.parts.length}>
          <ul className="flex flex-wrap gap-2">
            {p.parts.map((id) => (
              <li key={id} className="flex items-center gap-1.5 rounded-sm bg-surface-sunken py-1 pl-1 pr-2 text-caption text-ink-2">
                <PartIcon id={id} size={24} />
                {PART_NAME[id] ?? id}
              </li>
            ))}
          </ul>
        </Box>
        <Box title="회로 연결" count={`${p.builds}번 켬`} href="/build" empty={!p.builds}>
          <p className="text-body text-ink-2">
            직접 이은 회로로 불을 <b className="num text-ink">{p.builds}</b>번 켰습니다. 만든 회로는 이 브라우저에 저장돼 있어서 회로 연결에 다시 가면 이어서 할 수 있습니다.
          </p>
        </Box>
        <Box title="끝낸 회로도" count={`${p.diagrams.length}/${DIAGRAMS.length}`} href="/learn" empty={!p.diagrams.length}>
          <ul className="flex flex-col gap-1">
            {DIAGRAMS.filter((d) => p.diagrams.includes(d.id)).map((d) => (
              <li key={d.id} className="text-body text-ink-2">
                <span className="num mr-1.5 text-ink-3">{d.no}</span>
                {d.title}
              </li>
            ))}
          </ul>
        </Box>
        <Box title="해 본 위험한 실수" count={`${p.dangers.length}가지`} href="/safety" empty={!p.dangers.length}>
          <ul className="flex flex-col gap-1">
            {SCENARIOS.filter((s) => p.dangers.includes(s.id)).map((s) => (
              <li key={s.id} className="text-body text-ink-2">
                {s.title} <span className="text-caption text-ink-3">{s.how}</span>
              </li>
            ))}
          </ul>
        </Box>
      </div>

      <section className="rounded-md border-2 border-line-strong bg-surface">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-title font-bold">실수 노트</p>
            <p className="text-caption text-ink-3">작업판 점검에서 나온 위험이 모입니다. 자주 나온 것이 위에 옵니다.</p>
          </div>
          {p.mistakes.length > 0 && (
            <button onClick={() => progress.clearMistakes()} className={btn.ghost}>
              노트 비우기
            </button>
          )}
        </div>
        {p.mistakes.length ? (
          <ul className="divide-y divide-line">
            {[...p.mistakes]
              .sort((a, b) => b.n - a.n || b.at - a.at)
              .map((m) => (
                <li key={m.code} className="flex items-start gap-4 px-4 py-3">
                  <span className="num flex h-10 min-w-10 items-center justify-center rounded-md bg-danger-soft px-2 text-body font-extrabold text-danger-ink">{m.n}번</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body font-bold">{m.title}</p>
                    <p className="text-caption text-ink-2">{m.why}</p>
                  </div>
                  <span className="num shrink-0 text-caption text-ink-3">{new Date(m.at).toLocaleDateString("ko-KR")}</span>
                </li>
              ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-body text-ink-3">
            아직 기록이 없습니다.{" "}
            <Link href="/safety#board" className="font-semibold text-primary hover:underline">
              안전 점검 작업판
            </Link>
            에서 점검하다 위험한 연결이 생기면 여기에 모입니다.
          </p>
        )}
      </section>

      <div className="rounded-md border border-line bg-surface px-4 py-3">
        <p className="text-body font-semibold">제작 준비</p>
        <p className="mt-1 text-body text-ink-2">
          사물에 부품 넣기 {p.assembly ? "끝냄" : "아직"} / 점검표 <span className="num">{CHECK_ITEMS.filter((c) => p.checks.includes(c.id)).length}/{CHECK_ITEMS.length}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface-sunken px-4 py-3">
        <p className="flex-1 text-caption text-ink-3">기록은 로그인 없이 이 브라우저에만 저장됩니다. 다른 기기나 사생활 보호 창에서는 보이지 않습니다.</p>
        {ask ? (
          <span className="flex items-center gap-2">
            <span className="text-caption font-semibold text-danger-ink">기록을 모두 지우시겠습니까? 되돌릴 수 없습니다.</span>
            <button
              onClick={() => {
                try {
                  localStorage.removeItem(CIRCUIT_KEY);
                } catch {
                  /* 저장소를 못 쓰면 넘어간다 */
                }
                progress.reset();
                setAsk(false);
              }}
              className={btn.danger}
            >
              모두 지우기
            </button>
            <button onClick={() => setAsk(false)} className={btn.ghost}>
              그만두기
            </button>
          </span>
        ) : (
          <button onClick={() => setAsk(true)} className={btn.secondary}>
            기록 지우기
          </button>
        )}
      </div>
    </div>
  );
}

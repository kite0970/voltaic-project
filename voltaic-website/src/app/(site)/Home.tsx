"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SCENARIOS } from "../design/circuit";
import { PartIcon, PartImg, btn, v } from "../design/kit";
import { SYMBOLS, Sym } from "../design/sections";
import { sfx } from "../design/sound";
import { CHECK_ITEMS, EXTRA, STEPS, TRYABLE_DANGERS, isDone, nextStep, type FlowStep } from "./flow";
import { useProgress, type Progress } from "./progress";
import { DIAGRAMS, initialOn, run } from "./learn/diagrams";
import { OBJECTS } from "./objects";
import { LiveDiagram } from "./learn/LiveDiagram";
import { HeroBench } from "./HeroBench";
import { WireBand } from "./WireBand";
import { RailCard, RailKV, Section, SectionHead, toTop } from "./Frame";

const PartStage3D = dynamic(() => import("./parts/PartStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 부품 불러오는 중…</div>,
});

/* 단계마다: 여기서 하는 일 세 줄 */
const DOES: Record<number, string[]> = {
  1: ["필수 부품 5가지를 3D로 돌려 보며 생김새를 익힙니다", "점선 동그라미를 누르면 단자, 다리가 무엇인지 알려 줍니다", "부품마다 회로도에서 쓰는 기호를 같이 익힙니다"],
  2: ["부품을 판 위에 놓고 단자끼리 전선으로 잇습니다", "PB1을 누르면 실제로 계산한 전류가 흐릅니다", "틀리면 왜 안 되는지, 어떻게 고치는지 바로 알려 줍니다"],
  3: ["부품 대신 기호로 그린 회로도를 읽습니다", "스위치를 누르면 접점이 닫히고 전류 점이 흐릅니다", "직렬, 병렬, 누름 버튼까지 하나씩 해 봅니다"],
  4: ["손전등, 도어락, 선풍기처럼 만들 사물을 먼저 고릅니다", "그 사물의 회로를 작업판에서 켜 보며 점검합니다", "위험한 연결이 생기면 원인과 위험도를 바로 알려 줍니다"],
  5: ["고른 사물의 나사를 풀어 열고 회로 부품을 넣습니다", "고른 사물의 실물 배선도를 보고 인쇄합니다", "점검표를 모두 O로 채우면 장바구니가 열립니다"],
};

function Bar({ done, of }: { done: number; of: number }) {
  const ok = done >= of;
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-line">
      <div className={`h-full rounded-full transition-[width] duration-500 ${ok ? "bg-ok" : "bg-primary"}`} style={{ width: `${(done / of) * 100}%` }} />
    </div>
  );
}

/* ── 미리보기 ── */

function PartsPreview({ p }: { p: Progress }) {
  const ids = ["battery_9v", "slideSwitch", "resistor", "led", "lamp"];
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-[360px] overflow-hidden rounded-md border border-line-strong bg-surface-sunken">
        <PartStage3D id="led" autoRotate={!open} open={open} onOpen={setOpen} onGrab={() => {}} />
        <p className="pointer-events-none absolute left-3 top-3 rounded-sm bg-surface/90 px-2.5 py-1 text-caption font-semibold text-ink">LED</p>
      </div>
      <p className="text-caption font-bold text-ink-3">실물 → 전기 기호</p>
    <ul className="grid grid-cols-5 gap-2">
      {SYMBOLS.map((s, i) => {
        const seen = p.parts.includes(ids[i]);
        return (
          <li key={s.name} className="flex flex-col items-center gap-1.5 rounded-sm border border-line bg-surface px-1 py-3">
            <PartIcon id={s.id} size={56} />
            <Sym kind={s.art} />
            <span className="flex items-center gap-1 text-caption font-semibold text-ink-2">
              {seen && <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-ok text-[9px] text-ink">✓</span>}
              {s.name}
            </span>
          </li>
        );
      })}
    </ul>
    </div>
  );
}

function BuildPreview() {
  return (
    <div className="blueprint mx-auto max-w-[620px] overflow-hidden rounded-sm border border-line-strong">
      <svg viewBox="0 0 420 220" className="block h-auto w-full">
        <path d="M118 150 H150 V70 H190 M246 70 H300 V112 M300 176 V196 H80 V176" fill="none" stroke={v("kec-dc-plus")} strokeWidth={3} strokeLinejoin="round" />
        <path d="M300 176 V196 H80 V176" fill="none" stroke={v("kec-dc-minus")} strokeWidth={3} strokeLinejoin="round" />
        <PartImg id="battery_9v" cx={96} cy={146} size={84} />
        <PartImg id="slideSwitch" cx={218} cy={70} size={60} />
        <PartImg id="lamp-on" cx={300} cy={142} size={74} />
        {[
          [150, 70],
          [300, 112],
        ].map(([x, y]) => (
          <circle key={`${x}`} cx={x} cy={y} r={4} fill={v("surface")} stroke={v("ink")} strokeWidth={1.5} />
        ))}
        <g transform="translate(344 22)">
          <rect width={58} height={22} rx={4} fill={v("ok-soft")} stroke={v("ok")} />
          <text x={29} y={15} textAnchor="middle" fontSize={10} fontWeight={700} fill={v("ok-ink")}>
            불 켜짐
          </text>
        </g>
      </svg>
    </div>
  );
}

function DiagramPreview() {
  const d = DIAGRAMS[0];
  const [on, setOn] = useState(() => initialOn(d));
  const r = useMemo(() => run(d, on), [d, on]);
  return (
    <div className="blueprint overflow-hidden rounded-sm border border-line-strong">
      <LiveDiagram
        d={d}
        r={r}
        on={on}
        onToggle={(id) => {
          sfx.click();
          setOn((o) => ({ ...o, [id]: !o[id] }));
        }}
        onPress={() => {}}
      />
      <p className="border-t border-line bg-surface px-3 py-2 text-caption text-ink-2">
        <b className="text-ink">눌러 보십시오.</b> 위쪽 스위치 SW1을 누르면 길이 이어지고 노란 전류 점이 흐릅니다.
      </p>
    </div>
  );
}

function SafetyPreview({ p }: { p: Progress }) {
  const list = SCENARIOS.filter((s) => TRYABLE_DANGERS.includes(s.id)).slice(0, 4);
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-5 gap-2">
        {OBJECTS.map((o) => (
          <li key={o.id} className={`rounded-md border-2 px-2 py-4 text-center text-body font-bold ${p.object === o.id ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface"}`}>
            {o.name}
          </li>
        ))}
      </ul>
    <ul className="grid gap-2 sm:grid-cols-2">
      {list.map((s) => {
        const tried = p.dangers.includes(s.id);
        return (
          <li key={s.id} className="flex items-start gap-3 rounded-sm border border-line bg-surface px-3 py-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
              <PartIcon id={s.part} size={34} />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-body font-bold">
                {s.title}
                {tried && <span className="rounded-sm bg-ok-soft px-1.5 text-[11px] font-bold text-ok-ink">해 봄</span>}
              </p>
              <p className="text-caption text-ink-2">{s.how}</p>
            </div>
          </li>
        );
      })}
    </ul>
    </div>
  );
}

function CheckPreview({ p }: { p: Progress }) {
  return (
    <ul className="divide-y divide-line rounded-sm border border-line bg-surface">
      <li className="flex items-center gap-2.5 px-3 py-2.5 text-body">
        <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${p.assembly ? "bg-ok text-ink" : "ring-1 ring-line-strong"}`}>{p.assembly ? "✓" : ""}</span>
        사물을 열어 회로 부품 넣기
      </li>
      {CHECK_ITEMS.slice(0, 4).map((c) => {
        const ok = p.answers[c.id] === "o";
        return (
          <li key={c.id} className="flex items-center gap-2.5 px-3 py-2.5 text-body">
            <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${ok ? "bg-ok text-ink" : "ring-1 ring-line-strong"}`}>{ok ? "✓" : ""}</span>
            {c.t}
          </li>
        );
      })}
    </ul>
  );
}

function Preview({ no, p }: { no: number; p: Progress }) {
  if (no === 1) return <PartsPreview p={p} />;
  if (no === 2) return <BuildPreview />;
  if (no === 3) return <DiagramPreview />;
  if (no === 4) return <SafetyPreview p={p} />;
  return <CheckPreview p={p} />;
}

/* ── 홈 ── */

function StepCard({ s, p, cur, here, onJump }: { s: FlowStep; p: Progress; cur: boolean; here: boolean; onJump(): void }) {
  const c = s.count(p);
  const done = isDone(s, p);
  return (
    <button
      onClick={onJump}
      aria-current={here ? "step" : undefined}
      className={`group relative flex min-h-[148px] min-w-[180px] flex-1 flex-col gap-3 rounded-md border p-4 text-left transition ${
        here || cur ? "border-primary bg-primary-soft/60" : "border-line bg-surface hover:border-primary-hover"
      }`}
    >
      <span className="flex items-center gap-2.5">
        <span
          className={`num flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-bold ${
            done ? "bg-ok text-ink" : cur ? "bg-primary text-primary-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"
          }`}
        >
          {done ? "✓" : s.no}
        </span>
        <span className={`text-[18px] font-bold ${here || cur ? "text-primary" : "text-ink"}`}>{s.label}</span>
        {cur && <span className="ml-auto rounded-sm bg-primary px-2 py-0.5 text-caption font-bold text-primary-ink">지금</span>}
      </span>
      <span className="text-body text-ink-2">{s.goal}</span>
      <span className="mt-auto">
        <Bar done={c.done} of={c.of} />
      </span>
    </button>
  );
}

/** 홈 구역 오른쪽 레일: 단계 구역 목차, 이전/다음 구역 스크롤, 해당 단계 페이지 이동, 맨 위로, 요약 */
function HomeRail({ no, here, p, onJump }: { no: number; here: number; p: Progress; onJump(n: number): void }) {
  const s = STEPS.find((x) => x.no === no);
  const c = s?.count(p);
  return (
    <>
      <div className="rail-moves">
        <span className="rail-head">SECTION / 단계 목차</span>
        <nav className="rail-toc" aria-label="홈 단계 구역">
          {STEPS.map((x) => (
            <button key={x.no} onClick={() => onJump(x.no)} className="rail-toc-item" data-state={isDone(x, p) ? "done" : (here || no) === x.no ? "active" : "open"} aria-current={(here || no) === x.no ? "step" : undefined}>
              <span className="v1-step-circle">{String(x.no).padStart(2, "0")}</span>
              <span>{x.label}</span>
            </button>
          ))}
          <button onClick={() => onJump(6)} className="rail-toc-item" data-state={no === 6 ? "active" : "open"}>
            <span className="v1-step-circle">+</span>
            <span>더 해 볼 것</span>
          </button>
        </nav>
        <div className="rail-btn-row">
          <button onClick={() => onJump(no - 1)} disabled={no <= 1} className="rail-btn">
            <span>
              <small>이전 구역</small>
              {no > 1 ? STEPS[no - 2]?.label : "없음"}
            </span>
            ↑
          </button>
          <button onClick={() => onJump(no + 1)} disabled={no >= 6} className="rail-btn">
            <span>
              <small>다음 구역</small>
              {no < 5 ? STEPS[no]?.label : no === 5 ? "더 해 볼 것" : "없음"}
            </span>
            ↓
          </button>
        </div>
      </div>
      <div className="rail-moves">
        <span className="rail-head">PAGE / 페이지 이동</span>
        {s ? (
          <Link href={s.href} className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>{s.no}단계 페이지</small>
              {s.label}
            </span>
            →
          </Link>
        ) : (
          <Link href="/me" className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>기록</small>내 기록
            </span>
            →
          </Link>
        )}
        <button onClick={toTop} className="rail-btn">
          맨 위로 <span aria-hidden>↑</span>
        </button>
      </div>
      {s && c ? (
        <RailCard head={`RAIL 0${s.no} / STAGE ${c.done >= c.of ? "DONE" : "ENERGIZED"}`} on={c.done < c.of}>
          <p className="rail-copy">{s.link.here}</p>
          <RailKV rows={[["목표", s.goal], ["진행", `${c.done} / ${c.of}`], ["앞에서", s.link.from]]} />
        </RailCard>
      ) : (
        <RailCard head="RAIL 06 / NEXT">
          <p className="rail-copy">다섯 단계를 마친 뒤 이어서 볼 곳입니다.</p>
        </RailCard>
      )}
    </>
  );
}

export default function Home() {
  const p = useProgress();
  const next = nextStep(p);
  const [here, setHere] = useState(0);
  const doneCount = STEPS.filter((s) => isDone(s, p)).length;

  // 지금 화면에 보이는 단계를 레일 목차에 표시
  useEffect(() => {
    const els = [...STEPS.map((s) => `step-${s.no}`), "step-6"].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setHere(Number(vis.target.id.split("-")[1]));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  const jump = (no: number) => {
    sfx.click();
    document.getElementById(`step-${no}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      {/* 맨 위: Volume. 1 히어로. 왼쪽 5 소개, 오른쪽 7 실시간 회로 테스트판 */}
      <section className="hero-section v1-ground">
        <WireBand bus={0} hero />
        <div className="hero-grid pt-4">
          <div className="flex min-w-0 flex-col">
            <span className="v1-tag self-start">VOL1 / 처음 배우는 전기 회로</span>
            <h1 className="mt-(--gap-kicker-head) text-hero font-bold [text-wrap:balance]">
              부품부터 실물까지 <mark className="whitespace-nowrap bg-accent px-1.5 text-ink">다섯 단계</mark>로 배우는 전기 회로
            </h1>
            <p className="mt-(--gap-head-body-hero) text-lead text-ink-2">
              Volume. 1은 전기 회로를 처음 배우는 사람을 위한 연습 사이트입니다. 부품을 익히고, 직접 이어 보고, 회로도를 읽은 뒤, 만들기 전에 안전하게 점검합니다.
            </p>
            <div className="mt-(--gap-body-action) flex flex-wrap gap-3">
              {next ? (
                <Link href={next.href} className={btn.start}>
                  <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-ink" />
                  {p.parts.length || p.builds || p.diagrams.length ? `${next.no}단계 ${next.label} 이어서 하기` : "1단계 부품부터 시작하기"}
                </Link>
              ) : (
                <Link href="/me" className={btn.start}>
                  내 기록 보기
                </Link>
              )}
              <Link href="/build" className={`${btn.secondary} min-h-14 px-6 text-[16px]`}>
                회로 연결 바로 가기
              </Link>
            </div>
            <dl className="mt-(--group-block) grid grid-cols-3 border border-line bg-surface">
              {[
                ["진행 상황", `${doneCount}/5 단계`],
                ["기록 저장", "이 브라우저"],
                ["이용 대상", "전기 회로 입문자"],
              ].map(([k, val]) => (
                <div key={k} className="border-l border-line px-4 py-3 first:border-l-0">
                  <dt className="text-caption text-ink-3">{k}</dt>
                  <dd className="num mt-1.5 text-body font-bold">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="min-w-0">
            <HeroBench />
          </div>
        </div>
        <nav aria-label="단계 바로가기" className="mt-(--group-block) px-(--section-pad-x)">
          <ol className="flex gap-3 overflow-x-auto">
            {STEPS.map((s) => (
              <li key={s.no} className="flex flex-1">
                <StepCard s={s} p={p} cur={next?.no === s.no} here={here === s.no} onJump={() => jump(s.no)} />
              </li>
            ))}
          </ol>
        </nav>
      </section>

      {/* 단계마다: 전선 여백으로 나누고, 왼쪽 안내와 미리보기, 오른쪽 레일 */}
      {STEPS.map((s, i) => {
        const c = s.count(p);
        const done = isDone(s, p);
        const cur = next?.no === s.no;
        return (
          <Section key={s.no} id={`step-${s.no}`} bus={s.no} label={`${s.no}단계 ${s.label}`} rail={<HomeRail no={s.no} here={here} p={p} onJump={jump} />}>
            <SectionHead no={s.no} title={s.label} spec={`STAGE 0${s.no} / ${done ? "DONE" : cur ? "ENERGIZED" : "STANDBY"}`} lead={s.desc} />
            <div className="grid items-start gap-(--group-pair) xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="flex min-w-0 flex-col gap-(--group-pair)">
                {(done || cur) && <span className={`self-start rounded-sm px-2.5 py-1 text-body font-bold ${done ? "bg-ok-soft text-ok-ink" : "bg-primary text-primary-ink"}`}>{done ? "✓ 끝냄" : "지금 할 차례"}</span>}
                <ol className="flex flex-col overflow-hidden rounded-md border border-line bg-surface text-body">
                  <li className="flex gap-3 border-b border-line px-4 py-2.5">
                    <span className="w-12 shrink-0 text-caption font-bold text-ink-3">앞에서</span>
                    <span className="text-ink-2">{s.link.from}</span>
                  </li>
                  <li className="flex gap-3 border-b border-line bg-primary-soft/50 px-4 py-2.5">
                    <span className="w-12 shrink-0 text-caption font-bold text-primary">여기서</span>
                    <span className="font-semibold text-ink">{s.link.here}</span>
                  </li>
                  <li className="flex gap-3 px-4 py-2.5">
                    <span className="w-12 shrink-0 text-caption font-bold text-ink-3">다음에</span>
                    <span className="text-ink-2">{s.link.to}</span>
                  </li>
                </ol>
                <ul className="flex flex-col gap-(--group-sibling)">
                  {DOES[s.no].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-lead text-ink-2">
                      <span className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-primary" />
                      {t}
                    </li>
                  ))}
                </ul>
                <div>
                  <p className="flex items-baseline justify-between gap-4 text-caption">
                    <span className="font-semibold text-ink-2">목표 / {s.goal}</span>
                    <span className={`num font-semibold ${done ? "text-ok-ink" : "text-primary"}`}>
                      {c.done}/{c.of}
                    </span>
                  </p>
                  <div className="mt-1.5">
                    <Bar done={c.done} of={c.of} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link href={s.href} className={cur ? btn.start : btn.secondary}>
                    {done ? "다시 하러 가기" : cur ? "지금 하러 가기" : `${s.no}단계 하러 가기`} →
                  </Link>
                  {STEPS[i + 1] && (
                    <button onClick={() => jump(s.no + 1)} className={btn.ghost}>
                      다음 단계 보기 ↓
                    </button>
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <Preview no={s.no} p={p} />
              </div>
            </div>
          </Section>
        );
      })}

      <Section id="step-6" bus={6} label="더 해 볼 것" rail={<HomeRail no={6} here={here} p={p} onJump={jump} />}>
        <SectionHead no={6} title="더 해 볼 것" spec="EXTRA / RECORD" lead="다섯 단계를 마쳤다면 실기 회로를 돌려 보거나, 지금까지 한 일을 확인합니다." />
        <div className="grid gap-(--group-pair-tight) md:grid-cols-2">
          <Link href={EXTRA.href} className="group flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-5 py-4 transition hover:border-primary-hover">
            <div>
              <p className="text-caption font-semibold text-ink-3">5단계를 다 마쳤다면</p>
              <p className="text-lead font-bold group-hover:text-primary">{EXTRA.label} 회로</p>
              <p className="text-body text-ink-2">시험판을 조작하면 시퀀스 회로도 위로 전류가 흐르고 접점이 붙습니다.</p>
            </div>
            <span className="text-primary">→</span>
          </Link>
          <Link href="/me" className="group flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-5 py-4 transition hover:border-primary-hover">
            <div>
              <p className="text-caption font-semibold text-ink-3">내가 한 것</p>
              <p className="text-lead font-bold group-hover:text-primary">내 기록</p>
              <p className="text-body text-ink-2">살펴본 부품, 끝낸 회로도, 해 본 위험 실수를 한눈에 봅니다.</p>
            </div>
            <span className="text-primary">→</span>
          </Link>
        </div>
      </Section>
    </div>
  );
}

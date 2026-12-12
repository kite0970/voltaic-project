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
import { Section, SectionHead } from "./Frame";
import { CheckMark } from "./CheckMark";

const PartStage3D = dynamic(() => import("./parts/PartStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 부품 불러오는 중…</div>,
});

/* 단계마다: 여기서 하는 일 세 줄 */
const DOES: Record<number, string[]> = {
  1: ["전체 부품을 3D로 돌려 보며 생김새를 익힙니다", "점선 원을 누르면 단자와 다리의 역할을 알려 줍니다", "부품마다 회로도에서 쓰는 기호를 함께 익힙니다"],
  2: ["부품만 놓인 작업판에서 단자끼리 전선으로 직접 연결합니다", "연결 가이드가 단계마다 연결됨, 미연결, 과전류를 알려 줍니다", "PB1을 누르면 실제로 계산한 전류가 흐릅니다"],
  3: ["부품 대신 표준 기호로 그린 회로도를 읽습니다", "스위치를 누르면 접점이 닫히고 전류 경로가 표시됩니다", "직렬, 병렬, 누름 버튼까지 순서대로 확인합니다"],
  4: ["초인종, 손풍기, 회전 진열대, 책상 스탠드 중 제품을 선택합니다", "나사를 풀어 커버를 분리하고 회로를 직접 연결합니다", "회로 부품과 전선을 하우징에 배치합니다"],
  5: ["전선을 정리하고 덮개를 닫아 나사를 조입니다", "제품의 실물 배선도를 확인하고 인쇄합니다", "전원 투입 전 점검표를 모두 O로 채우면 장바구니가 열립니다"],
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
      <p className="text-caption font-bold text-ink-3">실물과 전기 기호</p>
    <ul className="grid grid-cols-5 gap-2">
      {SYMBOLS.map((s, i) => {
        const seen = p.parts.includes(ids[i]);
        return (
          <li key={s.name} className="flex flex-col items-center gap-1.5 rounded-sm border border-line bg-surface px-1 py-3">
            <PartIcon id={s.id} size={56} />
            <Sym kind={s.art} />
            <span className="flex items-center gap-1 text-caption font-semibold text-ink-2">
              {seen && <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-ok text-[9px] text-ink"><CheckMark size={9} label="확인함" /></span>}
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
        <b className="text-ink">스위치를 눌러 보십시오.</b> 위쪽 스위치 SW1을 누르면 회로가 닫히고 전류 경로가 표시됩니다.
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
                {tried && <span className="rounded-sm bg-ok-soft px-1.5 text-[11px] font-bold text-ok-ink">확인함</span>}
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
        <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${p.assembly ? "bg-ok text-ink" : "ring-1 ring-line-strong"}`}>{p.assembly ? <CheckMark label="완료" /> : null}</span>
        덮개를 닫고 나사 조이기
      </li>
      {CHECK_ITEMS.slice(0, 4).map((c) => {
        const ok = p.answers[c.id] === "o";
        return (
          <li key={c.id} className="flex items-center gap-2.5 px-3 py-2.5 text-body">
            <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${ok ? "bg-ok text-ink" : "ring-1 ring-line-strong"}`}>{ok ? <CheckMark label="완료" /> : null}</span>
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
          {done ? <CheckMark size={14} label="완료" /> : s.no}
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
            <span className="v1-tag self-start">vol.1 / 기초 회로 학습 시스템</span>
            <h1 className="mt-(--gap-kicker-head) text-hero font-bold [text-wrap:balance]">
              <span className="whitespace-nowrap">부품부터</span> <span className="whitespace-nowrap"><mark className="bg-accent px-1.5 text-ink">실물 제품</mark>까지</span>
              <br />
              <span className="whitespace-nowrap">단계별로 익히는</span> <span className="whitespace-nowrap">전기 회로</span>
            </h1>
            <p className="mt-(--gap-head-body-hero) text-lead text-ink-2">전원, 스위치, 저항의 역할부터 표준 회로도 읽기와 제품 조립 검증까지 한 화면에서 직접 조작하며 익힙니다.</p>
            <div className="mt-(--gap-body-action) flex flex-wrap gap-3">
              {next ? (
                <Link href={next.href} className={btn.start}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                    <path d="M3 2 L11 7 L3 12 Z" fill="currentColor" />
                  </svg>
                  {`${next.no}단계 ${next.label} 이어서 하기`}
                </Link>
              ) : (
                <Link href="/me" className={btn.start}>
                  내 기록 보기
                </Link>
              )}
              <button type="button" onClick={() => jump(1)} className={`${btn.secondary} min-h-14 px-6 text-[16px]`}>
                전체 단계 둘러보기
              </button>
            </div>
            <dl className="mt-(--group-block) grid grid-cols-1 border border-line bg-surface sm:grid-cols-3">
              {[
                ["학습 진행", `${doneCount}/5 단계`],
                ["저장 방식", "브라우저 자동 저장"],
                ["학습 대상", "기초 입문자, 전공 예습자, 비전공자"],
              ].map(([k, val]) => (
                <div key={k} className="border-t border-line px-4 py-3 first:border-t-0 sm:border-l sm:border-t-0 sm:first:border-l-0">
                  <dt className="text-caption text-ink-3">{k}</dt>
                  <dd className="mt-1.5 text-body font-bold">{val}</dd>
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
          <Section key={s.no} id={`step-${s.no}`} bus={s.no} label={`${s.no}단계 ${s.label}`}>
            <SectionHead no={s.no} title={s.label} spec={`STAGE 0${s.no} / ${done ? "DONE" : cur ? "ENERGIZED" : "STANDBY"}`} lead={s.desc} />
            <div className="grid items-start gap-(--group-pair) xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="flex min-w-0 flex-col gap-(--group-pair)">
                {(done || cur) && <span className={`self-start rounded-sm px-2.5 py-1 text-body font-bold ${done ? "bg-ok-soft text-ok-ink" : "bg-primary text-primary-ink"}`}>{done ? "완료" : "진행할 단계"}</span>}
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
                  <Link href={s.href} className={btn.secondary}>
                    {done ? "다시 진행하기" : `${s.no}단계 ${s.label}로 이동`} →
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

      <Section id="step-6" bus={6} label="심화 과정과 기록">
        <SectionHead no={6} title="심화 과정과 기록" spec="EXTRA / RECORD" lead="다섯 단계를 마친 뒤 실기 회로를 연습하거나 지금까지의 학습 기록을 확인합니다." />
        <div className="grid gap-(--group-pair-tight) md:grid-cols-2">
          <Link href={EXTRA.href} className="group flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-5 py-4 transition hover:border-primary-hover">
            <div>
              <p className="text-caption font-semibold text-ink-3">심화</p>
              <p className="text-lead font-bold group-hover:text-primary">{EXTRA.label}</p>
              <p className="text-body text-ink-2">시험판을 조작하면 시퀀스 회로도 위로 전류가 흐르고 접점이 동작합니다.</p>
            </div>
            <span className="text-primary">→</span>
          </Link>
          <Link href="/me" className="group flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-5 py-4 transition hover:border-primary-hover">
            <div>
              <p className="text-caption font-semibold text-ink-3">학습 기록</p>
              <p className="text-lead font-bold group-hover:text-primary">내 기록</p>
              <p className="text-body text-ink-2">확인한 부품, 완료한 회로도, 점검한 위험 연결을 한눈에 확인합니다.</p>
            </div>
            <span className="text-primary">→</span>
          </Link>
        </div>
      </Section>
    </div>
  );
}

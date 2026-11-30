"use client";

import { useId, useState } from "react";

/**
 * 디자인 시스템 미리보기 (/design)
 * 초보자용 VOLTAIC의 색·글자·상태·컴포넌트를 실제 값으로 보여준다. 팀원에게 전달하는 스타일 가이드의 원본이다.
 */

type Flow = "flow" | "flow-alt";

const COLORS: { group: string; items: { name: string; token: string; hex: string; use: string }[] }[] = [
  {
    group: "바탕 · 면 · 선",
    items: [
      { name: "도면 용지", token: "paper", hex: "#EDF2F9", use: "회로판·화면 바탕" },
      { name: "모눈 (가는 선)", token: "paper-grid", hex: "#D9E3F0", use: "회로판 모눈" },
      { name: "모눈 (굵은 선)", token: "paper-grid-major", hex: "#C2D2E7", use: "4칸마다 굵은 모눈" },
      { name: "패널", token: "surface", hex: "#FFFFFF", use: "패널·카드" },
      { name: "들어간 칸", token: "surface-sunken", hex: "#F5F8FC", use: "패널 안 칸, 입력칸" },
      { name: "구분선", token: "line", hex: "#D2DCEA", use: "구분선·테두리" },
      { name: "진한 선", token: "line-strong", hex: "#A7B8D0", use: "부품 테두리" },
    ],
  },
  {
    group: "글자",
    items: [
      { name: "글자", token: "ink", hex: "#0F1B2D", use: "제목·본문" },
      { name: "보조 글자", token: "ink-2", hex: "#3D4B62", use: "설명" },
      { name: "작은 글자", token: "ink-3", hex: "#66758C", use: "라벨·도움말" },
      { name: "흐린 글자", token: "ink-disabled", hex: "#A3AEBD", use: "누를 수 없음" },
    ],
  },
  {
    group: "버튼 · 선택",
    items: [
      { name: "네이비", token: "primary", hex: "#1E3A8A", use: "버튼, 선택한 것" },
      { name: "진한 네이비", token: "primary-strong", hex: "#142A66", use: "버튼 누를 때" },
      { name: "밝은 네이비", token: "primary-hover", hex: "#4A67C7", use: "마우스를 올렸을 때" },
      { name: "옅은 네이비", token: "primary-soft", hex: "#E2E8F6", use: "선택한 칸 바탕" },
    ],
  },
  {
    group: "상태 · 전선",
    items: [
      { name: "성공 (초록)", token: "ok", hex: "#12A150", use: "회로 완성, 전선이 초록으로 바뀜" },
      { name: "경고 (노랑)", token: "warn", hex: "#E5A500", use: "끊긴 곳, 덜 닫힌 회로, 주의" },
      { name: "위험 (빨강)", token: "danger", hex: "#D93636", use: "합선, 부품이 망가질 때" },
      { name: "기본 전선", token: "wire", hex: "#2B3A55", use: "아직 전기가 안 흐르는 전선" },
      { name: "전류 후보 A (하늘)", token: "flow", hex: "#0EA5E9", use: "전기가 흐르는 방향 화살표" },
      { name: "전류 후보 B (보라)", token: "flow-alt", hex: "#7C3AED", use: "전기가 흐르는 방향 화살표" },
    ],
  },
];

const TYPE = [
  { name: "큰 제목", px: 28, weight: 700, sample: "회로를 만들면 불이 켜져요" },
  { name: "제목", px: 20, weight: 700, sample: "스위치로 켜고 끄는 손전등" },
  { name: "강조 본문", px: 16, weight: 600, sample: "전압은 전기를 밀어 주는 힘이에요" },
  { name: "본문", px: 14, weight: 400, sample: "건전지의 + 에서 나온 전기는 한 바퀴를 돌아 − 로 돌아와야 흘러요." },
  { name: "작은 글자", px: 12, weight: 500, sample: "2번째 수업 · 3분이면 돼요" },
];

/** 초보자가 이미 아는 모양: 이모지 + 쉬운 이름 */
const EMOJI = [
  ["🔋", "건전지"],
  ["💡", "꼬마전구"],
  ["🔴", "LED 불빛"],
  ["🔘", "누름 버튼"],
  ["🎚️", "스위치"],
  ["〰️", "저항"],
  ["🌀", "모터"],
  ["🔔", "부저"],
  ["🧲", "전자석"],
  ["📏", "전류계"],
  ["✅", "성공"],
  ["⚠️", "경고"],
  ["⛔", "위험"],
  ["↩️", "되돌리기"],
  ["▶️", "실행"],
  ["📒", "배운 것"],
] as const;

export default function DesignPage() {
  const [gray, setGray] = useState(false);
  const [flow, setFlow] = useState<Flow>("flow");
  return (
    <div className="min-h-screen bg-paper text-ink">
      <TitleBlock />
      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-6 pb-24 pt-10 md:px-10">
        <Section no="01" title="색" note="색마다 뜻을 하나만 줍니다. 빨강은 위험, 노랑은 경고, 초록은 성공, 네이비는 버튼과 선택. 전류는 이 넷과 겹치지 않는 색으로 따로 정합니다.">
          <div className="grid gap-8 md:grid-cols-2">
            {COLORS.map((g) => (
              <div key={g.group}>
                <Label>{g.group}</Label>
                <ul className="mt-2 divide-y divide-line rounded-md border border-line bg-surface">
                  {g.items.map((c) => (
                    <li key={c.token} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="h-8 w-8 shrink-0 rounded-sm border border-line" style={{ background: c.hex }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-body font-semibold">{c.name}</span>
                        <span className="block text-caption text-ink-2">{c.use}</span>
                      </span>
                      <span className="shrink-0 text-right font-mono text-[11px] leading-4 text-ink-3">
                        {c.token}
                        <br />
                        {c.hex}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section no="02" title="글자" note="본문은 Pretendard, 숫자는 자리가 흔들리지 않는 고정폭 숫자. 단위 옆에는 늘 쉬운 이름을 같이 씁니다.">
          <ul className="divide-y divide-line rounded-md border border-line bg-surface">
            {TYPE.map((t) => (
              <li key={t.name} className="flex flex-col gap-1 px-4 py-4 md:flex-row md:items-baseline md:gap-6">
                <span className="w-32 shrink-0 text-caption text-ink-3">
                  {t.name} <span className="num">{t.px}px</span>
                </span>
                <span style={{ fontSize: t.px, fontWeight: t.weight }} className="leading-snug">
                  {t.sample}
                </span>
              </li>
            ))}
            <li className="flex flex-col gap-1 px-4 py-4 md:flex-row md:items-baseline md:gap-6">
              <span className="w-32 shrink-0 text-caption text-ink-3">숫자</span>
              <span className="text-title">
                미는 힘 <span className="num font-semibold">9 V</span>
                <span className="mx-3 text-line-strong">|</span>
                흐르는 양 <span className="num font-semibold">0.02 A</span>
              </span>
            </li>
          </ul>
        </Section>

        <Section no="03" title="간격 · 모서리 · 그림자" note="간격은 4px 단위. 모서리는 4px·8px 두 단계만 써서 너무 동글동글한 장난감 느낌을 피합니다.">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <Label>간격 (4px 단위)</Label>
              <div className="mt-3 flex flex-col gap-2">
                {[4, 8, 12, 16, 24, 32, 48].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <span className="num w-10 text-caption text-ink-3">{n}</span>
                    <span className="h-3 bg-primary" style={{ width: n * 3 }} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Label>모서리</Label>
              <div className="mt-3 flex gap-4">
                <Shape label="작은 것 4px" className="rounded-sm" />
                <Shape label="패널 8px" className="rounded-md" />
              </div>
            </div>
            <div>
              <Label>그림자</Label>
              <div className="mt-3 flex gap-4">
                <Shape label="기본 (없음)" className="rounded-md" />
                <Shape label="떠 있는 패널" className="rounded-md shadow-panel" />
              </div>
            </div>
          </div>
        </Section>

        <Section no="04" title="아이콘" note="초보자가 이미 아는 이모지를 씁니다. 대신 늘 같은 크기의 칸에 넣고, 옆에 쉬운 이름을 붙여서 장난스러워 보이지 않게 합니다.">
          <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-8">
            {EMOJI.map(([e, name]) => (
              <div key={name} className="flex flex-col items-center gap-2 bg-surface px-2 py-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-surface-sunken text-[22px] leading-none">{e}</span>
                <span className="text-caption text-ink-2">{name}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section
          no="05"
          title="상태 규칙"
          note="색만 바꾸지 않고 두께·점선·표시를 같이 바꿉니다. 흑백으로 봐도 구분돼야 합니다. 전류 색은 두 후보를 바꿔 보며 골라 주세요."
          aside={
            <div className="flex flex-wrap gap-2">
              <FlowPicker flow={flow} onChange={setFlow} />
              <button onClick={() => setGray((g) => !g)} className={gray ? btn.primary : btn.secondary}>
                ◐ 흑백으로 보기 {gray ? "켜짐" : "꺼짐"}
              </button>
            </div>
          }
        >
          <div style={{ filter: gray ? "grayscale(1)" : undefined }} className="overflow-x-auto rounded-md border border-line bg-surface">
            <StateTable flow={flow} />
          </div>
        </Section>

        <Section
          no="06"
          title="바로 보이는 피드백"
          note="가운데를 가리는 창이나 눌러야 닫히는 알림은 쓰지 않습니다. 회로판 위쪽 상태 줄이 늘 지금 상황을 한 줄로 말하고, 문제가 난 부품 바로 옆에 작은 꼬리표가 붙었다가 고치면 저절로 사라집니다."
        >
          <Feedback flow={flow} />
        </Section>

        <Section no="07" title="공통 컴포넌트" note="버튼, 숫자 칸, 건전지 고르기, 진단 카드. 진단 카드는 '무슨 일 · 왜 · 이렇게 해 보세요' 세 칸이고 모두 쉬운 말로 씁니다.">
          <Components />
        </Section>

        <Section no="08" title="회로판" note="모눈 도면 위에 실제와 닮은 부품 그림과 한글 이름을 놓습니다. 전기가 지나가는 순서를 ①②③ 번호로 보여 줘서 '한 바퀴'를 눈으로 따라갈 수 있게 합니다.">
          <Board flow={flow} />
        </Section>
      </main>
    </div>
  );
}

/* ── 머리: 표제란 ── */

function TitleBlock() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="text-lead font-bold tracking-tight">VOLTAIC</span>
          </div>
          <h1 className="mt-6 text-display font-bold tracking-tight">디자인 시스템</h1>
          <p className="mt-2 max-w-xl text-body text-ink-2">
            전기를 처음 배우는 사람을 위한 회로 시뮬레이터. 2D 사이트와 VR 실험실이 같은 규칙으로 보이도록 정한 색·글자·상태 기준입니다.
          </p>
        </div>
        <table className="w-full border-collapse text-caption md:w-auto">
          <tbody>
            {[
              ["문서", "스타일 가이드 01"],
              ["판", "0.2 초안"],
              ["날짜", "2026-11-30"],
              ["작성", "정나연"],
            ].map(([k, v]) => (
              <tr key={k}>
                <th className="border border-line-strong bg-surface-sunken px-3 py-1.5 text-left font-medium text-ink-3">{k}</th>
                <td className="border border-line-strong px-3 py-1.5 text-ink">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <rect x="0.5" y="0.5" width="27" height="27" rx="4" fill="var(--color-primary)" />
      <path d="M7 9 H14 V19 H21" stroke="var(--color-flow)" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      <circle cx="7" cy="9" r="2" fill="#fff" />
      <circle cx="21" cy="19" r="2" fill="#fff" />
    </svg>
  );
}

function Section({ no, title, note, aside, children }: { no: string; title: string; note: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 border-b border-line-strong pb-3 md:flex-row md:items-end md:justify-between">
        <div className="flex items-baseline gap-3">
          <span className="num text-caption text-ink-3">{no}</span>
          <h2 className="text-title font-bold tracking-tight">{title}</h2>
        </div>
        {aside}
      </div>
      <p className="mb-5 max-w-2xl text-body text-ink-2">{note}</p>
      {children}
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-caption font-semibold text-ink-3">{children}</p>;
}

function Shape({ label, className }: { label: string; className: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`h-20 w-20 border border-line-strong bg-surface ${className}`} />
      <span className="text-caption text-ink-3">{label}</span>
    </div>
  );
}

function FlowPicker({ flow, onChange }: { flow: Flow; onChange(f: Flow): void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-sm border border-line-strong bg-surface p-0.5">
      <span className="px-2 text-caption text-ink-3">전류 색</span>
      {(
        [
          ["flow", "A 하늘"],
          ["flow-alt", "B 보라"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-body font-semibold ${flow === id ? "bg-primary-soft text-primary" : "text-ink-2 hover:bg-surface-sunken"}`}
        >
          <span className="h-3 w-3 rounded-full" style={{ background: `var(--color-${id})` }} />
          {label}
        </button>
      ))}
    </div>
  );
}

/* ── 상태 규칙표 ── */

const STATES = ["기본", "마우스 올림", "선택", "이을 수 있음", "경고", "위험", "전류 흐름", "완성"] as const;
type State = (typeof STATES)[number];

const RULES: Record<"전선" | "단자" | "부품", Record<State, string>> = {
  전선: {
    기본: "3px 진한 남색",
    "마우스 올림": "4px 밝은 네이비 + 옅은 띠",
    선택: "4px 네이비 + 넓은 띠",
    "이을 수 있음": "3px 네이비 점선",
    경고: "3px 노랑 점선 + ! 표시",
    위험: "4px 빨강 + ✕ 표시",
    "전류 흐름": "3px 남색 위로 화살표가 흐름",
    완성: "4px 초록 + 화살표",
  },
  단자: {
    기본: "흰 원 + − / + 글자",
    "마우스 올림": "커지고 네이비 테두리",
    선택: "네이비로 꽉 참",
    "이을 수 있음": "네이비 고리가 숨 쉬듯 깜빡",
    경고: "노랑 고리 (아직 안 이어짐)",
    위험: "빨강으로 꽉 참 + ✕",
    "전류 흐름": "전류 색으로 꽉 참",
    완성: "초록으로 꽉 참",
  },
  부품: {
    기본: "1px 테두리",
    "마우스 올림": "떠오름(그림자) + 네이비 테두리",
    선택: "2px 네이비 + 모서리 표시",
    "이을 수 있음": "네이비 점선 테두리",
    경고: "2px 노랑 점선 + ! 꼬리표",
    위험: "2px 빨강 + ✕ 꼬리표",
    "전류 흐름": "부품이 동작 (불이 켜짐)",
    완성: "초록 테두리 + ✓ 꼬리표",
  },
};

const v = (name: string) => `var(--color-${name})`;

function StateTable({ flow }: { flow: Flow }) {
  return (
    <table className="w-full min-w-[1040px] border-collapse">
      <thead>
        <tr>
          <th className="w-16 border-b border-line px-3 py-2.5" />
          {STATES.map((s) => (
            <th key={s} className="border-b border-l border-line px-3 py-2.5 text-left text-caption font-semibold text-ink-3">
              {s}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(Object.keys(RULES) as (keyof typeof RULES)[]).map((kind) => (
          <tr key={kind}>
            <th className="border-b border-line px-3 py-3 text-left align-top text-body font-semibold">{kind}</th>
            {STATES.map((s) => (
              <td key={s} className="border-b border-l border-line px-2.5 py-3 align-top">
                <svg viewBox="0 0 120 60" className="h-14 w-full overflow-visible" aria-label={`${kind} ${s}`}>
                  {kind === "전선" && <WireSample state={s} flow={flow} />}
                  {kind === "단자" && <TerminalSample state={s} flow={flow} />}
                  {kind === "부품" && <PartSample state={s} />}
                </svg>
                <p className="mt-2 text-caption leading-snug text-ink-2">{RULES[kind][s]}</p>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 전선을 따라 흐르는 화살표 (방향이 보이게) */
function Arrows({ d, color, dur = 1.6, count = 3 }: { d: string; color: string; dur?: number; count?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <>
      <path id={id} d={d} fill="none" stroke="none" />
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d="M-5 -5 L4 0 L-5 5 Z" fill={color} stroke="#fff" strokeWidth={1} strokeLinejoin="round">
          <animateMotion dur={`${dur}s`} begin={`${(-i * dur) / count}s`} repeatCount="indefinite" rotate="auto">
            <mpath href={`#${id}`} />
          </animateMotion>
        </path>
      ))}
    </>
  );
}

function Mark({ x, y, kind }: { x: number; y: number; kind: "warn" | "danger" | "ok" }) {
  const fill = v(kind);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={8} fill={fill} stroke="#fff" strokeWidth={1.5} />
      {kind === "danger" && <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#fff" strokeWidth={2} strokeLinecap="round" />}
      {kind === "warn" && <path d="M0 -4 V1 M0 3.6 V4" stroke={v("warn-ink")} strokeWidth={2} strokeLinecap="round" />}
      {kind === "ok" && <path d="M-3.5 0 L-1 2.5 L3.5 -2.5" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

function WireSample({ state, flow }: { state: State; flow: Flow }) {
  const d = "M8 44 H52 V16 H112";
  const base = { d, fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (state) {
    case "기본":
      return <path {...base} stroke={v("wire")} strokeWidth={3} />;
    case "마우스 올림":
      return (
        <>
          <path {...base} stroke={v("primary-soft")} strokeWidth={9} />
          <path {...base} stroke={v("primary-hover")} strokeWidth={4} />
        </>
      );
    case "선택":
      return (
        <>
          <path {...base} stroke={v("primary-soft")} strokeWidth={14} />
          <path {...base} stroke={v("primary")} strokeWidth={4} />
          <circle cx={8} cy={44} r={3.5} fill="#fff" stroke={v("primary")} strokeWidth={2} />
          <circle cx={112} cy={16} r={3.5} fill="#fff" stroke={v("primary")} strokeWidth={2} />
        </>
      );
    case "이을 수 있음":
      return <path {...base} stroke={v("primary")} strokeWidth={3} strokeDasharray="7 5" />;
    case "경고":
      return (
        <>
          <path d="M8 44 H52 V30" fill="none" stroke={v("warn")} strokeWidth={3} strokeDasharray="5 4" strokeLinecap="round" />
          <path d="M52 22 V16 H112" fill="none" stroke={v("warn")} strokeWidth={3} strokeDasharray="5 4" strokeLinecap="round" />
          <Mark x={52} y={26} kind="warn" />
        </>
      );
    case "위험":
      return (
        <>
          <path {...base} stroke={v("danger")} strokeWidth={4} />
          <Mark x={52} y={30} kind="danger" />
        </>
      );
    case "전류 흐름":
      return (
        <>
          <path {...base} stroke={v("wire")} strokeWidth={3} />
          <Arrows d={d} color={v(flow)} />
        </>
      );
    case "완성":
      return (
        <>
          <path {...base} stroke={v("wire-done")} strokeWidth={4} />
          <Arrows d={d} color={v("wire-done")} />
        </>
      );
  }
}

function TerminalSample({ state, flow }: { state: State; flow: Flow }) {
  const at = { cx: 58, cy: 30 };
  const label = (fill: string) => (
    <text x={58} y={34} textAnchor="middle" fontSize="11" fontWeight={700} fill={fill}>
      +
    </text>
  );
  const body = <rect x="68" y="14" width="44" height="32" rx="4" fill={v("surface")} stroke={v("line-strong")} />;
  const wire = <path d="M6 30 H48" stroke={v("wire")} strokeWidth={3} strokeLinecap="round" />;
  const dot = (() => {
    switch (state) {
      case "기본":
        return (
          <>
            <circle {...at} r={7} fill="#fff" stroke={v("ink-2")} strokeWidth={1.75} />
            {label(v("ink-2"))}
          </>
        );
      case "마우스 올림":
        return (
          <>
            <circle {...at} r={10} fill={v("primary-soft")} stroke={v("primary-hover")} strokeWidth={2.5} />
            {label(v("primary"))}
          </>
        );
      case "선택":
        return (
          <>
            <circle {...at} r={9} fill={v("primary")} />
            {label("#fff")}
          </>
        );
      case "이을 수 있음":
        return (
          <>
            <circle {...at} r={13} fill="none" stroke={v("primary")} strokeWidth={2}>
              <animate attributeName="r" values="10;15;10" dur="1.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0.2;1" dur="1.4s" repeatCount="indefinite" />
            </circle>
            <circle {...at} r={7} fill="#fff" stroke={v("primary")} strokeWidth={2} />
            {label(v("primary"))}
          </>
        );
      case "경고":
        return (
          <>
            <circle {...at} r={11} fill="none" stroke={v("warn")} strokeWidth={2.5} strokeDasharray="4 3" />
            <circle {...at} r={7} fill="#fff" stroke={v("warn-ink")} strokeWidth={1.75} />
            {label(v("warn-ink"))}
          </>
        );
      case "위험":
        return <Mark x={58} y={30} kind="danger" />;
      case "전류 흐름":
        return (
          <>
            <circle {...at} r={9} fill={v(flow)} />
            {label("#fff")}
          </>
        );
      case "완성":
        return (
          <>
            <circle {...at} r={9} fill={v("ok")} />
            {label("#fff")}
          </>
        );
    }
  })();
  return (
    <>
      {state !== "경고" && wire}
      {body}
      {dot}
    </>
  );
}

function PartSample({ state }: { state: State }) {
  const box = { x: 26, y: 10, width: 68, height: 40, rx: 4, fill: v("surface") };
  const glow = state === "전류 흐름" || state === "완성";
  const bulb = <BulbArt x={60} y={31} on={glow} scale={0.62} />;
  switch (state) {
    case "기본":
      return (
        <>
          <rect {...box} stroke={v("line-strong")} />
          {bulb}
        </>
      );
    case "마우스 올림":
      return (
        <>
          <rect {...box} x={26} y={8} fill={v("ink")} opacity={0.08} transform="translate(0 4)" />
          <rect {...box} y={7} stroke={v("primary-hover")} strokeWidth={1.75} />
          <g transform="translate(0 -3)">{bulb}</g>
        </>
      );
    case "선택":
      return (
        <>
          <rect {...box} stroke={v("primary")} strokeWidth={2} />
          {[
            [21, 5, 1, 1],
            [99, 5, -1, 1],
            [21, 55, 1, -1],
            [99, 55, -1, -1],
          ].map(([x, y, sx, sy]) => (
            <path key={`${x}${y}`} d={`M${x} ${y + 7 * sy} V${y} H${x + 7 * sx}`} fill="none" stroke={v("primary")} strokeWidth={2} />
          ))}
          {bulb}
        </>
      );
    case "이을 수 있음":
      return (
        <>
          <rect {...box} stroke={v("primary")} strokeDasharray="5 4" strokeWidth={1.5} />
          {bulb}
        </>
      );
    case "경고":
      return (
        <>
          <rect {...box} stroke={v("warn")} strokeWidth={2} strokeDasharray="5 4" />
          {bulb}
          <Mark x={94} y={10} kind="warn" />
        </>
      );
    case "위험":
      return (
        <>
          <rect {...box} stroke={v("danger")} strokeWidth={2} />
          {bulb}
          <Mark x={94} y={10} kind="danger" />
        </>
      );
    case "전류 흐름":
      return (
        <>
          <rect {...box} stroke={v("line-strong")} />
          {bulb}
        </>
      );
    case "완성":
      return (
        <>
          <rect {...box} stroke={v("ok")} strokeWidth={2} />
          {bulb}
          <Mark x={94} y={10} kind="ok" />
        </>
      );
  }
}

/* ── 부품 그림 (실제와 닮게, 기호 대신) ── */

function BulbArt({ x, y, on, scale = 1 }: { x: number; y: number; on?: boolean; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {on && <circle r={24} fill="#fff4b8" opacity={0.9} />}
      <circle cy={-4} r={14} fill={on ? "#fffbe6" : "#f3f6fa"} stroke={v("ink-2")} strokeWidth={2} />
      <path d="M-5 -2 Q-2.5 -9 0 -2 Q2.5 -9 5 -2" fill="none" stroke={on ? "#f08c00" : v("ink-3")} strokeWidth={2} strokeLinecap="round" />
      <rect x={-7} y={9} width={14} height={10} rx={2} fill={v("line-strong")} stroke={v("ink-2")} strokeWidth={1.5} />
    </g>
  );
}

function BatteryArt({ x, y, volts }: { x: number; y: number; volts: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* + 쪽(오른쪽)이 금색 머리와 볼록한 꼭지 */}
      <rect x={-34} y={-15} width={62} height={30} rx={4} fill="#2b3a55" />
      <rect x={10} y={-15} width={18} height={30} rx={4} fill="#d9a400" />
      <rect x={10} y={-15} width={6} height={30} fill="#d9a400" />
      <rect x={28} y={-6} width={6} height={12} rx={1.5} fill="#8794a8" />
      <text x={-12} y={5} textAnchor="middle" fontSize="13" fontWeight={700} fill="#fff" className="num">
        {volts}
      </text>
      <text x={-30} y={-21} textAnchor="middle" fontSize="15" fontWeight={700} fill={v("ink-2")}>
        −
      </text>
      <text x={30} y={-21} textAnchor="middle" fontSize="15" fontWeight={700} fill={v("ink-2")}>
        +
      </text>
    </g>
  );
}

function SwitchArt({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-26} y={-10} width={52} height={20} rx={4} fill="#fff" stroke={v("ink-2")} strokeWidth={2} />
      <rect x={on ? 2 : -22} y={-6} width={20} height={12} rx={3} fill={on ? v("primary") : v("line-strong")} />
      <text x={0} y={26} textAnchor="middle" fontSize="11" fontWeight={700} fill={on ? v("primary") : v("ink-3")}>
        {on ? "켜짐" : "꺼짐"}
      </text>
    </g>
  );
}

function ResistorArt({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-24} y={-9} width={48} height={18} rx={9} fill="#e9d3a6" stroke="#b08a4a" strokeWidth={1.5} />
      {[
        [-13, "#e6b800"],
        [-5, "#7b3fa0"],
        [3, "#7a4a1f"],
        [14, "#c8a24a"],
      ].map(([bx, col]) => (
        <rect key={String(bx)} x={Number(bx)} y={-9} width={4} height={18} fill={String(col)} />
      ))}
    </g>
  );
}

/* ── 바로 보이는 피드백 ── */

function StatusStrip({ tone, emoji, title, hint }: { tone: "ok" | "warn" | "danger"; emoji: string; title: string; hint: string }) {
  const toneCls = { ok: "border-ok bg-ok-soft", warn: "border-warn bg-warn-soft", danger: "border-danger bg-danger-soft" }[tone];
  const ink = { ok: "text-ok-ink", warn: "text-warn-ink", danger: "text-danger-ink" }[tone];
  return (
    <div className={`flex items-center gap-3 border-l-4 px-4 py-2.5 ${toneCls}`}>
      <span className="text-[20px] leading-none">{emoji}</span>
      <p className={`text-body font-semibold ${ink}`}>
        {title} <span className="font-normal text-ink-2">{hint}</span>
      </p>
    </div>
  );
}

function Feedback({ flow }: { flow: Flow }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col gap-2">
        <Label>회로판 위쪽 상태 줄 (늘 한 줄, 누르지 않아도 됨)</Label>
        <StatusStrip tone="ok" emoji="✅" title="완성! 불이 켜졌어요." hint="전기가 한 바퀴를 돌고 있어요." />
        <StatusStrip tone="warn" emoji="⚠️" title="길이 한 군데 끊겼어요." hint="노란 점선이 비어 있는 곳이에요." />
        <StatusStrip tone="danger" emoji="⛔" title="합선이에요! 건전지가 뜨거워져요." hint="빨간 전선을 빼 주세요." />
      </div>
      <div>
        <Label>문제 난 곳 옆 꼬리표 (고치면 저절로 사라짐)</Label>
        <div className="blueprint relative mt-2 overflow-hidden rounded-md border border-line-strong">
          <div className="border-b border-warn bg-warn-soft/90 px-3 py-1.5 text-caption font-semibold text-warn-ink">⚠️ 길이 한 군데 끊겼어요.</div>
          <svg viewBox="0 0 520 200" className="h-auto w-full">
            <path d="M120 150 V60 H220" fill="none" stroke={v("wire")} strokeWidth={3} strokeLinejoin="round" />
            <path d="M300 60 H380 V96" fill="none" stroke={v("warn")} strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" />
            <path d="M380 140 V170 H120 V165" fill="none" stroke={v("wire")} strokeWidth={3} strokeLinejoin="round" />
            <BatteryArt x={120} y={150} volts="3V" />
            <SwitchArt x={260} y={60} on />
            <BulbArt x={380} y={118} scale={0.9} />
            <Mark x={380} y={80} kind="warn" />
            {/* 꼬리표 */}
            <g transform="translate(398 70)">
              <path d="M0 10 L10 4 V16 Z" fill={v("warn")} />
              <rect x={10} y={-4} width={108} height={28} rx={4} fill="#fff" stroke={v("warn")} strokeWidth={2} />
              <text x={64} y={14} textAnchor="middle" fontSize="12" fontWeight={700} fill={v("warn-ink")}>
                여기가 비었어요
              </text>
            </g>
            <text x={120} y={196} textAnchor="middle" fontSize="12" fill={v("ink-2")}>
              건전지
            </text>
            <text x={260} y={100} textAnchor="middle" fontSize="12" fill={v("ink-2")}>
              스위치
            </text>
          </svg>
        </div>
        <p className="mt-2 text-caption text-ink-3">
          전선이 다 이어지면 꼬리표가 사라지고, 전선 위로 {flow === "flow" ? "하늘색" : "보라색"} 화살표가 흐르기 시작합니다.
        </p>
      </div>
    </div>
  );
}

/* ── 공통 컴포넌트 ── */

const btnBase = "inline-flex h-10 items-center justify-center gap-2 rounded-sm px-4 text-body font-semibold transition active:translate-y-px disabled:pointer-events-none";
const btn = {
  primary: `${btnBase} bg-primary text-primary-ink hover:bg-primary-strong`,
  secondary: `${btnBase} border border-line-strong bg-surface text-ink hover:border-primary-hover hover:text-primary`,
  ghost: `${btnBase} text-ink-2 hover:bg-primary-soft hover:text-primary`,
  danger: `${btnBase} border border-danger bg-surface text-danger hover:bg-danger-soft`,
  disabled: `${btnBase} bg-surface-sunken text-ink-disabled`,
};

function Components() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="버튼">
        <div className="flex flex-wrap gap-2">
          <button className={btn.primary}>▶️ 실행하기</button>
          <button className={btn.secondary}>↩️ 되돌리기</button>
          <button className={btn.ghost}>도면으로 보기</button>
          <button className={btn.danger}>지우기</button>
          <button className={btn.disabled} disabled>
            아직 못 눌러요
          </button>
        </div>
        <p className="mt-3 text-caption text-ink-3">네이비 버튼은 한 화면에 하나, &lsquo;지금 할 일&rsquo;에만 씁니다.</p>
      </Panel>

      <Panel title="숫자 칸 (뜻을 같이 보여 줌)">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line">
          <Readout emoji="💪" name="미는 힘" unitName="전압" value="3" unit="V" tip="건전지가 전기를 얼마나 세게 미는지" />
          <Readout emoji="🌊" name="흐르는 양" unitName="전류" value="0.3" unit="A" tip="1초에 전기가 얼마나 많이 지나가는지" active />
          <Readout emoji="🚧" name="막는 정도" unitName="저항" value="10" unit="Ω" tip="전기가 지나가기 힘든 정도 (옴)" />
          <Readout emoji="🔥" name="쓰는 힘" unitName="전력" value="0.9" unit="W" tip="부품이 전기를 얼마나 쓰는지 (와트)" />
        </div>
      </Panel>

      <Panel title="건전지 고르기">
        <BatteryPicker />
      </Panel>

      <Panel title="보기 바꾸기">
        <ViewPicker />
      </Panel>

      <div className="lg:col-span-2">
        <Panel title="진단 카드 (오른쪽 패널, 누르면 자세히)">
          <div className="grid gap-4 md:grid-cols-3">
            <Diagnostic
              tone="danger"
              emoji="⛔"
              what="합선이에요"
              why="건전지의 + 와 − 가 부품 없이 전선으로 바로 이어졌어요. 전기가 한꺼번에 몰려서 건전지가 뜨거워져요."
              todo="빨간 전선 빼기"
            />
            <Diagnostic
              tone="warn"
              emoji="⚠️"
              what="길이 한 군데 끊겼어요"
              why="전기는 + 에서 나와 한 바퀴 돌아 − 로 돌아와야 흘러요. 스위치와 꼬마전구 사이가 비어 있어요."
              todo="빈 곳 이어 보기"
            />
            <Diagnostic
              tone="ok"
              emoji="✅"
              what="완성! 불이 켜졌어요"
              why="건전지 3V가 꼬마전구를 밀어서 0.3A가 흘러요. 꼬마전구에 딱 맞는 세기예요."
              todo="다음 수업으로"
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-surface">
      <div className="border-b border-line px-4 py-2.5 text-body font-semibold">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function Readout({ emoji, name, unitName, value, unit, tip, active }: { emoji: string; name: string; unitName: string; value: string; unit: string; tip: string; active?: boolean }) {
  return (
    <div className={`relative bg-surface px-3 py-3 ${active ? "bg-primary-soft/50" : ""}`}>
      {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
      <p className="text-caption font-semibold text-ink-2">
        {emoji} {name} <span className="font-normal text-ink-3">({unitName})</span>
      </p>
      <p className="num mt-1 text-display font-semibold leading-none">
        {value}
        <span className="ml-1 text-lead font-normal text-ink-3">{unit}</span>
      </p>
      <p className="mt-1.5 text-caption text-ink-3">{tip}</p>
    </div>
  );
}

function BatteryPicker() {
  const options = [
    { volts: 1.5, cells: 1 },
    { volts: 3, cells: 2 },
    { volts: 6, cells: 4 },
    { volts: 9, cells: 6 },
  ];
  const [at, setAt] = useState(1);
  return (
    <div>
      <p className="mb-3 text-body text-ink-2">
        🔋 건전지를 몇 개 이어 쓸지 골라요. 많을수록 <b className="text-ink">미는 힘(전압)</b>이 세져요.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((o, i) => (
          <button
            key={o.volts}
            onClick={() => setAt(i)}
            className={`flex flex-col items-center gap-2 rounded-md border-2 px-2 py-3 transition ${
              i === at ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary-hover"
            }`}
          >
            <span className="flex h-10 items-end gap-0.5">
              {Array.from({ length: o.cells }, (_, k) => (
                <span key={k} className="relative h-9 w-3 rounded-[2px] bg-wire">
                  <span className="absolute inset-x-0 top-0 h-2.5 rounded-t-[2px] bg-[#d9a400]" />
                </span>
              ))}
            </span>
            <span className="num text-title font-bold">{o.volts}V</span>
            <span className="text-caption text-ink-3">건전지 {o.cells}개</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ViewPicker() {
  const options = [
    { e: "🖐️", title: "만들기", sub: "부품을 놓고 이어요" },
    { e: "📐", title: "도면 보기", sub: "회로를 그림으로 정리" },
    { e: "🧾", title: "준비물", sub: "사야 할 부품 목록" },
  ];
  const [at, setAt] = useState(0);
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((o, i) => (
        <button
          key={o.title}
          onClick={() => setAt(i)}
          className={`relative flex flex-col items-start gap-1 rounded-md border-2 px-3 py-3 text-left transition ${
            i === at ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary-hover"
          }`}
        >
          {i === at && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] text-white">✓</span>}
          <span className="text-[20px] leading-none">{o.e}</span>
          <span className="text-body font-bold">{o.title}</span>
          <span className="text-caption text-ink-3">{o.sub}</span>
        </button>
      ))}
    </div>
  );
}

function Diagnostic({ tone, emoji, what, why, todo }: { tone: "danger" | "warn" | "ok"; emoji: string; what: string; why: string; todo: string }) {
  const border = { danger: "border-danger", warn: "border-warn", ok: "border-ok" }[tone];
  const head = { danger: "bg-danger-soft text-danger-ink", warn: "bg-warn-soft text-warn-ink", ok: "bg-ok-soft text-ok-ink" }[tone];
  return (
    <div className={`flex flex-col overflow-hidden rounded-md border-2 bg-surface ${border}`}>
      <div className={`flex items-center gap-2 px-4 py-3 ${head}`}>
        <span className="text-[18px] leading-none">{emoji}</span>
        <p className="text-lead font-bold">{what}</p>
      </div>
      <div className="flex-1 px-4 py-3">
        <p className="text-caption font-semibold text-ink-3">왜 그럴까요?</p>
        <p className="mt-1 text-body text-ink-2">{why}</p>
      </div>
      <div className="border-t border-line px-4 py-3">
        <p className="mb-2 text-caption font-semibold text-ink-3">이렇게 해 보세요</p>
        <button className={`${btn.primary} w-full`}>{todo}</button>
      </div>
    </div>
  );
}

/* ── 회로판 ── */

function Step({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={11} fill={v("primary")} />
      <text y={4} textAnchor="middle" fontSize="12" fontWeight={700} fill="#fff" className="num">
        {n}
      </text>
    </g>
  );
}

function Board({ flow }: { flow: Flow }) {
  // 건전지 + (오른쪽) → 스위치 → 저항 → LED → 아래로 돌아 − (왼쪽)
  const loop = "M222 290 H270 V100 H300 M372 100 H450 M530 100 H580 V170 M580 236 V330 H110 V290 H138";
  return (
    <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
      <StatusStrip tone="ok" emoji="✅" title="완성! 불이 켜졌어요." hint="번호를 따라가면 전기가 지나가는 순서예요." />
      <div className="blueprint relative">
        <svg viewBox="0 0 760 360" className="h-auto w-full">
          <path d={loop} fill="none" stroke={v("wire-done")} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
          <Arrows d="M222 290 H270 V100 H580 V330 H110 V290 H138" color={v(flow)} dur={5} count={9} />
          <BatteryArt x={180} y={290} volts="9V" />
          <SwitchArt x={336} y={100} on />
          <ResistorArt x={490} y={100} />
          <g transform="translate(580 200)">
            <circle r={26} fill="#ffe0e0" opacity={0.9} />
            <path d="M-12 8 V-6 A12 12 0 0 1 12 -6 V8 Z" fill="#e5484d" stroke="#a11f1f" strokeWidth={1.5} />
            <rect x={-14} y={8} width={28} height={6} rx={1.5} fill="#c43a3f" />
            <path d="M-6 14 V36 M6 14 V30" stroke="#8794a8" strokeWidth={2.5} />
          </g>
          {/* 이름표 */}
          {[
            [180, 325, "건전지 9V"],
            [336, 146, "스위치"],
            [490, 132, "저항 470Ω (옴)"],
            [640, 205, "LED 불빛"],
          ].map(([x, y, t]) => (
            <text key={String(t)} x={Number(x)} y={Number(y)} textAnchor={x === 640 ? "start" : "middle"} fontSize="14" fontWeight={600} fill={v("ink")}>
              {t}
            </text>
          ))}
          <Step x={270} y={200} n={1} />
          <Step x={336} y={60} n={2} />
          <Step x={490} y={62} n={3} />
          <Step x={612} y={150} n={4} />
          <Step x={380} y={330} n={5} />
        </svg>
        {/* 회로 카드 */}
        <div className="absolute left-3 top-3 w-56 rounded-md border border-line-strong bg-surface/95 p-3 shadow-panel">
          <p className="text-caption text-ink-3">회로 이름</p>
          <p className="text-body font-bold">손전등</p>
          <ol className="mt-2 flex flex-col gap-1 text-caption text-ink-2">
            {["건전지 + 에서 출발", "스위치를 지나", "저항이 세기를 줄이고", "LED가 빛나고", "− 로 돌아와요"].map((t, i) => (
              <li key={t} className="flex items-center gap-2">
                <span className="num flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
